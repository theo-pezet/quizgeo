// The answers of a quick check are mixed on the screen. An explanation that
// says “the second is a fact” would then speak of another answer.
import test from "node:test";
import assert from "node:assert/strict";
import { LESSONS, exerciseFor, itemOf } from "./index.mjs";

const PLACE = /\bthe (first|second|third|last)( one| answer| option| sentence)? (is|says|hides|gives|asks|would|could|an?|the)\b/i;

test("no explanation names an answer by its place", () => {
  assert.match("The second is a fact, and the third says nothing.", PLACE);
  const found = [];
  let read = 0;
  for (const lesson of LESSONS) {
    if (!lesson.checks?.length) continue;
    for (let seed = 1; seed <= lesson.checks.length; seed += 1) {
      const item = exerciseFor({ ...itemOf(lesson.id, "check").ref, seed });
      read += 1;
      if (PLACE.test(item.steps[0])) found.push(`${item.id}: ${item.steps[0]}`);
    }
  }
  assert.ok(read > 400, `${read} explanations read`);
  assert.deepEqual(found, []);
});
