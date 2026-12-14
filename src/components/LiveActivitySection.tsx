import { useCallback, useEffect, useState } from 'react';
import { GlobeTraffic, type GlobeRequest } from '@/components/ui/globe-traffic';
import {
  connectTelemetryStream,
  DEFAULT_BACKEND_CONFIG,
  fetchBackendHealth,
} from '@/services/honeypotApi';
import type { BackendConfig, TelemetryEvent } from '@/types/honeypot';

const GEO_COORDS: Record<string, [number, number]> = {
  frankfurt: [50.11, 8.68],
  shenzhen: [22.54, 114.06],
  singapore: [1.35, 103.82],
  ashburn: [39.04, -77.49],
  london: [51.51, -0.13],
  tokyo: [35.68, 139.69],
  sydney: [-33.87, 151.21],
  mumbai: [19.08, 72.88],
  'sao paulo': [-23.55, -46.63],
};

function mapEventToGlobeRequest(event: TelemetryEvent): GlobeRequest {
  const geoKey = (event.geo ?? '').toLowerCase();
  const matchedGeo = Object.keys(GEO_COORDS).find((k) => geoKey.includes(k));
  const from: [number, number] = matchedGeo ? GEO_COORDS[matchedGeo] : [50.11, 8.68];

  const node = event.nodeId.toLowerCase();
  const to =
    node.includes('us') || node.includes('iad')
      ? 'iad'
      : node.includes('eu') || node.includes('fra')
        ? 'fra'
        : node.includes('iot') || node.includes('ap') || node.includes('sin')
          ? 'sin'
          : node.includes('lhr')
            ? 'lhr'
            : node.includes('hnd')
              ? 'hnd'
              : node.includes('sfo')
                ? 'sfo'
                : node.includes('gru')
                  ? 'gru'
                  : node.includes('bom')
                    ? 'bom'
                    : node.includes('syd')
                      ? 'syd'
                      : 'fra';

  return {
    from,
    to,
    status: event.severity === 'Critical' ? 503 : 200,
    ms: event.protocol === 'SSH' ? 34 : 58,
  };
}

function loadConfig(): BackendConfig {
  if (typeof window === 'undefined') return DEFAULT_BACKEND_CONFIG;
  try {
    const raw = window.localStorage.getItem('spectre.matrix.backendConfig.v2');
    if (!raw) return DEFAULT_BACKEND_CONFIG;
    return { ...DEFAULT_BACKEND_CONFIG, ...(JSON.parse(raw) as Partial<BackendConfig>) };
  } catch {
    return DEFAULT_BACKEND_CONFIG;
  }
}

export function LiveActivitySection() {
  const [backendConnected, setBackendConnected] = useState(false);

  useEffect(() => {
    const ac = new AbortController();
    const cfg = loadConfig();
    fetchBackendHealth(cfg, ac.signal)
      .then((h) => {
        if (!ac.signal.aborted && h.ok) {
          setBackendConnected(true);
        }
      })
      .catch(() => {
        if (!ac.signal.aborted) {
          setBackendConnected(false);
        }
      });
    return () => ac.abort();
  }, []);

  const subscribeLive = useCallback(
    (emit: (req: GlobeRequest) => void) => {
      const cfg = loadConfig();
      return connectTelemetryStream(cfg, {
        onStatusChange: (st) => {
          if (st === 'open') setBackendConnected(true);
        },
        onSnapshot: (events) => {
          events.slice(0, 8).forEach((ev) => emit(mapEventToGlobeRequest(ev)));
        },
        onEvent: (ev) => emit(mapEventToGlobeRequest(ev)),
      });
    },
    [],
  );

  const statusLabel = backendConnected ? 'live' : 'waiting for live Cowrie attacks';
  const statusTone = backendConnected ? 'live' : 'offline';

  return (
    <section
      id="live-activity"
      aria-label="Global network traffic visualization"
      className="border-t border-black/[0.06] py-14 sm:py-18"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10.5px] font-medium ${
                backendConnected
                  ? 'border-[#15803D]/25 bg-[#DCFCE7]/70 text-[#15803D]'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-700'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendConnected ? 'bg-[#15803D]' : 'bg-rose-500'
                }`}
              />
              {backendConnected
                ? 'LIVE BACKEND STREAM CONNECTED'
                : 'WAITING FOR LIVE COWRIE ATTACKS · WS://LOCALHOST:8000/WS/LIVE-ATTACKS'}
            </span>
          </div>
        </div>

        <GlobeTraffic
          className="dark shadow-2xl"
          title="Edge traffic"
          statusLabel={statusLabel}
          statusTone={statusTone}
          rate={0}
          subscribe={subscribeLive}
        />
      </div>
    </section>
  );
}
