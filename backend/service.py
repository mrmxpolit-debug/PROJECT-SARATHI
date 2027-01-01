"""Single-process synthetic R1 API. No model or external provider calls."""

import hashlib
import secrets
from collections import deque
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from threading import Lock
from typing import Literal
from uuid import UUID

import jwt
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from gateway import install
from lab import AUDIENCE, ISSUER
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.exc import SQLAlchemyError
from store import query, resolve, tenant


class Challenge(BaseModel):
    model_config = ConfigDict(extra="forbid")
    purpose: Literal["login", "reset", "revoke"]
    device: UUID | None = None


class Proof(BaseModel):
    model_config = ConfigDict(extra="forbid")
    assertion: str = Field(max_length=4096)
    device: UUID | None = None


class LocalState:
    """In-memory, single-worker limits and one-time ceremonies for this lab."""

    def __init__(self):
        self.lock = Lock()
        self.requests = deque()
        self.pending = {}

    def admit(self, now):
        with self.lock:
            while self.requests and self.requests[0] <= now - timedelta(minutes=1):
                self.requests.popleft()
            if len(self.requests) >= 120:
                raise HTTPException(429)
            self.requests.append(now)

    def issue(self, now, binding):
        with self.lock:
            self.pending = {k: v for k, v in self.pending.items() if v[0] > now}
            nonce = secrets.token_urlsafe(32)
            self.pending[nonce] = (now + timedelta(minutes=2), binding)
            return nonce

    def consume(self, now, nonce, binding):
        with self.lock:
            record = self.pending.pop(nonce, None)
            if not record or record[0] <= now or record[1] != binding:
                raise HTTPException(401)


def digest_of(request):
    scheme, _, raw = request.headers.get("authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not raw or len(raw) > 128:
        raise HTTPException(401)
    return hashlib.sha256(raw.encode()).hexdigest()


def event(db, uid, now, operation):
    query(
        db,
        """INSERT INTO audit_events(user_id,occurred_at,operation)
                 VALUES(:uid,:now,:op)""",
        uid=uid,
        now=now,
        op=operation,
    )


def create_app(app_db, lookup_db, public_key, clock=lambda: datetime.now(UTC)):
    api = FastAPI(debug=False)
    api.state.cache = LocalState()
    api.state.verifier = public_key

    @api.middleware("http")
    async def boundary(request, call_next):
        try:
            if request.url.scheme != "https":
                return JSONResponse({"error": "TLS required"}, 400)
            if api.state.cache is None:
                raise HTTPException(503)
            api.state.cache.admit(clock())
            response = await call_next(request)
        except HTTPException as exc:
            response = JSONResponse({"error": "Request denied"}, exc.status_code)
        except (ConnectionError, TimeoutError):
            response = JSONResponse({"error": "Service unavailable"}, 503)
        response.headers["Cache-Control"] = "no-store"
        return response

    @api.exception_handler(RequestValidationError)
    async def invalid(request, exc):
        return JSONResponse({"error": "Invalid request"}, 422)

    @api.exception_handler(SQLAlchemyError)
    async def unavailable(request, exc):
        return JSONResponse({"error": "Service unavailable"}, 503)

    def verify(proof, purpose, digest=None):
        if api.state.verifier is None:
            raise HTTPException(503)
        try:
            claims = jwt.decode(
                proof.assertion,
                api.state.verifier,
                algorithms=["ES256"],
                issuer=ISSUER,
                audience=AUDIENCE,
                options={"require": ["exp", "iat", "sub", "nonce", "amr", "auth_time", "purpose"]},
            )
            now = clock()
            if (
                claims["purpose"] != purpose
                or claims.get("device") != (str(proof.device) if proof.device else None)
                or not isinstance(claims["nonce"], str)
                or not isinstance(claims["amr"], list)
                or "mfa" not in claims["amr"]
                or type(claims["auth_time"]) is not int
                or not 0 <= now.timestamp() - claims["auth_time"] < 300
                or claims["exp"] <= now.timestamp()
            ):
                raise HTTPException(401)
        except (jwt.InvalidTokenError, ValueError, TypeError, OverflowError):
            raise HTTPException(401) from None
        api.state.cache.consume(now, claims["nonce"], (purpose, proof.device, digest))
        uid = resolve(lookup_db, identity=claims)
        if not uid:
            raise HTTPException(401)
        return uid, datetime.fromtimestamp(claims["auth_time"], UTC)

    @contextmanager
    def locked(uid):
        # Serialize state changes per owner, then read current session/device state.
        with tenant(app_db, uid) as db:
            user = query(db, "SELECT * FROM users WHERE active FOR UPDATE").mappings().one_or_none()
            if not user or user.id != uid:
                raise HTTPException(401)
            yield db, user, clock()

    @contextmanager
    def session(request):
        digest = digest_of(request)
        uid = resolve(lookup_db, digest=digest)
        if not uid:
            raise HTTPException(401)
        with locked(uid) as (db, user, now):
            device = query(
                db,
                """UPDATE auth_sessions s SET last_seen=:now
                FROM devices d WHERE s.device_id=d.id AND s.user_id=d.user_id
                  AND s.token_hash=:digest AND s.generation=:generation
                  AND s.revoked_at IS NULL AND d.revoked_at IS NULL
                  AND s.last_seen>:idle AND s.expires_at>:now
                RETURNING s.device_id""",
                now=now,
                idle=now - timedelta(minutes=30),
                digest=digest,
                generation=user.generation,
            ).scalar_one_or_none()
            if not device:
                raise HTTPException(401)
            yield db, uid, now, digest, device

    @api.post("/v1/auth/challenge")
    def challenge(body: Challenge, request: Request):
        digest = None
        if body.purpose == "revoke":
            with session(request) as (_, _, _, digest, _):
                if not body.device:
                    raise HTTPException(400)
        if body.purpose == "reset" and body.device:
            raise HTTPException(400)
        return {"nonce": api.state.cache.issue(clock(), (body.purpose, body.device, digest))}

    @api.post("/v1/auth/login")
    def login(proof: Proof):
        uid, mfa = verify(proof, "login")
        with locked(uid) as (db, user, now):
            if (user.reset_at and mfa <= user.reset_at) or now - mfa >= timedelta(minutes=5):
                raise HTTPException(401)
            device = proof.device
            if device is None:
                device = query(
                    db, "INSERT INTO devices(user_id) VALUES(:u) RETURNING id", u=uid
                ).scalar_one()
                event(db, uid, now, "registered")
            elif not query(
                db, "SELECT id FROM devices WHERE id=:d AND revoked_at IS NULL FOR UPDATE", d=device
            ).scalar():
                raise HTTPException(403)
            raw = secrets.token_urlsafe(32)
            query(
                db,
                """INSERT INTO auth_sessions
                (user_id,device_id,token_hash,generation,last_seen,expires_at,mfa_at)
                VALUES(:u,:d,:h,:g,:now,:expires,:mfa)""",
                u=uid,
                d=device,
                h=hashlib.sha256(raw.encode()).hexdigest(),
                g=user.generation,
                now=now,
                expires=now + timedelta(hours=8),
                mfa=mfa,
            )
            event(db, uid, now, "login")
            return {"device": device, "token": raw}

    @api.get("/v1/devices")
    def devices(request: Request):
        with session(request) as (db, _, _, _, _):
            return query(db, "SELECT id FROM devices WHERE revoked_at IS NULL").scalars().all()

    @api.get("/v1/audit")
    def audit(request: Request):
        with session(request) as (db, _, _, _, _):
            return [
                dict(row)
                for row in query(
                    db,
                    """SELECT occurred_at,operation,result,correlation_id
                FROM audit_events ORDER BY occurred_at DESC, id LIMIT 200""",
                ).mappings()
            ]

    @api.post("/v1/auth/logout")
    def logout(request: Request):
        with session(request) as (db, uid, now, digest, _):
            query(
                db,
                "UPDATE auth_sessions SET revoked_at=:now WHERE token_hash=:h",
                now=now,
                h=digest,
            )
            event(db, uid, now, "logout")
        return {"ok": True}

    @api.delete("/v1/devices/{device}")
    def revoke(device: UUID, proof: Proof, request: Request):
        if proof.device != device:
            raise HTTPException(403)
        owner, mfa = verify(proof, "revoke", digest_of(request))
        with session(request) as (db, uid, now, _, _):
            if uid != owner or now - mfa >= timedelta(minutes=5):
                raise HTTPException(403)
            if not query(
                db,
                """UPDATE devices SET revoked_at=:now
                    WHERE id=:d AND revoked_at IS NULL RETURNING id""",
                now=now,
                d=device,
            ).scalar():
                raise HTTPException(403)
            query(
                db,
                """UPDATE auth_sessions SET revoked_at=:now
                      WHERE device_id=:d AND revoked_at IS NULL""",
                now=now,
                d=device,
            )
            event(db, uid, now, "device_revoked")
        return {"ok": True}

    @api.post("/v1/auth/reset")
    def reset(proof: Proof):
        uid, mfa = verify(proof, "reset")
        with locked(uid) as (db, user, now):
            if (user.reset_at and mfa <= user.reset_at) or now - mfa >= timedelta(minutes=5):
                raise HTTPException(401)
            query(db, "UPDATE users SET generation=generation+1, reset_at=:now", now=now)
            for table in ("devices", "auth_sessions"):
                query(db, f"UPDATE {table} SET revoked_at=:now WHERE revoked_at IS NULL", now=now)
            event(db, uid, now, "recovered")
        return {"ok": True}

    install(api, session)
    return api
