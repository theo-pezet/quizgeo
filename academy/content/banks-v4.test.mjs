// Version 4 of the quick checks: explanations for the person who was wrong.
import test from "node:test";
import assert from "node:assert/strict";
import { RIGHT_V4, WHY_V4 } from "./banks-v4.mjs";
import { GENERATORS, LESSONS, exerciseFor, itemOf, lessonById } from "./index.mjs";

const right = (ex) => ex.fields[0].options[ex.fields[0].expected];
const before = (id) => GENERATORS[`bank.${id}@3`] ?? GENERATORS[`bank.${id}@2`];

test("version 4 changes only the explanations, and one right answer", () => {
  const changed = [];
  for (const [lessonId, why] of Object.entries(WHY_V4)) {
    const { checks } = lessonById[lessonId];
    for (const id of Object.keys(why)) assert.ok(checks.some((c) => c.id === id), `${lessonId} ${id} exists`);
    for (let seed = 1; seed <= checks.length; seed++) {
      const [old, now] = [before(lessonId)(seed), exerciseFor({ ...itemOf(lessonId, "check").ref, seed })];
      const id = now.id.split(".").at(-1);
      assert.equal(now.id, old.id);
      assert.equal(now.question, old.question);
      assert.deepEqual(now.skillOf, old.skillOf);
      assert.equal(now.fields[0].expected, old.fields[0].expected);
      if (right(now) !== right(old)) changed.push(`${lessonId}/${id}`);
      assert.equal(right(now), RIGHT_V4[lessonId]?.[id] ?? right(old));
      assert.deepEqual(now.fields[0].options.filter((o) => o !== right(now)), old.fields[0].options.filter((o) => o !== right(old)));
      assert.deepEqual(now.steps, why[id] ? [why[id]] : old.steps);
    }
  }
  assert.deepEqual(changed, ["exp.business/diff"]);
});

test("every explanation is a real sentence, short enough to read", () => {
  let all = 0;
  for (const l of LESSONS.filter((x) => WHY_V4[x.id]))
    for (let seed = 1; seed <= (l.checks?.length ?? 0); seed++) {
      const [text] = exerciseFor({ ...itemOf(l.id, "check").ref, seed }).steps;
      all++;
      assert.ok(text.length >= 60 && text.length <= 200, `${l.id}: ${text}`);
      assert.match(text, /[.!”]$/, text);
    }
  assert.ok(all > 250);
});

test("no explanation turns a p-value into the probability of an effect", () => {
  for (const why of Object.values(WHY_V4))
    for (const text of Object.values(why)) assert.doesNotMatch(text, /probability (that )?(the )?(H0|effect|treatment)/i, text);
});
