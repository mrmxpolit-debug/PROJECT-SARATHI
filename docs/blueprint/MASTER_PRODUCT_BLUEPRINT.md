# PROJECT SĀRATHI — Master Product Blueprint

**Document ID:** `SAR-BLUEPRINT-001`  
**Milestone Alignment:** `M5` (Production Architecture & Security Readiness)  
**Tagline:** *Your Intelligence. Your World. Your Companion.*  
**Controlling Baselines:** `docs/MASTER_VISION.md` (`SAR-MASTER-VISION-001`), `docs/SARATHI_CAPABILITY_COVERAGE_MATRIX.md` (`SAR-CAP-001`), `docs/ARCHITECTURE.md` (`SAR-ARCH-001`)

---

## 1. Product Identity & Architectural Philosophy

PROJECT SĀRATHI is an original, cloud-AI-powered, cross-platform personal intelligence companion, research workspace, multi-agent orchestrator, and security-gated operator.

- **Five Core Platform Abilities:** `Understand` -> `Remember` -> `Think & Research` -> `Coordinate` -> `Act`
- **Primary Interaction Loop:** `User -> SĀRATHI -> Understand -> Reason -> Plan -> Authorize -> Execute -> Verify -> Learn`
- **Cloud-AI-Only Principle:** No local/on-device LLM weights are required; all AI inference executes behind server-side `AiProviderAdapter` gateways.
- **Four-Plane Isolation:**
  1. **Reasoning Plane:** Interprets intent and drafts plans/proposals. Never authorizes or executes its own proposals.
  2. **Policy Plane:** Independent server logic verifying user identity, scopes, risk, origin allowlists, and cryptographic `parameterDigest` confirmations.
  3. **Execution Plane:** Bounded connectors and sandboxes executing strictly authorized single-use operations.
  4. **Verification Plane:** Independent post-action state verification and redacted audit recording.

## 2. Three Integrated Modes & Non-Negotiable Boundaries

| Mode | Purpose | Permitted Authority | Hard Safety Boundary |
|---|---|---|---|
| **Companion** | Natural bilingual (`en-IN` / `hi-IN`) dialogue, voice, personas, and user-owned continuity | Conversational guidance and inspectable session/persistent memory | Transparent AI identity; emotional rapport never grants permissions or tool authority |
| **Operator** | Multi-step task decomposition, risk classification, human takeover checkpoints, and bounded execution | Planned/simulated workflows (web prototype) -> Policy-gated connectors (M10+) | Mandatory explicit approval for sending, purchasing, publishing, deleting, or modifying state; Emergency Stop always cancels |
| **Research** | Multi-source synthesis, document RAG, contradiction surfacing, and citation verification | Untrusted excerpt isolation and scoped document retrieval | External URLs, files, and tool outputs treated strictly as untrusted data; zero fabricated citations |

## 3. Complete 15-Module Canonical Product Scope

These 15 product modules group features by purpose. The [16 capability categories](../SARATHI_CAPABILITY_COVERAGE_MATRIX.md) track PRD coverage separately, including accessibility and reliability (CAP-16) across modules. Reconcile the final mapping when SAR-DOC-002 is imported.

1. **SĀRATHI Home & Command Center:** Primary input, voice activation, mode switchers, active tasks, reminders, system/model health, and permission posture without visual clutter.
2. **Companion Intelligence:** Text/voice multi-turn chat, SSE streaming, Hindi & English communication, personas, temporary/ephemeral chats, summarization, branching, regeneration, and search.
3. **Operator & Computer Use:** Stepwise decomposition, risk level, dependencies, human takeover checkpoints, explicit origin allowlists, distinction of `Planned` vs `Simulated` vs `Real Verified Execution`, and Emergency Stop.
4. **Research & Knowledge Intelligence:** Document ingestion (PDF/DOCX/plain text), chunking, `pgvector` RAG, metadata ACL filters, contradiction detection, citation verification, and structured export.
5. **Persistent Memory & Personalization:** Provenance-tagged categories (`Profile`, `Preferences`, `Projects`, `Tasks`, `Knowledge`, `Conversation summaries`, `Temporary context`) with full inspect/edit/pin/pause/retention/delete controls.
6. **Multi-Agent Intelligence:** Central Orchestrator delegating across 10 bounded specialist agents (`Companion`, `Planner`, `Researcher`, `Operator`, `Memory`, `Document`, `Developer`, `Productivity`, `Security`, `Quality`) through the Policy Engine.
7. **Voice & Audio Intelligence:** Permission-checked speech input/output, `en-IN` / `hi-IN` / `en-US`, language detection, interruption, and future duplex server STT/TTS pipelines.
8. **Multimodal Understanding:** Provider-independent image, screenshot, PDF, table, and audio understanding.
9. **Productivity & Personal Management:** Tasks, reminders, calendar, notes, projects, daily briefs, and scoped workflow templates.
10. **Developer Intelligence:** Code explanation/generation, debugging, repository RAG, PR review, test suggestions, and sandboxed test execution.
11. **Integrations & Connectors:** Scoped OAuth connectors and controlled local execution bridge with explicit scopes, confirmation rules, and error recovery.
12. **Security & Privacy Center:** Active sessions, device pairing/revocation, permission scopes, memory controls, verified export, account deletion, audit log, and Emergency Stop.
13. **Model & AI Provider Management:** Provider-independent `AiProviderAdapter` routing, capability detection, fallback, latency tracking, and strict token/cost ceilings.
14. **Notifications & Background Intelligence:** Permission-aware task alerts, reminders, and bounded recurring jobs with expiration and cancellation.
15. **Administration, Observability & Operations:** Health, redacted OpenTelemetry traces, queue/cost/provider telemetry, backup verification, and role-separated admin access.

## 4. Prototype vs. Canonical Production Boundary

- **Preserved Web Prototype (`server.ts`, `src/`):** Ephemeral `React 19 + Vite 8 + Express 5 + TypeScript` workspace validated for `M1–M5` governance, security headers, SHA-256 Policy Plane confirmations, SSE streaming, Web Speech dictation, and untrusted Research excerpts using **synthetic test data only**.
- **Canonical Production Stack (`M6–M14`):** `Flutter + Dart (Riverpod)` client across Windows, macOS, Linux, Android, and iOS + `Python + FastAPI` modular backend + `PostgreSQL + pgvector + RLS` + `Alembic` migrations + durable background worker + object storage.

## 5. Related Authoritative Documents

- Current reality & verified evidence: [CURRENT_STATE_AUDIT.md](../audit/CURRENT_STATE_AUDIT.md)
- Feature status & priorities: [FEATURE_IMPLEMENTATION_MATRIX.md](FEATURE_IMPLEMENTATION_MATRIX.md)
- Requirements traceability (`START-001`–`START-007`, `SEC-001`–`SEC-010`, `CAP-01`–`CAP-16`): [REQUIREMENTS_TRACEABILITY.md](REQUIREMENTS_TRACEABILITY.md)
- Technical target blueprints: [TARGET_SYSTEM_ARCHITECTURE.md](../architecture/TARGET_SYSTEM_ARCHITECTURE.md), [DATABASE_AND_MEMORY_ARCHITECTURE.md](../architecture/DATABASE_AND_MEMORY_ARCHITECTURE.md), [AI_AND_MULTI_AGENT_ARCHITECTURE.md](../architecture/AI_AND_MULTI_AGENT_ARCHITECTURE.md)
- Milestone roadmap (`M0–M14`): [UPGRADE_ROADMAP.md](../roadmap/UPGRADE_ROADMAP.md)
