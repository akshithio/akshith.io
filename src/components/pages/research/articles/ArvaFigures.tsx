"use client";

import data from "@/components/pages/research/articles/arva-figures.json";
import { useLoop } from "@/components/pages/research/articles/useLoop";
import { useState } from "react";

/* The four animated ARVA figures, drawn live from the shapes and numbers
   in the camera-ready figure sources (exported to arva-figures.json). Each
   one plays on a loop while it is on screen, and shows its final frame to
   people who ask for reduced motion. */

type Poly = number[][];

const MODEL_COLOR: Record<string, string> = {
  Presto: "var(--arva-presto)",
  OlmoEarth: "var(--arva-olmoearth)",
  Galileo: "var(--arva-galileo)",
  TESSERA: "var(--arva-tessera)",
  AgriFM: "var(--arva-agrifm)",
  "Raw input": "var(--arva-raw)",
};

const CONSTRUCTION_NAMES: Record<string, string> = {
  Stratified: "Stratified random",
  Dataset: "Dataset-defined",
  Geographic: "Geographic holdout",
  Spatial: "Spatial clustering",
};

function smooth(t: number) {
  const x = Math.min(Math.max(t, 0), 1);
  return x * x * (3 - 2 * x);
}

function fmt(v: number) {
  return v.toFixed(3).replace(/^0/, "");
}

function PanelTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="m-0 mb-[6px] text-center text-[12px] leading-[16px] text-black">
      {children}
    </p>
  );
}

function points(poly: Poly) {
  return poly.map(([x, y]) => `${x},${-(y ?? 0)}`).join(" ");
}

/* One region held out at a time: each map rotates its target region (red)
   while the others train the probe (green). */
const HOLDOUT_STEP = 1.8;
export function HoldoutFigure() {
  const panels = Object.entries(data.holdout);
  const steps = panels.reduce((n, [, p]) => n * p.order.length, 1);
  const { ref, t } = useLoop(steps * HOLDOUT_STEP, 0);
  const step = Math.floor(t / HOLDOUT_STEP);

  return (
    <div ref={ref}>
      <div className="grid grid-cols-3 gap-x-[16px]">
        {panels.map(([title, panel]) => {
          const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = panel.view;
          const span = Math.max(x1 - x0, y1 - y0);
          const held = panel.order[step % panel.order.length];
          return (
            <div key={title}>
              <PanelTitle>{title}</PanelTitle>
              <svg
                viewBox={`${x0} ${-y1} ${x1 - x0} ${y1 - y0}`}
                className="block h-auto w-full overflow-visible"
                aria-hidden="true"
              >
                {(panel.land as Poly[]).map((poly, i) => (
                  <polygon
                    key={i}
                    points={points(poly)}
                    fill="var(--arva-land)"
                    stroke="var(--arva-land-edge)"
                    strokeWidth={span * 0.002}
                  />
                ))}
                {Object.entries(panel.regions as Record<string, Poly[]>).map(
                  ([name, polys]) =>
                    polys.map((poly, i) => (
                      <polygon
                        key={`${name}-${i}`}
                        points={points(poly)}
                        stroke="var(--color-white)"
                        strokeWidth={span * 0.003}
                        style={{
                          fill:
                            name === held
                              ? "var(--arva-target)"
                              : "var(--arva-source)",
                          transition: "fill 450ms ease",
                        }}
                      />
                    )),
                )}
                {Object.entries(
                  panel.labels as unknown as Record<
                    string,
                    [number, number, string]
                  >,
                ).map(([name, [x, y, align]]) => (
                  <text
                    key={name}
                    x={x}
                    y={-y}
                    fontSize={span * 0.044}
                    dominantBaseline="middle"
                    textAnchor={
                      align === "left"
                        ? "start"
                        : align === "right"
                          ? "end"
                          : "middle"
                    }
                    fontWeight={name === held ? 700 : 400}
                    className="fill-[var(--color-black)]"
                    paintOrder="stroke"
                    stroke="var(--color-white)"
                    strokeWidth={span * 0.008}
                  >
                    {name}
                  </text>
                ))}
              </svg>
              <p className="m-0 mt-[4px] text-center text-[11px] leading-[15px] text-[var(--arva-target)]">
                held out: {held}
              </p>
            </div>
          );
        })}
      </div>
      <Legend
        items={[
          ["var(--arva-source)", "trains the probe"],
          ["var(--arva-target)", "held out"],
        ]}
      />
    </div>
  );
}

function Legend({ items }: { items: [string, string][] }) {
  return (
    <p className="text-muted m-0 mt-[12px] flex flex-wrap justify-center gap-x-[16px] text-[11px] leading-[15px]">
      {items.map(([color, label]) => (
        <span key={label} className="inline-flex items-center gap-x-[5px]">
          <span
            className="inline-block h-[9px] w-[9px] rounded-[1.5px]"
            style={{ background: color }}
          />
          {label}
        </span>
      ))}
    </p>
  );
}

/* Same label budget, different origin: the budget's squares turn from
   source (green) to target (red) as the gain curves draw out. */
const ALLOCATION_GROW = 5;
const ALLOCATION_HOLD = 2.5;
const SQUARES = 40;
export function AllocationFigure() {
  const { ref, t } = useLoop(
    ALLOCATION_GROW + ALLOCATION_HOLD,
    ALLOCATION_GROW,
  );
  const share = 100 * smooth(t / ALLOCATION_GROW);
  const target = Math.round((share / 100) * SQUARES);
  const curves = Object.entries(data.allocation);

  return (
    <div
      ref={ref}
      className="grid grid-cols-1 items-center justify-center gap-x-[40px] gap-y-[20px] sm:grid-cols-[180px_minmax(0,600px)]"
    >
      <div>
        <p className="text-muted m-0 mb-[8px] text-[11px]">
          fixed label budget
        </p>
        <div className="grid grid-cols-8 gap-[4px]">
          {Array.from({ length: SQUARES }, (_, i) => (
            <span
              key={i}
              className="aspect-square rounded-[2px]"
              style={{
                background:
                  i < target ? "var(--arva-target)" : "var(--arva-source)",
                transition: "background 200ms ease",
              }}
            />
          ))}
        </div>
        <p className="m-0 mt-[10px] flex items-baseline gap-x-[8px]">
          <span className="font-serif text-[30px] leading-[30px] text-[var(--arva-target)] tabular-nums">
            {Math.round(share)}%
          </span>
          <span className="text-muted text-[11px] leading-[14px]">
            of the labels come from the target region
          </span>
        </p>
      </div>
      <div className="grid grid-cols-2 gap-x-[20px] gap-y-[14px]">
        {curves.map(([title, curve]) => (
          <GainCurve key={title} title={title} curve={curve} share={share} />
        ))}
      </div>
    </div>
  );
}

const CW = 220;
const CH = 110;
const CPAD = { left: 24, right: 30, top: 10, bottom: 18 };
const GAIN_MAX = 0.25;

function GainCurve({
  title,
  curve,
  share,
}: {
  title: string;
  curve: { x: number[]; mean: number[]; lo: number[]; hi: number[] };
  share: number;
}) {
  const x = (s: number) =>
    CPAD.left + (s / 100) * (CW - CPAD.left - CPAD.right);
  const y = (v: number) =>
    CH - CPAD.bottom - (v / GAIN_MAX) * (CH - CPAD.top - CPAD.bottom);
  /* Values at the current share, between the paper's five measured
     points. */
  function at(values: number[], s: number) {
    const i = Math.min(Math.floor(s / 25), 3);
    const f = (s - i * 25) / 25;
    return (values[i] ?? 0) + ((values[i + 1] ?? 0) - (values[i] ?? 0)) * f;
  }
  const shown = curve.x.filter((s) => s <= share);
  const line = [...shown, share]
    .map((s) => `${x(s)},${y(at(curve.mean, s))}`)
    .join(" ");
  const band = [
    ...[...shown, share].map((s) => `${x(s)},${y(at(curve.hi, s))}`),
    ...[...shown, share].reverse().map((s) => `${x(s)},${y(at(curve.lo, s))}`),
  ].join(" ");
  const now = at(curve.mean, share);

  return (
    <div>
      <p className="m-0 text-[11.5px] leading-[15px] text-black">{title}</p>
      <svg viewBox={`0 0 ${CW} ${CH}`} className="block h-auto w-full">
        {[0, 10, 20].map((tick) => (
          <g key={tick}>
            <line
              x1={CPAD.left}
              x2={CW - CPAD.right}
              y1={y(tick / 100)}
              y2={y(tick / 100)}
              stroke="var(--arva-grid)"
            />
            <text
              x={CPAD.left - 5}
              y={y(tick / 100) + 3}
              textAnchor="end"
              fontSize="8"
              className="fill-[var(--color-muted)]"
            >
              {tick}
            </text>
          </g>
        ))}
        {[0, 25, 50, 75, 100].map((s) => (
          <text
            key={s}
            x={x(s)}
            y={CH - 5}
            textAnchor="middle"
            fontSize="8"
            className="fill-[var(--color-muted)]"
          >
            {s}
          </text>
        ))}
        <polygon points={band} fill="var(--arva-accent)" opacity="0.18" />
        <polyline
          points={line}
          fill="none"
          stroke="var(--arva-accent)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx={x(share)} cy={y(now)} r="2.8" fill="var(--arva-target)" />
        {share > 99 ? (
          <text
            x={x(100) + 4}
            y={y(now) + 3}
            fontSize="9"
            fontWeight="700"
            className="fill-[var(--color-black)]"
          >
            +{(now * 100).toFixed(1)}
          </text>
        ) : null}
      </svg>
    </div>
  );
}

/* The best model depends on the split: bars for every model, re-sorted as
   the split construction changes. Clicking a construction holds it. */
const SPLIT_STEP = 2.6;
const ROW = 22;
export function SplitFigure() {
  const constructions = data.constructions;
  const { ref, t } = useLoop(constructions.length * SPLIT_STEP, 2 * SPLIT_STEP);
  const [held, setHeld] = useState<number | null>(null);
  const current = held ?? Math.floor(t / SPLIT_STEP) % constructions.length;

  return (
    <div ref={ref}>
      <div className="mb-[16px] flex flex-wrap justify-center gap-[6px]">
        {constructions.map((c, i) => (
          <button
            key={c}
            type="button"
            onClick={() => setHeld(held === i ? null : i)}
            className={`cursor-pointer rounded-[3px] border-0 px-[9px] py-[3px] text-[11.5px] leading-[16px] transition-colors ${
              i === current
                ? "bg-[color-mix(in_srgb,var(--arva-accent)_22%,transparent)] text-black"
                : "text-muted bg-transparent hover:text-black"
            }`}
          >
            {CONSTRUCTION_NAMES[c] ?? c}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-x-[24px] gap-y-[20px] sm:grid-cols-4">
        {Object.entries(data.split).map(([title, models]) => {
          const scores = Object.entries(models as Record<string, number[]>).map(
            ([name, values]) => ({ name, value: values[current] ?? 0 }),
          );
          const ranked = [...scores].sort((a, b) => b.value - a.value);
          const best = ranked.find((s) => s.name !== "Raw input")?.name;
          const top = Math.max(
            ...Object.values(models as Record<string, number[]>).flat(),
          );
          return (
            <div key={title}>
              <p className="m-0 mb-[8px] text-[12px] leading-[16px] text-black">
                {title}
              </p>
              <div className="relative" style={{ height: scores.length * ROW }}>
                {scores.map(({ name, value }) => {
                  const rank = ranked.findIndex((s) => s.name === name);
                  return (
                    <div
                      key={name}
                      className="absolute inset-x-0 grid grid-cols-[62px_minmax(0,1fr)] items-center gap-x-[6px]"
                      style={{
                        top: 0,
                        height: ROW,
                        transform: `translateY(${rank * ROW}px)`,
                        transition: "transform 600ms cubic-bezier(.2,.8,.2,1)",
                      }}
                    >
                      <span
                        className={`truncate text-right text-[10px] leading-[12px] ${
                          name === best ? "font-bold text-black" : "text-muted"
                        }`}
                      >
                        {name}
                      </span>
                      <span className="flex items-center gap-x-[4px]">
                        <span
                          className="block h-[13px] rounded-[1.5px]"
                          style={{
                            width: `${(value / top) * 78}%`,
                            background:
                              name === "Raw input"
                                ? "repeating-linear-gradient(135deg, var(--arva-raw) 0 2px, transparent 2px 5px)"
                                : MODEL_COLOR[name],
                            outline:
                              name === "Raw input"
                                ? "1px solid var(--arva-raw)"
                                : undefined,
                            transition: "width 600ms cubic-bezier(.2,.8,.2,1)",
                          }}
                        />
                        <span
                          className={`text-[10px] tabular-nums ${
                            name === best
                              ? "font-bold text-[var(--arva-accent)]"
                              : "text-muted"
                          }`}
                        >
                          {fmt(value)}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* Averages hide regional failures: each held-out region's source-only
   score appears, then an arrow runs to the score with its own labels. The
   worst region in each benchmark turns red. */
const REGIONS_LENGTH = 7;
export function RegionsFigure() {
  const { ref, t } = useLoop(REGIONS_LENGTH, 5);
  const dots = smooth(t / 0.8);
  const arrows = smooth((t - 1.2) / 1.6);
  const worst = smooth((t - 3.2) / 0.5);
  const RW = 200;
  const RH = 22;
  const LEFT = 52;

  return (
    <div ref={ref}>
      <div className="grid grid-cols-1 gap-x-[24px] gap-y-[18px] sm:grid-cols-3">
        {Object.entries(data.regions).map(([title, panel]) => {
          const [lo = 0, hi = 1] = panel.xlim;
          const x = (v: number) =>
            LEFT + ((v - lo) / (hi - lo)) * (RW - LEFT - 10);
          const average =
            panel.source.reduce((a, b) => a + b, 0) / panel.source.length;
          const lowest = panel.source.indexOf(Math.min(...panel.source));
          const height = panel.names.length * RH + 34;
          return (
            <div key={title}>
              <PanelTitle>{title}</PanelTitle>
              <svg
                viewBox={`0 0 ${RW} ${height}`}
                className="block h-auto w-full"
              >
                <line
                  x1={x(average)}
                  x2={x(average)}
                  y1={4}
                  y2={panel.names.length * RH + 6}
                  stroke="var(--color-muted)"
                  strokeDasharray="3 3"
                />
                <text
                  x={x(average) + 3}
                  y={panel.names.length * RH + 14}
                  fontSize="8"
                  className="fill-[var(--color-muted)]"
                >
                  average {fmt(average)}
                </text>
                {[lo, (lo + hi) / 2, hi].map((v) => (
                  <text
                    key={v}
                    x={x(v)}
                    y={height - 4}
                    fontSize="8"
                    textAnchor="middle"
                    className="fill-[var(--color-muted)]"
                  >
                    {v.toFixed(2)}
                  </text>
                ))}
                {panel.names.map((name, i) => {
                  const cy = i * RH + 16;
                  const source = panel.source[i] ?? 0;
                  const local = panel.local[i] ?? 0;
                  const end = source + (local - source) * arrows;
                  const isWorst = i === lowest;
                  return (
                    <g key={name}>
                      <text
                        x={LEFT - 8}
                        y={cy + 3}
                        fontSize="8.5"
                        textAnchor="end"
                        fontWeight={isWorst && worst > 0.5 ? 700 : 400}
                        style={{
                          fill:
                            isWorst && worst > 0.5
                              ? "var(--arva-target)"
                              : "var(--color-ink)",
                        }}
                      >
                        {name}
                      </text>
                      {arrows > 0 ? (
                        <line
                          x1={x(source)}
                          x2={x(end)}
                          y1={cy}
                          y2={cy}
                          stroke="var(--arva-accent)"
                          strokeWidth="1.6"
                        />
                      ) : null}
                      {arrows > 0.98 ? (
                        <rect
                          x={x(local) - 3.5}
                          y={cy - 3.5}
                          width="7"
                          height="7"
                          fill="var(--arva-source)"
                        />
                      ) : null}
                      <circle
                        cx={x(source)}
                        cy={cy}
                        r={3.4 * dots}
                        fill="var(--arva-target)"
                      />
                    </g>
                  );
                })}
              </svg>
            </div>
          );
        })}
      </div>
      <Legend
        items={[
          ["var(--arva-target)", "source-only"],
          ["var(--arva-source)", "trained on the region's own labels"],
        ]}
      />
    </div>
  );
}
