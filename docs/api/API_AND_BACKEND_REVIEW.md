# PROJECT SĀRATHI — API & BACKEND REVIEW (`SAR-API-REVIEW-001`)

**Version:** 1.0 (M5 Audit & Canonical `/v1` API Contract)  
**Scope:** Verified Express Prototype Endpoints (`server.ts`) vs. Canonical Python + FastAPI Target (`/v1/*`)

---

## 1. Preserved Web Prototype HTTP Surface (`server.ts`)

| Method & Route | Auth | Validation & Controls | Prototype Behavior & M5 Hardening |
|---|---|---|---|
| `GET /api/health` | Public | Safe non-secret metadata | Reports `ok`, `slice`, `model`, `provider`, `aiConfigured`, `activeProviders`, `sessionAuthRequired: true` |
| `GET /api/docs` | Public | Path confinement (`rootDir + path.sep`) | Serves static curated Markdown docs listed in `DOC_SOURCES` |
| `POST /api/session` | Public (Rate-Limited) | Per-IP sliding window (`20/min` prod, `8/min` test), `TRUST_PROXY` support, M5 LRU session touch/eviction (`MAX_SESSIONS=2000`) | Issues 24-byte random Bearer token stored as SHA-256 hash in memory; defaults `workspace-actions: false` |
| `GET /api/policy/permissions` | Bearer Session | `extractSession()` + 4h TTL | Returns active server-enforced permission flags |
| `POST /api/policy/permissions` | Bearer Session | Allowlisted permission IDs (`400`); hard-blocks `workspace-actions=true` (`403 POLICY_DENIED`) | Updates permission flag (`voice-microphone`, `session-export`, `repo-docs-read`) and appends redacted audit event |
| `POST /api/policy/propose` | Bearer Session | Action allowlist (`export-session-brief`, `clear-session-context`, `operator-plan-step`); permission check; normalized SHA-256 `parameterDigest` | M5 adds `messagesHash` binding inside `export-session-brief` parameters; 15-min TTL |
| `POST /api/policy/confirm` | Bearer Session | `404` unknown, `410` expired, `409` replay, `403` digest tamper or revoked permission | Single-use `approve` / `cancel` state transition + redacted audit |
| `POST /api/policy/export` | Bearer Session | Requires confirmed `export-session-brief`, unused (`exportedAt`), matching digest, active `session-export`, matching count **and** M5 `messagesHash` (`403 DIGEST_MISMATCH`) | Server builds sanitized Markdown brief (`MAX_MESSAGE_CHARS`, max 100 msgs) and marks proposal executed |
| `POST /api/policy/operator-sim` | Bearer Session | Strict enum `step-approved-sim` \| `step-skipped-sim` \| `emergency-stop`, clamped numeric `stepIndex`/`stepCount` (zero free-form strings) | Added in M5 so simulated Operator approvals, skips, and Emergency Stops record real server audit events |
| `GET /api/policy/audit` | Bearer Session | Session-scoped slice (max 200 entries) | Returns redacted server audit entries (`source: 'server'`); zero raw user prompts |
| `POST /api/chat` | Bearer Session + Rate Limit | `30/min` per-IP (`4/min` test), turn order (`last.role === 'user'`), `MAX_MESSAGES=24`, `MAX_MESSAGE_CHARS=4000`, `30s` timeout | Calls `AiProviderAdapter`; JSON schema lock for `operator` & `research`; untrusted wrapper for `research` |
| `POST /api/chat/stream` | Bearer Session + Rate Limit | Same validation + `clientClosed` teardown check | Emits `event: chunk` / `event: done` / `event: error` over SSE |
| `POST /api/action-preview` | Public (Fail-Closed) | Always rejects `403 CONFIRMATION_DIGEST_REQUIRED` | Legacy bypass kept permanently closed |

---

For M6, the [synthetic identity proposal](../architecture/DATABASE_AND_MEMORY_ARCHITECTURE.md) limits the options below to local test OIDC with MFA, device and session controls and redacted audit. Other sign-in methods and conversation storage are deferred.

## 2. Canonical FastAPI `/v1/*` API Blueprint (M6–M12 Target)

1. **`/v1/auth/*`:** Passkey/OIDC/Email login, MFA step-up challenge (`POST /v1/auth/step-up`), per-device registration & remote revocation (`DELETE /v1/devices/{id}`).
2. **`/v1/sessions/*` & `/v1/conversations/*`:** Paginated history, search, soft archive, explicit cascade delete (`DELETE /v1/conversations/{id}`).
3. **`/v1/assistant/turn` (SSE) & `/v1/ws/events` (WebSocket):** Bi-directional event stream carrying reasoning progress, citation grounding checks, workflow step transitions, and remote Emergency Stop pushes.
4. **`/v1/memory/*`:** CRUD (`GET/POST/PATCH/DELETE`), semantic recall (`POST /v1/memory/query`), global pause (`PATCH /v1/memory/settings`), and asynchronous deletion verification receipt (`GET /v1/memory/purge-status/{jobId}`).
5. **`/v1/research/*`:** Pre-signed encrypted upload (`POST /v1/research/files/presign`), ingestion status polling, collection management, and verified claim-citation lookup.
6. **`/v1/workflows/*` & `/v1/policy/*`:** Plan generation, 8-step proposal/confirmation, step-up tokens, standing grants (`GET/POST/DELETE /v1/policy/grants`), global kill-switch (`POST /v1/policy/emergency-stop`), and append-only audit query (`GET /v1/audit`).
7. **`/v1/connectors/*` & `/v1/bridge/*`:** OAuth link lifecycle, scoped capability manifests, and signed local desktop companion bridge heartbeats.

---

## 3. Prototype Backend Gaps Addressed vs. Deferred

- **Closed in M5 (`server.ts`):**
  1. Payload text tampering during `/api/policy/export` closed via `messagesHash` inside `parameterDigest`.
  2. Session eviction corrected from FIFO insertion order to LRU touch on `extractSession()`.
  3. Simulated Operator controls (`Approve Step`, `Skip`, `Emergency Stop`) promoted from client-only React state into sanitized server audit events (`POST /api/policy/operator-sim`).
- **Deferred to Canonical M6–M11:** Multi-user JWT/OIDC/MFA, Redis distributed rate-limiting, PostgreSQL + `pgvector` + RLS persistence, async ingestion/execution workers, and real OAuth/desktop bridges.
