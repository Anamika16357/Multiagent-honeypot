import type { AnalyticsBentoProps } from '@/components/ui/analytics-bento';

export type DashboardNavId =
  | 'overview'
  | 'monitoring'
  | 'intelligence'
  | 'sessions'
  | 'commands'
  | 'agents'
  | 'defense'
  | 'reports'
  | 'settings';

export const DASHBOARD_SECTION_LABELS: Record<DashboardNavId, string> = {
  overview: 'Overview',
  monitoring: 'Live Monitoring',
  intelligence: 'Attack Intelligence',
  sessions: 'Attacker Sessions',
  commands: 'Command Analysis',
  agents: 'AI Agents',
  defense: 'Adaptive Defense',
  reports: 'Threat Reports',
  settings: 'Settings',
};

export type DataSourceMode = 'live' | 'preview';
export type StreamProtocol = 'SSH' | 'TELNET';
export type EventSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type AgentStatus = 'Running' | 'Idle' | 'Processing' | 'Error' | 'Offline';
export type DetectionStatus = 'Captured' | 'Contained' | 'Flagged' | 'Blocked';
export type TransportProtocol = 'websocket' | 'sse';

export type BackendConnectionState = 'checking' | 'connected' | 'disconnected' | 'error';

export interface BackendConfig {
  apiBaseUrl: string;
  wsUrl: string;
  sseUrl: string;
  streamTransport: TransportProtocol;
  pollIntervalMs: number;
}

export interface BackendHealth {
  ok: boolean;
  service: string;
  version: string;
  activeNodes: number;
  ingestionQueueDepth: number;
  lastHeartbeat: string;
  latencyMs?: number;
}

export interface MitreTechniqueTag {
  id: string;
  name: string;
  tactic: string;
}

export interface AgentTraceStep {
  agentId: string;
  agentName: string;
  summary: string;
  metrics?: Record<string, unknown>;
  timestamp?: string;
  latencyMs?: number;
}

export interface TelemetryEvent {
  id: string;
  timestamp: string;
  rawTimestamp?: string;
  sourceIp: string;
  protocol: StreamProtocol;
  port: number;
  command: string;
  classification: string;
  severity: EventSeverity;
  detectionStatus: DetectionStatus;
  nodeId: string;
  sessionId: string;
  geo?: string;
  mlProbability?: number;
  riskScore?: number;
  mitreTechniques?: MitreTechniqueTag[];
  mitreTactics?: string[];
  deceptionAction?: string;
  deceptionExecuted?: boolean;
  blocked?: boolean;
  containmentAction?: string;
  sessionDuration?: number;
  commandFrequency?: number;
  uniqueCommands?: number;
  failedLogins?: number;
  agentTrace?: AgentTraceStep[];
}

export interface AgentFinding {
  id: string;
  timestamp: string;
  summary: string;
  targetIp?: string;
  metricTag?: string;
}

export interface AiAgentRecord {
  id: string;
  name: string;
  role: string;
  status: AgentStatus;
  lastExecution: string | null;
  eventsProcessed: number;
  latestAnalysis: string;
  confidenceScore?: number;
  modelName?: string;
  latencyMs?: number;
  findings: AgentFinding[];
}

export interface AttackerCommandStep {
  id: string;
  timestamp: string;
  offsetLabel: string;
  protocol: StreamProtocol;
  command: string;
  classification: string;
  decoyResponse: string;
  severity: EventSeverity;
}

export interface AttackerProfile {
  id: string;
  sourceIp: string;
  asnLabel: string;
  geo: string;
  firstDetected: string;
  lastActivity: string;
  sessionsCount: number;
  commandsExecuted: number;
  classification: string;
  riskScore: number;
  behaviourAnalysis: string;
  protocols: StreamProtocol[];
  timeline: AttackerCommandStep[];
}

export interface HoneypotConfigItem {
  id: string;
  nodeName: string;
  protocol: StreamProtocol;
  personaBanner: string;
  tarpitDelayMs: number;
  isolationPolicy: string;
  status: 'Active' | 'Read-Only' | 'Degraded';
}

export interface DefenseRecommendation {
  id: string;
  createdAt: string;
  targetScope: string;
  detectedBehaviour: string;
  proposedAction: string;
  rationale: string;
  impactLevel: 'Low' | 'Medium' | 'High';
  requiresAuthorization: true;
  status: 'Pending Authorization' | 'Authorized' | 'Rejected';
  authorizedBy?: string;
}

export interface ExecutedResponseEvent {
  id: string;
  executedAt: string;
  action: string;
  targetScope: string;
  authorizedBy: string;
  triggerSource: 'Backend Policy' | 'Operator Approved';
  responseStatus: 'Executed' | 'Rolled Back' | 'Active';
}

export interface AdaptiveDefenseState {
  configs: HoneypotConfigItem[];
  detectedBehaviourSummary: string;
  recommendations: DefenseRecommendation[];
  executedResponses: ExecutedResponseEvent[];
}

export interface DashboardSnapshot {
  bento: Omit<AnalyticsBentoProps, 'colors' | 'fontFamily' | 'monoFamily' | 'credit' | 'className' | 'style'>;
  summaryHighlights: {
    activeSshSessions: number;
    activeTelnetSessions: number;
    blockedSources: number;
    meanDeceptionDwell: string;
  };
  events: TelemetryEvent[];
  agents: AiAgentRecord[];
  attackers: AttackerProfile[];
  defense: AdaptiveDefenseState;
  fetchedAt: string;
}
