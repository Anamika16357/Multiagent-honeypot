import {
  Activity,
  ArrowLeft,
  Bot,
  ChevronLeft,
  ChevronRight,
  FileBarChart2,
  LayoutDashboard,
  Radio,
  Radar,
  Settings,
  ShieldAlert,
  Terminal,
  X,
} from 'lucide-react';
import type { BackendConnectionState, DashboardNavId } from '@/types/honeypot';

interface NavItemConfig {
  id: DashboardNavId;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}

const DASHBOARD_NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'monitoring', label: 'Live Monitoring', icon: Activity },
  { id: 'intelligence', label: 'Attack Intelligence', icon: Radar },
  { id: 'sessions', label: 'Attacker Sessions', icon: Radio },
  { id: 'commands', label: 'Command Analysis', icon: Terminal },
  { id: 'agents', label: 'AI Agents', icon: Bot },
  { id: 'defense', label: 'Adaptive Defense', icon: ShieldAlert },
  { id: 'reports', label: 'Threat Reports', icon: FileBarChart2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  activeNav: DashboardNavId;
  onSelectNav: (id: DashboardNavId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  connectionState: BackendConnectionState;
  activeNodesCount: number;
  onNavigateHome: () => void;
}

export function Sidebar({
  activeNav,
  onSelectNav,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  connectionState,
  activeNodesCount,
  onNavigateHome,
}: SidebarProps) {
  const statusDot =
    connectionState === 'connected'
      ? 'bg-emerald-500'
      : connectionState === 'checking'
        ? 'bg-amber-400 animate-pulse'
        : 'bg-rose-500/80';

  const statusText =
    connectionState === 'connected'
      ? `API Online · ${activeNodesCount} Decoys`
      : connectionState === 'checking'
        ? 'Checking Backend…'
        : 'Backend Offline';

  const navBody = (isMobileDrawer: boolean) => {
    const isCollapsed = !isMobileDrawer && collapsed;
    return (
      <div className="flex h-full flex-col justify-between bg-card/95 text-card-foreground">
        <div>
          {/* Brand row */}
          <div className="flex h-16 items-center justify-between border-b border-border px-4">
            <div className={`flex items-center gap-2.5 overflow-hidden ${isCollapsed ? 'justify-center' : ''}`}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-500 dark:text-cyan-400">
                <svg viewBox="0 0 20 20" className="size-4" fill="none" aria-hidden="true">
                  <path
                    d="M10 2.2 16.8 6v8L10 17.8 3.2 14V6L10 2.2Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <circle cx="10" cy="10" r="2.2" fill="currentColor" />
                </svg>
              </span>
              {!isCollapsed && (
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold tracking-[0.12em] uppercase text-foreground">
                    Threat Matrix
                  </div>
                  <div className="truncate font-mono text-[10px] text-muted-foreground">
                    Spectre SOC v2
                  </div>
                </div>
              )}
            </div>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation drawer"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden h-7 w-7 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:flex"
              >
                {collapsed ? <ChevronRight className="size-3.5" /> : <ChevronLeft className="size-3.5" />}
              </button>
            )}
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Dashboard sections" className="space-y-1 p-3">
            {DASHBOARD_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectNav(item.id);
                    if (isMobileDrawer) onCloseMobile();
                  }}
                  title={isCollapsed ? item.label : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-150 ${
                    isActive
                      ? 'bg-cyan-500/12 text-foreground ring-1 ring-cyan-500/25'
                      : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                  } ${isCollapsed ? 'justify-center px-2' : ''}`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-cyan-400"
                    />
                  )}
                  <Icon
                    className={`size-4 shrink-0 transition-colors ${
                      isActive ? 'text-cyan-500 dark:text-cyan-400' : 'text-muted-foreground group-hover:text-foreground'
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer: return home + system status */}
        <div className="space-y-2.5 border-t border-border p-3">
          <button
            type="button"
            onClick={onNavigateHome}
            title={isCollapsed ? 'Return to Spectre Homepage' : undefined}
            className={`flex w-full items-center gap-2.5 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground ${
              isCollapsed ? 'justify-center px-2' : ''
            }`}
          >
            <ArrowLeft className="size-3.5 shrink-0" />
            {!isCollapsed && <span>Spectre Editorial Home</span>}
          </button>

          <div
            className={`flex items-center gap-2.5 rounded-xl border border-border bg-background/60 px-3 py-2.5 ${
              isCollapsed ? 'justify-center px-2' : ''
            }`}
          >
            <span className={`size-2 shrink-0 rounded-full ${statusDot}`} />
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="truncate font-mono text-[11px] font-medium text-foreground">
                  {statusText}
                </div>
                <div className="truncate text-[10px] text-muted-foreground">
                  {connectionState === 'connected'
                    ? 'Telemetry synchronized'
                    : 'No fabricated data active'}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-border transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{navBody(false)}</div>
      </aside>

      {/* Mobile / Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-[268px] border-r border-border shadow-2xl">
            {navBody(true)}
          </div>
        </div>
      )}
    </>
  );
}
