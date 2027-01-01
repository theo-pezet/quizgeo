// Learner progress, save format v3 (Mission Bedrock).
//
// Principles
// - Store facts, not verdicts: attempts, answers and help events. Whether an
//   attempt counts as independent is computed later by a versioned policy.
// - Every record has an id. New ids are random; ids of records migrated from
//   v1/v2 are derived from their content (see ids.mjs), so re-migrating or
//   re-importing the same history never duplicates it.
// - An attempt stores the figures the learner actually saw (`snapshot`) and
//   the generator that produced them, so a future generator cannot rewrite
//   past cases.
// - Old saves (v1, v2) are never modified or deleted. They are read and
//   merged into v3 on every start, which is idempotent.

import { fromTheFigures, fromTheSteps, typicalMistake } from "./typical-mistakes.mjs";
import { whyNot } from "./why-not.mjs";
import { generateCase, grade, parseAnswer } from "./finance-engine.mjs";
import { generateCase2 } from "./sim/finance2.mjs";
import { splitSign } from "./answer-sign.mjs";
import { uuid, hash, canonical } from "./ids.mjs";
import { helpsByAttempt } from "./evidence.mjs";
import { checkGames, mergeGames } from "./games.mjs";
import { metricSkill, registryVersion } from "./skills.mjs";
import { GENERATORS as CONTENT_GENERATORS, exerciseFor, itemOf } from "./content/index.mjs";
import { gradeSheet } from "./sheet/grade.mjs";

export const key = "skilltrail.academy.finance.v3";
export const legacyKeys = [
  "skilltrail.academy.finance.v2",
  "skilltrail.academy.finance.v1",
];
export const storageKeys = [key, ...legacyKeys];
// Display preferences, kept apart from progress (see academy.mjs).
export const prefKeys = ["skilltrail.academy.prefs.theme"];
// Unreadable saves set aside by the learner are copied under this prefix.
export const quarantinePrefix = "skilltrail.academy.finance.quarantine.";
export const CONTENT_VERSION = 3;
// New Training and Deep work cases use the simulator (finance@2). Old
// attempts, and exercises opened before Summit, keep finance@1.
export const GENERATOR = Object.freeze({ id: "finance", version: 2 });
export const LEGACY_GENERATOR = Object.freeze({ id: "finance", version: 1 });
export const MAX_SEED = 4294967295;
export const TEXT_LIMIT = 4000;
export const NOTES_PER_CASE = 20;

const generators = { "finance@1": generateCase, "finance@2": generateCase2 };
const knownGenerator = (g) =>
  isRecord(g) && Boolean(generators[`${g.id}@${g.version}`] || CONTENT_GENERATORS[`${g.id}@${g.version}`]);
// Slots: the CAC workspace ("train", "pro"), lesson items ("ex:<lesson>/<item>")
// and review items ("rv:<lesson>/<item>@<skill>", one per reviewed skill, so a
// review never reuses an item opened in a lesson or for another skill).
const isItemSlot = (m) => /^ex:[\w.-]+\/[\w.-]+$/.test(m) || /^rv:[\w.-]+\/[\w.-]+@[\w.-]+$/.test(m);
const isSlot = (m) => m === "train" || m === "pro" || isItemSlot(m);
const METRICS = Object.keys(metricSkill);
export const MODE_METRICS = { train: ["paidMediaCAC"], pro: METRICS };
const FIELDS = ["revenue", "cogs", "adSpend", "attributedRevenue", "newCustomers"];
export const HELP_TYPES = [
  "retry",
  "solution",
  "worked-example",
  "hint",
  "definition",
  "tool",
  "unknown",
];

const now = () => new Date().toISOString();
const isRecord = (x) => x && typeof x === "object" && !Array.isArray(x);
const strings = (a) => Array.isArray(a) && a.every((x) => typeof x === "string");
const isSeed = (n) => Number.isInteger(n) && n >= 0 && n <= MAX_SEED;
const isDate = (t) => typeof t === "string" && Number.isFinite(Date.parse(t));
const unique = (list) => new Set(list).size === list.length;
const fail = (what) => {
  throw Error("Invalid " + what);
};

export function initial() {
  return {
    schema: "skilltrail.academy.finance",
    version: 3,
    registryVersion,
    seeds: { pro: 1, train: 100001 },
    attempts: [],
    helpEvents: [],
    pending: {},
    notes: [],
    prefs: {},
  };
}

export function caseFor(ref) {
  const make = generators[`${ref.id}@${ref.version}`];
  if (!make) throw Error(`Unknown generator ${ref.id}@${ref.version}`);
  return make(ref.seed);
}

const snapshotOf = (data) => Object.fromEntries(FIELDS.map((f) => [f, data[f]]));
const skillsOf = (mode) => MODE_METRICS[mode].map((k) => metricSkill[k]);

// ---------- Validation of v3 ----------

function checkGenerator(g) {
  if (g === null) return;
  if (!isRecord(g) || typeof g.id !== "string" || !Number.isInteger(g.version) || !isSeed(g.seed))
    fail("generator");
}
function checkSnapshot(x, mode) {
  if (x === null) return;
  if (!isRecord(x)) fail("snapshot");
  if (mode === "exercise") {
    if (!Array.isArray(x.fields) || !x.fields.every((f) => isRecord(f) && typeof f.key === "string" && Number.isFinite(f.expected)))
      fail("exercise snapshot");
  } else if (!FIELDS.every((f) => Number.isFinite(x[f]))) fail("snapshot");
}
function checkPending(m, p) {
  if (
    !isSlot(m) ||
    (isItemSlot(m) && (p?.mode !== "exercise" || !strings(p.skills) || !isRecord(p.skillOf) || !isRecord(p.snapshot))) ||
    !isRecord(p) ||
    (!isItemSlot(m) && p.mode !== undefined && p.mode !== m) ||
    typeof p.id !== "string" ||
    typeof p.caseId !== "string" ||
    !Number.isInteger(p.hint) ||
    p.hint < 0 ||
    p.hint > 3 ||
    !isRecord(p.generator) ||
    // An open exercise must be displayable: its generator must exist here.
    !knownGenerator(p.generator)
  )
    fail("pending attempt");
  checkGenerator(p.generator);
  if (!isItemSlot(m) && p.snapshot !== undefined) checkSnapshot(p.snapshot, m);
}

// An exercise opened in a newer version is unknown here after a return to
// this one. It must not make the whole save unreadable: it waits, untouched,
// in `openLater`, and opens again in a version that knows it. The one opened
// here in the meantime, if any, wins.
export function sortOpen(s) {
  if (!isRecord(s) || !isRecord(s.pending)) return s;
  const later = isRecord(s.openLater) ? { ...s.openLater } : {};
  const pending = {};
  for (const [m, p] of Object.entries(s.pending))
    if (isItemSlot(m) && isRecord(p) && isRecord(p.generator) && typeof p.generator.id === "string" && Number.isInteger(p.generator.version) && !knownGenerator(p.generator)) later[m] = p;
    else pending[m] = p;
  for (const [m, p] of Object.entries(later)) {
    if (pending[m] || !isRecord(p) || !knownGenerator(p.generator)) continue;
    try {
      checkPending(m, p);
    } catch {
      continue;
    }
    pending[m] = p;
    delete later[m];
  }
  const { openLater, ...rest } = s;
  return Object.keys(later).length ? { ...rest, pending, openLater: later } : { ...rest, pending };
}

export function validate(s) {
  if (!isRecord(s) || s.schema !== "skilltrail.academy.finance" || s.version !== 3) fail("save");
  if (!isRecord(s.seeds) || !isSeed(s.seeds.pro) || !isSeed(s.seeds.train)) fail("seeds");
  if (!Array.isArray(s.attempts) || !Array.isArray(s.helpEvents) || !Array.isArray(s.notes))
    fail("collections");
  if (!isRecord(s.pending) || !isRecord(s.prefs ?? {})) fail("session");
  if (s.exerciseSeeds !== undefined && (!isRecord(s.exerciseSeeds) || !Object.entries(s.exerciseSeeds).every(([k, v]) => isSlot(k) && isSeed(v))))
    fail("exercise seeds");
  if (
    s.ignoredLegacy !== undefined &&
    (!isRecord(s.ignoredLegacy) ||
      !Object.entries(s.ignoredLegacy).every(
        ([k, h]) => legacyKeys.includes(k) && typeof h === "string",
      ))
  )
    fail("ignored saves");
  for (const a of s.attempts) {
    if (
      !isRecord(a) ||
      typeof a.id !== "string" ||
      typeof a.caseId !== "string" ||
      !["train", "pro", "exercise"].includes(a.mode) ||
      (a.mode === "exercise" && (typeof a.lessonId !== "string" || typeof a.itemId !== "string")) ||
      !isDate(a.at) ||
      (a.startedAt !== undefined && !isDate(a.startedAt)) ||
      !strings(a.skills) ||
      !unique(a.skills) ||
      !isRecord(a.results) ||
      // Every evaluated skill has exactly one result.
      Object.keys(a.results).length !== a.skills.length ||
      !a.skills.every((k) => k in a.results) ||
      !Object.values(a.results).every((r) => ["correct", "incorrect"].includes(r)) ||
      !isRecord(a.answers ?? {})
    )
      fail("attempt");
    checkGenerator(a.generator);
    checkSnapshot(a.snapshot, a.mode);
  }
  const attemptsById = new Map(s.attempts.map((a) => [a.id, a]));
  for (const e of s.helpEvents)
    if (
      !isRecord(e) ||
      typeof e.id !== "string" ||
      // null: help seen while no exercise was open (exposure before an attempt).
      !(e.attemptId === null || typeof e.attemptId === "string") ||
      !HELP_TYPES.includes(e.type) ||
      !strings(e.skills) ||
      !isDate(e.at) ||
      // Help attached to a finished attempt must concern the same case.
      (attemptsById.has(e.attemptId) && e.caseId !== attemptsById.get(e.attemptId).caseId)
    )
      fail("help event");
  for (const n of s.notes)
    if (
      !isRecord(n) ||
      typeof n.id !== "string" ||
      typeof n.caseId !== "string" ||
      typeof n.text !== "string" ||
      n.text.length > TEXT_LIMIT ||
      !(n.at === null || isDate(n.at))
    )
      fail("note");
  for (const kind of ["attempts", "helpEvents", "notes"])
    if (!unique(s[kind].map((r) => r.id))) fail("duplicate " + kind + " id");
  checkGames(s.games);
  for (const [m, p] of Object.entries(s.pending)) checkPending(m, p);
  return s;
}

// ---------- Legacy saves (v1, v2) ----------

// Same rules as the v2 loader written by Codex, except that seed 0 is valid.
function checkLegacy(s, version) {
  if (
    !isRecord(s) ||
    s.version !== version ||
    !isSeed(s.seed) ||
    !isRecord(s.recommendations) ||
    !strings(Object.values(s.recommendations)) ||
    !Array.isArray(s.attempts) ||
    !s.attempts.every(
      (a) =>
        isRecord(a) &&
        typeof a.caseId === "string" &&
        (a.help === undefined || strings(a.help)) &&
        (a.skillIds === undefined || strings(a.skillIds)) &&
        strings(a.correctKeys) &&
        Number.isInteger(a.score) &&
        ["independent", "assisted"].includes(a.kind) &&
        typeof a.at === "string",
    )
  )
    fail(`v${version} history`);
  if (version === 2) {
    if (
      !isSeed(s.trainingSeed) ||
      !isRecord(s.pending) ||
      !Object.entries(s.pending).every(
        ([m, p]) =>
          ["train", "pro"].includes(m) &&
          isRecord(p) &&
          strings(p.help) &&
          Number.isInteger(p.hint) &&
          p.hint >= 0 &&
          p.hint <= 3,
      ) ||
      !Array.isArray(s.notes) ||
      !s.notes.every(
        (n) => isRecord(n) && typeof n.caseId === "string" && typeof n.text === "string",
      )
    )
      fail("v2 session");
  }
  return s;
}

// Old help labels -> help types and skills (see legacyHelpSkills).
export function legacyHelpType(label) {
  if (label === "retry") return "retry";
  const hint = /^CAC hint (\d)$/.exec(label);
  if (hint) return ["hint", "definition", "solution"][Number(hint[1]) - 1] ?? "unknown";
  if (label === "worked lesson" || label === "worked correction") return "worked-example";
  if (FORMULA_METRIC[label]) return "definition";
  return "unknown";
}

const FORMULA_METRIC = {
  "Paid-media CAC": "paidMediaCAC",
  "Gross Profit": "grossProfit",
  "Gross Margin Rate": "grossMarginRate",
  ROAS: "roas",
  "Gross Profit Less Ads": "grossProfitLessAds",
};
// Which skills an old help label concerned. When unknown, all of them.
export function legacyHelpSkills(label, skills) {
  if (FORMULA_METRIC[label]) return [metricSkill[FORMULA_METRIC[label]]];
  if (/^CAC hint \d$/.test(label) || label === "worked lesson") return [metricSkill.paidMediaCAC];
  return skills;
}

// The converted record must not depend on which old key it was read from:
// v2 saves contain the v1 history unchanged, so both copies must give the
// exact same record (same id, same content) and merge as duplicates.
function legacyAttempt(a) {
  const metrics = (a.skillIds ?? METRICS).filter((k) => metricSkill[k]);
  const id =
    "legacy-" +
    hash(
      canonical({
        caseId: a.caseId,
        at: a.at,
        answers: a.answers,
        score: a.score,
        correctKeys: a.correctKeys,
        kind: a.kind,
        help: a.help,
        mode: a.mode,
      }),
    );
  const seed = /^finance-v1-(\d+)$/.exec(a.caseId);
  const generator = seed && isSeed(Number(seed[1])) ? { ...LEGACY_GENERATOR, seed: Number(seed[1]) } : null;
  const attempt = {
    id,
    caseId: a.caseId,
    mode: a.mode === "Training" ? "train" : "pro",
    generator,
    snapshot: generator ? snapshotOf(caseFor(generator)) : null,
    snapshotSource: "regenerated",
    contentVersion: a.contentVersion ?? 1,
    skills: metrics.map((k) => metricSkill[k]),
    results: Object.fromEntries(
      metrics.map((k) => [metricSkill[k], a.correctKeys.includes(k) ? "correct" : "incorrect"]),
    ),
    answers: isRecord(a.answers) ? a.answers : {},
    at: a.at,
    // `mode: null` marks the v1 prototype, which had one five-metric exercise.
    legacy: { kind: a.kind, help: a.help ?? [], mode: a.mode ?? null },
  };
  const labels = a.help?.length ? a.help : a.kind === "assisted" ? ["retry"] : [];
  const events = labels.map((label) => ({
    id: "legacy-" + hash(id + "|" + label),
    attemptId: id,
    caseId: a.caseId,
    type: legacyHelpType(label),
    skills: legacyHelpSkills(label, attempt.skills).filter((k) => attempt.skills.includes(k)),
    label,
    at: a.at,
  }));
  return { attempt, events };
}

function legacyNotes(s) {
  const notes = (s.notes ?? []).map((n) => ({
    id: "legacy-" + hash(canonical({ caseId: n.caseId, at: n.at ?? null, text: n.text })),
    caseId: n.caseId,
    at: typeof n.at === "string" ? n.at : null,
    text: n.text.slice(0, TEXT_LIMIT),
  }));
  for (const [caseId, text] of Object.entries(s.recommendations))
    if (!notes.some((n) => n.caseId === caseId && n.text === text))
      notes.push({
        id: "legacy-" + hash(canonical({ caseId, recommendation: text })),
        caseId,
        at: null,
        text: text.slice(0, TEXT_LIMIT),
      });
  return notes;
}

export function fromLegacy(s, version) {
  checkLegacy(s, version);
  const attempts = [],
    helpEvents = [];
  for (const a of s.attempts) {
    const r = legacyAttempt(a);
    attempts.push(r.attempt);
    helpEvents.push(...r.events);
  }
  return { attempts, helpEvents, notes: legacyNotes(s) };
}

// ---------- Room for a long history ----------

// The exercise text is more than half of a stored attempt, and the frozen
// generator reproduces it. Past the most recent attempts, the text is left
// out when the generator gives back exactly the same one, and only then.
// Nothing else changes: answers, results and dates stay as they were.
export const FULL_ATTEMPTS = 50;
const THIN_PER_SAVE = 100;

export function thinAttempt(a) {
  if (a.mode !== "exercise" || !a.snapshot || !a.generator) return a;
  try {
    if (canonical(shownOf(exerciseFor(a.generator))) !== canonical(a.snapshot)) return a;
  } catch {
    return a;
  }
  return { ...a, snapshot: null, snapshotSource: "generator" };
}

const kept = new WeakSet(); // attempts whose text cannot be reproduced
export function thinHistory(s, left = THIN_PER_SAVE) {
  for (let i = s.attempts.length - FULL_ATTEMPTS - 1; i >= 0 && left; i--) {
    const a = s.attempts[i];
    if (a.mode !== "exercise" || !a.snapshot || kept.has(a)) continue;
    left--;
    const thin = thinAttempt(a);
    if (thin === a) kept.add(a);
    else s.attempts[i] = thin;
  }
}

// ---------- Merging (migration and import) ----------

// Adds records whose id is unknown. A known id with identical content is a
// duplicate and is skipped. A known id with different content is a conflict:
// it is reported and the existing record is kept, never silently replaced.
export function merge(s, incoming) {
  const report = { added: 0, duplicates: 0, conflicts: [] };
  const caseOf = new Map(
    [...s.attempts, ...(incoming.attempts ?? [])].map((a) => [a.id, a.caseId]),
  );
  for (const kind of ["attempts", "helpEvents", "notes"]) {
    const byId = new Map(s[kind].map((r) => [r.id, r]));
    for (const r of incoming[kind] ?? []) {
      const existing = byId.get(r.id);
      if (kind === "helpEvents" && caseOf.has(r.attemptId) && caseOf.get(r.attemptId) !== r.caseId)
        report.conflicts.push({ kind, id: r.id, reason: "case mismatch" });
      else if (!existing) {
        s[kind].push(r);
        byId.set(r.id, r);
        report.added++;
      } else if (canonical(existing) === canonical(r) || (kind === "attempts" && canonical(thinAttempt(existing)) === canonical(thinAttempt(r)))) report.duplicates++;
      else report.conflicts.push({ kind, id: r.id });
    }
  }
  if (incoming.games?.length) mergeGames(s, incoming.games, report);
  return report;
}

// raw: { [storage key]: string | null }. Throws if a present save is
// unreadable (error.keys lists them), so the caller can block writes and
// leave everything untouched. A legacy save the learner chose to set aside
// is skipped while its content is unchanged (`ignoredLegacy`, by hash).
export function load(raw, setAside = {}) {
  const fresh = raw[key] == null;
  const bad = [];
  let s = initial();
  if (!fresh)
    try {
      s = validate(sortOpen(JSON.parse(raw[key])));
    } catch {
      bad.push(key);
    }
  const ignored = { ...s.ignoredLegacy, ...setAside };
  const legacy = legacyKeys.map((k, i) => {
    if (raw[k] == null || ignored[k] === hash(raw[k])) return null;
    try {
      return fromLegacy(JSON.parse(raw[k]), 2 - i);
    } catch {
      bad.push(k);
      return null;
    }
  });
  if (bad.length) throw Object.assign(Error("Unreadable save"), { keys: bad });
  if (Object.keys(ignored).length) s.ignoredLegacy = ignored;
  const [m2, m1] = legacy;
  const v2 = m2 && JSON.parse(raw[legacyKeys[0]]);
  const v1 = m1 && JSON.parse(raw[legacyKeys[1]]);
  const reports = [];
  if (m2) reports.push(merge(s, m2));
  if (m1) reports.push(merge(s, m1));
  if (fresh && v2) {
    s.seeds = { pro: v2.seed, train: v2.trainingSeed };
    for (const [m, p] of Object.entries(v2.pending)) {
      const pending = begin(s, m);
      pending.hint = p.hint;
      for (const label of p.help)
        if (label !== "retry")
          addHelpTo(s, pending, legacyHelpType(label), legacyHelpSkills(label, skillsOf(m)), label);
    }
  } else if (fresh && v1) s.seeds.pro = v1.seed;
  return { state: s, reports };
}

export function openStore(storage, writable, warn) {
  let snapshot = {},
    state = initial(),
    blocked = false,
    unreadable = [],
    conflicts = [];
  const read = () => Object.fromEntries(storageKeys.map((k) => [k, storage.getItem(k)]));
  function stop(message) {
    blocked = true;
    warn(message + " Local writes disabled. Export this session before reloading.");
  }
  try {
    snapshot = read();
    const loaded = load(snapshot);
    state = loaded.state;
    // Old records whose converted form differs from the one already saved:
    // the saved version is kept and the learner is told.
    conflicts = loaded.reports.flatMap((r) => r.conflicts);
    if (!writable) stop("Another tab is active or browser locks are unavailable.");
  } catch (e) {
    unreadable = e.keys ?? [];
    stop("Storage unavailable or unreadable. Existing data left untouched.");
  }
  return {
    state,
    blocked: () => blocked,
    conflicts: () => [...conflicts],
    // Keys holding a save that could not be read (empty if storage itself failed).
    unreadable: () => [...unreadable],
    // Current text of every Academy key, for backups. Never throws.
    raw() {
      const out = {};
      try {
        for (const k of storageKeys) out[k] = storage.getItem(k);
        for (const k of prefKeys) out[k] = storage.getItem(k);
        for (let i = 0; i < storage.length; i++) {
          const k = storage.key(i);
          if (k?.startsWith(quarantinePrefix)) out[k] = storage.getItem(k);
        }
      } catch {}
      return out;
    },
    // Explicit learner action: copy each unreadable save under the
    // quarantine prefix, verify the copy, then continue without it. Legacy
    // keys stay untouched (skipped by hash); an unreadable v3 save is
    // replaced only after its copy is verified. Needs this tab's lock.
    setAside() {
      if (!writable || !unreadable.length) return false;
      try {
        const current = read();
        if (storageKeys.some((k) => current[k] !== snapshot[k])) return false;
        const stamp = now().replace(/[:.]/g, "-");
        const ignore = {};
        for (const k of unreadable) {
          const copy = quarantinePrefix + stamp + "." + k.split(".").pop();
          storage.setItem(copy, current[k]);
          if (storage.getItem(copy) !== current[k]) return false;
          if (k !== key) ignore[k] = hash(current[k]);
        }
        const base = unreadable.includes(key) ? { ...current, [key]: null } : current;
        const next = load(base, ignore).state;
        storage.setItem(key, JSON.stringify(next));
        return true;
      } catch {
        return false;
      }
    },
    save() {
      if (blocked) return false;
      try {
        const current = read();
        if (storageKeys.some((k) => current[k] !== snapshot[k])) {
          stop("Progress changed elsewhere.");
          return false;
        }
        thinHistory(state);
        let next = JSON.stringify(state);
        try {
          storage.setItem(key, next);
        } catch {
          // The browser is out of room, for example after putting two devices
          // together: every old text goes at once, then one more try.
          thinHistory(state, Infinity);
          next = JSON.stringify(state);
          storage.setItem(key, next);
        }
        snapshot[key] = next;
        return true;
      } catch {
        stop("Could not save progress.");
        return false;
      }
    },
  };
}

// ---------- Practice ----------

// The case for a mode: the open one (with the figures frozen when it was
// opened, if any), or the next one.
export function scenario(s, m) {
  const p = s.pending[m];
  const data = caseFor(p?.generator ?? { ...GENERATOR, seed: s.seeds[m] });
  return p?.snapshot ? { ...data, ...p.snapshot } : data;
}

function addHelpTo(s, p, type, skills, label, extra = {}) {
  const evaluated = p.skills ?? skillsOf(p.mode ?? (p === s.pending.train ? "train" : "pro"));
  const scope = skills.filter((k) => evaluated.includes(k));
  if (!scope.length) return null;
  const same = s.helpEvents.find(
    (e) => e.attemptId === p.id && e.type === type && e.label === label,
  );
  if (same) return same;
  const event = { id: uuid(), attemptId: p.id, caseId: p.caseId, type, skills: scope, label, at: now(), ...extra };
  s.helpEvents.push(event);
  return event;
}

export function begin(s, m) {
  if (s.pending[m]) return s.pending[m];
  const generator = { ...GENERATOR, seed: s.seeds[m] };
  const data = caseFor(generator);
  const p = (s.pending[m] = { id: uuid(), mode: m, caseId: data.id, generator, snapshot: snapshotOf(data), startedAt: now(), hint: 0 });
  if (s.attempts.some((a) => a.caseId === data.id))
    addHelpTo(s, p, "retry", skillsOf(m), "retry");
  return p;
}

export const EXPOSURE_TYPES = ["worked-example", "definition", "solution"];
export const EXPOSURE_DEDUP_MINUTES = 30;

// Records help for every open attempt that evaluates one of `skills`.
// Returns the modes it was recorded for. Help seen while no exercise uses
// that skill (a lesson, a formula) is kept as an exposure with attemptId
// null, so an attempt started soon after is not mistaken for independent
// work (the evidence policy decides how much that counts).
export function help(s, type, skills, label, extra) {
  const modes = Object.entries(s.pending)
    .filter(([, p]) => addHelpTo(s, p, type, skills, label, extra))
    .map(([m]) => m);
  if (!modes.length && EXPOSURE_TYPES.includes(type) && !extra?.sourceCaseId) {
    const since = Date.now() - EXPOSURE_DEDUP_MINUTES * 60000;
    const recent = s.helpEvents.some(
      (e) => e.attemptId === null && e.label === label && e.type === type && Date.parse(e.at) > since,
    );
    if (!recent)
      s.helpEvents.push({ id: uuid(), attemptId: null, caseId: null, type, skills: [...skills], label, at: now() });
  }
  return modes;
}

export const helpOf = (s, attemptId) => [...(helpsByAttempt(s.helpEvents).get(attemptId) ?? [])];

export const score = (a) => Object.values(a.results).filter((r) => r === "correct").length;

export function submit(s, m, answers) {
  const p = s.pending[m];
  if (!p) return null;
  // Grade on the figures shown (frozen at begin); exercises opened before
  // Summit have no snapshot and regenerate from their frozen generator.
  const data = p.snapshot ?? snapshotOf(caseFor(p.generator));
  const read = Object.fromEntries(Object.entries(answers ?? {}).map(([k, v]) => [k, readAnswer(v, k)]));
  if (Object.values(read).some((r) => r.error)) return null;
  answers = Object.fromEntries(Object.entries(read).map(([k, r]) => [k, r.text]));
  const items = grade(data, answers).items.filter((i) => MODE_METRICS[m].includes(i.key));
  if (items.some((i) => i.status === "invalid")) return null;
  const attempt = {
    id: p.id,
    caseId: p.caseId,
    mode: m,
    generator: p.generator,
    snapshot: snapshotOf(data),
    snapshotSource: "shown",
    contentVersion: CONTENT_VERSION,
    skills: items.map((i) => metricSkill[i.key]),
    results: Object.fromEntries(items.map((i) => [metricSkill[i.key], i.status])),
    answers: Object.fromEntries(items.map((i) => [i.key, String(answers[i.key])])),
    startedAt: p.startedAt,
    at: now(),
  };
  s.attempts.push(attempt);
  delete s.pending[m];
  help(s, "worked-example", attempt.skills, "worked correction", { sourceCaseId: attempt.caseId });
  return { attempt, items };
}

export function nextCase(s, m) {
  if (s.seeds[m] >= MAX_SEED) return false;
  s.seeds[m]++;
  delete s.pending[m];
  return true;
}

// ---------- Recommendations ----------

// Stable sort: equal times keep insertion order.
const byTime = (a, b) => (a.at ?? "").localeCompare(b.at ?? "");

export function recommendation(s, caseId) {
  return s.notes.filter((n) => n.caseId === caseId).sort(byTime).at(-1)?.text;
}

export function recommendations(s) {
  const ids = [...new Set(s.notes.map((n) => n.caseId))];
  return Object.fromEntries(ids.map((id) => [id, recommendation(s, id)]));
}

// Saves a new version of the recommendation for a case. Keeps the
// NOTES_PER_CASE most recent versions per case.
export function note(s, caseId, text) {
  if (typeof text !== "string") return false;
  text = text.slice(0, TEXT_LIMIT);
  if (text === (recommendation(s, caseId) ?? "")) return false;
  s.notes.push({ id: uuid(), caseId, at: now(), text });
  const mine = s.notes.filter((n) => n.caseId === caseId).sort(byTime);
  const drop = new Set(mine.slice(0, -NOTES_PER_CASE).map((n) => n.id));
  if (drop.size) s.notes = s.notes.filter((n) => !drop.has(n.id));
  return true;
}

// ---------- Answers and calculator ----------

// Unit expected for each metric, and the unit words a learner may type.
export const METRIC_UNIT = {
  grossProfit: "€",
  grossMarginRate: "%",
  paidMediaCAC: "€",
  roas: "×",
  grossProfitLessAds: "€",
};
const UNIT_WORDS = {
  "€": "€", eur: "€", euro: "€", euros: "€", "%": "%", x: "×", "×": "×",
  pp: "pp", pts: "pp", points: "pp", "percentage points": "pp",
};
const UNIT_NAME = { "€": "euros", "%": "a percentage", "×": "a multiple (×)", pp: "percentage points", "": "a plain number" };

// Reads an answer for one metric. A unit is optional; if one is typed it
// must be the metric's unit: "30.15 %" is not accepted as a CAC in euros.
// Returns { text } (without the unit) or { error } explaining the mismatch.
export function readAnswer(value, metric) {
  let { sign, rest: t } = splitSign(String(value ?? "").trim());
  let unit = null;
  const lead = /^(€|eur)\s*/i.exec(t);
  if (lead) {
    unit = "€";
    t = t.slice(lead[0].length);
    if (!sign) ({ sign, rest: t } = splitSign(t));
  }
  const tail = /\s*(€|eur|euros?|%|x|×|pp|pts|points|percentage points)$/i.exec(t);
  if (tail) {
    const u = UNIT_WORDS[tail[1].toLowerCase()];
    if (unit && u !== unit) return { error: "Use one unit only." };
    unit = u;
    t = t.slice(0, -tail[0].length).trim();
  }
  // `metric` is a finance metric key, or directly a unit ("€", "%", "×", "pp", "").
  const expected = METRIC_UNIT[metric] ?? metric;
  if (unit && expected !== undefined && unit !== expected)
    return {
      error:
        expected === "pp" && unit === "%"
          ? "This answer is a change in percentage points (pp), not a percentage."
          : `This value is in ${UNIT_NAME[unit]}, but the answer is expected in ${UNIT_NAME[expected]}.`,
    };
  return { text: sign + t };
}

// Calculator input: the unit is ignored (no metric involved).
// Learners often type the unit. "72%", "€30.15", "1.6x" and "1.6 ×" are
// read as 72, 30.15, 1.6 and 1.6. Grouping separators stay refused:
// "1,000" could mean one thousand or one.
export function normalizeAnswer(value) {
  const { sign, rest } = splitSign(String(value ?? "").trim().replace(/^€\s*/, ""));
  return sign + rest
    .replace(/^€\s*/, "")
    .replace(/\s*(%|€|x|×|EUR)$/i, "")
    .trim();
}

// Calculator input: dot or comma, up to 12 decimals, so a previous result
// can be reused without rounding it first.
export function parseNumber(value) {
  const t = normalizeAnswer(value);
  if (!/^[+-]?(?:\d+(?:[.,]\d{1,12})?|[.,]\d{1,12})$/.test(t)) return null;
  return Number(t.replace(",", "."));
}

export function compute(a, op, b) {
  const x = parseNumber(a),
    y = parseNumber(b);
  if (x === null || y === null) return null;
  const r = { "+": x + y, "−": x - y, "×": x * y, "÷": y === 0 ? null : x / y }[op] ?? null;
  return r === null || !Number.isFinite(r) ? null : r;
}

// ---------- Lesson items (exercises and quick checks) ----------

export const slotOf = (lessonId, itemId) => `ex:${lessonId}/${itemId}`;

// What the learner sees, frozen when the item opens. Grading always uses
// these figures, never a regenerated case.
function shownOf(ex) {
  return {
    context: ex.context,
    question: ex.question,
    data: ex.data,
    chart: ex.chart ?? null,
    // Customer Economics: a small read-only table, and a flag for figures
    // that come from the cohort model rather than from real data.
    table: ex.table ?? null,
    simulated: ex.simulated ?? false,
    // Spreadsheet items: the grid shown, and hidden variants used to check
    // that formulas follow the cells.
    sheet: ex.sheet ?? null,
    fields: ex.fields.map(({ key, label, unit, expected, decimals, type, options }) => ({ key, label, unit: unit ?? "", expected, decimals: decimals ?? 2, type: type ?? "number", options: options ?? null })),
  };
}

// Can this page show the figures frozen in an open exercise? A save made by a
// very different version, or damaged, may hold a text where a table is expected.
const listOf = (x, ok) => Array.isArray(x) && x.every(ok);
const isText = (x) => typeof x === "string";
const isCell = (x) => isText(x) || Number.isFinite(x);
const isTable = (t) => isRecord(t) && listOf(t.columns, isText) && listOf(t.rows, (row) => listOf(row, isCell));
const isSheet = (x) => isRecord(x) && isRecord(x.cells) && listOf(x.variants, (v) => isRecord(v) && isRecord(v.cells) && isRecord(v.expected));
// The two charts that exercises draw: columns, or lines with a level to reach.
const areNumbers = (v) => listOf(v, Number.isFinite) && v.length > 0;
const isChart = (c) =>
  isRecord(c) && isText(c.title) && listOf(c.labels, isText) &&
  (c.type === "line"
    ? listOf(c.series, (x) => isRecord(x) && isText(x.name) && areNumbers(x.values)) && c.series.length > 0 && (c.reference == null || (isRecord(c.reference) && isText(c.reference.name) && Number.isFinite(c.reference.value)))
    : c.type === undefined && areNumbers(c.values));
export function showable(shown) {
  return isRecord(shown) && isText(shown.context) && isText(shown.question) && listOf(shown.data, isRecord) &&
    (shown.chart == null || isChart(shown.chart)) && (shown.table == null || isTable(shown.table)) && (shown.sheet == null || isSheet(shown.sheet)) &&
    shown.fields?.length > 0 && listOf(shown.fields, (f) => isRecord(f) && isText(f.key) && /^[A-Z]\d+$/.test(f.key) === (shown.sheet != null) && isText(f.label) &&
      (f.type === "choice" ? listOf(f.options, isText) && Number.isInteger(f.expected) && f.expected >= 0 && f.expected < f.options.length : Number.isFinite(f.expected) || (shown.sheet != null && (isText(f.expected) || typeof f.expected === "boolean"))));
}
// The open exercise of a slot. Figures that cannot be shown are made again from
// the frozen generator and case number: the same exercise, with its help.
export function openedItem(s, slot) {
  const p = s.pending[slot];
  if (p && !showable(p.snapshot)) p.snapshot = shownOf(exerciseFor(p.generator));
  return p;
}

// opts.slot / opts.seed: used by reviews (their own slot, a chosen case).
export function beginItem(s, lessonId, itemId, opts = {}) {
  const slot = opts.slot ?? slotOf(lessonId, itemId);
  if (s.pending[slot]) return openedItem(s, slot);
  const item = itemOf(lessonId, itemId);
  if (!item) throw Error("Unknown item " + slot);
  const seed = opts.seed ?? s.exerciseSeeds?.[slot] ?? 1;
  const generator = { ...item.ref, seed };
  const ex = exerciseFor(generator);
  const p = (s.pending[slot] = {
    id: uuid(),
    mode: "exercise",
    lessonId,
    itemId,
    caseId: ex.id,
    generator,
    // A question bank decides per case which skill it evaluates.
    skills: [...new Set(Object.values(ex.skillOf ?? item.skillOf))],
    skillOf: { ...(ex.skillOf ?? item.skillOf) },
    snapshot: shownOf(ex),
    startedAt: now(),
    hint: 0,
  });
  if (s.attempts.some((a) => a.caseId === ex.id)) addHelpTo(s, p, "retry", p.skills, "retry");
  return p;
}

// One cent away on an amount of €1 or more is a matter of rounding, not of
// method: 26.325 can be written 26.32 or 26.33. Whole numbers stay strict.
const lastDigit = (f, x) => f.decimals >= 2 && Math.abs(f.expected) >= 1 && Math.abs(x - f.expected) <= 10 ** -f.decimals + 1e-9;

const near = (f, x) => Math.abs(x - f.expected) <= 0.5 * 10 ** -f.decimals + 1e-9;

// “156,800” is a decimal for some people, and thousands for others and on our
// own pages. Read as a decimal it would be marked wrong without a word: ask.
const asThousands = (text) => /^([+-]?)([1-9]\d{0,2}),(\d{3})$/.exec(String(text).trim().replaceAll("−", "-"));
// For the calculator, which gives its result and says how it read the number.
export function decimalNote(text) {
  const m = asThousands(text);
  return m ? `“${String(text).trim()}” was read as ${Number(`${m[1]}${m[2]}.${m[3]}`)}. If you mean thousands, write ${m[1]}${m[2]}${m[3]}.` : "";
}
function twoReadings(text) {
  const m = asThousands(text);
  return m ? `“${text}” can be read in two ways. Write ${m[1]}${m[2]}${m[3]}, or ${m[1]}${m[2]}.${m[3]} with a dot for a decimal.` : null;
}

// “1.290” is how several countries write 1290. Only asked for an amount of 1000
// or more, where nobody means one point something.
const dotThousands = (text, f) => {
  const m = /^([+-]?)([1-9]\d{0,2})\.(\d{3})$/.exec(String(text).trim().replaceAll("−", "-"));
  return m && Math.abs(f.expected) >= 1000 ? `“${text}” can be read in two ways. Write ${m[1]}${m[2]}${m[3]} for thousands, or ${Number(`${m[1]}${m[2]}.${m[3]}0`).toFixed(2)} for a decimal.` : null;
};
// A number written in another way: the same figure, as this page reads it.
const NOT_READ = "Enter a number, using a dot or a comma for decimals and no thousands separators.";
export function notRead(text) {
  let t = String(text).trim().replace(/[−–]/g, "-").replace(/^(?:[~≈=]|about)\s*/i, "").replace(/\s*(?:percent|times|per cent)$/i, "").replace(/^[×x]\s*/i, "").replace(/\.$/, "");
  t = t.replace(/^\((\d.*)\)$/, "-$1").replace(/^(\d.*\d|\d)-$/, "-$1");
  if (/^[+-]?\d{1,3}(?:[\s'’]\d{3})+(?:[.,]\d+)?$/.test(t)) t = t.replace(/[\s'’]/g, "").replace(",", ".");
  else if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(t)) t = t.replaceAll(",", "");
  else if (/^[+-]?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(t)) t = t.replaceAll(".", "").replace(",", ".");
  return t !== String(text).trim() && parseNumber(t) !== null ? `“${String(text).trim()}” is not read here. Write ${t}` : NOT_READ;
}

// Generic checks that apply to any numeric answer, after the exercise's own.
function generalDiagnosis(f, x) {
  if (f.unit === "%" && Math.abs(x * 100 - f.expected) < 0.01 && f.expected !== 0)
    return "This looks like a decimal; multiply by 100 for a percentage.";
  if (f.expected !== 0 && Math.abs(x + f.expected) < 0.01) return "Right size, wrong sign.";
  if (f.expected !== 0 && Math.abs(x - f.expected) / Math.abs(f.expected) < 0.01)
    return "Very close: round only at the end of the calculation.";
  return null;
}

// Other cases of the same exercise, to tell its calculation from a coincidence.
function otherCases(generator) {
  try {
    return [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => exerciseFor({ ...generator, seed }));
  } catch {
    return [];
  }
}

// Returns null if nothing is open, { errors } if an answer cannot be read,
// or { attempt, items } once graded.
export function submitItem(s, slot, answers) {
  const p = s.pending[slot];
  if (!p) return null;
  if (p.snapshot.sheet) return finish(s, slot, p, gradeSheet(p.snapshot.sheet, p.snapshot.fields, answers), answers);
  const errors = {},
    read = {};
  for (const f of p.snapshot.fields) {
    const raw = String(answers?.[f.key] ?? "").trim();
    if (f.type === "choice") {
      const i = Number(raw);
      if (raw === "" || !Number.isInteger(i) || i < 0 || i >= f.options.length) errors[f.key] = "Choose one option.";
      else read[f.key] = i;
      continue;
    }
    const r = readAnswer(raw, f.unit);
    const x = r.error ? null : parseNumber(r.text);
    if (r.error) errors[f.key] = r.error;
    else if (x === null) errors[f.key] = notRead(raw);
    else if (twoReadings(r.text) && !near(f, x)) errors[f.key] = twoReadings(r.text);
    else if (dotThousands(r.text, f) && !near(f, x)) errors[f.key] = dotThousands(r.text, f);
    else read[f.key] = x;
  }
  if (Object.keys(errors).length) return { errors };
  let ex = null;
  try {
    ex = exerciseFor(p.generator);
  } catch {}
  const items = p.snapshot.fields.map((f) => {
    const x = read[f.key];
    const exact = f.type === "choice" ? x === f.expected : near(f, x);
    const typical = exact || f.type === "choice" ? null : (ex?.diagnose?.(f.key, x) ?? null);
    const ok = exact || (f.type !== "choice" && !typical && lastDigit(f, x));
    const message = ok ? null : f.type === "choice" ? whyNot(p.generator?.id, f.options[x]) : (typical ?? typicalMistake(p.generator?.id, ex, p.snapshot.fields, f.key, x) ?? generalDiagnosis(f, x) ?? fromTheFigures(p.snapshot.data, otherCases(p.generator), f, x) ?? fromTheSteps(ex?.steps, f, x));
    return { key: f.key, label: f.label, unit: f.unit, type: f.type, options: f.options, status: ok ? "correct" : "incorrect", answer: x, expected: f.expected, message };
  });
  return finish(s, slot, p, { items: followedFrom(ex, items) }, answers);
}

// A field calculated from the learner's own right answers to other fields. The
// page asks for two decimals: starting again from them is not a mistake.
function followedFrom(ex, items) {
  if (!ex?.follow) return items;
  const read = Object.fromEntries(items.map((i) => [i.key, i.answer]));
  const right = new Set(items.filter((i) => i.status === "correct").map((i) => i.key));
  return items.map((i) => {
    const rules = i.status === "correct" ? [] : (ex.follow[i.key] ?? []);
    if (!rules.some(({ from, value }) => from.every((k) => right.has(k)) && Math.abs(value(read, ex.raw) - i.answer) <= 0.0101)) return i;
    right.add(i.key); // the next field can start from this one
    return { ...i, status: "correct", message: `Accepted: you started from your rounded answers. Without rounding on the way: ${i.expected}${i.unit === "%" ? "%" : ""}.` };
  });
}

// Records a graded item: one result per skill (correct only if all of its
// fields are), then closes the open item.
function finish(s, slot, p, graded, answers) {
  if (graded.errors) return { errors: graded.errors };
  const { items } = graded;
  const results = {};
  for (const it of items) {
    const skill = p.skillOf[it.key];
    results[skill] = results[skill] === "incorrect" || it.status === "incorrect" ? "incorrect" : "correct";
  }
  const attempt = {
    id: p.id,
    caseId: p.caseId,
    mode: "exercise",
    lessonId: p.lessonId,
    itemId: p.itemId,
    generator: p.generator,
    snapshot: p.snapshot,
    snapshotSource: "shown",
    contentVersion: CONTENT_VERSION,
    skills: p.skills,
    results,
    fieldResults: Object.fromEntries(items.map((i) => [i.key, i.status])),
    answers: Object.fromEntries(p.snapshot.fields.map((f) => [f.key, String(answers?.[f.key] ?? "")])),
    startedAt: p.startedAt,
    at: now(),
  };
  s.attempts.push(attempt);
  delete s.pending[slot];
  help(s, "worked-example", attempt.skills, "worked correction", { sourceCaseId: attempt.caseId });
  return { attempt, items };
}

export function nextItem(s, slot) {
  s.exerciseSeeds ??= {};
  const seed = s.exerciseSeeds[slot] ?? 1;
  if (seed >= MAX_SEED) return false;
  s.exerciseSeeds[slot] = seed + 1;
  delete s.pending[slot];
  return true;
}
