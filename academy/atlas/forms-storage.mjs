// ATLAS Module 4 persistence: the optional `forms` section of the ATLAS
// document (skilltrail.atlas.forms v2). Version 1 remains readable through an
// explicit in-memory migration; version 2 freezes the applicable assistance
// provenance on every attempt so later saves or merges never change a
// historical verdict.
//
// The section is created by the first Module 4 save, so documents without it
// stay byte-identical. An attempt stores facts: the exercise, its seed and what
// the page showed. Verdict, skills and assistance are computed from those facts
// and the captured assistance provenance, so a stored or imported record cannot
// claim a result.
import {
  FORMS_COURSE, FORMS_LEARNER_FAILURES,
  formsEvaluationRef, getFormsItem, gradeForms, isFormsSeed,
} from "./forms-curriculum.mjs";
import { FORMS_LIMITS } from "./forms-protocol.mjs";

export const FORMS_STATE_SCHEMA = "skilltrail.atlas.forms";
export const FORMS_STATE_VERSION = 2;
export const FORMS_STATE_VERSION_V1 = 1;
export const FORMS_HELP_POLICY = Object.freeze({ id: "atlas-forms-help", version: 1, hintDays: 7 });
export const FORMS_HELP_POLICY_REF = `${FORMS_HELP_POLICY.id}@${FORMS_HELP_POLICY.version}`;
export const FORMS_STORAGE_LIMITS = Object.freeze({
  works: 150, revisionsPerWork: 40, attemptsPerWork: 40, assistancePerWork: 200, scenarios: 20, seeKeys: 12, autosaveMergeMs: 120000,
  // QA12 LOT A: ordinary revisions keep their 40-per-work cap. Proof revisions
  // of retained attempts (the check revision and the latest start/restore proof
  // at or before an attempt) are kept in addition, at most two per attempt.
  maxRevisionsPerWork: 40 + 40 * 2,
});
export const FORMS_REVISION_KINDS = Object.freeze(["autosave", "check", "start", "restore"]);
export const FORMS_HISTORICAL_REEVALUATION_REASON = "forms-evidence-history-incomplete";
export const FORMS_ASSISTANCE_REEVALUATION_REASON = "forms-assistance-provenance-unverified";
const FORMS_ASSISTANCE_SOURCES = Object.freeze(["captured", "legacy-v1", "legacy-v1-clean"]);
const FORMS_ASSISTANCE_LEVELS = Object.freeze(["independent", "with-help"]);

const isRecord = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const exact = (v, keys) => isRecord(v) && Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k));
const clone = (v) => structuredClone(v);
const canonical = (v) => (isRecord(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join()}}` : Array.isArray(v) ? `[${v.map(canonical).join()}]` : JSON.stringify(v));
// Dates are written by toISOString(), so they sort as text.
const isDate = (v) => typeof v === "string" && v.length === 24 && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString() === v;
const isWork = (v) => typeof v === "string" && /^atlas\.forms-[a-z0-9-]{1,60}$/.test(v);
const isId = (v) => typeof v === "string" && /^[A-Za-z0-9-]{8,100}$/.test(v);
const isCode = (v) => typeof v === "string" && v.length <= FORMS_LIMITS.codeChars;
const byDate = (a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
const check = (ok, message) => { if (!ok) throw Error("ATLAS forms: " + message); };

export const createFormsData = () => ({ schema: FORMS_STATE_SCHEMA, version: FORMS_STATE_VERSION, drafts: {}, revisions: {}, attempts: [], assistanceEvents: [], preferences: { lastActivityId: null } });
export const newFormsId = (kind) => `atlas-forms-${kind}-${crypto.randomUUID()}`;

function validObservation(o) {
  if (!isRecord(o) || Object.keys(o).length !== 1) return false;
  if (o.failure) {
    const f = o.failure;
    return exact(f, ["status", "name", "message", "line"]) && FORMS_LEARNER_FAILURES.includes(f.status) && typeof f.name === "string" && f.name.length <= 80 &&
      typeof f.message === "string" && f.message.length <= 300 && (f.line === null || (Number.isInteger(f.line) && f.line >= 1));
  }
  return Array.isArray(o.steps) && o.steps.length > 0 && o.steps.length <= FORMS_LIMITS.actions + 1 && o.steps.every((s) =>
    Array.isArray(s) && s.length >= 1 && s.length <= FORMS_STORAGE_LIMITS.seeKeys + 1 && s.every((v) => v === null || typeof v === "boolean" || (typeof v === "string" && v.length <= FORMS_LIMITS.valueChars)));
}

function validAssistanceRecord(a) {
  if (!exact(a, ["policy", "level", "eventIds", "moveId", "source"])) return false;
  if (a.policy !== FORMS_HELP_POLICY_REF || !FORMS_ASSISTANCE_LEVELS.includes(a.level) || !FORMS_ASSISTANCE_SOURCES.includes(a.source)) return false;
  if (!Array.isArray(a.eventIds) || a.eventIds.length > FORMS_STORAGE_LIMITS.assistancePerWork || !a.eventIds.every(isId) || new Set(a.eventIds).size !== a.eventIds.length) return false;
  if (!(a.moveId === null || isId(a.moveId))) return false;
  if (a.source === "legacy-v1-clean" && (a.level !== "independent" || a.eventIds.length !== 0 || a.moveId !== null)) return false;
  if (a.source === "legacy-v1" && (a.level !== "with-help" || a.eventIds.length === 0)) return false;
  if (a.source === "captured" && ((a.level === "with-help") !== (a.eventIds.length > 0))) return false;
  return true;
}

// Current schema v2 is strict. Schema v1 is still accepted by this structural
// validator for historical documents and backups; migrateFormsData converts it
// explicitly before normal persistence/merge (see contract.mjs). Records of an
// exercise version this page does not know are kept as they are and never
// credit anything (see formsVerdict).
export function validateFormsData(data) {
  check(isRecord(data) && data.schema === FORMS_STATE_SCHEMA, "unexpected section schema.");
  if (Number.isInteger(data.version) && data.version > FORMS_STATE_VERSION) throw Object.assign(Error(`ATLAS forms: version ${data.version} was written by a newer page and was left untouched.`), { name: "AtlasNewerVersionError" });
  check(data.version === FORMS_STATE_VERSION || data.version === FORMS_STATE_VERSION_V1, "unsupported section version.");
  check(exact(data, ["schema", "version", "drafts", "revisions", "attempts", "assistanceEvents", "preferences"]), "unexpected section shape.");
  const { works, revisionsPerWork, attemptsPerWork, assistancePerWork } = FORMS_STORAGE_LIMITS;
  const ids = new Set();
  const unique = (id) => { check(isId(id) && !ids.has(id), "invalid or duplicate record id."); ids.add(id); };
  check(isRecord(data.drafts) && Object.keys(data.drafts).length <= works, "invalid drafts.");
  for (const [work, d] of Object.entries(data.drafts)) check(isWork(work) && exact(d, ["code", "updatedAt"]) && isCode(d.code) && isDate(d.updatedAt), "invalid draft.");
  check(isRecord(data.revisions) && Object.keys(data.revisions).length <= works, "invalid revisions.");
  for (const [work, list] of Object.entries(data.revisions)) {
    check(isWork(work) && Array.isArray(list) && list.length > 0 && list.length <= FORMS_STORAGE_LIMITS.maxRevisionsPerWork, "invalid revision list.");
    list.forEach((r, i) => {
      check(exact(r, ["id", "at", "kind", "code"]) && isDate(r.at) && FORMS_REVISION_KINDS.includes(r.kind) && isCode(r.code) && (i === 0 || list[i - 1].at <= r.at), "invalid revision.");
      unique(r.id);
    });
  }
  const count = {};
  check(Array.isArray(data.attempts) && Array.isArray(data.assistanceEvents), "invalid history.");
  for (const a of data.attempts) {
    const baseKeys = ["id", "activityId", "version", "evaluationRef", "seed", "at", "codeRevisionId", "observations"];
    const shapeOk = data.version === FORMS_STATE_VERSION
      ? exact(a, [...baseKeys, "assistance"]) && validAssistanceRecord(a.assistance)
      : exact(a, baseKeys);
    check(shapeOk && isWork(a.activityId) && Number.isInteger(a.version) && a.version >= 1 &&
      a.evaluationRef === `atlas:${a.activityId}@${a.version}` && isFormsSeed(a.seed) && isDate(a.at) && isId(a.codeRevisionId) &&
      Array.isArray(a.observations) && a.observations.length > 0 && a.observations.length <= FORMS_STORAGE_LIMITS.scenarios && a.observations.every(validObservation), "invalid attempt.");
    const item = getFormsItem(a.activityId, a.version);
    if (item) {
      try {
        savedGrade(item, a); // already read at the last save, most often
      } catch {
        throw Error("ATLAS forms: invalid attempt.");
      }
    }
    unique(a.id);
    check((count[a.activityId] = (count[a.activityId] ?? 0) + 1) <= attemptsPerWork, "too many attempts.");
  }
  const helped = {};
  for (const e of data.assistanceEvents) {
    check(exact(e, ["id", "activityId", "version", "at", "kind", "index"]) && isWork(e.activityId) && Number.isInteger(e.version) && e.version >= 1 && isDate(e.at) &&
      (e.kind === "hint" ? Number.isInteger(e.index) && e.index >= 1 && e.index <= 10 : e.kind === "solution" && e.index === null), "invalid assistance record.");
    unique(e.id);
    check((helped[e.activityId] = (helped[e.activityId] ?? 0) + 1) <= assistancePerWork, "too many assistance records.");
  }
  check(Object.keys(count).length <= works && Object.keys(helped).length <= works, "too many exercises.");
  // Explicit bound: at most 40 ordinary revisions per work; only evidence of
  // retained attempts (check + help proof) may be kept above that cap.
  for (const [work, list] of Object.entries(data.revisions)) {
    const protectedIds = protectedRevisionIds(data, work, list);
    check(list.filter((r) => !protectedIds.has(r.id)).length <= revisionsPerWork, "invalid revision list.");
  }
  check(exact(data.preferences, ["lastActivityId"]) && (data.preferences.lastActivityId === null || isWork(data.preferences.lastActivityId)), "invalid preferences.");
  return true;
}

// Explicit schema v1 -> v2 migration. A v1 attempt never captured which
// assistance events applied at its date, and later v1 merges could have added
// revisions/events retroactively. We therefore do not pretend to know that
// provenance: a v1 attempt with no assistance event at or before its date is
// safely independent (legacy-v1-clean); any v1 attempt with a potentially
// applicable event is frozen conservatively as with-help and marked for a new
// evaluation. Student facts (observations, revisions, events, drafts) are kept
// intact. Nothing is invented, and no legacy attempt is promoted to autonomous.
function legacyAssistanceFor(data, attempt) {
  if (!isRecord(attempt) || typeof attempt.activityId !== "string" || !Number.isInteger(attempt.version) || typeof attempt.at !== "string") {
    return { policy: FORMS_HELP_POLICY_REF, level: "with-help", eventIds: [], moveId: null, source: "legacy-v1" };
  }
  const events = (Array.isArray(data.assistanceEvents) ? data.assistanceEvents : []).filter((e) =>
    isRecord(e) && e.activityId === attempt.activityId && e.version === attempt.version && isDate(e.at) && e.at <= attempt.at);
  if (!events.length) return { policy: FORMS_HELP_POLICY_REF, level: "independent", eventIds: [], moveId: null, source: "legacy-v1-clean" };
  const revisions = data.revisions?.[attempt.activityId];
  let moveId = null;
  if (Array.isArray(revisions)) for (const revision of revisions) {
    if (!isRecord(revision) || !isDate(revision.at)) continue;
    if (revision.at > attempt.at) break;
    if (MOVES.includes(revision.kind) && typeof revision.id === "string") moveId = revision.id;
  }
  return {
    policy: FORMS_HELP_POLICY_REF,
    level: "with-help",
    eventIds: [...new Set(events.map((e) => e.id).filter((id) => typeof id === "string" && isId(id)))],
    moveId,
    source: "legacy-v1",
  };
}

export function migrateFormsData(data) {
  if (!isRecord(data) || data.schema !== FORMS_STATE_SCHEMA) return data;
  if (Number.isInteger(data.version) && data.version > FORMS_STATE_VERSION) {
    throw Object.assign(Error(`ATLAS forms: version ${data.version} was written by a newer page and was left untouched.`), { name: "AtlasNewerVersionError" });
  }
  if (data.version !== FORMS_STATE_VERSION_V1) return data;
  // LOT A: a document declared v1 must satisfy the full historical v1 schema
  // before any transformation. In particular an attempt carrying the reserved
  // v2 `assistance` field is refused here instead of being treated as captured
  // provenance while the version is bumped to v2.
  validateFormsData(data);
  const upgraded = clone(data);
  upgraded.version = FORMS_STATE_VERSION;
  if (Array.isArray(upgraded.attempts)) {
    upgraded.attempts = upgraded.attempts.map((attempt) => isRecord(attempt)
      ? { ...clone(attempt), assistance: legacyAssistanceFor(data, attempt) }
      : attempt);
  }
  return upgraded;
}

export const formsRecordIds = (data) => (data ? [...Object.values(data.revisions).flat(), ...data.attempts, ...data.assistanceEvents].map((r) => r.id) : []);

// ---- Facts to verdicts --------------------------------------------------

// Help policy atlas-forms-help@1 (D-165), the rule of python@2: a hint stops
// Help policy atlas-forms-help@1 (D-165), the rule of python@2: a hint stops
// counting once the learner went back to the start code after it AND
// `hintDays` have passed. A seen solution always counts. Going back to earlier
// code brings the hint back. Without the saved proof of a new start, help counts.
const MOVES = ["start", "restore"];
export const hintEndsAt = (e) => new Date(Date.parse(e.at) + FORMS_HELP_POLICY.hintDays * 86_400_000).toISOString();
export const startedAgain = (data, e, at) => {
  const move = (data.revisions[e.activityId] ?? []).filter((r) => MOVES.includes(r.kind) && r.at <= at).at(-1);
  return move?.kind === "start" && move.at > e.at;
};
const faded = (data, e, at) => e.kind === "hint" && hintEndsAt(e) <= at && startedAgain(data, e, at);
export const activeAssistance = (data, activityId, version, at) => data.assistanceEvents.filter((e) => e.activityId === activityId && e.version === version && e.at <= at && !faded(data, e, at));

function latestMoveAt(data, activityId, at) {
  let proof = null;
  for (const revision of data.revisions?.[activityId] ?? []) {
    if (!isRecord(revision) || !isDate(revision.at)) continue;
    if (revision.at > at) break;
    if (MOVES.includes(revision.kind)) proof = revision;
  }
  return proof;
}

// Provenance captured at the exact moment an attempt is saved: the active
// assistance event ids and the latest move proof used by the policy. Later
// saves or merges may add events/revisions, but never rewrite this snapshot.
function capturedAssistance(data, activityId, version, at) {
  const applicable = activeAssistance(data, activityId, version, at);
  const move = latestMoveAt(data, activityId, at);
  return {
    policy: FORMS_HELP_POLICY_REF,
    level: applicable.length ? "with-help" : "independent",
    eventIds: applicable.map((e) => e.id),
    moveId: move?.id ?? null,
    source: "captured",
  };
}

// Revisions whose loss would silently change a stored verdict or its help
// level: every check revision referenced by a retained attempt, and the move
// proof captured for that attempt (or, for old records, the latest move at or
// before it). Ordinary draft revisions keep their own cap and never displace these.
function protectedRevisionIds(data, activityId, list) {
  const ids = new Set();
  const attempts = data.attempts ?? [];
  for (const attempt of attempts) {
    if (attempt.activityId !== activityId) continue;
    if (typeof attempt.codeRevisionId === "string") ids.add(attempt.codeRevisionId);
    if (isRecord(attempt.assistance)) {
      if (typeof attempt.assistance.moveId === "string") ids.add(attempt.assistance.moveId);
    } else {
      const proof = latestMoveAt(data, activityId, attempt.at);
      if (proof) ids.add(proof.id);
    }
  }
  return ids;
}

function historyForAttempt(data, attempt) {
  const revision = (data.revisions?.[attempt.activityId] ?? []).find((r) => r.id === attempt.codeRevisionId);
  return Boolean(revision && revision.kind === "check");
}

// Resolve the frozen assistance provenance of an attempt. A v2 captured record
// is complete when its event ids and move proof are still present. A migrated
// v1 record with potential help can never be verified: it stays with-help and
// asks for a new evaluation. Missing facts make provenance incomplete rather
// than inventing a level; incomplete provenance never credits independent.
function provenanceForAttempt(data, attempt) {
  const stored = isRecord(attempt.assistance) ? attempt.assistance : null;
  if (!stored) {
    const legacy = legacyAssistanceFor(data, attempt);
    return { level: legacy.level, complete: legacy.source === "legacy-v1-clean", source: legacy.source };
  }
  const levelOk = FORMS_ASSISTANCE_LEVELS.includes(stored.level);
  const sourceOk = FORMS_ASSISTANCE_SOURCES.includes(stored.source);
  const eventsPresent = Array.isArray(stored.eventIds) && stored.eventIds.every((id) =>
    typeof id === "string" && (data.assistanceEvents ?? []).some((e) => e.id === id && e.activityId === attempt.activityId && e.version === attempt.version));
  const movePresent = stored.moveId === null || (typeof stored.moveId === "string" && (data.revisions?.[attempt.activityId] ?? []).some((r) => r.id === stored.moveId && MOVES.includes(r.kind)));
  const complete = Boolean(sourceOk && levelOk && stored.source !== "legacy-v1" && eventsPresent && movePresent);
  return { level: complete ? stored.level : "with-help", complete, source: sourceOk ? stored.source : "unknown" };
}

// The grade of saved facts never changes, and every page asks for all of them.
// The key holds the facts themselves, so other facts are always graded again.
const grades = new Map();
function savedGrade(item, attempt) {
  const key = `${item.id}@${item.version}#${attempt.seed}:${JSON.stringify(attempt.observations)}`;
  let grade = grades.get(key);
  if (!grade) {
    grade = gradeForms(item, attempt.seed, attempt.observations);
    if (grades.size >= 3000) grades.clear(); // more than a saved history holds: it would be graded again each time
    grades.set(key, grade);
  }
  return grade;
}

export function formsVerdict(data, attempt) {
  const base = {
    id: attempt.id, activityId: attempt.activityId, version: attempt.version, at: attempt.at, known: false, passed: false, passedChecks: 0, totalChecks: 0,
    credits: {}, grade: null, historyComplete: false, assistanceComplete: false, assistanceSource: null,
    needsReevaluation: false, reevaluationReason: null,
  };
  const item = getFormsItem(attempt.activityId, attempt.version);
  if (!item) return base;
  let grade;
  try {
    grade = savedGrade(item, attempt);
  } catch {
    return base; // facts that do not fit the frozen exercise prove nothing
  }
  const provenance = provenanceForAttempt(data, attempt);
  const level = provenance.level;
  const historyComplete = historyForAttempt(data, attempt);
  const needsReevaluation = !historyComplete || !provenance.complete;
  return {
    ...base, known: true, grade, passed: grade.passed,
    outcome: grade.passed ? level : "not-yet",
    passedChecks: grade.checks.filter((c) => c.passed).length, totalChecks: grade.checks.length,
    credits: Object.fromEntries(Object.entries(grade.skills).filter(([, ok]) => ok).map(([skill]) => [skill, level])),
    historyComplete,
    assistanceComplete: provenance.complete,
    assistanceSource: provenance.source,
    needsReevaluation,
    reevaluationReason: !historyComplete ? FORMS_HISTORICAL_REEVALUATION_REASON : !provenance.complete ? FORMS_ASSISTANCE_REEVALUATION_REASON : null,
  };
}

// atlas-forms-durable@1 (Module 4) and atlas-lists-durable@1 (Module 5) follow
// the same rule: a skill counts when one attempt passed every check
// mapped to it. It is independent when no hint and no solution of that exercise
// still counted (FORMS_HELP_POLICY). A later failure never removes it, and the project can
// earn again, without help, four of the skills first practised with help.
export function formsEvidence(data, course = FORMS_COURSE) {
  const ids = course.items.map((item) => item.id);
  const verdicts = (data?.attempts ?? []).filter((a) => ids.includes(a.activityId) || (course === FORMS_COURSE && !getFormsItem(a.activityId))).map((a) => formsVerdict(data, a)).sort(byDate);
  const skills = Object.fromEntries(Object.entries(course.skills).map(([id, label]) => {
    const workItems = course.items.filter((item) => item.skills.includes(id)).map((item) => item.id);
    const tried = verdicts.filter((v) => v.known && workItems.includes(v.activityId));
    const earned = tried.filter((v) => v.credits[id]);
    const independent = earned.some((v) => v.credits[id] === "independent");
    return [id, { id, label, workItems, attempts: tried.length, status: independent ? "independent" : earned.length ? "with-help" : tried.length ? "not-yet" : "none", firstEvidenceAt: earned[0]?.at ?? null, lastEvidenceAt: earned.at(-1)?.at ?? null }];
  }));
  const passedItemIds = ids.filter((id) => verdicts.some((v) => v.activityId === id && v.passed));
  return { policy: course.policy, skills, verdicts, passedItemIds, unrecognised: verdicts.filter((v) => !v.known).length };
}

// ---- Changes (each one works on a fresh copy owned by the store) --------

const known = (activityId) => { const item = getFormsItem(activityId); check(item, "unknown exercise."); return item; };

function addRevision(data, activityId, revision) {
  const list = (data.revisions[activityId] ??= []);
  const last = list.at(-1);
  if (last && revision.at < last.at) revision.at = last.at; // the clock went back
  if (revision.kind === "autosave" && last?.kind === "autosave" && Date.parse(revision.at) - Date.parse(last.at) < FORMS_STORAGE_LIMITS.autosaveMergeMs) Object.assign(last, { code: revision.code, at: revision.at });
  else list.push(revision);
  return list;
}

// Ordinary revisions keep the historical 40-entry cap and the old policy of
// protecting recent moves inside that cap. Revisions carrying a retained
// attempt's proof are never retired by subsequent saves or merges.
function trimRevisions(data, activityId, list, keep = FORMS_STORAGE_LIMITS.revisionsPerWork) {
  const protectedIds = protectedRevisionIds(data, activityId, list);
  const ordinary = list.filter((r) => !protectedIds.has(r.id));
  const excess = ordinary.length - keep;
  if (excess <= 0) return list;
  const moves = new Set(ordinary.filter((r) => MOVES.includes(r.kind)).map((r) => r.id).slice(-Math.floor(keep / 2) || ordinary.length));
  let drop = excess;
  const dropped = new Set();
  for (const revision of ordinary) {
    if (drop <= 0) break;
    if (moves.has(revision.id)) continue;
    dropped.add(revision.id);
    drop--;
  }
  return list.filter((r) => !dropped.has(r.id));
}

export function saveFormsDraft(data, { activityId, code, kind = "autosave", at }) {
  known(activityId);
  check(isCode(code), `the code is longer than ${FORMS_LIMITS.codeChars.toLocaleString("en-GB")} characters.`);
  const list = addRevision(data, activityId, { id: newFormsId("revision"), at, kind, code });
  data.revisions[activityId] = trimRevisions(data, activityId, list, FORMS_STORAGE_LIMITS.revisionsPerWork);
  // Same content saved again by itself: not an edit, so the date stays.
  const before = data.drafts[activityId];
  data.drafts[activityId] = { code, updatedAt: kind === "autosave" && before?.code === code ? before.updatedAt : at };
  data.preferences.lastActivityId = activityId;
}

// Oldest first, but never the attempts that carry the evidence: a pass is
// removed only when nothing else is left, and the first ones last. Check
// revisions that belonged only to removed attempts are retired with them.
function trimAttempts(data, activityId, keep = FORMS_STORAGE_LIMITS.attemptsPerWork) {
  const mine = data.attempts.filter((a) => a.activityId === activityId);
  const excess = mine.length - keep;
  if (excess <= 0) return 0;
  const seen = new Set();
  const rank = new Map(mine.sort(byDate).map((a) => {
    const verdict = formsVerdict(data, a);
    const facts = Object.entries(verdict.credits).map(([s, level]) => `${s}:${level}`);
    if (verdict.passed) facts.push(`passed:${verdict.outcome}`); // the exercise as a whole
    const fresh = facts.filter((k) => !seen.has(k));
    fresh.forEach((k) => seen.add(k));
    return [a, fresh.length ? 1 : 0];
  }));
  const drop = new Set([...mine].sort((a, b) => rank.get(a) - rank.get(b)).slice(0, excess));
  data.attempts = data.attempts.filter((a) => !drop.has(a));
  const stillReferenced = new Set(data.attempts.filter((a) => a.activityId === activityId && typeof a.codeRevisionId === "string").map((a) => a.codeRevisionId));
  const retired = new Set([...drop].map((a) => a.codeRevisionId).filter((id) => typeof id === "string" && !stillReferenced.has(id)));
  if (retired.size && data.revisions?.[activityId]) {
    const kept = data.revisions[activityId].filter((r) => !(r.kind === "check" && retired.has(r.id)));
    if (kept.length) data.revisions[activityId] = kept;
    else delete data.revisions[activityId];
  }
  return excess;
}

// A shorter history when the whole ATLAS document gets large (storage.mjs).
export function thinFormsHistory(data, keep) {
  for (const work of new Set(data.attempts.map((a) => a.activityId))) trimAttempts(data, work, keep);
  for (const work of Object.keys(data.revisions)) {
    const kept = trimRevisions(data, work, data.revisions[work], keep);
    if (kept.length) data.revisions[work] = kept;
    else delete data.revisions[work];
  }
}

export function saveFormsAttempt(data, { activityId, code, seed, observations, at }) {
  const item = known(activityId);
  check(isCode(code), "invalid code.");
  gradeForms(item, seed, observations); // refuses facts that do not fit the exercise
  // Help already opened must count even if the device clock went back since.
  const latest = data.assistanceEvents.filter((e) => e.activityId === activityId).reduce((max, e) => (e.at > max ? e.at : max), at);
  const revision = { id: newFormsId("revision"), at, kind: "check", code };
  const list = addRevision(data, activityId, revision);
  data.drafts[activityId] = { code, updatedAt: at };
  data.preferences.lastActivityId = activityId;
  const attempt = {
    id: newFormsId("attempt"), activityId, version: item.version, evaluationRef: formsEvaluationRef(item), seed, at: latest, codeRevisionId: revision.id, observations: clone(observations),
    assistance: capturedAssistance(data, activityId, item.version, latest),
  };
  data.attempts.push(attempt);
  trimAttempts(data, activityId);
  data.revisions[activityId] = trimRevisions(data, activityId, data.revisions[activityId] ?? list, FORMS_STORAGE_LIMITS.revisionsPerWork);
  return attempt.id;
}

// Only the first opening of each hint or solution is a new fact, until a hint
// stops counting: opened again, it counts again.
export function saveFormsAssistance(data, { activityId, kind, index = null, at }) {
  const item = known(activityId);
  if (data.assistanceEvents.some((e) => e.activityId === activityId && e.version === item.version && e.kind === kind && e.index === index && !faded(data, e, at))) return;
  data.assistanceEvents.push({ id: newFormsId("help"), activityId, version: item.version, at, kind, index });
}

// ---- Backups ------------------------------------------------------------

const KINDS = ["drafts", "revisions", "attempts", "assistanceEvents"];

// Same rules as the other sections: records are added by id, identical ones
// are skipped, and a conflict always keeps what is already on this device.
export function mergeFormsData(current, incoming, usedIds = new Set()) {
  const report = { ...Object.fromEntries(KINDS.map((k) => [k, { added: 0, duplicates: 0, conflicts: 0 }])), dropped: 0, conflicts: [], totals: null };
  const currentForms = current ? migrateFormsData(current) : null;
  const source = migrateFormsData(incoming);
  const data = currentForms ? clone(currentForms) : createFormsData();
  const mine = new Map([...Object.values(data.revisions).flat(), ...data.attempts, ...data.assistanceEvents].map((r) => [r.id, r]));
  const add = (kind, record, target) => {
    const existing = mine.get(record.id);
    if (existing ? canonical(existing) === canonical(record) : false) report[kind].duplicates++;
    else if (existing || usedIds.has(record.id)) { report[kind].conflicts++; report.conflicts.push({ kind: `forms ${kind}`, id: record.id }); }
    else { report[kind].added++; usedIds.add(record.id); target.push(clone(record)); }
  };
  for (const [work, draft] of Object.entries(source.drafts)) {
    if (!Object.hasOwn(data.drafts, work)) { data.drafts[work] = clone(draft); report.drafts.added++; }
    else if (canonical(data.drafts[work]) === canonical(draft)) report.drafts.duplicates++;
    else { report.drafts.conflicts++; report.conflicts.push({ kind: "forms draft", id: work }); }
  }
  for (const [work, list] of Object.entries(source.revisions)) {
    const target = [...(data.revisions[work] ?? [])];
    for (const r of list) add("revisions", r, target);
    if (!target.length) continue;
    target.sort(byDate);
    data.revisions[work] = target;
  }
  for (const a of source.attempts) add("attempts", a, data.attempts);
  for (const e of source.assistanceEvents) add("assistanceEvents", e, data.assistanceEvents);
  data.attempts.sort(byDate);
  data.assistanceEvents.sort(byDate);
  const beforeRevisions = Object.values(data.revisions).reduce((n, list) => n + list.length, 0);
  let droppedAttempts = 0;
  for (const work of new Set(data.attempts.map((a) => a.activityId))) droppedAttempts += trimAttempts(data, work);
  for (const work of Object.keys(data.revisions)) {
    const trimmed = trimRevisions(data, work, data.revisions[work], FORMS_STORAGE_LIMITS.revisionsPerWork);
    if (trimmed.length) data.revisions[work] = trimmed;
    else delete data.revisions[work];
  }
  const afterRevisions = Object.values(data.revisions).reduce((n, list) => n + list.length, 0);
  report.dropped += droppedAttempts + (beforeRevisions - afterRevisions);
  data.preferences.lastActivityId ??= source.preferences.lastActivityId;
  report.totals = Object.fromEntries(["added", "duplicates", "conflicts"].map((k) => [k, KINDS.reduce((n, kind) => n + report[kind][k], 0)]));
  return { data, report };
}

export const formsCounts = (data) => ({ drafts: Object.keys(data.drafts).length, revisions: Object.values(data.revisions).flat().length, attempts: data.attempts.length, assistanceEvents: data.assistanceEvents.length });
