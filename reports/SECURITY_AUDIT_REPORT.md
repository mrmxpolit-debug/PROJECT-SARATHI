# PROJECT SĀRATHI — Security Audit Report

**Document ID:** `SAR-SEC-AUDIT-001`  
**Scope:** AI Studio Web Prototype (`server.ts`, `src/**`, `tests/security.test.ts`, dependencies)  
**Assessment Status:** Draft Baseline + Post-Remediation Verification (Ephemeral Web Prototype)

---

## 1. Executive Summary

This report documents the security review and controlled remediation of the **PROJECT SĀRATHI** AI Studio web prototype (Node.js + Express + React + TypeScript + `@google/genai`). The review evaluated alignment against `SEC-001` through `SEC-010` and the **Ten Mandatory SĀRATHI Safeguards** (`SAR-PARITY-001`), across authentication/session boundaries, Policy Plane authorization, AI prompt injection defenses, memory isolation, HTTP hardening, error handling, and package dependencies.

During initial inspection, **5 concrete prototype security weaknesses** were identified in the web backend and client integration—most critically a client-trusted `/api/action-preview` confirmation route and client-supplied permission claims on `/api/chat`. All 5 in-scope weaknesses were remediated in `server.ts` and `src/App.tsx` and verified with an automated 8-test security regression suite (`npm test`: 8/8 passing) and dependency audit (`bun audit`: 0 vulnerabilities across 244 packages).

## 2. Scope & Architecture Truthfulness Boundary

- **Active Runtime Audited:** Only the Google AI Studio Node.js + Express + Vite + React prototype running on port `3000`.
- **Separate Canonical Baseline:** `docs/ARCHITECTURE.md` (`SAR-ARCH-001`) specifies Flutter + Dart + Python FastAPI + PostgreSQL (`pgvector` + RLS) for the multi-platform production product. Neither Flutter, FastAPI, PostgreSQL, nor OS/browser execution connectors exist or run in this environment.
- **Data Classification:** Free-tier Gemini API policy states submitted content may be used for product improvement; this prototype is strictly restricted to **synthetic test data only**.

## 3. Summary of Findings & Remediations

| ID | Area | Severity | Initial State | Current Status |
|---|---|---|---|---|
| `SAR-FIND-01` | Policy Confirmation Bypass (`/api/action-preview`) | High | Client sent `{ confirmed: true }` with no session token, permission check, digest, or replay guard | **Fixed & Verified** — Legacy route fails closed (`403 CONFIRMATION_DIGEST_REQUIRED`); replaced by `/api/policy/propose` + `/api/policy/confirm` with SHA-256 parameter digest & single-use replay block (`409`). |
| `SAR-FIND-02` | Client-Trusted Permissions on `/api/chat` | High | Server interpolated client-supplied `grantedPermissions` into the AI system instruction | **Fixed & Verified** — `/api/chat` ignores client permission arrays and reads `session.permissions` strictly from server memory via Bearer session token. |
| `SAR-FIND-03` | Prompt Delimiting & Control-Char Sanitization | Medium | `memoryNotes`, `activeView`, and Research excerpts lacked strict untrusted-data boundaries | **Fixed & Verified** — Added `sanitizeControlText()`, `ALLOWED_VIEWS` allowlist, `<user_memory_preferences status="paused|active">` tag isolation, and `<untrusted_external_data>` isolation for Research Mode. |
| `SAR-FIND-04` | Missing Rate Limiting & HTTP Security Headers | Medium | `/api/chat` had no request rate limiter and Express lacked baseline response security headers | **Fixed & Verified** — Added sliding-window per-IP rate limiting (`429` + `Retry-After`), `128kb` JSON cap, and `nosniff`, `no-referrer`, `no-store`, and restrictive `Permissions-Policy` headers. |
| `SAR-FIND-05` | Path Confinement Guard on Doc Loader | Low | `loadRepositoryDocs()` used static entries without explicit root-prefix assertion | **Fixed & Verified** — Added explicit `resolved.startsWith(rootDir + path.sep)` check before reading repo files. |
| `SAR-FIND-06` | Ephemeral In-Memory Session & Rate-Limit Store | Residual | Single-process RAM `Map` resets on restart; no multi-user OAuth/DB auth | **Open (Prototype Scope)** — Documented until M1/M3 FastAPI + PostgreSQL + Auth milestone. |
| `SAR-FIND-07` | External Execution & OS Automation Connectors | Residual | `workspace-actions` blocked (`403 POLICY_DENIED`); Operator mode is planner-only | **Blocked by Policy (M3 Gate)** — Remains disabled until M0/M1/M3 threat modeling completes. |

## 4. Go / No-Go Recommendation

- **Ephemeral Synthetic Prototype Demonstration:** **Conditional Go** — Suitable for internal design and prompt-flow evaluation using synthetic data only, backed by verified server-enforced Policy Plane checks and 8/8 passing regression tests.
- **Production / Personal Data / Live OS or Workspace Execution:** **No-Go** — Blocked until Gate 0 (`START-001`–`START-007`), persistent authenticated sessions, PostgreSQL RLS, and M3 threat modeling are completed and independently verified.
