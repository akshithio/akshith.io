import { useEffect, useRef, useState } from "react";

/* Seconds into the loop while the figure is on screen. `rest` is the time
   shown, without motion, to people who ask for reduced motion. */
export function useLoop(length: number, rest: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(rest);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let start = 0;
    let visible = false;
    function tick(now: number) {
      if (!start) start = now;
      setT(((now - start) / 1000) % length);
      if (visible) frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = Boolean(entry?.isIntersecting);
      if (visible && !was) {
        start = 0;
        frame = requestAnimationFrame(tick);
      }
      if (!visible) cancelAnimationFrame(frame);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [length]);

  return { ref, t };
}
