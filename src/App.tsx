import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { HoneypotCoverageSection } from './components/HoneypotCoverageSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { LiveActivitySection } from './components/LiveActivitySection';
import { ThreatMetricsSection } from './components/ThreatMetricsSection';
import { OrbitHero } from '@/components/ui/orbit-cards-hero';
import AnalyticsBentoDemo from '@/components/ui/analytics-bento-demo';
import { Dashboard } from '@/pages/Dashboard';
import type { TimeRange } from './data/mockTelemetry';

export function App() {
  const [prefersReducedSystem, setPrefersReducedSystem] = useState(
    () =>
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false),
  );
  const [reducedMotionOverride, setReducedMotionOverride] = useState(false);
  const [timeRange, setTimeRange] = useState<TimeRange>('1H');
  const [routePath, setRoutePath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );

  useEffect(() => {
    const onPop = () => setRoutePath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigateTo = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoutePath(path);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedSystem(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isReducedMotion = prefersReducedSystem || reducedMotionOverride;

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: isReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  if (routePath.startsWith('/dashboard')) {
    return (
      <MotionConfig reducedMotion={isReducedMotion ? 'always' : 'user'}>
        <Dashboard onNavigateHome={() => navigateTo('/')} />
      </MotionConfig>
    );
  }

  if (routePath.startsWith('/analytics-demo')) {
    return <AnalyticsBentoDemo />;
  }

  return (
    <MotionConfig reducedMotion={isReducedMotion ? 'always' : 'user'}>
      <div className="min-h-screen bg-[#F7F6F2] text-[#111315]">
        <main>
          {/* Preserved OrbitHero with Spectre navigation, CTAs, and reduced-motion support */}
          <OrbitHero
            brand="Spectre"
            titleLine1="See the threats."
            titleLine2="Understand the signal."
            subtitle={
              'Spectre deploys adaptive AI honeypots that detect, study,\nand respond to suspicious SSH and Telnet activity.'
            }
            primaryCta="Explore dashboard"
            secondaryCta="See how it works"
            primaryHref="/dashboard"
            secondaryHref="#how-it-works"
            onPrimaryAction={() => navigateTo('/dashboard')}
            onSecondaryAction={() => scrollToSection('how-it-works')}
            navLinks={[
              { label: 'Live Activity', href: '#live-activity', active: true },
              { label: 'Coverage', href: '#coverage' },
              { label: 'Metrics', href: '#threat-metrics' },
              { label: 'How It Works', href: '#how-it-works' },
            ]}
            topActionLabel="Open Dashboard"
            onTopAction={() => navigateTo('/dashboard')}
            leftCardTitle={'SSH session\ncaptured.'}
            leftCardBody={'Adaptive Ubuntu decoy\nengaged port 22.'}
            rightCardTitle={'Deception Index\n94.2 / 100.'}
            rightCardBody={'AI shells hold scans\n4m 18s average.'}
            badgeText="ADAPTIVE DECEPTION · SIMULATED SIGNAL ·"
            bottomLeftText={'Monitoring simulated\nRFC-5737 activity.'}
            bottomRightText={'Less noise.\nMore signal.'}
            still={isReducedMotion}
            ringSeconds={46}
          />

          {/* Responsive Mobile/Tablet Quick Section Nav & Reduced-Motion Bar */}
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-5 pt-2 pb-6 sm:px-8">
            <nav
              aria-label="Quick section jump"
              className="flex flex-wrap items-center gap-1.5 sm:hidden"
            >
              {[
                { id: 'live-activity', label: 'Live Activity' },
                { id: 'coverage', label: 'Coverage' },
                { id: 'threat-metrics', label: 'Metrics' },
                { id: 'how-it-works', label: 'How It Works' },
              ].map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-xs font-medium text-[#111315] shadow-xs"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#15803D]/25 bg-[#DCFCE7]/60 px-3 py-1 font-mono text-[10.5px] font-medium text-[#15803D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                SIMULATED DATA ONLY · NOT LIVE HONEYPOTS
              </span>
              <button
                type="button"
                onClick={() => setReducedMotionOverride((v) => !v)}
                aria-pressed={isReducedMotion}
                className="rounded-full border border-black/[0.08] bg-white px-3 py-1 font-mono text-[10.5px] font-medium text-[#111315] transition-colors hover:bg-[#EFEDE6]"
              >
                {isReducedMotion ? 'Motion: Reduced' : 'Motion: Standard'}
              </button>
            </div>
          </div>

          <LiveActivitySection />

          <HoneypotCoverageSection />

          <ThreatMetricsSection timeRange={timeRange} onChangeTimeRange={setTimeRange} />

          <HowItWorksSection />
        </main>

        <footer className="border-t border-black/[0.06] py-8">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-5 text-xs text-[#6B7075] sm:px-8">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#111315]">Spectre*</span>
              <span>·</span>
              <span>Adaptive Honeypot Intelligence (Simulated Mock Data)</span>
            </div>
            <div className="font-mono text-[11px]">
              RFC-5737 mock telemetry · Not connected to live attack traffic
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

export default App;
