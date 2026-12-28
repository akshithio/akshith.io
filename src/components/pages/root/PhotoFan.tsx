"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type FanPhoto = {
  src: string;
  alt: string;
  /* Size on screen, image only, without the border. */
  width: number;
  height: number;
  /* Where it lands relative to the middle of the spread. */
  x: number;
  y: number;
  rotate: number;
};

/* White border around each photo. */
const BORDER = 7;
/* Gap between the bottom of the word and the top of the middle photo. */
const DROP = 14;

/* A thick, uneven wash of Purdue gold under the lower half of a word, with
   rough edges like paint soaking into paper. */
function Wash({ id }: { id: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 10"
      preserveAspectRatio="none"
      className="pointer-events-none absolute right-[-3px] bottom-[-1.5px] left-[-3px] -z-10 h-[7px] w-[calc(100%+6px)] overflow-visible"
    >
      <filter id={id} x="-5%" y="-50%" width="110%" height="200%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.08 0.9"
          numOctaves="2"
          seed="4"
        />
        <feDisplacementMap in="SourceGraphic" scale="3" />
        <feGaussianBlur stdDeviation="0.35" />
      </filter>
      <path
        d="M1 6.2C14 4.6 30 5.4 47 4.9S82 4.2 99 5.6L98.6 9.1C80 8.2 63 8.9 46 9.2S16 8.6 1.4 9.4Z"
        fill="#cfb991"
        fillOpacity="0.75"
        filter={`url(#${id})`}
      />
    </svg>
  );
}

/* A word with a watercolor underline that, on hover, dims the page and
   deals its photos out beneath it like a hand of cards. */
export default function PhotoFan({
  children,
  photos,
}: {
  children: string;
  photos: FanPhoto[];
}) {
  const word = useRef<HTMLSpanElement>(null);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState({ x: 0, y: 0, scale: 1 });
  /* Where the word is and how it is set, for the copy drawn above the
     dimmed page (the page text itself sits under the dim). */
  const [copy, setCopy] = useState<React.CSSProperties>({});
  const filter = `wash-${useId().replace(/:/g, "")}`;

  useEffect(() => setMounted(true), []);

  /* Leaving the word or the photos closes the fan after a short pause, so
     the pointer can cross the gap between them and stay on the photos. */
  const closing = useRef<number | null>(null);
  function stay() {
    if (closing.current !== null) window.clearTimeout(closing.current);
    closing.current = null;
  }
  function leave() {
    stay();
    closing.current = window.setTimeout(() => setOpen(false), 160);
  }
  useEffect(() => stay, []);

  function show() {
    stay();
    if (open) return;
    const rect = word.current?.getBoundingClientRect();
    if (!rect) return;
    /* Half the width of the whole spread, to keep it on screen. */
    const spread =
      Math.max(...photos.map((p) => Math.abs(p.x) + p.width / 2)) + BORDER + 16;
    const middle = rect.left + rect.width / 2;
    /* On a phone the spread is shrunk to fit the screen. */
    const scale = Math.min(1, window.innerWidth / (2 * spread));
    const half = spread * scale;
    setAnchor({
      scale,
      x: Math.min(Math.max(middle, half), window.innerWidth - half),
      y: rect.bottom + DROP,
    });
    const style = getComputedStyle(word.current as Element);
    setCopy({
      left: rect.left,
      top: rect.top,
      font: style.font,
      color: style.color,
      letterSpacing: style.letterSpacing,
    });
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <>
      <span
        ref={word}
        tabIndex={0}
        className="relative z-0 inline-block outline-none"
        onPointerEnter={show}
        onPointerLeave={leave}
        onFocus={show}
        onBlur={() => setOpen(false)}
      >
        <Wash id={filter} />
        {children}
      </span>

      {mounted
        ? createPortal(
            <div aria-hidden="true" className="pointer-events-none">
              <div
                className={`fixed inset-0 z-50 bg-[rgba(0,0,0,0.4)] transition-opacity duration-300 ${
                  open ? "opacity-100" : "opacity-0"
                }`}
              />
              <span
                className={`fixed z-[51] inline-block transition-opacity duration-300 ${
                  open ? "opacity-100" : "opacity-0"
                }`}
                style={copy}
              >
                <Wash id={`${filter}-copy`} />
                {children}
              </span>
              {photos.map((photo, i) => (
                <div
                  key={photo.src}
                  onPointerEnter={stay}
                  onPointerLeave={leave}
                  className="fixed z-[52] rounded-[3px] shadow-[0_10px_28px_rgba(0,0,0,0.28),0_1px_3px_rgba(0,0,0,0.2)]"
                  style={{
                    left: anchor.x,
                    top: anchor.y,
                    padding: BORDER,
                    /* White in both themes, like a printed photo. */
                    backgroundColor: "#fff",
                    opacity: open ? 1 : 0,
                    pointerEvents: open ? "auto" : "none",
                    transform: open
                      ? `translate(-50%, 0) translate(${photo.x * anchor.scale}px, ${photo.y * anchor.scale}px) rotate(${photo.rotate}deg) scale(${anchor.scale})`
                      : "translate(-50%, 0) translate(0, -24px) rotate(0deg) scale(0.55)",
                    transformOrigin: "50% 0",
                    transition: open
                      ? `transform 520ms cubic-bezier(0.2, 0.9, 0.25, 1.08) ${i * 70}ms, opacity 200ms ease-out ${i * 70}ms`
                      : "transform 220ms ease-in, opacity 180ms ease-in",
                    zIndex: i === 1 ? 53 : 52,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    loading="eager"
                    className="block rounded-[1px] object-cover"
                    style={{ width: photo.width, height: photo.height }}
                  />
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
