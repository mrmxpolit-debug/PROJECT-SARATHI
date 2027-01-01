import asyncio
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Event

import pytest
from gateway import FixtureAdapter, Model, Unavailable, registry
from opentelemetry.sdk.trace.export import SimpleSpanProcessor
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
from store import query, tenant
from test_m6 import headers, login

URL = "/v1/assistant/turn"
USAGE = "/v1/assistant/usage"


def turn(l, s, stream=False, **data):
    return l.client.post(
        URL, params={"stream": stream}, headers=headers(s), json={"fixture": "study", **data}
    )


def usage(l, s):
    return l.client.get(USAGE, headers=headers(s)).json()


class Probe(FixtureAdapter):
    def __init__(self, behavior, model=None):
        super().__init__(model or registry()[0].model)
        self.behavior = behavior
        self.calls = 0
        self.cancelled = Event()

    async def generate(self, turn):
        self.calls += 1
        if self.behavior == "hang":
            try:
                await asyncio.sleep(60)
            finally:
                self.cancelled.set()
        if isinstance(self.behavior, Exception):
            raise self.behavior
        return self.behavior


def test_authenticated_capability_routing(lab):
    s = login(lab)
    assert turn(lab, None).status_code == 401
    assert turn(lab, s).json()["model"] == "fixture-small"
    assert turn(lab, s, mode="research").json()["model"] == "fixture-plus"
    assert usage(lab, s)["spend_usd"] == 0
    assert usage(lab, s)["attempts"] == 2


def test_sse_and_tool_contract(lab):
    s = login(lab)
    tools = lab.client.get("/v1/assistant/tools", headers=headers(s)).json()
    assert tools["outline"]["execution"] is False
    r = turn(lab, s, True, mode="operator", tool="outline", fixture="travel")
    assert r.headers["content-type"].startswith("text/event-stream")
    assert r.text.count("event: chunk") > 1
    assert r.text.index("event: proposal") < r.text.index("event: done")
    assert '"executed": false' in r.text and '"topic": "travel"' in r.text


def test_reject_unknown_fields_and_unapproved_tools(lab):
    s = login(lab)
    for args in [{"prompt": "private"}, {"tool": "outline"}, {"tool": "send"}, {"max_tokens": 999}]:
        assert turn(lab, s, **args).status_code == 422
    assert usage(lab, s)["attempts"] == 0


def test_no_paid_or_unsupported_routes(lab):
    s = login(lab)
    for model in [
        Model("external", frozenset({"streaming", "structured"}), 1, synthetic=False),
        Model("missing", frozenset(), 1),
        Model("offline", registry()[0].model.capabilities, 1, configured=False),
    ]:
        provider = Probe({}, model)
        lab.api.state.gateway.providers = (provider,)
        assert turn(lab, s).status_code == 502
        assert provider.calls == 0
    assert usage(lab, s)["attempts"] == 0


@pytest.mark.parametrize("failure", [Unavailable(), "hang"])
def test_transient_fallback(lab, failure):
    s = login(lab)
    g = lab.api.state.gateway
    g.timeout = 0.03
    probe = Probe(failure)
    g.providers = (probe, registry()[1])
    r = turn(lab, s, True)
    assert r.text.startswith("event: fallback") and r.text.count("event: done") == 1
    assert usage(lab, s)["attempts"] == 2 and probe.calls == 1
    if failure == "hang":
        assert probe.cancelled.is_set()


def test_timeout(lab):
    s = login(lab)
    g = lab.api.state.gateway
    g.timeout = 0.03
    g.providers = (Probe("hang"),)
    r = turn(lab, s)
    assert r.status_code == 504 and r.json()["detail"] == "PROVIDER_TIMEOUT"
    assert g.providers[0].cancelled.is_set()


def test_stream_cancellation(lab):
    from gateway import Turn

    g = lab.api.state.gateway
    provider = Probe("hang")

    async def simulate():
        async def disconnected():
            return provider.calls > 0

        frames = [
            x async for x in g.events(Turn(fixture="study"), [provider], None, None, disconnected)
        ]
        assert not frames

    asyncio.run(simulate())
    assert provider.cancelled.is_set()


def test_invalid_output_and_telemetry_redaction(lab):
    s = login(lab)
    g = lab.api.state.gateway
    spans = InMemorySpanExporter()
    g.tracing.add_span_processor(SimpleSpanProcessor(spans))
    for value in [
        RuntimeError("private-marker"),
        {"text": "private-marker", "execute": True},
        {"text": "private-marker", "proposal": {"topic": "travel", "sections": 10}},
        {"text": "private-marker" * 11},
    ]:
        g.providers = (Probe(value),)
        r = turn(lab, s, True)
        assert "event: error" in r.text and "event: done" not in r.text
        assert "private-marker" not in r.text
    recorded = spans.get_finished_spans()
    assert len(recorded) == 4 and len(g.spans.window) == 4
    for span in recorded:
        assert set(span.attributes) == {"mode", "route_index", "output_limit", "outcome"}
        assert not span.events and "private-marker" not in span.to_json()


def set_limit(l, tokens, credits):
    with tenant(l.app, l.uid) as db:
        query(
            db,
            """INSERT INTO usage_quotas VALUES(:uid,:p,:t,:c,1)""",
            uid=l.uid,
            p=l.now.date().replace(day=1),
            t=tokens,
            c=credits,
        )


@pytest.mark.parametrize("tokens,credits", [(10000, 100), (100, 15000)])
def test_monthly_limits_and_isolation(lab, tokens, credits):
    a = login(lab)
    b = login(lab, sub="fixture-b")
    set_limit(lab, tokens, credits)
    probe = Probe({"text": "ok"})
    lab.api.state.gateway.providers = (probe,)
    assert turn(lab, a).status_code == 429 and probe.calls == 0
    assert usage(lab, b)["attempts"] == 0
    assert turn(lab, b).status_code == 200
    with tenant(lab.app, lab.other) as db:
        assert (
            query(db, "SELECT count(*) FROM usage_quotas WHERE user_id=:u", u=lab.uid).scalar() == 0
        )
    lab.now += timedelta(days=32)
    # Query the new accounting period without reusing an expired session.
    with tenant(lab.app, lab.uid) as db:
        from gateway import Turn, reserve

        reserve(db, lab.uid, lab.now, Turn(fixture="study"), probe.model)
        assert query(db, "SELECT count(*) FROM usage_quotas").scalar() == 2


def test_fallback_must_reserve(lab):
    s = login(lab)
    set_limit(lab, 9750, 0)
    second = Probe({"text": "ok"}, registry()[1].model)
    lab.api.state.gateway.providers = (Probe(Unavailable()), second)
    assert turn(lab, s).status_code == 429
    assert second.calls == 0 and usage(lab, s)["attempts"] == 2


def test_concurrent_last_reservation(lab):
    s = login(lab)
    set_limit(lab, 9750, 0)
    probe = Probe({"text": "ok"})
    lab.api.state.gateway.providers = (probe,)
    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(lambda _: turn(lab, s).status_code, range(2))) == [200, 429]
    assert probe.calls == 1


def test_revoked_session_cannot_generate(lab):
    s = login(lab)
    lab.client.post("/v1/auth/logout", headers=headers(s)).raise_for_status()
    assert turn(lab, s).status_code == 401
