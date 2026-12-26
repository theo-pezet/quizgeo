// Version 3 of the quick checks: the length of an answer gives nothing away.
import test from "node:test";
import assert from "node:assert/strict";
import { RIGHT_V3, WRONG_V3 } from "./banks-v3.mjs";
import { GENERATORS, LESSONS, exerciseFor, itemOf, lessonById } from "./index.mjs";

test("version 3 keeps every question, its right answer and its skill", () => {
  for (const [lessonId, wrong] of Object.entries(WRONG_V3)) {
    const { checks } = lessonById[lessonId];
    for (const [id, options] of Object.entries(wrong)) {
      const c = checks.find((x) => x.id === id);
      assert.ok(c, `${lessonId} ${id} exists`);
      assert.equal(options.length, c.options.length - 1, id);
      assert.equal(new Set([...options, c.options[c.answer]]).size, c.options.length, id);
    }
    for (let seed = 1; seed <= checks.length; seed++) {
      const [before, after] = [2, 3].map((v) => GENERATORS[`bank.${lessonId}@${v}`](seed));
      assert.equal(after.id, before.id);
      assert.equal(after.question, before.question);
      assert.deepEqual(after.skillOf, before.skillOf);
      const right = (ex) => ex.fields[0].options[ex.fields[0].expected];
      assert.equal(right(after), RIGHT_V3[lessonId]?.[after.id.split(".").at(-1)] ?? right(before));
    }
  }
});

test("the longest answer is not a good guess", () => {
  let all = 0, longest = 0, shortest = 0;
  for (const l of LESSONS) {
    for (let seed = 1; seed <= (l.checks?.length ?? 0); seed++) {
      const [f] = exerciseFor({ ...itemOf(l.id, "check").ref, seed }).fields;
      const others = f.options.filter((_, i) => i !== f.expected).map((o) => o.length);
      all++;
      if (f.options[f.expected].length > Math.max(...others)) longest++;
      if (f.options[f.expected].length < Math.min(...others)) shortest++;
    }
  }
  assert.ok(all > 250);
  assert.ok(longest / all < 0.35, `longest: ${longest} of ${all}`);
  assert.ok(shortest / all < 0.35, `shortest: ${shortest} of ${all}`);
});

// The average of all the lessons hid some where the longest answer was almost always right.
test("in no lesson is the right answer often much longer than the others", () => {
  for (const l of LESSONS) {
    const much = (l.checks ?? []).filter((_, i) => {
      const [f] = exerciseFor({ ...itemOf(l.id, "check").ref, seed: i + 1 }).fields;
      return f.options.every((o, k) => k === f.expected || o.length * 1.15 + 1 < f.options[f.expected].length);
    });
    assert.ok(much.length <= Math.max(1, (l.checks?.length ?? 0) / 3), `${l.id}: ${much.map((c) => c.id)}`);
  }
});
