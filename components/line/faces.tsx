import { ITEMS, build, passingTests, type Change, type Problem } from "@/lib/line/checks";
import { clip } from "@/lib/line/lang";
import { STATIONS, type StationId } from "@/lib/stations";
import { ABOUT } from "./about";
import type { Lineup, Outcome } from "./machine";
import { CHECKS, drawScreen } from "./screen";

type StationProps = { id: StationId; lineup: Lineup; onMove: (by: number) => void; onOut: () => void; onDone: () => void };

export function StationFace({ id, lineup, onMove, onOut, onDone }: StationProps) {
  const slot = lineup.findIndex((s) => s.id === id), { out } = lineup[slot], { check, fourPointO, checkInn } = ABOUT[id];
  return (
    <>
      <p>{check}</p>
      <dl className="line-facts">
        <div><dt>4pointO</dt><dd>{fourPointO}</dd></div>
        <div><dt>CheckInn</dt><dd>{checkInn}</dd></div>
      </dl>
      <p className="line-then">
        {id !== "ship" && <button className="plain" type="button" onClick={onOut}>{out ? "Put it back" : "Take it off the line"}</button>}
        {!out && <button className="plain" type="button" aria-disabled={slot === 0} onClick={() => { if (slot > 0) onMove(-1); }}>Move earlier</button>}
        {!out && <button className="plain" type="button" aria-disabled={slot === lineup.length - 1} onClick={() => { if (slot < lineup.length - 1) onMove(1); }}>Move later</button>}
        <button className="plain" type="button" onClick={onDone}>Done</button>
      </p>
    </>
  );
}

export const resultTitle = (outcome: Outcome) =>
  outcome.kind === "caught" ? `${STATIONS[outcome.id].name} sent it back` : outcome.harm.length ? "It shipped with the fault in it" : "Shipped, and it works";

type ResultProps = {
  outcome: Outcome;
  change: Change;
  canRestore: boolean;
  onSend: (fixed: Change) => void;
  onOpen: () => void;
  onRemove: (id: StationId) => void;
  onRestore: () => void;
  onBack: () => void;
};

export function ResultFace({ outcome, change, canRestore, onSend, onOpen, onRemove, onRestore, onBack }: ResultProps) {
  if (outcome.kind === "caught") {
    const { id, problem, passed } = outcome, fixed = repaired(change, problem);
    return (
      <>
        {problem.screen && <Peek change={change} />}
        <p>
          <strong className="line-why">{problem.text}</strong> {problem.plain}{" "}
          {passed ? `It got past ${passed} ${passed === 1 ? "station" : "stations"} first.` : "Nothing else had to look at it."}
        </p>
        {!problem.screen && <SentCode change={change} bad={faultyLine(change, problem.line)} />}
        <p className="line-then">
          {fixed
            ? <button className="plain" type="button" onClick={() => onSend(fixed)}>Fix and resend</button>
            : <button className="plain" type="button" onClick={onOpen}>Fix it in the box</button>}
          <button className="plain" type="button" onClick={() => onRemove(id)}>Resend without {STATIONS[id].name.toLowerCase()}</button>
          <button className="plain" type="button" onClick={onBack}>Change the fault</button>
        </p>
      </>
    );
  }
  const { harm, after } = outcome, late = after.find((id) => CHECKS[id]?.(change));
  return (
    <>
      {harm.length > 1 && <ul>{harm.slice(0, MOST_HARMS).map((text) => <li key={text}>{text}</li>)}</ul>}
      {harm.length > MOST_HARMS && <p>And {harm.length - MOST_HARMS} more like these.</p>}
      {harm.length === 1 && <p className="line-why">{harm[0]}</p>}
      {!harm.length && <Working change={change} />}
      {late && <p>{STATIONS[late].name} would have caught it, but it stands after Ship.</p>}
      <p className="line-then">
        {harm.length > 0 && canRestore && <button className="plain" type="button" onClick={onRestore}>Restore the line and resend</button>}
        <button className="plain" type="button" onClick={onBack}>{harm.length ? "Change the fault" : "Hide a fault in it"}</button>
      </p>
    </>
  );
}
const MOST_HARMS = 4;

/** The change without its fault, when that can't be mended in the box: a placed fault, or anything on the screen. */
function repaired(change: Change, problem: Problem): Change | null {
  if (change.fault !== "edited" && ITEMS[change.id].faults) return build(change.id);
  return problem.screen && change.screen.broken ? { ...change, screen: { ...change.screen, broken: null } } : null;
}

/** Claims no more than the tests that ran and passed. */
function Working({ change }: { change: Change }) {
  const right = passingTests(change), rest = change.tests.length - right.length;
  return (
    <>
      <p>
        {right.length === 1 ? "1 example gives" : `${right.length || "No"} examples give`} the right answer, and the screen fits a phone.
        {rest > 0 && ` ${rest} ${rest === 1 ? "test" : "tests"} didn’t run or didn’t pass.`}
      </p>
      {right.length > 0 && <Code label="The examples" lines={right} />}
    </>
  );
}

/** The line to mark, counted from 0: the one the check named, or the one where the fault was hidden. */
function faultyLine(change: Change, named?: number) {
  if (named) return named - 1;
  if (change.fault === "edited") return -1;
  const good = ITEMS[change.id].code.split("\n");
  return change.code.split("\n").findIndex((text, i) => text !== good[i]);
}
const SentCode = ({ change, bad }: { change: Change; bad?: number }) => <Code label="The code in the box" lines={change.code.split("\n")} bad={bad} />;

const MOST_LINES = 8;

/** Shows a few lines around the marked one, however much was pasted. */
function Code({ label, lines, bad = -1 }: { label: string; lines: string[]; bad?: number }) {
  const start = Math.max(0, Math.min(bad - MOST_LINES / 2, lines.length - MOST_LINES)), end = start + MOST_LINES;
  return (
    <pre className="line-code" role="group" aria-label={label}>
      {start > 0 && <span>{start} lines above</span>}
      {lines.slice(start, end).map((text, i) => <code key={i} data-bad={start + i === bad}>{clip(text, 160) || " "}</code>)}
      {lines.length > end && <span>{lines.length - end} more lines</span>}
    </pre>
  );
}

export function RunningFace({ at, change }: { at: StationId | null; change: Change }) {
  return (
    <>
      <p>{at ? ABOUT[at].check : "On its way to the first station."}</p>
      <SentCode change={change} />
      <p className="note">Each station runs its check on this code, for real.</p>
    </>
  );
}

/** The change's screen, as the browser tests saw it. */
function Peek({ change }: { change: Change }) {
  return <div className="line-peek" aria-hidden="true" inert ref={(node) => { node?.replaceChildren(drawScreen(change)); }} />;
}
