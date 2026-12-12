import { generateCase, grade, parseAnswer } from "./finance-engine.mjs";
export const key = "skilltrail.academy.finance.v2";
export const legacy = "skilltrail.academy.finance.v1";
const initial = () => ({
  version: 2,
  seed: 1,
  trainingSeed: 100001,
  attempts: [],
  recommendations: {},
  pending: {},
  notes: [],
});
const strings = (a) =>
  Array.isArray(a) && a.every((x) => typeof x === "string");
const record = (x) => x && typeof x === "object" && !Array.isArray(x);
export function load(raw, old) {
  if (raw === null && old === null) return initial();
  const s = JSON.parse(raw ?? old);
  generateCase(s.seed);
  if (
    !s.seed ||
    s.version !== (raw === null ? 1 : 2) ||
    !record(s.recommendations) ||
    !strings(Object.values(s.recommendations)) ||
    !Array.isArray(s.attempts) ||
    !s.attempts.every(
      (a) =>
        typeof a.caseId === "string" &&
        (a.help === undefined || strings(a.help)) &&
        (a.skillIds === undefined || strings(a.skillIds)) &&
        (a.contentVersion !== 2 || (strings(a.help) && strings(a.skillIds))) &&
        strings(a.correctKeys) &&
        Number.isInteger(a.score) &&
        ["independent", "assisted"].includes(a.kind) &&
        typeof a.at === "string",
    )
  )
    throw Error("Invalid history");
  if (raw === null)
    return {
      ...initial(),
      seed: s.seed,
      attempts: s.attempts,
      recommendations: s.recommendations,
    };
  generateCase(s.trainingSeed);
  if (
    !record(s.pending) ||
    !Object.keys(s.pending).every((m) => ["train", "pro"].includes(m)) ||
    !Object.values(s.pending).every(
      (p) =>
        strings(p.help) &&
        (!p.hint || p.help.length > 0) &&
        Number.isInteger(p.hint) &&
        p.hint >= 0 &&
        p.hint <= 3,
    ) ||
    !Array.isArray(s.notes)
  )
    throw Error("Invalid session");
  return s;
}
export function openStore(storage, writable, warn) {
  let snapshot,
    old,
    state = initial(),
    blocked = false;
  function stop(message) {
    blocked = true;
    warn(
      message + " Local writes disabled. Export this session before reloading.",
    );
  }
  try {
    snapshot = storage.getItem(key);
    old = storage.getItem(legacy);
    state = load(snapshot, old);
    if (!writable)
      stop("Another tab is active or browser locks are unavailable.");
  } catch {
    stop("Storage unavailable or unreadable. Existing data left untouched.");
  }
  return {
    state,
    save() {
      if (blocked) return false;
      try {
        if (
          storage.getItem(key) !== snapshot ||
          storage.getItem(legacy) !== old
        ) {
          stop("Progress changed elsewhere.");
          return false;
        }
        const next = JSON.stringify(state);
        storage.setItem(key, next);
        snapshot = next;
        return true;
      } catch {
        stop("Could not save progress.");
        return false;
      }
    },
  };
}
export function scenario(s, m) {
  return generateCase(m === "train" ? s.trainingSeed : s.seed);
}
export function begin(s, m) {
  const id = scenario(s, m).id;
  return (s.pending[m] ??= {
    help: s.attempts.some((a) => a.caseId === id) ? ["retry"] : [],
    hint: 0,
  });
}
export function assist(s, reason, otherMetricsOnly = false) {
  for (const [m, p] of Object.entries(s.pending)) {
    if (otherMetricsOnly && m === "train") continue;
    if (!p.help.includes(reason)) p.help.push(reason);
  }
}
export function submit(s, m, answers) {
  const p = s.pending[m];
  if (!p) return null;
  const data = scenario(s, m);
  const items = grade(data, answers).items.filter(
    (i) => m === "pro" || i.key === "paidMediaCAC",
  );
  if (items.some((i) => i.status === "invalid")) return null;
  const correctKeys = items
    .filter((i) => i.status === "correct")
    .map((i) => i.key);
  const attempt = {
    caseId: data.id,
    mode: m === "train" ? "Training" : "Deep work",
    skillIds: items.map((i) => i.key),
    contentVersion: 2,
    help: [...p.help],
    kind: p.help.length ? "assisted" : "independent",
    score: correctKeys.length,
    total: items.length,
    correctKeys,
    answers,
    at: new Date().toISOString(),
  };
  s.attempts.push(attempt);
  delete s.pending[m];
  assist(s, "worked correction", m === "train");
  return { attempt, items };
}
export function compute(a, op, b) {
  const x = parseAnswer(a),
    y = parseAnswer(b);
  if (x === null || y === null) return null;
  return (
    { "+": x + y, "−": x - y, "×": x * y, "÷": y === 0 ? null : x / y }[op] ??
    null
  );
}
