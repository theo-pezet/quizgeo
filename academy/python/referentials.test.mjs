import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISES } from "./content/index.mjs";
import { objectivesOf, PYTHON_SKILLS } from "./skills.mjs";
import { REFERENTIALS, isReferenceKey, referenceKey, referentialFor, resolveReference } from "./referentials.mjs";

test("every current exercise version has an identical frozen referential", () => {
  let count = 0;
  for (const ex of EXERCISES) {
    const key = referenceKey(ex.id, ex.version);
    assert.ok(isReferenceKey(key), key);
    assert.ok(Object.hasOwn(REFERENTIALS, key), `missing frozen referential ${key}: add a new <id>@<version> entry, do not edit an old one`);
    assert.deepEqual(REFERENTIALS[key], objectivesOf(ex), `${key} differs from the current exercise definition: bump the exercise version and add a new entry`);
    assert.ok(Object.isFrozen(REFERENTIALS[key]), `${key} must stay frozen`);
    count++;
  }
  assert.ok(count >= EXERCISES.length && Object.keys(REFERENTIALS).length >= count);
  assert.ok(Object.isFrozen(REFERENTIALS));
});

test("frozen referentials are well formed, use known skills, and cannot be edited", () => {
  for (const [key, tests] of Object.entries(REFERENTIALS)) {
    assert.ok(isReferenceKey(key), key);
    assert.ok(Object.isFrozen(tests), key);
    const entries = Object.entries(tests);
    assert.ok(entries.length > 0, key);
    for (const [name, skill] of entries) {
      assert.match(name, /^[A-Za-z0-9_]{1,80}$/);
      assert.ok(PYTHON_SKILLS[skill], `${key}: unknown skill ${skill}`);
    }
  }
  assert.throws(() => {
    REFERENTIALS["new@1"] = {};
  }, TypeError);
  assert.equal(Object.hasOwn(REFERENTIALS, "new@1"), false);
});

test("resolveReference uses an explicit evaluationRef and falls back to exerciseId@version for legacy attempts", () => {
  const declared = resolveReference({ exerciseId: "py0.ctr", version: 1, evaluationRef: "py0.ctr@1" });
  assert.equal(declared.source, "declared");
  assert.equal(declared.key, "py0.ctr@1");
  assert.equal(declared.tests.test_ctr_value, "python.arithmetic-operators.write");
  const legacy = resolveReference({ exerciseId: "py0.ctr", version: 1 });
  assert.equal(legacy.source, "legacy-version");
  assert.equal(legacy.key, "py0.ctr@1");
  assert.equal(resolveReference({ exerciseId: "ghost", version: 2 }).error, "unknown-reference");
  assert.equal(resolveReference({ exerciseId: "ghost", version: 2, evaluationRef: "ghost@2" }).error, "unknown-reference");
  assert.equal(resolveReference({ exerciseId: "py0.ctr", version: 1, evaluationRef: "py0.ctr@2" }).error, "mismatched-reference");
  assert.equal(resolveReference({ exerciseId: "py0.ctr", version: 1, evaluationRef: "bad ref" }).error, "invalid-reference");
  assert.equal(referentialFor("py0.ctr", 1), REFERENTIALS["py0.ctr@1"]);
  assert.equal(referentialFor("ghost", 1), null);
});
