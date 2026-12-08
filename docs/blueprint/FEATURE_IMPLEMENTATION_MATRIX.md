# PROJECT SĀRATHI — Feature Implementation Matrix

**Document ID:** `SAR-FEAT-MATRIX-001`  
**Status Taxonomy:** `IMPLEMENTED` · `PARTIALLY IMPLEMENTED` · `EXPERIMENTAL` · `MOCK / SIMULATED` · `PLANNED` · `MISSING` · `BROKEN` · `NOT VERIFIABLE`  
**Priority Scale:** `P0` (Critical Foundation/Safety) · `P1` (Core Experience) · `P2` (Ecosystem/Native) · `P3` (Optimization)

| ID | Feature / Capability | Module | Priority | Status | Evidence & Notes | Target Milestone |
|---|---|---|---|---|---|---|
| `F-01` | Multi-turn chat & SSE streaming (`/api/chat`, `/api/chat/stream`) | Companion | `P0` | `IMPLEMENTED` (`NOT VERIFIABLE` live Gemini) | Verified via `tests/security.test.ts` mock `aiClientFactory`; live Gemini requires `GEMINI_API_KEY`. | `M2` (Web) / `M7–M8` (Prod) |
| `F-02` | Communication personas (`Calm`, `Concise`, `Reflective`) | Companion | `P1` | `PARTIALLY IMPLEMENTED` | Prompt tone injection active (`server.ts`); custom presets & user-saved styles planned. | `M8` |
| `F-03` | Inspectable, categorizable, pinnable, pausable session memory | Memory | `P0` | `PARTIALLY IMPLEMENTED` | Browser/session RAM controls + verified prompt omission when paused (`npm test`); zero DB persistence. | `M8` |
| `F-04` | Persistent long-term memory + `pgvector` semantic retrieval + RLS | Memory | `P0` | `MISSING` | Zero PostgreSQL, `pgvector`, retention jobs, or cross-session memory store exists. | `M6` / `M8` |
| `F-05` | Web Speech dictation (`en-IN`, `hi-IN`, `en-US`) + `AnalyserNode` waveform | Voice | `P1` | `EXPERIMENTAL` | Permission-gated browser `SpeechRecognition` + Web Audio canvas; Chromium-dependent. | `M2` (Web) / `M12` (Native) |
| `F-06` | Browser `SpeechSynthesis` reply playback & interruption | Voice | `P2` | `EXPERIMENTAL` | Auto-reply & manual `Read Aloud` with 1,200-char boundary notice. | `M2` (Web) / `M12` (Native) |
| `F-07` | Server STT/TTS, full-duplex voice calls & global PTT hotkeys | Voice | `P2` | `MISSING` | Requires server speech adapters and native Flutter/connector audio bridge. | `M7` / `M12` |
| `F-08` | State-driven `SarathiEmblem` presence + `prefers-reduced-motion` | Presence | `P1` | `IMPLEMENTED` | `SarathiEmblem.tsx` + `src/index.css`; desktop overlay presence planned. | `M12` |
| `F-09` | Operator goal decomposition (`responseSchema` steps, risk, deps) | Operator | `P0` | `PARTIALLY IMPLEMENTED` | Structured JSON plan generated; no durable DAG runner exists. | `M10` |
| `F-10` | Operator step confirmation (`Approve Step (Sim)`, `Skip`, `Emergency Stop`) | Operator | `P0` | `MOCK / SIMULATED` | Interactive simulation + server-audited events in M5; `workspace-actions` hard-blocked (`403`). | `M10` |
| `F-11` | Live browser, filesystem & desktop OS execution connectors | Operator | `P1` | `MISSING` / `BLOCKED` | Hard-denied (`403 POLICY_DENIED`) until M10 threat model & scoped connector bridge. | `M10` / `M12` |
| `F-12` | Research structured synthesis & untrusted excerpt isolation | Research | `P1` | `PARTIALLY IMPLEMENTED` | `<untrusted_external_data>` XML delimiters + `.txt/.md/.csv/.json` `FileReader` (`8,000`-char cap). | `M9` |
| `F-13` | PDF/DOCX extraction, web search grounding, RAG & citation verification | Research | `P1` | `MISSING` | Unimplemented; requires backend document pipeline + `pgvector` + search grounding. | `M9` |
| `F-14` | Policy Plane (`propose`, `confirm`, SHA-256 digest, `messagesHash`, replay guard) | Security | `P0` | `IMPLEMENTED` | Verified in `tests/security.test.ts` and live HTTP checks; RAM-backed in prototype. | `M3/M5` (Web) / `M6/M10` (Prod) |
| `F-15` | Sanitized audit feed (`GET /api/policy/audit`) | Security | `P0` | `PARTIALLY IMPLEMENTED` | Server-enforced metadata-only log; resets on restart until PostgreSQL `audit_events`. | `M6` |
| `F-16` | Prototype Bearer session auth, CSP, headers & per-IP rate limiting | Security | `P0` | `IMPLEMENTED` | Verified `401`/`403`/`409`/`429`/CSP; ephemeral RAM only. | `M1` |
| `F-17` | Canonical multi-user Auth, MFA, device pairing & PostgreSQL RLS | Identity | `P0` | `MISSING` | Not implemented in Node prototype. | `M6` |
| `F-18` | Multi-agent orchestrator & 10 bounded specialist agents | AI | `P1` | `PLANNED` | Architecture defined; prototype uses single-turn mode prompts. | `M11` |
| `F-19` | Provider-independent model router, fallback & cost budgets | AI | `P1` | `PARTIALLY IMPLEMENTED` | `AiProviderAdapter` interface implemented; single Gemini candidate wired, no quota ledger. | `M7` |
| `F-20` | Dual theme, `⌘+1–5`, `⌘K`, context rail & lazy route chunks | UI/UX | `P1` | `IMPLEMENTED` | Verified in `src/App.tsx` and code-split Vite build; English UI only (Hindi UI i18n missing). | `M2/M5` |
| `F-21` | Official OAuth productivity integrations (Calendar, Email, Tasks, GitHub) | Integrations | `P2` | `PLANNED` | Zero live OAuth integrations enabled. | `M13` |
| `F-22` | Native Windows, macOS, Linux, Android, iOS Flutter apps & CI/CD | Cross-Platform | `P2` | `MISSING` | Zero Flutter code, OS installers, or `.github/workflows` exist. | `M12` / `M14` |
| `F-23` | Authoritative `SAR-DOC-001` & `SAR-DOC-002` (198 reqs) reconciliation | Governance | `P0` | `BROKEN` / `MISSING` | Raw Charter/PRD files absent from repo; tracked via `SAR-CAP-001` & `REQUIREMENTS_TRACEABILITY.md`. | `M5` |
