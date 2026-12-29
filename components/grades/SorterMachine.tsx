import { memo } from "react";
import { at, box, front, poly, rod, shadow, INK, PAINT, type Paint } from "@/lib/iso";
import { BELT, poseOf, SIZE, START, STATIONS, TRAY, type Block, type Pose, type Press } from "./timeline";

const print = (text: string, fill: string, size = 19) => `<text class="sorter-print" y="${size * 0.92}" font-size="${size}" fill="${fill}">${text}</text>`;

const station = (u: number, paint: Paint, height: number, face: string) =>
  shadow(u - 44, -76, 88, 62, height) + box(u - 44, -76, 0, 88, 62, height, paint) + front(u - 38, -14, height - 10, face);

function tray(u: number, v: number, du: number, dv: number, paint: Paint, name: string) {
  return shadow(u, v, du, dv, TRAY) + box(u, v, 0, du, dv, TRAY - 4, paint) + poly([[u + 5, v + 5, TRAY - 4], [u + du - 5, v + 5, TRAY - 4], [u + du - 5, v + dv - 5, TRAY - 4], [u + 5, v + dv - 5, TRAY - 4]], PAINT[paint][2])
    + front(u + 10, v + dv, TRAY - 5, print(name, "#fff", 17));
}

const cleats = Array.from({ length: 19 }, (_, i) => poly([[-114 + i * 22, 6, BELT], [-111 + i * 22, 6, BELT], [-111 + i * 22, 54, BELT], [-114 + i * 22, 54, BELT]], "#2F6354")).join("");

const BEHIND = station(STATIONS.grade, "marigold", 118, `<rect width="38" height="42" fill="#fff"/><text class="sorter-print" x="19" y="32" font-size="32" text-anchor="middle" fill="${INK}">A</text>`)
  + station(STATIONS.class, "cobalt", 118, `<rect width="38" height="42" fill="#fff"/><path d="M7 12h24M7 22h24M7 32h15" stroke="${INK}" stroke-width="5"/>`)
  + station(START, "tomato", 118, "")
  + shadow(-122, 0, 420, 60, BELT)
  + tray(312, -34, 156, 162, "leaf", "Kept")
  + box(-122, 0, 0, 420, 60, BELT, ["#1C4A3D", "#F7EBE8", "#FFF9F7"]) + cleats
  + box(-122, 0, BELT, 420, 5, 4, "steel") + box(-122, 55, BELT, 420, 5, 4, "steel")
  + front(STATIONS.class - 42, 60, BELT - 9, print("Class?", INK)) + front(STATIONS.grade - 42, 60, BELT - 9, print("Grade?", INK))
  + tray(42, 96, 230, 108, "rose", "Left out");

/** The box the lines drop out of. It hides each block until it falls clear. */
const CHUTE = box(START - 42, -14, 102, 84, 72, 46, "tomato") + front(START - 26, 58, 137, `<path d="M0 0h52M0 11h38M0 22h46" stroke="#FBE9E7" stroke-width="5"/>`);

const stampHead = (u: number, paint: Paint) => rod(u, 30, 122, 5, 54, "steel") + box(u - 20, 14, 112, 40, 32, 11, paint);
const stampArm = (u: number) => box(u - 7, -44, 146, 14, 84, 12, "pine");
const CLASS_HEAD = stampHead(STATIONS.class, "cobalt"), CLASS_ARM = stampArm(STATIONS.class);
const GRADE_HEAD = stampHead(STATIONS.grade, "marigold"), GRADE_ARM = stampArm(STATIONS.grade);

const BODY = box(0, 0, 0, SIZE.u, SIZE.v, SIZE.z, "chalk");
const CLASS_CAP = box(0, 0, SIZE.z, SIZE.u, SIZE.v, 7, "cobalt");
const gradeCap = (paint: Paint) => box(9, 6, SIZE.z + 7, SIZE.u - 18, SIZE.v - 12, 9, paint);
const GRADE_CAP = gradeCap("marigold"), GUESS_CAP = gradeCap("tomato");
/** The ground the block stands on, so it stays under the pointer while it is lifted. */
const UNDER = `M${[at(0, 0, SIZE.z), at(SIZE.u, 0, SIZE.z), at(SIZE.u, SIZE.v), at(0, SIZE.v)].map(({ x, y }) => `${x} ${y}`).join("L")}Z`;
const LABEL = at(0, SIZE.v, SIZE.z);

const Art = memo(function Art({ svg }: { svg: string }) {
  return <g dangerouslySetInnerHTML={{ __html: svg }} />;
});

function BlockArt({ block, pose, guessed }: { block: Block; pose: Pose; guessed: boolean }) {
  const p = at(...pose.at);
  const foot = at(SIZE.u / 2, SIZE.v / 2);
  const wide = 1 + 0.1 * pose.squash, tall = 1 - 0.16 * pose.squash;
  return (
    <g className="sorter-block" transform={`translate(${p.x + foot.x} ${p.y + foot.y}) scale(${wide} ${tall}) translate(${-foot.x} ${-foot.y})`}>
      <path d={UNDER} fill="transparent" />
      <g className="sorter-lift">
      <Art svg={BODY} />
      <text className="sorter-print" transform={`matrix(1 -.5 0 1 ${LABEL.x + SIZE.u / 2} ${LABEL.y - SIZE.u / 4})`} y="18.5" textAnchor="middle" fontSize={Math.min(16, 104 / block.label.length)} fill={INK}>{block.label}</text>
      {pose.hasClass && <Art svg={CLASS_CAP} />}
      {pose.hasGrade && <Art svg={guessed ? GUESS_CAP : GRADE_CAP} />}
      </g>
    </g>
  );
}

type Props = { blocks: Block[]; clock: number | null; press: Press; isGuess: (block: Block) => boolean };

export function SorterMachine({ blocks, clock, press, isGuess }: Props) {
  const drawn = blocks
    .flatMap((block, i) => { const pose = poseOf(block, i, clock); return pose ? [{ block, pose, i }] : []; })
    .sort((a, b) => a.pose.at[1] - a.pose.at[0] - (b.pose.at[1] - b.pose.at[0]));
  return (
    <svg className="sorter-machine" viewBox="-196 -316 802 440" aria-hidden="true">
      <Art svg={BEHIND} />
      {drawn.map(({ block, pose, i }) => <BlockArt key={i} block={block} pose={pose} guessed={isGuess(block)} />)}
      <g transform={`translate(0 ${press.gradeStamp * 27})`}><Art svg={GRADE_HEAD} /></g><Art svg={GRADE_ARM} />
      <g transform={`translate(0 ${press.classStamp * 34})`}><Art svg={CLASS_HEAD} /></g><Art svg={CLASS_ARM} />
      <Art svg={CHUTE} />
    </svg>
  );
}

