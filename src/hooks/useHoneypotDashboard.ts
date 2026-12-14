import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildBentoFromEvents,
  EMPTY_AGENTS,
} from '@/data/liveTelemetryState';
import {
  authorizeDefenseAction,
  BackendUnavailableError,
  connectTelemetryStream,
  DEFAULT_BACKEND_CONFIG,
  fetchAdaptiveDefense,
  fetchAiAgents,
  fetchAttackers,
  fetchBackendHealth,
  fetchDashboardSnapshot,
} from '@/services/honeypotApi';
import type {
  AdaptiveDefenseState,
  AiAgentRecord,
  AttackerProfile,
  BackendConfig,
  BackendConnectionState,
  BackendHealth,
  DashboardSnapshot,
  TelemetryEvent,
} from '@/types/honeypot';

const STORAGE_KEY = 'spectre.matrix.backendConfig.v2';

function loadSavedConfig(): BackendConfig {
  if (typeof window === 'undefined') return DEFAULT_BACKEND_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BACKEND_CONFIG;
    return { ...DEFAULT_BACKEND_CONFIG, ...(JSON.parse(raw) as Partial<BackendConfig>) };
  } catch {
    return DEFAULT_BACKEND_CONFIG;
  }
}

export function useHoneypotDashboard() {
  const [config, setConfigState] = useState<BackendConfig>(loadSavedConfig);
  const [connectionState, setConnectionState] = useState<BackendConnectionState>('checking');
  const [connectionMessage, setConnectionMessage] = useState<string>('Checking honeypot API health…');
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authNotice, setAuthNotice] = useState<{ kind: 'error' | 'info'; message: string } | null>(null);

  // Live telemetry state (initialized strictly empty; populated only from ws://localhost:8000/ws/live-attacks)
  const [streamStatus, setStreamStatus] = useState<'connecting' | 'open' | 'disconnected' | 'error'>('disconnected');
  const [streamDetail, setStreamDetail] = useState<string>('Waiting for ws://localhost:8000/ws/live-attacks...');
  const [streamPaused, setStreamPaused] = useState<boolean>(false);
  const [liveEvents, setLiveEvents] = useState<TelemetryEvent[]>([]);
  const [bufferedEvents, setBufferedEvents] = useState<TelemetryEvent[]>([]);
  const [agents, setAgents] = useState<AiAgentRecord[]>(EMPTY_AGENTS);
  const [blockedIps, setBlockedIps] = useState<string[]>([]);
  const [attackers, setAttackers] = useState<AttackerProfile[]>([]);
  const [defense, setDefense] = useState<AdaptiveDefenseState>({
    configs: [],
    detectedBehaviourSummary: 'Waiting for live Cowrie attacks...',
    recommendations: [],
    executedResponses: [],
  });
  const [fetchedAt, setFetchedAt] = useState<string>('');

  const updateConfig = useCallback((next: BackendConfig) => {
    setConfigState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const runProbe = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const [h, snap] = await Promise.all([
          fetchBackendHealth(config, signal),
          fetchDashboardSnapshot(config, signal),
        ]);
        setHealth(h);
        setLiveEvents(snap.events ?? []);
        setAgents(snap.agents?.length ? snap.agents : EMPTY_AGENTS);
        setAttackers(snap.attackers ?? []);
        setDefense(
          snap.defense ?? {
            configs: [],
            detectedBehaviourSummary: 'Waiting for live Cowrie attacks...',
            recommendations: [],
            executedResponses: [],
          },
        );
        setFetchedAt(snap.fetchedAt || '');
        setConnectionState('connected');
        setConnectionMessage(`Connected to ${h.service} (${h.activeNodes} decoy nodes)`);
      } catch (err) {
        if (signal?.aborted) return;
        const reason =
          err instanceof BackendUnavailableError
            ? err.message
            : 'Honeypot backend service is unavailable.';
        setHealth(null);
        setLiveEvents([]);
        setAgents(EMPTY_AGENTS);
        setBlockedIps([]);
        setAttackers([]);
        setDefense({
          configs: [],
          detectedBehaviourSummary: 'Waiting for live Cowrie attacks...',
          recommendations: [],
          executedResponses: [],
        });
        setConnectionState('disconnected');
        setConnectionMessage(reason);
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [config],
  );

  const refreshBackend = useCallback(async () => {
    setIsLoading(true);
    setConnectionState('checking');
    setConnectionMessage(`Querying ${config.apiBaseUrl}/health…`);
    await runProbe();
  }, [config.apiBaseUrl, runProbe]);

  useEffect(() => {
    const ac = new AbortController();
    void runProbe(ac.signal);
    return () => ac.abort();
  }, [runProbe]);

  // Connect WebSocket (with exponential-backoff auto-reconnect)
  useEffect(() => {
    const cleanup = connectTelemetryStream(config, {
      onStatusChange: (st, detail) => {
        setStreamStatus(st);
        if (detail) setStreamDetail(detail);
        if (st === 'open') {
          setConnectionState('connected');
          void fetchBackendHealth(config)
            .then((h) => {
              setHealth(h);
              setConnectionMessage(`Connected to ${h.service} (${h.activeNodes} decoy nodes)`);
            })
            .catch(() => {});
        }
      },
      onSnapshot: (events, meta) => {
        const sliced = events.slice(0, 200);
        if (!streamPaused) {
          setLiveEvents(sliced);
        }
        if (meta?.agents?.length) {
          setAgents(meta.agents);
        }
        if (meta?.blockedIps) {
          setBlockedIps(meta.blockedIps);
        }
      },
      onAgentsUpdate: (nextAgents) => {
        setAgents(nextAgents);
      },
      onEvent: (event, meta) => {
        if (meta?.agents?.length) {
          setAgents(meta.agents);
        }
        if (meta?.blockedIps) {
          setBlockedIps(meta.blockedIps);
        }

        if (streamPaused) {
          setBufferedEvents((prev) => [event, ...prev].slice(0, 100));
        } else {
          setLiveEvents((prev) => [event, ...prev.filter((e) => e.id !== event.id)].slice(0, 200));
        }

        setFetchedAt(new Date().toISOString());

        void Promise.all([
          fetchAdaptiveDefense(config).catch(() => null),
          fetchAttackers(config).catch(() => null),
        ]).then(([nextDefense, nextAttackers]) => {
          if (nextDefense) setDefense(nextDefense);
          if (nextAttackers) setAttackers(nextAttackers);
        });
      },
    });

    return cleanup;
  }, [config, streamPaused]);

  const toggleStreamPause = useCallback(() => {
    setStreamPaused((prev) => {
      if (prev) {
        setLiveEvents((curr) => [...bufferedEvents, ...curr].slice(0, 200));
        setBufferedEvents([]);
      }
      return !prev;
    });
  }, [bufferedEvents]);

  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);

  const handleDefenseDecision = useCallback(
    async (recommendationId: string, decision: 'authorize' | 'reject') => {
      setAuthNotice(null);
      if (connectionState !== 'connected') {
        setAuthNotice({
          kind: 'error',
          message:
            'Authorization blocked: backend API is disconnected. Adaptive honeypot actions require live backend confirmation.',
        });
        return;
      }

      try {
        const res = await authorizeDefenseAction(config, recommendationId, decision);
        setAuthNotice({
          kind: 'info',
          message: res.message || `Action ${decision} acknowledged by backend at ${res.executedAt}.`,
        });
        const [updatedDefense, nextAgents, nextAttackers] = await Promise.all([
          fetchAdaptiveDefense(config),
          fetchAiAgents(config).catch(() => null),
          fetchAttackers(config).catch(() => null),
        ]);
        setDefense(updatedDefense);
        if (nextAgents) setAgents(nextAgents);
        if (nextAttackers) setAttackers(nextAttackers);
      } catch (err) {
        setAuthNotice({
          kind: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Backend authorization request failed. No action was executed.',
        });
      }
    },
    [config, connectionState],
  );

  const activeSnapshot: DashboardSnapshot = useMemo(() => {
    const blockedTotal =
      blockedIps.length ||
      new Set(liveEvents.filter((e) => e.blocked).map((e) => e.sourceIp)).size;

    return {
      fetchedAt,
      summaryHighlights: {
        activeSshSessions: liveEvents.filter((e) => e.protocol === 'SSH').length,
        activeTelnetSessions: liveEvents.filter((e) => e.protocol === 'TELNET').length,
        blockedSources: blockedTotal,
        meanDeceptionDwell:
          liveEvents.length > 0
            ? `${(
                liveEvents
                  .slice(0, 20)
                  .reduce((acc, ev) => acc + (ev.sessionDuration ?? 0), 0) /
                Math.min(20, liveEvents.length)
              ).toFixed(1)}s`
            : '0.0s',
      },
      bento: buildBentoFromEvents(liveEvents, blockedTotal),
      events: liveEvents,
      agents,
      attackers,
      defense,
    };
  }, [agents, attackers, blockedIps, defense, fetchedAt, liveEvents]);

  return {
    config,
    updateConfig,
    connectionState,
    connectionMessage,
    health,
    isLoading,
    refreshBackend,
    activeSnapshot,
    activeEvents: liveEvents,
    streamStatus,
    streamDetail,
    streamPaused,
    bufferedCount: bufferedEvents.length,
    toggleStreamPause,
    handleDefenseDecision,
    authNotice,
    clearAuthNotice,
  };
}
