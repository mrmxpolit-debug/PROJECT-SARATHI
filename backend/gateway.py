"""M7 fixture-only inference. No network clients, tools with side effects or paid routes."""

import asyncio
import json
from collections import deque
from collections.abc import AsyncIterator
from dataclasses import dataclass
from threading import Lock
from typing import Literal, Protocol

from fastapi import HTTPException, Request
from fastapi.responses import StreamingResponse
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import (
    SimpleSpanProcessor,
    SpanExporter,
    SpanExportResult,
)
from opentelemetry.sdk.trace.sampling import ALWAYS_ON
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.exc import SQLAlchemyError
from starlette.concurrency import run_in_threadpool
from store import query


class Contract(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, frozen=True)


class Outline(Contract):
    topic: Literal["study", "travel"]
    sections: int = Field(ge=1, le=5)


TOOLS = {"outline": Outline}


class Turn(Contract):
    mode: Literal["companion", "research", "operator"] = "companion"
    fixture: Literal["study", "travel"]
    max_tokens: int = Field(default=128, ge=1, le=256)
    tool: Literal["outline"] | None = None

    def required(self):
        return (
            {"streaming", "structured"}
            | ({"tools"} if self.tool else set())
            | ({"research"} if self.mode == "research" else set())
        )


class Output(Contract):
    text: str = Field(min_length=1, max_length=256)
    proposal: Outline | None = None


@dataclass(frozen=True)
class Model:
    name: str
    capabilities: frozenset[str]
    credits_per_token: int
    synthetic: bool = True
    configured: bool = True


class AiProviderAdapter(Protocol):
    model: Model

    async def generate(self, turn: Turn) -> dict: ...


class FixtureAdapter:
    def __init__(self, model):
        self.model = model

    async def generate(self, turn):
        await asyncio.sleep(0)
        replies = {
            "companion": "Choose a goal and schedule a short break.",
            "operator": "Preview only. Review the steps before acting.",
            "research": "Synthetic comparison. No external sources consulted.",
        }
        result = {"text": f"{turn.fixture.title()}: {replies[turn.mode]}"}
        if turn.tool:
            result["proposal"] = {"topic": turn.fixture, "sections": 3}
        return result


def registry():
    basic = frozenset({"structured", "streaming"})
    return (
        FixtureAdapter(Model("fixture-small", basic, 1)),
        FixtureAdapter(Model("fixture-plus", basic | {"tools", "research"}, 2)),
    )


class Unavailable(Exception):
    """Transient fixture failure eligible for pre-output fallback."""


def reserve(db, uid, now, turn, model):
    # Synthetic units: one token per UTF-8 byte. Reserve the full output allowance.
    tokens = len(turn.model_dump_json().encode()) + turn.max_tokens
    credits = tokens * model.credits_per_token
    row = query(
        db,
        """
        INSERT INTO usage_quotas AS q
          (user_id,period_month,tokens_reserved,credits_reserved,attempts)
        VALUES (:uid,:period,:tokens,:credits,1)
        ON CONFLICT (user_id,period_month) DO UPDATE SET
          tokens_reserved=q.tokens_reserved+excluded.tokens_reserved,
          credits_reserved=q.credits_reserved+excluded.credits_reserved,
          attempts=q.attempts+1
        WHERE q.tokens_reserved+excluded.tokens_reserved<=10000
          AND q.credits_reserved+excluded.credits_reserved<=15000
        RETURNING attempts""",
        uid=uid,
        period=now.date().replace(day=1),
        tokens=tokens,
        credits=credits,
    ).scalar()
    if row is None:
        raise HTTPException(429, "BUDGET_EXCEEDED")


def frame(event, **data):
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


class LocalSpans(SpanExporter):
    """Keep only a short window of safe metadata, never export over the network."""

    def __init__(self):
        self.window = deque(maxlen=128)
        self.lock = Lock()

    def export(self, spans):
        with self.lock:
            self.window.extend(dict(span.attributes) for span in spans)
        return SpanExportResult.SUCCESS


class Gateway:
    def __init__(self, providers: tuple[AiProviderAdapter, ...], timeout=2):
        self.providers = providers
        self.timeout = timeout
        self.tracing = TracerProvider(shutdown_on_exit=False, sampler=ALWAYS_ON)
        self.spans = LocalSpans()
        self.tracing.add_span_processor(SimpleSpanProcessor(self.spans))
        self.tracer = self.tracing.get_tracer("sarathi.m7")

    def routes(self, turn):
        if turn.tool and turn.mode != "operator":
            raise HTTPException(422, "TOOL_SCOPE_DENIED")
        routes = [
            p
            for p in self.providers
            if p.model.synthetic
            and p.model.configured
            and p.model.credits_per_token > 0
            and turn.required() <= p.model.capabilities
        ]
        if not routes:
            raise HTTPException(502, "MODEL_UNAVAILABLE")
        return sorted(routes, key=lambda p: p.model.credits_per_token)

    async def attempt(self, provider, turn, index):
        # No prompt, output, identifiers or automatic exception/stack capture.
        span = self.tracer.start_span(
            "assistant.generate",
            attributes={"mode": turn.mode, "route_index": index, "output_limit": turn.max_tokens},
        )
        outcome = "error"
        try:
            async with asyncio.timeout(self.timeout):
                raw = await provider.generate(turn)
            output = Output.model_validate(raw)
            if bool(turn.tool) != bool(output.proposal) or (
                output.proposal and output.proposal.topic != turn.fixture
            ):
                raise ValueError("Invalid proposal")
            if len(output.model_dump_json(exclude_none=True).encode()) > turn.max_tokens:
                raise ValueError("Output limit")
            outcome = "success"
            return output
        except asyncio.CancelledError:
            outcome = "cancelled"
            raise
        except TimeoutError:
            outcome = "timeout"
            raise
        finally:
            span.set_attribute("outcome", outcome)
            span.end()

    async def generate(self, turn, routes, charge):
        for index, provider in enumerate(routes):
            if index:
                await run_in_threadpool(charge, provider.model)
            try:
                result = await self.attempt(provider, turn, index)
                return result, provider.model.name, bool(index)
            except (TimeoutError, Unavailable) as exc:
                if index + 1 == len(routes):
                    if isinstance(exc, TimeoutError):
                        raise HTTPException(504, "PROVIDER_TIMEOUT") from None
                    raise HTTPException(502, "MODEL_UNAVAILABLE") from None
            except Exception:  # noqa: BLE001 - sanitize failures at the adapter boundary
                # Never propagate arbitrary adapter diagnostics to users or telemetry.
                raise HTTPException(502, "PROVIDER_ERROR") from None

    async def events(self, turn, routes, charge, check, disconnected) -> AsyncIterator[str]:
        # Validate structured output before the first visible byte. Never replay a partial reply.
        job = asyncio.create_task(self.generate(turn, routes, charge))
        try:
            while not job.done():
                if await disconnected():
                    return
                await asyncio.wait({job}, timeout=0.03)
            output, model, fallback = await job
            if fallback:
                yield frame("fallback", model=model)
            for offset in range(0, len(output.text), 16):
                if await disconnected():
                    return
                await run_in_threadpool(check)
                yield frame("chunk", text=output.text[offset : offset + 16])
            if output.proposal:
                await run_in_threadpool(check)
                yield frame(
                    "proposal",
                    tool=turn.tool,
                    arguments=output.proposal.model_dump(),
                    executed=False,
                )
            yield frame("done", model=model, fallback=fallback)
        except HTTPException as exc:
            yield frame("error", code=exc.detail if exc.status_code >= 429 else "SESSION_ENDED")
        except SQLAlchemyError:
            yield frame("error", code="SERVICE_UNAVAILABLE")
        finally:
            job.cancel()
            await asyncio.gather(job, return_exceptions=True)


def install(api, session):
    api.state.gateway = Gateway(registry())

    def check(request):
        with session(request):
            pass

    @api.get("/v1/assistant/usage")
    def usage(request: Request):
        with session(request) as (db, uid, now, *_):
            period = now.date().replace(day=1)
            row = (
                query(
                    db,
                    """SELECT tokens_reserved,credits_reserved,attempts
                FROM usage_quotas WHERE user_id=:uid AND period_month=:period""",
                    uid=uid,
                    period=period,
                )
                .mappings()
                .one_or_none()
            )
            return dict(
                row or {"tokens_reserved": 0, "credits_reserved": 0, "attempts": 0},
                period=period,
                spend_usd=0,
            )

    @api.get("/v1/assistant/tools")
    def tools(request: Request):
        check(request)
        return {
            name: {"schema": schema.model_json_schema(), "execution": False}
            for name, schema in TOOLS.items()
        }

    @api.post("/v1/assistant/turn")
    async def assistant(turn: Turn, request: Request, stream: bool = True):
        gateway = api.state.gateway
        await run_in_threadpool(check, request)
        routes = gateway.routes(turn)

        def charge(model):
            with session(request) as (db, uid, now, *_):
                reserve(db, uid, now, turn, model)

        await run_in_threadpool(charge, routes[0].model)
        if not stream:
            output, model, fallback = await gateway.generate(turn, routes, charge)
            await run_in_threadpool(check, request)
            return {
                "model": model,
                "fallback": fallback,
                "output": output,
                "tool": turn.tool,
                "executed": False,
            }
        return StreamingResponse(
            gateway.events(turn, routes, charge, lambda: check(request), request.is_disconnected),
            media_type="text/event-stream",
        )
