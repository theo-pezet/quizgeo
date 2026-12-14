// Review queue: which skills to practise again, and with which item.
//
// Computed from facts already stored (attempts and help), like the evidence
// levels: nothing is saved, so the schedule can change (bump REVIEW.version)
// without migrating data. A missed review is never a penalty: it simply
// stays due. Reviews open a new case directly, without showing the lesson
// first, so a correct answer can count as "Solved on your own" — and two of
// those on different cases, days apart, as "Retained over time".

import { LESSONS, GENERATORS } from "./content/index.mjs";
import { attemptLevel, POLICY } from "./evidence.mjs";
import { beginItem, nextItem, slotOf } from "./progress.mjs";

export const REVIEW = Object.freeze({
  version: 1,
  // Days to wait after the latest correct answer, by number of independent
  // successes so far (0, 1, 2, 3+). A wrong last answer: due after the first
  // interval.
  intervalsDays: [1, 3, 7, 21],
  maxShown: 6,
});

const DAY = 86400000;

// Lesson items that can test a skill, easiest first.
export function itemsFor(skill) {
  const out = [];
  for (const l of LESSONS) {
    for (const e of l.exercises ?? [])
      if (Object.values(e.skillOf).includes(skill)) out.push({ lessonId: l.id, itemId: e.id, level: e.level, kind: "exercise" });
    if ((l.checks ?? []).some((c) => c.skill === skill)) out.push({ lessonId: l.id, itemId: "check", level: 0, kind: "check" });
  }
  return out.sort((a, b) => a.level - b.level);
}

export function schedule(state, now = Date.now(), policy = POLICY, rule = REVIEW) {
  const bySkill = new Map();
  for (const a of state.attempts) for (const k of a.skills) (bySkill.get(k) ?? bySkill.set(k, []).get(k)).push(a);
  const out = [];
  for (const [skill, attempts] of bySkill) {
    const items = itemsFor(skill);
    if (!items.length) continue; // e.g. CAC workspace skills: reviewed in their own workspace
    attempts.sort((x, y) => x.at.localeCompare(y.at));
    const last = attempts.at(-1);
    const independent = new Set(
      attempts.filter((a) => !a.legacy && attemptLevel(a, state.helpEvents, skill, policy) === 4).map((a) => a.caseId),
    ).size;
    const lastOk = last.results[skill] === "correct";
    const stage = lastOk ? Math.min(independent, rule.intervalsDays.length - 1) : 0;
    const due = Date.parse(last.at) + rule.intervalsDays[stage] * DAY;
    // Exercises for "apply", questions for recall and interpret; harder
    // exercises once the skill has been shown on its own.
    const pool = items.filter((i) => (skill.endsWith(".apply") ? i.kind === "exercise" : true));
    const item = pool[Math.min(independent, pool.length - 1)] ?? items[0];
    out.push({ skill, due, isDue: due <= now, stage, independent, lastAt: last.at, lastOk, ...item });
  }
  return out.sort((a, b) => a.due - b.due);
}

export const dueReviews = (state, now = Date.now(), rule = REVIEW) =>
  schedule(state, now, POLICY, rule).filter((r) => r.isDue).slice(0, rule.maxShown);

// For a question bank: the first seed from `from` whose question tests
// `skill`, so a review of a recall skill does not draw an interpret one.
export function seedForSkill(lessonId, skill, from = 1) {
  const make = GENERATORS[`bank.${lessonId}@1`];
  if (!make) return from;
  const size = LESSONS.find((l) => l.id === lessonId).checks.length;
  for (let s = from; s < from + size; s++) if (make(s).skillOf.choice === skill) return s;
  return from;
}

// Opens the review item: always a case the learner has not answered yet,
// and for a question bank, a question on that very skill.
export function startReview(state, review) {
  const slot = slotOf(review.lessonId, review.itemId);
  if (state.pending[slot]) return state.pending[slot];
  const seed = () => state.exerciseSeeds?.[slot] ?? 1;
  const answered = (n) => state.attempts.some((a) => a.lessonId === review.lessonId && a.itemId === review.itemId && a.generator?.seed === n);
  if (answered(seed())) nextItem(state, slot);
  if (review.kind === "check") {
    let s = seedForSkill(review.lessonId, review.skill, seed());
    (state.exerciseSeeds ??= {})[slot] = s;
  }
  return beginItem(state, review.lessonId, review.itemId);
}
