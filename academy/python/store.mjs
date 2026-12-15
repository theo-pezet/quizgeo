// Python workspace storage: versioned, separate from every Academy key.
// Format documented in academy/python/STORAGE.md.
//
// - Code: per exercise, a list of revisions (append-only, capped) and a head.
//   An autosave replaces the previous autosave if it is recent, so typing
//   does not flood the history; Run, Test, Reset and Import create kept
//   revisions.
// - Evidence: test runs (attempts) and help (hints, solution) — never plain
//   runs: running code is not evidence of competence.
// - Never throws on a storage failure: reports it, keeps the in-memory copy,
//   and never overwrites a save it could not read.

import { uuid, canonical } from "../ids.mjs";

export const KEY = "skilltrail.python.v1";
export const SCHEMA = "skilltrail.python";
export const VERSION = 1;
export const BACKUP_FORMAT = "skilltrail.python.backup";
export const LIMITS = Object.freeze({ codeChars: 100_000, revisionsPerExercise: 40, attempts: 5000, help: 5000, importBytes: 5_000_000 });
const AUTOSAVE_MERGE_MS = 120_000;
const KINDS = ["autosave", "run", "test", "reset", "import", "start"];
const HELP = ["hint-1", "hint-2", "hint-3", "solution"];

export const empty = () => ({ schema: SCHEMA, version: VERSION, exercises: {}, attempts: [], help: [] });
const isRecord = (x) => x && typeof x === "object" && !Array.isArray(x);
const isDate = (t) => typeof t === "string" && Number.isFinite(Date.parse(t));
const isId = (s) => typeof s === "string" && /^[A-Za-z0-9._:-]{1,80}$/.test(s);
const fail = (what) => {
  throw Error("Invalid Python save: " + what);
};

export function validate(s) {
  if (!isRecord(s) || s.schema !== SCHEMA || s.version !== VERSION) fail("format");
  if (!isRecord(s.exercises) || !Array.isArray(s.attempts) || !Array.isArray(s.help)) fail("collections");
  for (const [ex, e] of Object.entries(s.exercises)) {
    if (!isId(ex) || !isRecord(e) || !Array.isArray(e.revisions) || !e.revisions.length) fail("exercise " + ex);
    const ids = new Set();
    for (const r of e.revisions) {
      if (!isRecord(r) || !isId(r.id) || ids.has(r.id) || !isDate(r.at) || typeof r.code !== "string" || r.code.length > LIMITS.codeChars || !KINDS.includes(r.kind)) fail("revision of " + ex);
      ids.add(r.id);
    }
    if (!ids.has(e.head)) fail("head of " + ex);
  }
  const seen = new Set();
  for (const a of s.attempts) {
    if (!isRecord(a) || !isId(a.id) || seen.has(a.id) || !isId(a.exerciseId) || !Number.isInteger(a.version) || !isDate(a.at) || !Number.isInteger(a.seed) || !Number.isInteger(a.passed) || !Number.isInteger(a.total) || a.passed < 0 || a.passed > a.total || typeof a.ok !== "boolean") fail("attempt");
    seen.add(a.id);
  }
  if (s.reviews !== undefined) {
    if (!isRecord(s.reviews)) fail("reviews");
    for (const [k, r] of Object.entries(s.reviews))
      if (!isId(k) || !isRecord(r) || !Array.isArray(r.checked) || !r.checked.every((n) => Number.isInteger(n) && n >= 0 && n < 50) || !isDate(r.at)) fail("review " + k);
  }
  for (const h of s.help) {
    if (!isRecord(h) || !isId(h.id) || seen.has(h.id) || !isId(h.exerciseId) || !HELP.includes(h.type) || !isDate(h.at)) fail("help");
    seen.add(h.id);
  }
  return s;
}

// storage: a Web Storage-like object. writable: this tab may write (the
// Academy tab lock). Returns an object; `problem` tells the interface what
// went wrong, if anything.
export function openPythonStore(storage, { writable = true, now = () => new Date().toISOString() } = {}) {
  let data = empty();
  let readOnly = !writable;
  let problem = writable ? null : "Another tab is active: this tab can read your Python code but not save it.";
  let raw = null;
  try {
    raw = storage.getItem(KEY);
    if (raw != null) data = validate(JSON.parse(raw));
  } catch {
    // Unreadable: never overwrite it. Work in memory; the learner can export.
    readOnly = true;
    problem = "Your saved Python work could not be read, so nothing will be saved over it. Export it from the Python page before anything else.";
  }
  function persist() {
    if (readOnly) return false;
    try {
      if (storage.getItem(KEY) !== raw) {
        readOnly = true;
        problem = "Your Python work changed in another tab. Saving is paused here; reload the page.";
        return false;
      }
      const next = JSON.stringify(data);
      storage.setItem(KEY, next);
      raw = next;
      return true;
    } catch {
      problem = "This browser refused to save (storage full or blocked). Your code is still on screen: export it.";
      return false;
    }
  }
  const api = {
    get data() {
      return data;
    },
    readOnly: () => readOnly,
    problem: () => problem,
    rawText: () => raw,
    code(exerciseId) {
      const e = data.exercises[exerciseId];
      return e ? e.revisions.find((r) => r.id === e.head)?.code : undefined;
    },
    revisions: (exerciseId) => [...(data.exercises[exerciseId]?.revisions ?? [])],
    // Saves code for an exercise. kind: see KINDS. Returns true if stored.
    save(exerciseId, code, kind = "autosave") {
      if (!isId(exerciseId) || typeof code !== "string" || !KINDS.includes(kind)) throw Error("bad save");
      if (code.length > LIMITS.codeChars) {
        problem = `This code is longer than ${LIMITS.codeChars.toLocaleString("en-GB")} characters and was not saved.`;
        return false;
      }
      const at = now();
      const e = (data.exercises[exerciseId] ??= { revisions: [], head: null });
      const head = e.revisions.find((r) => r.id === e.head);
      if (head && head.code === code && kind === "autosave") return false;
      if (head && head.kind === "autosave" && kind === "autosave" && Date.parse(at) - Date.parse(head.at) < AUTOSAVE_MERGE_MS) {
        head.code = code;
        head.at = at;
      } else {
        const r = { id: uuid(), at, kind, code };
        e.revisions.push(r);
        e.head = r.id;
        // Cap the history; never drop the head or "start".
        while (e.revisions.length > LIMITS.revisionsPerExercise) {
          const i = e.revisions.findIndex((x) => x.id !== e.head && x.kind !== "start");
          if (i < 0) break;
          e.revisions.splice(i, 1);
        }
      }
      return persist();
    },
    restore(exerciseId, revisionId) {
      const r = data.exercises[exerciseId]?.revisions.find((x) => x.id === revisionId);
      return r ? api.save(exerciseId, r.code, "reset") : false;
    },
    help(exerciseId, type) {
      if (!HELP.includes(type)) throw Error("bad help");
      // A hint seen twice is one exposure.
      if (data.help.some((h) => h.exerciseId === exerciseId && h.type === type)) return false;
      data.help.push({ id: uuid(), exerciseId, type, at: now() });
      return persist();
    },
    helpOf: (exerciseId) => data.help.filter((h) => h.exerciseId === exerciseId),
    attempt(exerciseId, version, seed, results) {
      const passed = results.filter((r) => r.ok).length;
      const a = { id: uuid(), exerciseId, version, at: now(), seed, passed, total: results.length, ok: results.length > 0 && passed === results.length, failed: results.filter((r) => !r.ok).map((r) => r.name).slice(0, 20) };
      data.attempts.push(a);
      if (data.attempts.length > LIMITS.attempts) data.attempts.splice(0, data.attempts.length - LIMITS.attempts);
      persist();
      return a;
    },
    attemptsOf: (exerciseId) => data.attempts.filter((a) => a.exerciseId === exerciseId),
    // Self-assessment of an open project (not evidence).
    review: (projectId) => data.reviews?.[projectId] ?? null,
    saveReview(projectId, checked) {
      if (!isId(projectId)) throw Error("bad project");
      (data.reviews ??= {})[projectId] = { checked: [...new Set(checked)].sort((a, b) => a - b), at: now() };
      return persist();
    },
    persist,
  };
  return api;
}

// What the learner has shown on an exercise. Only test runs count; a
// solution seen before a pass makes the pass "after the solution".
export function status(store, exerciseId) {
  const attempts = store.attemptsOf(exerciseId);
  const help = store.helpOf(exerciseId);
  const firstOk = attempts.find((a) => a.ok);
  if (!firstOk) return { level: attempts.length ? "tried" : "new", label: attempts.length ? "Not passed yet" : "Not started" };
  const before = help.filter((h) => h.at <= firstOk.at);
  if (before.some((h) => h.type === "solution")) {
    const later = attempts.find((a) => a.ok && a.at > firstOk.at && a.seed !== firstOk.seed);
    return { level: "after-solution", label: later ? "Passed after the solution, then again on new data" : "Passed after seeing the solution" };
  }
  if (before.length) return { level: "with-hints", label: `Passed with ${before.length} hint${before.length > 1 ? "s" : ""}` };
  return { level: "independent", label: "Passed on your own" };
}

// ---------- Backup (export / import) ----------
export function exportBackup(store, at = new Date().toISOString()) {
  return { format: BACKUP_FORMAT, version: 1, notice: "Python practice data from this browser. Not a certificate and not tamper-proof.", exportedAt: at, data: store.data };
}

// Merge: never overwrites. Revisions, attempts and help are added by id.
// When both sides moved an exercise's head differently, ours stays the head
// and theirs is kept in the history (a conflict is reported).
export function mergeBackup(store, text) {
  if (typeof text !== "string" || text.length > LIMITS.importBytes) throw Error("File too large or empty.");
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw Error("This file is not valid JSON.");
  }
  if (obj?.format !== BACKUP_FORMAT || obj.version !== 1) throw Error("This file is not a Skilltrail Python backup.");
  const incoming = validate(structuredClone(obj.data));
  const d = store.data;
  const report = { revisions: 0, attempts: 0, help: 0, duplicates: 0, conflicts: [] };
  for (const [ex, e] of Object.entries(incoming.exercises)) {
    const mine = d.exercises[ex];
    if (!mine) {
      d.exercises[ex] = e;
      report.revisions += e.revisions.length;
      continue;
    }
    const byId = new Map(mine.revisions.map((r) => [r.id, r]));
    for (const r of e.revisions) {
      const have = byId.get(r.id);
      if (!have) {
        mine.revisions.push({ ...r });
        report.revisions++;
      } else if (canonical(have) === canonical(r)) report.duplicates++;
      else report.conflicts.push({ kind: "revision", exerciseId: ex, id: r.id });
    }
    mine.revisions.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    if (mine.head !== e.head) {
      const theirs = mine.revisions.find((r) => r.id === e.head);
      const ours = mine.revisions.find((r) => r.id === mine.head);
      if (theirs && ours && theirs.code !== ours.code) report.conflicts.push({ kind: "head", exerciseId: ex, kept: "current", other: e.head });
    }
  }
  for (const k of ["attempts", "help"]) {
    const byId = new Map(d[k].map((x) => [x.id, x]));
    for (const x of incoming[k]) {
      const have = byId.get(x.id);
      if (!have) {
        d[k].push(x);
        report[k]++;
      } else if (canonical(have) === canonical(x)) report.duplicates++;
      else report.conflicts.push({ kind: k, id: x.id });
    }
    d[k].sort((a, b) => (a.at < b.at ? -1 : 1));
  }
  for (const [k, r] of Object.entries(incoming.reviews ?? {})) {
    if (!d.reviews?.[k]) (d.reviews ??= {})[k] = r;
    else if (canonical(d.reviews[k]) !== canonical(r)) report.conflicts.push({ kind: "review", id: k });
  }
  validate(d);
  store.persist();
  return report;
}
