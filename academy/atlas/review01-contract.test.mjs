// ATLAS REVIEW 01 — evidence contract hardening: real dates, known
// activities/versions, individual checks, help chronology, duplicates,
// orphan references, unknown historical references without skill credit and
// append-only evaluation referentials.
import test from "node:test";
import assert from "node:assert/strict";
import {
  ATLAS_EVIDENCE_POLICY,
  ATLAS_EVALUATION_REFERENTIALS,
  ATLAS_STATE_SCHEMA,
  ATLAS_STATE_VERSION,
  ATLAS_BACKUP_FORMAT,
  ATLAS_BACKUP_VERSION,
  ATLAS_GLOBAL_V2_PROPOSAL,
  isValidAtlasDate,
  getReferential,
  knownActivityVersion,
  evaluationRef,
  evidenceId,
  createAtlasState,
  createAtlasAttempt,
  createAtlasHelpEvent,
  validateAtlasState,
  exportAtlasBackup,
  parseAtlasBackup,
  previewAtlasMerge,
  mergeAtlasBackup,
  creditedSkills,
} from "./contract.mjs";
import { ATLAS_WORK_ITEMS, atlasSkillIdsForWork } from "./content.mjs";
import { checksForWork } from "./checks.mjs";
import { FORMAT as GLOBAL_FORMAT, VERSION as GLOBAL_VERSION } from "../global-backup.mjs";

const T0 = "2026-12-18T12:00:00.000Z";
const T1 = "2026-12-18T12:00:01.000Z";

function checksFor(activityId, version = 1, mutate = null) {
  const ref = getReferential(activityId, version);
  assert.ok(ref, "missing referential " + activityId);
  const list = ref.checks.map((id) => ({ id, ok: true }));
  return mutate ? mutate(list) : list;
}

test("REVIEW01 contract: referentials are versioned, frozen and match current checks/skills", () => {
  assert.equal(ATLAS_STATE_SCHEMA, "skilltrail.atlas");
  assert.equal(ATLAS_STATE_VERSION, 2);
  assert.equal(ATLAS_BACKUP_FORMAT, "skilltrail.atlas.backup");
  assert.equal(ATLAS_BACKUP_VERSION, 2);
  assert.equal(GLOBAL_FORMAT, "skilltrail.academy.global-backup");
  assert.equal(GLOBAL_VERSION, 1, "global v1 format remains unchanged");
  assert.equal(ATLAS_GLOBAL_V2_PROPOSAL.version, 2);
  assert.ok(ATLAS_EVIDENCE_POLICY.tamperEvidence.length > 10);
  assert.ok(Object.isFrozen(ATLAS_EVALUATION_REFERENTIALS));
  assert.equal(Object.keys(ATLAS_EVALUATION_REFERENTIALS).length, ATLAS_WORK_ITEMS.length);
  for (const work of ATLAS_WORK_ITEMS) {
    const ref = getReferential(work.id, work.version);
    assert.ok(ref, work.id);
    assert.equal(ref.activityId, work.id);
    assert.equal(ref.version, work.version);
    assert.equal(ref.policy, ATLAS_EVIDENCE_POLICY.id);
    assert.ok(Object.isFrozen(ref) && Object.isFrozen(ref.checks) && Object.isFrozen(ref.skills));
    assert.ok(ref.checks.includes("safe-content"));
    assert.ok(ref.checks.length >= 7);
    assert.equal(new Set(ref.checks).size, ref.checks.length);
    // The frozen referential must match the checks/skills actually evaluated
    // today; any change requires a new activity version and appended entry.
    assert.deepEqual([...ref.checks], [...checksForWork(work.id).map((c) => c.id), "safe-content"]);
    assert.deepEqual([...ref.skills], [...atlasSkillIdsForWork(work)]);
    assert.ok(ref.skills.every((s) => /^web\.[a-z-]+\.apply$/.test(s)));
    assert.equal(knownActivityVersion(work.id, work.version), true);
    assert.equal(knownActivityVersion(work.id, 999), false);
    assert.equal(knownActivityVersion("unknown", 1), false);
  }
  assert.equal(getReferential("unknown", 1), null);
  assert.equal(evaluationRef("atlas.html-document", 1), "atlas:atlas.html-document@1");
  assert.equal(evidenceId("atlas.html-document", 1, "a1"), "atlas:atlas.html-document@1:a1");
});

test("REVIEW01 contract: real dates are validated, not just prefixed", () => {
  assert.equal(isValidAtlasDate(T0), true);
  assert.equal(isValidAtlasDate("2026-12-18T12:00:00Z"), true);
  assert.equal(isValidAtlasDate("2026-12-18T12:00:00+01:00"), true);
  for (const bad of [
    "2026-99-99Tnonsense",
    "2026-02-30T12:00:00Z",
    "2026-13-01T12:00:00Z",
    "2026-12-18T25:00:00Z",
    "2026-12-18T12:60:00Z",
    "2026-12-18",
    "2026-12-18T12:00:00",
    "not-a-date",
    "",
    null,
  ]) {
    assert.equal(isValidAtlasDate(bad), false, String(bad));
  }
  assert.throws(() => createAtlasAttempt({ id: "a", activityId: "atlas.html-document", version: 1, passed: true, checks: checksFor("atlas.html-document"), helpEventIds: [], at: "2026-99-99Tnonsense" }), /date/i);
  assert.throws(() => createAtlasHelpEvent({ id: "h", activityId: "atlas.html-document", version: 1, index: 1, at: "2026-02-30T12:00:00Z" }), /date/i);
  assert.throws(() => exportAtlasBackup(createAtlasState(), "2026-99-99Tnonsense"), /date/i);
  assert.throws(() => parseAtlasBackup({ format: ATLAS_BACKUP_FORMAT, version: 1, exportedAt: "2026-02-30T12:00:00Z", data: createAtlasState() }), /exportedAt/i);
});

test("REVIEW01 contract: unknown activity/version, empty/duplicate/missing checks and incoherent facts are rejected", () => {
  const full = checksFor("atlas.html-document");
  assert.throws(() => createAtlasAttempt({ id: "fake", activityId: "unknown", version: 999, passed: true, checks: full, helpEventIds: [], at: T0 }), /unknown activity\/version/i);
  assert.throws(() => createAtlasAttempt({ id: "fake", activityId: "atlas.html-document", version: 999, passed: true, checks: full, helpEventIds: [], at: T0 }), /unknown activity\/version/i);
  assert.throws(() => createAtlasAttempt({ id: "fake", activityId: "atlas.html-document", version: 1, passed: true, checks: [], helpEventIds: [], at: T0 }), /non-empty|missing check/i);
  assert.throws(() => createAtlasAttempt({ id: "fake", activityId: "atlas.html-document", version: 1, passed: true, checks: full.slice(1), helpEventIds: [], at: T0 }), /missing check/i);
  assert.throws(() => createAtlasAttempt({ id: "fake", activityId: "atlas.html-document", version: 1, passed: true, checks: [...full, { id: "made-up", ok: true }], helpEventIds: [], at: T0 }), /unknown check/i);
  assert.throws(() => createAtlasAttempt({ id: "fake", activityId: "atlas.html-document", version: 1, passed: true, checks: [...full, full[0]], helpEventIds: [], at: T0 }), /duplicate check/i);
  assert.throws(() => createAtlasAttempt({ id: "fake", activityId: "atlas.html-document", version: 1, passed: true, checks: full.map((c, i) => (i === 0 ? { ...c, ok: false } : c)), helpEventIds: [], at: T0 }), /passed/i);
  assert.throws(() => createAtlasAttempt({ id: "fake", activityId: "atlas.html-document", version: 1, passed: false, checks: full, helpEventIds: [], at: T0 }), /passed/i);
  assert.throws(() => createAtlasAttempt({ id: "fake", activityId: "atlas.html-document", version: 1, passed: true, checks: full.map((c) => ({ ...c, ok: "yes" })), helpEventIds: [], at: T0 }), /boolean/i);
  assert.throws(() => createAtlasAttempt({ id: "fake", activityId: "atlas.html-document", version: 1, passed: true, checks: full, helpEventIds: ["h1", "h1"], at: T0 }), /duplicate id/i);
  assert.throws(() => createAtlasHelpEvent({ id: "h", activityId: "unknown", version: 1, index: 1, at: T0 }), /unknown activity\/version/i);
  assert.throws(() => createAtlasHelpEvent({ id: "h", activityId: "atlas.html-document", version: 1, index: 4, at: T0 }), /between 1 and 3/i);
});

test("REVIEW01 contract: help events must belong to the same activity/version, precede the attempt, and no references may be orphaned", () => {
  const state = createAtlasState();
  const help = createAtlasHelpEvent({ id: "h1", activityId: "atlas.html-document", version: 1, index: 1, at: T0 });
  const attempt = createAtlasAttempt({ id: "a1", activityId: "atlas.html-document", version: 1, passed: true, checks: checksFor("atlas.html-document"), helpEventIds: ["h1"], at: T1 });
  state.helpEvents.push(help);
  state.attempts.push(attempt);
  assert.equal(validateAtlasState(state), true);
  assert.deepEqual(creditedSkills(state), { "web.html-structure.apply": { independent: false, withHelp: true, attempts: 1 } });

  assert.throws(() => validateAtlasState({ ...state, helpEvents: [], attempts: state.attempts }), /missing help event/i);
  assert.throws(() => validateAtlasState({ ...state, helpEvents: [{ ...help, activityId: "atlas.css-box-model" }] }), /another activity\/version/i);
  assert.throws(() => validateAtlasState({ ...state, helpEvents: [{ ...help, version: 2 }] }), /unknown activity\/version/i);
  assert.throws(() => validateAtlasState({ ...state, helpEvents: [{ ...help, at: "2026-12-18T12:00:02.000Z" }] }), /dated after/i);
  assert.throws(() => validateAtlasState({ ...state, helpEvents: [help, help] }), /duplicate help event id/i);
  assert.throws(() => validateAtlasState({ ...state, attempts: [attempt, attempt] }), /duplicate attempt id/i);
  assert.throws(() => validateAtlasState({ ...state, attempts: [{ ...attempt, outcome: "independent" }] }), /contradicts/i);
  const independent = createAtlasAttempt({ id: "a2", activityId: "atlas.html-document", version: 1, passed: true, checks: checksFor("atlas.html-document"), helpEventIds: [], at: T1 });
  const independentState = { ...createAtlasState(), attempts: [independent] };
  assert.deepEqual(creditedSkills(independentState), { "web.html-structure.apply": { independent: true, withHelp: false, attempts: 1 } });
  const failed = createAtlasAttempt({
    id: "a3",
    activityId: "atlas.html-document",
    version: 1,
    passed: false,
    checks: checksFor("atlas.html-document", 1, (list) => list.map((c, i) => (i === 0 ? { ...c, ok: false } : c))),
    helpEventIds: [],
    at: T1,
  });
  assert.deepEqual(creditedSkills({ ...createAtlasState(), attempts: [failed] }), {});
});

test("REVIEW01 contract: unknown historical references are preserved on import/merge but never credit skills", () => {
  const knownHelp = createAtlasHelpEvent({ id: "h1", activityId: "atlas.html-document", version: 1, index: 1, at: T0 });
  const knownAttempt = createAtlasAttempt({ id: "a1", activityId: "atlas.html-document", version: 1, passed: true, checks: checksFor("atlas.html-document"), helpEventIds: [], at: T1 });
  const futureState = {
    schema: ATLAS_STATE_SCHEMA,
    version: ATLAS_STATE_VERSION,
    javascript: createAtlasState().javascript,
    attempts: [
      {
        id: "future-attempt",
        activityId: "atlas.future-module",
        version: 2,
        evaluationRef: "atlas:atlas.future-module@2",
        at: T1,
        passed: true,
        checks: [{ id: "future-check", ok: true }],
        helpEventIds: [],
        outcome: "independent",
      },
    ],
    helpEvents: [],
    drafts: {},
  };
  assert.throws(() => validateAtlasState(futureState), /unknown activity\/version/i);
  assert.equal(validateAtlasState(futureState, { allowUnknownReferences: true }), true);
  assert.deepEqual(creditedSkills(futureState), {});
  const backup = { format: ATLAS_BACKUP_FORMAT, version: ATLAS_BACKUP_VERSION, exportedAt: T1, data: futureState };
  const parsed = parseAtlasBackup(backup);
  assert.equal(parsed.data.attempts[0].activityId, "atlas.future-module");
  const current = createAtlasState();
  current.helpEvents.push(knownHelp);
  current.attempts.push(knownAttempt);
  const preview = previewAtlasMerge(current, backup);
  assert.equal(preview.attempts.added, 1);
  assert.equal(preview.attempts.conflicts, 0);
  const merged = mergeAtlasBackup(current, backup);
  assert.ok(merged.state.attempts.some((a) => a.id === "future-attempt"), "unknown historical attempt preserved");
  assert.deepEqual(creditedSkills(merged.state), { "web.html-structure.apply": { independent: true, withHelp: false, attempts: 1 } });
  const exported = exportAtlasBackup(merged.state, T1, { allowUnknownReferences: true });
  assert.equal(exported.data.attempts.length, 2);
});

test("REVIEW01 contract: valid state round-trips, merge is idempotent and draft/attempt conflicts keep current", () => {
  const state = createAtlasState();
  state.drafts["atlas.html-document"] = { html: "<p>a</p>", css: "", updatedAt: T0 };
  state.attempts.push(createAtlasAttempt({ id: "a1", activityId: "atlas.html-document", version: 1, passed: true, checks: checksFor("atlas.html-document"), helpEventIds: [], at: T1 }));
  assert.equal(validateAtlasState(state), true);
  const backup = exportAtlasBackup(state, T1);
  assert.deepEqual(parseAtlasBackup(backup), backup);
  const first = mergeAtlasBackup(createAtlasState(), backup);
  assert.equal(first.report.totals.added, 2);
  const second = mergeAtlasBackup(first.state, backup);
  assert.equal(second.report.totals.added, 0);
  assert.equal(second.report.totals.duplicates, 2);
  assert.deepEqual(second.state, first.state);
  const changed = createAtlasState();
  changed.drafts["atlas.html-document"] = { html: "<p>current</p>", css: "", updatedAt: T0 };
  const merged = mergeAtlasBackup(changed, backup);
  assert.equal(merged.state.drafts["atlas.html-document"].html, "<p>current</p>");
  assert.equal(merged.report.totals.conflicts, 1);
  assert.throws(() => validateAtlasState({ ...state, drafts: { x: { html: "a", css: "", updatedAt: "bad" } } }), /draft date/i);
  assert.throws(() => validateAtlasState({ ...state, version: 3 }), /unsupported version/i);
  assert.throws(() => parseAtlasBackup({ ...backup, version: 3 }), /unsupported version/i);
});
