import type { Problem } from "@/lib/line/checks";
import { at, PAINT, type Paint } from "@/lib/iso";
import { STATIONS, STATION_IDS, type Motion, type StationId } from "@/lib/stations";
import { createCamera } from "./camera";
import { createLoop, ease, mix } from "./loop";
import { BELT, END, FIRST, LANE, PITCH, RETURN, RETURN_LANE, ROLLER_GAP, START, VIEW, crateMarkup, labelAt, labelName, place, slotU, translate } from "./scene";

export type Lineup = { id: StationId; out: boolean }[];
export type Outcome =
  | { kind: "caught"; id: StationId; problem: Problem; passed: number }
  | { kind: "shipped"; harm: string[]; after: StationId[] };
export type Run = {
  judge: (id: StationId) => Problem | null;
  harm: () => string[];
  onArrive: (id: StationId) => void;
};
type Handlers = {
  onPick: (id: StationId) => void;
  onArrange: (order: StationId[]) => void;
  onRemove: (id: StationId) => void;
};
export type Machine = ReturnType<typeof createMachine>;

type Part = {
  id: StationId;
  back: SVGGElement; over: SVGGElement; shade: SVGGElement; hole: SVGGElement; label: SVGGElement;
  gauge: SVGGElement | null; taps: SVGGElement[];
  u: number; v: number; z: number; vu: number; vz: number;
  /** Where the pointer holds it, or null when it belongs in its slot. */
  held: number | null;
  out: boolean; motion: Motion;
};

const OFF_BELT = -80;
/** How high a found fault is held above the crate. */
const HELD = 62;
const clamp = (low: number, high: number, n: number) => Math.max(low, Math.min(high, n));

/** Writing an attribute costs a repaint even when nothing changed. */
const set = (el: Element, name: string, value: string) => { if (el.getAttribute(name) !== value) el.setAttribute(name, value); };

/** Brings the drawn factory to life. It owns the elements inside `svg`; React owns everything around them. */
export function createMachine(svg: SVGSVGElement, scroller: HTMLElement, stage: HTMLElement, handlers: Handlers) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const listening = new AbortController(), { signal } = listening;
  const find = (selector: string, from: Element = svg) => {
    const found = from.querySelector<SVGGElement>(selector);
    if (!found) throw new Error(`The scene has no ${selector}`);
    return found;
  };
  const part = (name: string) => find(`[data-part="${name}"]`);
  const bodies = part("bodies"), heads = part("heads"), lane = part("lane"), returning = part("returning"), labels = part("labels");
  const rollers = part("rollers"), crateEl = part("crate"), crateShade = part("crate-shade");
  const flag = find(".flag");
  const cases = [...svg.querySelectorAll(".case")];
  const camera = createCamera(scroller, stage);

  let order: StationId[] = [...STATION_IDS], running = false, dragged = false;
  let settle: ((outcome: Outcome | null) => void) | null = null;

  const makePart = (id: StationId): Part => {
    const back = find(`[data-back="${id}"]`), over = find(`[data-over="${id}"]`);
    return {
      id, back, over, shade: find(`[data-shade="${id}"]`), hole: find(`[data-hole="${id}"]`), label: find(`[data-label="${id}"]`),
      gauge: back.querySelector(".gauge-back"), taps: [...over.querySelectorAll<SVGGElement>(".tap")],
      u: slotU(STATION_IDS.indexOf(id)), v: 0, z: 0, vu: 0, vz: 0, held: null, out: false, motion: {},
    };
  };
  const parts = Object.fromEntries(STATION_IDS.map((id) => [id, makePart(id)])) as Record<StationId, Part>;
  const all = Object.values(parts);

  /* The crate */
  const crate = { u: START, v: LANE, z: BELT, squash: 0, spin: 0, fault: { on: false, lift: 0, size: 1 } };
  let faultEl = find('[data-part="fault"]', crateEl), foundEl = find('[data-part="found"]', crateEl), badMark = find('[data-mark="bad"]', crateEl), stamps = [...crateEl.querySelectorAll("[data-stamp]")];

  function dressCrate(color: Paint) {
    crateEl.innerHTML = crateMarkup(color);
    faultEl = find('[data-part="fault"]', crateEl);
    foundEl = find('[data-part="found"]', crateEl);
    badMark = find('[data-mark="bad"]', crateEl);
    stamps = [...crateEl.querySelectorAll("[data-stamp]")];
  }
  function stamp(index: number, paint: Paint) {
    stamps[index]?.setAttribute("fill", paint === "chalk" ? PAINT.steel[1] : PAINT[paint][1]);
    stamps[index]?.removeAttribute("visibility");
  }
  function drawCrate() {
    const { u, v, z, squash, spin, fault } = crate, p = at(u, v, z), gone = z > 1000;
    set(crateEl, "transform", `${translate(p.x, p.y)} rotate(${spin.toFixed(2)}) translate(0 12) scale(${(1 + squash * 0.5).toFixed(3)} ${(1 - squash).toFixed(3)}) translate(0 -12)`);
    set(crateEl, "visibility", gone ? "hidden" : "visible");
    set(crateShade, "transform", place(u, v, v > 66 ? RETURN : BELT));
    set(crateShade, "visibility", z > 240 ? "hidden" : "visible");
    // Everything in the fault scales around its middle, just above the lid.
    set(faultEl, "transform", `translate(0 ${(-54 - fault.lift).toFixed(1)}) scale(${fault.size.toFixed(3)}) translate(0 54)`);
    set(faultEl, "display", fault.on && !gone ? "inline" : "none");
    set(foundEl, "visibility", fault.size > 1.01 ? "inherit" : "hidden");
  }

  /* The stations */
  function drawStation(p: Part) {
    const { u, v, z, motion: m } = p;
    set(p.back, "transform", place(u, v, z));
    set(p.over, "transform", place(u + (m.u ?? 0), v + (m.v ?? 0), z + (m.z ?? 0)));
    if (p.gauge) set(p.gauge, "transform", place(0, 0, m.z ?? 0));
    set(p.shade, "transform", place(u + z * 0.4, v, 0));
    set(p.label, "transform", labelAt(u));
  }
  /** Far stations first, so near ones cover them. Labels follow the line, for the keyboard. */
  function stack() {
    const far = [...order].reverse();
    if (far.some((id, i) => bodies.children[i] !== parts[id].back)) {
      svg.classList.add("is-built"); // elements that move in the page would drop in again
      for (const id of far) { bodies.append(parts[id].back); heads.append(parts[id].over); }
    }
    order.forEach((id, slot) => {
      const { label, hole, back, over, shade, out } = parts[id];
      if (labels.children[slot] !== label) labels.insertBefore(label, labels.children[slot] ?? null);
      label.setAttribute("aria-label", labelName(id, slot, out));
      label.classList.toggle("is-out", out);
      set(hole, "transform", place(slotU(slot), 0, 0));
      set(hole, "visibility", out ? "visible" : "hidden");
      for (const el of [back, over, shade]) set(el, "visibility", out ? "hidden" : "visible");
    });
  }
  /** Springs settle a station into its slot. */
  function spring(p: Part, dt: number) {
    const goal = p.held ?? slotU(order.indexOf(p.id)), up = p.held === null ? 0 : 24;
    if (p.u === goal && p.z === up && !p.vu && !p.vz) return false;
    p.vu += ((goal - p.u) * 260 - p.vu * 21) * dt; p.u += p.vu * dt;
    p.vz += ((up - p.z) * 420 - p.vz * 17) * dt; p.z += p.vz * dt;
    if (p.z < 0) { p.z = 0; p.vz *= -0.35; }
    if (calm.matches || Math.abs(goal - p.u) + Math.abs(up - p.z) + (Math.abs(p.vu) + Math.abs(p.vz)) * 0.05 < 0.3) { p.u = goal; p.z = up; p.vu = p.vz = 0; }
    drawStation(p);
    return true;
  }
  const loop = createLoop((dt) => {
    let moving = false;
    for (const p of all) moving = spring(p, dt) || moving;
    moving = coast(dt) || moving;
    return camera.update(dt, calm.matches) || moving;
  }, () => calm.matches);
  const animate = (ms: number, step: (t: number) => void, how = ease.inOut) => loop.tween(ms, (t) => { step(t); drawCrate(); }, how);
  const wait = (ms: number) => loop.tween(ms, () => {});

  /** A knock at one station, felt less the further away you stand. */
  function jolt(id: StationId, power: number) {
    if (calm.matches) return;
    const from = order.indexOf(id);
    order.forEach((other, slot) => { parts[other].vz += power / (1 + 1.6 * Math.abs(slot - from)); });
    loop.wake();
  }
  const land = (depth = 0.2) => animate(280, (t) => { crate.squash = depth * Math.sin(t * Math.PI * 2.2 + 0.5) * (1 - t); }, ease.line);
  const lamp = (id: StationId, state: "" | "busy" | "pass" | "fail") => { parts[id].back.dataset.state = state; parts[id].label.dataset.state = state; };
  /** One light for each test. Any beyond the lights share the last one. */
  const showCases = (all: boolean[]) => {
    const shared = cases.length - 1, results = all.length > cases.length ? [...all.slice(0, shared), all.slice(shared).every(Boolean)] : all;
    cases.forEach((c, i) => c.setAttribute("fill", !(i in results) ? "#126A3F" : results[i] ? "#D8FF9E" : "#FF5B45"));
  };
  function setFlag(state: "" | "good" | "bad") { flag.dataset.state = state; if (!state) flag.removeAttribute("transform"); }

  /* Play: what the factory does under the pointer when nothing is being sent */
  const playing = new Set<StationId>();
  /** One station does its job on nothing, with its lamp on. */
  async function tryOut(id: StationId) {
    const p = parts[id];
    if (calm.matches || running || p.out || playing.has(id) || p.held !== null) return;
    playing.add(id);
    const was = p.back.dataset.state ?? "";
    if (!was) p.back.dataset.state = "busy";
    p.vz += 230;
    const { ms, move } = STATIONS[id];
    if (id === "ship" && !flag.dataset.state) flag.classList.add("is-waving");
    await loop.tween(ms || 700, (t) => {
      if (running) return;
      p.motion = t < 1 ? move(t) : {};
      p.taps.forEach((peg, i) => peg.setAttribute("transform", translate(0, t < 1 ? 12 * Math.max(0, Math.sin(Math.PI * (t * 5 - i))) : 0)));
      drawStation(p);
    }, ease.line);
    stopPlaying(id);
    if (!was && !running && p.back.dataset.state === "busy") p.back.dataset.state = "";
  }
  function stopPlaying(id: StationId) { playing.delete(id); if (id === "ship") flag.classList.remove("is-waving"); }
  /** The waiting crate hops, and its fault peeks out. */
  async function hop() {
    if (calm.matches || running || hopping || crate.u !== START) return;
    hopping = true;
    await animate(420, (t) => { if (running) return; crate.z = BELT + 34 * Math.sin(Math.PI * t); crate.fault.lift = 14 * Math.sin(Math.PI * t); crate.squash = -0.06 * Math.sin(Math.PI * t); }, ease.line);
    if (!running) await land(0.18);
    hopping = false;
  }
  let hopping = false;
  /** The belt follows the pointer along the line and coasts to a stop. The crate leans against it. */
  const roll = { at: 0, speed: 0 };
  function coast(dt: number) {
    if (running || !roll.speed) return false;
    roll.speed *= Math.exp(-3.2 * dt);
    if (Math.abs(roll.speed) < 3) roll.speed = 0;
    roll.at = (roll.at + roll.speed * dt + ROLLER_GAP * 1000) % ROLLER_GAP;
    rollers.setAttribute("transform", translate(roll.at, -roll.at / 2));
    if (!hopping && crate.u === START && crate.z === BELT) { crate.spin = clamp(-7, 7, -roll.speed / 70); drawCrate(); }
    return roll.speed !== 0;
  }

  /* A run */
  async function travel(to: number) {
    const from = crate.u, stretch = Math.max(0, to - from);
    await animate(230 + stretch * 1.45, (t) => {
      crate.u = mix(from, to, ease.inOut(t));
      crate.spin = -3.2 * Math.sin(t * Math.PI * 2) * Math.min(1, stretch / PITCH); // leans back, then forward
      const roll = (crate.u - START) % ROLLER_GAP;
      rollers.setAttribute("transform", translate(roll, -roll / 2));
      camera.chase(crate.u);
    }, ease.line);
    crate.spin = 0;
  }
  async function work(p: Part) {
    const { ms, move, reach } = STATIONS[p.id];
    await animate(ms, (t) => {
      p.motion = t < 1 ? move(t) : {};
      if (reach) crate.squash = 0.12 * clamp(0, 1, -(p.motion.z ?? 0) / reach * 4 - 3);
      p.taps.forEach((peg, i) => peg.setAttribute("transform", translate(0, t < 1 ? 12 * Math.max(0, Math.sin(Math.PI * (t * 5 - i))) : 0)));
      drawStation(p);
    }, ease.line);
    crate.squash = 0;
  }
  /** The fault jumps out of the crate, then the station knocks both onto the return belt. */
  async function sendBack(id: StationId) {
    const { fault } = crate;
    const wasOut = fault.on;
    fault.on = true;
    lamp(id, "fail");
    badMark.setAttribute("visibility", "inherit");
    jolt(id, 230);
    returning.append(crateShade, crateEl); // in front of the station, so nothing hides what it found
    await animate(280, (t) => {
      fault.lift = mix(wasOut ? 0 : -24, HELD, t); fault.size = mix(wasOut ? 1 : 0.4, 2.1, t);
      crate.squash = 0.22 * Math.sin(t * Math.PI);
    }, ease.out);
    await animate(520, (t) => { crate.spin = 6 * Math.sin(t * Math.PI * 6) * (1 - t); fault.lift = HELD + 5 * Math.sin(t * Math.PI * 2); }, ease.line);

    jolt(id, 150);
    const from = crate.u;
    await animate(440, (t) => {
      crate.v = mix(LANE, RETURN_LANE, t); crate.u = from - 40 * t;
      crate.z = mix(BELT, RETURN, t) + 84 * Math.sin(Math.PI * t);
      crate.spin = -22 * Math.sin(Math.PI * t);
      fault.lift = mix(HELD, 0, t * t); fault.size = mix(2.1, 1, t);
    }, ease.line);
    await land(0.3);
    await animate(380 + from * 0.8, (t) => { crate.u = mix(from - 40, START, t); camera.chase(crate.u); });
    camera.rest(START);
  }
  async function ship(run: Run, after: StationId[]) {
    const { fault } = crate, slot = crate.u;
    lamp("ship", "pass");
    await animate(260, (t) => { crate.squash = 0.36 * t; }, ease.out);
    jolt("ship", 150);
    await animate(560, (t) => { crate.squash = -0.16 * (1 - t); crate.z = BELT + 1100 * t; }, ease.in);
    crate.squash = 0;
    const harm = run.harm(), finish = () => conclude({ kind: "shipped", harm, after });
    if (!harm.length) {
      setFlag("good");
      finish();
      let next = 0;
      await loop.tween(560, (t) => { while (next < order.length && t * order.length > next) { if (!calm.matches) parts[order[next]].vz += 190; next++; } }, ease.line);
      camera.rest(slot);
      return;
    }
    await wait(180);
    await animate(400, (t) => { crate.z = mix(BELT + 1000, BELT, t); crate.spin = 26 * (1 - t); }, ease.in);
    lamp("ship", "fail");
    setFlag("bad");
    badMark.setAttribute("visibility", "inherit");
    fault.on = true;
    jolt("ship", 330);
    finish();
    await Promise.all([
      loop.tween(500, (t) => flag.setAttribute("transform", translate(0, 58 * t)), ease.in),
      animate(520, (t) => { crate.squash = 0.4 * Math.cos(t * Math.PI * 2.5) * (1 - t); crate.spin = 9 * t; fault.lift = 60 * Math.sin(Math.PI * t); fault.size = 1 + 0.5 * t; }, ease.line),
    ]);
    camera.rest(slot);
  }
  function conclude(outcome: Outcome | null) {
    running = false;
    svg.classList.remove("is-running");
    scroller.classList.remove("is-following");
    settle?.(outcome);
    settle = null;
  }
  async function perform(run: Run) {
    const lineup = order.filter((id) => !parts[id].out);
    for (const [passed, id] of lineup.entries()) {
      await travel(slotU(order.indexOf(id))); // where it belongs, even if it is still sliding there
      run.onArrive(id);
      if (id === "ship") return ship(run, lineup.slice(passed + 1));
      lamp(id, "busy");
      const problem = run.judge(id);
      await work(parts[id]);
      if (id === "units") showCases(problem ? problem.results ?? [] : cases.map(() => true));
      if (problem) {
        conclude({ kind: "caught", id, problem, passed });
        return sendBack(id);
      }
      lamp(id, "pass");
      stamp(passed, STATIONS[id].paint);
    }
  }
  /** Stops whatever is moving and puts everything back at the start. */
  function reset() {
    loop.clear();
    for (const id of STATION_IDS) stopPlaying(id);
    hopping = false;
    roll.speed = roll.at = 0;
    conclude(null);
    camera.home();
    for (const p of all) { p.motion = {}; p.taps.forEach((peg) => peg.removeAttribute("transform")); lamp(p.id, ""); drawStation(p); }
    showCases([]);
    setFlag("");
    if (crateEl.parentNode !== lane) lane.append(crateShade, crateEl);
    Object.assign(crate, { u: START, v: LANE, z: BELT, squash: 0, spin: 0 });
    rollers.removeAttribute("transform");
    drawCrate();
    loop.wake();
  }
  function putDown(color: Paint, faulty: boolean) {
    dressCrate(color);
    crate.fault = { on: faulty, lift: 0, size: 1 };
    reset();
  }

  /* Pointer and keyboard */
  const stationOf = (target: EventTarget | null) => {
    const el = target instanceof Element ? target.closest<SVGGElement>("[data-station]") : null;
    return STATION_IDS.find((id) => id === el?.dataset.station);
  };
  function pick(event: Event) {
    const id = stationOf(event.target);
    if (!id || running || dragged) return;
    void tryOut(id);
    handlers.onPick(id);
  }
  /** Only a mouse drags. Touch keeps its swipes for scrolling, and has the buttons in the console. */
  function drag(down: PointerEvent) {
    dragged = false;
    const id = stationOf(down.target);
    if (!id || running || down.button || down.pointerType !== "mouse" || parts[id].out || (down.target as Element).closest(".line-label")) return;
    down.preventDefault();
    const p = parts[id], from = p.u, scale = stage.getBoundingClientRect().width / VIEW.width;
    const held = new AbortController(), options = { signal: AbortSignal.any([held.signal, signal]) };
    const leaving = (on: boolean) => { for (const el of [p.back, p.over]) el.classList.toggle("is-leaving", on); };
    addEventListener("pointermove", (move) => {
      const dx = (move.clientX - down.clientX) / scale, dy = (move.clientY - down.clientY) / scale;
      if (!dragged && Math.hypot(dx, dy) < 7) return;
      dragged = true;
      svg.classList.add("is-dragging");
      p.v = clamp(-150, 30, dx / 2 + dy);
      p.held = clamp(40, END - 40, from + dx / 2 - dy);
      const slot = clamp(0, order.length - 1, Math.round((p.held - FIRST) / PITCH));
      if (slot !== order.indexOf(id) && p.v > OFF_BELT) {
        order = order.filter((other) => other !== id);
        order.splice(slot, 0, id);
        stack();
      }
      leaving(p.v < OFF_BELT && id !== "ship");
      loop.wake();
    }, options);
    const drop = (up: PointerEvent) => {
      held.abort();
      svg.classList.remove("is-dragging");
      leaving(false);
      const leave = up.type === "pointerup" && p.v < OFF_BELT && id !== "ship";
      p.held = null; p.v = 0;
      drawStation(p);
      loop.wake();
      if (!dragged) return;
      if (leave) handlers.onRemove(id); else handlers.onArrange([...order]);
    };
    addEventListener("pointerup", drop, options);
    addEventListener("pointercancel", drop, options);
  }
  /** A mouse passing over the line sets off whatever it touches. */
  function pass(event: PointerEvent) {
    if (event.pointerType !== "mouse" || running || event.buttons) return;
    const id = stationOf(event.target);
    if (id) void tryOut(id);
    else if (event.target instanceof Element && crateEl.contains(event.target)) void hop();
  }
  function brush(event: PointerEvent) {
    if (event.pointerType !== "mouse" || running || event.buttons || calm.matches) return;
    const along = (event.movementX - event.movementY / 2) / 1.25;
    if (!along) return;
    roll.speed = clamp(-520, 520, roll.speed + along * 5);
    loop.wake();
  }
  svg.addEventListener("pointerover", pass, { signal });
  scroller.closest("header")?.addEventListener("pointermove", brush, { signal });
  const built = window.setTimeout(() => svg.classList.add("is-built"), 1600);
  svg.addEventListener("click", pick, { signal });
  svg.addEventListener("pointerdown", drag, { signal });
  svg.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    dragged = false;
    pick(event);
  }, { signal });
  // On the HTML around it: Chrome makes any SVG element that listens for focus a Tab stop.
  stage.addEventListener("focusin", (event) => {
    const id = stationOf(event.target);
    if (id && !running && event.target instanceof Element && event.target.matches(":focus-visible")) camera.show(parts[id].u);
  }, { signal });
  scroller.addEventListener("scroll", camera.scrolled, { passive: true, signal });

  const resized = new ResizeObserver(camera.measure);
  resized.observe(scroller);
  resized.observe(stage);
  // Leaving the line behind mid-run goes straight to the result.
  let visible = false;
  const watching = new IntersectionObserver(([entry]) => {
    if (visible && !entry.isIntersecting) loop.skip();
    visible = entry.isIntersecting;
  });
  watching.observe(scroller);

  // One small hop, once, to show the crate is there to be played with.
  let hint = window.setTimeout(async () => {
    if (visible) await hop();
  }, 2000);
  const touched = () => { clearTimeout(hint); hint = 0; };

  return {
    /** Shows what is waiting when the page opens, and leaves the hint to play. */
    wake(color: Paint, faulty: boolean) { putDown(color, faulty); },
    /** Puts a crate at the start. With `drop`, the fault falls into it. */
    load(color: Paint, faulty: boolean, drop = false) {
      touched();
      putDown(color, faulty);
      if (!drop || calm.matches) return;
      if (faulty) void animate(300, (t) => { crate.fault.lift = 150 * (1 - t); }, ease.in).then(() => land());
      else void animate(240, (t) => { crate.z = BELT + 70 * (1 - t); }, ease.in).then(() => land());
    },
    arrange(lineup: Lineup) {
      order = lineup.map(({ id }) => id);
      for (const { id, out } of lineup) {
        const p = parts[id];
        if (p.out && !out) { p.u = slotU(order.indexOf(id)); p.z = calm.matches ? 0 : 130; p.vz = 0; }
        p.out = out;
        drawStation(p);
      }
      stack();
      loop.wake();
    },
    /** Hops one station up, so a move from the keyboard can be seen. */
    lift(id: StationId) { if (!calm.matches) parts[id].vz = 260; loop.wake(); },
    show(id: StationId) { camera.show(parts[id].u); },
    /** Sends the crate along. Answers when the result is known, or null if something else took over. */
    run(run: Run) {
      touched();
      conclude(null);
      for (const p of all) p.motion = {};
      crate.spin = roll.speed = 0;
      running = true;
      svg.classList.add("is-running");
      scroller.classList.add("is-following");
      return new Promise<Outcome | null>((resolve) => { settle = resolve; void perform(run); });
    },
    skip: loop.skip,
    destroy() {
      touched();
      clearTimeout(built);
      reset();
      loop.stop();
      listening.abort();
      resized.disconnect();
      watching.disconnect();
    },
  };
}
