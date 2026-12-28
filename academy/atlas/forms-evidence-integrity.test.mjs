// QA12 INDEPENDENT FINAL FIX 01 - LOT A: historical integrity of ATLAS forms evidence.
import assert from "node:assert/strict";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import * as S from "./forms-storage.mjs";
import { createAtlasState, exportAtlasBackup, mergeAtlasBackup, parseAtlasBackup } from "./contract.mjs";

const runner = await createNodeFormsRunner();
const item = C.getFormsItem("atlas.forms-reading");
const seed = 42;
const day = (n) => new Date(Date.UTC(2027, 0, n, 10, 0, 0)).toISOString();

async function observationsFor(exercise, useSeed) {
  const observations = [];
  for (const scenario of C.buildFormsPlan(exercise, useSeed)) {
    const answer = await runner.evaluateForm({ code: exercise.solution, document: scenario.document ?? exercise.document, actions: scenario.actions, observeIds: scenario.observeIds });
    assert.equal(answer.type, "result", answer.reason);
    assert.equal(answer.result.status, "ok", JSON.stringify(answer.result.error ?? answer.result.validation));
    observations.push(C.observeFormsResult(scenario, answer.result));
  }
  return observations;
}

const observations = await observationsFor(item, seed);
const passing = (data, at) => S.saveFormsAttempt(data, { activityId: item.id, code: item.solution, seed, observations, at });
const statusOf = (data) => S.formsEvidence(data).skills["web.forms-read.apply"].status;
const revisionFor = (data, attempt) => (data.revisions[item.id] ?? []).find((r) => r.id === attempt.codeRevisionId);

function auditDocument() {
  const data = S.createFormsData();
  S.saveFormsAssistance(data, { activityId: item.id, kind: "hint", index: 1, at: day(1) });
  S.saveFormsDraft(data, { activityId: item.id, code: "start", kind: "start", at: day(2) });
  const id = passing(data, day(10));
  return { data, attempt: data.attempts.find((a) => a.id === id) };
}

test("A1: fifty later starts never degrade an independent proof or delete its check and start revisions", () => {
  const { data, attempt } = auditDocument();
  assert.equal(S.formsVerdict(data, attempt).outcome, "independent");
  assert.equal(statusOf(data), "independent");
  assert.ok(revisionFor(data, attempt), "the referenced check revision exists before the burst");
  assert.equal(S.formsVerdict(data, attempt).needsReevaluation, false);

  for (let i = 0; i < 50; i++) S.saveFormsDraft(data, { activityId: item.id, code: "later " + i, kind: "start", at: new Date(Date.parse(day(10)) + (i + 1) * 3_600_000).toISOString() });
  const after = S.formsVerdict(data, attempt);
  assert.equal(after.outcome, "independent");
  assert.equal(after.historyComplete, true);
  assert.equal(after.needsReevaluation, false);
  assert.equal(statusOf(data), "independent");
  assert.ok(revisionFor(data, attempt), "the attempt's check revision stayed in history");
  assert.ok((data.revisions[item.id] ?? []).some((r) => r.kind === "start" && r.at === day(2)), "the start proof needed by this attempt stayed");
  assert.ok(data.revisions[item.id].length <= S.FORMS_STORAGE_LIMITS.maxRevisionsPerWork);
  assert.equal(S.validateFormsData(data), true);
});

test("A2: native backup round trip, double import and merges keep the protected proof", () => {
  const { data, attempt } = auditDocument();
  for (let i = 0; i < 70; i++) S.saveFormsDraft(data, { activityId: item.id, code: "merge " + i, kind: i % 3 === 0 ? "autosave" : i % 3 === 1 ? "start" : "restore", at: new Date(Date.parse(day(10)) + 60_000 + i * 30_000).toISOString() });
  const state = { ...createAtlasState(), forms: data };
  const backup = parseAtlasBackup(JSON.parse(JSON.stringify(exportAtlasBackup(state))));
  assert.equal(S.formsVerdict(backup.data.forms, backup.data.forms.attempts.find((a) => a.id === attempt.id)).outcome, "independent");
  assert.ok(backup.data.forms.revisions[item.id].some((r) => r.id === attempt.codeRevisionId));
  const first = mergeAtlasBackup(createAtlasState(), backup);
  assert.equal(S.formsVerdict(first.state.forms, first.state.forms.attempts.find((a) => a.id === attempt.id)).outcome, "independent");
  const second = mergeAtlasBackup(first.state, backup);
  assert.equal(second.report.totals.added, 0);
  assert.equal(second.report.dropped, 0);
  assert.deepEqual(second.state, first.state);
  assert.ok(second.state.forms.revisions[item.id].some((r) => r.id === attempt.codeRevisionId));
});

test("A3: caps near attempts and revisions keep the first autonomous proof intact while ordinary history stays bounded", () => {
  const data = S.createFormsData();
  S.saveFormsAssistance(data, { activityId: item.id, kind: "hint", index: 1, at: day(1) });
  let firstAttempt;
  for (let n = 1; n <= S.FORMS_STORAGE_LIMITS.attemptsPerWork; n++) {
    S.saveFormsDraft(data, { activityId: item.id, code: "start proof " + n, kind: "start", at: day(10 + n / 100) });
    const id = passing(data, day(12 + n / 10));
    if (n === 1) firstAttempt = data.attempts.find((a) => a.id === id);
  }
  assert.ok(firstAttempt);
  assert.ok(data.attempts.length <= S.FORMS_STORAGE_LIMITS.attemptsPerWork);
  assert.equal(S.formsVerdict(data, firstAttempt).outcome, "independent");
  assert.ok(revisionFor(data, firstAttempt));
  for (let i = 0; i < 75; i++) S.saveFormsDraft(data, { activityId: item.id, code: "ordinary " + i, kind: i % 5 === 0 ? "restore" : i % 5 === 1 ? "start" : "autosave", at: day(20 + i / 100) });
  assert.equal(S.validateFormsData(data), true);
  assert.ok(data.revisions[item.id].length <= S.FORMS_STORAGE_LIMITS.maxRevisionsPerWork);
  assert.ok((data.revisions[item.id] ?? []).some((r) => r.id === firstAttempt.codeRevisionId), "first autonomous check revision survives the caps");
  assert.equal(S.formsVerdict(data, firstAttempt).outcome, "independent");
  const before = data.revisions[item.id].length;
  S.thinFormsHistory(data, 5);
  assert.equal(S.validateFormsData(data), true);
  assert.ok(data.revisions[item.id].length <= S.FORMS_STORAGE_LIMITS.maxRevisionsPerWork);
  assert.ok(data.revisions[item.id].some((r) => r.id === firstAttempt.codeRevisionId), "evidence is not thinned away");
  assert.equal(S.formsVerdict(data, firstAttempt).outcome, "independent");
  assert.ok(data.revisions[item.id].length <= before);
});

test("A4: already affected historical documents stay readable, preserved, flagged for a new evaluation, and never become falsely autonomous", () => {
  const { data } = auditDocument();
  const affected = structuredClone(data);
  const attempt = affected.attempts[0];
  const checkId = attempt.codeRevisionId;
  // The historical trimming bug removed both the check revision and the start proof,
  // leaving only the later starts that no longer proved the attempt's timing.
  affected.revisions[item.id] = affected.revisions[item.id].filter((r) => r.id !== checkId && !(r.kind === "start" && r.at === day(2)));
  affected.revisions[item.id].push({ id: "atlas-forms-revision-later-start", at: day(11), kind: "start", code: "later start" });
  assert.equal(S.validateFormsData(affected), true, "historical affected data is preserved, not rejected");
  const verdict = S.formsVerdict(affected, affected.attempts[0]);
  assert.notEqual(verdict.outcome, "independent", "a lost proof is never re-attributed as autonomous");
  assert.equal(verdict.needsReevaluation, true);
  assert.equal(verdict.historyComplete, false);
  assert.equal(verdict.reevaluationReason, S.FORMS_HISTORICAL_REEVALUATION_REASON);
  assert.equal(attempt.codeRevisionId, checkId, "stored facts are not rewritten");
  assert.equal(S.formsEvidence(affected).skills["web.forms-read.apply"].status, "with-help");
  const backup = parseAtlasBackup(JSON.parse(JSON.stringify(exportAtlasBackup({ ...createAtlasState(), forms: affected }))));
  assert.equal(S.validateFormsData(backup.data.forms), true);
  assert.equal(S.formsVerdict(backup.data.forms, backup.data.forms.attempts[0]).needsReevaluation, true);
  const merged = mergeAtlasBackup(createAtlasState(), backup).state.forms;
  assert.equal(S.validateFormsData(merged), true);
  assert.equal(S.formsVerdict(merged, merged.attempts[0]).needsReevaluation, true);
  // A new evaluation on the current code records its own check proof again.
  S.saveFormsDraft(affected, { activityId: item.id, code: "new start", kind: "start", at: day(20) });
  passing(affected, day(30));
  assert.equal(S.formsEvidence(affected).skills["web.forms-read.apply"].status, "independent");
  assert.equal(S.formsVerdict(affected, affected.attempts.at(-1)).needsReevaluation, false);
});

test("A5: validateFormsData still enforces explicit revision bounds for ordinary history", () => {
  const data = S.createFormsData();
  S.saveFormsDraft(data, { activityId: item.id, code: "start", kind: "start", at: day(1) });
  data.revisions[item.id] = Array.from({ length: S.FORMS_STORAGE_LIMITS.revisionsPerWork + 1 }, (_, i) => ({ id: `atlas-forms-revision-ordinary-${i}`, at: new Date(Date.parse(day(1)) + i * 1000).toISOString(), kind: "autosave", code: "x" + i }));
  assert.throws(() => S.validateFormsData(data), /invalid revision list/);
  assert.ok(S.FORMS_STORAGE_LIMITS.maxRevisionsPerWork > S.FORMS_STORAGE_LIMITS.revisionsPerWork);
});
