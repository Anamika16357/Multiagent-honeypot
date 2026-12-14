import type {
  AiAgentRecord,
  DashboardSnapshot,
  TelemetryEvent,
} from '@/types/honeypot';

export const EMPTY_AGENTS: AiAgentRecord[] = [
  {
    id: 'agent-log-analysis',
    name: 'Log Analysis Agent',
    role: 'Parses Cowrie JSON telemetry and tracks session duration, command frequency, unique commands, and failed logins.',
    status: 'Idle',
    lastExecution: null,
    eventsProcessed: 0,
    latestAnalysis: 'Waiting for live Cowrie attacks...',
    modelName: 'cowrie-json-parser-v2',
    latencyMs: 0,
    findings: [],
  },
  {
    id: 'agent-threat-detection',
    name: 'Threat Detection Agent',
    role: 'Trains TF-IDF + RandomForestClassifier(100, max_depth=10) on SSH/Telnet commands to output threat class and ML probability.',
    status: 'Idle',
    lastExecution: null,
    eventsProcessed: 0,
    latestAnalysis: 'Waiting for live Cowrie attacks...',
    modelName: 'TfidfVectorizer + RandomForestClassifier',
    latencyMs: 0,
    findings: [],
  },
  {
    id: 'agent-command-classification',
    name: 'Command Classification Agent',
    role: 'Maps observed commands and login attacks to MITRE ATT&CK technique IDs (T1082, T1552, T1548, T1105, T1110) and tactics.',
    status: 'Idle',
    lastExecution: null,
    eventsProcessed: 0,
    latestAnalysis: 'Waiting for live Cowrie attacks...',
    modelName: 'mitre-attack-mapper',
    latencyMs: 0,
    findings: [],
  },
  {
    id: 'agent-risk-assessment',
    name: 'Risk Assessment Agent',
    role: 'Computes 0-100 risk_score and discrete severity (Low, Medium, High, Critical) across ML, MITRE, and session features.',
    status: 'Idle',
    lastExecution: null,
    eventsProcessed: 0,
    latestAnalysis: 'Waiting for live Cowrie attacks...',
    modelName: 'composite-risk-scorer',
    latencyMs: 0,
    findings: [],
  },
  {
    id: 'agent-adaptive-response',
    name: 'Adaptive Response Agent',
    role: 'Runs NumPy Q-Learning RL Q-table to rotate Cowrie hostname and SSH version on High/Critical threats (20s cooldown).',
    status: 'Idle',
    lastExecution: null,
    eventsProcessed: 0,
    latestAnalysis: 'Waiting for live Cowrie attacks...',
    modelName: 'numpy-q-learning-4x4',
    latencyMs: 0,
    findings: [],
  },
  {
    id: 'agent-behaviour-analysis',
    name: 'Attacker Behaviour Analysis Agent',
    role: 'Tracks blocked attacker IPs and enforces automated containment when ml_probability >= 0.90 or risk_score >= 85.',
    status: 'Idle',
    lastExecution: null,
    eventsProcessed: 0,
    latestAnalysis: 'Waiting for live Cowrie attacks...',
    modelName: 'containment-enforcer',
    latencyMs: 0,
    findings: [],
  },
];

export function resolveEventMonthIndex(event: TelemetryEvent): number {
  const candidate = event.rawTimestamp || event.timestamp;
  if (candidate) {
    const parsed = new Date(candidate);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.getMonth();
    }
  }
  return new Date().getMonth();
}

export function buildBentoFromEvents(
  events: TelemetryEvent[],
  blockedCount = 0,
): DashboardSnapshot['bento'] {
  const total = events.length;
  const sshCount = events.filter((e) => e.protocol === 'SSH').length;
  const telnetCount = events.filter((e) => e.protocol === 'TELNET').length;
  const uniqueIps = new Set(events.map((e) => e.sourceIp)).size;
  const blockedTotal =
    blockedCount || new Set(events.filter((e) => e.blocked).map((e) => e.sourceIp)).size;

  const series = events
    .slice(0, 24)
    .reverse()
    .map((ev, idx) => ({
      label: `Evt ${idx + 1}`,
      value: typeof ev.riskScore === 'number' ? ev.riskScore : 0,
    }));

  const hourlySsh = Array.from({ length: 25 }, () => 0);
  const hourlyTelnet = Array.from({ length: 25 }, () => 0);
  events.slice(0, 25).forEach((ev, idx) => {
    const bucket = idx % 25;
    if (ev.protocol === 'TELNET') {
      hourlyTelnet[bucket] += 1;
    } else {
      hourlySsh[bucket] += 1;
    }
  });

  const radarValues = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  events.forEach((ev) => {
    const monthIdx = resolveEventMonthIndex(ev);
    if (monthIdx >= 0 && monthIdx < 12) {
      radarValues[monthIdx] += 1;
    }
  });

  const counts = {
    brute: 0,
    recon: 0,
    priv: 0,
    cred: 0,
    malware: 0,
    other: 0,
  };

  for (const ev of events) {
    const cls = ev.classification.toLowerCase();
    if (cls.includes('brute')) counts.brute += 1;
    else if (cls.includes('recon')) counts.recon += 1;
    else if (cls.includes('privilege') || cls.includes('injection') || cls.includes('execution'))
      counts.priv += 1;
    else if (cls.includes('credential')) counts.cred += 1;
    else if (cls.includes('malware') || cls.includes('dropper')) counts.malware += 1;
    else counts.other += 1;
  }

  return {
    currency: '',
    revenue: {
      label: 'Attack Activity',
      value: total,
      delta: total > 0 ? `${blockedTotal} blocked` : '0 blocked',
      note: total > 0 ? 'Live Cowrie · LangGraph 6-agent pipeline' : 'Waiting for live Cowrie attacks...',
      caption: 'Observed session risk sequence',
      metricLabel: 'Risk score',
      series,
    },
    sessions: {
      label: 'Honeypot Sessions',
      value: sshCount + telnetCount,
      delta: `${uniqueIps} IPs`,
      note: total > 0 ? 'Live SSH & Telnet distribution' : 'Waiting for live Cowrie attacks...',
      desktop: [hourlySsh],
      mobile: [hourlyTelnet],
      labels: {
        desktop: 'SSH',
        mobile: 'Telnet',
        prior: 'History',
        current: 'live',
      },
    },
    categories: {
      title: 'Attack Distribution',
      groups: [
        { id: 'recon', name: 'Recon', color: '#7CFF5B', ink: 'dark' },
        { id: 'brute', name: 'Brute & Cred', color: '#8B3DFF', ink: 'light' },
        { id: 'cmd', name: 'Priv & Cmd', color: '#FFB800', ink: 'dark' },
        { id: 'malware', name: 'Malware', color: '#FF5A1F', ink: 'dark' },
        {
          id: 'other',
          name: 'Noise / Other',
          color: 'color-mix(in oklab, var(--color-muted-foreground) 45%, var(--color-muted))',
        },
      ],
      periods: [
        { label: 'Weekly', total, delta: total > 0 ? 'Live' : '0', compare: `${uniqueIps} unique IPs` },
        { label: 'Monthly', total, delta: total > 0 ? 'Live' : '0', compare: 'Cowrie real log window' },
        { label: 'Yearly', total, delta: total > 0 ? 'Live' : '0', compare: 'Cumulative session store' },
      ],
      items: [
        { name: 'Brute Force', group: 'brute', values: [counts.brute, counts.brute, counts.brute] },
        { name: 'Reconnaissance', group: 'recon', values: [counts.recon, counts.recon, counts.recon] },
        { name: 'Command Injection', group: 'cmd', values: [counts.priv, counts.priv, counts.priv] },
        { name: 'Credential Attacks', group: 'brute', values: [counts.cred, counts.cred, counts.cred] },
        { name: 'Malware Activity', group: 'malware', values: [counts.malware, counts.malware, counts.malware] },
        { name: 'Other Threats', group: 'other', values: [counts.other, counts.other, counts.other] },
      ],
      table: {
        columns: ['Protocol', 'Observed', 'Blocked IPs', 'Agents'],
        rows:
          total > 0
            ? [
                { label: 'SSH (Port 2222)', values: [String(sshCount), String(blockedTotal), '6 Active'] },
                { label: 'Telnet (Port 2323)', values: [String(telnetCount), '0', '6 Active'] },
              ]
            : [],
      },
    },
    seasonality: {
      title: 'Attack Pattern Analysis',
      metricLabel: 'Events',
      axis: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      years: [
        {
          label: String(new Date().getFullYear()),
          values: radarValues,
          stats: [
            { label: 'Total observed', value: total, delta: total > 0 ? 'Live' : '0', note: 'Cowrie stream' },
            { label: 'Blocked IPs', value: blockedTotal, delta: blockedTotal > 0 ? 'Active' : '0', note: 'Auto-containment' },
          ],
          rows: [
            { label: 'SSH Activity', value: String(sshCount) },
            { label: 'Telnet Activity', value: String(telnetCount) },
            { label: 'Unique Sources', value: String(uniqueIps) },
          ],
        },
      ],
    },
  };
}

export const EMPTY_LIVE_BENTO: DashboardSnapshot['bento'] = buildBentoFromEvents([], 0);

export const EMPTY_LIVE_SNAPSHOT: DashboardSnapshot = {
  fetchedAt: '',
  summaryHighlights: {
    activeSshSessions: 0,
    activeTelnetSessions: 0,
    blockedSources: 0,
    meanDeceptionDwell: '0.0s',
  },
  bento: EMPTY_LIVE_BENTO,
  events: [],
  agents: EMPTY_AGENTS,
  attackers: [],
  defense: {
    configs: [],
    detectedBehaviourSummary: 'Waiting for live Cowrie attacks...',
    recommendations: [],
    executedResponses: [],
  },
};
