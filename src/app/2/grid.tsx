"use client";

import { useEffect, useRef } from "react";

const FONT = "ui-monospace, SFMono-Regular, Menlo, monospace";
const FONT_SIZE = 12;
const LINE_PX = FONT_SIZE * 1.2;
const PROBE_LEN = 100;

// Colors: walls, low value, high value, agents and goals.
const WALL = "#d3cec6";
const LOW = "#b9c7b3";
const HIGH = "#9fb39a";
const MARK = "#c9a86a";
const COLORS = [WALL, LOW, HIGH, MARK];

const RAMP = " .:-=+";
const GAMMA = 0.98;
const EPS = 0.1;
const AGENTS = 4;
const GOALS = 2;
const FRAME_MS = 70;
// Share of the floor swept each frame, so value spreads a few cells per second.
const SWEEP_SHARE = 0.12;
const TOL = 1e-5;
// Frames to show the finished values before new goals appear.
const HOLD_FRAMES = 140;

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

type World = {
  cols: number;
  rows: number;
  wall: Uint8Array;
  glyph: string[];
  goal: Uint8Array;
  goals: number[];
  floor: number[];
  order: number[];
  q: Float32Array;
  agents: number[];
  cursor: number;
  delta: number;
  hold: number;
};

function randInt(lo: number, hi: number) {
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

function pick<T>(xs: T[]) {
  return xs[Math.floor(Math.random() * xs.length)]!;
}

function shuffle<T>(xs: T[]) {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [xs[i], xs[j]] = [xs[j]!, xs[i]!];
  }
  return xs;
}

// Rooms split by thin walls, each wall piece with one door.
function layout(cols: number, rows: number) {
  const wall = new Uint8Array(cols * rows);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let x = randInt(8, 20); x < cols - 6; x += randInt(18, 30)) xs.push(x);
  for (let y = randInt(4, 9); y < rows - 3; y += randInt(7, 11)) ys.push(y);
  const xb = [0, ...xs, cols - 1];
  const yb = [0, ...ys, rows - 1];

  for (const y of ys) {
    for (let i = 0; i < xb.length - 1; i++) {
      if (Math.random() < 0.3) continue;
      const a = xb[i]!;
      const b = xb[i + 1]!;
      for (let x = a; x <= b; x++) wall[y * cols + x] = 1;
      const door = a + 2 + Math.floor(Math.random() * Math.max(1, b - a - 5));
      for (let k = 0; k < 3; k++) if (door + k < b) wall[y * cols + door + k] = 0;
    }
  }
  for (const x of xs) {
    for (let j = 0; j < yb.length - 1; j++) {
      if (Math.random() < 0.3) continue;
      const a = yb[j]!;
      const b = yb[j + 1]!;
      for (let y = a; y <= b; y++) wall[y * cols + x] = 1;
      const door = a + 1 + Math.floor(Math.random() * Math.max(1, b - a - 3));
      for (let k = 0; k < 2; k++) if (door + k < b) wall[(door + k) * cols + x] = 0;
    }
  }

  const isWall = (x: number, y: number) =>
    x >= 0 && x < cols && y >= 0 && y < rows && wall[y * cols + x] === 1;
  const glyph: string[] = Array<string>(cols * rows).fill("");
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!isWall(x, y)) continue;
      const h = isWall(x - 1, y) || isWall(x + 1, y);
      const v = isWall(x, y - 1) || isWall(x, y + 1);
      glyph[y * cols + x] = h && v ? "+" : v ? "|" : "-";
    }
  }
  return { wall, glyph };
}

function spawn(w: World) {
  let s = pick(w.floor);
  while (w.goal[s]) s = pick(w.floor);
  return s;
}

function placeGoals(w: World) {
  w.goal.fill(0);
  w.goals = [];
  while (w.goals.length < GOALS) {
    const g = pick(w.floor);
    if (!w.goal[g]) {
      w.goal[g] = 1;
      w.goals.push(g);
    }
  }
  w.q.fill(0);
  w.cursor = 0;
  w.delta = 0;
  w.hold = -1;
  w.agents = w.agents.map(() => spawn(w));
}

function newWorld(cols: number, rows: number): World {
  const { wall, glyph } = layout(cols, rows);
  const floor: number[] = [];
  for (let i = 0; i < cols * rows; i++) if (!wall[i]) floor.push(i);
  const w: World = {
    cols,
    rows,
    wall,
    glyph,
    goal: new Uint8Array(cols * rows),
    goals: [],
    floor,
    order: shuffle([...floor]),
    q: new Float32Array(cols * rows * 4),
    agents: Array<number>(AGENTS).fill(0),
    cursor: 0,
    delta: 0,
    hold: -1,
  };
  placeGoals(w);
  return w;
}

function next(w: World, s: number, a: number) {
  const x = (s % w.cols) + DX[a]!;
  const y = Math.floor(s / w.cols) + DY[a]!;
  if (x < 0 || x >= w.cols || y < 0 || y >= w.rows) return s;
  const n = y * w.cols + x;
  return w.wall[n] ? s : n;
}

function maxQ(w: World, s: number) {
  const o = s * 4;
  return Math.max(w.q[o]!, w.q[o + 1]!, w.q[o + 2]!, w.q[o + 3]!);
}

// Q-learning update for one move; the world is deterministic so the rate is 1.
function update(w: World, s: number, a: number) {
  const n = next(w, s, a);
  const target = w.goal[n] ? 1 : GAMMA * maxQ(w, n);
  const d = Math.abs(target - w.q[s * 4 + a]!);
  w.q[s * 4 + a] = target;
  return d;
}

// Replay moves from the known map in a fixed random order.
function sweep(w: World, count: number) {
  for (let k = 0; k < count; k++) {
    const s = w.order[w.cursor]!;
    if (!w.goal[s]) for (let a = 0; a < 4; a++) w.delta = Math.max(w.delta, update(w, s, a));
    w.cursor += 1;
    if (w.cursor >= w.order.length) {
      if (w.delta < TOL && w.hold < 0) w.hold = HOLD_FRAMES;
      w.cursor = 0;
      w.delta = 0;
    }
  }
}

function greedy(w: World, s: number) {
  const m = maxQ(w, s);
  const best: number[] = [];
  for (let a = 0; a < 4; a++) if (w.q[s * 4 + a] === m) best.push(a);
  return pick(best);
}

function moveAgents(w: World) {
  w.agents = w.agents.map((s) => {
    const a = Math.random() < EPS ? randInt(0, 3) : greedy(w, s);
    update(w, s, a);
    const n = next(w, s, a);
    return w.goal[n] ? spawn(w) : n;
  });
}

function tick(w: World) {
  moveAgents(w);
  sweep(w, Math.ceil(w.floor.length * SWEEP_SHARE));
  if (w.hold > 0) w.hold -= 1;
  else if (w.hold === 0) placeGoals(w);
}

// Run until the values stop changing, for the still frame.
function settle(w: World) {
  for (let i = 0; i < 4000 && w.hold < 0; i++) sweep(w, w.floor.length);
}

function span(text: string, color: number) {
  return color < 0 ? text : `<span style="color:${COLORS[color]}">${text}</span>`;
}

function draw(w: World) {
  const { cols, rows } = w;
  const agentAt = new Set(w.agents);
  // Value is shown on a checkerboard so the page stays light.
  const reach = Math.max(cols, rows) * 0.15;
  const logG = Math.log(GAMMA);
  const out: string[] = [];
  for (let y = 0; y < rows; y++) {
    let line = "";
    let run = "";
    let runColor = -1;
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      let ch = " ";
      let color = 1;
      if (w.wall[i]) {
        ch = w.glyph[i]!;
        color = 0;
      } else if (w.goal[i]) {
        ch = "*";
        color = 3;
      } else if (agentAt.has(i)) {
        ch = "@";
        color = 3;
      } else if ((x + y) % 2 === 0) {
        const v = maxQ(w, i);
        if (v > 0) {
          const steps = Math.log(v) / logG + 1;
          const level = Math.exp(-steps / reach);
          ch = RAMP[Math.max(1, Math.round(level * (RAMP.length - 1)))]!;
          color = level > 0.5 ? 2 : 1;
        }
      }
      // Spaces join whatever run is open, so runs stay long.
      if (ch !== " " && color !== runColor) {
        if (run) line += span(run, runColor);
        run = "";
        runColor = color;
      }
      run += ch;
    }
    if (run) line += span(run, runColor);
    out.push(line);
  }
  return out.join("\n");
}

export default function Grid() {
  const boxRef = useRef<HTMLDivElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const pre = preRef.current;
    const probe = probeRef.current;
    if (!box || !pre || !probe) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let world: World | null = null;
    let raf = 0;
    let last = -Infinity;

    const fit = () => {
      const cw = probe.getBoundingClientRect().width / PROBE_LEN || FONT_SIZE * 0.6;
      const cols = Math.max(20, Math.ceil(box.clientWidth / cw));
      const rows = Math.max(10, Math.ceil(box.clientHeight / LINE_PX));
      if (world && world.cols === cols && world.rows === rows) return;
      world = newWorld(cols, rows);
      if (still) settle(world);
      pre.innerHTML = draw(world);
    };

    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame);
      if (!world || ms - last < FRAME_MS) return;
      last = ms;
      tick(world);
      pre.innerHTML = draw(world);
    };

    const ro = new ResizeObserver(fit);
    ro.observe(box);
    fit();
    if (still) return () => ro.disconnect();

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVisibility);
    if (!document.hidden) raf = requestAnimationFrame(frame);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const mono = { fontFamily: FONT, fontSize: `${FONT_SIZE}px`, lineHeight: `${LINE_PX}px` };
  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden">
      <span
        ref={probeRef}
        style={{ ...mono, position: "absolute", visibility: "hidden", whiteSpace: "pre" }}
      >
        {"M".repeat(PROBE_LEN)}
      </span>
      <pre ref={preRef} style={{ ...mono, margin: 0, whiteSpace: "pre", color: LOW }} />
    </div>
  );
}
