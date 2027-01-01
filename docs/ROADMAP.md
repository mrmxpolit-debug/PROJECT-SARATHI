# PROJECT SĀRATHI — Weekly Status Page

## 1 January 2027 · M7 AI orchestration verified with synthetic data

The founder authorized M7 after the M6 synthetic baseline. [Implementation 726b838](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/commit/726b83870aef5d368ffe091a3bfc185ab56af026) reached main. [GitHub Actions run 8](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/actions/runs/53122232789) passed all 44 tests and both HTTPS checks.

| Area | Verification |
|---|---|
| Web prototype | All 18 tests, TypeScript and production build passed. Bun audit found no advisories across 339 packages. Local Chromium checks verified the roadmap, category forwarding and paused memory. |
| M6 foundation | All 12 cases passed, including tenant isolation and reversible migration with the new fifth table. The two-device revocation demo passed. |
| [M7 contracts](../backend/test_m7.py) | All 14 cases passed. Tests cover capability routing, validated proposals, safe errors, timeout, fallback, cancellation, budget ceilings, concurrent reservations, revocation and trace redaction. |
| End-to-end check | An authenticated research request completed over HTTPS with SSE, one reservation and zero monetary spend. |

**Design choices.** The [gateway](../backend/gateway.py) selects between two deterministic fixture models. It validates complete structured replies before streaming chunks. The outline tool can propose only. PostgreSQL enforces monthly account budgets under forced RLS. Each attempt reserves synthetic input and output units, including retries through a fallback. OpenTelemetry retains only the latest 128 sets of redacted attributes locally.

**Limits and decisions.** The [synthetic lab](../backend/README.md) leaves the existing Express chat provider unchanged. No paid provider, live model, real user data or external tool execution was involved. Synthetic credits do not establish provider billing accuracy. Live performance and production readiness remain unverified. Workstreams A–F have no new closure records. G production targets remain unmeasured. M8 persistent memory has not started.

## Earlier milestone · M6 synthetic foundation verified

The founder authorized M6 separately after [Gate 0 and M5 closure](gate0/README.md). [Implementation 31c005f](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/commit/31c005f2a43f90d3a6895cbca3d5d9f91d4c6483) is on main. [GitHub Actions](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/actions/runs/53120730926) passed all 30 tests and the HTTPS demonstration.

### Scope and results

The [FastAPI lab](../backend/README.md) runs alongside the existing web runtime. Each run creates a fresh PostgreSQL 16 database with four tables, forced row-level security and separate application, lookup, migration and retention roles. The lab removes its fixtures and database on normal shutdown. The web prototype continues to use its existing session store.

| [R1 cases](gate0/PRD.md) | Observed result |
|---|---|
| T01–T04 | Verified synthetic MFA assertions, device ownership, idle and absolute session deadlines, logout and revocation of both sessions on the selected device. The unrelated device stayed active. |
| T05–T08 | No unauthorized rows read or modified in the tested cases. Verified pooled connection reuse, audit rollback and immutability for the application role, redaction, cleanup and recovery invalidation. |
| T09–T10 | Alembic upgrade, downgrade and second upgrade reproduced constraints, policies and migration state. The existing web server started independently with its AI provider disabled. |
| T11–T12 | Verified TLS, limits, safe dependency failures and rejection of a stale write after device revocation. |
| Web regression | All 18 existing tests passed. Strict TypeScript and production build passed. Bun audit reported zero advisories across 339 packages. |
| HTTPS demonstration | Two synthetic devices registered. One was revoked, the other retained access, and exactly one revocation event appeared in the audit history. |

**Reproduction.** See [setup and rollback](../backend/README.md), [12 integration tests](../backend/test_m6.py) and the [CI workflow](../.github/workflows/ci.yml). The local clean run used Python 3.12.16, PostgreSQL 16.16, Node 24.24.0 and Bun 1.5.0. Chromium checks covered the gate and roadmap views, memory categories and paused note omission.

**Limits.** MFA and recovery use a synthetic issuer. The single-process rate limit and nonce store are local. No production identity, persistent deployment, external provider calls or paid resources were used for M6. The test does not attest host disk encryption, production backup deletion or hosted tenant isolation. The dependency advisory result covers the Bun lockfile. Python package consistency was checked with pip.

**Governance.** The [historic gap](gate0/RECONCILIATION.md) remains accepted only for R1. A–F have no newly verified workstream sign-offs. Workstream G production targets remain unmeasured. M7 and production deployment remain outside this authorization.

### Earlier milestone decisions

| Decision | Evidence and scope |
|---|---|
| Gate 0 | The founder and technical reviewer approved [G1–G4 and SAR-G0-R1](gate0/README.md). The scoped charter and PRD now govern the first slice. |
| Historical gap | [P0-01](gate0/RECONCILIATION.md) was explicitly accepted. The old PRDs and Phase 0 checklist remain unrecovered. Reconcile them if found. |
| M5 | Client direction, database blueprint, threat model, privacy review and rollback plan accepted. Revision [0b1b017](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/commit/0b1b017541563751893ccaf0e8e3dff3ccf5a30f) merged into main. [CI run 4](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/actions/runs/53119608065) passed tests, type checking, production build and dependency audit. |

See the [master roadmap](roadmap/UPGRADE_ROADMAP.md) for later milestones.

### Earlier audit · before the ten founder decisions

**Hold M6.** [Reviewed revision 4ab44e2](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/commit/4ab44e24e965ab394e5735244e6d85c2a381feaa) passed [CI run 2](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/actions/runs/53118816613). That establishes the web baseline. Product approval, M5 design acceptance and M6 implementation authority are separate decisions. The findings below describe the earlier revision. The R1 decision record above governs current status.

#### Gate evidence

The [start checklist](INITIAL_START_REQUIREMENTS.md) defines the exit conditions. The [traceability matrix](blueprint/REQUIREMENTS_TRACEABILITY.md) records four open items, one partial item and two implemented artifacts.

| Item | Finding | Action and owner |
|---|---|---|
| START-001 | Open. Charter approval was reported. | Founder supplies the controlling SAR-DOC-001 v1.0 and dated approval or confirms the exact revision after review. |
| START-002 | Open. Both complete PRDs and a comparison are missing. | Product owner supplies SAR-DOC-002 v1.0 and candidate v1.1 and records additions, removals, changes and unresolved conflicts. |
| START-003 | Partial. The capability matrix covers categories. | Architect maps each requirement to its charter objective, module and acceptance evidence. Verify the reported 198 requirements in 16 modules and explain changes in the selected version. |
| START-004 | Open. ADR-004 remains open. | Founder selects one reconciled PRD by version and revision, records exceptions and approves it. The Master Vision is a discussion draft. |
| START-005 | Open. The exact Phase 0 item is unidentified. | Product owner provides the original checklist, item and owner. Record closure evidence or an explicit founder risk acceptance with rationale, mitigation and review date. An unidentified risk cannot be evaluated. |
| START-006 | Register exists. Several entries remain proposals. | Architect records each decision, owner, date, revision, rationale, trade-offs and impact. Link the actual approval evidence. |
| START-007 | Web slice delivered. M6 scope and criteria are documented. | Founder and technical lead agree the first M6 journey, scope, tests and rollback below. Keep implementation authority separate. |

For Gate 0 closure, confirm the controlling PRD, the Phase 0 disposition and the agreed first slice. Keep source documents in approved storage and reference their revisions here. A–F completion records remain unverified. [Workstream G](MASTER_VISION.md) targets still need measurements.

#### Earlier recommendations and design questions

1. **Client direction.** Ratify [ADR-001](adr/ARCHITECTURAL_DECISION_REGISTER.md) for Flutter, Dart and Riverpod across Windows, macOS, Linux, Android and iOS. Confirm whether to include [Flutter Web convergence at M12](architecture/CROSS_PLATFORM_STRATEGY.md). Preserve the React/Vite/Express prototype. The register places sign-off at M12 while the [M5 exit criteria](roadmap/UPGRADE_ROADMAP.md) require it now. Follow the earlier gate unless the founder explicitly revises it. Client implementation remains deferred.
2. **Backend and schema.** Confirm ADR-002 and mandatory ADR-007 with [SAR-DB-MEM-001 v1.0](architecture/DATABASE_AND_MEMORY_ARCHITECTURE.md). The proposed stack uses Python 3.12, FastAPI, SQLAlchemy, Alembic, PostgreSQL 16, pgvector and forced tenant isolation. Treat the 19 tables as the target design. Limit initial provisioning to identity, devices, sessions, audit and required support structures.
3. **Threat model and privacy.** Record the security review and sign-off for [SAR-SEC-TM-001 v1.0](security/SECURITY_AND_THREAT_MODEL.md) and SEC-001–010. Retain ADR-003 cloud-only direction and synthetic data limits, ADR-005 prototype protections, ADR-006 separation of reasoning, policy, execution and verification, and ADR-008 restrictions on future device access. Paid services, new external actions and production data remain outside scope.
4. **Operating boundaries.** Confirm the current repository as canonical, who can merge, distribution and [license policy](../CONTRIBUTING.md). No open-source license is recorded. Recommended for M6 is isolated development and test infrastructure with synthetic identities, no paid resources and no production deployment. Record any deferred provider, region, voice, integration, packaging and hosting decisions with owners before their relevant milestones.
5. **Separate kickoff.** After evidence and design decisions are recorded, explicitly authorize only the M6 backend alongside the preserved prototype. This audit grants no authority for M6–M14.

#### Database review and proposed first slice

The blueprint defines transaction-local ownership, forced RLS for tenant data, hashed session tokens and append-only audit events. It is a logical design. Resolve these details with the backend and security reviewers before approving implementation.

- **Identity and recovery.** Select the initial sign-in method from the [API options](api/API_AND_BACKEND_REVIEW.md). Specify MFA enrollment, recovery, session expiry and immediate revocation, including how device revocation terminates sessions.
- **Ownership.** Define the users.id policy, identity bootstrap, same-owner relationships between devices and sessions, worker permissions and connection reuse tests. The example policy covers memory items only.
- **Data lifecycle.** Document encryption and key ownership, retention by data class, audit redaction, account deletion and backup expiry. For later memory work, reconcile the embedding filter referencing deleted_at with its location on memory_items and define a measurable purge deadline.
- **First proof.** A synthetic user signs in, completes MFA, registers a device and revokes it. Verify that its session immediately stops working and a sanitized audit record remains. Run [isolation tests](audit/TESTING_AND_ACCEPTANCE_PLAN.md) with two users and missing identity, require zero cross-user reads or writes, and verify Alembic upgrade and downgrade. Document reproducible backend setup and run these checks in CI during M6. On rollback, isolate the service and reverse the migration in the test environment. These are M6 acceptance checks, not completed M5 tests.

### GitHub Actions CI · Passed

[Run #1](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/actions/runs/53118736641) passed on [main commit f184b1c](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/commit/f184b1cb6a06b400e7f4278630e686d79c528702). GitHub confirmed that the frozen dependency install, full test suite, TypeScript check, production build and dependency audit all succeeded.

The [CI workflow](../.github/workflows/ci.yml) runs on pushes to `main` and pull requests targeting `main`. It also supports [manual runs](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/actions/workflows/ci.yml). The test command now discovers every `*.test.ts` file under `tests/`. A clean local run reproduced all four checks with 18 tests passing and zero advisories.

### Changes since the previous audit

| Area | Change and evidence |
|---|---|
| Dependencies | Updated the single transitive [ws lock entry](../bun.lock) under @google/genai from 8.23.1 to 8.23.4. Four high advisories cleared (GHSA-rx28-c24h-x234, GHSA-w7p6-25gg-jppr, GHSA-8862-65x6-997w, GHSA-25qv-j4h4-x525). |
| Memory | [Chat requests](../src/App.tsx) preserve label, category and pin state. [Paused requests](../src/utils/chatMemory.ts) send no notes. Older clients retain the Context default. |
| Documentation | Addressed the [five findings in §3.2](../reports/M5_FINAL_VERIFICATION_REPORT.md). The [schema](architecture/DATABASE_AND_MEMORY_ARCHITECTURE.md) lists 19 tables. The [readiness report](audit/PRODUCTION_READINESS_REPORT.md), [UI plan](audit/UI_UX_REVIEW.md) and [app milestones](../src/data/projectBaseline.ts) follow M6–M14. The [prototype uses Vite 8](architecture/TARGET_SYSTEM_ARCHITECTURE.md). The [blueprint](blueprint/MASTER_PRODUCT_BLUEPRINT.md) distinguishes 15 modules from 16 capability categories. [Redis coordination](ARCHITECTURE.md) starts at M6. |

### Reproduced checks

Tested against main baseline `908c3b0` plus these changes on Linux with Node 24.24.0 and Bun 1.5.0.

- `bun install --frozen-lockfile` succeeded. `bun audit` reported zero advisories across 339 packages checked.
- `npm test` passed all [18 tests](../tests/security.test.ts), including the original 15 and three new regressions. None failed or skipped. Node loads tsx directly to avoid the CLI pipe permission error.
- `npm run lint` passed strict TypeScript checks. `npm run build` succeeded with Vite 8.4.1.
- The production server returned a healthy response. Chromium captured a Project note in a streaming request and an empty list after pause. Chat responses were mocked. Live model generation remains unverified.

---

## Historical planning baseline

The original planning sequence below predates the prototype. Use the master roadmap above for current milestone numbers.

### M0 — Baseline closure

- Identify and resolve the outstanding Phase 0 checklist item(s).
- Trace PRD requirements back to Product Charter v1.0.
- Validate candidate PRD v1.1 and reconcile it with PRD v1.0.
- Obtain formal approval of SAR-DOC-002.
- Record signed architecture decisions.

**Exit evidence:** approved PRD, traceability, resolved Phase 0 checklist, and signed architecture decisions.

### M1 — Technical foundation

- Establish the selected application and service structure after architecture approval.
- Keep secrets out of source control.
- Define authentication and permission boundaries.
- Add a repeatable build and continuous-integration checks.
- Verify repository history and remote publication.

**Exit evidence:** clean and pushed repository, app skeleton, CI/build evidence, secrets handling, and authentication/permission model.

### M2 — First usable assistant slice

- Implement a basic chat interface.
- Connect it to the selected cloud AI provider.
- Handle service errors and basic conversation state.
- Add automated tests.

**Exit evidence:** demonstrable working slice and test evidence.

### M3 — Platform capability layer

- Add supported integrations and device/workspace workflows.
- Gate actions behind explicit permissions.
- Add user confirmation behavior for consequential actions.
- Maintain appropriate audit behavior.

**Exit evidence:** tested, permission-gated capabilities with confirmation and audit behavior.

### M4 — Cross-platform validation

- Produce platform-specific builds for claimed target platforms.
- Test each platform independently.
- Document platform limitations and evidence.

**Exit evidence:** build and test evidence for each platform claimed as supported.

## Broader planning scope

The project planning scope has been described as Phase 0 through Phase 16. The detailed names, dependencies, and acceptance criteria for every phase are not reproduced in the available audit. They should be imported from the approved project planning documents rather than guessed here.

## Cross-cutting work to resolve during planning

- Privacy and data handling
- Permission model and user consent
- Security boundaries
- Data retention
- User confirmation for device/workspace actions
- Requirements traceability
- Acceptance criteria and test coverage
- Platform-specific validation

## Status update rule

Update this roadmap only when there is evidence: an approved decision, merged implementation, reproducible build, test result, or release artifact. Do not mark a milestone complete based only on an intention or an unverified local change.

---

## Current Workspace Reconciliation Note

- **Active Web Prototype (`M0–M5` Hardened Slice):** An interactive web prototype (`server.ts` + `src/`) is active in this workspace to validate the three-mode experience (`Companion`, `Operator` planner-only + simulated audit, `Research`), SHA-256 `parameterDigest` + `messagesHash` Policy Plane confirmations, permission-gated Web Speech, and SSE streaming using **synthetic test data only**.
- **Canonical Production Roadmap (`M6–M14`, Planned):** See [docs/roadmap/UPGRADE_ROADMAP.md](roadmap/UPGRADE_ROADMAP.md) (`SAR-ROADMAP-MASTER-001`) for the full canonical `M0–M14` milestone breakdown (`FastAPI`, `PostgreSQL + pgvector + RLS`, `10` specialist agents, sandboxed connectors, and unified `Flutter + Dart` builds across 5 OS families + Web) gated on Gate 0 closure and explicit architectural sign-offs.

