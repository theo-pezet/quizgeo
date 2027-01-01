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
  // v2 (final Bedrock review): "Correction shown" instead of "reviewed",
  // exposures before an attempt, old attempts not counted for retention,
  // library split into definition and worked example.
  version: 2,
  levels: ["exposed", "assisted", "guided", "with-reference", "independent", "durable"],
  // Learner-facing words: describe what happened, never a fault.
  labels: {
    // A wrong answer only proves the correction was displayed, not read.
    exposed: "Not solved yet · correction shown",
    assisted: "Solved with the worked solution",
    guided: "Solved with guidance",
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
  // Help seen with no exercise open (lesson, formula) still caps an attempt
  // on the same skill started within this many minutes.
  exposureWindowMinutes: 30,
  // v1/v2 saves did not record help seen before an attempt started, so an
  // old "independent" result is shown as such but is not enough to claim
  // retention.
  legacyCountsForDurable: false,
});

const DAY = 86400000;

// The helps of each attempt, and under null those seen with no exercise open.
// The list only grows: what was read stays, and only the new ones are added.
const indexes = new WeakMap();
export function helpsByAttempt(events) {
  let index = indexes.get(events);
  if (!index || index.read > events.length) indexes.set(events, (index = { read: 0, of: new Map() }));
  for (; index.read < events.length; index.read++) {
    const e = events[index.read], id = e.attemptId;
    (index.of.get(id) ?? index.of.set(id, []).get(id)).push(e);
  }
  return index.of;
}

// Level reached by one attempt on one skill, or null if the attempt did
// not evaluate that skill. A wrong answer is level 0: the learner saw the
// correction.
export function attemptLevel(attempt, events, skill, policy = POLICY) {
  if (!(skill in attempt.results)) return null;
  if (attempt.results[skill] !== "correct") return 0;
  let level = 4;
  const start = Date.parse(attempt.startedAt ?? attempt.at);
  const window = policy.exposureWindowMinutes * 60000;
  const helps = helpsByAttempt(events);
  const counts = (e) => {
    if (e.skills.includes(skill)) level = Math.min(level, policy.ceiling[e.type] ?? 1);
  };
  (helps.get(attempt.id) ?? []).forEach(counts);
  for (const e of helps.get(null) ?? []) {
    const t = Date.parse(e.at);
    if (t <= start && start - t <= window) counts(e);
  }
  return level;
}

// True if `rule.successes` independent successes exist, each at least
// `minDaysApart` days after the previous one, on distinct cases if asked.
export function isDurable(independent, rule = POLICY.durable) {
  const list = [...independent]
    .map((a) => ({ caseId: a.caseId, t: Date.parse(a.at) }))
    .filter((a) => Number.isFinite(a.t))
    .sort((a, b) => a.t - b.t);
  const gap = rule.minDaysApart * DAY;
  if (rule.successes === 2 && rule.distinctCases && !rule.forceSearch) return pairExists(list, gap);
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

// Exact linear check for the default rule (two successes, distinct cases):
// only the earliest success of each case can start the best pair and only
// the latest can end it, so comparing the two earliest starts with the two
// latest ends (from different cases) is enough. Replaces a cap on the
// number of successes searched, which could miss an old valid pair.
function pairExists(list, gap) {
  const first = new Map(),
    last = new Map();
  for (const a of list) {
    if (!first.has(a.caseId) || a.t < first.get(a.caseId)) first.set(a.caseId, a.t);
    if (!last.has(a.caseId) || a.t > last.get(a.caseId)) last.set(a.caseId, a.t);
  }
  const starts = [...first].sort((a, b) => a[1] - b[1]).slice(0, 2);
  const ends = [...last].sort((a, b) => b[1] - a[1]).slice(0, 2);
  return starts.some(([c1, t1]) => ends.some(([c2, t2]) => c1 !== c2 && t2 - t1 >= gap));
}

// Summary of one skill across every attempt.
export function skillEvidence(state, skill, policy = POLICY) {
  const rows = [];
  for (const a of state.attempts) {
    const level = attemptLevel(a, state.helpEvents, skill, policy);
    if (level !== null) rows.push({ attempt: a, level });
  }
  const independent = rows.filter((r) => r.level === 4).map((r) => r.attempt);
  const forRetention = policy.legacyCountsForDurable
    ? independent
    : independent.filter((a) => !a.legacy);
  const best = rows.reduce((m, r) => Math.max(m, r.level), -1);
  const level = best === 4 && isDurable(forRetention, policy.durable) ? 5 : best;
  return {
    skill,
    lastAt: rows.map((r) => r.attempt.at).sort().at(-1) ?? null,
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
  const label = policy.labels[policy.levels[Math.min(...levels)]];
  // Some skills right, others not: the attempt as a whole is not solved.
  return levels.length < attempt.skills.length ? `Partly ${label[0].toLowerCase()}${label.slice(1)}` : label;
}

// What an attempt still open would count as if answered correctly now.
export function pendingLabel(state, pending, skills, policy = POLICY) {
  const fake = {
    id: pending.id,
    startedAt: pending.startedAt,
    results: Object.fromEntries(skills.map((k) => [k, "correct"])),
  };
  const level = Math.min(...skills.map((k) => attemptLevel(fake, state.helpEvents, k, policy)));
  return policy.labels[policy.levels[level]];
}
