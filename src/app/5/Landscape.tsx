"use client";

import { useEffect, useRef } from "react";

const FONT = "ui-monospace, SFMono-Regular, Menlo, monospace";
const FONT_PX = 12;
const LINE = 1.2;
// Valleys dense, ridges sparse
const RAMP = "+=-:,.  ";
// Field colors from valley blue to ridge sand, then trail and ball
const COLORS = [
  "#aebccb",
  "#bbc0c3",
  "#c8c5ba",
  "#d6c9b0",
  "#c99b86",
  "#bd8a74",
];
const TRAIL = 4;
const BALL = 5;
// Pixels per world unit
const UNIT = 300;
// Wells per square world unit
const WELL_DENSITY = 1.4;

const LR = 0.0016;
const MOMENTUM = 0.9;
const MAX_STEP = 0.035;
const TRAIL_MS = 2200;
const TRAIL_CHARS = "*+:.";
const PAUSE_MS = 1500;
// Balls per square world unit
const BALL_DENSITY = 0.35;
const MAX_BALLS = 8;
const MORPH_EVERY_MS = 22000;
const MORPH_MS = 6000;
const FRAME_MS = 1000 / 30;
const STEP_MS = 1000 / 60;

type Well = { x: number; y: number; a: number; s: number };
type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  still: number;
  doneAt: number;
  trail: { c: number; r: number; t: number }[];
};
type Grid = { cols: number; rows: number; cw: number; lh: number };
type Field = { chars: string[]; tone: Uint8Array };
type World = {
  xh: number;
  yh: number;
  from: Well[];
  to: Well[];
  mix: number;
  balls: Ball[];
  base: Field | null;
  baseMix: number;
};

function rand(lo: number, hi: number) {
  return lo + Math.random() * (hi - lo);
}

function randomWells(xh: number, yh: number): Well[] {
  const n = Math.max(4, Math.round(4 * xh * yh * WELL_DENSITY));
  const wells: Well[] = [];
  for (let i = 0; i < n; i++) {
    wells.push({
      x: rand(-xh, xh),
      y: rand(-yh, yh),
      a: rand(0.45, 1.1),
      s: rand(0.18, 0.4),
    });
  }
  return wells;
}

function wellsLoss(wells: Well[], x: number, y: number) {
  let f = 0;
  for (const w of wells) {
    const dx = x - w.x;
    const dy = y - w.y;
    const q = (dx * dx + dy * dy) / (2 * w.s * w.s);
    if (q < 12) f -= w.a * Math.exp(-q);
  }
  return f;
}

function wellsGrad(wells: Well[], x: number, y: number): [number, number] {
  let gx = 0;
  let gy = 0;
  for (const w of wells) {
    const dx = x - w.x;
    const dy = y - w.y;
    const s2 = w.s * w.s;
    const q = (dx * dx + dy * dy) / (2 * s2);
    if (q >= 12) continue;
    const k = (w.a * Math.exp(-q)) / s2;
    gx += k * dx;
    gy += k * dy;
  }
  return [gx, gy];
}

// Gentle bowl in normalized coords keeps balls off the edges
function loss(world: World, x: number, y: number) {
  const m = world.mix;
  const nx = x / world.xh;
  const ny = y / world.yh;
  let f = 0.15 * (nx * nx + ny * ny);
  if (m < 1) f += (1 - m) * wellsLoss(world.from, x, y);
  if (m > 0) f += m * wellsLoss(world.to, x, y);
  return f;
}

function grad(world: World, x: number, y: number): [number, number] {
  const m = world.mix;
  let gx = (0.3 * x) / (world.xh * world.xh);
  let gy = (0.3 * y) / (world.yh * world.yh);
  if (m < 1) {
    const [ax, ay] = wellsGrad(world.from, x, y);
    gx += (1 - m) * ax;
    gy += (1 - m) * ay;
  }
  if (m > 0) {
    const [bx, by] = wellsGrad(world.to, x, y);
    gx += m * bx;
    gy += m * by;
  }
  return [gx, gy];
}

function toCell(g: Grid, w: World, x: number, y: number): [number, number] {
  const c = Math.floor(((x + w.xh) * UNIT) / g.cw);
  const r = Math.floor(((y + w.yh) * UNIT) / g.lh);
  return [
    Math.min(g.cols - 1, Math.max(0, c)),
    Math.min(g.rows - 1, Math.max(0, r)),
  ];
}

function newBall(x: number, y: number): Ball {
  return { x, y, vx: 0, vy: 0, still: 0, doneAt: 0, trail: [] };
}

function randomBall(w: World) {
  return newBall(
    rand(-w.xh * 0.95, w.xh * 0.95),
    rand(-w.yh * 0.95, w.yh * 0.95),
  );
}

function ballCount(w: World) {
  return Math.min(
    MAX_BALLS,
    Math.max(2, Math.round(4 * w.xh * w.yh * BALL_DENSITY)),
  );
}

// One momentum step; returns true once the ball has settled
function step(g: Grid, w: World, b: Ball, now: number) {
  const [gx, gy] = grad(w, b.x, b.y);
  b.vx = MOMENTUM * b.vx - LR * gx * 10;
  b.vy = MOMENTUM * b.vy - LR * gy * 10;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > MAX_STEP) {
    b.vx *= MAX_STEP / sp;
    b.vy *= MAX_STEP / sp;
  }
  b.x += b.vx;
  b.y += b.vy;
  if (Math.abs(b.x) > w.xh) {
    b.x = Math.sign(b.x) * w.xh;
    b.vx = 0;
  }
  if (Math.abs(b.y) > w.yh) {
    b.y = Math.sign(b.y) * w.yh;
    b.vy = 0;
  }
  const [c, r] = toCell(g, w, b.x, b.y);
  const last = b.trail[b.trail.length - 1];
  if (!last || last.c !== c || last.r !== r) b.trail.push({ c, r, t: now });
  else last.t = now;
  while (b.trail.length && now - b.trail[0]!.t > TRAIL_MS) b.trail.shift();
  const settled = Math.hypot(b.vx, b.vy) < 0.0012 && Math.hypot(gx, gy) < 0.05;
  b.still = settled ? b.still + 1 : 0;
  return b.still > 40;
}

// Field characters; only recomputed when the landscape changes
function field(g: Grid, w: World): Field {
  const n = g.cols * g.rows;
  const vals = new Float64Array(n);
  for (let r = 0; r < g.rows; r++) {
    const y = ((r + 0.5) * g.lh) / UNIT - w.yh;
    for (let c = 0; c < g.cols; c++) {
      const x = ((c + 0.5) * g.cw) / UNIT - w.xh;
      vals[r * g.cols + c] = loss(w, x, y);
    }
  }
  // Equal-area bands: each ramp level covers the same share of cells
  const sorted = Float64Array.from(vals).sort();
  const cuts: number[] = [];
  for (let k = 1; k < RAMP.length; k++) {
    cuts.push(sorted[Math.floor((k / RAMP.length) * n)] ?? 0);
  }
  const chars: string[] = new Array(n);
  const tone = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const v = vals[i]!;
    let level = 0;
    while (level < cuts.length && v >= cuts[level]!) level++;
    chars[i] = RAMP[level]!;
    tone[i] = Math.floor((level * 4) / RAMP.length);
  }
  return { chars, tone };
}

function render(g: Grid, w: World, now: number) {
  if (
    !w.base ||
    w.base.chars.length !== g.cols * g.rows ||
    w.baseMix !== w.mix
  ) {
    w.base = field(g, w);
    w.baseMix = w.mix;
  }
  const chars = w.base.chars.slice();
  const tone = w.base.tone.slice();
  for (const b of w.balls) {
    for (const p of b.trail) {
      const age = (now - p.t) / TRAIL_MS;
      if (age >= 1 || age < 0) continue;
      const i = p.r * g.cols + p.c;
      chars[i] = TRAIL_CHARS[Math.floor(age * TRAIL_CHARS.length)]!;
      tone[i] = TRAIL;
    }
  }
  for (const b of w.balls) {
    const [c, r] = toCell(g, w, b.x, b.y);
    chars[r * g.cols + c] = "o";
    tone[r * g.cols + c] = BALL;
  }
  // Batch runs of one color into a single span
  let html = "";
  for (let r = 0; r < g.rows; r++) {
    let run = "";
    let k = -1;
    for (let c = 0; c < g.cols; c++) {
      const i = r * g.cols + c;
      const ch = chars[i]!;
      // Spaces take whatever color the run has
      const t = ch === " " && k >= 0 ? k : tone[i]!;
      if (t !== k) {
        if (run) html += `<span class="gd${k}">${run}</span>`;
        run = "";
        k = t;
      }
      run += ch;
    }
    if (run) html += `<span class="gd${k}">${run}</span>`;
    if (r < g.rows - 1) html += "\n";
  }
  return html;
}

// Character cell width from a hidden probe
function measure(box: HTMLElement): Grid | null {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font-family:${FONT};font-size:${FONT_PX}px;line-height:${LINE}`;
  probe.textContent = "M".repeat(100);
  box.appendChild(probe);
  const cw = probe.getBoundingClientRect().width / 100;
  box.removeChild(probe);
  const { width, height } = box.getBoundingClientRect();
  if (!cw || !width || !height) return null;
  const lh = FONT_PX * LINE;
  return {
    cols: Math.ceil(width / cw),
    rows: Math.ceil(height / lh),
    cw,
    lh,
  };
}

function makeWorld(g: Grid): World {
  const xh = (g.cols * g.cw) / UNIT / 2;
  const yh = (g.rows * g.lh) / UNIT / 2;
  const wells = randomWells(xh, yh);
  const w: World = {
    xh,
    yh,
    from: wells,
    to: wells,
    mix: 0,
    balls: [],
    base: null,
    baseMix: -1,
  };
  const n = ballCount(w);
  for (let i = 0; i < n; i++) w.balls.push(randomBall(w));
  return w;
}

// Shield strength over the text column and its soft edge in px
const SHIELD_ALPHA = 0.8;
const SHIELD_EDGE = 60;

// Dims the art behind the name and the home copy so the text reads easily
function attachShield(box: HTMLElement): () => void {
  const layer = box.parentElement;
  const root = layer?.parentElement;
  if (!layer || !root) return () => {};
  // The page background through its theme color, so the shield follows a
  // switch between light and dark without being rebuilt.
  const color = `color-mix(in srgb, var(--color-white) ${SHIELD_ALPHA * 100}%, transparent)`;
  const shield = document.createElement("div");
  shield.style.cssText = `position:absolute;pointer-events:none;background:${color};box-shadow:0 0 ${SHIELD_EDGE}px ${SHIELD_EDGE / 3}px ${color};border-radius:${SHIELD_EDGE / 2}px`;
  box.appendChild(shield);
  const parts: Element[] = [];
  const name = root.querySelector("h1");
  if (name) parts.push(name);
  for (const el of Array.from(root.children)) {
    if (el !== layer && el.querySelector("p") && el.querySelector("ul"))
      parts.push(el);
  }
  const update = () => {
    const b = box.getBoundingClientRect();
    let l = Infinity;
    let t = Infinity;
    let r = -Infinity;
    let d = -Infinity;
    for (const el of parts) {
      const e = el.getBoundingClientRect();
      if (!e.width || !e.height) continue;
      l = Math.min(l, e.left);
      t = Math.min(t, e.top);
      r = Math.max(r, e.right);
      d = Math.max(d, e.bottom);
    }
    if (l === Infinity) {
      shield.style.display = "none";
      return;
    }
    shield.style.display = "block";
    shield.style.left = `${l - b.left}px`;
    shield.style.top = `${t - b.top}px`;
    shield.style.width = `${r - l}px`;
    shield.style.height = `${d - t}px`;
  };
  update();
  const ro = new ResizeObserver(update);
  for (const el of parts) ro.observe(el);
  ro.observe(box);
  window.addEventListener("scroll", update, { passive: true });
  return () => {
    ro.disconnect();
    window.removeEventListener("scroll", update);
    shield.remove();
  };
}

const STYLE = COLORS.map((c, i) => `.gd${i}{color:${c}}`).join("");

export default function Landscape() {
  const boxRef = useRef<HTMLDivElement>(null);
  const preRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const pre = preRef.current;
    if (!box || !pre) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let grid: Grid | null = null;
    let world: World | null = null;
    let raf = 0;
    let last = 0;
    let acc = 0;
    let sinceDraw = FRAME_MS;
    let clock = 0;
    let morphStart = -1;
    let nextMorph = MORPH_EVERY_MS;

    // Static frame: run each ball to rest, then draw once
    const settleAndDraw = () => {
      if (!grid || !world) return;
      const now = performance.now();
      for (const b of world.balls) {
        for (let i = 0; i < 800; i++) {
          if (step(grid, world, b, now - TRAIL_MS * 0.9 + i)) break;
        }
      }
      pre.innerHTML = render(grid, world, now);
    };

    const setup = () => {
      const g = measure(box);
      if (!g) return;
      if (grid && g.cols === grid.cols && g.rows === grid.rows) return;
      grid = g;
      world = makeWorld(g);
      if (reduced) settleAndDraw();
      else pre.innerHTML = render(g, world, performance.now());
    };

    const tick = (t: number) => {
      if (!grid || !world) return;
      const g = grid;
      const w = world;
      const dt = last ? Math.min(100, t - last) : 16;
      last = t;
      acc += dt;
      clock += dt;
      sinceDraw += dt;
      while (acc >= STEP_MS) {
        acc -= STEP_MS;
        if (morphStart < 0 && clock > nextMorph) {
          w.from = w.to;
          w.to = randomWells(w.xh, w.yh);
          w.mix = 0;
          morphStart = clock;
        }
        if (morphStart >= 0) {
          const p = Math.min(1, (clock - morphStart) / MORPH_MS);
          w.mix = p * p * (3 - 2 * p);
          if (p >= 1) {
            w.from = w.to;
            w.mix = 0;
            morphStart = -1;
            nextMorph = clock + MORPH_EVERY_MS;
          }
        }
        const keep: Ball[] = [];
        for (const b of w.balls) {
          if (b.doneAt) {
            if (clock - b.doneAt < PAUSE_MS) keep.push(b);
            else keep.push(randomBall(w));
            continue;
          }
          if (step(g, w, b, t)) b.doneAt = clock;
          keep.push(b);
        }
        w.balls = keep.slice(-MAX_BALLS);
      }
      if (sinceDraw >= FRAME_MS) {
        sinceDraw = 0;
        pre.innerHTML = render(g, w, t);
      }
    };

    const frame = (t: number) => {
      tick(t);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (raf || reduced) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVis = () => (document.hidden ? stop() : start());

    // A tap anywhere drops a new ball there
    const onDown = (e: PointerEvent) => {
      if (!grid || !world) return;
      const rect = box.getBoundingClientRect();
      const x = (e.clientX - rect.left) / UNIT - world.xh;
      const y = (e.clientY - rect.top) / UNIT - world.yh;
      if (Math.abs(x) > world.xh || Math.abs(y) > world.yh) return;
      world.balls.push(newBall(x, y));
      if (world.balls.length > MAX_BALLS) world.balls.shift();
      if (reduced) settleAndDraw();
    };

    let pending = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(setup);
    });
    ro.observe(box);
    setup();
    const unshield = attachShield(box);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pointerdown", onDown);
    if (!document.hidden) start();
    return () => {
      stop();
      cancelAnimationFrame(pending);
      ro.disconnect();
      unshield();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden">
      <style>{STYLE}</style>
      <pre
        ref={preRef}
        aria-hidden="true"
        className="m-0 whitespace-pre select-none"
        style={{ fontFamily: FONT, fontSize: `${FONT_PX}px`, lineHeight: LINE }}
      />
    </div>
  );
}
