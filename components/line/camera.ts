import { at, ORIGIN } from "@/lib/iso";
import { BELT, LANE, START, VIEW } from "./scene";
import { ease, mix } from "./loop";

const ZOOM = 1.22;

/**
 * On narrow screens, swiping sideways travels up the belt: the scroller moves a few empty pixels and the scene
 * slides diagonally to match. While a crate runs, the camera moves closer and follows it.
 */
export function createCamera(scroller: HTMLElement, stage: HTMLElement) {
  /** line.css decides when the line is wider than the window, by making it scroll. */
  let narrow = false;
  let width = 0, height = 0, scale = 1, left = 0, top = 0, furthest = 0;
  let travelled = 0, close = 0, chasing = false, target = START, seen = START;

  function measure() {
    narrow = getComputedStyle(scroller).overflowX !== "visible";
    const view = stage.parentElement ?? stage;
    width = view.clientWidth; height = view.clientHeight;
    scale = stage.offsetWidth / VIEW.width; left = stage.offsetLeft; top = stage.offsetTop;
    furthest = scroller.scrollWidth - scroller.clientWidth;
    travelled = scroller.scrollLeft;
    draw();
  }
  function draw() {
    if (!narrow) { stage.style.transform = ""; return; }
    const k = ease.inOut(close), zoom = mix(1, ZOOM, k), crate = at(seen, LANE, BELT + 24);
    const x = width * 0.4 - left - (ORIGIN.x + crate.x) * scale * zoom;
    const y = height * 0.72 - top - (ORIGIN.y + crate.y) * scale * zoom;
    stage.style.transform = `translate(${mix(-travelled, x, k).toFixed(1)}px, ${mix(travelled / 2, y, k).toFixed(1)}px) scale(${zoom.toFixed(4)})`;
  }
  const spot = (u: number) => Math.max(0, Math.min(furthest, (u - START - 40) * scale));
  return {
    measure,
    /** Moves with the crate until rest() is called. */
    chase(u: number) { target = u; if (!chasing) { chasing = true; seen = u; } },
    rest(u: number) {
      if (chasing && narrow) { scroller.scrollLeft = spot(u); travelled = scroller.scrollLeft; }
      chasing = false;
    },
    /** Back to the start of the belt, where the next crate waits. */
    home() {
      chasing = false;
      if (scroller.scrollLeft) scroller.scrollLeft = 0;
      travelled = 0;
      if (!close) draw();
    },
    /** Brings one station into view. */
    show(u: number) { if (narrow) scroller.scrollLeft = spot(u); },
    scrolled() { travelled = scroller.scrollLeft; if (!close) draw(); },
    update(dt: number, instant: boolean) {
      if (!narrow) { close = 0; return false; }
      const goal = chasing && !instant ? 1 : 0;
      if (close === goal && (!goal || Math.abs(target - seen) < 0.3)) return false;
      close = instant ? 0 : goal > close ? Math.min(1, close + dt / 0.5) : Math.max(0, close - dt / 0.6);
      seen += (target - seen) * (1 - Math.exp(-8 * dt));
      draw();
      return true;
    },
  };
}
