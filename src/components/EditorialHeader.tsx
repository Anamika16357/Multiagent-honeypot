import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';

export type EditorialNavId = 'overview' | 'how-it-works' | 'live-activity' | 'pricing';

interface EditorialHeaderProps {
  activeNav: EditorialNavId;
  onSelectNav: (nav: EditorialNavId) => void;
  onOpenDashboard: () => void;
}

const NAV_LINKS: { id: EditorialNavId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'live-activity', label: 'Live Activity' },
  { id: 'pricing', label: 'Pricing' },
];

export function EditorialHeader({
  activeNav,
  onSelectNav,
  onOpenDashboard,
}: EditorialHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (id: EditorialNavId) => {
    onSelectNav(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.05] bg-[#F7F6F2]/88 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8">
        {/* Product Name */}
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('overview');
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 text-left transition-opacity hover:opacity-80"
        >
          <span className="font-[var(--font-sans)] text-[17px] font-semibold tracking-[-0.03em] text-[#111315] whitespace-nowrap">
            Spectre
          </span>
          <span
            aria-hidden="true"
            className="inline-block -translate-y-1 text-sm leading-none font-semibold text-[#15803D]"
          >
            *
          </span>
        </a>

        {/* Centered Floating Pill Navigation (adapted from 21st.dev Morphing Pill Nav) */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-full border border-black/[0.06] bg-[#EFEDE6]/80 p-1 md:flex"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors ${
                  isActive ? 'text-[#111315]' : 'text-[#6B7075] hover:text-[#111315]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="editorial-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-white shadow-[0_2px_10px_rgba(17,19,21,0.06)]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Primary Dark Pill CTA + Mobile Drawer Trigger */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenDashboard}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#111315] px-4 py-2 text-[13px] font-medium text-[#F7F6F2] shadow-[0_6px_18px_-6px_rgba(17,19,21,0.45)] transition-colors hover:bg-[#23272B]"
          >
            <span>Open Dashboard</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#86EFAC]" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.09] bg-white text-[#111315] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-black/[0.06] bg-[#F7F6F2] md:hidden"
          >
            <div className="grid grid-cols-2 gap-2 px-5 py-4">
              {NAV_LINKS.map((item) => {
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                      isActive
                        ? 'border-[#15803D]/30 bg-white text-[#111315] shadow-sm'
                        : 'border-black/[0.06] bg-[#EFEDE6]/60 text-[#6B7075]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
