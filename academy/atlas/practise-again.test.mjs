import test from "node:test";
import assert from "node:assert/strict";
import { practiseAgain } from "./practise-again.mjs";

const now = Date.parse("2026-12-20T12:00:00.000Z");
const at = (days) => new Date(now - days * 86_400_000).toISOString();
const item = (id, days, more = {}) => ({ id, passed: true, lastPassed: true, attemptAt: days === null ? null : at(days), draftAt: null, ...more });
const ids = (items, number = 4, limit) => practiseAgain([{ number, items }], now, limit).map((found) => found.id);

test("only finished work that has rested long enough comes back, oldest first", () => {
  assert.deepEqual(ids([item("six", 6.9), item("seven", 7), item("old", 30), item("new", null, { passed: false, lastPassed: false })]), ["old", "seven"]);
  assert.deepEqual(ids([item("failed since", 9, { lastPassed: false }), item("being edited", 9, { draftAt: at(1) }), item("saved before the test", 9, { draftAt: at(10) })]), ["saved before the test"]);
});

test("the list stays short and leaves out the HTML modules", () => {
  assert.equal(ids([1, 2, 3, 4, 5].map((n) => item(String(n), 10 + n))).length, 3);
  assert.deepEqual(ids([item("html", 30)], 1), []);
  assert.deepEqual(practiseAgain([], now), []);
});

test("a clock that went back suggests nothing", () => {
  assert.deepEqual(ids([item("future", -3)]), []);
});
