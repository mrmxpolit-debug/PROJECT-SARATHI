# PROJECT SĀRATHI — Proposed Architecture Baseline

**Document ID:** SAR-ARCH-001  
**Version:** 0.1 — Proposed baseline  
**Status:** Proposed from project-owner selections; technical implementation not yet verified in this repository  
**Decision date:** 08 December 2026

## 1. Owner decisions captured

| Area | Owner decision | Baseline interpretation |
|---|---|---|
| Platform strategy | Cross-platform from the beginning | Target Windows, Android, iOS, macOS, and Linux; validate each platform independently |
| Technology stack | Approve the proposed stack | Flutter/Dart client, Python/FastAPI backend, PostgreSQL data store, Riverpod, REST + SSE |
| Cloud AI | Choose provider after comparison | Keep a provider-neutral adapter; use a free-tier candidate only for non-sensitive development tests pending final approval |
| Hosting | Decide later | Develop locally first; do not create paid hosting resources now |
| Cost constraint | Everything should be best and free of cost | Prefer open-source tools and free tiers; no paid usage without explicit owner approval |

This is a proposed architecture baseline, not a claim that the stack has already been installed or implemented.

## 2. Cost and feasibility rule

A production-quality cross-platform cloud AI product cannot be guaranteed to run forever at zero cost. Free plans have quotas, rate limits, model restrictions, inactivity limits, data-use conditions, and terms that can change. App-store developer accounts, domains, hosted databases, backend compute, AI inference, email, and distribution may introduce costs.

The project will therefore use a **free-first, no-surprise-spend policy**:

1. Use open-source frameworks and local development tools.
2. Use free tiers only within their documented limits.
3. Do not enable billing or paid hosting without explicit owner approval.
4. Set usage limits, request caps, timeouts, and alerts wherever available.
5. Avoid collecting or sending sensitive personal data to a free AI tier.
6. Document any service that may become paid before integrating it.
7. Keep a no-AI mock mode so development and UI tests remain free when API quotas are unavailable.

## 3. Recommended stack

| Layer | Proposed technology | Reason / cost posture |
|---|---|---|
| Cross-platform client | Flutter + Dart | Open-source SDK; shared client code for the five target platforms |
| State management | Riverpod | Open-source package; explicit and testable state |
| Navigation | go_router | Open-source routing package |
| HTTP client | Dio | Open-source HTTP client |
| Backend | Python + FastAPI | Open-source, lightweight API framework |
| API contract | REST + JSON | Simple client/backend contract |
| Response streaming | Server-Sent Events (SSE) | Suitable for streaming text responses |
| Database | PostgreSQL | Open-source; run locally for development |
| ORM and migrations | SQLAlchemy + Alembic | Mature Python database tooling |
| Cache | None initially; Redis only when justified | Avoid operating an unnecessary service |
| Tests | flutter_test, pytest, HTTPX | Open-source test tooling |
| Containers | Docker/Compose, optional for local development | Reproducible backend environment; Docker Desktop licensing/usage should be reviewed for the intended organization |
| CI | GitHub Actions | Use included public-repository allowances and monitor current limits |
| Hosting | Not selected | Local development first; decide after a deployability and cost review |

Flutter supports the intended mobile and desktop targets, but its supported OS versions and architecture combinations must be checked at release time. Linux and desktop platform testing must be treated as first-class work, not assumed from a successful mobile build.

## 4. High-level architecture

```text
+-------------------------------------------------------------+
|                   Flutter Client (Dart)                     |
| Windows | Android | iOS | macOS | Linux                     |
| UI / Navigation / State / Local preferences / API client    |
+------------------------------+------------------------------+
                               |
                         HTTPS REST / SSE
                               |
+------------------------------v------------------------------+
|                    FastAPI Application                      |
| Authentication boundary | Validation | Rate limits          |
| Conversation service | Settings | Permission checks         |
+------------------------------+------------------------------+
                               |
              +----------------+----------------+
              |                                 |
+-------------v-------------+       +-----------v-------------+
|      AI Provider Port     |       |       Data Layer        |
| Provider adapter interface|       | PostgreSQL (local first)|
| Timeouts / errors / usage |       | SQLAlchemy / Alembic    |
+-------------+-------------+       +-------------------------+
              |
+-------------v-------------+
| Approved Cloud AI Service |
| Provider/model not final  |
+---------------------------+
```

### Architectural boundaries

- The Flutter client communicates only with the Sārathi backend for AI requests.
- Provider API keys remain on the backend and are never embedded in application binaries.
- The backend validates input, applies request limits, and enforces authorization.
- The AI integration is behind a provider-neutral interface so the provider can be changed without rewriting client features.
- Platform-specific device capabilities are isolated behind platform adapters and are out of the first text-chat slice.
- Database persistence is introduced only after the data model, retention, export, and deletion requirements are approved.

## 5. Cloud AI provider comparison

The owner requested a comparison before selecting a provider. Current official pricing information checked on 08 December 2026:

| Provider | Free API access | Practical implication |
|---|---|---|
| Google Gemini API | Official pricing page lists a free tier for selected models, with limited model access and free input/output tokens. The free tier also states that submitted content may be used to improve Google's products. | Best initial candidate for a low-cost prototype, provided only non-sensitive test data is used and quotas/model availability are checked |
| OpenAI API | Official API pricing is usage-based. Its documentation describes a Free usage tier in eligible geographies, but this is a usage/rate-limit tier and should not be assumed to mean unlimited free inference. | Evaluate for quality and reliability; do not assume ongoing free production use |
| Anthropic Claude API | Official pricing documentation says the API has no free tier or self-serve trial and new accounts do not include free credits. | Not aligned with a strict zero-cost prototype requirement unless credits or funding are separately available |

### Provisional recommendation

Use **Google Gemini API as the first provider candidate for non-sensitive prototype testing only**, because its official pricing page currently lists a free tier for selected models.

This is not final provider approval. Before enabling it:
- Check the exact model ID and current availability in the official model list.
- Check rate limits for the actual API key/project.
- Review current terms and data-use settings.
- Do not submit real user secrets, personal records, confidential documents, or sensitive conversation history to the free tier.
- Add a mock AI provider so tests and UI work do not depend on API availability.

The previously mentioned model identifier `gemini-4-hydrogen` has not been verified against the official model/pricing documentation consulted for this baseline. Do not hard-code it until verified.

## 6. Data and privacy baseline

### Initial development slice

- Keep conversation state in memory for the active session unless persistence is explicitly approved.
- Do not add a database-backed chat history in the first slice.
- Do not collect analytics or telemetry by default.
- Do not log raw prompts, model responses, tokens, secrets, or personal data.
- Keep secrets in backend environment variables or a suitable secret store; commit only placeholder names in an example file.
- Provide a clear way to end/reset the current session.
- Add explicit consent and retention requirements before any persistent memory feature.

### Future persistent data

Before storing user data, approve:
- Data categories and purpose
- Data minimization
- Encryption at rest and in transit
- Access control and account isolation
- Retention period
- Export and deletion behavior
- Backup and recovery behavior
- Audit logging and incident response

## 7. Security baseline

The following controls are required before exposing a live backend publicly:

- HTTPS/TLS for deployed API traffic.
- Server-side secret management; no API keys in Flutter.
- Input validation and bounded request sizes.
- Authentication and per-user authorization before personal data is introduced.
- Rate limiting and abuse protection.
- Timeouts, cancellation, safe retries, and bounded response sizes.
- CORS restricted to known client origins where browser clients are used.
- Dependency updates and vulnerability checks.
- Redacted logs and no secret leakage in error responses.
- Explicit confirmation before consequential device/workspace actions.
- No broad device automation in the first chat slice.

## 8. Monorepo layout

```text
PROJECT-SARATHI/
├── apps/
│   └── client/                 # Flutter application
│       ├── lib/
│       │   ├── app/
│       │   ├── core/
│       │   ├── features/
│       │   ├── services/
│       │   └── main.dart
│       └── test/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── ai/
│   │   └── main.py
│   └── tests/
├── docs/
├── infrastructure/             # Add only when deployment is selected
├── .github/workflows/
├── .gitignore
└── README.md
```

Do not create empty platform projects for every target simply to make the tree look complete. Generate and verify platform runners using the selected Flutter SDK and record the SDK version.

## 9. M1 technical foundation plan

### M1.1 — Environment and repository

- Confirm canonical GitHub owner and repository.
- Install Flutter stable, Dart (bundled with Flutter), Python, Git, and a supported IDE.
- Record tool versions in the setup guide.
- Create the Flutter client and FastAPI backend skeleton.
- Add formatting, linting, and test commands.
- Add a mock AI provider and sample environment file.
- Do not add production secrets.

### M1.2 — API contract

Define and document:
- Health endpoint: `GET /health`
- Chat endpoint: `POST /api/v1/chat`
- Streaming chat endpoint: `POST /api/v1/chat/stream` (SSE response)
- Request IDs and structured error format
- Timeout and cancellation behavior
- Maximum request and response sizes
- Versioning and compatibility rules

### M1.3 — Tests and CI

- Flutter unit/widget tests for the chat screen and state.
- Backend tests for validation, mock-provider success, provider errors, timeout, cancellation, and rate limiting.
- CI runs format/lint/test checks on pull requests.
- Build at least one target in CI; add platform-specific CI only when runners and signing requirements are understood.
- No release or passing badge until the workflow has actually passed.

### M1.4 — Exit criteria

M1 is complete only when:
- A new contributor can follow the setup instructions.
- Flutter app launches on at least one development target.
- FastAPI health endpoint responds locally.
- Client can call the backend.
- Mock AI mode works without any paid key.
- Tests pass in CI.
- No secrets are committed.
- Architecture decisions and known limitations are documented.

## 10. M2 first usable assistant slice

After M1:
1. Build the conversation UI and accessible loading/error states.
2. Add the provider-neutral AI interface.
3. Integrate the selected provider behind the backend.
4. Enable streaming responses.
5. Add cancellation, timeouts, rate limits, and usage caps.
6. Keep conversation persistence disabled until data governance is approved.
7. Test one end-to-end flow using synthetic, non-sensitive prompts.

### M2 acceptance criteria

- A user can send a message and receive a streamed answer.
- Provider credentials never reach the client.
- The user can cancel a request.
- Provider unavailability and quota errors are presented clearly.
- Mock mode works when no provider key is configured.
- Tests cover success and expected failure paths.
- No claim of cross-platform support is made until each platform has a build and test record.

## 11. Cross-platform validation plan

| Platform | Required validation |
|---|---|
| Windows | Build, launch, resize/layout, keyboard, packaging, secure storage |
| Android | Build, lifecycle, network permissions, secure storage, screen sizes |
| iOS | Build on macOS/Xcode, lifecycle, secure storage, signing and permissions |
| macOS | Build, window behavior, keyboard, packaging, secure storage |
| Linux | Build on supported distro/toolchain, window behavior, packaging, secure storage |

A Flutter codebase is shared, but build toolchains and release requirements differ. iOS builds require Apple tooling and signing; app-store distribution may incur account fees. Do not promise zero-cost app-store publication.

## 12. Hosting decision deferred

No cloud host is selected. For now:
- Run the backend locally.
- Run PostgreSQL locally only when persistence is needed.
- Use local mock AI mode for routine development.
- Use a free AI API quota only for approved, non-sensitive experiments.
- Revisit hosting after measuring resource needs, latency, availability, security, and actual free-tier limits.

## 13. Open decisions

| Decision | Status |
|---|---|
| Flutter/Dart + Riverpod | Owner approved as proposed stack |
| FastAPI/Python | Owner approved as proposed stack |
| PostgreSQL | Owner approved as proposed stack |
| REST + SSE | Proposed; validate with streaming prototype |
| Cloud AI provider | Not final; Gemini free tier is first candidate for non-sensitive tests |
| Exact AI model | Not selected |
| Hosting | Deferred by owner |
| Authentication provider | Not selected |
| Persistent conversation storage | Deferred pending data policy |
| Voice | Later milestone unless PRD says otherwise |
| License | Not selected |

## 14. External prototype note

A separate implementation summary supplied by the project owner describes a Node.js/Express + Vite/React/TypeScript web prototype with a Gemini API route and governance views. At the time this document was prepared, the GitHub repository's `README.md` and planning documents were present, but `package.json` and `server.ts` were not found on the default branch. Therefore, that prototype's source code, dependencies, build, and runtime are **not verified as committed to this repository**.

Do not silently mix the Node/React prototype stack with the approved Flutter/FastAPI baseline. If the prototype source is available, review it as a separate proof of concept and decide whether to:
- retain it as a web prototype alongside the Flutter client,
- port useful UX/governance features to Flutter, or
- formally revise the approved architecture.

## 15. Official references checked

- Flutter supported platforms: https://docs.flutter.dev/reference/supported-platforms
- Flutter FAQ / open-source licensing: https://docs.flutter.dev/resources/faq
- Gemini API pricing and free-tier terms: https://ai.google.dev/gemini-api/docs/pricing
- OpenAI API pricing: https://developers.openai.com/api/docs/pricing
- OpenAI API usage tiers and rate limits: https://developers.openai.com/api/docs/guides/rate-limits
- Anthropic API pricing and free-tier FAQ: https://platform.claude.com/docs/en/about-claude/pricing

Re-check these references before selecting a model, enabling billing, or launching a public service because prices, limits, model IDs, and terms can change.
