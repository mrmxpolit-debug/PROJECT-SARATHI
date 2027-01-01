# PROJECT SĀRATHI — AI GATEWAY & MULTI-AGENT ARCHITECTURE (`SAR-AI-AGENT-001`)

**Version:** 1.0 (M5 Architecture Specification)  
**Design Principles:** Provider Independence, Bounded Specialist Coordination, Zero Self-Authorization

---

**M7 implementation.** The [FastAPI gateway](../../backend/gateway.py) implements synthetic routing, validated structured output, SSE delivery, proposal-only contracts, redacted local spans and monthly PostgreSQL quotas. The interface below describes the broader target. Live models, embedding generation and specialist agents remain outside M7.

## 1. Provider-Independent AI Gateway (`AiProviderAdapter`)

All cloud inference in both the preserved prototype (`server.ts:62-68, 300-323`) and canonical FastAPI backend passes exclusively through server-side provider adapters:

```text
AiProviderAdapter Interface:
  - id: string                  (e.g., "google-gemini-free-tier", future secondary adapters)
  - modelId: string
  - capabilities: { streaming, structuredJson, vision, embeddings, stt, tts }
  - isConfigured(): boolean
  - generateStructured(...)
  - generateStream(...)
  - embedTexts(...)
```

### Routing & Cost Controls
- **No Unapproved Paid Activation:** Free-tier Gemini prototype candidate runs synthetic test data only (`ADR-003`). Secondary providers or paid tiers require explicit founder approval and hard per-user monthly budget caps in `usage_quotas`.
- **Safe Error Classification:** Raw upstream exceptions are never forwarded to clients; `classifyProviderError()` maps failures into sanitized error codes (`PROVIDER_TIMEOUT` 504, `RATE_LIMITED` 429, `AUTH_INVALID` 403, `MODEL_UNAVAILABLE` 502, `PROVIDER_ERROR` 502).
- **Resilience:** Per-request timeout ceiling (`30s` in prototype; tiered per mode/worker in FastAPI), retry with jitter only on idempotent reads, and graceful fallback notice when upstream is degraded.

---

## 2. Central Orchestrator & 10 Specialist Agents

Instead of an unguarded single prompt blob, the canonical **Central Orchestrator** decomposes requests across mode boundaries (`Companion`, `Operator`, `Research`) and dispatches strictly scoped specialist agents.

| # | Agent Role | Primary Responsibility | Tool & Data Access | Context Boundary | Execution Budget | Failure Policy | Prototype Status |
|---|---|---|---|---|---|---|---|
| 1 | **Companion Agent** | Natural dialogue, Hindi/English continuity, non-manipulative warmth, persona adherence | Read-only approved non-paused memories & session turns | Sees active conversation + active persona + consented memories; zero tools | 1 turn, max 4,000-char context window slice, 30s timeout | Safe apology & retry prompt; never fakes human feelings | Active (`Companion` SSE) |
| 2 | **Planner Agent** | Goal decomposition into ordered DAG steps, risk labels, dependencies, takeover checkpoints | Read-only capability registry & granted scope list | Sees user goal + scope IDs (never raw secrets/tokens) | Max 12 steps per plan, 30s timeout, JSON schema locked | Aborts plan generation on schema failure; emits manual plan draft | Active (`Operator` Planner-Only) |
| 3 | **Researcher Agent** | Multi-source synthesis, claim extraction, contradiction & uncertainty mapping | Read-only retrieved `document_chunks` & verified web fetch results (canonical) | Untrusted text strictly delimited in `<untrusted_external_data>` | Max 20 retrieved chunks, max 8,000-char excerpt cap in prototype | Marks `uncertainties` explicitly; never invents citations | Experimental (`Research` mode) |
| 4 | **Operator Agent** | Prepares typed parameter payloads for approved workflow steps and tracks human takeover | Submits `ActionProposal` to Policy Plane; **cannot invoke tools directly** | Sees step schema + explicit user target; blind to unrelated memories | Max 10 active steps per workflow run, 15m proposal TTL | Halts immediately on Emergency Stop or `403/409` rejection | Simulated-Only (`server.ts` `/api/policy/propose`) |
| 5 | **Memory Agent** | Proposes structured memory candidates (`Preference`, `Project`, `Routine`) and deduplication checks | Read/propose `memory_items` (when unpaused) | Disabled completely when `memoryPaused = true`; secret/PII filter upstream | Max 12 active notes injected in prototype | Drops candidate on conflict or secret match; never overwrites pinned facts silently | Session-Only Active (Persistent Planned) |
| 6 | **Document Agent** | Parsing, structural normalization, table/section splitting, and summary extraction | Read-only uploaded plain-text (prototype) or sandboxed parser queue (canonical) | Isolated from system prompts and unrelated workspace grants | 8,000-char excerpt cap (prototype); 25 MB worker limit (canonical) | Rejects corrupt/oversized/malformed binaries safely (`400`) | Experimental (`.txt/.md/.csv/.json` Client Reader) |
| 7 | **Developer Agent** | Code explanation, diff review, test drafting, and architecture verification | Read-only authorized repo files (`DOC_SOURCES` / scoped git read) | Confined to repository allowlist via path traversal prevention | Max 8 files or 128 KB payload per turn | Refuses path escape attempts and reports missing context cleanly | Planned (Repo-Doc Context Active) |
| 8 | **Productivity Agent** | Drafts reminders, meeting briefs, task breakdowns, and structured action notes | Read-only drafts; external write requires Policy Plane + OAuth connector | Draft outputs only; cannot send emails or calendar invites unapproved | Max 1 draft batch per turn | Keeps draft locally if connector unavailable | Planned |
| 9 | **Security Guard Agent** | Secondary adversarial check on untrusted inputs, parameter drift, and suspicious step chains | Read-only proposal parameters, risk tier, and untrusted flag metadata | Never accesses user credentials or unredacted secrets | Deterministic rule checks (<50ms) + optional classifier | Fail-closed: escalates to `BLOCKED` or requires human confirmation | Deterministic Policy Rules Active; Classifier Planned |
| 10 | **Quality & Verification Agent** | Evaluates post-action checks (`verificationCheck`) and checks structured response fidelity | Read-only execution result summary & expected post-condition | Independent of Planner/Operator prompts | Max 2 verification retries | Marks workflow `Verification Failed` and alerts user to inspect/rollback | Planned (M8–M10) |

---

## 3. Coordination Topology & Failure Rules

```mermaid
flowchart LR
    User["User Input / Voice Transcript"] --> Intent["Central Orchestrator<br/>(Mode + Intent Classifier)"]
    Intent -->|"Companion"| Comp["Companion Agent"]
    Intent -->|"Research"| Res["Researcher + Document Agents"]
    Intent -->|"Operator"| Plan["Planner Agent"]
    Plan --> Sec["Security Guard Checks"]
    Sec -->|"Propose Only"| Policy["Policy Plane (User Digest Approval)"]
    Policy -->|"Approved & Confirmed"| Exec["Execution Plane + Quality Verifier"]
    Comp & Res & Exec -->|"Consent Gate"| Mem["Memory Agent"]
    Policy -.->|"Emergency Stop / 403 / 409"| Halt["Immediate Abort & Sanitized Audit"]
```

1. **Zero Autonomous Escalation:** Neither the Central Orchestrator nor any specialist agent can grant itself a new permission scope or skip user confirmation.
2. **Depth Limit:** Agent-to-agent delegation depth is hard-capped at `2` hops to prevent infinite loops and runaway token spend.
3. **Deterministic Policy First:** Security rules (allowlists, digest verification, TTL, Emergency Stop, permission scope checks) run as deterministic application code—never solely as LLM prompt instructions.
