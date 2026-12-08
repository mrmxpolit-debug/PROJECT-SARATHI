<div align="center">

# PROJECT SĀRATHI

### Your Intelligence. Your World. Your Companion.

**An original, cloud-AI-powered personal intelligence companion with an independent architecture and Indian-inspired identity.**

[![Status](https://img.shields.io/badge/status-M0--M5%20web%20prototype%20%2B%20canonical%20architecture-blue)](#project-status)
[![Architecture](https://img.shields.io/badge/AI-cloud--only-6f42c1)](#product-direction)
[![Platforms](https://img.shields.io/badge/platforms-5%20OS%20targets%20%2B%20web%20prototype-lightgrey)](#intended-platforms)

</div>

---

## About

PROJECT SĀRATHI is designed as a unified personal intelligence companion across three coherent modes:

- **Companion Mode:** Natural multi-turn dialogue, configurable personas (`Calm`, `Concise`, `Reflective`), inspectable session memory, and voice dictation.
- **Operator Mode:** Dependency-aware task decomposition, safety checkpoints, simulated Policy Plane approval previews, and emergency cancellation/takeover.
- **Research Mode:** Evidence-grounded inquiry with untrusted-excerpt isolation, contradiction surfacing, and explicit uncertainty tracking.

The agreed AI direction is **cloud AI only**; local or on-device LLM inference is out of scope.

> **Truthfulness & maturity boundary:** This workspace contains both the **planning/governance baseline** (`docs/`) and an **active AI Studio Web Prototype** (`server.ts`, `src/`). The canonical cross-platform application (`Flutter`/`Tauri` clients, `Python + FastAPI`, `PostgreSQL + pgvector + RLS`, OS/browser execution connectors) is **not built yet** and Gate 0 (`M0`) remains open.

## Product direction

- **One companion identity:** Original SĀRATHI brand and experience across Companion, Operator, and Research modes.
- **Cloud-AI-only inference:** Routed exclusively through server-side API endpoints (`GEMINI_API_KEY` never exposed to browser code).
- **Four-plane security separation:** AI reasoning, independent Policy Plane, bounded Execution Plane (blocked in M2), and Verification Plane.
- **User-owned memory:** Inspectable, editable, categorizable, pinnable, pausable, and deletable memory controls.
- **Evidence-led delivery:** Every capability is tracked honestly as `Verified`, `Implemented`, `Experimental`, `Planned`, or `Blocked` in [docs/SARATHI_CAPABILITY_COVERAGE_MATRIX.md](docs/SARATHI_CAPABILITY_COVERAGE_MATRIX.md) (`SAR-CAP-001`).

## Intended platforms

| Platform | Current Status | Notes |
|---|---|---|
| **AI Studio Web Prototype** | Active Prototype | Browser SPA (`React + Vite`) backed by Node.js + Express (`server.ts`) on port `3000` with LRU ephemeral sessions |
| **Windows** | Target · Not Built | Priority desktop target (`CAP-08`, M12) |
| **Android** | Target · Not Built | Planned mobile target (`CAP-13`, M13) |
| **iOS** | Target · Not Built | Planned mobile target (`CAP-13`, M13) |
| **macOS** | Target · Not Built | Planned desktop target (`CAP-13`, M12) |
| **Linux** | Target · Not Built | Planned desktop target (`CAP-13`, M12) |

## Project status & open founder decisions

| Area | Current Recorded Status |
|---|---|
| Product Charter v1.0 (`SAR-DOC-001`) | Approved controlling baseline (external raw export pending import) |
| PRD v1.0 (`SAR-DOC-002`) & Candidate v1.1 | Tracked via `CAP-01–CAP-16` & `SAR-TRACE-001`; raw export reconciliation pending (`M0`) |
| Phase 0 (`Gate 0`) | Open; blocking checklist item requires resolution |
| Canonical Backend & DB (`SAR-ARCH-001`) | Proposed approved: `Python + FastAPI` + `PostgreSQL` (`pgvector` + Forced RLS + Alembic) |
| Canonical Client Stack Decision (`ADR-001`) | Aligned on unified `Flutter + Dart (Riverpod)` across 5 OS families + Web; Founder sign-off gated before M12 native bootstrap |
| AI Studio Web Prototype (`M0–M5`) | Active on port `3000`: SSE streaming, Web Speech + `AnalyserNode`, SHA-256 Policy Plane + export `messagesHash` verification, Operator simulation server audit, 5 views |
| External Workspace & OS Execution | **Hard-Blocked (`403 POLICY_DENIED`)** pending M0 closure and M9–M11 threat modeling |
| Local Git Metadata | No `.git` repository directory present in the container environment |

See [docs/PROJECT_AUDIT.md](docs/PROJECT_AUDIT.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/ROADMAP.md](docs/ROADMAP.md), [docs/blueprint/MASTER_PRODUCT_BLUEPRINT.md](docs/blueprint/MASTER_PRODUCT_BLUEPRINT.md), [docs/audit/PRODUCTION_READINESS_REPORT.md](docs/audit/PRODUCTION_READINESS_REPORT.md), and [reports/SECURITY_AUDIT_REPORT.md](reports/SECURITY_AUDIT_REPORT.md) for full details.

## Workspace structure

```text
PROJECT-SARATHI/
├── README.md
├── CONTRIBUTING.md
├── package.json
├── server.ts                              # Express API gateway, SSE streaming & Policy Plane
├── docs/
│   ├── INITIAL_START_REQUIREMENTS.md      # Gate 0 entry checks (START-001 – START-007)
│   ├── PROJECT_AUDIT.md                   # Dec 2026 audit + workspace reconciliation addendum
│   ├── ROADMAP.md                         # M0–M4 sequence + M5–M14 reconciliation note
│   ├── ARCHITECTURE.md                    # SAR-ARCH-001 baseline & ADR-001 target
│   ├── MASTER_VISION.md                   # SAR-MASTER-VISION-001 modes, NFRs & glossary
│   ├── SARATHI_CAPABILITY_COVERAGE_MATRIX.md # SAR-CAP-001 (CAP-01–CAP-16, 10 safeguards)
│   ├── adr/                               # ARCHITECTURAL_DECISION_REGISTER.md
│   ├── api/                               # API_AND_BACKEND_REVIEW.md
│   ├── architecture/                      # TARGET_SYSTEM, DATABASE_AND_MEMORY, AI_AND_MULTI_AGENT, XPLAT, CONNECTORS
│   ├── audit/                             # CURRENT_STATE_AUDIT, UI_UX_REVIEW, TESTING_PLAN, PRODUCTION_READINESS
│   ├── blueprint/                         # MASTER_PRODUCT_BLUEPRINT, FEATURE_MATRIX, REQUIREMENTS_TRACEABILITY
│   ├── roadmap/                           # UPGRADE_ROADMAP.md (M0–M14)
│   └── security/                          # SECURITY_AND_THREAT_MODEL.md
├── reports/
│   ├── SECURITY_AUDIT_REPORT.md
│   ├── SECURITY_FINDINGS_REGISTER.md
│   ├── SECURITY_REMEDIATION_LOG.md
│   ├── SECURITY_TEST_RESULTS.md
│   └── THREAT_MODEL.md
├── src/
│   ├── App.tsx                            # Collapsible sidebar, context rail, persistent mode state, SSE client
│   ├── components/
│   │   ├── CompanionView.tsx              # Companion / Operator / Research workspace
│   │   ├── CapabilityCoverageView.tsx     # Native 16-category capability tracker
│   │   ├── GateAuditView.tsx              # Gate 0 checklist + live repo doc reader
│   │   ├── RoadmapView.tsx                # M0–M14 milestones, decisions, NFRs
│   │   ├── GovernanceView.tsx             # Permissions, policy audit & SEC safeguards
│   │   ├── CommandPalette.tsx             # Global Cmd/Ctrl+K search & commands
│   │   ├── SarathiEmblem.tsx              # State-driven SVG presence
│   │   └── VoiceWaveform.tsx              # Web Audio AnalyserNode canvas visualizer
│   ├── data/projectBaseline.ts
│   ├── types/sarathi.ts
│   └── utils/exportDigest.ts              # Web Crypto SHA-256 canonical export hash helper
└── tests/
    └── security.test.ts                   # Automated security & SSE regression suite
```

## Running & verifying the web prototype

- `npm run dev` — Starts Express + Vite dev middleware on port `3000`.
- `npm test` — Runs `tsx --test tests/security.test.ts`.
- `npm run lint` — Runs TypeScript check (`tsc --noEmit`).
- `npm run build` — Produces Vite production bundle (`dist/`).

> **Synthetic test data only:** Free-tier Gemini usage policies state that submitted prompts may be used for product improvement. Never enter confidential documents, secrets, or real personal conversations into this prototype.

---

**PROJECT SĀRATHI** — Your Intelligence. Your World. Your Companion.
