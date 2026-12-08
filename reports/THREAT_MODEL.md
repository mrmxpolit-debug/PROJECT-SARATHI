# PROJECT SĀRATHI — Threat Model (Prototype Architecture)

**Document ID:** `SAR-THREAT-001`  
**Scope:** AI Studio Web Prototype (`Browser React SPA` -> `Express Policy & AI Gateway` -> `Google Gemini API`)

---

## 1. Trust Boundaries

1. **TB-1 (Browser UI <-> Express Server):** Untrusted client input. Browser code, DOM state, `localStorage` (`theme`, Gate 0 checklist), and client-supplied JSON fields can be modified by a user or browser extension.
2. **TB-2 (Express Policy Plane <-> Execution / Export Effects):** Server maintains authoritative session permissions (`tokenHash -> SessionState`) and SHA-256 `parameterDigest` action proposals. Browser cannot self-approve or forge permissions.
3. **TB-3 (Untrusted External Excerpts <-> AI Model Context):** Text pasted into Research Mode (`untrustedSourceText`) and user memory notes may contain prompt-injection directives.
4. **TB-4 (Express Server <-> Cloud Gemini API):** `GEMINI_API_KEY` resides exclusively in server `process.env`. Free-tier provider terms apply; no real confidential or personal user data is permitted.
5. **TB-5 (Browser SpeechRecognition API):** Voice transcription runs via browser vendor speech APIs under explicit `microphone=(self)` `Permissions-Policy` and only inserts text into the composer prior to user submission.

## 2. STRIDE Threat Analysis & Mitigations

| Threat Category | Concrete Threat Scenario | Current Control / Mitigation | Residual Risk |
|---|---|---|---|
| **Spoofing** | Forging client-side permission flags (`grantedPermissions`) in `/api/chat` | `/api/chat` ignores client permission arrays and inspects server `SessionState` tied to cryptographic Bearer token (`crypto.randomBytes(24)` stored SHA-256 hashed). | Anonymous `POST /api/session` issues ephemeral single-browser sessions without user login (deferred to M1/M3 auth). |
| **Tampering** | Modifying export parameters or replaying an old confirmation (`SEC-005`) | Two-step `/api/policy/propose` + `/api/policy/confirm` computes server-side SHA-256 `parameterDigest`, rejects mismatched digests (`403`), enforces 15m TTL (`410`), and blocks replays (`409`). | Client-side Markdown download still executes inside the browser sandbox after server approval. |
| **Repudiation** | Disputing whether permission changes or exports occurred | Server enforces state transitions; browser session log records `Confirmed`, `Cancelled`, `Granted`, `Revoked`, and `Blocked` outcomes with timestamps and digest prefixes. | Audit log is ephemeral in browser session memory until PostgreSQL audit storage in M3. |
| **Information Disclosure** | Exposing `GEMINI_API_KEY`, stack traces, or paused memory notes | API key stays server-side (`SEC-001`); `classifyProviderError()` maps upstream failures to safe codes (`SEC-009`); paused memory omits notes from `systemInstruction`. | Google free-tier Gemini warns submitted inputs may be used for product improvement; synthetic data policy enforced via UI & prompt. |
| **Denial of Service** | Flooding `/api/chat` to exhaust Gemini quota or server memory | Sliding-window per-IP rate limit on `/api/chat` (`429` + `Retry-After`), `128kb` JSON body limit, `30s` provider timeout, `4000`/`8000` char caps, and session TTL pruning. | In-memory rate-limit buckets do not share state across multiple server instances. |
| **Elevation of Privilege** | Prompt injection inside Research excerpts or Companion rapport enabling Operator actions | Companion mode prompt explicitly forbids authority escalation; `workspace-actions` is hard-denied (`403`) on `/api/policy/permissions`; Research text wrapped in `<untrusted_external_data>`. | LLM output formatting cannot alone enforce security; security relies on server Policy Plane rejecting any unapproved action. |
