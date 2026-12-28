// QA12 EVIDENCE PROVENANCE FINAL FIX 01 - historical assistance provenance.
// Three independent reproductions: clock rollback, merge promotion, merge degradation.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import { exportBundle } from "../backup.mjs";
import { key as FIN_KEY, prefKeys } from "../progress.mjs";
import { openPythonStore, exportBackup } from "../python/store.mjs";
import { buildGlobalBackup, parseGlobalBackup } from "../global-backup.mjs";
import * as C from "./forms-curriculum.mjs";
import * as S from "./forms-storage.mjs";
import {
  createAtlasState, exportAtlasBackup, mergeAtlasBackup, migrateAtlasStateDocument, parseAtlasBackup, previewAtlasMerge, validateAtlasState,
} from "./contract.mjs";

const FINANCE_FIXTURE = JSON.parse(readFileSync(new URL("../tests/fixtures/recovery/finance-state-v3.json", import.meta.url), "utf8"));
const PYTHON_FIXTURE = JSON.parse(readFileSync(new URL("../tests/fixtures/recovery/python-workspace-v2.json", import.meta.url), "utf8"));
function nativeFinance() {
  const raw = { [FIN_KEY]: JSON.stringify(FINANCE_FIXTURE.state), [prefKeys[0]]: FINANCE_FIXTURE.preferences.theme };
  return exportBundle(raw, FINANCE_FIXTURE.state, day(11));
}
function nativePython() {
  const m = new Map();
  const storage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  const store = openPythonStore(storage);
  store.replace(structuredClone(PYTHON_FIXTURE.data));
  return exportBackup(store, day(11));
}

const runner = await createNodeFormsRunner();
const item = C.getFormsItem("atlas.forms-reading");
const seed = 42;
const day = (n) => new Date(Date.UTC(2027, 0, n, 10, 0, 0)).toISOString();
const observations = [];
for (const scenario of C.buildFormsPlan(item, seed)) {
  const answer = await runner.evaluateForm({ code: item.solution, document: scenario.document ?? item.document, actions: scenario.actions, observeIds: scenario.observeIds });
  assert.equal(answer.result.status, "ok");
  observations.push(C.observeFormsResult(scenario, answer.result));
}
const hint = (data, n) => S.saveFormsAssistance(data, { activityId: item.id, kind: "hint", index: 1, at: day(n) });
const move = (data, kind, n) => S.saveFormsDraft(data, { activityId: item.id, code: kind, kind, at: day(n) });
const pass = (data, n) => S.saveFormsAttempt(data, { activityId: item.id, code: item.solution, seed, observations, at: day(n) });
const verdictOf = (data, id) => S.formsVerdict(data, data.attempts.find((a) => a.id === id));
const statusOf = (data) => S.formsEvidence(data).skills["web.forms-read.apply"].status;

function v1HelpedWithHint() {
  const check = { id: "atlas-forms-revision-v1-hint", at: day(10), kind: "check", code: item.solution };
  return {
    schema: "skilltrail.atlas.forms", version: 1, drafts: {},
    revisions: { [item.id]: [check] },
    attempts: [{ id: "atlas-forms-attempt-v1-hint", activityId: item.id, version: 1, evaluationRef: `atlas:${item.id}@1`, seed, at: day(10), codeRevisionId: check.id, observations }],
    assistanceEvents: [{ id: "atlas-forms-help-v1-hint", activityId: item.id, version: 1, at: day(1), kind: "hint", index: 1 }],
    preferences: { lastActivityId: null },
  };
}
const forgedAssistance = () => ({ policy: S.FORMS_HELP_POLICY_REF, level: "independent", eventIds: [], moveId: null, source: "captured" });

test("P1: a restore saved after the attempt with a clock set back never degrades the autonomous proof", () => {
  const data = S.createFormsData();
  hint(data, 1);
  move(data, "start", 2);
  const id = pass(data, 10);
  assert.equal(verdictOf(data, id).outcome, "independent");
  move(data, "restore", 9); // clock went back: addRevision clamps it to day 10, after the attempt
  assert.equal(data.revisions[item.id].at(-1).kind, "restore");
  assert.equal(verdictOf(data, id).outcome, "independent");
  assert.equal(statusOf(data), "independent");
  assert.equal(verdictOf(data, id).needsReevaluation, false);
});

test("P2: merging a start revision from another document never promotes a with-help attempt to independent", () => {
  const a = S.createFormsData();
  hint(a, 1);
  const id = pass(a, 10);
  assert.equal(verdictOf(a, id).outcome, "with-help");
  // Saving a later start in the same document (here with a clock set back and
  // clamped after the attempt) cannot rewrite the historical attempt either.
  const inline = structuredClone(a);
  move(inline, "start", 9);
  assert.equal(verdictOf(inline, id).outcome, "with-help");
  const inlineNext = pass(inline, 11);
  assert.equal(verdictOf(inline, inlineNext).outcome, "independent");
  const b = S.createFormsData();
  move(b, "start", 2);
  const merged = S.mergeFormsData(a, b).data;
  assert.equal(verdictOf(merged, id).outcome, "with-help");
  assert.equal(statusOf(merged), "with-help");
  assert.equal(verdictOf(merged, id).needsReevaluation, false);
  // The merged assistance is known for NEW attempts: a new attempt on day 11 is independent.
  const next = pass(merged, 11);
  assert.equal(verdictOf(merged, next).outcome, "independent");
  assert.equal(statusOf(merged), "independent");
});

test("P3: merging a restore revision from another document never degrades an autonomous attempt", () => {
  const a = S.createFormsData();
  hint(a, 1);
  move(a, "start", 2);
  const id = pass(a, 10);
  assert.equal(verdictOf(a, id).outcome, "independent");
  const b = S.createFormsData();
  move(b, "restore", 3);
  const merged = S.mergeFormsData(a, b).data;
  assert.equal(verdictOf(merged, id).outcome, "independent");
  assert.equal(statusOf(merged), "independent");
  assert.equal(verdictOf(merged, id).needsReevaluation, false);
  // The merged restore is known for NEW attempts on day 11: the historical hint applies again.
  const next = pass(merged, 11);
  assert.equal(verdictOf(merged, next).outcome, "with-help");
  assert.equal(statusOf(merged), "independent", "the earlier autonomous attempt keeps its own credit");
});

test("P4: v2 attempts freeze captured assistance provenance; later hints/merges cannot change them but apply to new attempts", () => {
  assert.equal(S.FORMS_STATE_VERSION, 2);
  const a = S.createFormsData();
  const id = pass(a, 10);
  assert.equal(verdictOf(a, id).outcome, "independent");
  const captured = a.attempts.find((x) => x.id === id).assistance;
  assert.equal(captured.policy, "atlas-forms-help@1");
  assert.equal(captured.level, "independent");
  assert.deepEqual(captured.eventIds, []);
  assert.equal(captured.source, "captured");
  // A hint from another document dated before the attempt arrives by merge: the old proof stays independent.
  const b = S.createFormsData();
  hint(b, 3);
  const merged = S.mergeFormsData(a, b).data;
  assert.equal(verdictOf(merged, id).outcome, "independent");
  assert.equal(verdictOf(merged, id).needsReevaluation, false);
  // But the next evaluation knows that merged hint and starts with help.
  const next = pass(merged, 11);
  const nextAttempt = merged.attempts.find((x) => x.id === next);
  assert.equal(verdictOf(merged, next).outcome, "with-help");
  assert.equal(nextAttempt.assistance.level, "with-help");
  assert.deepEqual(nextAttempt.assistance.eventIds, [...b.assistanceEvents.map((e) => e.id)]);
});

test("P5: native backup round trip and double import keep frozen provenance and merge assistance for new attempts", () => {
  const a = S.createFormsData();
  hint(a, 1);
  const id = pass(a, 10);
  const state = { ...createAtlasState(), forms: a };
  const backup = parseAtlasBackup(JSON.parse(JSON.stringify(exportAtlasBackup(state))));
  assert.equal(backup.data.forms.version, 2);
  assert.equal(S.formsVerdict(backup.data.forms, backup.data.forms.attempts.find((x) => x.id === id)).outcome, "with-help");
  const first = mergeAtlasBackup(createAtlasState(), backup);
  const second = mergeAtlasBackup(first.state, backup);
  assert.equal(second.report.totals.added, 0);
  assert.deepEqual(second.state, first.state);
  assert.equal(verdictOf(first.state.forms, id).outcome, "with-help");
  const mergedWithStart = S.mergeFormsData(first.state.forms, (() => { const b = S.createFormsData(); move(b, "start", 2); return b; })()).data;
  assert.equal(verdictOf(mergedWithStart, id).outcome, "with-help");
  const next = pass(mergedWithStart, 11);
  assert.equal(verdictOf(mergedWithStart, next).outcome, "independent");
});

test("P6: v1 forms migration preserves stored facts, marks uncertain assistance for reevaluation, and keeps clean records", () => {
  const check = (suffix) => ({ id: `atlas-forms-revision-v1-${suffix}`, at: day(10), kind: "check", code: item.solution });
  const clean = {
    schema: "skilltrail.atlas.forms", version: 1, drafts: {},
    revisions: { [item.id]: [check("clean")] },
    attempts: [{ id: "atlas-forms-attempt-v1-clean", activityId: item.id, version: 1, evaluationRef: `atlas:${item.id}@1`, seed, at: day(10), codeRevisionId: check("clean").id, observations }],
    assistanceEvents: [], preferences: { lastActivityId: null },
  };
  const helped = {
    schema: "skilltrail.atlas.forms", version: 1, drafts: {},
    revisions: { [item.id]: [{ id: "atlas-forms-revision-v1-start", at: day(2), kind: "start", code: "start" }, check("helped")] },
    attempts: [{ id: "atlas-forms-attempt-v1-helped", activityId: item.id, version: 1, evaluationRef: `atlas:${item.id}@1`, seed, at: day(10), codeRevisionId: check("helped").id, observations }],
    assistanceEvents: [{ id: "atlas-forms-help-v1-hint", activityId: item.id, version: 1, at: day(1), kind: "hint", index: 1 }],
    preferences: { lastActivityId: null },
  };
  assert.equal(S.validateFormsData(clean), true, "a raw v1 document is still structurally readable");
  assert.equal(S.validateFormsData(helped), true);
  const state = { ...createAtlasState(), forms: clean };
  const migratedClean = migrateAtlasStateDocument(state).forms;
  assert.equal(migratedClean.version, 2);
  assert.equal(migratedClean.attempts[0].id, "atlas-forms-attempt-v1-clean");
  assert.equal(migratedClean.attempts[0].assistance.source, "legacy-v1-clean");
  assert.equal(S.formsVerdict(migratedClean, migratedClean.attempts[0]).outcome, "independent");
  assert.equal(S.formsVerdict(migratedClean, migratedClean.attempts[0]).needsReevaluation, false);
  assert.equal(validateAtlasState({ ...createAtlasState(), forms: migratedClean }), true);

  const stateHelped = { ...createAtlasState(), forms: helped };
  const migratedHelped = migrateAtlasStateDocument(stateHelped).forms;
  assert.equal(migratedHelped.version, 2);
  const attempt = migratedHelped.attempts[0];
  assert.equal(attempt.id, "atlas-forms-attempt-v1-helped");
  assert.equal(attempt.observations.length, observations.length);
  assert.equal(attempt.assistance.source, "legacy-v1");
  assert.equal(attempt.assistance.level, "with-help");
  const verdict = S.formsVerdict(migratedHelped, attempt);
  assert.equal(verdict.outcome, "with-help", "v1 faded-hint autonomy is not silently accepted");
  assert.notEqual(verdict.outcome, "independent", "never promote legacy unverified evidence to autonomous");
  assert.equal(verdict.needsReevaluation, true);
  assert.equal(verdict.assistanceComplete, false);
  assert.equal(verdict.reevaluationReason, "forms-assistance-provenance-unverified");
  assert.equal(S.formsEvidence(migratedHelped).skills["web.forms-read.apply"].status, "with-help");
  // The v1 backup is accepted by the parser and migrated in memory without rewriting facts.
  const backup = { format: "skilltrail.atlas.backup", version: 2, exportedAt: day(11), data: stateHelped };
  const parsed = parseAtlasBackup(JSON.parse(JSON.stringify(backup)));
  assert.equal(parsed.data.forms.version, 2);
  assert.equal(parsed.data.forms.attempts[0].observations.length, observations.length);
  assert.equal(S.formsVerdict(parsed.data.forms, parsed.data.forms.attempts[0]).reevaluationReason, "forms-assistance-provenance-unverified");
  const merged = mergeAtlasBackup(createAtlasState(), parsed);
  assert.equal(merged.state.forms.version, 2);
  assert.equal(merged.state.forms.attempts[0].id, "atlas-forms-attempt-v1-helped");
  assert.equal(S.formsVerdict(merged.state.forms, merged.state.forms.attempts[0]).outcome, "with-help");
  assert.equal(S.formsVerdict(merged.state.forms, merged.state.forms.attempts[0]).needsReevaluation, true);
});

test("P7: v2 validation refuses malformed provenance but keeps historical missing-check records readable", () => {
  const data = S.createFormsData();
  const id = pass(data, 10);
  const badPolicy = structuredClone(data);
  badPolicy.attempts[0].assistance.policy = "unknown-policy@9";
  assert.throws(() => S.validateFormsData(badPolicy), /invalid attempt/);
  const badLevel = structuredClone(data);
  badLevel.attempts[0].assistance.level = "promoted";
  assert.throws(() => S.validateFormsData(badLevel), /invalid attempt/);
  const badSource = structuredClone(data);
  badSource.attempts[0].assistance.source = "guess";
  assert.throws(() => S.validateFormsData(badSource), /invalid attempt/);
  const missingRefs = structuredClone(data);
  const checkId = data.attempts.find((a) => a.id === id).codeRevisionId;
  missingRefs.revisions[item.id] = missingRefs.revisions[item.id].filter((r) => r.id !== checkId).concat({ id: "atlas-forms-revision-later-proof", at: day(11), kind: "start", code: "later" });
  assert.equal(S.validateFormsData(missingRefs), true);
  const verdict = S.formsVerdict(missingRefs, missingRefs.attempts[0]);
  assert.equal(verdict.needsReevaluation, true);
  assert.equal(verdict.historyComplete, false);
  assert.equal(verdict.assistanceComplete, true);
});

test("P8: a v1 document with the reserved v2 assistance field is refused before migration/write (native backup)", () => {
  const forged = v1HelpedWithHint();
  forged.attempts[0].assistance = forgedAssistance();
  assert.throws(() => S.validateFormsData(forged), /invalid attempt/, "raw v1 validation must already reject the extra field");
  assert.throws(() => S.migrateFormsData(forged), /invalid attempt/);
  assert.throws(() => migrateAtlasStateDocument({ ...createAtlasState(), forms: forged }), /invalid attempt/);
  const backup = { format: "skilltrail.atlas.backup", version: 2, exportedAt: day(11), data: { ...createAtlasState(), forms: forged } };
  assert.throws(() => parseAtlasBackup(JSON.parse(JSON.stringify(backup))), /invalid attempt/);
  assert.throws(() => previewAtlasMerge(createAtlasState(), JSON.parse(JSON.stringify(backup))), /invalid attempt/);
  assert.equal(forged.version, 1, "the rejected document is never rewritten");
  // The same historical v1 backup without the forged field remains accepted and conservative.
  const valid = v1HelpedWithHint();
  const parsed = parseAtlasBackup(JSON.parse(JSON.stringify({ ...backup, data: { ...createAtlasState(), forms: valid } })));
  assert.equal(parsed.data.forms.version, 2);
  assert.equal(parsed.data.forms.attempts[0].assistance.source, "legacy-v1");
  assert.equal(S.formsVerdict(parsed.data.forms, parsed.data.forms.attempts[0]).outcome, "with-help");
});

test("P9: a global v2 backup containing the forged v1 attempt is refused before any write", () => {
  const validAtlas = exportAtlasBackup({ ...createAtlasState(), forms: S.createFormsData() }, day(11));
  const env = buildGlobalBackup({
    finance: nativeFinance(), python: nativePython(), atlas: validAtlas,
    preferences: { theme: "dark", pythonEditor: "codemirror" }, exportedAt: day(11),
  });
  const forged = v1HelpedWithHint();
  forged.attempts[0].assistance = forgedAssistance();
  env.sections.atlas.data.forms = forged;
  const raw = JSON.stringify(env);
  assert.throws(() => parseGlobalBackup(raw), /Invalid ATLAS section: ATLAS forms: invalid attempt/);
  assert.equal(env.sections.atlas.data.forms.version, 1, "parsing refusal leaves the input untouched");
  // A genuine v1 historical section still parses and migrates conservatively.
  const genuine = buildGlobalBackup({
    finance: nativeFinance(), python: nativePython(),
    atlas: exportAtlasBackup({ ...createAtlasState(), forms: S.createFormsData() }, day(11)),
    preferences: { theme: "dark", pythonEditor: "codemirror" }, exportedAt: day(11),
  });
  genuine.sections.atlas.data.forms = v1HelpedWithHint();
  const parsed = parseGlobalBackup(JSON.stringify(genuine));
  assert.equal(parsed.atlas.data.forms.version, 2);
  assert.equal(parsed.atlas.data.forms.attempts[0].assistance.source, "legacy-v1");
  assert.equal(S.formsVerdict(parsed.atlas.data.forms, parsed.atlas.data.forms.attempts[0]).outcome, "with-help");
});
