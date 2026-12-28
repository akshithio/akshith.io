"use client";

import { ruleScore } from "@/components/pages/research/articles/ruleScore";
import { useLoop } from "@/components/pages/research/articles/useLoop";
import { useState } from "react";

const GOOD = "var(--arva-source)";
const BAD = "var(--arva-target)";
const BLUE = "var(--color-link)";
const GRID = "var(--arva-grid)";

function signed(v: number, digits = 2) {
  return `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(digits)}`;
}

/* The path of one batch. A dot walks the stages, and the store of domain
   scores lights up when it is read and when it is written. */
const stages = [
  { name: "Load", detail: "URL stream plus curated news links" },
  { name: "First pass", detail: "score with each domain's stored reputation" },
  { name: "Average", detail: "mean score per domain in this batch" },
  { name: "Second pass", detail: "score again with the new domain values" },
  { name: "Ranked list", detail: "sorted seeds for the crawler" },
];
const STAGE_STEP = 1.6;
export function PipelineFigure() {
  const { ref, t } = useLoop(stages.length * STAGE_STEP, 0);
  const step = Math.floor(t / STAGE_STEP);
  const store =
    step === 1 ? "read" : step === 2 ? "updated" : step === 3 ? "read" : "";
  return (
    <div ref={ref}>
      <ol className="m-0 grid list-none grid-cols-1 gap-[8px] p-0 sm:grid-cols-5">
        {stages.map((stage, i) => (
          <li
            key={stage.name}
            className="rounded-[3px] border px-[11px] py-[9px] transition-colors duration-300"
            style={{ borderColor: i === step ? BLUE : GRID }}
          >
            <p className="m-0 text-[13px] leading-[18px] text-black">
              {stage.name}
            </p>
            <p className="text-muted m-0 mt-[3px] text-[12px] leading-[16px]">
              {stage.detail}
            </p>
          </li>
        ))}
      </ol>
      <div
        className="mt-[8px] flex justify-between rounded-[3px] border px-[11px] py-[9px] text-[13px] leading-[18px] transition-colors duration-300 sm:mx-[20.4%]"
        style={{ borderColor: store ? BLUE : GRID }}
      >
        <span className="text-black">Domain store</span>
        <span className="text-muted">{store}</span>
      </div>
    </div>
  );
}

/* Type a URL and see which rules fire. */
const examples = [
  {
    name: "News story",
    url: "https://example.org/2025/06/18/river-flood-warning-extended",
  },
  {
    name: "Phishing",
    url: "https://win-big-prize-now.example.net/account/verify?id=88213",
  },
  { name: "Random domain", url: "https://x7k2q9fz4vb1.example.com/p/a91f" },
];
export function RuleFigure() {
  const [url, setUrl] = useState(examples[0]!.url);
  const { signals, total } = ruleScore(url);
  return (
    <div>
      <div className="mb-[10px] flex flex-wrap gap-[6px]">
        {examples.map((example) => (
          <button
            key={example.name}
            type="button"
            onClick={() => setUrl(example.url)}
            aria-pressed={url === example.url}
            className={`cursor-pointer rounded-[3px] border px-[9px] py-[3px] text-[12px] leading-[18px] ${
              url === example.url
                ? "border-black bg-black text-white"
                : "bg-transparent text-black"
            }`}
            style={url === example.url ? undefined : { borderColor: GRID }}
          >
            {example.name}
          </button>
        ))}
      </div>
      <input
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        aria-label="URL to score"
        spellCheck={false}
        autoCapitalize="none"
        className="block w-full rounded-[3px] border bg-transparent px-[11px] py-[8px] font-mono text-[12px] leading-[18px] text-black"
        style={{ borderColor: GRID }}
      />
      <div className="mt-[14px] min-h-[132px]">
        {signals.map((signal) => (
          <div
            key={signal.label}
            className="grid grid-cols-[150px_1fr_44px] items-center gap-x-[10px] py-[3px] text-[12px] leading-[18px]"
          >
            <span className="text-black">{signal.label}</span>
            <span className="relative block h-[10px]">
              <span
                className="absolute inset-y-[-4px] left-1/2 w-px"
                style={{ background: GRID }}
              />
              <span
                className="absolute inset-y-0 transition-[width] duration-300"
                style={{
                  background: signal.points < 0 ? BAD : GOOD,
                  width: `${Math.min(Math.abs(signal.points) / 3, 1) * 50}%`,
                  [signal.points < 0 ? "right" : "left"]: "50%",
                }}
              />
            </span>
            <span className="text-muted text-right tabular-nums">
              {signed(signal.points)}
            </span>
          </div>
        ))}
        <div
          className="mt-[6px] flex justify-between border-t pt-[7px] text-[13px] leading-[18px] text-black"
          style={{ borderColor: GRID }}
        >
          <span>Rule score</span>
          <span className="tabular-nums">{signed(total)}</span>
        </div>
      </div>
    </div>
  );
}

/* The paper's results table as bars, growing when they come on screen. */
const results = [
  {
    title: "Score lift of curated news links",
    rows: [
      { name: "Rule score", value: -59.77, label: "−59.77%" },
      { name: "Our system", value: 254.75, label: "+254.75%" },
    ],
  },
  {
    title: "URLs flagged as spam",
    rows: [
      { name: "Rule score", value: 2_237_397, label: "2,237,397" },
      { name: "Our system", value: 529_059, label: "529,059" },
    ],
  },
  {
    title: "Spread of scores (standard deviation)",
    rows: [
      { name: "Rule score", value: 0.2371, label: "0.24" },
      { name: "Our system", value: 0.6578, label: "0.66" },
    ],
  },
];
export function ResultsFigure() {
  /* Long enough that the bars grow once and stay. */
  const { ref, t } = useLoop(100_000, 10);
  const x = Math.min(t / 1.2, 1);
  const grow = x * x * (3 - 2 * x);
  return (
    <div ref={ref} className="grid grid-cols-1 gap-[24px] sm:grid-cols-3">
      {results.map(({ title, rows }) => {
        const low = Math.min(0, ...rows.map((r) => r.value));
        const high = Math.max(...rows.map((r) => r.value));
        const zero = (-low / (high - low)) * 100;
        return (
          <div key={title}>
            <p className="m-0 mb-[10px] text-[13px] leading-[18px] text-black">
              {title}
            </p>
            {rows.map(({ name, value, label }, i) => {
              const width = (Math.abs(value) / (high - low)) * 100 * grow;
              return (
                <div key={name} className="mb-[10px]">
                  <div className="mb-[3px] flex justify-between text-[12px] leading-[16px]">
                    <span className="text-muted">{name}</span>
                    <span className="text-black tabular-nums">{label}</span>
                  </div>
                  <div className="relative h-[12px]">
                    <span
                      className="absolute inset-y-0"
                      style={{
                        background: i === 0 ? "var(--arva-raw)" : BLUE,
                        width: `${width}%`,
                        left: `${value < 0 ? zero - width : zero}%`,
                      }}
                    />
                    <span
                      className="absolute inset-y-[-3px] w-px bg-black"
                      style={{ left: `${zero}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
