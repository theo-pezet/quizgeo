// Python evidence, per skill (policy python@1). Computed from the stored
// records every time: the records are never rewritten, so a later policy can
// re-read the same history.
//
// Rules (documented in PYTHON-WORKSPACE.md §3):
// - Only test runs and answered questions are evidence; a plain run is not.
// - A skill is shown in an attempt when every expected test (or question)
//   whose objective is that skill passed — and at least one exists.
// - Help is contextual: hints or the solution seen on the SAME exercise
//   before an attempt make it "with help". It stops counting once the
//   learner has reset the exercise AND at least helpWindowDays have passed
//   since that help: writing it again from the start, later, is independent.
// - The same code passing again (no reset since an earlier success on that
//   exercise) checks generalisation on new data, not a new proof.
// - Retention: independent successes on at least two DIFFERENT activities,
//   at least retentionDays apart. A new seed on old code is not retention.

import { objectivesOf, PYTHON_SKILLS } from "./skills.mjs";

export const PY_POLICY = Object.freeze({ id: "python", version: 1, helpWindowDays: 7, retentionDays: 7 });
const DAY = 86_400_000;

// exercises: { id → exercise } ; data: the store's data.
export function pythonEvidence(data, exercises, policy = PY_POLICY) {
  const bySkill = Object.fromEntries(Object.keys(PYTHON_SKILLS).map((k) => [k, []]));
  const resets = (ex) => Object.values(data.exercises?.[ex]?.revisions ?? []).filter((r) => r.kind === "reset").map((r) => r.at);
  const lineageStart = (ex, at) => resets(ex).filter((t) => t <= at).sort().at(-1) ?? "";
  const passedBefore = new Map(); // `${ex}|${skill}` → [{ at, lineage }]
  for (const a of [...data.attempts].sort((x, y) => (x.at < y.at ? -1 : 1))) {
    const ex = exercises[a.exerciseId];
    if (!ex || !Array.isArray(a.passedTests)) continue; // unknown exercise or a record from before policy 1: kept, not read
    const obj = objectivesOf(ex);
    const lineage = lineageStart(ex.id, a.at);
    // Help on this exercise that still counts for this attempt.
    const help = (data.help ?? []).filter((h) => h.exerciseId === ex.id && h.at <= a.at && !(lineage > h.at && Date.parse(a.at) - Date.parse(h.at) >= policy.helpWindowDays * DAY));
    const level = help.some((h) => h.type === "solution") ? "solution" : help.length ? "hints" : "independent";
    const skills = [...new Set(Object.values(obj))];
    for (const skill of skills) {
      const tests = Object.entries(obj).filter(([, s]) => s === skill).map(([t]) => t);
      if (!tests.length || !tests.every((t) => a.passedTests.includes(t))) continue;
      const key = `${ex.id}|${skill}`;
      const earlier = passedBefore.get(key) ?? [];
      const rerun = earlier.some((e) => e.lineage === lineage);
      earlier.push({ at: a.at, lineage });
      passedBefore.set(key, earlier);
      bySkill[skill]?.push({ exerciseId: ex.id, version: a.version, at: a.at, level, rerun, seed: a.seed, attemptId: a.id });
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
    out[skill] = { status, proofs, independent: independent.length, generalisations: entries.filter((e) => e.rerun).length, retained, last: entries.at(-1)?.at ?? null };
  }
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
