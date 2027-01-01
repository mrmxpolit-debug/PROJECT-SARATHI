# PROJECT SĀRATHI — Architecture Baseline (`SAR-ARCH-001`)

**Document ID:** SAR-ARCH-001  
**Version:** 0.1  
**Status:** Proposed architecture baseline  
**Scope:** Canonical cross-platform product architecture for PROJECT SĀRATHI (`Your Intelligence. Your World. Your Companion.`)

## 1. Proposed Technical Baseline

| Component | Decision | Notes |
|---|---|---|
| Frontend | Flutter + Dart (direction approved, M12 delivery deferred) | Single cross-platform codebase targeting Windows, Android, iOS, macOS, and Linux, subject to platform-specific build and testing evidence |
| State management | Riverpod | Declarative, testable state layer for Flutter clients |
| Backend | Python + FastAPI (direction approved) | Provider-independent REST + SSE boundary enforcing auth, permissions, and server-side AI secrets |
| Database | PostgreSQL 16 (direction approved) | Relational persistence once schema, encryption, and retention rules are approved |
| API protocol | REST + SSE | Standard request/response and streaming assistant responses |
| AI provider | Gemini (first free-tier candidate, not final approval) | Cloud-AI-only direction; evaluate additional providers later without billing commitment |
| Hosting | Deferred | Pending infrastructure and privacy sign-off |
| Cache and coordination | In-process prototype state. Redis planned for M6 | Rate limiting, session revocation and Emergency Stop coordination |

## 2. Cloud AI Provider Comparison & Free-Tier Privacy Warning

- **Google Gemini:** Best initial free-tier prototype candidate for selected models, subject to rate/usage restrictions.
- **OpenAI:** Usage-tier and model-specific limits; free unlimited inference must not be assumed.
- **Anthropic Claude:** No free API tier or self-serve trial; unsuitable for zero-cost initial testing.

> **Privacy warning (Free-tier Gemini):** Google's free Gemini tier states that submitted content may be used to improve its products. **Use synthetic test data only** during free-tier testing—never submit confidential documents or real personal conversations. Paid services and billing remain disabled until explicitly approved.

## 3. Canonical Architecture vs. AI Studio Web Prototype & Open Client Decision

- **Canonical Main Architecture (`SAR-ARCH-001` / `SAR-ARCH-TARGET-001`):** Unified `Flutter + Dart (Riverpod)` client across Windows, macOS, Linux, Android, iOS, and Web + `Python + FastAPI` modular monolith + `PostgreSQL 16 (pgvector + Forced RLS + Alembic)` + `Redis` + encrypted S3 storage + async worker queue. (See `docs/architecture/TARGET_SYSTEM_ARCHITECTURE.md` and `docs/adr/ARCHITECTURAL_DECISION_REGISTER.md`).
- **ADR-001 client direction** Canonical documentation aligns on unified Flutter + Dart (`Riverpod`) over the Blueprint §8 hybrid split (`Tauri 2 + Flutter + Next.js`), with [founder direction approved](gate0/README.md) on 1 January 2027. Flutter Web convergence is proposed. M12 scaffolding remains deferred.
- **AI Studio Web Prototype (`React + Express`):** Maintained separately inside the AI Studio Node.js web workspace (`server.ts`, `src/`) so the `M0–M5` interactive web prototype and Policy Plane can run independently in browser preview without premature canonical rewrites.

## 4. Next Canonical Sequence (M5 – M14)

1. **M5 (Active Prototype + Architecture Blueprint):** Complete all 16 `Part K` architecture/security specs and harden the web prototype (`messagesHash` export tamper check, LRU sessions, persistent mode/workflow state, server-audited simulated Operator events).
2. **M6–M8 (Backend, AI Gateway & Memory):** Provision `Python + FastAPI`, `PostgreSQL + pgvector + Forced RLS`, Passkey/MFA + step-up checks, AI routing and persistent memory.
3. **M9–M14 (Multi-Agent Execution & 5-OS Releases):** Build research ingestion and indexing, then enable 10 specialist agents, sandboxed OAuth/browser/local connectors, Flutter OS builds, and DR verification. See `docs/roadmap/UPGRADE_ROADMAP.md`.
