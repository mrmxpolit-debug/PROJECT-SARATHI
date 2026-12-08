# PROJECT SĀRATHI — TESTING, SECURITY VERIFICATION & ACCEPTANCE PLAN (`SAR-TEST-PLAN-001`)

**Version:** 1.0 (M5 Verification Suite & M6–M14 Gate Plan)

---

## 1. Current Prototype Verification Stack (Active & Executable)

| Check Layer | Command / Tool | Scope Covered | Pass Criteria |
|---|---|---|---|
| **Security & API Regression** | `npm test` (`tsx --test tests/security.test.ts`) | Security headers/CSP/iframe check, `401` auth enforcement, `workspace-actions` `403`, voice permission revocation, SHA-256 `parameterDigest` + tamper/replay rejection (`403`/`409`), export `messagesHash` integrity (`403`), Operator simulated server audit (`POST /api/policy/operator-sim`), paused-memory isolation, untrusted excerpt wrapping, SSE stream safety, `429` per-IP limits, zero banned strings in `/api/docs`, LRU session eviction | 100% tests passing (`0` failures) |
| **Strict TypeScript Check** | `npm run lint` (`tsc --noEmit`) | All server, client (`src/**`), and test files (`tests/**`) | `0` compiler errors |
| **Production Bundle Check** | `npm run build` (`vite build`) | Tree-shaking, `@custom-variant dark` Tailwind CSS, lazy view chunking | Clean build, zero oversized chunk warnings |
| **Supply-Chain Audit** | `bun audit` | Installed npm production + dev dependency graph | `0` known CVEs |
| **Live Runtime HTTP Smoke** | `curl` / `fetch` against `http://127.0.0.1:3000` | Real running Express/Vite server session issuance, auth rejection, policy endpoints, CSP header check | Live `200`/`201`/`401`/`403` verified |

---

## 2. Canonical Multi-Layer Test Plan (M6–M14 Expansion)

1. **Backend Unit & Domain Tests (`pytest`):**
   - Agent routing boundaries, Planner dependency DAG validation, secret/PII exclusion filter, citation integrity checker, and quota ledger math.
2. **PostgreSQL Row-Level Security Negative Isolation Suite:**
   - Execute queries as User A while attempting to read/update/delete User B `memory_items`, `messages`, `action_proposals`, `files`, and `document_embeddings`.
   - Test missing `app.current_user_id` session variable → must fail closed (`0` rows).
   - Test memory deletion propagation → vector similarity search immediately returns zero matches for purged item IDs.
3. **Provider & Connector Mock Contract Tests:**
   - Replay deterministic provider fixtures (including timeouts, `429`, malformed JSON, prompt-injection payloads inside mocked web/PDF fixtures).
   - Verify no connector executes when `ParameterDigest` mismatches, TTL expires, permission is revoked, or Emergency Stop is active.
4. **Cross-Platform Client Tests (`flutter test` + Platform CI):**
   - Widget tests for Companion, Operator, Research, Memory, Accessibility semantics, and `en` / `hi` rendering.
   - Dedicated OS runners compiling and launching release bundles on Windows, macOS, Linux, Android Emulator, and iOS Simulator before marking any OS `Verified`.
5. **End-to-End Playwright / Integration Flows:**
   - Full browser flows: session boot → mode switch → persistent state across tabs → voice permission grant/revoke → Operator step approval & Emergency Stop → verified brief export.
6. **Load, Chaos & Backup/Restore Drills (M14):**
   - Sustained SSE concurrency stress, Redis/PostgreSQL connection blip recovery, and full encrypted backup restoration drill validating RPO/RTO targets.

---

## 3. Milestone Exit Acceptance Criteria Summary

- **M5 Exit Criteria (Current Milestone):**
  1. All 16 Part K architecture, security, DB, API, UX, cross-platform, testing, and readiness documents written and traceably reconciled.
  2. Uncovered prototype defects closed cleanly (`messagesHash` export tamper verification, LRU session eviction, preserved `CompanionView` workflow/draft state on tab switch, server-audited Operator simulation endpoint, TTS clipping & race guard, dead CSS & label sync).
  3. Re-executed `npm test`, `npm run lint`, `npm run build` (`compile_applet` + `lint_applet`), `bun audit`, and live HTTP checks against `http://127.0.0.1:3000` all passing cleanly after final edit.
- **M6–M14 Exit Gates:** Governed step-by-step in `/docs/roadmap/UPGRADE_ROADMAP.md` (`SAR-ROADMAP-MASTER-001`), requiring green automated tests and explicit human sign-off on high-impact architectural transitions.
