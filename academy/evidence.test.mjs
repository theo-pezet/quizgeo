import test from "node:test";
import assert from "node:assert/strict";
import { POLICY, attemptLevel, isDurable, skillEvidence, attemptLabel, pendingLabel } from "./evidence.mjs";
import { load, begin, help, submit, nextCase, scenario } from "./progress.mjs";
import { calculate, round2 } from "./finance-engine.mjs";
import { metricSkill } from "./skills.mjs";

const CAC = metricSkill.paidMediaCAC;
const MARGIN = metricSkill.grossMarginRate;
const fresh = () => load({}).state;
const day = (n) => new Date(Date.UTC(2026, 11, 1 + n, 9)).toISOString();
function solveTraining(s, at, helpType) {
  begin(s, "train");
  if (helpType) help(s, helpType, [CAC], helpType);
  const answer = String(round2(calculate(scenario(s, "train")).paidMediaCAC));
  const r = submit(s, "train", { paidMediaCAC: answer });
  r.attempt.at = at;
  return r;
}

test("each kind of help caps the level; tools cost nothing", () => {
  const expected = { solution: 1, retry: 1, unknown: 1, "worked-example": 2, hint: 2, definition: 3, tool: 4 };
  for (const [type, level] of Object.entries(expected)) {
    const s = fresh();
    begin(s, "train");
    help(s, type, [CAC], type);
    const { attempt } = submit(s, "train", { paidMediaCAC: "30.15" });
    assert.equal(attemptLevel(attempt, s.helpEvents, CAC), level, type);
  }
});

test("a wrong answer is level 0, an unevaluated skill is null", () => {
  const s = fresh();
  begin(s, "train");
  const { attempt } = submit(s, "train", { paidMediaCAC: "1" });
  assert.equal(attemptLevel(attempt, s.helpEvents, CAC), 0);
  assert.equal(attemptLevel(attempt, s.helpEvents, MARGIN), null);
});

test("help on gross margin does not lower CAC evidence", () => {
  const s = fresh();
  begin(s, "pro");
  help(s, "solution", [MARGIN], "margin");
  const { attempt } = submit(s, "pro", {
    grossProfit: "34560", grossMarginRate: "72", paidMediaCAC: "15.04", roas: "1.62", grossProfitLessAds: "26560",
  });
  assert.equal(attemptLevel(attempt, s.helpEvents, CAC), 4);
  assert.equal(attemptLevel(attempt, s.helpEvents, MARGIN), 1);
  assert.equal(attemptLabel(s, attempt), POLICY.labels.assisted);
});

test("durable needs distinct cases and spacing", () => {
  const rule = POLICY.durable;
  const a = (caseId, n) => ({ caseId, at: day(n) });
  assert.equal(isDurable([a("c1", 0), a("c2", 1)], rule), false, "too close");
  assert.equal(isDurable([a("c1", 0), a("c1", 5)], rule), false, "same case");
  assert.equal(isDurable([a("c1", 0), a("c2", 3)], rule), true);
  // Exact search, not greedy: c2 at day 1 and c1 at day 4 qualify.
  assert.equal(isDurable([a("c1", 0), a("c2", 1), a("c1", 4)], rule), true);
  assert.equal(isDurable([a("c1", 0)], rule), false);
});

test("thresholds are configurable", () => {
  const strict = { ...POLICY.durable, successes: 3, minDaysApart: 7 };
  const a = (caseId, n) => ({ caseId, at: day(n) });
  assert.equal(isDurable([a("c1", 0), a("c2", 7), a("c3", 13)], strict), false);
  assert.equal(isDurable([a("c1", 0), a("c2", 7), a("c3", 14)], strict), true);
  const lenient = { ...POLICY, ceiling: { ...POLICY.ceiling, hint: 4 } };
  const s = fresh();
  solveTraining(s, day(0), "hint");
  assert.equal(skillEvidence(s, CAC).level, 2);
  assert.equal(skillEvidence(s, CAC, lenient).level, 4);
});

test("skill evidence: exercise success, then retention", () => {
  const s = fresh();
  assert.equal(skillEvidence(s, CAC).label, "Not practised yet");
  solveTraining(s, day(0), "hint");
  assert.equal(skillEvidence(s, CAC).level, 2);
  nextCase(s, "train");
  solveTraining(s, day(1));
  assert.equal(skillEvidence(s, CAC).level, 4);
  nextCase(s, "train");
  solveTraining(s, day(4));
  const e = skillEvidence(s, CAC);
  assert.equal(e.level, 5);
  assert.equal(e.label, "Retained over time");
  assert.equal(e.attempts, 3);
  assert.equal(e.independent, 2);
  assert.equal(e.policyVersion, 1);
});

test("pending label tells the learner how the attempt will count", () => {
  const s = fresh();
  const p = begin(s, "train");
  assert.equal(pendingLabel(s, p, [CAC]), "Solved on your own");
  help(s, "tool", [CAC], "calculator");
  assert.equal(pendingLabel(s, p, [CAC]), "Solved on your own");
  help(s, "definition", [CAC], "formula");
  assert.equal(pendingLabel(s, p, [CAC]), "Solved with a reference");
});

test("labels stay encouraging", () => {
  for (const label of Object.values(POLICY.labels))
    assert.doesNotMatch(label, /fail|wrong|cheat|assisted/i);
});
