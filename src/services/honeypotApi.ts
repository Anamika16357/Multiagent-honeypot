import type {
  AdaptiveDefenseState,
  AiAgentRecord,
  AttackerProfile,
  BackendConfig,
  BackendHealth,
  DashboardSnapshot,
  TelemetryEvent,
} from '@/types/honeypot';

export class BackendUnavailableError extends Error {
  readonly endpoint: string;
  readonly statusCode?: number;

  constructor(message: string, endpoint: string, statusCode?: number) {
    super(message);
    this.name = 'BackendUnavailableError';
    this.endpoint = endpoint;
    this.statusCode = statusCode;
  }
}

export const DEFAULT_BACKEND_CONFIG: BackendConfig = {
  apiBaseUrl: import.meta.env.VITE_HONEYPOT_API_URL || 'http://localhost:8000/api/v1/honeypot',
  wsUrl: import.meta.env.VITE_HONEYPOT_WS_URL || 'ws://localhost:8000/ws/live-attacks',
  sseUrl: import.meta.env.VITE_HONEYPOT_SSE_URL || 'http://localhost:8000/api/v1/honeypot/events/stream',
  streamTransport: 'websocket',
  pollIntervalMs: 15000,
};

function joinEndpoint(baseUrl: string, path: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    throw new BackendUnavailableError(
      err instanceof Error ? err.message : 'Network error reaching honeypot backend',
      url,
    );
  }

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    throw new BackendUnavailableError(`HTTP ${res.status} from ${url}`, url, res.status);
  }
  if (!contentType.includes('application/json')) {
    throw new BackendUnavailableError(
      `Expected JSON telemetry from ${url}, received ${contentType || 'non-JSON response'}`,
      url,
      res.status,
    );
  }

  return (await res.json()) as T;
}

export async function fetchBackendHealth(
  config: BackendConfig,
  signal?: AbortSignal,
): Promise<BackendHealth> {
  const url = joinEndpoint(config.apiBaseUrl, '/health');
  return fetchJson<BackendHealth>(url, signal);
}

export async function fetchDashboardSnapshot(
  config: BackendConfig,
  signal?: AbortSignal,
): Promise<DashboardSnapshot> {
  const url = joinEndpoint(config.apiBaseUrl, '/dashboard');
  return fetchJson<DashboardSnapshot>(url, signal);
}

export async function fetchLiveEvents(
  config: BackendConfig,
  signal?: AbortSignal,
): Promise<TelemetryEvent[]> {
  const url = joinEndpoint(config.apiBaseUrl, '/events');
  return fetchJson<TelemetryEvent[]>(url, signal);
}

export async function fetchAiAgents(
  config: BackendConfig,
  signal?: AbortSignal,
): Promise<AiAgentRecord[]> {
  const url = joinEndpoint(config.apiBaseUrl, '/agents');
  return fetchJson<AiAgentRecord[]>(url, signal);
}

export async function fetchAttackers(
  config: BackendConfig,
  signal?: AbortSignal,
): Promise<AttackerProfile[]> {
  const url = joinEndpoint(config.apiBaseUrl, '/attackers');
  return fetchJson<AttackerProfile[]>(url, signal);
}

export async function fetchAdaptiveDefense(
  config: BackendConfig,
  signal?: AbortSignal,
): Promise<AdaptiveDefenseState> {
  const url = joinEndpoint(config.apiBaseUrl, '/defense');
  return fetchJson<AdaptiveDefenseState>(url, signal);
}

export async function authorizeDefenseAction(
  config: BackendConfig,
  recommendationId: string,
  decision: 'authorize' | 'reject',
  operatorToken?: string,
): Promise<{ accepted: boolean; executedAt: string; message: string }> {
  const url = joinEndpoint(config.apiBaseUrl, `/defense/recommendations/${encodeURIComponent(recommendationId)}`);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(operatorToken ? { Authorization: `Bearer ${operatorToken}` } : {}),
      },
      body: JSON.stringify({ decision }),
    });
  } catch (err) {
    throw new BackendUnavailableError(
      err instanceof Error ? err.message : 'Backend authorization service unreachable',
      url,
    );
  }

  if (!res.ok) {
    throw new BackendUnavailableError(`Authorization rejected by backend (${res.status})`, url, res.status);
  }

  return (await res.json()) as { accepted: boolean; executedAt: string; message: string };
}

export interface StreamMetaUpdate {
  agents?: AiAgentRecord[];
  blockedIps?: string[];
  deception?: { hostname?: string; ssh_version?: string; last_action?: string; cooldown_remaining?: number };
}

export interface StreamHandlers {
  onEvent: (event: TelemetryEvent, meta?: StreamMetaUpdate) => void;
  onSnapshot?: (events: TelemetryEvent[], meta?: StreamMetaUpdate) => void;
  onAgentsUpdate?: (agents: AiAgentRecord[]) => void;
  onStatusChange: (status: 'connecting' | 'open' | 'disconnected' | 'error', detail?: string) => void;
}

export function connectTelemetryStream(
  config: BackendConfig,
  handlers: StreamHandlers,
): () => void {
  if (config.streamTransport === 'websocket' && config.wsUrl) {
    let closedByCaller = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let pingTimer: number | null = null;
    let attempt = 0;

    const clearTimers = () => {
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (pingTimer !== null) {
        window.clearInterval(pingTimer);
        pingTimer = null;
      }
    };

    const scheduleReconnect = (reason: string) => {
      if (closedByCaller) return;
      const delayMs = Math.min(10000, 1500 * Math.pow(1.6, Math.min(attempt, 4)));
      attempt += 1;
      handlers.onStatusChange(
        'disconnected',
        `${reason} · reconnecting in ${(delayMs / 1000).toFixed(1)}s`,
      );
      reconnectTimer = window.setTimeout(connect, delayMs);
    };

    const connect = () => {
      if (closedByCaller) return;
      clearTimers();
      handlers.onStatusChange('connecting', `Connecting WebSocket ${config.wsUrl}`);
      try {
        ws = new WebSocket(config.wsUrl);
      } catch {
        scheduleReconnect(`Invalid WebSocket endpoint ${config.wsUrl}`);
        return;
      }

      ws.onopen = () => {
        attempt = 0;
        handlers.onStatusChange('open', `WebSocket connected (${config.wsUrl})`);
        pingTimer = window.setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send('ping');
          }
        }, 25000);
      };

      ws.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(String(msg.data)) as
            | TelemetryEvent
            | {
                type: 'snapshot';
                events?: TelemetryEvent[];
                agents?: AiAgentRecord[];
                blockedIps?: string[];
                deception?: StreamMetaUpdate['deception'];
              }
            | {
                type: 'attack_event';
                event?: TelemetryEvent;
                agents?: AiAgentRecord[];
                blockedIps?: string[];
                deception?: StreamMetaUpdate['deception'];
              }
            | { type: 'pong' };

          if ('type' in parsed) {
            if (parsed.type === 'snapshot') {
              handlers.onSnapshot?.(parsed.events ?? [], {
                agents: parsed.agents,
                blockedIps: parsed.blockedIps,
                deception: parsed.deception,
              });
            } else if (parsed.type === 'attack_event') {
              const meta: StreamMetaUpdate = {
                agents: parsed.agents,
                blockedIps: parsed.blockedIps,
                deception: parsed.deception,
              };
              if (parsed.event && parsed.event.id) {
                handlers.onEvent(parsed.event, meta);
              }
              if (parsed.agents) {
                handlers.onAgentsUpdate?.(parsed.agents);
              }
            }
            return;
          }

          if (parsed && parsed.id && parsed.sourceIp) {
            handlers.onEvent(parsed);
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onerror = () => {
        handlers.onStatusChange('error', `WebSocket error on ${config.wsUrl}`);
      };

      ws.onclose = () => {
        if (pingTimer !== null) {
          window.clearInterval(pingTimer);
          pingTimer = null;
        }
        scheduleReconnect(`WebSocket closed (${config.wsUrl})`);
      };
    };

    connect();
    return () => {
      closedByCaller = true;
      clearTimers();
      if (ws) {
        ws.close();
      }
    };
  }

  const sseEndpoint = config.sseUrl || joinEndpoint(config.apiBaseUrl, '/events/stream');
  handlers.onStatusChange('connecting', `Connecting SSE ${sseEndpoint}`);
  const es = new EventSource(sseEndpoint);
  es.onopen = () => handlers.onStatusChange('open', `SSE connected (${sseEndpoint})`);
  es.onmessage = (msg) => {
    try {
      const parsed = JSON.parse(String(msg.data)) as TelemetryEvent;
      if (parsed && parsed.id && parsed.sourceIp) {
        handlers.onEvent(parsed);
      }
    } catch {
      // Ignore malformed SSE payload
    }
  };
  es.onerror = () => {
    handlers.onStatusChange('disconnected', `No active SSE backend stream at ${sseEndpoint}`);
    es.close();
  };

  return () => es.close();
}

export const BACKEND_CONTRACT_ENDPOINTS = [
  { method: 'GET', path: '/api/v1/honeypot/health', purpose: 'System health, active decoy nodes & queue depth' },
  { method: 'GET', path: '/api/v1/honeypot/dashboard', purpose: 'Aggregated AnalyticsBento series, treemap & radar datasets' },
  { method: 'GET | SSE', path: '/api/v1/honeypot/events/stream', purpose: 'Live SSH/Telnet event stream via EventSource or WebSocket' },
  { method: 'GET', path: '/api/v1/honeypot/agents', purpose: 'Statuses, throughput & confidence for the 6 AI defense agents' },
  { method: 'GET', path: '/api/v1/honeypot/attackers', purpose: 'Attacker IP profiles, risk scores & command timelines' },
  { method: 'POST', path: '/api/v1/honeypot/defense/recommendations/:id', purpose: 'Operator-authorized execution of AI defense recommendations' },
];
