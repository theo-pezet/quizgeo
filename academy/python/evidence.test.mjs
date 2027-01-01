import test from "node:test";
import assert from "node:assert/strict";
import { pythonEvidence, nextActivity, reviewPlan, PY_POLICY, PY_POLICY_V1 } from "./evidence.mjs";
import { exerciseById } from "./content/index.mjs";
import { REFERENTIALS } from "./referentials.mjs";
import { openPythonStore, exportBackup, mergeBackup } from "./store.mjs";

const day = (d, h = 10) => new Date(Date.UTC(2026, 11, 1 + d, h)).toISOString();
let n = 0;
const data = () => ({ schema: "skilltrail.python", version: 1, exercises: {}, attempts: [], help: [] });
const attempt = (d, ex, at, passedTests, failed = [], seed = 1) => d.attempts.push({ id: "a" + ++n, exerciseId: ex, version: 1, at, seed, mode: "tests", passed: passedTests.length, total: passedTests.length + failed.length, ok: !failed.length && passedTests.length > 0, passedTests, failed });
const help = (d, ex, at, type) => d.help.push({ id: "h" + ++n, exerciseId: ex, type, at });
const reset = (d, ex, at) => ((d.exercises[ex] ??= { head: "r" + n, revisions: [] }).revisions.push({ id: "r" + ++n, at, kind: "reset", code: "" }));
const ALL_CTR = ["test_ctr_value", "test_printed"];

test("a passing test shows only the skill its objective names", () => {
  const d = data();
  attempt(d, "py0.ctr", day(0), ["test_printed"], ["test_ctr_value"]);
  const ev = pythonEvidence(d, exerciseById);
  assert.equal(ev["python.python-programs.write"].status, "independent");
  assert.equal(ev["python.arithmetic-operators.write"].status, "none", "the failed objective is not shown");
});

test("help is contextual and expires only after a reset and the window", () => {
  const d = data();
  help(d, "py0.pacing", day(0), "solution");
  attempt(d, "py0.pacing", day(0, 11), ["test_example", "test_exact_weeks", "test_new_data"]);
  let ev = pythonEvidence(d, exerciseById);
  assert.equal(ev["python.arithmetic-operators.write"].status, "with-help");
  // Help on ANOTHER exercise does not taint this one.
  attempt(d, "py0.ctr", day(1), ALL_CTR);
  ev = pythonEvidence(d, exerciseById);
  assert.equal(ev["python.arithmetic-operators.write"].status, "independent");
  // Same exercise, reset, but within the window: still with help.
  const e = data();
  help(e, "py0.pacing", day(0), "solution");
  reset(e, "py0.pacing", day(2));
  attempt(e, "py0.pacing", day(2, 12), ["test_example", "test_exact_weeks", "test_new_data"]);
  assert.equal(pythonEvidence(e, exerciseById)["python.arithmetic-operators.write"].proofs[0].level, "solution");
  // Policy 2: a reset and a week do NOT turn a seen solution into an
  // independent proof on that exercise (it would be memory of the solution).
  reset(e, "py0.pacing", day(9));
  attempt(e, "py0.pacing", day(9, 12), ["test_example", "test_exact_weeks", "test_new_data"]);
  assert.equal(pythonEvidence(e, exerciseById)["python.arithmetic-operators.write"].proofs.at(-1).level, "solution");
  assert.equal(pythonEvidence(e, exerciseById)["python.arithmetic-operators.write"].status, "with-help");
  // The same records read with policy 1 (history): it expired then.
  assert.equal(pythonEvidence(e, exerciseById, PY_POLICY_V1)["python.arithmetic-operators.write"].proofs.at(-1).level, "independent");
  // Hints still expire after a reset and the window.
  const h = data();
  help(h, "py0.pacing", day(0), "hint-1");
  reset(h, "py0.pacing", day(9));
  attempt(h, "py0.pacing", day(9, 12), ["test_example", "test_exact_weeks", "test_new_data"]);
  assert.equal(pythonEvidence(h, exerciseById)["python.arithmetic-operators.write"].proofs.at(-1).level, "independent");
});

test("reviews: another activity, an honest message when there are too few, and reset + 7 days on one exercise is never retention", () => {
  const d = data();
  help(d, "py0.by-channel", day(0), "solution");
  attempt(d, "py0.by-channel", day(0, 11), ["test_example", "test_empty", "test_new_data"]);
  for (const k of [9, 20, 40]) {
    reset(d, "py0.by-channel", day(k));
    attempt(d, "py0.by-channel", day(k, 12), ["test_example", "test_empty", "test_new_data"]);
  }
  let ev = pythonEvidence(d, exerciseById);
  assert.notEqual(ev["python.dictionaries.write"].status, "retained");
  assert.equal(ev["python.dictionaries.write"].status, "with-help");
  const plan = reviewPlan("python.dictionaries.write", ev, exerciseById, Date.parse(day(41)), PY_POLICY, new Set(["py0.by-channel"]));
  assert.ok(plan.enoughForRetention && plan.candidates.length >= 1);
  assert.ok(!plan.candidates.some((c) => c.id === "py0.by-channel"), "its solution was seen: not offered again");
  // A review on another activity, on one's own, recorded with its context.
  const other = plan.candidates.find((c) => c.id !== "py0.by-channel");
  const tests = [...other.tests.matchAll(/^def (test_\w+)\(/gm)].map((m) => m[1]);
  d.attempts.push({ id: "rv1", exerciseId: other.id, version: other.version, at: day(41), seed: 3, mode: "tests", passed: tests.length, total: tests.length, ok: true, passedTests: tests, failed: [], context: { review: "python.dictionaries.write" } });
  ev = pythonEvidence(d, exerciseById);
  assert.equal(ev["python.dictionaries.write"].status, "independent");
  assert.equal(ev["python.dictionaries.write"].reviews, 1);
  assert.equal(ev["python.dictionaries.write"].firstSuccess.exerciseId, "py0.by-channel");
  // A skill practised by a single activity says so.
  const single = Object.keys(ev).find((sk) => reviewPlan(sk, ev, exerciseById).activities === 1);
  if (single) assert.match(reviewPlan(single, ev, exerciseById).message, /not enough to check retention/);
});

test("the same code passing again is a generalisation, not a new proof; retention needs another activity after the interval", () => {
  const d = data();
  attempt(d, "py0.by-channel", day(0), ["test_example", "test_empty", "test_new_data"], [], 1);
  attempt(d, "py0.by-channel", day(10), ["test_example", "test_empty", "test_new_data"], [], 2);
  let ev = pythonEvidence(d, exerciseById)["python.dictionaries.write"];
  assert.equal(ev.status, "independent");
  assert.equal(ev.generalisations, 1);
  assert.equal(ev.proofs.length, 1);
  // Another activity, but too soon: not retained.
  attempt(d, "py0.channel-summary", day(3), ["test_search", "test_new_data"], ["test_no_conversions"]);
  assert.equal(pythonEvidence(d, exerciseById)["python.dictionaries.write"].status, "independent");
  // Another activity a week later: retained.
  attempt(d, "py1.urls", day(20), ["test_example"], []); // unrelated skill
  attempt(d, "py2.missing-keys", day(4), ["test_missing_key"], []);
  const e = data();
  attempt(e, "py0.by-channel", day(0), ["test_example", "test_empty", "test_new_data"]);
  attempt(e, "py0.channel-summary", day(8), ["test_search", "test_new_data"], ["test_no_conversions"]);
  ev = pythonEvidence(e, exerciseById)["python.dictionaries.write"];
  assert.equal(ev.status, "retained");
});

test("questions are evidence per question; old records without passedTests are kept but not read", () => {
  const d = data();
  d.attempts.push({ id: "q1", exerciseId: "py2.traceback", version: 1, at: day(0), seed: 0, mode: "questions", passed: 2, total: 3, ok: false, passedTests: ["q_line", "q_type"], failed: ["q_cause"] });
  d.attempts.push({ id: "old", exerciseId: "py0.ctr", version: 1, at: day(0), seed: 1, passed: 2, total: 2, ok: true });
  const ev = pythonEvidence(d, exerciseById);
  assert.equal(ev["python.reading-tracebacks.read"].status, "independent");
  assert.equal(ev["python.reading-tracebacks.debug"].status, "none");
  assert.equal(ev["python.arithmetic-operators.write"].status, "none");
});

test("next activity: another exercise for the same skill, after the interval for retention", () => {
  const d = data();
  attempt(d, "py0.by-channel", day(0), ["test_example", "test_empty", "test_new_data"]);
  const ev = pythonEvidence(d, exerciseById);
  const next = nextActivity("python.dictionaries.write", ev, exerciseById, Date.parse(day(2)));
  assert.notEqual(next.exercise.id, "py0.by-channel");
  assert.equal(next.reason, "retention");
  assert.equal(next.ready, false);
  assert.equal(nextActivity("python.dictionaries.write", ev, exerciseById, Date.parse(day(8))).ready, true);
  assert.equal(PY_POLICY.version, 2);
});

// CP-003 reproduction (before the referential fix): this test must FAIL on the
// old code because the historical attempt is re-read from the current tests.
test("CP-003 reproduction: a later test added to an exercise keeps the historical proof", () => {
  const d = data();
  attempt(d, "py0.ctr", day(0), ALL_CTR);
  assert.equal(pythonEvidence(d, exerciseById)["python.arithmetic-operators.write"].status, "independent");
  const futureExercises = {
    ...exerciseById,
    "py0.ctr": {
      ...exerciseById["py0.ctr"],
      tests: exerciseById["py0.ctr"].tests + '\ndef test_future_extra():\n    """A test added by a later revision."""\n    assert True\n',
    },
  };
  const future = pythonEvidence(d, futureExercises);
  assert.equal(future["python.arithmetic-operators.write"].status, "independent", "the historical v1 attempt must keep its v1 proof");
});

const refsWithV2 = {
  ...REFERENTIALS,
  "py0.ctr@2": { ...REFERENTIALS["py0.ctr@1"], test_future_extra: "python.python-programs.write" },
};

test("CP-003: a v1 attempt keeps its v1 proof when a v2 referential adds a test; a new v2 attempt is read with v2", () => {
  const d = data();
  attempt(d, "py0.ctr", day(0), ALL_CTR); // legacy v1 attempt, no evaluationRef
  let ev = pythonEvidence(d, exerciseById, PY_POLICY, refsWithV2);
  assert.equal(ev["python.arithmetic-operators.write"].status, "independent");
  assert.equal(ev["python.python-programs.write"].proofs[0].version, 1);
  assert.equal(ev["python.python-programs.write"].proofs[0].reference, "py0.ctr@1");
  // v2 adds test_future_extra to python-programs: a partial v2 attempt must not earn that skill.
  reset(d, "py0.ctr", day(1));
  d.attempts.push({ id: "v2-partial", exerciseId: "py0.ctr", version: 2, evaluationRef: "py0.ctr@2", at: day(1, 11), seed: 2, mode: "tests", passed: 2, total: 3, ok: false, passedTests: ALL_CTR, failed: ["test_future_extra"] });
  ev = pythonEvidence(d, exerciseById, PY_POLICY, refsWithV2);
  assert.equal(ev["python.python-programs.write"].proofs.some((p) => p.version === 2), false);
  assert.equal(ev["python.python-programs.write"].proofs[0].version, 1, "the old v1 proof is still there");
  // A complete v2 attempt earns v2; the v1 proof is still kept alongside it.
  d.attempts.push({ id: "v2-complete", exerciseId: "py0.ctr", version: 2, evaluationRef: "py0.ctr@2", at: day(1, 12), seed: 3, mode: "tests", passed: 3, total: 3, ok: true, passedTests: [...ALL_CTR, "test_future_extra"], failed: [] });
  ev = pythonEvidence(d, exerciseById, PY_POLICY, refsWithV2);
  assert.deepEqual(ev["python.python-programs.write"].proofs.map((p) => p.version), [1, 2]);
  assert.equal(ev["python.arithmetic-operators.write"].proofs.some((p) => p.version === 1), true);
});

test("CP-003: changing a skill objective does not transfer the historical proof", () => {
  const refs = {
    "demo@1": { test_old: "python.arithmetic-operators.write" },
    "demo@2": { test_old: "python.python-programs.write" },
  };
  const d = data();
  d.attempts.push({ id: "v1", exerciseId: "demo", version: 1, at: day(0), seed: 1, mode: "tests", passed: 1, total: 1, ok: true, passedTests: ["test_old"], failed: [] });
  let ev = pythonEvidence(d, {}, PY_POLICY, refs);
  assert.equal(ev["python.arithmetic-operators.write"].status, "independent");
  assert.equal(ev["python.python-programs.write"].status, "none");
  reset(d, "demo", day(1));
  d.attempts.push({ id: "v2", exerciseId: "demo", version: 2, evaluationRef: "demo@2", at: day(1, 11), seed: 2, mode: "tests", passed: 1, total: 1, ok: true, passedTests: ["test_old"], failed: [] });
  ev = pythonEvidence(d, {}, PY_POLICY, refs);
  assert.equal(ev["python.arithmetic-operators.write"].proofs.length, 1, "the old proof stays on the old skill");
  assert.equal(ev["python.arithmetic-operators.write"].proofs[0].version, 1);
  assert.equal(ev["python.python-programs.write"].proofs.length, 1, "the new attempt counts on the new skill");
  assert.equal(ev["python.python-programs.write"].proofs[0].version, 2);
  assert.equal(ev["python.python-programs.write"].proofs[0].reference, "demo@2");
});

test("CP-003: assisted and independent v1 proofs keep their level under the policies and v2 referentials", () => {
  const d = data();
  help(d, "py0.ctr", day(0), "hint-1");
  attempt(d, "py0.ctr", day(0, 11), ALL_CTR);
  attempt(d, "py0.pacing", day(1), ["test_example", "test_exact_weeks", "test_new_data"]);
  for (const policy of [PY_POLICY, PY_POLICY_V1]) {
    const ev = pythonEvidence(d, exerciseById, policy, refsWithV2);
    const proofs = ev["python.arithmetic-operators.write"].proofs;
    assert.equal(proofs.find((p) => p.exerciseId === "py0.ctr").level, "hints");
    assert.equal(proofs.find((p) => p.exerciseId === "py0.pacing").level, "independent");
    assert.equal(ev["python.arithmetic-operators.write"].status, "independent");
    assert.deepEqual(ev.unresolved, []);
  }
});

test("CP-003: an unknown historical reference or skill is reported and never counted", () => {
  const d = data();
  d.attempts.push({ id: "ghost-declared", exerciseId: "ghost", version: 9, evaluationRef: "ghost@9", at: day(0), seed: 1, mode: "tests", passed: 1, total: 1, ok: true, passedTests: ["t"], failed: [] });
  d.attempts.push({ id: "ghost-legacy", exerciseId: "ghost2", version: 3, at: day(1), seed: 1, mode: "tests", passed: 1, total: 1, ok: true, passedTests: ["t"], failed: [] });
  const ev = pythonEvidence(d, exerciseById);
  assert.equal(Object.prototype.propertyIsEnumerable.call(ev, "unresolved"), false);
  assert.deepEqual(ev.unresolved.map((x) => x.reason), ["unknown-reference", "unknown-reference"]);
  assert.deepEqual(ev.unresolved.map((x) => x.reference), ["ghost@9", "ghost2@3"]);
  assert.ok(Object.keys(ev).every((k) => k.startsWith("python.")));
  assert.ok(Object.values(ev).every((x) => x.status === "none"));
  const refsWeird = { "weird@1": { test_x: "python.retired.write" } };
  const d2 = data();
  d2.attempts.push({ id: "weird", exerciseId: "weird", version: 1, evaluationRef: "weird@1", at: day(0), seed: 1, mode: "tests", passed: 1, total: 1, ok: true, passedTests: ["test_x"], failed: [] });
  const ev2 = pythonEvidence(d2, {}, PY_POLICY, refsWeird);
  assert.equal(ev2.unresolved.length, 1);
  assert.equal(ev2.unresolved[0].reason, "unknown-skill");
  assert.deepEqual(ev2.unresolved[0].skills, ["python.retired.write"]);
});

test("CP-003: export/import keeps evaluationRef, and old backups resolve legacy attempts through the frozen v1 referential", () => {
  const mem = () => {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
  };
  const a = openPythonStore(mem(), { now: () => day(0) });
  const made = a.attempt("py0.ctr", 1, 1, [{ name: "test_ctr_value", ok: true }], "tests", null, "py0.ctr@1");
  assert.equal(made.evaluationRef, "py0.ctr@1");
  const exported = JSON.stringify(exportBackup(a));
  const b = openPythonStore(mem(), { now: () => day(1) });
  mergeBackup(b, exported);
  assert.equal(b.data.attempts[0].evaluationRef, "py0.ctr@1");
  assert.equal(pythonEvidence(b.data, exerciseById)["python.arithmetic-operators.write"].status, "independent");
  const again = mergeBackup(b, exported);
  assert.equal(again.duplicates, 1);
  assert.equal(b.data.attempts.length, 1);
  // An old backup (format version 1, attempt without evaluationRef) is accepted unchanged.
  const legacy = { id: "legacy-v1", exerciseId: "py0.ctr", version: 1, at: day(0), seed: 1, mode: "tests", passed: 1, total: 1, ok: true, passedTests: ["test_ctr_value"], failed: [] };
  const oldBackup = JSON.stringify({ format: "skilltrail.python.backup", version: 1, notice: "old", exportedAt: day(0), data: { schema: "skilltrail.python", version: 1, exercises: {}, attempts: [legacy], help: [] } });
  const c = openPythonStore(mem(), { now: () => day(1) });
  mergeBackup(c, oldBackup);
  assert.equal("evaluationRef" in c.data.attempts[0], false);
  assert.equal(pythonEvidence(c.data, exerciseById)["python.arithmetic-operators.write"].status, "independent");
  const exportedC = JSON.parse(JSON.stringify(exportBackup(c)));
  assert.equal(exportedC.data.attempts[0].evaluationRef, undefined);
});

test("CP-003: the same attempt id with another referential is a conflict, not a silent merge", () => {
  const mem = () => {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
  };
  const a = openPythonStore(mem(), { now: () => day(0) });
  const made = a.attempt("py0.ctr", 1, 1, [{ name: "test_ctr_value", ok: true }], "tests", null, "py0.ctr@1");
  const incoming = JSON.parse(JSON.stringify(exportBackup(a)));
  incoming.data.attempts = [{ ...incoming.data.attempts[0], version: 2, evaluationRef: "py0.ctr@2" }];
  const report = mergeBackup(a, JSON.stringify(incoming));
  assert.equal(report.conflicts.length, 1);
  assert.deepEqual(report.conflicts[0], { kind: "attempts", id: made.id });
  assert.equal(a.data.attempts.length, 1);
  assert.equal(a.data.attempts[0].evaluationRef, "py0.ctr@1");
  assert.equal(a.data.attempts[0].version, 1);
});

test("CP-005: the py5.periods v1 proof is kept and a new v2 attempt is evaluated with the v2 tests", () => {
  const d = data();
  const v1Tests = ["test_monday_report", "test_midweek_uses_last_complete_week", "test_any_day"];
  attempt(d, "py5.periods", day(0), v1Tests); // legacy v1 attempt without evaluationRef
  let ev = pythonEvidence(d, exerciseById);
  assert.equal(ev["python.dates-and-times.write"].status, "independent");
  assert.equal(ev["python.dates-and-times.write"].proofs[0].reference, "py5.periods@1");
  reset(d, "py5.periods", day(1));
  d.attempts.push({ id: "v2-partial", exerciseId: "py5.periods", version: 2, evaluationRef: "py5.periods@2", at: day(1, 11), seed: 2, mode: "tests", passed: 3, total: 6, ok: false, passedTests: v1Tests, failed: ["test_first_day_has_no_month_to_date", "test_leap_year_first_march", "test_month_boundaries_and_year_change"] });
  ev = pythonEvidence(d, exerciseById);
  assert.equal(ev["python.dates-and-times.write"].proofs.some((p) => p.version === 2), false, "a v2 attempt missing new tests earns nothing");
  assert.equal(ev["python.dates-and-times.write"].proofs[0].version, 1, "the v1 proof survives");
  const v2Tests = ["test_monday_report", "test_midweek_uses_last_complete_week", "test_first_day_has_no_month_to_date", "test_leap_year_first_march", "test_month_boundaries_and_year_change", "test_any_day"];
  d.attempts.push({ id: "v2-complete", exerciseId: "py5.periods", version: 2, evaluationRef: "py5.periods@2", at: day(1, 12), seed: 3, mode: "tests", passed: 6, total: 6, ok: true, passedTests: v2Tests, failed: [] });
  ev = pythonEvidence(d, exerciseById);
  assert.deepEqual(ev["python.dates-and-times.write"].proofs.map((p) => [p.version, p.reference]), [[1, "py5.periods@1"], [2, "py5.periods@2"]]);
  assert.equal(ev.unresolved.length, 0);
});

test("a failed try is not the same as never tried: its date is kept, nothing is shown", () => {
  const d = data();
  attempt(d, "py0.ctr", day(0), ["test_printed"], ["test_ctr_value"]);
  attempt(d, "py0.ctr", day(2), [], ALL_CTR);
  const ev = pythonEvidence(d, exerciseById);
  assert.equal(ev["python.arithmetic-operators.write"].status, "none");
  assert.equal(ev["python.arithmetic-operators.write"].lastAt, day(2));
  assert.equal(pythonEvidence(data(), exerciseById)["python.arithmetic-operators.write"].lastAt, null);
});
