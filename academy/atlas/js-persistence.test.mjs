// ATLAS JS PERSISTENCE 01 — permanent Node tests for the versioned JavaScript
// Module 2 storage contract, v1 -> v2 migration, native/global backup
// compatibility, retention without orphan references, durable assistance and
// absence of JavaScript passport credit.
import test from "node:test";
import assert from "node:assert/strict";

import { ATLAS_LIMITS } from "./limits.mjs";
import {
  ATLAS_STATE_SCHEMA,
  ATLAS_STATE_VERSION,
  ATLAS_BACKUP_FORMAT,
  ATLAS_BACKUP_VERSION,
  createAtlasState,
  createAtlasAttempt,
  createAtlasHelpEvent,
  validateAtlasState,
  validateAtlasStateStructure,
  exportAtlasBackup,
  parseAtlasBackup,
  previewAtlasMerge,
  mergeAtlasBackup,
  migrateAtlasStateDocument,
  creditedSkills,
  atlasEvidence,
  getReferential,
} from "./contract.mjs";
import {
  ATLAS_JS_STATE_SCHEMA,
  ATLAS_JS_STATE_VERSION,
  ATLAS_JS_STORAGE_CONTRACT,
  createAtlasJsData,
  validateAtlasJsData,
  applyAtlasJsDraft,
  applyAtlasJsCheck,
  appendAtlasJsAssistanceEvent,
  createStoredAtlasJsAssistanceEvent,
  createAtlasJsAttemptFromSummary,
  setAtlasJsPreference,
  atlasJsRecordIds,
} from "./js-storage.mjs";
import {
  ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS,
  getAtlasJsCurriculumItem,
} from "./js-curriculum-content.mjs";
import { evaluateAtlasJsCurriculumScenario, summarizeAtlasJsCurriculumEvaluation, getAtlasJsCurriculumPlan } from "./js-curriculum.mjs";

const T0 = "2026-12-20T10:00:00.000Z";
const T1 = "2026-12-20T10:00:01.000Z";
const T2 = "2026-12-20T10:00:02.000Z";
const addSeconds = (iso, seconds) => new Date(Date.parse(iso) + seconds * 1000).toISOString();
const ITEM_ID = "atlas.js-variables-types";
const ITEM = getAtlasJsCurriculumItem(ITEM_ID);

function evaluationEnvelope(overrides = {}) {
  return {
    v: 1, type: "result", id: "js-eval-1", kind: "evaluation", status: "ok",
    validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
    observation: { type: "number", value: 0 },
    domReadings: [], console: [], snapshotHtml: null, elements: null, error: null,
    timings: { executeMs: 1, totalMs: 2 },
    ...overrides,
  };
}
function expectedResponse(scenario) {
  return { type: "result", result: evaluationEnvelope({ observation: { type: scenario.expectedType, value: scenario.expectedValue } }) };
}
function passingSummary(itemId = ITEM_ID, meta = {}) {
  const item = getAtlasJsCurriculumItem(itemId);
  const plan = getAtlasJsCurriculumPlan(itemId);
  const results = plan.scenarios.map((scenario) => evaluateAtlasJsCurriculumScenario(item, scenario, expectedResponse(scenario)));
  return summarizeAtlasJsCurriculumEvaluation(item, results, {
    expectedScenarios: plan.scenarios,
    seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount,
    hintsUsed: 0,
    ...meta,
  });
}

function storedEvent(id, kind, hintIndex, at, item) {
  return createStoredAtlasJsAssistanceEvent({
    id,
    itemId: item.id,
    kind,
    hintIndex,
    at,
    sequence: 0,
  });
}

function htmlAttempt() {
  const ref = getReferential("atlas.html-document", 1);
  const checks = ref.checks.map((id) => ({ id, ok: true }));
  return createAtlasAttempt({
    id: "atlas-attempt-html-1",
    activityId: "atlas.html-document",
    version: 1,
    passed: true,
    checks,
    helpEventIds: [],
    at: T1,
  });
}

function makeJsCheckAttempt({ id, codeRevisionId, at, assistanceEventIds = [], summary = passingSummary() }) {
  return createAtlasJsAttemptFromSummary(summary, { id, at, codeRevisionId, assistanceEventIds });
}

test("JSPERSIST contract: versioned JavaScript section, drafts, revisions, checks, assistance and preferences validate strictly", () => {
  assert.equal(ATLAS_JS_STATE_SCHEMA, "skilltrail.atlas.javascript");
  assert.equal(ATLAS_JS_STATE_VERSION, 1);
  assert.equal(ATLAS_JS_STORAGE_CONTRACT, "atlas-js-persistence@1");
  const data = createAtlasJsData();
  assert.deepEqual(data, {
    schema: "skilltrail.atlas.javascript",
    version: 1,
    drafts: {},
    revisions: {},
    attempts: [],
    assistanceEvents: [],
    preferences: { lastActivityId: null },
  });
  assert.equal(validateAtlasJsData(data), true);

  const draftResult = applyAtlasJsDraft(data, { activityId: ITEM_ID, code: "const a = 1;", kind: "start", at: T0, id: "js-rev-1" });
  assert.equal(draftResult.revision.id, "js-rev-1");
  assert.deepEqual(data.drafts[ITEM_ID], { code: "const a = 1;", updatedAt: T0 });
  const autosave1 = applyAtlasJsDraft(data, { activityId: ITEM_ID, code: "const a = 2;", kind: "autosave", at: addSeconds(T0, 5), id: "js-rev-2" });
  assert.equal(autosave1.revision.id, "js-rev-2");
  const autosave2 = applyAtlasJsDraft(data, { activityId: ITEM_ID, code: "const a = 3;", kind: "autosave", at: addSeconds(T0, 10), id: "js-rev-3" });
  assert.equal(autosave2.revision.id, "js-rev-2", "recent autosaves coalesce into one revision");
  assert.equal(data.revisions[ITEM_ID].length, 2);
  assert.equal(data.revisions[ITEM_ID][1].code, "const a = 3;");
  assert.equal(validateAtlasJsData(data), true);

  // Stored assistance events keep the atlas-js-curriculum-assistance@1 schema
  // and distinguish hint and solution records.
  const hintEvent = storedEvent("js-help-hint-1", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0, ITEM);
  const solutionEvent = storedEvent("js-help-solution-1", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, T0, ITEM);
  assert.ok(Object.isFrozen(hintEvent));
  assert.equal(hintEvent.schema, "atlas-js-curriculum-assistance@1");
  assert.equal(hintEvent.kind, "hint-opened");
  assert.equal(hintEvent.hintIndex, 1);
  assert.equal(hintEvent.durable, true);
  assert.equal(hintEvent.persisted, true);
  assert.equal(solutionEvent.kind, "solution-consulted");
  assert.equal(solutionEvent.hintIndex, null);
  assert.equal(validateAtlasJsData({ ...data, assistanceEvents: [hintEvent, solutionEvent] }), true);
  assert.throws(() => storedEvent("x", "bad-kind", null, T0, ITEM), /known kind/);
  assert.throws(() => storedEvent("x", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 0, T0, ITEM), /valid hint index/);
  assert.throws(() => storedEvent("x", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, "bad-date", ITEM), /real date/);
  assert.throws(() => createStoredAtlasJsAssistanceEvent({ id: "x", itemId: "missing", kind: ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, at: T0, sequence: 0 }), /known Module 2 item/);

  const withEvents = createAtlasJsData();
  withEvents.assistanceEvents.push(hintEvent, solutionEvent);
  const summary = passingSummary(ITEM_ID, { hintsUsed: 1, solutionConsulted: true, solutionConsultations: 1 });
  assert.equal(summary.status, "passed");
  assert.equal(summary.outcome, "with-help");
  const attempt = makeJsCheckAttempt({
    id: "js-attempt-1",
    codeRevisionId: "js-check-1",
    at: T1,
    assistanceEventIds: [hintEvent.id, solutionEvent.id],
    summary,
  });
  const checkResult = applyAtlasJsCheck(withEvents, { activityId: ITEM_ID, code: "function productPriceLabel() { return ''; }", attempt, at: T1 });
  assert.equal(checkResult.attempt.id, "js-attempt-1");
  assert.equal(checkResult.revision.kind, "check");
  assert.equal(validateAtlasJsData(withEvents), true);
  assert.equal(withEvents.attempts.length, 1);
  assert.equal(withEvents.attempts[0].assistance, "with-help");
  assert.equal(withEvents.attempts[0].hintsUsed, 1);
  assert.equal(withEvents.attempts[0].solutionConsultations, 1);
  assert.deepEqual(withEvents.attempts[0].assistanceEventIds, ["js-help-hint-1", "js-help-solution-1"]);
  assert.equal(withEvents.attempts[0].gates["sync-subset"], "passed");
  assert.equal(withEvents.attempts[0].checks.length, 2 + ITEM.tests.length);
  assert.equal(withEvents.attempts[0].results.length, withEvents.attempts[0].total);
  assert.equal(withEvents.attempts[0].status, "passed");
  assert.equal(withEvents.attempts[0].outcome, "with-help");

  // Later assistance never rewrites the stored attempt; a new attempt includes
  // all previous events plus the new one.
  const laterSolution = storedEvent("js-help-solution-2", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, T2, ITEM);
  appendAtlasJsAssistanceEvent(withEvents, laterSolution);
  assert.equal(withEvents.attempts[0].solutionConsultations, 1);
  assert.equal(validateAtlasJsData(withEvents), true);
  const summary2 = passingSummary(ITEM_ID, { hintsUsed: 1, solutionConsulted: true, solutionConsultations: 2 });
  const attempt2 = makeJsCheckAttempt({
    id: "js-attempt-2",
    codeRevisionId: "js-check-2",
    at: addSeconds(T2, 2),
    assistanceEventIds: [hintEvent.id, solutionEvent.id, laterSolution.id],
    summary: summary2,
  });
  applyAtlasJsCheck(withEvents, { activityId: ITEM_ID, code: "code2", attempt: attempt2, at: addSeconds(T2, 2) });
  assert.equal(withEvents.attempts.length, 2);
  assert.equal(withEvents.attempts[0].solutionConsultations, 1, "old attempt keeps its assistance snapshot");
  assert.equal(withEvents.attempts[1].solutionConsultations, 2);
  assert.equal(validateAtlasJsData(withEvents), true);

  setAtlasJsPreference(withEvents, { lastActivityId: ITEM_ID });
  assert.equal(withEvents.preferences.lastActivityId, ITEM_ID);
  assert.equal(validateAtlasJsData(withEvents), true);
  assert.throws(() => setAtlasJsPreference(withEvents, { lastActivityId: "atlas.missing" }), /unknown activity/);

  // Corruption and unsupported versions are refused.
  const corruptions = [
    (d) => { d.schema = "other"; },
    (d) => { d.version = 2; },
    (d) => { d.extra = true; },
    (d) => { d.drafts[ITEM_ID] = { code: "x".repeat(ATLAS_LIMITS.jsCodeChars + 1), updatedAt: T0 }; },
    (d) => { d.drafts[ITEM_ID] = { code: 12, updatedAt: T0 }; },
    (d) => { d.drafts[ITEM_ID] = { code: "x", updatedAt: "bad-date" }; },
    (d) => { d.revisions[ITEM_ID][0].kind = "weird"; },
    (d) => { d.revisions[ITEM_ID].unshift({ id: "js-check-0", at: T2, kind: "check", code: "later inserted first" }); },
    (d) => { d.revisions[ITEM_ID][0].id = "js-help-hint-1"; },
    (d) => { d.preferences.lastActivityId = "atlas.js-missing"; },
    (d) => { d.preferences.other = true; },
    (d) => { d.attempts[0].codeRevisionId = "missing-revision"; },
    (d) => { d.attempts[0].hintsUsed = 3; },
    (d) => { d.attempts[0].assistanceEventIds = ["missing-event"]; },
    (d) => { d.attempts[0].status = "passed"; d.attempts[0].outcome = "independent"; },
    (d) => { d.attempts[0].gates["sync-subset"] = "failed"; },
    (d) => { d.attempts[0].results[0].status = "not-evaluated"; d.attempts[0].results[0].observedDisplay = "0"; },
    (d) => { d.assistanceEvents[0].durable = false; },
    (d) => { d.assistanceEvents[0].kind = "bad-kind"; },
    (d) => { d.assistanceEvents[0].hintIndex = 4; },
    (d) => { d.assistanceEvents.push({ ...d.assistanceEvents[0] }); },
  ];
  for (const corrupt of corruptions) {
    const copy = structuredClone(withEvents);
    corrupt(copy);
    assert.throws(() => validateAtlasJsData(copy));
  }
  assert.throws(() => createAtlasJsAttemptFromSummary({ ...summary, integrity: { ok: false } }, { id: "a", at: T1, codeRevisionId: "r", assistanceEventIds: [] }), /integrity\.ok/);
});

test("JSPERSIST migration & backups: v1 state migrates non-destructively, native v1/v2 backups remain compatible, merge is explicit and idempotent", () => {
  assert.equal(ATLAS_STATE_VERSION, 2);
  assert.equal(ATLAS_BACKUP_VERSION, 2);
  const legacy = {
    schema: ATLAS_STATE_SCHEMA,
    version: 1,
    attempts: [htmlAttempt()],
    helpEvents: [createAtlasHelpEvent({ id: "help-1", activityId: "atlas.html-document", version: 1, index: 1, at: T0 })],
    drafts: { "atlas.html-document": { html: "<p>legacy</p>", css: "", updatedAt: T1 } },
    revisions: { "atlas.html-document": [{ id: "rev-legacy", at: T0, kind: "import", html: "<p>legacy</p>", css: "" }] },
  };
  const snapshotLegacy = JSON.stringify(legacy);
  const migrated = migrateAtlasStateDocument(legacy);
  assert.equal(JSON.stringify(legacy), snapshotLegacy, "migration never mutates the source object");
  assert.equal(migrated.version, 2);
  assert.deepEqual(migrated.attempts, legacy.attempts);
  assert.deepEqual(migrated.helpEvents, legacy.helpEvents);
  assert.deepEqual(migrated.drafts, legacy.drafts);
  assert.deepEqual(migrated.revisions, legacy.revisions);
  assert.deepEqual(migrated.javascript, createAtlasJsData());
  assert.equal(validateAtlasState(migrated), true);
  assert.throws(() => migrateAtlasStateDocument({ ...legacy, version: 3 }), /newer version|unsupported version/i);

  const legacyBackup = { format: ATLAS_BACKUP_FORMAT, version: 1, exportedAt: T1, data: legacy };
  const parsedLegacy = parseAtlasBackup(legacyBackup);
  assert.equal(parsedLegacy.version, 1);
  assert.equal(parsedLegacy.data.version, 2);
  assert.equal(parsedLegacy.data.drafts["atlas.html-document"].html, "<p>legacy</p>");
  assert.deepEqual(parsedLegacy.data.javascript, createAtlasJsData());

  // Current v2 state including JavaScript data.
  const current = createAtlasState();
  const event = storedEvent("js-help-1", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0, ITEM);
  appendAtlasJsAssistanceEvent(current.javascript, event);
  const attempt = makeJsCheckAttempt({
    id: "js-attempt-1",
    codeRevisionId: "js-check-1",
    at: T1,
    assistanceEventIds: [event.id],
    summary: passingSummary(ITEM_ID, { hintsUsed: 1 }),
  });
  applyAtlasJsCheck(current.javascript, { activityId: ITEM_ID, code: "js code", attempt, at: T1 });
  current.drafts["atlas.html-document"] = { html: "<p>html</p>", css: "", updatedAt: T1 };
  const backup = exportAtlasBackup(current, T2);
  assert.equal(backup.version, 2);
  assert.equal(backup.data.javascript.attempts.length, 1);
  assert.deepEqual(parseAtlasBackup(backup), backup);
  assert.throws(() => parseAtlasBackup({ ...backup, version: 3 }), /version/i);

  const empty = createAtlasState();
  const preview = previewAtlasMerge(empty, backup);
  assert.equal(preview.javascript.attempts.added, 1);
  assert.equal(preview.javascript.revisions.added, 1);
  assert.equal(preview.javascript.assistanceEvents.added, 1);
  assert.equal(preview.javascript.drafts.added, 1);
  assert.equal(preview.totals.added, 5);
  const merged = mergeAtlasBackup(empty, backup);
  assert.deepEqual(merged.state.javascript, current.javascript);
  assert.equal(validateAtlasStateStructure(merged.state), true);
  const second = mergeAtlasBackup(merged.state, backup);
  assert.equal(second.report.totals.added, 0);
  assert.equal(second.report.totals.duplicates, 5);
  assert.deepEqual(second.state, merged.state, "double import is idempotent");
  assert.deepEqual(creditedSkills(merged.state), {}, "JavaScript attempts never credit skills");
  const evidence = atlasEvidence(merged.state);
  assert.equal(evidence.attempts.length, 0, "JavaScript attempts stay outside the durable passport projection");
  assert.equal(evidence.totals.attempts, 0);

  // Historical v1 native backup merges on top of a state that already has JS
  // data without dropping or overwriting the JavaScript records.
  const legacyMerged = mergeAtlasBackup(current, legacyBackup);
  assert.equal(legacyMerged.state.drafts["atlas.html-document"].html, "<p>html</p>", "current HTML conflict kept");
  assert.deepEqual(legacyMerged.state.javascript, current.javascript, "existing JavaScript records preserved by old backup import");
  assert.equal(legacyMerged.report.javascript.totals.added, 0);

  // Explicit conflicts retain current JavaScript records; new records still merge.
  const changed = structuredClone(current);
  changed.javascript.drafts[ITEM_ID].code = "current code";
  changed.javascript.attempts[0].skills[0].status = "not-demonstrated";
  const incoming = exportAtlasBackup(structuredClone(current), T2);
  // Restore incoming to the original backup values if the draft was changed above.
  const reference = mergeAtlasBackup(empty, backup);
  assert.deepEqual(reference.state.javascript, current.javascript);
  const conflictPreview = previewAtlasMerge(changed, backup);
  assert.equal(conflictPreview.javascript.drafts.conflicts, 1);
  assert.equal(conflictPreview.javascript.attempts.conflicts, 1);
  assert.ok(conflictPreview.javascript.conflicts.some((c) => c.kind === "js-draft"));
  assert.ok(conflictPreview.javascript.conflicts.some((c) => c.kind === "js-attempt"));
  const conflictMerged = mergeAtlasBackup(changed, backup);
  assert.equal(conflictMerged.state.javascript.drafts[ITEM_ID].code, "current code");
  assert.equal(conflictMerged.state.javascript.attempts[0].skills[0].status, "not-demonstrated");

  // Retention: merging more than the per-item revision cap keeps the newest
  // revisions and never leaves an attempt pointing at a pruned revision.
  const many = createAtlasState();
  for (let i = 0; i < ATLAS_LIMITS.jsRevisionsPerWork; i++) {
    const at = addSeconds(T0, i);
    const summary = passingSummary();
    const a = makeJsCheckAttempt({ id: `base-attempt-${i}`, codeRevisionId: `base-rev-${i}`, at });
    applyAtlasJsCheck(many.javascript, { activityId: ITEM_ID, code: `code-${i}`, attempt: a, at });
  }
  const extra = createAtlasState();
  for (let i = 0; i < 3; i++) {
    const at = addSeconds(T0, 100 + i);
    const a = makeJsCheckAttempt({ id: `extra-attempt-${i}`, codeRevisionId: `extra-rev-${i}`, at });
    applyAtlasJsCheck(extra.javascript, { activityId: ITEM_ID, code: `extra-${i}`, attempt: a, at });
  }
  const capped = mergeAtlasBackup(many, exportAtlasBackup(extra, T2));
  const keptRevisions = capped.state.javascript.revisions[ITEM_ID];
  const keptIds = new Set(keptRevisions.map((r) => r.id));
  assert.equal(keptRevisions.length, ATLAS_LIMITS.jsRevisionsPerWork);
  assert.ok(keptIds.has("extra-rev-2"));
  assert.ok(!keptIds.has("base-rev-0") && !keptIds.has("base-rev-1") && !keptIds.has("base-rev-2"));
  for (const stored of capped.state.javascript.attempts) assert.ok(keptIds.has(stored.codeRevisionId), "no orphan attempt reference after cap");
  assert.equal(capped.state.javascript.attempts.some((a) => a.id === "base-attempt-0"), false);
  assert.equal(validateAtlasState(capped.state), true);
  const cappedAgain = mergeAtlasBackup(capped.state, exportAtlasBackup(extra, T2));
  assert.equal(cappedAgain.report.totals.added, 0);
  assert.deepEqual(cappedAgain.state, capped.state);
});

test("JSPERSIST retention: 40-revision cap retires oldest checks and their attempts together without orphan references", () => {
  const data = createAtlasJsData();
  let previousAt = T0;
  for (let i = 0; i < ATLAS_LIMITS.jsRevisionsPerWork + 4; i++) {
    const at = addSeconds(T0, i);
    const attempt = makeJsCheckAttempt({ id: `attempt-${i}`, codeRevisionId: `check-${i}`, at });
    const result = applyAtlasJsCheck(data, { activityId: ITEM_ID, code: `code-${i}`, attempt, at });
    if (i < ATLAS_LIMITS.jsRevisionsPerWork) assert.equal(result.droppedAttempts.length, 0);
    previousAt = at;
    assert.equal(validateAtlasJsData(data), true);
  }
  assert.ok(previousAt > T0);
  const revisions = data.revisions[ITEM_ID];
  assert.equal(revisions.length, ATLAS_LIMITS.jsRevisionsPerWork);
  assert.equal(data.attempts.length, ATLAS_LIMITS.jsRevisionsPerWork);
  const ids = new Set(revisions.map((r) => r.id));
  assert.equal(ids.has("check-0"), false);
  assert.equal(ids.has("check-3"), false);
  assert.equal(ids.has("check-4"), true);
  assert.equal(ids.has(`check-${ATLAS_LIMITS.jsRevisionsPerWork + 3}`), true);
  for (const attempt of data.attempts) assert.ok(ids.has(attempt.codeRevisionId), "no orphan codeRevisionId at the cap");
  assert.equal(data.attempts.some((a) => a.id === "attempt-0"), false);
  assert.equal(new Set(atlasJsRecordIds(data)).size, atlasJsRecordIds(data).length);

  // Orphan references cannot be introduced through validation either.
  const orphan = structuredClone(data);
  orphan.revisions[ITEM_ID].shift();
  assert.throws(() => validateAtlasJsData(orphan), /missing code revision/);
  const badAssistance = structuredClone(data);
  badAssistance.attempts[0].assistanceEventIds = ["missing"];
  assert.throws(() => validateAtlasJsData(badAssistance), /missing assistance event/);
});

test("JSPERSIST native merge: a conflicted referenced revision never lets an incoming attempt merge and duplicate ids are reported explicitly", () => {
  const base = createAtlasState();
  const event = storedEvent("js-help-1", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0, ITEM);
  appendAtlasJsAssistanceEvent(base.javascript, event);
  const attempt = makeJsCheckAttempt({ id: "js-attempt-1", codeRevisionId: "js-check-1", at: T1, assistanceEventIds: [event.id], summary: passingSummary(ITEM_ID, { hintsUsed: 1 }) });
  applyAtlasJsCheck(base.javascript, { activityId: ITEM_ID, code: "incoming code", attempt, at: T1 });
  const incoming = exportAtlasBackup(base, T2);

  const current = structuredClone(base);
  current.javascript.attempts = [];
  current.javascript.revisions[ITEM_ID][0].code = "current check code differs";
  const preview = previewAtlasMerge(current, incoming);
  assert.equal(preview.javascript.revisions.conflicts, 1);
  assert.equal(preview.javascript.attempts.added, 0);
  assert.ok(preview.javascript.conflicts.some((c) => c.kind === "js-attempt referenced revision differs"));
  const merged = mergeAtlasBackup(current, incoming);
  assert.equal(merged.state.javascript.revisions[ITEM_ID][0].code, "current check code differs");
  assert.equal(merged.state.javascript.attempts.length, 0, "incoming attempt referencing a conflicted revision is not merged");
  assert.equal(validateAtlasState(merged.state), true);

  // Assistance events referencing conflicts prevent merging the dependent attempt.
  const current2 = structuredClone(base);
  current2.javascript.attempts = [];
  current2.javascript.assistanceEvents[0].sequence = 99;
  const preview2 = previewAtlasMerge(current2, incoming);
  assert.equal(preview2.javascript.assistanceEvents.conflicts, 1);
  assert.equal(preview2.javascript.attempts.added, 0);
  assert.ok(preview2.javascript.conflicts.some((c) => c.kind === "js-attempt referenced assistance event differs"));
  const merged2 = mergeAtlasBackup(current2, incoming);
  assert.equal(merged2.state.javascript.assistanceEvents[0].sequence, 99);
  assert.equal(merged2.state.javascript.attempts.length, 0, "incoming dependent attempt is not merged");
  assert.equal(validateAtlasState(merged2.state), true);

  // At prototype level state validation refuses missing javascript section and
  // cross-section duplicate IDs.
  assert.throws(() => validateAtlasStateStructure({ ...createAtlasState(), javascript: undefined }), /javascript persistence/i);
  const duplicate = createAtlasState();
  duplicate.attempts.push(htmlAttempt());
  duplicate.javascript.assistanceEvents.push(storedEvent("atlas-attempt-html-1", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, T0, ITEM));
  assert.throws(() => validateAtlasStateStructure(duplicate), /duplicate record id/);
});
