import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck, X } from 'lucide-react';
import { RECENT_INCIDENTS, type LogEntry } from '../data/mockTelemetry';

interface DashboardOverlayModalProps {
  open: boolean;
  onClose: () => void;
  latestLogs: LogEntry[];
  onJumpToLiveActivity: () => void;
}

export function DashboardOverlayModal({
  open,
  onClose,
  latestLogs,
  onJumpToLiveActivity,
}: DashboardOverlayModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="editorial-dashboard-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#111315]/40 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="editorial-card-shadow relative z-10 w-full max-w-2xl rounded-[28px] border border-black/[0.08] bg-[#F7F6F2] p-6 sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#15803D]">
                  <ShieldCheck className="h-3 w-3" />
                  SIMULATED WORKSPACE SNAPSHOT
                </span>
                <h2
                  id="editorial-dashboard-modal"
                  className="mt-2 font-serif text-[32px] leading-tight text-[#111315]"
                >
                  Spectre Signal Summary
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dashboard summary"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#111315] hover:bg-[#EFEDE6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3">
              {[
                { label: 'Deception Index', value: '94.2 / 100' },
                { label: 'Detection Accuracy', value: '99.4%' },
                { label: 'Avg Response', value: '142 ms' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-black/[0.06] bg-white p-3.5"
                >
                  <div className="text-[11px] text-[#6B7075]">{stat.label}</div>
                  <div className="mt-1 font-mono text-base font-semibold text-[#111315] tabular-nums">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-2xl border border-black/[0.06] bg-white p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#111315]">
                <span>Latest Isolated & Captured Events (Mock)</span>
                <span className="font-mono text-[11px] text-[#6B7075]">RFC-5737</span>
              </div>
              <div className="mt-3 space-y-2">
                {latestLogs.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F6F2] px-3 py-2 text-xs"
                  >
                    <span className="font-mono text-[#111315]">
                      [{item.protocol}] {item.sourceIp}
                    </span>
                    <span className="truncate text-[#6B7075]">{item.summary}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 border-t border-black/[0.06] pt-2.5 text-[11px] text-[#6B7075]">
                Top quarantine: <strong className="text-[#111315]">{RECENT_INCIDENTS[0].id}</strong>{' '}
                ({RECENT_INCIDENTS[0].title})
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium text-[#111315] hover:bg-[#EFEDE6]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onJumpToLiveActivity();
                }}
                className="rounded-full bg-[#111315] px-5 py-2 text-xs font-medium text-[#F7F6F2] hover:bg-[#23272B]"
              >
                Jump to Live Activity Stream
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
