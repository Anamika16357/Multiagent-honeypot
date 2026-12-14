import { Radio } from 'lucide-react';
import { AnalyticsBento } from '@/components/ui/analytics-bento';
import { EMPTY_LIVE_BENTO } from '@/data/liveTelemetryState';
import type { BackendConnectionState, DashboardSnapshot } from '@/types/honeypot';

interface AttackOverviewProps {
  snapshot: DashboardSnapshot;
  connectionState: BackendConnectionState;
  streamStatus: 'connecting' | 'open' | 'disconnected' | 'error';
  isLoading: boolean;
}

export function AttackOverview({
  snapshot,
  connectionState,
  streamStatus,
  isLoading,
}: AttackOverviewProps) {
  if (isLoading && snapshot.events.length === 0) {
    return (
      <div className="mx-auto max-w-[1240px]" aria-busy="true" aria-label="Loading analytics telemetry">
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 h-[186px] animate-pulse rounded-[28px] border border-border bg-card p-6 lg:col-span-5" />
          <div className="col-span-12 h-[186px] animate-pulse rounded-[28px] border border-border bg-card p-6 lg:col-span-7" />
          <div className="col-span-12 h-[640px] animate-pulse rounded-[28px] border border-border bg-card p-6 lg:col-span-7" />
          <div className="col-span-12 h-[640px] animate-pulse rounded-[28px] border border-border bg-card p-6 lg:col-span-5" />
        </div>
      </div>
    );
  }

  const hasLiveEvents = snapshot.events.length > 0;
  const bento = hasLiveEvents ? snapshot.bento : EMPTY_LIVE_BENTO;

  return (
    <div className="mx-auto max-w-[1240px] space-y-4">
      {!hasLiveEvents && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-dashed border-border bg-card/80 px-5 py-3.5 text-xs">
          <div className="flex items-center gap-2.5">
            <Radio
              className={`size-4 ${
                streamStatus === 'open'
                  ? 'animate-pulse text-emerald-500'
                  : connectionState === 'checking'
                    ? 'text-amber-400'
                    : 'text-rose-400'
              }`}
            />
            <div>
              <span className="font-semibold text-foreground">
                Waiting for live Cowrie attacks...
              </span>
              <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                Subscribed to ws://localhost:8000/ws/live-attacks — zero historical or mock data loaded.
              </span>
            </div>
          </div>
          <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
            0 Live Events
          </span>
        </div>
      )}

      <AnalyticsBento
        currency={bento.currency ?? ''}
        revenue={bento.revenue}
        sessions={bento.sessions}
        categories={bento.categories}
        seasonality={bento.seasonality}
        unavailableLabel="Waiting for live Cowrie attacks..."
        fontFamily="Geist, ui-sans-serif, system-ui, -apple-system, sans-serif"
        monoFamily="'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
        credit={false}
      />
    </div>
  );
}
