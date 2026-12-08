# PROJECT SĀRATHI — Four-Reference Feature Parity & Integration Matrix

**Document ID:** SAR-PARITY-001  
**Status:** Proposed scope baseline (Phase 1 reconciliation pending)  
**Purpose:** Map the publicly documented capabilities of Stonic AI, Microsoft JARVIS / HuggingGPT, Replika, and OpenAI Operator / Computer Use—plus SĀRATHI's integrated capabilities—into one governed, cross-platform specification.

> **Transparency & status rule:** Features are explicitly labelled as `Planned`, `Experimental`, `Implemented`, `Tested`, or `Verified`. Publicly documented capabilities are targeted within SĀRATHI's governance framework; proprietary internals of external products are not claimed or copied.

## 1. Mandatory SĀRATHI Safeguards

1. The AI may propose an action, but cannot approve its own action.
2. Users control permissions and can revoke them at any time.
3. Financial, sensitive, irreversible, or externally consequential actions require explicit user approval.
4. Login credentials, payment information, and private data receive special protection and stay outside unapproved logs/prompts.
5. External websites, documents, and tool outputs are treated as untrusted input.
6. Memory must be inspectable, editable, pinnable, pausable, and deletable by the user.
7. Actions must be logged and their outcomes verified.
8. The user can stop or take over any operation (login, CAPTCHA, or sensitive step).
9. No paid API, subscription, or cloud service may be enabled without explicit owner approval.
10. Features must be labelled accurately as `Planned`, `Experimental`, `Implemented`, `Tested`, or `Verified`.

## 2. Reference Capability Coverage Summary

- **Stonic AI:** Persistent/editable/pausable memory, customizable personas & voices, push-to-talk & floating desktop presence, proactive reminders, daily personalized web summaries, visual workspace, specialist agents & file/code help, approved communication assistance.
- **Microsoft JARVIS / HuggingGPT:** Complex request decomposition, dependency graph planning, specialist model/tool selection, capability-based routing, ordered/parallel execution, inter-agent result passing, execution logs, coherent synthesis, explainability, failure recovery.
- **Replika:** Consistent companion personality & continuity, personalized conversation style, voice & background calls, customizable avatar, roleplay/scenarios, supportive listening/reflection, coaching activities, visual/image experiences, contextual memory without paywall/manipulation.
- **OpenAI Operator / Computer Use:** Visual screen understanding, mouse/keyboard/form interaction, multi-step web workflows, multi-page research, API-less web/app operation, human takeover for login/CAPTCHA, confirmation before consequential actions, visible execution progress/screenshots/history, error recovery/verification, session cleanup.
- **SĀRATHI Integrated Capabilities:** Unified 3-mode intelligence, 5-OS + Web continuity, personal knowledge center, multimodal understanding, agent registry, workflow automation, personal dashboard, API/plugin/computer-use integrations, full transparency, retry/resume reliability.

## 3. Reconciliation Note

This scope specification must be reconciled against Product Charter v1.0 (`SAR-DOC-001`), PRD v1.0/v1.1 (`SAR-DOC-002`), `SAR-ARCH-001`, and Workstreams A–G before authorizing M1/M3/M4 implementation. Only the ephemeral web prototype controls (mode switching, inspectable session memory, and confirmation gates) are active in the AI Studio web preview.
