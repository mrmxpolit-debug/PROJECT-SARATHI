import json
import os
import socket
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from pathlib import Path
from threading import Event
from types import SimpleNamespace
from urllib.request import urlopen

import pytest
from fastapi.testclient import TestClient
from issuer import FixtureIssuer
from lab import cluster, seed
from service import create_app
from sqlalchemy import event
from sqlalchemy.exc import DBAPIError
from store import migrate, purge, query, tenant


@pytest.fixture(scope="module")
def engines():
    with cluster() as engines:
        migrate(engines["m6_migrate"])
        yield engines


@pytest.fixture
def lab(engines):
    l = SimpleNamespace(**{k.removeprefix("m6_"): v for k, v in engines.items()})
    l.ids = seed(l.migrate)
    l.uid, l.other = l.ids.values()
    l.issuer = FixtureIssuer()
    l.now = datetime.now(UTC) + timedelta(seconds=2)
    l.api = create_app(l.app, l.lookup, l.issuer.key.public_key(), lambda: l.now)
    with TestClient(l.api, base_url="https://lab.invalid") as client:
        l.client = client
        yield l
    for uid in l.ids.values():
        purge(l.retention, uid, l.now, teardown=True)


def headers(s):
    return {"Authorization": "Bearer " + s["token"]} if s else {}


def proof(l, purpose="login", device=None, s=None, sub="fixture-a", **claims):
    res = l.client.post(
        "/v1/auth/challenge", headers=headers(s), json={"purpose": purpose, "device": device}
    )
    assert res.status_code == 200, res.text
    assertion = l.issuer.issue(res.json()["nonce"], sub, purpose, device, **claims)
    return {"assertion": assertion, "device": device}


def login(l, **kw):
    r = l.client.post("/v1/auth/login", json=proof(l, **kw))
    assert r.status_code == 200, r.text
    return r.json()


def devices(l, s):
    return l.client.get("/v1/devices", headers=headers(s))


def revoke(l, actor, target, confirmation):
    return l.client.request(
        "DELETE", "/v1/devices/" + target["device"], headers=headers(actor), json=confirmation
    )


def test_T01_synthetic_mfa(lab):
    l = lab
    assert l.client.post("/v1/auth/login", json={}).status_code == 422
    for changes in [{"exp": 1}, {"aud": "other"}, {"amr": []}, {"iss": "other"}]:
        assert l.client.post("/v1/auth/login", json=proof(l, **changes)).status_code == 401
    with tenant(l.app, l.uid) as db:
        assert query(db, "SELECT count(*) FROM auth_sessions").scalar() == 0
    p = proof(l)
    assert l.client.post("/v1/auth/login", json=p).status_code == 200
    assert l.client.post("/v1/auth/login", json=p).status_code == 401


def test_T02_owner(lab):
    a, b = login(lab), login(lab, sub="fixture-b")
    assert devices(lab, a).json() == [a["device"]]
    r = lab.client.post("/v1/auth/login", json=proof(lab, device=b["device"]))
    assert r.status_code == 403


def test_T03_deadlines_and_logout(lab):
    a, b, c = login(lab), login(lab), login(lab)
    assert lab.client.post("/v1/auth/logout", headers=headers(c)).status_code == 200
    assert devices(lab, c).status_code == 401
    start = lab.now
    for minute in range(20, 480, 20):
        lab.now = start + timedelta(minutes=minute)
        assert devices(lab, b).status_code == 200
        if minute == 20:
            lab.now = start + timedelta(minutes=30)
            assert devices(lab, a).status_code == 401
    lab.now = start + timedelta(hours=8)
    assert devices(lab, b).status_code == 401


def test_T04_revoke(lab):
    a = login(lab)
    second, b = login(lab, device=a["device"]), login(lab)
    p = proof(lab, "revoke", a["device"], b)
    old = proof(lab, "revoke", a["device"], b, auth_time=int(lab.now.timestamp()) - 300)
    assert revoke(lab, b, a, old).status_code == 401
    assert revoke(lab, b, b, p).status_code == 403
    assert revoke(lab, b, a, p).status_code == 200
    assert revoke(lab, b, a, p).status_code == 401
    for s in (a, second):
        assert devices(lab, s).status_code == 401
    assert devices(lab, b).json() == [b["device"]]
    events = lab.client.get("/v1/audit", headers=headers(b)).json()
    assert sum(row["operation"] == "device_revoked" for row in events) == 1


def test_T05_forced_rls_and_worker_reuse(lab):
    login(lab)
    b = login(lab, sub="fixture-b")
    for role in (lab.app, lab.retention):
        with tenant(role, lab.uid) as db:
            pid = query(db, "SELECT pg_backend_pid()").scalar()
            for table in ("users", "devices", "auth_sessions", "audit_events"):
                key = "id" if table == "users" else "user_id"
                assert query(db, f"SELECT DISTINCT {key} FROM {table}").scalars().all() == [lab.uid]
        with pytest.raises(RuntimeError), tenant(role, lab.other) as db:
            assert query(db, "SELECT id FROM users").scalar() == lab.other
            raise RuntimeError("fixture rollback")
        with role.begin() as db:
            assert query(db, "SELECT pg_backend_pid()").scalar() == pid
            for value in (None, "invalid"):
                if value:
                    query(db, "SELECT set_config('app.current_user_id',:v,true)", v=value)
                for table in ("users", "devices", "auth_sessions", "audit_events"):
                    assert query(db, f"SELECT count(*) FROM {table}").scalar() == 0
    with tenant(lab.app, lab.uid) as db:
        assert (
            query(db, "UPDATE users SET generation=generation+1 WHERE id=:u", u=lab.other).rowcount
            == 0
        )
        assert (
            query(
                db, "UPDATE auth_sessions SET revoked_at=now() WHERE user_id=:u", u=lab.other
            ).rowcount
            == 0
        )
        assert (
            query(db, "UPDATE devices SET revoked_at=now() WHERE id=:d", d=b["device"]).rowcount
            == 0
        )
    with pytest.raises(DBAPIError), tenant(lab.app, lab.uid) as db:
        query(db, "INSERT INTO devices(user_id) VALUES(:u)", u=lab.other)
    with pytest.raises(DBAPIError), tenant(lab.app, lab.uid) as db:
        query(
            db,
            """INSERT INTO auth_sessions SELECT repeat('a',64),user_id,:d,
                      generation,last_seen,expires_at,mfa_at,NULL FROM auth_sessions""",
            d=b["device"],
        )


def test_T06_atomic_audit(lab):
    a = login(lab)
    for stmt in ["DELETE FROM audit_events", "UPDATE audit_events SET result='committed'"]:
        with pytest.raises(DBAPIError), tenant(lab.app, lab.uid) as db:
            query(db, stmt)
    with lab.migrate.begin() as db:
        query(db, "REVOKE INSERT(user_id,operation,occurred_at) ON audit_events FROM m6_app")
    try:
        assert lab.client.post("/v1/auth/logout", headers=headers(a)).status_code == 503
        assert devices(lab, a).status_code == 200
    finally:
        with lab.migrate.begin() as db:
            query(db, "GRANT INSERT(user_id,operation,occurred_at) ON audit_events TO m6_app")
    events = lab.client.get("/v1/audit", headers=headers(a)).json()
    assert {row["operation"] for row in events} == {"registered", "login"}


def test_T07_retention(lab, caplog):
    canary = "fictional-private-marker"
    p = proof(lab, extra=canary)
    s = lab.client.post("/v1/auth/login", json=p).json()
    exported = lab.client.get("/v1/audit", headers=headers(s)).text
    with tenant(lab.app, lab.uid) as db:
        stored = str(query(db, "SELECT * FROM auth_sessions").all())
    for marker in (canary, s["token"], p["assertion"]):
        assert marker not in exported + caplog.text + stored
    assert purge(lab.retention, lab.uid, lab.now + timedelta(hours=1))["auth_sessions"] == 1
    assert purge(lab.retention, lab.uid, lab.now + timedelta(days=30))["audit_events"] == 2


def test_T08_recovery(lab):
    a, b = login(lab), login(lab)
    bad = lab.client.post("/v1/auth/reset", json=proof(lab))
    assert bad.status_code == 401 and "fixture" not in bad.text
    stale = proof(lab)
    assert lab.client.post("/v1/auth/reset", json=proof(lab, "reset")).status_code == 200
    for s in (a, b):
        assert devices(lab, s).status_code == 401
    assert lab.client.post("/v1/auth/login", json=stale).status_code == 401
    lab.now += timedelta(seconds=2)
    fresh = login(lab, auth_time=int(lab.now.timestamp()))
    assert devices(lab, fresh).json() == [fresh["device"]]


def test_T09_migrations(engines):
    engine = engines["m6_migrate"]

    def snapshot():
        with engine.begin() as db:
            return [
                query(db, sql).all()
                for sql in (
                    "SELECT version_num FROM alembic_version",
                    """SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint
                   WHERE connamespace='public'::regnamespace ORDER BY 1,2""",
                    """SELECT tablename,policyname,roles,qual,with_check FROM pg_policies
                   WHERE schemaname='public' ORDER BY 1,2""",
                    """SELECT relname FROM pg_class WHERE relrowsecurity AND relforcerowsecurity
                   AND relnamespace='public'::regnamespace ORDER BY 1""",
                )
            ]

    before = snapshot()
    assert len(before[3]) == 4 and len(before[2]) == 6
    seed(engine)
    migrate(engine, False)
    with engine.begin() as db:
        assert query(db, "SELECT to_regclass('public.users')").scalar() is None
        assert not query(db, "SELECT version_num FROM alembic_version").all()
    migrate(engine)
    assert snapshot() == before


def test_T10_independent_web(lab):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    env = {
        "PATH": os.environ["PATH"],
        "NODE_ENV": "production",
        "PORT": str(port),
        "GEMINI_API_KEY": "",
    }
    proc = subprocess.Popen(["node", "server.ts"], cwd=Path(__file__).resolve().parents[1], env=env)
    try:
        for _ in range(80):
            try:
                with urlopen(f"http://127.0.0.1:{port}/api/health", timeout=1) as r:
                    assert json.load(r)["aiConfigured"] is False
                break
            except OSError:
                time.sleep(0.1)
        else:
            pytest.fail("Prototype failed to start")
        assert devices(lab, login(lab)).status_code == 200
    finally:
        proc.terminate()
        proc.wait(timeout=5)


def test_T11_boundaries(lab, monkeypatch):
    l = lab
    with l.app.begin() as db:
        assert query(db, "SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()").scalar()
    assert l.client.get("http://lab.invalid/v1/devices").status_code == 400
    p = proof(l)
    l.api.state.verifier = None
    assert l.client.post("/v1/auth/login", json=p).status_code == 503
    l.api.state.verifier = l.issuer.key.public_key()
    s = login(l)
    cache = l.api.state.cache
    l.api.state.cache = None
    assert devices(l, s).status_code == 503
    l.api.state.cache = cache

    def offline(*args):
        raise ConnectionError("private fixture diagnostic")

    with monkeypatch.context() as m:
        m.setattr(l.app, "begin", offline)
        response = devices(l, s)
        assert response.status_code == 503 and "private" not in response.text
    assert devices(l, s).status_code == 200
    for _ in range(121):
        response = devices(l, None)
    assert response.status_code == 429


def test_T12_stale_write(lab):
    a, b = login(lab), login(lab)
    p = proof(lab, "revoke", a["device"], b)
    waiting, resume = Event(), Event()

    def pause_before_lock(conn, cursor, statement, params, ctx, many):
        if "FROM users WHERE active FOR UPDATE" in statement and not waiting.is_set():
            waiting.set()
            assert resume.wait(8)

    event.listen(lab.app, "before_cursor_execute", pause_before_lock)
    try:
        with ThreadPoolExecutor(1) as pool:
            pending = pool.submit(lab.client.post, "/v1/auth/logout", headers=headers(a))
            try:
                assert waiting.wait(5)
                assert revoke(lab, b, a, p).status_code == 200
            finally:
                resume.set()
            assert pending.result(timeout=5).status_code == 401
    finally:
        event.remove(lab.app, "before_cursor_execute", pause_before_lock)
    assert "logout" not in lab.client.get("/v1/audit", headers=headers(b)).text
