// QA13-REV-001: a real reevaluation after a clock rollback settles the notice,
// while an imported older attempt (even appended last) never does.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseAtlasBackup } from "./contract.mjs";
import * as C from "./forms-curriculum.mjs";
import * as S from "./forms-storage.mjs";
import { reevaluationNoticeReason } from "./forms-workspace.mjs";

const fixture = (name) => JSON.parse(readFileSync(new URL(`../tests/fixtures/atlas-forms/${name}`, import.meta.url), "utf8"));
const item = C.getFormsItem("atlas.forms-reading");
const legacyReason = "forms-assistance-provenance-unverified";
const day = (n) => new Date(Date.UTC(2027, 0, n, 10, 0, 0)).toISOString();
const oldData = () => parseAtlasBackup(structuredClone(fixture("qa9-v1-native-backup.json"))).data.forms;
const oldAttempt = (data) => data.attempts.find((a) => a.id === "atlas-forms-attempt-ea85919b-b7db-4102-ada3-b0f9134f6afc");

test("QA13-REV-001: a complete reevaluation saved after the clock went back clears the notice", () => {
  const data = oldData();
  const before = oldAttempt(data);
  const factsBefore = structuredClone(before);
  const revisionBefore = structuredClone(data.revisions[item.id]);
  assert.equal(reevaluationNoticeReason(data, item.id, item.version), legacyReason);

  // Clock returned to 9 January, before the old evidence dated 10 January.
  const newId = S.saveFormsAttempt(data, {
    activityId: item.id, code: item.solution, seed: before.seed, observations: before.observations, at: day(9),
  });
  const fresh = data.attempts.find((a) => a.id === newId);
  assert.equal(fresh.at, day(9), "the new local attempt date is kept as reported");
  const revision = data.revisions[item.id].find((r) => r.id === fresh.codeRevisionId);
  assert.equal(revision.at, day(10), "the recorded check revision is clamped to the known logical time");
  const verdict = S.formsVerdict(data, fresh);
  assert.equal(verdict.passed, true);
  assert.equal(verdict.needsReevaluation, false);
  assert.equal(verdict.outcome, "with-help", "a complete new pass with help stays a pass with help");
  assert.equal(reevaluationNoticeReason(data, item.id, item.version), null);
  assert.deepEqual(oldAttempt(data), factsBefore, "old attempt facts are never rewritten");
  assert.deepEqual(data.revisions[item.id].slice(0, revisionBefore.length), revisionBefore, "old revisions and dates are never rewritten");
});

test("QA13-REV-001: an imported older clean attempt appended last is not treated as a newer evaluation", () => {
  const data = oldData();
  const other = S.createFormsData();
  S.saveFormsDraft(other, { activityId: item.id, code: item.starter, kind: "start", at: day(9) });
  const cleanId = S.saveFormsAttempt(other, {
    activityId: item.id, code: item.solution, seed: oldAttempt(data).seed, observations: oldAttempt(data).observations, at: day(9),
  });
  const cleanAttempt = structuredClone(other.attempts.find((a) => a.id === cleanId));
  const cleanRevision = structuredClone(other.revisions[item.id].find((r) => r.id === cleanAttempt.codeRevisionId));
  assert.equal(S.formsVerdict(other, cleanAttempt).passed, true);
  // Simulate a backup whose attempts array puts the old clean attempt last,
  // while its revision belongs before the flagged 10 January revision.
  const imported = structuredClone(data);
  imported.revisions[item.id].unshift(cleanRevision);
  imported.attempts.push(cleanAttempt);
  assert.equal(imported.attempts.at(-1).id, cleanId, "the imported attempt is last in the raw array");
  assert.equal(reevaluationNoticeReason(imported, item.id, item.version), legacyReason,
    "array position alone never makes an imported attempt newer");
});

test("QA13-REV-001: failures never lift the notice and double import stays idempotent", () => {
  const data = oldData();
  const failed = parseAtlasBackup(structuredClone(fixture("qa9-v1-failed-backup.json"))).data.forms.attempts[0];
  S.saveFormsAttempt(data, {
    activityId: item.id, code: item.starter, seed: failed.seed, observations: failed.observations, at: day(9),
  });
  assert.equal(reevaluationNoticeReason(data, item.id, item.version), legacyReason);

  const once = S.mergeFormsData(data, data);
  assert.equal(once.report.totals.added, 0);
  assert.equal(reevaluationNoticeReason(once.data, item.id, item.version), legacyReason);
});

test("QA13-REV-001: an imported clean attempt with the same date as the flagged one never settles it", () => {
  const data = oldData();
  // A different document's clean captured pass dated the same 10 January.
  const other = S.createFormsData();
  S.saveFormsDraft(other, { activityId: item.id, code: item.starter, kind: "start", at: day(2) });
  const cleanId = S.saveFormsAttempt(other, {
    activityId: item.id, code: item.solution, seed: oldAttempt(data).seed, observations: oldAttempt(data).observations, at: day(10),
  });
  const cleanAttempt = structuredClone(other.attempts.find((a) => a.id === cleanId));
  const cleanRevision = structuredClone(other.revisions[item.id].find((r) => r.id === cleanAttempt.codeRevisionId));
  const merged = S.mergeFormsData(structuredClone(data), other).data;
  // The imported attempt keeps its stable merged order after the old one, but
  // same timestamp and normal (unclamped) dates are not evidence of a newer evaluation.
  assert.equal(merged.attempts.at(-1).id, cleanId);
  assert.equal(merged.revisions[item.id].at(-1).id, cleanRevision.id);
  assert.equal(reevaluationNoticeReason(merged, item.id, item.version), legacyReason);
});
