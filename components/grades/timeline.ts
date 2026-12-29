import type { SortedLine } from "@/lib/grades";
import type { Point3 } from "@/lib/iso";

/** Where one block is at one moment. Everything the machine draws is worked out from the clock, so any frame can be drawn on its own. */
export type Pose = { at: Point3; squash: number; hasClass: boolean; hasGrade: boolean };
export type Block = { line: SortedLine; label: string; slot: Point3; kept: boolean };

export const BELT = 40;
export const TRAY = 24;
export const STATIONS = { class: 118, grade: 236 };
/** Where the lines drop onto the belt. */
export const START = -62;
export const SIZE = { u: 66, v: 36, z: 26 };
const PER_TRAY = 6;
/** The middle of the Kept tray fills first. */
const ROWS = [28, 78, -22];

const DROP = 420, MOVE = 420, STAMP = 340, LEAVE = 560;
const AT_CLASS = DROP + MOVE, AT_GRADE = AT_CLASS + STAMP + MOVE;
/** Time between one block and the next. */
export const EVERY = 680;
const LONGEST = AT_GRADE + STAMP + LEAVE;
export const runLength = (count: number) => (count ? (count - 1) * EVERY + LONGEST : 0);

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const dip = (t: number) => (t > 0 && t < 1 ? Math.sin(Math.PI * t) : 0);

/** Gives each line a block and a place in its tray. The lists under the machine show every line; the trays hold six each. */
export function toBlocks(sorted: SortedLine[]): Block[] {
  const blocks: Block[] = [];
  const count = { kept: 0, left: 0 };
  for (const line of sorted) {
    const kept = line.grade !== null;
    const n = kept ? count.kept++ : count.left++;
    if (n >= PER_TRAY) continue;
    const slot: Point3 = kept ? [394 - (n % 2) * 74, ROWS[Math.floor(n / 2)], TRAY] : [198 - (n % 3) * 74, 106 + Math.floor(n / 3) * 50, TRAY];
    blocks.push({ line, kept, slot, label: line.code ?? line.text.trim().split(/\s/)[0].slice(0, 9) });
  }
  return blocks;
}

const onBelt = (u: number, z = BELT): Point3 => [u - SIZE.u / 2, 12, z];

/** `clock` is milliseconds since the first block dropped, or null once everything has settled. */
export function poseOf(block: Block, index: number, clock: number | null): Pose | null {
  const { code, grade } = block.line;
  const settled: Pose = { at: block.slot, squash: 0, hasClass: code !== null, hasGrade: grade !== null };
  if (clock === null) return settled;
  const t = clock - index * EVERY;
  if (t < 0) return null;

  const leaves = code === null ? AT_CLASS + STAMP : AT_GRADE + STAMP;
  if (t >= leaves + LEAVE) return settled;
  const hasClass = code !== null && t > AT_CLASS + STAMP / 2;
  const hasGrade = grade !== null && t > AT_GRADE + STAMP / 2;
  if (t < DROP) {
    const fall = clamp(t / (DROP * 0.62));
    return { at: onBelt(START, mix(108, BELT, fall * fall)), squash: dip((t / DROP - 0.62) / 0.38), hasClass, hasGrade };
  }
  if (t < leaves) {
    const u = mix(START, STATIONS.class, ease(clamp((t - DROP) / MOVE))) + (code === null ? 0 : (STATIONS.grade - STATIONS.class) * ease(clamp((t - AT_CLASS - STAMP) / MOVE)));
    const pressed = (code !== null ? dip((t - AT_CLASS) / STAMP) : 0) + (grade !== null ? dip((t - AT_GRADE) / STAMP) : 0);
    return { at: onBelt(u), squash: pressed * 0.6, hasClass, hasGrade };
  }
  const from = onBelt(code === null ? STATIONS.class : STATIONS.grade);
  const way = (t - leaves) / LEAVE, slide = ease(clamp(way / 0.8));
  const hop = 16 * dip(way / 0.8);
  return { at: [mix(from[0], block.slot[0], slide), mix(from[1], block.slot[1], slide), mix(BELT, TRAY, slide) + hop], squash: 0.7 * dip((way - 0.8) / 0.2), hasClass, hasGrade };
}

export type Press = { classStamp: number; gradeStamp: number; now: number | null };

/** How far each stamp is pushed down (0 to 1), and which block is being read. A stamp stays up for a block it can't mark. */
export function pressOf(blocks: Block[], clock: number | null): Press {
  const press: Press = { classStamp: 0, gradeStamp: 0, now: null };
  if (clock === null) return press;
  blocks.forEach(({ line }, i) => {
    const t = clock - i * EVERY;
    const reach = (found: boolean) => (found ? 1 : 0.35);
    press.classStamp += reach(line.code !== null) * dip((t - AT_CLASS) / STAMP);
    if (line.code !== null) press.gradeStamp += reach(line.grade !== null) * dip((t - AT_GRADE) / STAMP);
    if (t > 0 && t < (line.code === null ? AT_CLASS : AT_GRADE) + STAMP + LEAVE) press.now ??= i;
  });
  return press;
}
