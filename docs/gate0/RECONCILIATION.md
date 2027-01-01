# Source reconciliation and Phase 0 decision log

**SAR-G0-RECON-R1 · 1 January 2027 · Proposed**

## Source register

| Source | Audit result | Proposed treatment |
|---|---|---|
| SAR-DOC-001 v1.0 | Approval reported in [initial requirements](../INITIAL_START_REQUIREMENTS.md). Original and approval evidence unavailable. | Adopt [Charter R1](CHARTER.md) prospectively for this slice only. |
| SAR-DOC-002 v1.0 | Reported 198 requirements and 16 modules. Individual statements unavailable. | Preserve count as historical context. No item-level coverage claim. |
| SAR-DOC-002 candidate v1.1 | Text and change log unavailable. | Additions, removals and changes are unknown. Neither historic version is selected. |
| Master Vision and later planning materials | [Master Vision](../MASTER_VISION.md) is a discussion draft. The [product blueprint](../blueprint/MASTER_PRODUCT_BLUEPRINT.md) groups features into 15 modules. | Use [16 capability categories](../SARATHI_CAPABILITY_COVERAGE_MATRIX.md) for R1 traceability. Preserve the distinct historic taxonomy. |
| Original Phase 0 checklist | Exact blocker, owner and outcome unavailable. | Keep the historic record unresolved. Use the explicit decision below. |

The [R1 matrix](PRD.md) introduces R01–R25. Each row links an objective, category, milestone and observable result. No original requirement has been declared satisfied, removed or superseded by inference.

## P0-01 · Historical evidence gap

**Owner:** Product owner. **Decision maker:** Founder. **Status:** Open. **Review:** Before M6 and again before expanding scope.

- **Preferred limited replacement:** Adopt R1 only for synthetic identity and device work. Accept that missing requirements or a historical blocker may force redesign. Keep all real data, paid services and external actions excluded. Preserve the web baseline and reversible development migrations. Record rationale and the dated decision before treating this as a disposition for the new gate.
- **Alternative:** Keep the gate open until both PRDs, the charter and Phase 0 checklist are available. Compare exact revisions before adoption.

If originals appear, preserve their source, date, approval and revision. Map every old ID to its charter objective and R1 ID or mark it unmatched. Classify each as unchanged, changed, added, removed or conflicting, with justification. Recheck the reported totals. Pause affected work on unresolved scope, privacy or security conflicts. Founder review is required for changes.

## Replacement checklist

| Item | Accountable role | Evidence now | Closure needed |
|---|---|---|---|
| START-001 | Founder | Charter R1 proposed | G1 adoption or verified original |
| START-002 | Product owner | Comparison blocked, gap recorded | G2 replacement decision or complete comparison |
| START-003 | Architect | R1 matrix complete for its own scope | Review R1 links and document historic coverage limits |
| START-004 | Founder | PRD R1 proposed | Select controlling revision under G1 and G2 |
| START-005 | Founder and product owner | P0-01 open | Explicit documented disposition under G2 |
| START-006 | Architect | F01–F10 dated and linked to ADRs | Record G1–G4 outcomes, owners and exceptions |
| START-007 | Technical lead | R01–R12 and rollback defined | Agree G4 scope and acceptance. Obtain separate kickoff authority. |

## Review findings and boundaries

The design review identified missing identity bootstrap rules, cross-owner references, revocation timing, deletion deadlines and audit lifecycle. The [database changes](../architecture/DATABASE_AND_MEMORY_ARCHITECTURE.md) and [risk table](../security/SECURITY_AND_THREAT_MODEL.md) address them at specification level. Security and privacy acceptance is pending. No runtime assurance follows from this review.

Workstreams A–F lack verified closure records. Workstream G targets remain unmeasured. Keep these visible in the weekly report. The proposed replacement does not certify any workstream.

Use the [founder decision record](README.md) for disposition. If the proposal is rejected, retain revision 7a5d8c8 and the original gate. No data migration is needed.
