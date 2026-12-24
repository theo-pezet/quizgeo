// ATLAS JS DOM PERSISTENCE 01 - permanent Node tests for the Module 3
// persistent experimental edition: versioned schema/migration, isolated
// storage transitions, assistance and retention, canonical attempt integrity,
// frozen @1/@2 history, no passport credit, native backups and merge rules.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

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
  previewAtlasJsMerge,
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

function domResponseWith(scenario, { textOverrides = {}, classOverrides = {}, missing = null, error = null } = {}) {
  if (error) {
    return {
      type: "result",
      result: {
        v: 1, type: "result", id: "dom-eval-error", kind: "evaluation", status: "error",
        validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
        observation: { type: "undefined", value: null },
        domReadings: [], console: [], snapshotHtml: null, elements: [],
        error, timings: { executeMs: 1, totalMs: 2 },
      },
    };
  }
  const ids = [...new Set([...scenario.observeIds, ...Object.keys(scenario.expectedClasses)])].filter((id) => id !== missing);
  const texts = Object.fromEntries(ids.map((id) => [
    id,
    Object.hasOwn(textOverrides, id) ? textOverrides[id] : (scenario.observeIds.includes(id) ? scenario.expectedTexts[id] : ""),
  ]));
  const classes = Object.fromEntries(ids.map((id) => [
    id,
    Object.hasOwn(classOverrides, id) ? classOverrides[id] : (scenario.expectedClasses[id] ?? []),
  ]));
  const snapshotHtml = `<main id="snap">${ids.map((id) => {
    const cls = classes[id].join(" ");
    return `<p id="${id}"${cls ? ` class="${cls}"` : ""}>${String(texts[id]).replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</p>`;
  }).join("")}</main>`;
  return {
    type: "result",
    result: {
      v: 1, type: "result", id: "dom-eval-override", kind: "evaluation", status: "ok",
      validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
      observation: { type: "undefined", value: null },
      domReadings: scenario.observeIds.map((id) => (id === missing
        ? { id, exists: false, text: "" }
        : { id, exists: true, text: texts[id] })),
      console: [], snapshotHtml, elements: [], error: null, timings: { executeMs: 1, totalMs: 2 },
    },
  };
}

function domResultsFor(itemId, plan, mutate = (response, scenario, index) => response) {
  const item = getAtlasJsDomItem(itemId);
  return plan.scenarios.map((scenario, index) => evaluateAtlasJsDomScenario(item, scenario, mutate(fakeDomResponse(scenario), scenario, index)));
}

function domSummaryFromResults(itemId, plan, results, meta = {}) {
  const item = getAtlasJsDomItem(itemId);
  return summarizeAtlasJsDomEvaluation(item, results, {
    expectedScenarios: plan.scenarios, seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount, generatedScenarioCount: plan.generatedScenarioCount,
    hintsUsed: 0, solutionConsulted: false, solutionConsultations: 0, ...meta,
  });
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

function stateWithDomResults(itemId, plan, results, idSuffix) {
  const item = getAtlasJsDomItem(itemId);
  const summary = domSummaryFromResults(itemId, plan, results);
  const data = createAtlasJsData();
  applyAtlasJsDraft(data, { activityId: itemId, code: item.starterCode, kind: "start", at: T0, id: `start-${idSuffix}` });
  const attempt = createAtlasJsAttemptFromSummary(summary, {
    id: `attempt-${idSuffix}`, at: T1, codeRevisionId: `check-${idSuffix}`, assistanceEventIds: [],
  });
  applyAtlasJsCheck(data, { activityId: itemId, code: item.solutionCode, attempt, at: T1 });
  const state = createAtlasState();
  state.javascript = data;
  return { state, summary };
}

test("DOM PERSIST review 01 DOM-PERSIST-001: observedDisplay matches the canonical corrector for all activities, seeds, failures and technical results", () => {
  assert.deepEqual([...ATLAS_JS_DOM_ITEM_IDS], [
    "atlas.js-dom-selecting", "atlas.js-dom-updating", "atlas.js-dom-classes", "atlas.js-dom-events",
    "atlas.js-dom-state", "atlas.js-dom-debugging", "atlas.js-dom-interactive-cart",
  ]);

  // Authentic passed results for all seven items and several generated seeds.
  for (const itemId of ATLAS_JS_DOM_ITEM_IDS) {
    const item = getAtlasJsDomItem(itemId);
    for (const seed of [20261220, 20261221, 777]) {
      const plan = getAtlasJsDomPlan(itemId, { seed });
      const results = domResultsFor(itemId, plan);
      assert.ok(results.every((result) => result.status === "passed" && result.observedDisplay === result.expectedDisplay), `${itemId}/${seed}`);
      const data = createAtlasJsData();
      applyAtlasJsDraft(data, { activityId: itemId, code: item.starterCode, kind: "start", at: T0, id: `start-${itemId}-${seed}` });
      const summary = domSummaryFromResults(itemId, plan, results);
      assert.equal(summary.status, "passed", `${itemId}/${seed}`);
      const attempt = createAtlasJsAttemptFromSummary(summary, {
        id: `attempt-${itemId}-${seed}`, at: T1, codeRevisionId: `check-${itemId}-${seed}`, assistanceEventIds: [],
      });
      applyAtlasJsCheck(data, { activityId: itemId, code: item.solutionCode, attempt, at: T1 });
      assert.equal(validateAtlasJsData(data), true, `${itemId}/${seed} passes strict validation`);
    }
  }

  for (const itemId of ATLAS_JS_DOM_ITEM_IDS) {
    const item = getAtlasJsDomItem(itemId);
    const plan = getAtlasJsDomPlan(itemId);
    // Genuine pedagogical failure: canonical observedDisplay differs from expected.
    const failedResults = plan.scenarios.map((scenario, index) => evaluateAtlasJsDomScenario(
      item,
      scenario,
      index === 0
        ? domResponseWith(scenario, { textOverrides: { [scenario.observeIds[0]]: `${scenario.expectedTexts[scenario.observeIds[0]]} wrong` } })
        : fakeDomResponse(scenario),
    ));
    assert.equal(failedResults[0].status, "failed");
    assert.equal(failedResults[0].reasonCode, "value-mismatch");
    assert.notEqual(failedResults[0].observedDisplay, failedResults[0].expectedDisplay);
    const failedState = stateWithDomResults(itemId, plan, failedResults, `failed-${itemId}`);
    assert.ok(["partial", "failed"].includes(failedState.summary.outcome));
    assert.equal(validateAtlasJsData(failedState.state.javascript), true, `${itemId} genuine failure validates`);

    // Genuine runtime error: canonical `error (<name>)` observation and failure explanation.
    const runtimeResults = plan.scenarios.map((scenario, index) => evaluateAtlasJsDomScenario(
      item,
      scenario,
      index === 0
        ? domResponseWith(scenario, { error: { name: "TypeError", message: "Cannot read properties of null", line: 2, column: 3 } })
        : fakeDomResponse(scenario),
    ));
    assert.equal(runtimeResults[0].status, "failed");
    assert.equal(runtimeResults[0].reasonCode, "runtime-error");
    assert.equal(runtimeResults[0].observedDisplay, "error (TypeError)");
    const runtimeState = stateWithDomResults(itemId, plan, runtimeResults, `runtime-${itemId}`);
    assert.equal(validateAtlasJsData(runtimeState.state.javascript), true, `${itemId} runtime error validates`);

    // Technical non-evaluation (Runner timeout): no observation is exposed.
    const technicalResults = plan.scenarios.map((scenario, index) => evaluateAtlasJsDomScenario(
      item,
      scenario,
      index === 0 ? { type: "error", reason: "timeout", message: "The isolated Runner timed out." } : fakeDomResponse(scenario),
    ));
    assert.equal(technicalResults[0].status, "not-evaluated");
    assert.equal(technicalResults[0].observedDisplay, "not evaluated");
    const technicalState = stateWithDomResults(itemId, plan, technicalResults, `technical-${itemId}`);
    assert.equal(technicalState.summary.outcome, "not-evaluated");
    assert.equal(validateAtlasJsData(technicalState.state.javascript), true, `${itemId} technical non-evaluation validates`);
  }

  // Contradictory observation on a passed attempt is refused by validation,
  // native backup parsing, preview and merge, before any write.
  const passedState = stateWithDomPassing({ hint: false }).javascript;
  assert.equal(validateAtlasJsData(passedState), true);
  const goodBackup = exportAtlasBackup({ ...createAtlasState(), javascript: passedState }, T2);
  const contradictory = structuredClone(goodBackup);
  contradictory.data.javascript.module3.attempts[0].results[0].observedDisplay = "#shop-title=\"Contradictory observation\"";
  const contradictoryBefore = structuredClone(contradictory);

  assert.throws(() => validateAtlasJsData(contradictory.data.javascript), /observedDisplay|observation|passed status contradicts/i);
  assert.throws(() => parseAtlasBackup(contradictory), /observedDisplay|observation|passed status contradicts/i);
  assert.deepEqual(contradictory, contradictoryBefore, "rejected parse/migration never mutates the input");
  const currentForPreview = createAtlasState();
  const currentSnapshot = structuredClone(currentForPreview);
  assert.throws(() => previewAtlasMerge(currentForPreview, contradictory), /observedDisplay|observation|passed status contradicts/i);
  assert.throws(() => mergeAtlasBackup(currentForPreview, contradictory), /observedDisplay|observation|passed status contradicts/i);
  assert.deepEqual(currentForPreview, currentSnapshot, "preview/merge refusal leaves current state untouched");
  const dataBeforePreview = structuredClone(passedState);
  assert.throws(() => previewAtlasJsMerge(createAtlasJsData(), contradictory.data.javascript), /observedDisplay|observation|passed status contradicts/i);
  assert.throws(() => mergeAtlasJsData(createAtlasJsData(), contradictory.data.javascript), /observedDisplay|observation|passed status contradicts/i);
  assert.deepEqual(passedState, dataBeforePreview, "validation/preview/merge never mutate original JavaScript data");

  // A forged observation on a genuine failure or runtime error is also refused.
  const planForFailure = getAtlasJsDomPlan(DOM_ITEM_ID);
  const failedResults = planForFailure.scenarios.map((scenario, index) => evaluateAtlasJsDomScenario(
    getAtlasJsDomItem(DOM_ITEM_ID),
    scenario,
    index === 0
      ? domResponseWith(scenario, { textOverrides: { [scenario.observeIds[0]]: `${scenario.expectedTexts[scenario.observeIds[0]]} wrong` } })
      : fakeDomResponse(scenario),
  ));
  const failedBackup = exportAtlasBackup(stateWithDomResults(DOM_ITEM_ID, planForFailure, failedResults, "forged-failure").state, T2);
  const forgedFailure = structuredClone(failedBackup);
  forgedFailure.data.javascript.module3.attempts[0].results[0].observedDisplay = "forged failure observation";
  forgedFailure.data.javascript.module3.attempts[0].results[0].explanation = "Test failed - forged.";
  assert.throws(() => parseAtlasBackup(forgedFailure), /observedDisplay|observation|canonical/i);

  const runtimeResults = planForFailure.scenarios.map((scenario, index) => evaluateAtlasJsDomScenario(
    getAtlasJsDomItem(DOM_ITEM_ID),
    scenario,
    index === 0
      ? domResponseWith(scenario, { error: { name: "TypeError", message: "Cannot read properties of null", line: 2, column: 3 } })
      : fakeDomResponse(scenario),
  ));
  const runtimeBackup = exportAtlasBackup(stateWithDomResults(DOM_ITEM_ID, planForFailure, runtimeResults, "forged-runtime").state, T2);
  const forgedRuntime = structuredClone(runtimeBackup);
  forgedRuntime.data.javascript.module3.attempts[0].results[0].observedDisplay = "forged runtime observation";
  assert.throws(() => parseAtlasBackup(forgedRuntime), /observedDisplay|observation|runtime|error/i);

  // Historical @2 attempts are checked against their frozen plan too, while
  // @1 remain structural history and Module 2 durable attempts keep validating.
  const item3e = getAtlasJsDomItem(DOM_ITEM_ID);
  const summary3 = domPassingSummary(DOM_ITEM_ID);
  const attempt2 = createAtlasJsAttemptFromSummary(summary3, { id: "dom-v2-mutated-observed", at: T1, codeRevisionId: "dom-v2-check", assistanceEventIds: [] });
  attempt2.version = 2;
  attempt2.evaluationRef = `atlas:${DOM_ITEM_ID}@2`;
  attempt2.moduleVersion = ATLAS_JS_DOM_SUPERSEDED_VERSION;
  attempt2.policy = ATLAS_JS_DOM_SUPERSEDED_POLICY;
  const oldData = createAtlasJsData();
  applyAtlasJsDraft(oldData, { activityId: DOM_ITEM_ID, code: item3e.solutionCode, kind: "check", at: T1, id: "dom-v2-check" });
  oldData.module3.attempts.push(attempt2);
  assert.equal(validateAtlasJsData(oldData), true, "authentic @2 attempt stays valid");
  const oldMutated = structuredClone(oldData);
  oldMutated.module3.attempts[0].results[0].observedDisplay = "#shop-title=\"Contradiction\"";
  assert.throws(() => validateAtlasJsData(oldMutated), /observedDisplay|observation|passed status contradicts/i, "@2 plan validation catches contradictory observation");
  const module2 = createAtlasJsData();
  const m2Item = getAtlasJsCurriculumItem(M2_ITEM_ID);
  const m2Summary = module2PassingSummary();
  const m2Attempt = createAtlasJsAttemptFromSummary(m2Summary, { id: "m2-non-regression", at: T1, codeRevisionId: "m2-non-regression-check", assistanceEventIds: [] });
  applyAtlasJsDraft(module2, { activityId: M2_ITEM_ID, code: m2Item.starterCode, kind: "start", at: T0, id: "m2-start-nr" });
  applyAtlasJsCheck(module2, { activityId: M2_ITEM_ID, code: m2Item.solutionCode, attempt: m2Attempt, at: T1 });
  assert.equal(validateAtlasJsData(module2), true, "Module 2 durable attempt validation is unchanged");
  const m2State = { ...createAtlasState(), javascript: module2 };
  assert.deepEqual(Object.keys(creditedSkills(m2State)), ["web.js-variables-types.apply"]);
  assert.equal(creditedSkills(m2State)["web.js-variables-types.apply"].independent, true);
});

test("DOM PERSIST review 01 DOM-PERSIST-002: JS v1 migration validates the historical schema strictly before transforming", () => {
  const legacyBackup = JSON.parse(readFileSync(new URL("../tests/fixtures/atlas-js/qa7-native-backup-v2.json", import.meta.url), "utf8"));
  const legacyJs = legacyBackup.data.javascript;
  assert.equal(legacyJs.version, ATLAS_JS_STATE_VERSION_V1);
  assert.deepEqual(Object.keys(legacyJs).sort(), ["assistanceEvents", "attempts", "drafts", "preferences", "revisions", "schema", "version"]);
  assert.deepEqual(Object.keys(legacyJs.preferences), ["lastActivityId"]);
  const legacySnapshot = structuredClone(legacyJs);

  // Authentic prior-code v1 backup: validate/migrate without mutating the input.
  assert.equal(validateAtlasJsData(legacyJs), true);
  assert.deepEqual(legacyJs, legacySnapshot, "validating historical v1 never mutates it");
  const migrated = migrateAtlasJsData(legacyJs);
  assert.deepEqual(legacyJs, legacySnapshot, "migrating historical v1 never mutates the original");
  assert.equal(migrated.version, ATLAS_JS_STATE_VERSION);
  for (const key of ["drafts", "revisions", "attempts", "assistanceEvents"]) assert.deepEqual(migrated[key], legacySnapshot[key], `additive migration preserves ${key}`);
  assert.deepEqual(migrated.preferences, { lastActivityId: legacySnapshot.preferences.lastActivityId, lastScope: "module2" });
  assert.deepEqual(migrated.module3, createAtlasJsModule3Data());
  assert.equal(validateAtlasJsData(migrated), true);
  const legacyWithActivity = structuredClone(legacyJs);
  legacyWithActivity.preferences = { lastActivityId: "atlas.js-order-engine" };
  const migratedWithActivity = migrateAtlasJsData(legacyWithActivity);
  assert.deepEqual(migratedWithActivity.preferences, { lastActivityId: "atlas.js-order-engine", lastScope: "module2" });
  assert.deepEqual(legacyWithActivity.preferences, { lastActivityId: "atlas.js-order-engine" }, "valid historical preference is preserved without mutation");

  const parsedLegacy = parseAtlasBackup(legacyBackup);
  assert.deepEqual(parsedLegacy.data.javascript, migrated);
  assert.deepEqual(legacyBackup.data.javascript, legacySnapshot, "parseAtlasBackup never mutates the input backup");
  assert.equal(validateAtlasStateStructure(parsedLegacy.data), true);

  const emptyJs = createAtlasJsData();
  const emptySnapshot = structuredClone(emptyJs);
  const preview = previewAtlasJsMerge(emptyJs, legacyJs);
  assert.ok(preview.report.totals.added > 0);
  assert.deepEqual(emptyJs, emptySnapshot, "preview never mutates current data");
  const merged = mergeAtlasJsData(emptyJs, legacyJs);
  assert.equal(merged.data.version, ATLAS_JS_STATE_VERSION);
  assert.deepEqual(merged.data.attempts, legacyJs.attempts);
  assert.deepEqual(merged.data.drafts, legacyJs.drafts);
  assert.deepEqual(merged.data.preferences, { lastActivityId: legacyJs.preferences.lastActivityId, lastScope: "module2" });
  assert.equal(validateAtlasJsData(merged.data), true);
  assert.deepEqual(emptyJs, emptySnapshot, "merge never mutates current data");
  const mergedFromLegacyCurrent = mergeAtlasJsData(legacyJs, createAtlasJsData());
  assert.equal(mergedFromLegacyCurrent.data.version, ATLAS_JS_STATE_VERSION);
  assert.deepEqual(mergedFromLegacyCurrent.data.attempts, legacyJs.attempts);
  assert.deepEqual(legacyJs, legacySnapshot, "merge with historical current never mutates it");

  // v1 containing a Module 3 subsection (empty or populated) is rejected
  // before transformation; the Module 3 attempt must never disappear silently.
  const modernJs = stateWithDomPassing({ hint: true }).javascript;
  const disguisedModern = structuredClone(modernJs);
  disguisedModern.version = 1;
  for (const candidate of [
    disguisedModern,
    { ...structuredClone(legacyJs), module3: structuredClone(modernJs.module3) },
  ]) {
    const before = structuredClone(candidate);
    assert.throws(() => migrateAtlasJsData(candidate), /unexpected fields|unexpected/i);
    assert.throws(() => validateAtlasJsData(candidate), /unexpected fields|unexpected/i);
    assert.deepEqual(candidate, before, "rejected v1 migration leaves the input untouched");
    const backup = structuredClone(legacyBackup);
    backup.data.javascript = structuredClone(candidate);
    const backupBefore = structuredClone(backup);
    assert.throws(() => parseAtlasBackup(backup), /unexpected fields|unexpected/i);
    assert.deepEqual(backup, backupBefore, "rejected v1 backup leaves the file/data untouched");
    assert.throws(() => previewAtlasJsMerge(createAtlasJsData(), candidate), /unexpected fields|unexpected/i);
    assert.throws(() => mergeAtlasJsData(createAtlasJsData(), candidate), /unexpected fields|unexpected/i);
  }

  // Invalid, missing or unexpected historical preferences are rejected before migration.
  const invalidPreferences = [
    ["numeric", { lastActivityId: 42 }],
    ["missing lastActivityId", {}],
    ["extra key", { lastActivityId: null, unexpected: true }],
    ["v2 lastScope in v1", { lastActivityId: "atlas.js-order-engine", lastScope: "module2" }],
    ["Module 3 activity id", { lastActivityId: DOM_ITEM_ID }],
    ["non-object", ["atlas.js-order-engine"]],
  ];
  for (const [label, preferences] of invalidPreferences) {
    const candidate = structuredClone(legacyJs);
    candidate.preferences = preferences;
    const before = structuredClone(candidate);
    assert.throws(() => migrateAtlasJsData(candidate), /preferences|lastActivityId|invalid sections/i, label);
    assert.throws(() => validateAtlasJsData(candidate), /preferences|lastActivityId|invalid sections/i, label);
    assert.deepEqual(candidate, before, `${label}: input unchanged after refusal`);
    const backup = structuredClone(legacyBackup);
    backup.data.javascript = structuredClone(candidate);
    const backupBefore = structuredClone(backup);
    assert.throws(() => parseAtlasBackup(backup), /preferences|lastActivityId|invalid sections/i, label);
    assert.deepEqual(backup, backupBefore, `${label}: backup unchanged after refusal`);
    assert.throws(() => previewAtlasJsMerge(createAtlasJsData(), candidate), /preferences|lastActivityId|invalid sections/i, label);
    assert.throws(() => mergeAtlasJsData(createAtlasJsData(), candidate), /preferences|lastActivityId|invalid sections/i, label);
  }
  const missingPreferences = structuredClone(legacyJs);
  delete missingPreferences.preferences;
  const missingBefore = structuredClone(missingPreferences);
  assert.throws(() => migrateAtlasJsData(missingPreferences), /preferences|invalid sections/i);
  assert.throws(() => validateAtlasJsData(missingPreferences), /preferences|invalid sections/i);
  assert.deepEqual(missingPreferences, missingBefore, "absent preferences leave the input untouched");
  const missingPrefBackup = structuredClone(legacyBackup);
  missingPrefBackup.data.javascript = structuredClone(missingPreferences);
  const missingPrefBefore = structuredClone(missingPrefBackup);
  assert.throws(() => parseAtlasBackup(missingPrefBackup), /preferences|invalid sections/i);
  assert.deepEqual(missingPrefBackup, missingPrefBefore);

  // Future versions are refused intact, never guessed or transformed.
  const futureJs = structuredClone(legacyJs);
  futureJs.version = 3;
  const futureSnapshot = structuredClone(futureJs);
  assert.throws(() => migrateAtlasJsData(futureJs), (error) => error.name === "AtlasNewerVersionError");
  assert.throws(() => validateAtlasJsData(futureJs), /newer version|unsupported version/i);
  assert.deepEqual(futureJs, futureSnapshot, "future version input is left untouched");
  const futureBackup = structuredClone(legacyBackup);
  futureBackup.data.javascript = structuredClone(futureJs);
  const futureBackupSnapshot = structuredClone(futureBackup);
  assert.throws(() => parseAtlasBackup(futureBackup), /newer version|unsupported version/i);
  assert.deepEqual(futureBackup, futureBackupSnapshot);
  const futureModule = structuredClone(modernJs);
  futureModule.module3.version = 2;
  const futureModuleSnapshot = structuredClone(futureModule);
  assert.throws(() => validateAtlasJsData(futureModule), /Module 3 state: unsupported version/i);
  const futureModuleBackup = { format: ATLAS_BACKUP_FORMAT, version: ATLAS_BACKUP_VERSION, exportedAt: T2, data: { ...createAtlasState(), javascript: futureModule } };
  const futureModuleBackupSnapshot = structuredClone(futureModuleBackup);
  assert.throws(() => parseAtlasBackup(futureModuleBackup), /Module 3 state: unsupported version/i);
  assert.deepEqual(futureModule, futureModuleSnapshot);
  assert.deepEqual(futureModuleBackup, futureModuleBackupSnapshot);

  // Native restore, double import and preservation of both modules.
  const modern = stateWithDomPassing({ hint: true });
  const modernModule3 = structuredClone(modern.javascript.module3);
  const mixed = mergeAtlasBackup(modern, legacyBackup);
  assert.deepEqual(mixed.state.javascript.module3, modernModule3, "historical v1 import preserves modern Module 3 data exactly");
  assert.equal(mixed.state.javascript.attempts.length, legacyJs.attempts.length);
  assert.equal(validateAtlasStateStructure(mixed.state), true);
  const mixedSnapshot = structuredClone(mixed.state);
  const again = mergeAtlasBackup(mixed.state, legacyBackup);
  assert.equal(again.report.totals.added, 0, "double import of historical v1 backup is idempotent");
  assert.deepEqual(again.state, mixedSnapshot);
  const mixedBackup = exportAtlasBackup(mixed.state, T2);
  assert.deepEqual(parseAtlasBackup(mixedBackup).data, mixed.state, "mixed v2 backup round-trips Module 2 and Module 3 data");
});
