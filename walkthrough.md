# Security Summary

Your **PROJECT SĀRATHI** web prototype now routes permissions, session exports, and simulated Operator action approvals through server-verified checks rather than trusting browser requests alone:

- **Server-Verified Approval Checks:** Every consequential preview or session export now starts with an ephemeral server session token (kept only in memory, never saved in browser storage) and requires a two-step proposal and SHA-256 digest confirmation before the server marks it approved. Replaying or altering an approval request is rejected automatically.
- **Locked-Down Workspace Execution:** External OS, file, and browser automation permissions stay blocked on the server (`403`) until later security gates and threat reviews are completed.
- **Safer AI Context Isolation:** The backend ignores permission lists sent by the browser, strips control characters, omits your memory notes completely whenever memory is paused, and isolates pasted Research excerpts inside untrusted-data boundaries.
- **Abuse & Secret Protection:** Your Gemini API key remains strictly server-side, chat traffic is rate-limited per IP, response headers prevent MIME-sniffing and unnecessary referrer leakage, and provider errors avoid exposing stack traces or credentials.

**Important Prototype Scope Note:** Session tokens, permission states, and rate-limit counters live in server memory for this prototype and clear whenever the server restarts. Real user login accounts, long-term database storage, and live external tools remain unbuilt for future milestones.

---

## PoC Verification

All automated security checks and dependency scans ran cleanly after the application updates:

- **Automated Security Regression Suite (`npm test`):** **8 / 8 tests passed** (`tsx --test tests/security.test.ts`), verifying:
  - Baseline HTTP security headers without breaking preview framing (`nosniff`, `no-referrer`).
  - Fail-closed rejection (`403`) of the legacy direct-confirmation `/api/action-preview` endpoint.
  - Authentication check (`401`) on policy endpoints without a valid session token.
  - Server-side block (`403`) when attempting to enable `workspace-actions`.
  - End-to-end two-step digest confirmation (`201` propose -> `403` tampered digest -> `200` valid approve -> `409` blocked replay).
  - Server-enforced permission revocation blocking subsequent `export-session-brief` proposals (`403`).
  - Research Mode `<untrusted_external_data>` delimiting and complete omission of paused memory notes from AI instructions.
  - Per-IP sliding-window rate limiting on `/api/chat` (`429`).
- **Dependency Audit (`bun audit`):** **0 known vulnerabilities** across **244 packages**.
