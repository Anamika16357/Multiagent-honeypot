import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Radio, Search, ShieldCheck, Terminal } from 'lucide-react';
import type { EventSeverity, TelemetryEvent } from '@/types/honeypot';

interface AttackerSessionsViewProps {
  events: TelemetryEvent[];
  streamStatus: 'connecting' | 'open' | 'disconnected' | 'error';
  isLoading: boolean;
}

type ResponseState = 'Blocked' | 'Contained' | 'Captured';

interface GroupedAttackerSession {
  sourceIp: string;
  sessionIds: Set<string>;
  commandsExecuted: number;
  highestSeverity: EventSeverity;
  peakRisk: number;
  responseStatus: ResponseState;
  protocols: Set<string>;
  lastSeen: string;
  history: TelemetryEvent[];
}

const SEVERITY_RANK: Record<EventSeverity, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

const SEVERITY_BADGE: Record<EventSeverity, string> = {
  Critical: 'border-rose-500/35 bg-rose-500/15 text-rose-500 dark:text-rose-300',
  High: 'border-amber-500/35 bg-amber-500/15 text-amber-600 dark:text-amber-300',
  Medium: 'border-cyan-500/35 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300',
  Low: 'border-border bg-muted text-muted-foreground',
};

const RESPONSE_BADGE: Record<ResponseState, string> = {
  Blocked: 'border-rose-500/35 bg-rose-500/15 text-rose-500 dark:text-rose-300',
  Contained: 'border-amber-500/35 bg-amber-500/15 text-amber-600 dark:text-amber-300',
  Captured: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
};

export function AttackerSessionsView({
  events,
  streamStatus,
  isLoading,
}: AttackerSessionsViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ResponseState>('ALL');
  const [expandedIps, setExpandedIps] = useState<Record<string, boolean>>({});

  const grouped = useMemo(() => {
    const map = new Map<string, GroupedAttackerSession>();

    for (const ev of events) {
      const ip = ev.sourceIp || '0.0.0.0';
      let group = map.get(ip);
      const risk = typeof ev.riskScore === 'number' ? ev.riskScore : 0;
      const evStatus: ResponseState =
        ev.blocked || ev.detectionStatus === 'Blocked'
          ? 'Blocked'
          : ev.detectionStatus === 'Contained' || risk >= 65
            ? 'Contained'
            : 'Captured';

      if (!group) {
        group = {
          sourceIp: ip,
          sessionIds: new Set([ev.sessionId]),
          commandsExecuted: 0,
          highestSeverity: ev.severity,
          peakRisk: risk,
          responseStatus: evStatus,
          protocols: new Set([ev.protocol]),
          lastSeen: ev.timestamp,
          history: [],
        };
        map.set(ip, group);
      }

      group.sessionIds.add(ev.sessionId);
      group.protocols.add(ev.protocol);
      group.commandsExecuted += 1;
      group.history.push(ev);

      if (SEVERITY_RANK[ev.severity] > SEVERITY_RANK[group.highestSeverity]) {
        group.highestSeverity = ev.severity;
      }
      if (risk > group.peakRisk) {
        group.peakRisk = risk;
      }
      if (
        evStatus === 'Blocked' ||
        (evStatus === 'Contained' && group.responseStatus === 'Captured')
      ) {
        group.responseStatus = evStatus;
      }
    }

    return Array.from(map.values()).sort((a, b) => b.peakRisk - a.peakRisk);
  }, [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return grouped.filter((item) => {
      if (statusFilter !== 'ALL' && item.responseStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        item.sourceIp.toLowerCase().includes(q) ||
        item.history.some(
          (h) =>
            h.command.toLowerCase().includes(q) ||
            h.classification.toLowerCase().includes(q),
        )
      );
    });
  }, [grouped, query, statusFilter]);

  if (isLoading && events.length === 0) {
    return <div className="h-80 animate-pulse rounded-[28px] border border-border bg-card p-6" />;
  }

  if (events.length === 0) {
    return (
      <section
        aria-label="Attacker sessions"
        className="rounded-[28px] border border-dashed border-border bg-card p-10 text-center text-card-foreground shadow-sm"
      >
        <Radio className="mx-auto size-7 text-emerald-500 animate-pulse" />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Waiting for live Cowrie attacks...
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
          Live attacker sessions grouped by <code className="font-mono">source_ip</code> with
          expandable command histories will appear here once events arrive on{' '}
          <code className="font-mono">ws://localhost:8000/ws/live-attacks</code> (
          {streamStatus === 'open' ? 'connected' : 'connecting'}).
        </p>
      </section>
    );
  }

  const toggleIp = (ip: string) => {
    setExpandedIps((prev) => ({ ...prev, [ip]: !prev[ip] }));
  };

  return (
    <section
      aria-label="Attacker sessions grouped by source IP"
      className="rounded-[28px] border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Attacker Sessions by Source IP
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {grouped.length} unique attacker source{grouped.length === 1 ? '' : 's'} aggregated from
            live WebSocket telemetry. Expand any row to inspect command history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter source IP or cmd…"
              aria-label="Filter attacker sessions"
              className="h-8 w-48 rounded-xl border border-border bg-background pl-8 pr-2.5 text-xs text-foreground"
            />
          </div>

          <div
            role="group"
            aria-label="Response status filter"
            className="inline-flex rounded-xl border border-border bg-muted/60 p-0.5 text-[11px]"
          >
            {(['ALL', 'Blocked', 'Contained', 'Captured'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-[9px] px-2.5 py-1 font-mono transition-colors ${
                  statusFilter === status
                    ? 'bg-card font-semibold text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {filtered.map((item) => {
          const isExpanded = Boolean(expandedIps[item.sourceIp]);
          return (
            <div
              key={item.sourceIp}
              className="overflow-hidden rounded-2xl border border-border bg-background/60"
            >
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => toggleIp(item.sourceIp)}
                className="flex w-full flex-col gap-3 p-4 text-left transition-colors hover:bg-muted/40 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex items-center gap-3">
                  {isExpanded ? (
                    <ChevronDown className="size-4 shrink-0 text-cyan-500" />
                  ) : (
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-foreground">
                        {item.sourceIp}
                      </span>
                      {Array.from(item.protocols).map((proto) => (
                        <span
                          key={proto}
                          className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground"
                        >
                          {proto}
                        </span>
                      ))}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      Last seen: {item.lastSeen}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
                  <div>
                    <div className="text-[10px] text-muted-foreground">Sessions</div>
                    <div className="font-semibold text-foreground tabular-nums">
                      {item.sessionIds.size}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground">Commands Executed</div>
                    <div className="font-semibold text-foreground tabular-nums">
                      {item.commandsExecuted}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground">Highest Severity</div>
                    <span
                      className={`mt-0.5 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${SEVERITY_BADGE[item.highestSeverity]}`}
                    >
                      {item.highestSeverity} ({item.peakRisk})
                    </span>
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground">Response Status</div>
                    <span
                      className={`mt-0.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${RESPONSE_BADGE[item.responseStatus]}`}
                    >
                      <ShieldCheck className="size-3" />
                      {item.responseStatus}
                    </span>
                  </div>
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-border bg-muted/20 p-4">
                  <div className="mb-2.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
                    Command History ({item.history.length} events)
                  </div>
                  <div className="space-y-2">
                    {item.history.map((step) => (
                      <div
                        key={step.id}
                        className="rounded-xl border border-border bg-card/90 p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-muted-foreground">[{step.timestamp}]</span>
                            <span className="rounded bg-muted px-1.5 py-0.5 text-foreground">
                              session:{step.sessionId}
                            </span>
                            <span className="text-cyan-600 dark:text-cyan-400">
                              {step.classification}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {typeof step.riskScore === 'number' && (
                              <span className="text-amber-600 dark:text-amber-300">
                                Risk {step.riskScore}/100
                              </span>
                            )}
                            <span className={step.blocked ? 'text-rose-400' : 'text-emerald-400'}>
                              {step.containmentAction || step.detectionStatus}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 flex items-center gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 font-mono text-xs text-foreground">
                          <Terminal className="size-3.5 shrink-0 text-cyan-500" />
                          <span className="break-all">$ {step.command}</span>
                        </div>

                        {step.deceptionAction && (
                          <div className="mt-1.5 font-mono text-[10.5px] text-muted-foreground">
                            RL Decoy: <span className="text-foreground">{step.deceptionAction}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
