export type Ease = (t: number) => number;
export const ease = {
  line: (t) => t,
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) ** 3,
  inOut: (t) => t * t * (3 - 2 * t),
} satisfies Record<string, Ease>;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Tween = { ms: number; age: number; step: (t: number) => void; how: Ease; done: () => void };

/**
 * One animation loop for the whole scene. `update` moves whatever else is in motion and says whether it still is.
 * No frames run once that is false and every tween has ended.
 */
export function createLoop(update: (dt: number) => boolean, instant: () => boolean) {
  let tweens: Tween[] = [], frame = 0, last = 0, skipping = false;

  function tick(now: number) {
    // A slow frame plays slowly instead of jumping.
    const ms = Math.min(48, now - last);
    last = now;
    for (const tween of [...tweens]) {
      tween.age += ms;
      const t = Math.min(1, tween.age / tween.ms);
      tween.step(tween.how(t));
      if (t === 1) finish(tween);
    }
    const moving = update(ms / 1000);
    frame = moving || tweens.length ? requestAnimationFrame(tick) : 0;
  }
  function finish(tween: Tween) {
    tweens = tweens.filter((other) => other !== tween);
    tween.done();
  }
  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  return {
    wake,
    tween(ms: number, step: (t: number) => void, how: Ease = ease.inOut) {
      return new Promise<void>((done) => {
        if (!skipping && !instant()) tweens.push({ ms, age: 0, step, how, done });
        else { step(1); done(); }
        wake();
      });
    },
    /** Ends every tween now, and any that follow, until clear(). */
    skip() {
      skipping = true;
      for (const tween of [...tweens]) { tween.step(1); finish(tween); }
    },
    /** Drops every tween where it stands. Whatever awaited one never continues. */
    clear() { tweens = []; skipping = false; },
    stop() { tweens = []; cancelAnimationFrame(frame); frame = 0; },
  };
}
