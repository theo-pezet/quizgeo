// Review queue: which skills to practise again, and with which item.
//
// Computed from facts already stored (attempts and help), like the evidence
// levels: nothing is saved, so the schedule can change (bump REVIEW.version)
// without migrating data. A missed review is never a penalty: it simply
// stays due. Reviews open a new case directly, without showing the lesson
// first, so a correct answer can count as "Solved on your own" — and two of
// those on different cases, days apart, as "Retained over time".

import { LESSONS, GENERATORS, itemOf } from "./content/index.mjs";
import { attemptLevel, POLICY } from "./evidence.mjs";
import { beginItem, begin, nextCase, caseFor, GENERATOR, MODE_METRICS } from "./progress.mjs";
import { metricSkill } from "./skills.mjs";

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
// Skills evaluated only in the CAC workspace (e.g. gross profit after ads,
// Professional mode) are reviewed there: a fresh workspace case.
export function itemsFor(skill) {
  const out = [];
  for (const l of LESSONS) {
    if (l.kind === "mission") continue; // one fixed case: never a review
    for (const e of l.exercises ?? [])
      if (Object.values(e.skillOf).includes(skill)) out.push({ lessonId: l.id, itemId: e.id, level: e.level, kind: "exercise" });
    if ((l.checks ?? []).some((c) => c.skill === skill)) out.push({ lessonId: l.id, itemId: "check", level: 0, kind: "check" });
  }
  if (!out.length)
    for (const [mode, metrics] of Object.entries(MODE_METRICS))
      if (metrics.some((k) => metricSkill[k] === skill)) out.push({ lessonId: "acq.cac", itemId: mode, level: mode === "train" ? 1 : 3, kind: "workspace" });
  return out.sort((a, b) => a.level - b.level);
}

// Successes on your own that count for the schedule: each must come at or
// after the review it was due for (a 12-hour tolerance), so several correct
// answers in one sitting count once, and each on a case not already counted
// (the same case solved again shows memory of that case, not of the skill).
// Spacing and variety, not volume, move a skill on.
// Accepts { t, caseId } entries (or bare times, each then a distinct case).
export function spacedSuccesses(entries, rule = REVIEW) {
  const list = entries.map((e, i) => (typeof e === "number" ? { t: e, caseId: "#" + i } : e)).sort((a, b) => a.t - b.t);
  const counted = new Set();
  let count = 0,
    last = -Infinity;
  for (const { t, caseId } of list) {
    if (counted.has(caseId)) continue;
    // After n counted successes the next review is due intervalsDays[n] later.
    const wait = count === 0 ? 0 : rule.intervalsDays[Math.min(count, rule.intervalsDays.length - 1)] * DAY - DAY / 2;
    if (t - last >= wait) {
      count++;
      last = t;
      counted.add(caseId);
    }
  }
  return count;
}

export function schedule(state, now = Date.now(), policy = POLICY, rule = REVIEW) {
  const bySkill = new Map();
  for (const a of state.attempts) for (const k of a.skills) (bySkill.get(k) ?? bySkill.set(k, []).get(k)).push(a);
  const practised = new Set(state.attempts.map((a) => a.lessonId));
  const out = [];
  for (const [skill, attempts] of bySkill) {
    const items = itemsFor(skill);
    if (!items.length) continue; // e.g. skills only practised in the CAC workspace
    attempts.sort((x, y) => x.at.localeCompare(y.at));
    const last = attempts.at(-1);
    const ownTimes = attempts
      .filter((a) => !a.legacy && attemptLevel(a, state.helpEvents, skill, policy) === 4)
      .map((a) => ({ t: Date.parse(a.at), caseId: a.caseId }));
    const independent = spacedSuccesses(ownTimes, rule);
    const lastOk = last.results[skill] === "correct";
    const stage = lastOk ? Math.min(independent, rule.intervalsDays.length - 1) : 0;
    const due = Date.parse(last.at) + rule.intervalsDays[stage] * DAY;
    // Exercises for "apply", questions for recall and interpret; harder
    // exercises once the skill has been shown on its own.
    const fit = items.filter((i) => (skill.endsWith(".apply") ? i.kind !== "check" : true));
    // Only from lessons already practised: another lesson may use the same
    // skill with ideas this learner has never seen.
    const known = fit.filter((i) => practised.has(i.lessonId));
    const pool = known.length ? known : fit;
    const item = pool[Math.min(independent, pool.length - 1)] ?? items[0];
    out.push({ skill, due, isDue: due <= now, stage, independent, lastAt: last.at, lastOk, ...item });
  }
  return out.sort((a, b) => a.due - b.due);
}

export const dueReviews = (state, now = Date.now(), rule = REVIEW) =>
  schedule(state, now, POLICY, rule).filter((r) => r.isDue).slice(0, rule.maxShown);

// Workspace reviews use the workspace's own slot (its mode).
export const reviewSlot = (r) => (r.kind === "workspace" ? r.itemId : `rv:${r.lessonId}/${r.itemId}@${r.skill}`);

// The seed of a case for this review: one never answered before (any
// slot), and for a question bank a question on this very skill. If every
// question on the skill has been answered, the one answered longest ago
// comes back (it then counts as a retry, honestly). Shuffling options never
// makes a new case: the case id of a question is the question itself.
export function chooseSeed(state, review, from = 1) {
  const ref = itemOf(review.lessonId, review.itemId).ref;
  const make = GENERATORS[`${ref.id}@${ref.version}`];
  const lastSeen = new Map();
  for (const a of state.attempts) lastSeen.set(a.caseId, a.at);
  let fallback = null;
  for (let seed = from; seed < from + 60; seed++) {
    const ex = make(seed);
    if (review.itemId === "check" && ex.skillOf.choice !== review.skill) continue;
    if (!lastSeen.has(ex.id)) return seed;
    if (!fallback || lastSeen.get(ex.id) < fallback.at) fallback = { seed, at: lastSeen.get(ex.id) };
  }
  return fallback?.seed ?? from;
}

// Opens the review item in its own slot (never an item opened in a lesson,
// never an item opened for another skill).
export function startReview(state, review) {
  if (review.kind === "workspace") {
    const mode = review.itemId;
    if (state.pending[mode]) return state.pending[mode];
    // A case already answered would be a retry: move to the next one.
    const current = caseFor({ ...GENERATOR, seed: state.seeds[mode] }).id;
    if (state.attempts.some((a) => a.caseId === current)) nextCase(state, mode);
    return begin(state, mode);
  }
  const slot = reviewSlot(review);
  if (state.pending[slot]) return state.pending[slot];
  const from = state.exerciseSeeds?.[slot] ?? 1;
  const seed = chooseSeed(state, review, from);
  (state.exerciseSeeds ??= {})[slot] = seed;
  return beginItem(state, review.lessonId, review.itemId, { slot, seed });
}
