import { useState } from 'react';
import { Download, FileText, Radio, Save } from 'lucide-react';
import { AttackerSessionsView } from '@/components/dashboard/AttackerSessionsView';
import { AttackIntelligenceView } from '@/components/dashboard/AttackIntelligenceView';
import { AttackOverview } from '@/components/dashboard/AttackOverview';
import { CommandAnalysisView } from '@/components/dashboard/CommandAnalysisView';
import { Header } from '@/components/dashboard/Header';
import { Sidebar } from '@/components/dashboard/Sidebar';
import { useHoneypotDashboard } from '@/hooks/useHoneypotDashboard';
import { AgentsPage } from '@/pages/Agents';
import { DefensePage } from '@/pages/Defense';
import { MonitoringPage } from '@/pages/Monitoring';
import type { BackendConfig, DashboardNavId } from '@/types/honeypot';

interface DashboardProps {
  initialNav?: DashboardNavId;
  onNavigateHome: () => void;
}

export function Dashboard({ initialNav = 'overview', onNavigateHome }: DashboardProps) {
  const [activeNav, setActiveNav] = useState<DashboardNavId>(initialNav);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const {
    config,
    updateConfig,
    connectionState,
    connectionMessage,
    health,
    isLoading,
    refreshBackend,
    activeSnapshot,
    activeEvents,
    streamStatus,
    streamDetail,
    streamPaused,
    bufferedCount,
    toggleStreamPause,
    handleDefenseDecision,
    authNotice,
    clearAuthNotice,
  } = useHoneypotDashboard();

  const [draftConfig, setDraftConfig] = useState<BackendConfig>(config);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const handleExportReport = () => {
    if (activeEvents.length === 0) return;
    const blob = new Blob([JSON.stringify(activeSnapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'adaptive-threat-matrix-live-report.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const pendingRecommendations = activeSnapshot.defense.recommendations.filter(
    (r) => r.status === 'Pending Authorization',
  ).length;

  return (
    <div className={isDark ? 'dark' : ''}>
      <div className="command-dot-grid flex min-h-screen bg-background text-foreground">
        <Sidebar
          activeNav={activeNav}
          onSelectNav={setActiveNav}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          connectionState={connectionState}
          activeNodesCount={health?.activeNodes ?? 0}
          onNavigateHome={onNavigateHome}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            activeNav={activeNav}
            connectionState={connectionState}
            health={health}
            streamStatus={streamStatus}
            onRefreshBackend={() => {
              void refreshBackend();
            }}
            onOpenMobileNav={() => setMobileOpen(true)}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            notificationCount={pendingRecommendations || (connectionState === 'disconnected' ? 1 : 0)}
            notificationMessage={
              connectionState === 'connected'
                ? activeEvents.length === 0
                  ? 'Waiting for live Cowrie attacks on ws://localhost:8000/ws/live-attacks.'
                  : `${pendingRecommendations} adaptive defense recommendations awaiting operator review.`
                : `Backend check: ${connectionMessage}`
            }
          />

          <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-6 px-4 py-6 sm:px-6">
            {activeNav === 'overview' && (
              <AttackOverview
                snapshot={activeSnapshot}
                connectionState={connectionState}
                streamStatus={streamStatus}
                isLoading={isLoading}
              />
            )}

            {activeNav === 'monitoring' && (
              <MonitoringPage
                events={activeEvents}
                connectionState={connectionState}
                streamStatus={streamStatus}
                streamDetail={streamDetail}
                isPaused={streamPaused}
                bufferedCount={bufferedCount}
                isLoading={isLoading}
                onTogglePause={toggleStreamPause}
                selectedEventId={selectedEventId}
                onSelectEventId={setSelectedEventId}
              />
            )}

            {activeNav === 'intelligence' && (
              <AttackIntelligenceView
                events={activeEvents}
                streamStatus={streamStatus}
                isLoading={isLoading}
              />
            )}

            {activeNav === 'sessions' && (
              <AttackerSessionsView
                events={activeEvents}
                streamStatus={streamStatus}
                isLoading={isLoading}
              />
            )}

            {activeNav === 'commands' && (
              <CommandAnalysisView
                events={activeEvents}
                selectedEventId={selectedEventId}
                onSelectEventId={setSelectedEventId}
                streamStatus={streamStatus}
                isLoading={isLoading}
              />
            )}

            {activeNav === 'agents' && (
              <AgentsPage
                agents={activeSnapshot.agents}
                connectionState={connectionState}
                hasLiveEvents={activeEvents.length > 0}
                isLoading={isLoading}
              />
            )}

            {activeNav === 'defense' && (
              <DefensePage
                defense={activeSnapshot.defense}
                connectionState={connectionState}
                hasLiveEvents={activeEvents.length > 0}
                authNotice={authNotice}
                onDismissNotice={clearAuthNotice}
                onDecision={(id, decision) => {
                  void handleDefenseDecision(id, decision);
                }}
              />
            )}

            {activeNav === 'reports' && (
              <section className="rounded-[28px] border border-border bg-card p-6 text-card-foreground shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                  <div className="flex items-center gap-2.5">
                    <FileText className="size-5 text-cyan-500 dark:text-cyan-400" />
                    <div>
                      <h2 className="text-lg font-semibold text-foreground">
                        Threat Reports &amp; Live Audit Bundles
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Export live Cowrie attack telemetry, MITRE mappings, and 6-agent findings.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={activeEvents.length === 0}
                    onClick={handleExportReport}
                    className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Download className="size-3.5" />
                    Export Live JSON Report
                  </button>
                </div>

                {activeEvents.length === 0 ? (
                  <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center">
                    <Radio className="size-6 text-emerald-500 animate-pulse" />
                    <h3 className="mt-3 text-sm font-semibold text-foreground">
                      Waiting for live Cowrie attacks...
                    </h3>
                    <p className="mt-1.5 max-w-md text-xs text-muted-foreground">
                      0 live events captured in this session. Threat reports unlock as soon as real
                      attacks arrive over <code className="font-mono">ws://localhost:8000/ws/live-attacks</code>.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { label: 'Live Events Captured', val: String(activeEvents.length) },
                      {
                        label: 'Unique Source IPs',
                        val: String(new Set(activeEvents.map((e) => e.sourceIp)).size),
                      },
                      {
                        label: 'Blocked Sources',
                        val: String(activeSnapshot.summaryHighlights.blockedSources),
                      },
                      {
                        label: 'Critical / High Threats',
                        val: String(
                          activeEvents.filter(
                            (e) => e.severity === 'Critical' || e.severity === 'High',
                          ).length,
                        ),
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-2xl border border-border bg-background/60 p-4"
                      >
                        <div className="text-[11px] text-muted-foreground">{stat.label}</div>
                        <div className="mt-1 font-mono text-2xl font-semibold text-foreground tabular-nums">
                          {stat.val}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeNav === 'settings' && (
              <section className="rounded-[28px] border border-border bg-card p-6 text-card-foreground shadow-sm">
                <h2 className="text-lg font-semibold text-foreground">
                  Backend &amp; Telemetry Settings
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Configure the honeypot API base URL and WebSocket or Server-Sent Events endpoint.
                </p>

                <form
                  className="mt-5 max-w-2xl space-y-4 text-xs"
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateConfig(draftConfig);
                    setSettingsSavedMsg('Endpoint settings saved. Probing backend…');
                    void refreshBackend();
                  }}
                >
                  <div>
                    <label htmlFor="api-base-url" className="block font-medium text-foreground">
                      REST API Base URL
                    </label>
                    <input
                      id="api-base-url"
                      type="text"
                      value={draftConfig.apiBaseUrl}
                      onChange={(e) => setDraftConfig({ ...draftConfig, apiBaseUrl: e.target.value })}
                      className="mt-1.5 h-9 w-full rounded-xl border border-border bg-background px-3 font-mono text-foreground"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="stream-transport" className="block font-medium text-foreground">
                        Stream Transport
                      </label>
                      <select
                        id="stream-transport"
                        value={draftConfig.streamTransport}
                        onChange={(e) =>
                          setDraftConfig({
                            ...draftConfig,
                            streamTransport: e.target.value as 'sse' | 'websocket',
                          })
                        }
                        className="mt-1.5 h-9 w-full rounded-xl border border-border bg-background px-3 font-mono text-foreground"
                      >
                        <option value="websocket">WebSocket (WS / WSS)</option>
                        <option value="sse">Server-Sent Events (SSE)</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="stream-url" className="block font-medium text-foreground">
                        {draftConfig.streamTransport === 'websocket' ? 'WebSocket URL' : 'SSE Stream URL'}
                      </label>
                      <input
                        id="stream-url"
                        type="text"
                        value={
                          draftConfig.streamTransport === 'websocket'
                            ? draftConfig.wsUrl
                            : draftConfig.sseUrl
                        }
                        placeholder="ws://localhost:8000/ws/live-attacks"
                        onChange={(e) =>
                          setDraftConfig(
                            draftConfig.streamTransport === 'websocket'
                              ? { ...draftConfig, wsUrl: e.target.value }
                              : { ...draftConfig, sseUrl: e.target.value },
                          )
                        }
                        className="mt-1.5 h-9 w-full rounded-xl border border-border bg-background px-3 font-mono text-foreground"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400"
                    >
                      <Save className="size-3.5" />
                      Save &amp; Probe Backend
                    </button>
                    {settingsSavedMsg && (
                      <span className="font-mono text-[11px] text-cyan-600 dark:text-cyan-400">
                        {settingsSavedMsg}
                      </span>
                    )}
                  </div>
                </form>
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
