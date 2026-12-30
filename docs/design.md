# Design notes

**The idea:** this is how I ship. The home page opens on a toy factory line, and every section after it is work that went down that line.

**Readers:** a recruiter with 30 seconds, and an engineer who wants to see how the work was done. Both should get what they need without playing with anything.

## Rules

- A toy does something an engineer does, and its result is worked out, not scripted. Models say that they are models.
- Every claim comes from the resume, a README or the commit history. Teammates' work is credited to them.
- CheckInn is a demo: Stripe is in test mode and no hotel is booked. RapidRelief and ThreadSafe are described as architecture and design.
- No phone number on the site or in the resume file.

## Words

- A project gets its name, one sentence, one line on my part, and its buttons. What I built is a row of short labels (`.chips`), not a paragraph.
- Explanations inside a toy stay folded until someone asks. Detail belongs on the project pages, at two short paragraphs a stop.
- Labels are flat. Only things that can be clicked are raised.

## Look

- **Objects** are isometric, with three flat tones and light from the left. In `lib/iso.ts`, `u` runs up the belt, `v` comes toward you and `z` is up. New objects are built from its boxes and rods, so they match.
- **Colour:** pink ground `#F6D9D8`, pine ink `#12342B`, then solid tomato, cobalt, marigold and leaf. No gradients or soft shadows.
- **Type:** Gabarito for everything, so the words match the lettering on the machines. Spline Sans Mono for code only. Sizes are the `--t-` values in `base.css`.
- **Space:** sections, parts and columns use the `--s-` values in `base.css`, and everything, the factory included, starts from one left edge (`--edge`).
- **Contrast on the ground:** ink 10.2, soft 5.7, leaf 5.0, cobalt 4.6. Tomato is 3.95, so it is for large text, or a background for white text (5.0). The focus ring is cobalt, and marigold on dark blocks (`--ring`).

## Project pages

The sections are stops on one lift. The crate and the belt it rides on are `position: sticky`, so they stay beside the text being read while the shaft and stations scroll past. No script is involved. Lamps turn green as the crate arrives in browsers with scroll-driven animations, and stay plain in others. On phones, wide figures stand in front of the lift.

The shaft is CSS because its length depends on the text. The parts bolted to it are SVG from `lib/scene.ts`. Both use the same units, scaled by `--k` in `case.css`.

## Buttons

Everything that can be clicked is a moulded button that lifts under the mouse and sinks when pressed. Nothing clickable is underlined text.

- `.key` is the main action of a place, and `.key-big` is the one red button of a toy.
- `.cap` is everything else (`caps.css`): white on the page, marigold on white benches.
- `.pick` is a choice, and stays down while it is chosen.

## Motion and access

- Things react to the pointer by doing their own job: machines work, belts roll, crates lift, screens come forward. The page styles are in `alive.css` and the factory is in `machine.ts` (`tryOut`, `hop`, `coast`).
- The factory drops into place once as the page opens, and Experience crates ride in on scroll. Everything else waits for someone to act, and drawing loops stop when nothing is moving.
- Lifts on buttons are for a mouse only, so nothing stays raised after a tap.
- With reduced motion, `alive.css` does not apply, results appear at once and the lift's crate stays at the first stop.
- The page glides after the mouse wheel (`SmoothScroll.tsx`) and always goes exactly as far as the wheel asked. Nothing pins or redirects the scroll. Touch and the keyboard scroll as the browser does. The page scroll bar is hidden, but code that runs wide keeps its own.
- Toys work by mouse, touch and keyboard, and say their result to screen readers.
- Pages hold from 320 to 1920 pixels wide, and from 360 with text at 200%.
