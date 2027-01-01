# PROJECT SĀRATHI — PRODUCTION READINESS & EVIDENCE REPORT (`SAR-READY-M5-001`)

> Historical M5 assessment. For subsequent synthetic backend results, see the [Weekly Status Page](../ROADMAP.md). Production readiness remains unverified.

**Assessment Date:** M5 Production Architecture & Hardening Checkpoint  
**Auditor Principle:** Strict zero-hype grading grounded strictly in verified repository artifacts and executed checks. Categories belonging to unbuilt canonical M6–M14 milestones are graded honestly at `0–2/10`.

---

## 1. Evidence-Based Readiness Scorecard (14 Mandatory Categories)

| # | Readiness Category | Web Prototype Score | Canonical Production Score | Verified Evidence & Remaining Blockers |
|---|---|---|---|---|
| 1 | **Product & Requirements Traceability** | `8 / 10` | `7 / 10` | Full `SAR-TRACE-001` & `CAP-01..CAP-16` reconciled; original raw `SAR-DOC-001/002` exports still pending external import (`START-001..005`). |
| 2 | **Target System Architecture** | `8 / 10` | `7 / 10` | 4-plane isolation active in prototype (`server.ts`); complete FastAPI + Flutter + PostgreSQL + Queue blueprints authored (`SAR-ARCH-TARGET-001`), unbuilt until M6+. |
| 3 | **Backend Foundation & Persistence** | `6 / 10` | `1 / 10` | Express server enforces auth, LRU sessions, TTLs, and policy checks; data resets on restart (`MAX_SESSIONS=2000` RAM). PostgreSQL + Alembic not yet provisioned (M6). |
| 4 | **Authentication, MFA & Multi-Tenant Isolation** | `5 / 10` | `1 / 10` | Per-session cryptographic Bearer tokens work cleanly; no user accounts, OIDC/Passkey, MFA step-up, or PostgreSQL RLS exist yet (M6). |
| 5 | **Policy Plane & Confirmation Security** | `9 / 10` | `7 / 10` | Two-step digest binding, replay blocking (`409`), expiry (`410`), export `messagesHash` check (`403`), and Emergency Stop server audit are tested & green. |
| 6 | **Memory Provenance, RAG & Deletion** | `6 / 10` | `1 / 10` | Session pause omission verified in tests; no persistent vector index (`pgvector`), provenance graph, or multi-index purge workers exist yet (M6–M8). |
| 7 | **AI Gateway & Multi-Agent Runtime** | `7 / 10` | `2 / 10` | `AiProviderAdapter` + JSON schemas work with Gemini free-tier adapter; no multi-provider fallback, 10-agent worker fleet, or cost ledger yet (M7 gateway and budget ledger, M11 agents). |
| 8 | **Research Workspace & Ingestion** | `6 / 10` | `2 / 10` | `<untrusted_external_data>` delimiters & plain-text reader work; PDF/DOCX extraction, chunking, web search, and citation verification are M9. |
| 9 | **Operator & Connectors (Browser / Local OS)** | `4 / 10` | `0 / 10` | Planner + simulated step approval + Emergency Stop audit work safely; `workspace-actions` is blocked (`403`), and zero real OS/OAuth connectors exist (M10 Operator, M12 local bridge, M13 OAuth). |
| 10 | **Voice, Audio & Bilingual (`en`/`hi`)** | `7 / 10` | `2 / 10` | Permission-gated Web Speech (`en-IN`, `hi-IN`, `en-US`), `AnalyserNode` waveform, and SpeechSynthesis work; server STT/TTS & full Hindi UI localization wait for M7/M12. |
| 11 | **UI/UX, Accessibility & Theme** | `9 / 10` | `5 / 10` | Polished dark/light shell, `⌘K`, `⌘1–5`, persistent mode/draft state across view switches, and `prefers-reduced-motion`; Flutter UI not scaffolded yet (M12). |
| 12 | **Cross-Platform Delivery (5 OS + Web)** | `7 / 10` (Web) | `0 / 10` (Native) | Web SPA verified via Vite + live server; Windows, macOS, Linux, Android, and iOS binaries do not exist yet (M12). |
| 13 | **Automated Testing, Security & Build CI** | `9 / 10` | `3 / 10` | Node security suite (`tests/security.test.ts`), strict `tsc --noEmit`, code-split `vite build`, and `bun audit` (`0` CVEs) pass; Git repo & GitHub Actions CI absent in container (`NO_GIT_REPO`). |
| 14 | **Observability, DR & Production Ops** | `5 / 10` | `1 / 10` | Safe error boundary & redacted server audit active; distributed tracing, Redis quotas, backup/restore drills, and hosting topology belong to M14. |

---

## 2. Summary Verdict

- **Web Prototype Readiness (`M0–M5`):** **Ready for Controlled Demonstration & Synthetic Evaluation.** Strong security boundaries, digest-bound policy gates, safe error handling, clean TypeScript/Vite builds, and clear `Simulated` / `Planned` honesty boundaries.
- **Canonical Multi-Platform Production Readiness (`M6–M14`):** **Not Production Ready (Architecture Complete · Canonical Build Not Started).** Launching to real users with confidential data requires completing M0 external doc reconciliation + ADR-001 sign-off, M6 identity, MFA and database isolation, M7 AI gateway, M8 memory, M9 ingestion, M10 Operator, M11 agents, M12 native clients, M13 integrations, and M14 DR/load verification.
