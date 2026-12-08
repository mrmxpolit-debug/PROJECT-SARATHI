# PROJECT SĀRATHI — Roadmap

This roadmap records the project scope and the next milestones supported by the current project audit. It intentionally does not invent names or deliverables for individual phases where the source material only confirms a Phase 0–16 planning scope.

## Current position

**Current maturity:** Product definition / requirements planning  
**Phase 0:** Previously reported blocked  
**Implementation:** Not started in the last verified project-status update

## Immediate sequence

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

