# Gate 0 and M5 closure record

**SAR-G0-R1 · Adopted 1 January 2027 · Gate 0 closed for the R1 scope · M5 closed**

The founder, acting as technical reviewer, explicitly approved G1–G4 and SAR-G0-R1 in the project conversation on 1 January 2027. The approval covers the documented gaps and residual risks in revision [0b1b017](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/commit/0b1b017541563751893ccaf0e8e3dff3ccf5a30f). That exact revision merged into main and passed [CI run 4](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/actions/runs/53119608065).

**Separate kickoff recorded on 1 January 2027.** The founder authorized M6 under SAR-G0-R1 after G1–G4. Scope is limited to the [isolated synthetic backend](../../backend/README.md). No production deployment, real accounts, paid services or M7 work is authorized.

## Final decisions

- [x] **G1** Adopt [Charter R1](CHARTER.md) and [PRD R1](PRD.md) with their scoped traceability matrix. The first journey covers synthetic identity, sessions, devices, isolation and audit.
- [x] **G2** Accept [P0-01](RECONCILIATION.md) through limited replacement. The original charter, PRDs and Phase 0 record remain unavailable. Historical requirements may require redesign. Preserve the prototype, keep changes reversible and reconcile originals if recovered.
- [x] **G3** Approve the [database design](../architecture/DATABASE_AND_MEMORY_ARCHITECTURE.md) and [threat model](../security/SECURITY_AND_THREAT_MODEL.md) after the technical and privacy review. The founder accepts the documented limits of synthetic identity, local isolation and deletion evidence. Production recovery and hosted data handling remain unverified.
- [x] **G4** Accept T01–T12, the isolated rollback plan and owner-only merge policy. Record Gate 0 and M5 closure. Repository permissions and branch rules were unchanged.

The [ADR register](../adr/ARCHITECTURAL_DECISION_REGISTER.md) records the design choices. [M5 exit](../roadmap/UPGRADE_ROADMAP.md) rests on the approved client direction, reviewed designs, prototype hardening and green web CI. See [M6 test evidence](../ROADMAP.md) for T01–T12.

## Decisions already made

The founder approved all ten recommendations on 1 January 2027 in the project conversation. The scope of each decision is recorded below. G1–G4 above complete the scoped design review.

| ID | Approved direction | Effect |
|---|---|---|
| F01 | Flutter, Dart and Riverpod | Shared client direction approved now. M12 remains the implementation milestone. Preserve the web prototype. Evaluate Flutter Web at M12. |
| F02 | Python and FastAPI | Future backend runs alongside the prototype. |
| F03 | PostgreSQL 16, pgvector and forced RLS | Accept the storage direction. G3 approved the scoped design. |
| F04 | Preserve the prototype | Keep React, Vite, Express and existing tests operational. |
| F05 | Provider-independent cloud AI only | Keep provider selection behind an adapter. No model integration in M6. |
| F06 | Isolated development with synthetic data only | No real accounts, personal data or production connections. |
| F07 | mrmxpolit-debug/PROJECT-SARATHI | Canonical repository. No change to collaborator privileges. |
| F08 | Defer open-source licensing | No license change. |
| F09 | No paid infrastructure without approval | No subscriptions, paid APIs or cloud provisioning authorized. |
| F10 | Identity, sessions, devices, isolation and audit | Defines the initial M6 boundary. Start requires a separate decision. |
