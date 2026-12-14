import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { METRICS_BY_RANGE, TOP_PERSONAS, type TimeRange } from '../data/mockTelemetry';

interface ThreatMetricsSectionProps {
  timeRange: TimeRange;
  onChangeTimeRange: (range: TimeRange) => void;
}

const RANGES: TimeRange[] = ['1H', '24H', '7D', '30D'];

const VECTOR_MIX = [
  { label: 'Credential Spray (Simulated)', share: 44, detail: 'Automated root/admin dictionaries' },
  { label: 'Payload Dropper Staged', share: 31, detail: 'wget / curl ARM7 & MIPS probes' },
  { label: 'Lateral Key Enumeration', share: 25, detail: 'authorized_keys & sudoers reads' },
];

export function ThreatMetricsSection({
  timeRange,
  onChangeTimeRange,
}: ThreatMetricsSectionProps) {
  const metrics = METRICS_BY_RANGE[timeRange];
  const [scrubMap, setScrubMap] = useState<Record<string, number | null>>({});

  return (
    <section
      id="threat-metrics"
      aria-label="Simulated threat metrics"
      className="border-t border-black/[0.06] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-[580px]">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#15803D]/25 bg-[#DCFCE7]/70 px-3 py-1 font-mono text-[11px] font-medium text-[#15803D]">
              <BarChart3 className="h-3 w-3" />
              THREAT METRICS · SIMULATED SAMPLE DATA
            </span>
            <h2 className="mt-4 font-serif text-[36px] leading-[1.03] tracking-[-0.025em] text-[#111315] sm:text-[46px]">
              Measured believability and containment speed.
            </h2>
          </div>

          <div
            role="group"
            aria-label="Metrics time window"
            className="inline-flex self-start rounded-full border border-black/[0.07] bg-[#EFEDE6]/85 p-1"
          >
            {RANGES.map((range) => {
              const active = timeRange === range;
              return (
                <button
                  key={range}
                  type="button"
                  onClick={() => onChangeTimeRange(range)}
                  aria-pressed={active}
                  className={`rounded-full px-3.5 py-1.5 font-mono text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#111315] shadow-sm'
                      : 'text-[#6B7075] hover:text-[#111315]'
                  }`}
                >
                  {range}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Core Editorial Metric Cards with Hover & Keyboard Scrub */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {metrics.map((metric) => {
            const values = metric.series.map((p) => p.value);
            const min = Math.min(...values);
            const max = Math.max(...values);
            const span = max - min || 1;
            const w = 280;
            const h = 64;
            const coords = metric.series.map((pt, i) => ({
              x: 8 + (i / Math.max(metric.series.length - 1, 1)) * (w - 16),
              y: 8 + (1 - (pt.value - min) / span) * (h - 16),
              ...pt,
            }));
            const lineD = coords
              .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
              .join(' ');
            const hoveredIdx = scrubMap[metric.id] ?? null;
            const activePt = hoveredIdx !== null ? coords[hoveredIdx] : coords[coords.length - 1];
            const strokeColor = metric.id === 'detection-accuracy' ? '#15803D' : '#111315';

            return (
              <article
                key={metric.id}
                className="editorial-pill-shadow flex flex-col justify-between rounded-[26px] border border-black/[0.06] bg-white p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#111315]">{metric.title}</h3>
                    <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#15803D]">
                      {metric.delta} {metric.comparisonLabel}
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="font-serif text-[44px] leading-none tracking-[-0.02em] text-[#111315] tabular-nums">
                      {metric.value}
                    </span>
                    {metric.unit && (
                      <span className="font-mono text-xs text-[#6B7075]">{metric.unit}</span>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#6B7075]">
                    {metric.description}
                  </p>
                </div>

                <div className="mt-5 rounded-2xl bg-[#F7F6F2] px-3.5 py-3">
                  <div className="mb-1 flex items-center justify-between font-mono text-[10.5px] text-[#6B7075]">
                    <span>{activePt.label} (sim)</span>
                    <span className="font-medium text-[#111315] tabular-nums">
                      {activePt.value}
                      {metric.unit === '%' ? '%' : metric.unit === 'ms' ? ' ms' : ' DI'}
                    </span>
                  </div>

                  <svg
                    viewBox={`0 0 ${w} ${h}`}
                    role="img"
                    aria-label={`${metric.title} simulated trend chart`}
                    className="h-16 w-full overflow-visible"
                    onMouseLeave={() => setScrubMap((prev) => ({ ...prev, [metric.id]: null }))}
                  >
                    <path
                      d={lineD}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={activePt.x}
                      cy={activePt.y}
                      r={3.5}
                      fill="#FFFFFF"
                      stroke={strokeColor}
                      strokeWidth={2}
                    />
                    {coords.map((c, idx) => {
                      const colW = w / coords.length;
                      return (
                        <rect
                          key={c.label}
                          x={c.x - colW / 2}
                          y={0}
                          width={colW}
                          height={h}
                          fill="transparent"
                          tabIndex={0}
                          role="button"
                          aria-label={`${metric.title} at ${c.label}: ${c.value}`}
                          onMouseEnter={() =>
                            setScrubMap((prev) => ({ ...prev, [metric.id]: idx }))
                          }
                          onFocus={() => setScrubMap((prev) => ({ ...prev, [metric.id]: idx }))}
                          onBlur={() => setScrubMap((prev) => ({ ...prev, [metric.id]: null }))}
                          className="cursor-crosshair"
                        />
                      );
                    })}
                  </svg>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-black/[0.06] pt-3 font-mono text-[11px] text-[#6B7075]">
                  <span>{metric.targetLabel}</span>
                  <span className="text-[#111315] tabular-nums">
                    {metric.subStats[0].label}: {metric.subStats[0].value}
                  </span>
                </div>
              </article>
            );
          })}
        </div>

        {/* Secondary Floating Breakdown Cards */}
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="editorial-pill-shadow rounded-[26px] border border-black/[0.06] bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#111315]">
                Simulated Vector Breakdown
              </h3>
              <span className="font-mono text-[10.5px] text-[#6B7075]">MOCK SAMPLE</span>
            </div>
            <div className="mt-4 space-y-3.5">
              {VECTOR_MIX.map((vec) => (
                <div key={vec.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#111315]">{vec.label}</span>
                    <span className="font-mono text-[#6B7075] tabular-nums">{vec.share}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFEDE6]">
                    <div
                      className="h-full rounded-full bg-[#15803D]"
                      style={{ width: `${vec.share}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[#6B7075]">{vec.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="editorial-pill-shadow rounded-[26px] border border-black/[0.06] bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#111315]">
                Most Targeted Decoy Personas
              </h3>
              <span className="font-mono text-[10.5px] text-[#6B7075]">SIMULATED SHARE</span>
            </div>
            <div className="mt-4 space-y-3.5">
              {TOP_PERSONAS.map((persona) => (
                <div key={persona.name}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[11.5px] text-[#111315]">{persona.name}</span>
                    <span className="font-mono text-[#6B7075] tabular-nums">
                      {persona.sharePercent}% · {persona.capturedCount}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFEDE6]">
                    <div
                      className={`h-full rounded-full ${
                        persona.protocol === 'SSH' ? 'bg-[#111315]' : 'bg-[#15803D]'
                      }`}
                      style={{ width: `${persona.sharePercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
