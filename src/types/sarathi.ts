export type WorkspaceView = 'companion' | 'gate0' | 'roadmap' | 'governance';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  model?: string;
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
  outcome: 'Confirmed' | 'Revoked' | 'Granted';
  detail: string;
}

export interface HealthStatus {
  ok: boolean;
  service: string;
  slice: string;
  model: string;
  aiConfigured: boolean;
}
