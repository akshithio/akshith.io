"use client";

import { useEffect, useRef } from "react";

const FONT = "ui-monospace, SFMono-Regular, Menlo, monospace";
const FONT_PX = 12;
const LINE = 1.2;
const POINTS_PER_CLASS = 90;
const H1 = 16;
const H2 = 16;
const LR = 0.002;
const STEPS_PER_FRAME = 1;
const STATIC_STEPS = 6000;
const SOLVED_ACC = 0.99;
const SOLVED_FRAMES = 240;
// How far a point drifts once the spirals are solved, in network units
const WIGGLE = 0.018;
const FRAME_MS = 1000 / 30;
// Empty regions, a dotted halo, then the boundary line
const RAMP = " .:";
// Class 0 region, class 1 region, then their points
const COLORS = ["#b4c2d1", "#d3b3a3", "#8ea3ba", "#c3937e"];

type Point = { x: number; y: number; label: number };

type Net = {
  w1: Float64Array;
  b1: Float64Array;
  w2: Float64Array;
  b2: Float64Array;
  w3: Float64Array;
  b3: Float64Array;
};

type Adam = { m: Net; v: Net; t: number };

// Cells in network coords; the spiral reaches radius 1 at the window's long side
type Grid = { cols: number; rows: number; xs: Float64Array; ys: Float64Array };

function gaussian(): number {
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function makeSpirals(): Point[] {
  const turns = 1.7 + Math.random() * 0.7;
  const phase = Math.random() * 2 * Math.PI;
  const points: Point[] = [];
  for (let label = 0; label < 2; label++) {
    for (let i = 0; i < POINTS_PER_CLASS; i++) {
      const t = 0.12 + (0.88 * i) / (POINTS_PER_CLASS - 1);
      const angle = phase + t * turns * 2 * Math.PI + label * Math.PI;
      const r = 0.95 * t;
      points.push({
        x: r * Math.cos(angle) + gaussian() * 0.012,
        y: r * Math.sin(angle) + gaussian() * 0.012,
        label,
      });
    }
  }
  return points;
}

function layer(fanIn: number, fanOut: number): Float64Array {
  const w = new Float64Array(fanIn * fanOut);
  const scale = Math.sqrt(1 / fanIn);
  for (let i = 0; i < w.length; i++) w[i] = gaussian() * scale;
  return w;
}

function makeNet(): Net {
  return {
    w1: layer(2, H1),
    b1: new Float64Array(H1),
    w2: layer(H1, H2),
    b2: new Float64Array(H2),
    w3: layer(H2, 1),
    b3: new Float64Array(1),
  };
}

function zerosLike(net: Net): Net {
  return {
    w1: new Float64Array(net.w1.length),
    b1: new Float64Array(net.b1.length),
    w2: new Float64Array(net.w2.length),
    b2: new Float64Array(net.b2.length),
    w3: new Float64Array(net.w3.length),
    b3: new Float64Array(net.b3.length),
  };
}

const KEYS = ["w1", "b1", "w2", "b2", "w3", "b3"] as const;

// Scratch buffers for the forward pass.
const a1 = new Float64Array(H1);
const a2 = new Float64Array(H2);
const d1 = new Float64Array(H1);
const d2 = new Float64Array(H2);

function forward(net: Net, x: number, y: number): number {
  for (let j = 0; j < H1; j++) {
    a1[j] = Math.tanh(net.w1[j]! * x + net.w1[H1 + j]! * y + net.b1[j]!);
  }
  for (let k = 0; k < H2; k++) {
    let s = net.b2[k]!;
    for (let j = 0; j < H1; j++) s += a1[j]! * net.w2[j * H2 + k]!;
    a2[k] = Math.tanh(s);
  }
  let z = net.b3[0]!;
  for (let k = 0; k < H2; k++) z += a2[k]! * net.w3[k]!;
  return 1 / (1 + Math.exp(-z));
}

// One full-batch Adam step. Returns accuracy before the update.
function step(net: Net, opt: Adam, data: Point[]): number {
  const g = zerosLike(net);
  let correct = 0;
  for (const p of data) {
    const out = forward(net, p.x, p.y);
    if ((out > 0.5 ? 1 : 0) === p.label) correct++;
    const dz = out - p.label;
    g.b3[0]! += dz;
    for (let k = 0; k < H2; k++) {
      g.w3[k]! += dz * a2[k]!;
      d2[k] = dz * net.w3[k]! * (1 - a2[k]! * a2[k]!);
      g.b2[k]! += d2[k]!;
    }
    for (let j = 0; j < H1; j++) {
      let s = 0;
      for (let k = 0; k < H2; k++) {
        g.w2[j * H2 + k]! += a1[j]! * d2[k]!;
        s += net.w2[j * H2 + k]! * d2[k]!;
      }
      d1[j] = s * (1 - a1[j]! * a1[j]!);
      g.b1[j]! += d1[j]!;
      g.w1[j]! += d1[j]! * p.x;
      g.w1[H1 + j]! += d1[j]! * p.y;
    }
  }
  opt.t++;
  const n = data.length;
  const c1 = 1 - Math.pow(0.9, opt.t);
  const c2 = 1 - Math.pow(0.999, opt.t);
  for (const key of KEYS) {
    const w = net[key];
    const gw = g[key];
    const m = opt.m[key];
    const v = opt.v[key];
    for (let i = 0; i < w.length; i++) {
      const gi = gw[i]! / n;
      m[i] = 0.9 * m[i]! + 0.1 * gi;
      v[i] = 0.999 * v[i]! + 0.001 * gi * gi;
      w[i]! -= (LR * (m[i]! / c1)) / (Math.sqrt(v[i]! / c2) + 1e-8);
    }
  }
  return correct / n;
}

function render(g: Grid, net: Net, data: Point[]): string {
  const { cols, rows, xs, ys } = g;
  // Points snap to the nearest cell
  const marks = new Map<number, number>();
  const x0 = xs[0]!;
  const dx = (xs[cols - 1]! - x0) / Math.max(1, cols - 1);
  const y0 = ys[0]!;
  const dy = (ys[rows - 1]! - y0) / Math.max(1, rows - 1);
  for (const p of data) {
    const c = Math.round((p.x - x0) / dx);
    const r = Math.round((p.y - y0) / dy);
    if (c >= 0 && c < cols && r >= 0 && r < rows)
      marks.set(r * cols + c, p.label);
  }
  // Class per cell, then mark cells on or next to the boundary
  const side = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      side[r * cols + c] = forward(net, xs[c]!, ys[r]!) > 0.5 ? 1 : 0;
    }
  }
  const edge = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const s = side[i]!;
      if (
        (c + 1 < cols && side[i + 1] !== s) ||
        (r + 1 < rows && side[i + cols] !== s)
      ) {
        edge[i] = 2;
        if (c + 1 < cols) edge[i + 1] = 2;
        if (r + 1 < rows) edge[i + cols] = 2;
      }
    }
  }
  // One cell of halo around the boundary line
  const band = edge.slice();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (edge[i] !== 2) continue;
      for (const j of [i - 1, i + 1, i - cols, i + cols]) {
        if (j >= 0 && j < band.length && !band[j]) band[j] = 1;
      }
    }
  }
  let html = "";
  for (let r = 0; r < rows; r++) {
    let run = "";
    let tone = -1;
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const mark = marks.get(i);
      let ch: string;
      let t: number;
      if (mark !== undefined) {
        ch = mark ? "x" : "o";
        t = 2 + mark;
      } else {
        ch = RAMP[band[i]!]!;
        // Spaces take whatever color the run has
        t = ch === " " && tone >= 0 ? tone : side[i]!;
      }
      if (t !== tone) {
        if (run) html += `<span class="sp${tone}">${run}</span>`;
        run = "";
        tone = t;
      }
      run += ch;
    }
    if (run) html += `<span class="sp${tone}">${run}</span>`;
    if (r < rows - 1) html += "\n";
  }
  return html;
}

// Grid from the box and a hidden probe for the cell width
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
  const cols = Math.ceil(width / cw);
  const rows = Math.ceil(height / lh);
  // Same scale on both axes so the spiral keeps its shape
  const unit = (0.98 * Math.max(width, height)) / 2;
  const xs = new Float64Array(cols);
  const ys = new Float64Array(rows);
  for (let c = 0; c < cols; c++) xs[c] = ((c + 0.5) * cw - width / 2) / unit;
  for (let r = 0; r < rows; r++) ys[r] = (height / 2 - (r + 0.5) * lh) / unit;
  return { cols, rows, xs, ys };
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

const STYLE = COLORS.map((c, i) => `.sp${i}{color:${c}}`).join("");

export default function Spirals() {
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
    const data = makeSpirals();
    const net = makeNet();
    const opt: Adam = { m: zerosLike(net), v: zerosLike(net), t: 0 };
    let solvedFrames = 0;
    let settled = false;
    let homes: { x: number; y: number }[] = [];
    let raf = 0;
    let lastDraw = 0;
    let draws = 0;

    const draw = () => {
      if (grid) pre.innerHTML = render(grid, net, data);
    };

    const setup = () => {
      const g = measure(box);
      if (!g) return;
      if (grid && g.cols === grid.cols && g.rows === grid.rows) return;
      grid = g;
      draw();
    };

    if (reduced) {
      for (let i = 0; i < STATIC_STEPS; i++) step(net, opt, data);
    }

    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (settled) {
        // Solved: each point drifts a hair around where it started and the
        // model keeps nudging along, so the boundary wiggles in place.
        data.forEach((p, i) => {
          const home = homes[i];
          if (!home) return;
          p.x = home.x + WIGGLE * Math.sin(t * 0.0007 + i * 1.7);
          p.y = home.y + WIGGLE * Math.cos(t * 0.0009 + i * 2.3);
        });
        step(net, opt, data);
      } else {
        let acc = 0;
        for (let i = 0; i < STEPS_PER_FRAME; i++) acc = step(net, opt, data);
        solvedFrames = acc >= SOLVED_ACC ? solvedFrames + 1 : 0;
        // Once the spirals are separated it never starts over on new
        // spirals; it settles into the wiggle above.
        if (solvedFrames > SOLVED_FRAMES) {
          settled = true;
          homes = data.map((p) => ({ x: p.x, y: p.y }));
        }
      }
      // Field redraws on every other 30fps slot
      if (t - lastDraw >= FRAME_MS) {
        lastDraw = t;
        if (draws++ % 2 === 0) draw();
      }
    };
    const start = () => {
      if (raf || reduced) return;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVis = () => (document.hidden ? stop() : start());

    let pending = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(setup);
    });
    ro.observe(box);
    setup();
    const unshield = attachShield(box);
    document.addEventListener("visibilitychange", onVis);
    if (!document.hidden) start();
    return () => {
      stop();
      cancelAnimationFrame(pending);
      ro.disconnect();
      unshield();
      document.removeEventListener("visibilitychange", onVis);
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
