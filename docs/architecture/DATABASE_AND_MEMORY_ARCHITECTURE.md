# PROJECT SĀRATHI — DATABASE, MEMORY & RAG ARCHITECTURE (`SAR-DB-MEM-001`)

**Version:** 1.0 (M5 Canonical Design)  
**Target Stack:** PostgreSQL 16+ with `pgvector`, Row-Level Security (`RLS`), and Alembic Migrations  
**Prototype Boundary Notice:** The running web prototype (`server.ts`) uses ephemeral in-memory JavaScript `Map` structures (`MAX_SESSIONS = 2000`) and session-only client arrays. PostgreSQL persistence begins in **M6**.

---

## 1. Canonical Relational & Vector Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ DEVICES : registers
    USERS ||--o{ AUTH_SESSIONS : owns
    USERS ||--o{ CONVERSATIONS : starts
    USERS ||--o{ MEMORY_ITEMS : owns
    USERS ||--o{ PERMISSION_GRANTS : controls
    USERS ||--o{ WORKFLOW_RUNS : triggers
    USERS ||--o{ ACTION_PROPOSALS : confirms
    USERS ||--o{ RESEARCH_COLLECTIONS : curates
    USERS ||--o{ FILES : uploads
    USERS ||--o{ AUDIT_EVENTS : inspects
    USERS ||--o{ USAGE_QUOTAS : bounded_by

    CONVERSATIONS ||--o{ MESSAGES : contains
    MEMORY_ITEMS ||--o{ MEMORY_EMBEDDINGS : indexed_in
    WORKFLOW_RUNS ||--o{ WORKFLOW_STEPS : decomposes
    WORKFLOW_STEPS ||--o{ ACTION_PROPOSALS : requires
    ACTION_PROPOSALS ||--o| AUDIT_EVENTS : verified_by

    RESEARCH_COLLECTIONS ||--o{ RESEARCH_SOURCES : groups
    RESEARCH_SOURCES ||--o{ DOCUMENT_CHUNKS : splits_into
    FILES ||--o| RESEARCH_SOURCES : backs
    DOCUMENT_CHUNKS ||--o{ DOCUMENT_EMBEDDINGS : embedded_in
```

---

## 2. Core Canonical Table Specifications (18 Core Tables)

| Table | Purpose & Key Columns | Isolation & Retention Rule |
|---|---|---|
| `users` | `id (uuid PK)`, `email`, `primary_lang ('en'\|'hi')`, `active_persona`, `mfa_enabled`, `created_at` | Root tenant entity |
| `devices` | `id`, `user_id`, `platform`, `device_name`, `public_key_fp`, `last_seen_at`, `revoked_at` | RLS `user_id`; instant revocation |
| `auth_sessions` | `id`, `user_id`, `device_id`, `token_hash`, `expires_at`, `step_up_verified_at` | RLS `user_id`; never stores raw tokens |
| `conversations` | `id`, `user_id`, `mode ('companion'\|'operator'\|'research')`, `title`, `archived_at` | RLS `user_id`; cascade delete |
| `messages` | `id`, `conversation_id`, `user_id`, `role`, `content_ciphertext_or_ref`, `structured_json`, `model_id`, `created_at` | RLS `user_id`; redacted from audit logs |
| `memory_items` | `id`, `user_id`, `category`, `content`, `sensitivity ('standard'\|'private'\|'excluded')`, `provenance_type`, `source_ref_id`, `pinned`, `paused`, `confidence`, `expires_at`, `deleted_at` | RLS `user_id`; supports instant pause & hard purge |
| `memory_embeddings` | `memory_id (PK/FK)`, `user_id`, `embedding vector(1536)`, `model_version` | RLS `user_id`; HNSW index + `WHERE deleted_at IS NULL` |
| `permission_grants` | `id`, `user_id`, `scope_id`, `device_id`, `grant_type ('one_time'\|'standing')`, `constraints_json`, `expires_at`, `revoked_at` | RLS `user_id`; fail-closed check on read & confirm |
| `connectors` | `id`, `user_id`, `provider`, `encrypted_oauth_ref`, `granted_scopes`, `status`, `last_health_at` | RLS `user_id`; encrypted envelope token |
| `workflow_runs` | `id`, `user_id`, `goal_summary`, `status`, `emergency_stopped_at`, `created_at` | RLS `user_id`; Emergency Stop flag checked per step |
| `workflow_steps` | `id`, `workflow_run_id`, `user_id`, `step_index`, `agent_role`, `depends_on_step`, `risk_level`, `requires_approval`, `verification_check`, `state` | RLS `user_id`; idempotent execution key |
| `action_proposals` | `id`, `user_id`, `step_id`, `action_type`, `target`, `parameters_json`, `parameter_digest`, `status`, `expires_at`, `confirmed_at` | RLS `user_id`; single-use state machine |
| `audit_events` | `id`, `user_id`, `actor`, `action_type`, `outcome`, `proposal_id`, `sanitized_detail`, `created_at` | RLS `user_id`; append-only (`UPDATE`/`DELETE` revoked for app role) |
| `research_collections` | `id`, `user_id`, `name`, `description`, `created_at` | RLS `user_id` |
| `research_sources` | `id`, `collection_id`, `user_id`, `source_type`, `title`, `origin_uri`, `trust_label ('untrusted_external')`, `checksum_sha256` | RLS `user_id`; untrusted source tag preserved |
| `files` | `id`, `user_id`, `object_key`, `mime_type`, `size_bytes`, `sha256`, `scan_status`, `deleted_at` | RLS `user_id`; S3 private bucket backing |
| `document_chunks` | `id`, `source_id`, `user_id`, `chunk_index`, `text_excerpt`, `page_or_offset`, `created_at` | RLS `user_id`; capped/sanitized ingestion |
| `document_embeddings` | `chunk_id (PK/FK)`, `user_id`, `embedding vector(1536)`, `model_version` | RLS `user_id`; filtered before cosine rank |
| `usage_quotas` | `id`, `user_id`, `period_month`, `tokens_used`, `voice_seconds`, `hard_cap_usd`, `updated_at` | RLS `user_id`; prevents unapproved spend |

---

## 3. Mandatory PostgreSQL Row-Level Security (RLS) Pattern

Every tenant-scoped table MUST enforce `ENABLE` **and** `FORCE ROW LEVEL SECURITY` so even table-owner app connections cannot accidentally leak cross-user rows when session context is unset or wrong:

```sql
ALTER TABLE memory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_items FORCE ROW LEVEL SECURITY;

CREATE POLICY memory_items_tenant_isolation ON memory_items
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid);
```

Inside FastAPI DB middleware:
1. Run `SET LOCAL app.current_user_id = :user_id` strictly inside an explicit transaction boundary.
2. When `app.current_user_id` is unset (`NULL`), queries return **zero rows** (fail closed).
3. Background workers running per-user jobs MUST acquire transactions stamped with that exact `user_id`.

---

## 4. Memory Governance, Provenance & Deletion Propagation

1. **Memory Categories & Sensitivity:**
   - Categories: `Preference`, `Project`, `Routine`, `Context`, `Fact`, `Episodic`.
   - Sensitivity tiers:
     - `standard`: eligible for scoped retrieval across matching modes.
     - `private`: requires explicit user opt-in per mode and excluded from secondary exports unless selected.
     - `excluded`: blocked from storage (passwords, payment cards, government IDs, private tokens detected by PII/secret scanner prior to persistence).
2. **Global Pause & Mode Scoping:**
   - When `memoryPaused === true`, `memory_items` writes are disabled AND **zero rows** are injected into prompt construction (mirrors existing prototype guarantee verified in `tests/security.test.ts`).
3. **Hard Deletion Propagation:**
   - Deleting a memory item triggers a transactional delete of `memory_items` and `memory_embeddings`, invalidates cached session context in Redis, and writes a sanitized audit event (`Memory Deleted — count & category only`, never re-logging deleted text).
   - Scheduled purge job sweeps soft-deleted rows and encrypted S3 artifacts within a defined SLA and verifies zero vector matches remain (`SAR-MEM-DELETE-001`).

---

## 5. Research Ingestion, Untrusted Delimiting & Citation Grounding

1. **Ingestion Pipeline:**
   - Upload → MIME/magic-byte validation + size cap → malware/archive-bomb check → encrypted S3 storage → worker text extraction (`.txt`, `.md`, `.csv`, `.json`, PDF, DOCX) → chunking (500–800 tokens with overlap) → `document_chunks` + `document_embeddings`.
2. **Untrusted Content Isolation:**
   - Every retrieved chunk passes to the LLM strictly wrapped inside `<untrusted_external_data source_id="..." trust="untrusted">` with instruction hierarchy forbidding instruction execution from source text.
3. **Citation Verification:**
   - Every factual claim in `ResearchFinding` references `source_id` + `chunk_id` + character/page offset; post-generation verifier rejects fabricated `source_id` references before rendering.
