# PROJECT SĀRATHI — DATABASE, MEMORY & RAG ARCHITECTURE (`SAR-DB-MEM-001`)

**Version:** 1.1 (G3 design approval, 1 January 2027)<br>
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
    MEMORY_ITEMS ||--o| MEMORY_EMBEDDINGS : indexed_in
    WORKFLOW_RUNS ||--o{ WORKFLOW_STEPS : decomposes
    WORKFLOW_STEPS ||--o{ ACTION_PROPOSALS : requires
    ACTION_PROPOSALS ||--o| AUDIT_EVENTS : verified_by

    RESEARCH_COLLECTIONS ||--o{ RESEARCH_SOURCES : groups
    RESEARCH_SOURCES ||--o{ DOCUMENT_CHUNKS : splits_into
    FILES ||--o| RESEARCH_SOURCES : backs
    DOCUMENT_CHUNKS ||--o| DOCUMENT_EMBEDDINGS : embedded_in
```

---

## 2. Core Canonical Table Specifications (19 Core Tables)

| Table | Purpose & Key Columns | Isolation & Retention Rule |
|---|---|---|
| `users` | `id (uuid PK)`, `email`, `primary_lang ('en'\|'hi')`, `active_persona`, `mfa_enabled`, `created_at` | Root tenant entity |
| `devices` | `id`, `user_id`, `platform`, `device_name`, `public_key_fp`, `last_seen_at`, `revoked_at` | RLS `user_id`; instant revocation |
| `auth_sessions` | `id`, `user_id`, `device_id`, `token_hash`, `expires_at`, `step_up_verified_at` | RLS `user_id`; never stores raw tokens |
| `conversations` | `id`, `user_id`, `mode ('companion'\|'operator'\|'research')`, `title`, `archived_at` | RLS `user_id`; cascade delete |
| `messages` | `id`, `conversation_id`, `user_id`, `role`, `content_ciphertext_or_ref`, `structured_json`, `model_id`, `created_at` | RLS `user_id`; redacted from audit logs |
| `memory_items` | `id`, `user_id`, `category`, `content`, `sensitivity ('standard'\|'private'\|'excluded')`, `provenance_type`, `source_ref_id`, `pinned`, `paused`, `confidence`, `expires_at`, `deleted_at` | RLS `user_id`; supports instant pause & hard purge |
| `memory_embeddings` | `memory_id (PK/FK)`, `user_id`, `embedding vector(1536)`, `model_version` | RLS `user_id`; HNSW index with active parent eligibility checked at retrieval |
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
1. Bind the verified principal as transaction-local `app.current_user_id` strictly inside an explicit transaction boundary.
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
   - Scheduled purge job sweeps soft-deleted rows and encrypted S3 artifacts within the proposed 24-hour cleanup window and verifies zero vector matches remain (`SAR-MEM-DELETE-001`).

---

## 5. Research Ingestion, Untrusted Delimiting & Citation Grounding

1. **Ingestion Pipeline:**
   - Upload → MIME/magic-byte validation + size cap → malware/archive-bomb check → encrypted S3 storage → worker text extraction (`.txt`, `.md`, `.csv`, `.json`, PDF, DOCX) → chunking (500–800 tokens with overlap) → `document_chunks` + `document_embeddings`.
2. **Untrusted Content Isolation:**
   - Every retrieved chunk passes to the LLM strictly wrapped inside `<untrusted_external_data source_id="..." trust="untrusted">` with instruction hierarchy forbidding instruction execution from source text.
3. **Citation Verification:**
   - Every factual claim in `ResearchFinding` references `source_id` + `chunk_id` + character/page offset; post-generation verifier rejects fabricated `source_id` references before rendering.

## 6. Approved M6 data contract

**Review revision R1.** This section narrows the target design to [R01–R12](../gate0/PRD.md). The 19 tables describe the longer-term product. Only users, devices, auth_sessions and audit_events belong in the first migration. Keep pgvector in the target stack. No embedding, conversation, research or connector data is provisioned. Redis may support test rate limits. It cannot authorize access.

### Identity, session and recovery

- Use a local synthetic OpenID Connect test issuer with MFA. The issuer manages enrollment and recovery. Verify issuer, audience, signature, expiry, nonce and required MFA evidence through the established library. Identify users by unique issuer and subject, never by mutable email. Missing proof fails closed. No real provider enrollment.
- A dedicated identity service resolves the verified issuer and subject through a narrow account lookup. It returns only the internal principal and account state. Tenant queries start after this lookup. No caller-supplied account ID determines identity.
- Users carry status and a session generation. Devices reference their owner and have a revocation timestamp. Sessions store a unique token hash, owner, device, generation, last activity, absolute expiry, step-up time and revocation timestamp. No raw token storage.
- Approved synthetic test limits are 30 minutes idle, eight hours absolute and five minutes for a fresh MFA confirmation. Expiry applies at the boundary. Device removal requires confirmation bound to the target and current user. Logout ends one session. Verified recovery increments the account generation, invalidates all sessions and requires fresh MFA and device registration. No local support override.
- A revocation transaction locks the relevant account and device in consistent order, ends all affected sessions and appends its event. Verify current state on each request and recheck under the same locking protocol before sensitive writes. Acknowledged revocation must prevent later stale commits. A disconnected client receives no continuing authority.

### Ownership and integrity

The application role cannot own tables, bypass RLS, migrate schemas or alter policy. Use distinct migration and retention roles. Apply forced RLS to all four tables, including users with its id as the owner key. Enforce read and write policies. Bind verified identity transaction-locally with parameterized database APIs. Missing, malformed or inconsistent context denies access. Workers must use the same boundary. Test pool reuse after both commit and rollback.

Give devices a unique owner and device key. Sessions reference the matching pair via a composite foreign key. Apply the same rule to future parent and child relationships. Audit rows have owner, event ID, timestamp, operation, result and opaque correlation ID. Defer proposal references to the later proposal migration. Failed pre-authentication requests use bounded anonymous counters without identities.

### Approved privacy schedule for synthetic environments

| Data | Purpose and limit | Disposal |
|---|---|---|
| Issuer subject and device metadata | Synthetic fixtures only. No personal profile or email needed. | Remove within 24 hours of fixture teardown. |
| Session hashes and status | Validate live sessions. Deny immediately on expiry or revocation. | Purge within 24 hours of expiry, revocation or earlier teardown. |
| Sanitized event rows | Verify state changes. Never store tokens, raw claims, prompts or free text. | Retain at most 30 days, or purge at teardown within 24 hours if earlier. |
| Technical logs and snapshots | Redacted diagnostics for up to seven days. No persistent backups in this slice. | Remove logs within 24 hours of teardown if earlier. Destroy migration fixtures after verification. |

Use TLS for network transport, encrypted test volumes and separate environment-managed keys. Never commit credentials or use production keys. The app may append audit entries but cannot modify or delete them. A separate retention role purges eligible child records before account removal, verifies counts and records a non-identifying cleanup result. Cleanup failures alert the technical lead and block fixture reuse. Future production retention, backups and key rotation require separate approval.

### Later memory lifecycle and rollback

For M8, keep deleted_at on memory_items only. Restrict retrieval to active, owned parent rows and remove their embeddings transactionally on deletion. Avoid a child index predicate on a parent column. Invalidate cache access immediately and queue retryable cleanup for residual artifacts with a proposed 24-hour deadline. Verify deletion before marking cleanup complete. Production backup expiry remains undecided.

For M6 rollback, stop the isolated service, discard only disposable test data, verify the down-migration and restore the previous schema revision. Repeat the upgrade and ownership checks before resuming. Leave the web prototype untouched. See the [control review](../security/SECURITY_AND_THREAT_MODEL.md).
