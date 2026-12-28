"use client";

import { useEffect, useRef } from "react";

export type Frame = {
  // Where the eyes look, in a unit disk
  glance: { x: number; y: number };
  // How fast the pupils chase the glance: quick darts, slow drifts
  rate: number;
  // 0 open, 1 closed
  blink: number;
  dt: number;
};

const BLINK_MS = 180;

function random(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function pointAt(angle: number, r: number) {
  return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
}

/* The eyes keep to themselves and stay calm: they move once every 7.5 to 12.5
   seconds, mostly shifting to a new spot and holding it, once in a while
   rolling slowly around or looking side to side, and they blink on their own
   much slower 25 to 45 second timer, every so often twice. One animation loop per
   component calls onFrame every frame. */
export function useEyeMotion(onFrame: (frame: Frame) => void) {
  const frameRef = useRef(onFrame);
  frameRef.current = onFrame;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let last = 0;

    let glance = { x: 0, y: 0 };
    let rate = 10;
    let mode: "hold" | "roll" | "shifty" = "hold";
    let modeStart = 0;
    // Start in the resting pose and hold it before the first move
    let modeEnd = performance.now() + random(5000, 12500);
    let rollFrom = 0;
    let rollDir = 1;
    let shiftyY = 0;

    let blinkStart = -Infinity;
    let secondBlink = -Infinity;
    let nextBlink = performance.now() + random(10000, 30000);

    const nextMode = (now: number) => {
      const roll = Math.random();
      modeStart = now;
      if (roll < 0.05) {
        mode = "roll";
        rollFrom = random(0, Math.PI * 2);
        rollDir = Math.random() < 0.5 ? 1 : -1;
        modeEnd = now + random(1300, 1900);
        rate = 9;
      } else if (roll < 0.1) {
        mode = "shifty";
        shiftyY = random(-0.15, 0.25);
        modeEnd = now + random(1400, 2000);
        rate = 16;
      } else {
        mode = "hold";
        // Straight ahead now and then, otherwise somewhere new
        glance =
          Math.random() < 0.25
            ? { x: 0, y: 0 }
            : pointAt(random(0, Math.PI * 2), random(0.3, 0.75));
        modeEnd = now + random(7500, 12500);
        rate = Math.random() < 0.5 ? 10 : 3;
      }
    };

    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;

      if (now > modeEnd) nextMode(now);
      const t = (now - modeStart) / (modeEnd - modeStart);
      if (mode === "roll") {
        glance = pointAt(rollFrom + rollDir * t * Math.PI * 2, 0.9);
      } else if (mode === "shifty") {
        // Left, right, left again, then back to the middle
        const step = Math.min(3, Math.floor(t * 4));
        const x = [-0.95, 0.95, -0.95, 0][step] ?? 0;
        glance = { x, y: shiftyY };
      }

      if (now > nextBlink) {
        blinkStart = now;
        secondBlink = Math.random() < 0.15 ? now + BLINK_MS + 90 : -Infinity;
        nextBlink = now + random(25000, 45000);
      }
      if (now > secondBlink && secondBlink > blinkStart) {
        blinkStart = secondBlink;
        secondBlink = -Infinity;
      }
      const p = (now - blinkStart) / BLINK_MS;
      const blink = p >= 0 && p <= 1 ? 1 - Math.abs(p * 2 - 1) : 0;

      frameRef.current({ glance, rate, blink, dt });
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (raf || motion.matches || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onMotion = () => (motion.matches ? stop() : start());

    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotion);
    start();

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
    };
  }, []);
}

// Frame rate independent easing toward a target.
export function ease(from: number, to: number, rate: number, dt: number) {
  return from + (to - from) * (1 - Math.exp(-rate * dt));
}
