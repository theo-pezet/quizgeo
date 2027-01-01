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

import { freshCorrection } from "./evidence.mjs";
import { uuid, canonical } from "../ids.mjs";
import { validateProject, newProject, saveFile, deleteFile, restoreDeleted, setEntry, restoreRevision, sameRun } from "./projects.mjs";
import { isReferenceKey, referenceKey } from "./referentials.mjs";

export const KEY = "skilltrail.python.v1";
export const SCHEMA = "skilltrail.python";
// Format 2 (Forge tranche 4) adds multi-file projects. Format 1 data are
// read and upgraded in memory (version 1 → 2, projects {}); nothing else
// changes, so backups of both formats import.
export const VERSION = 2;
export const BACKUP_FORMAT = "skilltrail.python.backup";
export const LIMITS = Object.freeze({ codeChars: 100_000, revisionsPerExercise: 40, attempts: 5000, help: 5000, importBytes: 5_000_000, backupChars: 50_000_000, version: 1000, seed: 2 ** 31, testsPerAttempt: 50 });
const AUTOSAVE_MERGE_MS = 120_000;
const KINDS = ["autosave", "run", "test", "reset", "import", "start"];
const HELP = ["hint-1", "hint-2", "hint-3", "solution"];

export const empty = () => ({ schema: SCHEMA, version: VERSION, exercises: {}, attempts: [], help: [], projects: {} });
const isRecord = (x) => x && typeof x === "object" && !Array.isArray(x);
const isDate = (t) => typeof t === "string" && Number.isFinite(Date.parse(t));
const isId = (s) => typeof s === "string" && /^[A-Za-z0-9._:-]{1,80}$/.test(s);
const fail = (what) => {
  throw Error("Invalid Python save: " + what);
};

export function validate(s) {
  if (!isRecord(s) || s.schema !== SCHEMA || ![1, 2].includes(s.version)) fail("format");
  if (s.version === 1) {
    s.version = 2;
    s.projects ??= {};
  }
  if (!isRecord(s.projects)) fail("projects");
  for (const [id, p] of Object.entries(s.projects)) {
    if (!isId(id) || p.id !== id) fail("project id");
    validateProject(id, p);
  }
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
  // Ids are unique across all collections (an id names one record).
  const seen = new Set();
  const names = (x) => Array.isArray(x) && x.length <= LIMITS.testsPerAttempt && x.every((n) => typeof n === "string" && /^[A-Za-z0-9_]{1,80}$/.test(n)) && new Set(x).size === x.length;
  for (const a of s.attempts) {
    if (
      !isRecord(a) || !isId(a.id) || seen.has(a.id) || !isId(a.exerciseId) ||
      !Number.isInteger(a.version) || a.version < 1 || a.version > LIMITS.version ||
      !isDate(a.at) ||
      !Number.isInteger(a.seed) || a.seed < 0 || a.seed > LIMITS.seed ||
      !Number.isInteger(a.total) || a.total < 0 || a.total > LIMITS.testsPerAttempt ||
      !Number.isInteger(a.passed) || a.passed < 0 || a.passed > a.total ||
      // ok is derived, never trusted on its own: all expected tests passed, and there was at least one.
      a.ok !== (a.total > 0 && a.passed === a.total) ||
      (a.failed !== undefined && !names(a.failed)) ||
      (a.passedTests !== undefined && (!names(a.passedTests) || a.passedTests.length !== a.passed)) ||
      (a.mode !== undefined && !["tests", "questions"].includes(a.mode)) ||
      (a.evaluationRef !== undefined && (!isReferenceKey(a.evaluationRef) || a.evaluationRef !== referenceKey(a.exerciseId, a.version))) ||
      (a.context !== undefined && (!isRecord(a.context) || Object.keys(a.context).join() !== "review" || typeof a.context.review !== "string" || !/^python\.[a-z0-9-]+\.[a-z]+$/.test(a.context.review)))
    )
      fail("attempt");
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
  for (const e of Object.values(s.exercises)) for (const r of e.revisions) {
    if (seen.has(r.id)) fail("revision id used elsewhere");
    seen.add(r.id);
  }
  if (s.attempts.length > LIMITS.attempts || s.help.length > LIMITS.help) fail("too many records");
  for (const e of Object.values(s.exercises)) if (e.revisions.length > LIMITS.revisionsPerExercise) fail("too many revisions");
  return s;
}

// Which old version goes when an exercise holds too many: never the current
// one or the start, and a reset only when nothing else is left. Resets are the
// moments after which a success counts as done again without help.
function oldestToDrop(revisions, head) {
  const free = (r) => r.id !== head && r.kind !== "start";
  const i = revisions.findIndex((r) => free(r) && r.kind !== "reset");
  return i >= 0 ? i : revisions.findIndex(free);
}

// The oldest attempts go first when there are too many, but not the first
// success of each kind on an exercise (since its last reset): the Passport is
// computed from these records, and a skill once shown must not disappear.
export function attemptsWithin(data, cap) {
  const extra = data.attempts.length - cap;
  if (extra <= 0) return data.attempts;
  const oldestFirst = [...data.attempts].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  const resets = {};
  const seen = new Set(), proofs = new Set();
  for (const a of oldestFirst) {
    if (!a.passedTests?.length) continue;
    resets[a.exerciseId] ??= (data.exercises[a.exerciseId]?.revisions ?? []).filter((r) => r.kind === "reset").map((r) => r.at);
    const kind = [a.exerciseId, a.version, resets[a.exerciseId].filter((at) => at <= a.at).length, ...[...a.passedTests].sort()].join("|");
    if (!seen.has(kind)) proofs.add(a);
    seen.add(kind);
  }
  const drop = new Set([...oldestFirst.filter((a) => !proofs.has(a)), ...oldestFirst.filter((a) => proofs.has(a))].slice(0, extra));
  return data.attempts.filter((a) => !drop.has(a));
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
    problem = "Your saved Python work could not be read, so nothing will be saved over it. Open the Python page to download it, or to start again.";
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
    } catch (e) {
      problem = e?.name === "ConflictError" || e?.name === "QuotaExceededError" ? e.message : "This browser refused to save (storage full or blocked). Your code is still on screen: export it.";
      return false;
    }
  }
  // Returns { ok, why }: why says what was refused (shown next to the file).
  function changeProject(id, f) {
    if (!data.projects[id]) return { ok: false, why: "unknown project" };
    if (readOnly) return { ok: false, why: problem ?? "saving is paused in this tab" };
    const copy = structuredClone(data.projects[id]);
    const why = f(copy);
    if (why) return { ok: false, why };
    try {
      validateProject(id, copy);
    } catch (e) {
      return { ok: false, why: e.message };
    }
    const before = data.projects[id];
    data.projects[id] = copy;
    if (persist()) return { ok: true };
    data.projects[id] = before;
    return { ok: false, why: problem ?? "not saved" };
  }
  const api = {
    // A write that failed after the fact (IndexedDB is asynchronous).
    fail(e) {
      problem = e?.message || "Saving failed.";
    },
    // Roll back the in-memory copy after a failed reconciliation without writing.
    restore(next) {
      data = structuredClone(next);
    },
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
        if (sameRun(head, code, kind)) e.revisions.splice(e.revisions.indexOf(head), 1);
        e.revisions.push(r);
        e.head = r.id;
        // Cap the history.
        while (e.revisions.length > LIMITS.revisionsPerExercise) {
          const i = oldestToDrop(e.revisions, e.head);
          if (i < 0) break;
          e.revisions.splice(i, 1);
        }
      }
      return persist();
    },
    // An earlier version comes back on top. A reset is a fresh start for the
    // passport (old hints stop counting): code from before it undoes it, so that
    // old code never counts as new work. A fresh start already passed stays.
    putBack(exerciseId, revisionId) {
      const e = data.exercises[exerciseId];
      const r = e?.revisions.find((x) => x.id === revisionId);
      if (!r) return false;
      const passed = data.attempts.filter((a) => a.exerciseId === exerciseId && a.total > 0 && a.passed === a.total);
      const resets = e.revisions.filter((x) => x.kind === "reset" && x.at > r.at).sort((a, b) => (a.at < b.at ? 1 : -1));
      let until = null;
      for (const reset of resets) {
        if (passed.some((a) => a.at >= reset.at && (until === null || a.at < until))) break;
        until = reset.at;
        reset.kind = "run";
      }
      return api.save(exerciseId, r.code, "run");
    },
    help(exerciseId, type) {
      if (!HELP.includes(type)) throw Error("bad help");
      // A hint seen twice is one exposure.
      if (data.help.some((h) => h.exerciseId === exerciseId && h.type === type)) return false;
      data.help.push({ id: uuid(), exerciseId, type, at: now() });
      return persist();
    },
    helpOf: (exerciseId) => data.help.filter((h) => h.exerciseId === exerciseId),
    // results: one { name, ok } per EXPECTED test (the caller drops extra
    // results and counts missing ones as failed). mode: tests | questions.
    // context: { review: skill } when the attempt was made in a Python
    // Review (the real context of the success is kept with it).
    attempt(exerciseId, version, seed, results, mode = "tests", context = null, evaluationRef = null) {
      if (evaluationRef !== null && (!isReferenceKey(evaluationRef) || evaluationRef !== referenceKey(exerciseId, version))) throw Error("bad evaluation reference");
      const list = results.slice(0, LIMITS.testsPerAttempt);
      const passedTests = list.filter((r) => r.ok).map((r) => r.name);
      // Help already opened counts even if the device clock was put back since.
      const at = data.help.reduce((last, h) => (h.exerciseId === exerciseId && h.at > last ? h.at : last), now());
      const a = { id: uuid(), exerciseId, version, at, seed, mode, passed: passedTests.length, total: list.length, ok: list.length > 0 && passedTests.length === list.length, passedTests, failed: list.filter((r) => !r.ok).map((r) => r.name), ...(context?.review ? { context: { review: String(context.review) } } : {}), ...(evaluationRef ? { evaluationRef } : {}) };
      data.attempts.push(a);
      data.attempts = attemptsWithin(data, LIMITS.attempts);
      persist();
      return a;
    },
    attemptsOf: (exerciseId) => data.attempts.filter((a) => a.exerciseId === exerciseId),
    // ---------- Multi-file projects (format 2) ----------
    project: (id) => data.projects[id] ?? null,
    // Creates a project once (an existing one is never replaced). Throws
    // on invalid names or contents.
    startProject(id, entry, files, template = null) {
      if (!isId(id)) throw Error("invalid project id");
      if (data.projects[id]) return data.projects[id];
      data.projects[id] = newProject(id, entry, files, now(), template);
      persist();
      return data.projects[id];
    },
    // Every project change works on a copy, checked before it replaces the
    // project: a refused change leaves nothing half-done.
    saveProjectFile: (id, path, content, kind = "autosave") => changeProject(id, (p) => saveFile(p, path, content, kind, now())),
    deleteProjectFile: (id, path) => changeProject(id, (p) => deleteFile(p, path, now())),
    restoreProjectFile: (id, index) => changeProject(id, (p) => restoreDeleted(p, index, now())),
    setProjectEntry: (id, path) => changeProject(id, (p) => setEntry(p, path)),
    restoreProjectRevision: (id, path, revisionId) => changeProject(id, (p) => restoreRevision(p, path, revisionId, now())),
    projects: () => Object.values(data.projects).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
    // Self-assessment of an open project (not evidence).
    review: (projectId) => data.reviews?.[projectId] ?? null,
    saveReview(projectId, checked) {
      if (!isId(projectId)) throw Error("bad project");
      (data.reviews ??= {})[projectId] = { checked: [...new Set(checked)].sort((a, b) => a - b), at: now() };
      return persist();
    },
    persist,
    // Replaces everything at once (used by import, after validation).
    replace(next) {
      data = validate(next);
      return persist();
    },
  };
  return api;
}

// What the learner has shown on an exercise. Only test runs count; a
// solution seen before a pass makes the pass "after the solution".
export function status(store, exerciseId) {
  const attempts = store.attemptsOf(exerciseId);
  const help = store.helpOf(exerciseId);
  const firstOk = attempts.find((a) => a.total > 0 && a.passed === a.total);
  if (!firstOk) return { level: attempts.length ? "tried" : "new", label: attempts.length ? "Not passed yet" : "Not started" };
  const before = help.filter((h) => h.at <= firstOk.at);
  if (before.some((h) => h.type === "solution")) {
    const later = attempts.find((a) => a.total > 0 && a.passed === a.total && a.at > firstOk.at && a.seed !== firstOk.seed);
    return { level: "after-solution", label: later ? "Passed after the solution, then again on new data" : "Passed after seeing the solution" };
  }
  if (freshCorrection(attempts, firstOk)) return { level: "with-hints", label: "Passed after reading the correction" };
  if (before.length) return { level: "with-hints", label: `Passed with ${before.length} hint${before.length > 1 ? "s" : ""}` };
  return { level: "independent", label: "Passed on your own" };
}

// ---------- Backup (export / import) ----------
export function exportBackup(store, at = new Date().toISOString()) {
  return { format: BACKUP_FORMAT, version: 2, notice: "Python practice data from this browser. Not a certificate and not tamper-proof.", exportedAt: at, data: store.data };
}

// Merge: never overwrites. Revisions, attempts and help are added by id.
// When both sides moved an exercise's head differently, ours stays the head
// and theirs is kept in the history (a conflict is reported).
export function mergeBackup(store, text) {
  // importBytes is the limit inside a global backup; a Python file on its own
  // may hold everything this workspace can store (projects of 5 MB each).
  if (typeof text !== "string" || text.length > LIMITS.backupChars) throw Error("File too large or empty.");
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw Error("This file is not valid JSON.");
  }
  if (obj?.format !== BACKUP_FORMAT || ![1, 2].includes(obj.version)) throw Error("This file is not a Skilltrail Python backup.");
  const incoming = validate(structuredClone(obj.data));
  // Work on a copy: if anything is wrong, the current data stay as they are.
  const d = structuredClone(store.data);
  const report = { revisions: 0, attempts: 0, help: 0, duplicates: 0, updated: 0, dropped: 0, conflicts: [] };
  const allIds = () => new Set([...d.attempts.map((x) => x.id), ...d.help.map((x) => x.id), ...Object.values(d.exercises).flatMap((e) => e.revisions.map((r) => r.id))]);
  let taken = allIds();
  for (const [ex, e] of Object.entries(incoming.exercises)) {
    const mine = (d.exercises[ex] ??= { revisions: [], head: e.head });
    const byId = new Map(mine.revisions.map((r) => [r.id, r]));
    for (const r of e.revisions) {
      const have = byId.get(r.id);
      if (!have) {
        if (taken.has(r.id)) {
          report.conflicts.push({ kind: "id used elsewhere", id: r.id });
          continue;
        }
        mine.revisions.push({ ...r });
        taken.add(r.id);
        report.revisions++;
      } else if (canonical(have) === canonical(r)) report.duplicates++;
      else if (have.kind === "autosave" && r.kind === "autosave") {
        // An autosave is a draft that keeps changing under the same id: the
        // later one is the newer state of the same draft.
        if (r.at > have.at) Object.assign(have, r);
        report.updated++;
      } else report.conflicts.push({ kind: "revision", exerciseId: ex, id: r.id });
    }
    mine.revisions.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    if (!mine.revisions.some((r) => r.id === mine.head)) mine.head = mine.revisions.at(-1)?.id ?? null;
    if (mine.head !== e.head) {
      const theirs = mine.revisions.find((r) => r.id === e.head);
      const ours = mine.revisions.find((r) => r.id === mine.head);
      if (theirs && ours && theirs.code !== ours.code) report.conflicts.push({ kind: "head", exerciseId: ex, kept: "current", other: e.head });
    }
    // Same cap as when saving: the oldest go first; the head and "start" stay.
    while (mine.revisions.length > LIMITS.revisionsPerExercise) {
      const i = oldestToDrop(mine.revisions, mine.head);
      if (i < 0) break;
      mine.revisions.splice(i, 1);
      report.dropped++;
    }
    if (!mine.revisions.length) delete d.exercises[ex];
  }
  taken = allIds();
  for (const k of ["attempts", "help"]) {
    const byId = new Map(d[k].map((x) => [x.id, x]));
    for (const x of incoming[k]) {
      const have = byId.get(x.id);
      if (!have) {
        if (taken.has(x.id)) {
          report.conflicts.push({ kind: "id used elsewhere", id: x.id });
          continue;
        }
        d[k].push(x);
        taken.add(x.id);
        report[k]++;
      } else if (canonical(have) === canonical(x)) report.duplicates++;
      else report.conflicts.push({ kind: k, id: x.id });
    }
    d[k].sort((a, b) => (a.at < b.at ? -1 : 1));
    const cap = LIMITS[k];
    if (d[k].length > cap) {
      report.dropped += d[k].length - cap;
      if (k === "attempts") d.attempts = attemptsWithin(d, cap);
      else d[k].splice(0, d[k].length - cap); // the oldest records go first
    }
  }
  for (const [pid, p] of Object.entries(incoming.projects ?? {})) {
    const mine = d.projects[pid];
    if (!mine) {
      d.projects[pid] = p;
      report.revisions += Object.values(p.files).reduce((t, f) => t + f.revisions.length, 0);
      continue;
    }
    for (const [path, f] of Object.entries(p.files)) {
      const m = mine.files[path];
      if (!m) {
        if (Object.keys(mine.files).some((x) => x.toLowerCase() === path.toLowerCase())) {
          report.conflicts.push({ kind: "file name", id: `${pid}/${path}` });
          continue;
        }
        mine.files[path] = f;
        report.revisions += f.revisions.length;
        continue;
      }
      const byId = new Map(m.revisions.map((r) => [r.id, r]));
      for (const r of f.revisions) {
        const have = byId.get(r.id);
        if (!have) m.revisions.push(r), report.revisions++;
        else if (canonical(have) === canonical(r)) report.duplicates++;
        else if (have.kind === "autosave" && r.kind === "autosave") {
          if (r.at > have.at) Object.assign(have, r);
          report.updated++;
        } else report.conflicts.push({ kind: "file revision", id: `${pid}/${path}` });
      }
      m.revisions.sort((a, b) => (a.at < b.at ? -1 : 1));
      if (m.head !== f.head && m.revisions.find((r) => r.id === f.head)?.content !== m.revisions.find((r) => r.id === m.head)?.content) report.conflicts.push({ kind: "head", id: `${pid}/${path}`, kept: "current" });
      while (m.revisions.length > 30) {
        const i = m.revisions.findIndex((x) => x.id !== m.head && x.kind !== "start");
        if (i < 0) break;
        m.revisions.splice(i, 1);
        report.dropped++;
      }
    }
  }
  for (const [k, r] of Object.entries(incoming.reviews ?? {})) {
    if (!d.reviews?.[k]) (d.reviews ??= {})[k] = r;
    else if (canonical(d.reviews[k]) !== canonical(r)) report.conflicts.push({ kind: "review", id: k });
  }
  store.replace(d); // validates, then saves; throws (changing nothing) if invalid
  return report;
}
