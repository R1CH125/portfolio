/** A stay, in whole days. The guest sleeps every night from checkIn up to, but not including, checkOut. */
export type Stay = { checkIn: number; checkOut: number };

/** Two stays clash when each one starts before the other ends. Checking out and in on the same day is fine. */
export function staysOverlap(a: Stay, b: Stay): boolean {
  return a.checkIn < b.checkOut && b.checkIn < a.checkOut;
}

/** How many nights both stays claim. */
export function sharedNights(a: Stay, b: Stay): number {
  return Math.max(0, Math.min(a.checkOut, b.checkOut) - Math.max(a.checkIn, b.checkIn));
}
