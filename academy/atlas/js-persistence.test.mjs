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
  mergeAtlasJsData,
} from "./js-storage.mjs";
import {
  ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS,
  ATLAS_JS_CURRICULUM_CONTRACT,
  ATLAS_JS_MODULE2_VERSION,
  ATLAS_JS_MODULE2_SUPERSEDED_VERSION,
  ATLAS_JS_CURRICULUM_POLICY,
  ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY,
  ATLAS_JS_MODULE2_SUPERSEDED_VERSION_V1,
  ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY_V1,
  getAtlasJsCurriculumItem,
  getAtlasJsCurriculumReferential,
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
  assert.equal(ATLAS_JS_STATE_VERSION, 2);
  assert.equal(ATLAS_JS_STORAGE_CONTRACT, "atlas-js-persistence@2");
  const data = createAtlasJsData();
  assert.deepEqual(data, {
    schema: "skilltrail.atlas.javascript",
    version: 2,
    drafts: {},
    revisions: {},
    attempts: [],
    assistanceEvents: [],
    preferences: { lastActivityId: null, lastScope: "module2" },
    module3: {
      schema: "skilltrail.atlas.javascript.module3",
      version: 1,
      drafts: {},
      revisions: {},
      attempts: [],
      assistanceEvents: [],
      preferences: { lastActivityId: null },
    },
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
    (d) => { d.version = 3; },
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
  assert.deepEqual(creditedSkills(merged.state), { "web.js-variables-types.apply": { independent: false, withHelp: true, attempts: 1 } }, "confirmed durable @3 JavaScript attempts credit their demonstrated skill with the real assistance level");
  const evidence = atlasEvidence(merged.state);
  assert.equal(evidence.attempts.length, 1, "confirmed durable @3 JavaScript attempts are projected into the passport");
  assert.equal(evidence.totals.attempts, 1);
  assert.equal(evidence.skills["web.js-variables-types.apply"].status, "with-help");

  // Historical v1 native backup merges on top of a state that already has JS
  // data without dropping or overwriting the JavaScript records.
  const legacyMerged = mergeAtlasBackup(current, legacyBackup);
  assert.equal(legacyMerged.state.drafts["atlas.html-document"].html, "<p>html</p>", "current HTML conflict kept");
  assert.deepEqual(legacyMerged.state.javascript, current.javascript, "existing JavaScript records preserved by old backup import");
  assert.equal(legacyMerged.report.javascript.totals.added, 0);

  // Explicit conflicts retain current JavaScript records; new records still merge.
  const changed = structuredClone(current);
  changed.javascript.drafts[ITEM_ID].code = "current code";
  // Keep the changed attempt valid: only its date differs from the incoming one.
  changed.javascript.attempts[0].at = T2;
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
  assert.equal(conflictMerged.state.javascript.attempts[0].at, T2);

  // Retention (JSP-003): ordinary draft revisions keep the 40-draft cap while
  // an evidence check revision and its attempt are never dropped by a merge.
  const many = createAtlasState();
  const baseAttempt = makeJsCheckAttempt({ id: "base-attempt-0", codeRevisionId: "base-check-0", at: T1 });
  applyAtlasJsCheck(many.javascript, { activityId: ITEM_ID, code: "base check", attempt: baseAttempt, at: T1 });
  for (let i = 1; i <= ATLAS_LIMITS.jsRevisionsPerWork; i++) {
    applyAtlasJsDraft(many.javascript, { activityId: ITEM_ID, code: `base draft ${i}`, kind: "manual", at: addSeconds(T1, i * 200), id: `base-draft-${i}` });
  }
  const extra = createAtlasState();
  for (let i = 1; i <= 5; i++) {
    applyAtlasJsDraft(extra.javascript, { activityId: ITEM_ID, code: `extra draft ${i}`, kind: "manual", at: addSeconds(T1, 10000 + i * 200), id: `extra-draft-${i}` });
  }
  const capped = mergeAtlasBackup(many, exportAtlasBackup(extra, T2));
  const mergedJs = capped.state.javascript;
  const keptRevisions = mergedJs.revisions[ITEM_ID];
  const keptIds = new Set(keptRevisions.map((r) => r.id));
  assert.ok(keptIds.has("base-check-0"), "evaluated-attempt evidence revision survives the merge");
  assert.ok(mergedJs.attempts.some((a) => a.id === "base-attempt-0"), "evaluated attempt survives the merge");
  assert.equal(keptRevisions.filter((r) => r.id !== "base-check-0").length, ATLAS_LIMITS.jsRevisionsPerWork);
  assert.ok(!keptIds.has("base-draft-1") && keptIds.has("extra-draft-5"));
  assert.equal(capped.report.dropped, 5, "only old ordinary drafts are retired by the draft cap");
  for (const stored of mergedJs.attempts) assert.ok(keptIds.has(stored.codeRevisionId), "no orphan attempt reference");
  assert.equal(validateAtlasState(capped.state), true);
  const cappedAgain = mergeAtlasBackup(capped.state, exportAtlasBackup(extra, T2));
  assert.equal(cappedAgain.report.totals.added, 0);
  assert.deepEqual(cappedAgain.state, capped.state);
});

test("JSPERSIST retention (JSP-003): evaluated attempts and evidence revisions survive 40 then 100 draft revisions and merges", () => {
  const data = createAtlasJsData();
  const attempt = makeJsCheckAttempt({ id: "attempt-evidence", codeRevisionId: "check-evidence", at: T1 });
  applyAtlasJsCheck(data, { activityId: ITEM_ID, code: "check evidence code", attempt, at: T1 });
  for (let i = 1; i <= 100; i++) {
    const at = addSeconds(T1, i * 200);
    const result = applyAtlasJsDraft(data, { activityId: ITEM_ID, code: `draft-${i}`, kind: "manual", at, id: `draft-${i}` });
    assert.equal(result.droppedAttempts.length, 0);
    if (i === 40) {
      assert.equal(data.attempts.length, 1, "40 draft revisions never remove the confirmed attempt");
      assert.ok(data.revisions[ITEM_ID].some((r) => r.id === "check-evidence"));
      assert.equal(data.revisions[ITEM_ID].filter((r) => r.id !== "check-evidence").length, ATLAS_LIMITS.jsRevisionsPerWork);
    }
    assert.equal(validateAtlasJsData(data), true);
  }
  const revisions = data.revisions[ITEM_ID];
  const ids = new Set(revisions.map((r) => r.id));
  assert.equal(data.attempts.length, 1);
  assert.equal(data.attempts[0].id, "attempt-evidence");
  assert.equal(ids.has("check-evidence"), true);
  assert.equal(revisions.filter((r) => r.id !== "check-evidence").length, ATLAS_LIMITS.jsRevisionsPerWork);
  assert.equal(revisions.length, ATLAS_LIMITS.jsRevisionsPerWork + 1);
  assert.equal(ids.has("draft-60"), false, "oldest ordinary draft retired by the 40-draft cap");
  assert.equal(ids.has("draft-61"), true);
  assert.equal(ids.has("draft-100"), true);
  for (const stored of data.attempts) assert.ok(ids.has(stored.codeRevisionId), "no orphan attempt reference after 100 edits");
  assert.equal(new Set(atlasJsRecordIds(data)).size, atlasJsRecordIds(data).length);

  // Merge preservation: incoming ordinary drafts cannot drop current evidence.
  const incoming = createAtlasJsData();
  for (let i = 1; i <= 100; i++) {
    applyAtlasJsDraft(incoming, { activityId: ITEM_ID, code: `incoming-${i}`, kind: "manual", at: addSeconds(T1, 30000 + i * 200), id: `incoming-${i}` });
  }
  const incomingBefore = structuredClone(incoming);
  const merged = mergeAtlasJsData(data, incoming);
  assert.equal(merged.data.attempts.length, 1);
  assert.equal(merged.data.attempts[0].id, "attempt-evidence");
  assert.ok(merged.data.revisions[ITEM_ID].some((r) => r.id === "check-evidence"));
  assert.equal(merged.data.revisions[ITEM_ID].filter((r) => r.id !== "check-evidence").length, ATLAS_LIMITS.jsRevisionsPerWork);
  assert.equal(validateAtlasJsData(merged.data), true);
  assert.ok(merged.report.dropped > 0);
  const mergedAgain = mergeAtlasJsData(merged.data, incoming);
  assert.equal(mergedAgain.report.totals.added, 0);
  assert.deepEqual(mergedAgain.data, merged.data, "double merge is idempotent");
  assert.deepEqual(incoming, incomingBefore, "incoming source is never mutated");

  // Evidence revision orphan references are refused by validation.
  const orphan = structuredClone(data);
  orphan.revisions[ITEM_ID] = orphan.revisions[ITEM_ID].filter((r) => r.id !== "check-evidence");
  assert.throws(() => validateAtlasJsData(orphan), /missing code revision/);
  const badAssistance = structuredClone(data);
  badAssistance.attempts[0].assistanceEventIds = ["missing"];
  assert.throws(() => validateAtlasJsData(badAssistance), /missing assistance event/);

  // A revision list exceeding the ordinary 40-draft budget without evidence is refused.
  const tooManyOrdinary = structuredClone(data);
  tooManyOrdinary.attempts = [];
  assert.throws(() => validateAtlasJsData(tooManyOrdinary), /too many draft revisions/);

  // Attempts cap gives an explicit archive/export refusal instead of deleting evidence.
  const full = structuredClone(data);
  full.attempts = Array.from({ length: ATLAS_LIMITS.jsAttempts }, (_, i) => ({ id: `placeholder-${i}` }));
  assert.throws(
    () => applyAtlasJsCheck(full, { activityId: ITEM_ID, code: "new", attempt: makeJsCheckAttempt({ id: "new-attempt", codeRevisionId: "new-check", at: addSeconds(T1, 20000) }), at: addSeconds(T1, 20000) }),
    /attempts history limit reached.*export|archive/i,
  );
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

function backupStateWithAttempt(summary = passingSummary(), options = {}) {
  const state = createAtlasState();
  const assistanceEventIds = options.assistanceEventIds ?? [];
  const attempt = createAtlasJsAttemptFromSummary(summary, {
    id: options.id ?? "js-attempt-integrity",
    at: T1,
    codeRevisionId: options.codeRevisionId ?? "js-check-integrity",
    assistanceEventIds,
  });
  applyAtlasJsCheck(state.javascript, { activityId: ITEM_ID, code: "function productPriceLabel() { return 'x'; }", attempt, at: T1 });
  return state;
}

function legacyAttemptFor(itemId) {
  const item = getAtlasJsCurriculumItem(itemId);
  const ref = getAtlasJsCurriculumReferential(item, 1);
  const fixed = ref.fixedScenarioCount;
  const generated = ref.generatedScenarioCount;
  const total = fixed + generated;
  const results = [];
  for (let i = 0; i < total; i++) {
    const checkId = ref.checks[i % ref.checks.length];
    results.push({
      scenarioId: `legacy-scenario-${i + 1}`,
      label: `Legacy scenario ${i + 1}`,
      status: "passed",
      reasonCode: null,
      expectedDisplay: String(i + 1),
      observedDisplay: String(i + 1),
      explanation: "Legacy result — passed.",
      technical: "",
      generated: i >= fixed,
      checkId,
    });
  }
  return {
    id: `js-legacy-attempt-${itemId}`,
    activityId: itemId,
    version: 1,
    evaluationRef: `atlas:${itemId}@1`,
    contract: ATLAS_JS_CURRICULUM_CONTRACT,
    moduleVersion: ATLAS_JS_MODULE2_SUPERSEDED_VERSION_V1,
    policy: ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY_V1,
    at: T1,
    seed: 20261220,
    codeRevisionId: `js-legacy-check-${itemId}`,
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
}

function stateWithLegacyAttempt(itemId) {
  const state = createAtlasState();
  const attempt = legacyAttemptFor(itemId);
  state.javascript.revisions[itemId] = [{ id: attempt.codeRevisionId, at: T1, kind: "check", code: "legacy code" }];
  state.javascript.attempts.push(attempt);
  return state;
}

test("JSP-001 integrity: parseAtlasBackup rejects incoherent attempts (failed check in passed attempt, bogus skill, removed/replaced scenario, wrong display/check/seed)", () => {
  const validBackup = exportAtlasBackup(backupStateWithAttempt(), T2);
  assert.doesNotThrow(() => parseAtlasBackup(validBackup));

  const checkId = ITEM.tests[0].id;
  const cases = [
    ["failed pedagogical check in a passed attempt", /check .* contradicts|frozen referential/i, (state) => {
      state.javascript.attempts[0].checks.find((check) => check.id === checkId).status = "failed";
    }],
    ["bogus demonstrated skill id", /skill .* frozen referential|contradicts/i, (state) => {
      state.javascript.attempts[0].skills[0].id = "web.js-bogus.apply";
    }],
    ["expected generated scenario removed with adjusted counters", /scenario counts|frozen referential|expected scenario/i, (state) => {
      const attempt = state.javascript.attempts[0];
      attempt.results.pop();
      attempt.total -= 1;
      attempt.passedCount -= 1;
      attempt.generatedScenarioCount -= 1;
    }],
    ["fictitious scenario id", /scenarioId .* does not match expected scenario/i, (state) => {
      state.javascript.attempts[0].results[0].scenarioId = "fictitious-scenario-id";
    }],
    ["mutated expectedDisplay", /expectedDisplay does not match/i, (state) => {
      state.javascript.attempts[0].results[0].expectedDisplay = "9999";
    }],
    ["mutated label", /label does not match/i, (state) => {
      state.javascript.attempts[0].results[0].label = "Forged label";
    }],
    ["mutated result checkId", /checkId/i, (state) => {
      const result = state.javascript.attempts[0].results.find((entry) => entry.checkId === ITEM.tests[0].id);
      result.checkId = ITEM.tests[1].id;
    }],
    ["stored seed does not match generated results", /scenarioId .* does not match expected scenario|label does not match|expectedDisplay does not match/i, (state) => {
      state.javascript.attempts[0].seed = 12345;
    }],
    ["passed attempt with a failed result and adjusted status/counters", /check .* contradicts|outcome contradicts|status contradicts/i, (state) => {
      const attempt = state.javascript.attempts[0];
      attempt.results[0].status = "failed";
      attempt.results[0].reasonCode = "value-mismatch";
      attempt.results[0].observedDisplay = "0";
      attempt.results[0].explanation = "Test failed — expected x, obtained 0.";
      attempt.passedCount = attempt.total - 1;
      attempt.failedCount = 1;
      attempt.status = "failed";
      attempt.outcome = "partial";
    }],
  ];
  for (const [label, pattern, mutate] of cases) {
    const state = backupStateWithAttempt();
    mutate(state);
    const backup = { format: ATLAS_BACKUP_FORMAT, version: ATLAS_BACKUP_VERSION, exportedAt: T2, data: state };
    assert.throws(() => parseAtlasBackup(backup), pattern, label);
    assert.throws(() => exportAtlasBackup(state, T2), /ATLAS JavaScript/i, label + " (export validation)");
  }

  // A coherent legitimate failure remains accepted and keeps its partial outcome.
  const plan = getAtlasJsCurriculumPlan(ITEM_ID);
  const results = plan.scenarios.map((scenario) => {
    const response = expectedResponse(scenario);
    if (scenario.id === plan.scenarios[0].id) response.result.observation = { type: scenario.expectedType, value: scenario.expectedType === "boolean" ? !scenario.expectedValue : typeof scenario.expectedValue === "number" ? scenario.expectedValue + 1 : "wrong" };
    return evaluateAtlasJsCurriculumScenario(ITEM, scenario, response);
  });
  const failedSummary = summarizeAtlasJsCurriculumEvaluation(ITEM, results, {
    expectedScenarios: plan.scenarios, seed: plan.seed, fixedScenarioCount: plan.fixedScenarioCount, generatedScenarioCount: plan.generatedScenarioCount, hintsUsed: 0,
  });
  assert.equal(failedSummary.status, "failed");
  assert.equal(failedSummary.outcome, "partial");
  const failedBackup = exportAtlasBackup(backupStateWithAttempt(failedSummary, { id: "js-attempt-failed", codeRevisionId: "js-check-failed" }), T2);
  assert.doesNotThrow(() => parseAtlasBackup(failedBackup));
});

test("JSP-001 historical compatibility: @1 referentials keep their own counts/edition/policy; unknown historical JS references stay structural and never credit", () => {
  for (const itemId of ["atlas.js-variables-types", "atlas.js-conditions", "atlas.js-functions", "atlas.js-order-engine"]) {
    const state = stateWithLegacyAttempt(itemId);
    assert.equal(validateAtlasJsData(state.javascript), true);
    assert.doesNotThrow(() => parseAtlasBackup(exportAtlasBackup(state, T2)));
    const attempt = state.javascript.attempts[0];
    assert.equal(attempt.version, 1);
    assert.equal(attempt.moduleVersion, ATLAS_JS_MODULE2_SUPERSEDED_VERSION_V1);
    assert.equal(attempt.policy, ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY_V1);
  }
  const badEdition = stateWithLegacyAttempt("atlas.js-variables-types");
  badEdition.javascript.attempts[0].moduleVersion = ATLAS_JS_MODULE2_VERSION;
  assert.throws(() => validateAtlasJsData(badEdition.javascript), /edition does not match/i);
  const badPolicy = stateWithLegacyAttempt("atlas.js-variables-types");
  badPolicy.javascript.attempts[0].policy = ATLAS_JS_CURRICULUM_POLICY;
  assert.throws(() => validateAtlasJsData(badPolicy.javascript), /policy does not match/i);
  const badCounts = stateWithLegacyAttempt("atlas.js-conditions");
  badCounts.javascript.attempts[0].fixedScenarioCount = 5;
  badCounts.javascript.attempts[0].total = 8;
  assert.throws(() => validateAtlasJsData(badCounts.javascript), /counts do not match|results|frozen/i);

  const unknown = createAtlasState();
  const unknownAttempt = {
    ...legacyAttemptFor("atlas.js-variables-types"),
    id: "js-attempt-unknown-999",
    activityId: ITEM_ID,
    version: 999,
    evaluationRef: `atlas:${ITEM_ID}@999`,
    moduleVersion: "atlas-js-module2@999",
    policy: "atlas-js-module2-experimental@999",
    codeRevisionId: "js-check-unknown-999",
    total: 1,
    passedCount: 1,
    fixedScenarioCount: 1,
    generatedScenarioCount: 0,
    checks: [
      { id: "sync-subset", kind: "gate", status: "passed" },
      { id: "observations-valid", kind: "gate", status: "passed" },
      { id: "legacy-check", kind: "check", status: "passed" },
    ],
    skills: [{ id: "web.js-legacy.apply", status: "demonstrated" }],
    results: [{
      scenarioId: "legacy-scenario-1",
      label: "Legacy scenario",
      status: "passed",
      reasonCode: null,
      expectedDisplay: "1",
      observedDisplay: "1",
      explanation: "Legacy result — passed.",
      technical: "",
      generated: false,
      checkId: "legacy-check",
    }],
  };
  unknown.javascript.revisions[ITEM_ID] = [{ id: "js-check-unknown-999", at: T1, kind: "check", code: "legacy code" }];
  unknown.javascript.attempts.push(unknownAttempt);
  assert.equal(validateAtlasJsData(unknown.javascript), true);
  assert.doesNotThrow(() => parseAtlasBackup(exportAtlasBackup(unknown, T2)));
  assert.deepEqual(creditedSkills(unknown), {});
  assert.equal(atlasEvidence(unknown).totals.attempts, 1, "unknown historical JavaScript reference stays visible in history without credit");
  assert.equal(atlasEvidence(unknown).unresolved.length, 1);
  assert.deepEqual(atlasEvidence(unknown).experimental, []);
  assert.equal(atlasEvidence(unknown).skills["web.js-legacy.apply"], undefined);

  // Unknown references still verify structurally derived gates/checks/results.
  const brokenUnknown = structuredClone(unknown);
  brokenUnknown.javascript.attempts[0].checks[2].status = "failed";
  assert.throws(() => validateAtlasJsData(brokenUnknown.javascript), /check legacy-check contradicts/i);
});

test("JSP-002 assistance merge: distinct hint indices, real historical event counts, capped solution consultations and with-help qualification", () => {
  const hintEventsFor = (prefix) => [1, 2, 3].map((index) => storedEvent(`js-help-${prefix}-h${index}`, ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, index, T0, ITEM));
  const docA = createAtlasJsData();
  for (const event of hintEventsFor("a")) appendAtlasJsAssistanceEvent(docA, event);
  // Old attempt on docA (its own 3 hint events) remains valid after the merge.
  const oldAttempt = makeJsCheckAttempt({
    id: "js-attempt-old-hints",
    codeRevisionId: "js-check-old-hints",
    at: T1,
    assistanceEventIds: hintEventsFor("a").map((event) => event.id),
    summary: passingSummary(ITEM_ID, { hintsUsed: 3 }),
  });
  applyAtlasJsCheck(docA, { activityId: ITEM_ID, code: "old", attempt: oldAttempt, at: T1 });
  const docB = createAtlasJsData();
  for (const event of hintEventsFor("b")) appendAtlasJsAssistanceEvent(docB, event);
  const merged = mergeAtlasJsData(docA, docB);
  assert.equal(merged.data.assistanceEvents.length, 6, "all legitimate hint events are preserved");
  assert.equal(new Set(merged.data.assistanceEvents.map((event) => event.hintIndex)).size, 3);
  assert.equal(validateAtlasJsData(merged.data), true);
  const newAttempt = makeJsCheckAttempt({
    id: "js-attempt-new-hints",
    codeRevisionId: "js-check-new-hints",
    at: T2,
    assistanceEventIds: merged.data.assistanceEvents.map((event) => event.id),
    summary: passingSummary(ITEM_ID, { hintsUsed: 3 }),
  });
  applyAtlasJsCheck(merged.data, { activityId: ITEM_ID, code: "new", attempt: newAttempt, at: T2 });
  assert.equal(validateAtlasJsData(merged.data), true);
  const stored = merged.data.attempts.find((attempt) => attempt.id === "js-attempt-new-hints");
  assert.equal(stored.hintsUsed, 3);
  assert.equal(stored.assistance, "with-help");
  assert.equal(stored.outcome, "with-help");
  assert.equal(stored.assistanceEventIds.length, 6);
  assert.equal(stored.hintsUsed !== stored.assistanceEventIds.length, true);
  // Duplicate events for one hint index: distinct indices = 1, real events = 2.
  const duplicateHints = createAtlasJsData();
  appendAtlasJsAssistanceEvent(duplicateHints, storedEvent("js-help-dup-1", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0, ITEM));
  appendAtlasJsAssistanceEvent(duplicateHints, storedEvent("js-help-dup-2", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, T0, ITEM));
  const dupAttempt = makeJsCheckAttempt({
    id: "js-attempt-dup-hint",
    codeRevisionId: "js-check-dup-hint",
    at: T1,
    assistanceEventIds: ["js-help-dup-1", "js-help-dup-2"],
    summary: passingSummary(ITEM_ID, { hintsUsed: 1 }),
  });
  applyAtlasJsCheck(duplicateHints, { activityId: ITEM_ID, code: "dup", attempt: dupAttempt, at: T1 });
  assert.equal(validateAtlasJsData(duplicateHints), true);
  assert.equal(duplicateHints.attempts[0].hintsUsed, 1);
  const wrongDup = structuredClone(duplicateHints);
  wrongDup.attempts[0].hintsUsed = 2;
  assert.throws(() => validateAtlasJsData(wrongDup), /hintsUsed does not match/i);

  // 100 solution events survive a merge; the summary counter stays capped at 99.
  const solutionsFor = (prefix) => Array.from({ length: 50 }, (_, i) => storedEvent(`js-help-${prefix}-s${i + 1}`, ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, T0, ITEM));
  const solA = createAtlasJsData();
  for (const event of solutionsFor("a")) appendAtlasJsAssistanceEvent(solA, event);
  const solB = createAtlasJsData();
  for (const event of solutionsFor("b")) appendAtlasJsAssistanceEvent(solB, event);
  const mergedSolutions = mergeAtlasJsData(solA, solB);
  assert.equal(mergedSolutions.data.assistanceEvents.length, 100);
  // Summary is recomputed from the 100 events: capped at 99.
  const cappedSummary = passingSummary(ITEM_ID, { solutionConsulted: true, solutionConsultations: 99 });
  const solutionAttemptCapped = createAtlasJsAttemptFromSummary(cappedSummary, {
    id: "js-attempt-100-solutions",
    at: T1,
    codeRevisionId: "js-check-100-solutions",
    assistanceEventIds: mergedSolutions.data.assistanceEvents.map((event) => event.id),
  });
  applyAtlasJsCheck(mergedSolutions.data, { activityId: ITEM_ID, code: "sol", attempt: solutionAttemptCapped, at: T1 });
  assert.equal(validateAtlasJsData(mergedSolutions.data), true);
  const storedSolutions = mergedSolutions.data.attempts[0];
  assert.equal(storedSolutions.solutionConsultations, 99);
  assert.equal(storedSolutions.solutionConsulted, true);
  assert.equal(storedSolutions.assistance, "with-help");
  assert.equal(storedSolutions.outcome, "with-help");
  assert.equal(storedSolutions.assistanceEventIds.length, 100);
  // A legacy summary value below 99 is rejected for 100 referenced events.
  const undercounted = structuredClone(mergedSolutions.data);
  undercounted.attempts[0].solutionConsultations = 50;
  assert.throws(() => validateAtlasJsData(undercounted), /solutionConsultations does not match/i);

  // Double merge remains idempotent and keeps every event.
  const mergedAgain = mergeAtlasJsData(merged.data, docB);
  assert.equal(mergedAgain.report.totals.added, 0);
  assert.deepEqual(mergedAgain.data, merged.data);
});
