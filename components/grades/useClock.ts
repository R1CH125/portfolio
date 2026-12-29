import { useCallback, useEffect, useRef, useState } from "react";

const wantsStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A clock in milliseconds that runs only while `ref` is on screen. It is null when nothing is moving, which is also
 * what the server renders. If the page loads with the stage out of view, it waits at zero and plays on arrival.
 */
export function useClock(length: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [clock, setClock] = useState<number | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    let first = true;
    const watcher = new IntersectionObserver(([entry]) => {
      if (first && !entry.isIntersecting && !wantsStill()) setClock(0);
      first = false;
      setVisible(entry.isIntersecting);
    }, { threshold: 0.35 });
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, []);

  const running = clock !== null && visible;
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      // A long frame, such as a return from another tab, should not skip the show.
      const passed = Math.min(50, Math.max(0, now - last));
      last = now;
      setClock((time) => (time === null || time + passed >= length ? null : time + passed));
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [running, length]);

  const play = useCallback((from = 0) => setClock(wantsStill() ? null : from), []);
  const settle = useCallback(() => setClock(null), []);
  return { ref, clock, play, settle };
}
