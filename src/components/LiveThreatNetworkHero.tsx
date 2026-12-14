import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Cpu,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Wifi,
} from 'lucide-react';
import {
  NETWORK_ARCS,
  NETWORK_NODES,
  type NetworkArc,
  type NetworkNode,
  type TrafficCategory,
  type UiViewState,
} from '../data/mockTelemetry';

interface LiveThreatNetworkHeroProps {
  viewState: UiViewState;
  isStaticFallback: boolean;
  onToggleStaticFallback: () => void;
  incomingRate: number;
  capturedSessions: number;
  isolatedThreats: number;
  onResetEmptyState?: () => void;
}

const CATEGORY_META: Record<
  TrafficCategory,
  {
    label: string;
    stroke: string;
    dotClass: string;
    badgeClass: string;
    description: string;
  }
> = {
  incoming: {
    label: 'Incoming Attacks',
    stroke: '#F59E0B',
    dotClass: 'bg-amber-400',
    badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    description: 'SSH/Telnet scans & credential sprays',
  },
  captured: {
    label: 'Captured Sessions',
    stroke: '#22D3EE',
    dotClass: 'bg-cyan-400',
    badgeClass: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
    description: 'Interactive shells held inside AI decoys',
  },
  isolated: {
    label: 'Isolated Threats',
    stroke: '#F43F5E',
    dotClass: 'bg-rose-400',
    badgeClass: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    description: 'Exploit payloads locked in MicroVM vault',
  },
};

function buildArcPath(from: NetworkNode, to: NetworkNode): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const cx = (from.x + to.x) / 2 - dy * 0.14;
  const cy = (from.y + to.y) / 2 + dx * 0.08 - 22;
  return `M ${from.x} ${from.y} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${to.x} ${to.y}`;
}

export function LiveThreatNetworkHero({
  viewState,
  isStaticFallback,
  onToggleStaticFallback,
  incomingRate,
  capturedSessions,
  isolatedThreats,
  onResetEmptyState,
}: LiveThreatNetworkHeroProps) {
  const prefersReducedMotion = useReducedMotion();
  const motionDisabled = Boolean(prefersReducedMotion) || isStaticFallback;

  const [activeCategory, setActiveCategory] = useState<TrafficCategory | 'all'>('all');
  const [selectedNode, setSelectedNode] = useState<NetworkNode>(
    NETWORK_NODES.find((n) => n.id === 'decoy-eu-01') ?? NETWORK_NODES[0],
  );

  const nodeMap = useMemo(
    () => new Map<string, NetworkNode>(NETWORK_NODES.map((n) => [n.id, n])),
    [],
  );

  const visibleArcs = useMemo<NetworkArc[]>(() => {
    if (activeCategory === 'all') return NETWORK_ARCS;
    return NETWORK_ARCS.filter((arc) => arc.category === activeCategory);
  }, [activeCategory]);

  // Subtle ambient map dot matrix (adapted from 21st.dev Live Visitors / Connection Map pattern)
  const bgDots = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let x = 50; x <= 950; x += 36) {
      for (let y = 40; y <= 410; y += 34) {
        const distCenter = Math.hypot(x - 500, y - 225);
        if (distCenter < 450 && ((x + y) % 72 !== 0)) {
          pts.push({ x, y });
        }
      }
    }
    return pts;
  }, []);

  if (viewState === 'loading') {
    return (
      <section
        aria-label="Live Threat Network loading"
        className="col-span-12 rounded-2xl border border-slate-800/80 bg-[#0B111C] p-6"
      >
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 space-y-4 lg:col-span-4">
            <div className="h-6 w-48 animate-pulse rounded-full bg-slate-800" />
            <div className="h-9 w-3/4 animate-pulse rounded-lg bg-slate-800" />
            <div className="h-14 w-full animate-pulse rounded-lg bg-slate-800/70" />
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="h-20 animate-pulse rounded-xl bg-slate-800/80" />
              <div className="h-20 animate-pulse rounded-xl bg-slate-800/80" />
              <div className="h-20 animate-pulse rounded-xl bg-slate-800/80" />
            </div>
          </div>
          <div className="col-span-12 h-[340px] animate-pulse rounded-xl border border-slate-800 bg-slate-900/60 lg:col-span-8" />
        </div>
      </section>
    );
  }

  if (viewState === 'empty') {
    return (
      <section
        aria-label="Live Threat Network empty"
        className="col-span-12 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700/80 bg-[#0B111C] px-6 py-16 text-center"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-cyan-400">
          <Wifi className="h-5 w-5" />
        </div>
        <h2 className="mt-4 font-[var(--font-display)] text-lg font-semibold text-slate-100">
          No Simulated Honeypot Nodes Active
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-slate-400">
          The adaptive deception mesh has no active mock sensors in this preview state. Restore
          the simulation stream to inspect SSH and Telnet topology telemetry.
        </p>
        {onResetEmptyState && (
          <button
            type="button"
            onClick={onResetEmptyState}
            className="mt-5 rounded-lg border border-cyan-400/30 bg-cyan-500/15 px-4 py-2 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-500/25"
          >
            Restore Simulated Mesh
          </button>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label="Live Threat Network"
      className="col-span-12 overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0B111C] shadow-[inset_0_1px_0_0_rgba(148,163,184,0.08)]"
    >
      <div className="grid grid-cols-12">
        {/* Left Summary Rail (4 cols on desktop) */}
        <div className="col-span-12 flex flex-col justify-between border-b border-slate-800/80 p-5 sm:p-6 lg:col-span-4 lg:border-r lg:border-b-0">
          <div>
            {/* Status Pill */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
                <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
                <span>Adaptive Containment Active</span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">4 MESH REGIONS</span>
            </div>

            <h1 className="mt-4 font-[var(--font-display)] text-2xl font-semibold tracking-tight text-slate-50 sm:text-[28px] sm:leading-[1.15]">
              Live Threat Network
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Simulated SSH/22 and Telnet/23 traffic routed across autonomous AI decoy personas.
              Payloads detonate inside zero-egress sandboxes.
            </p>

            {/* Key Live-Traffic Counters */}
            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-800/90 bg-[#070B13] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  <span>Incoming</span>
                </div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-slate-50 tabular-nums">
                  {incomingRate}
                </div>
                <div className="text-[10px] text-slate-500">probes / min</div>
              </div>

              <div className="rounded-xl border border-slate-800/90 bg-[#070B13] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                  <span>Captured</span>
                </div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-cyan-300 tabular-nums">
                  {capturedSessions}
                </div>
                <div className="text-[10px] text-slate-500">active decoys</div>
              </div>

              <div className="rounded-xl border border-slate-800/90 bg-[#070B13] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                  <span>Isolated</span>
                </div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-rose-300 tabular-nums">
                  {isolatedThreats}
                </div>
                <div className="text-[10px] text-slate-500">quarantined</div>
              </div>
            </div>
          </div>

          {/* Interactive Legend + Selected Node Summary */}
          <div className="mt-6 space-y-3 border-t border-slate-800/80 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium tracking-wide text-slate-300 uppercase">
                Traffic Legend
              </span>
              {activeCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300"
                >
                  Show all
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              {(['incoming', 'captured', 'isolated'] as TrafficCategory[]).map((cat) => {
                const meta = CATEGORY_META[cat];
                const isSelected = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(isSelected ? 'all' : cat)}
                    aria-pressed={isSelected}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-all ${
                      isSelected
                        ? 'border-slate-600 bg-slate-800/70'
                        : 'border-slate-800/80 bg-[#070B13]/60 hover:border-slate-700 hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                      <div>
                        <div className="text-xs font-medium text-slate-100">{meta.label}</div>
                        <div className="text-[11px] text-slate-400">{meta.description}</div>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-slate-500">
                      {isSelected ? 'ACTIVE' : 'FILTER'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Interactive Topology Canvas (8 cols on desktop) */}
        <div className="relative col-span-12 flex flex-col justify-between bg-[#06090F]/70 p-4 sm:p-5 lg:col-span-8">
          {/* Map Top Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              <span className="font-mono text-xs text-slate-300">
                TOPOLOGY // RFC-5737 MOCK SENSORS
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleStaticFallback}
              aria-pressed={motionDisabled}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B111C] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
            >
              {motionDisabled ? (
                <>
                  <PlayCircle className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Static Map (Fallback On)</span>
                </>
              ) : (
                <>
                  <PauseCircle className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Live Motion</span>
                </>
              )}
            </button>
          </div>

          {/* SVG Topology Network Map */}
          <div className="cyber-grid-bg relative overflow-hidden rounded-xl border border-slate-800/90 bg-[#05080E]">
            <svg
              viewBox="0 0 1000 440"
              role="img"
              aria-label="Simulated live SSH and Telnet traffic map across adaptive honeypot nodes"
              className="h-[280px] w-full sm:h-[340px] lg:h-[370px]"
            >
              <defs>
                <radialGradient id="oracleGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(34,211,238,0.24)" />
                  <stop offset="100%" stopColor="rgba(34,211,238,0)" />
                </radialGradient>
                <radialGradient id="vaultGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(244,63,94,0.20)" />
                  <stop offset="100%" stopColor="rgba(244,63,94,0)" />
                </radialGradient>
              </defs>

              {/* Ambient Dot Matrix */}
              <g fill="rgba(148,163,184,0.12)">
                {bgDots.map((dot, idx) => (
                  <circle key={idx} cx={dot.x} cy={dot.y} r={1.2} />
                ))}
              </g>

              {/* Subtle Concentric Mesh Rings around AI Core */}
              <circle
                cx={510}
                cy={235}
                r={140}
                fill="none"
                stroke="rgba(148,163,184,0.08)"
                strokeDasharray="4 6"
              />
              <circle
                cx={510}
                cy={235}
                r={260}
                fill="none"
                stroke="rgba(148,163,184,0.06)"
                strokeDasharray="2 8"
              />

              {/* Center Glows */}
              <circle cx={510} cy={205} r={88} fill="url(#oracleGlow)" />
              <circle cx={510} cy={300} r={74} fill="url(#vaultGlow)" />

              {/* Subtle 21st.dev Bot-Detection-inspired Radar Sweep around AI Oracle */}
              {!motionDisabled && (
                <motion.g
                  style={{ transformOrigin: '510px 205px' }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
                >
                  <path
                    d="M 510 205 L 645 162 A 142 142 0 0 1 628 286 Z"
                    fill="rgba(34, 211, 238, 0.06)"
                  />
                  <line
                    x1={510}
                    y1={205}
                    x2={645}
                    y2={162}
                    stroke="rgba(34, 211, 238, 0.28)"
                    strokeWidth={1}
                  />
                </motion.g>
              )}

              {/* Traffic Arcs */}
              {visibleArcs.map((arc, index) => {
                const fromNode = nodeMap.get(arc.from);
                const toNode = nodeMap.get(arc.to);
                if (!fromNode || !toNode) return null;

                const d = buildArcPath(fromNode, toNode);
                const stroke = CATEGORY_META[arc.category].stroke;

                return (
                  <g key={arc.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={stroke}
                      strokeOpacity={0.28}
                      strokeWidth={1.6}
                      strokeDasharray={arc.category === 'incoming' ? '5 5' : undefined}
                    />
                    {!motionDisabled && (
                      <motion.path
                        d={d}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={2.2}
                        strokeLinecap="round"
                        strokeDasharray="10 140"
                        initial={{ strokeDashoffset: 150, opacity: 0.9 }}
                        animate={{ strokeDashoffset: 0, opacity: [0.3, 1, 0.3] }}
                        transition={{
                          duration: 2.8 + (index % 3) * 0.6,
                          repeat: Infinity,
                          ease: 'linear',
                          delay: index * 0.22,
                        }}
                      />
                    )}
                  </g>
                );
              })}

              {/* Network Nodes */}
              {NETWORK_NODES.map((node) => {
                const isSelected = selectedNode.id === node.id;
                const color =
                  node.kind === 'core' && node.id === 'ai-core'
                    ? '#22D3EE'
                    : node.status === 'isolated'
                      ? '#F43F5E'
                      : node.status === 'incoming'
                        ? '#F59E0B'
                        : '#22D3EE';

                const radius = node.kind === 'core' ? 12 : node.kind === 'decoy' ? 8.5 : 5.5;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.label} in ${node.region}, ${node.activeSessions} simulated sessions`}
                    onClick={() => setSelectedNode(node)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedNode(node);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    {/* Subtle Pulse Ring for active decoys & core (skipped in static fallback) */}
                    {!motionDisabled && node.kind !== 'origin' && (
                      <motion.circle
                        r={radius + 6}
                        fill="none"
                        stroke={color}
                        strokeWidth={1}
                        initial={{ scale: 0.85, opacity: 0.55 }}
                        animate={{ scale: 1.45, opacity: 0 }}
                        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeOut' }}
                      />
                    )}

                    {/* Selection Halo */}
                    {isSelected && (
                      <circle
                        r={radius + 6}
                        fill="none"
                        stroke="#F8FAFC"
                        strokeWidth={1.5}
                        strokeOpacity={0.85}
                      />
                    )}

                    {/* Node Body */}
                    <circle
                      r={radius}
                      fill="#0B111C"
                      stroke={color}
                      strokeWidth={node.kind === 'core' ? 2.5 : 2}
                    />
                    <circle r={radius * 0.42} fill={color} />

                    {/* Crisp Label */}
                    <g transform={`translate(0, ${radius + 14})`}>
                      <rect
                        x={-54}
                        y={-9}
                        width={108}
                        height={15}
                        rx={4}
                        fill="rgba(6,9,15,0.86)"
                        stroke="rgba(148,163,184,0.16)"
                        strokeWidth={0.7}
                      />
                      <text
                        textAnchor="middle"
                        y={1.5}
                        fill={isSelected ? '#F8FAFC' : '#CBD5E1'}
                        fontSize="9.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {node.label}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>

            {/* Bottom Inspector Strip inside Canvas */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/90 bg-[#080D16]/95 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2.5">
                <Cpu className="h-4 w-4 text-cyan-400" />
                <span className="font-mono font-medium text-slate-100">{selectedNode.label}</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300">{selectedNode.region}</span>
                {selectedNode.persona && (
                  <>
                    <span className="hidden text-slate-500 sm:inline">·</span>
                    <span className="hidden font-mono text-[11px] text-cyan-300 sm:inline">
                      {selectedNode.persona}
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-[11px] uppercase ${
                    selectedNode.status === 'isolated'
                      ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                      : selectedNode.status === 'incoming'
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                        : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                  }`}
                >
                  {selectedNode.status}
                </span>
                <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                  {selectedNode.activeSessions} active sessions
                </span>
              </div>
            </div>
          </div>

          <p className="mt-2.5 text-right font-mono text-[10.5px] text-slate-500">
            Simulated topology preview · Click any node to inspect decoy persona ·{' '}
            {motionDisabled ? 'Static fallback active' : 'Subtle motion enabled'}
          </p>
        </div>
      </div>
    </section>
  );
}
