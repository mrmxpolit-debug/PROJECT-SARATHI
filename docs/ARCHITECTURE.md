# PROJECT SĀRATHI — Architecture Baseline (`SAR-ARCH-001`)

**Document ID:** SAR-ARCH-001  
**Version:** 0.1  
**Status:** Proposed architecture baseline  
**Scope:** Canonical cross-platform product architecture for PROJECT SĀRATHI (`Your Intelligence. Your World. Your Companion.`)

## 1. Proposed Technical Baseline

| Component | Decision | Notes |
|---|---|---|
| Frontend | Approved: Flutter + Dart | Single cross-platform codebase targeting Windows, Android, iOS, macOS, and Linux, subject to platform-specific build and testing evidence |
| State management | Riverpod | Declarative, testable state layer for Flutter clients |
| Backend | Approved: Python + FastAPI | Provider-independent REST + SSE boundary enforcing auth, permissions, and server-side AI secrets |
| Database | Approved: PostgreSQL | Relational persistence once schema, encryption, and retention rules are approved |
| API protocol | REST + SSE | Standard request/response and streaming assistant responses |
| AI provider | Gemini (first free-tier candidate, not final approval) | Cloud-AI-only direction; evaluate additional providers later without billing commitment |
| Hosting | Deferred | Pending infrastructure and privacy sign-off |
| Cache | Not needed initially | Avoid premature complexity in M1/M2 |

## 2. Cloud AI Provider Comparison & Free-Tier Privacy Warning

- **Google Gemini:** Best initial free-tier prototype candidate for selected models, subject to rate/usage restrictions.
- **OpenAI:** Usage-tier and model-specific limits; free unlimited inference must not be assumed.
- **Anthropic Claude:** No free API tier or self-serve trial; unsuitable for zero-cost initial testing.

> **Privacy warning (Free-tier Gemini):** Google's free Gemini tier states that submitted content may be used to improve its products. **Use synthetic test data only** during free-tier testing—never submit confidential documents or real personal conversations. Paid services and billing remain disabled until explicitly approved.

## 3. Canonical Architecture vs. AI Studio Web Prototype

- **Canonical Main Architecture (`SAR-ARCH-001`):** `Flutter + Dart (Riverpod)` client + `Python + FastAPI` backend + `PostgreSQL`.
- **AI Studio Web Prototype (`React + Express`):** Maintained separately inside the AI Studio Node.js web workspace (`server.ts`, `src/`) so the M2 assistant slice and governance console can run interactively in a browser preview. It is a standalone web prototype, not a replacement for the Flutter + FastAPI baseline.

## 4. Next Implementation Sequence (M1 – M2)

1. **M1.1 — Development environment:** Install Flutter, Dart, Python, and Git; establish the monorepo.
2. **M1.2 — Backend foundation:** Create FastAPI service, health endpoint, API contracts, and mock AI adapter.
3. **M1.3 — Flutter foundation:** Create responsive application shell, navigation, theme, and chat screen.
4. **M1.4 — Testing and CI:** Add automated tests and GitHub Actions across five target platform requirements.
5. **M2 — First working assistant:** Connect the approved cloud AI provider and implement streaming chat (REST + SSE).
