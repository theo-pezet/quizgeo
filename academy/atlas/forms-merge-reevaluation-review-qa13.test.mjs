// QA13-REV-02: the reevaluation notice must not depend on merge order or on
// array positions created by a merge. Equal logical dates from independent
// histories keep the notice; a provably later local complete pass still clears it.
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
const incompleteReason = "forms-evidence-history-incomplete";
const day = (n) => new Date(Date.UTC(2027, 0, n, 10, 0, 0)).toISOString();

function independentPair() {
  const a = parseAtlasBackup(structuredClone(fixture("qa9-v1-native-backup.json"))).data.forms;
  const b = S.createFormsData();
  const old = a.attempts.find((t) => t.activityId === item.id);
  S.saveFormsDraft(b, { activityId: item.id, code: item.starter, kind: "start", at: old.at });
  const fresh = S.saveFormsAttempt(b, {
    activityId: item.id,
    code: item.solution,
    seed: old.seed,
    observations: old.observations,
    at: day(9),
  });
  const attempt = b.attempts.find((t) => t.id === fresh);
  const check = b.revisions[item.id].find((r) => r.id === attempt.codeRevisionId);
  assert.ok(attempt.at < check.at, "the local check was clamped after the clock went back");
  assert.equal(check.at, old.at);
  assert.equal(S.formsVerdict(b, attempt).passed, true);
  assert.equal(S.formsVerdict(b, attempt).needsReevaluation, false);
  assert.equal(reevaluationNoticeReason(b, item.id, item.version), null, "the single local recoil history settles its own pass");
  // Make the drafts identical so only the history/order differs.
  const draft = a.drafts[item.id];
  S.saveFormsDraft(b, { activityId: item.id, code: draft.code, kind: "start", at: draft.updatedAt });
  return { a, b };
}

test("QA13-REV-02: merges A+B and B+A give the same notice for equal-date independent histories", () => {
  const { a, b } = independentPair();
  const beforeA = structuredClone(a);
  const beforeB = structuredClone(b);
  assert.ok(reevaluationNoticeReason(a, item.id, item.version), "the QA9 fixture carries the legacy notice");
  assert.equal(reevaluationNoticeReason(b, item.id, item.version), null);

  const ab = S.mergeFormsData(a, b);
  const ba = S.mergeFormsData(b, a);
  for (const merged of [a, b, ab.data, ba.data]) S.validateFormsData(merged);
  for (const merged of [ab.report.totals, ba.report.totals]) assert.equal(merged.conflicts, 0);
  const ids = (data) => data.attempts.map((t) => t.id).sort();
  assert.deepEqual(ids(ab.data), ids(ba.data));

  // Independent histories at the same logical date: the link between B's
  // clamped pass and A's flagged proof is undecidable once merged, so the
  // notice is kept in both directions (no position/ID-based causal order).
  assert.equal(reevaluationNoticeReason(ab.data, item.id, item.version), legacyReason, "A+B keeps the notice");
  assert.equal(reevaluationNoticeReason(ba.data, item.id, item.version), legacyReason, "B+A keeps the notice");
  assert.equal(reevaluationNoticeReason(ab.data, item.id, item.version), reevaluationNoticeReason(ba.data, item.id, item.version));

  // Double import and reopening stay on the same decision; facts are not rewritten.
  const doubleAb = S.mergeFormsData(structuredClone(ab.data), structuredClone(b));
  const doubleBa = S.mergeFormsData(structuredClone(ba.data), structuredClone(a));
  assert.equal(reevaluationNoticeReason(doubleAb.data, item.id, item.version), legacyReason);
  assert.equal(reevaluationNoticeReason(doubleBa.data, item.id, item.version), legacyReason);
  const reopenedAb = JSON.parse(JSON.stringify(ab.data));
  const reopenedBa = JSON.parse(JSON.stringify(ba.data));
  assert.equal(reevaluationNoticeReason(reopenedAb, item.id, item.version), legacyReason);
  assert.equal(reevaluationNoticeReason(reopenedBa, item.id, item.version), legacyReason);
  assert.deepEqual(a, beforeA);
  assert.deepEqual(b, beforeB);
  const attemptFacts = (data) => Object.fromEntries(data.attempts.map((t) => [t.id, t]).sort(([x], [y]) => (x < y ? -1 : 1)));
  assert.deepEqual(attemptFacts(ab.data), attemptFacts(ba.data), "merging never rewrites attempt facts");
});

test("QA13-REV-02: missing check revision keeps the notice unless a strictly later clean pass exists", () => {
  const missing = parseAtlasBackup(structuredClone(fixture("qa9-v1-native-backup.json"))).data.forms;
  const old = missing.attempts.find((t) => t.activityId === item.id);
  delete missing.revisions[item.id];
  const verdict = S.formsVerdict(missing, old);
  assert.equal(verdict.historyComplete, false);
  assert.equal(verdict.needsReevaluation, true);
  assert.equal(reevaluationNoticeReason(missing, item.id, item.version), incompleteReason);

  // A clamped pass with the same logical date cannot prove it is newer than
  // a flagged proof whose evidence is missing.
  const other = S.createFormsData();
  const draftAt = day(2);
  S.saveFormsDraft(other, { activityId: item.id, code: item.starter, kind: "start", at: old.at });
  const clampedId = S.saveFormsAttempt(other, {
    activityId: item.id,
    code: item.solution,
    seed: old.seed,
    observations: old.observations,
    at: day(9),
  });
  const clamped = other.attempts.find((t) => t.id === clampedId);
  other.revisions[item.id] = other.revisions[item.id].map((r) => ({ ...r, at: old.at }));
  const clampedCheck = other.revisions[item.id].find((r) => r.id === clamped.codeRevisionId);
  assert.equal(clampedCheck.at, old.at);
  const mergedMissing = S.mergeFormsData(structuredClone(missing), other).data;
  assert.equal(reevaluationNoticeReason(mergedMissing, item.id, item.version), incompleteReason, "no invented order when flagged revision is missing");

  // A clean pass strictly later than the flagged attempt still settles it.
  const later = structuredClone(missing);
  // Restore a valid document with the flagged attempt but no revision, then
  // use a clean pass dated a later day (its check revision is kept).
  const laterData = S.createFormsData();
  S.saveFormsDraft(laterData, { activityId: item.id, code: item.starter, kind: "start", at: draftAt });
  S.saveFormsAttempt(laterData, { activityId: item.id, code: item.solution, seed: old.seed, observations: old.observations, at: day(11) });
  const combined = S.mergeFormsData(later, laterData).data;
  assert.equal(reevaluationNoticeReason(combined, item.id, item.version), null, "a strictly later complete pass settles the missing-revision legacy proof");
});

test("QA13-REV-02: the local recoil success with a same-document check before it still clears the notice", () => {
  // Local posteriority proof: the clamped check's only possible clamp
  // reference at that date is the flagged check revision itself.
  const data = parseAtlasBackup(structuredClone(fixture("qa9-v1-native-backup.json"))).data.forms;
  const old = data.attempts.find((t) => t.activityId === item.id);
  S.saveFormsAttempt(data, { activityId: item.id, code: item.solution, seed: old.seed, observations: old.observations, at: day(9) });
  assert.equal(reevaluationNoticeReason(data, item.id, item.version), null);
  assert.equal(data.attempts.find((t) => t.id === old.id).at, old.at, "old attempt date unchanged");
});
