import {
  AlertCircle,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sliders,
  XCircle,
} from 'lucide-react';
import type { AdaptiveDefenseState, BackendConnectionState } from '@/types/honeypot';

interface AdaptiveDefenseProps {
  defense: AdaptiveDefenseState;
  connectionState: BackendConnectionState;
  hasLiveEvents: boolean;
  authNotice: { kind: 'error' | 'info'; message: string } | null;
  onDismissNotice: () => void;
  onDecision: (recommendationId: string, decision: 'authorize' | 'reject') => void;
}

export function AdaptiveDefense({
  defense,
  connectionState,
  hasLiveEvents,
  authNotice,
  onDismissNotice,
  onDecision,
}: AdaptiveDefenseProps) {
  const isEmpty =
    !hasLiveEvents &&
    defense.configs.length === 0 &&
    defense.recommendations.length === 0 &&
    defense.executedResponses.length === 0;

  if (connectionState !== 'connected' && isEmpty) {
    return (
      <section className="rounded-[28px] border border-border bg-card p-8 text-center text-card-foreground">
        <Lock className="mx-auto size-7 text-muted-foreground" />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Waiting for live Cowrie attacks...
        </h2>
        <p className="mx-auto mt-1.5 max-w-lg text-xs text-muted-foreground">
          Adaptive defense controls activate automatically when the FastAPI backend is connected and real Cowrie threats trigger Q-Learning decoy rotations or containment.
        </p>
      </section>
    );
  }

  if (isEmpty) {
    return (
      <section className="rounded-[28px] border border-dashed border-border bg-card p-10 text-center text-card-foreground">
        <ShieldCheck className="mx-auto size-7 text-emerald-500" />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Waiting for live Cowrie attacks...
        </h2>
        <p className="mx-auto mt-1.5 max-w-lg text-xs text-muted-foreground">
          Q-Learning decoy controller and automated containment thresholds (<code className="font-mono">ml_probability &gt;= 0.90</code> or <code className="font-mono">risk_score &gt;= 85</code>) are armed. Proposals and executed rotations will appear here when live events arrive.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {authNotice && (
        <div
          role="status"
          className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
            authNotice.kind === 'error'
              ? 'border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300'
              : 'border-cyan-500/35 bg-cyan-500/12 text-cyan-800 dark:text-cyan-200'
          }`}
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{authNotice.message}</span>
          </div>
          <button
            type="button"
            onClick={onDismissNotice}
            className="text-[11px] font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Current Honeypot Configurations & Detected Behaviour */}
      <section className="rounded-[28px] border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <Sliders className="size-4 text-cyan-500 dark:text-cyan-400" />
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Active Honeypot Configuration & Detected Behaviour
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10.5px] text-emerald-600 dark:text-emerald-400">
            <Lock className="size-3" />
            Backend Authorization Gate Enforced
          </span>
        </div>

        <p className="mt-4 rounded-2xl border border-border bg-muted/35 p-3.5 text-xs leading-relaxed text-foreground">
          <strong className="font-mono text-[11px] uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
            Detected Behaviour:{' '}
          </strong>
          {defense.detectedBehaviourSummary}
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {defense.configs.map((cfg) => (
            <div
              key={cfg.id}
              className="rounded-2xl border border-border bg-background/60 p-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-foreground">{cfg.nodeName}</span>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                  {cfg.status}
                </span>
              </div>
              <div className="mt-2.5 space-y-1 text-muted-foreground">
                <div className="truncate font-mono text-[11px] text-foreground">
                  {cfg.personaBanner}
                </div>
                <div>
                  Protocol: <span className="font-mono text-foreground">{cfg.protocol}</span> · Tarpit:{' '}
                  <span className="font-mono text-foreground">{cfg.tarpitDelayMs}ms</span>
                </div>
                <div>Policy: {cfg.isolationPolicy}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Strictly separated AI Recommendations vs Executed Responses */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Column 1: AI-Generated Recommendations (Unapplied until authorized) */}
        <section
          aria-label="AI-generated response recommendations"
          className="rounded-[28px] border border-violet-500/25 bg-card p-5 text-card-foreground shadow-sm sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-violet-500 dark:text-violet-400">
                AI Recommendations · Advisory Only
              </span>
              <h3 className="mt-0.5 text-base font-semibold text-foreground">
                Pending Operator Authorization
              </h3>
            </div>
            <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 font-mono text-[11px] text-violet-600 dark:text-violet-300">
              {defense.recommendations.length} Proposals
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {defense.recommendations.map((rec) => (
              <div
                key={rec.id}
                className="rounded-2xl border border-border bg-background/60 p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {rec.createdAt} · {rec.targetScope}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                      rec.status === 'Authorized'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : rec.status === 'Rejected'
                          ? 'bg-rose-500/15 text-rose-400'
                          : 'bg-amber-500/15 text-amber-500'
                    }`}
                  >
                    {rec.status}
                  </span>
                </div>

                <div className="mt-2 font-semibold text-foreground">{rec.proposedAction}</div>
                <p className="mt-1 text-muted-foreground">
                  Trigger: {rec.detectedBehaviour} — {rec.rationale}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="font-mono text-[10.5px] text-muted-foreground">
                    Impact: {rec.impactLevel} · Manual Gate Required
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onDecision(rec.id, 'reject')}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/60 px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <XCircle className="size-3.5" />
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecision(rec.id, 'authorize')}
                      className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-[11px] font-semibold text-slate-950 transition-colors hover:bg-cyan-400"
                    >
                      <CheckCircle2 className="size-3.5" />
                      Authorize Backend Action
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Column 2: Actual Executed Adaptation Events */}
        <section
          aria-label="Executed adaptive defense responses"
          className="rounded-[28px] border border-emerald-500/25 bg-card p-5 text-card-foreground shadow-sm sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-emerald-500 dark:text-emerald-400">
                Executed Responses · Audit Log
              </span>
              <h3 className="mt-0.5 text-base font-semibold text-foreground">
                Verified Backend Adaptations
              </h3>
            </div>
            <ShieldCheck className="size-5 text-emerald-500" />
          </div>

          <div className="mt-4 space-y-3">
            {defense.executedResponses.map((evt) => (
              <div
                key={evt.id}
                className="rounded-2xl border border-border bg-background/60 p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-muted-foreground">{evt.executedAt}</span>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {evt.responseStatus}
                  </span>
                </div>
                <div className="mt-2 font-medium text-foreground">{evt.action}</div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-muted-foreground">
                  <span>Scope: {evt.targetScope}</span>
                  <span>
                    Authorized by {evt.authorizedBy} ({evt.triggerSource})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
