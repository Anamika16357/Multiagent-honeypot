import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, BarChart3, Clock, Info } from 'lucide-react';
import {
  METRICS_BY_RANGE,
  type MetricCardData,
  type TimeRange,
  type UiViewState,
} from '../data/mockTelemetry';

interface MetricsDashboardProps {
  timeRange: TimeRange;
  onChangeTimeRange: (range: TimeRange) => void;
  viewState: UiViewState;
}

const TIME_RANGES: TimeRange[] = ['1H', '24H', '7D', '30D'];

const ACCENT_STYLES: Record<
  MetricCardData['accentColor'],
  {
    stroke: string;
    fillStart: string;
    fillEnd: string;
    badge: string;
    dot: string;
  }
> = {
  cyan: {
    stroke: '#22D3EE',
    fillStart: 'rgba(34, 211, 238, 0.25)',
    fillEnd: 'rgba(34, 211, 238, 0.0)',
    badge: 'border-cyan-500/25 bg-cyan-500/10 text-cyan-300',
    dot: 'bg-cyan-400',
  },
  emerald: {
    stroke: '#10B981',
    fillStart: 'rgba(16, 185, 129, 0.24)',
    fillEnd: 'rgba(16, 185, 129, 0.0)',
    badge: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
    dot: 'bg-emerald-400',
  },
  amber: {
    stroke: '#F59E0B',
    fillStart: 'rgba(245, 158, 11, 0.24)',
    fillEnd: 'rgba(245, 158, 11, 0.0)',
    badge: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
    dot: 'bg-amber-400',
  },
};

function MetricCard({ metric }: { metric: MetricCardData }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const accent = ACCENT_STYLES[metric.accentColor];
  const points = metric.series;

  const width = 320;
  const height = 96;
  const padX = 8;
  const padY = 12;

  const values = points.map((p) => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;

  const coords = points.map((pt, i) => {
    const x = padX + (i / Math.max(points.length - 1, 1)) * (width - padX * 2);
    const y = padY + (1 - (pt.value - minVal) / range) * (height - padY * 2);
    return { x, y, ...pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : coords[coords.length - 1];

  return (
    <motion.article
      layout
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className="group col-span-12 flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#0B111C] p-5 shadow-[inset_0_1px_0_0_rgba(148,163,184,0.07)] transition-colors hover:border-slate-700 md:col-span-6 xl:col-span-4"
    >
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${accent.dot}`} />
              <h3 className="text-sm font-medium text-slate-200">{metric.title}</h3>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{metric.description}</p>
          </div>
          <span
            title={metric.targetLabel}
            className="shrink-0 rounded-md border border-slate-800 bg-[#070B13] px-2 py-0.5 font-mono text-[10.5px] text-slate-400"
          >
            {metric.targetLabel}
          </span>
        </div>

        {/* Hero KPI Value + Comparison Indicator */}
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="font-[var(--font-display)] text-3xl font-semibold tracking-tight text-slate-50 tabular-nums">
              {metric.value}
            </span>
            {metric.unit && (
              <span className="font-mono text-sm font-medium text-slate-400">{metric.unit}</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium ${accent.badge}`}
            >
              {metric.deltaPositiveIsGood ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {metric.delta}
            </span>
            <span className="text-[11px] text-slate-500">{metric.comparisonLabel}</span>
          </div>
        </div>
      </div>

      {/* Interactive SVG Sparkline / Histogram */}
      <div className="mt-4 rounded-xl border border-slate-800/80 bg-[#070B13] p-2.5">
        <div className="mb-1 flex items-center justify-between font-mono text-[10.5px] text-slate-400">
          <span>{activePoint.label}</span>
          <span className="text-slate-200 tabular-nums">
            {activePoint.value}
            {metric.unit === '%' ? '%' : metric.unit === 'ms' ? ' ms' : ' DI'}
          </span>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-24 w-full overflow-visible"
          role="img"
          aria-label={`${metric.title} trend chart`}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id={`grad-${metric.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent.fillStart} />
              <stop offset="100%" stopColor={accent.fillEnd} />
            </linearGradient>
          </defs>

          {/* Horizontal baseline grid */}
          <line x1={0} y1={height * 0.25} x2={width} y2={height * 0.25} stroke="rgba(148,163,184,0.07)" />
          <line x1={0} y1={height * 0.65} x2={width} y2={height * 0.65} stroke="rgba(148,163,184,0.07)" />

          {metric.id === 'response-time' ? (
            /* Latency bucket bar visualization for Response Time */
            coords.map((c, idx) => {
              const barW = Math.max(8, (width - padX * 2) / coords.length - 6);
              const barH = Math.max(8, height - c.y);
              const isActive = hoveredIdx === idx;
              return (
                <rect
                  key={c.label}
                  x={c.x - barW / 2}
                  y={c.y}
                  width={barW}
                  height={barH}
                  rx={3}
                  fill={accent.stroke}
                  fillOpacity={isActive ? 0.95 : 0.45}
                />
              );
            })
          ) : (
            <>
              <path d={areaPath} fill={`url(#grad-${metric.id})`} />
              <path
                d={linePath}
                fill="none"
                stroke={accent.stroke}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Hover Scrub Crosshair & Focus Targets */}
          {hoveredIdx !== null && (
            <line
              x1={activePoint.x}
              y1={0}
              x2={activePoint.x}
              y2={height}
              stroke="rgba(248,250,252,0.28)"
              strokeDasharray="3 3"
            />
          )}

          <circle
            cx={activePoint.x}
            cy={activePoint.y}
            r={4}
            fill="#06090F"
            stroke={accent.stroke}
            strokeWidth={2}
          />

          {/* Invisible hit-target columns for mouse & keyboard scrubbing */}
          {coords.map((c, idx) => {
            const colWidth = width / coords.length;
            return (
              <rect
                key={c.label}
                x={c.x - colWidth / 2}
                y={0}
                width={colWidth}
                height={height}
                fill="transparent"
                tabIndex={0}
                role="button"
                aria-label={`${c.label}: ${c.value}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                className="cursor-crosshair focus:outline-none"
              />
            );
          })}
        </svg>
      </div>

      {/* Sub-metrics footer */}
      <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-3">
        {metric.subStats.map((sub) => (
          <div key={sub.label} className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500">{sub.label}:</span>
            <span className="font-mono font-medium text-slate-200 tabular-nums">{sub.value}</span>
          </div>
        ))}
      </div>
    </motion.article>
  );
}

export function MetricsDashboard({
  timeRange,
  onChangeTimeRange,
  viewState,
}: MetricsDashboardProps) {
  const metrics = METRICS_BY_RANGE[timeRange];

  return (
    <section aria-label="Performance metrics dashboard" className="col-span-12 space-y-4">
      {/* Section Header + Time Range Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="h-4 w-4 text-cyan-400" />
          <h2 className="font-[var(--font-display)] text-base font-semibold text-slate-100">
            Adaptive Telemetry Metrics
          </h2>
          <span className="hidden items-center gap-1 rounded-md border border-slate-800 bg-[#0B111C] px-2 py-0.5 text-[11px] text-slate-400 sm:inline-flex">
            <Info className="h-3 w-3 text-slate-500" />
            Hover or focus charts to scrub intervals
          </span>
        </div>

        <div
          role="group"
          aria-label="Metrics time range"
          className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-[#0B111C] p-1"
        >
          <Clock className="mr-1 ml-1.5 h-3.5 w-3.5 text-slate-400" />
          {TIME_RANGES.map((range) => {
            const active = timeRange === range;
            return (
              <button
                key={range}
                type="button"
                onClick={() => onChangeTimeRange(range)}
                aria-pressed={active}
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                {range}
              </button>
            );
          })}
        </div>
      </div>

      {/* 12-Col Metrics Row */}
      {viewState === 'loading' ? (
        <div className="grid grid-cols-12 gap-5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="col-span-12 h-[290px] animate-pulse rounded-2xl border border-slate-800 bg-[#0B111C] p-5 md:col-span-6 xl:col-span-4"
            >
              <div className="h-4 w-36 rounded bg-slate-800" />
              <div className="mt-4 h-8 w-28 rounded bg-slate-800" />
              <div className="mt-6 h-28 w-full rounded-xl bg-slate-900" />
            </div>
          ))}
        </div>
      ) : viewState === 'empty' ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-[#0B111C] py-12 text-center">
          <BarChart3 className="h-6 w-6 text-slate-500" />
          <p className="mt-2 text-sm font-medium text-slate-200">
            No telemetry aggregates for {timeRange}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Switch back to Live view to inspect simulated Deception Index and latency metrics.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-5">
          {metrics.map((metric) => (
            <MetricCard key={metric.id} metric={metric} />
          ))}
        </div>
      )}
    </section>
  );
}
