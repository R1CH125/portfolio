import { at, box, front, poly, shadow, side, top, INK, ORIGIN, PAINT, type Paint } from "@/lib/iso";
import { STATIONS, STATION_IDS, stationBack, stationShadow, type StationId } from "@/lib/stations";

/* The factory as SVG markup. The server sends it whole; machine.ts then moves the same elements. */
export const VIEW = { width: 1440, height: 860 };
export const PITCH = 148, FIRST = 92, END = 1108;
export const BELT = 34, RETURN = 10;
/** Where a crate waits: along the belt, across it, and across the return belt. */
export const START = 8, LANE = 30, RETURN_LANE = 90;
export const ROLLER_GAP = 26;
export const slotU = (slot: number) => FIRST + slot * PITCH;

export const translate = (x: number, y: number) => `translate(${x.toFixed(2)} ${y.toFixed(2)})`;
export const place = (u: number, v: number, z: number) => { const p = at(u, v, z); return translate(p.x, p.y); };
/** Station names are printed along the side of the belt. */
export const labelAt = (u: number) => { const p = at(u - 48, 60.5, BELT - 5); return `matrix(1 -.5 0 1 ${p.x.toFixed(2)} ${p.y.toFixed(2)})`; };
export const labelName = (id: StationId, slot: number, out: boolean) =>
  `${STATIONS[id].name}, ${out ? "off the line" : `step ${slot + 1} of ${STATION_IDS.length}`}. Show details`;

/** The taped box, with the parts that change during a run. The stations stamp its front as it passes. */
export function crateMarkup(color: Paint) {
  const [lit, left] = PAINT[color];
  const stamps = STATION_IDS.map((_, i) => `<circle data-stamp cx="${7.5 + (i % 4) * 11}" cy="${17 + (i > 3 ? 13 : 0)}" r="4.6" visibility="hidden"/>`).join("");
  return box(-24, -24, 0, 48, 48, 46, "chalk")
    + top(-24, -6, 46, `<path d="M0 0h48v12H0z" fill="${lit}"/>`)
    + side(-24, -6, 46, `<path d="M0 0h12v46H0z" fill="${left}"/>`)
    + front(-24, 24, 46, stamps)
    + `<g data-part="fault"><path data-part="found" d="M0-70 18-61V-46L0-37-18-46V-61Z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round" visibility="hidden"/>${box(-9, -9, 46, 18, 18, 15, ["#FF5B45", "#D3200C", "#8E1104"])}${front(-9, 9, 61, `<path d="M5 3.5l8 8M13 3.5l-8 8" stroke="#fff" stroke-width="2.6"/>`)}</g>`
    + front(-15, 24.6, 34, `<g data-mark="bad" visibility="hidden"><path d="M2 0 28 26M28 0 2 26" stroke="#fff" stroke-width="13"/><path d="M4 2 26 24M26 2 4 24" stroke="#D3200C" stroke-width="7"/></g>`);
}

const rollers = () => {
  let d = "";
  for (let u = -32; u < END - ROLLER_GAP; u += ROLLER_GAP) {
    const a = at(u, 5, BELT), b = at(u, 55, BELT);
    d += `M${a.x} ${a.y}L${b.x} ${b.y}`;
  }
  return `<path data-part="rollers" d="${d}" stroke="#2F6354" stroke-width="3"/>`;
};

const hole = poly([[-44, -76, 0], [44, -76, 0], [44, -14, 0], [-44, -14, 0]], "transparent", `stroke="#B9797D" stroke-width="2.5" stroke-dasharray="7 6"`);
const crateShade = poly([[-24, -24, 0], [24, -24, 0], [36, -20, 0], [36, 28, 0], [24, 28, 0], [-24, 28, 0]], INK, `fill-opacity=".35"`);

/** Far stations come first, so near ones cover them. */
const farFirst = STATION_IDS.map((id, slot) => ({ id, u: slotU(slot) })).reverse();
const each = (draw: (id: StationId, u: number) => string) => farFirst.map(({ id, u }) => draw(id, u)).join("");

export function sceneMarkup(color: Paint) {
  const scenery = [
    shadow(-34, 0, END + 34, 60, BELT) + shadow(-34, 74, END + 20, 32, RETURN)
      + each((id, u) => `<g data-shade="${id}" transform="${place(u, 0, 0)}">${stationShadow(id)}</g><g data-hole="${id}" data-station="${id}" transform="${place(u, 0, 0)}" visibility="hidden">${hole}</g>`),
    `<g data-part="bodies">${each((id, u) => `<g class="line-station" data-back="${id}" data-station="${id}" transform="${place(u, 0, 0)}">${stationBack(id)}</g>`)}</g>`,
    box(-34, 0, 0, END + 34, 60, BELT, ["#1C4A3D", "#F7EBE8", "#FFF7F5"]) + box(-34, 0, BELT, END + 34, 5, 4, "steel") + rollers() + box(-34, 55, BELT, END + 34, 5, 4, "steel"),
    box(-34, 74, 0, END + 20, 32, RETURN, ["#EBCFCD", "#C98F92", "#C98F92"]),
    `<g data-part="lane"><g data-part="crate-shade" transform="${place(START, LANE, BELT)}">${crateShade}</g><g data-part="crate" transform="${place(START, LANE, BELT)}">${crateMarkup(color)}</g></g>`,
    `<g data-part="heads">${each((id, u) => `<g class="line-station" data-over="${id}" data-station="${id}" transform="${place(u, 0, 0)}">${STATIONS[id].over}</g>`)}</g>`,
  ];
  const labels = STATION_IDS.map((id, slot) => {
    const { name } = STATIONS[id];
    return `<g class="line-label" role="button" tabindex="0" data-label="${id}" data-station="${id}" aria-label="${labelName(id, slot, false)}" transform="${labelAt(slotU(slot))}"><rect x="-7" y="-9" width="${Math.round(name.length * 9.6 + 20)}" height="46" fill="transparent"/><rect class="line-tag" x="-6" y="0" width="${Math.round(name.length * 9.6 + 17)}" height="28"/><text y="21">${name}</text></g>`;
  }).join("");
  return `<g aria-hidden="true">${scenery.join("")}</g><g data-part="labels">${labels}</g><g data-part="returning" aria-hidden="true"></g>`;
}
export const VIEW_BOX = `${-ORIGIN.x} ${-ORIGIN.y} ${VIEW.width} ${VIEW.height}`;
