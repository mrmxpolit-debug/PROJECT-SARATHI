# PROJECT SĀRATHI — Security Audit Report

**Document ID:** `SAR-SEC-AUDIT-001`  
**Scope:** AI Studio Web Prototype (`server.ts`, `src/**`, `tests/security.test.ts`, dependencies)  
**Assessment Status:** M0–M5 Prototype Hardening & Production Architecture Verification

---

## 1. Executive Summary

This report documents the security review, M1–M3 hardening, M4 verification, and **M5 prototype hardening & canonical architecture design** of the **PROJECT SĀRATHI** AI Studio web prototype (Node.js + Express + React + TypeScript + `@google/genai`). The review evaluated alignment against `SEC-001` through `SEC-010` and the **Ten Mandatory SĀRATHI Safeguards** (`SAR-CAP-001`), spanning session authentication, Policy Plane authorization, SHA-256 export content integrity (`messagesHash`), LRU session eviction, Web Speech microphone permission gating, SSE streaming (`/api/chat/stream`), server-verified export generation (`/api/policy/export`), sanitized server audit logging (`/api/policy/audit`, `/api/policy/operator-sim`), AI prompt-injection defenses, memory isolation, HTTP/CSP hardening, error handling, and package dependencies.

All prototype controls are verified by an automated 15-test security regression suite (`npm test`: **15 / 15 passing**), strict TypeScript checks including tests (`tsc --noEmit`), zero-warning production bundling (`vite build`), and dependency vulnerability scanning (`bun audit`: **0 vulnerabilities** across 244 packages).

## 2. Scope & Architecture Truthfulness Boundary

- **Active Runtime Audited:** Only the Google AI Studio Node.js + Express + Vite + React prototype running on port `3000`.
- **Separate Canonical Baseline:** `docs/ARCHITECTURE.md` (`SAR-ARCH-001`) and `docs/architecture/TARGET_SYSTEM_ARCHITECTURE.md` (`SAR-ARCH-TARGET-001`) align on unified `Flutter + Dart (Riverpod)` + `Python + FastAPI` + `PostgreSQL (pgvector + Forced RLS + Alembic)`, with formal Founder `ADR-001` ratification gated before M12 native bootstrap. Neither FastAPI, PostgreSQL (`pgvector` + RLS), native OS binaries, nor live external execution connectors run in this environment.
- **Data Classification:** Free-tier Gemini policy states submitted content may be used for product improvement; this prototype is strictly restricted to **synthetic test data only**.

## 3. Summary of Findings, Remediations & Residual Risks

| ID | Area | Severity | State & Verification |
|---|---|---|---|
| `SAR-FIND-01` | Policy Confirmation & Export Integrity (`/api/action-preview`, `/api/policy/export`) | High | **Fixed & Verified (M5 Hardened)** — Legacy route fails closed (`403 CONFIRMATION_DIGEST_REQUIRED`). Exports require two-step `/api/policy/propose` + `/api/policy/confirm` with SHA-256 `parameterDigest` AND `messagesHash` content hash binding (`400 MISSING_MESSAGES_HASH` / `403 DIGEST_MISMATCH`), 15m TTL (`410`), single-use replay protection (`409`), and server-verified Markdown generation at `/api/policy/export`. |
| `SAR-FIND-02` | Session Authentication & Server Permissions (`/api/chat`, `/api/chat/stream`) | High | **Fixed & Verified** — Chat and policy endpoints require a Bearer token (`401 SESSION_REQUIRED` when omitted), derive permissions strictly from server `SessionState` (`voice-microphone`, `session-export`, `repo-docs-read`), and deny enabling `workspace-actions` (`403 POLICY_DENIED`). |
| `SAR-FIND-03` | Prompt Delimiting & Control-Char Sanitization | Medium | **Fixed & Verified** — Added `sanitizeControlText()`, `ALLOWED_VIEWS` allowlist, `<user_memory_preferences status="paused|active">` tag isolation, `<untrusted_external_data>` isolation for Research Mode excerpts and `.txt/.md/.csv/.json` files, and `8,000`-char cap. |
| `SAR-FIND-04` | Rate Limiting, LRU Session Bounds, CSP & Proxy Trust | Medium | **Fixed & Verified (M5 Hardened)** — Sliding-window per-IP rate limiting (`429` + `Retry-After`) covers `/api/chat`, `/api/chat/stream`, and `POST /api/session`; M5 upgraded `MAX_SESSIONS = 2000` eviction to LRU touch on `extractSession()`; bounded proposal/audit maps; configurable `TRUST_PROXY`; strict CSP, `nosniff`, `no-referrer`, `no-store`, and `Permissions-Policy`. |
| `SAR-FIND-05` | Path Confinement Guard on Doc Loader | Low | **Fixed & Verified** — Explicit `resolved.startsWith(rootDir + path.sep)` check prior to reading repo files; `/api/docs` verified clean of external reference names. |
| `SAR-FIND-06` | Ephemeral RAM Session, Audit & Auth Scope | Residual | **Open (Prototype Scope · M6 Target)** — In-memory sessions, audit entries, and rate-limit buckets reset on server restart; multi-user OIDC/Passkey MFA and PostgreSQL Forced RLS begin in canonical M6–M7. |
| `SAR-FIND-07` | External Execution & OS Automation Connectors (`CAP-08`) | Residual | **Blocked by Policy (M9–M11 Gate)** — `workspace-actions` returns `403 POLICY_DENIED`; Operator mode produces simulated step plans, emergency stop halts, and digest previews only. |
| `SAR-FIND-08` | SSE Disconnect Handling (`/api/chat/stream`) | Medium | **Fixed & Verified** — Replaced `req.on('close')` with `res.on('close')` guarded by `!res.writableFinished` so streaming tokens emit properly while client aborts halt upstream reads. |
| `SAR-FIND-09` | Web Speech Microphone Permission Gating | Medium | **Fixed & Verified** — `CompanionView` enforces both the server-backed `voice-microphone` permission scope and browser `navigator.permissions.query({ name: 'microphone' })` before starting capture, halts live recording on revocation, and guards browser TTS races via `activeUtteranceIdRef`. |
| `SAR-FIND-10` | Simulated Operator Audit Persistence (`/api/policy/operator-sim`) | Low | **Fixed & Verified (M5)** — Simulated Operator step approvals, skips, and Emergency Stops now persist sanitized server audit entries via strict enum-validated `POST /api/policy/operator-sim` alongside lifted UI state across tab navigation. |

## 4. Go / No-Go Recommendation

- **Ephemeral Synthetic Prototype Demonstration (`M0–M5`):** **Conditional Go** — Suitable for internal UX, capability-tracking, voice/workflow evaluation, and prompt-flow testing using synthetic test data only, backed by **15 / 15 passing** security regression tests and **0 dependency vulnerabilities**.
- **Production / Personal Data / Live OS or Workspace Execution (`M6–M14`):** **No-Go** — Blocked until Gate 0 (`START-001`–`START-007`), `ADR-001` ratification, multi-user authentication/MFA, persistent PostgreSQL with Forced RLS & immutable audit storage, native platform builds, and M9–M11 connector threat modeling are completed and independently verified.
