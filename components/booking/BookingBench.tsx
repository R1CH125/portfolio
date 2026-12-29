"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { CODE, empty, finish, isActive, isDoubleBooked, isRunning, other, press, step, withdraw, type Bookings, type Tab } from "@/lib/booking";
import { sharedNights, type Stay } from "@/lib/stays";
import { board, brick, brickSpot, DAYS, FIRST_NIGHT, leanOf, lockSpot, nightStates, padlock, place, VIEW } from "./scene";

const TABS: Tab[] = ["A", "B"];
const HOTEL: Record<Tab, string> = { A: "Santorini", B: "Athens" };
const NIGHTS = 3;
const STEP_MS = 620;
const stayFrom = (checkIn: number): Stay => ({ checkIn, checkOut: checkIn + NIGHTS });
const start: Record<Tab, Stay> = { A: stayFrom(1), B: stayFrom(3) };

const list = new Intl.ListFormat("en-GB", { type: "conjunction" });
const nightsFrom = (first: number, count: number) =>
  `April ${list.format(Array.from({ length: count }, (_, i) => String(first + i + FIRST_NIGHT)))}`;
const nightsOf = (stay: Stay) => nightsFrom(stay.checkIn, stay.checkOut - stay.checkIn);

function explain(state: Bookings, stays: Record<Tab, Stay>): string {
  const { A, B } = state.requests;
  const shared = nightsFrom(Math.max(stays.A.checkIn, stays.B.checkIn), sharedNights(stays.A, stays.B));
  const refused = TABS.find((tab) => state.requests[tab]?.taken);
  const stored = state.rows.length > 0;

  if (isRunning(state)) {
    const waiting = TABS.find((tab) => state.requests[tab]?.waiting);
    if (waiting) return `Tab ${other(waiting)} holds the lock. Tab ${waiting} has to wait before it can even look.`;
    if (refused) return `Tab ${refused} looks and finds a row on its nights, so it won’t write one.`;
    if (A?.taken === false && B?.taken === false && state.rows.length < 2 && !state.locking)
      return "Both tabs have looked, and both saw free nights.";
    return "Each tab runs the same code, one line at a time.";
  }
  if (isDoubleBooked(state))
    return `Booked twice on ${shared}. Both tabs looked before either had written, so the date check passed both times.`;
  if (refused && stored && !state.locking)
    return `Tab ${refused} is refused, even with no lock. Tab ${other(refused)}’s row was already there when it looked. Now try both at once.`;
  if (refused && stored) return `One booking. The lock makes the tabs take turns, so when Tab ${refused} looked, Tab ${other(refused)}’s row was already there.`;
  if (state.rows.length === 2) return "Both are booked, and that’s right: they share no night.";
  if (state.rows.length === 1) return `Tab ${state.rows[0].tab} is booked. Now book the other tab.`;
  if (!sharedNights(stays.A, stays.B)) return "The two stays share no night, so both should go through.";
  return state.locking
    ? `Both tabs want ${shared}. Only one of them should get it.`
    : "The lock is off, but the date check still runs. Book one tab and then the other, or both at once.";
}

export function BookingBench() {
  const [stays, setStays] = useState(start);
  const [state, setState] = useState(() => empty(true));
  const [touched, setTouched] = useState(false);
  const running = isRunning(state);
  const message = explain(state, stays);

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setState(step), STEP_MS);
    return () => clearTimeout(timer);
  }, [state, running]);

  function send(next: Bookings) {
    setTouched(true);
    setState(matchMedia("(prefers-reduced-motion: reduce)").matches ? finish(next) : next);
  }
  function move(tab: Tab, checkIn: number) {
    setTouched(true);
    setStays({ ...stays, [tab]: stayFrom(checkIn) });
    setState(withdraw(state, tab));
  }

  return (
    <section className="bench bk" id="booking-bench" aria-labelledby="bk-title">
      <div className="bk-head">
        <h3 id="bk-title">One guest, two tabs, one press of Book</h3>
        <p className="note">A model of the rule I wrote. The real one runs inside Postgres, as a transaction-scoped advisory lock on the guest’s account.</p>
      </div>

      <div className="bk-tabs">
        {TABS.map((tab) => {
          const request = state.requests[tab], stay = stays[tab];
          const busy = isActive(request);
          const booked = request?.line === "return" && !request.taken;
          const status = !request ? "" : request.waiting ? "Waiting" : busy ? "Booking" : booked ? "Booked" : "Refused";
          return (
            <div className="bk-tab" data-tab={tab} key={tab} role="group" aria-label={`Tab ${tab}, ${HOTEL[tab]}`}>
              <p className="bk-bar"><b>Tab {tab}</b><span data-status={status || undefined}>{status}</span></p>
              <p className="bk-hotel">{HOTEL[tab]}</p>
              <div className="bk-nights" style={{ "--days": DAYS, "--nights": NIGHTS } as CSSProperties}>
                <input type="range" min={0} max={DAYS - NIGHTS} value={stay.checkIn} aria-label={`Nights in ${HOTEL[tab]}`}
                  aria-valuetext={nightsOf(stay)} onChange={(event) => move(tab, Number(event.target.value))} />
                <div aria-hidden="true">
                  {Array.from({ length: DAYS }, (_, day) => <span key={day} data-in={(day >= stay.checkIn && day < stay.checkOut) || undefined}>{day + FIRST_NIGHT}</span>)}
                </div>
              </div>
              <button type="button" className="key" aria-disabled={busy}
                onClick={() => { if (!busy) send(booked ? withdraw(state, tab) : press(state, tab, stay)); }}>
                {booked ? "Cancel" : "Book"}<span className="sr"> {HOTEL[tab]}, {nightsOf(stay)}</span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="bk-controls">
        <button type="button" className="key key-big" onClick={() => send(press(press(empty(state.locking), "A", stays.A), "B", stays.B))}>
          Book <span className="bk-long">in </span>both<span className="bk-long"> tabs</span> at once
        </button>
        <fieldset>
          <legend>Lock on the guest</legend>
          {[true, false].map((on) => (
            <label className="pick" key={String(on)}>
              <input type="radio" name="bk-lock" checked={state.locking === on} onChange={() => { setTouched(true); setState(empty(on)); }} />
              <span>{on ? "On" : "Off"}</span>
            </label>
          ))}
        </fieldset>
      </div>

      <div className="bk-code">
        <pre tabIndex={0} role="region" aria-label="The code each tab runs"><code>
          {CODE.map(({ line, text }) => {
            const here = line ? TABS.filter((tab) => state.requests[tab]?.line === line && isActive(state.requests[tab])) : [];
            const off = !state.locking && (line === "lock" || line === "unlock");
            return (
              <span className="bk-line" key={text} data-on={(state.ran && here.includes(state.ran) && state.ran) || undefined} data-off={off || undefined}>
                <i aria-hidden="true">{TABS.map((tab) => <b key={tab} data-tab={tab} data-here={here.includes(tab) || undefined}>{tab}</b>)}</i>
                {off ? <del>{text.trimStart()}</del> : text}{"\n"}
              </span>
            );
          })}
        </code></pre>
        <dl>
          {TABS.map((tab) => {
            const taken = state.requests[tab]?.taken;
            return <div key={tab}><dt><span className="bk-long">Tab </span>{tab} saw</dt><dd>{taken == null ? "nothing yet" : taken ? "nights taken" : "nights free"}</dd></div>;
          })}
        </dl>
      </div>

      <div className="bk-data">
        <div className="bk-scene" aria-hidden="true">
          <svg viewBox={VIEW} dangerouslySetInnerHTML={{ __html: board(nightStates(state)) }} />
          {TABS.map((tab) => {
            const stored = state.rows.findIndex((row) => row.tab === tab);
            const waits = state.requests[other(tab)] && !state.requests[tab]?.line;
            return (
              <svg viewBox={VIEW} key={tab} style={{ zIndex: stored + 1 || (waits || state.requests[tab]?.waiting ? 5 : 4) }}>
                <g className="bk-brick" data-tab={tab} data-stored={stored >= 0 || undefined} style={{ transform: place(brickSpot(state, tab, stays[tab])) }}
                  dangerouslySetInnerHTML={{ __html: brick(tab, HOTEL[tab], NIGHTS, leanOf(state, tab)) }} />
              </svg>
            );
          })}
          {state.locking && (
            <svg viewBox={VIEW} style={{ zIndex: 6 }}>
              <g className="bk-brick" style={{ transform: place(lockSpot(state, stays)) }} dangerouslySetInnerHTML={{ __html: padlock(state.holder !== null) }} />
            </svg>
          )}
        </div>
        <table>
          <caption>This guest’s rows in the database</caption>
          <thead className="sr"><tr><th scope="col">Hotel</th><th scope="col">Nights</th></tr></thead>
          <tbody>
            {[0, 1].map((slot) => {
              const row = state.rows[slot];
              return row
                ? <tr key={slot} data-tab={row.tab} data-double={isDoubleBooked(state) || undefined}><td>{HOTEL[row.tab]}</td><td>{nightsOf(row.stay)}</td></tr>
                : <tr key={slot}><td colSpan={2}>{slot === 0 ? "No rows" : <span className="sr">No second row</span>}</td></tr>;
            })}
          </tbody>
        </table>
      </div>

      <p className="bk-says" data-bad={(!running && isDoubleBooked(state)) || undefined}>{message}</p>
      <p className="sr" role="status">{touched && !running ? message : ""}</p>
    </section>
  );
}
