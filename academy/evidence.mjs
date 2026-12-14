// Evidence policy: turns stored facts (attempts and help events) into a
// level of evidence per skill. Nothing computed here is saved, so the policy
// can change without migrating any data: bump `version` when it does.
//
// What a level means — and does not mean:
// - Levels 0–4 describe ONE exercise: how much support the learner used
//   before getting it right.
// - Level 5 (durable) is a first sign of retention: the same skill solved
//   on its own on different cases, on different days.
// - No level certifies professional competence. That needs varied,
//   realistic work assessed by a person; the Academy does not claim it.

export const POLICY = Object.freeze({
  version: 1,
  levels: ["exposed", "assisted", "guided", "with-reference", "independent", "durable"],
  // Learner-facing words: describe what happened, never a fault.
  labels: {
    exposed: "Correction reviewed",
    assisted: "Solved with the worked solution",
    guided: "Solved with a hint",
    "with-reference": "Solved with a reference",
    independent: "Solved on your own",
    durable: "Retained over time",
  },
  // Highest level an attempt can reach after this kind of help on a skill.
  // Neutral tools (calculator) cost nothing.
  ceiling: {
    retry: 1,
    solution: 1,
    unknown: 1,
    "worked-example": 2,
    hint: 2,
    definition: 3,
    tool: 4,
  },
  durable: { successes: 2, distinctCases: true, minDaysApart: 3 },
});

const DAY = 86400000;

// Level reached by one attempt on one skill, or null if the attempt did
// not evaluate that skill. A wrong answer is level 0: the learner saw the
// correction.
export function attemptLevel(attempt, events, skill, policy = POLICY) {
  if (!(skill in attempt.results)) return null;
  if (attempt.results[skill] !== "correct") return 0;
  let level = 4;
  for (const e of events)
    if (e.attemptId === attempt.id && e.skills.includes(skill))
      level = Math.min(level, policy.ceiling[e.type] ?? 1);
  return level;
}

// True if `rule.successes` independent successes exist, each at least
// `minDaysApart` days after the previous one, on distinct cases if asked.
export function isDurable(independent, rule = POLICY.durable) {
  const list = [...independent]
    .slice(-200)
    .map((a) => ({ caseId: a.caseId, t: Date.parse(a.at) }))
    .filter((a) => Number.isFinite(a.t))
    .sort((a, b) => a.t - b.t);
  const gap = rule.minDaysApart * DAY;
  // Depth-first search over chains; lists are short (one learner, one skill).
  const search = (from, chain) => {
    if (chain.length >= rule.successes) return true;
    const last = chain.at(-1);
    for (let i = from; i < list.length; i++) {
      const a = list[i];
      if (last && a.t - last.t < gap) continue;
      if (rule.distinctCases && chain.some((c) => c.caseId === a.caseId)) continue;
      if (search(i + 1, [...chain, a])) return true;
    }
    return false;
  };
  return search(0, []);
}

// Summary of one skill across every attempt.
export function skillEvidence(state, skill, policy = POLICY) {
  const rows = [];
  for (const a of state.attempts) {
    const level = attemptLevel(a, state.helpEvents, skill, policy);
    if (level !== null) rows.push({ attempt: a, level });
  }
  const independent = rows.filter((r) => r.level === 4).map((r) => r.attempt);
  const best = rows.reduce((m, r) => Math.max(m, r.level), -1);
  const level = best === 4 && isDurable(independent, policy.durable) ? 5 : best;
  return {
    skill,
    attempts: rows.length,
    correct: rows.filter((r) => r.attempt.results[skill] === "correct").length,
    independent: independent.length,
    level: level < 0 ? null : level,
    label: level < 0 ? "Not practised yet" : policy.labels[policy.levels[level]],
    policyVersion: policy.version,
  };
}

// One label for a whole attempt: the lowest level among its correct skills.
export function attemptLabel(state, attempt, policy = POLICY) {
  const levels = attempt.skills
    .filter((k) => attempt.results[k] === "correct")
    .map((k) => attemptLevel(attempt, state.helpEvents, k, policy));
  if (!levels.length) return policy.labels.exposed;
  return policy.labels[policy.levels[Math.min(...levels)]];
}

// What an attempt still open would count as if answered correctly now.
export function pendingLabel(state, pending, skills, policy = POLICY) {
  const fake = { id: pending.id, results: Object.fromEntries(skills.map((k) => [k, "correct"])) };
  const level = Math.min(...skills.map((k) => attemptLevel(fake, state.helpEvents, k, policy)));
  return policy.labels[policy.levels[level]];
}
