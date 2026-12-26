// Exercises with one more test: nothing else changes, and earlier proofs stay.
import test from "node:test";
import assert from "node:assert/strict";
import { exerciseById } from "./content/index.mjs";
import { STRICTER, REFUSED } from "./content/stricter.mjs";
import { REFERENTIALS } from "./referentials.mjs";

test("each stricter exercise has one more test, and the version says so", () => {
  assert.deepEqual(Object.keys(REFUSED).sort(), Object.keys(STRICTER).sort());
  for (const id of Object.keys(STRICTER)) {
    const { version, tests } = exerciseById[id];
    const now = REFERENTIALS[`${id}@${version}`], before = REFERENTIALS[`${id}@${version - 1}`];
    assert.ok(now && before, id);
    const added = Object.keys(now).filter((name) => !(name in before));
    assert.equal(added.length, 1, id);
    assert.ok(tests.includes(`def ${added[0]}(`), id);
    for (const [name, skill] of Object.entries(before)) assert.equal(now[name], skill, `${id} ${name}`);
  }
});

test("every mistake to refuse is really a change to the solution", () => {
  for (const [id, slips] of Object.entries(REFUSED)) {
    const { solution, wrong } = exerciseById[id];
    for (const [from, to] of slips) {
      assert.equal(solution.split(from).length, 2, `${id}: “${from}” must appear once`);
      assert.ok(wrong.includes(solution.replace(from, () => to)), id);
    }
  }
});
