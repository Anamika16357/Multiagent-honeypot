import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Crosshair,
  Search,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import type { AttackerProfile, BackendConnectionState, DataSourceMode } from '@/types/honeypot';

interface AttackerIntelligenceProps {
  attackers: AttackerProfile[];
  dataSourceMode: DataSourceMode;
  connectionState: BackendConnectionState;
  isLoading: boolean;
  onSwitchToPreview: () => void;
  focusMode?: 'profiles' | 'sessions' | 'commands';
}

export function AttackerIntelligence({
  attackers,
  dataSourceMode,
  connectionState,
  isLoading,
  onSwitchToPreview,
  focusMode = 'profiles',
}: AttackerIntelligenceProps) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return attackers;
    return attackers.filter(
      (a) =>
        a.sourceIp.toLowerCase().includes(q) ||
        a.classification.toLowerCase().includes(q) ||
        a.geo.toLowerCase().includes(q) ||
        a.timeline.some((t) => t.command.toLowerCase().includes(q)),
    );
  }, [attackers, query]);

  const activeAttacker = filtered.find((a) => a.id === selectedId) ?? null;

  if (isLoading && attackers.length === 0) {
    return <div className="h-80 animate-pulse rounded-[28px] border border-border bg-card p-6" />;
  }

  if (dataSourceMode === 'live' && connectionState !== 'connected' && attackers.length === 0) {
    return (
      <section className="rounded-[28px] border border-border bg-card p-8 text-center text-card-foreground">
        <Crosshair className="mx-auto size-7 text-muted-foreground" />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Attacker Intelligence Unavailable
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs text-muted-foreground">
          Source IP attribution, session histories, and command timelines require a connected backend
          at `/api/v1/honeypot/attackers`.
        </p>
        <button
          type="button"
          onClick={onSwitchToPreview}
          className="mt-4 rounded-xl border border-violet-500/35 bg-violet-500/12 px-4 py-2 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-500/20 dark:text-violet-300"
        >
          Inspect Schema Preview Profiles
        </button>
      </section>
    );
  }

  // Detailed Attacker Investigation View
  if (activeAttacker) {
    return (
      <section
        aria-label={`Attacker investigation ${activeAttacker.sourceIp}`}
        className="space-y-4 rounded-[28px] border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              <ArrowLeft className="size-3.5" />
              All Attackers
            </button>
            <div>
              <h2 className="font-mono text-lg font-semibold text-foreground">
                {activeAttacker.sourceIp}
              </h2>
              <p className="text-xs text-muted-foreground">
                {activeAttacker.asnLabel} · {activeAttacker.geo}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full border border-rose-500/35 bg-rose-500/15 px-3 py-1 font-mono text-xs font-semibold text-rose-500 dark:text-rose-300">
              Risk Score {activeAttacker.riskScore} / 100
            </span>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'First Detected', val: activeAttacker.firstDetected },
            { label: 'Last Activity', val: activeAttacker.lastActivity },
            { label: 'Sessions Captured', val: String(activeAttacker.sessionsCount) },
            { label: 'Commands Executed', val: String(activeAttacker.commandsExecuted) },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl border border-border bg-background/60 p-3.5">
              <div className="text-[11px] text-muted-foreground">{k.label}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-foreground tabular-nums">
                {k.val}
              </div>
            </div>
          ))}
        </div>

        {/* Behaviour Analysis */}
        <div className="rounded-2xl border border-border bg-muted/30 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-600 dark:text-cyan-400">
            <ShieldAlert className="size-4" />
            Behaviour Analysis · {activeAttacker.classification}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-foreground">
            {activeAttacker.behaviourAnalysis}
          </p>
        </div>

        {/* Chronological Command Timeline */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Interaction Command Timeline
          </h3>
          <div className="mt-3 space-y-3 border-l-2 border-border pl-4">
            {activeAttacker.timeline.map((step) => (
              <div
                key={step.id}
                className="relative rounded-2xl border border-border bg-background/60 p-4"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[21px] top-5 size-2.5 rounded-full border-2 border-card bg-cyan-400"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-semibold text-cyan-600 dark:text-cyan-400">
                      {step.offsetLabel}
                    </span>
                    <span className="text-muted-foreground">{step.timestamp}</span>
                    <span className="rounded bg-muted px-1.5 py-0.5 text-foreground">
                      {step.protocol}
                    </span>
                  </div>
                  <span className="font-mono text-muted-foreground">{step.classification}</span>
                </div>

                <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2 font-mono text-xs text-foreground">
                  <Terminal className="size-3.5 shrink-0 text-cyan-500" />
                  <span className="break-all">$ {step.command}</span>
                </div>
                <div className="mt-2 text-[11.5px] text-emerald-600 dark:text-emerald-400">
                  Adaptive Decoy Response: {step.decoyResponse}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Attacker intelligence directory"
      className="rounded-[28px] border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            {focusMode === 'sessions'
              ? 'Attacker Sessions & Dwell Profiles'
              : focusMode === 'commands'
                ? 'Command Execution Intelligence'
                : 'Attacker Intelligence'}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Select any source IP to open its full behavioral investigation and chronological command timeline.
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search IP or command…"
            aria-label="Search attackers"
            className="h-9 w-full rounded-xl border border-border bg-background pl-8 pr-3 text-xs text-foreground sm:w-60"
          />
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {filtered.map((atk) => (
          <button
            key={atk.id}
            type="button"
            onClick={() => setSelectedId(atk.id)}
            className="group flex w-full flex-col gap-3 rounded-2xl border border-border bg-background/60 p-4 text-left transition-all duration-150 hover:border-cyan-500/40 hover:bg-muted/40 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-sm font-semibold text-foreground group-hover:text-cyan-500 dark:group-hover:text-cyan-400">
                  {atk.sourceIp}
                </span>
                {atk.protocols.map((p) => (
                  <span
                    key={p}
                    className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground"
                  >
                    {p}
                  </span>
                ))}
                <span className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
                  {atk.classification}
                </span>
              </div>
              <p className="line-clamp-2 text-xs text-muted-foreground">{atk.behaviourAnalysis}</p>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0 font-mono text-[11px]">
              <div>
                <div className="text-[10px] text-muted-foreground">Sessions / Cmds</div>
                <div className="text-foreground tabular-nums">
                  {atk.sessionsCount} / {atk.commandsExecuted}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground">Last Seen</div>
                <div className="text-foreground">{atk.lastActivity}</div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground">Risk</div>
                <div
                  className={`font-semibold ${
                    atk.riskScore >= 85
                      ? 'text-rose-500 dark:text-rose-400'
                      : 'text-amber-500 dark:text-amber-400'
                  }`}
                >
                  {atk.riskScore}/100
                </div>
              </div>
              <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
