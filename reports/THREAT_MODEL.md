# PROJECT SĀRATHI — Threat Model (Prototype Architecture)

**Document ID:** `SAR-THREAT-001`  
**Scope:** AI Studio Web Prototype (`Browser React SPA` -> `Express Policy & AI Gateway` -> `Google Gemini API`)

---

## 1. Trust Boundaries

1. **TB-1 (Browser UI <-> Express Server):** Untrusted client input. Browser code, DOM state, `localStorage` (`theme`, Gate 0 checklist), and client-supplied JSON fields can be modified by a user or browser extension.
2. **TB-2 (Express Policy Plane <-> Export / Simulation Effects):** Server enforces Bearer auth (`401 SESSION_REQUIRED`) on all chat and policy endpoints, tracks session permissions (`voice-microphone`, `session-export`, `repo-docs-read`, blocked `workspace-actions`), validates SHA-256 `parameterDigest` proposals, and generates verified exports at `POST /api/policy/export`.
3. **TB-3 (Untrusted External Excerpts <-> AI Model Context):** Pasted Research text and locally loaded `.txt/.md/.csv/.json` excerpts (`untrustedSourceText`) and user memory notes may contain prompt-injection directives.
4. **TB-4 (Express Server <-> Cloud Gemini API):** `GEMINI_API_KEY` stays strictly in server `process.env` behind `AiProviderAdapter`. Free-tier provider terms apply; synthetic test data only is permitted.
5. **TB-5 (Browser SpeechRecognition, SpeechSynthesis & Web Audio APIs):** Voice dictation and `AnalyserNode` waveform capture execute only when both server `voice-microphone` scope is granted and browser `microphone` permission is not denied (`Permissions-Policy: microphone=(self)`), stopping immediately upon revocation and releasing `MediaStream` tracks.

## 2. STRIDE Threat Analysis & Mitigations

| Threat Category | Concrete Threat Scenario | Current Control / Mitigation | Residual Risk |
|---|---|---|---|
| **Spoofing** | Forging client permission flags or calling `/api/chat*` anonymously | `prepareChatRequest()` mandates a valid Bearer session (`401`), ignores client permission claims, and reads server `SessionState`. | Anonymous `POST /api/session` issues ephemeral single-browser sessions without multi-user login/MFA (deferred to canonical M1/M3). |
| **Tampering** | Altering export messages or replaying an approved/cancelled confirmation (`SEC-005`) | `/api/policy/propose` + `/api/policy/confirm` + `/api/policy/export` enforce SHA-256 `parameterDigest` AND `messagesHash` content verification, payload count checks, 15m TTL (`410`), and single-use anti-replay (`409`). | Browser download triggers inside the local sandbox after receiving server-verified Markdown. |
| **Repudiation** | Disputing whether permission toggles, proposals, exports, or simulated workflow steps/stops occurred | Server logs sanitized events (`GET /api/policy/audit` + `POST /api/policy/operator-sim`, excluding prompt text/secrets) paired with session events (`Voice`, `Memory`) in `GovernanceView`. | Audit entries remain in single-node ephemeral RAM until M6–M7 PostgreSQL immutable audit storage. |
| **Information Disclosure** | Exposing `GEMINI_API_KEY`, private prompts in audit logs, or paused memory notes | API key stays server-side (`SEC-001`); `GET /api/policy/audit` records metadata only; paused memory notes are omitted from `systemInstruction`; `CSP` + `no-store` restrict browser leaks. | Google free-tier Gemini warns inputs may be used for product improvement; no PostgreSQL RLS exists yet (M6). |
| **Denial of Service** | Flooding `POST /api/session` (evicting active tokens) or `/api/chat*` | Sliding-window per-IP rate limits protect `POST /api/session`, `/api/chat`, and `/api/chat/stream` (`429` + `Retry-After`), with LRU session eviction (`MAX_SESSIONS = 2000`) and configurable `TRUST_PROXY`. | Single-process RAM rate-limit buckets reset on server restart and do not share across multiple instances (Redis deferred to M6). |
| **Elevation of Privilege** | Prompt injection inside Research excerpts or local `.txt/.md/.csv/.json` files enabling Operator actions | Companion prompt forbids authority escalation; `workspace-actions` returns `403 POLICY_DENIED`; Research excerpts are sanitized, capped (`8,000` chars), and wrapped in `<untrusted_external_data>`. | External desktop/browser connectors remain disabled until M9–M11 threat review. |
