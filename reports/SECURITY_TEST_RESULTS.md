# PROJECT SĀRATHI — Security Test & Audit Results

**Document ID:** `SAR-SEC-TEST-001`  
**Test Runner:** `tsx --test tests/security.test.ts` (`npm test`)  
**Dependency Audit:** `bun audit`

---

## 1. Automated Security Regression Suite (`npm test`)

Executed against `createApp()` in `server.ts` using isolated mock AI client factory and per-suite rate-limit resets:

- **Command:** `npm test` (`tsx --test tests/security.test.ts`)
- **Result:** `8` tests run · `8` passed · `0` failed · Duration: `~849 ms`

### Executed Test Cases

1. `sets baseline HTTP security headers without breaking iframe embedding` — **PASS** (verified `x-content-type-options: nosniff`, `referrer-policy: no-referrer`, and `x-frame-options: null`).
2. `legacy /api/action-preview fails closed without digest confirmation` — **PASS** (verified `403` with `code: CONFIRMATION_DIGEST_REQUIRED`).
3. `policy routes reject unauthenticated calls with 401` — **PASS** (verified `401` when Bearer token omitted).
4. `server refuses enabling workspace-actions permission in M2 prototype` — **PASS** (verified `403` with `code: POLICY_DENIED`).
5. `policy confirmation verifies digest, blocks parameter tampering, and blocks replay` — **PASS** (verified `201` proposal, `403` on tampered digest, `200` on exact match, `409` on replay).
6. `revoking session-export on server blocks proposal even if client requests it` — **PASS** (verified `200` revoke followed by `403` on `/api/policy/propose`).
7. `research mode isolates untrusted source data and pauses memory when requested` — **PASS** (verified `<user_memory_preferences status="paused">`, `<untrusted_external_data label="Web snippet">`, and omission of paused note content).
8. `/api/chat enforces per-IP rate limiting with 429` — **PASS** (verified 4 allowed requests followed by `429` on 5th request).

## 2. Dependency Vulnerability Audit (`bun audit`)

- **Command:** `bun audit`
- **Result:** `No vulnerabilities found (checked 244 packages) [167.00ms]`

## 3. Limitations of Automated Verification

- Live Gemini upstream inference requires `GEMINI_API_KEY` configured in environment secrets; `tests/security.test.ts` uses an injected `aiClientFactory` so security controls run deterministically without external network calls or paid usage.
- Browser UI voice dictation (`SpeechRecognition`) and Markdown download behavior are verified via TypeScript compilation (`tsc --noEmit`), Vite bundle build (`vite build`), and manual DOM/API smoke checks rather than headless browser automation.
