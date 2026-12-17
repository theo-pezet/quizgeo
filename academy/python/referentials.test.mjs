import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EXERCISES } from "./content/index.mjs";
import { objectivesOf, PYTHON_SKILLS } from "./skills.mjs";
import { REFERENTIALS, isReferenceKey, referenceKey, referentialFor, resolveReference } from "./referentials.mjs";
import { checkManifest, manifestFrom } from "../tools/python-referentials-manifest.mjs";

const MANIFEST = JSON.parse(readFileSync(new URL("./referentials.manifest.json", import.meta.url), "utf8"));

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
      assert.equal(typeof skill, "string", `${key}: non-string skill`);
      assert.match(name, /^[A-Za-z0-9_]{1,80}$/);
      assert.ok(PYTHON_SKILLS[skill], `${key}: unknown skill ${skill}`);
    }
  }
  assert.throws(() => {
    REFERENTIALS["new@1"] = {};
  }, TypeError);
  assert.throws(() => {
    REFERENTIALS["py0.ctr@1"].test_ctr_value = "python.programs.write";
  }, TypeError);
  assert.equal(Object.hasOwn(REFERENTIALS, "new@1"), false);
});

test("the versioned manifest detects changed, deleted or unregistered referentials", () => {
  assert.deepEqual(manifestFrom(REFERENTIALS), MANIFEST);
  assert.deepEqual(checkManifest(REFERENTIALS, MANIFEST), []);
  const changed = { ...REFERENTIALS, "py0.ctr@1": { ...REFERENTIALS["py0.ctr@1"], test_printed: "python.arithmetic-operators.write" } };
  assert.match(checkManifest(changed, MANIFEST).join("|"), /changed historical referential: py0\.ctr@1/);
  const deleted = { ...REFERENTIALS };
  delete deleted["py0.ctr@1"];
  assert.match(checkManifest(deleted, MANIFEST).join("|"), /missing historical referential: py0\.ctr@1/);
  const extra = { ...REFERENTIALS, "new@1": { test_x: "python.functions.write" } };
  assert.match(checkManifest(extra, MANIFEST).join("|"), /unregistered referential: new@1/);
  const tamperedManifest = { ...MANIFEST, entries: { ...MANIFEST.entries, "py0.ctr@1": "0".repeat(64) } };
  assert.equal(checkManifest(REFERENTIALS, tamperedManifest).length, 1);
  assert.match(checkManifest(REFERENTIALS, { format: "other" }).join("|"), /invalid referentials manifest format/);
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
