"""Account-scoped monthly reservations for the synthetic gateway."""

from alembic import op

revision = "m7_001"
down_revision = "m6_001"


def upgrade():
    op.execute("""
    CREATE TABLE usage_quotas (
        user_id uuid NOT NULL REFERENCES users,
        period_month date NOT NULL CHECK (extract(day from period_month)=1),
        tokens_reserved integer NOT NULL CHECK(tokens_reserved BETWEEN 0 AND 10000),
        credits_reserved integer NOT NULL CHECK(credits_reserved BETWEEN 0 AND 15000),
        attempts integer NOT NULL CHECK(attempts>0),
        PRIMARY KEY(user_id,period_month)
    );
    ALTER TABLE usage_quotas ENABLE ROW LEVEL SECURITY;
    ALTER TABLE usage_quotas FORCE ROW LEVEL SECURITY;
    CREATE POLICY tenant ON usage_quotas TO m6_app,m6_retention,m6_migrate
      USING (user_id::text=current_setting('app.current_user_id',true))
      WITH CHECK (user_id::text=current_setting('app.current_user_id',true));
    GRANT SELECT,INSERT,UPDATE(tokens_reserved,credits_reserved,attempts)
        ON usage_quotas TO m6_app;
    GRANT SELECT,DELETE ON usage_quotas TO m6_retention;
    """)


def downgrade():
    op.execute("DROP TABLE usage_quotas")
