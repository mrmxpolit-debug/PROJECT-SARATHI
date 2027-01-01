# PROJECT SĀRATHI — Master Upgrade Roadmap (`M0–M14`)

**Document ID:** `SAR-ROADMAP-MASTER-001`  
**Governance Rule:** Milestones advance strictly on reproduced code, test, security, and documentation evidence. Never advance based on UI mockups alone.

---

## Completed / Hardened Prototype Baseline (`M0–M4` + `M5` Web Stabilization)

| Milestone | Scope | Current Evidence & Limitations |
|---|---|---|
| `M0` | Governance baseline, `ADR-001`–`ADR-008`, `SAR-CAP-001`, strict TypeScript | Web governance docs/ADRs implemented; canonical repository confirmed. Original records unavailable and R1 replacement approved for the first slice. |
| `M1` | Bearer auth, rate limiting, `AiProviderAdapter`, CSP, `TRUST_PROXY` | Implemented & verified in `server.ts` / `tests/security.test.ts` (ephemeral RAM only). |
| `M2` | 3-mode SSE workspace, server+browser mic permissions, `SpeechSynthesis`, `⌘+1–5`, `⌘K`, lazy chunks | Active in React/Vite prototype; English UI only; browser `SpeechRecognition` is `Experimental`. |
| `M3` | Operator simulated step workflow, Emergency Stop, `.txt/.md/.csv/.json` reader, `/api/policy/export`, `/api/policy/audit` | Simulated Operator + verified export active; OS/browser execution hard-blocked (`403`). |
| `M4` | Readiness matrix, security regression suite, strict `tsc`, code-split `vite build`, `bun audit`, live HTTP checks | Web prototype verified (`13+` tests, 0 TS errors, 0 CVEs); 0/5 native OS targets built. |

---

## Production Development Roadmap (`M5–M14`)

### `M5` — Production Architecture & Security Readiness *(Closed 1 January 2027 under [G1–G4](../gate0/README.md))*
- **Requirements:** Complete 16 authoritative Part K documents, formalize threat model, finalize diagrams, lock `ADR-001`–`ADR-008`, resolve prototype security/state regressions (`messagesHash` export binding, `CompanionView` state preservation, LRU session eviction, server-audited simulated steps).
- **Dependencies:** `M0–M4` verification baseline.
- **Exit Criteria:** All 16 docs authored & consistent; prototype test suite green (`npm test`, `npm run lint`, `npm run build`, `bun audit`); founder approval on `ADR-001` & `M6` database blueprint.
- **Rollback:** Prototype code fixes are isolated and reversible without affecting future `backend/` or `apps/flutter-app/` scaffolding.

### `M6` — Identity, PostgreSQL & FastAPI Backend Foundation *([Synthetic checks passed 1 January 2027](../ROADMAP.md))*
- **Requirements:** Scaffold `backend/` (`Python 3.12 + FastAPI`), Alembic migrations, PostgreSQL 16 (vector storage deferred to M8), forced RLS (`SET LOCAL app.current_user_id`), user accounts, MFA, device registration/revocation, and immutable `audit_events`.
- **Dependencies:** [Gate 0 disposition, M5 schema and threat review](../gate0/README.md) and separate founder kickoff. Kickoff recorded separately after F10. See the [lab](../../backend/README.md).
- **Acceptance Criteria:** Automated cross-tenant negative RLS tests demonstrate `0%` cross-user leakage; auth revocation immediately invalidates sessions; Alembic `upgrade`/`downgrade` verified.
- **Rollback:** Versioned Alembic down-migrations and isolated FastAPI deployment alongside preserved web prototype.

### `M7` — AI Orchestration Foundation · [Synthetic checks passed 1 January 2027](../ROADMAP.md)
- **Requirements:** Python `AiProviderAdapter` registry, multi-model router, capability flags, streaming SSE, tool registry contracts, schema validation, token/cost budget ledger, and redacted OpenTelemetry spans.
- **Dependencies:** `M6` backend and PostgreSQL quota ledger. Redis is deferred in the synthetic lab.
- **Acceptance Criteria:** Mock + contract tests pass fallback, timeout, cancellation, and budget-ceiling enforcement (`0` unapproved spend).

### `M8` — Companion & Persistent Memory
- **Requirements:** Durable `conversations` and `messages`, temporary/non-retained chat flag, persistent `memory_items` with provenance, sensitivity labels, review/edit/pin/pause UI, and transactional deletion propagation across SQL, `pgvector`, and caches.
- **Dependencies:** `M6`, `M7`.
- **Acceptance Criteria:** Paused memories excluded from prompts; hard deletion leaves 0 residual SQL/vector hits.

### `M9` — Research & Knowledge Intelligence
- **Requirements:** Durable job queue for document ingestion (PDF, DOCX, Markdown, CSV), sanitized text extraction, chunking, `pgvector` embeddings, metadata ACL filtering, contradiction surfacing, and citation verification.
- **Dependencies:** `M6`, `M7`, `M8`.
- **Acceptance Criteria:** Prompt-injection payloads inside ingested PDFs never escalate tool permissions; citations map deterministically to stored `source_chunks`.

### `M10` — Secure Operator & First Authorized Connector
- **Requirements:** Canonical 8-step Policy Plane (`Intent -> Risk -> Permission -> Policy -> Approval -> Scoped Exec -> Verify -> Audit`), single-use `SELECT FOR UPDATE` execution tokens, backend-enforced Emergency Stop (`< 500ms` halt), and first scoped connector (e.g., sandboxed browser or read-only workspace integration).
- **Dependencies:** `M6`, `M7`, M10 formal threat-model sign-off (`SEC-010`).
- **Acceptance Criteria:** Replay/tampered-digest/unauthorized-origin attempts fail closed (`403/409`); Emergency Stop aborts active worker jobs cleanly.

### `M11` — Multi-Agent Intelligence
- **Requirements:** Agent registry and orchestrator for the 10 bounded specialist agents (`Companion`, `Planner`, `Researcher`, `Operator`, `Memory`, `Document`, `Developer`, `Productivity`, `Security`, `Quality`) with context isolation, iteration/cost budgets, and `Quality` verification.
- **Dependencies:** `M7`, `M8`, `M9`, `M10`.
- **Acceptance Criteria:** No specialist agent can invoke a tool outside its manifest or bypass Policy Plane gates.

### `M12` — Flutter Cross-Platform Foundation & Local Connector
- **Requirements:** `apps/flutter-app` (`Flutter + Dart + Riverpod`) implementing shared 12-section navigation, native secure token storage (`Keychain`/`Keystore`/libsecret), bilingual `en-IN`/`hi-IN` UI i18n, native microphone/STT/TTS integrations, and capability-scoped `apps/local-connector`.
- **Dependencies:** `ADR-001` signed, `M6–M10` stable `/v1` OpenAPI contracts.
- **Acceptance Criteria:** Independent CI builds and smoke tests pass on Windows, macOS, Linux, Android, and iOS runners.

### `M13` — Productivity & Integration Ecosystem
- **Requirements:** Scoped OAuth integrations (Calendar, Email Drafts, Tasks/Reminders, Cloud Storage, Git/Repository Developer Intelligence) with explicit confirmation on external sends/mutations.
- **Dependencies:** `M10`, `M11`, `M12`.
- **Acceptance Criteria:** Revoking an OAuth grant stops queued background sync and purges connector tokens cleanly.

### `M14` — Production Deployment, Observability & Reliability
- **Requirements:** Containerized CI/CD, TLS 1.3 ingress, Prometheus/OpenTelemetry metrics, automated PostgreSQL + S3 backups, restore DR drills (verified `RPO`/`RTO`), load testing, and independent penetration review.
- **Dependencies:** `M6–M13`.
- **Acceptance Criteria:** Measured TTFT P95 `< 3s`, restore drill verified, zero high/critical audit findings.
