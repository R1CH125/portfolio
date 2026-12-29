import { box, front, rod } from "@/lib/iso";

const envelope = '<path d="M7 7h40v23H7z" fill="#fff"/><path d="M7 7l20 13L47 7" fill="none" stroke="#12342B" stroke-width="3"/>';
const page = '<path d="M0 0h72v46H0z" fill="#fff"/><path d="M0 0h72v10H0z" fill="#12342B"/><path d="M7 17h24v8H7z" fill="#FF7A5E"/><path d="M7 30h24v9H7z" fill="#FFC24A"/><path d="M39 17h26v22H39z" fill="#5B7BF2"/>';
const slot = '<path d="M9 13h42v9H9z" fill="#12342B"/>';
const lights = '<circle cx="9" cy="9" r="4" fill="#4DB37E"/><path d="M22 9h32" stroke="#F7EBE8" stroke-width="4"/>';

/** A part that moves when the toy is pointed at (alive.css). `i` is its place in the queue. */
const bit = (art: string, i = 0, how = "bit") => `<g class="${how}" style="--i:${i}">${art}</g>`;

/** Small machines, each drawn once. In a blueprint, CSS turns the same drawing into an outline. */
const toys = {
  signals: box(-24, -24, 0, 48, 48, 22, "pine") + rod(0, 0, 22, 4, 46, "steel") + bit(rod(0, 0, 68, 14, 7, "tomato") + rod(0, 0, 75, 7, 11, "marigold")),
  message: bit(box(-27, -20, 0, 54, 40, 37, "tomato") + front(-27, 20, 37, envelope), 0, "bit bit-lean"),
  process: box(-30, -26, 0, 60, 52, 34, "cobalt") + front(-30, 26, 34, slot) + rod(0, 0, 34, 17, 9, "chalk") + bit(rod(0, 0, 43, 10, 21, "marigold"), 0, "bit bit-pump"),
  models: bit(box(18, -18, 0, 22, 36, 24, "chalk"), 2) + bit(box(-8, -18, 0, 22, 36, 38, "chalk"), 1) + bit(box(-34, -18, 0, 22, 36, 72, "rose")),
  score: bit(box(12, -22, 0, 24, 44, 62, "tomato"), 2) + bit(box(-12, -22, 0, 24, 44, 42, "marigold"), 1) + bit(box(-36, -22, 0, 24, 44, 22, "leaf")),
  server: [0, 23, 46].map((z, i) => bit(box(-32, -24, z, 64, 48, 19, "pine") + front(-32, 24, z + 19, lights), 2 - i)).join(""),
  screen: box(-22, -18, 0, 44, 36, 14, "pine") + bit(box(-40, -10, 14, 80, 20, 58, "rose") + front(-36, 10, 67, page), 0, "bit bit-lean"),
};

export type Step = { toy: keyof typeof toys; name: string; text: string };

export function Flow({ steps, label }: { steps: Step[]; label: string }) {
  return (
    <ol className="early-flow" aria-label={label}>
      {steps.map((step) => (
        <li key={step.name}>
          <svg viewBox="-68 -106 136 152" aria-hidden="true" dangerouslySetInnerHTML={{ __html: toys[step.toy] }} />
          <div><strong>{step.name}</strong><p>{step.text}</p></div>
        </li>
      ))}
    </ol>
  );
}
