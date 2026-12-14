import { useEffect, useState } from 'react';
import {
  Bell,
  Menu,
  Moon,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Sun,
  UserCheck,
} from 'lucide-react';
import {
  DASHBOARD_SECTION_LABELS,
  type BackendConnectionState,
  type BackendHealth,
  type DashboardNavId,
} from '@/types/honeypot';

interface HeaderProps {
  activeNav: DashboardNavId;
  connectionState: BackendConnectionState;
  health: BackendHealth | null;
  streamStatus: 'connecting' | 'open' | 'disconnected' | 'error';
  onRefreshBackend: () => void;
  onOpenMobileNav: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  notificationCount: number;
  notificationMessage: string;
}

export function Header({
  activeNav,
  connectionState,
  health,
  streamStatus,
  onRefreshBackend,
  onOpenMobileNav,
  isDark,
  onToggleTheme,
  notificationCount,
  notificationMessage,
}: HeaderProps) {
  const [clock, setClock] = useState(() => new Date());
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const currentSection = DASHBOARD_SECTION_LABELS[activeNav] ?? 'Overview';

  const dateTimeLabel = clock.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const liveBadge =
    streamStatus === 'open'
      ? {
          dot: 'bg-emerald-500 animate-pulse',
          border: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
          label: 'Live Stream Connected',
        }
      : connectionState === 'checking' || streamStatus === 'connecting'
        ? {
            dot: 'bg-amber-400 animate-pulse',
            border: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300',
            label: 'Connecting Stream…',
          }
        : {
            dot: 'bg-rose-500',
            border: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300',
            label: 'Backend Disconnected',
          };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Left: Mobile drawer button + Brand Title & Breadcrumb */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-muted lg:hidden"
          >
            <Menu className="size-4" />
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-cyan-600 dark:text-cyan-400">
                ADAPTIVE THREAT MATRIX
              </span>
              <span className="text-muted-foreground/50">/</span>
              <span className="text-xs font-medium text-foreground">{currentSection}</span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                {dateTimeLabel} UTC
              </span>
              <span className="hidden sm:inline text-muted-foreground/40">•</span>
              <span className="hidden items-center gap-1 sm:inline-flex">
                {connectionState === 'connected' && health ? (
                  <>
                    <ShieldCheck className="size-3.5 text-emerald-500" />
                    <span>
                      Health OK ({health.activeNodes} nodes · {health.ingestionQueueDepth} queued)
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldOff className="size-3.5 text-rose-400" />
                    <span>API Health: Unavailable</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Live status pill, Controls, Profile */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10.5px] font-medium ${liveBadge.border}`}
          >
            <span className={`size-1.5 rounded-full ${liveBadge.dot}`} />
            {liveBadge.label}
          </span>

          <button
            type="button"
            onClick={onRefreshBackend}
            aria-label="Retry backend health check"
            title="Retry backend connection"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <RefreshCw className={`size-3.5 ${connectionState === 'checking' ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark command theme'}
            title={isDark ? 'Light theme' : 'Dark theme'}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {isDark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-expanded={notifOpen}
              aria-label="System notifications"
              className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Bell className="size-3.5" />
              {notificationCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-cyan-500 px-1 font-mono text-[9px] font-bold text-slate-950">
                  {notificationCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                role="region"
                aria-label="Notification details"
                className="absolute right-0 mt-2 w-72 rounded-2xl border border-border bg-popover p-3.5 text-xs text-popover-foreground shadow-xl"
              >
                <div className="flex items-center justify-between font-medium text-foreground">
                  <span>System Notices</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    Close
                  </button>
                </div>
                <p className="mt-2 leading-relaxed text-muted-foreground">{notificationMessage}</p>
              </div>
            )}
          </div>

          {/* Operator profile chip */}
          <div className="hidden items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-1.5 sm:flex">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-500 dark:text-cyan-400">
              <UserCheck className="size-3" />
            </span>
            <span className="text-xs font-medium text-foreground">SecOps Lead</span>
          </div>
        </div>
      </div>
    </header>
  );
}
