"use client";

import { useEffect, useRef, useState } from "react";

/* Lowercase letters close to the name's own widths, so the line keeps its
   shape while it changes. */
const GLYPHS = "abcdeghknopqrsuvxyz";
/* Only a few letters change at once: a short wave runs left to right and
   every letter behind it is already back to normal. */
const WAVE = 3;
const STEP_MS = 95;

function randomGlyph() {
  return GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? "x";
}

/* On hover, a small wave of changing letters passes through the text from
   left to right. The real text stays in place (invisible) so the line never
   moves, and the changing copy is clipped to the same box (clip-path, which keeps
   the baseline where it is; overflow: hidden would move it). Skipped for
   people who ask for reduced motion. */
export default function ScrambleText({ text }: { text: string }) {
  const [shown, setShown] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearInterval(timer.current);
    },
    [],
  );

  function run() {
    if (timer.current !== null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let head = 0;
    timer.current = window.setInterval(() => {
      head += 1;
      if (head > text.length + WAVE) {
        if (timer.current !== null) window.clearInterval(timer.current);
        timer.current = null;
        setShown(null);
        return;
      }
      setShown(
        [...text]
          .map((char, i) =>
            char !== " " && i < head && i >= head - WAVE ? randomGlyph() : char,
          )
          .join(""),
      );
    }, STEP_MS);
  }

  return (
    <span
      className="relative inline-block [clip-path:inset(0)]"
      onMouseEnter={run}
      onFocus={run}
    >
      <span className={shown === null ? undefined : "invisible"}>{text}</span>
      {shown === null ? null : (
        <span
          aria-hidden="true"
          className="absolute top-0 left-0 whitespace-nowrap"
        >
          {shown}
        </span>
      )}
    </span>
  );
}
