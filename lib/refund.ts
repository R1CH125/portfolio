export type Kind = "charge" | "refund" | "even";
export type LedgerRow = { key: string; kind: Kind; amount: number; requests: number; flagged?: true };

/** What a changed stay costs: the server settles only the difference. */
export function settle(paid: number, nights: number, nightly: number): { kind: Kind; amount: number } {
  const difference = nights * nightly - paid;
  if (difference === 0) return { kind: "even", amount: 0 };
  return { kind: difference > 0 ? "charge" : "refund", amount: Math.abs(difference) };
}

/** What the guest has paid by now. A flagged refund has no known result, so it changes nothing. */
export function balance(paid: number, ledger: LedgerRow[]): number {
  return ledger.reduce((sum, row) => (row.flagged ? sum : row.kind === "charge" ? sum + row.amount : sum - row.amount), paid);
}

/**
 * Records a request under its key. A key that was seen before returns the first row and moves no more money.
 * With no answer after 23 hours the row is flagged for a person, because Stripe can forget the key after 24.
 */
export function request(ledger: LedgerRow[], key: string, kind: Kind, amount: number, answered = true): LedgerRow[] {
  return ledger.some((row) => row.key === key)
    ? ledger.map((row) => (row.key === key ? { ...row, requests: row.requests + 1 } : row))
    : [...ledger, { key, kind, amount, requests: 1, ...(!answered && { flagged: true as const }) }];
}
