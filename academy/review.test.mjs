import test from "node:test";
import assert from "node:assert/strict";
import { schedule, dueReviews, itemsFor, chooseSeed, startReview, reviewSlot, spacedSuccesses, REVIEW } from "./review.mjs";
import { load, beginItem, submitItem, slotOf, help, begin } from "./progress.mjs";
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
  answer(s, reviewSlot(r), false, 3);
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
  answer(s, reviewSlot(r), true, 2);
  r = dueReviews(s, T0 + 6 * DAY)[0];
  q = startReview(s, r);
  answer(s, reviewSlot(r), true, 6);
  assert.equal(skillEvidence(s, "finance.cost-behaviour.apply").level, 5, "retained over time");
});

test("a review of a recall skill draws a question on that skill, in its own slot", () => {
  const s = load({}).state;
  const lessonItem = beginItem(s, "fin.cost-behaviour", "check");
  const review = { lessonId: "fin.cost-behaviour", itemId: "check", kind: "check", skill: "finance.cost-behaviour.interpret" };
  const p = startReview(s, review);
  assert.notEqual(p.id, lessonItem.id, "never the item opened in the lesson");
  assert.deepEqual(p.skills, ["finance.cost-behaviour.interpret"]);
  assert.ok(s.pending[reviewSlot(review)]);
  const other = startReview(s, { ...review, skill: "finance.cost-behaviour.recall" });
  assert.notEqual(other.id, p.id, "never the item opened for another skill");
});

test("reviews pick a question not answered yet, then the one answered longest ago", async () => {
  const s = load({}).state;
  const review = { lessonId: "fin.cost-behaviour", itemId: "check", kind: "check", skill: "finance.cost-behaviour.recall" };
  const seen = [];
  for (let d = 0; d < 5; d++) {
    const p = startReview(s, review);
    seen.push(p.caseId);
    answer(s, reviewSlot(review), true, d);
  }
  const { LESSONS } = await import("./content/index.mjs");
  const recallQuestions = LESSONS.find((l) => l.id === "fin.cost-behaviour").checks.filter((c) => c.skill === review.skill).length;
  assert.ok(recallQuestions >= 2);
  assert.equal(new Set(seen.slice(0, recallQuestions)).size, recallQuestions, "all different first");
  assert.equal(seen[recallQuestions], seen[0], "then the oldest comes back");
  assert.equal(seen[recallQuestions + 1], seen[1]);
  // The same question with options in another order is the same case.
  assert.ok(seen.every((id) => /^bank\.fin\.cost-behaviour\.[\w-]+$/.test(id)));
});

test("several successes in one sitting count once; spaced ones move the schedule", () => {
  const min = 60000;
  assert.equal(spacedSuccesses([T0, T0 + min, T0 + 2 * min]), 1);
  assert.equal(spacedSuccesses([T0, T0 + 3 * DAY, T0 + 10 * DAY]), 3);
  assert.equal(spacedSuccesses([T0, T0 + 1 * DAY, T0 + 3 * DAY]), 2, "the 1-day one is too early for the 3-day review");
  const s = load({}).state;
  for (let i = 0; i < 4; i++) {
    beginItem(s, "fin.markup", "markup");
    answer(s, slotOf("fin.markup", "markup"), true, i * 0.001);
    s.exerciseSeeds = { [slotOf("fin.markup", "markup")]: i + 2 };
  }
  const r = schedule(s, T0).find((x) => x.skill === "finance.markup.apply");
  assert.equal(r.independent, 1);
  assert.equal(r.due - Date.parse(s.attempts.at(-1).at), REVIEW.intervalsDays[1] * DAY);
});

test("skills only practised in the CAC workspace are reviewed there, on a case not answered before", () => {
  const s = load({}).state;
  const only = "finance.gross-profit-less-ads.apply";
  const shared = "finance.paid-media-cac.apply";
  const answered = begin(s, "pro").caseId;
  delete s.pending.pro;
  s.attempts.push({ id: "x", caseId: answered, mode: "pro", at: at(0), skills: [only, shared], results: { [only]: "correct", [shared]: "correct" }, answers: {}, generator: null, snapshot: null });
  const due = schedule(s, T0 + 100 * DAY);
  const r = due.find((x) => x.skill === only);
  assert.deepEqual([r.kind, r.lessonId, r.itemId, reviewSlot(r)], ["workspace", "acq.cac", "pro", "pro"]);
  // Shared skills keep their lesson items.
  assert.equal(due.find((x) => x.skill === shared).lessonId, "acq.blended");
  const p = startReview(s, r);
  assert.notEqual(p.caseId, answered, "never the case already answered");
  assert.ok(!s.helpEvents.some((e) => e.type === "retry"), "so it is not a retry");
  assert.equal(startReview(s, r), p, "an open workspace case is kept");
});

test("spaced successes count distinct cases only", () => {
  const same = [{ t: T0, caseId: "a" }, { t: T0 + 7 * DAY, caseId: "a" }, { t: T0 + 30 * DAY, caseId: "a" }];
  assert.equal(spacedSuccesses(same), 1);
  const varied = [{ t: T0, caseId: "a" }, { t: T0 + 7 * DAY, caseId: "a" }, { t: T0 + 8 * DAY, caseId: "b" }];
  assert.equal(spacedSuccesses(varied), 2);
});
