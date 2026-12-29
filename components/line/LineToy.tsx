"use client";
import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { FAULTS, ITEMS, build, type Change, type Fault, type ItemId } from "@/lib/line/checks";
import { STATIONS, STATION_IDS, type StationId } from "@/lib/stations";
import { Box } from "./Box";
import { ResultFace, RunningFace, StationFace, resultTitle } from "./faces";
import { createMachine, type Lineup, type Machine, type Outcome } from "./machine";
import { VIEW_BOX, sceneMarkup } from "./scene";
import { CHECKS, afterShipping } from "./screen";

type Face =
  | { kind: "load" }
  | { kind: "running"; at: StationId | null }
  | { kind: "station"; id: StationId }
  | { kind: "result"; outcome: Outcome; change: Change };

const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
const FIRST_ITEM: ItemId = "stays", FIRST_FAULT: Fault = "logic";
const SCENE = { __html: sceneMarkup(ITEMS[FIRST_ITEM].color) };
const USUAL: Lineup = STATION_IDS.map((id) => ({ id, out: false }));
const isUsual = (lineup: Lineup) => lineup.every(({ id, out }, i) => !out && id === STATION_IDS[i]);
const hasBlock = (change: Change) => change.fault !== "none" && change.fault !== "edited";
/** Keeps the chosen fault when the item changes. Your own change starts without one. */
const faultFor = (id: ItemId, { fault }: Change): Fault => (!ITEMS[id].faults ? "none" : fault === "none" || fault === "edited" ? "logic" : fault);
/** Long enough to swallow the second half of a double click, on Send or on Skip. */
const DOUBLE_CLICK = 400;
const nameOf = (id: StationId) => STATIONS[id].name;

export function LineToy() {
  const [change, setChange] = useState(() => build(FIRST_ITEM, FIRST_FAULT));
  const [lineup, setLineup] = useState(USUAL);
  const [face, setFace] = useState<Face>({ kind: "load" });
  const [open, setOpen] = useState(false);
  const [said, say] = useState("");
  const [swiped, setSwiped] = useState(false);
  const svg = useRef<SVGSVGElement>(null), scroller = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);
  const machine = useRef<Machine | null>(null);
  const go = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const focusNext = useRef<"panel" | "box" | null>(null), lastPress = useRef(-DOUBLE_CLICK);
  const ids = useId();
  const running = face.kind === "running";
  const item = ITEMS[change.id];

  const arrange = (next: Lineup) => { setLineup(next); machine.current?.arrange(next); };
  const setOut = (id: StationId, out: boolean) => {
    const next = lineup.map((s) => (s.id === id ? { ...s, out } : s));
    arrange(next);
    say(`${nameOf(id)} is ${out ? "off" : "back on"} the line.`);
    return next;
  };
  const putIn = (next: Change, drop: boolean) => {
    setChange(next);
    setFace({ kind: "load" });
    machine.current?.load(ITEMS[next.id].color, hasBlock(next), drop);
  };
  const choose = (id: ItemId, fault: Fault) => {
    putIn(build(id, fault), true);
    if (!ITEMS[id].faults) setOpen(true);
  };
  const keepFocus = () => { focusNext.current = "panel"; };
  const backToLoad = () => { keepFocus(); putIn(change, false); };
  const showStation = (id: StationId) => { keepFocus(); setFace({ kind: "station", id }); };

  async function send(sent = change, on = lineup) {
    const toy = machine.current;
    if (!toy) return;
    const top = scroller.current?.getBoundingClientRect().top ?? 0;
    if (top < -40) scroller.current?.scrollIntoView();
    setChange(sent);
    setFace({ kind: "running", at: null });
    say("On the line.");
    toy.load(ITEMS[sent.id].color, hasBlock(sent));
    toy.arrange(on);
    const outcome = await toy.run({
      judge: (id) => CHECKS[id]?.(sent) ?? null,
      harm: () => afterShipping(sent),
      onArrive: (at) => setFace({ kind: "running", at }),
    });
    if (!outcome) return;
    setFace({ kind: "result", outcome, change: sent });
    say(outcome.kind === "caught"
      ? `${resultTitle(outcome)}. ${outcome.problem.text} ${outcome.problem.plain ?? ""}`
      : `${resultTitle(outcome)}. ${outcome.harm.join(" ")}`);
  }

  const press = (at: number) => {
    if (at - lastPress.current < DOUBLE_CLICK) return;
    lastPress.current = at;
    if (running) machine.current?.skip(); else void send();
  };
  const sendFixed = (fixed: Change) => { keepFocus(); void send(fixed); };
  const openBox = () => { backToLoad(); setOpen(true); focusNext.current = "box"; };
  const sendWithout = (id: StationId) => { keepFocus(); void send(change, setOut(id, true)); };
  const sendRestored = () => { keepFocus(); setLineup(USUAL); void send(change, USUAL); };
  const toggle = (id: StationId) => { setOut(id, !lineup.find((s) => s.id === id)?.out); backToLoad(); };
  const move = (id: StationId, by: number) => {
    const from = lineup.findIndex((s) => s.id === id), next = lineup.filter((s) => s.id !== id);
    next.splice(from + by, 0, lineup[from]);
    arrange(next);
    machine.current?.lift(id);
    machine.current?.show(id);
    say(`${nameOf(id)} is now step ${from + by + 1}.`);
  };

  const wake = useEffectEvent((toy: Machine) => { toy.arrange(lineup); toy.wake(item.color, hasBlock(change)); });
  const onPick = useEffectEvent(showStation);
  const onArrange = useEffectEvent((order: StationId[]) => {
    setLineup((now) => order.flatMap((id) => now.filter((s) => s.id === id)));
    say("Stations moved.");
    if (face.kind === "result") putIn(change, false);
  });
  const onRemove = useEffectEvent((id: StationId) => { setOut(id, true); if (face.kind !== "load") putIn(change, false); });
  const onLoad = useEffectEvent((event: Event) => {
    const id = event instanceof CustomEvent ? ITEM_IDS.find((known) => known === event.detail?.item) : undefined;
    if (!id) return;
    choose(id, "logic");
    say(`${ITEMS[id].label} is on the line, with a fault hidden in it: ${ITEMS[id].names.logic}.`);
    document.getElementById("top")?.scrollIntoView();
    go.current?.focus({ preventScroll: true });
  });
  const onLeave = useEffectEvent(() => { if (running || face.kind === "result") setFace({ kind: "load" }); });

  useEffect(() => {
    if (!svg.current || !scroller.current || !stage.current) return;
    const toy = createMachine(svg.current, scroller.current, stage.current, {
      onPick: (id) => onPick(id), onArrange: (order) => onArrange(order), onRemove: (id) => onRemove(id),
    });
    machine.current = toy;
    wake(toy);
    const load = (event: Event) => onLoad(event);
    addEventListener("line:load", load);
    return () => { removeEventListener("line:load", load); machine.current = null; toy.destroy(); onLeave(); };
  }, []);

  // A button that swaps the panel disappears with it, so the keyboard continues from the new panel.
  useLayoutEffect(() => {
    const next = focusNext.current;
    focusNext.current = null;
    if (next === "panel") panel.current?.focus({ preventScroll: true });
    if (next !== "box") return;
    box.current?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: "center" });
  }, [face]);

  const out = lineup.filter((s) => s.out);
  const title = face.kind === "load" ? "This is how I ship. Try to sneak a fault past it."
    : face.kind === "result" ? resultTitle(face.outcome)
    : face.kind === "station" ? nameOf(face.id)
    : face.at ? nameOf(face.at) : change.title || "Untitled";

  return (
    <>
      <div className="line-scroller" ref={scroller} onScroll={(e) => { if (e.currentTarget.scrollLeft > 60) setSwiped(true); }}>
        <div className="line-track">
          <div className="line-view">
            <div className="line-stage" ref={stage}>
              <svg ref={svg} viewBox={VIEW_BOX} role="group" aria-label="Stations on the line, in order" dangerouslySetInnerHTML={SCENE} />
            </div>
            <p className="line-swipe" data-done={swiped || face.kind !== "load"} aria-hidden="true">Swipe to see<br />the whole line</p>
          </div>
        </div>
      </div>

      <section className="line-console" aria-labelledby={`${ids}title`}>
        <h2 id={`${ids}title`}>{title}</h2>
        <noscript><p className="note">The line needs JavaScript. Everything else on this page works without it.</p></noscript>
        <div className="line-face" ref={panel} tabIndex={-1} role="group" aria-labelledby={`${ids}title`}>
          {face.kind === "load" && (
            <>
              <fieldset>
                <legend>Put on the line</legend>
                {ITEM_IDS.map((id) => (
                  <label className="pick" key={id}>
                    <input type="radio" name={`${ids}item`} checked={id === change.id} onChange={() => choose(id, faultFor(id, change))} />
                    <span>{ITEMS[id].label}</span>
                  </label>
                ))}
              </fieldset>
              {!item.faults
                ? <p className="note">Write your own fault. Change the code or the tests in the box below, then send it.</p>
                : (
                  <fieldset className="line-faults">
                    <legend>Hide a fault in it</legend>
                    {FAULTS.map(([fault, text]) => (
                      <label className="pick" key={fault} data-fault={fault}>
                        <input type="radio" name={`${ids}fault`} checked={fault === change.fault} onChange={() => choose(change.id, fault)} />
                        <span>{text ?? item.names[fault]}</span>
                      </label>
                    ))}
                  </fieldset>
                )}
            </>
          )}
          {face.kind === "running" && <RunningFace at={face.at} change={change} />}
          {face.kind === "station" && (
            <StationFace id={face.id} lineup={lineup} onMove={(by) => move(face.id, by)} onOut={() => toggle(face.id)} onDone={backToLoad} />
          )}
          {face.kind === "result" && (
            <ResultFace outcome={face.outcome} change={face.change} canRestore={!isUsual(lineup)} onSend={sendFixed} onOpen={openBox} onRemove={sendWithout} onRestore={sendRestored} onBack={backToLoad} />
          )}
        </div>
        <div className="line-run">
          <button className="key key-big" ref={go} type="button" onClick={(e) => press(e.timeStamp)}>
            {running ? "Skip to the result" : face.kind === "result" ? "Send it again" : "Send it down the line"}
          </button>
          <button className="plain" type="button" aria-expanded={open} aria-controls={`${ids}box`} onClick={() => setOpen(!open)}>{open ? "Close the box" : "Open the box"}</button>
        </div>
        {!isUsual(lineup) && !running && (
          <p className="line-shelf">
            {out.map(({ id }) => <button className="plain" type="button" key={id} onClick={() => setOut(id, false)}>Put {nameOf(id).toLowerCase()} back</button>)}
            {(out.length !== 1 || !isUsual(lineup.map((s) => ({ ...s, out: false })))) && <button className="plain" type="button" onClick={() => { arrange(USUAL); say("The usual line is back."); }}>Restore the usual line</button>}
          </p>
        )}
        <p className="sr" role="status">{said}</p>
        <div id={`${ids}box`} ref={box} hidden={!open} tabIndex={-1} role="group" aria-label="The box">
          <Box
            change={change}
            locked={running}
            line={face.kind === "result" && face.outcome.kind === "caught" ? face.outcome.problem.line : undefined}
            onEdit={(next) => putIn(next, false)}
          />
        </div>
      </section>
    </>
  );
}
