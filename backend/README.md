# M6 · Synthetic identity lab

This is the isolated [SAR-G0-R1](../docs/gate0/README.md) backend. It serves no real accounts. The existing React/Vite/Express workspace remains independent and keeps its current session behavior. No cloud identity, model, billing or production database connection is needed.

## Reproduce from the repository root

Use Linux or WSL2 as a non-root user with Python 3.12, PostgreSQL 16 server binaries, OpenSSL, Node 24.24 and Bun 1.5. Use an isolated temporary directory on an encrypted development volume. The lab cannot attest host disk encryption. It initializes a fresh database for each run and never accepts an external DSN.

```bash
export PATH="/usr/lib/postgresql/16/bin:$PATH"
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python -m pip check
bun install --frozen-lockfile
npm test
npm run lint
npm run build
bun audit
python -m pytest -v backend
python backend/demo.py
```

The demo boots PostgreSQL and Uvicorn on temporary loopback ports with verified TLS certificates. It signs in on two devices, confirms revocation, checks that only the second still works, reads the audit trail and shuts down. It prints no credentials. Run it again to reset the fixtures.

## Interfaces and trust boundary

[service.py](service.py) exposes a FastAPI factory. The [test issuer](issuer.py) signs synthetic identity assertions with an ephemeral key. MFA and recovery are issuer claims in this simulation. It does not provide real enrollment, recovery delivery or production identity federation. Only the public key reaches the API. The single-process challenge store and 120 requests per minute lab-wide limit are local. No shared cache is required.

| Endpoint | Behavior |
|---|---|
| POST /v1/auth/challenge | Issue a two-minute single-use nonce scoped to the operation and optional device. Revocation also binds the current session. |
| POST /v1/auth/login | Verify issuer, audience, signature, time, nonce and MFA. Register a new device or reuse an owned active one. |
| GET /v1/devices | List the current account's active device IDs. |
| DELETE /v1/devices/{device} | Require recent MFA and a target-specific signed confirmation. End every session on that device. |
| POST /v1/auth/logout | End the calling session. |
| POST /v1/auth/reset | Require a signed reset event. Advance the account generation, revoke devices and end sessions. |
| GET /v1/audit | Return up to 200 sanitized account events. |

[Migration m6_001](migrations/versions/initial.py) creates users, devices, auth_sessions and audit_events with forced RLS. The lookup role resolves a verified subject or token hash. The application and retention worker use transaction-local ownership. Account locks serialize session changes. Idle, absolute and MFA windows are 30 minutes, eight hours and five minutes. pgvector, persistent conversations and document processing remain outside this four-table slice.

## Evidence and rollback

[Tests](test_m6.py) follow the [acceptance matrix](../docs/gate0/PRD.md). T01–T04 cover identity, ownership, session boundaries and confirmed device removal. T05–T08 cover tenant isolation, audit rollback, retention and recovery. T09 compares migrations and policies after downgrade and upgrade. T10 starts the existing web server with AI disabled. T11 exercises TLS, bounded requests and dependency failures. T12 pauses an already submitted request before acquiring its account lock and verifies rejection after revocation.

The dedicated retention role removes expired sessions and old events. Tests exercise the deadlines with a controlled clock. Normal teardown purges fixture data immediately and destroys the temporary database and certificates. A failed cleanup fails the run. No persistent scheduler or backup service is deployed. On interruption, stop the isolated lab, confirm its temporary files have been removed and rerun on fresh fixtures. For rollback testing use T09 only on the disposable cluster. The web server never migrates its own data.

## M7 synthetic orchestration

The same setup and demo above now include [the gateway](gateway.py). The four M6 identity tables remain in place. Migration m7_001 adds a fifth table, usage_quotas, under forced row-level security. The independent Express workspace still uses its existing adapter. No live model, Redis service or billing credentials are needed.

After obtaining an M6 session, send an authenticated POST to `/v1/assistant/turn` with this synthetic request.

```json
{"mode":"operator","fixture":"study","tool":"outline","max_tokens":128}
```

Only study and travel fixtures are accepted. Companion uses the lower-cost capable model first. Research and outline proposals require the richer fixture model. GET `/v1/assistant/tools` describes the proposal schema. No tool executes. Use `?stream=false` for JSON. The default SSE response validates the entire structured result before releasing text chunks. A fallback notice can precede the chunks. Streams finish with done or a sanitized error. Disconnecting cancels pending stream generation. Only a timeout or transient unavailability permits another eligible route, with a two-second ceiling per attempt.

GET `/v1/assistant/usage` returns the current account's UTC month. The lab reserves one synthetic token per serialized input byte plus the requested maximum output bytes. Models cost one or two simulated credits per token. Monthly limits are 10,000 tokens and 15,000 credits per account. PostgreSQL atomically reserves each attempt before generation, including fallback. Failed or cancelled attempts retain reservations to bound retries. These are test units, with zero monetary spend. Quotas are destroyed with the fixture. The local OpenTelemetry window retains the latest 128 sets of numeric and categorical attributes only.

See [M7 tests](test_m7.py). To roll back in the disposable lab, stop the service, drop the fixture cluster and recreate it from the M6 revision. The migration test also checks downgrade and re-upgrade. No existing web storage changes.
