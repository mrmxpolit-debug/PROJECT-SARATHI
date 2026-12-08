# PROJECT SĀRATHI — Initial Start Requirements

**Document status:** Initial working draft  
**Purpose:** Define what must be clarified, approved, prepared, and verified before implementation begins.  
**Project maturity:** Product definition / requirements planning  
**Source baseline:** PROJECT SĀRATHI Detailed Project Inventory & Readiness Audit (08 December 2026)

> This document is a starting checklist, not an approved replacement for SAR-DOC-002 (PRD). Items labelled **Proposed** are recommendations for review. They must not be treated as already approved product decisions.

## 1. What is already established

The project audit records the following as established:

- Product concept: an original, cross-platform personal AI companion.
- Product identity: Indian / mythological-inspired design language.
- Tagline: **“Your Intelligence. Your World. Your Companion.”**
- AI direction: **cloud AI only**; no local/on-device model requirement is part of the current direction.
- Intended platforms: Windows, Android, iOS, macOS, and Linux.
- Product Charter v1.0 (SAR-DOC-001): reported approved.
- PRD v1.0 (SAR-DOC-002): reported drafted with 198 functional requirements across 16 modules, but approval is pending.
- Candidate PRD v1.1: requires independent validation and reconciliation.
- Phase 0: previously reported blocked.
- Implementation: not started in the last verified status update.

The actual 198 requirement statements and the exact Phase 0 blocking checklist item are not reproduced in the audit. They must be obtained from the current project source documents rather than recreated from assumptions.

## 2. Gate 0 — Documents and decisions required before coding

| ID | Requirement | Evidence needed | Status |
|---|---|---|---|
| START-001 | Confirm Product Charter v1.0 is the controlling product baseline | Approved SAR-DOC-001 document | Reported approved; verify current copy |
| START-002 | Review PRD v1.0 and candidate v1.1 together | Both complete documents and a change/reconciliation log | Required |
| START-003 | Validate requirement traceability to the Product Charter | Requirement-to-charter mapping | Required |
| START-004 | Approve one authoritative PRD version | Explicit approval record for SAR-DOC-002 | Pending in audit |
| START-005 | Identify and close the Phase 0 blocker | Current Phase 0 checklist with owner and evidence for each open item | Blocked; exact item unknown |
| START-006 | Record unresolved questions and decisions | Decision log with owner, date, decision, rationale, and impact | Proposed |
| START-007 | Define a first implementation milestone | A small, testable first-slice scope with acceptance criteria | Required |

**Gate 0 exit condition:** The controlling PRD is approved, Phase 0 blockers are resolved or explicitly accepted with documented rationale, and the first implementation slice is agreed.

## 3. Product requirements that must be clarified

The audit confirms the overall companion concept, but it does not specify the detailed behavior of every module. For each proposed capability, the team should record:

- User or problem being served
- User story and expected outcome
- Inputs and outputs
- Preconditions and permissions
- Normal flow and error/edge cases
- Privacy and security implications
- Acceptance criteria
- Priority and release target
- Related PRD requirement ID

### Initial requirement areas to review

The following are **requirement categories to validate against the existing 16-module PRD**, not a claim that these exact module names or features have already been approved:

1. **Core assistant experience** — how users start, manage, and end an assistant interaction.
2. **Conversation and context** — what context is retained, for how long, and how users can inspect or clear it.
3. **Cloud AI connection** — selected provider/model, request handling, service failures, quotas, and cost controls.
4. **Identity and authentication** — account model, sign-in, session lifecycle, and recovery.
5. **Permissions and consent** — how access to user data, workspaces, and device capabilities is requested and revoked.
6. **Supported integrations and actions** — exact services and operating-system capabilities in scope.
7. **Voice and accessibility** — whether voice is in the first release, supported languages, and accessibility needs.
8. **Notifications and background behavior** — when the companion may notify or run tasks.
9. **Settings and personalization** — user-controlled preferences and configuration.
10. **Privacy, security, and data management** — data collection, storage, retention, export, deletion, and incident handling.
11. **Cross-platform experience** — platform-specific differences and minimum supported OS versions.
12. **Observability and support** — diagnostics, error reporting, support workflow, and user-visible status.

Do not begin implementing all categories at once. Select a narrow first slice after the PRD and architecture are approved.

## 4. Architecture decisions required

The audit confirms cloud AI only and the five target platform families. It does **not** confirm a frontend framework, backend runtime, database, authentication provider, AI provider/model, speech services, hosting, telemetry, packaging, or release pipeline.

Before implementation, record and approve decisions for:

| Decision | Questions to answer |
|---|---|
| Client architecture | Separate native clients or a shared cross-platform application approach? |
| Backend | What service runtime and API boundary will be used? |
| Cloud AI | Which provider/model, region, data terms, rate limits, and fallback behavior? |
| Data storage | What data is stored, where, encrypted how, and for how long? |
| Authentication | Which identity provider and account/session model? |
| Voice | Is voice included in the first slice? Which speech services and languages? |
| Integrations | Which exact services or device capabilities are supported first? |
| Hosting and deployment | Where will services run and how will environments be separated? |
| Packaging and updates | How will desktop and mobile builds be distributed and updated? |
| Monitoring | What minimum logs, metrics, crash reports, and privacy controls are needed? |

For each decision, document alternatives, trade-offs, security/privacy impact, cost implications, and the person approving it.

## 5. Security, privacy, and permission requirements

**Proposed baseline requirements for review:**

- **SEC-001:** Secrets and API keys must never be committed to the repository.
- **SEC-002:** All network communication must use appropriately secured transport.
- **SEC-003:** Access to personal data and integrations must be limited to the minimum required.
- **SEC-004:** Users must be able to understand and revoke granted permissions.
- **SEC-005:** Consequential device or workspace actions must require clear user confirmation unless a separately approved safe automation policy applies.
- **SEC-006:** The product must define what conversation/context data is stored, its purpose, retention period, and deletion behavior before implementation.
- **SEC-007:** Logs must avoid exposing credentials, private prompts, or unnecessary personal data.
- **SEC-008:** Authentication and authorization checks must be enforced by trusted services, not only by client UI.
- **SEC-009:** Errors must not reveal secrets or sensitive internal details.
- **SEC-010:** Threat modelling and a privacy review must be completed before enabling sensitive integrations.

These are proposed engineering safeguards and require review against the approved PRD and applicable legal obligations.

## 6. Development environment and repository readiness

Before the first code change:

- Confirm the intended GitHub owner and repository destination. The audit names mukul22-commits/PROJECT-SARATHI; the repository currently created for this work is mrmxpolit-debug/PROJECT-SARATHI.
- Confirm who has repository administrator and maintainer access.
- Select and document the technology stack before adding framework-specific project files.
- Define the supported development operating systems and required tool versions.
- Add a repeatable local setup guide after the stack is selected.
- Establish development, test, and production configuration boundaries.
- Add a safe environment-variable example file with placeholders only.
- Configure branch protection and pull-request review expectations when the team is ready.
- Add CI checks once the first buildable application skeleton exists.
- Decide and add an open-source license only after the project owner selects one.

The local workspace recorded in the audit is C:\Users\Mukul\PROJECT-SARATHI. Its current contents and Git state have not been verified by this document.

## 7. First implementation slice — proposed

A sensible first slice should prove the core technical path without attempting the entire product.

**Proposed scope:**

1. A minimal application shell for one selected platform.
2. A basic assistant conversation screen.
3. A backend endpoint that safely calls the selected cloud AI provider.
4. Secure server-side secret handling.
5. Loading, timeout, rate-limit, and provider-error states.
6. A clearly documented data-retention decision for the first slice.
7. Basic automated tests for the request flow and failure cases.

**Not included until separately approved:** broad device automation, unrestricted workspace access, multi-platform release claims, complex agent workflows, and unreviewed integrations.

**Acceptance evidence:**

- A new developer can follow the setup guide.
- The application can be built and launched using documented commands.
- A test request reaches the selected cloud AI service without exposing credentials to the client.
- Common failure cases are handled and tested.
- No sensitive data or secrets are accidentally committed.
- The demonstrated behavior matches the approved first-slice requirements.

This is a proposal for M2's first usable assistant slice, not a statement that it has been implemented.

## 8. Initial priority checklist

- [ ] Locate the current approved Product Charter v1.0.
- [ ] Locate the complete PRD v1.0 and candidate PRD v1.1.
- [ ] Compare the two PRD versions and record changes.
- [ ] Validate the 198 functional requirements and their 16-module mapping.
- [ ] Find the exact Phase 0 blocker and its closure evidence.
- [ ] Approve the authoritative PRD.
- [ ] Decide the first-release user journeys and first implementation slice.
- [ ] Approve client, backend, cloud AI, data, identity, and hosting architecture.
- [ ] Complete privacy, security, permission, and threat-model reviews.
- [ ] Confirm repository ownership and access.
- [ ] Select the license, if the project is to be open source.
- [ ] Write the development setup and test strategy.
- [ ] Start M1 only after Gate 0 is closed.

## 9. Open questions that need project-owner decisions

These cannot be answered from the available audit and must be decided from the actual PRD and project priorities:

1. Which user journey should the first usable version solve exceptionally well?
2. Which single platform should be used for the first demonstrable build?
3. Which cloud AI provider/model is acceptable for cost, privacy, latency, and capability?
4. What information, if any, should persist between conversations?
5. Which integrations or device actions are essential for the first release?
6. Is voice a first-release requirement or a later milestone?
7. What is the intended distribution model: personal use, public open source, or a hosted service?
8. Which GitHub account is the canonical project owner?

## 10. Definition of “ready to start coding”

The project is ready to begin implementation when all of the following are true:

- The controlling PRD is approved and internally consistent.
- The Phase 0 blocker is resolved or explicitly dispositioned.
- The first implementation slice has clear acceptance criteria.
- Architecture choices for that slice are approved.
- Privacy, security, and permission requirements are understood.
- The repository owner, access model, and license approach are clear.
- A developer can set up the environment and run the planned checks.

Until then, continue requirements and architecture work rather than creating an ungrounded application scaffold.
