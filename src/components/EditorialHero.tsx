import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Lock,
  Pause,
  Play,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

interface EditorialHeroProps {
  onExploreDashboard: () => void;
  onSeeHowItWorks: () => void;
  isStaticMotion: boolean;
  onToggleStaticMotion: () => void;
}

interface FloatingInsight {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  accent?: 'green' | 'ink';
}

const MOBILE_INSIGHTS: FloatingInsight[] = [
  {
    id: 'ssh',
    title: 'SSH session captured',
    subtitle: 'Adaptive Ubuntu decoy engaged simulated probe · :22',
    badge: 'SSH',
    accent: 'ink',
  },
  {
    id: 'di',
    title: 'Deception Index 94',
    subtitle: 'AI personas hold automated probes 4m 18s avg',
    badge: 'DI 94.2',
    accent: 'green',
  },
  {
    id: 'isolated',
    title: 'Threat isolated',
    subtitle: 'Zero-egress MicroVM vault halted simulated payload',
    badge: 'ISOLATED',
    accent: 'green',
  },
  {
    id: 'signal',
    title: '99.4% signal accuracy',
    subtitle: '142 ms mean containment · RFC 5737 mock stream',
    badge: '142 MS',
    accent: 'ink',
  },
];

const MAP_NODES = [
  { id: 'eu-ssh', x: 185, y: 145, label: 'eu-ssh-01', role: 'decoy', active: true },
  { id: 'us-ssh', x: 325, y: 125, label: 'us-ssh-02', role: 'decoy', active: false },
  { id: 'ap-tel', x: 350, y: 268, label: 'ap-tel-03', role: 'isolated', active: true },
  { id: 'sa-tel', x: 170, y: 278, label: 'sa-tel-04', role: 'decoy', active: false },
  { id: 'oracle', x: 260, y: 196, label: 'ai-oracle', role: 'core', active: true },
  { id: 'orig-1', x: 86, y: 168, label: 'sim-203', role: 'origin', active: false },
  { id: 'orig-2', x: 428, y: 184, label: 'sim-198', role: 'origin', active: false },
  { id: 'orig-3', x: 118, y: 318, label: 'sim-192', role: 'origin', active: false },
  { id: 'orig-4', x: 405, y: 312, label: 'sim-198b', role: 'origin', active: false },
];

const MAP_ARCS = [
  { id: 'a1', d: 'M 86 168 Q 130 132 185 145', isolated: false },
  { id: 'a2', d: 'M 185 145 Q 222 162 260 196', isolated: false },
  { id: 'a3', d: 'M 428 184 Q 380 140 325 125', isolated: false },
  { id: 'a4', d: 'M 325 125 Q 296 164 260 196', isolated: false },
  { id: 'a5', d: 'M 405 312 Q 384 282 350 268', isolated: true },
  { id: 'a6', d: 'M 350 268 Q 308 232 260 196', isolated: true },
  { id: 'a7', d: 'M 118 318 Q 145 292 170 278', isolated: false },
  { id: 'a8', d: 'M 170 278 Q 214 238 260 196', isolated: false },
];

export function EditorialHero({
  onExploreDashboard,
  onSeeHowItWorks,
  isStaticMotion,
  onToggleStaticMotion,
}: EditorialHeroProps) {
  const prefersReducedMotion = useReducedMotion();
  const motionDisabled = Boolean(prefersReducedMotion) || isStaticMotion;
  const [selectedNodeId, setSelectedNodeId] = useState<string>('oracle');

  const selectedNode = MAP_NODES.find((n) => n.id === selectedNodeId) ?? MAP_NODES[4];

  return (
    <section
      id="overview"
      aria-label="Hero overview"
      className="relative overflow-hidden pt-8 pb-14 sm:pt-11 sm:pb-16"
    >
      <div className="relative mx-auto max-w-[1320px] px-5 sm:px-8">
        {/* Top-Right Circular Editorial Stamp (echoing reference top-right badge) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2 right-6 hidden h-26 w-26 items-center justify-center lg:flex"
        >
          <motion.svg
            viewBox="0 0 120 120"
            className="h-full w-full text-[#6B7075]"
            animate={motionDisabled ? undefined : { rotate: 360 }}
            transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
          >
            <defs>
              <path
                id="spectre-stamp-circle"
                d="M 60, 60 m -45, 0 a 45,45 0 1,1 90,0 a 45,45 0 1,1 -90,0"
              />
            </defs>
            <text
              fill="currentColor"
              fontSize="7.6"
              fontWeight="500"
              letterSpacing="1.6"
              fontFamily="Inter, sans-serif"
            >
              <textPath href="#spectre-stamp-circle">
                ADAPTIVE DECEPTION · SIMULATED SIGNAL ·
              </textPath>
            </text>
          </motion.svg>
          <span className="absolute text-base text-[#111315]">✦</span>
        </div>

        {/* Centered Editorial Title Block */}
        <div className="relative z-10 mx-auto max-w-[860px] text-center">
          <h1 className="font-serif text-[46px] leading-[0.98] font-normal tracking-[-0.025em] text-[#111315] sm:text-[64px] lg:text-[74px]">
            See the threats.
            <br />
            Understand the signal.
          </h1>

          <p className="mx-auto mt-5 max-w-[530px] text-[15px] leading-[1.6] text-[#6B7075] sm:text-[16px]">
            Spectre deploys adaptive AI honeypots that detect, study, and respond to suspicious
            SSH and Telnet activity—turning noisy probes into calm, isolated intelligence.
          </p>

          {/* Primary & Secondary Pill CTAs */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onExploreDashboard}
              className="inline-flex items-center gap-2 rounded-full bg-[#111315] px-6 py-3 text-[13.5px] font-medium text-[#F7F6F2] shadow-[0_12px_28px_-10px_rgba(17,19,21,0.45)] transition-colors hover:bg-[#23272B]"
            >
              <span>Explore the dashboard</span>
              <ArrowRight className="h-4 w-4 text-[#86EFAC]" />
            </button>

            <button
              type="button"
              onClick={onSeeHowItWorks}
              className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white px-5 py-3 text-[13.5px] font-medium text-[#111315] editorial-pill-shadow transition-colors hover:border-black/20 hover:bg-[#FAF9F6]"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#111315] text-white">
                <Play className="h-2.5 w-2.5 fill-current" />
              </span>
              <span>See how it works</span>
            </button>
          </div>
        </div>

        {/* Spacious Editorial Stage: Flanking Tilted Cards + Connector Lines + Monochrome Network Map */}
        <div className="relative mx-auto mt-10 max-w-[1180px] pt-2 lg:mt-6 lg:min-h-[470px]">
          {/* Thin Curved SVG Connector Lines (Desktop only, echoing reference) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1180 460"
            className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
          >
            {/* Left card to central map */}
            <path
              d="M 145 140 C 145 275, 250 325, 360 305"
              fill="none"
              stroke="rgba(17, 19, 21, 0.14)"
              strokeWidth="1.2"
            />
            {/* Right card to central map */}
            <path
              d="M 1035 160 C 1035 285, 920 335, 815 305"
              fill="none"
              stroke="rgba(17, 19, 21, 0.14)"
              strokeWidth="1.2"
            />
          </svg>

          {/* Far-Left Tilted Floating Card (Desktop) */}
          <motion.div
            initial={motionDisabled ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="editorial-card-shadow absolute top-0 left-2 z-20 hidden w-[210px] -rotate-[5deg] rounded-[22px] border border-black/[0.06] bg-white p-4 lg:block xl:left-6"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFEDE6] text-[#111315]">
              <Terminal className="h-3.5 w-3.5" />
            </div>
            <h2 className="mt-3 text-[14px] leading-snug font-semibold text-[#111315]">
              SSH session captured
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[#6B7075]">
              Adaptive Ubuntu decoy engaged simulated probe on port 22.
            </p>
          </motion.div>

          {/* Far-Right Tilted Floating Card (Desktop) */}
          <motion.div
            initial={motionDisabled ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="editorial-card-shadow absolute top-14 right-2 z-20 hidden w-[215px] rotate-[5deg] rounded-[22px] border border-black/[0.06] bg-white p-4 lg:block xl:right-6"
          >
            {/* Mini Decoy Node Cluster (adapting reference avatar cluster) */}
            <div className="flex items-center -space-x-1.5">
              {['EU', 'US', 'AP'].map((code) => (
                <span
                  key={code}
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-[#111315] font-mono text-[9px] font-medium text-[#F7F6F2]"
                >
                  {code}
                </span>
              ))}
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-[#DCFCE7] font-mono text-[9px] font-semibold text-[#15803D]">
                +14
              </span>
            </div>
            <h2 className="mt-3 text-[14px] leading-snug font-semibold text-[#111315]">
              Deception Index 94
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[#6B7075]">
              Believable AI personas hold automated scanners 4m 18s avg.
            </p>
          </motion.div>

          {/* Central Abstract Monochrome Threat-Network Map Stage */}
          <div className="relative mx-auto flex max-w-[540px] flex-col items-center lg:pt-14">
            {/* Subtle Ghost Flanking Cards (echoing reference layered depth) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-12 -left-16 hidden h-28 w-24 -rotate-[8deg] rounded-2xl border border-black/[0.05] bg-white/75 p-2.5 shadow-sm lg:block"
            >
              <div className="h-full w-full rounded-xl bg-[#EFEDE6]/80 p-2 font-mono text-[8.5px] text-[#6B7075]">
                <div>RFC-5737</div>
                <div className="mt-1 text-[#111315]">203.0.113.19</div>
                <div className="mt-3 h-1 w-10 rounded bg-[#111315]/20" />
                <div className="mt-1 h-1 w-7 rounded bg-[#15803D]/40" />
              </div>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-[-58px] bottom-10 hidden h-28 w-24 rotate-[8deg] rounded-2xl border border-black/[0.05] bg-white/75 p-2.5 shadow-sm lg:block"
            >
              <div className="h-full w-full rounded-xl bg-[#111315] p-2 font-mono text-[8.5px] text-[#E5E7EB]">
                <div className="text-[#86EFAC]">VAULT #04</div>
                <div className="mt-1">egress: 0</div>
                <div className="mt-4 h-1 w-11 rounded bg-white/25" />
                <div className="mt-1 h-1 w-8 rounded bg-[#86EFAC]/60" />
              </div>
            </div>

            {/* Central Monochrome Map Card/Sculpture */}
            <div className="paper-dot-grid editorial-card-shadow relative w-full overflow-hidden rounded-[32px] border border-black/[0.07] bg-white/90 px-4 pt-4 pb-3">
              {/* Top Minimal Map Caption + Motion Toggle */}
              <div className="flex items-center justify-between px-2 pb-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] tracking-wide text-[#6B7075] uppercase">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      motionDisabled ? 'bg-[#6B7075]' : 'bg-[#15803D]'
                    }`}
                  />
                  Simulated Threat Mesh
                </span>
                <button
                  type="button"
                  onClick={onToggleStaticMotion}
                  aria-pressed={motionDisabled}
                  className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-[#F7F6F2] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#111315] transition-colors hover:bg-[#EFEDE6]"
                >
                  {motionDisabled ? (
                    <>
                      <Play className="h-2.5 w-2.5" />
                      <span>Static</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-2.5 w-2.5 text-[#15803D]" />
                      <span>Live</span>
                    </>
                  )}
                </button>
              </div>

              {/* Abstract Monochrome Network SVG */}
              <svg
                viewBox="0 0 520 355"
                role="img"
                aria-label="Abstract monochrome threat-network map showing honeypot nodes and simulated live connections"
                className="h-[270px] w-full sm:h-[325px]"
              >
                {/* Concentric Orbital Hairlines */}
                <ellipse
                  cx={260}
                  cy={195}
                  rx={196}
                  ry={128}
                  fill="none"
                  stroke="rgba(17,19,21,0.08)"
                  strokeDasharray="3 5"
                />
                <ellipse
                  cx={260}
                  cy={195}
                  rx={136}
                  ry={88}
                  fill="none"
                  stroke="rgba(17,19,21,0.1)"
                />
                <circle
                  cx={260}
                  cy={196}
                  r={46}
                  fill="rgba(17,19,21,0.025)"
                  stroke="rgba(17,19,21,0.12)"
                />

                {/* Abstract Monochrome Stippled Continents Silhouette */}
                <g fill="rgba(17,19,21,0.08)">
                  {[
                    [115, 130], [128, 125], [142, 132], [134, 144], [150, 148],
                    [168, 138], [182, 148], [198, 136], [212, 144], [225, 135],
                    [292, 118], [306, 124], [322, 116], [338, 126], [352, 136],
                    [366, 148], [380, 142], [154, 248], [168, 260], [182, 272],
                    [196, 262], [326, 248], [342, 258], [358, 268], [372, 256],
                  ].map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r={2.2} />
                  ))}
                </g>

                {/* Simulated Network Arcs */}
                {MAP_ARCS.map((arc, idx) => (
                  <g key={arc.id}>
                    <path
                      d={arc.d}
                      fill="none"
                      stroke={arc.isolated ? '#15803D' : '#111315'}
                      strokeOpacity={arc.isolated ? 0.34 : 0.22}
                      strokeWidth={1.35}
                      strokeDasharray={arc.isolated ? undefined : '4 4'}
                    />
                    {!motionDisabled && (
                      <motion.path
                        d={arc.d}
                        fill="none"
                        stroke={arc.isolated ? '#15803D' : '#111315'}
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeDasharray="8 110"
                        initial={{ strokeDashoffset: 118, opacity: 0.85 }}
                        animate={{ strokeDashoffset: 0, opacity: [0.25, 0.9, 0.25] }}
                        transition={{
                          duration: 2.9 + (idx % 3) * 0.55,
                          repeat: Infinity,
                          ease: 'linear',
                          delay: idx * 0.2,
                        }}
                      />
                    )}
                  </g>
                ))}

                {/* Network Nodes */}
                {MAP_NODES.map((node) => {
                  const isCore = node.role === 'core';
                  const isIsolated = node.role === 'isolated';
                  const isOrigin = node.role === 'origin';
                  const isSelected = selectedNodeId === node.id;
                  const r = isCore ? 9 : isOrigin ? 4.2 : 6.5;

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect node ${node.label}`}
                      onClick={() => setSelectedNodeId(node.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNodeId(node.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      {!motionDisabled && node.active && (
                        <motion.circle
                          r={r + 5}
                          fill="none"
                          stroke={isIsolated || isCore ? '#15803D' : '#111315'}
                          strokeWidth={1}
                          initial={{ scale: 0.85, opacity: 0.45 }}
                          animate={{ scale: 1.55, opacity: 0 }}
                          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeOut' }}
                        />
                      )}
                      {isSelected && (
                        <circle
                          r={r + 5}
                          fill="none"
                          stroke="#15803D"
                          strokeWidth={1.5}
                        />
                      )}
                      <circle
                        r={r}
                        fill={isCore ? '#111315' : '#FFFFFF'}
                        stroke={isIsolated ? '#15803D' : '#111315'}
                        strokeWidth={isOrigin ? 1.4 : 2}
                      />
                      <circle
                        r={r * 0.38}
                        fill={isCore ? '#86EFAC' : isIsolated ? '#15803D' : '#111315'}
                      />
                      {!isOrigin && (
                        <text
                          y={r + 13}
                          textAnchor="middle"
                          fontSize="9"
                          fontFamily="JetBrains Mono, monospace"
                          fill="#4B5056"
                        >
                          {node.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Compact Selected Node Readout */}
              <div className="mt-1 flex items-center justify-between border-t border-black/[0.06] px-2 pt-2.5 text-[11px]">
                <span className="font-mono font-medium text-[#111315]">
                  node://{selectedNode.label}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                  {selectedNode.role === 'isolated'
                    ? 'Payload quarantined'
                    : selectedNode.role === 'core'
                      ? 'Adaptive AI oracle active'
                      : 'Monitoring simulated probe'}
                </span>
              </div>
            </div>

            {/* Orbital Overlapping Cards (Desktop — mirroring Focus / Ideas / Plan in reference) */}
            {/* Top Overlapping Pill Card */}
            <div className="editorial-card-shadow absolute top-2 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-2.5 rounded-2xl border border-black/[0.06] bg-white/95 px-3.5 py-2.5 backdrop-blur-sm lg:flex">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <div className="text-[13px] leading-tight font-semibold text-[#111315]">
                  Threat isolated
                </div>
                <div className="text-[11px] text-[#6B7075]">Zero-egress MicroVM vault</div>
              </div>
            </div>

            {/* Mid-Left Overlapping Card */}
            <div className="editorial-card-shadow absolute top-44 -left-12 z-20 hidden w-[188px] -rotate-[3deg] items-center gap-2.5 rounded-2xl border border-black/[0.06] bg-white/95 p-3 backdrop-blur-sm lg:flex">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFEDE6] text-[#111315]">
                <Activity className="h-4 w-4" />
              </span>
              <div>
                <div className="text-[12.5px] leading-tight font-semibold text-[#111315]">
                  Signal clarity
                </div>
                <div className="text-[10.5px] text-[#6B7075]">99.4% acc · 142ms</div>
              </div>
            </div>

            {/* Lower-Right Overlapping Card */}
            <div className="editorial-card-shadow absolute right-[-44px] bottom-16 z-20 hidden w-[192px] rotate-[3deg] items-center gap-2.5 rounded-2xl border border-black/[0.06] bg-white/95 p-3 backdrop-blur-sm lg:flex">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                <Lock className="h-4 w-4" />
              </span>
              <div>
                <div className="text-[12.5px] leading-tight font-semibold text-[#111315]">
                  AI Persona
                </div>
                <div className="text-[10.5px] text-[#6B7075]">OpenSSH & BusyBox</div>
              </div>
            </div>
          </div>

          {/* Reflowed Cards Grid for Tablet & Mobile (< lg) */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {MOBILE_INSIGHTS.map((item) => (
              <div
                key={item.id}
                className="editorial-pill-shadow flex items-start justify-between gap-3 rounded-2xl border border-black/[0.06] bg-white p-4"
              >
                <div>
                  <h2 className="text-[13.5px] font-semibold text-[#111315]">{item.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B7075]">{item.subtitle}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium ${
                    item.accent === 'green'
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : 'bg-[#EFEDE6] text-[#111315]'
                  }`}
                >
                  {item.badge}
                </span>
              </div>
            ))}
          </div>

          {/* Bottom-Left & Bottom-Right Editorial Anchors (matching reference corners) */}
          <div className="mt-10 flex flex-col justify-between gap-6 border-t border-black/[0.06] pt-6 sm:flex-row sm:items-end lg:mt-4 lg:border-t-0 lg:pt-0">
            {/* Bottom-Left: Monitoring simulated activity + compact metrics */}
            <div className="lg:max-w-[290px]">
              <div className="mb-2 h-[1px] w-6 bg-[#111315]/40" />
              <div className="flex items-center gap-2 text-xs font-medium text-[#111315]">
                <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                <span>Monitoring simulated activity</span>
              </div>
              <p className="mt-0.5 text-[11.5px] text-[#6B7075]">
                Mock RFC 5737 telemetry · Not connected to live attack traffic.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <div className="flex items-center -space-x-1">
                  <span className="h-5 w-5 rounded-full border border-[#F7F6F2] bg-[#111315]" />
                  <span className="h-5 w-5 rounded-full border border-[#F7F6F2] bg-[#4B5056]" />
                  <span className="h-5 w-5 rounded-full border border-[#F7F6F2] bg-[#15803D]" />
                  <span className="flex h-5 items-center rounded-full border border-[#F7F6F2] bg-white px-1.5 font-mono text-[9.5px] font-medium text-[#111315]">
                    +14
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono text-[11px] text-[#4B5056] tabular-nums">
                  <span>DI 94.2</span>
                  <span className="text-black/20">·</span>
                  <span>99.4% Acc</span>
                  <span className="text-black/20">·</span>
                  <span>142ms</span>
                </div>
              </div>
            </div>

            {/* Bottom-Right: Editorial Sign-Off */}
            <div className="text-left sm:text-right">
              <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs text-[#111315]">
                <span>✦</span>
                <span className="inline-block h-[1px] w-5 bg-[#111315]/35" />
              </div>
              <div className="text-[13px] leading-snug font-medium text-[#6B7075]">
                Less noise.
                <br />
                More signal.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
