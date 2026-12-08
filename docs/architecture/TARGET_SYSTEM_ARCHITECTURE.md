# PROJECT SĀRATHI — TARGET SYSTEM ARCHITECTURE (`SAR-ARCH-TARGET-001`)

**Version:** 1.0 (M5 Production Architecture Design)  
**Status:** Canonical Architecture Design (Pending M6+ Scaffolding Sign-Off)  
**Tagline:** *Your Intelligence. Your World. Your Companion.*  
**Preserved Prototype:** React 19 + Vite 6 + Express 5 (`server.ts`, `src/**`) remains intact as a separate verifiable web prototype.

---

## 1. Architectural Strategy & Separation of Concerns

PROJECT SĀRATHI strictly isolates **existing working web prototype code** from the **canonical multi-platform production architecture**:

1. **AI Studio Web Prototype (Active & Preserved):**
   - `React 19 + Vite 6 + Express 5 + TypeScript` running on port `3000`.
   - Ephemeral in-memory session store, `AiProviderAdapter` (`google-gemini-free-tier`), two-step SHA-256 Policy Plane, Web Speech API + `AnalyserNode`, and three integrated modes (`Companion`, `Operator` Planner-Only, `Research`).
2. **Canonical Production Ecosystem (M6–M14 Target):**
   - **Shared Client Application:** **Flutter + Dart (Riverpod)** across Windows, macOS, Linux, Android, iOS, and Web (`ADR-001` canonical target pending founder sign-off).
   - **Backend Core Service:** **Python + FastAPI** modular monolith providing REST `/v1/*`, Server-Sent Events (SSE), and authenticated WebSocket push channels (`ADR-002`).
   - **Canonical Database & Vector Retrieval:** **PostgreSQL 16+ with `pgvector` and Row-Level Security (`RLS`)** managed via Alembic migrations.
   - **Cache, Coordination & Durable Queue:** **Redis** for rate-limiting, ephemeral Presence/WebSocket fanout, and short-lived revocation lists; **ARQ / Celery / Temporal-class durable worker queue** for background document chunking, memory indexing, scheduled briefings, and reversible multi-step Operator workflows.
   - **Encrypted Object Storage:** S3-compatible private bucket (per-object KMS/SSE encryption + signed URLs never exposed directly to models) for uploaded Research artifacts and user exports.
   - **AI Gateway Layer:** Server-only provider-independent router abstracting primary and fallback LLMs, embedding generators, STT/TTS engines, quota/cost ledgers, and latency circuit breakers.

---

## 2. Four-Plane Isolation Model

SĀRATHI enforces hard architectural boundaries between thinking, authorization, action, and proof:

1. **AI Reasoning Plane (Untrusted Proposal Generator):**
   - Interprets conversation, memory context, retrieved Research chunks, and user goals.
   - Emits plain responses or structured `ActionProposal` / `WorkflowStep` plans.
   - **Hard Rule:** Cannot read secrets, cannot mutate permissions, and cannot invoke OS/OAuth execution directly.
2. **Policy Plane (Authoritative Gate):**
   - Server-side deterministic service inspecting identity, MFA/step-up state, standing grants vs. one-time confirmation, canonical SHA-256 `parameterDigest`, TTL expiry, replay nonces, and Emergency Stop flags.
3. **Execution Plane (Scoped & Idempotent Runners):**
   - Executes strictly approved tool calls inside bounded connectors (cloud OAuth sandboxes, isolated headless browser worker, or authenticated local device connector over paired mTLS/WebSocket).
4. **Verification & Audit Plane (Independent Post-Action Proof):**
   - Independently checks resulting system state against `verificationCheck`, emits append-only redacted audit events, and records artifact checksums.

---

## 3. High-Level System Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Client Layer (Canonical Flutter + Riverpod · Prototype React Preserved)"]
        Mobile["Android & iOS Clients<br/>Biometric Lock · Push · Voice"]
        Desktop["Windows / macOS / Linux<br/>Tray · Hotkey · Local Bridge"]
        WebApp["Web Client / Prototype<br/>Companion · Operator · Research"]
    end

    subgraph Edge["Edge / API Gateway"]
        TLS["TLS 1.3 + Rate Limiter + CSP + Auth Middleware"]
    end

    subgraph Backend["Python + FastAPI Modular Monolith"]
        Gateway["AI Gateway & Model Router"]
        Orchestrator["Central Orchestrator & 10 Specialist Agents"]
        Policy["Policy Plane<br/>8-Step Approval & Digest Gate"]
        VoiceSvc["Voice Service (STT / TTS Adapter)"]
        ResearchSvc["Research & Citation Grounder"]
        AuditSvc["Redacted Audit & Telemetry Service"]
    end

    subgraph Workers["Async Worker Fleet"]
        IngestW["Document Parser & Chunker"]
        IndexW["Embedding & Memory Maintenance"]
        OpW["Scoped Operator & Browser Sandbox"]
        NotifyW["Scheduled Reminders & Briefings"]
    end

    subgraph Data["Stateful & External Layer"]
        PG["PostgreSQL 16 + pgvector + Forced RLS"]
        Redis["Redis (Rate Limit · Sessions · Cancel Flags)"]
        Obj["S3-Compatible Encrypted Storage"]
        Providers["Cloud AI Providers (Gemini / Multi-Provider)"]
        OAuth["Authorized Workspace OAuth APIs"]
        Bridge["Local Signed Device Connector"]
    end

    Mobile --> TLS
    Desktop --> TLS
    WebApp --> TLS
    TLS --> Gateway
    TLS --> Policy
    Gateway --> Orchestrator
    Orchestrator --> Policy
    Orchestrator --> ResearchSvc
    Orchestrator --> VoiceSvc
    Policy --> OpW
    Policy --> AuditSvc
    Gateway --> Providers
    Orchestrator --> PG
    ResearchSvc --> PG
    IngestW --> Obj
    IngestW --> PG
    IndexW --> PG
    OpW --> OAuth
    Desktop <-->|"Scoped Paired Channel"| Bridge
    Policy --> Redis
    AuditSvc --> PG
    Orchestrator --> IngestW
    Orchestrator --> NotifyW
```

---

## 4. Eight-Step Policy & Operator Execution Sequence

```mermaid
sequenceDiagram
    actor User
    participant Client as Client App
    participant Policy as Policy Plane (FastAPI)
    participant Orch as Orchestrator / Planner
    participant Exec as Execution Worker / Connector
    participant Ver as Verification & Audit Plane

    User->>Client: 1. Submit Operator Goal
    Client->>Orch: POST /v1/workflows/plan
    Orch->>Policy: Check read permissions & scope availability
    Orch-->>Client: Step Plan + Risk Levels + Required Confirmations
    User->>Client: 2. Review Step Parameters & Approve
    Client->>Policy: POST /v1/policy/propose (canonical parameters)
    Policy-->>Client: proposalId + SHA-256 parameterDigest + TTL
    Client->>Policy: POST /v1/policy/confirm (decision=approve + digest + optional step-up auth)
    Policy->>Policy: Verify session, scope, TTL, single-use lock, digest match
    Policy->>Exec: Dispatch signed execution lease (idempotencyKey)
    Exec->>Ver: Execute bounded call & return raw state delta
    Ver->>Ver: Evaluate verificationCheck + write redacted audit event
    Ver-->>Client: SSE / WS Verified Outcome Event
```

---

## 5. Modular Monolith Package Layout (Target Canonical Layout — Not Yet Scaffolded)

```text
sarathi-canonical/                 # Deferred until M6/M7 founder sign-off
├── backend/
│   ├── app/
│   │   ├── api/v1/                # Auth, chat, voice, memory, operator, research, connectors, audit
│   │   ├── core/                  # Config, secrets loader, structured redacted logging, rate limit
│   │   ├── domain/
│   │   │   ├── orchestrator/      # Central planner + 10 specialist agents
│   │   │   ├── policy/            # 8-step approval engine, standing grants, Emergency Stop
│   │   │   ├── memory/            # Provenance, retention, pinning, deletion propagation
│   │   │   ├── research/          # Untrusted sanitizer, chunker, pgvector retrieval, citations
│   │   │   └── connectors/        # OAuth connector contracts & local-bridge verifier
│   │   ├── adapters/              # Gemini, OpenAI/Anthropic-compatible, STT/TTS, S3
│   │   ├── db/                    # SQLAlchemy models + RLS session context + Alembic migrations
│   │   └── workers/               # Background ingestion, briefings, browser sandbox
│   └── tests/                     # Unit, RLS negative isolation, replay/tamper, chaos suites
└── clients/
    └── flutter_app/               # Single Dart/Riverpod codebase targeting Windows/macOS/Linux/Android/iOS/Web
```

**Governance Constraint:** The repository currently preserves the existing `React + Vite + Express` prototype (`server.ts`, `src/**`) at repository root until M6/M7 scaffolding begins under founder sign-off.
