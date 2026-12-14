import { useMemo, useState } from 'react';
import { Filter, Search, Terminal } from 'lucide-react';
import type { EventSeverity, TelemetryEvent } from '@/types/honeypot';

interface CommandAnalysisViewProps {
  events: TelemetryEvent[];
  selectedEventId: string | null;
  onSelectEventId: (id: string) => void;
  streamStatus: 'connecting' | 'open' | 'disconnected' | 'error';
  isLoading: boolean;
}

const SEVERITY_BADGE: Record<EventSeverity, string> = {
  Critical: 'border-rose-500/35 bg-rose-500/15 text-rose-500 dark:text-rose-300',
  High: 'border-amber-500/35 bg-amber-500/15 text-amber-600 dark:text-amber-300',
  Medium: 'border-cyan-500/35 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300',
  Low: 'border-border bg-muted text-muted-foreground',
};

export function CommandAnalysisView({
  events,
  selectedEventId,
  onSelectEventId,
  streamStatus,
  isLoading,
}: CommandAnalysisViewProps) {
  const [query, setQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | EventSeverity>('ALL');

  const commandFrequencyMap = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ev of events) {
      const cmd = ev.command || '(empty)';
      counts.set(cmd, (counts.get(cmd) ?? 0) + 1);
    }
    return counts;
  }, [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (severityFilter !== 'ALL' && ev.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        ev.command.toLowerCase().includes(q) ||
        ev.classification.toLowerCase().includes(q) ||
        ev.sourceIp.toLowerCase().includes(q)
      );
    });
  }, [events, query, severityFilter]);

  const selectedEvent =
    filtered.find((ev) => ev.id === selectedEventId) ??
    events.find((ev) => ev.id === selectedEventId) ??
    filtered[0] ??
    null;

  if (isLoading && events.length === 0) {
    return <div className="h-80 animate-pulse rounded-[28px] border border-border bg-card p-6" />;
  }

  if (events.length === 0) {
    return (
      <section
        aria-label="Command analysis"
        className="rounded-[28px] border border-dashed border-border bg-card p-10 text-center text-card-foreground shadow-sm"
      >
        <Terminal className="mx-auto size-7 text-cyan-500 dark:text-cyan-400" />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Waiting for live Cowrie attacks...
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
          Captured SSH/Telnet commands, RandomForest ML classifications, probabilities, risk
          scores, and command frequencies will populate here as live events stream over{' '}
          <code className="font-mono">ws://localhost:8000/ws/live-attacks</code> (
          {streamStatus === 'open' ? 'connected' : 'connecting'}).
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Command analysis breakdown"
      className="space-y-4 rounded-[28px] border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Command Analysis &amp; ML Scoring
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {commandFrequencyMap.size} unique command{commandFrequencyMap.size === 1 ? '' : 's'} across{' '}
            {events.length} live event{events.length === 1 ? '' : 's'}. Click any row to load its full
            trace in the Selected Command Buffer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter command, class, IP…"
              aria-label="Filter analyzed commands"
              className="h-8 w-52 rounded-xl border border-border bg-background pl-8 pr-2.5 text-xs text-foreground"
            />
          </div>

          <div className="relative inline-flex items-center">
            <Filter className="pointer-events-none absolute left-2.5 size-3 text-muted-foreground" />
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | EventSeverity)}
              aria-label="Filter command severity"
              className="h-8 rounded-xl border border-border bg-background pl-7 pr-2.5 text-xs text-foreground"
            >
              <option value="ALL">All Severity</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>
      </div>

      <div className="telemetry-scroll overflow-x-auto rounded-2xl border border-border">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/40 font-mono text-[10.5px] uppercase tracking-[0.06em] text-muted-foreground">
              <th className="px-3.5 py-2.5">Command</th>
              <th className="px-3.5 py-2.5">Source IP</th>
              <th className="px-3.5 py-2.5">ML Classification</th>
              <th className="px-3.5 py-2.5">ML Prob</th>
              <th className="px-3.5 py-2.5">Risk Score</th>
              <th className="px-3.5 py-2.5">Frequency</th>
              <th className="px-3.5 py-2.5 text-right">Severity</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((ev) => {
              const selected = selectedEvent?.id === ev.id;
              const freq = commandFrequencyMap.get(ev.command || '(empty)') ?? 1;
              return (
                <tr
                  key={ev.id}
                  onClick={() => onSelectEventId(ev.id)}
                  className={`cursor-pointer border-t border-border transition-colors ${
                    selected ? 'bg-cyan-500/10' : 'hover:bg-muted/40'
                  }`}
                >
                  <td className="max-w-[260px] truncate px-3.5 py-3 font-mono font-medium text-foreground">
                    $ {ev.command}
                  </td>
                  <td className="px-3.5 py-3 font-mono text-muted-foreground">{ev.sourceIp}</td>
                  <td className="px-3.5 py-3 text-foreground">{ev.classification}</td>
                  <td className="px-3.5 py-3 font-mono text-cyan-600 dark:text-cyan-400 tabular-nums">
                    {typeof ev.mlProbability === 'number'
                      ? `${Math.round(ev.mlProbability * 100)}%`
                      : '—'}
                  </td>
                  <td className="px-3.5 py-3 font-mono text-amber-600 dark:text-amber-300 tabular-nums">
                    {typeof ev.riskScore === 'number' ? `${ev.riskScore}/100` : '—'}
                  </td>
                  <td className="px-3.5 py-3 font-mono text-muted-foreground tabular-nums">
                    {freq}x global{typeof ev.commandFrequency === 'number' ? ` · ${ev.commandFrequency} session` : ''}
                  </td>
                  <td className="px-3.5 py-3 text-right">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${SEVERITY_BADGE[ev.severity]}`}
                    >
                      {ev.severity}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Selected Command Buffer synced with row clicks */}
      {selectedEvent && (
        <div className="space-y-3 rounded-2xl border border-border bg-muted/30 px-4 py-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
                Selected Command Buffer · {selectedEvent.nodeId} · {selectedEvent.sessionId}
              </div>
              <div className="font-mono text-foreground">$ {selectedEvent.command}</div>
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
                {selectedEvent.sourceIp} · Port {selectedEvent.port}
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
    </section>
  );
}
