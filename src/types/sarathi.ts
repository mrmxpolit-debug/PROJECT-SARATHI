export type WorkspaceView = 'companion' | 'parity' | 'gate0' | 'roadmap' | 'governance';

export type SarathiMode = 'companion' | 'operator' | 'research';
export type CompanionPersona = 'calm' | 'concise' | 'reflective';
export type OrbState = 'idle' | 'listening' | 'thinking' | 'error';

export type ParitySource =
  | 'Stonic AI'
  | 'Microsoft JARVIS'
  | 'Replika'
  | 'Operator / Computer Use'
  | 'SĀRATHI Integrated';

export type ParityPriority = 'Critical' | 'High' | 'Medium' | 'Later';

export type ParityStatus = 'Implemented' | 'Experimental' | 'Planned' | 'Blocked' | 'Verified';

export interface ParityMatrixEntry {
  id: string;
  source: ParitySource;
  referenceFeature: string;
  sarathiEquivalent: string;
  mode: 'Companion' | 'Operator' | 'Research' | 'Shared';
  platform: string;
  priority: ParityPriority;
  dependencies: string;
  securityRequirements: string;
  acceptanceCriteria: string;
  traceability: string;
  status: ParityStatus;
}

export interface MemoryNote {
  id: string;
  label: string;
  pinned: boolean;
  updatedAt: string;
}

export interface OperatorStep {
  stepTitle: string;
  capability: string;
  requiresApproval: boolean;
  verificationCheck: string;
}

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
  uncertainties?: string[];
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

export interface MilestoneItem {
  id: string;
  title: string;
  summary: string;
  tasks: string[];
  exitEvidence: string;
  status: 'Open' | 'Active Slice' | 'Planned';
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
  outcome: 'Confirmed' | 'Revoked' | 'Granted' | 'Cancelled' | 'Blocked';
  detail: string;
}

export interface HealthStatus {
  ok: boolean;
  service: string;
  slice: string;
  model: string;
  aiConfigured: boolean;
}
