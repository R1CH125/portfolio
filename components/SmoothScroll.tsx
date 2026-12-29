"use client";
import { useEffect } from "react";

/**
 * Lets the page glide after the mouse wheel. Touch, the keyboard and links keep the browser's own scrolling,
 * and people who ask for less motion get none of this. Frames run only while the page is moving.
 */
export function SmoothScroll() {
  useEffect(() => {
    const wanted = matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)");
    let stop = () => {}, turn = 0;

    async function start() {
      const mine = ++turn;
      stop();
      stop = () => {};
      if (!wanted.matches) return;
      const { default: Lenis } = await import("lenis");
      if (mine !== turn) return;

      const lenis = new Lenis({ lerp: 0.11, allowNestedScroll: true });
      const listening = new AbortController(), options = { capture: true, signal: listening.signal };
      let frame = 0;
      const tick = (now: number) => {
        lenis.raf(now);
        frame = lenis.isScrolling === "smooth" ? requestAnimationFrame(tick) : 0;
      };
      lenis.on("virtual-scroll", () => {
        if (frame) return;
        lenis.raf(Number(document.timeline.currentTime)); // so the first frame does not count the time spent still
        frame = requestAnimationFrame(tick);
      });
      // A click or a key may scroll the page itself, and a glide still running would pull it back.
      const settle = () => { if (lenis.isScrolling === "smooth") lenis.reset(); };
      addEventListener("click", settle, options);
      addEventListener("keydown", settle, options);
      addEventListener("popstate", settle, options);
      stop = () => { listening.abort(); cancelAnimationFrame(frame); lenis.destroy(); };
    }

    void start();
    wanted.addEventListener("change", start);
    return () => { turn++; wanted.removeEventListener("change", start); stop(); };
  }, []);
  return null;
}
