"use client";

import { useEffect, useRef, useState } from "react";

/* Cell size of the 12px monospace text the web is drawn in. */
const FONT_PX = 12;
const LINE_PX = 12;
/* Spokes out of the corner, each drawn the classic ASCII way: a pattern
   repeated once per row, shifted left by `step` columns, so shallow spokes
   read as one smooth line. A step of 0 is the wall. The floor is drawn
   separately. */
const SPOKES = [
  { step: 4, pattern: "`-._" },
  { step: 2, pattern: "`." },
  { step: 1, pattern: "\\" },
  { step: 0, pattern: "|" },
];
/* Ring radii as a share of the web's radius. */
const RINGS = [0.22, 0.42, 0.62, 0.82];

/* A fixed pseudo-random number in [0, 1) for a given integer, so the web
   looks the same on every visit. */
function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function put(grid: string[][], row: number, col: number, ch: string) {
  const line = grid[row];
  if (line && col >= 0 && col < line.length) line[col] = ch;
}

/* A web in the bottom right corner: spokes out of the corner and dotted
   rings that sag between them, with a few gaps so it looks old. `aspect` is
   a cell's width over its height. Returns where the spider hangs from and
   how long its thread is, in cells. */
function web(grid: string[][], cols: number, rows: number, aspect: number) {
  const cx = cols - 1;
  const cy = rows - 1;
  /* Radius in rows (cell heights). */
  const radius = Math.min(rows * 0.55, cols * aspect * 0.3, 30);
  const within = (row: number, col: number) =>
    Math.hypot((cx - col) * aspect, cy - row) <= radius * 1.12;

  /* Angle of each spoke on screen, floor first, used to sag the rings. */
  const angles = [
    0,
    ...SPOKES.map(({ step }) =>
      step === 0 ? Math.PI / 2 : Math.atan(1 / (step * aspect)),
    ),
  ];

  RINGS.forEach((share, k) => {
    const r0 = radius * share;
    for (let i = 0; i < angles.length - 1; i++) {
      if (hash(k * 13 + i) < 0.12) continue;
      const a0 = angles[i] ?? 0;
      const a1 = angles[i + 1] ?? 0;
      const n = Math.ceil(((a1 - a0) * r0) / aspect / 1.2) + 1;
      for (let j = 0; j <= n; j++) {
        const t = j / n;
        const a = a0 + (a1 - a0) * t;
        const r = r0 * (1 - 0.09 * Math.sin(t * Math.PI));
        const row = Math.round(cy - Math.sin(a) * r);
        const col = Math.round(cx - (Math.cos(a) * r) / aspect);
        if (grid[row]?.[col] === " ") put(grid, row, col, ".");
      }
    }
  });

  for (const { step, pattern } of SPOKES) {
    for (let i = 0; ; i++) {
      const row = cy - i;
      const col = cx - i * step;
      if (!within(row, col)) break;
      for (let j = 0; j < pattern.length; j++) {
        put(grid, row, col - pattern.length + 1 + j, pattern[j] ?? " ");
      }
    }
  }
  for (let col = cx; within(cy, col); col--) put(grid, cy, col, "_");

  const hang = (Math.PI / 180) * 50;
  return {
    anchor: {
      x: cx - (Math.cos(hang) * radius * 0.82) / aspect,
      y: cy - Math.sin(hang) * radius * 0.82,
    },
    length: radius * 0.35,
  };
}

/* A faint ASCII cobweb in the bottom right corner of the archive page, with
   a spider bobbing on a thread let down from the top of the screen, above
   the web and no lower than a quarter of the way down. */
export default function Cobwebs() {
  const [art, setArt] = useState<string | null>(null);
  const [spider, setSpider] = useState<{
    left: number;
    top: number;
    rows: number;
  } | null>(null);
  const probe = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    function draw() {
      const cw = probe.current?.getBoundingClientRect().width || FONT_PX * 0.6;
      const cols = Math.ceil(window.innerWidth / cw);
      const rows = Math.ceil(window.innerHeight / LINE_PX);
      const grid = Array.from({ length: rows }, () =>
        Array.from({ length: cols }, () => " "),
      );
      const { anchor } = web(grid, cols, rows, cw / LINE_PX);
      setArt(grid.map((line) => line.join("").trimEnd()).join("\n"));
      /* On phones the text runs nearly full width, so the thread drops
         down the right margin instead of through the words. */
      const narrow = window.innerWidth < 810;
      setSpider({
        left: narrow ? window.innerWidth - 21 : Math.round(anchor.x) * cw,
        top: 0,
        /* The spider (three lines tall) never hangs lower than a quarter of
           the way down the screen. */
        rows: Math.max(3, Math.floor(rows * 0.25) - 3),
      });
    }
    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, []);

  const layer =
    "pointer-events-none fixed inset-0 overflow-hidden font-mono text-[12px] leading-[12px] text-[#c9c4bb] select-none";

  return (
    <>
      <div aria-hidden="true" className={`${layer} -z-10`}>
        <span ref={probe} className="invisible absolute">
          x
        </span>
        {art ? <pre className="m-0 font-[inherit]">{art}</pre> : null}
      </div>
      {/* The spider hangs in front of the page, so on phones it can climb
          down over the edge of a card instead of disappearing behind it. */}
      <div aria-hidden="true" className={`${layer} z-10`}>
        {spider ? (
          /* The thread is longer than it looks and clipped at the top of the
           screen, so the spider can climb without the thread coming loose. */
          <div
            className="absolute overflow-hidden"
            style={{
              left: spider.left - 30,
              top: spider.top,
              width: 72,
              height: (spider.rows + 6) * LINE_PX,
            }}
          >
            <div className="cobweb-spider flex w-[72px] flex-col items-center">
              <pre className="m-0 font-[inherit]">
                {Array.from({ length: spider.rows + 3 }, () => "|").join("\n")}
              </pre>
              <pre className="m-0 font-[inherit] text-[#a39b8c]">
                {"\\  /\n(oo)\n/  \\"}
              </pre>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
