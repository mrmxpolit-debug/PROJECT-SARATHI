# PROJECT SĀRATHI — SECURITY ARCHITECTURE & THREAT MODEL (`SAR-SEC-TM-001`)

**Version:** 1.0 (M5 Hardened Baseline + Canonical Production Model)  
**Compliance Anchor:** `SEC-001` through `SEC-010` and `MANDATORY_SAFEGUARDS` #1–#10

---

## 1. Eight-Step Policy & Execution Control Flow

Every consequential action in SĀRATHI passes through an eight-step deterministic pipeline enforced by trusted backend code:

1. **Classify & Plan:** AI Reasoning Plane outputs a structured proposal with target, explicit parameters, dependencies, and risk level (`Low` / `Medium` / `High`).
2. **Scope Evaluation:** Policy Plane checks server-side permission grants (`workspace-actions`, `session-export`, `voice-microphone`, OAuth connector scopes). Denied scopes fail immediately with `403`.
3. **Proposal Issuance & Digest Binding:** Server computes canonical `parameterDigest = SHA256(normalized(actionType, target, parameters))` and stores a single-use proposal with a 15-minute TTL.
4. **Human Inspection & Step-Up Authentication:** UI renders exact target and bound parameters; canonical high-risk actions require MFA/biometric step-up before approval.
5. **Digest & Replay Confirmation:** `POST /api/policy/confirm` verifies active session ownership, non-expired TTL (`410`), awaiting status (`409` on replay), exact `parameterDigest` (`403` on tamper), and re-checks current permission state.
6. **Execution Lease & Payload Verification:** Execution endpoint (e.g., `POST /api/policy/export`) re-verifies `proposal.status === 'confirmed'`, ensures single execution (`409` on second use), and verifies the submitted payload matches both count and SHA-256 `messagesHash` (`403` on content substitution).
7. **Post-Action Verification & Emergency Stop Check:** Before and after external connector calls, check Redis/DB `emergency_stop` abort flags and verify post-action state.
8. **Sanitized Audit Append:** Emit append-only server audit event containing action, timestamp, outcome, digest prefix, and message/scope counts—never raw private prompts, memory text, or credentials.

---

## 2. Top 10 Prioritized Threats & Mitigations

| # | Threat | STRIDE | Severity | Prototype Control Status | Canonical Production Control Target |
|---|---|---|---|---|---|
| 1 | **Indirect Prompt Injection via Documents / Web Pages** | Elevation of Privilege / Tampering | Critical | `<untrusted_external_data>` XML delimiters + 8,000-char cap + plain-text-only reader + Planner-only separation (`tests/security.test.ts` #10) | Security Guard classifier + separate unprivileged ingestion workers + origin/citation verifier |
| 2 | **AI Self-Authorization or Parameter Tampering After Approval** | Elevation / Tampering | Critical | Two-step `/api/policy/propose` + `/confirm` + SHA-256 `parameterDigest` + export `messagesHash` content verification (`403 DIGEST_MISMATCH`) | Step-up biometric/MFA tokens + signed execution leases verified by connectors |
| 3 | **Cross-Tenant Memory / Conversation Leakage** | Information Disclosure | Critical | Single-user ephemeral RAM maps isolated by Bearer token hash (`24` random bytes hashed via SHA-256) | Forced PostgreSQL `RLS` (`SET LOCAL app.current_user_id`), scoped `pgvector` filters, automated negative isolation suite |
| 4 | **Approval Token Replay or Double Execution** | Tampering / Repudiation | High | `proposal.status !== 'awaiting_approval'` returns `409`; `proposal.exportedAt` returns `409`; 15-min TTL returns `410` | Atomic PostgreSQL `UPDATE ... WHERE status = 'awaiting_approval'` + idempotency keys |
| 5 | **Sensitive Credential or Secret Exposure (Browser / Logs)** | Information Disclosure | Critical | `GEMINI_API_KEY` server-only; CSP `default-src 'self'`; `sanitizeControlText` + `appendServerAudit` omits private text (`tests/security.test.ts` #13) | KMS/Secret Manager injection, PII redaction filters before log sink, zero browser token persistence |
| 6 | **Unauthorized Microphone Capture or Recording Desync** | Privacy Violation | High | Server `voice-microphone` gate (`GET/POST /api/policy/permissions`), `Permissions-Policy: microphone=(self)`, immediate stream track stop on revocation or tab change | Native OS permission monitors, hardware indicator sync, short-lived STT WebSocket tokens |
| 7 | **Unverified Export Payload Substitution (M5 Closure)** | Tampering | High | M5 fix: `/api/policy/propose` binds `messagesHash` (SHA-256 of canonical `{role,mode,timestamp,text}`) inside `parameterDigest`; `/api/policy/export` rejects count OR content mismatch with `403` | Server-side conversation assembly from DB rows directly—zero client-supplied transcript needed |
| 8 | **Spoofed Reverse Proxy IP / Rate-Limit Bypass or Exhaustion** | Denial of Service | Medium | `TRUST_PROXY` env support, per-IP sliding window limits on `/api/session` and `/api/chat*` (`429 Retry-After`), M5 LRU eviction at `MAX_SESSIONS=2000` | Edge WAF + Redis distributed rate limiter + per-user token/cost quota guards |
| 9 | **Unauthorized External / OS Tool Execution** | Elevation of Privilege | Critical | `workspace-actions` hard-denied (`403 POLICY_DENIED`); legacy `/api/action-preview` fail-closed (`403`); Operator runs simulated-only | Threat review sign-off gate (`SEC-010`), signed local bridge certificates, strict domain/command allowlists |
| 10 | **Sensitive Payload Persistence After User Deletion Request** | Privacy / Repudiation | Medium | Ephemeral RAM only in prototype; Clear Session removes state; `memoryPaused` excludes notes (`tests/security.test.ts` #10/#11) | Transactional cascade delete across `memory_items`, `memory_embeddings`, Redis cache, and S3 objects + audit proof |

---

## 3. Incident Response & Emergency Stop Semantics

- **Emergency Stop (Implemented Prototype Simulation + Canonical Global Halt):**
  - Clicking **Emergency Stop** immediately sets aborted state on active plan steps, cancels in-flight SSE/browser speech synthesis, and records a sanitized `Blocked`/`Cancelled` audit event on the server (`POST /api/policy/operator-sim`).
  - Canonical M9+ implementation propagates the abort flag into Redis and terminates active background worker leases within 1 second.
- **Secret Rotation & Safe Errors:**
  - `AUTH_INVALID` (403) or `RATE_LIMITED` (429) surfaces sanitized guidance (`Settings > Secrets`) without dumping HTTP headers, keys, or stack traces (`SEC-009`).
