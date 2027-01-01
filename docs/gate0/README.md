# Gate 0 founder review

**SAR-G0-R1 · 1 January 2027 · Proposed replacement baseline**

**Decision requested:** Accept, amend or reject the replacement records and design below. M6 stays on hold. Acceptance of the documents by itself does not authorize implementation, provisioning or deployment.

This review starts from [7a5d8c8](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/commit/7a5d8c8f232b21c3d34bebc9fb725cfb2b1a2f06). [CI run 3](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/actions/runs/53119106508) tested the web prototype. The [original checklist](../INITIAL_START_REQUIREMENTS.md) and [M5–M6 roadmap](../roadmap/UPGRADE_ROADMAP.md) define the gates.

## Decisions already made

The founder approved all ten recommendations on 1 January 2027 in the project conversation. The scope of each decision is recorded below. Technical details proposed in R1 remain under review.

| ID | Approved direction | Effect |
|---|---|---|
| F01 | Flutter, Dart and Riverpod | Shared client direction approved now. M12 remains the implementation milestone. Preserve the web prototype. Confirm the proposed Flutter Web transition separately in R1. |
| F02 | Python and FastAPI | Future backend runs alongside the prototype. |
| F03 | PostgreSQL 16, pgvector and forced RLS | Accept the storage direction. Detailed schema and access controls require review. |
| F04 | Preserve the prototype | Keep React, Vite, Express and existing tests operational. |
| F05 | Provider-independent cloud AI only | Keep provider selection behind an adapter. No model integration in M6. |
| F06 | Isolated development with synthetic data only | No real accounts, personal data or production connections. |
| F07 | mrmxpolit-debug/PROJECT-SARATHI | Canonical repository. No change to collaborator privileges. |
| F08 | Defer open-source licensing | No license change. |
| F09 | No paid infrastructure without approval | No subscriptions, paid APIs or cloud provisioning authorized. |
| F10 | Identity, sessions, devices, isolation and audit | Defines the initial M6 boundary. Start requires a separate decision. |

## Proposed records and remaining decisions

| Record | What needs a decision |
|---|---|
| [Charter R1](CHARTER.md) and [PRD R1](PRD.md) | Adopt these prospective, versioned replacements as the working authority for the first slice. Confirm the first journey, the five native targets and the proposed M12 web transition. |
| [Reconciliation and Phase 0](RECONCILIATION.md) | Decide whether to replace the unavailable historic baseline for this limited scope or wait for originals. Acknowledge the residual risk explicitly. |
| [Database design](../architecture/DATABASE_AND_MEMORY_ARCHITECTURE.md) and [threat model](../security/SECURITY_AND_THREAT_MODEL.md) | Review the proposed identity method, ownership, revocation, retention and test plan. Record the technical/security reviewer, findings, disposition and sign-off. |
| [Decision register](../adr/ARCHITECTURAL_DECISION_REGISTER.md) | Accept the proposed interpretation of ADR-004 for this slice and the remaining operating rules. Owner reviews and merges documentation after approval. No permission change is proposed. |

## Decision record to complete

Record the exact reviewed commit, approver, role, date, decision and reasons for any exception. Leave unresolved entries pending. The founder may also serve as technical reviewer if explicitly recorded.

- [ ] **G1** Adopt SAR-G0-CHARTER-R1 and SAR-G0-PRD-R1 with the embedded traceability matrix.
- [ ] **G2** Choose the limited replacement path in P0-01 and accept its documented residual risk, or supply the originals and keep the gate open for comparison.
- [ ] **G3** Accept the reconciled database and threat designs after recording the technical and privacy review, including remaining risks.
- [ ] **G4** Confirm the acceptance tests, rollback boundary and owner-only merge proposal. Record Gate 0 and M5 exit only when their evidence is complete.

**Current disposition:** G1–G4 pending. No historical closure, new production capability or broad M6–M14 authorization is implied. A later instruction must expressly authorize starting M6. No implementation belongs in this review.
