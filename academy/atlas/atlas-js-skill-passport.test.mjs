// ATLAS JS SKILL PASSPORT 01 — permanent Node tests for durable local
// JavaScript evidence: Module 2 @3 and Module 3 @5 referentials, frozen
// Module 3 @4 durable and @1/@2/@3 experimental history, honest attribution, assistance, partial
// projects, persistence honesty, backup/idempotence and retention limits.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  ATLAS_STATE_SCHEMA,
  ATLAS_STATE_VERSION,
  ATLAS_EVIDENCE_POLICY,
  createAtlasState,
  exportAtlasBackup,
  parseAtlasBackup,
  mergeAtlasBackup,
  creditedSkills,
  atlasEvidence,
} from "./contract.mjs";
import {
  ATLAS_SKILLS,
  ATLAS_WORK_ITEMS,
  ATLAS_PROJECTS,
  ATLAS_ROADMAP,
} from "./content.mjs";
import {
  ATLAS_JS_CURRICULUM_CONTRACT,
  ATLAS_JS_CURRICULUM_DURABLE_CREDIT,
  ATLAS_JS_CURRICULUM_POLICY,
  ATLAS_JS_CURRICULUM_SKILLS,
  ATLAS_JS_MODULE2_SUPERSEDED_VERSION,
  ATLAS_JS_MODULE2_SUPERSEDED_VERSION_V1,
  ATLAS_JS_MODULE2_VERSION,
  ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY,
  ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY_V1,
  ATLAS_JS_CURRICULUM_REFERENTIALS,
  ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS,
  getAtlasJsCurriculumItem,
  getAtlasJsCurriculumReferential,
} from "./js-curriculum-content.mjs";
import {
  getAtlasJsCurriculumPlan,
  evaluateAtlasJsCurriculumScenario,
  createAtlasJsCurriculumSkippedResult,
  summarizeAtlasJsCurriculumEvaluation,
} from "./js-curriculum.mjs";
import {
  createAtlasJsData,
  validateAtlasJsData,
  applyAtlasJsCheck,
  appendAtlasJsAssistanceEvent,
  createStoredAtlasJsAssistanceEvent,
  createAtlasJsAttemptFromSummary,
  mergeAtlasJsData,
} from "./js-storage.mjs";
import { getAtlasJsCurriculumV2Plan } from "./js-curriculum-history.mjs";
import { createAtlasMemoryStore } from "./storage.mjs";

const T0 = "2026-12-23T09:00:00.000Z";
const T1 = "2026-12-23T09:01:00.000Z";
const T2 = "2026-12-23T09:02:00.000Z";
const T3 = "2026-12-23T09:03:00.000Z";

function envelopeFor(scenario, value = scenario.expectedValue) {
  return {
    type: "result",
    result: {
      v: 1, type: "result", id: "js-eval-1", kind: "evaluation", status: "ok",
      validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
      observation: { type: scenario.expectedType, value },
      domReadings: [], console: [], snapshotHtml: null, elements: null, error: null,
      timings: { executeMs: 1, totalMs: 2 },
    },
  };
}

function expectedResponse(scenario) {
  return envelopeFor(scenario, scenario.expectedValue);
}

function wrongValueResponse(scenario) {
  let value;
  if (scenario.expectedType === "number") value = scenario.expectedValue + 1;
  else if (scenario.expectedType === "string") value = "wrong";
  else value = !scenario.expectedValue;
  return envelopeFor(scenario, value);
}

function timeoutResponse(scenario, status = "timeout", name = "TimeoutError", message = "Execution exceeded") {
  return {
    type: "result",
    result: {
      v: 1, type: "result", id: "js-eval-timeout", kind: "evaluation", status,
      validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
      observation: { type: "undefined", value: null },
      domReadings: [], console: [], snapshotHtml: null, elements: null,
      error: { name, message },
      timings: { executeMs: 1, totalMs: 2 },
    },
  };
}

function summaryFor(itemId, meta = {}, transform = null) {
  const item = getAtlasJsCurriculumItem(itemId);
  const plan = getAtlasJsCurriculumPlan(itemId);
  const results = plan.scenarios.map((scenario, index) => evaluateAtlasJsCurriculumScenario(item, scenario, transform ? transform(scenario, index) : expectedResponse(scenario)));
  return summarizeAtlasJsCurriculumEvaluation(item, results, {
    expectedScenarios: plan.scenarios,
    seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount,
    ...meta,
  });
}

function failingCheckSummary(itemId, checkId) {
  const item = getAtlasJsCurriculumItem(itemId);
  const plan = getAtlasJsCurriculumPlan(itemId);
  const results = plan.scenarios.map((scenario) => evaluateAtlasJsCurriculumScenario(
    item,
    scenario,
    scenario.checkId === checkId ? wrongValueResponse(scenario) : expectedResponse(scenario),
  ));
  return summarizeAtlasJsCurriculumEvaluation(item, results, {
    expectedScenarios: plan.scenarios,
    seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount,
    hintsUsed: 0,
  });
}

function timeoutSummary(itemId) {
  const item = getAtlasJsCurriculumItem(itemId);
  const plan = getAtlasJsCurriculumPlan(itemId);
  const first = evaluateAtlasJsCurriculumScenario(item, plan.scenarios[0], timeoutResponse(plan.scenarios[0]));
  const results = plan.scenarios.map((scenario, index) => index === 0 ? first : createAtlasJsCurriculumSkippedResult(item, scenario, first));
  return summarizeAtlasJsCurriculumEvaluation(item, results, {
    expectedScenarios: plan.scenarios,
    seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount,
    hintsUsed: 0,
  });
}

function storedEvent(id, itemId, kind, hintIndex = null, at = T0) {
  return createStoredAtlasJsAssistanceEvent({ id, itemId, kind, hintIndex, at, sequence: 0 });
}

function historicalStoredEvent(id, itemId, version, kind, hintIndex = null, at = T0) {
  const base = storedEvent(id, itemId, kind, hintIndex, at);
  return {
    ...base,
    itemVersion: version,
    evaluationRef: `atlas:${itemId}@${version}`,
    edition: version === 1 ? ATLAS_JS_MODULE2_SUPERSEDED_VERSION_V1 : ATLAS_JS_MODULE2_SUPERSEDED_VERSION,
    policy: version === 1 ? ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY_V1 : ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY,
  };
}

function qa7Fixture() {
  return JSON.parse(readFileSync(new URL("../tests/fixtures/atlas-js/qa7-native-backup-v2.json", import.meta.url), "utf8"));
}

function addDurableAttempt(state, {
  id,
  itemId = "atlas.js-variables-types",
  summary = summaryFor(itemId),
  at = T1,
  codeRevisionId = `rev-${id}`,
  code = "function productPriceLabel(price, quantity, inStock) { return 'label'; }",
  events = [],
} = {}) {
  for (const event of events) {
    if (!state.javascript.assistanceEvents.some((entry) => entry.id === event.id)) appendAtlasJsAssistanceEvent(state.javascript, event);
  }
  const attempt = createAtlasJsAttemptFromSummary(summary, {
    id,
    at,
    codeRevisionId,
    assistanceEventIds: events.map((event) => event.id),
  });
  applyAtlasJsCheck(state.javascript, { activityId: itemId, code, attempt, at });
  return attempt;
}

function legacyAttemptWithRevision(state, itemId, version) {
  const ref = getAtlasJsCurriculumReferential(itemId, version);
  const fixed = ref.fixedScenarioCount;
  const generated = ref.generatedScenarioCount;
  const total = fixed + generated;
  const results = Array.from({ length: total }, (_, index) => ({
    scenarioId: `legacy-v${version}-scenario-${index + 1}`,
    label: `Legacy v${version} scenario ${index + 1}`,
    status: "passed",
    reasonCode: null,
    expectedDisplay: String(index + 1),
    observedDisplay: String(index + 1),
    explanation: "Legacy result — passed.",
    technical: "",
    generated: index >= fixed,
    checkId: ref.checks[index % ref.checks.length],
  }));
  const codeRevisionId = `legacy-v${version}-rev-${itemId}`;
  const attempt = {
    id: `legacy-v${version}-attempt-${itemId}`,
    activityId: itemId,
    version,
    evaluationRef: `atlas:${itemId}@${version}`,
    contract: ATLAS_JS_CURRICULUM_CONTRACT,
    moduleVersion: ref.edition,
    policy: ref.policy,
    at: T1,
    seed: 20261220,
    codeRevisionId,
    status: "passed",
    outcome: "independent",
    assistance: "independent",
    hintsUsed: 0,
    solutionConsulted: false,
    solutionConsultations: 0,
    assistanceEventIds: [],
    passedCount: total,
    failedCount: 0,
    notEvaluatedCount: 0,
    total,
    fixedScenarioCount: fixed,
    generatedScenarioCount: generated,
    reasonCode: null,
    gates: { "sync-subset": "passed", "observations-valid": "passed" },
    checks: [
      { id: "sync-subset", kind: "gate", status: "passed" },
      { id: "observations-valid", kind: "gate", status: "passed" },
      ...ref.checks.map((id) => ({ id, kind: "check", status: "passed" })),
    ],
    skills: ref.skills.map((id) => ({ id, status: "demonstrated" })),
    results,
  };
  state.javascript.revisions[itemId] = [{ id: codeRevisionId, at: T1, kind: "check", code: "legacy code" }];
  state.javascript.attempts.push(attempt);
  return attempt;
}

test("JS PASSPORT policy: Module 2 @3 durable referentials, frozen @1/@2 history and 24-skill local evidence", () => {
  assert.equal(ATLAS_JS_MODULE2_VERSION, "atlas-js-module2@3");
  assert.equal(ATLAS_JS_CURRICULUM_POLICY, "atlas-js-module2-durable@3");
  assert.equal(ATLAS_JS_CURRICULUM_DURABLE_CREDIT, true);
  assert.equal(ATLAS_JS_MODULE2_SUPERSEDED_VERSION, "atlas-js-module2@2");
  assert.equal(ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY, "atlas-js-module2-experimental@2");
  assert.equal(ATLAS_JS_MODULE2_SUPERSEDED_VERSION_V1, "atlas-js-module2@1");
  assert.equal(ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY_V1, "atlas-js-module2-experimental@1");
  assert.equal(Object.keys(ATLAS_JS_CURRICULUM_SKILLS).length, 6);
  assert.equal(Object.keys(ATLAS_SKILLS).length, 24, "18 HTML/CSS + Module 2 + six durable Module 3 DOM skills");
  assert.equal(ATLAS_WORK_ITEMS.length, 14, "HTML/CSS work-item registry unchanged");
  for (const skill of Object.keys(ATLAS_JS_CURRICULUM_SKILLS)) assert.ok(Object.hasOwn(ATLAS_SKILLS, skill));
  assert.equal(Object.keys(ATLAS_JS_CURRICULUM_REFERENTIALS).length, 21);
  assert.match(ATLAS_EVIDENCE_POLICY.javascriptRule, /confirmed IndexedDB snapshot/);
  assert.match(ATLAS_EVIDENCE_POLICY.javascriptRule, /@1\/@2/);
  assert.match(ATLAS_EVIDENCE_POLICY.javascriptRule, /never a professional certification/i);
  assert.equal(ATLAS_EVIDENCE_POLICY.retentionClaim, false);
  assert.match(ATLAS_EVIDENCE_POLICY.retentionRule, /not enough distinct, spaced activities/i);
  for (const item of getAtlasJsCurriculumItem("atlas.js-order-engine") ? ["atlas.js-variables-types", "atlas.js-order-engine"] : []) {
    const ref = getAtlasJsCurriculumReferential(item);
    assert.equal(ref.version, 3);
    assert.equal(ref.durableCredit, true);
    const legacy2 = getAtlasJsCurriculumReferential(item, 2);
    assert.equal(legacy2.version, 2);
    assert.equal(legacy2.durableCredit, false);
    assert.equal(legacy2.fixedScenarioCount, item === "atlas.js-order-engine" ? 32 : 4);
    const legacy1 = getAtlasJsCurriculumReferential(item, 1);
    assert.equal(legacy1.version, 1);
    assert.equal(legacy1.durableCredit, false);
    assert.equal(legacy1.fixedScenarioCount, item === "atlas.js-order-engine" ? 16 : 4);
  }
  const empty = atlasEvidence(createAtlasState());
  assert.equal(Object.keys(empty.skills).length, 24);
  for (const skill of Object.keys(ATLAS_JS_CURRICULUM_SKILLS)) {
    assert.equal(empty.skills[skill].status, "none");
    assert.equal(empty.skills[skill].label, "Not practised yet");
    assert.ok(empty.skills[skill].workItems.length >= 1);
  }
  assert.equal(empty.skills["web.js-variables-types.apply"].workItems.includes("atlas.js-variables-types"), true);
  assert.equal(empty.skills["web.js-conditions.apply"].workItems.includes("atlas.js-order-engine"), true);
  assert.equal(empty.experimental.length, 0);
  assert.equal(empty.retention.assessed, false);
});

test("JS PASSPORT attribution: independent and assisted durable credit, partial project, solution assistance and no reset", () => {
  // Independent confirmed @3 attempt credits only its demonstrated skill.
  const own = createAtlasState();
  addDurableAttempt(own, { id: "js-own" });
  assert.equal(validateAtlasJsData(own.javascript), true);
  const ownCredits = creditedSkills(own);
  assert.deepEqual(ownCredits, { "web.js-variables-types.apply": { independent: true, withHelp: false, attempts: 1 } });
  const ownEvidence = atlasEvidence(own);
  const ownSkill = ownEvidence.skills["web.js-variables-types.apply"];
  assert.equal(ownSkill.status, "independent");
  assert.equal(ownSkill.label, "Solved on your own");
  assert.deepEqual([ownSkill.independent, ownSkill.withHelp, ownSkill.notYet, ownSkill.attempts], [1, 0, 0, 1]);
  assert.equal(ownEvidence.skills["web.js-operators-metrics.apply"].status, "none");
  assert.equal(ownEvidence.attempts.length, 1);
  assert.equal(ownEvidence.attempts[0].source, "javascript");
  assert.equal(ownEvidence.attempts[0].durable, true);
  assert.equal(ownEvidence.attempts[0].experimental, false);
  assert.deepEqual(ownEvidence.attempts[0].creditedSkills, ["web.js-variables-types.apply"]);
  assert.equal(ownEvidence.attempts[0].outcomeLabel, "Solved on your own");
  assert.equal(ownEvidence.experimental.length, 0);

  // Hint assistance makes the attempt with-help; solution consultation is also
  // assistance and never independent; later autonomous success preserves both counts.
  const helped = createAtlasState();
  const hint = storedEvent("hint-1", "atlas.js-variables-types", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0);
  addDurableAttempt(helped, { id: "js-hint", summary: summaryFor("atlas.js-variables-types", { hintsUsed: 1 }), at: T1, events: [hint] });
  assert.deepEqual(creditedSkills(helped), { "web.js-variables-types.apply": { independent: false, withHelp: true, attempts: 1 } });
  assert.equal(atlasEvidence(helped).skills["web.js-variables-types.apply"].status, "with-help");
  assert.equal(atlasEvidence(helped).skills["web.js-variables-types.apply"].label, "Solved with guidance");
  assert.equal(atlasEvidence(helped).attempts[0].hintsUsed, 1);

  const solution = storedEvent("solution-1", "atlas.js-variables-types", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, T2);
  addDurableAttempt(helped, {
    id: "js-solution",
    summary: summaryFor("atlas.js-variables-types", { solutionConsulted: true, solutionConsultations: 1 }),
    at: T3,
    events: [solution],
  });
  const solutionSkill = atlasEvidence(helped).skills["web.js-variables-types.apply"];
  assert.equal(solutionSkill.status, "with-help");
  assert.equal(solutionSkill.independent, 0);
  assert.equal(solutionSkill.withHelp, 2, "both assisted attempts remain counted with guidance");
  assert.equal(atlasEvidence(helped).attempts.length, 2);
  assert.equal(atlasEvidence(helped).attempts[1].solutionConsultations, 1);
  assert.equal(atlasEvidence(helped).attempts[1].assistance, "with-help");

  // A later attempt for an activity with a known solution consultation must
  // account for that assistance even when its caller omits the event reference.
  addDurableAttempt(helped, { id: "js-own-later", at: T3, codeRevisionId: "rev-own-later" });
  const laterAssisted = atlasEvidence(helped).skills["web.js-variables-types.apply"];
  assert.equal(laterAssisted.status, "with-help");
  assert.equal(laterAssisted.independent, 0);
  assert.equal(laterAssisted.withHelp, 3, "all three assisted attempts remain counted with guidance");
  assert.equal(laterAssisted.attempts, 3);
  const storedLater = helped.javascript.attempts.at(-1);
  assert.equal(storedLater.id, "js-own-later");
  assert.equal(storedLater.assistance, "with-help");
  assert.equal(storedLater.outcome, "with-help");
  assert.equal(storedLater.hintsUsed, 1);
  assert.equal(storedLater.solutionConsulted, true);
  assert.equal(storedLater.solutionConsultations, 1);
  assert.deepEqual(storedLater.assistanceEventIds, [hint.id, solution.id]);
  assert.equal(validateAtlasJsData(helped.javascript), true);

  // A genuine autonomous success completed before a later solution
  // consultation stays independent; only subsequent attempts are with-help.
  const priorOwn = createAtlasState();
  addDurableAttempt(priorOwn, { id: "js-prior-own", at: T1 });
  assert.deepEqual(creditedSkills(priorOwn), { "web.js-variables-types.apply": { independent: true, withHelp: false, attempts: 1 } });
  const laterSolution = storedEvent("solution-later-1", "atlas.js-variables-types", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, T2);
  appendAtlasJsAssistanceEvent(priorOwn.javascript, laterSolution);
  assert.equal(validateAtlasJsData(priorOwn.javascript), true);
  assert.equal(priorOwn.javascript.attempts[0].outcome, "independent", "later help never rewrites the earlier proof");
  addDurableAttempt(priorOwn, { id: "js-after-solution", at: T3, codeRevisionId: "rev-after-solution" });
  const preserved = atlasEvidence(priorOwn);
  assert.equal(preserved.skills["web.js-variables-types.apply"].status, "independent");
  assert.deepEqual([preserved.skills["web.js-variables-types.apply"].independent, preserved.skills["web.js-variables-types.apply"].withHelp, preserved.skills["web.js-variables-types.apply"].attempts], [1, 1, 2]);
  assert.deepEqual(creditedSkills(priorOwn), { "web.js-variables-types.apply": { independent: true, withHelp: true, attempts: 2 } });
  assert.equal(priorOwn.javascript.attempts[1].outcome, "with-help");
  assert.deepEqual(priorOwn.javascript.attempts[1].assistanceEventIds, [laterSolution.id]);
  assert.equal(priorOwn.javascript.attempts[0].assistanceEventIds.length, 0);

  // Partial mini-project credits only skills whose mapped checks pass.
  const partial = createAtlasState();
  const partialSummary = failingCheckSummary("atlas.js-order-engine", "project-shipping-cost");
  assert.equal(partialSummary.status, "failed");
  assert.equal(partialSummary.outcome, "partial");
  addDurableAttempt(partial, { id: "js-project-partial", itemId: "atlas.js-order-engine", summary: partialSummary });
  assert.equal(validateAtlasJsData(partial.javascript), true);
  const partialEvidence = atlasEvidence(partial);
  for (const skill of [
    "web.js-variables-types.apply",
    "web.js-operators-metrics.apply",
    "web.js-functions.apply",
    "web.js-arrays-objects.apply",
  ]) {
    assert.equal(partialEvidence.skills[skill].status, "independent", skill);
    assert.equal(partialEvidence.attempts[0].creditedSkills.includes(skill), true, skill);
  }
  assert.equal(partialEvidence.skills["web.js-conditions.apply"].status, "not-yet", "project-shipping-cost failure blocks conditions skill");
  assert.equal(partialEvidence.attempts[0].creditedSkills.includes("web.js-conditions.apply"), false);
  assert.equal(Object.keys(creditedSkills(partial)).length, 4, "partial project never credits all skills automatically");
});

test("JS PASSPORT history: @1 synthetic and authentic QA7 @2 attempts stay visible and uncredited; unknown references never retro-credit", () => {
  const state = createAtlasState();
  const legacy1 = legacyAttemptWithRevision(state, "atlas.js-order-engine", 1);
  assert.equal(validateAtlasJsData(state.javascript), true);
  assert.deepEqual(creditedSkills(state), {}, "historical @1 never credits");
  const evidence1 = atlasEvidence(state);
  assert.equal(evidence1.attempts.length, 1);
  assert.equal(evidence1.attempts[0].experimental, true);
  assert.equal(evidence1.attempts[0].durable, false);
  assert.equal(evidence1.attempts[0].known, true);
  assert.equal(evidence1.attempts[0].outcomeLabel, "Experimental history — not credited");
  assert.deepEqual(evidence1.attempts[0].creditedSkills, []);
  assert.equal(evidence1.experimental.length, 1);
  assert.equal(evidence1.experimental[0].evaluationRef, legacy1.evaluationRef);
  assert.equal(evidence1.skills["web.js-variables-types.apply"].status, "none");
  assert.equal(evidence1.skills["web.js-variables-types.apply"].attempts, 0);
  assert.equal(evidence1.totals.experimental, 1);
  assert.equal(evidence1.totals.skillsCredited, 0);
  // Backup round-trip and double import preserve the experimental history.
  const backup = exportAtlasBackup(state, T2);
  const parsed = parseAtlasBackup(backup);
  const first = mergeAtlasBackup(createAtlasState(), backup);
  assert.equal(first.state.javascript.attempts.length, 1);
  assert.deepEqual(creditedSkills(first.state), {});
  const second = mergeAtlasBackup(first.state, backup);
  assert.equal(second.report.totals.added, 0);
  assert.deepEqual(second.state, first.state, "double import idempotent");
  assert.equal(parsed.data.javascript.attempts[0].version, 1);

  // Authentic QA7 backup fixture (produced by 77217eb QA7 code) stays
  // structurally valid under its true @2 plan and never credits @3 skills.
  const qa7 = JSON.parse(readFileSync(new URL("../tests/fixtures/atlas-js/qa7-native-backup-v2.json", import.meta.url), "utf8"));
  const parsedQa7 = parseAtlasBackup(qa7);
  const qa7State = parsedQa7.data;
  const qa7Attempt = qa7State.javascript.attempts[0];
  assert.equal(qa7Attempt.version, 2);
  assert.equal(qa7Attempt.moduleVersion, ATLAS_JS_MODULE2_SUPERSEDED_VERSION);
  assert.equal(qa7Attempt.policy, ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY);
  assert.equal(qa7Attempt.evaluationRef, "atlas:atlas.js-order-engine@2");
  assert.equal(qa7Attempt.total, 37);
  assert.equal(validateAtlasJsData(qa7State.javascript), true);
  assert.deepEqual(creditedSkills(qa7State), {}, "historical @2 never credits");
  const evidence2 = atlasEvidence(qa7State);
  assert.equal(evidence2.attempts.length, 1);
  assert.equal(evidence2.attempts[0].experimental, true);
  assert.equal(evidence2.attempts[0].durable, false);
  assert.equal(evidence2.attempts[0].outcomeLabel, "Experimental history — not credited");
  assert.deepEqual(evidence2.attempts[0].creditedSkills, []);
  assert.equal(evidence2.experimental.length, 1);
  assert.equal(evidence2.experimental[0].evaluationRef, qa7Attempt.evaluationRef);
  assert.equal(evidence2.totals.skillsCredited, 0);
  assert.equal(evidence2.skills["web.js-variables-types.apply"].status, "none");
  const firstQa7 = mergeAtlasBackup(createAtlasState(), qa7);
  assert.equal(firstQa7.state.javascript.attempts.length, 1);
  assert.deepEqual(firstQa7.state.javascript, qa7State.javascript);
  assert.deepEqual(creditedSkills(firstQa7.state), {});
  const secondQa7 = mergeAtlasBackup(firstQa7.state, qa7);
  assert.equal(secondQa7.report.totals.added, 0);
  assert.deepEqual(secondQa7.state, firstQa7.state, "authentic QA7 double import is idempotent");
  assert.deepEqual(atlasEvidence(secondQa7.state).experimental.map((entry) => entry.evaluationRef), ["atlas:atlas.js-order-engine@2"]);

  const unknown = createAtlasState();
  const fake = legacyAttemptWithRevision(unknown, "atlas.js-variables-types", 1);
  fake.version = 999;
  fake.evaluationRef = "atlas:atlas.js-variables-types@999";
  fake.moduleVersion = "atlas-js-module2@999";
  fake.policy = "atlas-js-module2-unknown@999";
  fake.skills = [{ id: "web.js-legacy.apply", status: "demonstrated" }];
  fake.checks = [
    { id: "sync-subset", kind: "gate", status: "passed" },
    { id: "observations-valid", kind: "gate", status: "passed" },
    { id: "legacy-check", kind: "check", status: "passed" },
  ];
  fake.results = [{ ...fake.results[0], scenarioId: "legacy-scenario-1", generated: false, checkId: "legacy-check" }];
  fake.total = 1;
  fake.passedCount = 1;
  fake.failedCount = 0;
  fake.notEvaluatedCount = 0;
  fake.fixedScenarioCount = 1;
  fake.generatedScenarioCount = 0;
  unknown.javascript.attempts = [fake];
  assert.equal(validateAtlasJsData(unknown.javascript), true);
  assert.deepEqual(creditedSkills(unknown), {});
  const unknownEvidence = atlasEvidence(unknown);
  assert.equal(unknownEvidence.attempts.length, 1);
  assert.equal(unknownEvidence.attempts[0].known, false);
  assert.equal(unknownEvidence.attempts[0].outcome, "unresolved");
  assert.equal(unknownEvidence.unresolved.length, 1);
  assert.equal(unknownEvidence.unresolved[0].evaluationRef, "atlas:atlas.js-variables-types@999");
  assert.equal(unknownEvidence.experimental.length, 0);
  assert.equal(unknownEvidence.skills["web.js-legacy.apply"], undefined);
});

test("REVIEW01 JSP-PASS-001: authentic QA7 @2 backup uses exact frozen plan and rejects scenario mutations before any write", () => {
  const authentic = qa7Fixture();
  const parsed = parseAtlasBackup(authentic);
  const attempt = parsed.data.javascript.attempts[0];
  const plan = getAtlasJsCurriculumV2Plan("atlas.js-order-engine", { seed: attempt.seed });
  assert.equal(plan.moduleVersion, "atlas-js-module2@2");
  assert.equal(plan.policy, "atlas-js-module2-experimental@2");
  assert.equal(plan.durableCredit, false);
  assert.equal(plan.evaluationRef, "atlas:atlas.js-order-engine@2");
  assert.deepEqual(plan.scenarios.map((scenario) => scenario.id), attempt.results.map((result) => result.scenarioId));
  assert.deepEqual(plan.scenarios.map((scenario) => scenario.checkId), attempt.results.map((result) => result.checkId));
  assert.equal(attempt.fixedScenarioCount, 32);
  assert.equal(attempt.generatedScenarioCount, 5);

  const mutations = [
    ["scenario identifier", /scenarioId .* does not match expected scenario/i, (state) => {
      state.javascript.attempts[0].results[0].scenarioId = "invented-scenario-not-in-qa7";
    }],
    ["expected result display", /expectedDisplay does not match/i, (state) => {
      state.javascript.attempts[0].results[0].expectedDisplay = "9999";
    }],
    ["scenario order", /scenarioId .* does not match expected scenario/i, (state) => {
      const results = state.javascript.attempts[0].results;
      [results[0], results[1]] = [results[1], results[0]];
    }],
    ["scenario check mapping", /checkId does not match/i, (state) => {
      state.javascript.attempts[0].results[0].checkId = "project-discount-rate";
    }],
    ["scenario label", /label does not match/i, (state) => {
      state.javascript.attempts[0].results[0].label = "Forged historical label";
    }],
    ["generated flag", /generated flag does not match|fixed\/generated counts contradict/i, (state) => {
      state.javascript.attempts[0].results[0].generated = true;
    }],
  ];
  for (const [label, pattern, mutate] of mutations) {
    const mutatedBackup = structuredClone(authentic);
    mutate(mutatedBackup.data);
    assert.throws(() => parseAtlasBackup(mutatedBackup), pattern, label + " native parse");
    assert.throws(() => mergeAtlasBackup(createAtlasState(), mutatedBackup), pattern, label + " native merge refused before write");
    assert.throws(() => exportAtlasBackup(mutatedBackup.data, T2), pattern, label + " native export validation");
    let directError = null;
    try { validateAtlasJsData(mutatedBackup.data.javascript); } catch (error) { directError = error; }
    assert.ok(directError && pattern.test(directError.message), label + " direct validation");
  }
});

test("REVIEW01 JSP-PASS-002: write boundary accounts for omitted hints/solutions, historical @1/@2 consultations and non-retroactive future help", () => {
  // Omitted hint reference: known hint event before the attempt must be included.
  const hintState = createAtlasState();
  const hintEvent = storedEvent("hint-omitted-1", "atlas.js-variables-types", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0);
  appendAtlasJsAssistanceEvent(hintState.javascript, hintEvent);
  const hintSummary = summaryFor("atlas.js-variables-types");
  assert.equal(hintSummary.outcome, "independent");
  const hintAttempt = createAtlasJsAttemptFromSummary(hintSummary, {
    id: "js-hint-omitted", at: T1, codeRevisionId: "rev-hint-omitted", assistanceEventIds: [],
  });
  applyAtlasJsCheck(hintState.javascript, { activityId: "atlas.js-variables-types", code: "hint omission code", attempt: hintAttempt, at: T1 });
  assert.equal(validateAtlasJsData(hintState.javascript), true);
  const storedHint = hintState.javascript.attempts[0];
  assert.equal(storedHint.assistance, "with-help");
  assert.equal(storedHint.outcome, "with-help");
  assert.equal(storedHint.hintsUsed, 1);
  assert.equal(storedHint.solutionConsulted, false);
  assert.deepEqual(storedHint.assistanceEventIds, [hintEvent.id]);
  assert.deepEqual(creditedSkills(hintState), { "web.js-variables-types.apply": { independent: false, withHelp: true, attempts: 1 } });

  // Omitted solution reference: same guarantee; when a hint is also known it
  // is included even if unmentioned, and a referenced hint is preserved while
  // the omitted solution is appended.
  for (const [label, includeHint] of [["solution omitted", false], ["solution omitted beside known hint", true]]) {
    const state = createAtlasState();
    const hint = storedEvent(`hint-${label}`, "atlas.js-variables-types", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0);
    const solution = storedEvent(`solution-${label}`, "atlas.js-variables-types", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, T2);
    if (includeHint) appendAtlasJsAssistanceEvent(state.javascript, hint);
    appendAtlasJsAssistanceEvent(state.javascript, solution);
    const attempt = createAtlasJsAttemptFromSummary(summaryFor("atlas.js-variables-types"), {
      id: `js-${label}`, at: T3, codeRevisionId: `rev-${label}`, assistanceEventIds: includeHint ? [hint.id] : [],
    });
    applyAtlasJsCheck(state.javascript, { activityId: "atlas.js-variables-types", code: "solution omission code", attempt, at: T3 });
    assert.equal(validateAtlasJsData(state.javascript), true, label);
    const stored = state.javascript.attempts[0];
    assert.equal(stored.assistance, "with-help", label);
    assert.equal(stored.outcome, "with-help", label);
    assert.equal(stored.hintsUsed, includeHint ? 1 : 0, label);
    assert.equal(stored.solutionConsulted, true, label);
    assert.equal(stored.solutionConsultations, 1, label);
    assert.deepEqual(stored.assistanceEventIds, includeHint ? [hint.id, solution.id] : [solution.id], label);
    assert.deepEqual(creditedSkills(state), { "web.js-variables-types.apply": { independent: false, withHelp: true, attempts: 1 } }, label);
  }

  // Historical @1/@2 solution consultations remain known assistance for a
  // newly written @3 attempt on the same activity, without retro-crediting @2.
  for (const version of [1, 2]) {
    const state = createAtlasState();
    const historical = historicalStoredEvent(`historical-solution-v${version}`, "atlas.js-variables-types", version, ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, T0);
    appendAtlasJsAssistanceEvent(state.javascript, historical);
    const attempt = createAtlasJsAttemptFromSummary(summaryFor("atlas.js-variables-types"), {
      id: `js-after-v${version}-solution`, at: T1, codeRevisionId: `rev-after-v${version}-solution`, assistanceEventIds: [],
    });
    applyAtlasJsCheck(state.javascript, { activityId: "atlas.js-variables-types", code: "after historical solution", attempt, at: T1 });
    assert.equal(validateAtlasJsData(state.javascript), true, `historical @${version}`);
    const stored = state.javascript.attempts[0];
    assert.equal(stored.version, 3, `historical @${version}`);
    assert.equal(stored.assistance, "with-help", `historical @${version}`);
    assert.equal(stored.outcome, "with-help", `historical @${version}`);
    assert.equal(stored.solutionConsulted, true, `historical @${version}`);
    assert.equal(stored.solutionConsultations, 1, `historical @${version}`);
    assert.deepEqual(stored.assistanceEventIds, [historical.id], `historical @${version}`);
    assert.deepEqual(creditedSkills(state), { "web.js-variables-types.apply": { independent: false, withHelp: true, attempts: 1 } }, `historical @${version}`);
  }

  // Assistance dated after an attempt is not retroactive; a later attempt sees it.
  const future = createAtlasState();
  const futureSolution = storedEvent("future-solution", "atlas.js-variables-types", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, T3);
  appendAtlasJsAssistanceEvent(future.javascript, futureSolution);
  const earlyAttempt = createAtlasJsAttemptFromSummary(summaryFor("atlas.js-variables-types"), {
    id: "js-before-solution", at: T1, codeRevisionId: "rev-before-solution", assistanceEventIds: [],
  });
  applyAtlasJsCheck(future.javascript, { activityId: "atlas.js-variables-types", code: "before solution", attempt: earlyAttempt, at: T1 });
  assert.equal(validateAtlasJsData(future.javascript), true);
  assert.equal(future.javascript.attempts[0].outcome, "independent");
  assert.deepEqual(future.javascript.attempts[0].assistanceEventIds, []);
  const lateAttempt = createAtlasJsAttemptFromSummary(summaryFor("atlas.js-variables-types"), {
    id: "js-after-solution", at: T3, codeRevisionId: "rev-after-solution", assistanceEventIds: [],
  });
  applyAtlasJsCheck(future.javascript, { activityId: "atlas.js-variables-types", code: "after solution", attempt: lateAttempt, at: T3 });
  assert.equal(validateAtlasJsData(future.javascript), true);
  assert.equal(future.javascript.attempts[1].outcome, "with-help");
  assert.deepEqual(future.javascript.attempts[1].assistanceEventIds, [futureSolution.id]);
  assert.deepEqual(creditedSkills(future), { "web.js-variables-types.apply": { independent: true, withHelp: true, attempts: 2 } });
});

test("REVIEW01 JSP-PASS-002: divergent merges preserve historical autonomy, stay idempotent, and later writes include merged assistance", () => {
  function autonomousData() {
    const data = createAtlasJsData();
    const attempt = createAtlasJsAttemptFromSummary(summaryFor("atlas.js-variables-types"), {
      id: "js-own-history", at: T1, codeRevisionId: "rev-own-history", assistanceEventIds: [],
    });
    applyAtlasJsCheck(data, { activityId: "atlas.js-variables-types", code: "autonomous code", attempt, at: T1 });
    assert.equal(data.attempts[0].outcome, "independent");
    return data;
  }
  function solutionData() {
    const data = createAtlasJsData();
    appendAtlasJsAssistanceEvent(data, storedEvent("solution-other-history", "atlas.js-variables-types", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, T0));
    return data;
  }
  for (const [label, current, incoming] of [
    ["assistance current, autonomous incoming", solutionData(), autonomousData()],
    ["autonomous current, assistance incoming", autonomousData(), solutionData()],
  ]) {
    const merged = mergeAtlasJsData(current, incoming);
    assert.equal(validateAtlasJsData(merged.data), true, label);
    const attempt = merged.data.attempts.find((attempt) => attempt.id === "js-own-history");
    assert.equal(attempt.outcome, "independent", label + ": old autonomous proof is not rewritten");
    assert.equal(attempt.assistance, "independent", label);
    assert.deepEqual(attempt.assistanceEventIds, [], label);
    const projectedBefore = createAtlasState();
    projectedBefore.javascript = merged.data;
    assert.deepEqual(creditedSkills(projectedBefore), {
      "web.js-variables-types.apply": { independent: true, withHelp: false, attempts: 1 },
    }, label);
    assert.equal(atlasEvidence(projectedBefore).skills["web.js-variables-types.apply"].status, "independent", label);
    const again = mergeAtlasJsData(merged.data, incoming);
    assert.equal(again.report.totals.added, 0, label + ": idempotent");
    assert.deepEqual(again.data, merged.data, label + ": idempotent data");

    const newAttempt = createAtlasJsAttemptFromSummary(summaryFor("atlas.js-variables-types"), {
      id: "js-new-after-merge", at: T2, codeRevisionId: "rev-new-after-merge", assistanceEventIds: [],
    });
    applyAtlasJsCheck(merged.data, { activityId: "atlas.js-variables-types", code: "after merge code", attempt: newAttempt, at: T2 });
    assert.equal(validateAtlasJsData(merged.data), true, label + ": new attempt valid");
    const storedNew = merged.data.attempts.find((attempt) => attempt.id === "js-new-after-merge");
    assert.equal(storedNew.outcome, "with-help", label + ": new write includes merged assistance");
    assert.deepEqual(storedNew.assistanceEventIds, ["solution-other-history"], label);
    const state = createAtlasState();
    state.javascript = merged.data;
    assert.deepEqual(creditedSkills(state), {
      "web.js-variables-types.apply": { independent: true, withHelp: true, attempts: 2 },
    }, label);
    assert.equal(merged.data.attempts.find((attempt) => attempt.id === "js-own-history").outcome, "independent", label + ": historical autonomy still preserved");
  }
});

test("REVIEW01 LOT C / SKILL PASSPORT 01 LOT D: roadmap separates practised DOM from planned interactive web applications and matches curriculum/atlas.json", () => {
  const roadmap = Object.fromEntries(ATLAS_ROADMAP.map((entry) => [entry.id, entry]));
  const curriculum = JSON.parse(readFileSync(new URL("../../curriculum/atlas.json", import.meta.url), "utf8"));
  const conceptIds = new Set(curriculum.concepts.map((concept) => concept.id));
  assert.equal(roadmap["javascript-fundamentals"].status, "prototype");
  assert.equal(roadmap["javascript-dom"].status, "prototype");
  assert.match(roadmap["javascript-dom"].title, /DOM/i);
  assert.doesNotMatch(roadmap["javascript-dom"].title, /interactive web applications/i);
  assert.equal(roadmap["interactive-web-apps"].status, "planned");
  assert.match(roadmap["interactive-web-apps"].title, /interactive web applications/i);
  for (const id of ["javascript-fundamentals", "javascript-dom", "interactive-web-apps"]) assert.ok(conceptIds.has(id), id + " exists in curriculum/atlas.json");
  const dom = curriculum.concepts.find((concept) => concept.id === "javascript-dom");
  assert.deepEqual([...dom.skills].sort(), [
    "web.js-dom-classes.apply", "web.js-dom-debugging.apply", "web.js-dom-events.apply",
    "web.js-dom-select.apply", "web.js-dom-state.apply", "web.js-dom-text.apply",
  ]);
  assert.equal(dom.decision, undefined, "javascript-dom is now practised, no longer planned");
  const interactive = curriculum.concepts.find((concept) => concept.id === "interactive-web-apps");
  assert.equal(interactive.decision?.status, "practice-planned", "interactive web applications stay planned");
});

test("JS PASSPORT attribution: timeout/Stop/technical error not-evaluated attempts, gates and failed checks do not credit", () => {
  for (const [label, summary] of [
    ["timeout", summaryFor("atlas.js-variables-types", {}, (scenario) => timeoutResponse(scenario))],
    ["Stop", summaryFor("atlas.js-variables-types", {}, (scenario) => timeoutResponse(scenario, "stopped", "StoppedError", "Execution stopped"))],
    ["technical error", summaryFor("atlas.js-variables-types", {}, (scenario) => timeoutResponse(scenario, "protocol-error", "ProtocolError", "Runner protocol failure"))],
  ]) {
    assert.equal(summary.status, "not-evaluated", label);
    assert.equal(summary.outcome, "not-evaluated", label);
    const state = createAtlasState();
    addDurableAttempt(state, { id: `js-${label.replace(/\s+/g, "-")}`, summary });
    assert.equal(validateAtlasJsData(state.javascript), true, label);
    const attempt = state.javascript.attempts[0];
    assert.equal(attempt.status, "not-evaluated", label);
    assert.deepEqual(creditedSkills(state), {}, label);
    const evidence = atlasEvidence(state);
    assert.equal(evidence.attempts[0].outcomeLabel, "Not evaluated", label);
    assert.deepEqual(evidence.attempts[0].creditedSkills, [], label);
    assert.equal(evidence.skills["web.js-variables-types.apply"].independent, 0, label);
    assert.equal(evidence.skills["web.js-variables-types.apply"].withHelp, 0, label);
    assert.equal(evidence.skills["web.js-variables-types.apply"].status, "not-yet", label);
    assert.equal(evidence.totals.skillsCredited, 0, label);
  }

  // A tampered gate that contradicts the individual results is refused by
  // validation and can never project a skill credit.
  const state = createAtlasState();
  addDurableAttempt(state, { id: "js-tampered", summary: summaryFor("atlas.js-variables-types") });
  const tampered = structuredClone(state);
  tampered.javascript.attempts[0].gates["sync-subset"] = "failed";
  tampered.javascript.attempts[0].checks[0].status = "failed";
  assert.throws(() => validateAtlasJsData(tampered.javascript), /contradicts/);
  assert.throws(() => creditedSkills(tampered), /contradicts/);
  assert.throws(() => atlasEvidence(tampered), /contradicts/);

  // A failed specific check leaves the activity not-yet, never independent.
  const failing = failingCheckSummary("atlas.js-variables-types", "variables-typed-output");
  assert.equal(failing.status, "failed");
  const failedState = createAtlasState();
  addDurableAttempt(failedState, { id: "js-failed", summary: failing });
  assert.deepEqual(creditedSkills(failedState), {});
  const failedEvidence = atlasEvidence(failedState);
  assert.equal(failedEvidence.attempts[0].outcomeLabel, "Not yet complete");
  assert.equal(failedEvidence.skills["web.js-variables-types.apply"].status, "not-yet");
  assert.equal(failedEvidence.skills["web.js-variables-types.apply"].independent, 0);
});

test("JS PASSPORT persistence: unconfirmed optimistic attempts never credit; verified backups restore and double-import without double credit", async () => {
  const store = createAtlasMemoryStore({ problem: Error("Synthetic unavailable IndexedDB"), now: () => T2 });
  const summary = summaryFor("atlas.js-variables-types");
  const attempt = createAtlasJsAttemptFromSummary(summary, {
    id: "js-optimistic",
    at: T2,
    codeRevisionId: "js-check-optimistic",
    assistanceEventIds: [],
  });
  const res = await store.saveJsCheck({ activityId: "atlas.js-variables-types", code: "function productPriceLabel() {}", attempt, at: T2 });
  assert.equal(res.ok, false);
  assert.equal(store.doc.javascript.attempts.length, 1, "memory editor document may show the optimistic attempt");
  assert.equal(store.confirmedSnapshot().javascript.attempts.length, 0, "failed storage write is not confirmed");
  assert.deepEqual(creditedSkills(store.confirmedSnapshot()), {});
  assert.equal(atlasEvidence(store.confirmedSnapshot()).skills["web.js-variables-types.apply"].status, "none");

  const state = createAtlasState();
  const event = storedEvent("help-1", "atlas.js-variables-types", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0);
  addDurableAttempt(state, { id: "js-backed", summary: summaryFor("atlas.js-variables-types", { hintsUsed: 1 }), events: [event] });
  const backup = exportAtlasBackup(state, T2);
  const parsed = parseAtlasBackup(backup);
  assert.equal(parsed.data.javascript.attempts[0].version, 3);
  const first = mergeAtlasBackup(createAtlasState(), backup);
  assert.equal(first.state.javascript.attempts.length, 1);
  assert.deepEqual(creditedSkills(first.state), { "web.js-variables-types.apply": { independent: false, withHelp: true, attempts: 1 } });
  assert.equal(atlasEvidence(first.state).skills["web.js-variables-types.apply"].withHelp, 1);
  const second = mergeAtlasBackup(first.state, backup);
  assert.equal(second.report.totals.added, 0);
  assert.ok(second.report.javascript.totals.duplicates >= 3);
  assert.deepEqual(second.state, first.state);
  assert.deepEqual(creditedSkills(second.state), creditedSkills(first.state), "double import never doubles credits");
  assert.equal(atlasEvidence(second.state).attempts.length, 1);
});

test("JS PASSPORT retention: ordinary draft pruning never deletes evaluated evidence; no retention claim is invented", () => {
  const state = createAtlasState();
  const attempt = addDurableAttempt(state, { id: "js-retained", itemId: "atlas.js-functions" });
  assert.equal(validateAtlasJsData(state.javascript), true);
  assert.equal(attempt.version, 3);
  assert.equal(atlasEvidence(state).retention.assessed, false);
  assert.equal(atlasEvidence(state).retention.label, "Retention not assessed yet");
  assert.equal(atlasEvidence(state).skills["web.js-functions.apply"].status, "independent");
  assert.equal(atlasEvidence(state).skills["web.js-functions.apply"].independent, 1);
});
