# Product requirements and acceptance matrix

**SAR-G0-PRD-R1 · Adopted 1 January 2027 · Owner: Product owner**

This is a scoped replacement for the role of SAR-DOC-002. IDs below belong to R1 only. The original v1.0 and candidate v1.1 could not be compared. [Reconciliation](RECONCILIATION.md) explains the consequences.

## First journey

A synthetic account holder signs in on two test devices, completes MFA, lists active devices, confirms removal of one and inspects the audit trail. The removed device loses access immediately. A second account cannot observe or modify either device. If the identity or policy service cannot establish authority, the request stops with a safe error.

Inputs are synthetic identity assertions, device identifiers, confirmation and a session reference. Outputs are account-scoped session status, device status and redacted event metadata. No chat, voice, memory, external connector or production AI data enters the M6 database.

## M6 requirements · All mandatory for M6 exit

Each row links a [charter objective](CHARTER.md) and capability to a future acceptance case. The [M6 evidence record](../ROADMAP.md) covers these synthetic cases separately from the web suite.

| ID | Charter / capability | Required behavior | Acceptance evidence |
|---|---|---|---|
| R01 | C1 C2 / CAP-14 | Accept a verified synthetic identity and MFA only. | T01 valid identity succeeds. Missing, expired or wrong-audience assertions and incomplete MFA create no session. |
| R02 | C1 C3 / CAP-14 | Bind each session to one account and one registered device. | T02 list only owned devices. An unrelated device reference cannot create a session. |
| R03 | C1 C2 / CAP-13 | Enforce session expiry and logout server-side. | T03 exercise idle and absolute boundaries with a controlled clock. Logout ends the selected session. |
| R04 | C1 C3 / CAP-13 | Require fresh MFA and exact-target confirmation for device revocation. | T04 revoke device A with two sessions. Both fail on the next request. Device B works. Repeated confirmation cannot duplicate the effect. |
| R05 | C2 / CAP-14 | Enforce ownership on every tenant table, reference and worker task. | T05 test two accounts, missing context, pooled connections, mismatched links and worker reuse. Require zero unauthorized rows read or modified. |
| R06 | C2 C3 / CAP-14 | Record sanitized events for account and device changes. | T06 verify committed changes have an event. Failed event insertion rolls back the change. App role cannot edit or delete events. |
| R07 | C2 / CAP-14 | Limit stored data, retention and logs. | T07 inspect test logs and exports for synthetic canary values, verify expiry cleanup and check that no raw secrets or prompts remain. |
| R08 | C1 C2 / CAP-14 | Recover only through a verified identity reset and invalidate prior sessions. | T08 verify a reset invalidates all devices. Unverified requests receive no account details. |
| R09 | C5 / CAP-16 | Keep schema changes reversible in isolated environments. | T09 run upgrade, downgrade and upgrade on synthetic fixtures. Compare constraints, tenant policies and migration state. |
| R10 | C5 C6 / CAP-16 | Preserve existing web functionality and cost boundaries. | T10 repeat web CI and backend checks with provider calls disabled. Verify zero paid resources and independent prototype startup. |
| R11 | C2 C3 / CAP-14 | Apply rate limits, protected transport, safe errors and fail-closed dependency handling. | T11 verify bounded responses and safe failures during identity, database and cache outages. No successful action without verified authority. |
| R12 | C1 C3 / CAP-14 | Enforce revocation during concurrent use. | T12 submit a pending change across a revocation boundary. No stale authority may commit after revocation. |

## Product coverage beyond the first slice

These are proposed future requirements across the remaining [capability categories](../SARATHI_CAPABILITY_COVERAGE_MATRIX.md). They preserve product direction without authorizing work. Category IDs do not reconstruct the historic module list.

| ID | Charter / capability | Target | Expected behavior and acceptance |
|---|---|---|---|
| R13 | C4 / CAP-01 | M8 | Conversation respects mode. Switching between modes preserves each draft and never executes a plan. |
| R14 | C1 / CAP-02 | M8 | Persona preferences are reversible. Reset restores defaults without changing permissions. |
| R15 | C1 / CAP-03 | M12 | Voice requires consent. Revocation stops capture and each language is validated independently. |
| R16 | C5 / CAP-04 | M12 | Visual state distinguishes listening, idle and errors. Reduced motion preserves status text. |
| R17 | C2 / CAP-05 | M8 | Users inspect, edit, categorize, pin, pause and delete notes. Paused retrieval is empty and deletion removes indexed copies. |
| R18 | C6 / CAP-06 | M7 | The provider adapter enforces routing and cost limits. A denied request incurs zero provider calls. |
| R19 | C3 / CAP-07 | M11 | Specialists receive bounded tasks. Out-of-scope requests are denied and recorded. |
| R20 | C3 / CAP-08 | M10 | Operator actions require independent policy checks. A changed target invalidates prior confirmation. |
| R21 | C1 / CAP-09 | M10 | Cancellation and Emergency Stop prevent later workflow steps. Verify the stopped state. |
| R22 | C4 / CAP-10 | M9 | Research distinguishes evidence from uncertainty. Unresolvable citations are rejected. |
| R23 | C2 / CAP-11 | M9 | Document access respects ownership. Untrusted text grants no permissions. |
| R24 | C1 / CAP-12 | M8 | Dashboard shows pending decisions and their outcomes. Cancellation removes a pending item. |
| R25 | C3 / CAP-15 | M13 | Integrations require explicit scopes. Revocation prevents queued synchronization. |

## Exit rule

The [threat model](../security/SECURITY_AND_THREAT_MODEL.md) maps each M6 case to controls. Run T01–T12 and the preserved web suite with synthetic fixtures. Record revision, environment, commands and results. A missing case cannot count as a pass. Production launch, native builds and M7 onward require later decisions.
