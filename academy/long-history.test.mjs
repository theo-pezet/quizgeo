// Thousands of results: what each page computes must not grow with attempts × helps.
import { test } from "node:test";
import assert from "node:assert/strict";
import { attemptLevel } from "./evidence.mjs";
import { helpOf } from "./progress.mjs";
import { longDate } from "./ui-kit.mjs";

const at = (i) => new Date(Date.parse("2026-06-01T08:00:00.000Z") + i * 3_600_000).toISOString();
const help = (i) => ({ id: "h" + i, attemptId: "a" + i, caseId: "c", type: "solution", skills: ["s"], label: "L" + i, at: at(i) });
const attempt = (i) => ({ id: "a" + i, results: { s: "correct" }, skills: ["s"], startedAt: at(i), at: at(i) });

test("the helps are read once for all the attempts", () => {
  let read = 0;
  const events = Array.from({ length: 1000 }, (_, i) => { const e = help(i); return { ...e, get attemptId() { read++; return e.attemptId; } }; });
  for (let i = 0; i < 1000; i++) assert.ok(attemptLevel(attempt(i), events, "s") < 4);
  const state = { helpEvents: events };
  for (let i = 0; i < 1000; i++) assert.deepEqual(helpOf(state, "a" + i).map((e) => e.label), ["L" + i]);
  assert.ok(read <= 5000, String(read)); // 2,000,000 when each attempt reads every help
});

test("a help added later counts at once, and a shorter or other list is read again", () => {
  const events = [help(1)];
  assert.equal(attemptLevel(attempt(2), events, "s"), 4);
  events.push(help(2));
  assert.ok(attemptLevel(attempt(2), events, "s") < 4);
  events.push({ ...help(3), attemptId: null, type: "solution", at: at(3) }); // seen in a lesson just before
  assert.ok(attemptLevel(attempt(3), events, "s") < 4);
  events.length = 0;
  assert.equal(attemptLevel(attempt(2), events, "s"), 4);
  assert.equal(attemptLevel(attempt(2), [], "s"), 4);
});

test("writing a date does not prepare the language again for each line", () => {
  const before = Date.prototype.toLocaleDateString;
  let calls = 0;
  Date.prototype.toLocaleDateString = function (...a) { calls++; return before.apply(this, a); };
  try {
    for (let i = 0; i < 50; i++) longDate(at(i));
  } finally {
    Date.prototype.toLocaleDateString = before;
  }
  assert.equal(calls, 0);
});
