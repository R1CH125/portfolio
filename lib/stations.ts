import { at, box, front, side, rod, shadow, INK, type Paint, type Point3 } from "./iso.ts";

export type StationId = "plan" | "write" | "types" | "units" | "browser" | "review" | "ship";
export type Motion = { u?: number; v?: number; z?: number };
/** `back` stands behind the belt and `over` hangs above it. `move` shifts `over` while it works, for t from 0 to 1. `reach` is how deep it goes when it touches the crate. */
export type Station = { name: string; paint: Paint; lamp: Point3; back: string; over: string; ms: number; move: (t: number) => Motion; reach?: number };

/** Lift a little, drop fast, lean on the crate, let go. */
const press = (depth: number) => (t: number): Motion => {
  if (t < 0.3) return { z: depth * 0.45 * Math.sin((t / 0.3) * Math.PI * 0.5) };
  if (t < 0.42) return { z: depth * (0.45 - 1.45 * ((t - 0.3) / 0.12) ** 2) };
  if (t < 0.66) return { z: -depth };
  const back = (t - 0.66) / 0.34;
  return { z: -depth * (1 - back * back * (3 - 2 * back)) };
};
const taps = (n: number, depth: number) => (t: number): Motion => ({ z: -depth * Math.abs(Math.sin(Math.PI * n * t)) ** 1.6 });
const body = (paint: Paint, h: number, du = 88) => box(-du / 2, -76, 0, du, 62, h, paint);
const arm = (z: number, paint: Paint, v0 = -40, reach = 74) => box(-7, v0, z, 14, reach, 12, paint);
const lamps = (n: number, z: number) => side(-44, -76, z, Array.from({ length: n }, (_, i) => `<circle class="case" cx="${11 + i * 13.3}" cy="0" r="5" fill="#4DB37E"/>`).join(""));

export const STATIONS: Record<StationId, Station> = {
  plan: {
    name: "Plan", paint: "marigold", lamp: [-32, -45, 104],
    back: body("marigold", 104) + front(-30, -14, 94, `<rect width="60" height="50" fill="#fff"/><path d="M8 13h6M8 25h6M8 37h6" stroke="#EC4B2F" stroke-width="6"/><path d="M21 13h30M21 25h24M21 37h28" stroke="${INK}" stroke-width="4"/>`) + box(-16, -56, 104, 32, 32, 34, "chalk") + front(-10, -24, 130, `<path d="M0 6l7 8 13-16" fill="none" stroke="#20925A" stroke-width="5"/>`),
    over: arm(122, "pine", -26, 62) + rod(0, 30, 108, 5, 16, "steel") + box(-19, 11, 96, 38, 38, 12, "marigold"), ms: 620, move: press(13), reach: 13,
  },
  write: {
    name: "Write", paint: "cobalt", lamp: [-32, -45, 92],
    back: body("cobalt", 92) + front(-32, -14, 82, `<rect width="64" height="38" fill="#12342B"/><path d="M8 10h20M14 19h34M14 28h22" stroke="#FFC24A" stroke-width="4"/><path d="M33 10h12M41 28h12" stroke="#fff" stroke-width="4"/>`) + box(-20, -64, 92, 52, 36, 8, "chalk") + box(-16, -62, 100, 48, 36, 8, "chalk"),
    over: arm(146, "pine", -46, 80) + rod(0, 30, 108, 8, 48, "marigold") + `<path d="M-11.3 0 0 21 11.3 0A11.3 5.6 0 0 1-11.3 0Z" transform="translate(30 -93)" fill="#F7EBE8"/><path d="M-3.8 14 0 21 3.8 14Z" transform="translate(30 -93)" fill="${INK}"/>` + rod(0, 30, 156, 8, 9, "rose"),
    ms: 660, move: (t) => ({ u: 15 * Math.sin(t * Math.PI * 6), v: 9 * Math.sin(t * Math.PI * 2), z: -3 }),
  },
  types: {
    name: "Type check", paint: "tomato", lamp: [-32, -45, 146],
    back: body("tomato", 146) + front(-34, -14, 139, `<circle cx="12" cy="13" r="11" fill="#5C140A"/><path d="M28 3h20v20H28z" fill="#5C140A"/><path d="M66 24H52L59 2z" fill="#5C140A"/>`) + box(-22, -52, 146, 18, 18, 18, "cobalt") + rod(16, -40, 146, 9, 16, "marigold")
      + `<g class="gauge-back">${box(-38, -12, 96, 76, 14, 10, "chalk")}</g>`,
    over: box(30, 2, 96, 8, 52, 10, "chalk") + box(-38, 2, 96, 8, 52, 10, "chalk") + box(-38, 54, 96, 76, 10, 10, "chalk"), ms: 640, move: press(38),
  },
  units: {
    name: "Unit tests", paint: "leaf", lamp: [-32, -45, 112],
    back: body("leaf", 112) + side(-44, -76, 74, `<rect x="2.5" width="57" height="20" rx="10" fill="#0B4629"/>`) + front(-32, -14, 100, `<path d="M0 0h52M0 12h36M0 24h44" stroke="#4DB37E" stroke-width="5"/>`) + lamps(4, 64),
    over: box(-32, 20, 128, 64, 20, 14, "leaf") + box(-7, -40, 130, 14, 60, 10, "pine") + [22, 0, -22].map((u, i) => `<g class="tap" data-tap="${i}">${rod(u, 30, 102, 3.5, 26, "steel")}${rod(u, 30, 94, 7.5, 12, "tomato")}</g>`).join(""), ms: 720, move: () => ({}),
  },
  browser: {
    name: "Browser tests", paint: "rose", lamp: [-40, -45, 138],
    back: box(-48, -70, 0, 96, 48, 40, "pine") + box(-52, -64, 40, 104, 40, 98, "rose") + front(-46, -24, 132, `<rect width="92" height="58" fill="#fff"/><path d="M0 0h92v12H0z" fill="#12342B"/><circle cx="7" cy="6" r="2.5" fill="#FF7A5E"/><circle cx="15" cy="6" r="2.5" fill="#FFC24A"/><path d="M8 21h34v8H8zM8 34h26v5H8z" fill="#DDC4C1"/><path d="M8 44h30v8H8z" fill="#3355DC"/><path d="M54 21h30v31H54z" fill="#F58DB0"/>`),
    over: arm(140, "pine", -26, 62) + rod(0, 30, 104, 5, 36, "steel") + rod(0, 30, 94, 9, 13, "rose"), ms: 620, move: taps(2, 11), reach: 11,
  },
  review: {
    name: "Review", paint: "chalk", lamp: [-32, -45, 108],
    back: body("chalk", 108) + front(-34, -14, 98, `<path d="M0 0h68v9H0z" fill="#DDC4C1"/><path d="M0 13h52v9H0z" fill="#FF7A5E"/><path d="M0 26h62v9H0z" fill="#4DB37E"/><path d="M0 39h40v9H0z" fill="#4DB37E"/>`),
    over: arm(134, "pine", -46, 100) + front(-3, 54, 134, `<path d="M0 0h7v34H0z" fill="#12342B"/><circle cx="3.5" cy="60" r="29" fill="#fff" fill-opacity=".38" stroke="#12342B" stroke-width="7"/><path d="M-12 52a18 18 0 0 1 12-10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
    ms: 760, move: (t) => ({ u: 24 * Math.sin(t * Math.PI * 2) }),
  },
  ship: {
    name: "Ship", paint: "pine", lamp: [-32, -45, 66],
    back: body("pine", 66) + front(-34, -14, 56, `<path d="M6 11h38v-10l22 18-22 18V27H6z" fill="#FFC24A"/>`) + rod(20, -50, 66, 3.5, 96, "steel")
      + `<g class="flag">${front(24, -48, 160, `<path d="M0 0h46l-10 14 10 14H0z" class="cloth" fill="#A5B8B0"/>`)}</g>`,
    over: "", ms: 0, move: () => ({}),
  },
};
export const STATION_IDS = Object.keys(STATIONS) as StationId[];

const bulb = ([u, v, z]: Point3, fill: string) => {
  const p = at(u, v, z);
  return `<ellipse cx="${p.x}" cy="${p.y}" rx="9" ry="4.5" fill="${INK}"/><path class="lamp" d="M${p.x - 7} ${p.y}v-7a7 7 0 0 1 14 0v7a7 3.5 0 0 1-14 0z" fill="${fill}"/>`;
};
export const stationBack = (id: StationId) => `<g class="hull">${STATIONS[id].back}</g>${bulb(STATIONS[id].lamp, "#F7EBE8")}`;
export const stationShadow = (id: StationId) => shadow(-44, -76, 88, 62, STATIONS[id].lamp[2]);
