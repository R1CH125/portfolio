"use client";

import { useState } from "react";
import { balance, request, settle, type LedgerRow } from "@/lib/refund";

const NIGHTLY = 240;
const BOOKED = 3;
const PAID = NIGHTLY * BOOKED;

export function RefundBench() {
  const [answered, setAnswered] = useState(true);
  const [nights, setNights] = useState(2);
  const [change, setChange] = useState(1);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const key = `change-${change}`;
  const row = ledger.find((item) => item.key === key);
  const paid = balance(PAID, ledger);
  const { kind, amount } = row ?? settle(paid, nights, NIGHTLY);
  // The 23-hour rule on this page is about refunds only.
  const blocked = kind === "even" || (!answered && kind === "charge");

  function restart(next: boolean) {
    setAnswered(next);
    setNights(2);
    setChange(1);
    setLedger([]);
  }
  function choose(next: number) {
    if (next === nights) return;
    setNights(next);
    if (row) setChange(change + 1);
  }

  const action = kind === "refund" ? `Refund $${amount}` : kind === "charge" ? `Charge $${amount}` : "Keep this stay";
  let message = "Press the button twice, like an impatient guest.";
  if (kind === "even") message = "The guest has already paid for this stay, so Stripe isn’t involved.";
  else if (blocked) message = "This case is about refunds. Pick a shorter stay.";
  else if (row?.flagged) message = row.requests === 1
    ? `23 hours and no answer, so ${key} is flagged for a person. Press again.`
    : `Still waiting for a person. A retry could pay the guest twice, so nothing is sent.`;
  else if (row) message = row.requests === 1 ? `Saved under ${key}. Press it again.` : `${key} is already in the table, so no more money moves.`;

  return (
    <section className="bench rf" aria-labelledby="rf-title">
      <h3 id="rf-title">Try to get refunded twice</h3>
      <p className="note">A model with sample prices. The guest booked {BOOKED} nights for ${PAID}. No payment service is called.</p>
      <div className="rf-body">
        <div>
          <fieldset>
            <legend>Change the stay to this many nights</legend>
            {[1, 2, 3, 4, 5].map((count) => (
              <label className="pick" key={count}>
                <input type="radio" name="rf-nights" checked={nights === count} disabled={row?.flagged} onChange={() => choose(count)} />
                <span>{count}</span>
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Stripe</legend>
            {[true, false].map((on) => (
              <label className="pick" key={String(on)}>
                <input type="radio" name="rf-stripe" checked={answered === on} onChange={() => restart(on)} />
                <span>{on ? "Answers" : "Silent for 23 hours"}</span>
              </label>
            ))}
          </fieldset>
          <button type="button" className="key" aria-disabled={blocked} onClick={() => { if (!blocked) setLedger((rows) => request(rows, key, kind, amount, answered)); }}>{action}</button>
        </div>
        <div>
          <table>
            <caption className="sr">Refunds and charges on record</caption>
            <thead><tr><th scope="col">Key</th><th scope="col">Presses</th><th scope="col">Money moved</th></tr></thead>
            <tbody>
              {[0, 1, 2].map((slot) => {
                const item = ledger.slice(-3)[slot];
                return item
                  ? <tr key={slot} data-flagged={item.flagged}><td>{item.key}</td><td>{item.requests}</td><td>{item.flagged ? "None. Needs a person" : `$${item.amount} ${item.kind === "refund" ? "back" : "charged"}, once`}</td></tr>
                  : <tr key={slot}><td colSpan={3}>{ledger.length === 0 && slot === 0 ? "Nothing sent yet" : ""}</td></tr>;
              })}
            </tbody>
          </table>
          <p className="rf-says" role="status">{message}</p>
          <button type="button" className="plain" onClick={() => restart(answered)}>Start over</button>
        </div>
      </div>
    </section>
  );
}
