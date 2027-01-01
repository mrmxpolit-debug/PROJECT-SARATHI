"""R1 isolated identity store. Roles are supplied by the lab launcher."""

from alembic import op

revision = "m6_001"
down_revision = None


def upgrade():
    op.execute("""
    CREATE TABLE users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        issuer text NOT NULL, subject text NOT NULL,
        active boolean NOT NULL DEFAULT true,
        generation bigint NOT NULL DEFAULT 0,
        reset_at timestamptz,
        UNIQUE(issuer, subject)
    );
    CREATE TABLE devices (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users,
        revoked_at timestamptz,
        UNIQUE(user_id,id)
    );
    CREATE TABLE auth_sessions (
        token_hash text PRIMARY KEY CHECK (length(token_hash)=64),
        user_id uuid NOT NULL REFERENCES users,
        device_id uuid NOT NULL,
        generation bigint NOT NULL,
        last_seen timestamptz NOT NULL, expires_at timestamptz NOT NULL,
        mfa_at timestamptz NOT NULL, revoked_at timestamptz,
        FOREIGN KEY(user_id,device_id) REFERENCES devices(user_id,id)
    );
    CREATE INDEX session_owner ON auth_sessions(user_id, device_id);
    CREATE TABLE audit_events (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users,
        occurred_at timestamptz NOT NULL,
        operation text NOT NULL CHECK (operation IN
          ('registered','login','logout','device_revoked','recovered')),
        result text NOT NULL DEFAULT 'committed' CHECK (result='committed'),
        correlation_id uuid NOT NULL DEFAULT gen_random_uuid()
    );
    CREATE INDEX event_owner ON audit_events(user_id, occurred_at);
    GRANT SELECT ON users, devices, auth_sessions, audit_events TO m6_app;
    GRANT UPDATE(generation,reset_at) ON users TO m6_app;
    GRANT INSERT ON devices,auth_sessions TO m6_app;
    GRANT UPDATE(revoked_at) ON devices TO m6_app;
    GRANT UPDATE(last_seen,revoked_at) ON auth_sessions TO m6_app;
    GRANT INSERT(user_id,operation,occurred_at) ON audit_events TO m6_app;
    GRANT SELECT(id,issuer,subject) ON users TO m6_lookup;
    GRANT SELECT(user_id,token_hash) ON auth_sessions TO m6_lookup;
    GRANT SELECT,DELETE ON users,devices,auth_sessions,audit_events TO m6_retention;
    """)
    for table in ("users", "devices", "auth_sessions", "audit_events"):
        owner = "id" if table == "users" else "user_id"
        rule = f"{owner}::text = current_setting('app.current_user_id', true)"
        op.execute(f"""
        ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;
        ALTER TABLE {table} FORCE ROW LEVEL SECURITY;
        CREATE POLICY tenant ON {table} TO m6_app, m6_retention, m6_migrate
            USING ({rule}) WITH CHECK ({rule});
        """)
    op.execute("""
    CREATE POLICY principal ON users FOR SELECT TO m6_lookup
      USING (issuer=current_setting('app.issuer',true)
             AND subject=current_setting('app.subject',true));
    CREATE POLICY token ON auth_sessions FOR SELECT TO m6_lookup
      USING (token_hash=current_setting('app.digest',true));
    """)


def downgrade():
    for table in ("audit_events", "auth_sessions", "devices", "users"):
        op.execute(f"DROP TABLE {table}")
