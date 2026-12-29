// The one station that needs a page: it draws the change's screen with real elements, then measures and clicks them.
import { CODE_CHECKS, consequences, pressButton, type Change, type Check } from "@/lib/line/checks";
import { clip, CodeError, parse } from "@/lib/line/lang";
import { request, settle, type LedgerRow } from "@/lib/refund";
import type { StationId } from "@/lib/stations";

/** The width of the .mini screen in line.css. */
const PHONE = 390;

type LiveScreen = { root: HTMLElement; button: HTMLButtonElement; ledger: () => LedgerRow[]; crash: () => string | undefined };

function element<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, text = "", className = ""): HTMLElementTagNameMap[Tag] {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function openScreen(change: Change): LiveScreen {
  const { title, screen } = change;
  const root = element("div", "", "mini");
  const input = element("input");
  input.type = screen.input;
  const label = element("label", screen.field);
  label.append(input);
  const button = element("button", screen.button);
  button.type = "button";
  if (screen.broken === "wide") button.style.width = "460px";
  root.append(element("p", screen.heading || clip(title, 120), "mini-title"), screen.broken === "unlabelled" ? input : label, button);

  let ledger: LedgerRow[] = [];
  let crash: string | undefined;
  let presses = 0;
  button.addEventListener("click", () => {
    presses++;
    const result = pressButton(change);
    crash = result.crash;
    if (crash !== undefined) return;
    // The answer is already the difference, so it settles as one night at that price with nothing paid.
    const { kind, amount } = settle(0, 1, change.id === "refund" ? Number(result.answer) || 0 : 0);
    ledger = request(ledger, screen.broken === "freshKeys" ? `press-${presses}` : "change-1", kind, amount);
  });
  return { root, button, ledger: () => ledger, crash: () => crash };
}

/** Draws the change's screen, as a visitor to the shipped page would see it. */
export const drawScreen = (change: Change): HTMLElement => openScreen(change).root;

function tooWide({ root }: LiveScreen): string | null {
  const edge = root.getBoundingClientRect().left + PHONE;
  for (const child of root.children) {
    const over = Math.round(child.getBoundingClientRect().left + child.scrollWidth - edge);
    if (over > 0) return `On a phone ${PHONE} pixels wide, “${clip(child.textContent.trim(), 40)}” runs ${over} pixels off the screen.`;
  }
  return null;
}

function unlabelled({ root }: LiveScreen): string | null {
  const input = [...root.querySelectorAll("input")].find((box) => !box.labels?.length);
  return input ? `The ${input.type} box has no label, so a screen reader can’t say what it is for.` : null;
}

function doubleClick({ button, ledger, crash }: LiveScreen): string | null {
  button.click();
  button.click();
  const stopped = crash();
  if (stopped !== undefined) return `Pressing “${button.textContent}” does nothing: ${stopped}.`;
  const [first, second] = ledger();
  if (!second) return null;
  const done = first.kind === "even" ? "saved the change" : `${first.kind === "refund" ? "refunded" : "charged"} $${first.amount}`;
  return `A double click on “${button.textContent}” ${done} twice, not once.`;
}

/** Opens the screen out of sight at phone size and tries it. Gives back the first problem in words. */
export function browserCheck(change: Change): string | null {
  try {
    parse(change.code);
  } catch (error) {
    if (error instanceof CodeError) return `The page never loads. Line ${error.line}: ${error.message}`;
    throw error;
  }
  const stage = element("div", "", "mini-stage");
  stage.inert = true;
  const screen = openScreen(change);
  stage.append(screen.root);
  document.body.append(stage);
  try {
    return tooWide(screen) ?? unlabelled(screen) ?? doubleClick(screen);
  } finally {
    stage.remove();
  }
}

/** What each station checks. Each gives back null when the change passes, or why it goes back. Ship checks nothing. */
export const CHECKS: Partial<Record<StationId, Check>> = {
  ...CODE_CHECKS,
  browser(change) {
    const text = browserCheck(change), unreadable = CODE_CHECKS.write(change);
    // A page that never loads has no screen to show, so its code is shown instead.
    return text === null ? null : unreadable ? { text, line: unreadable.line, plain: unreadable.plain } : { text, screen: true };
  },
};

/** What people meet when a change goes live, worked out by running what was shipped. */
export const afterShipping = (change: Change): string[] => consequences(change, browserCheck(change));
