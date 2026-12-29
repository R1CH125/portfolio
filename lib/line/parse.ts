import { clip } from "./library.ts";

/** Where a piece of code starts: its line, counted from 1, and its position in the text. */
type Place = { line: number; at: number };

export type Expression = Place &
  (
    | { type: "literal"; value: number | string | boolean }
    | { type: "name"; name: string }
    | { type: "group"; value: Expression }
    | { type: "member"; of: Expression; name: string }
    | { type: "call"; callee: Expression; args: Expression[] }
    | { type: "unary"; op: "!" | "-"; value: Expression }
    | { type: "binary"; op: BinaryOp; left: Expression; right: Expression }
    | { type: "choose"; test: Expression; yes: Expression; no: Expression }
  );
export type Statement = Place &
  (
    | { type: "const"; name: string; annotation?: TypeName; value: Expression }
    | { type: "return"; value: Expression }
    | { type: "if"; test: Expression; then: Statement[]; otherwise: Statement[] }
  );
/** A type as it was written. The type checker decides whether it exists. */
export type TypeName = { name: string; line: number };
export type FunctionNode = { name: string; params: { name: string; type: TypeName }[]; returns: TypeName; body: Statement[]; line: number };

/** A problem in the code itself, found before it runs. */
export class CodeError extends Error {
  readonly line: number;
  constructor(message: string, line: number) {
    super(message);
    this.line = line;
  }
}

/* Limits that keep any input fast to read and safe to walk with recursion. */
const MAX_LENGTH = 5000;
const MAX_TOKENS = 1000;
const MAX_DEPTH = 60;

/** Higher numbers bind tighter. */
const PRECEDENCE = { "||": 1, "&&": 2, "===": 3, "!==": 3, "<": 4, ">": 4, "<=": 4, ">=": 4, "+": 5, "-": 5, "*": 6, "/": 6, "%": 6 } as const;
export type BinaryOp = keyof typeof PRECEDENCE;
const isBinaryOp = (text: string): text is BinaryOp => Object.hasOwn(PRECEDENCE, text);

const USED_WORDS = new Set(["const", "if", "else", "return", "function", "true", "false"]);
const UNUSED_WORDS = new Set("let var for while do switch case default break continue class extends super this new delete typeof instanceof in of void throw try catch finally async await yield import export enum interface type null".split(" "));
/** Words from the list above that JavaScript still allows as names. */
const ALLOWED_AS_NAMES = new Set(["of", "type", "async"]);
const isReserved = (word: string) => USED_WORDS.has(word) || (UNUSED_WORDS.has(word) && !ALLOWED_AS_NAMES.has(word));

const SIGNS = new Set([...Object.keys(PRECEDENCE), "!", "?", ":", ";", ",", ".", "(", ")", "{", "}", "="]);
const notHere = (text: string) => `'${text}' is real TypeScript, but this box only reads a small part of it: const, if and return.`;

/* Reading the text into words, numbers, strings and signs. */

type Token = Place & { kind: "number" | "string" | "name" | "sign" | "end"; text: string };

/** One group for each kind of token, in the order tokenize() reads them. */
const TOKEN = new RegExp(
  [
    /(\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)/,
    /((?:(?:0|[1-9]\d*(?:_\d+)*)(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)/,
    /("(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*')/,
    /([\p{ID_Start}_$][\p{ID_Continue}$]*)/u,
    /(\/\*|["'`])/,
    /(=>|[=!]==?|[<>]=|&&|\|\||\?\?|\?\.(?!\d)|\*\*|\+\+|--|[-+*/%&|]=|[-+*/%<>!?:;,.(){}=[\]&|^~@#])/,
  ].map((part) => part.source).join("|"),
  "yu",
);
const UNCLOSED: Record<string, string> = {
  "/*": "'*/' expected.",
  "`": "Backtick strings are real TypeScript, but this box only reads \"text\" or 'text'.",
};

function tokenize(source: string): Token[] {
  if (source.length > MAX_LENGTH) throw new CodeError(`That is more than the box holds: ${MAX_LENGTH} characters.`, 1);
  const tokens: Token[] = [];
  let line = 1;
  let at = 0;
  while (at < source.length) {
    TOKEN.lastIndex = at;
    const match = TOKEN.exec(source);
    if (!match) throw new CodeError(strangeCharacter(source, at), line);
    const [text, , number, string, name, unclosed, sign] = match;
    const add = (kind: Token["kind"]) => tokens.push({ kind, text, line, at });
    if (unclosed) throw new CodeError(UNCLOSED[unclosed] ?? "Unterminated string literal.", line);
    if (number) {
      if (/[\p{ID_Continue}$.]/u.test(source.charAt(at + text.length))) throw new CodeError("This number can't be read. Write it like 12 or 0.5.", line);
      add("number");
    }
    if (string) add("string");
    if (name) add("name");
    if (sign) {
      if (!SIGNS.has(sign)) throw new CodeError(sign === "==" || sign === "!=" ? `Use '${sign}=' to compare, not '${sign}'.` : notHere(sign), line);
      add("sign");
    }
    if (tokens.length > MAX_TOKENS) throw new CodeError("That is more code than the box holds.", line);
    line += text.split("\n").length - 1;
    at += text.length;
  }
  return [...tokens, { kind: "end", text: "", line, at }];
}

function strangeCharacter(source: string, at: number): string {
  const character = String.fromCodePoint(source.codePointAt(at) ?? 0);
  if (/[“”‘’]/.test(character)) return `${character} is a curly quote. Code needs a straight one: " or '.`;
  const visible = /[\p{L}\p{N}\p{P}\p{S}]/u.test(character);
  return `Unexpected character ${visible ? `'${character}'` : `U+${(character.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}`}.`;
}

const ESCAPES: Record<string, string> = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", v: "\v", "0": "\0", "\n": "" };

function unquote({ text, line }: Token): string {
  return text.slice(1, -1).replace(/\\(?:u\{([\da-f]+)\}|u([\da-f]{4})|x([\da-f]{2})|([\s\S]))/giu, (_, long?: string, short?: string, byte?: string, letter = "") => {
    const hex = long ?? short ?? byte;
    const code = parseInt(hex ?? "", 16);
    if (hex ? code > 0x10ffff : /[ux]/.test(letter)) throw new CodeError("This \\ escape can't be read.", line);
    return hex ? String.fromCodePoint(code) : (ESCAPES[letter] ?? letter);
  });
}

/* Reading the tokens into a syntax tree. */

class Parser {
  private readonly tokens: Token[];
  private next = 0;
  private depth = 0;

  constructor(source: string) {
    this.tokens = tokenize(source);
  }

  program(): FunctionNode {
    const { line, kind } = this.peek();
    if (kind === "end") throw new CodeError("The box is empty. It needs a function.", 1);
    if (!this.take("function")) throw new CodeError("The code has to start with 'function'.", line);
    const name = this.name("Function name");
    const params = this.params();
    if (!this.take(":")) throw new CodeError("Say what the function returns, like ': number' after the ')'.", this.lastLine());
    const returns = this.typeName("Return type");
    if (!this.is("{")) throw this.expected("{");
    const body = this.block(new Set(params.map((param) => param.name)));
    const extra = this.peek();
    if (extra.kind !== "end") throw new CodeError(extra.text === "}" ? "There is one '}' too many." : "Only one function fits in this box.", extra.line);
    return { name, params, returns, body, line };
  }

  single(): Expression {
    const expression = this.expression();
    this.take(";");
    const extra = this.peek();
    if (extra.kind !== "end") throw extra.text === "=" ? this.expected("===") : new CodeError(`Unexpected ${extra.kind === "string" ? `string ${clip(extra.text)}` : `'${clip(extra.text)}'`}.`, extra.line);
    return expression;
  }

  private peek(): Token {
    return this.tokens[this.next];
  }
  /** Something missing is reported on the line it is missing from, not on the line that follows. */
  private lastLine(): number {
    return this.tokens[Math.max(0, this.next - 1)].line;
  }
  private is(text: string): boolean {
    const token = this.peek();
    return token.text === text && (token.kind === "sign" || token.kind === "name");
  }
  private take(text: string): Token | null {
    return this.is(text) ? this.tokens[this.next++] : null;
  }
  private need(text: string): Token {
    const token = this.take(text);
    if (!token) throw this.expected(text);
    return token;
  }
  private expected(text: string): CodeError {
    return this.is("=") ? new CodeError("Use '===' to compare. '=' only works in a const.", this.peek().line) : new CodeError(`'${text}' expected.`, this.lastLine());
  }
  /** Refuses code nested so deeply that walking it could overflow the stack. */
  private deeper<T>(read: () => T): T {
    if (++this.depth > MAX_DEPTH) throw new CodeError("This is nested too deeply for the box.", this.peek().line);
    const result = read();
    this.depth--;
    return result;
  }

  private name(what: string): string {
    const { kind, text, line } = this.peek();
    if (kind !== "name") throw new CodeError(`${what} expected.`, this.lastLine());
    if (isReserved(text)) throw new CodeError(`'${text}' can't be used as a name.`, line);
    this.next++;
    return text;
  }
  private typeName(what: string): TypeName {
    const { kind, text, line } = this.peek();
    if (kind !== "name") throw new CodeError(`${what} expected.`, this.lastLine());
    this.next++;
    return { name: text, line };
  }
  /** Reads `item, item)`, up to and including the bracket. */
  private list<T>(item: () => T): T[] {
    const items: T[] = [];
    while (!this.is(")")) {
      items.push(item());
      if (!this.take(",")) break;
    }
    this.need(")");
    return items;
  }
  private params(): FunctionNode["params"] {
    this.need("(");
    const names = new Set<string>();
    return this.list(() => {
      const name = this.name("Parameter name");
      if (names.has(name)) throw new CodeError(`Duplicate identifier '${clip(name)}'.`, this.lastLine());
      names.add(name);
      if (!this.take(":")) throw new CodeError(`Parameter '${clip(name)}' needs a type, like '${clip(name)}: number'.`, this.lastLine());
      return { name, type: this.typeName("Type") };
    });
  }

  /** Reads `{ ... }`. `declared` holds the names already taken in this scope. */
  private block(declared = new Set<string>()): Statement[] {
    this.need("{");
    const body: Statement[] = [];
    while (!this.take("}")) {
      if (this.peek().kind === "end") throw new CodeError("'}' expected.", this.lastLine());
      if (this.take(";")) continue;
      const statement = this.statement();
      if (statement.type === "const") {
        if (declared.has(statement.name)) throw new CodeError(`Cannot redeclare block-scoped variable '${clip(statement.name)}'.`, statement.line);
        declared.add(statement.name);
      }
      body.push(statement);
    }
    return body;
  }
  /** The body of an if or else: a block, or one statement without braces. */
  private branch(): Statement[] {
    if (this.is("{")) return this.block();
    const statement = this.statement();
    if (statement.type === "const") throw new CodeError("'const' declarations can only be declared inside a block.", statement.line);
    return [statement];
  }
  private statement(): Statement {
    return this.deeper(() => {
      const { line, text, kind } = this.peek();
      if (this.take("const")) return this.constant();
      if (this.take("return")) return this.returned();
      if (this.take("if")) return this.condition();
      throw new CodeError(kind === "name" && UNUSED_WORDS.has(text) ? notHere(text) : "Each statement has to start with const, if or return.", line);
    });
  }
  private constant(): Statement {
    const { line, at } = this.tokens[this.next - 1];
    const name = this.name("Name");
    const annotation = this.take(":") ? this.typeName("Type") : undefined;
    if (!this.take("=")) throw new CodeError("'const' declarations must be initialized.", this.lastLine());
    const value = this.expression();
    this.endStatement();
    return { type: "const", name, annotation, value, line, at };
  }
  private returned(): Statement {
    const { line, at } = this.tokens[this.next - 1];
    if (this.peek().line > line && !this.is("}")) throw new CodeError("The value has to start on the same line as 'return'.", line);
    const value = this.expression();
    this.endStatement();
    return { type: "return", value, line, at };
  }
  private condition(): Statement {
    const { line, at } = this.tokens[this.next - 1];
    this.need("(");
    const test = this.expression();
    this.need(")");
    const then = this.branch();
    return { type: "if", test, then, otherwise: this.take("else") ? this.branch() : [], line, at };
  }
  /** A statement ends at a semicolon, a closing brace or a new line. */
  private endStatement(): void {
    const { kind, line } = this.peek();
    if (this.take(";") || this.is("}") || kind === "end") return;
    if (line === this.lastLine() || this.is("=")) throw this.expected(";");
  }

  private expression(): Expression {
    return this.deeper(() => {
      const test = this.binary(1);
      const mark = this.take("?");
      if (!mark) return test;
      const yes = this.expression();
      this.need(":");
      return { type: "choose", test, yes, no: this.expression(), line: mark.line, at: mark.at };
    });
  }
  /** Reads operators that bind at least as tightly as `least`, left to right. */
  private binary(least: number): Expression {
    let left = this.unary();
    for (;;) {
      const { kind, text: op, line, at } = this.peek();
      if (kind !== "sign" || !isBinaryOp(op) || PRECEDENCE[op] < least) return left;
      this.next++;
      left = { type: "binary", op, left, right: this.binary(PRECEDENCE[op] + 1), line, at };
    }
  }
  private unary(): Expression {
    const { line, at } = this.peek();
    const op = this.take("!") ? "!" : this.take("-") ? "-" : null;
    return op ? this.deeper(() => ({ type: "unary", op, value: this.unary(), line, at })) : this.postfix();
  }
  private postfix(): Expression {
    let node = this.primary();
    for (;;) {
      const { line, at } = this.peek();
      if (this.take(".")) node = { type: "member", of: node, name: this.property(), line, at };
      else if (this.take("(")) node = { type: "call", callee: node, args: this.list(() => this.expression()), line, at };
      else return node;
    }
  }
  private property(): string {
    const { kind, text } = this.peek();
    if (kind !== "name") throw new CodeError("Property name expected after the '.'.", this.lastLine());
    this.next++;
    return text;
  }
  private primary(): Expression {
    const token = this.peek();
    const { kind, text, line, at } = token;
    if (this.take("(")) {
      const value = this.expression();
      this.need(")");
      return { type: "group", value, line, at };
    }
    if (kind === "sign" || kind === "end") throw new CodeError("Expression expected.", kind === "end" ? this.lastLine() : line);
    if (kind === "name" && UNUSED_WORDS.has(text) && !ALLOWED_AS_NAMES.has(text)) throw new CodeError(notHere(text), line);
    if (kind === "name" && isReserved(text) && text !== "true" && text !== "false") throw new CodeError("Expression expected.", line);
    this.next++;
    if (kind === "number") return { type: "literal", value: Number(text.replaceAll("_", "")), line, at };
    if (kind === "string") return { type: "literal", value: unquote(token), line, at };
    if (text === "true" || text === "false") return { type: "literal", value: text === "true", line, at };
    return { type: "name", name: text, line, at };
  }
}

/** Reads one function. Throws a CodeError at the first thing it can't read. */
export const parse = (source: string): FunctionNode => new Parser(source).program();
/** Reads one expression, such as a test. */
export const parseExpression = (source: string): Expression => new Parser(source).single();

function childrenOf(node: Expression | Statement): (Expression | Statement)[] {
  switch (node.type) {
    case "literal":
    case "name": return [];
    case "member": return [node.of];
    case "call": return [node.callee, ...node.args];
    case "binary": return [node.left, node.right];
    case "choose": return [node.test, node.yes, node.no];
    case "if": return [node.test, ...node.then, ...node.otherwise];
    case "group":
    case "unary":
    case "const":
    case "return": return [node.value];
  }
}

/** Every name that some code reads, for the review. */
export function namesIn(...nodes: (Expression | Statement)[]): Set<string> {
  const names = new Set<string>();
  const visit = (node: Expression | Statement) => {
    if (node.type === "name") names.add(node.name);
    childrenOf(node).forEach(visit);
  };
  nodes.forEach(visit);
  return names;
}
