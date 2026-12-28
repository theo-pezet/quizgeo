// QA12 INDEPENDENT FINAL FIX 01 - LOT B: known forms attempts are validated
// against their frozen exercise before any write/import; unknown references stay preserved.
import assert from "node:assert/strict";
import test from "node:test";
import * as S from "./forms-storage.mjs";
import { createAtlasState, parseAtlasBackup } from "./contract.mjs";

const itemId = "atlas.forms-reading";
const at = "2027-01-01T10:00:00.000Z";
const revision = { id: "atlas-forms-revision-check-qa12", at, kind: "check", code: "item.solution" };

function corruptData(overrides = {}) {
  return {
    schema: S.FORMS_STATE_SCHEMA,
    version: S.FORMS_STATE_VERSION,
    drafts: {},
    revisions: { [itemId]: [structuredClone(revision)] },
    attempts: [{
      id: "atlas-forms-attempt-qa12-corrupt",
      activityId: itemId,
      version: 1,
      evaluationRef: `atlas:${itemId}@1`,
      seed: 42,
      at,
      codeRevisionId: revision.id,
      observations: [{ steps: [[null, "incomplete"]] }],
      assistance: { policy: S.FORMS_HELP_POLICY_REF, level: "independent", eventIds: [], moveId: null, source: "captured" },
      ...overrides,
    }],
    assistanceEvents: [],
    preferences: { lastActivityId: null },
  };
}

test("B1: a known activity/version rejects malformed observations instead of accepting a backup with incoherent content", () => {
  const known = corruptData();
  assert.throws(() => S.validateFormsData(known), /invalid attempt/);
  const backup = { format: "skilltrail.atlas.backup", version: 2, exportedAt: "2027-01-02T10:00:00.000Z", data: { ...createAtlasState(), forms: known } };
  assert.throws(() => parseAtlasBackup(JSON.parse(JSON.stringify(backup))), /invalid attempt/);
  // Other malformed shapes for the same known frozen reference are refused too.
  for (const observations of [
    [{ steps: [] }],
    [{ steps: [[null, "incomplete", "extra"]] }],
    [{ unknown: true }],
    [{ failure: { status: "error", name: "", message: "m", line: null } }],
  ]) {
    assert.throws(() => S.validateFormsData(corruptData({ observations })), /invalid attempt/, JSON.stringify(observations));
  }
});

test("B2: future/unknown references stay readable, preserved and never credited", () => {
  const future = corruptData({
    id: "atlas-forms-attempt-qa12-future-version",
    version: 9,
    evaluationRef: `atlas:${itemId}@9`,
    observations: [{ steps: [[null, "future shape"]] }],
  });
  assert.equal(S.validateFormsData(future), true);
  const futureEvidence = S.formsEvidence(future);
  assert.equal(futureEvidence.unrecognised, 1);
  assert.equal(futureEvidence.skills["web.forms-read.apply"].status, "none");
  assert.equal(S.formsVerdict(future, future.attempts[0]).known, false);

  const unknownId = "atlas.forms-future-activity";
  const unknown = corruptData({
    id: "atlas-forms-attempt-qa12-future-activity",
    activityId: unknownId,
    version: 1,
    evaluationRef: `atlas:${unknownId}@1`,
    observations: [{ steps: [[null, "future shape"]] }],
  });
  unknown.revisions = { [unknownId]: [revision] };
  assert.equal(S.validateFormsData(unknown), true);
  const evidence = S.formsEvidence(unknown);
  assert.equal(evidence.unrecognised, 1);
  assert.equal(evidence.skills["web.forms-read.apply"].status, "none");

  // The future document survives an actual native backup round trip and merge unchanged.
  const backup = { format: "skilltrail.atlas.backup", version: 2, exportedAt: "2027-01-02T10:00:00.000Z", data: { ...createAtlasState(), forms: future } };
  const parsed = parseAtlasBackup(JSON.parse(JSON.stringify(backup)));
  assert.deepEqual(parsed.data.forms, future);
});
