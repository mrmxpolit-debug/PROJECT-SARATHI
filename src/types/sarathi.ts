export type WorkspaceView =
  | 'companion'
  | 'integrations'
  | 'capabilities'
  | 'gate0'
  | 'roadmap'
  | 'governance';
export type AccentTheme = 'indigo' | 'emerald' | 'ocean' | 'violet' | 'rose' | 'amber';

export type SarathiMode = 'companion' | 'operator' | 'research';
export type CompanionPersona = 'calm' | 'concise' | 'reflective';
export type SpeechLang = 'en-IN' | 'hi-IN' | 'en-US';
export type OrbState = 'idle' | 'listening' | 'thinking' | 'responding' | 'error';

export type CapabilityCategory =
  | 'Companion and conversation'
  | 'Personality and personalisation'
  | 'Voice and audio'
  | 'Visual presence'
  | 'Session and long-term memory'
  | 'Intelligence and orchestration'
  | 'Specialist capabilities'
  | 'Operator and computer interaction'
  | 'Automation and workflows'
  | 'Research and knowledge'
  | 'Files and documents'
  | 'Personal dashboard'
  | 'Cross-platform continuity'
  | 'Security and privacy'
  | 'Integrations and extensibility'
  | 'Accessibility and reliability';

export type CapabilityPriority = 'Critical' | 'High' | 'Medium' | 'Later';

export type CapabilityStatus = 'Implemented' | 'Experimental' | 'Planned' | 'Blocked' | 'Verified';

export interface CapabilityEntry {
  id: string;
  title: string;
  description: string;
  category: CapabilityCategory;
  mode: 'Companion' | 'Operator' | 'Research' | 'Shared';
  platforms: string[];
  priority: CapabilityPriority;
  dependencies: string;
  securityRequirements: string;
  acceptanceCriteria: string;
  implementationStatus: CapabilityStatus;
  evidence: string;
  notes: string;
}

export type MemoryCategory = 'Preference' | 'Project' | 'Routine' | 'Context';

export interface MemoryNote {
  id: string;
  label: string;
  category: MemoryCategory;
  source: string;
  pinned: boolean;
  updatedAt: string;
}

export interface OperatorStep {
  stepTitle: string;
  capability: string;
  dependsOn?: string;
  requiredPermission?: string;
  riskLevel?: 'Low' | 'Medium' | 'High';
  requiresApproval: boolean;
  verificationCheck: string;
  simulatedState?: string;
}

export type OperatorStepRunState = 'pending' | 'approved' | 'skipped' | 'aborted';

export interface ResearchFinding {
  claim: string;
  evidenceBasis: string;
  confidence: string;
}

export interface StructuredAssistantPayload {
  summary?: string;
  steps?: OperatorStep[];
  takeoverRequired?: string;
  simulatedWarning?: string;
  findings?: ResearchFinding[];
  contradictions?: string[];
  uncertainties?: string[];
  sourceAssessment?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  model?: string;
  mode?: SarathiMode;
  structured?: StructuredAssistantPayload;
}

export interface ActionProposalClient {
  proposalId: string;
  actionType: 'export-session-brief' | 'clear-session-context' | 'operator-plan-step';
  target: string;
  summary: string;
  parameters: Record<string, string | number | boolean>;
  parameterDigest: string;
  status: 'awaiting_approval' | 'confirmed' | 'cancelled';
}

export interface ModeCapabilityRow {
  capability: string;
  companion: string;
  operator: string;
  research: string;
}

export interface NfrAttribute {
  attribute: string;
  principle: string;
}

export interface GlossaryTerm {
  term: string;
  meaning: string;
}

export interface RepoDoc {
  id: string;
  title: string;
  path: string;
  content: string;
}

export interface GateRequirement {
  id: string;
  requirement: string;
  evidenceNeeded: string;
  recordedStatus: string;
}

export interface FounderDecisionRecord {
  id: string;
  topic: string;
  options: string;
  recordedDisposition: string;
  owner: string;
  status: 'Open Decision' | 'Proposed Approved' | 'Approved' | 'Approved for R1' | 'Prototype Boundary';
}

export interface MilestoneItem {
  id: string;
  title: string;
  summary: string;
  tasks: string[];
  exitEvidence: string;
  status: 'Closed' | 'Open' | 'Active Slice' | 'Planned';
}

export interface PlatformReadinessEntry {
  platform: string;
  prototypeState: string;
  canonicalState: string;
  verificationEvidence: string;
  blockerOrNextStep: string;
}

export interface SecurityRule {
  id: string;
  title: string;
  description: string;
}

export interface PermissionScope {
  id: string;
  label: string;
  description: string;
  granted: boolean;
  requiresConfirmation: boolean;
}

export interface AuditEntry {
  id: string;
  action: string;
  timestamp: string;
  outcome: 'Confirmed' | 'Revoked' | 'Granted' | 'Cancelled' | 'Blocked' | 'Logged';
  detail: string;
  source?: 'server' | 'client';
}

export interface HealthStatus {
  ok: boolean;
  service: string;
  slice: string;
  model: string;
  provider?: string;
  aiConfigured: boolean;
  activeProviders?: string[];
  sessionAuthRequired?: boolean;
}
