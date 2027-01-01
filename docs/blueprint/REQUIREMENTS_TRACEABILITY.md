# PROJECT SĀRATHI — Requirements Traceability Matrix

**Document ID:** `SAR-TRACE-001`  
**Milestone:** `M5`  
**Sources Traced:** `START-001`–`START-007` (`docs/INITIAL_START_REQUIREMENTS.md`), `SEC-001`–`SEC-010`, `CAP-01`–`CAP-16` (`docs/SARATHI_CAPABILITY_COVERAGE_MATRIX.md`), Safeguards `#1`–`#10`.

> **Traceability Gap Notice:** The raw external files for `Product Charter v1.0` (`SAR-DOC-001`) and `PRD v1.0` / `PRD v1.1` (`SAR-DOC-002`, 198 functional requirements across 16 modules) are not present in this repository (`ADR-004`). Traceability below links every workspace control to `START-*`, `SEC-*`, `CAP-*`, code modules, and test cases until `SAR-DOC-002` is imported and reconciled.

---

The [proposed R1 matrix](../gate0/PRD.md) maps new requirements only. The [replacement checklist](../gate0/RECONCILIATION.md) records current decisions against the historical rows below.

## 1. Gate 0 Traceability (`START-001` – `START-007`)

| ID | Gate 0 Requirement | Target Owner | Current Repo Artifact / Evidence | Status | Target Milestone |
|---|---|---|---|---|---|
| `START-001` | Confirm Product Charter v1.0 baseline | Founder | Summarized in `docs/PROJECT_AUDIT.md`; raw file absent | `Open` | `M5` |
| `START-002` | Compare PRD v1.0 and candidate v1.1 | Product Owner | Missing raw files; tracked in `ADR-004` | `Open` | `M5` |
| `START-003` | Validate Charter-to-PRD traceability | Architect | `REQUIREMENTS_TRACEABILITY.md` + `SAR-CAP-001` | `Partial` | `M5` |
| `START-004` | Approve authoritative `SAR-DOC-002` | Founder | Pending formal import & sign-off | `Open` | `M5` |
| `START-005` | Close Phase 0 blocker | Product Owner | Checklist in `GateAuditView.tsx` | `Open` | `M5` |
| `START-006` | Record unresolved decisions | Architect | `ADR-001`–`ADR-008` in `ARCHITECTURAL_DECISION_REGISTER.md` | `Implemented` | `M5` |
| `START-007` | Define first implementation slice | Tech Lead | Web Prototype (`M1–M5`) + Canonical `M6` spec | `Implemented` | `M0–M5` |

---

## 2. Security Safeguards Traceability (`SEC-001` – `SEC-010`)

| Rule | Security Requirement | Prototype Implementation | Automated Verification | Canonical Target |
|---|---|---|---|---|
| `SEC-001` | Zero committed secrets or client bundle keys | `.env.example`, server-only `process.env.GEMINI_API_KEY`, `.gitignore` | Static inspection + `bun audit` | `M6` Secrets Manager / KMS |
| `SEC-002` | Secured transport & strict HTTP headers | CSP, `nosniff`, `no-referrer`, `no-store`, `Permissions-Policy` | `tests/security.test.ts` #1 | `M14` TLS 1.3 + HSTS ingress |
| `SEC-003` | Least-privilege scoped access | Server `DEFAULT_SERVER_PERMISSIONS`, `voice-microphone` pre-flight | `tests/security.test.ts` #4, #5 | `M6` / `M10` RBAC + OAuth scopes |
| `SEC-004` | Inspectable & revocable permissions | `GovernanceView.tsx`, `POST /api/policy/permissions`, live mic halt | `tests/security.test.ts` #5, #9 | `M6` `permission_grants` table |
| `SEC-005` | Parameter-bound explicit confirmation | `/api/policy/propose` + `/confirm` + `/export` SHA-256 `parameterDigest` + `messagesHash` | `tests/security.test.ts` #2, #6, #7, #8 | `M10` Single-use `action_proposals` |
| `SEC-006` | Defined retention & deletion behavior | Ephemeral RAM notice (`retention: ephemeral-memory-only`), Clear Memory | Verified prompt omission (`npm test` #10–11) | `M6` / `M8` Retention TTL + hard delete |
| `SEC-007` | Sanitized logs (no prompts or secrets) | `appendServerAudit()` + `GET /api/policy/audit` metadata-only | `tests/security.test.ts` #13 | `M6` Append-only `audit_events` |
| `SEC-008` | Server-enforced auth & policy checks | `prepareChatRequest()` (`401`), server permission map (`403`) | `tests/security.test.ts` #3, #4, #9 | `M6` JWT/session + PostgreSQL RLS |
| `SEC-009` | Safe error boundaries (no stack traces) | `classifyProviderError()` mapped error codes (`504/429/403/502`) | Code inspection + safe HTTP responses | `M7` / `M14` Structured error taxonomy |
| `SEC-010` | Threat model gate before sensitive actions | `workspace-actions` hard-blocked (`403 POLICY_DENIED`), `THREAT_MODEL.md` | `tests/security.test.ts` #4 | `M5` / `M10` Formal sign-off |

---

## 3. Capability Coverage Mapping (`CAP-01` – `CAP-16`)

| Cap ID | Category | Prototype Component(s) | Test Coverage | Canonical Milestones |
|---|---|---|---|---|
| `CAP-01` | Companion & conversation | `server.ts` (`/api/chat*`), `CompanionView.tsx` | `tests/security.test.ts` #11 | `M7`, `M8` |
| `CAP-02` | Personality & personalisation | `server.ts` (`personaStyle`), `CompanionView.tsx` | TypeScript + live UI | `M8`, `M12` |
| `CAP-03` | Voice & audio | `CompanionView.tsx`, `VoiceWaveform.tsx`, `server.ts` (`voice-microphone`) | `tests/security.test.ts` #5 | `M7`, `M12` |
| `CAP-04` | Visual presence | `SarathiEmblem.tsx`, `src/index.css` | TypeScript + Vite build | `M12` |
| `CAP-05` | Session & long-term memory | `App.tsx`, `CompanionView.tsx`, `server.ts` (`memoryPaused`) | `tests/security.test.ts` #10, #11 | `M6`, `M8` |
| `CAP-06` | Intelligence & orchestration | `server.ts` (Operator schema), `CompanionView.tsx` | `tests/security.test.ts` #10 | `M7`, `M11` |
| `CAP-07` | Specialist capabilities | `server.ts` (`AiProviderAdapter`) | `tests/security.test.ts` DI seam | `M7`, `M11` |
| `CAP-08` | Operator & computer interaction | `server.ts` (`workspace-actions` `403`), `CompanionView.tsx` (Sim) | `tests/security.test.ts` #4 | `M10`, `M12` |
| `CAP-09` | Automation & workflows | `server.ts` (`/api/policy/*`), `CompanionView.tsx` (Emergency Stop) | `tests/security.test.ts` #2, #6–9 | `M10` |
| `CAP-10` | Research & knowledge | `server.ts` (Research schema), `CompanionView.tsx` | `tests/security.test.ts` #10 | `M9` |
| `CAP-11` | Files & documents | `CompanionView.tsx` (`FileReader`), `server.ts` (`8000` char cap) | `tests/security.test.ts` #10 | `M9` |
| `CAP-12` | Personal dashboard | `App.tsx`, `CommandPalette.tsx`, `GovernanceView.tsx` | `tests/security.test.ts` #13 | `M8`, `M12` |
| `CAP-13` | Cross-platform continuity | `RoadmapView.tsx` (Readiness matrix only) | Planned | `M6`, `M12` |
| `CAP-14` | Security & privacy | `server.ts` (Auth, CSP, rate limit, path guard) | `tests/security.test.ts` #1–13 | `M6`, `M14` |
| `CAP-15` | Integrations & extensibility | None enabled (Planned) | Planned | `M13` |
| `CAP-16` | Accessibility & reliability | `App.tsx`, `index.css`, `vite.config.ts`, `classifyProviderError` | `tsc`, `vite build`, `bun audit` | `M12`, `M14` |
