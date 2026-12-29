import { staysOverlap, type Stay } from "./stays.ts";

/** A model of two browser tabs of one guest booking at once. Each step runs one line of book() for one tab. */
export type Tab = "A" | "B";
export type Line = "lock" | "check" | "insert" | "unlock" | "return";
export type Row = { tab: Tab; stay: Stay };
export type Request = {
  stay: Stay;
  /** The line this request is on. Null until its first turn. */
  line: Line | null;
  waiting: boolean;
  /** What this tab saw when it looked. It is not looked up again before the insert. */
  taken: boolean | null;
};
export type Bookings = {
  locking: boolean;
  holder: Tab | null;
  rows: Row[];
  requests: Partial<Record<Tab, Request>>;
  /** The tab whose line ran last. */
  ran: Tab | null;
};

/** The code the steps below act out. */
export const CODE: { line?: Line; text: string }[] = [
  { text: "function book(guest, stay) {" },
  { line: "lock", text: "  lock(guest)" },
  { line: "check", text: "  const taken = overlaps(stay)" },
  { line: "insert", text: "  if (!taken) insert(stay)" },
  { line: "unlock", text: "  unlock(guest)" },
  { line: "return", text: "  return { booked: !taken }" },
  { text: "}" },
];
const LINES: Line[] = ["lock", "check", "insert", "unlock", "return"];

export const empty = (locking: boolean): Bookings => ({ locking, holder: null, rows: [], requests: {}, ran: null });
export const other = (tab: Tab): Tab => (tab === "A" ? "B" : "A");
export const isActive = (request?: Request) => request !== undefined && request.line !== "return";
export const isRunning = ({ requests }: Bookings) => isActive(requests.A) || isActive(requests.B);
export const isDoubleBooked = ({ rows }: Bookings) => rows.length === 2 && staysOverlap(rows[0].stay, rows[1].stay);

/** Takes back a tab's request, with its row and its lock. A refusal in the other tab was about that row, so it goes too. */
export function withdraw(state: Bookings, tab: Tab): Bookings {
  const rest = state.requests[other(tab)];
  const refused = rest?.line === "return" && rest.taken;
  return {
    ...state,
    holder: state.holder === tab ? null : state.holder,
    rows: state.rows.filter((row) => row.tab !== tab),
    requests: { [tab]: undefined, [other(tab)]: refused ? undefined : rest },
  };
}

/** Presses Book in one tab. It may join while the other tab's request is still running. */
export function press(state: Bookings, tab: Tab, stay: Stay): Bookings {
  if (isActive(state.requests[tab])) return state;
  const clean = withdraw(state, tab);
  return { ...clean, requests: { ...clean.requests, [tab]: { stay, line: null, waiting: false, taken: null } } };
}

/** The tabs take turns, one line each. A tab waiting for a held lock misses its turn. */
export function nextTurn({ requests, holder, ran }: Bookings): Tab | null {
  const canRun = (tab: Tab) => isActive(requests[tab]) && !(requests[tab]?.waiting && holder);
  const first = ran ? other(ran) : "A";
  return [first, other(first)].find(canRun) ?? null;
}

export function step(state: Bookings): Bookings {
  const tab = nextTurn(state);
  const request = tab && state.requests[tab];
  if (!tab || !request) return state;

  const lines = state.locking ? LINES : LINES.filter((line) => line !== "lock" && line !== "unlock");
  const line = request.waiting ? "lock" : lines[request.line ? lines.indexOf(request.line) + 1 : 0];
  const move = (change: Partial<Request>, rest: Partial<Bookings> = {}): Bookings =>
    ({ ...state, ...rest, ran: tab, requests: { ...state.requests, [tab]: { ...request, line, ...change } } });

  switch (line) {
    case "lock": return state.holder ? move({ waiting: true }) : move({ waiting: false }, { holder: tab });
    case "check": return move({ taken: state.rows.some((row) => staysOverlap(row.stay, request.stay)) });
    case "insert": return move({}, request.taken ? {} : { rows: [...state.rows, { tab, stay: request.stay }] });
    case "unlock": return move({}, { holder: null });
    case "return": return move({});
  }
}

/** Runs every request to its end. */
export function finish(state: Bookings): Bookings {
  while (nextTurn(state)) state = step(state);
  return state;
}
