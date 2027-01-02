// A Python review comes first from a module the learner has practised.
import assert from "node:assert/strict";
import test from "node:test";
import { MODULES, exerciseById, moduleOf } from "./content/index.mjs";
import { nextActivity, practisedFirst, reviewPlan } from "./evidence.mjs";
import { objectivesOf } from "./skills.mjs";

const moduleId = (id) => moduleOf(id)?.id;
const skillsOf = (x) => [...new Set(Object.values(objectivesOf(x)))];

test("nothing is lost, and practised modules come first", () => {
  const { exercises, known } = practisedFirst(exerciseById, [{ exerciseId: "py3.pd-columns" }, { exerciseId: "removed" }], moduleId);
  assert.deepEqual(Object.keys(exercises).sort(), Object.keys(exerciseById).sort());
  const order = Object.keys(exercises).map(known);
  assert.equal(order.lastIndexOf(true) + 1, order.indexOf(false));
  assert.ok(known("py3.pd-columns") && !known("py0.first-print") && !known("removed"));
});

test("with no attempt, the order of the programme stays", () => {
  assert.deepEqual(Object.keys(practisedFirst(exerciseById, [], moduleId).exercises), Object.keys(exerciseById));
});

test("an activity from another module is offered only when the practised ones are used up", () => {
  let near = 0;
  for (const module of MODULES) {
    const first = module.exercises[0];
    const attempts = [{ exerciseId: first.id }];
    const { exercises, known } = practisedFirst(exerciseById, attempts, moduleId);
    for (const skill of skillsOf(first)) {
      const ev = { [skill]: { status: "independent", proofs: [{ exerciseId: first.id, level: "independent", at: "2026-12-01T00:00:00Z" }] } };
      const left = module.exercises.filter((x) => x.id !== first.id && skillsOf(x).includes(skill));
      const offered = [nextActivity(skill, ev, exercises)?.exercise, reviewPlan(skill, ev, exercises).candidates[0]];
      for (const x of offered) if (x && left.length) assert.ok(known(x.id), `${skill}: ${x.id}`);
      if (left.length) near++;
    }
  }
  assert.ok(near > 5, String(near));
});

test("the checks of an exercise are read once: the Passport asks for them for each skill", () => {
  let read = 0;
  const ex = { id: "x.once", kind: "function", skill: "python.functions.write", get tests() { read++; return "def test_a():\n    pass\n"; } };
  assert.deepEqual(objectivesOf(ex), { test_a: "python.functions.write" });
  assert.deepEqual(objectivesOf(ex), { test_a: "python.functions.write" });
  assert.equal(read, 1);
});
