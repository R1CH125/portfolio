import assert from "node:assert/strict";
import { test } from "node:test";
import { checkTypes, CodeError, evaluate, parse, parseExpression, RunError, show, type Value } from "./lang.ts";

const body = (code: string, params = "n: number", returns = "number") => `function f(${params}): ${returns} {\n${code}\n}`;
/** Runs `f(n)` for a function with this body. */
const run = (code: string, call = "f(1)", params?: string): Value => evaluate(parseExpression(call), parse(body(code, params)));
const value = (expression: string): Value => evaluate(parseExpression(expression), parse(body("return n;")));

/** The message and line of the CodeError that `act` throws. */
function problem(act: () => unknown): string {
  try {
    act();
  } catch (error) {
    assert.ok(error instanceof CodeError, String(error));
    return `${error.line}: ${error.message}`;
  }
  return "no problem";
}
const parseProblem = (code: string) => problem(() => parse(code));
const typeProblem = (code: string, params?: string, returns?: string) => problem(() => checkTypes(parse(body(code, params, returns))));

test("operators bind and group as they do in JavaScript", () => {
  const cases: [string, Value][] = [
    ["2 + 3 * 4", 14], ["(2 + 3) * 4", 20], ["10 - 4 - 3", 3], ["24 / 4 / 2", 3], ["17 % 5 * 2", 4], ["-2 * -3", 6], ["- -2", 2],
    ["1 + 1 === 2", true], ["1 < 2 && 3 < 2", false], ["true || false && false", true], ["!true || true", true], ["!(true || true)", false],
    ["false ? 1 : true ? 2 : 3", 2], ["1 < 2 ? 1 : 2", 1], ["0.1 + 0.2", 0.1 + 0.2], ["1_000 + .5 + 1e2", 1100.5], ["Math.max(1, 5, 3) - Math.abs(-2)", 3], ["1 !== 1", false],
  ];
  for (const [expression, want] of cases) assert.equal(value(expression), want, expression);
});

test("&& and || only run the side they need", () => {
  assert.equal(value("true || nope"), true);
  assert.equal(value("false && nope"), false);
});

test("strings keep their escapes", () => {
  assert.equal(value(String.raw`"a\tb\n\"c\" \\ \u0041 \x42 \u{1F600}"`), 'a\tb\n"c" \\ A B 😀');
  assert.equal(value(`'it\\'s' + " ok"`), "it's ok");
  assert.equal(value(`"// not a comment".length`), 16);
  assert.equal(value(`"b" > "a"`), true);
  assert.equal(problem(() => parseExpression(String.raw`"\u12"`)), "1: This \\ escape can't be read.");
  assert.equal(problem(() => parseExpression(String.raw`"\u{110000}"`)), "1: This \\ escape can't be read.");
});

test("a word inside a string is never read as code", () => {
  assert.equal(value(`"return" + ")"`), "return)");
  assert.match(parseProblem(`function f(n: number): string { return "x" ")" }`), /';' expected/);
});

test("a const belongs to its own block", () => {
  assert.equal(run("const a = 1;\nif (n > 0) { const a = 5; const b = a; if (b > 9) return 0; }\nreturn a;"), 1);
  assert.equal(run("if (n > 5) return 1; else if (n > 0) return 2; else return 3;"), 2);
  assert.match(typeProblem("if (n > 0) { const a = 1; }\nreturn a;"), /^3: Cannot find name 'a'/);
  assert.equal(typeProblem("const a = b;\nconst b = 1;\nreturn a;"), "2: Block-scoped variable 'b' used before its declaration.");
  assert.throws(() => run("const a = b;\nconst b = 1;\nreturn a;"), /Cannot access 'b' before initialization/);
  assert.equal(parseProblem(body("const n = 1;\nreturn n;")), "2: Cannot redeclare block-scoped variable 'n'.");
});

test("statements end where JavaScript ends them", () => {
  assert.equal(run("const a = 1\nconst b = 2\nreturn a + b"), 3);
  assert.equal(run("return n;;"), 1);
  assert.equal(parseProblem(body("const a = 1 const b = 2;\nreturn a;")), "2: ';' expected.");
  assert.equal(parseProblem(body("return\nn;")), "2: The value has to start on the same line as 'return'.");
});

test("parse errors name the line and what is missing", () => {
  const cases: [string, string][] = [
    ["", "1: The box is empty. It needs a function."],
    ["// nothing yet", "1: The box is empty. It needs a function."],
    ["const f = 1;", "1: The code has to start with 'function'."],
    ["function f(n: number): number {\n  return n;", "2: '}' expected."],
    ["function f(n: number): number {\n  return (n + 1;\n}", "2: ')' expected."],
    ["function f(n: number): number {\n  return n +;\n}", "2: Expression expected."],
    ["function f(n: number): number {\n  return n;\n}\n}", "4: There is one '}' too many."],
    ["function f(n: number): number {\n  return n;\n}\nfunction g(): number { return 1; }", "4: Only one function fits in this box."],
    ["function f(n): number { return n; }", "1: Parameter 'n' needs a type, like 'n: number'."],
    ["function f(n: number) { return n; }", "1: Say what the function returns, like ': number' after the ')'."],
    ["function f(a: number, a: number): number { return a; }", "1: Duplicate identifier 'a'."],
    ["function if(): number { return 1; }", "1: 'if' can't be used as a name."],
    [body('/* two\nlines */ return "open;'), "3: Unterminated string literal."],
    [body("return n; /* open"), "2: '*/' expected."],
    [body("return 3px;"), "2: This number can't be read. Write it like 12 or 0.5."],
    [body("return n == 1;"), "2: Use '===' to compare, not '=='."],
    [body("if (n = 1) return 1;"), "2: Use '===' to compare. '=' only works in a const."],
    [body("n = 2;"), "2: Each statement has to start with const, if or return."],
    [body("if (n > 1) const a = 2;"), "2: 'const' declarations can only be declared inside a block."],
    [body("return n.;"), "2: Property name expected after the '.'."],
    [body("return “hi”;"), `2: “ is a curly quote. Code needs a straight one: " or '.`],
    [body("return n \u200b;"), "2: Unexpected character U+200B."],
  ];
  for (const [code, want] of cases) assert.equal(parseProblem(code), want);
});

test("real TypeScript the box can't read is called that, not an error", () => {
  for (const [word, code] of [["let", "let a = 1;"], ["for", "for (;;) {}"], ["while", "while (true) {}"], ["=>", "return (n) => n;"], ["[", "return [n];"], ["??", "return n ?? 1;"], ["null", "return null;"]]) {
    assert.equal(parseProblem(body(code)), `2: '${word}' is real TypeScript, but this box only reads a small part of it: const, if and return.`);
  }
  assert.match(typeProblem("return undefined;"), /'undefined' is real TypeScript/);
  assert.match(typeProblem("return n.toFixed(2);"), /'.toFixed' is real TypeScript|not callable/);
  assert.match(typeProblem("return Math.random();"), /'Math.random' is real TypeScript/);
  assert.match(typeProblem("return 1;", "n: any"), /'any' is real TypeScript/);
});

test("type errors name the line and suggest the nearest name", () => {
  const cases: [string, string, string, string][] = [
    ["return a.checkin;", "a: Stay", "number", "2: Property 'checkin' does not exist on type 'Stay'. Did you mean 'checkIn'?"],
    ["return nigthly;", "nightly: number", "number", "2: Cannot find name 'nigthly'. Did you mean 'nightly'?"],
    ["return c;", "a: number", "number", "2: Cannot find name 'c'."],
    ["return n;", "n: number", "boolean", "2: Type 'number' is not assignable to type 'boolean'."],
    ["return 1;", "n: nubmer", "number", "1: Cannot find name 'nubmer'. Did you mean 'number'?"],
    ["return n * true;", "n: number", "number", "2: Operator '*' cannot be applied to types 'number' and 'boolean'."],
    ['return n === "1";', "n: number", "boolean", "2: This comparison appears to be unintentional because the types 'number' and 'string' have no overlap."],
    ["if (n > 0) return 1;", "n: number", "number", "1: Not all code paths return a value."],
    ["return Math.abs(n, 1);", "n: number", "number", "2: Expected 1 argument, but got 2."],
    ["return Math.abs(\ntrue);", "n: number", "number", "3: Argument of type 'boolean' is not assignable to parameter of type 'number'."],
    ["return n(1);", "n: number", "number", "2: This expression is not callable. It is a number, not a function."],
    ["return f;", "n: number", "number", "2: 'f' is a function. Call it, like 'f(…)'."],
    ["return stay(1, 2);", "n: number", "Stay", "2: Cannot find name 'stay'."],
    ["const a: string = n;\nreturn a;", "n: number", "string", "2: Type 'number' is not assignable to type 'string'."],
  ];
  for (const [code, params, returns, want] of cases) assert.equal(typeProblem(code, params, returns), want);
});

test("code that fits together passes the type check", () => {
  assert.equal(typeProblem("const total: number = Math.max(n, 1, 2);\nif (!n) { return -total; } else return f(total - 1);"), "no problem");
  assert.equal(typeProblem('return "$" + n;', "n: number", "string"), "no problem");
  assert.equal(typeProblem("return a.checkIn < 3 ? a : a;", "a: Stay", "Stay"), "no problem");
});

test("words every object inherits are treated like any other word", () => {
  for (const word of ["constructor", "__proto__", "toString", "hasOwnProperty", "valueOf"]) {
    assert.match(typeProblem(`return ${word};`), new RegExp(`Cannot find name '${word}'`));
    assert.throws(() => run(`return ${word};`), new RegExp(`${word} is not defined`));
    assert.match(typeProblem("return 1;", `n: ${word}`), /Cannot find name/);
    assert.notEqual(typeProblem(`return a.${word};`, "a: Stay"), "no problem");
    assert.equal(run(`const ${word} = 2;\nreturn ${word};`), 2);
    assert.equal(evaluate(parseExpression(`${word}(4)`), parse(`function ${word}(${word}: number): number { return ${word}; }`)), 4);
  }
});

test("running skips the type check, as a browser does", () => {
  assert.equal(run("return n.nope;"), undefined);
  assert.equal(run("if (n > 5) return 1;"), undefined);
  assert.equal(run('return n + "2" * 3;'), 7);
  assert.equal(run('return n + "2";'), "12");
  assert.throws(() => run("return nope;"), /nope is not defined/);
  assert.throws(() => run("return n.nope.more;"), /Cannot read properties of undefined \(reading 'more'\)/);
  assert.throws(() => run("return n(2);"), /n is not a function/);
});

test("runaway code stops quickly with a RunError", () => {
  const started = performance.now();
  assert.throws(() => run("return f(n + 1);"), (error) => error instanceof RunError && /call stack/.test(error.message));
  assert.throws(() => run("return f(n) + f(n);"), RunError);
  assert.throws(() => run("if (n > 60) return 1;\nreturn f(n + 1) + f(n + 1);"), /ran for too long/);
  assert.throws(() => run('if (n > 90) return "ab";\nconst s = f(n + 1);\nreturn s + s;'), /text grew too long/);
  assert.equal(run("if (n === 0) return 0;\nreturn n + f(n - 1);", "f(100)"), 5050);
  assert.ok(performance.now() - started < 500);
});

test("values are shown the way they look in code", () => {
  assert.deepEqual(["3", 3, undefined, NaN, { checkIn: 1, checkOut: 4 }].map((each) => show(each)), ['"3"', "3", "undefined", "NaN", "{ checkIn: 1, checkOut: 4 }"]);
});
