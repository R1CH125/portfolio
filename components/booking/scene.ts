import { at, box, front, poly, shadow, INK, PAINT, type Paint, type Point3 } from "@/lib/iso";
import { isDoubleBooked, type Bookings, type Tab } from "@/lib/booking";
import { sharedNights, type Stay } from "@/lib/stays";

/** The guest's nights as a board seen from above: u is the night, v comes toward the viewer. */
export const DAYS = 8;
export const FIRST_NIGHT = 7; // April 7
const CELL = 31, DEPTH = 36, BOARD = 24, BRICK = 27, POST = -50;
const LANE: Record<Tab, number> = { A: 64, B: 122 };
const HOVER: Record<Tab, number> = { A: 70, B: 108 };
const TAB_PAINT: Record<Tab, Paint> = { A: "marigold", B: "cobalt" };
export const VIEW = "-52 -240 456 322";

/** What each night on the board shows: a tab is looking at it, or it is booked twice. */
type Night = "free" | "taken" | "double" | null;

export function nightStates(state: Bookings): Night[] {
  const { rows, requests } = state;
  const inStay = (stay: Stay, night: number) => night >= stay.checkIn && night < stay.checkOut;
  const looking = (["A", "B"] as const).flatMap((tab) => (requests[tab]?.line === "check" ? requests[tab] : []));
  return Array.from({ length: DAYS }, (_, night) => {
    const owners = rows.filter((row) => inStay(row.stay, night)).length;
    if (owners === 2) return "double";
    if (!looking.some((request) => inStay(request.stay, night))) return null;
    return owners ? "taken" : "free";
  });
}

const NIGHT_FILL = { free: "#4DB37E", taken: "#FF7A5E", double: "#EC4B2F" };

export function board(nights: Night[]) {
  const cells = nights.map((night, i) => {
    const u = i * CELL, fill = night ? NIGHT_FILL[night] : i % 2 ? "#3B7362" : "#2F6354";
    return poly([[u, 0, BOARD], [u + CELL, 0, BOARD], [u + CELL, DEPTH, BOARD], [u, DEPTH, BOARD]], fill)
      + front(u, DEPTH, BOARD, `${night === "double" ? `<path d="M0 0h${CELL}v${BOARD}H0z" fill="#C93519"/>` : ""}<text x="${CELL / 2}" y="17.5" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">${i + FIRST_NIGHT}</text>`);
  }).join("");
  const post = box(POST, 4, 0, 30, 28, BOARD, "steel");
  return shadow(0, 0, CELL * DAYS, DEPTH, BOARD, "#E8D2D0") + shadow(POST, 4, 30, 28, BOARD, "#E8D2D0")
    + box(0, 0, 0, CELL * DAYS, DEPTH, BOARD, "pine") + cells + post;
}

/** A stay as a brick, one cell long for each night. rise lifts one end, for a brick that leans on another. */
export function brick(tab: Tab, hotel: string, nights: number, lean: Lean) {
  const length = nights * CELL, slope = lean.slope;
  const lift = (u: number) => (slope < 0 ? -slope * (length - u) : slope * u);
  const corner = (u: number, v: number, z: number): Point3 => [u, v, z + lift(u)];
  const [top, left, right] = PAINT[TAB_PAINT[tab]], V = DEPTH - 6;
  const p = at(0, V, BRICK + lift(0));
  return poly([corner(0, 0, BRICK), corner(length, 0, BRICK), corner(length, V, BRICK), corner(0, V, BRICK)], top)
    + poly([corner(0, 0, 0), corner(0, V, 0), corner(0, V, BRICK), corner(0, 0, BRICK)], left)
    + poly([corner(0, V, 0), corner(length, V, 0), corner(length, V, BRICK), corner(0, V, BRICK)], right)
    + `<g transform="matrix(1,${-0.5 - slope},0,1,${p.x},${p.y})"><text x="${length / 2}" y="19" text-anchor="middle" font-size="17" font-weight="700" fill="${tab === "A" ? INK : "#fff"}">${hotel}</text></g>`;
}

type Lean = { z: number; slope: number };
const FLAT: Lean = { z: 0, slope: 0 };

/** How the second brick comes to rest on the first: flat when most of it is held up, leaning when only its end is. */
export function leanOf(state: Bookings, tab: Tab): Lean {
  if (!isDoubleBooked(state) || state.rows[1].tab !== tab) return FLAT;
  const [under, over] = state.rows.map((row) => row.stay);
  const shared = sharedNights(under, over), nights = over.checkOut - over.checkIn;
  if (shared * 2 > nights) return { z: BRICK, slope: 0 };
  const slope = BRICK / ((nights - shared) * CELL);
  return { z: 0, slope: over.checkIn > under.checkIn ? -slope : slope };
}

type Spot = { u: number; v: number; z: number };

export function brickSpot(state: Bookings, tab: Tab, stay: Stay): Spot {
  const u = stay.checkIn * CELL, request = state.requests[tab];
  if (state.rows.some((row) => row.tab === tab)) return { u, v: 3, z: BOARD + leanOf(state, tab).z };
  const looking = request?.line === "lock" || request?.line === "check" || (request?.line === "insert" && request.taken);
  if (looking && !request?.waiting) return { u, v: 3, z: HOVER[tab] };
  return { u, v: LANE[tab], z: request?.waiting ? 10 : 0 };
}

/** The padlock rides on the brick that holds it, and otherwise sits on its post. */
export function lockSpot(state: Bookings, stays: Record<Tab, Stay>): Spot {
  if (!state.holder) return { u: POST + 2, v: 11, z: BOARD };
  const spot = brickSpot(state, state.holder, stays[state.holder]);
  return { u: spot.u + CELL, v: spot.v + 8, z: spot.z + BRICK };
}

export const padlock = (closed: boolean) =>
  front(3, 7, closed ? 42 : 50, `<path d="M4 26V11a8 8 0 0 1 16 0v${closed ? 15 : 6}" fill="none" stroke="#7C948A" stroke-width="6"/>`)
  + box(0, 0, 0, 30, 14, 25, "rose") + front(0, 14, 25, `<circle cx="15" cy="10" r="4" fill="${INK}"/><path d="M13 11h4v8h-4z" fill="${INK}"/>`);

export const place = ({ u, v, z }: Spot) => { const p = at(u, v, z); return `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; };
