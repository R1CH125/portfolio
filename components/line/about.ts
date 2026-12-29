import type { StationId } from "@/lib/stations";

/** What each station looks for, and what I did at that step in the two apps. */
export const ABOUT: Record<StationId, { check: string; fourPointO: string; checkInn: string }> = {
  plan: { check: "Sends back work that never says when it is done.", fourPointO: "I run weekly sprints for our team of 7.", checkInn: "I led the team from idea to a live demo." },
  write: { check: "Sends back code that can’t be read, such as a missing bracket.", fourPointO: "I wrote the desktop shell, installable app, Canvas import and reminders.", checkInn: "I wrote the reservations database, double-booking protection and first Stripe integration." },
  types: { check: "Sends back names and values that don’t fit together.", fourPointO: "TypeScript, type checked on every pull request. I set those checks up.", checkInn: "TypeScript too, with checks on every pull request." },
  units: { check: "Runs the code on examples and sends back wrong answers.", fourPointO: "Unit tests in Vitest run on every pull request.", checkInn: "A teammate built the suite, with SQL tests that run the real migrations." },
  browser: { check: "Opens the screen at phone size, checks it fits and is labelled, then double-clicks it.", fourPointO: "I wrote the browser tests. More than 90 run on a laptop and a phone screen.", checkInn: "The screen says a stay is booked only once it is in the database." },
  review: { check: "Compares the change with the plan and asks what is missing.", fourPointO: "I manage the project and merge pull requests.", checkInn: "Teammates improved many of the pieces after I wrote them." },
  ship: { check: "Puts it live. Anything after this station comes too late.", fourPointO: "Live to try as a guest, ahead of its public launch.", checkInn: "A live demo. Payments are in test mode and no hotel is booked." },
};
