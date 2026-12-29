# Richard Pham's portfolio

A toy factory line that ships software. Next.js 16, React 19 and TypeScript, with no other runtime dependencies.

Needs Node 22.18 or newer, because the tests run TypeScript directly.

```sh
npm install
npm run dev        # http://localhost:3000
npm test           # the logic in lib/
npm run typecheck
npm run lint
npm run build
```

## Where things live

| Path | What it is |
|---|---|
| `app/page.tsx` | The home page, one component per section |
| `app/work/` | The 4pointO and CheckInn pages, built from `components/CasePage.tsx` |
| `app/css/` | One stylesheet per part. Colours, type and shared controls are in `base.css` |
| `components/line/` | The machine at the top of the home page |
| `components/booking/`, `components/grades/` | The working models of CheckInn's and 4pointO's rules |
| `lib/` | Logic without a page, tested with `node:test` |
| `lib/iso.ts`, `lib/stations.ts`, `lib/scene.ts` | The isometric boxes, the stations and the shared scenes, as functions that return SVG. Each toy draws its own parts beside its component |
| `lib/links.ts` | Email, profiles and project addresses |
| `docs/design.md` | Why it looks and behaves this way |

## How the line works

Six stations run real checks on the change in the crate, and the seventh ships it. Hiding a fault edits that change; nothing is scripted to fail.

1. **Plan** looks for a goal and examples.
2. **Write** parses the code (`lib/line/parse.ts`).
3. **Type check** checks it (`typecheck.ts`).
4. **Unit tests** run it against its examples (`run.ts`).
5. **Browser tests** draw its screen off to the side at phone width, measure it and double-click its button (`components/line/screen.ts`).
6. **Review** compares its tests with the plan, and looks for inputs the code never uses.
7. **Ship** checks nothing. If a station was taken off the line, this is where its fault reaches people.

The code can be a visitor's own, so it never goes to `eval`. `lib/line/` has a parser, type checker and interpreter for a small slice of TypeScript: one function made of `const`, `if` and `return`.

## Changing things

- **Resume:** replace `public/richard-pham-resume.pdf`. The site is public, so leave the phone number out, including in hidden text. Keep it in step with "What teammates built" on the CheckInn page.
- **Link preview:** `app/opengraph-image.tsx` draws it from `lib/scene.ts`. Its fonts, Gabarito and Hanken Grotesk, are in `assets/` under the SIL Open Font License.
- **Icon:** edit `app/icon.svg`, then export `app/favicon.ico` from it at 16, 32 and 48 pixels.
- **Address:** canonical links, the sitemap and the preview use `VERCEL_PROJECT_PRODUCTION_URL`, which Vercel sets. Without it they point to localhost.
