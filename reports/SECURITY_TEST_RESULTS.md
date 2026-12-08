# PROJECT SĀRATHI — Security Test & Audit Results

**Document ID:** `SAR-SEC-TEST-001`  
**Test Runner:** `tsx --test tests/security.test.ts` (`npm test`)  
**Type Check:** `tsc --noEmit` (`npm run lint`)  
**Bundle Build:** `vite build` (`npm run build`)  
**Dependency Audit:** `bun audit`

---

## 1. Automated Security Regression Suite (`npm test`)

Executed against `createApp()` in `server.ts` using isolated mock AI client factory (`generateContent` + `generateContentStream`) and per-test rate-limit resets:

- **Command:** `npm test` (`tsx --test tests/security.test.ts`)
- **Result:** `15` tests run · `15` passed · `0` failed · Duration: `1048.60 ms`

### Executed Test Cases

1. `sets baseline HTTP security headers and CSP without breaking iframe embedding` — **PASS** (verified `content-security-policy`, `permissions-policy: microphone=(self)`, `nosniff`, `no-referrer`, `x-frame-options: null`, and health auth/provider metadata).
2. `legacy /api/action-preview fails closed without digest confirmation` — **PASS** (verified `403` with `code: CONFIRMATION_DIGEST_REQUIRED`).
3. `policy and chat routes reject unauthenticated calls with 401` — **PASS** (verified `401` across `/api/policy/propose`, `/api/policy/audit`, `/api/policy/export`, `/api/chat`, and `/api/chat/stream`).
4. `server refuses enabling workspace-actions permission in M2/M3 prototype` — **PASS** (verified `403` with `code: POLICY_DENIED`).
5. `voice-microphone permission is tracked and revocable on server policy` — **PASS** (verified default `true` and server-persisted toggle to `false`).
6. `policy confirmation verifies digest, blocks parameter tampering, and blocks replay` — **PASS** (verified `201` proposal, `403` tampered digest, `200` approve, `409` replay).
7. `server-verified /api/policy/export blocks unconfirmed, tampered (count & content), and replay exports` — **PASS** (verified `400` missing `messagesHash`, `409` unconfirmed, `403` count mismatch, `403` substituted text with equal count, `200` Markdown export, `409` second replay).
8. `cancelling a proposal prevents subsequent approval replay` — **PASS** (verified `200` cancel followed by `409` replay).
9. `revoking session-export on server blocks proposal even if client requests it` — **PASS** (verified `200` revoke followed by `403` on `/api/policy/propose`).
10. `research mode isolates untrusted source data and pauses memory when requested` — **PASS** (verified `<user_memory_preferences status="paused">`, `<untrusted_external_data>`, and paused-note omission).
11. `/api/chat/stream emits SSE chunks cleanly while enforcing paused-memory isolation` — **PASS** (verified `200`, `event: chunk`, `event: done`, streamed text, and paused memory omission).
12. `/api/docs serves SAR-CAP-001 native doc without external reference strings` — **PASS** (verified `docs/SARATHI_CAPABILITY_COVERAGE_MATRIX.md` clean).
13. `/api/chat and /api/session enforce per-IP rate limiting with 429` — **PASS** (verified `429` on `/api/chat`, sanitized server audit trail without prompt leaks at `/api/policy/audit`, and `429` on `/api/session`).
14. `/api/policy/operator-sim requires auth and writes sanitized simulated step & emergency-stop audit logs` — **PASS** (verified `401` unauthenticated, `400` invalid event type, `200` step approval/Emergency Stop, and sanitized server audit log entries).
15. `session store preserves active LRU sessions when maxSessions capacity evicts idle tokens` — **PASS** (verified touching Session A keeps A active and evicts idle Session B at `maxSessions=2`).

## 2. TypeScript, Build & Dependency Audit

- **TypeScript (`npm run lint` / `tsc --noEmit`):** Passed cleanly across `src`, `server.ts`, `vite.config.ts`, and `tests/` (`0` errors).
- **Production Bundle (`compile_applet` / `vite build`):** Built cleanly with code-split chunks (`0` chunk warnings).
- **Dependency Audit (`bun audit`):** `No vulnerabilities found (checked 244 packages) [162.00ms]`.

## 3. Limitations of Automated Verification

- Live Gemini upstream inference requires `GEMINI_API_KEY` in environment secrets; `tests/security.test.ts` uses `aiClientFactory` so security checks run deterministically without network calls or billing.
- Browser Web Speech (`SpeechRecognition`, `SpeechSynthesis`), `AnalyserNode` audio canvas visualization, and `.txt/.md/.csv/.json` `FileReader` UI controls are verified via TypeScript checks and production bundling rather than headless browser automation.
