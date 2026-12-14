import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Bell,
  ChevronDown,
  LayoutGrid,
  Menu,
  Radio,
  Settings,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import type { NavSection, UiViewState } from '../data/mockTelemetry';

interface HeaderNavProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  viewState: UiViewState;
  onChangeViewState: (state: UiViewState) => void;
  isStreamPaused: boolean;
  onOpenQuarantine: () => void;
  criticalCount: number;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'activity', label: 'Live Activity', icon: Activity },
  { id: 'intel', label: 'Threat Intel', icon: ShieldAlert },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function HeaderNav({
  activeNav,
  onSelectNav,
  viewState,
  onChangeViewState,
  isStreamPaused,
  onOpenQuarantine,
  criticalCount,
}: HeaderNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#06090F]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <div className="flex items-center gap-3">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onSelectNav('overview');
            }}
            className="group flex items-center gap-2.5 rounded-lg p-1 text-left transition-colors hover:bg-slate-900/60"
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10 shadow-[0_0_20px_rgba(34,211,238,0.12)]">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="text-cyan-300 transition-transform duration-200 group-active:scale-95"
              >
                <path
                  d="M12 2.5L20 6.8V12.6C20 17.3 16.5 20.9 12 22C7.5 20.9 4 17.3 4 12.6V6.8L12 2.5Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  fill="rgba(34,211,238,0.08)"
                />
                <circle cx="12" cy="11.5" r="2.2" fill="#22D3EE" />
                <path
                  d="M12 6.5V9.3M12 13.7V16.8M7.5 11.5H9.8M14.2 11.5H16.5"
                  stroke="#22D3EE"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="shrink-0">
              <div className="flex items-center gap-1.5 whitespace-nowrap font-[var(--font-display)] text-sm font-semibold tracking-tight text-slate-100">
                <span>SPECTRE</span>
                <span className="text-cyan-400">//</span>
                <span>AI</span>
              </div>
              <p className="whitespace-nowrap text-[11px] font-medium tracking-wide text-slate-400">
                Adaptive Honeypot Mesh
              </p>
            </div>
          </a>

          {/* Primary Desktop Nav */}
          <nav
            aria-label="Primary"
            className="ml-4 hidden items-center gap-1 rounded-xl border border-slate-800/80 bg-[#0B111C]/90 p-1 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'text-slate-50'
                      : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="spectre-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg border border-cyan-400/25 bg-slate-800/90 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                    />
                  )}
                  <Icon className={`relative z-10 h-3.5 w-3.5 ${isActive ? 'text-cyan-400' : ''}`} />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right Controls: Simulation Status, UI State Switcher, Alerts & Profile */}
        <div className="flex items-center gap-2.5">
          {/* UI Preview State Switcher (for testing Live / Loading / Empty states) */}
          <div
            role="group"
            aria-label="Dashboard view state preview"
            className="hidden items-center gap-0.5 rounded-lg border border-slate-800 bg-[#0B111C] p-0.5 md:flex"
          >
            {(['live', 'loading', 'empty'] as UiViewState[]).map((stateOption) => {
              const selected = viewState === stateOption;
              return (
                <button
                  key={stateOption}
                  type="button"
                  onClick={() => onChangeViewState(stateOption)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors ${
                    selected
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {stateOption}
                </button>
              );
            })}
          </div>

          {/* Connection / Simulation Status Indicator */}
          <div
            title="Mock telemetry stream active. Not connected to live attack traffic."
            className="hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs sm:flex"
          >
            <span className="relative flex h-2 w-2">
              {!isStreamPaused && viewState === 'live' && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  isStreamPaused ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
              />
            </span>
            <Radio className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-mono text-[11px] font-medium text-emerald-300">
              {isStreamPaused ? 'SIM // PAUSED' : 'SIM // MOCK STREAM'}
            </span>
          </div>

          {/* Quick Critical Alert Trigger */}
          <button
            type="button"
            onClick={onOpenQuarantine}
            aria-label={`Review ${criticalCount} critical simulated alerts`}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#0B111C] text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-900 hover:text-slate-100"
          >
            <Bell className="h-4 w-4" />
            {criticalCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-semibold text-white">
                {criticalCount}
              </span>
            )}
          </button>

          {/* Operator Profile */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-expanded={profileOpen}
              className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0B111C] py-1 pr-2.5 pl-1.5 text-left transition-colors hover:border-slate-700 hover:bg-slate-900"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-cyan-500/30 to-slate-800 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-400/30">
                AV
              </div>
              <div className="hidden whitespace-nowrap text-left sm:block">
                <div className="text-xs font-medium leading-none text-slate-100">A. Vance</div>
                <div className="mt-0.5 text-[10px] leading-none text-slate-400">SecOps Lead</div>
              </div>
              <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-800 bg-[#0B111C] p-2 shadow-2xl"
                >
                  <div className="border-b border-slate-800/80 px-2.5 py-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-100">
                      <User className="h-3.5 w-3.5 text-cyan-400" />
                      <span>Alex Vance</span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-slate-400">
                      Workspace: Lab-Mesh-Sandbox
                    </p>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectNav('settings');
                        setProfileOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white"
                    >
                      <span>Mesh Preferences</span>
                      <span className="font-mono text-[10px] text-slate-500">v4.2</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeViewState(viewState === 'live' ? 'empty' : 'live');
                        setProfileOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white"
                    >
                      <span>Toggle Empty Preview</span>
                      <span className="font-mono text-[10px] text-cyan-400">QA</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#0B111C] text-slate-300 hover:bg-slate-900 lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Tablet/Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-slate-800/80 bg-[#080D16] lg:hidden"
          >
            <div className="space-y-3 px-4 py-3">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectNav(item.id);
                        setMobileOpen(false);
                      }}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        isActive
                          ? 'border-cyan-400/30 bg-cyan-500/10 text-cyan-200'
                          : 'border-slate-800 bg-[#0B111C] text-slate-300 hover:bg-slate-900'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
                <span className="font-mono text-[11px] text-emerald-300">
                  ● SIMULATED MOCK STREAM
                </span>
                <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B111C] p-0.5">
                  {(['live', 'loading', 'empty'] as UiViewState[]).map((stateOption) => (
                    <button
                      key={stateOption}
                      type="button"
                      onClick={() => onChangeViewState(stateOption)}
                      className={`rounded-md px-2 py-1 text-[11px] capitalize ${
                        viewState === stateOption
                          ? 'bg-slate-800 text-cyan-300'
                          : 'text-slate-400'
                      }`}
                    >
                      {stateOption}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
