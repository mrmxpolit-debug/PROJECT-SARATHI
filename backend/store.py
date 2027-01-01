from contextlib import contextmanager
from pathlib import Path
from uuid import UUID

from alembic import command
from alembic.config import Config
from sqlalchemy import text


def query(db, sql, **params):
    return db.execute(text(sql), params)


def migrate(engine, up=True):
    cfg = Config()
    cfg.set_main_option("script_location", str(Path(__file__).parent / "migrations"))
    with engine.begin() as db:
        cfg.attributes["connection"] = db
        if up:
            command.upgrade(cfg, "head")
        else:
            command.downgrade(cfg, "base")


@contextmanager
def tenant(engine, owner):
    with engine.begin() as db:
        query(db, "SELECT set_config('app.current_user_id', :uid, true)", uid=str(UUID(str(owner))))
        yield db


def resolve(engine, *, identity=None, digest=None):
    with engine.begin() as db:
        if identity:
            query(
                db,
                """SELECT set_config('app.issuer', :issuer, true),
                         set_config('app.subject', :subject, true)""",
                issuer=identity["iss"],
                subject=identity["sub"],
            )
            return query(db, "SELECT id FROM users").scalar_one_or_none()
        query(db, "SELECT set_config('app.digest', :value, true)", value=digest)
        return query(db, "SELECT user_id FROM auth_sessions").scalar_one_or_none()


def purge(engine, uid, now, teardown=False):
    counts = {}
    with tenant(engine, uid) as db:
        filters = {
            "auth_sessions": """revoked_at IS NOT NULL OR expires_at <= :now
                             OR last_seen <= :now - interval '30 minutes'""",
            "audit_events": "occurred_at <= :now - interval '30 days'",
        }
        if teardown:
            filters = dict.fromkeys([*filters, "usage_quotas", "devices", "users"], "true")
        for table, condition in filters.items():
            counts[table] = query(db, f"DELETE FROM {table} WHERE {condition}", now=now).rowcount
            if query(db, f"SELECT count(*) FROM {table} WHERE {condition}", now=now).scalar():
                raise RuntimeError("Retention verification failed")
    return counts
