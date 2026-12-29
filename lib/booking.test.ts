import assert from "node:assert/strict";
import { test } from "node:test";
import { CODE, empty, finish, isDoubleBooked, isRunning, nextTurn, press, step, withdraw, type Bookings } from "./booking.ts";

const santorini = { checkIn: 1, checkOut: 4 };
const athens = { checkIn: 3, checkOut: 6 };
const both = (locking: boolean, b = athens) => press(press(empty(locking), "A", santorini), "B", b);

/** Every step as "tab line", with a star while it waits for the lock. */
function trace(state: Bookings) {
  const steps: string[] = [];
  while (nextTurn(state)) {
    state = step(state);
    const request = state.requests[state.ran!]!;
    steps.push(`${state.ran} ${request.line}${request.waiting ? "*" : ""}`);
  }
  return steps;
}

test("without the lock, both tabs check before either writes, and the guest is booked twice", () => {
  assert.deepEqual(trace(both(false)), ["A check", "B check", "A insert", "B insert", "A return", "B return"]);
  const end = finish(both(false));
  assert.equal(end.rows.length, 2);
  assert.equal(isDoubleBooked(end), true);
});

test("without the lock, booking one after the other is still refused by the date check", () => {
  const end = finish(press(finish(press(empty(false), "A", santorini)), "B", athens));
  assert.deepEqual(end.rows.map((row) => row.tab), ["A"]);
  assert.equal(end.requests.B?.taken, true);
});

test("with the lock, the second tab waits, then sees the first tab's row", () => {
  assert.deepEqual(trace(both(true)), [
    "A lock", "B lock*", "A check", "A insert", "A unlock", "B lock", "A return", "B check", "B insert", "B unlock", "B return",
  ]);
  const end = finish(both(true));
  assert.deepEqual(end.rows.map((row) => row.tab), ["A"]);
  assert.equal(end.holder, null);
});

test("with the lock, a second press at any moment never books a night twice", () => {
  for (let delay = 0; delay < 8; delay++) {
    let state = press(empty(true), "B", athens);
    for (let i = 0; i < delay; i++) state = step(state);
    const end = finish(press(state, "A", santorini));
    assert.equal(end.rows.length, 1, `pressed after ${delay} steps`);
  }
});

test("without the lock, the second press only slips through before the first row is written", () => {
  const rowsAfter = (delay: number) => {
    let state = press(empty(false), "A", santorini);
    for (let i = 0; i < delay; i++) state = step(state);
    return finish(press(state, "B", athens)).rows.length;
  };
  assert.deepEqual([0, 1, 2, 3].map(rowsAfter), [2, 2, 1, 1]);
});

test("stays that share no night are both booked, with or without the lock", () => {
  for (const locking of [true, false]) {
    const end = finish(both(locking, { checkIn: 4, checkOut: 7 }));
    assert.equal(end.rows.length, 2);
    assert.equal(isDoubleBooked(end), false);
  }
});

test("withdrawing a tab mid-run gives up its lock, and the other goes on", () => {
  const held = step(step(both(true)));
  assert.equal(held.holder, "A");
  const end = finish(withdraw(held, "A"));
  assert.deepEqual(end.rows.map((row) => row.tab), ["B"]);
  assert.equal(isRunning(end), false);
});

test("pressing twice in one tab changes nothing while its request runs", () => {
  const running = step(both(true));
  assert.equal(press(running, "A", athens), running);
});

test("every line the model runs is in the code on show", () => {
  assert.deepEqual(CODE.flatMap(({ line }) => line ?? []), ["lock", "check", "insert", "unlock", "return"]);
});

test("taking back a booking also clears the refusal it caused, and nothing else", () => {
  const refused = finish(both(true));
  assert.equal(refused.requests.B?.taken, true);
  assert.equal(withdraw(refused, "A").requests.B, undefined);
  assert.equal(withdraw(refused, "B").requests.A?.taken, false);
  assert.deepEqual(withdraw(refused, "B").rows.map((row) => row.tab), ["A"]);
});
