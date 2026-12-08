<div align="center">

# PROJECT SĀRATHI

### Your Intelligence. Your World. Your Companion.

**An original, cloud-AI-powered personal companion concept with an Indian-inspired identity.**

[![Status](https://img.shields.io/badge/status-planning%20%2F%20specification-blue)](#project-status)
[![Architecture](https://img.shields.io/badge/AI-cloud--only-6f42c1)](#product-direction)
[![Platforms](https://img.shields.io/badge/platforms-5%20targeted-lightgrey)](#intended-platforms)

</div>

---

## About

PROJECT SĀRATHI is envisioned as a cross-platform personal AI companion: an intelligent interface for assistance, productivity, information, workspaces, and supported device workflows.

Its product identity draws on an original Indian / mythological-inspired visual language while aiming for a modern operating-companion experience. The agreed AI direction is **cloud AI only**; local or on-device model execution is not part of the current product direction.

> **Project maturity matters:** this repository currently documents the product vision, planning baseline, known decisions, and next milestones. It does not contain a verified working assistant or production implementation yet.

## Product direction

- **One companion experience:** a unified assistant concept across supported platforms.
- **Cloud-AI-only direction:** model inference is intended to use cloud services.
- **Permission-aware workflows:** device and workspace actions must have clear permission, confirmation, and audit behavior.
- **Distinctive identity:** original Indian-inspired design language rather than copying an existing assistant.
- **Evidence-led development:** claims about supported features, builds, tests, and releases must be backed by verifiable evidence.

## Intended platforms

The product vision targets:

- Windows
- Android
- iOS
- macOS
- Linux

These are target platforms, not a claim that working builds currently exist.

## Project status

| Area | Current recorded status |
|---|---|
| Product Charter v1.0 (SAR-DOC-001) | Approved |
| PRD v1.0 (SAR-DOC-002) | Drafted; approval pending |
| PRD scope | 198 functional requirements across 16 modules, as reported in the project audit |
| Candidate PRD v1.1 | Requires independent validation and reconciliation |
| Phase 0 | Previously reported blocked; exact blocking checklist item needs source-document review |
| Implementation | Not started in the last verified status update |
| Builds, automated tests, releases | Not established by available evidence |
| Technology stack beyond cloud AI | Not yet confirmed |

See [the project audit](docs/PROJECT_AUDIT.md) and [roadmap](docs/ROADMAP.md) for detail.

## Near-term priorities

1. Close the Phase 0 baseline.
2. Validate and reconcile PRD v1.1 with the approved Product Charter and PRD v1.0.
3. Obtain formal PRD approval.
4. Finalize architecture and technology choices before implementation.
5. Define privacy, security, permissions, data retention, and user-confirmation rules.
6. Build and verify a first vertical slice with tests and a demonstrable build.

## Repository map

```text
PROJECT-SARATHI/
├── README.md
├── CONTRIBUTING.md
├── .gitignore
└── docs/
    ├── PROJECT_AUDIT.md
    └── ROADMAP.md
```

This tree describes the documentation currently being established. Application source code and platform projects have not yet been verified.

## Contributing

At this stage, the most useful contributions are thoughtful reviews of requirements, architecture proposals, threat modelling, accessibility considerations, and documentation improvements. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## Project principles

- Be transparent about what is planned versus implemented.
- Do not commit API keys, credentials, tokens, or private user data.
- Require explicit permission and confirmation for consequential device/workspace actions.
- Prefer traceable requirements, acceptance criteria, and tests over unsupported feature claims.
- Keep platform-support claims tied to actual build and test evidence.

## License

No open-source license has been selected yet. Until a license is added, standard copyright applies and reuse should not be assumed to be permitted.

---

**PROJECT SĀRATHI** — Your Intelligence. Your World. Your Companion.
