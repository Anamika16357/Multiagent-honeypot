import { useState } from 'react';
import { Bot, CheckCircle2, Clock, Cpu, X } from 'lucide-react';
import type { AgentStatus, AiAgentRecord, BackendConnectionState } from '@/types/honeypot';

interface AgentMonitoringProps {
  agents: AiAgentRecord[];
  connectionState: BackendConnectionState;
  hasLiveEvents: boolean;
  isLoading: boolean;
  compact?: boolean;
}

const AGENT_STATUS_STYLES: Record<AgentStatus, { badge: string; dot: string }> = {
  Running: {
    badge: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
    dot: 'bg-emerald-500',
  },
  Processing: {
    badge: 'border-cyan-500/30 bg-cyan-500/12 text-cyan-600 dark:text-cyan-400',
    dot: 'bg-cyan-400 animate-pulse',
  },
  Idle: {
    badge: 'border-border bg-muted text-muted-foreground',
    dot: 'bg-slate-400',
  },
  Error: {
    badge: 'border-rose-500/35 bg-rose-500/15 text-rose-500 dark:text-rose-300',
    dot: 'bg-rose-500',
  },
  Offline: {
    badge: 'border-border bg-muted/60 text-muted-foreground',
    dot: 'bg-zinc-500',
  },
};

const REQUIRED_AGENT_NAMES = [
  'Log Analysis Agent',
  'Threat Detection Agent',
  'Attacker Behaviour Analysis Agent',
  'Command Classification Agent',
  'Risk Assessment Agent',
  'Adaptive Response Agent',
];

export function AgentMonitoring({
  agents,
  connectionState,
  hasLiveEvents,
  isLoading,
  compact = false,
}: AgentMonitoringProps) {
  const [selectedAgent, setSelectedAgent] = useState<AiAgentRecord | null>(null);

  const isUnavailable = connectionState !== 'connected' && agents.length === 0;

  if (isLoading && agents.length === 0) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-44 animate-pulse rounded-[24px] border border-border bg-card p-5" />
        ))}
      </div>
    );
  }

  return (
    <section
      aria-label="AI security agents monitoring"
      className="rounded-[28px] border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            AI Agent Pipeline
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Inspect telemetry ingestion, intent classification, risk scoring, and adaptive policy planners.
          </p>
        </div>
        <span className="font-mono text-xs text-muted-foreground">
          {isUnavailable ? '0 / 6 Online (Backend Offline)' : `${agents.length} / 6 Agents Armed`}
        </span>
      </div>

      {!hasLiveEvents && !isUnavailable && (
        <div className="mt-4 rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Waiting for live Cowrie attacks...</span> Agent counters are initialized at <code className="font-mono">0</code> until real events arrive on <code className="font-mono">ws://localhost:8000/ws/live-attacks</code>.
        </div>
      )}

      {isUnavailable ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {REQUIRED_AGENT_NAMES.map((name) => (
            <div
              key={name}
              className="flex flex-col justify-between rounded-2xl border border-dashed border-border bg-muted/20 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bot className="size-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">{name}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-zinc-500" />
                  Offline
                </span>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Waiting for live Cowrie attacks...
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className={`mt-5 grid gap-4 md:grid-cols-2 ${compact ? 'xl:grid-cols-3' : 'xl:grid-cols-3'}`}>
          {agents.map((agent) => {
            const st = AGENT_STATUS_STYLES[agent.status];
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedAgent(agent)}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-background/60 p-4 text-left transition-all duration-150 hover:border-cyan-500/40 hover:bg-muted/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-cyan-500 dark:text-cyan-400">
                        <Bot className="size-4" />
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-foreground group-hover:text-cyan-500 dark:group-hover:text-cyan-400">
                          {agent.name}
                        </div>
                        <div className="font-mono text-[10.5px] text-muted-foreground">
                          {agent.lastExecution ? `Last run ${agent.lastExecution}` : 'No runs reported'}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${st.badge}`}
                    >
                      <span className={`size-1.5 rounded-full ${st.dot}`} />
                      {agent.status}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {agent.latestAnalysis}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 font-mono text-[11px]">
                  <span className="text-muted-foreground">
                    Processed: <strong className="text-foreground tabular-nums">{agent.eventsProcessed.toLocaleString('en-US')}</strong>
                  </span>
                  {typeof agent.confidenceScore === 'number' ? (
                    <span className="text-emerald-600 dark:text-emerald-400">
                      Conf {agent.confidenceScore}%
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Click for trace</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Agent Detail Drawer / Panel */}
      {selectedAgent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="agent-detail-heading"
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setSelectedAgent(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-full max-w-lg flex-col justify-between overflow-y-auto border-l border-border bg-card p-6 text-card-foreground shadow-2xl">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-cyan-500 dark:text-cyan-400">
                    AI Agent Telemetry Inspection
                  </span>
                  <h3 id="agent-detail-heading" className="mt-1 text-xl font-semibold text-foreground">
                    {selectedAgent.name}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">{selectedAgent.role}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAgent(null)}
                  aria-label="Close agent details"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-muted/40 p-3">
                  <div className="text-[11px] text-muted-foreground">Status</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-foreground">
                    {selectedAgent.status}
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-muted/40 p-3">
                  <div className="text-[11px] text-muted-foreground">Events Processed</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-foreground tabular-nums">
                    {selectedAgent.eventsProcessed.toLocaleString('en-US')}
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-muted/40 p-3">
                  <div className="text-[11px] text-muted-foreground">Confidence</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-emerald-500">
                    {typeof selectedAgent.confidenceScore === 'number'
                      ? `${selectedAgent.confidenceScore}%`
                      : 'Not reported'}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-background/60 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <CheckCircle2 className="size-4 text-emerald-500" />
                  Latest Analysis
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {selectedAgent.latestAnalysis}
                </p>
                <div className="mt-3 flex flex-wrap gap-3 font-mono text-[10.5px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Cpu className="size-3" /> {selectedAgent.modelName ?? 'backend-agent'}
                  </span>
                  {selectedAgent.latencyMs && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" /> {selectedAgent.latencyMs}ms median
                    </span>
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  Recent Structured Findings ({selectedAgent.findings.length})
                </h4>
                <div className="mt-3 space-y-2.5">
                  {selectedAgent.findings.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                      No findings emitted in the current window.
                    </div>
                  ) : (
                    selectedAgent.findings.map((finding) => (
                      <div
                        key={finding.id}
                        className="rounded-xl border border-border bg-background/60 p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                          <span className="text-muted-foreground">{finding.timestamp}</span>
                          {finding.metricTag && (
                            <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-cyan-600 dark:text-cyan-400">
                              {finding.metricTag}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 leading-relaxed text-foreground">{finding.summary}</p>
                        {finding.targetIp && (
                          <div className="mt-1.5 font-mono text-[10.5px] text-muted-foreground">
                            Source IP: {finding.targetIp}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setSelectedAgent(null)}
                className="rounded-xl border border-border bg-muted px-4 py-2 text-xs font-medium text-foreground hover:bg-muted/80"
              >
                Close Panel
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
