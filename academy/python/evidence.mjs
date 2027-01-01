// Python evidence, per skill (policy python@2; python@1 kept for history). Computed from the stored
// records every time: the records are never rewritten, so a later policy can
// re-read the same history.
//
// Rules (documented in PYTHON-WORKSPACE.md §3):
// - Only test runs and answered questions are evidence; a plain run is not.
// - A skill is shown in an attempt when every expected test (or question)
//   whose objective is that skill passed — and at least one exists.
// - Help is contextual: hints or the solution seen on the SAME exercise
//   before an attempt make it "with help". Hints stop counting once the
//   learner has reset the exercise AND at least helpWindowDays have passed.
//   python@2: a SEEN SOLUTION never expires on that exercise — retyping a
//   solution read a week earlier shows memory of that solution, not the
//   skill. Independent proof then has to come from another activity
//   (Python Reviews offer one). python@1 let it expire like hints.
// - The same code passing again (no reset since an earlier success on that
//   exercise) checks generalisation on new data, not a new proof.
// - Retention: independent successes on at least two DIFFERENT activities,
//   at least retentionDays apart. A new seed on old code is not retention.

import { longDate } from "../ui-kit.mjs";
import { objectivesOf, PYTHON_SKILLS } from "./skills.mjs";
import { REFERENTIALS, referenceKey, resolveReference } from "./referentials.mjs";

export const PY_POLICY_V1 = Object.freeze({ id: "python", version: 1, helpWindowDays: 7, retentionDays: 7, solutionExpires: true });
export const PY_POLICY = Object.freeze({ id: "python", version: 2, helpWindowDays: 7, retentionDays: 7, solutionExpires: false });
const DAY = 86_400_000;

// Questions, policy python-questions@1 (D-162). After an answer, the page
// shows the correction. Answering again just after reading it shows the
// reading, not the skill: for `correctionDays`, a success on what was missed
// counts "with help". After that, the same questions can be a proof again.
// A hint fades after the same delay, without a reset: there is no code to
// reset here. A seen solution never does (python@2).
// Only `questions` attempts are concerned; the records are never rewritten.
export const QUESTION_POLICY = Object.freeze({ id: "python-questions", version: 1, correctionDays: 7 });
export const fadedHint = (h, attempt, policy = QUESTION_POLICY) => Boolean(policy) && attempt.mode === "questions" && h.type !== "solution" && Date.parse(attempt.at) - Date.parse(h.at) >= policy.correctionDays * DAY;
// The last correction still fresh at `attempt`, for these questions (all when null).
export function freshCorrection(attempts, attempt, questions = null, policy = QUESTION_POLICY) {
  if (!policy || attempt.mode !== "questions") return null;
  const fresh = attempts.filter(
    (x) => x.id !== attempt.id && x.mode === "questions" && x.exerciseId === attempt.exerciseId && x.at <= attempt.at && Date.parse(attempt.at) - Date.parse(x.at) < policy.correctionDays * DAY && (x.failed ?? []).some((q) => !questions || questions.includes(q)),
  );
  return fresh.map((x) => x.at).sort().at(-1) ?? null;
}

// data: the store's data. `_exercises` stays in the signature for existing
// callers; attribution uses only frozen referentials (or the explicit map
// supplied by tests), never the current exercise definitions.
export function pythonEvidence(data, _exercises, policy = PY_POLICY, referentials = REFERENTIALS, questionPolicy = QUESTION_POLICY) {
  const bySkill = Object.fromEntries(Object.keys(PYTHON_SKILLS).map((k) => [k, []]));
  const unresolved = [];
  const lastTry = {}; // a failed try shows nothing, but the skill was practised
  const resets = (ex) => Object.values(data.exercises?.[ex]?.revisions ?? []).filter((r) => r.kind === "reset").map((r) => r.at);
  const lineageStart = (ex, at) => resets(ex).filter((t) => t <= at).sort().at(-1) ?? "";
  const answered = data.attempts.filter((a) => a.mode === "questions");
  const passedBefore = new Map(); // `${ex}|${skill}` → [{ at, lineage }]
  for (const a of [...data.attempts].sort((x, y) => (x.at < y.at ? -1 : 1))) {
    if (!Array.isArray(a.passedTests)) continue; // record from before policy 1: kept, not read
    const ref = resolveReference(a, referentials);
    if (ref.error) {
      unresolved.push({ attemptId: a.id, exerciseId: a.exerciseId, version: a.version, reference: a.evaluationRef !== undefined ? a.evaluationRef : referenceKey(a.exerciseId, a.version), reason: ref.error, at: a.at });
      continue;
    }
    const obj = ref.tests;
    const unknownSkills = [...new Set(Object.values(obj))].filter((skill) => !PYTHON_SKILLS[skill]);
    if (unknownSkills.length) {
      unresolved.push({ attemptId: a.id, exerciseId: a.exerciseId, version: a.version, reference: ref.key, reason: "unknown-skill", skills: unknownSkills, at: a.at });
      continue;
    }
    const exId = a.exerciseId;
    const lineage = lineageStart(exId, a.at);
    // Help on this exercise that still counts for this attempt.
    const expired = (h) => (h.type !== "solution" || policy.solutionExpires) && lineage > h.at && Date.parse(a.at) - Date.parse(h.at) >= policy.helpWindowDays * DAY;
    const help = (data.help ?? []).filter((h) => h.exerciseId === exId && h.at <= a.at && !expired(h) && !fadedHint(h, a, questionPolicy));
    const level = help.some((h) => h.type === "solution") ? "solution" : help.length ? "hints" : "independent";
    const skills = [...new Set(Object.values(obj))];
    for (const skill of skills) {
      lastTry[skill] = a.at;
      const tests = Object.entries(obj).filter(([, s]) => s === skill).map(([t]) => t);
      if (!tests.length || !tests.every((t) => a.passedTests.includes(t))) continue;
      const key = `${exId}|${skill}`;
      const earlier = passedBefore.get(key) ?? [];
      const corrected = freshCorrection(answered, a, tests, questionPolicy) !== null;
      const helped = corrected || level !== "independent";
      // Questions: a success with help does not close the door to a real one later.
      const rerun = earlier.some((e) => e.lineage === lineage && (helped || !e.helped || a.mode !== "questions" || !questionPolicy));
      earlier.push({ at: a.at, lineage, helped });
      passedBefore.set(key, earlier);
      bySkill[skill].push({ exerciseId: exId, version: a.version, reference: ref.key, at: a.at, level: corrected && level === "independent" ? "correction" : level, rerun, seed: a.seed, attemptId: a.id, review: a.context?.review === skill, asked: a.mode === "questions" });
    }
  }
  const out = {};
  for (const [skill, entries] of Object.entries(bySkill)) {
    const proofs = entries.filter((e) => !e.rerun);
    const independent = proofs.filter((e) => e.level === "independent");
    let retained = null;
    for (const x of independent)
      for (const y of independent)
        if (x.exerciseId !== y.exerciseId && Date.parse(y.at) - Date.parse(x.at) >= policy.retentionDays * DAY) retained ??= { first: x, later: y };
    const status = retained ? "retained" : independent.length ? "independent" : proofs.length ? "with-help" : "none";
    out[skill] = { status, lastAt: lastTry[skill] ?? null, proofs, independent: independent.length, generalisations: entries.filter((e) => e.rerun && !e.asked).length, retained, firstSuccess: proofs[0] ?? null, reviews: proofs.filter((e) => e.review).length, last: entries.at(-1)?.at ?? null };
  }
  // Unresolved attempts are signalled without changing the skill-keyed shape
  // or hiding the raw records.
  Object.defineProperty(out, "unresolved", { value: unresolved, enumerable: false });
  return out;
}

export const STATUS_LABELS = {
  none: "Not shown yet",
  "with-help": "Shown with help",
  independent: "Shown on your own",
  retained: "Retained (on your own, on two activities, a week apart)",
};

// The next useful activity for a skill: another exercise that evidences it
// and that the learner has not passed yet; for retention, only once the
// interval has passed since the last independent proof.
// Activities that can evidence a skill (questions and code alike).
export const activitiesFor = (skill, exercises) => Object.values(exercises).filter((x) => Object.values(objectivesOf(x)).includes(skill));

// Python Reviews v1: what a review of this skill can offer. Never forced,
// never penalised; says plainly when there are not enough distinct
// activities to check retention. Candidates are activities NOT yet passed on
// one's own for this skill (a passed one would test memory of that code).
// solutionSeen: exercise ids whose solution was shown (policy 2: they can
// no longer give an independent proof, so they are not offered).
export function reviewPlan(skill, ev, exercises, now = Date.now(), policy = PY_POLICY, solutionSeen = new Set()) {
  const e = ev[skill];
  const all = activitiesFor(skill, exercises);
  const ownDone = new Set((e?.proofs ?? []).filter((p) => p.level === "independent").map((p) => p.exerciseId));
  const tried = new Set((e?.proofs ?? []).map((p) => p.exerciseId));
  const candidates = all.filter((x) => !ownDone.has(x.id) && (policy.solutionExpires || !solutionSeen.has(x.id))).sort((a, b) => tried.has(a.id) - tried.has(b.id));
  const lastOwn = (e?.proofs ?? []).filter((p) => p.level === "independent").at(-1);
  const countsFrom = lastOwn ? new Date(Date.parse(lastOwn.at) + policy.retentionDays * DAY).toISOString() : null;
  return {
    status: e?.status ?? "none",
    activities: all.length,
    candidates,
    enoughForRetention: all.length >= 2,
    message:
      all.length < 2
        ? `Only ${all.length} activity practises this skill so far: not enough to check retention. Repeating it would test memory of that exercise.`
        : !candidates.length
          ? "Every activity for this skill is already passed on your own: no new activity to review with yet."
          : e?.status === "retained"
            ? "Already retained. A review keeps it fresh; it is optional."
            : countsFrom && Date.parse(countsFrom) > now
              ? `A review now is fine practice; it counts towards retention from ${longDate(countsFrom)} (${policy.retentionDays} days after your last success on your own).`
              : "A different activity, on your own, a while after the first: this is what shows retention.",
    countsFrom,
  };
}

export function nextActivity(skill, ev, exercises, now = Date.now(), policy = PY_POLICY) {
  const e = ev[skill];
  if (!e || e.status === "retained") return null;
  const done = new Set(e.proofs.map((p) => p.exerciseId));
  const candidates = Object.values(exercises).filter((x) => !done.has(x.id) && Object.values(objectivesOf(x)).includes(skill));
  if (!candidates.length) return null;
  if (e.status === "independent") {
    const lastIndependent = e.proofs.filter((p) => p.level === "independent").at(-1);
    const from = Date.parse(lastIndependent.at) + policy.retentionDays * DAY;
    return { exercise: candidates[0], reason: "retention", availableFrom: new Date(Math.max(from, now)).toISOString(), ready: now >= from };
  }
  return { exercise: candidates[0], reason: e.status === "with-help" ? "on your own" : "first proof", ready: true };
}

// The same exercises, those of the modules already practised first: a skill
// comes back far ahead in the programme, among ideas not seen yet.
// moduleIdOf(exerciseId) gives a module id, or nothing for an unknown exercise.
export function practisedFirst(exercises, attempts, moduleIdOf) {
  const modules = new Set((attempts ?? []).map((a) => moduleIdOf(a.exerciseId)).filter(Boolean));
  const known = (id) => modules.has(moduleIdOf(id));
  const ids = Object.keys(exercises);
  return { exercises: Object.fromEntries([...ids.filter(known), ...ids.filter((id) => !known(id))].map((id) => [id, exercises[id]])), known };
}
