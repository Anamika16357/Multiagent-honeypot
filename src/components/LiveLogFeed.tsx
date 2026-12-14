import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Filter,
  Pause,
  Play,
  RotateCcw,
  Search,
  Terminal,
} from 'lucide-react';
import type {
  LogEntry,
  Protocol,
  Severity,
  UiViewState,
} from '../data/mockTelemetry';

interface LiveLogFeedProps {
  logs: LogEntry[];
  isPaused: boolean;
  bufferedCount: number;
  onTogglePause: () => void;
  viewState: UiViewState;
}

const SEVERITY_STYLES: Record<
  Severity,
  { label: string; badge: string; dot: string }
> = {
  critical: {
    label: 'CRITICAL',
    badge: 'border-rose-500/35 bg-rose-500/12 text-rose-300',
    dot: 'bg-rose-400',
  },
  high: {
    label: 'HIGH',
    badge: 'border-amber-500/35 bg-amber-500/12 text-amber-300',
    dot: 'bg-amber-400',
  },
  medium: {
    label: 'MEDIUM',
    badge: 'border-cyan-500/35 bg-cyan-500/12 text-cyan-300',
    dot: 'bg-cyan-400',
  },
  low: {
    label: 'LOW',
    badge: 'border-slate-700 bg-slate-800/70 text-slate-300',
    dot: 'bg-slate-400',
  },
};

export function LiveLogFeed({
  logs,
  isPaused,
  bufferedCount,
  onTogglePause,
  viewState,
}: LiveLogFeedProps) {
  const [protocolFilter, setProtocolFilter] = useState<'ALL' | Protocol>('ALL');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | Severity>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(logs[0]?.id ?? null);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      if (protocolFilter !== 'ALL' && entry.protocol !== protocolFilter) return false;
      if (severityFilter !== 'ALL' && entry.severity !== severityFilter) return false;
      if (q) {
        const hay = `${entry.sourceIp} ${entry.geo} ${entry.summary} ${entry.commandSnippet} ${entry.nodeId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, protocolFilter, severityFilter, searchQuery]);

  const hasActiveFilters =
    protocolFilter !== 'ALL' || severityFilter !== 'ALL' || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setProtocolFilter('ALL');
    setSeverityFilter('ALL');
    setSearchQuery('');
  };

  return (
    <section
      aria-label="Live SSH and Telnet activity feed"
      className="col-span-12 flex flex-col rounded-2xl border border-slate-800/90 bg-[#0B111C] shadow-[inset_0_1px_0_0_rgba(148,163,184,0.07)] xl:col-span-8"
    >
      {/* Header & Stream Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
            <Terminal className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-[var(--font-display)] text-base font-semibold text-slate-100">
                Live SSH / Telnet Log Feed
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${
                  isPaused
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPaused ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                />
                {isPaused ? 'PAUSED' : 'STREAMING'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Simulated decoy command capture · Click any row for AI sandbox transcript
            </p>
          </div>
        </div>

        {/* Pause / Resume Control */}
        <div className="flex items-center gap-2">
          {isPaused && bufferedCount > 0 && (
            <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 font-mono text-[11px] text-amber-300 tabular-nums">
              +{bufferedCount} buffered
            </span>
          )}
          <button
            type="button"
            onClick={onTogglePause}
            aria-pressed={isPaused}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              isPaused
                ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-600 hover:bg-slate-800'
            }`}
          >
            {isPaused ? (
              <>
                <Play className="h-3.5 w-3.5 text-cyan-300" />
                <span>Resume Stream</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 text-amber-300" />
                <span>Pause Stream</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#080D16]/70 px-5 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Protocol Segmented Filter */}
          <div
            role="group"
            aria-label="Filter by protocol"
            className="inline-flex items-center rounded-lg border border-slate-800 bg-[#06090F] p-0.5"
          >
            {(['ALL', 'SSH', 'TELNET'] as const).map((proto) => {
              const active = protocolFilter === proto;
              return (
                <button
                  key={proto}
                  type="button"
                  onClick={() => setProtocolFilter(proto)}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {proto}
                </button>
              );
            })}
          </div>

          {/* Severity Filter */}
          <div className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-slate-500" />
            <label htmlFor="severity-select" className="sr-only">
              Filter by severity
            </label>
            <select
              id="severity-select"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | Severity)}
              className="rounded-lg border border-slate-800 bg-[#06090F] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 transition-colors hover:border-slate-700"
            >
              <option value="ALL">Severity: All</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        {/* Monospace Search */}
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter IP, geo, or command..."
            aria-label="Search simulated log entries"
            className="w-full rounded-lg border border-slate-800 bg-[#06090F] py-1.5 pr-3 pl-8 font-mono text-xs text-slate-200 placeholder:text-slate-500 transition-colors hover:border-slate-700"
          />
        </div>
      </div>

      {/* Table Column Labels (Desktop) */}
      <div className="hidden grid-cols-12 gap-3 border-b border-slate-800/80 bg-[#070B13] px-5 py-2 font-mono text-[10.5px] font-medium tracking-wider text-slate-500 uppercase md:grid">
        <div className="col-span-2">Timestamp</div>
        <div className="col-span-1">Proto</div>
        <div className="col-span-2">Source IP</div>
        <div className="col-span-2">Geolocation</div>
        <div className="col-span-3">Event / Command</div>
        <div className="col-span-2 text-right">Severity</div>
      </div>

      {/* Feed Body */}
      <div className="telemetry-scroll max-h-[460px] divide-y divide-slate-800/70 overflow-y-auto">
        {viewState === 'loading' ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-12 animate-pulse rounded-lg border border-slate-800/60 bg-slate-900/60"
              />
            ))}
          </div>
        ) : viewState === 'empty' || filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <Terminal className="h-6 w-6 text-slate-500" />
            <h3 className="mt-3 text-sm font-medium text-slate-200">
              {viewState === 'empty'
                ? 'Simulated Log Stream Empty'
                : 'No Telemetry Events Match Current Filters'}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-400">
              {viewState === 'empty'
                ? 'Switch the header state toggle back to Live to resume simulated SSH and Telnet logs.'
                : 'Adjust protocol, severity, or search terms to inspect captured decoy sessions.'}
            </p>
            {hasActiveFilters && viewState !== 'empty' && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          filteredLogs.map((entry) => {
            const sev = SEVERITY_STYLES[entry.severity];
            const isExpanded = expandedId === entry.id;

            return (
              <div key={entry.id} className="transition-colors hover:bg-slate-900/45">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                  aria-expanded={isExpanded}
                  className="grid w-full grid-cols-12 items-center gap-2 px-5 py-3 text-left md:gap-3"
                >
                  {/* Timestamp */}
                  <div className="col-span-6 font-mono text-[11px] text-slate-400 tabular-nums md:col-span-2">
                    {entry.timestamp.replace(' UTC', '')}
                    <span className="ml-1 text-[10px] text-slate-600">UTC</span>
                  </div>

                  {/* Protocol */}
                  <div className="col-span-6 flex justify-end md:col-span-1 md:justify-start">
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-medium ${
                        entry.protocol === 'SSH'
                          ? 'border-cyan-500/25 bg-cyan-500/10 text-cyan-300'
                          : 'border-amber-500/25 bg-amber-500/10 text-amber-300'
                      }`}
                    >
                      {entry.protocol}
                    </span>
                  </div>

                  {/* Source IP */}
                  <div className="col-span-6 font-mono text-xs font-medium text-slate-100 tabular-nums md:col-span-2">
                    {entry.sourceIp}
                  </div>

                  {/* Geolocation */}
                  <div className="col-span-6 text-right text-xs text-slate-300 md:col-span-2 md:text-left">
                    <span className="mr-1.5 rounded bg-slate-800 px-1 py-0.5 font-mono text-[10px] text-slate-400">
                      {entry.countryCode}
                    </span>
                    {entry.geo.split(',')[0]}
                  </div>

                  {/* Summary */}
                  <div className="col-span-9 truncate text-xs text-slate-300 md:col-span-3">
                    <span className="font-mono text-[11px] text-slate-200">
                      {entry.commandSnippet}
                    </span>
                  </div>

                  {/* Severity Badge + Chevron */}
                  <div className="col-span-3 flex items-center justify-end gap-2 md:col-span-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${sev.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${sev.dot}`} />
                      {sev.label}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-slate-500 transition-transform ${
                        isExpanded ? 'rotate-180 text-cyan-400' : ''
                      }`}
                    />
                  </div>
                </button>

                {/* Expanded Decoy Action Detail */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.16 }}
                      className="overflow-hidden border-t border-slate-800/60 bg-[#06090F]/80"
                    >
                      <div className="grid grid-cols-1 gap-3 px-5 py-3 text-xs sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <div className="font-mono text-[10px] tracking-wider text-slate-500 uppercase">
                            Captured Command & AI Decoy Response
                          </div>
                          <p className="mt-1 font-mono text-[11.5px] text-cyan-200">
                            $ {entry.commandSnippet}
                          </p>
                          <p className="mt-1 text-xs text-slate-300">{entry.aiDecoyAction}</p>
                        </div>
                        <div className="flex flex-col justify-between rounded-lg border border-slate-800/80 bg-[#0B111C] p-2.5 font-mono text-[11px]">
                          <div className="flex justify-between text-slate-400">
                            <span>Decoy Node</span>
                            <span className="text-slate-200">{entry.nodeId}</span>
                          </div>
                          <div className="mt-1 flex justify-between text-slate-400">
                            <span>Port / Dwell</span>
                            <span className="text-slate-200 tabular-nums">
                              :{entry.port} · {entry.dwellSeconds}s
                            </span>
                          </div>
                          <div className="mt-1 flex justify-between text-slate-400">
                            <span>Sandbox State</span>
                            <span className={entry.isIsolated ? 'text-rose-300' : 'text-emerald-300'}>
                              {entry.isIsolated ? 'QUARANTINED' : 'TRAPPED'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
