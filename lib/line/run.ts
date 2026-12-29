import { clip, MATH, own, type Helpers, type Value } from "./library.ts";
import type { BinaryOp, Expression, FunctionNode, Statement } from "./parse.ts";

/** The code was readable, but running it failed. */
export class RunError extends Error {}

/* Limits that stop runaway code long before the browser notices it. */
const MAX_STEPS = 20_000;
const MAX_DEPTH = 600;
const MAX_TEXT = 10_000;

const UNSET = Symbol("a const whose line has not run yet");
type Scope = Map<string, Value | typeof UNSET>;
type Call = (args: Value[]) => Value;

/** Objects turn into text before arithmetic, as they do in JavaScript. */
const plain = (value: Value) => (typeof value === "object" ? String(value) : value);

function add(a: Value, b: Value): Value {
  const [left, right] = [plain(a), plain(b)];
  if (typeof left !== "string" && typeof right !== "string") return Number(left) + Number(right);
  const text = `${left}${right}`;
  if (text.length > MAX_TEXT) throw new RunError("the text grew too long, so it was stopped");
  return text;
}
/** Two strings compare by letter. Anything else compares as numbers. */
function isBelow(a: Value, b: Value, orEqual: boolean): boolean {
  const [left, right] = [plain(a), plain(b)];
  if (typeof left === "string" && typeof right === "string") return orEqual ? left <= right : left < right;
  return orEqual ? Number(left) <= Number(right) : Number(left) < Number(right);
}

const OPERATIONS: Record<Exclude<BinaryOp, "&&" | "||">, (a: Value, b: Value) => Value> = {
  "===": (a, b) => a === b,
  "!==": (a, b) => a !== b,
  "<": (a, b) => isBelow(a, b, false),
  ">": (a, b) => isBelow(b, a, false),
  "<=": (a, b) => isBelow(a, b, true),
  ">=": (a, b) => isBelow(b, a, true),
  "+": add,
  "-": (a, b) => Number(a) - Number(b),
  "*": (a, b) => Number(a) * Number(b),
  "/": (a, b) => Number(a) / Number(b),
  "%": (a, b) => Number(a) % Number(b),
};

class Runner {
  private readonly fn: FunctionNode;
  private readonly helpers: Helpers;
  /** The scope of the test itself. The helpers can be called only from here. */
  private readonly outside: Scope = new Map();
  private steps = 0;
  private depth = 0;

  constructor(fn: FunctionNode, helpers: Helpers) {
    this.fn = fn;
    this.helpers = helpers;
  }

  run(node: Expression, scope = this.outside): Value {
    if (++this.steps > MAX_STEPS) throw new RunError("it ran for too long, so it was stopped");
    return this.deeper(() => this.valueOf(node, scope));
  }

  /** Counts how deep the run is nested. A failed run is over, so only success has to count back down. */
  private deeper<T>(run: () => T): T {
    if (++this.depth > MAX_DEPTH) throw new RunError("Maximum call stack size exceeded");
    const result = run();
    this.depth--;
    return result;
  }

  private valueOf(node: Expression, scope: Scope): Value {
    switch (node.type) {
      case "literal": return node.value;
      case "group": return this.run(node.value, scope);
      case "name": return this.name(node.name, scope);
      case "member": return this.member(this.run(node.of, scope), node.name);
      case "call": return this.callable(node.callee, scope)(node.args.map((arg) => this.run(arg, scope)));
      case "unary": return node.op === "!" ? !this.run(node.value, scope) : -Number(this.run(node.value, scope));
      case "choose": return this.run(this.run(node.test, scope) ? node.yes : node.no, scope);
      case "binary": {
        const left = this.run(node.left, scope);
        if (node.op === "&&") return left && this.run(node.right, scope);
        if (node.op === "||") return left || this.run(node.right, scope);
        return OPERATIONS[node.op](left, this.run(node.right, scope));
      }
    }
  }

  private name(name: string, scope: Scope): Value {
    const value = scope.get(name);
    if (value === UNSET) throw new RunError(`Cannot access '${clip(name)}' before initialization`);
    if (scope.has(name)) return value;
    if (name === this.fn.name || name === "Math" || own(this.helpers, name)) throw new RunError(`'${clip(name)}' can only be called in this box`);
    throw new RunError(`${clip(name)} is not defined`);
  }

  private member(of: Value, name: string): Value {
    if (of === undefined) throw new RunError(`Cannot read properties of undefined (reading '${clip(name)}')`);
    if (typeof of === "string" && name === "length") return of.length;
    if (typeof of === "object" && Object.hasOwn(of, name)) return of[name];
    if (name in Object(of)) throw new RunError(`'.${name}' doesn't work in this box`);
    return undefined;
  }

  private callable(callee: Expression, scope: Scope): Call {
    if (callee.type === "member" && callee.of.type === "name" && callee.of.name === "Math" && !scope.has("Math")) {
      const math = own(MATH, callee.name);
      if (math) return (args) => math.run(...args.map(Number));
      throw new RunError(callee.name in Math ? `'Math.${callee.name}' doesn't work in this box` : `Math.${clip(callee.name)} is not a function`);
    }
    if (callee.type === "name" && !scope.has(callee.name)) {
      if (callee.name === this.fn.name) return (args) => this.call(args);
      const helper = scope === this.outside ? own(this.helpers, callee.name) : undefined;
      if (helper) return (args) => helper.run(...args);
    }
    this.run(callee, scope);
    throw new RunError(`${callee.type === "name" ? clip(callee.name) : "This expression"} is not a function`);
  }

  private call(args: Value[]): Value {
    const scope: Scope = new Map(this.fn.params.map((param, i) => [param.name, args[i]]));
    return this.deeper(() => this.block(this.fn.body, scope))?.value;
  }

  /** Runs a block. Gives back the returned value in an object, or nothing if the block ended without a return. */
  private block(body: Statement[], outer: Scope): { value: Value } | undefined {
    const scope: Scope = new Map(outer);
    for (const statement of body) if (statement.type === "const") scope.set(statement.name, UNSET);
    for (const statement of body) {
      if (statement.type === "return") return { value: this.run(statement.value, scope) };
      if (statement.type === "const") scope.set(statement.name, this.run(statement.value, scope));
      if (statement.type === "if") {
        const branch = this.run(statement.test, scope) ? statement.then : statement.otherwise;
        const returned = this.deeper(() => this.block(branch, scope));
        if (returned) return returned;
      }
    }
  }
}

/** Runs an expression that calls the function, the way a browser would: types are not checked. */
export const evaluate = (node: Expression, fn: FunctionNode, helpers: Helpers = {}): Value => new Runner(fn, helpers).run(node);
