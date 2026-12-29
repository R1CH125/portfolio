import assert from "node:assert/strict";
import { test } from "node:test";
import { balance, request, settle } from "./refund.ts";

test("settles only the difference", () => {
  assert.deepEqual(settle(720, 5, 240), { kind: "charge", amount: 480 });
  assert.deepEqual(settle(720, 2, 240), { kind: "refund", amount: 240 });
  assert.deepEqual(settle(720, 3, 240), { kind: "even", amount: 0 });
});

test("a repeated key finds the first refund instead of making another", () => {
  const once = request([], "change-1", "refund", 240);
  const thrice = request(request(once, "change-1", "refund", 240), "change-1", "refund", 240);
  assert.deepEqual(thrice, [{ key: "change-1", kind: "refund", amount: 240, requests: 3 }]);
});

test("a repeat keeps the first amount, and a different change gets its own row", () => {
  const ledger = request(request([], "change-1", "refund", 240), "change-1", "refund", 999);
  assert.equal(ledger[0].amount, 240);
  assert.equal(request(ledger, "change-2", "charge", 480).length, 2);
});

test("a second change is settled against what the guest has paid by then", () => {
  const refunded = request([], "change-1", "refund", 240);
  assert.deepEqual(settle(balance(720, refunded), 4, 240), { kind: "charge", amount: 480 });
  const charged = request(refunded, "change-2", "charge", 480);
  assert.deepEqual(settle(balance(720, charged), 3, 240), { kind: "refund", amount: 240 });
});

test("repeated clicks do not change the balance", () => {
  const twice = request(request([], "change-1", "refund", 240), "change-1", "refund", 240);
  assert.equal(balance(720, twice), 480);
});

test("a refund with no answer after 23 hours is flagged, never retried, and leaves the booking as it was", () => {
  const flagged = request([], "change-1", "refund", 240, false);
  assert.equal(flagged[0].flagged, true);
  const again = request(flagged, "change-1", "refund", 240);
  assert.deepEqual(again, [{ key: "change-1", kind: "refund", amount: 240, requests: 2, flagged: true }]);
  assert.equal(balance(720, again), 720);
});
