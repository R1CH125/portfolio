// The changes that can go down the line, the faults that can hide in them, and what each station checks.
// Nothing here touches the page. The browser station is in components/line/screen.ts.
import { readGrades } from "../grades.ts";
import type { Paint } from "../iso.ts";
import type { Stay } from "../stays.ts";
import type { StationId } from "../stations.ts";
import { checkExpression, checkTypes, clip, CodeError, evaluate, namesIn, parse, parseExpression, RunError, show, type Expression, type FunctionNode, type Helpers, type Value } from "./lang.ts";

export type ItemId = "stays" | "refund" | "grades" | "own";
export type Fault = "none" | "plan" | "syntax" | "type" | "logic" | "ui" | "review";

/** The small form each change comes with. */
export type Screen = { heading: string; field: string; input: "text" | "number" | "file"; button: string };
/** What the "ui" fault breaks on the screen. */
export type ScreenFault = "wide" | "unlabelled" | "freshKeys";

export type Change = {
  id: ItemId;
  /** "edited" once a visitor has typed in the box. */
  fault: Fault | "edited";
  title: string;
  code: string;
  tests: string[];
  /** The examples it was meant to meet, whatever happened to the tests since. */
  plan: string[];
  screen: Screen & { broken: ScreenFault | null };
};
/** Why a station sent a change back. `plain` says it again for people who don't write code. `results` has one entry per test; `screen` means the drawn screen shows it. */
export type Problem = { text: string; plain?: string; line?: number; results?: boolean[]; screen?: boolean };
export type Check = (change: Change) => Problem | null;

/** An example of the right answer, and what people meet if the code answers `got` instead. */
type Example = { test: string; harm: (got: Value) => string };
type Swap = [find: string, replace: string];
export type Item = {
  label: string;
  app: string;
  title: string;
  color: Paint;
  code: string;
  spec: Example[];
  screen: Screen;
  /** What the button on the screen runs. Your own change runs its first test instead. */
  press?: string;
  /** What this item calls the faults that differ from item to item. */
  names: Partial<Record<Fault, string>>;
  /** Missing from your own change, where visitors write the code and the tests. */
  faults?: { type: Swap; logic: Swap; ui: ScreenFault; uiHarm: string };
};

const dollars = (amount: number) => `$${Number(Math.abs(amount).toFixed(2)) || Math.abs(amount)}`;

/** Compares what a guest should settle with what the changed code makes of it. */
const settlesWrong = (guest: string, should: string) => (got: Value) => {
  const actual = typeof got !== "number" || !Number.isFinite(got) ? `the code answers ${clip(show(got))}` : got === 0 ? "nothing happens" : got > 0 ? `is charged ${dollars(got)}` : `gets ${dollars(got)} back`;
  return `A guest who ${guest} should ${should}, but ${actual}.`;
};

export const ITEMS: Record<ItemId, Item> = {
  stays: {
    label: "Double bookings", app: "CheckInn", title: "Stop a guest booking two hotels for one night", color: "tomato",
    code: `function staysOverlap(a: Stay, b: Stay): boolean {\n  return a.checkIn < b.checkOut && b.checkIn < a.checkOut;\n}`,
    spec: [
      { test: "staysOverlap(stay(1, 4), stay(3, 7)) === true", harm: () => "A guest can hold two hotels for the same night." },
      { test: "staysOverlap(stay(1, 4), stay(4, 8)) === false", harm: () => "A guest leaving one hotel on day 4 can’t book the next hotel from day 4." },
      { test: "staysOverlap(stay(0, 9), stay(3, 5)) === true", harm: () => "A guest can book a short stay in the middle of a longer one." },
    ],
    screen: { heading: "Santorini, 3 nights", field: "Check in", input: "text", button: "Book this stay" },
    press: "staysOverlap(stay(1, 4), stay(3, 7))",
    names: { type: "Misspelled field", logic: "Off by one day", ui: "Too wide for a phone" },
    faults: { type: ["a.checkIn", "a.checkin"], logic: ["b.checkIn < a", "b.checkIn <= a"], ui: "wide", uiHarm: "On a phone, part of the Book button is off the screen." },
  },
  refund: {
    label: "Trip refunds", app: "CheckInn", title: "Settle only the difference when a trip changes", color: "marigold",
    code: `function owed(paid: number, nights: number, nightly: number): number {\n  return nights * nightly - paid;\n}`,
    spec: [
      { test: "owed(720, 5, 240) === 480", harm: settlesWrong("adds two nights", "pay $480 more") },
      { test: "owed(720, 2, 240) === -240", harm: settlesWrong("drops a night", "get $240 back") },
      { test: "owed(720, 3, 240) === 0", harm: settlesWrong("changes nothing", "pay nothing") },
    ],
    screen: { heading: "Change your trip", field: "Nights", input: "number", button: "Confirm change" },
    press: "owed(720, 2, 240)",
    names: { type: "Misspelled name", logic: "Charge instead of refund", ui: "Double click refunds twice" },
    faults: { type: ["nights * nightly", "nights * nigthly"], logic: ["nights * nightly - paid", "Math.abs(nights * nightly - paid)"], ui: "freshKeys", uiHarm: "A guest who drops a night and double-clicks is refunded twice." },
  },
  grades: {
    label: "Grade reader", app: "4pointO", title: "Read grades from a Canvas screenshot", color: "cobalt",
    code: `function keepGrade(line: Line): boolean {\n  return line.hasClass && (line.hasPercent || line.letterAlone);\n}`,
    spec: [
      { test: `keepGrade(line("CS 146 Data Structures 91.4%")) === true`, harm: () => "A clear grade goes missing." },
      { test: `keepGrade(line("Total 93.2%")) === false`, harm: () => "“Total 93.2%” is saved as if it were a class, so the GPA is wrong." },
      { test: `keepGrade(line("PHYS 50 Physics A")) === false`, harm: () => "The A in “Physics A” is saved as a grade." },
      { test: `keepGrade(line("MATH 129A\\tB+")) === true`, harm: () => "A letter grade in its own column goes missing." },
    ],
    screen: { heading: "Add your grades", field: "Grades screenshot", input: "file", button: "Read grades" },
    press: `keepGrade(line("CS 146 Data Structures 91.4%"))`,
    names: { type: "Misspelled field", logic: "Skips the class check", ui: "Unlabelled upload" },
    faults: { type: ["line.hasClass", "line.hasclass"], logic: ["line.hasClass && (line.hasPercent || line.letterAlone)", "line.hasPercent || line.letterAlone"], ui: "unlabelled", uiHarm: "A student using a screen reader isn’t told what the upload box is for." },
  },
  own: {
    label: "Your own", app: "Yours", title: "Split a bill", color: "rose",
    code: `function split(bill: number, people: number): number {\n  return bill / people;\n}`,
    spec: ["split(90, 3) === 30", "split(50, 2) === 25"].map((test) => ({ test, harm: () => "" })),
    screen: { heading: "", field: "Amount", input: "number", button: "Go" },
    names: {},
  },
};

/** Every fault, with its name. A fault without one is named by the item: see `names`. */
export const FAULTS: readonly (readonly [fault: Fault, name?: string])[] = [
  ["none", "Nothing"], ["plan", "No goal"], ["syntax", "Missing bracket"], ["type"], ["logic"], ["ui"], ["review", "Deleted test"],
];

/** Builds a change from an item, with one fault placed in its real code, tests, plan or screen. */
export function build(id: ItemId, fault: Fault = "none"): Change {
  const { title, code, spec, screen, faults } = ITEMS[id];
  const examples = spec.map((example) => example.test);
  const change: Change = { id, fault, title, code, tests: examples, plan: examples, screen: { ...screen, broken: null } };
  if (!faults) return { ...change, fault: "none" };
  switch (fault) {
    case "none": return change;
    case "plan": return { ...change, plan: [], tests: [] };
    case "syntax": return { ...change, code: code.replace(/\n}$/, "") };
    case "type": return { ...change, code: code.replace(...faults.type) };
    case "logic": return { ...change, code: code.replace(...faults.logic) };
    case "ui": return { ...change, screen: { ...screen, broken: faults.ui } };
    case "review": {
      const wrong = code.replace(...faults.logic);
      return { ...change, code: wrong, tests: examples.filter((test) => runTest(wrong, test).ok) };
    }
  }
}

/** Keeps a very long list of tests from freezing the page. */
const MAX_TESTS = 20;

/* What the tests can call. */

const stay = (checkIn: Value, checkOut: Value) => ({ checkIn, checkOut }) satisfies Record<keyof Stay, Value>;

/** Reads one line with the real parser: as it is, then behind a known class so a grade shows up on any line. */
function readLine(text: string) {
  const grade = readGrades(`CS 1 ${text}`).found[0]?.grade;
  const hasPercent = grade?.includes("%") ?? false;
  return { hasClass: readGrades(text).lines[0]?.kind === "class", hasPercent, letterAlone: grade !== undefined && !hasPercent };
}

const HELPERS: Helpers = {
  stay: { params: ["number", "number"], returns: "Stay", run: stay },
  line: { params: ["string"], returns: "Line", run: (text) => readLine(String(text).slice(0, 200)) },
};

/** Swaps in the tests a visitor typed. They are also the goal, unless the change still has the one it came with. */
export function withTests(change: Change, tests: string[]): Change {
  const { spec, faults } = ITEMS[change.id];
  const keepsGoal = faults && spec.length === change.plan.length && spec.every(({ test }, i) => test === change.plan[i]);
  return { ...change, tests, plan: keepsGoal ? change.plan : tests };
}

/* Running the tests. */

export type TestResult =
  | { ok: true }
  /** `felt` is false when the answer is wrong on paper but behaves the same, such as undefined in place of false. */
  | { ok: false; kind: "wrong"; text: string; got: Value; felt: boolean }
  | { ok: false; kind: "crash"; text: string; error: string }
  | { ok: false; kind: "unreadable"; text: string };

type Attempt<T> = { value: T; error?: undefined } | { error: CodeError | RunError };

/** Runs something that can fail because of what a visitor typed. Any other error is a bug and is thrown on. */
function attempt<T>(run: () => T): Attempt<T> {
  try {
    return { value: run() };
  } catch (error) {
    if (error instanceof CodeError || error instanceof RunError) return { error };
    throw error;
  }
}

/** Runs one test against the code. A test is any expression that should be true, usually `call === answer`. */
export function runTest(code: string, test: string): TestResult {
  const node = attempt(() => parseExpression(test));
  if (node.error) return { ok: false, kind: "unreadable", text: `The test “${clip(test)}” can’t be read. ${node.error.message}` };
  const fn = attempt(() => parse(code));
  if (fn.error) return { ok: false, kind: "crash", text: "The tests can’t start, because the code can’t be read.", error: fn.error.message };
  return judge(test, node.value, fn.value);
}

function judge(test: string, node: Expression, fn: FunctionNode): TestResult {
  const { asks, call, answer } = readTest(test, node, fn);
  const run = attempt(() => ({ got: evaluate(call, fn, HELPERS), want: answer ? evaluate(answer, fn, HELPERS) : true }));
  if (run.error) return { ok: false, kind: "crash", text: `${clip(asks)} crashed: ${run.error.message}.`, error: run.error.message };
  const { got, want } = run.value;
  if (answer ? got === want : got) return { ok: true };
  return { ok: false, kind: "wrong", text: answer ? explain(asks, got, want) : `${clip(asks)} is not true.`, got, felt: typeof want !== "boolean" || Boolean(got) !== want };
}

/** The tests that ran and got the right answer. */
export const passingTests = ({ code, tests }: Change): string[] => tests.slice(0, MAX_TESTS).filter((test) => runTest(code, test).ok);

/** Splits `call === answer` into its two sides, whichever way round it was written. */
function readTest(test: string, node: Expression, fn: FunctionNode): { asks: string; call: Expression; answer?: Expression } {
  const whole = test.trim().replace(/;$/, "");
  if (node.type !== "binary" || node.op !== "===") return { asks: whole, call: node };
  const callsLeft = namesIn(node.left).has(fn.name);
  if (!callsLeft && !namesIn(node.right).has(fn.name)) return { asks: whole, call: node };
  const [left, right] = [test.slice(0, node.at).trim(), test.slice(node.at + 3).trim().replace(/;$/, "")];
  return callsLeft ? { asks: left, call: node.left, answer: node.right } : { asks: right, call: node.right, answer: node.left };
}

function explain(asks: string, got: Value, want: Value): string {
  if (Number.isNaN(got) && Number.isNaN(want)) return `${clip(asks)} gave NaN, and NaN never equals anything, not even NaN.`;
  if (typeof got === "object" && typeof want === "object") return `${clip(asks)} gave an object, and two separate objects are never ===.`;
  return `${clip(asks)} should be ${clip(show(want))}, but it gave ${clip(show(got))}.`;
}

/** Runs the code behind the button on the screen: its answer, or why it stopped. */
export function pressButton(change: Change): { answer?: Value; crash?: string } {
  const fn = attempt(() => parse(change.code));
  if (fn.error) return { crash: fn.error.message };
  const press = ITEMS[change.id].press ?? change.tests[0];
  const node = press === undefined ? undefined : attempt(() => parseExpression(press));
  if (!node || node.error) return {};
  const run = attempt(() => evaluate(readTest(press ?? "", node.value, fn.value).call, fn.value, HELPERS));
  return run.error ? { crash: run.error.message } : { answer: run.value };
}

/* What each station checks. */

const squeeze = (text: string) => text.replace(/\s/g, "");
const onLine = ({ message, line }: CodeError): Problem => ({ text: `Line ${line}: ${message}`, line });

/** Finds the first thing in the code that `check` refuses. */
function findIn(code: string, check: (fn: FunctionNode) => void): Problem | null {
  const { error } = attempt(() => check(parse(code)));
  return error instanceof CodeError ? onLine(error) : null;
}

function inPlainWords(message: string): string {
  const missing = /'([)}])' expected\.$/.exec(message)?.[1];
  return missing ? `The code can’t be read, because a closing ${missing === "}" ? "bracket" : "parenthesis"} is missing.` : "The code can’t be read, so nothing can run it.";
}

/** Tests are code too, so they are type checked. Ones that can't be read are left to the unit tests. */
function mistypedTest(change: Change): Problem | null {
  const fn = parse(change.code);
  for (const test of change.tests.slice(0, MAX_TESTS)) {
    const node = attempt(() => parseExpression(test));
    if (node.error) continue;
    const { error } = attempt(() => checkExpression(node.value, fn, HELPERS));
    if (error) return { text: `In the test “${clip(test)}”: ${error.message}` };
  }
  return null;
}

/** Every station that can work without a page. Each gives back null when the change passes. */
export const CODE_CHECKS = {
  plan(change) {
    if (!change.title.trim()) return { text: "It has no name, so nobody knows what it is for." };
    return change.plan.length ? null : { text: "Nothing says when this is done. It needs at least one example of the right answer." };
  },
  write(change) {
    const problem = findIn(change.code, () => {});
    return problem && { ...problem, plain: inPlainWords(problem.text) };
  },
  types: (change) => findIn(change.code, checkTypes) ?? mistypedTest(change),
  units({ code, tests }) {
    if (!tests.length) return { text: "There are no tests to run.", results: [false] };
    if (tests.length > MAX_TESTS) return { text: `That is ${tests.length} tests, and this station runs ${MAX_TESTS} at most.`, results: [false] };
    const runs = tests.map((test) => runTest(code, test));
    const failed = runs.find((run) => !run.ok);
    return failed && !failed.ok ? { text: failed.text, results: runs.map((run) => run.ok) } : null;
  },
  review(change) {
    const read = attempt(() => parse(change.code));
    if (read.error) return { text: "The code can’t be read, so it can’t be reviewed." };
    const fn = read.value;
    if (!change.tests.length) return { text: "It comes with no tests." };
    const kept = new Set(change.tests.map(squeeze));
    const lost = change.plan.find((example) => !kept.has(squeeze(example)));
    if (lost) return { text: `The plan asks for ${clip(lost)}, but no test checks that.` };
    const used = namesIn(...fn.body);
    const idle = fn.params.find((param) => !used.has(param.name));
    return idle ? { text: `Nothing uses “${clip(idle.name)}”. Either the code forgot it or it shouldn’t be there.` } : null;
  },
} satisfies Partial<Record<StationId, Check>>;

/** What people meet when a change goes live, worked out by running what was shipped. */
export function consequences(change: Change, screenProblem: string | null): string[] {
  if (CODE_CHECKS.write(change)) return ["The page doesn’t load at all."];
  const { spec, faults } = ITEMS[change.id];
  const examples: Example[] = faults ? spec : change.tests.slice(0, MAX_TESTS).map((test) => ({ test, harm: () => "" }));
  const problems: string[] = [];
  let ran = 0;
  for (const { test, harm } of examples) {
    const result = runTest(change.code, test);
    if (!result.ok && result.kind === "unreadable") continue;
    ran++;
    if (result.ok) continue;
    if (result.kind === "crash") return [faults ? `Pressing the button does nothing. The code stops with “${result.error}”.` : result.text];
    if (result.felt) problems.push(harm(result.got) || result.text);
  }
  if (screenProblem) problems.push(change.fault === "ui" && faults ? faults.uiHarm : screenProblem);
  if (problems.length) return [...new Set(problems)];
  if (!ran) return ["Nobody knows whether it works, because no test ran."];
  return change.tests.length ? [] : ["It works today, but it has no tests, so nothing will notice when it breaks."];
}
