import { useMemo, useState } from 'react';
import {
  Filter,
  Pause,
  Play,
  Radio,
  Search,
  ServerCrash,
  Terminal,
} from 'lucide-react';
import type {
  BackendConnectionState,
  EventSeverity,
  StreamProtocol,
  TelemetryEvent,
} from '@/types/honeypot';

interface LiveMonitoringProps {
  events: TelemetryEvent[];
  connectionState: BackendConnectionState;
  streamStatus: 'connecting' | 'open' | 'disconnected' | 'error';
  streamDetail: string;
  isPaused: boolean;
  bufferedCount: number;
  isLoading: boolean;
  onTogglePause: () => void;
  selectedEventId?: string | null;
  onSelectEventId?: (id: string) => void;
  compact?: boolean;
}

const SEVERITY_BADGE: Record<EventSeverity, string> = {
  Critical: 'border-rose-500/35 bg-rose-500/15 text-rose-500 dark:text-rose-300',
  High: 'border-amber-500/35 bg-amber-500/15 text-amber-600 dark:text-amber-300',
  Medium: 'border-cyan-500/35 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300',
  Low: 'border-border bg-muted text-muted-foreground',
};

export function LiveMonitoring({
  events,
  connectionState,
  streamStatus,
  streamDetail,
  isPaused,
  bufferedCount,
  isLoading,
  onTogglePause,
  selectedEventId: controlledSelectedId,
  onSelectEventId,
  compact = false,
}: LiveMonitoringProps) {
  const [protocolFilter, setProtocolFilter] = useState<'ALL' | StreamProtocol>('ALL');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | EventSeverity>('ALL');
  const [query, setQuery] = useState('');
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);
  const selectedEventId = controlledSelectedId ?? internalSelectedId;
  const selectEvent = (id: string) => {
    setInternalSelectedId(id);
    onSelectEventId?.(id);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (protocolFilter !== 'ALL' && ev.protocol !== protocolFilter) return false;
      if (severityFilter !== 'ALL' && ev.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        ev.sourceIp.toLowerCase().includes(q) ||
        ev.command.toLowerCase().includes(q) ||
        ev.classification.toLowerCase().includes(q) ||
        ev.nodeId.toLowerCase().includes(q)
      );
    });
  }, [events, protocolFilter, severityFilter, query]);

  const visibleEvents = compact ? filtered.slice(0, 6) : filtered;
  const selectedEvent = visibleEvents.find((e) => e.id === selectedEventId) ?? visibleEvents[0] ?? null;

  const isStreamDisconnected = streamStatus !== 'open' && connectionState !== 'connected';

  return (
    <section
      aria-label="Live honeypot event monitoring"
      className="rounded-[28px] border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6"
    >
      {/* Header row */}
      <div className="flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Live Monitoring Stream
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-medium ${
                streamStatus === 'open'
                  ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                  : 'border-rose-500/35 bg-rose-500/12 text-rose-600 dark:text-rose-300'
              }`}
            >
              <Radio className="size-3" />
              {streamStatus === 'open' ? 'WebSocket Live' : 'Stream Disconnected'}
            </span>
          </div>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">{streamDetail}</p>
        </div>

        {/* Pause / Resume & Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter IP, cmd, class…"
              aria-label="Filter telemetry events"
              className="h-8 w-44 rounded-xl border border-border bg-background pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-cyan-500"
            />
          </div>

          <div
            role="group"
            aria-label="Protocol filter"
            className="inline-flex rounded-xl border border-border bg-muted/60 p-0.5 text-[11px]"
          >
            {(['ALL', 'SSH', 'TELNET'] as const).map((proto) => (
              <button
                key={proto}
                type="button"
                onClick={() => setProtocolFilter(proto)}
                className={`rounded-[9px] px-2.5 py-1 font-mono transition-colors ${
                  protocolFilter === proto
                    ? 'bg-card font-semibold text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {proto}
              </button>
            ))}
          </div>

          <div className="relative inline-flex items-center">
            <Filter className="pointer-events-none absolute left-2.5 size-3 text-muted-foreground" />
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | EventSeverity)}
              aria-label="Filter severity"
              className="h-8 rounded-xl border border-border bg-background pl-7 pr-2.5 text-xs text-foreground"
            >
              <option value="ALL">All Severity</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onTogglePause}
            disabled={isStreamDisconnected}
            aria-pressed={isPaused}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPaused ? <Play className="size-3.5 text-emerald-400" /> : <Pause className="size-3.5" />}
            <span>{isPaused ? `Resume${bufferedCount ? ` (${bufferedCount})` : ''}` : 'Pause'}</span>
          </button>
        </div>
      </div>

      {/* Body */}
      {isLoading && events.length === 0 ? (
        <div className="space-y-2.5 py-6">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-11 animate-pulse rounded-xl bg-muted/50" />
          ))}
        </div>
      ) : events.length === 0 && isStreamDisconnected ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-card text-rose-400">
            <ServerCrash className="size-5" />
          </span>
          <h3 className="mt-4 text-sm font-semibold text-foreground">
            Waiting for live Cowrie attacks...
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
            WebSocket stream at <code className="font-mono">ws://localhost:8000/ws/live-attacks</code> is
            currently disconnected and retrying automatically. No synthetic or historical events are loaded.
          </p>
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-card text-emerald-500">
            <Radio className="size-5 animate-pulse" />
          </span>
          <h3 className="mt-4 text-sm font-semibold text-foreground">
            Waiting for live Cowrie attacks...
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
            Connected to <code className="font-mono">ws://localhost:8000/ws/live-attacks</code>. New SSH/Telnet
            events appended to Cowrie will appear here in real time.
          </p>
        </div>
      ) : visibleEvents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center">
          <Terminal className="size-6 text-muted-foreground" />
          <h3 className="mt-3 text-sm font-medium text-foreground">No Matching Telemetry Events</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Adjust the protocol, severity, or search filters to view captured activity.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="telemetry-scroll overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 font-mono text-[10.5px] uppercase tracking-[0.06em] text-muted-foreground">
                  <th className="px-3.5 py-2.5">Timestamp</th>
                  <th className="px-3.5 py-2.5">Source IP</th>
                  <th className="px-3.5 py-2.5">Protocol</th>
                  <th className="px-3.5 py-2.5">Attacker Command</th>
                  <th className="px-3.5 py-2.5">Classification</th>
                  <th className="px-3.5 py-2.5">Severity</th>
                  <th className="px-3.5 py-2.5 text-right">Detection Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleEvents.map((ev) => {
                  const selected = selectedEvent?.id === ev.id;
                  return (
                    <tr
                      key={ev.id}
                      onClick={() => selectEvent(ev.id)}
                      className={`cursor-pointer border-t border-border transition-colors ${
                        selected ? 'bg-cyan-500/8' : 'hover:bg-muted/40'
                      }`}
                    >
                      <td className="px-3.5 py-3 font-mono text-[11px] text-muted-foreground tabular-nums">
                        [{ev.timestamp}]
                      </td>
                      <td className="px-3.5 py-3 font-mono font-medium text-foreground">
                        {ev.sourceIp}
                      </td>
                      <td className="px-3.5 py-3">
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                            ev.protocol === 'SSH'
                              ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                              : 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
                          }`}
                        >
                          {ev.protocol}
                        </span>
                      </td>
                      <td className="max-w-[260px] truncate px-3.5 py-3 font-mono text-foreground">
                        {ev.command}
                      </td>
                      <td className="px-3.5 py-3 text-muted-foreground">{ev.classification}</td>
                      <td className="px-3.5 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${SEVERITY_BADGE[ev.severity]}`}
                        >
                          {ev.severity}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                        {ev.detectionStatus}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {selectedEvent && (
            <div className="space-y-3 rounded-2xl border border-border bg-muted/30 px-4 py-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
                    Selected Command Buffer · {selectedEvent.nodeId} · {selectedEvent.sessionId}
                  </div>
                  <div className="font-mono text-foreground">
                    $ {selectedEvent.command}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                  {typeof selectedEvent.mlProbability === 'number' && (
                    <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-cyan-600 dark:text-cyan-400">
                      ML Prob {Math.round(selectedEvent.mlProbability * 100)}%
                    </span>
                  )}
                  {typeof selectedEvent.riskScore === 'number' && (
                    <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-600 dark:text-amber-300">
                      Risk {selectedEvent.riskScore}/100
                    </span>
                  )}
                  <span>
                    Port {selectedEvent.port} · {selectedEvent.geo ?? 'Unattributed Origin'}
                  </span>
                </div>
              </div>

              {(selectedEvent.mitreTechniques?.length ||
                selectedEvent.deceptionAction ||
                selectedEvent.containmentAction) && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedEvent.mitreTechniques?.map((tech) => (
                      <span
                        key={tech.id}
                        title={`${tech.name} (${tech.tactic})`}
                        className="rounded-md border border-violet-500/30 bg-violet-500/12 px-2 py-0.5 font-mono text-[10.5px] text-violet-700 dark:text-violet-300"
                      >
                        {tech.id} · {tech.tactic}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-[10.5px]">
                    {selectedEvent.deceptionAction && (
                      <span className="text-muted-foreground">
                        RL Decoy: <strong className="text-foreground">{selectedEvent.deceptionAction}</strong>
                      </span>
                    )}
                    {selectedEvent.containmentAction && (
                      <span className={selectedEvent.blocked ? 'text-rose-400' : 'text-emerald-400'}>
                        {selectedEvent.containmentAction}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {selectedEvent.agentTrace && selectedEvent.agentTrace.length > 0 && (
                <div className="grid gap-2 border-t border-border pt-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {selectedEvent.agentTrace.map((step) => (
                    <div
                      key={step.agentId}
                      className="rounded-xl border border-border bg-background/60 px-2.5 py-2 text-[11px]"
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] text-cyan-600 dark:text-cyan-400">
                        <span>{step.agentName}</span>
                        {typeof step.latencyMs === 'number' && <span>{step.latencyMs}ms</span>}
                      </div>
                      <div className="mt-1 line-clamp-2 text-muted-foreground">{step.summary}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
