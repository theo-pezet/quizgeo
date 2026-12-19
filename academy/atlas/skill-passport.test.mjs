// ATLAS SKILL PASSPORT 01 — formal evaluation policy and durable passport
// projection. Pure, synthetic facts only; no learner data, no browser storage.
import test from "node:test";
import assert from "node:assert/strict";
import {
  ATLAS_CREDIT_GATE_CHECKS,
  ATLAS_EVIDENCE_POLICY,
  ATLAS_EVALUATION_REFERENTIALS,
  ATLAS_SKILL_STATUS_LABELS,
  atlasEvidence,
  creditedSkills,
  createAtlasAttempt,
  createAtlasHelpEvent,
  createAtlasState,
  exportAtlasBackup,
  getReferential,
  mergeAtlasBackup,
  parseAtlasBackup,
} from "./contract.mjs";
import { ATLAS_PROJECT, ATLAS_SKILLS, ATLAS_WORK_ITEMS, atlasSkillIdsForWork } from "./content.mjs";
import { checksForWork } from "./checks.mjs";
import { createAtlasMemoryStore } from "./storage.mjs";

const T0 = "2026-12-19T09:00:00.000Z";
const T1 = "2026-12-19T10:00:00.000Z";
const T2 = "2026-12-19T11:00:00.000Z";

function checksFor(activityId, fail = []) {
  const bad = new Set(fail);
  return getReferential(activityId, 1).checks.map((id) => ({ id, ok: !bad.has(id) }));
}

function addAttempt(state, { id, activityId, fail = [], help = false, at = T1 }) {
  let helpEventIds = [];
  if (help) {
    const event = createAtlasHelpEvent({ id: `help-${id}`, activityId, version: 1, index: 1, at: T0 });
    state.helpEvents.push(event);
    helpEventIds = [event.id];
  }
  const checks = checksFor(activityId, fail);
  const attempt = createAtlasAttempt({
    id,
    activityId,
    version: 1,
    passed: checks.every((c) => c.ok),
    checks,
    helpEventIds,
    at,
  });
  state.attempts.push(attempt);
  return attempt;
}

test("ATLAS PASSPORT policy: frozen referentials map every non-gate check to exactly one skill and gate every credit", () => {
  assert.equal(ATLAS_EVIDENCE_POLICY.id, "atlas@1");
  assert.equal(ATLAS_EVIDENCE_POLICY.version, 1);
  assert.equal(ATLAS_EVIDENCE_POLICY.retentionClaim, false);
  assert.match(ATLAS_EVIDENCE_POLICY.creditRule, /partially successful project/i);
  assert.match(ATLAS_EVIDENCE_POLICY.executionRule, /preview|draft/i);
  assert.match(ATLAS_EVIDENCE_POLICY.retentionRule, /not claimed|not enough/i);
  assert.deepEqual(Object.keys(ATLAS_SKILL_STATUS_LABELS), ["none", "not-yet", "with-help", "independent"]);
  assert.equal("retained" in ATLAS_SKILL_STATUS_LABELS, false, "no retention status is invented");
  assert.deepEqual([...ATLAS_CREDIT_GATE_CHECKS], ["document-structure", "css-contradictions", "safe-content"]);

  for (const work of ATLAS_WORK_ITEMS) {
    const ref = getReferential(work.id, work.version);
    assert.ok(ref, work.id);
    assert.ok(Object.isFrozen(ref.skillChecks), work.id);
    assert.deepEqual(Object.keys(ref.skillChecks), [...ref.skills], `${work.id}: one frozen check map per skill`);
    assert.deepEqual([...ref.skills], [...atlasSkillIdsForWork(work)], work.id);
    assert.deepEqual([...ref.checks], [...checksForWork(work.id).map((c) => c.id), "safe-content"], work.id);
    for (const gate of ATLAS_CREDIT_GATE_CHECKS) assert.ok(ref.checks.includes(gate), `${work.id} missing gate ${gate}`);
    const owners = new Map();
    for (const [skill, ids] of Object.entries(ref.skillChecks)) {
      assert.ok(ATLAS_SKILLS[skill], `${work.id}: unknown skill ${skill}`);
      assert.ok(Object.isFrozen(ids) && ids.length > 0, `${work.id}/${skill}: mapping frozen and non-empty`);
      for (const id of ids) {
        assert.ok(ref.checks.includes(id), `${work.id}/${skill}: unknown check ${id}`);
        assert.ok(!ATLAS_CREDIT_GATE_CHECKS.includes(id), `${work.id}/${skill}: gates are recorded separately`);
        assert.ok(!owners.has(id), `${work.id}: check ${id} mapped twice`);
        owners.set(id, skill);
      }
    }
    const specific = ref.checks.filter((id) => !ATLAS_CREDIT_GATE_CHECKS.includes(id));
    assert.deepEqual([...owners.keys()].sort(), [...specific].sort(), `${work.id}: every specific check mapped exactly once`);
  }
  assert.equal(Object.keys(ATLAS_EVALUATION_REFERENTIALS).length, ATLAS_WORK_ITEMS.length);
});

test("ATLAS PASSPORT evidence: absence, failure, assisted success and independent success are distinct; drafts/runs never credit", () => {
  const empty = createAtlasState();
  const untouched = atlasEvidence(empty);
  assert.equal(untouched.attempts.length, 0);
  assert.equal(untouched.retention.assessed, false);
  assert.equal(untouched.retention.label, "Retention not assessed yet");
  for (const skill of Object.keys(ATLAS_SKILLS)) {
    assert.equal(untouched.skills[skill].status, "none");
    assert.equal(untouched.skills[skill].label, "Not practised yet");
    assert.deepEqual(
      [untouched.skills[skill].independent, untouched.skills[skill].withHelp, untouched.skills[skill].notYet, untouched.skills[skill].attempts],
      [0, 0, 0, 0],
    );
  }
  assert.deepEqual(creditedSkills(empty), {});

  // A saved draft (even a complete one) is not evidence.
  const draftOnly = createAtlasState();
  draftOnly.drafts["atlas.html-document"] = { html: "<!doctype html><html lang='en'>…</html>", css: "", updatedAt: T1 };
  assert.equal(atlasEvidence(draftOnly).attempts.length, 0);
  assert.deepEqual(creditedSkills(draftOnly), {});
  assert.equal(atlasEvidence(draftOnly).skills["web.html-structure.apply"].status, "none");

  // Failed attempt: attempted, not yet complete, no credit.
  const failed = createAtlasState();
  addAttempt(failed, { id: "a-fail", activityId: "atlas.html-document", fail: ["title"] });
  assert.deepEqual(creditedSkills(failed), {});
  const failedEvidence = atlasEvidence(failed);
  const structureFailed = failedEvidence.skills["web.html-structure.apply"];
  assert.equal(structureFailed.status, "not-yet");
  assert.equal(structureFailed.label, "Not yet complete");
  assert.deepEqual([structureFailed.independent, structureFailed.withHelp, structureFailed.notYet, structureFailed.attempts], [0, 0, 1, 1]);
  assert.equal(failedEvidence.skills["web.css-selectors.apply"].status, "none", "unrelated skill stays unpractised");
  assert.equal(failedEvidence.attempts[0].outcomeLabel, "Not yet complete");
  assert.deepEqual(failedEvidence.attempts[0].creditedSkills, []);

  // Assisted success: solved with guidance only, never independent.
  const helped = createAtlasState();
  addAttempt(helped, { id: "a-help", activityId: "atlas.html-document", help: true });
  assert.deepEqual(creditedSkills(helped), { "web.html-structure.apply": { independent: false, withHelp: true, attempts: 1 } });
  const helpedEvidence = atlasEvidence(helped);
  assert.equal(helpedEvidence.skills["web.html-structure.apply"].status, "with-help");
  assert.equal(helpedEvidence.skills["web.html-structure.apply"].label, "Solved with guidance");
  assert.deepEqual([helpedEvidence.skills["web.html-structure.apply"].independent, helpedEvidence.skills["web.html-structure.apply"].withHelp], [0, 1]);
  assert.equal(helpedEvidence.attempts[0].helpCount, 1);
  assert.deepEqual(helpedEvidence.attempts[0].credits, { "web.html-structure.apply": "with-help" });

  // Independent success after a failed and a helped attempt: status rises and both success kinds remain counted.
  const independent = createAtlasState();
  addAttempt(independent, { id: "a-fail", activityId: "atlas.html-document", fail: ["title"], at: T0 });
  addAttempt(independent, { id: "a-help", activityId: "atlas.html-document", help: true, at: T1 });
  addAttempt(independent, { id: "a-own", activityId: "atlas.html-document", at: T2 });
  const ownEvidence = atlasEvidence(independent);
  const structureOwn = ownEvidence.skills["web.html-structure.apply"];
  assert.equal(structureOwn.status, "independent");
  assert.equal(structureOwn.label, "Solved on your own");
  assert.deepEqual([structureOwn.independent, structureOwn.withHelp, structureOwn.notYet, structureOwn.attempts], [1, 1, 1, 3]);
  assert.deepEqual(creditedSkills(independent), { "web.html-structure.apply": { independent: true, withHelp: true, attempts: 2 } });
  assert.equal(ownEvidence.attempts.length, 3);
  // Later failure does not erase a past independent success.
  addAttempt(independent, { id: "a-later-fail", activityId: "atlas.html-document", fail: ["viewport"], at: T2 });
  assert.equal(atlasEvidence(independent).skills["web.html-structure.apply"].status, "independent");
});

test("ATLAS PASSPORT evidence: partial project credits only mapped skills, never all six; failed gates credit none", () => {
  const projectRef = getReferential(ATLAS_PROJECT.id, 1);
  assert.equal(projectRef.skills.length, 6);

  const partial = createAtlasState();
  addAttempt(partial, { id: "p-partial", activityId: ATLAS_PROJECT.id, fail: ["heading-hierarchy"] });
  const partialEvidence = atlasEvidence(partial);
  assert.equal(partialEvidence.attempts[0].outcomeLabel, "Not yet complete");
  assert.equal(partialEvidence.attempts[0].passedChecks, projectRef.checks.length - 1);
  assert.deepEqual(partialEvidence.attempts[0].creditedSkills.sort(), projectRef.skills.filter((s) => s !== "web.html-headings.apply").sort());
  assert.equal(partialEvidence.skills["web.html-headings.apply"].status, "not-yet");
  assert.equal(partialEvidence.skills["web.html-headings.apply"].independent, 0);
  for (const skill of projectRef.skills.filter((s) => s !== "web.html-headings.apply")) {
    assert.equal(partialEvidence.skills[skill].status, "independent", skill);
    assert.equal(partialEvidence.skills[skill].independent, 1, skill);
  }
  assert.equal(partialEvidence.totals.skillsCredited, 5, "partial project must not credit all six skills");
  assert.equal(Object.keys(creditedSkills(partial)).length, 5);
  assert.ok(!("web.html-headings.apply" in creditedSkills(partial)));

  // A partial project with help credits only demonstrated skills, all with guidance.
  const partialHelp = createAtlasState();
  addAttempt(partialHelp, { id: "p-partial-help", activityId: ATLAS_PROJECT.id, fail: ["accessibility"], help: true });
  const partialHelpCredits = creditedSkills(partialHelp);
  assert.equal(Object.keys(partialHelpCredits).length, 5);
  assert.ok(!("web.html-accessibility.apply" in partialHelpCredits));
  for (const [skill, entry] of Object.entries(partialHelpCredits)) {
    assert.equal(entry.withHelp, true, skill);
    assert.equal(entry.independent, false, skill);
  }

  // Every global gate blocks all credit, even when all skill-specific checks pass.
  for (const gate of ATLAS_CREDIT_GATE_CHECKS) {
    const blocked = createAtlasState();
    addAttempt(blocked, { id: `p-gate-${gate}`, activityId: ATLAS_PROJECT.id, fail: [gate] });
    assert.deepEqual(creditedSkills(blocked), {}, `gate ${gate} must block all credit`);
    const ev = atlasEvidence(blocked);
    assert.equal(ev.totals.skillsCredited, 0, gate);
    assert.equal(ev.totals.skillsPractised, 6, gate);
    for (const skill of projectRef.skills) {
      assert.equal(ev.skills[skill].status, "not-yet", `${gate}/${skill}`);
      assert.equal(ev.skills[skill].notYet, 1);
    }
  }

  // A complete project credits all six skills and records its real check total.
  const complete = createAtlasState();
  addAttempt(complete, { id: "p-complete", activityId: ATLAS_PROJECT.id });
  const completeEvidence = atlasEvidence(complete);
  assert.equal(completeEvidence.skills["web.html-headings.apply"].status, "independent");
  assert.equal(completeEvidence.totals.skillsCredited, 6);
  assert.equal(completeEvidence.attempts[0].passedChecks, projectRef.checks.length);
  assert.equal(completeEvidence.attempts[0].outcomeLabel, "Solved on your own");
});

test("ATLAS PASSPORT evidence: retention is never claimed from Module 0, even after activity and project successes", () => {
  const state = createAtlasState();
  addAttempt(state, { id: "a-own", activityId: "atlas.html-document", at: T0 });
  addAttempt(state, { id: "p-own", activityId: ATLAS_PROJECT.id, at: T2 });
  const ev = atlasEvidence(state);
  assert.equal(ATLAS_EVIDENCE_POLICY.retentionClaim, false);
  assert.equal(ev.retention.assessed, false);
  assert.equal(ev.retention.label, "Retention not assessed yet");
  assert.match(ev.retention.reason, /not enough distinct|not claimed/i);
  for (const skill of Object.values(ev.skills)) {
    assert.notEqual(skill.status, "retained");
    assert.equal(skill.retention.assessed, false);
    assert.equal(skill.retention.label, "Retention not assessed yet");
    assert.doesNotMatch(skill.label, /retained/i);
  }
  assert.equal(ev.skills["web.html-structure.apply"].status, "independent");
  assert.equal(ev.skills["web.html-structure.apply"].independent, 2);
});

test("ATLAS PASSPORT evidence: unknown historical references stay visible, never credit, and create no retention", () => {
  const state = createAtlasState();
  addAttempt(state, { id: "known", activityId: "atlas.html-document", help: true, at: T1 });
  state.attempts.push({
    id: "future",
    activityId: "atlas.future-module",
    version: 2,
    evaluationRef: "atlas:atlas.future-module@2",
    at: T2,
    passed: true,
    checks: [{ id: "future-check", ok: true }],
    helpEventIds: [],
    outcome: "independent",
  });
  const before = atlasEvidence(state);
  assert.equal(before.unresolved.length, 1);
  assert.equal(before.unresolved[0].evaluationRef, "atlas:atlas.future-module@2");
  assert.equal(before.attempts.length, 2);
  const future = before.attempts.find((a) => a.id === "future");
  assert.equal(future.known, false);
  assert.equal(future.outcome, "unresolved");
  assert.match(future.outcomeLabel, /not recognised.*not credited/i);
  assert.deepEqual(future.creditedSkills, []);
  assert.equal(before.totals.unresolved, 1);
  assert.equal(before.totals.skillsCredited, 1, "unknown reference adds no credited skill");
  assert.deepEqual(creditedSkills(state), { "web.html-structure.apply": { independent: false, withHelp: true, attempts: 1 } });
  assert.equal(Object.values(before.skills).some((entry) => entry.status === "retained"), false);
});

test("ATLAS PASSPORT backup integrity: native round-trip, idempotent double import and conflicts keep evidence and current facts", () => {
  const state = createAtlasState();
  addAttempt(state, { id: "a-help", activityId: "atlas.html-document", help: true, at: T0 });
  addAttempt(state, { id: "a-partial", activityId: ATLAS_PROJECT.id, fail: ["heading-hierarchy"], at: T1 });
  const originalEvidence = atlasEvidence(state);
  const backup = exportAtlasBackup(state, T2);
  assert.deepEqual(parseAtlasBackup(backup), backup);

  // Restore into a blank state and import twice: no duplicate attribution.
  const first = mergeAtlasBackup(createAtlasState(), backup);
  assert.equal(first.report.totals.added, state.attempts.length + state.helpEvents.length);
  assert.deepEqual(atlasEvidence(first.state), originalEvidence);
  const firstCredits = structuredClone(creditedSkills(first.state));
  const second = mergeAtlasBackup(first.state, backup);
  assert.equal(second.report.totals.added, 0);
  assert.ok(second.report.totals.duplicates >= state.attempts.length + state.helpEvents.length);
  assert.deepEqual(second.state, first.state);
  assert.deepEqual(atlasEvidence(second.state), originalEvidence);
  assert.deepEqual(creditedSkills(second.state), firstCredits, "double import must not double attribution");

  // Conflict: the current failed attempt is kept even though the incoming
  // backup has a passing attempt with the same id. The incoming passing
  // conflict must not credit anything; a genuinely new attempt still counts.
  const current = createAtlasState();
  addAttempt(current, { id: "conflict-1", activityId: "atlas.html-document", fail: ["title"], at: T0 });
  const incoming = exportAtlasBackup(
    (() => {
      const s = createAtlasState();
      addAttempt(s, { id: "conflict-1", activityId: "atlas.html-document", at: T1 });
      addAttempt(s, { id: "new-2", activityId: "atlas.css-selectors", at: T2 });
      return s;
    })(),
    T2,
  );
  const merged = mergeAtlasBackup(current, incoming);
  assert.equal(merged.report.attempts.conflicts, 1);
  assert.equal(merged.report.attempts.added, 1);
  const keptConflict = merged.state.attempts.find((a) => a.id === "conflict-1");
  assert.equal(keptConflict.passed, false, "current conflicting attempt kept");
  const mergedEvidence = atlasEvidence(merged.state);
  assert.equal(mergedEvidence.skills["web.html-structure.apply"].status, "not-yet");
  assert.equal(mergedEvidence.skills["web.html-structure.apply"].withHelp, 0);
  assert.equal(mergedEvidence.skills["web.html-structure.apply"].independent, 0);
  assert.equal(mergedEvidence.skills["web.css-selectors.apply"].status, "independent");
  assert.equal(mergedEvidence.skills["web.css-selectors.apply"].independent, 1);
});

test("ATLAS PASSPORT honesty: unconfirmed optimistic memory attempts are not in the confirmed snapshot or passport", async () => {
  const store = createAtlasMemoryStore({ problem: Error("Synthetic unavailable IndexedDB"), now: () => T2 });
  const attempt = createAtlasAttempt({
    id: "unsaved-check",
    activityId: "atlas.html-document",
    version: 1,
    passed: true,
    checks: checksFor("atlas.html-document"),
    helpEventIds: [],
    at: T2,
  });
  const res = await store.saveCheck({
    activityId: "atlas.html-document",
    html: "<!doctype html><html lang='en'>…</html>",
    css: "",
    attempt,
    at: T2,
  });
  assert.equal(res.ok, false);
  assert.equal(store.doc.attempts.length, 1, "the editor's optimistic in-memory document may show the attempt");
  assert.equal(store.confirmedSnapshot().attempts.length, 0, "failed storage write is not confirmed");
  assert.deepEqual(atlasEvidence(store.confirmedSnapshot()).skills["web.html-structure.apply"].status, "none");
  assert.equal(creditedSkills(store.confirmedSnapshot())["web.html-structure.apply"], undefined);
  assert.equal(atlasEvidence(store.confirmedSnapshot()).skills["web.html-structure.apply"].label, "Not practised yet");
});
