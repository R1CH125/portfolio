import { clip, FIELDS, isRealName, isRealType, MATH, own, TYPES, type Helpers, type Signature, type Type } from "./library.ts";
import { CodeError, type Expression, type FunctionNode, type Statement, type TypeName } from "./parse.ts";

/** The type of each name in reach. `null` marks a const whose line has not been reached yet. */
type Scope = Map<string, Type | null>;
type Node<Kind extends Expression["type"]> = Extract<Expression, { type: Kind }>;

const fail = (message: string, line: number): never => {
  throw new CodeError(message, line);
};

/** How many letters have to change to turn one word into the other. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const above = row;
    row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(above[j] + 1, row[j - 1] + 1, above[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return row[b.length];
}

/** Suggests a name only when the typed word is long enough for the match to mean something. */
function suggest(word: string, options: Iterable<string>): string {
  const allowed = Math.min(2, Math.floor(word.length * 0.4));
  const near = [...options]
    .filter((option) => Math.abs(option.length - word.length) <= allowed)
    .map((option) => ({ option, steps: distance(word.toLowerCase(), option.toLowerCase()) }))
    .filter(({ steps }) => steps <= allowed)
    .sort((a, b) => a.steps - b.steps)[0];
  return near ? ` Did you mean '${clip(near.option)}'?` : "";
}

function resolve({ name, line }: TypeName): Type {
  const type = TYPES.find((known) => known === name);
  if (type) return type;
  if (isRealType(name)) return fail(`'${name}' is real TypeScript, but this box only has ${TYPES.slice(0, -1).join(", ")} and ${TYPES.at(-1)}.`, line);
  return fail(`Cannot find name '${clip(name)}'.${suggest(name, TYPES)}`, line);
}

class Checker {
  private readonly functions: Record<string, Signature>;
  constructor(functions: Record<string, Signature>) {
    this.functions = functions;
  }

  typeOf(node: Expression, scope: Scope): Type {
    switch (node.type) {
      case "literal": return typeof node.value as "number" | "string" | "boolean";
      case "group": return this.typeOf(node.value, scope);
      case "name": return this.name(node, scope);
      case "member": return this.member(node, scope);
      case "call": return this.call(node, scope);
      case "unary": return this.unary(node, scope);
      case "binary": return this.binary(node, scope);
      case "choose": return this.choose(node, scope);
    }
  }

  private name({ name, line }: Node<"name">, scope: Scope): Type {
    const type = scope.get(name);
    if (type) return type;
    if (type === null) return fail(`Block-scoped variable '${clip(name)}' used before its declaration.`, line);
    if (own(this.functions, name)) return fail(`'${clip(name)}' is a function. Call it, like '${clip(name)}(…)'.`, line);
    if (name === "Math") return fail("'Math' needs a function after it, like 'Math.abs(…)'.", line);
    return this.unknownName(name, scope, line);
  }
  private unknownName(name: string, scope: Scope, line: number): never {
    if (isRealName(name)) return fail(`'${name}' is real TypeScript, but this box doesn't have it.`, line);
    return fail(`Cannot find name '${clip(name)}'.${suggest(name, [...scope.keys(), ...Object.keys(this.functions), "Math"])}`, line);
  }

  private member({ of, name, line }: Node<"member">, scope: Scope): Type {
    if (isMath(of, scope)) return fail(own(MATH, name) ? `'Math.${name}' is a function. Call it, like 'Math.${name}(…)'.` : unknownMath(name), line);
    const type = this.typeOf(of, scope);
    const field = own(FIELDS[type], name);
    if (field) return field;
    if (isBuiltIn(type, name)) return fail(`'.${name}' is real TypeScript, but this box doesn't have it.`, line);
    return fail(`Property '${clip(name)}' does not exist on type '${type}'.${suggest(name, Object.keys(FIELDS[type]))}`, line);
  }

  private call({ callee, args, line }: Node<"call">, scope: Scope): Type {
    const { params, returns } = this.signature(callee, args.length, scope, line);
    if (params.length !== args.length) return fail(`Expected ${params.length} ${params.length === 1 ? "argument" : "arguments"}, but got ${args.length}.`, line);
    args.forEach((arg, i) => {
      const got = this.typeOf(arg, scope);
      if (got !== params[i]) fail(`Argument of type '${got}' is not assignable to parameter of type '${params[i]}'.`, arg.line);
    });
    return returns;
  }
  private signature(callee: Expression, count: number, scope: Scope, line: number): Signature {
    if (callee.type === "member" && isMath(callee.of, scope)) {
      const { takes } = own(MATH, callee.name) ?? fail(unknownMath(callee.name), line);
      return { params: Array<Type>(takes === "any" ? count : takes).fill("number"), returns: "number" };
    }
    if (callee.type === "name" && !scope.has(callee.name)) return own(this.functions, callee.name) ?? this.unknownName(callee.name, scope, line);
    return fail(`This expression is not callable. It is a ${this.typeOf(callee, scope)}, not a function.`, line);
  }

  private unary({ op, value, line }: Node<"unary">, scope: Scope): Type {
    const type = this.typeOf(value, scope);
    if (op === "!") return "boolean";
    return type === "number" ? type : fail(`'-' needs a number here, but this is a ${type}.`, line);
  }
  private choose({ test, yes, no, line }: Node<"choose">, scope: Scope): Type {
    this.typeOf(test, scope);
    const a = this.typeOf(yes, scope);
    const b = this.typeOf(no, scope);
    return a === b ? a : fail(`Both answers have to be the same type here, but one is a ${a} and the other is a ${b}.`, line);
  }
  private binary({ op, left, right, line }: Node<"binary">, scope: Scope): Type {
    const a = this.typeOf(left, scope);
    const b = this.typeOf(right, scope);
    const clash = () => fail(`Operator '${op}' cannot be applied to types '${a}' and '${b}'.`, line);
    switch (op) {
      case "&&":
      case "||": return a === b ? a : fail(`Both sides of '${op}' have to be the same type here, but one is a ${a} and the other is a ${b}.`, line);
      case "===":
      case "!==": return a === b ? "boolean" : fail(`This comparison appears to be unintentional because the types '${a}' and '${b}' have no overlap.`, line);
      case "+": return a === "string" || b === "string" ? "string" : a === "number" && b === "number" ? "number" : clash();
      case "<":
      case ">":
      case "<=":
      case ">=": return a === b && (a === "number" || a === "string") ? "boolean" : clash();
      default: return a === "number" && b === "number" ? "number" : clash();
    }
  }

  /** Checks a block and says whether every path through it returns. */
  block(body: Statement[], outer: Scope, returns: Type): boolean {
    const scope: Scope = new Map(outer);
    for (const statement of body) if (statement.type === "const") scope.set(statement.name, null);
    let done = false;
    for (const statement of body) done = this.statement(statement, scope, returns) || done;
    return done;
  }
  private statement(statement: Statement, scope: Scope, returns: Type): boolean {
    const assign = (got: Type, want: Type) => got === want || fail(`Type '${got}' is not assignable to type '${want}'.`, statement.line);
    switch (statement.type) {
      case "const": {
        const type = this.typeOf(statement.value, scope);
        if (statement.annotation) assign(type, resolve(statement.annotation));
        scope.set(statement.name, type);
        return false;
      }
      case "return": return assign(this.typeOf(statement.value, scope), returns);
      case "if": {
        this.typeOf(statement.test, scope);
        const then = this.block(statement.then, scope, returns);
        const otherwise = this.block(statement.otherwise, scope, returns);
        return then && otherwise;
      }
    }
  }
}

const isMath = (node: Expression, scope: Scope) => node.type === "name" && node.name === "Math" && !scope.has("Math");
const unknownMath = (name: string) => (name in Math ? `'Math.${name}' is real TypeScript, but this box only has Math.${Object.keys(MATH).join(", ")}.` : `Property '${clip(name)}' does not exist on type 'Math'.${suggest(name, Object.keys(MATH))}`);

/** Whether real TypeScript has this member, such as `.toFixed` on a number. */
export function isBuiltIn(type: Type, name: string): boolean {
  const prototypes: Partial<Record<Type, object>> = { number: Number.prototype, string: String.prototype, boolean: Boolean.prototype };
  return name in (prototypes[type] ?? Object.prototype) && !name.startsWith("__");
}

const signatureOf = (fn: FunctionNode): Signature => ({ params: fn.params.map((param) => resolve(param.type)), returns: resolve(fn.returns) });

/** Throws a CodeError at the first type that doesn't fit. */
export function checkTypes(fn: FunctionNode): void {
  const signature = signatureOf(fn);
  const scope: Scope = new Map(fn.params.map((param, i) => [param.name, signature.params[i]]));
  if (!new Checker({ [fn.name]: signature }).block(fn.body, scope, signature.returns)) fail("Not all code paths return a value.", fn.line);
}

/** Checks an expression that calls the function from outside, such as a test. */
export const checkExpression = (node: Expression, fn: FunctionNode, helpers: Helpers): Type => new Checker({ ...helpers, [fn.name]: signatureOf(fn) }).typeOf(node, new Map());
