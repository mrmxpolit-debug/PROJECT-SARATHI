# Verification & Security Summary

Your **PROJECT SĀRATHI** web prototype advances through the M0–M4 sequence inside the ephemeral browser + Express environment while keeping every control fail-closed on the server:

- **Authenticated Session & Policy Plane (`M1` + `M3`):** Conversation endpoints (`/api/chat`, `/api/chat/stream`), permission toggles (`/api/policy/permissions`), digest proposals (`/api/policy/propose`, `/confirm`), server-generated exports (`/api/policy/export`), and sanitized server audit logs (`/api/policy/audit`) all require a valid in-memory Bearer token (`401 SESSION_REQUIRED`) and per-IP rate limiting (`429`).
- **Permission-Checked Web Speech & Voice Output (`M2`):** Microphone dictation in `CompanionView` (`en-IN`, `hi-IN`, `en-US`) verifies both the server `voice-microphone` permission scope and browser microphone permission state before initializing `SpeechRecognition` or `AnalyserNode`, stops active capture immediately if revoked, and adds optional browser `SpeechSynthesis` playback alongside `⌘+1`–`⌘+5` view switching.
- **Simulated Operator Controls & Safe Research Input (`M3`):** Operator task plans remain strictly simulated (`workspace-actions` hard-blocked with `403 POLICY_DENIED`) and support per-step simulation states (`Approve Step (Sim)`, `Skip`) plus an **Emergency Stop** button. Research Mode isolates pasted text and plain-text `.txt/.md/.csv/.json` files (`8,000`-char cap) inside `<untrusted_external_data>` delimiters.
- **Canonical Scope Boundary:** Ephemeral RAM sessions, rate-limit buckets, and audit entries reset on server restart. Native Windows/macOS/Linux/Android/iOS builds, Python FastAPI, PostgreSQL (`pgvector` + RLS), and live OS/browser connectors remain outside this Node.js container until founder sign-off on `ADR-001` and M3 threat modeling.

---

## Verification Evidence (`M4`)

- **Security Regression Suite (`npm test`):** **13 / 13 tests passed** (`tsx --test tests/security.test.ts`, `1210.44 ms`), covering `CSP` & HTTP headers, fail-closed `/api/action-preview` (`403`), mandatory `401` auth on `/api/chat*` and `/api/policy/*`, `403 POLICY_DENIED` on `workspace-actions`, `voice-microphone` revocation, SHA-256 digest binding & anti-replay (`403`/`409`), server-verified `/api/policy/export` tamper & replay blocking, Research untrusted isolation, SSE `/api/chat/stream`, sanitized `/api/policy/audit`, `/api/docs` identity check, and `429` rate limiting on both `/api/chat` and `/api/session`.
- **TypeScript (`npm run lint`):** Passed with zero errors across `src/`, `server.ts`, `vite.config.ts`, and `tests/`.
- **Production Build (`npm run build`):** Succeeded in `539 ms` with code-split bundles (`index`: `159.94 kB`, `vendor-react`: `425.33 kB`, lazy route chunks `14.67–21.64 kB`; zero chunk-size warnings).
- **Dependency Audit (`bun audit`):** **0 vulnerabilities** across **244 packages**.
