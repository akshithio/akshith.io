"use client";

import { useEffect, useRef } from "react";
import {
  GROW_TIME,
  cellKey,
  fullnessNow,
  growTree,
  makeRng,
  type Tree,
} from "./tree";

const FONT_SIZE = 12;
const LINE_HEIGHT = 14.4;
const FONT = `${FONT_SIZE}px ui-monospace, SFMono-Regular, Menlo, monospace`;
// one full year of seasons, in seconds
const YEAR = 52;

const C = {
  bark: "#c4b29b",
  ground: "#d3cec6",
  blossom: "#e3c3c8",
  blossom2: "#d9b7c0",
  spring: "#c3cfb2",
  green: "#b3c2a8",
  green2: "#a3b598",
  ochre: "#cdb27e",
  rust: "#c79a84",
  snow: "#b8c2cc",
};

const BLOSSOM_GLYPHS = "*o*.";
const LEAF_GLYPHS = "&&*&'";
const AUTUMN_GLYPHS = "&*,'";
const TUMBLE = "'`,.-~";
const PILE_GLYPHS = ",.&'";

type Faller = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  phase: number;
  spin: number;
  color: string;
  snow: boolean;
  ch: string;
};

type PileItem = { ch: string; color: string; until: number };

type Gust = { x0: number; t0: number; s: number; w: number };

// a leaf's color for this point in the year, or "" while it is still a bud
function leafColor(r: number[], p: number) {
  if (p < 0.02 + r[0]! * 0.12) return "";
  if (p < 0.16 + r[2]! * 0.1) {
    if (r[3]! < 0.55) return r[4]! < 0.5 ? C.blossom : C.blossom2;
    return C.spring;
  }
  if (p < 0.27 + r[2]! * 0.05) return C.spring;
  const turn = 0.5 + r[5]! * 0.1;
  if (p < turn) return r[6]! < 0.5 ? C.green : C.green2;
  if (p < turn + 0.05 + r[4]! * 0.08) return C.ochre;
  return C.rust;
}

function glyphsFor(color: string) {
  if (color === C.blossom || color === C.blossom2) return BLOSSOM_GLYPHS;
  if (color === C.ochre || color === C.rust) return AUTUMN_GLYPHS;
  return LEAF_GLYPHS;
}

function fallAt(r: number[]) {
  return 0.56 + r[1]! * 0.2;
}

export default function AsciiTree() {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!box || !canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) | 0;
    const rng = makeRng(seed + 1);

    let W = 0;
    let H = 0;
    let dpr = 1;
    let cw = FONT_SIZE * 0.6;
    let tree: Tree | null = null;
    // per leaf: year it fell in, and when it may grow back
    let fellIn: Int32Array = new Int32Array(0);
    let regrowAt: Float64Array = new Float64Array(0);
    let glyph: Uint8Array = new Uint8Array(0);
    let fallers: Faller[] = [];
    let pile: PileItem[][] = [];
    let branchSnow = new Map<number, number>();
    let gusts: Gust[] = [];
    let nextGust = 2;
    let t = reduced ? YEAR * 0.38 : 0;
    let lastPrune = 0;

    const pointer = { x: -1e4, y: -1e4, vx: 0, vy: 0, speed: 0, last: 0 };

    const setup = () => {
      const rect = box.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = FONT;
      ctx.textBaseline = "top";
      cw = ctx.measureText("M".repeat(10)).width / 10 || FONT_SIZE * 0.6;
      tree = growTree(seed, W, H, cw, LINE_HEIGHT, 0.72 + 0.2 * fullnessNow());
      const n = tree.leaves.length;
      fellIn = new Int32Array(n).fill(-1);
      regrowAt = new Float64Array(n);
      glyph = new Uint8Array(n).map(() => Math.floor(rng() * 5));
      fallers = [];
      pile = Array.from({ length: tree.cols }, () => []);
      branchSnow = new Map();
    };

    const gustAt = (x: number) => {
      let g = 0;
      for (const q of gusts) {
        const gx = q.x0 - 330 * (t - q.t0);
        const d = (x - gx) / q.w;
        g += q.s * Math.exp(-d * d);
      }
      return g;
    };

    // sideways bend of the crown, in pixels per unit of flex
    const bend = (x: number, y: number, g: number) =>
      (0.45 * Math.sin(t * 0.9 + x * 0.0021 + y * 0.003) +
        0.22 * Math.sin(t * 2.1 + y * 0.011 + x * 0.004) -
        1.3 * g) *
      cw *
      2.6;

    // leaves near the cursor lean away from it
    const nudge = (x: number, y: number) => {
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 110 * 110 || pointer.speed < 20) return [0, 0] as const;
      const d = Math.sqrt(d2) || 1;
      const f = (1 - d / 110) ** 2 * Math.min(1, pointer.speed / 600) * 10;
      return [(dx / d) * f, (dy / d) * f] as const;
    };

    const settle = (f: Faller) => {
      if (!tree) return;
      let col = Math.round(f.x / cw);
      if (col < 0 || col >= tree.cols) return;
      const here = pile[col]!;
      if (here.length >= 3) {
        const l = pile[col - 1];
        const r = pile[col + 1];
        if (l && l.length < here.length) col -= 1;
        else if (r && r.length < here.length) col += 1;
        else return;
      }
      const year = Math.floor(t / YEAR);
      const until = f.snow
        ? (year + 1) * YEAR + rng() * 6
        : t + 30 + rng() * 45;
      pile[col]!.push({
        ch: f.snow ? (rng() < 0.7 ? "." : "_") : PILE_GLYPHS[Math.floor(rng() * 4)]!,
        color: f.color,
        until,
      });
    };

    const pileTop = (col: number) =>
      tree ? tree.groundY - (pile[col]?.length ?? 0) * LINE_HEIGHT : H;

    const step = (dt: number) => {
      if (!tree) return;
      t += dt;
      const p = (t % YEAR) / YEAR;
      const year = Math.floor(t / YEAR);

      if (t > nextGust) {
        gusts.push({ x0: W + 320, t0: t, s: 0.5 + rng() * 0.9, w: 170 + rng() * 170 });
        nextGust = t + 3 + rng() * 5;
      }
      gusts = gusts.filter((q) => q.x0 - 330 * (t - q.t0) > -500);
      pointer.speed *= Math.exp(-dt * 5);

      // leaves turn in gusts, let go in autumn, scatter from the cursor
      const L = tree.leaves;
      for (let i = 0; i < L.length; i++) {
        const leaf = L[i]!;
        if (leaf.at > t) continue;
        if (fellIn[i] === year) {
          if (regrowAt[i]! > 0 && t > regrowAt[i]! && p < 0.48) {
            fellIn[i] = -1;
            regrowAt[i] = 0;
          } else continue;
        }
        const color = leafColor(leaf.r, p);
        if (!color) continue;
        const g = gustAt(leaf.x);
        if (rng() < (0.12 + 5 * g) * dt) glyph[i] = Math.floor(rng() * 5);
        let loose = p >= fallAt(leaf.r);
        if (!loose && rng() < 0.0015 * g * g * dt * 60) loose = true;
        let kick = 0;
        if (!loose && pointer.speed > 120) {
          const d = Math.hypot(leaf.x - pointer.x, leaf.y - pointer.y);
          if (d < 110 && rng() < dt * (pointer.speed / 250) * (1 - d / 110) * 3) {
            loose = true;
            kick = 1;
          }
        }
        if (!loose) continue;
        fellIn[i] = year;
        if (p < 0.45) regrowAt[i] = t + 12 + rng() * 10;
        const x = leaf.x + leaf.flex * bend(leaf.x, leaf.y, g);
        let vx = -20 - 120 * g;
        let vy = 10;
        if (kick) {
          const dx = x - pointer.x;
          const dy = leaf.y - pointer.y;
          const d = Math.hypot(dx, dy) || 1;
          vx += (dx / d) * (60 + pointer.speed * 0.35);
          vy += (dy / d) * (60 + pointer.speed * 0.35);
        }
        fallers.push({
          x,
          y: leaf.y,
          vx,
          vy,
          age: 0,
          phase: rng() * 6.28,
          spin: 3 + rng() * 6,
          color,
          snow: false,
          ch: "'",
        });
      }

      // light snow through the winter
      if (p > 0.76 && p < 0.98) {
        const rate = 22 * Math.sin((Math.PI * (p - 0.76)) / 0.22) * (W / 1440 + 0.3);
        let k = rate * dt;
        while (k > 0) {
          if (rng() < k) {
            fallers.push({
              x: rng() * (W + 250),
              y: -LINE_HEIGHT,
              vx: 0,
              vy: 22 + rng() * 12,
              age: 0,
              phase: rng() * 6.28,
              spin: 0,
              color: C.snow,
              snow: true,
              ch: rng() < 0.75 ? "." : "*",
            });
          }
          k -= 1;
        }
      }

      const next: Faller[] = [];
      for (const f of fallers) {
        f.age += dt;
        const g = gustAt(f.x);
        const drift = f.snow ? 0.35 : 1;
        const tx = (-28 - 170 * g + 22 * Math.sin(t * 0.7 + f.y * 0.01)) * drift;
        const ty = (f.snow ? 26 : 34) + (f.snow ? 6 : 14) * Math.sin(f.age * 2.6 + f.phase);
        f.vx += (tx - f.vx) * Math.min(1, dt * 1.1);
        f.vy += (ty - f.vy) * Math.min(1, dt * 1.8);
        // the cursor blows things away from it
        const dx = f.x - pointer.x;
        const dy = f.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 120 * 120 && pointer.speed > 30) {
          const d = Math.sqrt(d2) || 1;
          const push = (1 - d / 120) * (80 + pointer.speed * 0.9) * dt * 5;
          f.vx += (dx / d) * push;
          f.vy += (dy / d) * push;
        }
        f.x += (f.vx + (f.snow ? 0 : Math.sin(f.age * 3 + f.phase) * 14)) * dt;
        f.y += f.vy * dt;
        if (!f.snow) f.ch = TUMBLE[Math.floor(f.age * f.spin) % TUMBLE.length]!;
        if (f.x < -40 || f.x > W + 300 || f.y < -200) continue;
        const col = Math.round(f.x / cw);
        if (f.snow && col >= 0 && col < tree.cols) {
          // snow rests on the branch just below it
          const row = Math.round(f.y / LINE_HEIGHT);
          const b = tree.barkCell.get(cellKey(col, row + 1));
          if (
            b !== undefined &&
            !branchSnow.has(b) &&
            !tree.barkCell.has(cellKey(col, row)) &&
            rng() < 0.3
          ) {
            branchSnow.set(b, (year + 1) * YEAR + rng() * 6);
            continue;
          }
        }
        if (col >= 0 && col < tree.cols && f.y >= pileTop(col)) {
          settle(f);
          continue;
        }
        next.push(f);
      }
      fallers = next;

      // the cursor lifts leaves off the pile
      if (pointer.speed > 250 && pointer.y > tree.groundY - 4 * LINE_HEIGHT) {
        const c0 = Math.round(pointer.x / cw);
        for (let c = c0 - 4; c <= c0 + 4; c++) {
          const s = pile[c];
          if (!s?.length || rng() > dt * 8) continue;
          const top = s.pop()!;
          fallers.push({
            x: c * cw,
            y: tree.groundY - s.length * LINE_HEIGHT - 2,
            vx: (c - c0 || 1) * 30 + (rng() - 0.5) * 60,
            vy: -60 - rng() * 60,
            age: 0,
            phase: rng() * 6.28,
            spin: 3 + rng() * 6,
            color: top.color,
            snow: top.color === C.snow,
            ch: top.ch,
          });
        }
      }

      // leaves on the ground rot and snow melts
      if (t - lastPrune > 0.5) {
        lastPrune = t;
        for (let c = 0; c < pile.length; c++) {
          const s = pile[c]!;
          if (s.some((it) => it.until < t)) pile[c] = s.filter((it) => it.until >= t);
        }
        branchSnow.forEach((until, b) => {
          if (until < t) branchSnow.delete(b);
        });
      }
    };

    const buckets = new Map<string, { x: number[]; y: number[]; c: string[] }>();
    const queue = (color: string, x: number, y: number, ch: string) => {
      let b = buckets.get(color);
      if (!b) {
        b = { x: [], y: [], c: [] };
        buckets.set(color, b);
      }
      b.x.push(x);
      b.y.push(y);
      b.c.push(ch);
    };

    const paint = () => {
      if (!tree) return;
      const p = (t % YEAR) / YEAR;
      const year = Math.floor(t / YEAR);
      buckets.forEach((b) => {
        b.x.length = 0;
        b.y.length = 0;
        b.c.length = 0;
      });
      const L = tree.leaves;
      const shown = (i: number) =>
        L[i]!.at <= t && fellIn[i] !== year && leafColor(L[i]!.r, p) !== "";

      for (const s of tree.ground) queue(C.ground, s.x, tree.groundY, s.text);

      for (let i = 0; i < tree.bark.length; i++) {
        const b = tree.bark[i]!;
        if (b.at > t) continue;
        if (b.leaf >= 0 && shown(b.leaf)) continue;
        const dx = b.flex ? b.flex * bend(b.x, b.y, gustAt(b.x)) : 0;
        queue(C.bark, b.x + dx, b.y, b.ch);
        if (branchSnow.has(i)) queue(C.snow, b.x + dx, b.y - LINE_HEIGHT, ".");
      }

      for (let i = 0; i < L.length; i++) {
        if (!shown(i)) continue;
        const leaf = L[i]!;
        const color = leafColor(leaf.r, p);
        const [nx, ny] = nudge(leaf.x, leaf.y);
        const dx = leaf.flex * bend(leaf.x, leaf.y, gustAt(leaf.x)) + nx;
        const set = glyphsFor(color);
        queue(color, leaf.x + dx, leaf.y + ny, set[glyph[i]! % set.length]!);
      }

      for (let c = 0; c < pile.length; c++) {
        const s = pile[c]!;
        for (let k = 0; k < s.length; k++) {
          queue(s[k]!.color, c * cw, tree.groundY - k * LINE_HEIGHT, s[k]!.ch);
        }
      }
      for (const f of fallers) queue(f.color, f.x, f.y, f.ch);

      ctx.clearRect(0, 0, W, H);
      buckets.forEach((b, color) => {
        ctx.fillStyle = color;
        for (let k = 0; k < b.x.length; k++) ctx.fillText(b.c[k]!, b.x[k]!, b.y[k]!);
      });

      // keep the text column readable
      ctx.globalCompositeOperation = "destination-out";
      if (W >= 810) {
        const g = ctx.createLinearGradient(0, 0, 720, 0);
        g.addColorStop(0, "rgba(0,0,0,0.6)");
        g.addColorStop(0.66, "rgba(0,0,0,0.5)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = "rgba(0,0,0,0.4)";
      }
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
    };

    setup();

    const onMove = (e: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const now = performance.now();
      const dt = Math.max(1, now - pointer.last) / 1000;
      if (pointer.last && dt < 0.2) {
        const v = Math.hypot(x - pointer.x, y - pointer.y) / dt;
        pointer.speed = Math.max(pointer.speed * 0.6, Math.min(2000, v));
      }
      pointer.x = x;
      pointer.y = y;
      pointer.last = now;
    };

    const observer = new ResizeObserver(() => {
      const rect = box.getBoundingClientRect();
      if (Math.abs(rect.width - W) < 1 && Math.abs(rect.height - H) < 1) return;
      setup();
      if (reduced) paint();
    });
    observer.observe(box);

    if (reduced) {
      if (tree) t = Math.max(t, GROW_TIME + 2);
      paint();
      return () => observer.disconnect();
    }

    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      step(dt);
      paint();
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    if (!document.hidden) start();
    return () => {
      stop();
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden">
      <canvas ref={canvasRef} aria-hidden="true" className="block h-full w-full" />
    </div>
  );
}
