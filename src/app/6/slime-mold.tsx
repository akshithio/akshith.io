"use client";

import { useEffect, useRef } from "react";

const FONT = "ui-monospace, SFMono-Regular, Menlo, monospace";
const FONT_PX = 12;
const LINE = 1.2;
// Sim pixels per character cell. Cells are about twice as tall as wide.
const CX = 3;
const CY = 6;

// Agents per sim pixel, with a cap for large windows
const AGENT_DENSITY = 0.05;
const MAX_AGENTS = 15000;
const BURST = 400;

const SENSOR_ANGLE = Math.PI / 4;
const SENSOR_DIST = 9;
const TURN = Math.PI / 6;
const SPEED = 1;
const DEPOSIT = 3;
const DECAY = 0.85;
const FOOD = 60;

const RAMP = " .,:;-=+";
// Faint trails in ochre, dense veins in sage
const COLORS = ["#cdb98d", "#bbb993", "#a9b89a"];
const WARMUP = 250;
const FRAME_MS = 1000 / 30;

type Sim = {
  cols: number;
  rows: number;
  w: number;
  h: number;
  max: number;
  x: Float32Array;
  y: Float32Array;
  a: Float32Array;
  n: number;
  next: number;
  trail: Float32Array;
  tmp: Float32Array;
};

function makeSim(cols: number, rows: number): Sim {
  const w = cols * CX;
  const h = rows * CY;
  const max = Math.min(MAX_AGENTS, Math.round(w * h * AGENT_DENSITY));
  const sim: Sim = {
    cols,
    rows,
    w,
    h,
    max,
    x: new Float32Array(max),
    y: new Float32Array(max),
    a: new Float32Array(max),
    n: 0,
    next: 0,
    trail: new Float32Array(w * h),
    tmp: new Float32Array(w * h),
  };
  // Spread over the whole page with random headings
  const start = Math.round(max * 0.7);
  for (let i = 0; i < start; i++) {
    addAgent(sim, Math.random() * w, Math.random() * h, Math.random() * 6.283);
  }
  return sim;
}

function addAgent(sim: Sim, x: number, y: number, a: number) {
  // Once full, replace the oldest agents
  const i = sim.n < sim.max ? sim.n++ : sim.next;
  if (sim.n === sim.max && i === sim.next) sim.next = (sim.next + 1) % sim.max;
  sim.x[i] = ((x % sim.w) + sim.w) % sim.w;
  sim.y[i] = ((y % sim.h) + sim.h) % sim.h;
  sim.a[i] = a;
}

function sense(sim: Sim, x: number, y: number, a: number) {
  const { w, h } = sim;
  let sx = Math.round(x + Math.cos(a) * SENSOR_DIST) % w;
  let sy = Math.round(y + Math.sin(a) * SENSOR_DIST) % h;
  if (sx < 0) sx += w;
  if (sy < 0) sy += h;
  return sim.trail[sy * w + sx]!;
}

function step(sim: Sim) {
  const { x, y, a, trail, tmp, w: W, h: H } = sim;
  for (let i = 0; i < sim.n; i++) {
    const hd = a[i]!;
    const xi = x[i]!;
    const yi = y[i]!;
    const f = sense(sim, xi, yi, hd);
    const l = sense(sim, xi, yi, hd - SENSOR_ANGLE);
    const r = sense(sim, xi, yi, hd + SENSOR_ANGLE);
    let nh = hd;
    if (f > l && f > r) {
      // keep heading
    } else if (f < l && f < r) {
      nh += Math.random() < 0.5 ? -TURN : TURN;
    } else if (l > r) {
      nh -= TURN;
    } else if (r > l) {
      nh += TURN;
    }
    a[i] = nh;
    let nx = xi + Math.cos(nh) * SPEED;
    let ny = yi + Math.sin(nh) * SPEED;
    if (nx < 0) nx += W;
    else if (nx >= W) nx -= W;
    if (ny < 0) ny += H;
    else if (ny >= H) ny -= H;
    x[i] = nx;
    y[i] = ny;
    const k = (ny | 0) * W + (nx | 0);
    trail[k] = trail[k]! + DEPOSIT;
  }
  // 3x3 mean blur with wraparound, then decay
  for (let j = 0; j < H; j++) {
    const up = ((j + H - 1) % H) * W;
    const mid = j * W;
    const dn = ((j + 1) % H) * W;
    for (let i = 0; i < W; i++) {
      const il = i === 0 ? W - 1 : i - 1;
      const ir = i === W - 1 ? 0 : i + 1;
      const s =
        trail[up + il]! +
        trail[up + i]! +
        trail[up + ir]! +
        trail[mid + il]! +
        trail[mid + i]! +
        trail[mid + ir]! +
        trail[dn + il]! +
        trail[dn + i]! +
        trail[dn + ir]!;
      tmp[mid + i] = (s / 9) * DECAY;
    }
  }
  sim.trail = tmp;
  sim.tmp = trail;
}

function render(sim: Sim) {
  const { trail, cols, rows, w: W } = sim;
  const cell = new Float32Array(cols * rows);
  let max = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let s = 0;
      for (let j = 0; j < CY; j++) {
        const row = (r * CY + j) * W + c * CX;
        for (let i = 0; i < CX; i++) s += trail[row + i]!;
      }
      s /= CX * CY;
      cell[r * cols + c] = s;
      if (s > max) max = s;
    }
  }
  // Soft tone map relative to the brightest cell
  const k = max * 0.5 + 1e-6;
  const top = RAMP.length - 1;
  let html = "";
  for (let r = 0; r < rows; r++) {
    let run = "";
    let tone = -1;
    for (let c = 0; c < cols; c++) {
      const v = cell[r * cols + c]!;
      const level = Math.min(top, Math.floor((v / (v + k)) * 1.2 * top));
      const ch = RAMP[level]!;
      // Spaces take whatever color the run has
      const t =
        level === 0 && tone >= 0
          ? tone
          : Math.min(2, Math.floor((level * 3) / (top + 1)));
      if (t !== tone) {
        if (run) html += `<span class="sm${tone}">${run}</span>`;
        run = "";
        tone = t;
      }
      run += ch;
    }
    if (run) html += `<span class="sm${tone}">${run}</span>`;
    if (r < rows - 1) html += "\n";
  }
  return html;
}

function burst(sim: Sim, px: number, py: number) {
  const { w: W, h: H } = sim;
  for (let i = 0; i < BURST; i++) {
    const t = Math.random() * Math.PI * 2;
    const d = Math.random() * 4;
    addAgent(sim, px + Math.cos(t) * d, py + Math.sin(t) * d, t);
  }
  // Drop food so the spot pulls in nearby veins
  for (let j = -4; j <= 4; j++) {
    for (let i = -3; i <= 3; i++) {
      const xx = (((Math.round(px) + i) % W) + W) % W;
      const yy = (((Math.round(py) + j) % H) + H) % H;
      const k = yy * W + xx;
      sim.trail[k] = sim.trail[k]! + FOOD;
    }
  }
}

// Grid size from the box and a hidden probe for the cell width
function measure(box: HTMLElement): [number, number] | null {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font-family:${FONT};font-size:${FONT_PX}px;line-height:${LINE}`;
  probe.textContent = "M".repeat(100);
  box.appendChild(probe);
  const cw = probe.getBoundingClientRect().width / 100;
  box.removeChild(probe);
  const { width, height } = box.getBoundingClientRect();
  if (!cw || !width || !height) return null;
  return [Math.ceil(width / cw), Math.ceil(height / (FONT_PX * LINE))];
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

const STYLE = COLORS.map((c, i) => `.sm${i}{color:${c}}`).join("");

export default function SlimeMold() {
  const boxRef = useRef<HTMLDivElement>(null);
  const preRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const pre = preRef.current;
    if (!box || !pre) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    let sim: Sim | null = null;
    let raf = 0;
    let last = 0;

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!sim || t - last < FRAME_MS) return;
      last = t;
      step(sim);
      pre.innerHTML = render(sim);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!sim) return;
      pre.innerHTML = render(sim);
      if (reduce.matches || document.hidden) return;
      raf = requestAnimationFrame(loop);
    };

    const setup = () => {
      const size = measure(box);
      if (!size) return;
      if (sim && sim.cols === size[0] && sim.rows === size[1]) return;
      sim = makeSim(size[0], size[1]);
      for (let i = 0; i < (reduce.matches ? WARMUP : 40); i++) step(sim);
      start();
    };

    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else start();
    };
    const onReduce = () => {
      if (sim && reduce.matches) for (let i = 0; i < WARMUP; i++) step(sim);
      start();
    };
    // A tap anywhere seeds a burst of new agents there
    const onDown = (e: PointerEvent) => {
      if (!sim) return;
      const rect = box.getBoundingClientRect();
      const fx = (e.clientX - rect.left) / rect.width;
      const fy = (e.clientY - rect.top) / rect.height;
      if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return;
      burst(sim, fx * sim.w, fy * sim.h);
      if (reduce.matches) {
        for (let i = 0; i < 60; i++) step(sim);
        pre.innerHTML = render(sim);
      }
    };

    let pending = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(setup);
    });
    ro.observe(box);
    setup();
    const unshield = attachShield(box);
    document.addEventListener("visibilitychange", onVisibility);
    reduce.addEventListener("change", onReduce);
    window.addEventListener("pointerdown", onDown);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(pending);
      ro.disconnect();
      unshield();
      document.removeEventListener("visibilitychange", onVisibility);
      reduce.removeEventListener("change", onReduce);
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
