// ATLAS Module 2 — JavaScript Fundamentals: permanent Node tests for the
// experimental curriculum content, versioned referentials, generated plans,
// host grading, integrity-hardened summaries and absence of durable credit.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { validateSynchronousSource, JS_SYNC_SUBSET_CONTRACT } from "../../prototypes/atlas-js-isolation-poc/shared/js-subset.mjs";
import { validateHostPortMessage } from "../../prototypes/atlas-js-isolation-poc/shared/protocol.mjs";
import {
  ATLAS_JS_CURRICULUM_CONTRACT,
  ATLAS_JS_MODULE2_ID,
  ATLAS_JS_MODULE2_VERSION,
  ATLAS_JS_CURRICULUM_DEFAULT_SEED,
  ATLAS_JS_CURRICULUM_POLICY,
  ATLAS_JS_CURRICULUM_DURABLE_CREDIT,
  ATLAS_JS_CURRICULUM_GATES,
  ATLAS_JS_CURRICULUM_OUTCOME_LABELS,
  ATLAS_JS_CURRICULUM_STATUS_LABELS,
  ATLAS_JS_CURRICULUM_FREE_EXECUTION_OUTCOME,
  ATLAS_JS_CURRICULUM_FREE_EXECUTION_LABEL,
  ATLAS_JS_CURRICULUM_SKILLS,
  ATLAS_JS_MODULE2_ACTIVITIES,
  ATLAS_JS_MODULE2_PROJECT,
  ATLAS_JS_MODULE2_WORK_ITEMS,
  ATLAS_JS_MODULE2_MODULE,
  ATLAS_JS_CURRICULUM_REFERENTIALS,
  getAtlasJsCurriculumItem,
  getAtlasJsCurriculumReferential,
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

test("Module 2 content: six English e-commerce activities and one mini-project, complete and progressive", () => {
  assert.equal(ATLAS_JS_CURRICULUM_CONTRACT, "atlas-js-curriculum@1");
  assert.equal(ATLAS_JS_MODULE2_ID, "module2-javascript-fundamentals");
  assert.equal(ATLAS_JS_MODULE2_VERSION, "atlas-js-module2@1");
  assert.equal(ATLAS_JS_CURRICULUM_POLICY, "atlas-js-module2-experimental@1");
  assert.equal(ATLAS_JS_CURRICULUM_DURABLE_CREDIT, false);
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
    assert.equal(item.version, 1);
    assert.equal(item.number, index + 1);
    assert.match(item.id, /^atlas\.js-[a-z0-9-]+$/);
    assert.match(item.evaluationRef, /^atlas:atlas\.js-[a-z0-9-]+@1$/);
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
    assert.equal(item.scenarioCounts.fixed, item.kind === "project" ? 16 : 4, `${item.id}: fixed scenario count`);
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
  // The experimental Module 2 content does not enter durable ATLAS skills,
  // work items or evidence referentials; persistence is deferred.
  assert.equal(Object.keys(ATLAS_SKILLS).length, 12);
  assert.equal(ATLAS_WORK_ITEMS.length, 14);
  assert.ok(!Object.keys(ATLAS_SKILLS).some((id) => /\bjs\b|javascript/i.test(id)));
  assert.ok(!Object.keys(ATLAS_EVALUATION_REFERENTIALS).some((id) => /\bjs\b|javascript/i.test(id)));
  for (const item of ATLAS_JS_MODULE2_WORK_ITEMS) {
    assert.equal(Object.prototype.hasOwnProperty.call(ATLAS_EVALUATION_REFERENTIALS, item.evaluationRef), false);
  }
  const source = ["js-curriculum-content.mjs", "js-curriculum.mjs"].map((file) => readFileSync(new URL(`./${file}`, import.meta.url), "utf8")).join("\n");
  assert.ok(!/\b(?:createAtlasAttempt|saveCheck|addHelp|saveDraft|indexedDB|localStorage|sessionStorage)\b/.test(source), "Module 2 must not implement durable persistence");
  assert.ok(!/from\s+["']\.\/(?:storage|contract)\.mjs["']/.test(source), "Module 2 must not touch ATLAS storage/evidence modules");
  assert.ok(ATLAS_JS_MODULE2_PROJECT.tasks.some((task) => /Do not use DOM APIs, events/.test(task)));
});

test("Module 2 referentials: versioned, frozen, mapped checks/skills and explicit gates without durable credit", () => {
  assert.equal(Object.keys(ATLAS_JS_CURRICULUM_REFERENTIALS).length, 7);
  assert.ok(Object.isFrozen(ATLAS_JS_CURRICULUM_REFERENTIALS));
  assert.deepEqual([...ATLAS_JS_CURRICULUM_GATES], ["sync-subset", "observations-valid"]);
  for (const item of ATLAS_JS_MODULE2_WORK_ITEMS) {
    const ref = getAtlasJsCurriculumReferential(item);
    assert.ok(ref, item.id);
    assert.equal(ref, ATLAS_JS_CURRICULUM_REFERENTIALS[item.evaluationRef]);
    assert.equal(ref.activityId, item.id);
    assert.equal(ref.version, 1);
    assert.equal(ref.moduleId, ATLAS_JS_MODULE2_ID);
    assert.equal(ref.edition, ATLAS_JS_MODULE2_VERSION);
    assert.equal(ref.evaluationRef, item.evaluationRef);
    assert.equal(ref.policy, ATLAS_JS_CURRICULUM_POLICY);
    assert.equal(ref.durableCredit, false);
    assert.ok(Object.isFrozen(ref) && Object.isFrozen(ref.checks) && Object.isFrozen(ref.gates) && Object.isFrozen(ref.skills) && Object.isFrozen(ref.skillChecks));
    for (const skill of ref.skills) assert.ok(Object.isFrozen(ref.skillChecks[skill]), `${item.id}: frozen skill mapping ${skill}`);
    assert.deepEqual([...ref.checks], item.tests.map((testEntry) => testEntry.id));
    assert.deepEqual([...ref.gates], ["sync-subset", "observations-valid"]);
    assert.equal(ref.fixedScenarioCount, item.scenarioCounts.fixed);
    assert.equal(ref.generatedScenarioCount, item.scenarioCounts.generated);
    for (const skill of ref.skills) {
      assert.ok(ATLAS_JS_CURRICULUM_SKILLS[skill]);
      assert.deepEqual([...ref.skillChecks[skill]], [...item.skillChecks[skill]]);
    }
    assert.equal(getAtlasJsCurriculumReferential(item.id, 1), ref);
    assert.equal(getAtlasJsCurriculumReferential(item.id, 2), null);
    assert.equal(getAtlasJsCurriculumReferential(item.id, 0), null);
  }
  assert.equal(getAtlasJsCurriculumReferential("unknown"), null);
  assert.equal(getAtlasJsCurriculumItem("unknown"), null);
  // Append-only stability snapshot: these exact mappings are frozen for version 1.
  assert.deepEqual(Object.keys(ATLAS_JS_CURRICULUM_REFERENTIALS), EXPECTED_ACTIVITIES.map(([id]) => `atlas:${id}@1`).concat("atlas:atlas.js-order-engine@1"));
  assert.deepEqual([...getAtlasJsCurriculumReferential("atlas.js-order-engine").skillChecks["web.js-arrays-objects.apply"]], ["project-subtotal"]);
  assert.deepEqual([...getAtlasJsCurriculumReferential("atlas.js-order-engine").skills], EXPECTED_PROJECT_SKILLS);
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
    }
    if (item.id === "atlas.js-arrays-objects") {
      assert.ok(fixed.some((s) => Array.isArray(s.args[0]) && s.args[0].length === 0));
      assert.ok(generated.some((s) => s.args[0].some((entry) => entry.quantity === 0)));
    }
    if (item.id === "atlas.js-order-engine") {
      assert.ok(fixed.some((s) => s.id === "subtotal-empty" && s.args[0].length === 0));
      assert.ok(generated.some((s) => s.id === "generated-5" && s.entry === "validateOrder" && s.expectedValue === false));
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
    assert.equal(summary.durableCredit, false);
    assert.equal(summary.integrity.ok, true);
    assert.equal(summary.codeRevision, 7);
    assert.equal(summary.hintsUsed, 0);
    assert.equal(summary.assistance, "independent");
    assert.equal(summary.checks.length, 2 + item.tests.length);
    assert.ok(summary.checks.every((check) => check.status === "passed"));
    assert.equal(summary.skills.length, (item.skills ?? [item.skill]).length);
    assert.ok(summary.skills.every((skill) => skill.status === "demonstrated"));
    assert.deepEqual(summary.demonstratedSkills, [...(item.skills ?? [item.skill])]);
    assert.match(summary.explanation, /no durable JavaScript credit/i);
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
  assert.equal(forced.durableCredit, false);
  assert.equal(forced.passedCount, plan.scenarios.length);
  assert.equal(forced.hintsUsed, 2);
});
