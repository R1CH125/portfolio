/** Isometric drawing as SVG strings. u runs up the belt, v comes toward the viewer, z is up. Light comes from the left. */
export type Point3 = [u: number, v: number, z: number];
/** [top, left side, right side] */
export type Faces = [string, string, string];

export const ORIGIN = { x: 104, y: 800 };
export const at = (u: number, v: number, z = 0) => ({ x: u + v, y: (v - u) / 2 - z });

export type Paint = "marigold" | "cobalt" | "tomato" | "leaf" | "rose" | "chalk" | "pine" | "steel";
export const PAINT: Record<Paint, Faces> = {
  marigold: ["#FFC24A", "#F2A51F", "#C97B0B"],
  cobalt: ["#5B7BF2", "#3355DC", "#2039A6"],
  tomato: ["#FF7A5E", "#EC4B2F", "#B9301A"],
  leaf: ["#4DB37E", "#20925A", "#126A3F"],
  rose: ["#F58DB0", "#E0628F", "#B03E69"],
  chalk: ["#FFFFFF", "#F7EBE8", "#DDC4C1"],
  pine: ["#2F6354", "#1C4A3D", "#12342B"],
  steel: ["#C9D6D0", "#A5B8B0", "#7C948A"],
};
export const INK = "#12342B";
export const SHADE = "#DDAEB0";

const points = (list: Point3[]) => list.map(([u, v, z]) => { const p = at(u, v, z); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(" ");
export const poly = (list: Point3[], fill: string, extra = "") => `<polygon points="${points(list)}" fill="${fill}" ${extra}/>`;

export function box(u: number, v: number, z: number, du: number, dv: number, dz: number, paint: Paint | Faces) {
  const [top, left, right] = Array.isArray(paint) ? paint : PAINT[paint];
  const U = u + du, V = v + dv, Z = z + dz;
  return poly([[u, v, Z], [U, v, Z], [U, V, Z], [u, V, Z]], top)
    + poly([[u, v, z], [u, V, z], [u, V, Z], [u, v, Z]], left)
    + poly([[u, V, z], [U, V, z], [U, V, Z], [u, V, Z]], right);
}

/** Flat drawing on a plane: front faces the belt, side faces down the belt, top faces up. */
const plane = (matrix: string) => (u: number, v: number, z: number, inner: string) => {
  const p = at(u, v, z);
  return `<g transform="matrix(${matrix},${p.x},${p.y})">${inner}</g>`;
};
export const front = plane("1,-.5,0,1");
export const side = plane("1,.5,0,1");
export const top = plane("1,-.5,1,.5");

export function rod(u: number, v: number, z: number, r: number, h: number, paint: Paint) {
  const [t, l, d] = PAINT[paint], a = at(u, v, z), b = at(u, v, z + h), rx = r * 1.414, ry = r * 0.707;
  return `<path d="M${a.x - rx} ${b.y}V${a.y}A${rx} ${ry} 0 0 0 ${a.x + rx} ${a.y}V${b.y}Z" fill="${l}"/><path d="M${a.x + rx * 0.15} ${b.y}V${a.y + ry * 0.98}A${rx} ${ry} 0 0 0 ${a.x + rx} ${a.y}V${b.y}Z" fill="${d}"/><ellipse cx="${b.x}" cy="${b.y}" rx="${rx}" ry="${ry}" fill="${t}"/>`;
}
/** The solid shadow a box throws on the ground, away from the light. */
export function shadow(u: number, v: number, du: number, dv: number, z: number, fill = SHADE) {
  const su = z * 0.62, sv = z * 0.2, U = u + du, V = v + dv;
  return poly([[u, v, 0], [u + su, v + sv, 0], [U + su, v + sv, 0], [U + su, V + sv, 0], [U, V, 0], [u, V, 0]], fill);
}
