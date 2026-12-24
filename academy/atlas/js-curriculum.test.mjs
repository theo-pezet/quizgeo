// ATLAS Module 2 — JavaScript Fundamentals: permanent Node tests for the
// durable-credit curriculum edition 3, frozen historical referentials,
// generated plans, host grading and integrity-hardened summaries.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

import { validateSynchronousSource, JS_SYNC_SUBSET_CONTRACT } from "../../prototypes/atlas-js-isolation-poc/shared/js-subset.mjs";
import { validateHostPortMessage } from "../../prototypes/atlas-js-isolation-poc/shared/protocol.mjs";
import {
  ATLAS_JS_CURRICULUM_CONTRACT,
  ATLAS_JS_MODULE2_ID,
  ATLAS_JS_MODULE2_VERSION,
  ATLAS_JS_MODULE2_SUPERSEDED_VERSION,
  ATLAS_JS_MODULE2_SUPERSEDED_VERSION_V1,
  ATLAS_JS_CURRICULUM_DEFAULT_SEED,
  ATLAS_JS_CURRICULUM_POLICY,
  ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY,
  ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY_V1,
  ATLAS_JS_CURRICULUM_DURABLE_CREDIT,
  ATLAS_JS_CURRICULUM_GATES,
  ATLAS_JS_CURRICULUM_OUTCOME_LABELS,
  ATLAS_JS_CURRICULUM_STATUS_LABELS,
  ATLAS_JS_CURRICULUM_FREE_EXECUTION_OUTCOME,
  ATLAS_JS_CURRICULUM_FREE_EXECUTION_LABEL,
  ATLAS_JS_CURRICULUM_SKILLS,
  ATLAS_JS_CURRICULUM_ASSISTANCE_EVENT_SCHEMA,
  ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS,
  ATLAS_JS_MODULE2_ACTIVITIES,
  ATLAS_JS_MODULE2_PROJECT,
  ATLAS_JS_MODULE2_WORK_ITEMS,
  ATLAS_JS_MODULE2_MODULE,
  ATLAS_JS_CURRICULUM_REFERENTIALS,
  getAtlasJsCurriculumItem,
  getAtlasJsCurriculumReferential,
  createAtlasJsCurriculumAssistanceEvent,
} from "./js-curriculum-content.mjs";
import {
  isAtlasJsCurriculumItemId,
  curriculumDisplayList,
  isValidAtlasJsCurriculumSeed,
  getAtlasJsCurriculumPlan,
  evaluateAtlasJsCurriculumScenario,
  createAtlasJsCurriculumSkippedResult,
  summarizeAtlasJsCurriculumEvaluation,
  classifyAtlasJsCurriculumExecution,
} from "./js-curriculum.mjs";
import { ATLAS_SKILLS, ATLAS_WORK_ITEMS } from "./content.mjs";
import { ATLAS_EVALUATION_REFERENTIALS } from "./contract.mjs";

const EXPECTED_ACTIVITIES = [
  ["atlas.js-variables-types", "Variables, constants and types", "web.js-variables-types.apply"],
  ["atlas.js-operators-metrics", "Operators and commercial indicators", "web.js-operators-metrics.apply"],
  ["atlas.js-conditions", "Conditions and decision rules", "web.js-conditions.apply"],
  ["atlas.js-functions", "Functions and reusable calculations", "web.js-functions.apply"],
  ["atlas.js-arrays-objects", "Arrays, objects and loops", "web.js-arrays-objects.apply"],
  ["atlas.js-debugging", "Diagnosing and fixing a broken calculation", "web.js-debugging.apply"],
];
const EXPECTED_PROJECT_SKILLS = [
  "web.js-variables-types.apply",
  "web.js-operators-metrics.apply",
  "web.js-conditions.apply",
  "web.js-functions.apply",
  "web.js-arrays-objects.apply",
];
const EXPECTED_FIXED_COUNTS = {
  "atlas.js-variables-types": 4,
  "atlas.js-operators-metrics": 4,
  "atlas.js-conditions": 5,
  "atlas.js-functions": 6,
  "atlas.js-arrays-objects": 4,
  "atlas.js-debugging": 4,
  "atlas.js-order-engine": 32,
};

test("Module 2 content: six English e-commerce activities and one mini-project, complete and progressive", () => {
  assert.equal(ATLAS_JS_CURRICULUM_CONTRACT, "atlas-js-curriculum@1");
  assert.equal(ATLAS_JS_MODULE2_ID, "module2-javascript-fundamentals");
  assert.equal(ATLAS_JS_MODULE2_VERSION, "atlas-js-module2@3");
  assert.equal(ATLAS_JS_MODULE2_SUPERSEDED_VERSION, "atlas-js-module2@2");
  assert.equal(ATLAS_JS_MODULE2_SUPERSEDED_VERSION_V1, "atlas-js-module2@1");
  assert.equal(ATLAS_JS_CURRICULUM_POLICY, "atlas-js-module2-durable@3");
  assert.equal(ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY, "atlas-js-module2-experimental@2");
  assert.equal(ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY_V1, "atlas-js-module2-experimental@1");
  assert.equal(ATLAS_JS_CURRICULUM_DURABLE_CREDIT, true);
  assert.equal(Number.isInteger(ATLAS_JS_CURRICULUM_DEFAULT_SEED), true);
  assert.equal(ATLAS_JS_MODULE2_ACTIVITIES.length, 6);
  assert.equal(ATLAS_JS_MODULE2_WORK_ITEMS.length, 7);
  assert.equal(ATLAS_JS_MODULE2_MODULE.id, ATLAS_JS_MODULE2_ID);
  assert.equal(ATLAS_JS_MODULE2_MODULE.number, 2);
  assert.equal(ATLAS_JS_MODULE2_MODULE.projectId, ATLAS_JS_MODULE2_PROJECT.id);
  assert.deepEqual([...ATLAS_JS_MODULE2_MODULE.activityIds], EXPECTED_ACTIVITIES.map(([id]) => id));
  assert.deepEqual([...ATLAS_JS_MODULE2_MODULE.workItemIds], [...EXPECTED_ACTIVITIES.map(([id]) => id), ATLAS_JS_MODULE2_PROJECT.id]);
  assert.deepEqual([...ATLAS_JS_MODULE2_ACTIVITIES.map((item) => item.id)], EXPECTED_ACTIVITIES.map(([id]) => id));
  assert.deepEqual([...ATLAS_JS_MODULE2_ACTIVITIES.map((item) => item.title)], EXPECTED_ACTIVITIES.map(([, title]) => title));
  assert.deepEqual([...ATLAS_JS_MODULE2_ACTIVITIES.map((item) => item.skill)], EXPECTED_ACTIVITIES.map(([, , skill]) => skill));
  assert.equal(ATLAS_JS_MODULE2_PROJECT.kind, "project");
  assert.deepEqual([...ATLAS_JS_MODULE2_PROJECT.skills], EXPECTED_PROJECT_SKILLS);
  assert.deepEqual(Object.keys(ATLAS_JS_CURRICULUM_SKILLS).sort(), EXPECTED_ACTIVITIES.map(([, , skill]) => skill).sort());
  assert.equal(ATLAS_JS_MODULE2_PROJECT.entry, null);
  assert.ok(ATLAS_JS_MODULE2_PROJECT.entryFunctions.length >= 4);
  assert.equal(curriculumDisplayList().length, 7);
  assert.deepEqual(curriculumDisplayList().map((entry) => entry.kind), ["activity", "activity", "activity", "activity", "activity", "activity", "project"]);
  assert.equal(isAtlasJsCurriculumItemId("atlas.js-order-engine"), true);
  assert.equal(isAtlasJsCurriculumItemId("missing"), false);

  const codeFields = (item) => [item.starterCode, item.solutionCode, item.guidedExample?.code ?? ""].join("\n");
  for (const [index, item] of ATLAS_JS_MODULE2_WORK_ITEMS.entries()) {
    assert.equal(item.moduleId, ATLAS_JS_MODULE2_ID);
    assert.equal(item.version, 3);
    assert.equal(item.number, index + 1);
    assert.match(item.id, /^atlas\.js-[a-z0-9-]+$/);
    assert.match(item.evaluationRef, /^atlas:atlas\.js-[a-z0-9-]+@3$/);
    assert.equal(item.evaluationRef, `atlas:${item.id}@${item.version}`);
    for (const field of ["title", "summary", "brief", "explanation", "solutionExplanation"]) {
      assert.equal(typeof item[field], "string", `${item.id}.${field}`);
      assert.ok(item[field].trim().length >= (field === "title" ? 5 : 40), `${item.id}.${field} is documented`);
    }
    for (const field of ["objectives", "prerequisites", "tasks", "hints"]) {
      assert.ok(Array.isArray(item[field]), `${item.id}.${field}`);
      assert.ok(item[field].length >= (field === "hints" ? 3 : field === "prerequisites" ? 1 : 2), `${item.id}.${field} length`);
      assert.ok(item[field].every((value) => typeof value === "string" && value.trim().length > 0), `${item.id}.${field} strings`);
    }
    assert.ok(Array.isArray(item.tests) && item.tests.length >= 2, `${item.id}.tests length`);
    assert.equal(item.hints.length, 3);
    assert.ok(item.hints[0] !== item.hints[1] && item.hints[1] !== item.hints[2], `${item.id}: progressive distinct hints`);
    assert.ok(item.guidedExample && item.guidedExample.title && item.guidedExample.code && item.guidedExample.note, `${item.id}: guided example`);
    assert.ok(item.guidedExample.expectedOutput, `${item.id}: guided expected output`);
    assert.ok(item.starterCode && item.solutionCode && item.starterCode !== item.solutionCode, `${item.id}: starter differs from solution`);
    assert.ok(!/\b(document|addEventListener|innerHTML|querySelector|setTimeout|Promise|async|await)\b/.test(codeFields(item)), `${item.id}: code stays synchronous and DOM-free`);
    assert.ok(/Harbor & Pine|Harbor &amp; Pine|catalogue|order|shipping|product|commercial/i.test(`${item.title} ${item.summary} ${item.brief} ${item.explanation}`), `${item.id}: e-commerce Harbour & Pine context`);
    assert.equal(item.scenarioCounts.fixed, EXPECTED_FIXED_COUNTS[item.id], `${item.id}: fixed scenario count`);
    assert.equal(item.scenarioCounts.generated, item.kind === "project" ? 5 : 3, `${item.id}: generated scenario count`);
    assert.ok(item.tests.length >= 2);
    assert.equal(new Set(item.tests.map((testEntry) => testEntry.id)).size, item.tests.length);
    for (const testEntry of item.tests) {
      assert.ok(testEntry.id && testEntry.label && testEntry.description, `${item.id}: test metadata`);
    }
    const skills = item.skills ?? [item.skill];
    for (const skill of skills) assert.ok(ATLAS_JS_CURRICULUM_SKILLS[skill], `${item.id}: known skill ${skill}`);
    assert.deepEqual(Object.keys(item.skillChecks).sort(), [...skills].sort());
    for (const skill of skills) {
      assert.ok(item.skillChecks[skill].length > 0);
      for (const checkId of item.skillChecks[skill]) assert.ok(item.tests.some((testEntry) => testEntry.id === checkId), `${item.id}: ${skill} maps known check ${checkId}`);
    }
    const solutionValidation = validateSynchronousSource(item.solutionCode);
    assert.equal(solutionValidation.ok, true, `${item.id}: official solution must stay inside ${JS_SYNC_SUBSET_CONTRACT}: ${solutionValidation.code}: ${solutionValidation.message}`);
    assert.equal(solutionValidation.code, "in-scope");
    const starterValidation = validateSynchronousSource(item.starterCode);
    assert.equal(starterValidation.ok, true, `${item.id}: starter must stay inside the synchronous subset: ${starterValidation.code}: ${starterValidation.message}`);
  }
  for (const activity of ATLAS_JS_MODULE2_ACTIVITIES) {
    assert.deepEqual([...activity.skills], [activity.skill]);
    assert.equal(activity.kind, "activity");
  }
  // Module 2 remains separate from the HTML/CSS work-item/referential tables;
  // its six durable skills and the six Module 3 DOM skills are registered in
  // the Skill passport.
  assert.equal(Object.keys(ATLAS_SKILLS).length, 24);
  assert.equal(ATLAS_WORK_ITEMS.length, 14);
  for (const skill of Object.keys(ATLAS_JS_CURRICULUM_SKILLS)) assert.ok(Object.hasOwn(ATLAS_SKILLS, skill));
  assert.ok(!Object.keys(ATLAS_EVALUATION_REFERENTIALS).some((id) => /\bjs\b|javascript/i.test(id)));
  for (const item of ATLAS_JS_MODULE2_WORK_ITEMS) {
    assert.equal(Object.prototype.hasOwnProperty.call(ATLAS_EVALUATION_REFERENTIALS, item.evaluationRef), false);
  }
  const source = ["js-curriculum-content.mjs", "js-curriculum.mjs"].map((file) => readFileSync(new URL(`./${file}`, import.meta.url), "utf8")).join("\n");
  assert.ok(!/\b(?:createAtlasAttempt|saveCheck|addHelp|saveDraft|indexedDB|localStorage|sessionStorage)\b/.test(source), "Module 2 must not implement durable persistence");
  assert.ok(!/from\s+["']\.\/(?:storage|contract)\.mjs["']/.test(source), "Module 2 must not touch ATLAS storage/evidence modules");
  assert.ok(ATLAS_JS_MODULE2_PROJECT.tasks.some((task) => /Do not use DOM APIs, events/.test(task)));
});

test("Module 2 referentials: durable version 3 appended, versions 2 and 1 kept frozen, explicit gates and versioned credit", () => {
  const allItemIds = EXPECTED_ACTIVITIES.map(([id]) => id).concat("atlas.js-order-engine");
  const expectedV1Keys = allItemIds.map((id) => `atlas:${id}@1`);
  const expectedV2Keys = allItemIds.map((id) => `atlas:${id}@2`);
  const expectedV3Keys = allItemIds.map((id) => `atlas:${id}@3`);
  assert.equal(Object.keys(ATLAS_JS_CURRICULUM_REFERENTIALS).length, 21);
  assert.deepEqual(Object.keys(ATLAS_JS_CURRICULUM_REFERENTIALS), [...expectedV1Keys, ...expectedV2Keys, ...expectedV3Keys]);
  assert.ok(Object.isFrozen(ATLAS_JS_CURRICULUM_REFERENTIALS));
  assert.deepEqual([...ATLAS_JS_CURRICULUM_GATES], ["sync-subset", "observations-valid"]);
  for (const item of ATLAS_JS_MODULE2_WORK_ITEMS) {
    const ref = getAtlasJsCurriculumReferential(item);
    assert.ok(ref, item.id);
    assert.equal(ref, ATLAS_JS_CURRICULUM_REFERENTIALS[item.evaluationRef]);
    assert.equal(ref.activityId, item.id);
    assert.equal(ref.version, 3);
    assert.equal(ref.moduleId, ATLAS_JS_MODULE2_ID);
    assert.equal(ref.edition, ATLAS_JS_MODULE2_VERSION);
    assert.equal(ref.edition, "atlas-js-module2@3");
    assert.equal(ref.evaluationRef, item.evaluationRef);
    assert.equal(ref.evaluationRef, `atlas:${item.id}@3`);
    assert.equal(ref.policy, ATLAS_JS_CURRICULUM_POLICY);
    assert.equal(ref.policy, "atlas-js-module2-durable@3");
    assert.equal(ref.durableCredit, true);
    assert.ok(Object.isFrozen(ref) && Object.isFrozen(ref.checks) && Object.isFrozen(ref.gates) && Object.isFrozen(ref.skills) && Object.isFrozen(ref.skillChecks));
    for (const skill of ref.skills) assert.ok(Object.isFrozen(ref.skillChecks[skill]), `${item.id}: frozen skill mapping ${skill}`);
    assert.deepEqual([...ref.checks], item.tests.map((testEntry) => testEntry.id));
    assert.deepEqual([...ref.gates], ["sync-subset", "observations-valid"]);
    assert.equal(ref.fixedScenarioCount, EXPECTED_FIXED_COUNTS[item.id]);
    assert.equal(ref.generatedScenarioCount, item.kind === "project" ? 5 : 3);
    for (const skill of ref.skills) {
      assert.ok(ATLAS_JS_CURRICULUM_SKILLS[skill]);
      assert.deepEqual([...ref.skillChecks[skill]], [...item.skillChecks[skill]]);
    }
    assert.equal(getAtlasJsCurriculumReferential(item.id, 3), ref);
    assert.equal(getAtlasJsCurriculumReferential(item, 3), ref);
    assert.equal(getAtlasJsCurriculumReferential(item.id, 4), null);
    assert.equal(getAtlasJsCurriculumReferential(item.id, 0), null);
    assert.equal(getAtlasJsCurriculumReferential(item.id, -1), null);
    assert.equal(getAtlasJsCurriculumReferential(item.id, "3"), null);

    // Version 2 stays byte-for-byte the CURRICULUM REVIEW 01 / PERSISTENCE
    // referential: frozen, queryable, non-durable and with its reviewed counts.
    const legacy2 = getAtlasJsCurriculumReferential(item.id, 2);
    assert.ok(legacy2, `${item.id}: legacy @2 retained`);
    assert.equal(legacy2, ATLAS_JS_CURRICULUM_REFERENTIALS[`atlas:${item.id}@2`]);
    assert.equal(getAtlasJsCurriculumReferential(item, 2), legacy2);
    assert.equal(legacy2.activityId, item.id);
    assert.equal(legacy2.version, 2);
    assert.equal(legacy2.moduleId, ATLAS_JS_MODULE2_ID);
    assert.equal(legacy2.edition, "atlas-js-module2@2");
    assert.equal(legacy2.edition, ATLAS_JS_MODULE2_SUPERSEDED_VERSION);
    assert.equal(legacy2.policy, "atlas-js-module2-experimental@2");
    assert.equal(legacy2.policy, ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY);
    assert.equal(legacy2.evaluationRef, `atlas:${item.id}@2`);
    assert.equal(legacy2.durableCredit, false);
    assert.ok(Object.isFrozen(legacy2) && Object.isFrozen(legacy2.checks) && Object.isFrozen(legacy2.gates) && Object.isFrozen(legacy2.skills) && Object.isFrozen(legacy2.skillChecks));
    assert.deepEqual([...legacy2.checks], [...ref.checks]);
    assert.deepEqual([...legacy2.skills], [...ref.skills]);
    assert.deepEqual([...legacy2.gates], ["sync-subset", "observations-valid"]);
    for (const skill of legacy2.skills) assert.deepEqual([...legacy2.skillChecks[skill]], [...ref.skillChecks[skill]]);
    assert.equal(legacy2.fixedScenarioCount, EXPECTED_FIXED_COUNTS[item.id]);
    assert.equal(legacy2.generatedScenarioCount, item.kind === "project" ? 5 : 3);

    // Version 1 stays byte-for-byte the CURRICULUM 01 mapping, frozen and
    // queryable, with the superseded edition/policy and original counts.
    const legacy = getAtlasJsCurriculumReferential(item.id, 1);
    assert.ok(legacy, `${item.id}: legacy @1 retained`);
    assert.equal(legacy, ATLAS_JS_CURRICULUM_REFERENTIALS[`atlas:${item.id}@1`]);
    assert.equal(getAtlasJsCurriculumReferential(item, 1), legacy);
    assert.equal(legacy.activityId, item.id);
    assert.equal(legacy.version, 1);
    assert.equal(legacy.moduleId, ATLAS_JS_MODULE2_ID);
    assert.equal(legacy.edition, "atlas-js-module2@1");
    assert.equal(legacy.edition, ATLAS_JS_MODULE2_SUPERSEDED_VERSION_V1);
    assert.equal(legacy.policy, "atlas-js-module2-experimental@1");
    assert.equal(legacy.policy, ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY_V1);
    assert.equal(legacy.evaluationRef, `atlas:${item.id}@1`);
    assert.equal(legacy.durableCredit, false);
    assert.ok(Object.isFrozen(legacy) && Object.isFrozen(legacy.checks) && Object.isFrozen(legacy.gates) && Object.isFrozen(legacy.skills) && Object.isFrozen(legacy.skillChecks));
    assert.deepEqual([...legacy.checks], [...ref.checks]);
    assert.deepEqual([...legacy.skills], [...ref.skills]);
    assert.deepEqual([...legacy.gates], ["sync-subset", "observations-valid"]);
    for (const skill of legacy.skills) assert.deepEqual([...legacy.skillChecks[skill]], [...ref.skillChecks[skill]]);
    assert.equal(legacy.fixedScenarioCount, item.kind === "project" ? 16 : 4);
    assert.equal(legacy.generatedScenarioCount, item.kind === "project" ? 5 : 3);
    assert.notEqual(legacy, legacy2);
    assert.notEqual(legacy2, ref);
  }
  assert.equal(getAtlasJsCurriculumReferential("atlas.js-variables-types@2"), null);
  assert.equal(getAtlasJsCurriculumReferential([]), null);
  assert.equal(getAtlasJsCurriculumReferential({ id: "unknown" }), null);
  assert.equal(getAtlasJsCurriculumReferential("unknown"), null);
  assert.equal(getAtlasJsCurriculumItem("unknown"), null);
  assert.deepEqual([...getAtlasJsCurriculumReferential("atlas.js-order-engine", 1).skillChecks["web.js-arrays-objects.apply"]], ["project-subtotal"]);
  assert.deepEqual([...getAtlasJsCurriculumReferential("atlas.js-order-engine", 2).skillChecks["web.js-arrays-objects.apply"]], ["project-subtotal"]);
  assert.deepEqual([...getAtlasJsCurriculumReferential("atlas.js-order-engine", 3).skillChecks["web.js-arrays-objects.apply"]], ["project-subtotal"]);
  assert.equal(getAtlasJsCurriculumReferential("atlas.js-order-engine", 1).fixedScenarioCount, 16);
  assert.equal(getAtlasJsCurriculumReferential("atlas.js-order-engine", 2).fixedScenarioCount, 32);
  assert.equal(getAtlasJsCurriculumReferential("atlas.js-order-engine", 3).fixedScenarioCount, 32);
});

test("Module 2 plans: fixed + bounded generated scenarios, reproducible by seed, expected values host-side and protocol-valid", () => {
  for (const item of ATLAS_JS_MODULE2_WORK_ITEMS) {
    const plan = getAtlasJsCurriculumPlan(item.id);
    const repeat = getAtlasJsCurriculumPlan(item.id, { seed: ATLAS_JS_CURRICULUM_DEFAULT_SEED });
    assert.equal(plan.contract, ATLAS_JS_CURRICULUM_CONTRACT);
    assert.equal(plan.moduleVersion, ATLAS_JS_MODULE2_VERSION);
    assert.equal(plan.evaluationRef, item.evaluationRef);
    assert.equal(plan.seed, ATLAS_JS_CURRICULUM_DEFAULT_SEED);
    assert.equal(plan.fixedScenarioCount, item.scenarioCounts.fixed);
    assert.equal(plan.generatedScenarioCount, item.scenarioCounts.generated);
    assert.equal(plan.scenarios.length, plan.fixedScenarioCount + plan.generatedScenarioCount);
    assert.deepEqual(plan.scenarios, repeat.scenarios, `${item.id}: same seed reproduces scenarios`);
    const summarizeScenarios = (p) => p.scenarios.map((scenario) => ({
      id: scenario.id,
      entry: scenario.entry,
      args: scenario.args,
      expectedType: scenario.expectedType,
      expectedValue: scenario.expectedValue,
      checkId: scenario.checkId,
      generated: scenario.generated,
    }));
    const otherSeed = getAtlasJsCurriculumPlan(item.id, { seed: (ATLAS_JS_CURRICULUM_DEFAULT_SEED + 1) >>> 0 });
    assert.notDeepEqual(
      summarizeScenarios(plan).filter((s) => s.generated),
      summarizeScenarios(otherSeed).filter((s) => s.generated),
      `${item.id}: another seed changes generated scenarios`,
    );
    const fixed = plan.scenarios.filter((scenario) => !scenario.generated);
    const generated = plan.scenarios.filter((scenario) => scenario.generated);
    assert.equal(fixed.length, plan.fixedScenarioCount);
    assert.equal(generated.length, plan.generatedScenarioCount);
    assert.equal(new Set(plan.scenarios.map((scenario) => scenario.id)).size, plan.scenarios.length);
    for (const scenario of plan.scenarios) {
      assert.ok(item.entryFunctions.includes(scenario.entry), `${item.id}: known entry ${scenario.entry}`);
      assert.ok(plan.referential.checks.includes(scenario.checkId), `${item.id}: known check ${scenario.checkId}`);
      assert.ok(["number", "string", "boolean"].includes(scenario.expectedType));
      assert.equal(typeof scenario.expectedValue, scenario.expectedType);
      if (scenario.expectedType === "number") assert.ok(Number.isFinite(scenario.expectedValue));
      assert.deepEqual([...scenario.clicks], []);
      assert.deepEqual([...scenario.observeIds], []);
      const request = validateHostPortMessage({
        v: 1, type: "evaluate", id: "js-eval-1", code: item.solutionCode,
        entry: scenario.entry, args: scenario.args, clicks: [], observeIds: [],
      });
      assert.equal(request.ok, true, `${item.id}/${scenario.id}: evaluation request stays bounded: ${request.reason}`);
      assert.ok(!JSON.stringify(request.value).includes("expected"), "expected values are never sent to the Worker");
    }
    for (const scenario of generated) {
      assert.match(scenario.id, /^generated-\d+$/);
      assert.ok(scenario.label.includes("Generated"), scenario.label);
    }
    // Empty scalar/collection boundaries documented by the contracts.
    if (item.id === "atlas.js-variables-types") {
      assert.ok(fixed.some((s) => Array.isArray(s.args) && s.args[1] === 0));
      assert.ok(generated.some((s) => s.args[1] === 0));
    }
    if (item.id === "atlas.js-conditions") {
      assert.ok(fixed.some((s) => s.args[0] === 75 && s.args[1] === false));
      assert.ok(fixed.some((s) => s.args[0] === 0));
      assert.ok(fixed.some((s) => s.id === "negative-subtotal" && s.args[0] < 0 && s.args[1] === false && s.expectedValue === 0));
    }
    if (item.id === "atlas.js-functions") {
      assert.ok(fixed.some((s) => s.id === "discount-helper-rounding" && s.args[0] === 19.99 && s.args[1] === 15 && s.expectedValue === 3));
      assert.ok(fixed.some((s) => s.id === "final-charge-rounding" && s.expectedValue === 45.88));
      assert.ok(fixed.some((s) => s.entry === "finalCharge" && s.args[3] === 0));
      assert.ok(fixed.some((s) => s.entry === "finalCharge" && s.args[3] === 9.9));
    }
    if (item.id === "atlas.js-arrays-objects") {
      assert.ok(fixed.some((s) => Array.isArray(s.args[0]) && s.args[0].length === 0));
      assert.ok(generated.some((s) => s.args[0].some((entry) => entry.quantity === 0)));
    }
    if (item.id === "atlas.js-operators-metrics") {
      const rounding = fixed.find((s) => s.id === "round-to-cents");
      const raw = rounding.args[0] * rounding.args[1] * (100 - rounding.args[2]) / 100;
      assert.notEqual(rounding.expectedValue, raw, "rounding scenario requires cent rounding");
      assert.equal(rounding.expectedValue, 5.63);
    }
    if (item.id === "atlas.js-order-engine") {
      assert.ok(fixed.some((s) => s.id === "subtotal-empty" && s.args[0].length === 0));
      assert.ok(generated.some((s) => s.id === "generated-5" && s.entry === "validateOrder" && s.expectedValue === false));
      assert.ok(fixed.some((s) => s.id === "order-small-nonmember" && s.expectedValue === 49.88));
      assert.ok(fixed.some((s) => s.id === "order-large-nonmember" && s.expectedValue === 209));
    }
  }
  for (const badSeed of [-1, 1.5, null, "42", 0x100000000, Number.NaN]) {
    assert.throws(() => getAtlasJsCurriculumPlan("atlas.js-variables-types", { seed: badSeed }), /seed/i, String(badSeed));
    assert.equal(isValidAtlasJsCurriculumSeed(badSeed), false);
  }
  assert.equal(isValidAtlasJsCurriculumSeed(0), true);
  assert.equal(isValidAtlasJsCurriculumSeed(0xffffffff), true);
  assert.throws(() => getAtlasJsCurriculumPlan("missing"), /Unknown Module 2 activity/i);
});

const okValidation = () => ({ ok: true, code: "in-scope", message: `Source accepted by the synchronous subset validator (${JS_SYNC_SUBSET_CONTRACT}).`, line: null, column: null });
const outOfScopeValidation = () => ({ ok: false, code: "out-of-scope", message: "Identifier \"Promise\" is outside the supported synchronous subset.", line: 1, column: 7 });
const notRunValidation = () => ({ ok: false, code: "not-run", message: "Evaluation did not complete in the Worker.", line: null, column: null });
const errorObject = (name = "TypeError", message = "bad") => ({ name, message, line: 1, column: 2 });
const evaluationEnvelope = (overrides = {}) => ({
  v: 1,
  type: "result",
  id: "js-eval-1",
  kind: "evaluation",
  status: "ok",
  validation: okValidation(),
  observation: { type: "number", value: 0 },
  domReadings: [],
  console: [],
  snapshotHtml: null,
  elements: null,
  error: null,
  timings: { executeMs: 1, totalMs: 2 },
  ...overrides,
});
const expectedResponse = (scenario) => ({ type: "result", result: evaluationEnvelope({ observation: { type: scenario.expectedType, value: scenario.expectedValue } }) });
const wrongValueResponse = (item, scenario) => {
  let value;
  if (scenario.expectedType === "number") value = scenario.expectedValue + 1;
  else if (scenario.expectedType === "string") value = "wrong";
  else value = !scenario.expectedValue;
  return { type: "result", result: evaluationEnvelope({ observation: { type: scenario.expectedType, value } }) };
};
const wrongTypeResponse = (scenario) => {
  const type = scenario.expectedType === "number" ? "string" : "number";
  const value = type === "string" ? "0" : 0;
  return { type: "result", result: evaluationEnvelope({ observation: { type, value } }) };
};

test("Module 2 host grading: accepted expectations, type/value failures, console/runtime/out-of-scope/timeout and summary outcomes", () => {
  for (const item of ATLAS_JS_MODULE2_WORK_ITEMS) {
    const plan = getAtlasJsCurriculumPlan(item.id);
    for (const scenario of plan.scenarios) {
      const passed = evaluateAtlasJsCurriculumScenario(item, scenario, expectedResponse(scenario));
      assert.equal(passed.status, "passed", `${item.id}/${scenario.id}`);
      assert.equal(passed.reasonCode, null);
      assert.equal(passed.checkId, scenario.checkId);
      assert.equal(passed.generated, scenario.generated);
      assert.equal(passed.expectedDisplay, scenario.expectedType === "string" ? JSON.stringify(scenario.expectedValue) : String(scenario.expectedValue));

      const wrongValue = evaluateAtlasJsCurriculumScenario(item, scenario, wrongValueResponse(item, scenario));
      assert.equal(wrongValue.status, "failed", `${item.id}/${scenario.id}`);
      assert.equal(wrongValue.reasonCode, "value-mismatch");
      assert.match(wrongValue.explanation, /Test failed — expected/);

      const wrongType = evaluateAtlasJsCurriculumScenario(item, scenario, wrongTypeResponse(scenario));
      assert.equal(wrongType.status, "failed", `${item.id}/${scenario.id}`);
      assert.equal(wrongType.reasonCode, "type-mismatch");
      assert.match(wrongType.explanation, /expected a (finite number|string|boolean)/);
    }
    const results = plan.scenarios.map((scenario) => evaluateAtlasJsCurriculumScenario(item, scenario, expectedResponse(scenario)));
    const summary = summarizeAtlasJsCurriculumEvaluation(item, results, {
      expectedScenarios: plan.scenarios, seed: plan.seed, fixedScenarioCount: plan.fixedScenarioCount,
      generatedScenarioCount: plan.generatedScenarioCount, hintsUsed: 0, codeRevision: 7,
    });
    assert.equal(summary.status, "passed");
    assert.equal(summary.outcome, "independent");
    assert.equal(summary.outcomeLabel, ATLAS_JS_CURRICULUM_OUTCOME_LABELS.independent);
    assert.equal(summary.statusLabel, ATLAS_JS_CURRICULUM_STATUS_LABELS.passed);
    assert.equal(summary.passedCount, plan.scenarios.length);
    assert.equal(summary.total, plan.scenarios.length);
    assert.equal(summary.durableCredit, true);
    assert.equal(summary.integrity.ok, true);
    assert.equal(summary.codeRevision, 7);
    assert.equal(summary.hintsUsed, 0);
    assert.equal(summary.assistance, "independent");
    assert.equal(summary.checks.length, 2 + item.tests.length);
    assert.ok(summary.checks.every((check) => check.status === "passed"));
    assert.equal(summary.skills.length, (item.skills ?? [item.skill]).length);
    assert.ok(summary.skills.every((skill) => skill.status === "demonstrated"));
    assert.deepEqual(summary.demonstratedSkills, [...(item.skills ?? [item.skill])]);
    assert.match(summary.explanation, /confirmed saved|local ATLAS Skill passport|local practice evidence/i);
    assert.equal("passed" in summary, false);
    assert.equal("credit" in summary, false);
  }

  const item = getAtlasJsCurriculumItem("atlas.js-variables-types");
  const plan = getAtlasJsCurriculumPlan(item.id);
  const scenario = plan.scenarios[0];
  // Fake PASS in console never turns a wrong observation into a pass.
  const fakeConsole = evaluateAtlasJsCurriculumScenario(item, scenario, {
    type: "result",
    result: evaluationEnvelope({
      observation: { type: "string", value: "wrong" },
      console: [{ args: [{ type: "string", value: "PASS" }] }],
    }),
  });
  assert.equal(fakeConsole.status, "failed");
  // Runtime exception, out-of-scope syntax and timeout are distinct outcomes.
  const runtimeError = evaluateAtlasJsCurriculumScenario(item, scenario, {
    type: "result",
    result: evaluationEnvelope({ status: "error", error: errorObject("TypeError", "boom"), observation: { type: "undefined", value: null } }),
  });
  assert.equal(runtimeError.status, "failed");
  assert.equal(runtimeError.reasonCode, "runtime-error");
  assert.match(runtimeError.explanation, /raised an error/);
  const outOfScope = evaluateAtlasJsCurriculumScenario(item, scenario, {
    type: "result",
    result: evaluationEnvelope({ status: "out_of_scope", validation: outOfScopeValidation(), observation: { type: "undefined", value: null } }),
  });
  assert.equal(outOfScope.status, "not-evaluated");
  assert.equal(outOfScope.reasonCode, "out-of-scope");
  assert.match(outOfScope.explanation, /outside the supported synchronous subset/);
  const timeout = evaluateAtlasJsCurriculumScenario(item, scenario, {
    type: "result",
    result: evaluationEnvelope({ status: "timeout", validation: notRunValidation(), error: errorObject("TimeoutError", "Execution exceeded the 1000 ms limit."), observation: { type: "undefined", value: null } }),
  });
  assert.equal(timeout.status, "not-evaluated");
  assert.equal(timeout.reasonCode, "timeout");
  const rejected = evaluateAtlasJsCurriculumScenario(item, scenario, { type: "rejected", reason: "busy", message: "A command is already running." });
  assert.equal(rejected.status, "not-evaluated");
  assert.equal(rejected.reasonCode, "technical");
  const skipped = createAtlasJsCurriculumSkippedResult(item, plan.scenarios[1], outOfScope);
  assert.equal(skipped.status, "not-evaluated");
  assert.equal(skipped.reasonCode, "out-of-scope");
  assert.equal(skipped.generated, false);

  // Assistance distinction: an optional hint turns a successful evaluation
  // into "with-help" but never changes the independent outcome without hints.
  const allPass = plan.scenarios.map((s) => evaluateAtlasJsCurriculumScenario(item, s, expectedResponse(s)));
  const withHelp = summarizeAtlasJsCurriculumEvaluation(item, allPass, {
    expectedScenarios: plan.scenarios, seed: plan.seed, hintsUsed: 1,
  });
  assert.equal(withHelp.status, "passed");
  assert.equal(withHelp.outcome, "with-help");
  assert.equal(withHelp.hintsUsed, 1);
  assert.equal(withHelp.assistance, "with-help");
  const clamped = summarizeAtlasJsCurriculumEvaluation(item, allPass, { expectedScenarios: plan.scenarios, hintsUsed: 99 });
  assert.equal(clamped.hintsUsed, 3);
  const allFail = plan.scenarios.map((s) => evaluateAtlasJsCurriculumScenario(item, s, wrongValueResponse(item, s)));
  const failed = summarizeAtlasJsCurriculumEvaluation(item, allFail, { expectedScenarios: plan.scenarios });
  assert.equal(failed.status, "failed");
  assert.equal(failed.outcome, "failed");
  assert.equal(failed.passedCount, 0);
  assert.deepEqual(failed.demonstratedSkills, []);
  const notEvalResults = allPass.map((r, i) => (i === 0 ? outOfScope : r));
  const notEvaluated = summarizeAtlasJsCurriculumEvaluation(item, notEvalResults, { expectedScenarios: plan.scenarios });
  assert.equal(notEvaluated.status, "not-evaluated");
  assert.equal(notEvaluated.outcome, "not-evaluated");
  assert.equal(notEvaluated.integrity.ok, true);
  assert.ok(notEvaluated.skills.every((skill) => skill.status === "not-evaluated"));
  assert.equal(notEvaluated.results[0].status, "not-evaluated");
  assert.equal(classifyAtlasJsCurriculumExecution("run").outcome, ATLAS_JS_CURRICULUM_FREE_EXECUTION_OUTCOME);
  assert.equal(classifyAtlasJsCurriculumExecution("run").evaluated, false);
  assert.equal(classifyAtlasJsCurriculumExecution("run").label, ATLAS_JS_CURRICULUM_FREE_EXECUTION_LABEL);
});

test("Module 2 project partial success distinguishes demonstrated skills and outcomes", () => {
  const item = ATLAS_JS_MODULE2_PROJECT;
  const plan = getAtlasJsCurriculumPlan(item.id);
  const passingChecks = new Set(["project-subtotal", "project-discount-rate", "project-shipping-cost"]);
  const results = plan.scenarios.map((scenario) => {
    if (passingChecks.has(scenario.checkId)) return evaluateAtlasJsCurriculumScenario(item, scenario, expectedResponse(scenario));
    const wrong = scenario.expectedType === "boolean"
      ? { type: "result", result: evaluationEnvelope({ observation: { type: "boolean", value: true } }) }
      : wrongValueResponse(item, scenario);
    return evaluateAtlasJsCurriculumScenario(item, scenario, wrong);
  });
  const summary = summarizeAtlasJsCurriculumEvaluation(item, results, {
    expectedScenarios: plan.scenarios, seed: plan.seed, fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount, hintsUsed: 0,
  });
  assert.equal(summary.status, "failed");
  assert.equal(summary.outcome, "partial");
  assert.equal(summary.outcomeLabel, ATLAS_JS_CURRICULUM_OUTCOME_LABELS.partial);
  assert.deepEqual(summary.demonstratedSkills, ["web.js-conditions.apply", "web.js-arrays-objects.apply"]);
  const statuses = Object.fromEntries(summary.checks.map((check) => [check.id, check.status]));
  assert.equal(statuses["project-subtotal"], "passed");
  assert.equal(statuses["project-discount-rate"], "passed");
  assert.equal(statuses["project-shipping-cost"], "passed");
  assert.equal(statuses["project-order-total"], "failed");
  assert.equal(statuses["project-order-validation"], "failed");
  assert.equal(statuses["sync-subset"], "passed");
  assert.equal(statuses["observations-valid"], "passed");
  const skills = Object.fromEntries(summary.skills.map((skill) => [skill.id, skill.status]));
  assert.equal(skills["web.js-conditions.apply"], "demonstrated");
  assert.equal(skills["web.js-arrays-objects.apply"], "demonstrated");
  assert.equal(skills["web.js-variables-types.apply"], "not-demonstrated");
  assert.equal(skills["web.js-operators-metrics.apply"], "not-demonstrated");
  assert.equal(skills["web.js-functions.apply"], "not-demonstrated");
  assert.match(summary.explanation, /Partial completion/);
  assert.match(summary.explanation, /2 of 5 skills demonstrated/);
});

test("Module 2 summaries fail closed on missing, extra, duplicate, unknown, malformed, mismatched and incompatible results", () => {
  const item = getAtlasJsCurriculumItem("atlas.js-variables-types");
  const plan = getAtlasJsCurriculumPlan(item.id);
  const pass = plan.scenarios.map((scenario) => evaluateAtlasJsCurriculumScenario(item, scenario, expectedResponse(scenario)));
  const baseMeta = { expectedScenarios: plan.scenarios, seed: plan.seed, fixedScenarioCount: plan.fixedScenarioCount, generatedScenarioCount: plan.generatedScenarioCount };
  const assertIntegrityFailure = (label, summary) => {
    assert.equal(summary.status, "not-evaluated", label);
    assert.equal(summary.outcome, "not-evaluated", label);
    assert.equal(summary.integrity.ok, false, label);
    assert.equal(summary.passedCount, 0, label);
    assert.deepEqual(summary.demonstratedSkills, [], label);
    assert.ok(summary.results.every((result) => result.status === "not-evaluated"), label);
    assert.ok(summary.checks.every((check) => check.status === "not-evaluated"), label);
    assert.ok(summary.skills.every((skill) => skill.status === "not-evaluated"), label);
    assert.match(summary.explanation, /integrity check/i, label);
  };
  assertIntegrityFailure("missing", summarizeAtlasJsCurriculumEvaluation(item, pass.slice(1), baseMeta));
  assertIntegrityFailure("extra", summarizeAtlasJsCurriculumEvaluation(item, [...pass, { ...pass[0], scenarioId: "extra" }], baseMeta));
  assertIntegrityFailure("duplicate", summarizeAtlasJsCurriculumEvaluation(item, [pass[0], ...pass.slice(0, -1)], baseMeta));
  assertIntegrityFailure("unknown id", summarizeAtlasJsCurriculumEvaluation(item, pass.map((r, i) => (i === 4 ? { ...r, scenarioId: "unknown" } : r)), baseMeta));
  assertIntegrityFailure("non-array", summarizeAtlasJsCurriculumEvaluation(item, { 0: pass[0] }, baseMeta));
  assertIntegrityFailure("null array", summarizeAtlasJsCurriculumEvaluation(item, null, baseMeta));
  assertIntegrityFailure("missing expected", summarizeAtlasJsCurriculumEvaluation(item, pass, {}));
  const malformed = [
    ["null result", [null, ...pass.slice(1)]],
    ["string result", ["passed", ...pass.slice(1)]],
    ["array result", [[], ...pass.slice(1)]],
    ["empty object", [{}, ...pass.slice(1)]],
    ["status ok", [{ ...pass[0], status: "ok" }, ...pass.slice(1)]],
    ["passed with reason", [{ ...pass[0], reasonCode: "value-mismatch" }, ...pass.slice(1)]],
    ["failed without reason", [{ ...pass[0], status: "failed", reasonCode: null }, ...pass.slice(1)]],
    ["failed with non-evaluated reason", [{ ...pass[0], status: "failed", reasonCode: "timeout" }, ...pass.slice(1)]],
    ["not-evaluated with observation", [{ ...pass[0], status: "not-evaluated", reasonCode: "timeout", observedDisplay: "0" }, ...pass.slice(1)]],
    ["not-evaluated with failure reason", [{ ...pass[0], status: "not-evaluated", reasonCode: "value-mismatch", observedDisplay: "not evaluated", explanation: "Not evaluated — nope." }, ...pass.slice(1)]],
    ["checkId mismatch", [{ ...pass[0], checkId: "variables-zero-boundaries" }, ...pass.slice(1)]],
    ["missing checkId", [(() => { const c = { ...pass[0] }; delete c.checkId; return c; })(), ...pass.slice(1)]],
    ["unexpected field", [{ ...pass[0], extra: true }, ...pass.slice(1)]],
    ["long label", [{ ...pass[0], label: "x".repeat(401) }, ...pass.slice(1)]],
    ["bad generated flag", [{ ...pass[0], generated: "yes" }, ...pass.slice(1)]],
  ];
  for (const [label, results] of malformed) assertIntegrityFailure(label, summarizeAtlasJsCurriculumEvaluation(item, results, baseMeta));
  // Expected metadata cannot overwrite canonical trusted summary fields.
  const forced = summarizeAtlasJsCurriculumEvaluation(item, pass, {
    ...baseMeta, status: "failed", outcome: "failed", durableCredit: true, passedCount: 0, hintsUsed: 2,
  });
  assert.equal(forced.status, "passed");
  assert.equal(forced.outcome, "with-help");
  assert.equal(forced.durableCredit, true);
  assert.equal(forced.passedCount, plan.scenarios.length);
  assert.equal(forced.hintsUsed, 2);
});

test("M2-001: mandatory gates block demonstratedSkills on timeout, Stop, protocol and out-of-scope failures while diagnostics stay visible", () => {
  const stopResponse = { type: "result", result: evaluationEnvelope({ status: "stopped", validation: notRunValidation(), error: errorObject("StoppedError", "Execution stopped."), observation: { type: "undefined", value: null } }) };
  const timeoutResponse = { type: "result", result: evaluationEnvelope({ status: "timeout", validation: notRunValidation(), error: errorObject("TimeoutError", "Execution exceeded the 1000 ms limit."), observation: { type: "undefined", value: null } }) };
  const protocolResponse = { type: "result", result: { ...evaluationEnvelope(), kind: "run" } };
  const outOfScopeResponse = { type: "result", result: evaluationEnvelope({ status: "out_of_scope", validation: outOfScopeValidation(), observation: { type: "undefined", value: null } }) };
  const cases = [
    { name: "timeout", response: timeoutResponse, reason: "timeout", syncGate: "not-evaluated", observationsGate: "not-evaluated" },
    { name: "stopped", response: stopResponse, reason: "stopped", syncGate: "not-evaluated", observationsGate: "not-evaluated" },
    { name: "protocol", response: protocolResponse, reason: "protocol", syncGate: "not-evaluated", observationsGate: "not-evaluated" },
    { name: "out-of-scope", response: outOfScopeResponse, reason: "out-of-scope", syncGate: "failed", observationsGate: "not-evaluated" },
  ];
  for (const item of ATLAS_JS_MODULE2_WORK_ITEMS) {
    const plan = getAtlasJsCurriculumPlan(item.id);
    const lastScenario = plan.scenarios[plan.scenarios.length - 1];
    const passing = plan.scenarios.map((scenario) => evaluateAtlasJsCurriculumScenario(item, scenario, expectedResponse(scenario)));
    for (const failureCase of cases) {
      const replacement = evaluateAtlasJsCurriculumScenario(item, lastScenario, failureCase.response);
      assert.equal(replacement.status, "not-evaluated", `${item.id}/${failureCase.name}`);
      assert.equal(replacement.reasonCode, failureCase.reason, `${item.id}/${failureCase.name}`);
      const results = [...passing.slice(0, -1), replacement];
      const summary = summarizeAtlasJsCurriculumEvaluation(item, results, {
        expectedScenarios: plan.scenarios, seed: plan.seed,
        fixedScenarioCount: plan.fixedScenarioCount, generatedScenarioCount: plan.generatedScenarioCount,
        hintsUsed: 0,
      });
      assert.equal(summary.status, "not-evaluated", `${item.id}/${failureCase.name}`);
      assert.equal(summary.outcome, "not-evaluated", `${item.id}/${failureCase.name}`);
      assert.equal(summary.integrity.ok, true, `${item.id}/${failureCase.name}`);
      assert.deepEqual(summary.demonstratedSkills, [], `${item.id}/${failureCase.name}: no skill may be demonstrated`);
      assert.ok(summary.skills.every((skill) => skill.status === "not-evaluated"), `${item.id}/${failureCase.name}: skills not evaluated`);
      const gates = Object.fromEntries(summary.checks.filter((check) => check.kind === "gate").map((check) => [check.id, check.status]));
      assert.equal(gates["sync-subset"], failureCase.syncGate, `${item.id}/${failureCase.name}: sync-subset gate`);
      assert.equal(gates["observations-valid"], failureCase.observationsGate, `${item.id}/${failureCase.name}: observations-valid gate`);
      // Individual observations remain visible for diagnosis.
      assert.equal(summary.results.length, plan.scenarios.length);
      assert.equal(summary.results[plan.scenarios.length - 1].status, "not-evaluated");
      assert.equal(summary.results[plan.scenarios.length - 1].reasonCode, failureCase.reason);
      assert.equal(summary.results[plan.scenarios.length - 1].observedDisplay, "not evaluated");
      assert.ok(summary.results.slice(0, -1).every((result) => result.status === "passed" && result.observedDisplay !== "not evaluated" && result.expectedDisplay.length > 0));
      assert.match(summary.explanation, /No test or skill is (?:considered )?demonstrated/);
      assert.match(summary.explanation, /sync-subset/);
    }
  }
});

test("M2-002: assistance event model and summary keep hints and solution consultation distinct and non-independent", () => {
  assert.equal(ATLAS_JS_CURRICULUM_ASSISTANCE_EVENT_SCHEMA, "atlas-js-curriculum-assistance@1");
  assert.deepEqual({ ...ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS }, { hint: "hint-opened", solution: "solution-consulted" });
  const hintEvent = createAtlasJsCurriculumAssistanceEvent({ itemId: "atlas.js-variables-types", kind: ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, hintIndex: 1, sequence: 0 });
  assert.ok(Object.isFrozen(hintEvent));
  assert.equal(hintEvent.schema, ATLAS_JS_CURRICULUM_ASSISTANCE_EVENT_SCHEMA);
  assert.equal(hintEvent.moduleId, ATLAS_JS_MODULE2_ID);
  assert.equal(hintEvent.itemId, "atlas.js-variables-types");
  assert.equal(hintEvent.evaluationRef, "atlas:atlas.js-variables-types@3");
  assert.equal(hintEvent.itemVersion, 3);
  assert.equal(hintEvent.edition, ATLAS_JS_MODULE2_VERSION);
  assert.equal(hintEvent.policy, ATLAS_JS_CURRICULUM_POLICY);
  assert.equal(hintEvent.kind, "hint-opened");
  assert.equal(hintEvent.hintIndex, 1);
  assert.equal(hintEvent.sequence, 0);
  assert.equal(hintEvent.assistance, true);
  assert.equal(hintEvent.durable, false);
  assert.equal(hintEvent.persisted, false);
  const solutionEvent = createAtlasJsCurriculumAssistanceEvent({ itemId: "atlas.js-order-engine", kind: ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, sequence: 3 });
  assert.equal(solutionEvent.kind, "solution-consulted");
  assert.equal(solutionEvent.hintIndex, null);
  assert.equal(solutionEvent.sequence, 3);
  assert.equal(solutionEvent.evaluationRef, "atlas:atlas.js-order-engine@3");
  assert.equal(solutionEvent.assistance, true);
  assert.equal(solutionEvent.durable, false);
  assert.equal(solutionEvent.persisted, false);
  assert.notEqual(hintEvent.kind, solutionEvent.kind);
  for (const bad of [
    { itemId: "missing", kind: ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution },
    { itemId: "atlas.js-variables-types", kind: "solution-opened" },
    { itemId: "atlas.js-variables-types", kind: ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint },
    { itemId: "atlas.js-variables-types", kind: ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, hintIndex: 0 },
    { itemId: "atlas.js-variables-types", kind: ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, hintIndex: 4 },
    { itemId: "atlas.js-variables-types", kind: ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, hintIndex: 1.5 },
  ]) {
    assert.throws(() => createAtlasJsCurriculumAssistanceEvent(bad));
  }

  const item = getAtlasJsCurriculumItem("atlas.js-variables-types");
  const plan = getAtlasJsCurriculumPlan(item.id);
  const allPass = plan.scenarios.map((scenario) => evaluateAtlasJsCurriculumScenario(item, scenario, expectedResponse(scenario)));
  const baseMeta = { expectedScenarios: plan.scenarios, seed: plan.seed, hintsUsed: 0 };
  const independent = summarizeAtlasJsCurriculumEvaluation(item, allPass, baseMeta);
  assert.equal(independent.status, "passed");
  assert.equal(independent.outcome, "independent");
  assert.equal(independent.assistance, "independent");
  assert.equal(independent.hintsUsed, 0);
  assert.equal(independent.solutionConsulted, false);
  assert.equal(independent.solutionConsultations, 0);

  const consultedDefault = summarizeAtlasJsCurriculumEvaluation(item, allPass, { ...baseMeta, solutionConsulted: true });
  assert.equal(consultedDefault.status, "passed");
  assert.equal(consultedDefault.outcome, "with-help");
  assert.equal(consultedDefault.assistance, "with-help");
  assert.equal(consultedDefault.hintsUsed, 0);
  assert.equal(consultedDefault.solutionConsulted, true);
  assert.equal(consultedDefault.solutionConsultations, 1);
  assert.match(consultedDefault.explanation, /reference solution consulted/);
  assert.match(consultedDefault.explanation, /1 consultation/);
  assert.doesNotMatch(consultedDefault.explanation, /without hints or reference-solution consultation/);

  const both = summarizeAtlasJsCurriculumEvaluation(item, allPass, { ...baseMeta, hintsUsed: 1, solutionConsulted: true, solutionConsultations: 2 });
  assert.equal(both.outcome, "with-help");
  assert.equal(both.hintsUsed, 1);
  assert.equal(both.solutionConsulted, true);
  assert.equal(both.solutionConsultations, 2);
  assert.match(both.explanation, /1 hint opened in this tab/);
  assert.match(both.explanation, /the reference solution consulted in this tab \(2 consultations\)/);
  assert.doesNotMatch(both.explanation, /Solved on your own/);

  const consultedOnlyByCount = summarizeAtlasJsCurriculumEvaluation(item, allPass, { ...baseMeta, solutionConsultations: 4 });
  assert.equal(consultedOnlyByCount.solutionConsulted, true);
  assert.equal(consultedOnlyByCount.solutionConsultations, 4);
  assert.equal(consultedOnlyByCount.outcome, "with-help");
  const clamped = summarizeAtlasJsCurriculumEvaluation(item, allPass, { ...baseMeta, hintsUsed: 99, solutionConsulted: true, solutionConsultations: 500 });
  assert.equal(clamped.hintsUsed, 3);
  assert.equal(clamped.solutionConsultations, 99);
  assert.equal(clamped.outcome, "with-help");
  const ignoredInvalid = summarizeAtlasJsCurriculumEvaluation(item, allPass, { ...baseMeta, solutionConsulted: "true", solutionConsultations: "2" });
  assert.equal(ignoredInvalid.solutionConsulted, false);
  assert.equal(ignoredInvalid.solutionConsultations, 0);
  assert.equal(ignoredInvalid.outcome, "independent");

  const oneFailed = allPass.map((result, index) => (index === 0 ? evaluateAtlasJsCurriculumScenario(item, plan.scenarios[0], wrongValueResponse(item, plan.scenarios[0])) : result));
  const partialWithSolution = summarizeAtlasJsCurriculumEvaluation(item, oneFailed, { ...baseMeta, solutionConsulted: true, solutionConsultations: 1 });
  assert.equal(partialWithSolution.status, "failed");
  assert.equal(partialWithSolution.outcome, "partial");
  assert.equal(partialWithSolution.assistance, "with-help");
  assert.equal(partialWithSolution.solutionConsulted, true);
  assert.deepEqual(partialWithSolution.demonstratedSkills, []);

  const integrity = summarizeAtlasJsCurriculumEvaluation(item, allPass.slice(1), { ...baseMeta, solutionConsulted: true, solutionConsultations: 1 });
  assert.equal(integrity.status, "not-evaluated");
  assert.equal(integrity.integrity.ok, false);
  assert.equal(integrity.assistance, "with-help");
  assert.equal(integrity.solutionConsulted, true);
  assert.equal(integrity.solutionConsultations, 1);
  assert.deepEqual(integrity.demonstratedSkills, []);

  const forced = summarizeAtlasJsCurriculumEvaluation(item, allPass, {
    ...baseMeta, status: "failed", outcome: "independent", assistance: "independent",
    hintsUsed: 0, solutionConsulted: true, solutionConsultations: 2, durableCredit: true,
  });
  assert.equal(forced.status, "passed");
  assert.equal(forced.outcome, "with-help");
  assert.equal(forced.assistance, "with-help");
  assert.equal(forced.solutionConsulted, true);
  assert.equal(forced.solutionConsultations, 2);
  assert.equal(forced.durableCredit, true);
});

test("M2-003: debugging starter ends with a sample call so free Run reproduces the announced TypeError", () => {
  const item = getAtlasJsCurriculumItem("atlas.js-debugging");
  assert.match(item.starterCode, /\nconsole\.log\(orderStatus\(100, 1, false\)\);\n$/);
  assert.match(item.starterCode, /const details = null;/);
  assert.match(item.starterCode, /if \(details\.total >= 100\)/);
  assert.match(item.starterCode, /if \(isMember = true\)/);
  assert.match(item.tasks[0], /Run the starter to observe the runtime error/);
  assert.match(item.explanation, /Run immediately reproduces the failure/);
  assert.doesNotMatch(item.brief, /off by one/i);
  const validation = validateSynchronousSource(item.starterCode);
  assert.equal(validation.ok, true, `${validation.code}: ${validation.message}`);
  assert.equal(validation.code, "in-scope");
  // The reference solution remains a pure function declaration without relying
  // on the sample call; it stays inside the unchanged synchronous subset.
  assert.doesNotMatch(item.solutionCode, /console\.log|orderStatus\(100/);
  assert.equal(validateSynchronousSource(item.solutionCode).ok, true);
});

test("M2-004: project validation covers every promised invalid category with fixed scenarios, valid representatives and the empty catalogue", () => {
  const item = ATLAS_JS_MODULE2_PROJECT;
  const plan = getAtlasJsCurriculumPlan(item.id);
  assert.equal(plan.fixedScenarioCount, 32);
  assert.equal(plan.generatedScenarioCount, 5);
  assert.equal(plan.scenarios.length, 37);
  const expectedValidation = {
    "validation-valid": true,
    "validation-empty-cart": true,
    "validation-valid-zero-price": true,
    "validation-null-order": false,
    "validation-missing-customer": false,
    "validation-null-customer": false,
    "validation-member-missing": false,
    "validation-member-wrong-type": false,
    "validation-items-missing": false,
    "validation-items-wrong-type": false,
    "validation-zero-quantity": false,
    "validation-negative-quantity": false,
    "validation-fractional-quantity": false,
    "validation-non-numeric-quantity": false,
    "validation-negative-price": false,
    "validation-non-numeric-price": false,
    "validation-null-item": false,
    "validation-non-object-item": false,
  };
  const fixedValidation = plan.scenarios.filter((scenario) => !scenario.generated && scenario.entry === "validateOrder");
  assert.equal(fixedValidation.length, 18);
  assert.deepEqual(fixedValidation.map((scenario) => scenario.id).sort(), Object.keys(expectedValidation).sort());
  for (const scenario of fixedValidation) {
    assert.equal(scenario.expectedType, "boolean", scenario.id);
    assert.equal(scenario.expectedValue, expectedValidation[scenario.id], scenario.id);
    assert.equal(scenario.checkId, "project-order-validation", scenario.id);
    assert.ok(scenario.label.length > 20, scenario.id);
  }
  const isObj = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const hasInvalid = (predicate) => fixedValidation.some((scenario) => scenario.expectedValue === false && predicate(scenario.args[0]));
  const hasValid = (predicate) => fixedValidation.some((scenario) => scenario.expectedValue === true && predicate(scenario.args[0]));
  // Contract categories: null/absent client, missing/wrong-type member,
  // absent/wrong-type items, null/wrong-type item, negative/non-numeric price,
  // zero/negative/fractional/non-numeric quantity, valid representatives and
  // empty catalogue.
  assert.ok(hasInvalid((order) => order === null), "null order");
  assert.ok(hasInvalid((order) => isObj(order) && (!("customer" in order) || order.customer === null)), "absent or null customer");
  assert.ok(hasInvalid((order) => isObj(order) && isObj(order.customer) && !("member" in order.customer)), "missing member property");
  assert.ok(hasInvalid((order) => isObj(order) && isObj(order.customer) && "member" in order.customer && typeof order.customer.member !== "boolean"), "non-boolean member property");
  assert.ok(hasInvalid((order) => isObj(order) && !("items" in order)), "missing items property");
  assert.ok(hasInvalid((order) => isObj(order) && "items" in order && !Array.isArray(order.items)), "non-array items property");
  assert.ok(hasInvalid((order) => isObj(order) && Array.isArray(order.items) && order.items.some((entry) => entry === null)), "null item");
  assert.ok(hasInvalid((order) => isObj(order) && Array.isArray(order.items) && order.items.some((entry) => entry !== null && typeof entry !== "object")), "non-object item");
  assert.ok(hasInvalid((order) => isObj(order) && Array.isArray(order.items) && order.items.some((entry) => isObj(entry) && typeof entry.price === "number" && entry.price < 0)), "negative price");
  assert.ok(hasInvalid((order) => isObj(order) && Array.isArray(order.items) && order.items.some((entry) => isObj(entry) && typeof entry.price !== "number")), "non-numeric price");
  assert.ok(hasInvalid((order) => isObj(order) && Array.isArray(order.items) && order.items.some((entry) => isObj(entry) && typeof entry.quantity === "number" && entry.quantity === 0)), "zero quantity");
  assert.ok(hasInvalid((order) => isObj(order) && Array.isArray(order.items) && order.items.some((entry) => isObj(entry) && typeof entry.quantity === "number" && entry.quantity < 0)), "negative quantity");
  assert.ok(hasInvalid((order) => isObj(order) && Array.isArray(order.items) && order.items.some((entry) => isObj(entry) && typeof entry.quantity === "number" && Number.isFinite(entry.quantity) && Math.floor(entry.quantity) !== entry.quantity)), "fractional quantity");
  assert.ok(hasInvalid((order) => isObj(order) && Array.isArray(order.items) && order.items.some((entry) => isObj(entry) && typeof entry.quantity !== "number")), "non-numeric quantity");
  assert.ok(hasValid((order) => isObj(order) && Array.isArray(order.items) && order.items.length > 0), "valid non-empty representative");
  assert.ok(hasValid((order) => isObj(order) && Array.isArray(order.items) && order.items.length === 0), "empty catalogue is valid");
  assert.ok(hasValid((order) => isObj(order) && Array.isArray(order.items) && order.items.some((entry) => isObj(entry) && entry.price === 0)), "valid zero price representative");

  // Generated validation remains bounded and reproducible for every seed, and
  // the fixed validation categories above never depend on the random mutation.
  for (const seed of [ATLAS_JS_CURRICULUM_DEFAULT_SEED, 0, 1, 424242, 0xffffffff]) {
    const seeded = getAtlasJsCurriculumPlan(item.id, { seed });
    assert.equal(seeded.scenarios.length, 37, `seed ${seed}`);
    const generatedValidation = seeded.scenarios.filter((scenario) => scenario.generated && scenario.entry === "validateOrder");
    assert.equal(generatedValidation.length, 1, `seed ${seed}`);
    assert.equal(generatedValidation[0].id, "generated-5");
    assert.equal(generatedValidation[0].expectedType, "boolean");
    assert.equal(generatedValidation[0].expectedValue, false);
    assert.match(generatedValidation[0].label, /^Generated 5: invalid order \(/);
    const fixedStillCovers = seeded.scenarios.filter((scenario) => !scenario.generated && scenario.entry === "validateOrder");
    assert.equal(fixedStillCovers.length, 18);
    assert.deepEqual(fixedStillCovers.map((scenario) => scenario.id).sort(), Object.keys(expectedValidation).sort());
  }
});

const runIncompleteVariant = (plan, name, entries, run) => {
  const entryList = Array.isArray(entries) ? entries : [entries];
  const relevant = plan.scenarios.filter((scenario) => entryList.includes(scenario.entry));
  let fixedMismatch = null;
  for (const scenario of relevant) {
    let actual;
    let threw = false;
    try {
      actual = run(...scenario.args);
    } catch {
      threw = true;
    }
    const mismatch = threw || !Object.is(actual, scenario.expectedValue);
    if (mismatch && !scenario.generated) {
      fixedMismatch = scenario.id;
      break;
    }
  }
  assert.ok(fixedMismatch, `${name}: incomplete variant omitting a business rule must fail at least one fixed scenario`);
};

test("M2-004: incomplete variants omitting a business rule are caught by fixed scenarios across every activity", () => {
  const checks = [
    ["atlas.js-variables-types", ["productPriceLabel"], (price, quantity, inStock) => "price=" + price + ", quantity=" + quantity + ", total=" + (price + quantity) + ", available=" + String(inStock)],
    ["atlas.js-variables-types", ["productPriceLabel"], (price, quantity) => "price=" + price + ", quantity=" + quantity + ", total=" + (price * quantity)],
    ["atlas.js-operators-metrics", ["netRevenue"], (price, quantity, discountPercent) => price * quantity * (100 - discountPercent) / 100],
    ["atlas.js-operators-metrics", ["netRevenue"], (price, quantity) => price * quantity],
    ["atlas.js-conditions", ["shippingFee"], (value, member) => (value === 0 ? 0 : (member === true ? 0 : (value >= 75 ? 0 : 9.9)))],
    ["atlas.js-conditions", ["shippingFee"], (value, member) => (value <= 0 ? 0 : (member === true ? 0 : (value > 75 ? 0 : 9.9)))],
    ["atlas.js-conditions", ["shippingFee"], (value) => (value <= 0 ? 0 : (value >= 75 ? 0 : 9.9))],
    ["atlas.js-functions", ["lineTotal"], (price, quantity) => price + quantity],
    ["atlas.js-functions", ["discountAmount"], (gross, discountPercent) => gross * discountPercent / 100],
    ["atlas.js-functions", ["finalCharge"], (price, quantity, discountPercent, shippingFee) => { const base = price * quantity; return base - Math.round(base * discountPercent) / 100 + shippingFee; }],
    ["atlas.js-functions", ["finalCharge"], (price, quantity, discountPercent, shippingFee) => Math.round((price * quantity + shippingFee) * 100) / 100],
    ["atlas.js-arrays-objects", ["catalogueValue"], (items) => { let total = 0; for (const entry of items) total += entry.price; return total; }],
    ["atlas.js-arrays-objects", ["catalogueValue"], (items) => (items.length === 0 ? 1 : items.reduce((sum, entry) => sum + entry.price * entry.quantity, 0))],
    ["atlas.js-debugging", ["orderStatus"], (price, quantity, isMember) => { const total = price * quantity; if (total > 100) return "priority"; if (isMember === true) return "member"; return "standard"; }],
    ["atlas.js-debugging", ["orderStatus"], (price, quantity, isMember) => { const total = price * quantity; if (total >= 100) return "priority"; if (isMember = true) return "member"; return "standard"; }],
  ];
  for (const [itemId, entries, run] of checks) {
    const plan = getAtlasJsCurriculumPlan(itemId);
    runIncompleteVariant(plan, `${itemId}/${entries[0]}`, entries, run);
  }
});

test("M2-004: project incomplete variants omitting a business or validation rule are caught by fixed scenarios", () => {
  const item = ATLAS_JS_MODULE2_PROJECT;
  const plan = getAtlasJsCurriculumPlan(item.id);
  const subtotal = (items) => { let total = 0; for (const entry of items) total += entry.price * entry.quantity; return total; };
  const discountRate = (customer, value) => (customer.member === true ? (value >= 150 ? 0.15 : 0.1) : (value >= 200 ? 0.05 : 0));
  const shipping = (value, customer) => (value === 0 || customer.member === true || value >= 75 ? 0 : 9.9);
  const expectedOrder = (order) => { const base = subtotal(order.items); return Math.round((base - base * discountRate(order.customer, base) + shipping(base, order.customer)) * 100) / 100; };
  assert.equal(expectedOrder({ items: [{ price: 24, quantity: 2 }, { price: 35, quantity: 1 }], customer: { member: false } }), 83);
  const itemsOk = (order) => Array.isArray(order.items);
  const customerOk = (order) => order.customer !== null && typeof order.customer === "object" && !Array.isArray(order.customer);
  const memberOk = (order) => typeof order.customer.member === "boolean";
  const itemShapeOk = (entry) => entry !== null && typeof entry === "object" && !Array.isArray(entry);
  const priceOk = (entry) => typeof entry.price === "number" && Number.isFinite(entry.price) && entry.price >= 0;
  const quantityPositiveOk = (entry) => typeof entry.quantity === "number" && Number.isFinite(entry.quantity) && entry.quantity > 0;
  const quantityIntegerOk = (entry) => Math.floor(entry.quantity) === entry.quantity;
  const checks = [
    ["project subtotal: quantity ignored", "calculateSubtotal", (items) => { let total = 0; for (const entry of items) total += entry.price; return total; }],
    ["project subtotal: empty catalogue is not zero", "calculateSubtotal", (items) => (items.length === 0 ? 1 : subtotal(items))],
    ["project discount: member below 150 gets 0.05", "discountRate", (customer, value) => (customer.member === true ? (value >= 150 ? 0.15 : 0.05) : (value >= 200 ? 0.05 : 0))],
    ["project discount: thresholds use >", "discountRate", (customer, value) => (customer.member === true ? (value > 150 ? 0.15 : 0.1) : (value > 200 ? 0.05 : 0))],
    ["project shipping: threshold uses > 75", "shippingCost", (value, customer) => (value === 0 ? 0 : (customer.member === true ? 0 : (value > 75 ? 0 : 9.9)))],
    ["project shipping: member rule omitted", "shippingCost", (value) => (value === 0 ? 0 : (value >= 75 ? 0 : 9.9))],
    ["project order: paid shipping omitted", "calculateOrder", (order) => { const base = subtotal(order.items); return Math.round((base - base * discountRate(order.customer, base)) * 100) / 100; }],
    ["project order: discount omitted", "calculateOrder", (order) => { const base = subtotal(order.items); return Math.round((base + shipping(base, order.customer)) * 100) / 100; }],
    ["project order: final cent rounding omitted", "calculateOrder", (order) => { const base = subtotal(order.items); return base - base * discountRate(order.customer, base) + shipping(base, order.customer); }],
    ["project validation: null order guard omitted", "validateOrder", (order) => { if (!itemsOk(order)) return false; if (!customerOk(order) || !memberOk(order)) return false; return order.items.every((entry) => itemShapeOk(entry) && priceOk(entry) && quantityPositiveOk(entry) && quantityIntegerOk(entry)); }],
    ["project validation: items array check omitted", "validateOrder", (order) => { if (order === null || typeof order !== "object" || Array.isArray(order)) return false; if (order.items === undefined) return false; if (!customerOk(order) || !memberOk(order)) return false; for (const entry of order.items) { if (!itemShapeOk(entry) || !priceOk(entry) || !quantityPositiveOk(entry) || !quantityIntegerOk(entry)) return false; } return true; }],
    ["project validation: null customer guard omitted", "validateOrder", (order) => { if (order === null || typeof order !== "object" || Array.isArray(order)) return false; if (!itemsOk(order)) return false; if (typeof order.customer !== "object" || Array.isArray(order.customer) || !memberOk(order)) return false; return order.items.every((entry) => itemShapeOk(entry) && priceOk(entry) && quantityPositiveOk(entry) && quantityIntegerOk(entry)); }],
    ["project validation: member boolean check omitted", "validateOrder", (order) => { if (order === null || typeof order !== "object" || Array.isArray(order)) return false; if (!itemsOk(order)) return false; if (!customerOk(order)) return false; return order.items.every((entry) => itemShapeOk(entry) && priceOk(entry) && quantityPositiveOk(entry) && quantityIntegerOk(entry)); }],
    ["project validation: negative price check omitted", "validateOrder", (order) => { if (order === null || typeof order !== "object" || Array.isArray(order)) return false; if (!itemsOk(order) || !customerOk(order) || !memberOk(order)) return false; return order.items.every((entry) => itemShapeOk(entry) && typeof entry.price === "number" && Number.isFinite(entry.price) && quantityPositiveOk(entry) && quantityIntegerOk(entry)); }],
    ["project validation: price type check omitted", "validateOrder", (order) => { if (order === null || typeof order !== "object" || Array.isArray(order)) return false; if (!itemsOk(order) || !customerOk(order) || !memberOk(order)) return false; return order.items.every((entry) => itemShapeOk(entry) && isFinite(entry.price) && entry.price >= 0 && quantityPositiveOk(entry) && quantityIntegerOk(entry)); }],
    ["project validation: zero or negative quantity check omitted", "validateOrder", (order) => { if (order === null || typeof order !== "object" || Array.isArray(order)) return false; if (!itemsOk(order) || !customerOk(order) || !memberOk(order)) return false; return order.items.every((entry) => itemShapeOk(entry) && priceOk(entry) && typeof entry.quantity === "number" && Number.isFinite(entry.quantity) && quantityIntegerOk(entry)); }],
    ["project validation: integer quantity check omitted", "validateOrder", (order) => { if (order === null || typeof order !== "object" || Array.isArray(order)) return false; if (!itemsOk(order) || !customerOk(order) || !memberOk(order)) return false; return order.items.every((entry) => itemShapeOk(entry) && priceOk(entry) && quantityPositiveOk(entry)); }],
    ["project validation: quantity numeric and integer checks omitted", "validateOrder", (order) => { if (order === null || typeof order !== "object" || Array.isArray(order)) return false; if (!itemsOk(order) || !customerOk(order) || !memberOk(order)) return false; return order.items.every((entry) => itemShapeOk(entry) && priceOk(entry) && isFinite(entry.quantity) && entry.quantity > 0); }],
    ["project validation: null item guard omitted", "validateOrder", (order) => { if (order === null || typeof order !== "object" || Array.isArray(order)) return false; if (!itemsOk(order) || !customerOk(order) || !memberOk(order)) return false; for (const entry of order.items) { if (typeof entry !== "object" && entry !== null) return false; if (!priceOk(entry) || !quantityPositiveOk(entry) || !quantityIntegerOk(entry)) return false; } return true; }],
  ];
  for (const [name, entry, run] of checks) runIncompleteVariant(plan, name, entry, run);
});

test("M2-005: order-regular label, guided examples and debugging prose match computed results and starter", () => {
  const plan = getAtlasJsCurriculumPlan("atlas.js-order-engine");
  const regular = plan.scenarios.find((scenario) => scenario.id === "order-regular");
  const order = regular.args[0];
  const computedSubtotal = order.items.reduce((sum, entry) => sum + entry.price * entry.quantity, 0);
  assert.equal(computedSubtotal, 83);
  assert.equal(order.customer.member, false);
  assert.equal(regular.expectedValue, 83);
  assert.equal(regular.expectedValue, computedSubtotal, "83 >= 75 and non-member rate 0 => free shipping and no discount");
  assert.match(regular.label, /non-member above 75 with free shipping and no discount/);
  assert.doesNotMatch(regular.label, /paid shipping/i);
  const small = plan.scenarios.find((scenario) => scenario.id === "order-small-nonmember");
  assert.match(small.label, /non-member below 75 with paid shipping/);
  assert.equal(small.expectedValue, 49.88);
  assert.ok(small.expectedValue > 39.98, "paid shipping is included");
  const large = plan.scenarios.find((scenario) => scenario.id === "order-large-nonmember");
  assert.match(large.label, /non-member at 200 with 5% discount and free shipping/);
  assert.equal(large.expectedValue, 209);
  assert.equal(large.expectedValue, 220 - 11, "5% discount on 220 with free shipping");
  for (const scenario of plan.scenarios) {
    assert.equal(typeof scenario.label, "string");
    assert.ok(scenario.label.length > 4 && !/undefined|NaN/.test(scenario.label), scenario.id);
  }
  // Every guided example executes in a fresh test-only context and its real
  // console output matches the displayed expected output.
  for (const item of ATLAS_JS_MODULE2_WORK_ITEMS) {
    const logs = [];
    runInNewContext(item.guidedExample.code, { console: { log: (...args) => logs.push(args.map(String).join(" ")) } });
    assert.equal(logs.join("\n"), item.guidedExample.expectedOutput, `${item.id}: guided example output`);
  }
  const debugging = getAtlasJsCurriculumItem("atlas.js-debugging");
  assert.doesNotMatch(debugging.summary, /wrong boundary/i);
  assert.doesNotMatch(debugging.brief, /off by one/i);
  assert.doesNotMatch(debugging.hints.join(" "), /instead of > 100/);
  assert.match(debugging.brief, /null placeholder/);
  assert.match(debugging.explanation, /sample call to orderStatus\(100, 1, false\)/);
});
