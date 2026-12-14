import { useMemo } from 'react';
import { Crosshair, Radar, ShieldAlert } from 'lucide-react';
import type { TelemetryEvent } from '@/types/honeypot';

interface AttackIntelligenceViewProps {
  events: TelemetryEvent[];
  streamStatus: 'connecting' | 'open' | 'disconnected' | 'error';
  isLoading: boolean;
}

interface MitreRow {
  id: string;
  name: string;
  tactic: string;
  count: number;
  ips: Set<string>;
  peakRisk: number;
  latestCommand: string;
}

const RISK_BUCKETS = [
  { key: 'critical', label: 'Critical (85–100)', min: 85, max: 100, bar: 'bg-rose-500', text: 'text-rose-500 dark:text-rose-300' },
  { key: 'high', label: 'High (65–84)', min: 65, max: 84, bar: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-300' },
  { key: 'medium', label: 'Medium (35–64)', min: 35, max: 64, bar: 'bg-cyan-500', text: 'text-cyan-600 dark:text-cyan-400' },
  { key: 'low', label: 'Low (0–34)', min: 0, max: 34, bar: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' },
] as const;

export function AttackIntelligenceView({
  events,
  streamStatus,
  isLoading,
}: AttackIntelligenceViewProps) {
  const analytics = useMemo(() => {
    const mitreMap = new Map<string, MitreRow>();
    const tacticCounts = new Map<string, number>();
    const classCounts = new Map<string, number>();
    const bucketCounts: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 };

    let riskSum = 0;
    let peakRisk = 0;

    for (const ev of events) {
      const risk = typeof ev.riskScore === 'number' ? ev.riskScore : 0;
      riskSum += risk;
      if (risk > peakRisk) peakRisk = risk;

      if (risk >= 85) bucketCounts.critical += 1;
      else if (risk >= 65) bucketCounts.high += 1;
      else if (risk >= 35) bucketCounts.medium += 1;
      else bucketCounts.low += 1;

      const cls = ev.classification || 'Unclassified';
      classCounts.set(cls, (classCounts.get(cls) ?? 0) + 1);

      const seenTacticsInEvent = new Set<string>();
      for (const tech of ev.mitreTechniques ?? []) {
        const existing = mitreMap.get(tech.id);
        if (existing) {
          existing.count += 1;
          existing.ips.add(ev.sourceIp);
          existing.peakRisk = Math.max(existing.peakRisk, risk);
          if (ev.command) existing.latestCommand = ev.command;
        } else {
          mitreMap.set(tech.id, {
            id: tech.id,
            name: tech.name,
            tactic: tech.tactic,
            count: 1,
            ips: new Set([ev.sourceIp]),
            peakRisk: risk,
            latestCommand: ev.command,
          });
        }
        if (tech.tactic && !seenTacticsInEvent.has(tech.tactic)) {
          seenTacticsInEvent.add(tech.tactic);
          tacticCounts.set(tech.tactic, (tacticCounts.get(tech.tactic) ?? 0) + 1);
        }
      }

      for (const tactic of ev.mitreTactics ?? []) {
        if (tactic && !seenTacticsInEvent.has(tactic)) {
          seenTacticsInEvent.add(tactic);
          tacticCounts.set(tactic, (tacticCounts.get(tactic) ?? 0) + 1);
        }
      }
    }

    return {
      mitreRows: Array.from(mitreMap.values()).sort((a, b) => b.count - a.count),
      tacticRows: Array.from(tacticCounts.entries()).sort((a, b) => b[1] - a[1]),
      classRows: Array.from(classCounts.entries()).sort((a, b) => b[1] - a[1]),
      bucketCounts,
      meanRisk: events.length > 0 ? Math.round(riskSum / events.length) : 0,
      peakRisk,
    };
  }, [events]);

  if (isLoading && events.length === 0) {
    return <div className="h-80 animate-pulse rounded-[28px] border border-border bg-card p-6" />;
  }

  if (events.length === 0) {
    return (
      <section
        aria-label="Attack intelligence"
        className="rounded-[28px] border border-dashed border-border bg-card p-10 text-center text-card-foreground shadow-sm"
      >
        <Radar className="mx-auto size-7 text-cyan-500 dark:text-cyan-400" />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Waiting for live Cowrie attacks...
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
          MITRE ATT&amp;CK technique mappings (<code className="font-mono">T1082</code>,{' '}
          <code className="font-mono">T1552</code>, <code className="font-mono">T1548</code>,{' '}
          <code className="font-mono">T1105</code>, <code className="font-mono">T1110</code>), tactic
          breakdowns, and risk distributions will aggregate dynamically as WebSocket events arrive (
          {streamStatus === 'open' ? 'ws://localhost:8000/ws/live-attacks connected' : 'stream connecting'}).
        </p>
      </section>
    );
  }

  const totalEvents = events.length;

  return (
    <div className="space-y-5">
      {/* Live KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'MITRE Techniques Observed', val: String(analytics.mitreRows.length) },
          { label: 'Active ATT&CK Tactics', val: String(analytics.tacticRows.length) },
          { label: 'Mean Risk Score', val: `${analytics.meanRisk} / 100` },
          { label: 'Peak Risk Score', val: `${analytics.peakRisk} / 100` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-[22px] border border-border bg-card p-4 text-card-foreground shadow-xs"
          >
            <div className="text-[11px] text-muted-foreground">{kpi.label}</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold text-foreground tabular-nums">
              {kpi.val}
            </div>
          </div>
        ))}
      </div>

      {/* MITRE ATT&CK Techniques table */}
      <section
        aria-label="MITRE ATT&CK techniques breakdown"
        className="rounded-[28px] border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <Crosshair className="size-4 text-cyan-500 dark:text-cyan-400" />
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                MITRE ATT&amp;CK Intelligence
              </h2>
              <p className="text-xs text-muted-foreground">
                Aggregated directly from {totalEvents} live WebSocket event{totalEvents === 1 ? '' : 's'}.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-border bg-muted/60 px-3 py-1 font-mono text-[11px] text-muted-foreground">
            {analytics.mitreRows.length} Technique IDs
          </span>
        </div>

        {analytics.mitreRows.length === 0 ? (
          <p className="mt-4 text-xs text-muted-foreground">
            No MITRE ATT&amp;CK technique IDs triggered in the current live events yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 font-mono text-[10.5px] uppercase tracking-[0.06em] text-muted-foreground">
                  <th className="px-3.5 py-2.5">MITRE ID</th>
                  <th className="px-3.5 py-2.5">Technique Name</th>
                  <th className="px-3.5 py-2.5">Tactic</th>
                  <th className="px-3.5 py-2.5">Hits</th>
                  <th className="px-3.5 py-2.5">Unique IPs</th>
                  <th className="px-3.5 py-2.5">Peak Risk</th>
                  <th className="px-3.5 py-2.5">Latest Signal</th>
                </tr>
              </thead>
              <tbody>
                {analytics.mitreRows.map((row) => (
                  <tr key={row.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-3.5 py-3 font-mono font-semibold text-violet-600 dark:text-violet-300">
                      {row.id}
                    </td>
                    <td className="px-3.5 py-3 font-medium text-foreground">{row.name}</td>
                    <td className="px-3.5 py-3">
                      <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 font-mono text-[10.5px] text-foreground">
                        {row.tactic}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 font-mono font-semibold text-foreground tabular-nums">
                      {row.count}
                    </td>
                    <td className="px-3.5 py-3 font-mono text-muted-foreground tabular-nums">
                      {row.ips.size}
                    </td>
                    <td className="px-3.5 py-3 font-mono text-amber-600 dark:text-amber-300 tabular-nums">
                      {row.peakRisk}/100
                    </td>
                    <td className="max-w-[220px] truncate px-3.5 py-3 font-mono text-[11px] text-muted-foreground">
                      {row.latestCommand || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Tactics + Classifications + Risk Distribution */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Tactics */}
        <section className="rounded-[28px] border border-border bg-card p-5 text-card-foreground shadow-sm">
          <h3 className="text-sm font-semibold text-foreground">MITRE Tactics Breakdown</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">Tactic frequency across live events</p>
          <div className="mt-4 space-y-3">
            {analytics.tacticRows.length === 0 ? (
              <p className="text-xs text-muted-foreground">No tactics mapped yet.</p>
            ) : (
              analytics.tacticRows.map(([tactic, count]) => {
                const pct = Math.round((count / totalEvents) * 100);
                return (
                  <div key={tactic} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">{tactic}</span>
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-violet-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Classifications */}
        <section className="rounded-[28px] border border-border bg-card p-5 text-card-foreground shadow-sm">
          <h3 className="text-sm font-semibold text-foreground">Attack Classifications</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">ML RandomForest behavior labels</p>
          <div className="mt-4 space-y-3">
            {analytics.classRows.map(([cls, count]) => {
              const pct = Math.round((count / totalEvents) * 100);
              return (
                <div key={cls} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate pr-2 font-medium text-foreground">{cls}</span>
                    <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-cyan-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Risk Score Distribution */}
        <section className="rounded-[28px] border border-border bg-card p-5 text-card-foreground shadow-sm">
          <div className="flex items-center gap-2">
            <ShieldAlert className="size-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-foreground">Risk Score Distribution</h3>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">0–100 composite risk buckets</p>
          <div className="mt-4 space-y-3">
            {RISK_BUCKETS.map((bucket) => {
              const count = analytics.bucketCounts[bucket.key];
              const pct = Math.round((count / totalEvents) * 100);
              return (
                <div key={bucket.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-medium ${bucket.text}`}>{bucket.label}</span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className={`h-full rounded-full ${bucket.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
