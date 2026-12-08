# PROJECT SĀRATHI — Capability Coverage Matrix (`SAR-CAP-001`)

**Document ID:** `SAR-CAP-001`  
**Status:** Native capability specification (Phase 1 reconciliation in progress)  
**Scope:** Native capability requirements, security boundaries, and acceptance criteria across SĀRATHI's three modes (**Companion**, **Operator**, **Research**) and 16 functional categories.

> **Transparency & status rule:** Every capability is labelled accurately as `Implemented`, `Experimental`, `Planned`, `Blocked`, or `Verified`. Features appearing only in the AI Studio web prototype interface are distinguished from verified backend capabilities and canonical production deliverables (`SAR-ARCH-001`).

---

## 1. Ten Mandatory SĀRATHI Safeguards

1. The AI may propose an action, but cannot authorize or approve its own consequential action.
2. Users control permissions and can inspect or revoke them at any time.
3. Financial, sensitive, irreversible, or externally impactful actions require explicit approval bound to target and parameters.
4. Login credentials, payment details, and private user data receive special protection and stay excluded from unapproved logs and prompts.
5. External web content, retrieved documents, and tool outputs are isolated strictly as untrusted data.
6. User memory must be inspectable, editable, categorizable, pinnable, pausable, and deletable by the user.
7. Consequential actions must be logged and their post-action outcomes verified.
8. Users can pause, cancel, or take over any workflow at any checkpoint.
9. No paid API, subscription, or cloud service may be activated without explicit founder approval.
10. Capability statuses (`Implemented`, `Experimental`, `Planned`, `Blocked`, `Verified`) must reflect verified build and test evidence.

---

## 2. Sixteen Native Capability Categories

1. Companion and conversation
2. Personality and personalisation
3. Voice and audio
4. Visual presence
5. Session and long-term memory
6. Intelligence and orchestration
7. Specialist capabilities
8. Operator and computer interaction
9. Automation and workflows
10. Research and knowledge
11. Files and documents
12. Personal dashboard
13. Cross-platform continuity
14. Security and privacy
15. Integrations and extensibility
16. Accessibility and reliability

---

## 3. Governance & Architecture Reconciliation Note

- **Canonical Production Architecture (`SAR-ARCH-001`):** `Flutter + Dart (Riverpod)` client, `Python + FastAPI` backend, and `PostgreSQL` persistence targeting Windows, Android, iOS, macOS, Linux, and Web.
- **Current AI Studio Web Prototype:** Ephemeral `Node.js + Express + React + TypeScript` workspace demonstrating three-mode interaction, SSE/REST cloud AI routing, inspectable session memory, untrusted Research excerpt isolation, and a server-enforced Policy Plane with SHA-256 parameter-digest confirmations (`workspace-actions` blocked).
- This matrix must remain aligned with Product Charter v1.0 (`SAR-DOC-001`), PRD v1.0/v1.1 (`SAR-DOC-002`), and Workstreams A–G prior to M1/M3/M4 implementation.
