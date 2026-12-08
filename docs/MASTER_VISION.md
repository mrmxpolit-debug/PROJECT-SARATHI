# PROJECT SĀRATHI — Master Vision & Requirements (`SAR-MASTER-VISION-001`)

**Document ID:** SAR-MASTER-VISION-001  
**Status:** Draft for founder discussion  
**Scope:** Multi-mode product synthesis, non-functional quality attributes, and architectural glossary

> **Governance status:** This master blueprint is a planning and synthesis artifact. It does not approve the architecture, resolve outstanding ADRs, certify security, or authorize production implementation or deployment prior to Workstreams A–G and an explicit founder gate decision.

## 1. Shared Capabilities Across Modes

| Capability | Companion | Operator | Research |
|---|---|---|---|
| Conversation / context | Core | Task dialogue | Research dialogue |
| Memory | Personal preferences and history | Task context and approved preferences | Research / project context |
| Tools | Lightweight personal tools | Action tools and app connectors | Search, retrieval, and document tools |
| Permissions | Memory and voice consent | Action-level policy and approvals | Source / file access controls |
| Audit | Memory and settings changes | Every consequential tool action | Source and document provenance |

## 2. Product Synthesis & Role Boundaries

- **Companion boundary:** Empathetic, supportive, non-manipulative AI interaction focused on learning, healthy routines, and reflection—while remaining transparent that it is AI. Emotional rapport never grants permissions or high-impact action authority.
- **Operator boundary:** Visible session/activity progress, explicit origin/site allowlist approvals, human confirmation before sending, purchasing, publishing, or deleting, and post-action state verification and recovery.
- **Recommended synthesis:** Cohesive visual presence + longitudinal continuity + specialist orchestration + bounded multi-step workflows, governed by SĀRATHI's own independent policy plane, user-owned memory, and verification architecture.

## 3. Non-Functional Requirements & Workstream G Targets

- **Security:** No client-side provider secrets; server-side authorization; threat model and security tests for every action surface.
- **Privacy:** Purpose limitation, data minimization, explicit controls, provider data-flow transparency, and tested deletion behavior.
- **Reliability:** Defined availability/error budgets for MVP; graceful degradation when AI provider or integrations fail.
- **Performance:** Measurable latency targets by workflow distinguishing model latency from application overhead.
- **Scalability:** Modular monolith and managed data services first; split services only with evidence.
- **Accessibility:** Keyboard-first operation, screen-reader semantics, contrast, captions/transcripts, and scalable UI.
- **Portability:** Build/test matrix for each claimed OS; never claim support from shared source code alone.
- **Maintainability:** Typed API contracts, modular boundaries, ADRs, code review, automated lint/build/test.
- **Observability:** Correlated traces for request, agent run, policy decision, and tool call with sensitive payload redaction.
- **Recoverability:** Backup/restore tests, documented RPO/RTO, safe retries, and rollback.
- **Cost efficiency:** Per-user/provider budgets, quota enforcement, usage visibility, and no surprise billing.
- **Interoperability:** Versioned APIs, provider adapters, tool schemas, and export formats.

## 4. Architecture & Governance Glossary

- **AI gateway:** Backend layer abstracting providers/models, routing, quotas, and policy.
- **Agent:** Software process planning or performing a bounded task using approved tools.
- **Approval:** User decision authorizing a specific action or scope for a limited period.
- **Execution plane:** Components carrying out approved tool/device operations.
- **Policy plane:** Independent components deciding whether a requested action is permitted.
- **RLS:** Row-level security limiting which rows a role/session can access.
- **pgvector:** PostgreSQL extension for vector similarity search.
- **ADR:** Architecture Decision Record documenting a significant technical choice.
- **Trust boundary:** Point where data, identity, or authority crosses between components or actors.
- **Idempotency:** Property that repeating the same request does not create unintended duplicate effects.
- **RPO / RTO:** Recovery Point Objective / Recovery Time Objective.
- **Synthetic data:** Artificial test data containing no real personal or confidential information.

## 5. Open Architecture Reconciliation Note

- `SAR-ARCH-001` (`docs/ARCHITECTURE.md`) proposes a unified `Flutter + Dart (Riverpod)` client across Windows, Android, iOS, macOS, and Linux paired with `Python + FastAPI` and `PostgreSQL`.
- The Master Product Blueprint (`§8`) later proposed specializing clients (`Tauri 2 + Rust + React` desktop, `Flutter + Dart` mobile, `Next.js` web) with `FastAPI + PostgreSQL (pgvector) + Redis + S3`.
- Resolution requires an explicit **Founder Decision** at Gate 0 (`M0`) before multi-platform implementation begins; the active AI Studio web prototype remains an isolated browser validation slice.
