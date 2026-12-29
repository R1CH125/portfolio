import assert from "node:assert/strict";
import { test } from "node:test";
import { sharedNights, staysOverlap } from "./stays.ts";

const stay = (checkIn: number, checkOut: number) => ({ checkIn, checkOut });

test("a shared night clashes, whichever stay comes first", () => {
  assert.equal(staysOverlap(stay(1, 4), stay(3, 7)), true);
  assert.equal(staysOverlap(stay(3, 7), stay(1, 4)), true);
  assert.equal(sharedNights(stay(1, 4), stay(3, 7)), 1);
});

test("checking out and in on the same day is allowed", () => {
  assert.equal(staysOverlap(stay(1, 4), stay(4, 8)), false);
  assert.equal(staysOverlap(stay(4, 8), stay(1, 4)), false);
  assert.equal(sharedNights(stay(1, 4), stay(4, 8)), 0);
});

test("a stay inside another clashes", () => {
  assert.equal(staysOverlap(stay(0, 9), stay(3, 5)), true);
  assert.equal(sharedNights(stay(0, 9), stay(3, 5)), 2);
});

test("stays apart do not clash and share no nights", () => {
  assert.equal(staysOverlap(stay(0, 2), stay(6, 8)), false);
  assert.equal(sharedNights(stay(0, 2), stay(6, 8)), 0);
});
