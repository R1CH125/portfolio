import { at, box, front, poly, rod, shadow, side, top, PAINT, INK, type Paint } from "./iso.ts";
import { STATIONS, STATION_IDS, type StationId } from "./stations.ts";

/** Still pictures built from the same parts as the line on the home page. */

export const BELT = 34;
const BELT_FACES: [string, string, string] = ["#1C4A3D", "#F7EBE8", "#FFF7F5"];

/** The box every project travels in, taped over the top. Its middle stands on (0, 0, 0). */
export function crate(paint: Paint) {
  const [lit, left, right] = PAINT[paint];
  return box(-24, -24, 0, 48, 48, 46, "chalk")
    + top(-24, -6, 46, `<path d="M0 0h48v12H0z" fill="${lit}"/>`)
    + side(-24, -6, 46, `<path d="M0 0h12v46H0z" fill="${left}"/>`)
    + front(-14, 24, 34, `<path d="M0 0h28v18H0z" fill="${right}"/>`);
}

/** The same box on its side with the lid off. */
function openCrate(paint: Paint) {
  const [, left, right] = PAINT[paint];
  return box(-23, -24, 0, 46, 48, 48, ["#FFFFFF", "#F7EBE8", "#DDC4C1"])
    + side(-23, -24, 48, `<path d="M5 5h38v38H5z" fill="${INK}"/><path d="M5 5l9 9v29H5z" fill="#1C4A3D"/>`)
    + top(-23, -6, 48, `<path d="M0 0h46v12H0z" fill="${PAINT[paint][0]}"/>`) + front(-9, 24, 38, `<path d="M0 0h18v28H0z" fill="${right}"/>`)
    + box(-92, 2, 0, 48, 48, 4, "chalk") + top(-92, 20, 4, `<path d="M0 0h48v12H0z" fill="${left}"/>`);
}

/** A length of belt with rails on both sides, from u = from to u = to. */
export function belt(from: number, to: number) {
  let rollers = "";
  for (let u = from + 14; u < to; u += 26) {
    const a = at(u, 5, BELT), b = at(u, 55, BELT);
    rollers += `M${a.x} ${a.y}L${b.x} ${b.y}`;
  }
  const length = to - from;
  return box(from, 0, 0, length, 60, BELT, BELT_FACES) + box(from, 0, BELT, length, 5, 4, "steel")
    + `<path d="${rollers}" stroke="#2F6354" stroke-width="3"/>` + box(from, 55, BELT, length, 5, 4, "steel");
}

export const move = (u: number, v: number, z: number, inner: string) => {
  const p = at(u, v, z);
  return `<g transform="translate(${p.x} ${p.y})">${inner}</g>`;
};

function lamp(id: StationId) {
  const { x, y } = at(...STATIONS[id].lamp);
  return `<ellipse cx="${x}" cy="${y}" rx="9" ry="4.5" fill="${INK}"/><path class="stop-lamp" d="M${x - 7} ${y}v-7a7 7 0 0 1 14 0v7a7 3.5 0 0 1-14 0z" fill="#F7EBE8"/>`;
}

const station = (id: StationId) => STATIONS[id].back + lamp(id);

/** The whole line with a crate on it, station by station up the belt. */
export function wholeLine(paint: Paint) {
  const gap = 148, first = 96, end = first + gap * 6 + 78;
  const slots = STATION_IDS.map((id, i) => ({ id, u: first + gap * i }));
  const far = [...slots].reverse();
  return shadow(-34, 0, end + 34, 60, BELT)
    + slots.map(({ id, u }) => move(u, 0, 0, shadow(-44, -76, 88, 62, STATIONS[id].lamp[2]))).join("")
    + far.map(({ id, u }) => move(u, 0, 0, station(id))).join("")
    + belt(-34, end) + move(8, 30, BELT, crate(paint))
    + far.map(({ id, u }) => move(u, 0, 0, STATIONS[id].over)).join("");
}

/*
 * A project page is a lift. The shaft fills u -52 to -36 and v -142 to -90, so every platform (v -90 and up)
 * bolts onto its front. case.css draws the long shaft; its measurements are these ones times --k.
 */

/** One station on its platform. Drawn for viewBox PLATFORM_VIEW. */
export function platform(id: StationId) {
  return box(-52, -90, -14, 108, 152, 14, ["#EBCFCD", "#F7EBE8", "#FFF7F5"])
    + poly([[-52, 2, 0], [56, 2, 0], [56, 58, 0], [-52, 58, 0]], "#1C4A3D")
    + station(id) + `<g class="over over-${id}">${STATIONS[id].over}</g>`;
}
export const PLATFORM_VIEW = "-146 -200 266 274";

/** The motor on top of the shaft. */
export const LIFT_TOP = { view: "-212 -132 104 126", art: box(-60, -150, 0, 32, 68, 34, "pine") + rod(-44, -116, 34, 13, 14, "marigold") };
/** The pad the crate lands on. */
export const LIFT_FOOT = { view: "-264 -74 170 92", art: shadow(-112, -150, 84, 68, 10) + box(-112, -150, 0, 84, 68, 10, "pine") };
/** The crate on its shelf. */
export const RIDER = { view: "-50 -72 100 104", art: (paint: Paint) => box(-24, -26, -5, 48, 52, 5, "steel") + crate(paint) };

/** The page-not-found picture: a belt that stops too early, and what fell off it. The crate's path is in site.css. */
const leg = (u: number) => box(u, 6, 0, 14, 48, 120, "steel");
export const LOST = {
  view: "-64 -400 620 470",
  belt: shadow(0, 0, 300, 60, 60) + leg(262) + leg(20) + move(0, 0, 120, belt(0, 300)),
  fallen: move(350, 105, 0, shadow(-23, -24, 46, 48, 48) + shadow(-92, 2, 48, 48, 4) + openCrate("tomato")),
  crate: crate("tomato"),
};
