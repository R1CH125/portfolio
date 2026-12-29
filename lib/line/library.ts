// What code in the box can use, shared by the type checker and the interpreter.

export type Type = "number" | "string" | "boolean" | "Stay" | "Line";
export type Value = number | string | boolean | undefined | { readonly [field: string]: Value };
export type Signature = { params: Type[]; returns: Type };
/** Functions that the tests can call and the code in the box cannot. */
export type Helpers = Record<string, Signature & { run: (...args: Value[]) => Value }>;

export const FIELDS: Record<Type, Record<string, Type>> = {
  number: {},
  string: { length: "number" },
  boolean: {},
  Stay: { checkIn: "number", checkOut: "number" },
  Line: { hasClass: "boolean", hasPercent: "boolean", letterAlone: "boolean" },
};
export const TYPES = Object.keys(FIELDS) as Type[];

/** Each Math function and how many numbers it takes. */
export const MATH: Record<string, { takes: number | "any"; run: (...numbers: number[]) => number }> = {
  abs: { takes: 1, run: Math.abs },
  round: { takes: 1, run: Math.round },
  floor: { takes: 1, run: Math.floor },
  ceil: { takes: 1, run: Math.ceil },
  trunc: { takes: 1, run: Math.trunc },
  sqrt: { takes: 1, run: Math.sqrt },
  pow: { takes: 2, run: Math.pow },
  min: { takes: "any", run: Math.min },
  max: { takes: "any", run: Math.max },
};

/** Looks up a visitor's word without ever finding something inherited, such as `constructor`. */
export const own = <T>(table: Record<string, T>, word: string): T | undefined => (Object.hasOwn(table, word) ? table[word] : undefined);

/** Real names that would be wrong to call unknown. */
const REAL_NAMES = new Set("undefined NaN Infinity Number String Boolean Array Object Date JSON Promise Map Set RegExp Error Intl BigInt Symbol console window document parseInt parseFloat isNaN isFinite fetch alert globalThis".split(" "));
const REAL_TYPES = new Set("any unknown never void object null undefined bigint symbol Number String Boolean Array Object Date Map Set Promise Record Partial Function".split(" "));

export const isRealName = (word: string) => REAL_NAMES.has(word);
export const isRealType = (word: string) => REAL_TYPES.has(word);

/** Shortens text for a message without cutting an emoji in half. */
export function clip(text: string, most = 60): string {
  const letters = Array.from(text.slice(0, most * 2 + 2));
  return letters.length > most ? `${letters.slice(0, most).join("")}…` : text;
}

/** Writes a value the way it would look in code. */
export function show(value: Value): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value !== "object") return String(value);
  return `{ ${Object.entries(value).map(([field, inner]) => `${field}: ${show(inner)}`).join(", ")} }`;
}
