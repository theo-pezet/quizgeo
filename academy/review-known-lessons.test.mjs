// A review never asks for an idea of a lesson the learner has not practised.
import assert from "node:assert/strict";
import test from "node:test";
import { LESSONS, exerciseFor, itemOf } from "./content/index.mjs";
import { itemsFor, schedule } from "./review.mjs";
import { beginItem, load, submitItem } from "./progress.mjs";

const solve = (state, lessonId, itemId, seed) => {
  beginItem(state, lessonId, itemId, { seed });
  const slot = `ex:${lessonId}/${itemId}`;
  const answers = Object.fromEntries(state.pending[slot].snapshot.fields.map((f) => [f.key, String(f.expected)]));
  submitItem(state, slot, answers);
};

test("whatever the lesson, its first success comes back from this lesson", () => {
  let elsewhere = 0;
  for (const lesson of LESSONS) {
    if (lesson.kind === "mission") continue;
    for (const e of lesson.exercises ?? []) {
      const { ref } = itemOf(lesson.id, e.id);
      if (exerciseFor({ ...ref, seed: 1 }).sheet) continue; // answered with formulas
      const state = load({}).state;
      solve(state, lesson.id, e.id, 1);
      const planned = schedule(state, Date.now() + 30 * 86400000);
      assert.ok(planned.length, `${lesson.id}|${e.id}`);
      for (const r of planned) {
        assert.equal(r.lessonId, lesson.id, `${r.skill} after ${lesson.id}|${e.id}`);
        if (itemsFor(r.skill).some((i) => i.lessonId !== lesson.id)) elsewhere++;
      }
    }
  }
  assert.ok(elsewhere > 20, "several lessons do share skills: " + elsewhere);
});

test("once another lesson is practised, its exercises join the reviews", () => {
  const state = load({}).state;
  const shared = LESSONS.flatMap((l) => (l.exercises ?? []).flatMap((e) => Object.values(e.skillOf))).find((k) => new Set(itemsFor(k).filter((i) => i.kind === "exercise").map((i) => i.lessonId)).size > 1);
  const lessons = [...new Set(itemsFor(shared).filter((i) => i.kind === "exercise").map((i) => i.lessonId))];
  const at = "2026-12-01T10:00:00.000Z";
  state.attempts.push(...lessons.map((lessonId, i) => ({ id: "a" + i, caseId: "c" + i, lessonId, itemId: "x", skills: [shared], results: { [shared]: "incorrect" }, at })));
  const [review] = schedule(state).filter((r) => r.skill === shared);
  assert.equal(review.itemId, itemsFor(shared).filter((i) => i.kind === "exercise")[0].itemId, "the easiest of all known lessons");
});
