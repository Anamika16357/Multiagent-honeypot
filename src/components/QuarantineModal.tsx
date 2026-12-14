import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Lock, ShieldAlert, X } from 'lucide-react';
import type { IncidentItem } from '../data/mockTelemetry';

interface QuarantineModalProps {
  incident: IncidentItem | null;
  onClose: () => void;
  onAcknowledge: (id: string) => void;
  acknowledgedIds: string[];
}

export function QuarantineModal({
  incident,
  onClose,
  onAcknowledge,
  acknowledgedIds,
}: QuarantineModalProps) {
  const isAcked = incident ? acknowledgedIds.includes(incident.id) : false;

  return (
    <AnimatePresence>
      {incident && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quarantine-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#0B111C] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/15 text-rose-300">
                  <ShieldAlert className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-mono text-xs text-rose-300">
                    {incident.id} · {incident.protocol} SANDBOX
                  </div>
                  <h2
                    id="quarantine-modal-title"
                    className="font-[var(--font-display)] text-base font-semibold text-slate-50"
                  >
                    {incident.title}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close quarantine inspection modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-300">{incident.summary}</p>

            <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-[#06090F] p-3.5 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Target Decoy</span>
                <span className="text-cyan-300">{incident.decoyNode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Egress Policy</span>
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <Lock className="h-3 w-3" />
                  Zero-Egress Enforced
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Data Source</span>
                <span className="text-slate-300">Simulated Mock Artifact</span>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => onAcknowledge(incident.id)}
                disabled={isAcked}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  isAcked
                    ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                    : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{isAcked ? 'Quarantine Verified' : 'Verify & Lock Snapshot'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
