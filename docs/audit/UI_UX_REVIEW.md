# PROJECT SĀRATHI — UI/UX & INFORMATION ARCHITECTURE REVIEW (`SAR-UX-REVIEW-001`)

**Version:** 1.0 (M5 Audit & Canonical Navigation Blueprint)  
**Design Ethos:** Calm, authoritative, precision workspace with dark-first deep navy surface hierarchy (`#0a0f1d`, `#111827`) and light-mode accessibility.

---

## 1. Current Web Prototype UI/UX Assessment (5-View Layout)

| Aspect | Verified Observation | Severity | M5 Resolution |
|---|---|---|---|
| **Visual Hierarchy & Contrast** | Clean 3-column layout (240px collapsible rail, central mode workspace, 320px contextual memory/governance rail), crisp typography (`Plus Jakarta Sans` + `JetBrains Mono`), dark/light `@custom-variant dark` theme switching | Pass | Maintain visual discipline; remove dead `.sarathi-wave-bar` CSS in `src/index.css` |
| **Keyboard Navigation & Command Palette** | `⌘/Ctrl + 1–5` switches views; `⌘/Ctrl + K` opens `CommandPalette.tsx` for quick actions and capability lookup | Minor Drift | Update stale `"SAR-01–SAR-16"` copy to `"CAP-01–CAP-16"` in `CommandPalette.tsx` and `CapabilityCoverageView.tsx` |
| **Voice & Audio States** | `VoiceWaveform.tsx` uses real Web Audio `AnalyserNode` (no fake motion); `SarathiEmblem.tsx` syncs with `idle/listening/thinking/responding/error` and honors `prefers-reduced-motion` | Minor Edge | Add `activeUtteranceIdRef` race guard + visible 1,200-char browser TTS clip indicator in `CompanionView.tsx` |
| **Mode State Persistence on Tab Switch** | `src/App.tsx` conditionally unmounts `CompanionView` when switching to Capabilities/Gate 0/Roadmap/Governance, wiping Operator step run states, drafted input, and untrusted Research excerpts | Medium Defect | Lift `stepRunStates`, `abortedMsgPlans`, `operatorProposals`, `untrustedLabel`, `untrustedText`, `composerDraft`, `speechLang`, and `voiceOutputEnabled` into `src/App.tsx` in M5 |
| **Status Honesty & Prototype Labelling** | Operator steps clearly carry `Simulated Only (Web Prototype)` badges, while footer/badge labels still mention `M2 Web Prototype` instead of M5 | Minor Drift | Update shell status copy cleanly to `M0–M5 Web Prototype · Cloud AI Only` without adding noisy telemetry counters |

---

## 2. Canonical Information Architecture (12-Destination Target Model, M6–M14)

The existing 5 prototype views (`Companion Workspace`, `Capability Coverage`, `Gate 0 & Docs`, `Roadmap`, `Governance & Privacy`) remain clean and sufficient for the M5 prototype. As canonical backend, memory persistence, multi-agent workers, and real connectors come online across **M6–M14**, the Flutter & Web client navigation expands cleanly to 12 destinations:

| # | Destination | Primary Purpose | Target Milestone |
|---|---|---|---|
| 1 | **Home / Briefing** | Morning/evening summary cards, pending confirmations, quick resume across modes | M13 |
| 2 | **Companion** | Conversational dialogue, persona presets, Hindi/English voice toggle, emotional boundary controls | Prototype Active → M8 |
| 3 | **Operator** | Multi-step planner DAG, step approvals, live execution stream, human takeover, Emergency Stop | Prototype Sim → M10 |
| 4 | **Research** | Collections, uploaded docs, side-by-side citations, contradictions, uncertainty ledger | Prototype Excerpt → M9 |
| 5 | **Memory** | Searchable long-term memory timeline, sensitivity tags, provenance links, pin/pause/delete | Prototype Session → M8 |
| 6 | **Agents** | Inspection of the 10 specialist capabilities, role boundaries, budgets, and per-run traces | M11 |
| 7 | **Productivity** | Drafted reminders, briefings, task checklists, and calendar/mail drafts awaiting confirmation | M13 |
| 8 | **Developer** | Authorized repo context viewer, diff summaries, architecture/test helpers | M13 |
| 9 | **Integrations** | OAuth connectors, M12 local desktop bridge pairing status, per-connector scope revocations | M13 |
| 10 | **Activity / Audit** | Filterable append-only server verification & audit trail across devices | Prototype Feed → M6 |
| 11 | **Security & Policy** | Active standing grants, biometric step-up rules, emergency kill switch, data export/purge | Prototype Governance → M10 |
| 12 | **Settings** | Language (`en`/`hi`), accessibility, quota/budget caps, device list, account export/deletion | M6 |

---

## 3. Accessibility & Bilingual (`en` / `hi`) Readiness Rules

- Every interactive control requires explicit ARIA roles, visible focus rings, and keyboard shortcuts (`Escape` cancels modals/palettes/recording).
- Voice dictation captures and displays live transcript before send (`SpeechRecognition` supporting `en-IN`, `hi-IN`, `en-US`); never auto-sends transcripts silently without user intent.
- Full bilingual localized UI strings (English + Devanagari Hindi) plus accessibility screen-reader audit are scheduled for **M7 / M12**.
