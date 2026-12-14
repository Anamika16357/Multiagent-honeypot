import { ArrowRight, Layers, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  RECENT_INCIDENTS,
  TOP_PERSONAS,
  type IncidentItem,
  type UiViewState,
} from '../data/mockTelemetry';

interface ThreatSummaryPanelProps {
  viewState: UiViewState;
  onInspectQuarantine: (incident?: IncidentItem) => void;
}

export function ThreatSummaryPanel({
  viewState,
  onInspectQuarantine,
}: ThreatSummaryPanelProps) {
  if (viewState === 'loading') {
    return (
      <aside
        aria-label="Threat summary loading"
        className="col-span-12 space-y-5 xl:col-span-4"
      >
        <div className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-[#0B111C]" />
        <div className="h-72 animate-pulse rounded-2xl border border-slate-800 bg-[#0B111C]" />
      </aside>
    );
  }

  if (viewState === 'empty') {
    return (
      <aside
        aria-label="Threat summary empty"
        className="col-span-12 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-[#0B111C] p-8 text-center xl:col-span-4"
      >
        <ShieldCheck className="h-6 w-6 text-slate-500" />
        <h3 className="mt-3 text-sm font-medium text-slate-200">No Active Escalations</h3>
        <p className="mt-1 text-xs text-slate-400">
          Recent incident triage cards and targeted decoy personas appear here when simulated
          traffic is active.
        </p>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Threat summary and recent incidents"
      className="col-span-12 flex flex-col gap-5 xl:col-span-4"
    >
      {/* Urgent Primary Action Card */}
      <div className="rounded-2xl border border-rose-500/30 bg-gradient-to-br from-rose-500/12 via-[#0B111C] to-[#0B111C] p-5 shadow-[inset_0_1px_0_0_rgba(244,63,94,0.2)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/15 text-rose-300">
              <ShieldAlert className="h-4 w-4" />
            </span>
            <div>
              <span className="font-mono text-[10.5px] font-semibold tracking-wider text-rose-300 uppercase">
                Priority Escalation
              </span>
              <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-50">
                1 Critical Payload Isolated
              </h2>
            </div>
          </div>
          <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] text-rose-200">
            INC-4092
          </span>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-300">
          Simulated Telnet dropper staged on <code className="font-mono text-cyan-300">decoy-ap-03</code>{' '}
          is locked inside Zero-Egress MicroVM #04. Review behavioral trace or export mock IOCs.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onInspectQuarantine(RECENT_INCIDENTS[0])}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-400"
          >
            <span>Inspect Quarantine</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Recent Incidents Compact List */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0B111C] p-5 shadow-[inset_0_1px_0_0_rgba(148,163,184,0.07)]">
        <div className="flex items-center justify-between">
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
            Recent Incidents
          </h2>
          <span className="font-mono text-[11px] text-slate-400">LAST 60M</span>
        </div>

        <div className="mt-3.5 space-y-2">
          {RECENT_INCIDENTS.map((inc) => (
            <button
              key={inc.id}
              type="button"
              onClick={() => onInspectQuarantine(inc)}
              className="group w-full rounded-xl border border-slate-800/80 bg-[#070B13] p-3 text-left transition-colors hover:border-slate-700 hover:bg-slate-900/70"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      inc.severity === 'critical'
                        ? 'bg-rose-400'
                        : inc.severity === 'high'
                          ? 'bg-amber-400'
                          : inc.severity === 'medium'
                            ? 'bg-cyan-400'
                            : 'bg-slate-400'
                    }`}
                  />
                  <span className="font-mono text-[11px] font-medium text-slate-400">
                    {inc.id}
                  </span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                    {inc.protocol}
                  </span>
                </div>
                <span className="font-mono text-[10.5px] text-slate-500">{inc.timestamp}</span>
              </div>

              <div className="mt-1.5 text-xs font-medium text-slate-100 group-hover:text-cyan-200">
                {inc.title}
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-mono">{inc.decoyNode}</span>
                <span className="text-slate-300">{inc.status}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Top Targeted Decoy Personas */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0B111C] p-5 shadow-[inset_0_1px_0_0_rgba(148,163,184,0.07)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-cyan-400" />
            <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
              Targeted AI Personas
            </h2>
          </div>
          <span className="font-mono text-[11px] text-slate-400">SIM SHARE</span>
        </div>

        <div className="mt-4 space-y-3">
          {TOP_PERSONAS.map((persona) => (
            <div key={persona.name}>
              <div className="flex items-center justify-between text-xs">
                <span className="truncate font-mono text-[11px] text-slate-200">
                  {persona.name}
                </span>
                <span className="ml-2 shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                  {persona.sharePercent}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full ${
                    persona.protocol === 'SSH' ? 'bg-cyan-400' : 'bg-amber-400'
                  }`}
                  style={{ width: `${persona.sharePercent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
