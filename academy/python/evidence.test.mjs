import test from "node:test";
import assert from "node:assert/strict";
import { pythonEvidence, nextActivity, reviewPlan, PY_POLICY, PY_POLICY_V1 } from "./evidence.mjs";
import { exerciseById } from "./content/index.mjs";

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
