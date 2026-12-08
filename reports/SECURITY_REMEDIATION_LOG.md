# PROJECT SĀRATHI — Security Remediation Log

**Document ID:** `SAR-SEC-REM-001`  
**Target Branch State:** AI Studio Workspace Prototype

| Date / Phase | File(s) Modified | Change Summary | Control Addressed |
|---|---|---|---|
| Audit Remediation #1 | `server.ts` | Replaced trust-on-client `/api/action-preview` (`confirmed: true`) with fail-closed `403 CONFIRMATION_DIGEST_REQUIRED` response and introduced server-side ephemeral session store (`POST /api/session`) storing SHA-256 hashed Bearer tokens. | `SEC-005`, `SEC-008` |
| Audit Remediation #2 | `server.ts` | Added `GET/POST /api/policy/permissions` enforcing deny-by-default rules and returning `403 POLICY_DENIED` if any caller attempts to enable `workspace-actions` in M2. | `SEC-003`, `SEC-004`, `SEC-010` |
| Audit Remediation #3 | `server.ts` | Implemented two-step `POST /api/policy/propose` + `POST /api/policy/confirm` with server-computed SHA-256 `parameterDigest`, 15-minute expiration (`410`), and single-use replay rejection (`409`). | `SEC-005`, `SEC-008`, Safeguard #1 |
| Audit Remediation #4 | `server.ts` | Hardened `/api/chat`: dropped trust in client `grantedPermissions`, sanitized control chars (`sanitizeControlText`), validated `activeView` against `ALLOWED_VIEWS`, omitted paused memory notes, isolated Research excerpts in `<untrusted_external_data>`, added `128kb` body cap, `30s` timeout, and per-IP sliding-window rate limiting (`429`). | `SEC-007`, `SEC-009`, Safeguard #5, #6 |
| Audit Remediation #5 | `server.ts` | Added baseline HTTP security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), geolocation=(), microphone=(self)`, `Cache-Control: no-store`) while preserving iframe preview compatibility. | `SEC-002`, Browser Hardening |
| Audit Remediation #6 | `server.ts` | Added explicit `resolved.startsWith(rootDir + path.sep)` path confinement verification in `loadRepositoryDocs()`. | Path Traversal Defense |
| Audit Remediation #7 | `src/App.tsx`, `src/components/CompanionView.tsx` | Migrated frontend from `/api/action-preview` to `/api/session` (token kept strictly in `useRef`, never `localStorage`), server-backed `/api/policy/permissions`, and digest-bound `/api/policy/propose` + `/confirm` flows for Session Export and simulated Operator previews. | `SEC-004`, `SEC-005`, `SEC-008` |
| Audit Remediation #8 | `tests/security.test.ts` | Created 8-case automated regression suite verifying headers, fail-closed legacy endpoint, `401` auth gate, `403` workspace block, digest binding/tamper/replay, permission revocation, Research untrusted delimiting, and `429` rate limit. | Continuous Verification |
