import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISES } from "./content/index.mjs";
import { WHY_WRONG, whyWrong } from "./content/why-wrong.mjs";

const asked = EXERCISES.filter((e) => e.questions);
test("each wrong option says why it is wrong, the right one says nothing", () => {
  assert.deepEqual(Object.keys(WHY_WRONG).sort(), asked.map((e) => `${e.id}@${e.version}`).sort());
  for (const e of asked) {
    const reasons = WHY_WRONG[`${e.id}@${e.version}`];
    assert.deepEqual(Object.keys(reasons), e.questions.map((q) => q.id), e.id);
    for (const q of e.questions) {
      assert.equal(reasons[q.id].length, q.options.length, `${e.id} ${q.id}`);
      q.options.forEach((option, i) => {
        const why = whyWrong(e, q, i);
        if (i === q.answer) return assert.equal(why, null, `${e.id} ${q.id}`);
        assert.ok(why && /[.?!]$/.test(why) && why.split(/\s+/).length <= 30, `${e.id} ${q.id} ${i}: ${why}`);
        assert.ok(why !== q.explain && why !== option);
      });
    }
  }
  assert.equal(whyWrong({ id: "no.such", version: 1 }, { id: "q" }, 0), null);
});
test("no reason is used twice", () => {
  const all = Object.values(WHY_WRONG).flatMap((x) => Object.values(x).flat()).filter(Boolean);
  assert.equal(new Set(all).size, all.length);
  assert.equal(all.length, 405);
});
