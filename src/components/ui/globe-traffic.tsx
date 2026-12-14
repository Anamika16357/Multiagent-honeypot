"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/* ──────────────────────────────────────────────────────────────────────────
   Globe Traffic — live requests flying across a dotted 3D globe.

   A canvas-rendered orthographic globe (≈3.4k land dots, no WebGL, no
   deps). Every request launches a comet along the great circle from the
   user's city to the edge region that served it, lands with a pulse, and
   ticks the live counters. Drag to spin with inertia; hover a region to
   fly the camera there and isolate its traffic. Feed it real events with
   `subscribe`, or let it simulate.
   ────────────────────────────────────────────────────────────────────────── */

export type GlobeRegion = { id: string; name: string; code: string; lat: number; lon: number; hue?: number };
export type GlobeRequest = { from: [number, number]; to: string; status?: number; ms?: number };

export type GlobeTrafficProps = {
  regions?: GlobeRegion[];
  /** Simulated requests per second. Default 14. Set 0 to only use `subscribe`. */
  rate?: number;
  /** Push real requests: call emit() for each one. Return an unsubscribe function. */
  subscribe?: (emit: (r: GlobeRequest) => void) => () => void;
  title?: string;
  /** Status suffix shown next to title (e.g. 'live', 'schema preview · simulated', 'backend offline'). */
  statusLabel?: string;
  /** Status dot color variant. */
  statusTone?: "live" | "preview" | "offline";
  /** Auto-rotation speed in degrees per second. Default 6. */
  spin?: number;
  className?: string;
  style?: React.CSSProperties;
};

export const GLOBE_REGIONS: GlobeRegion[] = [
  { id: "iad", name: "US East", code: "IAD", lat: 38.95, lon: -77.45, hue: 214 },
  { id: "sfo", name: "US West", code: "SFO", lat: 37.62, lon: -122.38, hue: 196 },
  { id: "gru", name: "São Paulo", code: "GRU", lat: -23.43, lon: -46.47, hue: 152 },
  { id: "fra", name: "Frankfurt", code: "FRA", lat: 50.04, lon: 8.56, hue: 268 },
  { id: "lhr", name: "London", code: "LHR", lat: 51.47, lon: -0.45, hue: 290 },
  { id: "bom", name: "Mumbai", code: "BOM", lat: 19.09, lon: 72.87, hue: 28 },
  { id: "sin", name: "Singapore", code: "SIN", lat: 1.36, lon: 103.99, hue: 340 },
  { id: "hnd", name: "Tokyo", code: "HND", lat: 35.55, lon: 139.78, hue: 0 },
  { id: "syd", name: "Sydney", code: "SYD", lat: -33.94, lon: 151.18, hue: 48 },
];

// [lat, lon, weight]
const CITIES: [number, number, number][] = [
  [40.71, -74.0, 9], [34.05, -118.24, 7], [41.88, -87.63, 5], [29.76, -95.37, 4], [43.65, -79.38, 4], [19.43, -99.13, 5], [47.61, -122.33, 3],
  [25.76, -80.19, 3], [-23.55, -46.63, 6], [-34.6, -58.38, 4], [4.71, -74.07, 3], [-12.05, -77.04, 2], [-33.45, -70.67, 2],
  [51.51, -0.13, 8], [48.86, 2.35, 6], [52.52, 13.4, 5], [40.42, -3.7, 4], [41.9, 12.5, 3], [52.37, 4.9, 3], [59.33, 18.07, 2], [50.45, 30.52, 2], [41.01, 28.98, 4],
  [30.04, 31.24, 4], [6.52, 3.38, 4], [-1.29, 36.82, 3], [-26.2, 28.05, 3], [33.57, -7.59, 2], [25.2, 55.27, 4], [24.71, 46.68, 3],
  [19.08, 72.88, 9], [28.61, 77.21, 8], [12.97, 77.59, 8], [13.08, 80.27, 4], [22.57, 88.36, 4], [24.86, 67.0, 3], [23.81, 90.41, 3],
  [1.35, 103.82, 5], [13.76, 100.5, 4], [-6.21, 106.85, 6], [14.6, 120.98, 4], [10.82, 106.63, 4], [3.14, 101.69, 3],
  [35.68, 139.69, 8], [37.57, 126.98, 6], [31.23, 121.47, 7], [39.9, 116.4, 6], [22.32, 114.17, 4], [25.03, 121.57, 3],
  [-33.87, 151.21, 4], [-37.81, 144.96, 3], [-36.85, 174.76, 2],
];

const LAND =
  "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";

/* ── math ───────────────────────────────────────────────────────────────── */

const RAD = Math.PI / 180;
type V3 = [number, number, number];
const toV = (lat: number, lon: number): V3 => {
  const la = lat * RAD, lo = lon * RAD;
  return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
};
function rot(v: V3, yaw: number, pitch: number): V3 {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const x1 = v[0] * cy - v[2] * sy;
  const z1 = v[0] * sy + v[2] * cy;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const y2 = v[1] * cp - z1 * sp;
  const z2 = v[1] * sp + z1 * cp;
  return [x1, y2, z2];
}
function slerp(a: V3, b: V3, t: number): V3 {
  const d = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const om = Math.acos(d);
  if (om < 1e-4) return a;
  const s = Math.sin(om);
  const k1 = Math.sin((1 - t) * om) / s, k2 = Math.sin(t * om) / s;
  return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
}

function decodeLand(): V3[] {
  if (typeof atob === "undefined") return [];
  const bin = atob(LAND);
  const out: V3[] = [];
  for (let i = 0; i + 2 < bin.length; i += 3) {
    const v = (bin.charCodeAt(i) << 16) | (bin.charCodeAt(i + 1) << 8) | bin.charCodeAt(i + 2);
    const lat = (v >> 12) / 4 - 90;
    const lon = (v & 4095) / 4 - 180;
    out.push(toV(lat, lon));
  }
  return out;
}

type Arc = { a: V3; b: V3; t0: number; dur: number; region: string; hue: number; err: boolean; h: number; landed?: boolean };
type Pulse = { v: V3; t0: number; hue: number; err: boolean };

function useScope() {
  return "gt" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
}

/* ══════════════════════════════════════════════════════════════════════════ */

export function GlobeTraffic({
  regions = GLOBE_REGIONS,
  rate = 14,
  subscribe,
  title = "Edge traffic",
  statusLabel = "live",
  statusTone = "live",
  spin = 6,
  className,
  style,
}: GlobeTrafficProps) {
  const sc = useScope();
  const rootRef = React.useRef(null as HTMLDivElement | null);
  const wrapRef = React.useRef(null as HTMLDivElement | null);
  const canvasRef = React.useRef(null as HTMLCanvasElement | null);
  const tipRef = React.useRef(null as HTMLDivElement | null);
  const screen = React.useRef({} as { [id: string]: { x: number; y: number; vis: boolean } });

  const [dark, setDark] = React.useState(true);
  const [focus, setFocus] = React.useState("");
  const [paused, setPaused] = React.useState(false);
  const [stats, setStats] = React.useState({
    total: 0,
    rps: 0,
    err: 0,
    p50: 0,
    by: {} as { [id: string]: { rps: number; n: number; p50: number; spark: number[] } },
    spark: [] as number[],
  });

  const sim = React.useRef({
    yaw: 20 * RAD,
    pitch: 18 * RAD,
    vyaw: 0,
    vpitch: 0,
    target: null as null | { yaw: number; pitch: number },
    dragging: false,
    lastInput: -1e9,
    arcs: [] as Arc[],
    pulses: [] as Pulse[],
    log: [] as { t: number; region: string; ms: number; err: boolean }[],
    total: 0,
    focus: "",
    paused: false,
    hover: "",
  });

  React.useEffect(() => {
    sim.current.focus = focus;
    sim.current.paused = paused;
  }, [focus, paused]);

  const land = React.useMemo(() => decodeLand(), []);
  const regionVs = React.useMemo(() => {
    const o: { [id: string]: V3 } = {};
    regions.forEach((r) => (o[r.id] = toV(r.lat, r.lon)));
    return o;
  }, [regions]);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const check = () => setDark(!!el.closest(".dark"));
    check();
    const mo = new MutationObserver(check);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  /* ── request intake ── */
  const emit = React.useCallback(
    (r: GlobeRequest) => {
      const s = sim.current;
      if (s.paused) return;
      const reg = regions.find((x) => x.id === r.to);
      if (!reg) return;
      const a = toV(r.from[0], r.from[1]);
      const b = regionVs[reg.id];
      const dist = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
      const err = (r.status ?? 200) >= 500;
      const now = performance.now();
      s.arcs.push({ a, b, t0: now, dur: 700 + dist * 650, region: reg.id, hue: reg.hue ?? 214, err, h: Math.min(0.32, 0.05 + dist * 0.15) });
      if (s.arcs.length > 260) s.arcs.splice(0, s.arcs.length - 260);
      s.total++;
      s.log.push({ t: now, region: reg.id, ms: r.ms ?? 20 + Math.random() * 60, err });
    },
    [regions, regionVs],
  );

  // nearest region for a city
  const nearest = React.useCallback(
    (lat: number, lon: number) => {
      const v = toV(lat, lon);
      let best = regions[0].id, bd = -2;
      for (const r of regions) {
        const w = regionVs[r.id];
        const d = v[0] * w[0] + v[1] * w[1] + v[2] * w[2];
        if (d > bd) {
          bd = d;
          best = r.id;
        }
      }
      return best;
    },
    [regions, regionVs],
  );

  // simulation (active only when rate > 0)
  React.useEffect(() => {
    if (!rate) return;
    const totalW = CITIES.reduce((s, c) => s + c[2], 0);
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const t = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!sim.current.paused) {
        acc += dt * rate * (0.75 + 0.5 * Math.sin(now / 2400) * Math.sin(now / 900));
        while (acc >= 1) {
          acc -= 1;
          let pick = Math.random() * totalW;
          let c = CITIES[0];
          for (const x of CITIES) {
            pick -= x[2];
            if (pick <= 0) {
              c = x;
              break;
            }
          }
          const jl = c[0] + (Math.random() - 0.5) * 3, jo = c[1] + (Math.random() - 0.5) * 3;
          let to = nearest(jl, jo);
          if (Math.random() < 0.3) to = regions[Math.floor(Math.random() * regions.length)].id;
          const near = to === nearest(jl, jo);
          emit({ from: [jl, jo], to, status: Math.random() < 0.012 ? 503 : 200, ms: (near ? 12 : 60) + Math.random() * (near ? 40 : 120) });
        }
      }
      raf = requestAnimationFrame(t);
    };
    raf = requestAnimationFrame(t);
    return () => cancelAnimationFrame(raf);
  }, [rate, emit, nearest, regions]);

  React.useEffect(() => {
    if (!subscribe) return;
    return subscribe(emit);
  }, [subscribe, emit]);

  // stats (4 Hz)
  React.useEffect(() => {
    const iv = setInterval(() => {
      const s = sim.current;
      const now = performance.now();
      s.log = s.log.filter((l) => now - l.t < 5000);
      const by: { [id: string]: { rps: number; n: number; p50: number; spark: number[] } } = {};
      regions.forEach((r) => {
        const ls = s.log.filter((l) => l.region === r.id);
        const ms = ls.map((l) => l.ms).sort((a, b) => a - b);
        by[r.id] = { rps: ls.length / 5, n: ls.length, p50: ms.length ? ms[Math.floor(ms.length / 2)] : 0, spark: [] };
      });
      const all = s.log.map((l) => l.ms).sort((a, b) => a - b);
      setStats((p) => {
        const rps = s.log.length / 5;
        const nextBy: typeof by = {};
        regions.forEach((r) => (nextBy[r.id] = { ...by[r.id], spark: [...(p.by[r.id]?.spark || []), by[r.id].rps].slice(-24) }));
        return {
          total: s.total,
          rps,
          err: s.log.length ? (s.log.filter((l) => l.err).length / s.log.length) * 100 : 0,
          p50: all.length ? all[Math.floor(all.length / 2)] : 0,
          by: nextBy,
          spark: [...p.spark, rps].slice(-40),
        };
      });
    }, 250);
    return () => clearInterval(iv);
  }, [regions]);

  // fly to focused region
  React.useEffect(() => {
    if (!focus) return;
    const r = regions.find((x) => x.id === focus);
    if (!r) return;
    sim.current.target = { yaw: r.lon * RAD, pitch: Math.max(-0.6, Math.min(0.9, r.lat * RAD * 0.85)) };
  }, [focus, regions]);

  /* ── render loop ── */
  React.useEffect(() => {
    const cv = canvasRef.current;
    const wrap = wrapRef.current;
    if (!cv || !wrap) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const s = sim.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let visible = true;
    let size = 0;
    let dpr = 1;
    let last = performance.now();

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      size = Math.max(10, Math.min(r.width, r.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      cv.style.width = r.width + "px";
      cv.style.height = r.height + "px";
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(cv);

    const pal = () =>
      dark
        ? { dot: [170, 186, 214], ocean0: "rgba(30,42,72,.55)", ocean1: "rgba(8,10,18,0)", rim: "rgba(120,160,255,.35)", atmo: "rgba(80,130,255,", label: "rgba(235,240,255,.92)", sub: "rgba(235,240,255,.5)" }
        : { dot: [92, 104, 126], ocean0: "rgba(220,228,245,.9)", ocean1: "rgba(255,255,255,0)", rim: "rgba(60,90,180,.25)", atmo: "rgba(70,110,230,", label: "rgba(20,24,34,.9)", sub: "rgba(20,24,34,.5)" };

    function frame(now: number) {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const p = pal();

      // camera
      if (s.target) {
        let dy = s.target.yaw - s.yaw;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        s.yaw += dy * Math.min(1, dt * 4);
        s.pitch += (s.target.pitch - s.pitch) * Math.min(1, dt * 4);
        if (Math.abs(dy) < 0.002 && Math.abs(s.target.pitch - s.pitch) < 0.002) s.target = null;
      } else if (!s.dragging) {
        s.yaw += s.vyaw * dt;
        s.pitch += s.vpitch * dt;
        s.vyaw *= Math.pow(0.04, dt);
        s.vpitch *= Math.pow(0.04, dt);
        if (!reduce && !s.focus && now - s.lastInput > 2200 && !s.paused) s.yaw += spin * RAD * dt;
        s.pitch += (0.3 - s.pitch) * dt * 0.15 * (now - s.lastInput > 4000 ? 1 : 0);
      }
      s.pitch = Math.max(-1.2, Math.min(1.2, s.pitch));

      const W = cv!.width, H = cv!.height;
      const narrow = W / dpr < 520;
      const cx = W / 2, cy = H / 2 + (narrow ? 34 * dpr : 0);
      const R = (size * (narrow ? 0.4 : 0.42)) * dpr;
      ctx!.clearRect(0, 0, W, H);

      // atmosphere
      const g0 = ctx!.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.28);
      g0.addColorStop(0, p.atmo + (dark ? "0.28)" : "0.18)"));
      g0.addColorStop(0.35, p.atmo + (dark ? "0.10)" : "0.06)"));
      g0.addColorStop(1, p.atmo + "0)");
      ctx!.fillStyle = g0;
      ctx!.beginPath();
      ctx!.arc(cx, cy, R * 1.28, 0, Math.PI * 2);
      ctx!.fill();

      // sphere body
      const g1 = ctx!.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      g1.addColorStop(0, p.ocean0);
      g1.addColorStop(1, p.ocean1);
      ctx!.fillStyle = g1;
      ctx!.beginPath();
      ctx!.arc(cx, cy, R, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.strokeStyle = p.rim;
      ctx!.lineWidth = 1 * dpr;
      ctx!.stroke();

      // land dots
      const [dr, dg, db] = p.dot;
      const ds = Math.max(0.9, R / 260) * dpr * 0.62;
      for (let i = 0; i < land.length; i++) {
        const v = rot(land[i], s.yaw, s.pitch);
        if (v[2] <= 0.02) continue;
        const a = 0.2 + v[2] * 0.8;
        ctx!.fillStyle = `rgba(${dr},${dg},${db},${a})`;
        const r = ds * (0.55 + v[2] * 0.45);
        ctx!.fillRect(cx + v[0] * R - r, cy - v[1] * R - r, r * 2, r * 2);
      }

      // arcs
      const proj = (v: V3, alt: number) => {
        const k = 1 + alt;
        return { x: cx + v[0] * R * k, y: cy - v[1] * R * k, vis: v[2] > 0 || (v[0] * v[0] + v[1] * v[1]) * k * k > 1 };
      };
      ctx!.lineCap = "round";
      s.arcs = s.arcs.filter((a) => now - a.t0 < a.dur + 900);
      for (const arc of s.arcs) {
        const u = (now - arc.t0) / arc.dur;
        const dim = s.focus && arc.region !== s.focus;
        const head = Math.min(1, u);
        const tail = Math.max(0, Math.min(1, u - 0.38 - Math.max(0, u - 1) * 0.6));
        if (tail >= 1) continue;
        const steps = 22;
        let prev: { x: number; y: number; vis: boolean } | null = null;
        const ra = rot(arc.a, s.yaw, s.pitch), rb = rot(arc.b, s.yaw, s.pitch);
        for (let i = 0; i <= steps; i++) {
          const t = tail + ((head - tail) * i) / steps;
          const v = slerp(ra, rb, t);
          const pt = proj(v, Math.sin(Math.PI * t) * arc.h);
          if (prev && pt.vis && prev.vis) {
            const f = i / steps;
            const al = f * (dim ? 0.12 : 1);
            const col = arc.err ? `rgba(255,84,84,${al})` : `hsla(${arc.hue},95%,${dark ? 66 : 50}%,${al})`;
            ctx!.beginPath();
            ctx!.moveTo(prev.x, prev.y);
            ctx!.lineTo(pt.x, pt.y);
            if (!dim) {
              ctx!.strokeStyle = arc.err ? `rgba(255,84,84,${al * 0.18})` : `hsla(${arc.hue},95%,60%,${al * 0.18})`;
              ctx!.lineWidth = (2 + f * 4) * dpr;
              ctx!.stroke();
            }
            ctx!.strokeStyle = col;
            ctx!.lineWidth = (0.7 + f * 1.5) * dpr;
            ctx!.stroke();
          }
          prev = pt;
        }
        // head glow
        if (u < 1 && prev && prev.vis && !dim) {
          ctx!.fillStyle = arc.err ? "rgba(255,110,110,1)" : `hsla(${arc.hue},100%,${dark ? 78 : 55}%,1)`;
          ctx!.beginPath();
          ctx!.arc(prev.x, prev.y, 1.8 * dpr, 0, Math.PI * 2);
          ctx!.fill();
        }
        if (u >= 1 && !arc.landed) {
          arc.landed = true;
          s.pulses.push({ v: arc.b, t0: now, hue: arc.hue, err: arc.err });
        }
      }

      // pulses
      s.pulses = s.pulses.filter((pu) => now - pu.t0 < 900);
      if (s.pulses.length > 80) s.pulses.splice(0, s.pulses.length - 80);
      for (const pu of s.pulses) {
        const v = rot(pu.v, s.yaw, s.pitch);
        if (v[2] <= 0) continue;
        const u = (now - pu.t0) / 900;
        ctx!.strokeStyle = pu.err ? `rgba(255,90,90,${1 - u})` : `hsla(${pu.hue},95%,62%,${(1 - u) * 0.8})`;
        ctx!.lineWidth = 1.2 * dpr;
        ctx!.beginPath();
        ctx!.ellipse(cx + v[0] * R, cy - v[1] * R, (3 + u * 16) * dpr, (3 + u * 16) * dpr * Math.max(0.3, v[2]), 0, 0, Math.PI * 2);
        ctx!.stroke();
      }

      // region markers
      ctx!.font = `600 ${11 * dpr}px Geist Mono, ui-monospace, monospace`;
      ctx!.textBaseline = "middle";
      for (const r of regions) {
        const v = rot(regionVs[r.id], s.yaw, s.pitch);
        screen.current[r.id] = { x: 0, y: 0, vis: false };
        if (v[2] <= 0.05) continue;
        const x = cx + v[0] * R, y = cy - v[1] * R;
        const hl = s.focus === r.id || s.hover === r.id;
        const h = r.hue ?? 214;
        const glow = ctx!.createRadialGradient(x, y, 0, x, y, (hl ? 18 : 11) * dpr);
        glow.addColorStop(0, `hsla(${h},100%,65%,${hl ? 0.6 : 0.4})`);
        glow.addColorStop(1, `hsla(${h},100%,65%,0)`);
        ctx!.fillStyle = glow;
        ctx!.beginPath();
        ctx!.arc(x, y, (hl ? 18 : 11) * dpr, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = dark ? "#fff" : `hsl(${h},90%,45%)`;
        ctx!.beginPath();
        ctx!.arc(x, y, (hl ? 3.6 : 2.6) * dpr, 0, Math.PI * 2);
        ctx!.fill();
        if (v[2] > 0.35 || hl) {
          ctx!.globalAlpha = Math.min(1, (v[2] - 0.2) * 2.5) * (s.focus && !hl ? 0.35 : 1);
          ctx!.fillStyle = p.label;
          ctx!.fillText(r.code, x + 8 * dpr, y - 1 * dpr);
          ctx!.globalAlpha = 1;
        }
        screen.current[r.id] = { x: x / dpr, y: y / dpr, vis: true };
      }

      if (visible) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => {
      ro.disconnect();
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [dark, land, regions, regionVs, spin]);

  /* ── pointer ── */
  const onDown = (e: React.PointerEvent) => {
    const s = sim.current;
    s.dragging = true;
    s.target = null;
    s.lastInput = performance.now();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    let lx = e.clientX, ly = e.clientY, lt = performance.now();
    const k = 0.006;
    const mv = (ev: PointerEvent) => {
      const t = performance.now();
      const dx = ev.clientX - lx, dy = ev.clientY - ly;
      s.yaw += dx * k;
      s.pitch += dy * k;
      const dtt = Math.max(1, t - lt) / 1000;
      s.vyaw = (dx * k) / dtt;
      s.vpitch = (dy * k) / dtt;
      lx = ev.clientX;
      ly = ev.clientY;
      lt = t;
      s.lastInput = t;
    };
    const up = () => {
      s.dragging = false;
      s.lastInput = performance.now();
      el.removeEventListener("pointermove", mv);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", mv);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  const onMove = (e: React.PointerEvent) => {
    const cv = canvasRef.current;
    const tip = tipRef.current;
    if (!cv || !tip || sim.current.dragging) return;
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let hit: GlobeRegion | null = null;
    for (const g of regions) {
      const a = screen.current[g.id];
      if (a && a.vis && Math.hypot(a.x - x, a.y - y) < 14) hit = g;
    }
    sim.current.hover = hit ? hit.id : "";
    if (hit) {
      const st = stats.by[hit.id];
      tip.style.opacity = "1";
      const wr = wrapRef.current?.getBoundingClientRect();
      const sp = screen.current[hit.id];
      tip.style.transform = `translate(${sp.x + r.left - (wr ? wr.left : 0) + 14}px, ${sp.y + r.top - (wr ? wr.top : 0) - 14}px)`;
      tip.innerHTML = `<div style="font-weight:600">${hit.name} <span style="opacity:.5;font-family:ui-monospace,monospace">${hit.code}</span></div><div style="opacity:.65;margin-top:2px;font-variant-numeric:tabular-nums">${st ? st.rps.toFixed(1) : "0"} req/s · p50 ${st ? Math.round(st.p50) : 0}ms</div>`;
      (e.currentTarget as HTMLElement).style.cursor = "pointer";
    } else {
      tip.style.opacity = "0";
      (e.currentTarget as HTMLElement).style.cursor = "";
    }
  };

  const onClick = () => {
    const h = sim.current.hover;
    if (h) setFocus((f) => (f === h ? "" : h));
  };

  const sorted = regions.slice().sort((a, b) => (stats.by[b.id]?.rps || 0) - (stats.by[a.id]?.rps || 0));
  const maxR = Math.max(1, ...regions.map((r) => stats.by[r.id]?.rps || 0));

  const css = `
.${sc}{--bg:#ffffff;--card:#ffffff;--bd:rgba(0,0,0,.08);--tx:#14161b;--tx2:rgba(20,22,27,.62);--tx3:rgba(20,22,27,.4);--hv:rgba(0,0,0,.04);color:var(--tx)}
.dark .${sc},.${sc}.dark{--bg:#06070b;--card:rgba(255,255,255,.025);--bd:rgba(255,255,255,.08);--tx:#eef1f7;--tx2:rgba(238,241,247,.62);--tx3:rgba(238,241,247,.38);--hv:rgba(255,255,255,.05)}
@keyframes ${sc}-pulse{0%,100%{opacity:1}50%{opacity:.35}}
.${sc} .gt-pulse{animation:${sc}-pulse 1.4s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.${sc} *{animation-duration:1ms!important}}
`;

  const dotClass =
    statusTone === "live"
      ? "bg-emerald-500"
      : statusTone === "preview"
        ? "bg-violet-400"
        : "bg-rose-500";

  return (
    <div
      ref={rootRef}
      className={cn(sc, "relative flex h-[640px] w-full flex-col overflow-hidden rounded-[20px] border md:flex-row", className)}
      style={{ background: "var(--bg)", borderColor: "var(--bd)", fontFamily: 'Geist, Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif', ...style }}
    >
      <style>{css}</style>
      {dark && <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 70% at 35% 50%, rgba(60,90,200,.12), transparent 70%)" }} />}

      {/* globe */}
      <div className="relative min-h-0 min-w-0 flex-1">
        <div className="absolute left-5 top-5 z-10">
          <div className="flex items-center gap-2 text-[12px] font-medium" style={{ color: "var(--tx2)" }}>
            <span className="relative grid h-2 w-2 place-items-center">
              <span className={cn("gt-pulse absolute h-2 w-2 rounded-full", dotClass)} />
            </span>
            {title} · {statusLabel}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[34px] font-semibold tabular-nums tracking-[-0.03em]">{stats.rps.toFixed(1)}</span>
            <span className="text-[13px]" style={{ color: "var(--tx3)" }}>req/s</span>
          </div>
          <Spark data={stats.spark} hue={214} w={140} h={28} />
        </div>
        <div className="absolute bottom-5 left-5 z-10 flex gap-5 text-[11.5px]" style={{ color: "var(--tx3)" }}>
          <Metric label="Requests" value={stats.total.toLocaleString()} />
          <Metric label="p50" value={`${Math.round(stats.p50)}ms`} />
          <Metric label="Errors" value={`${stats.err.toFixed(2)}%`} warn={stats.err > 1} />
        </div>
        <div className="absolute bottom-5 right-5 z-10 flex gap-1.5">
          {focus && (
            <button type="button" onClick={() => setFocus("")} className="h-8 rounded-full border px-3 text-[12px] outline-none backdrop-blur-md hover:bg-[var(--hv)] focus-visible:ring-2" style={{ borderColor: "var(--bd)", background: "var(--card)" }}>
              Show all regions
            </button>
          )}
          <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"} className="grid h-8 w-8 place-items-center rounded-full border outline-none backdrop-blur-md hover:bg-[var(--hv)] focus-visible:ring-2" style={{ borderColor: "var(--bd)", background: "var(--card)" }}>
            {paused ? (
              <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor"><path d="M3 1.5v9l7.5-4.5z" /></svg>
            ) : (
              <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor"><rect x="2.5" y="2" width="2.5" height="8" rx=".6" /><rect x="7" y="2" width="2.5" height="8" rx=".6" /></svg>
            )}
          </button>
        </div>
        <div ref={wrapRef} className="absolute inset-0">
          <canvas
            ref={canvasRef}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerLeave={() => {
              sim.current.hover = "";
              if (tipRef.current) tipRef.current.style.opacity = "0";
            }}
            onClick={onClick}
            className="block cursor-grab touch-none select-none active:cursor-grabbing"
            role="img"
            aria-label={`Globe showing ${statusLabel} requests to ${regions.length} regions`}
          />
          <div
            ref={tipRef}
            className="pointer-events-none absolute left-0 top-0 z-20 rounded-[10px] border px-2.5 py-1.5 text-[11.5px] opacity-0 backdrop-blur-xl transition-opacity"
            style={{ borderColor: "var(--bd)", background: dark ? "rgba(14,16,22,.82)" : "rgba(255,255,255,.9)", color: "var(--tx)" }}
          />
        </div>
      </div>

      {/* regions */}
      <div className="relative z-10 flex max-h-[45%] w-full shrink-0 flex-col border-t md:max-h-none md:w-[300px] md:border-l md:border-t-0" style={{ borderColor: "var(--bd)" }}>
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <span className="text-[12px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--tx3)" }}>Regions</span>
          <span className="text-[11px] tabular-nums" style={{ color: "var(--tx3)" }}>req/s · p50</span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-3">
          {sorted.map((r) => {
            const st = stats.by[r.id] || { rps: 0, p50: 0, spark: [] };
            const h = r.hue ?? 214;
            const on = focus === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setFocus(on ? "" : r.id)}
                onPointerEnter={() => (sim.current.hover = r.id)}
                onPointerLeave={() => (sim.current.hover = "")}
                className="group flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left outline-none transition-colors hover:bg-[var(--hv)] focus-visible:ring-2"
                style={{ background: on ? "var(--hv)" : undefined, opacity: focus && !on ? 0.5 : 1, transition: "opacity .2s, background .2s" }}
              >
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: `hsl(${h} 90% 60%)`, boxShadow: `0 0 10px hsl(${h} 90% 60% / .7)` }} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[12.5px] font-medium">
                    {r.name}
                    <span className="font-mono text-[10px]" style={{ color: "var(--tx3)" }}>{r.code}</span>
                  </span>
                  <span className="mt-1 block h-[3px] overflow-hidden rounded-full" style={{ background: "var(--hv)" }}>
                    <span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${(st.rps / maxR) * 100}%`, background: `hsl(${h} 90% 60%)` }} />
                  </span>
                </span>
                <span className="text-right font-mono text-[11.5px] tabular-nums leading-tight">
                  <span className="block">{st.rps.toFixed(1)}</span>
                  <span className="block text-[10px]" style={{ color: "var(--tx3)" }}>{Math.round(st.p50)}ms</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div>
      <div className="uppercase tracking-[0.08em]" style={{ fontSize: 10 }}>{label}</div>
      <div className="mt-0.5 font-mono text-[14px] font-semibold tabular-nums" style={{ color: warn ? "#ef4444" : "var(--tx)" }}>{value}</div>
    </div>
  );
}

function Spark({ data, hue, w, h }: { data: number[]; hue: number; w: number; h: number }) {
  if (data.length < 2) return <div style={{ width: w, height: h }} />;
  const mx = Math.max(...data) * 1.15 || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - (v / mx) * (h - 2)}`).join(" ");
  return (
    <svg width={w} height={h} className="mt-1 overflow-visible">
      <polygon points={`0,${h} ${pts} ${w},${h}`} style={{ fill: `hsl(${hue} 90% 60% / .14)` }} />
      <polyline points={pts} fill="none" strokeWidth="1.5" strokeLinejoin="round" style={{ stroke: `hsl(${hue} 90% 62%)` }} />
    </svg>
  );
}

export default GlobeTraffic;
