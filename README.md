# PROJECT SĀRATHI

**A web prototype for an AI assistant that lets you inspect its memory, review proposed actions and withdraw permissions.** Switch between conversation, planning and research without leaving the workspace.

[M6 and M7 synthetic backend](backend/README.md) · [Try the prototype](#try-the-prototype) · [Explore the controls](#explore-the-controls) · [Engineering notes](#engineering-notes) · [Roadmap](docs/roadmap/UPGRADE_ROADMAP.md) · [Mr.M’s portfolio ↗](https://mrmxpolit-debug.github.io/)

![SĀRATHI workspace with the three modes, response styles and conversation controls](docs/images/companion.png)

*The workspace opens without a model key. “Provider unconfigured” means live cloud responses are off.*

## Three ways to work

| Mode | Example task | What to look for |
| --- | --- | --- |
| **Companion** | Organize a study schedule around two free evenings. | Switch between Calm, Concise and Reflective styles. Inspect the session context. |
| **Operator** | Plan the steps for a project review. | Review a simulated proposal and cancel it. The simulation does not execute desktop actions. |
| **Research** | Compare two short excerpts that disagree. | Keep source text separate from instructions and track unresolved claims. |

## Try the prototype

Use Node.js 24 and npm. Run on a trusted development machine and keep port 3000 off shared networks. The server binds to all interfaces.

```sh
git clone https://github.com/mrmxpolit-debug/PROJECT-SARATHI.git
cd PROJECT-SARATHI
npm install
node --import tsx server.ts
```

Open [localhost:3000](http://localhost:3000). Press **Ctrl+K** or **⌘K** to open the command palette. Explore the modes, open **Privacy & Controls**, then compare the current capabilities with **Roadmap**.

For live responses, supply `GEMINI_API_KEY` to the **server process** through your environment and restart it. Keep keys out of client code and commits. Use synthetic prompts and documents. Cloud requests leave your machine.

## Explore the controls

| [Privacy & Controls](docs/images/privacy.png) | [Roadmap & platform targets](docs/images/roadmap.png) |
| :---: | :---: |
| ![Permission switches, session retention and policy audit log](docs/images/privacy.png) | ![Milestone cards showing current work and planned platform targets](docs/images/roadmap.png) |

**Follow a session export through the code.** The [client](src/utils/exportDigest.ts) computes a digest of the messages. The [server](server.ts) checks the confirmed proposal against the export request. Changing the messages or reusing the approval causes the request to fail. The [regression tests](tests/security.test.ts) exercise both cases.

Sessions currently live in server memory and can expire or be evicted. Keep a copy of any test conversation you need to retain.

## Engineering notes

| Layer | Implementation |
| --- | --- |
| Interface | [React application](src/App.tsx), [workspace](src/components/CompanionView.tsx), TypeScript, Vite and Tailwind CSS |
| Permissions | [Controls and audit view](src/components/GovernanceView.tsx), server-side policy checks and revocable microphone access |
| Conversation | [Express server](server.ts), cloud provider adapter and streamed responses via server-sent events |
| Planning | [Capability matrix](docs/SARATHI_CAPABILITY_COVERAGE_MATRIX.md), [architecture decisions](docs/adr/ARCHITECTURAL_DECISION_REGISTER.md) and [readiness review](docs/audit/PRODUCTION_READINESS_REPORT.md) |

### Reproduce the checks

```sh
npm run lint
node --import tsx --test tests/security.test.ts
npm run build
```

On [the reviewed revision](https://github.com/mrmxpolit-debug/PROJECT-SARATHI/commit/a4b5fce77de5e2ca32ec89e34289caa7a69c7a0a), the type check and frontend build passed, along with **15 server tests** covering session access, permission changes, export confirmation, rate limits, streaming and simulated actions. The tests use a substitute AI provider. Live Gemini responses and connected Google accounts were outside this check.

### Project status

The React and Express web prototype is available today. Gate 0 remains open. Native clients, the proposed FastAPI and PostgreSQL backend, and general device control are [design targets](docs/architecture/TARGET_SYSTEM_ARCHITECTURE.md). See the [project roadmap](docs/ROADMAP.md) for dependencies and open decisions.

[Contributing](CONTRIBUTING.md) · [Project vision](docs/MASTER_VISION.md) · [Mr.M](https://github.com/mrmxpolit-debug)
