"use client";

/** The line at the top of the page listens for this event, loads the item and scrolls itself into view. */
export function SendToLine({ item, children }: { item: "stays" | "refund" | "grades"; children: React.ReactNode }) {
  return <button className="plain" type="button" onClick={() => window.dispatchEvent(new CustomEvent("line:load", { detail: { item } }))}>{children}</button>;
}
