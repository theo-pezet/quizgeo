// ATLAS JS DOM PERSISTENCE 01 - permanent Node tests for the Module 3
// persistent experimental edition: versioned schema/migration, isolated
// storage transitions, assistance and retention, canonical attempt integrity,
// frozen @1/@2 history, no passport credit, native backups and merge rules.
import test from "node:test";
import assert from "node:assert/strict";

import { ATLAS_LIMITS } from "./limits.mjs";
import {
  ATLAS_STATE_VERSION,
  ATLAS_BACKUP_FORMAT,
  ATLAS_BACKUP_VERSION,
  createAtlasState,
  exportAtlasBackup,
  parseAtlasBackup,
  previewAtlasMerge,
  mergeAtlasBackup,
  migrateAtlasStateDocument,
  validateAtlasStateStructure,
  creditedSkills,
  atlasEvidence,
} from "./contract.mjs";
import { atlasCounts } from "../global-backup.mjs";
import {
  ATLAS_JS_STATE_SCHEMA,
  ATLAS_JS_STATE_VERSION,
  ATLAS_JS_STATE_VERSION_V1,
  ATLAS_JS_DOM_STATE_SCHEMA,
  ATLAS_JS_DOM_STATE_VERSION,
  ATLAS_JS_STORAGE_CONTRACT,
  ATLAS_JS_DOM_ITEM_IDS,
  ATLAS_JS_ITEM_IDS,
  createAtlasJsData,
  createAtlasJsModule3Data,
  migrateAtlasJsData,
  validateAtlasJsData,
  applyAtlasJsDraft,
  applyAtlasJsCheck,
  appendAtlasJsAssistanceEvent,
  createStoredAtlasJsAssistanceEvent,
  createAtlasJsAttemptFromSummary,
  setAtlasJsPreference,
  mergeAtlasJsData,
  atlasJsRecordIds,
} from "./js-storage.mjs";
import {
  ATLAS_JS_DOM_CONTRACT,
  ATLAS_JS_DOM_VERSION,
  ATLAS_JS_DOM_POLICY,
  ATLAS_JS_DOM_SUPERSEDED_VERSION,
  ATLAS_JS_DOM_SUPERSEDED_POLICY,
  ATLAS_JS_DOM_SUPERSEDED_VERSION_V1,
  ATLAS_JS_DOM_SUPERSEDED_POLICY_V1,
  ATLAS_JS_DOM_REFERENTIALS,
  getAtlasJsDomItem,
  getAtlasJsDomReferential,
  getAtlasJsDomPlan,
  evaluateAtlasJsDomScenario,
  summarizeAtlasJsDomEvaluation,
  classifyAtlasJsDomExecution,
} from "./js-dom-curriculum.mjs";
import {
  ATLAS_JS_CURRICULUM_CONTRACT,
  ATLAS_JS_MODULE2_VERSION,
  ATLAS_JS_CURRICULUM_POLICY,
  ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS,
  getAtlasJsCurriculumItem,
  getAtlasJsCurriculumPlan,
  evaluateAtlasJsCurriculumScenario,
  summarizeAtlasJsCurriculumEvaluation,
  ATLAS_JS_MODULE2_ACTIVITIES,
} from "./js-curriculum.mjs";

const T0 = "2026-12-23T10:00:00.000Z";
const T1 = "2026-12-23T10:00:01.000Z";
const T2 = "2026-12-23T10:00:02.000Z";
const addSeconds = (iso, seconds) => new Date(Date.parse(iso) + seconds * 1000).toISOString();
const DOM_ITEM_ID = "atlas.js-dom-updating";
const DOM_ITEM = getAtlasJsDomItem(DOM_ITEM_ID);
const M2_ITEM_ID = "atlas.js-variables-types";

function fakeDomResponse(scenario) {
  const snapshotHtml = `<main id="snap">${[...new Set([...scenario.observeIds, ...Object.keys(scenario.expectedClasses)])].map((id) => {
    const text = scenario.observeIds.includes(id) ? scenario.expectedTexts[id] : "";
    const cls = scenario.expectedClasses[id]?.join(" ") || "";
    return `<p id="${id}"${cls ? ` class="${cls}"` : ""}>${String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</p>`;
  }).join("")}</main>`;
  return {
    type: "result",
    result: {
      v: 1, type: "result", id: "dom-eval-1", kind: "evaluation", status: "ok",
      validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
      observation: { type: "undefined", value: null },
      domReadings: scenario.observeIds.map((id) => ({ id, exists: true, text: scenario.expectedTexts[id] })),
      console: [], snapshotHtml, elements: [], error: null, timings: { executeMs: 1, totalMs: 2 },
    },
  };
}

function passingDomResults(itemId = DOM_ITEM_ID, plan = getAtlasJsDomPlan(itemId)) {
  const item = getAtlasJsDomItem(itemId);
  return plan.scenarios.map((scenario) => evaluateAtlasJsDomScenario(item, scenario, fakeDomResponse(scenario)));
}

function domPassingSummary(itemId = DOM_ITEM_ID, meta = {}) {
  const item = getAtlasJsDomItem(itemId);
  const plan = getAtlasJsDomPlan(itemId);
  return summarizeAtlasJsDomEvaluation(item, passingDomResults(itemId, plan), {
    expectedScenarios: plan.scenarios,
    seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount,
    hintsUsed: 0,
    solutionConsulted: false,
    solutionConsultations: 0,
    ...meta,
  });
}

function domNotEvaluatedSummary(itemId = DOM_ITEM_ID) {
  const item = getAtlasJsDomItem(itemId);
  const plan = getAtlasJsDomPlan(itemId);
  const results = passingDomResults(itemId, plan).map((result, index) => index === 0
    ? { ...result, status: "not-evaluated", reasonCode: "timeout", observedDisplay: "not evaluated", explanation: "Not evaluated - timed out.", technical: "" }
    : result);
  const summary = summarizeAtlasJsDomEvaluation(item, results, {
    expectedScenarios: plan.scenarios, seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount, generatedScenarioCount: plan.generatedScenarioCount,
    hintsUsed: 0, solutionConsulted: false, solutionConsultations: 0,
  });
  assert.equal(summary.status, "not-evaluated");
  assert.equal(summary.outcome, "not-evaluated");
  assert.equal(summary.integrity.ok, true);
  return summary;
}

function domStoredEvent(id, itemId, kind, hintIndex, at) {
  return createStoredAtlasJsAssistanceEvent({ id, itemId, kind, hintIndex, at, sequence: 0 });
}

function domAttemptFromSummary(summary, { id = "dom-attempt-1", at = T1, codeRevisionId = "dom-check-1", assistanceEventIds = [] } = {}) {
  return createAtlasJsAttemptFromSummary(summary, { id, at, codeRevisionId, assistanceEventIds });
}

function jsDataWithDomPassing({ itemId = DOM_ITEM_ID, at = T1, hint = true } = {}) {
  const item = getAtlasJsDomItem(itemId);
  const data = createAtlasJsData();
  applyAtlasJsDraft(data, { activityId: item.id, code: item.starterCode, kind: "start", at: T0, id: "dom-rev-start" });
  let assistanceIds = [];
  if (hint) {
    const event = domStoredEvent("dom-help-hint-1", item.id, ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0);
    appendAtlasJsAssistanceEvent(data, event);
    assistanceIds = [event.id];
  }
  const summary = domPassingSummary(item.id, { hintsUsed: hint ? 1 : 0 });
  const attempt = domAttemptFromSummary(summary, { at, codeRevisionId: "dom-check-1", assistanceEventIds: assistanceIds });
  applyAtlasJsCheck(data, { activityId: item.id, code: item.solutionCode, attempt, at });
  setAtlasJsPreference(data, { lastActivityId: item.id, scope: "module3" });
  return data;
}

function stateWithDomPassing(options = {}) {
  const state = createAtlasState();
  state.javascript = jsDataWithDomPassing(options);
  return state;
}

function module2Envelope(overrides = {}) {
  return {
    v: 1, type: "result", id: "js-eval-1", kind: "evaluation", status: "ok",
    validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
    observation: { type: "number", value: 0 },
    domReadings: [], console: [], snapshotHtml: null, elements: null, error: null,
    timings: { executeMs: 1, totalMs: 2 },
    ...overrides,
  };
}

function module2PassingSummary(itemId = M2_ITEM_ID) {
  const item = getAtlasJsCurriculumItem(itemId);
  const plan = getAtlasJsCurriculumPlan(itemId);
  const results = plan.scenarios.map((scenario) => evaluateAtlasJsCurriculumScenario(
    item, scenario, { type: "result", result: module2Envelope({ observation: { type: scenario.expectedType, value: scenario.expectedValue } }) },
  ));
  return summarizeAtlasJsCurriculumEvaluation(item, results, {
    expectedScenarios: plan.scenarios, seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount, generatedScenarioCount: plan.generatedScenarioCount,
    hintsUsed: 0, solutionConsulted: false, solutionConsultations: 0,
  });
}

test("DOM PERSIST contract: JS section v2, isolated module3 subsection, migration and @3 persistent experimental referentials", () => {
  assert.equal(ATLAS_JS_STATE_SCHEMA, "skilltrail.atlas.javascript");
  assert.equal(ATLAS_JS_STORAGE_CONTRACT, "atlas-js-persistence@2");
  assert.equal(ATLAS_STATE_VERSION, 2);
  assert.equal(ATLAS_BACKUP_VERSION, 2);
  assert.equal(ATLAS_JS_STATE_VERSION, 2);
  assert.equal(ATLAS_JS_STATE_VERSION_V1, 1);
  assert.equal(ATLAS_JS_DOM_STATE_SCHEMA, "skilltrail.atlas.javascript.module3");
  assert.equal(ATLAS_JS_DOM_STATE_VERSION, 1);
  assert.equal(ATLAS_JS_DOM_ITEM_IDS.length, 7);
  assert.equal(ATLAS_JS_ITEM_IDS.length, 7);
  assert.equal(Object.keys(ATLAS_JS_DOM_REFERENTIALS).length, 21);
  assert.equal(ATLAS_JS_DOM_VERSION, "atlas-js-module3@3");
  assert.equal(ATLAS_JS_DOM_POLICY, "atlas-js-module3-experimental@3");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_VERSION, "atlas-js-module3@2");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_POLICY, "atlas-js-module3-experimental@2");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_VERSION_V1, "atlas-js-module3@1");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_POLICY_V1, "atlas-js-module3-experimental@1");
  for (const ref of Object.values(ATLAS_JS_DOM_REFERENTIALS).filter((entry) => entry.activityId === DOM_ITEM_ID)) {
    assert.equal(ref.durableCredit, false);
    assert.equal(ref.persisted, ref.version === 3);
  }
  assert.equal(getAtlasJsDomReferential(DOM_ITEM_ID, 3).persisted, true);
  assert.equal(getAtlasJsDomReferential(DOM_ITEM_ID, 2).persisted, false);
  assert.equal(getAtlasJsDomReferential(DOM_ITEM_ID, 1).persisted, false);
  assert.equal(getAtlasJsDomItem(DOM_ITEM_ID).version, 3);
  assert.equal(getAtlasJsDomItem(DOM_ITEM_ID).evaluationRef, `atlas:${DOM_ITEM_ID}@3`);

  const data = createAtlasJsData();
  assert.equal(data.version, 2);
  assert.deepEqual(data.module3, createAtlasJsModule3Data());
  assert.deepEqual(data.preferences, { lastActivityId: null, lastScope: "module2" });
  assert.equal(validateAtlasJsData(data), true);
  assert.equal(validateAtlasJsData(structuredClone(data)), true);

  // Historical v1 state section migrates additively in memory and never
  // mutates its input; future versions are refused for this newer code.
  const legacyJs = {
    schema: ATLAS_JS_STATE_SCHEMA, version: 1,
    drafts: { [M2_ITEM_ID]: { code: "// legacy", updatedAt: T0 } },
    revisions: { [M2_ITEM_ID]: [{ id: "legacy-rev", at: T0, kind: "start", code: "// legacy" }] },
    attempts: [], assistanceEvents: [], preferences: { lastActivityId: M2_ITEM_ID },
  };
  const before = JSON.stringify(legacyJs);
  const migrated = migrateAtlasJsData(legacyJs);
  assert.equal(JSON.stringify(legacyJs), before, "v1 input is not mutated");
  assert.equal(migrated.version, 2);
  assert.deepEqual(migrated.drafts, legacyJs.drafts);
  assert.deepEqual(migrated.preferences, { lastActivityId: M2_ITEM_ID, lastScope: "module2" });
  assert.deepEqual(migrated.module3, createAtlasJsModule3Data());
  assert.equal(validateAtlasJsData(legacyJs), true, "validator accepts historical v1 without mutating");
  assert.equal(validateAtlasJsData(migrated), true);

  const legacyDoc = { schema: "skilltrail.atlas", version: 1, attempts: [], helpEvents: [], drafts: {}, revisions: {} };
  const migratedDoc = migrateAtlasStateDocument(legacyDoc);
  assert.equal(migratedDoc.version, 2);
  assert.equal(migratedDoc.javascript.version, 2);
  assert.equal(migratedDoc.javascript.module3.version, 1);
  const v2WithLegacyJs = { schema: "skilltrail.atlas", version: 2, attempts: [], helpEvents: [], drafts: {}, revisions: {}, javascript: structuredClone(legacyJs) };
  const normalizedDoc = migrateAtlasStateDocument(v2WithLegacyJs);
  assert.equal(normalizedDoc.javascript.version, 2);
  assert.equal(normalizedDoc.javascript.module3.schema, ATLAS_JS_DOM_STATE_SCHEMA);
  assert.equal(v2WithLegacyJs.javascript.version, 1, "document migration is non-mutating");
  assert.throws(() => migrateAtlasStateDocument({ ...v2WithLegacyJs, javascript: { ...data, version: 3 } }), /newer version|unsupported version/i);
  assert.throws(() => migrateAtlasJsData({ ...data, version: 3 }), /written by a newer version/i);
  assert.throws(() => migrateAtlasStateDocument({ ...legacyDoc, version: 3 }), /newer version/i);

  // Strict structural validation of the new subsection.
  const invalid = [
    ["missing module3", (d) => { delete d.module3; }],
    ["wrong module3 schema", (d) => { d.module3.schema = "other"; }],
    ["wrong module3 version", (d) => { d.module3.version = 2; }],
    ["module3 extra field", (d) => { d.module3.extra = true; }],
    ["module2 draft in module3", (d) => { d.module3.drafts[M2_ITEM_ID] = { code: "x", updatedAt: T0 }; }],
    ["module3 draft in module2", (d) => { d.drafts[DOM_ITEM_ID] = { code: "x", updatedAt: T0 }; }],
    ["module3 revision in module2 list", (d) => { d.revisions[DOM_ITEM_ID] = [{ id: "x", at: T0, kind: "start", code: "x" }]; }],
    ["module2 revision in module3 list", (d) => { d.module3.revisions[M2_ITEM_ID] = [{ id: "x", at: T0, kind: "start", code: "x" }]; }],
    ["cross-module duplicate record id", (d) => {
      d.revisions[M2_ITEM_ID] = [{ id: "shared-rev", at: T0, kind: "start", code: "// m2" }];
      d.module3.revisions[DOM_ITEM_ID] = [{ id: "shared-rev", at: T0, kind: "start", code: "// m3" }];
    }],
    ["bad lastScope", (d) => { d.preferences.lastScope = "pilot"; }],
    ["module3 preference with Module 2 id", (d) => { d.module3.preferences.lastActivityId = M2_ITEM_ID; }],
    ["module2 preference with Module 3 id", (d) => { d.preferences.lastActivityId = DOM_ITEM_ID; }],
    ["module3 attempt in module2 attempts", (d) => { d.attempts.push({ id: "wrong-module" }); }],
    ["module3 assistance event in module2 events", (d) => { d.assistanceEvents.push(domStoredEvent("wrong-module-event", DOM_ITEM_ID, ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0)); }],
  ];
  for (const [label, mutate] of invalid) {
    const copy = structuredClone(data);
    mutate(copy);
    assert.throws(() => validateAtlasJsData(copy), label);
  }
  assert.equal(classifyAtlasJsDomExecution("run").evaluated, false);
  assert.equal(classifyAtlasJsDomExecution("click").evaluated, false);
});

test("DOM PERSIST transitions: Module 3 drafts, revisions, checks, assistance, retention and preferences stay isolated", () => {
  const data = createAtlasJsData();
  const item = getAtlasJsDomItem(DOM_ITEM_ID);
  const draft = applyAtlasJsDraft(data, { activityId: item.id, code: item.starterCode, kind: "start", at: T0, id: "dom-rev-1" });
  assert.equal(draft.revision.kind, "start");
  assert.deepEqual(data.module3.drafts[item.id], { code: item.starterCode, updatedAt: T0 });
  assert.deepEqual(data.drafts, {}, "Module 3 draft never enters Module 2 drafts");
  assert.deepEqual(data.revisions, {}, "Module 3 revision never enters Module 2 revisions");
  assert.equal(data.module3.revisions[item.id].length, 1);

  const merge1 = applyAtlasJsDraft(data, { activityId: item.id, code: "// typing 1", kind: "autosave", at: addSeconds(T0, 5), id: "dom-rev-2" });
  assert.equal(merge1.revision.id, "dom-rev-2");
  const merge2 = applyAtlasJsDraft(data, { activityId: item.id, code: "// typing 2", kind: "autosave", at: addSeconds(T0, 10), id: "dom-rev-3" });
  assert.equal(merge2.revision.id, "dom-rev-2", "recent autosaves coalesce inside module3 only");
  assert.equal(data.module3.revisions[item.id].length, 2);

  // Assistance events use durable:false / persisted:true for Module 3 and are
  // stored only inside module3; Module 2 events keep durable:true.
  const m2Hint = domStoredEvent("m2-help-hint", M2_ITEM_ID, ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0);
  const domHint = domStoredEvent("dom-help-hint", item.id, ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0);
  const domSolution = domStoredEvent("dom-help-solution", item.id, ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, T0);
  assert.equal(m2Hint.durable, true);
  assert.equal(domHint.durable, false);
  assert.equal(domHint.persisted, true);
  assert.equal(domHint.moduleId, "module3-javascript-dom-events");
  assert.equal(domHint.edition, ATLAS_JS_DOM_VERSION);
  assert.equal(domHint.evaluationRef, `atlas:${item.id}@3`);
  appendAtlasJsAssistanceEvent(data, m2Hint);
  appendAtlasJsAssistanceEvent(data, domHint);
  appendAtlasJsAssistanceEvent(data, domSolution);
  assert.deepEqual(data.assistanceEvents.map((event) => event.id), ["m2-help-hint"]);
  assert.deepEqual(data.module3.assistanceEvents.map((event) => event.id), ["dom-help-hint", "dom-help-solution"]);
  const domBadDurable = { ...domHint, id: "dom-bad-durable", durable: true };
  assert.throws(() => appendAtlasJsAssistanceEvent(data, domBadDurable), /not be marked durable/i);
  const domBadModule = { ...domHint, id: "dom-bad-module", moduleId: "module2-javascript-fundamentals" };
  assert.throws(() => appendAtlasJsAssistanceEvent(data, domBadModule), /moduleId does not match/i);
  const domBadRef = { ...domHint, id: "dom-bad-ref", edition: ATLAS_JS_DOM_SUPERSEDED_VERSION };
  assert.throws(() => appendAtlasJsAssistanceEvent(data, domBadRef), /frozen referential/i);

  // A newly written evaluation automatically includes known applicable Module 3
  // assistance even when the caller omitted the ids, while future help is not
  // retroactive on an existing attempt.
  const summary = domPassingSummary(item.id, { hintsUsed: 1, solutionConsulted: true, solutionConsultations: 1 });
  const checkAt = addSeconds(T0, 20);
  const attempt = domAttemptFromSummary(summary, { id: "dom-attempt-1", at: checkAt, codeRevisionId: "dom-check-1", assistanceEventIds: [] });
  const checkResult = applyAtlasJsCheck(data, { activityId: item.id, code: "// checked", attempt, at: checkAt });
  assert.equal(checkResult.revision.kind, "check");
  assert.equal(data.module3.attempts.length, 1);
  const stored = data.module3.attempts[0];
  assert.deepEqual(stored.assistanceEventIds, ["dom-help-hint", "dom-help-solution"], "write boundary includes known applicable Module 3 help");
  assert.equal(stored.hintsUsed, 1);
  assert.equal(stored.solutionConsulted, true);
  assert.equal(stored.outcome, "with-help");
  assert.equal(data.module3.drafts[item.id].code, "// checked");
  const laterSolution = domStoredEvent("dom-help-solution-later", item.id, ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, addSeconds(T0, 30));
  appendAtlasJsAssistanceEvent(data, laterSolution);
  assert.deepEqual(data.module3.attempts[0].assistanceEventIds, ["dom-help-hint", "dom-help-solution"], "later help never rewrites the stored attempt");
  setAtlasJsPreference(data, { lastActivityId: item.id, scope: "module3" });
  assert.deepEqual(data.preferences, { lastActivityId: null, lastScope: "module3" });
  assert.deepEqual(data.module3.preferences, { lastActivityId: item.id });
  setAtlasJsPreference(data, { lastActivityId: M2_ITEM_ID, scope: "module2" });
  assert.deepEqual(data.preferences, { lastActivityId: M2_ITEM_ID, lastScope: "module2" });
  assert.deepEqual(data.module3.preferences, { lastActivityId: item.id }, "switching to Module 2 keeps Module 3 last activity");
  assert.equal(validateAtlasJsData(data), true);
  assert.equal(ATLAS_JS_STATE_VERSION, 2);
  assert.equal(validateAtlasStateStructure({ ...createAtlasState(), javascript: data }), true);

  // JSP-003: Module 3 evaluated check revisions survive >40 ordinary drafts.
  const cap = jsDataWithDomPassing();
  let tick = 0;
  for (let index = 0; index < 100; index += 1) {
    const at = addSeconds(T1, 10 + index);
    const result = applyAtlasJsDraft(cap, { activityId: item.id, code: `// draft ${index}`, kind: "manual", at, id: `dom-manual-${index}` });
    assert.equal(result.droppedRevisions.includes("dom-check-1"), false, "evidence revision is never dropped by ordinary drafts");
  }
  assert.equal(cap.module3.revisions[item.id].some((revision) => revision.id === "dom-check-1" && revision.kind === "check"), true);
  assert.equal(cap.module3.attempts.length, 1);
  assert.equal(cap.module3.revisions[item.id].filter((revision) => revision.id !== "dom-check-1").length, ATLAS_LIMITS.jsRevisionsPerWork);
  assert.equal(validateAtlasJsData(cap), true);

  // Cross-module duplicate ids are refused at write boundaries too.
  const shared = createAtlasJsData();
  applyAtlasJsDraft(shared, { activityId: M2_ITEM_ID, code: "// m2", kind: "start", at: T0, id: "shared-id" });
  assert.throws(() => applyAtlasJsDraft(shared, { activityId: DOM_ITEM_ID, code: "// m3", kind: "start", at: T0, id: "shared-id" }), /duplicate revision id/);
  const ids = atlasJsRecordIds(jsDataWithDomPassing());
  assert.ok(ids.includes("dom-check-1") && ids.includes("dom-attempt-1") && ids.includes("dom-help-hint-1"));

  // A successful but incomplete summary is rejected; a complete coherent
  // not-evaluated summary can be stored but never demonstrates a skill.
  const skippedSummary = domNotEvaluatedSummary();
  assert.throws(() => createAtlasJsAttemptFromSummary({ ...skippedSummary, integrity: { ok: false } }, { id: "bad", at: T1, codeRevisionId: "r", assistanceEventIds: [] }), /integrity\.ok/i);
  const skippedAt = addSeconds(T1, 500);
  const skippedAttempt = domAttemptFromSummary(skippedSummary, { id: "dom-attempt-skipped", at: skippedAt, codeRevisionId: "dom-check-skipped", assistanceEventIds: [] });
  assert.equal(skippedAttempt.status, "not-evaluated");
  assert.equal(skippedAttempt.outcome, "not-evaluated");
  assert.ok(skippedAttempt.skills.every((skill) => skill.status === "not-evaluated"));
  const skippedCheck = applyAtlasJsCheck(cap, { activityId: item.id, code: "// skipped", attempt: skippedAttempt, at: skippedAt });
  assert.equal(skippedCheck.attempt.status, "not-evaluated");
  assert.equal(validateAtlasJsData(cap), true);
});

test("DOM PERSIST integrity: imported Module 3 attempts are validated against the frozen plan for their seed", () => {
  const state = stateWithDomPassing({ hint: true });
  const backup = exportAtlasBackup(state, T2);
  assert.equal(backup.version, ATLAS_BACKUP_VERSION);
  assert.equal(backup.data.javascript.version, 2);
  assert.equal(backup.data.javascript.module3.attempts.length, 1);
  assert.equal(validateAtlasStateStructure(backup.data), true);
  assert.doesNotThrow(() => parseAtlasBackup(structuredClone(backup)));
  assert.doesNotThrow(() => mergeAtlasBackup(createAtlasState(), structuredClone(backup)));

  const mutations = [
    ["scenario id", /scenarioId .* does not match expected scenario/i, (js) => { js.attempts[0].results[0].scenarioId = "invented"; }],
    ["scenario label", /label does not match/i, (js) => { js.attempts[0].results[0].label = "Forged label"; }],
    ["scenario order", /scenarioId .* does not match expected scenario/i, (js) => { const r = js.attempts[0].results; [r[0], r[1]] = [r[1], r[0]]; }],
    ["generated flag", /generated flag does not match|fixed\/generated counts contradict/i, (js) => { js.attempts[0].results[0].generated = !js.attempts[0].results[0].generated; }],
    ["check id", /checkId .*match/i, (js) => { js.attempts[0].results[0].checkId = "dom-text-price"; }],
    ["expected display", /expectedDisplay does not match/i, (js) => { js.attempts[0].results[0].expectedDisplay = "forged expected"; }],
    ["seed", /seed|plan|label does not match|does not match expected scenario/i, (js) => { js.attempts[0].seed = (js.attempts[0].seed + 1) >>> 0; }],
    ["contract", /contract does not match/i, (js) => { js.attempts[0].contract = "atlas-js-dom-curriculum@9"; }],
    ["edition", /edition does not match/i, (js) => { js.attempts[0].moduleVersion = "atlas-js-module3@2"; }],
    ["policy", /policy does not match/i, (js) => { js.attempts[0].policy = "atlas-js-module3-experimental@9"; }],
    ["truncated result list", /counts|total|scenario/i, (js) => { js.attempts[0].results.pop(); js.attempts[0].total -= 1; js.attempts[0].generatedScenarioCount -= 1; }],
    ["missing scenario check coverage", /missing|counts|total|contradicts/i, (js) => { js.attempts[0].results.pop(); js.attempts[0].total -= 1; js.attempts[0].generatedScenarioCount -= 1; js.attempts[0].results[0].checkId = "dom-text-title"; }],
    ["passed count mismatch", /counts contradict/i, (js) => { js.attempts[0].passedCount = 0; }],
    ["gate mismatch", /gate .* contradicts/i, (js) => { js.attempts[0].gates["sync-subset"] = "failed"; }],
    ["check status forged", /check .*contradicts|checks do not match/i, (js) => { js.attempts[0].checks.push({ id: "extra", kind: "check", status: "passed" }); }],
    ["skill forged", /skill .* contradicts|skills do not match/i, (js) => { js.attempts[0].skills[0].status = "not-demonstrated"; }],
    ["outcome forged", /outcome contradicts/i, (js) => { js.attempts[0].outcome = "independent"; }],
    ["status forged to failed", /status contradicts|contradicts its results/i, (js) => { js.attempts[0].status = "failed"; }],
    ["revision kind not check", /must reference a check revision/i, (js) => { js.revisions[DOM_ITEM_ID].find((r) => r.id === "dom-check-1").kind = "manual"; }],
    ["missing revision reference", /missing code revision/i, (js) => { js.attempts[0].codeRevisionId = "missing-revision"; }],
    ["revision from wrong activity", /revision from another activity/i, (js) => { js.revisions["atlas.js-dom-selecting"] = [{ id: "other-rev", at: T0, kind: "check", code: "// other" }]; js.attempts[0].codeRevisionId = "other-rev"; }],
    ["missing assistance reference", /missing assistance event/i, (js) => { js.attempts[0].assistanceEventIds = ["missing-event"]; }],
    ["attempt assistance count forged", /hintsUsed does not match|assistanceEventIds|assistance/i, (js) => { js.attempts[0].hintsUsed = 3; }],
    ["module3 assistance durable true", /not be marked durable/i, (js) => { js.assistanceEvents[0].durable = true; }],
    ["module3 assistance wrong edition", /frozen referential/i, (js) => { js.assistanceEvents[0].edition = "atlas-js-module3@2"; }],
    ["module3 assistance future timestamp", /dated after attempt/i, (js) => { js.assistanceEvents[0].at = T2; js.attempts[0].at = T1; }],
    ["duplicate result id", /duplicate scenarioId/i, (js) => { js.attempts[0].results[1].scenarioId = js.attempts[0].results[0].scenarioId; }],
  ];
  for (const [label, pattern, mutate] of mutations) {
    const mutated = structuredClone(backup);
    mutate(mutated.data.javascript.module3);
    assert.throws(() => validateAtlasJsData(mutated.data.javascript), pattern, `${label}: direct validation`);
    assert.throws(() => parseAtlasBackup(mutated), pattern, `${label}: native parse`);
    assert.throws(() => exportAtlasBackup(mutated.data, T2), pattern, `${label}: native export`);
    assert.throws(() => mergeAtlasBackup(createAtlasState(), mutated), pattern, `${label}: native merge refused before write`);
    let directError = null;
    try { mergeAtlasJsData(createAtlasJsData(), mutated.data.javascript); } catch (error) { directError = error; }
    assert.ok(directError && pattern.test(directError.message), `${label}: direct merge validation`);
  }

  // Mutating the first result to not-evaluated while keeping the stored status
  // passed is refused; a coherent not-evaluated attempt is accepted but never
  // demonstrates a skill or passes.
  const forgedIncomplete = structuredClone(backup);
  const forgedAttempt = forgedIncomplete.data.javascript.module3.attempts[0];
  forgedAttempt.results[0] = {
    ...forgedAttempt.results[0],
    status: "not-evaluated", reasonCode: "timeout", observedDisplay: "not evaluated", explanation: "Not evaluated - timed out.",
  };
  forgedAttempt.passedCount -= 1;
  forgedAttempt.notEvaluatedCount += 1;
  assert.throws(() => parseAtlasBackup(forgedIncomplete), /status contradicts|gate .* contradicts|not-evaluated/i);

  const skippedState = createAtlasState();
  const skippedData = createAtlasJsData();
  const item = getAtlasJsDomItem(DOM_ITEM_ID);
  applyAtlasJsDraft(skippedData, { activityId: item.id, code: "// skipped", kind: "start", at: T0, id: "dom-skip-rev" });
  const skipped = domAttemptFromSummary(domNotEvaluatedSummary(), { id: "dom-skip-attempt", at: T1, codeRevisionId: "dom-skip-check", assistanceEventIds: [] });
  applyAtlasJsCheck(skippedData, { activityId: item.id, code: "// skipped", attempt: skipped, at: T1 });
  skippedState.javascript = skippedData;
  assert.equal(validateAtlasStateStructure(skippedState), true);
  assert.deepEqual(creditedSkills(skippedState), {});
  assert.equal(atlasEvidence(skippedState).experimental.length, 1);
  assert.deepEqual(atlasEvidence(skippedState).experimental[0].creditedSkills, []);
  const forgedSkip = structuredClone(exportAtlasBackup(skippedState, T2));
  forgedSkip.data.javascript.module3.attempts[0].status = "passed";
  forgedSkip.data.javascript.module3.attempts[0].outcome = "independent";
  assert.throws(() => parseAtlasBackup(forgedSkip), /status contradicts|gate .* contradicts|not-evaluated/i);
});

test("DOM PERSIST history and passport: frozen @2 plan and @1 structural history never credit; inferred assistance stays non-retroactive", () => {
  const item = getAtlasJsDomItem(DOM_ITEM_ID);
  for (const version of [2, 1]) {
    const data = createAtlasJsData();
    applyAtlasJsDraft(data, { activityId: item.id, code: "// historical", kind: "check", at: T1, id: `dom-v${version}-check` });
    const summary = domPassingSummary(item.id);
    const attempt = domAttemptFromSummary(summary, { id: `dom-v${version}-attempt`, at: T1, codeRevisionId: `dom-v${version}-check`, assistanceEventIds: [] });
    attempt.version = version;
    attempt.evaluationRef = `atlas:${item.id}@${version}`;
    attempt.moduleVersion = version === 2 ? ATLAS_JS_DOM_SUPERSEDED_VERSION : ATLAS_JS_DOM_SUPERSEDED_VERSION_V1;
    attempt.policy = version === 2 ? ATLAS_JS_DOM_SUPERSEDED_POLICY : ATLAS_JS_DOM_SUPERSEDED_POLICY_V1;
    data.module3.attempts.push(attempt);
    assert.equal(validateAtlasJsData(data), true, `@${version} historical attempt accepted`);
    const state = { ...createAtlasState(), javascript: data };
    assert.deepEqual(creditedSkills(state), {}, `@${version} never credits`);
    const evidence = atlasEvidence(state);
    assert.equal(evidence.experimental.length, 1);
    assert.equal(evidence.experimental[0].durable, false);
    assert.equal(evidence.experimental[0].experimental, true);
    assert.equal(evidence.experimental[0].module, "module3");
    assert.deepEqual(evidence.experimental[0].creditedSkills, []);
    assert.equal(evidence.totals.skillsCredited, 0);
    assert.equal(Object.hasOwn(evidence.skills, (item.skills ?? [item.skill])[0]), false, "Module 3 skill never enters the durable passport skills");
    // Canonical @2 attempts are fully checked against the frozen @2 plan.
    if (version === 2) {
      const validPlan = getAtlasJsDomPlan(item.id, { version: 2, seed: attempt.seed });
      assert.equal(validPlan.moduleVersion, ATLAS_JS_DOM_SUPERSEDED_VERSION);
      assert.equal(validPlan.policy, ATLAS_JS_DOM_SUPERSEDED_POLICY);
      assert.equal(validPlan.persisted, false);
      const mutated = structuredClone(data);
      mutated.module3.attempts[0].results[0].scenarioId = "mutated";
      assert.throws(() => validateAtlasJsData(mutated), /scenarioId .* does not match expected scenario/i);
    }
    // Historical edition/policy mismatches are still refused.
    const wrongEdition = structuredClone(data);
    wrongEdition.module3.attempts[0].moduleVersion = ATLAS_JS_DOM_VERSION;
    assert.throws(() => validateAtlasJsData(wrongEdition), /edition does not match/i);
    const wrongPolicy = structuredClone(data);
    wrongPolicy.module3.attempts[0].policy = ATLAS_JS_DOM_POLICY;
    assert.throws(() => validateAtlasJsData(wrongPolicy), /policy does not match/i);
  }
});

test("DOM PERSIST backups: native v2, global counts, double import, conflicts, corrupt refusal and historical compatibility", () => {
  const state = createAtlasState();
  // Existing Module 2 draft, check revision, durable attempt and preference.
  const js = createAtlasJsData();
  applyAtlasJsDraft(js, { activityId: M2_ITEM_ID, code: getAtlasJsCurriculumItem(M2_ITEM_ID).starterCode, kind: "start", at: T0, id: "m2-start" });
  const m2Summary = module2PassingSummary();
  const m2Attempt = createAtlasJsAttemptFromSummary(m2Summary, { id: "m2-attempt-1", at: T1, codeRevisionId: "m2-check-1", assistanceEventIds: [] });
  applyAtlasJsCheck(js, { activityId: M2_ITEM_ID, code: getAtlasJsCurriculumItem(M2_ITEM_ID).solutionCode, attempt: m2Attempt, at: T1 });
  setAtlasJsPreference(js, { lastActivityId: M2_ITEM_ID, scope: "module2" });
  // Module 3 draft, check revision, attempt, assistance and preference.
  const domData = jsDataWithDomPassing();
  js.module3 = domData.module3;
  js.preferences.lastScope = "module3";
  state.javascript = js;
  assert.equal(validateAtlasStateStructure(state), true);
  assert.deepEqual(Object.keys(creditedSkills(state)), ["web.js-variables-types.apply"], "only Module 2 durable attempt credits");
  assert.equal(creditedSkills(state)["web.js-variables-types.apply"].independent, true);
  const evidence = atlasEvidence(state);
  const m3Row = evidence.attempts.find((row) => row.module === "module3");
  assert.ok(m3Row);
  assert.equal(m3Row.durable, false);
  assert.equal(m3Row.experimental, true);
  assert.deepEqual(m3Row.creditedSkills, []);
  assert.equal(m3Row.evaluationRef, `atlas:${DOM_ITEM_ID}@3`);
  assert.equal(evidence.experimental.length, 1);
  assert.equal(evidence.totals.skillsCredited, 1);

  const backup = exportAtlasBackup(state, T2);
  const parsed = parseAtlasBackup(structuredClone(backup));
  assert.deepEqual(parsed.data, state);
  assert.equal(parsed.data.javascript.version, 2);
  assert.equal(parsed.data.javascript.module3.attempts.length, 1);
  assert.deepEqual(parsed.data.javascript.module3.drafts[DOM_ITEM_ID], { code: getAtlasJsDomItem(DOM_ITEM_ID).solutionCode, updatedAt: T1 });
  assert.equal(parsed.data.javascript.module3.attempts[0].seed, getAtlasJsDomPlan(DOM_ITEM_ID).seed);
  assert.equal(parsed.data.javascript.module3.attempts[0].codeRevisionId, "dom-check-1");
  assert.equal(parsed.data.javascript.module3.attempts[0].results.length, 6);
  assert.equal(parsed.data.javascript.module3.preferences.lastActivityId, DOM_ITEM_ID);

  // Counts include explicit module3 sub-counts while preserving Module 2 counts.
  assert.deepEqual(atlasCounts(state).javascript, {
    drafts: 1, revisions: 2, attempts: 1, assistanceEvents: 0,
    module3: { drafts: 1, revisions: 2, attempts: 1, assistanceEvents: 1 },
  });

  // Restore into a blank profile-equivalent state.
  const merged = mergeAtlasBackup(createAtlasState(), backup);
  assert.equal(merged.state.javascript.attempts.length, 1);
  assert.equal(merged.state.javascript.module3.attempts.length, 1);
  assert.equal(merged.state.javascript.module3.assistanceEvents.length, 1);
  assert.deepEqual(merged.state.javascript.module3.revisions, state.javascript.module3.revisions);
  assert.deepEqual(merged.state.javascript.module3.drafts, state.javascript.module3.drafts);
  assert.equal(merged.state.javascript.module3.preferences.lastActivityId, DOM_ITEM_ID);
  assert.equal(merged.state.javascript.preferences.lastScope, "module3");
  assert.equal(merged.report.javascript.module3.attempts.added, 1);
  assert.equal(merged.report.javascript.module3.revisions.added, 2);
  assert.equal(merged.report.javascript.module3.drafts.added, 1);
  assert.equal(merged.report.javascript.module3.assistanceEvents.added, 1);
  assert.equal(merged.report.javascript.attempts.added, 1, "Module 2 report stays separate");
  assert.equal(merged.report.totals.added, 9);

  // Double import is idempotent and adds no record.
  const again = mergeAtlasBackup(merged.state, backup);
  assert.equal(again.report.totals.added, 0);
  assert.ok(again.report.totals.duplicates >= 7);
  assert.deepEqual(again.state, merged.state);

  // A divergent current Module 3 draft/revision is kept and reported; an
  // incoming attempt whose referenced revision conflicts is never merged.
  const currentState = createAtlasState();
  const currentJs = createAtlasJsData();
  applyAtlasJsDraft(currentJs, { activityId: DOM_ITEM_ID, code: "// current kept", kind: "manual", at: T0, id: "dom-check-1" });
  applyAtlasJsDraft(currentJs, { activityId: DOM_ITEM_ID, code: "// current draft", kind: "manual", at: T1, id: "current-draft" });
  currentState.javascript = currentJs;
  const conflictPreview = previewAtlasMerge(currentState, backup);
  assert.ok(conflictPreview.javascript.module3.drafts.conflicts >= 1);
  assert.ok(conflictPreview.javascript.module3.revisions.conflicts >= 1);
  assert.ok(conflictPreview.conflicts.some((entry) => entry.module === "module3" && entry.kind === "js-revision"));
  const conflictMerged = mergeAtlasBackup(currentState, backup);
  assert.equal(conflictMerged.state.javascript.module3.drafts[DOM_ITEM_ID].code, "// current draft");
  assert.equal(conflictMerged.state.javascript.module3.attempts.length, 0, "attempt with conflicted revision is dropped, not orphaned");
  assert.ok(conflictMerged.report.javascript.module3.dropped >= 1);
  assert.equal(validateAtlasStateStructure(conflictMerged.state), true);

  // Historical native backup with the old javascript v1 section has no
  // module3; it migrates in memory and never erases current Module 3 data.
  const legacyState = structuredClone(state);
  const legacyJs = structuredClone(legacyState.javascript);
  legacyJs.version = 1;
  delete legacyJs.module3;
  legacyJs.preferences = { lastActivityId: M2_ITEM_ID };
  legacyState.javascript = legacyJs;
  const legacyBackup = { format: ATLAS_BACKUP_FORMAT, version: 2, exportedAt: T2, data: legacyState };
  const parsedLegacy = parseAtlasBackup(structuredClone(legacyBackup));
  assert.equal(parsedLegacy.data.javascript.version, 2);
  assert.deepEqual(parsedLegacy.data.javascript.module3, createAtlasJsModule3Data());
  assert.equal(parsedLegacy.data.javascript.drafts[M2_ITEM_ID].code, state.javascript.drafts[M2_ITEM_ID].code);
  const legacyMerged = mergeAtlasBackup(state, legacyBackup);
  assert.equal(legacyMerged.state.javascript.module3.attempts.length, 1, "old backup never deletes Module 3 history");
  assert.equal(legacyMerged.state.javascript.module3.drafts[DOM_ITEM_ID].code, state.javascript.module3.drafts[DOM_ITEM_ID].code);
  assert.equal(legacyMerged.state.javascript.attempts.length, 1);
  assert.equal(legacyMerged.state.javascript.preferences.lastActivityId, M2_ITEM_ID, "existing preference kept");
  assert.equal(validateAtlasStateStructure(legacyMerged.state), true);

  // Corrupt native backups are refused before any write.
  const corrupt = structuredClone(backup);
  corrupt.data.javascript.module3.attempts[0].results[0].observedDisplay = "forged observed";
  corrupt.data.javascript.module3.attempts[0].status = "failed";
  assert.throws(() => parseAtlasBackup(corrupt), /status contradicts|contradicts its results|consistency/i);
  const targetBefore = createAtlasState();
  assert.throws(() => mergeAtlasBackup(targetBefore, corrupt));
  assert.deepEqual(targetBefore, createAtlasState(), "failed merge leaves current state unchanged");

  // Module 2 drafts, revisions, attempts and preferences stay byte-identical
  // when only Module 3 data is merged (and vice versa: Module 3 survives a
  // Module 2-only merge), so historical Module 2 @1/@2/@3 history is preserved.
  const module2OnlyState = createAtlasState();
  module2OnlyState.javascript = structuredClone(js);
  module2OnlyState.javascript.module3 = createAtlasJsModule3Data();
  const module2OnlyBackup = exportAtlasBackup(module2OnlyState, T2);
  const mergedWithM2 = mergeAtlasBackup(merged.state, module2OnlyBackup);
  assert.deepEqual(mergedWithM2.state.javascript.drafts, merged.state.javascript.drafts);
  assert.deepEqual(mergedWithM2.state.javascript.revisions, merged.state.javascript.revisions);
  assert.deepEqual(mergedWithM2.state.javascript.attempts, merged.state.javascript.attempts);
  assert.deepEqual(mergedWithM2.state.javascript.module3, merged.state.javascript.module3);
  const module3OnlyState = createAtlasState();
  module3OnlyState.javascript = structuredClone(createAtlasJsData());
  module3OnlyState.javascript.module3 = structuredClone(jsDataWithDomPassing().module3);
  const mergedWithM3 = mergeAtlasBackup(state, exportAtlasBackup(module3OnlyState, T2));
  assert.deepEqual(mergedWithM3.state.javascript.drafts, state.javascript.drafts);
  assert.deepEqual(mergedWithM3.state.javascript.revisions, state.javascript.revisions);
  assert.deepEqual(mergedWithM3.state.javascript.attempts, state.javascript.attempts);
  assert.deepEqual(mergedWithM3.state.javascript.assistanceEvents, state.javascript.assistanceEvents);
  assert.equal(mergedWithM3.state.javascript.attempts[0].version, 3);
  assert.equal(mergedWithM3.state.javascript.attempts[0].evaluationRef, `atlas:${M2_ITEM_ID}@3`);
});
