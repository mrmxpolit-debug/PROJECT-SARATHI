import type { GateRequirement, MilestoneItem, PermissionScope, SecurityRule } from '../types/sarathi';

export const GATE_ZERO_ITEMS: GateRequirement[] = [
  {
    id: 'START-001',
    requirement: 'Confirm Product Charter v1.0 is the controlling product baseline',
    evidenceNeeded: 'Approved SAR-DOC-001 document',
    recordedStatus: 'Reported approved; verify current copy',
  },
  {
    id: 'START-002',
    requirement: 'Review PRD v1.0 and candidate v1.1 together',
    evidenceNeeded: 'Both complete documents and a change/reconciliation log',
    recordedStatus: 'Required',
  },
  {
    id: 'START-003',
    requirement: 'Validate requirement traceability to the Product Charter',
    evidenceNeeded: 'Requirement-to-charter mapping',
    recordedStatus: 'Required',
  },
  {
    id: 'START-004',
    requirement: 'Approve one authoritative PRD version',
    evidenceNeeded: 'Explicit approval record for SAR-DOC-002',
    recordedStatus: 'Pending in audit',
  },
  {
    id: 'START-005',
    requirement: 'Identify and close the Phase 0 blocker',
    evidenceNeeded: 'Current Phase 0 checklist with owner and evidence',
    recordedStatus: 'Blocked; exact item unknown',
  },
  {
    id: 'START-006',
    requirement: 'Record unresolved questions and decisions',
    evidenceNeeded: 'Decision log with owner, date, decision, and impact',
    recordedStatus: 'Proposed',
  },
  {
    id: 'START-007',
    requirement: 'Define a first implementation milestone',
    evidenceNeeded: 'Small, testable first-slice scope with acceptance criteria',
    recordedStatus: 'Required',
  },
];

export const MILESTONES: MilestoneItem[] = [
  {
    id: 'M0',
    title: 'Baseline Closure',
    summary: 'Resolve Phase 0 blockers, reconcile PRD v1.0 and v1.1, and approve SAR-DOC-002.',
    tasks: [
      'Identify and resolve outstanding Phase 0 checklist items.',
      'Trace 198 functional requirements back to Product Charter v1.0.',
      'Validate candidate PRD v1.1 and reconcile with PRD v1.0.',
      'Reconcile SAR-ARCH-001 (Flutter + FastAPI) with the AI Studio web prototype.',
    ],
    exitEvidence: 'Approved PRD, traceability mapping, resolved Phase 0 checklist, signed SAR-ARCH-001.',
    status: 'Open',
  },
  {
    id: 'M1',
    title: 'Technical Foundation (M1.1 – M1.4)',
    summary: 'Set up Flutter + Dart + Python FastAPI monorepo, contracts, mock adapter, and CI.',
    tasks: [
      'M1.1: Install Flutter, Dart, Python, and Git; establish monorepo.',
      'M1.2: Build FastAPI health endpoint, REST + SSE contracts, and mock AI adapter.',
      'M1.3: Build Flutter responsive shell, Riverpod state, navigation, and chat screen.',
      'M1.4: Add automated tests and GitHub Actions CI workflows.',
    ],
    exitEvidence: 'Clean monorepo, CI checks, API contracts, and verified Flutter + FastAPI skeleton.',
    status: 'Planned',
  },
  {
    id: 'M2',
    title: 'First Working Assistant Slice',
    summary: 'Connect approved cloud AI provider with streaming chat; prototyped here in Web.',
    tasks: [
      'Implement assistant conversation interface (prototyped in AI Studio Web).',
      'Connect safely to Cloud AI provider through backend endpoint (REST + SSE).',
      'Handle loading, timeout, rate-limit, and provider error states.',
      'Enforce synthetic-test-data-only policy on free-tier Gemini.',
    ],
    exitEvidence: 'Demonstrable working slice with error-state handling and verified tests.',
    status: 'Active Slice',
  },
  {
    id: 'M3',
    title: 'Platform Capability Layer',
    summary: 'Add permission-gated integrations and device/workspace actions with auditability.',
    tasks: [
      'Add supported workspace integrations.',
      'Gate actions behind explicit user permissions.',
      'Require user confirmation for consequential actions.',
      'Maintain session audit behavior.',
    ],
    exitEvidence: 'Tested, permission-gated capabilities with confirmation and audit records.',
    status: 'Planned',
  },
  {
    id: 'M4',
    title: 'Cross-Platform Validation',
    summary: 'Independent Flutter builds and test verification across all five target OS families.',
    tasks: [
      'Produce platform-specific builds for Windows, Android, iOS, macOS, and Linux.',
      'Verify each target independently with test evidence.',
      'Document platform constraints and release artifacts.',
    ],
    exitEvidence: 'Build and test evidence for every platform claimed as supported.',
    status: 'Planned',
  },
];

export const TARGET_PLATFORMS: Array<{ name: string; status: string; notes: string }> = [
  {
    name: 'AI Studio Web Prototype',
    status: 'Active Prototype',
    notes: 'Separate React + Express prototype running M2 slice in browser',
  },
  { name: 'Windows (Flutter)', status: 'Target · Not Built', notes: 'Planned desktop target in SAR-ARCH-001' },
  { name: 'Android (Flutter)', status: 'Target · Not Built', notes: 'Planned mobile target in SAR-ARCH-001' },
  { name: 'iOS (Flutter)', status: 'Target · Not Built', notes: 'Planned mobile target in SAR-ARCH-001' },
  { name: 'macOS (Flutter)', status: 'Target · Not Built', notes: 'Planned desktop target in SAR-ARCH-001' },
  { name: 'Linux (Flutter)', status: 'Target · Not Built', notes: 'Planned desktop target in SAR-ARCH-001' },
];

export const ARCHITECTURE_DECISIONS: Array<{ area: string; currentRecord: string; openQuestions: string }> = [
  {
    area: 'Frontend & State',
    currentRecord: 'Proposed Approved (SAR-ARCH-001): Flutter + Dart with Riverpod',
    openQuestions: 'Reconcile separate AI Studio React web prototype before M1.3 begins',
  },
  {
    area: 'Backend & API',
    currentRecord: 'Proposed Approved (SAR-ARCH-001): Python + FastAPI (REST + SSE)',
    openQuestions: 'Finalize OpenAPI schema and mock AI adapter contract in M1.2',
  },
  {
    area: 'Database & Cache',
    currentRecord: 'Proposed Approved: PostgreSQL; Cache not needed initially',
    openQuestions: 'Schema, encryption at rest, and retention TTL (ephemeral in M2 prototype)',
  },
  {
    area: 'Cloud AI Provider',
    currentRecord: 'Gemini (first free-tier candidate, not final approval)',
    openQuestions: 'Synthetic test data only on free tier; paid billing requires explicit approval',
  },
  {
    area: 'Hosting & Voice',
    currentRecord: 'Hosting deferred; Voice deferred past M2 text slice',
    openQuestions: 'Cloud hosting environment and speech services for later milestones',
  },
];

export const SECURITY_RULES: SecurityRule[] = [
  {
    id: 'SEC-001',
    title: 'Zero Committed Secrets',
    description: 'Secrets and API keys must never be committed to source control or sent to browser bundles.',
  },
  {
    id: 'SEC-002',
    title: 'Secured Transport',
    description: 'All client-to-server and server-to-provider network requests must use secured transport.',
  },
  {
    id: 'SEC-003',
    title: 'Least-Privilege Access',
    description: 'Access to personal data and integrations must be limited strictly to the minimum required.',
  },
  {
    id: 'SEC-004',
    title: 'Revocable Permissions',
    description: 'Users must be able to inspect and revoke granted companion permissions at any time.',
  },
  {
    id: 'SEC-005',
    title: 'Explicit Confirmation',
    description: 'Consequential device or workspace actions must require clear, explicit user confirmation.',
  },
  {
    id: 'SEC-006',
    title: 'Defined Retention',
    description: 'Conversation retention period, storage purpose, and deletion behavior must be explicit before persistence.',
  },
  {
    id: 'SEC-007',
    title: 'Sanitized Logs',
    description: 'Server and client logs must avoid exposing credentials, private prompts, or personal data.',
  },
  {
    id: 'SEC-008',
    title: 'Server-Enforced Checks',
    description: 'Authorization and confirmation checks must be enforced by trusted backend services, not client UI alone.',
  },
  {
    id: 'SEC-009',
    title: 'Safe Error Boundaries',
    description: 'User-visible errors must never leak stack traces, keys, or sensitive internal configuration.',
  },
  {
    id: 'SEC-010',
    title: 'Threat Review Gate',
    description: 'Threat modeling and privacy review must complete before enabling sensitive workspace or OS integrations.',
  },
];

export const DEFAULT_PERMISSION_SCOPES: PermissionScope[] = [
  {
    id: 'repo-docs-read',
    label: 'Repository Planning Context',
    description: 'Allow Sārathi to reference the repository audit, roadmap, and Gate 0 baseline during conversation.',
    granted: true,
    requiresConfirmation: false,
  },
  {
    id: 'session-export',
    label: 'Session Brief Export',
    description: 'Allow exporting an ephemeral session transcript as a Markdown brief after explicit confirmation.',
    granted: true,
    requiresConfirmation: true,
  },
  {
    id: 'workspace-actions',
    label: 'External Workspace & Device Actions',
    description: 'Disabled in M2 first slice until M3 threat modeling and platform permissions are approved.',
    granted: false,
    requiresConfirmation: true,
  },
];
