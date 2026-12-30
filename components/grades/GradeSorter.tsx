"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { gpa, guessGrades, sortGrades, type SortedLine } from "@/lib/grades";
import { SorterMachine } from "./SorterMachine";
import { EVERY, pressOf, runLength, toBlocks } from "./timeline";
import { useClock } from "./useClock";

const SAMPLES = [
  ["A whole page", "Fall 2026\nCS 146 Data Structures 91.4%\nPHYS 50 Physics A\nMATH 129A Linear Algebra\tB+\nTotal 93.2%"],
  ["Total 93.2%", "CS 146 Data Structures 78%\nTotal 93.2%"],
  ["Physics A", "CS 146 Data Structures 84%\nPHYS 50 Physics A"],
  ["Letter in a column", "MATH 129A Linear Algebra\tB+\nPHIL 134 Ethics C"],
  ["Phone layout", "CS 146 Data Structures\n91.4%\nPHYS 50 Physics A\n72%\nTotal 81.7%"],
] as const;

const shown = (value: number | null) => value?.toFixed(2) ?? "None";
const sameLine = (a: SortedLine | undefined, b: SortedLine | undefined) => a?.text === b?.text && a?.reason === b?.reason;

export function GradeSorter() {
  const [text, setText] = useState<string>(SAMPLES[0][1]);
  const [guessing, setGuessing] = useState(false);
  const careful = useMemo(() => sortGrades(text), [text]);
  const sorted = useMemo(() => (guessing ? guessGrades(text) : careful), [text, guessing, careful]);
  const blocks = useMemo(() => toBlocks(sorted), [sorted]);
  const { ref, clock, play, settle } = useClock(runLength(blocks.length));
  const press = pressOf(blocks, clock);

  const isGuess = (line: SortedLine) => guessing && !careful.some((item) => item.code === line.code && item.grade === line.grade);
  const kept = sorted.filter((line) => line.grade !== null);
  const left = sorted.filter((line) => line.grade === null);
  const rightGpa = shown(gpa(careful)), thisGpa = shown(gpa(sorted));

  // While someone types, the answer is instant. The machine re-sorts from the first changed line once they pause.
  const typing = useRef<{ timer?: ReturnType<typeof setTimeout>; from: number }>({ from: Infinity });
  useEffect(() => { const pending = typing.current; return () => clearTimeout(pending.timer); }, []);
  function restart() {
    clearTimeout(typing.current.timer);
    typing.current.from = Infinity;
    play();
  }
  function edit(next: string) {
    const after = guessing ? guessGrades(next) : sortGrades(next);
    const changed = after.findIndex((line, i) => !sameLine(line, sorted[i]));
    clearTimeout(typing.current.timer);
    if (changed !== -1) typing.current.from = Math.min(typing.current.from, changed);
    typing.current.timer = setTimeout(() => {
      if (typing.current.from < toBlocks(after).length) play(typing.current.from * EVERY);
      typing.current.from = Infinity;
    }, 500);
    settle();
    setText(next);
  }

  const summary = `${kept.length} kept, ${left.length} left out. GPA ${thisGpa}${guessing ? ` from guesses, ${rightGpa} from clear grades` : ""}.`;
  const [spoken, setSpoken] = useState("");
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (!started) return;
    const timer = setTimeout(() => setSpoken(summary), 900);
    return () => clearTimeout(timer);
  }, [started, summary]);

  const now = press.now === null ? undefined : blocks[press.now]?.line;
  const list = (lines: SortedLine[]) => (
    <ul>
      {lines.map((line, i) => (
        <li key={i} data-now={line === now || undefined}>
          <p className="sorter-line"><b>{line.grade === null ? line.text.trim().replace(/\s+/g, " ") : line.code}</b>{line.grade !== null && <span>{line.grade}</span>}{line.grade !== null && isGuess(line) && <em>Guessed</em>}</p>
          <p className="note">{line.reason}</p>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="sorter" onChange={() => setStarted(true)}>
      <div className="bench sorter-bench">
        <fieldset>
          <legend>Try a tricky one</legend>
          {SAMPLES.map(([name, sample]) => (
            <label className="pick" key={name}><input type="radio" name="grade-sample" checked={text === sample} onChange={() => { setText(sample); restart(); }} /><span>{name}</span></label>
          ))}
        </fieldset>
        <label className="sorter-label" htmlFor="grade-text">Or type your own</label>
        <textarea id="grade-text" rows={6} maxLength={4000} wrap="off" spellCheck={false} autoCapitalize="off" autoComplete="off" value={text} onChange={(event) => edit(event.target.value)} />
        <label className="sorter-switch">
          <input type="checkbox" role="switch" checked={guessing} onChange={(event) => { setGuessing(event.target.checked); restart(); }} />
          <span>Guess instead</span>
        </label>
        <button className="key" type="button" onClick={restart}>Sort again</button>
      </div>

      <div className="sorter-stage" ref={ref}>
        <SorterMachine blocks={blocks} clock={clock} press={press} isGuess={(block) => isGuess(block.line)} />
      </div>

      <div className="sorter-result" data-guessing={guessing || undefined}>
        <p className="sorter-gpa"><b className="sorter-number">{thisGpa}</b> <span>GPA, with {kept.length} kept and {left.length} left out{guessing && thisGpa !== rightGpa && <>. Clear grades alone give {rightGpa}</>}</span></p>
        <details className="sorter-why">
          <summary className="cap">See why</summary>
          <div className="sorter-lists">
            <section aria-label="Kept"><h4>Kept</h4>{kept.length ? list(kept) : <p className="note">Nothing. Add a line like “CS 146 Data Structures 91%”.</p>}</section>
            <section aria-label="Left out"><h4>Left out</h4>{left.length ? list(left) : <p className="note">Nothing.</p>}</section>
          </div>
          <p className="note">This copy uses sample grades and counts every class the same.</p>
        </details>
      </div>
      <p className="sr" role="status">{spoken}</p>
    </div>
  );
}
