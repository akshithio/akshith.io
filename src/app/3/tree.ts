// Grows a tree by space colonization: points are scattered inside a crown
// shape and branches grow toward them, then thickness follows the pipe model.

export type Bark = {
  x: number;
  y: number;
  ch: string;
  flex: number;
  at: number;
  // index of a leaf drawn in the same cell, or -1
  leaf: number;
};

export type LeafSpot = {
  x: number;
  y: number;
  flex: number;
  at: number;
  r: number[];
};

export type Tree = {
  bark: Bark[];
  leaves: LeafSpot[];
  // cell key to bark index, used to rest snow on branches
  barkCell: Map<number, number>;
  ground: { x: number; text: string }[];
  groundY: number;
  cols: number;
  rows: number;
  cw: number;
  lh: number;
};

// seconds the branches take to grow in
export const GROW_TIME = 6;

export function makeRng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 0 around 3 am, 1 around 3 pm
export function fullnessNow() {
  const d = new Date();
  const h = d.getHours() + d.getMinutes() / 60;
  return 0.5 - 0.5 * Math.cos((2 * Math.PI * (h - 3)) / 24);
}

export function cellKey(col: number, row: number) {
  return row * 8192 + col;
}

// glyph for a stroke heading along (dx, dy), screen y pointing down
function glyphFor(dx: number, dy: number) {
  const t = Math.atan2(Math.abs(dx), Math.abs(dy));
  if (t < 0.36) return "|";
  if (t > 1.2) return "_";
  return dx * dy < 0 ? "/" : "\\";
}

export function growTree(
  seed: number,
  W: number,
  H: number,
  cw: number,
  lh: number,
  density: number,
): Tree {
  const rng = makeRng(seed);
  const cols = Math.ceil(W / cw);
  const rows = Math.floor(H / lh);
  const groundY = (rows - 1) * lh;
  const wide = W >= 810;

  // crown envelope: a broad lopsided dome, wider than it is tall
  const side = rng() < 0.5 ? -1 : 1;
  const ccx = wide ? W * 0.69 : W * 0.6;
  const rx = wide ? Math.min(W * 0.33, H * 0.72) : Math.max(W * 0.6, 240);
  const ry = wide ? H * 0.42 : Math.min(H * 0.3, rx * 0.85);
  const trunkTop = groundY - H * 0.27;
  const ccy = trunkTop - ry * 0.55;
  const ph1 = rng() * 6.28;
  const ph2 = rng() * 6.28;
  const ph3 = rng() * 6.28;
  const inside = (x: number, y: number) => {
    const dx = x - ccx;
    const dy = y - ccy;
    const sx = dx * side > 0 ? rx * 1.28 : rx * 0.92;
    const sy = dy > 0 ? ry * 0.55 : ry;
    const a = Math.atan2(dy, dx);
    const n =
      1 +
      0.1 * Math.sin(3 * a + ph1) +
      0.07 * Math.sin(5 * a + ph2) +
      0.05 * Math.sin(8 * a + ph3);
    return (dx / sx) ** 2 + (dy / sy) ** 2 < n * n;
  };

  const bx = ccx - side * rx * 0.1;

  // a few empty pockets so sky shows through the crown
  const holes: { x: number; y: number; r: number }[] = [];
  for (let tries = 0; holes.length < 6 && tries < 500; tries++) {
    const x = ccx + (rng() * 2 - 1) * rx * 1.2;
    const y = ccy + (rng() * 2 - 1) * ry;
    if (inside(x, y)) holes.push({ x, y, r: (0.08 + rng() * 0.1) * rx });
  }

  const target = Math.round((rx * ry) / 170);
  const ax: number[] = [];
  const ay: number[] = [];
  for (let tries = 0; ax.length < target && tries < target * 40; tries++) {
    const x = ccx + (rng() * 2 - 1) * rx * 1.4;
    const y = ccy + (rng() * 2 - 1) * ry * 1.2;
    if (!inside(x, y) || y > trunkTop - lh) continue;
    if (holes.some((h) => (x - h.x) ** 2 + (y - h.y) ** 2 < h.r * h.r)) continue;
    ax.push(x);
    ay.push(y);
  }

  const D = Math.max(9, cw * 1.4);
  const di = D * 9;
  const dk = D * 2;
  const px: number[] = [];
  const py: number[] = [];
  const parent: number[] = [];
  const grows: boolean[] = [];
  const steps: number[] = [];
  const add = (x: number, y: number, p: number, g: boolean) => {
    px.push(x);
    py.push(y);
    parent.push(p);
    grows.push(g);
    steps.push(p < 0 ? 0 : steps[p]! + 1);
    return px.length - 1;
  };

  // trunk, leaning slightly toward the long side
  let last = add(bx, groundY + lh * 0.5, -1, false);
  const lean = side * (0.05 + rng() * 0.08);
  while (py[last]! > trunkTop) {
    const x = px[last]! + (lean + (rng() - 0.5) * 0.5) * D * 0.5;
    last = add(x, py[last]! - D, last, false);
  }
  const trunkEnd = last;

  // two or three main limbs, one reaching much further than the rest
  const limbs = [
    { a: side * (0.85 + rng() * 0.2), len: rx * 0.8 },
    { a: -side * (0.55 + rng() * 0.25), len: rx * 0.42 },
  ];
  if (rng() < 0.6) limbs.push({ a: side * (rng() * 0.3 - 0.05), len: ry * 0.6 });
  for (const limb of limbs) {
    let a = limb.a;
    let node = trunkEnd;
    const n = Math.max(3, Math.round(limb.len / D));
    for (let i = 0; i < n; i++) {
      a = a * 0.97 + (rng() - 0.5) * 0.1;
      node = add(
        px[node]! + Math.sin(a) * D,
        py[node]! - Math.cos(a) * D,
        node,
        i > n * 0.7,
      );
    }
  }

  // space colonization
  const alive = new Uint8Array(ax.length).fill(1);
  const grid = new Map<number, number[]>();
  const toGrid = (i: number) => {
    if (!grows[i]) return;
    const k = Math.floor(px[i]! / di) * 4096 + Math.floor(py[i]! / di);
    const list = grid.get(k);
    if (list) list.push(i);
    else grid.set(k, [i]);
  };
  for (let i = 0; i < px.length; i++) toGrid(i);
  const kids = new Map<number, number>();
  for (let iter = 0; iter < 600; iter++) {
    const pull = new Map<number, [number, number]>();
    let left = 0;
    for (let j = 0; j < ax.length; j++) {
      if (!alive[j]) continue;
      const x = ax[j]!;
      const y = ay[j]!;
      const gx = Math.floor(x / di);
      const gy = Math.floor(y / di);
      let best = -1;
      let bd = di * di;
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const list = grid.get((gx + ox) * 4096 + gy + oy);
          if (!list) continue;
          for (const i of list) {
            const d = (px[i]! - x) ** 2 + (py[i]! - y) ** 2;
            if (d < bd) {
              bd = d;
              best = i;
            }
          }
        }
      }
      if (best < 0) {
        left++;
        continue;
      }
      if (bd < dk * dk) {
        alive[j] = 0;
        continue;
      }
      left++;
      const d = Math.sqrt(bd);
      const v = pull.get(best) ?? [0, 0];
      v[0] += (x - px[best]!) / d;
      v[1] += (y - py[best]!) / d;
      pull.set(best, v);
    }
    let grew = 0;
    for (const [i, v] of pull) {
      if ((kids.get(i) ?? 0) >= 2) continue;
      let vx = v[0] + (rng() - 0.5) * 0.15;
      let vy = v[1] - 0.15 + (rng() - 0.5) * 0.15;
      const m = Math.hypot(vx, vy) || 1;
      vx /= m;
      vy /= m;
      // keep every branch rising a little, so there are no flat shelves
      if (vy > -0.55) {
        vy = -0.55;
        vx = Math.sign(vx || 1) * Math.sqrt(1 - vy * vy);
      }
      const k = add(px[i]! + vx * D, py[i]! + vy * D, i, true);
      kids.set(i, (kids.get(i) ?? 0) + 1);
      toGrid(k);
      grew++;
    }
    if (!grew || !left) break;
  }

  // pipe model: a branch carries the cross section of everything above it
  const n = px.length;
  const children: number[][] = Array.from({ length: n }, () => []);
  for (let i = 1; i < n; i++) children[parent[i]!]!.push(i);
  const r = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    const c = children[i]!;
    if (!c.length) r[i] = 1;
    else {
      let s = 0;
      for (const j of c) s += r[j]! ** 2.8;
      r[i] = s ** (1 / 2.8);
    }
  }
  const W0 = (wide ? 10 : 7) * cw;
  const flare = [3.6, 2, 0.9, 0.3];
  const width = (i: number) => {
    let w = W0 * (r[i]! / r[0]!);
    if (i <= trunkEnd) {
      w *= 1 + 0.2 * (1 - (py[0]! - py[i]!) / (py[0]! - trunkTop));
      const up = Math.max(0, Math.floor((groundY - py[i]!) / lh));
      if (up < flare.length) w += cw * flare[up]!;
    }
    return w;
  };
  const crownTop = ccy - ry;
  const flexOf = (i: number) => {
    if (i <= trunkEnd) return 0;
    const thin = Math.max(0, 1 - width(i) / (W0 * 0.55)) ** 1.5;
    const h = Math.min(1.2, Math.max(0, (groundY - py[i]!) / (groundY - crownTop)));
    return thin * h * h;
  };
  const maxSteps = Math.max(...steps);
  const atOf = (i: number) => (steps[i]! / maxSteps) * GROW_TIME;

  // draw thick branches first so trunk cells win
  const bark: Bark[] = [];
  const occ = new Map<number, number>();
  const thick = new Set<number>();
  const put = (col: number, row: number, ch: string, i: number, solid: boolean) => {
    if (row < 0 || row >= rows || col < 0 || col >= cols) return;
    const k = cellKey(col, row);
    if (occ.has(k)) return;
    if (!ch) {
      occ.set(k, -1);
      thick.add(k);
      return;
    }
    occ.set(k, bark.length);
    if (solid) thick.add(k);
    bark.push({ x: col * cw, y: row * lh, ch, flex: flexOf(i), at: atOf(i), leaf: -1 });
  };
  // walks a polyline cell by cell: one glyph per row, with underscores
  // bridging rows where the line runs flatter than a slash
  type Pt = { x: number; y: number; i: number };
  const trace = (pts: Pt[], solid: boolean, edge: number) => {
    let lc = -1;
    let lr = -1;
    for (let k = 0; k + 1 < pts.length; k++) {
      const a = pts[k]!;
      const b = pts[k + 1]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const t = Math.atan2(Math.abs(dx), Math.abs(dy));
      const m = Math.ceil(Math.max(Math.abs(dx) / cw, Math.abs(dy) / lh) * 3) + 1;
      for (let s = 0; s <= m; s++) {
        const f = s / m;
        const col = Math.round((a.x + dx * f) / cw);
        const row = Math.round((a.y + dy * f) / lh);
        if (col === lc && row === lr) continue;
        const i = f < 0.5 ? a.i : b.i;
        let g = glyphFor(dx, dy);
        if (g === "|" && edge && rng() < 0.12) g = edge < 0 ? "(" : ")";
        if (lr < 0) {
          put(col, row, g, i, solid);
        } else if (row !== lr) {
          const up = Math.min(row, lr);
          for (let c = Math.min(lc, col) + 1; c < Math.max(lc, col); c++) {
            put(c, up, "_", i, solid);
          }
          put(col, row, g, i, solid);
        } else if (t > 1.05) {
          put(col, row, "_", i, solid);
        } else continue;
        lc = col;
        lr = row;
      }
    }
  };

  // follow each run of single children so branches are drawn as smooth paths
  const chains: number[][] = [];
  const stack = children[0]!.map((c) => [0, c]);
  while (stack.length) {
    const chain = stack.pop()!;
    let k = chain[chain.length - 1]!;
    while (children[k]!.length === 1) {
      k = children[k]![0]!;
      chain.push(k);
    }
    chains.push(chain);
    for (const c of children[k]!) stack.push([k, c]);
  }
  chains.sort((a, b) => width(b[1]!) - width(a[1]!));

  for (const chain of chains) {
    // light smoothing takes out the step wobble
    const pts: Pt[] = chain.map((i, k) => {
      const a = chain[Math.max(0, k - 1)]!;
      const b = chain[Math.min(chain.length - 1, k + 1)]!;
      const edgeNode = k === 0 || k === chain.length - 1;
      return {
        x: edgeNode ? px[i]! : (px[a]! + px[i]! + px[b]!) / 3,
        y: edgeNode ? py[i]! : (py[a]! + py[i]! + py[b]!) / 3,
        i,
      };
    });
    const fat = pts.map((q) => width(q.i) >= cw * 2.2);
    let k = 0;
    while (k < pts.length - 1) {
      const isFat = fat[k + 1]!;
      let e = k + 1;
      while (e < pts.length - 1 && fat[e + 1] === isFat) e++;
      const run = pts.slice(k, e + 1);
      if (!isFat) {
        trace(run, false, 0);
      } else {
        const normals = run.map((q, j) => {
          const a = run[Math.max(0, j - 1)]!;
          const b = run[Math.min(run.length - 1, j + 1)]!;
          const m = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          return { nx: -(b.y - a.y) / m, ny: (b.x - a.x) / m, w: width(q.i) };
        });
        for (const sgn of [-1, 1]) {
          trace(
            run.map((q, j) => {
              const o = normals[j]!;
              return { x: q.x + (sgn * o.nx * o.w) / 2, y: q.y + (sgn * o.ny * o.w) / 2, i: q.i };
            }),
            true,
            sgn,
          );
        }
        // the inside stays hollow, with a little bark texture
        run.forEach((q, j) => {
          const o = normals[j]!;
          const span = o.w / 2 - cw * 0.6;
          for (let u = -span; u <= span; u += cw * 0.5) {
            const col = Math.round((q.x + o.nx * u) / cw);
            const row = Math.round((q.y + o.ny * u) / lh);
            const tex = o.w > cw * 4 && rng() < 0.05;
            put(col, row, tex ? (rng() < 0.5 ? ":" : "|") : "", q.i, true);
          }
        });
      }
      k = e;
    }
  }

  // roots spreading from the flared base
  const baseW = width(1);
  for (const sgn of [-1, 1]) {
    const ex = bx + (sgn * baseW) / 2;
    const reach = (4 + rng() * 5) * cw;
    put(Math.round(ex / cw), rows - 2, sgn < 0 ? "/" : "\\", 1, true);
    for (let c = 1; c <= Math.round(reach / cw); c++) {
      put(Math.round(ex / cw) + sgn * c, rows - 1, "_", 1, true);
    }
  }
  // root splits showing inside the base
  const mid = Math.round(px[0]! / cw);
  const spread = Math.max(2, Math.round(baseW / cw / 4));
  for (const c of [mid - spread, mid + spread - 1]) {
    if (rng() < 0.8) {
      occ.delete(cellKey(c, rows - 1));
      occ.delete(cellKey(c + 1, rows - 1));
      put(c, rows - 1, "/", 1, true);
      put(c + 1, rows - 1, "\\", 1, true);
    }
  }

  // dense leaf clumps at twig ends only
  const leaves: LeafSpot[] = [];
  const leafCell = new Set<number>();
  for (let i = 1; i < n; i++) {
    if (children[i]!.length || !grows[i] || rng() < 0.12) continue;
    const lx = (4 + rng() * 3.5) * cw;
    const ly = (1.8 + rng() * 1.4) * lh;
    const c0 = Math.round(px[i]! / cw);
    const r0 = Math.round(py[i]! / lh);
    const fx = flexOf(i);
    const at = atOf(i) + 0.4;
    for (let row = Math.floor(r0 - ly / lh); row <= Math.ceil(r0 + ly / lh); row++) {
      for (let col = Math.floor(c0 - lx / cw); col <= Math.ceil(c0 + lx / cw); col++) {
        if (row < 0 || row >= rows - 2 || col < 0 || col >= cols) continue;
        const d = (((col - c0) * cw) / lx) ** 2 + (((row - r0) * lh) / ly) ** 2;
        if (d >= 1 || rng() > density * (1 - 0.35 * d)) continue;
        const k = cellKey(col, row);
        if (leafCell.has(k) || thick.has(k)) continue;
        leafCell.add(k);
        const b = occ.get(k);
        if (b !== undefined && b >= 0) bark[b]!.leaf = leaves.length;
        leaves.push({
          x: col * cw,
          y: row * lh,
          flex: fx,
          at: at + d * 0.6,
          r: Array.from({ length: 8 }, rng),
        });
      }
    }
  }

  // ground line, left open where the trunk and roots stand
  const ground: { x: number; text: string }[] = [];
  let run = "";
  let start = 0;
  for (let c = 0; c <= cols; c++) {
    const free = c < cols && !occ.has(cellKey(c, rows - 1));
    if (free) {
      if (!run) start = c;
      run += "_";
    } else if (run) {
      ground.push({ x: start * cw, text: run });
      run = "";
    }
  }

  const barkCell = new Map<number, number>();
  occ.forEach((v, k) => {
    if (v >= 0) barkCell.set(k, v);
  });
  return { bark, leaves, barkCell, ground, groundY, cols, rows, cw, lh };
}
