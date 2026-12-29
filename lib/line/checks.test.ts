import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { settle } from "../refund.ts";
import type { StationId } from "../stations.ts";
import { build, CODE_CHECKS, consequences, FAULTS, ITEMS, passingTests, pressButton, runTest, withTests, type Change, type Check, type Fault, type ItemId } from "./checks.ts";
import { evaluate, parse, parseExpression } from "./lang.ts";

const IDS: ItemId[] = ["stays", "refund", "grades"];
const own = (code: string, tests: string[] = []): Change => ({ ...build("own"), fault: "edited", code, tests, plan: tests });

/** Stands in for the browser station, which needs a page. It only knows about the fault placed on the screen. */
const browser: Check = (change) => (change.screen.broken ? { text: change.screen.broken, screen: true } : null);
const LINE: [StationId, Check][] = [
  ["plan", CODE_CHECKS.plan], ["write", CODE_CHECKS.write], ["types", CODE_CHECKS.types], ["units", CODE_CHECKS.units], ["browser", browser], ["review", CODE_CHECKS.review],
];
const caughtBy = (change: Change, without?: StationId) => LINE.find(([id, check]) => id !== without && check(change))?.[0];
const shipped = (change: Change) => consequences(change, browser(change)?.text ?? null);

test("each fault is caught by the station meant for it, and a clean change passes them all", () => {
  const expected: Record<Fault, StationId | undefined> = { none: undefined, plan: "plan", syntax: "write", type: "types", logic: "units", ui: "browser", review: "review" };
  for (const id of IDS) for (const [fault] of FAULTS) assert.equal(caughtBy(build(id, fault)), expected[fault], `${id} ${fault}`);
  assert.equal(caughtBy(build("own")), undefined);
});

test("every fault really changes the item, and has a name", () => {
  for (const id of IDS) for (const [fault, name] of FAULTS) {
    assert.ok(name ?? ITEMS[id].names[fault], `${id} ${fault}`);
    if (fault !== "none") assert.notDeepEqual({ ...build(id, fault), fault: "none" }, build(id), `${id} ${fault}`);
  }
});

test("shipping a fault has the consequence that running the code shows", () => {
  const page = ["The page doesn’t load at all."];
  const untested = ["It works today, but it has no tests, so nothing will notice when it breaks."];
  const expected: Record<string, Partial<Record<Fault, string[]>>> = {
    stays: {
      type: ["A guest can hold two hotels for the same night.", "A guest can book a short stay in the middle of a longer one."],
      logic: ["A guest leaving one hotel on day 4 can’t book the next hotel from day 4."],
      ui: ["On a phone, part of the Book button is off the screen."],
    },
    refund: {
      type: ["Pressing the button does nothing. The code stops with “nigthly is not defined”."],
      logic: ["A guest who drops a night should get $240 back, but is charged $240."],
      ui: ["A guest who drops a night and double-clicks is refunded twice."],
    },
    grades: {
      type: ["A clear grade goes missing.", "A letter grade in its own column goes missing."],
      logic: ["“Total 93.2%” is saved as if it were a class, so the GPA is wrong."],
      ui: ["A student using a screen reader isn’t told what the upload box is for."],
    },
  };
  for (const id of IDS) {
    assert.deepEqual(shipped(build(id)), []);
    assert.deepEqual(shipped(build(id, "syntax")), page);
    assert.deepEqual(shipped(build(id, "plan")), untested);
    assert.deepEqual(shipped(build(id, "review")), expected[id].logic);
    for (const fault of ["type", "logic", "ui"] as const) assert.deepEqual(shipped(build(id, fault)), expected[id][fault], `${id} ${fault}`);
  }
});

test("the code in the box is the code behind the case studies", () => {
  assert.ok(readFileSync(new URL("../stays.ts", import.meta.url), "utf8").replaceAll("\r", "").includes(ITEMS.stays.code));
  const owed = parse(ITEMS.refund.code);
  for (const paid of [0, 240, 720]) for (const nights of [1, 2, 3, 9]) {
    const { kind, amount } = settle(paid, nights, 240);
    const signed = kind === "refund" ? -amount : amount;
    assert.equal(evaluate(parseExpression(`owed(${paid}, ${nights}, 240)`), owed), signed);
  }
});

test("an edited refund says what the guest really gets", () => {
  const ship = (body: string) => shipped({ ...build("refund"), fault: "edited", code: `function owed(paid: number, nights: number, nightly: number): number {\n  return ${body};\n}` });
  assert.deepEqual(ship("0"), ["A guest who adds two nights should pay $480 more, but nothing happens.", "A guest who drops a night should get $240 back, but nothing happens."]);
  assert.deepEqual(ship("nights * nightly - paid - 0.5")[2], "A guest who changes nothing should pay nothing, but gets $0.5 back.");
  assert.match(ship("paid / 0")[0], /but the code answers Infinity\.$/);
});

test("tests can be written either way round, and messages show both answers", () => {
  const code = ITEMS.own.code;
  const say = (line: string) => { const result = runTest(code, line); return result.ok ? "ok" : result.text; };
  assert.equal(say("split(90, 3) === 30"), "ok");
  assert.equal(say("30===split(90,3);"), "ok");
  assert.equal(say("split(90, 3) > 29"), "ok");
  assert.equal(say("31 === split(90, 3)"), "split(90, 3) should be 31, but it gave 30.");
  assert.equal(say('split(90, 3) === "30"'), 'split(90, 3) should be "30", but it gave 30.');
  assert.equal(say("(split(90, 3) === 31)"), "(split(90, 3) === 31) is not true.");
  assert.equal(say("split(0, 0) === 0 / 0"), "split(0, 0) gave NaN, and NaN never equals anything, not even NaN.");
  assert.equal(say("split(90, 3"), "The test “split(90, 3” can’t be read. ')' expected.");
  assert.equal(say("splt(90, 3) === 30"), "splt(90, 3) === 30 crashed: splt is not defined.");
});

test("the type check covers the tests that call the code", () => {
  const change = own(ITEMS.own.code, ["split(90) === 30"]);
  assert.equal(CODE_CHECKS.types(change)?.text, "In the test “split(90) === 30”: Expected 2 arguments, but got 1.");
  const renamed = { ...build("stays"), code: ITEMS.stays.code.replace("staysOverlap", "overlap") };
  assert.match(CODE_CHECKS.types(renamed)?.text ?? "", /Cannot find name 'staysOverlap'/);
});

test("typed tests become the goal of a change that had none, but never replace a goal it came with", () => {
  const typed = ["staysOverlap(stay(1, 4), stay(3, 7)) === true"];
  let change: Change = { ...build("stays", "plan"), fault: "edited" };
  for (const soFar of ["s", "staysOverlap(", ...typed]) change = withTests(change, [soFar]);
  assert.deepEqual(change.plan, typed);
  assert.equal(caughtBy(change), undefined);
  assert.equal(caughtBy(withTests(build("stays"), typed)), "review");
  assert.deepEqual(withTests(build("own"), typed).plan, typed);
});

test("only tests that ran and passed are counted", () => {
  assert.deepEqual(passingTests(own(ITEMS.own.code, ["split(90, 3) === 30", "split(((", "split(9, 3) === 4"])), ["split(90, 3) === 30"]);
  assert.deepEqual(passingTests(own("function", ["split(90, 3) === 30"])), []);
});

test("code that can't be read is also explained in plain words", () => {
  assert.equal(CODE_CHECKS.write(build("stays", "syntax"))?.plain, "The code can’t be read, because a closing bracket is missing.");
  assert.match(CODE_CHECKS.write(own("function split(a: number"))?.plain ?? "", /closing parenthesis|can’t be read/);
});

test("review notices a changed test and a value nobody uses", () => {
  const changed = { ...build("refund"), tests: ["owed(1, 1, 1) === 0"] };
  assert.equal(CODE_CHECKS.review(changed)?.text, "The plan asks for owed(720, 5, 240) === 480, but no test checks that.");
  const idle = own("function split(bill: number, people: number): number {\n  return bill;\n}", ["split(1, 2) === 1"]);
  assert.match(CODE_CHECKS.review(idle)?.text ?? "", /Nothing uses “people”/);
});

test("the same wrong answer is reported once", () => {
  assert.deepEqual(shipped(own(ITEMS.own.code, ["split(9, 3) === 4", "split(9, 3) === 4"])), ["split(9, 3) should be 4, but it gave 3."]);
});

test("your own change with no test that runs makes no claim about working", () => {
  for (const tests of [[], ["split("]]) assert.deepEqual(shipped(own(ITEMS.own.code, tests)), ["Nobody knows whether it works, because no test ran."]);
});

/* Visitors type into the box live, so nothing they type may crash, hang or read as nonsense. */

/** A small repeatable random number generator, so a failure can be run again. */
function randomFrom(seed: number) {
  return (below: number) => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return Math.floor((seed / 0x80000000) * below);
  };
}
const SCRAPS = `( ) { } ; , . : ? ! - + * / % < > = === && || " ' \` \\ \\u // /* */ 0 9e999 .5 const if else return function true let null undefined NaN Math Math.max f constructor __proto__ toString valueOf prototype stay line Stay number string any 😀 é \u200b \ud800 ‘ [ ] => # @ $`.split(" ").concat("\n", "\t", " ", "\0");

function everyMessage(change: Change): string[] {
  const texts = Object.values(CODE_CHECKS).map((check) => check(change)?.text);
  return [...texts, ...consequences(change, null), pressButton(change).crash].filter((text) => text !== undefined);
}
function assertReadable(change: Change) {
  const started = performance.now();
  const messages = everyMessage({ ...change, tests: change.tests.filter((line) => line.trim()) });
  const took = performance.now() - started;
  const input = JSON.stringify([change.code, change.tests]).slice(0, 400);
  assert.ok(took < 400, `${took}ms for ${input}`);
  for (const text of messages) assert.ok(text.length < 330 && !/\[object|\[native|\(\.*\w*\) => |“”|should be (.*), but it gave \1\.$/.test(text), `${text}\n${input}`);
}

test("random edits never crash, hang or give a broken message", () => {
  const random = randomFrom(7);
  const mangle = (text: string) => {
    for (let edits = 1 + random(4); edits > 0; edits--) {
      const at = random(text.length + 1);
      text = text.slice(0, at) + (random(3) ? SCRAPS[random(SCRAPS.length)] : "") + text.slice(at + (random(2) ? random(8) : 0));
    }
    return text;
  };
  for (let round = 0; round < 6000; round++) {
    const change = build([...IDS, "own" as const][random(4)], "none");
    const tests = random(3) ? change.tests : change.tests.map(mangle);
    assertReadable({ ...change, fault: "edited", code: mangle(change.code), tests });
  }
});

test("random scraps never crash, hang or give a broken message", () => {
  const random = randomFrom(11);
  const scraps = (most: number) => Array.from({ length: random(most) }, () => SCRAPS[random(SCRAPS.length)]).join(random(2) ? " " : "");
  for (let round = 0; round < 4000; round++) {
    const body = random(2) ? `function f(n: number): number { return ${scraps(12)} }` : scraps(40);
    assertReadable(own(body, [`f(1) === ${scraps(4)}`, scraps(8)]));
  }
});

test("very long and very deep input is refused or finished quickly", () => {
  const wrap = (expression: string) => `function f(n: number): number { return ${expression}; }`;
  const many = (text: string, times: number) => text.repeat(times);
  const inputs = [
    many("a", 1e6), many("(", 1e5), many(" ", 1e6), many("\n", 4999), many('"', 4999), many("/*", 2400), many("\\", 4000), wrap(many("9", 4000)),
    ...[50, 200, 1500].flatMap((times) => [
      wrap(many("(", times) + "n" + many(")", times)), wrap(many("!", times) + "n"), wrap(many("- ", times) + "n"), wrap("n" + many(" + n", times)), wrap("n" + many(".a", times)), wrap("n" + many("(1)", times)),
      wrap(many("n ? 1 : ", times) + "n"), wrap(many("f(", times) + "n" + many(")", times)), `function f(n: number): number { ${many("if (n) ", times)} return 1; }`, `function f(n: number): number { ${many("if (n) {", times)}`, `function f(n: number): number { return f(n${many(" + 1", times)}) + f(n); }`,
    ]),
  ];
  for (const input of inputs) {
    assertReadable(own(input, ["f(1) === 1"]));
    assertReadable(own(ITEMS.own.code, [input.replace(/\n/g, " ")]));
  }
  assertReadable(own("function f(n: number): number { if (n > 99) return 1; return f(n + 1) + f(n + 1); }", Array<string>(5000).fill("f(1) === 1")));
});

test("checking a normal change takes far less than a frame", () => {
  const change = build("grades");
  everyMessage(change);
  const started = performance.now();
  for (let i = 0; i < 100; i++) everyMessage(change);
  assert.ok((performance.now() - started) / 100 < 5);
});
