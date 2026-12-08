# PROJECT SĀRATHI — Current State Audit (`M0–M5`)

**Document ID:** `SAR-AUDIT-CURRENT-001`  
**Audit Baseline Date:** 08 December 2026  
**Scope:** Independent source, config, dependency, and HTTP runtime inspection of the workspace.

---

## 1. Executive Reality Check

Two distinct layers exist in this repository:
1. **Active AI Studio Web Prototype (`server.ts`, `src/**`, `tests/security.test.ts`):** Functioning `React 19 + Vite 8 + Express 5 + TypeScript` single-process application running on port `3000`.
2. **Canonical Cross-Platform Product (`docs/`):** Planning specifications and target `Flutter + Python/FastAPI + PostgreSQL/pgvector/RLS` blueprints. **Zero canonical backend, database, or native OS client code exists yet.**

Environment observations:
- Node runtime: `v22.23.5` (`node server.ts` boots directly via native type-stripping).
- Git state: No `.git` directory exists inside this container environment (`NO_GIT_REPO`).
- Cloud AI secret: `GEMINI_API_KEY` is unset in container runtime (`GET /api/health` returns `aiConfigured: false`), so live upstream Gemini inference is **`NOT VERIFIABLE`** without a provisioned key.

---

## 2. Independent M0–M4 Verification Summary

### M0 — Governance, Charter, PRD & ADRs
- **Verified:** `ADR-001` through `ADR-005` recorded in `src/data/projectBaseline.ts` and `GateAuditView.tsx`; expanded through `ADR-008` in `docs/adr/ARCHITECTURAL_DECISION_REGISTER.md`.
- **Verified:** `tsconfig.json` enforces `"strict": true` across `["src", "server.ts", "vite.config.ts", "tests"]`; `tsc --noEmit` passes cleanly.
- **Open / Incomplete:** Raw `Product Charter v1.0` (`SAR-DOC-001`) and `PRD v1.0` (198 reqs / 16 modules) + `PRD v1.1` (`SAR-DOC-002`) source texts are absent from the repository; only audit summaries exist in `docs/PROJECT_AUDIT.md` and `docs/INITIAL_START_REQUIREMENTS.md`.

### M1 — Prototype Backend Security & Provider Seam
- **Verified:** Bearer session auth (`SHA-256` hashed token lookup in RAM) enforced on `POST /api/chat`, `POST /api/chat/stream`, and all `/api/policy/*` routes (`401 SESSION_REQUIRED`).
- **Verified:** Sliding-window per-IP rate limiting on `POST /api/session` (`20/min`) and `/api/chat*` (`30/min`) returns `429` + `Retry-After`.
- **Verified:** `AiProviderAdapter` interface (`server.ts`) decouples `@google/genai` behind `createDefaultProviderAdapter()` and `aiClientFactory`.
- **Verified:** Security headers (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), geolocation=(), microphone=(self)`, `Cache-Control: no-store`, omitted `X-Frame-Options` for iframe preview) and `TRUST_PROXY` env parsing.

### M2 — Assistant UX, Voice & Shortcuts
- **Verified:** Server-backed `voice-microphone` scope in `SessionState` (`GET/POST /api/policy/permissions`), SSE text streaming (`/api/chat/stream`), `⌘+1–5` view shortcuts, `⌘+K` command palette, and React `lazy()` route splitting.
- **Implemented (Browser-Runtime Dependent):** Browser `navigator.permissions.query({ name: 'microphone' })` pre-flight check, immediate `SpeechRecognition` + `MediaStream` + `AudioContext` termination on permission revocation, recovery banner, `en-IN` / `hi-IN` / `en-US` voice language switcher, `VoiceWaveform.tsx` `<canvas>` visualizer, and `SpeechSynthesis` playback.
- **Limitation:** UI labels/copy remain 100% English (no Hindi UI i18n); browser `SpeechRecognition` depends on vendor engine support.

### M3 — Simulated Policy Plane, Research Reader & Audit
- **Verified:** Two-step `POST /api/policy/propose` + `POST /api/policy/confirm` with SHA-256 `parameterDigest`, `15m` TTL (`410`), replay denial (`409`), and `403 POLICY_DENIED` blocking `workspace-actions`.
- **Verified:** `POST /api/policy/export` validates confirmed status and `session-export` scope before generating server-verified Markdown. *(Remediated in M5 to also bind a SHA-256 `messagesHash` of exported messages.)*
- **Verified:** `GET /api/policy/audit` returns sanitized server events without prompt text or secrets.
- **Implemented (Simulated / Prototype Scope):** Operator step cards (`Approve Step (Sim)`, `Skip`, `Emergency Stop`), Research plain-text `.txt/.md/.csv/.json` `FileReader` (`8,000`-char cap + `<untrusted_external_data>` XML delimiters). PDF/DOCX parsing and live OS/browser connectors remain `PLANNED` / `BLOCKED`.

### M4 — Prototype Verification & Readiness Matrix
- **Verified via CLI Reproduction:**
  - `npm test` (`tsx --test tests/security.test.ts`): passing automated security regression suite (using deterministic `aiClientFactory`).
  - `npm run lint` (`tsc --noEmit`): 0 TypeScript errors.
  - `npm run build` (`vite build`): code-split bundle (`vendor-react`, `index`, lazy view chunks) with 0 chunk warnings.
  - `bun audit`: 0 vulnerabilities across 244 packages.
  - Live HTTP checks against port `3000`: verified `/api/health`, `/api/docs`, `401` gates, `/api/session`, `403` `workspace-actions`, `voice-microphone` toggle, export flow + `409` replay, and `/api/policy/audit`.
- **Verified Truthfulness:** `RoadmapView.tsx` accurately marks Web Prototype `Active & Verified` and Windows/macOS/Linux/Android/iOS `Target · Not Built`.

---

## 3. Defects Identified & Addressed in M5 Remediation

1. **Export Payload Content-Hash Gap (Fixed in M5):** `/api/policy/export` previously checked `messageCount` only rather than a cryptographic digest of the message contents; tightened with `messagesHash`.
2. **View-Switch Ephemeral State Wipe (Fixed in M5):** Switching away from `CompanionView` unmounted Operator step run states, proposals, Research excerpts, voice settings, and draft input; lifted to `App.tsx`.
3. **FIFO Session Eviction & Unaudited Simulated Step Actions (Fixed in M5):** `sessions` map updated to LRU (`lastSeenAt`) eviction; simulated step transitions and Emergency Stop emit sanitized server audit entries via authenticated `POST /api/policy/operator-sim`.
4. **Docs / UI Label Drift & Dead CSS (Fixed in M5):** Synced `M0–M4`/`M5` and `CAP-01–CAP-16` strings across `README.md`, `App.tsx`, `CommandPalette.tsx`, `CapabilityCoverageView.tsx`, `CompanionView.tsx`, and `projectBaseline.ts`; removed unused `.sarathi-wave-bar` CSS; improved TTS truncation notice and rapid-switch race handling.
5. **Remaining Canonical Production Blockers (Queued M6–M14):** Multi-user Auth/MFA, PostgreSQL + `pgvector` + RLS, Alembic migrations, Python/FastAPI gateway, server STT/TTS, native Flutter apps, and M3 threat-modeled external connectors.
