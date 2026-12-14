import { useMemo, useState } from 'react';
import { Globe, Lock, Server } from 'lucide-react';
import type { Protocol } from '../data/mockTelemetry';

interface DecoySensor {
  id: string;
  region: 'EU-Central' | 'US-East' | 'AP-South' | 'SA-Edge';
  location: string;
  protocol: Protocol;
  port: number;
  persona: string;
  simulatedSessions: number;
  containmentState: 'Observing' | 'Quarantine Ready' | 'Tarpitting';
}

const SIMULATED_SENSORS: DecoySensor[] = [
  {
    id: 'decoy-eu-ssh-01',
    region: 'EU-Central',
    location: 'Frankfurt (Sim)',
    protocol: 'SSH',
    port: 22,
    persona: 'Ubuntu 22.04 · OpenSSH_8.9p1',
    simulatedSessions: 19,
    containmentState: 'Observing',
  },
  {
    id: 'decoy-us-ssh-02',
    region: 'US-East',
    location: 'Ashburn (Sim)',
    protocol: 'SSH',
    port: 2222,
    persona: 'Debian 12 · Dropbear 2022.83',
    simulatedSessions: 16,
    containmentState: 'Tarpitting',
  },
  {
    id: 'decoy-ap-tel-03',
    region: 'AP-South',
    location: 'Singapore (Sim)',
    protocol: 'TELNET',
    port: 23,
    persona: 'BusyBox v1.35.0 Embedded',
    simulatedSessions: 12,
    containmentState: 'Quarantine Ready',
  },
  {
    id: 'decoy-sa-tel-04',
    region: 'SA-Edge',
    location: 'Sao Paulo (Sim)',
    protocol: 'TELNET',
    port: 2323,
    persona: 'MikroTik RouterOS 6.49',
    simulatedSessions: 10,
    containmentState: 'Observing',
  },
  {
    id: 'decoy-eu-ssh-05',
    region: 'EU-Central',
    location: 'Amsterdam (Sim)',
    protocol: 'SSH',
    port: 22,
    persona: 'Alpine 3.19 · OpenSSH_9.6p1',
    simulatedSessions: 11,
    containmentState: 'Observing',
  },
  {
    id: 'decoy-us-tel-06',
    region: 'US-East',
    location: 'Virginia (Sim)',
    protocol: 'TELNET',
    port: 23,
    persona: 'Netgear BusyBox Legacy Shell',
    simulatedSessions: 8,
    containmentState: 'Quarantine Ready',
  },
];

const REGIONS = ['ALL', 'EU-Central', 'US-East', 'AP-South', 'SA-Edge'] as const;

export function HoneypotCoverageSection() {
  const [regionFilter, setRegionFilter] = useState<(typeof REGIONS)[number]>('ALL');
  const [protoFilter, setProtoFilter] = useState<'ALL' | Protocol>('ALL');

  const visibleSensors = useMemo(
    () =>
      SIMULATED_SENSORS.filter((s) => {
        if (regionFilter !== 'ALL' && s.region !== regionFilter) return false;
        if (protoFilter !== 'ALL' && s.protocol !== protoFilter) return false;
        return true;
      }),
    [regionFilter, protoFilter],
  );

  const totalSessions = visibleSensors.reduce((sum, s) => sum + s.simulatedSessions, 0);

  return (
    <section
      id="coverage"
      aria-label="Simulated honeypot coverage"
      className="border-t border-black/[0.06] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-[580px]">
            <span className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white px-3 py-1 font-mono text-[11px] font-medium text-[#6B7075]">
              <Globe className="h-3 w-3 text-[#15803D]" />
              HONEYPOT COVERAGE · SIMULATED MESH
            </span>
            <h2 className="mt-4 font-serif text-[36px] leading-[1.03] tracking-[-0.025em] text-[#111315] sm:text-[46px]">
              Believable decoys across protocols and regions.
            </h2>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter coverage by region"
              className="inline-flex flex-wrap rounded-full border border-black/[0.07] bg-[#EFEDE6]/85 p-1"
            >
              {REGIONS.map((region) => {
                const active = regionFilter === region;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => setRegionFilter(region)}
                    aria-pressed={active}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-white text-[#111315] shadow-sm'
                        : 'text-[#6B7075] hover:text-[#111315]'
                    }`}
                  >
                    {region === 'ALL' ? 'All Regions' : region}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Filter coverage by protocol"
              className="inline-flex rounded-full border border-black/[0.07] bg-[#EFEDE6]/85 p-1"
            >
              {(['ALL', 'SSH', 'TELNET'] as const).map((proto) => {
                const active = protoFilter === proto;
                return (
                  <button
                    key={proto}
                    type="button"
                    onClick={() => setProtoFilter(proto)}
                    aria-pressed={active}
                    className={`rounded-full px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-white text-[#111315] shadow-sm'
                        : 'text-[#6B7075] hover:text-[#111315]'
                    }`}
                  >
                    {proto}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="editorial-pill-shadow flex items-center justify-between rounded-[22px] border border-black/[0.06] bg-white px-5 py-4">
            <div>
              <div className="text-xs text-[#6B7075]">Visible Simulated Nodes</div>
              <div className="mt-0.5 font-serif text-3xl text-[#111315] tabular-nums">
                {visibleSensors.length}
              </div>
            </div>
            <span className="rounded-full bg-[#DCFCE7] px-2.5 py-1 font-mono text-[10.5px] font-medium text-[#15803D]">
              4 REGIONS
            </span>
          </div>

          <div className="editorial-pill-shadow flex items-center justify-between rounded-[22px] border border-black/[0.06] bg-white px-5 py-4">
            <div>
              <div className="text-xs text-[#6B7075]">Simulated Active Sessions</div>
              <div className="mt-0.5 font-serif text-3xl text-[#111315] tabular-nums">
                {totalSessions}
              </div>
            </div>
            <span className="rounded-full bg-[#EFEDE6] px-2.5 py-1 font-mono text-[10.5px] font-medium text-[#111315]">
              MOCK DATA
            </span>
          </div>

          <div className="editorial-pill-shadow flex items-center justify-between rounded-[22px] border border-black/[0.06] bg-white px-5 py-4">
            <div>
              <div className="text-xs text-[#6B7075]">Egress Containment</div>
              <div className="mt-0.5 font-serif text-3xl text-[#111315]">Zero-Egress</div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-1 font-mono text-[10.5px] font-medium text-[#15803D]">
              <Lock className="h-3 w-3" />
              SANDBOXED
            </span>
          </div>
        </div>

        {/* Decoy Node Coverage Grid (adapted from 21st.dev Edge Cluster Status & Dub Proof Grid) */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleSensors.map((sensor) => (
            <article
              key={sensor.id}
              className="editorial-pill-shadow flex flex-col justify-between rounded-[24px] border border-black/[0.06] bg-white p-5 transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFEDE6] text-[#111315]">
                      <Server className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <h3 className="font-mono text-xs font-semibold text-[#111315]">
                        {sensor.id}
                      </h3>
                      <p className="text-[11px] text-[#6B7075]">
                        {sensor.region} · {sensor.location}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-black/[0.08] bg-[#F7F6F2] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#111315]">
                    {sensor.protocol}:{sensor.port}
                  </span>
                </div>

                <div className="mt-4 rounded-2xl bg-[#F7F6F2] px-3.5 py-2.5">
                  <div className="font-mono text-[10px] tracking-wider text-[#6B7075] uppercase">
                    Emulated Persona
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-[#111315]">{sensor.persona}</div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-black/[0.06] pt-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                  {sensor.containmentState}
                </span>
                <span className="font-mono text-[11px] text-[#6B7075] tabular-nums">
                  {sensor.simulatedSessions} sim sessions
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
