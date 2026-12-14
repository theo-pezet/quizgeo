import test from "node:test";
import assert from "node:assert/strict";
import { schedule, dueReviews, itemsFor, seedForSkill, startReview, REVIEW } from "./review.mjs";
import { load, beginItem, submitItem, slotOf, help } from "./progress.mjs";
import { skillEvidence } from "./evidence.mjs";

const DAY = 86400000;
const T0 = Date.parse("2026-12-01T09:00:00Z");
const at = (d) => new Date(T0 + d * DAY).toISOString();

// Answers an open item, correctly or not, as if on day d.
function answer(s, slot, ok, d) {
  const p = s.pending[slot];
  const values = Object.fromEntries(p.snapshot.fields.map((f) => [f.key, String(f.type === "choice" ? (ok ? f.expected : (f.expected + 1) % f.options.length) : ok ? f.expected : f.expected + 1)]));
  p.startedAt = at(d);
  const r = submitItem(s, slot, values);
  r.attempt.at = at(d);
  r.attempt.startedAt = at(d);
  return r.attempt;
}

test("items for a skill: exercises easiest first, banks for recall", () => {
  const apply = itemsFor("finance.markup.apply");
  assert.deepEqual(apply.map((i) => i.itemId), ["markup", "margin-markup", "price-markup"]);
  assert.deepEqual(itemsFor("finance.cogs.recall").map((i) => [i.lessonId, i.itemId]), [["fin.cogs", "check"]]);
});

test("schedule grows with independent successes; a wrong answer comes back soon", () => {
  const s = load({}).state;
  const slot = slotOf("fin.markup", "markup");
  beginItem(s, "fin.markup", "markup");
  answer(s, slot, true, 0);
  let r = schedule(s, T0).find((x) => x.skill === "finance.markup.apply");
  assert.equal(r.independent, 1);
  assert.equal(r.due, T0 + REVIEW.intervalsDays[1] * DAY);
  assert.equal(r.isDue, false);
  assert.equal(r.itemId, "margin-markup", "a harder exercise once shown on its own");
  assert.equal(dueReviews(s, T0 + 3 * DAY).length, 1);
  startReview(s, r);
  answer(s, slotOf("fin.markup", "margin-markup"), false, 3);
  r = schedule(s, T0 + 3 * DAY).find((x) => x.skill === "finance.markup.apply");
  assert.equal(r.stage, 0);
  assert.equal(r.due, T0 + 4 * DAY);
});

test("a missed review stays due, with no penalty", () => {
  const s = load({}).state;
  beginItem(s, "math.ratios", "share");
  answer(s, slotOf("math.ratios", "share"), true, 0);
  const before = skillEvidence(s, "math.fraction-ratio.apply");
  const late = dueReviews(s, T0 + 60 * DAY);
  assert.equal(late.length, 1);
  assert.deepEqual(skillEvidence(s, "math.fraction-ratio.apply"), before);
});

test("reviews open a new case without the lesson and can prove retention", () => {
  const s = load({}).state;
  // Day 0: lesson read just before practising: counts as "with reference".
  help(s, "definition", ["finance.cost-behaviour.apply"], "Fixed and variable costs lesson");
  s.helpEvents.at(-1).at = new Date(T0 - 60000).toISOString();
  beginItem(s, "fin.cost-behaviour", "cost-classify");
  answer(s, slotOf("fin.cost-behaviour", "cost-classify"), true, 0);
  assert.equal(skillEvidence(s, "finance.cost-behaviour.apply").level, 3);
  // Day 2 and day 6: two reviews, new cases, no lesson shown.
  let r = dueReviews(s, T0 + 2 * DAY)[0];
  let q = startReview(s, r);
  assert.notEqual(q.caseId, s.attempts[0].caseId, "a new case");
  answer(s, slotOf(r.lessonId, r.itemId), true, 2);
  r = dueReviews(s, T0 + 6 * DAY)[0];
  q = startReview(s, r);
  answer(s, slotOf(r.lessonId, r.itemId), true, 6);
  assert.equal(skillEvidence(s, "finance.cost-behaviour.apply").level, 5, "retained over time");
});

test("a review of a recall skill draws a question on that skill", () => {
  const seed = seedForSkill("fin.cost-behaviour", "finance.cost-behaviour.interpret", 1);
  const s = load({}).state;
  const p = startReview(s, { lessonId: "fin.cost-behaviour", itemId: "check", kind: "check", skill: "finance.cost-behaviour.interpret" });
  assert.equal(p.skills[0], "finance.cost-behaviour.interpret");
  assert.equal(p.generator.seed, seed);
});

test("skills only practised in the CAC workspace are not scheduled; shared ones are, through lessons", () => {
  const s = load({}).state;
  const only = "finance.gross-profit-less-ads.apply";
  const shared = "finance.paid-media-cac.apply";
  s.attempts.push({ id: "x", caseId: "c", mode: "pro", at: at(0), skills: [only, shared], results: { [only]: "correct", [shared]: "correct" }, answers: {}, generator: null, snapshot: null });
  const due = schedule(s, T0 + 100 * DAY);
  assert.deepEqual(due.filter((r) => r.skill === only), []);
  assert.equal(due.find((r) => r.skill === shared).lessonId, "acq.blended");
});
