// A small slice of TypeScript: one function made of const, if and return.
// parse() reads it, checkTypes() type checks it and evaluate() runs it. Nothing is passed to eval.
export { CodeError, namesIn, parse, parseExpression, type Expression, type FunctionNode, type Statement } from "./parse.ts";
export { checkExpression, checkTypes } from "./typecheck.ts";
export { evaluate, RunError } from "./run.ts";
export { clip, show, type Helpers, type Type, type Value } from "./library.ts";
