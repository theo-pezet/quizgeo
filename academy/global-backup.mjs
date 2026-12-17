// Global Academy backup (DR-001): a versioned JSON envelope around the native
// Finance and Python backups and a small preferences section.
//
// Distinct from the Finance-only format "skilltrail.academy.backup" and the
// Python-only format "skilltrail.python.backup". This module is pure data
// validation/merge/preview plus an import journal helper; the UI owns the live
// localStorage and IndexedDB adapters. A local backup is not tamper-proof and
// is not a certificate of competence.
//
// Import is merge-only and never replaces silently: existing records win
// conflicts; existing preferences are kept when they differ. Finance
// (localStorage) and Python (IndexedDB) are separate engines, so an import is
// not atomic across them. A small journal (no user data copy) records progress
// and lets the same backup be re-imported safely to finish a partial import.

import { parseBackup, previewImport, restoreSession, applyImport } from "./backup.mjs";
import { openPythonStore, mergeBackup, LIMITS as PY_LIMITS, KEY as PY_KEY } from "./python/store.mjs";

export const FORMAT = "skilltrail.academy.global-backup";
export const VERSION = 1;
export const MAX_GLOBAL_BACKUP_BYTES = 20_000_000;
export const IMPORT_JOURNAL_KEY = "skilltrail.academy.global-import.journal";
export const JOURNAL_FORMAT = "skilltrail.academy.global-import-journal";
export const JOURNAL_VERSION = 1;
export const MAX_FINANCE_SECTION_CHARS = 5_000_000;
export const MAX_PREFERENCES = 20;
export const MAX_PREFERENCE_VALUE_CHARS = 100;

// Preferences actually supported by Academy. Absence of a key means "default".
export const PREFERENCES = Object.freeze({
  theme: Object.freeze({ storageKey: "skilltrail.academy.prefs.theme", values: Object.freeze(["dark", "light"]) }),
  pythonEditor: Object.freeze({ storageKey: "skilltrail.academy.prefs.pyeditor", values: Object.freeze(["codemirror"]) }),
});

const isRecord = (x) => Boolean(x) && typeof x === "object" && !Array.isArray(x);
const isDate = (t) => typeof t === "string" && Number.isFinite(Date.parse(t));
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const utf8Bytes = (text) => new TextEncoder().encode(text).length;
const SHA256_RE = /^[a-f0-9]{64}$/;

// SHA-256 of the selected backup text: used only to recognise the same file
// during recovery. It is not a signature and proves nothing about authenticity.
export async function sha256Text(text) {
  if (typeof text !== "string") throw Error("Cannot fingerprint a missing backup file.");
  if (!globalThis.crypto?.subtle) throw Error("This browser cannot compute a SHA-256 file fingerprint; the backup cannot be identified safely.");
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- Preferences adapter ----------
export function readPreferenceRaw(storage) {
  const raw = {};
  for (const [name, def] of Object.entries(PREFERENCES)) {
    try {
      raw[name] = storage.getItem(def.storageKey);
    } catch {
      throw Error("Browser preferences storage is unavailable.");
    }
  }
  return raw;
}

// Supported stored values only (used for export). Invalid values are ignored.
export function readPreferences(storage) {
  const raw = readPreferenceRaw(storage);
  const out = {};
  for (const [name, def] of Object.entries(PREFERENCES)) if (def.values.includes(raw[name])) out[name] = raw[name];
  return out;
}

export function validatePreferences(data) {
  if (!isRecord(data)) throw Error("Invalid preferences section: expected an object.");
  const keys = Object.keys(data);
  if (keys.length > MAX_PREFERENCES) throw Error(`Too many preferences (limit ${MAX_PREFERENCES}).`);
  const out = {};
  for (const [name, value] of Object.entries(data)) {
    if (!has(PREFERENCES, name)) throw Error(`Unsupported preference: ${name}.`);
    if (typeof value !== "string" || value.length > MAX_PREFERENCE_VALUE_CHARS || !PREFERENCES[name].values.includes(value)) {
      throw Error(`Invalid value for preference ${name}.`);
    }
    out[name] = value;
  }
  return out;
}

export function previewPreferences(currentRaw, incoming) {
  const added = [],
    duplicates = [],
    conflicts = [];
  for (const [name, value] of Object.entries(incoming)) {
    const current = currentRaw?.[name] ?? null;
    if (current === null) added.push(name);
    else if (current === value) duplicates.push(name);
    else conflicts.push({ kind: "preference", key: name, kept: "current" });
  }
  return { added, duplicates, conflicts };
}

// Add only preferences absent from this browser; existing values are never
// overwritten. Verifies each write and rolls back earlier writes if one fails.
export function applyPreferences(storage, incoming) {
  let raw;
  try {
    raw = readPreferenceRaw(storage);
  } catch (e) {
    throw Error("Preferences could not be read: " + (e?.message ?? e));
  }
  const preview = previewPreferences(raw, incoming);
  const written = [];
  try {
    for (const name of preview.added) {
      const key = PREFERENCES[name].storageKey;
      if (storage.getItem(key) !== null) throw Error("preference changed during import");
      storage.setItem(key, incoming[name]);
      if (storage.getItem(key) !== incoming[name]) throw Error("write was not confirmed");
      written.push(name);
    }
  } catch (e) {
    for (const name of written) {
      const key = PREFERENCES[name].storageKey;
      try {
        if (raw[name] === null) storage.removeItem(key);
        else storage.setItem(key, raw[name]);
      } catch {}
    }
    throw Error(`Preferences could not be saved: ${e?.message ?? e}`);
  }
  return { ...preview, applied: written };
}

// ---------- Native section validation ----------
function pyMemory(initialData) {
  const m = new Map();
  if (initialData !== undefined) m.set(PY_KEY, JSON.stringify(initialData));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

function parseFinanceSection(section) {
  if (!isRecord(section) || section.format !== "skilltrail.academy.backup") throw Error("Invalid Finance section: wrong format.");
  if (section.version !== 1) throw Error(`Unsupported Finance section version: ${section.version}.`);
  if (!isDate(section.exportedAt)) throw Error("Invalid Finance section date.");
  const data = section.data;
  if (!isRecord(data) || !isRecord(data.raw)) throw Error("Invalid Finance section: expected raw data.");
  if (data.state !== null && data.state !== undefined && !isRecord(data.state)) throw Error("Invalid Finance section state.");
  const native = {
    format: "skilltrail.academy.backup",
    version: 1,
    notice: typeof data.notice === "string" ? data.notice : "Practice data recorded by this browser. Not a certificate and not tamper-proof.",
    exportedAt: section.exportedAt,
    raw: data.raw,
    state: data.state ?? null,
  };
  const text = JSON.stringify(native);
  if (text.length > MAX_FINANCE_SECTION_CHARS) throw Error("Finance section too large (limit 5,000,000 characters).");
  let parsed;
  try {
    parsed = parseBackup(text);
  } catch (e) {
    throw Error("Invalid Finance section: " + (e?.message ?? e));
  }
  return { native, parsed };
}

function parsePythonSection(section) {
  if (!isRecord(section) || section.format !== "skilltrail.python.backup") throw Error("Invalid Python section: wrong format.");
  if (![1, 2].includes(section.version)) throw Error(`Unsupported Python section version: ${section.version}.`);
  if (!isDate(section.exportedAt)) throw Error("Invalid Python section date.");
  if (!isRecord(section.data)) throw Error("Invalid Python section: expected data.");
  const native = {
    format: "skilltrail.python.backup",
    version: section.version,
    exportedAt: section.exportedAt,
    notice: "Python practice data from this browser. Not a certificate and not tamper-proof.",
    data: section.data,
  };
  const text = JSON.stringify(native);
  if (text.length > PY_LIMITS.importBytes) throw Error(`Python section too large (limit ${PY_LIMITS.importBytes.toLocaleString("en-GB")} characters).`);
  const store = openPythonStore(pyMemory());
  try {
    mergeBackup(store, text);
  } catch (e) {
    throw Error("Invalid Python section: " + (e?.message ?? e));
  }
  return { native, text, counts: pythonCounts(store.data) };
}

export function pythonCounts(data) {
  const exercises = Object.values(data?.exercises ?? {});
  const projects = Object.values(data?.projects ?? {});
  const fileRevisions = projects.reduce((n, p) => n + Object.values(p.files ?? {}).reduce((m, f) => m + (f.revisions?.length ?? 0), 0), 0);
  return {
    exercises: exercises.length,
    exerciseRevisions: exercises.reduce((n, e) => n + (e.revisions?.length ?? 0), 0),
    attempts: data?.attempts?.length ?? 0,
    help: data?.help?.length ?? 0,
    projects: projects.length,
    projectFiles: projects.reduce((n, p) => n + Object.keys(p.files ?? {}).length, 0),
    projectFileRevisions: fileRevisions,
    reviews: data?.reviews ? Object.keys(data.reviews).length : 0,
  };
}

export function financeCounts(parsed) {
  return {
    attempts: parsed.records.attempts.length,
    helpEvents: parsed.records.helpEvents.length,
    notes: parsed.records.notes.length,
    games: parsed.records.games.length,
    unreadableParts: parsed.unreadable.length,
  };
}

function validateSections(sections) {
  if (!isRecord(sections)) throw Error("Invalid global backup: missing sections.");
  const allowed = ["finance", "python", "preferences"];
  const keys = Object.keys(sections);
  const unknown = keys.filter((k) => !allowed.includes(k));
  if (unknown.length) throw Error(`Unsupported backup section: ${unknown[0]}.`);
  for (const name of allowed) if (!has(sections, name)) throw Error(`Missing backup section: ${name}.`);
  const finance = parseFinanceSection(sections.finance);
  const python = parsePythonSection(sections.python);
  const prefsSection = sections.preferences;
  if (!isRecord(prefsSection) || prefsSection.format !== "skilltrail.academy.preferences") throw Error("Invalid preferences section: wrong format.");
  if (prefsSection.version !== 1) throw Error(`Unsupported preferences section version: ${prefsSection.version}.`);
  if (!isDate(prefsSection.exportedAt)) throw Error("Invalid preferences section date.");
  const preferences = validatePreferences(prefsSection.data);
  return { finance, python, preferences };
}

// ---------- Export envelope ----------
export function buildGlobalBackup({ finance, python, preferences = {}, exportedAt = new Date().toISOString(), product } = {}) {
  if (!isDate(exportedAt)) throw Error("Invalid export date.");
  if (!isRecord(finance) || finance.format !== "skilltrail.academy.backup" || finance.version !== 1 || !isRecord(finance.raw)) throw Error("Finance export is missing or invalid; no global backup was produced.");
  if (!isRecord(python) || python.format !== "skilltrail.python.backup" || ![1, 2].includes(python.version) || !isRecord(python.data)) throw Error("Python export is missing or invalid; no global backup was produced.");
  const prefs = validatePreferences(preferences);
  const sections = {
    finance: {
      format: "skilltrail.academy.backup",
      version: 1,
      exportedAt: finance.exportedAt ?? exportedAt,
      data: { notice: finance.notice, raw: finance.raw, state: finance.state ?? null },
    },
    python: {
      format: "skilltrail.python.backup",
      version: python.version,
      exportedAt: python.exportedAt ?? exportedAt,
      data: python.data,
    },
    preferences: { format: "skilltrail.academy.preferences", version: 1, exportedAt, data: prefs },
  };
  const parsed = validateSections(sections);
  const envelope = {
    format: FORMAT,
    version: VERSION,
    exportedAt,
    product: { name: "Skilltrail Academy", backupFormat: FORMAT, backupVersion: VERSION, ...(isRecord(product) ? product : {}) },
    sections,
    inventory: [
      { section: "finance", format: sections.finance.format, version: 1, exportedAt: sections.finance.exportedAt, counts: financeCounts(parsed.finance.parsed) },
      { section: "python", format: sections.python.format, version: sections.python.version, exportedAt: sections.python.exportedAt, counts: parsed.python.counts },
      { section: "preferences", format: sections.preferences.format, version: 1, exportedAt: sections.preferences.exportedAt, counts: { keys: Object.keys(prefs).length } },
    ],
  };
  const text = JSON.stringify(envelope);
  if (utf8Bytes(text) > MAX_GLOBAL_BACKUP_BYTES) throw Error(`Global backup too large (limit ${MAX_GLOBAL_BACKUP_BYTES.toLocaleString("en-GB")} bytes).`);
  return envelope;
}

// ---------- Parse and preview ----------
export function parseGlobalBackup(text, { maxBytes = MAX_GLOBAL_BACKUP_BYTES } = {}) {
  if (typeof text !== "string" || !text.trim()) throw Error("This file is empty or unreadable.");
  if (text.length > maxBytes) throw Error(`Backup too large (limit ${maxBytes.toLocaleString("en-GB")} bytes).`);
  if (utf8Bytes(text) > maxBytes) throw Error(`Backup too large (limit ${maxBytes.toLocaleString("en-GB")} bytes).`);
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw Error("This file is not valid JSON.");
  }
  if (!isRecord(obj)) throw Error("This file is not a Skilltrail global backup.");
  if (obj.format !== FORMAT) {
    if (obj.format === "skilltrail.academy.backup" || obj?.schema === "skilltrail.academy.finance")
      throw Error("This is a Finance-only backup, not a global Skilltrail backup. Use the Finance restore option instead.");
    if (obj.format === "skilltrail.python.backup") throw Error("This is a Python-only backup, not a global Skilltrail backup. Use the Python restore option instead.");
    throw Error("This file is not a Skilltrail global backup.");
  }
  if (obj.version !== VERSION) throw Error(`Unsupported global backup version: ${obj.version}. This app supports version ${VERSION}.`);
  if (!isDate(obj.exportedAt)) throw Error("Invalid global backup date.");
  if (!isRecord(obj.product) || typeof obj.product.name !== "string" || !obj.product.name.trim()) throw Error("Invalid global backup: missing product information.");
  if (obj.inventory !== undefined) {
    if (!Array.isArray(obj.inventory)) throw Error("Invalid global backup inventory.");
    for (const item of obj.inventory) {
      if (!isRecord(item) || !["finance", "python", "preferences"].includes(item.section) || typeof item.format !== "string" || !Number.isInteger(item.version)) throw Error("Invalid global backup inventory entry.");
    }
  }
  const parsedSections = validateSections(obj.sections);
  return {
    format: FORMAT,
    version: VERSION,
    exportedAt: obj.exportedAt,
    product: obj.product,
    finance: {
      records: parsedSections.finance.parsed.records,
      session: parsedSections.finance.parsed.session,
      prefs: parsedSections.finance.parsed.prefs,
      sources: parsedSections.finance.parsed.sources,
      unreadable: parsedSections.finance.parsed.unreadable,
      internalConflicts: parsedSections.finance.parsed.internalConflicts,
      counts: financeCounts(parsedSections.finance.parsed),
    },
    python: { text: parsedSections.python.text, counts: parsedSections.python.counts },
    preferences: parsedSections.preferences,
  };
}

export function previewPythonImport(currentData, nativeText) {
  const target = openPythonStore(pyMemory(currentData));
  const report = mergeBackup(target, nativeText);
  return { report, merged: target.data };
}

export function previewGlobalImport(parsed, current) {
  const financeReport = previewImport(current.financeState, parsed.finance.records);
  const python = previewPythonImport(current.pythonData, parsed.python.text);
  const pyth = python.report;
  const preferencePreview = previewPreferences(current.preferenceRaw ?? {}, parsed.preferences);
  const unreadable = parsed.finance.unreadable.length;
  const financeConflicts = financeReport.conflicts.length + parsed.finance.internalConflicts.length;
  const conflicts = [
    ...financeReport.conflicts.map((c) => ({ section: "finance", ...c })),
    ...pyth.conflicts.map((c) => ({ section: "python", ...c })),
    ...preferencePreview.conflicts.map((c) => ({ section: "preferences", ...c })),
  ];
  return {
    exportedAt: parsed.exportedAt,
    product: parsed.product,
    finance: {
      added: financeReport.added,
      duplicates: financeReport.duplicates,
      extended: financeReport.extended ?? 0,
      conflicts: financeConflicts,
      unreadable,
      session: Boolean(parsed.finance.session),
    },
    python: {
      revisions: pyth.revisions,
      attempts: pyth.attempts,
      help: pyth.help,
      duplicates: pyth.duplicates,
      updated: pyth.updated ?? 0,
      dropped: pyth.dropped ?? 0,
      conflicts: pyth.conflicts.length,
      incomingCounts: parsed.python.counts,
    },
    preferences: { added: preferencePreview.added, duplicates: preferencePreview.duplicates, conflicts: preferencePreview.conflicts.length },
    conflicts,
    totals: { added: financeReport.added + pyth.revisions + pyth.attempts + pyth.help + preferencePreview.added.length, conflicts: conflicts.length },
  };
}

// Apply Finance records + session to a live state object. The caller snapshots
// and restores the state if its own save() fails.
export function mergeFinanceIntoState(state, records, session, { merge = applyImport, restore = restoreSession } = {}) {
  const report = merge(state, records);
  const sessionReport = restore(state, session);
  return { report, session: sessionReport };
}

// ---------- Import journal and orchestration ----------
export function readImportJournal(storage) {
  try {
    const raw = storage?.getItem(IMPORT_JOURNAL_KEY);
    if (!raw) return null;
    const j = JSON.parse(raw);
    if (!isRecord(j) || j.format !== JOURNAL_FORMAT || j.version !== JOURNAL_VERSION || !isRecord(j.sections)) return null;
    if (j.backupSha256 !== undefined && j.backupSha256 !== null && (typeof j.backupSha256 !== "string" || !SHA256_RE.test(j.backupSha256))) return null;
    for (const name of ["finance", "python", "preferences"]) if (!["pending", "running", "done", "failed"].includes(j.sections[name])) return null;
    return j;
  } catch {
    return null;
  }
}

// True only when the journal names the same selected file content. Older
// journals without a fingerprint never match automatically.
export function journalMatchesBackup(journal, backupSha256) {
  return Boolean(journal?.backupSha256 && backupSha256 && journal.backupSha256 === backupSha256);
}

export function writeImportJournal(storage, journal) {
  let text;
  try {
    if (!storage) throw Error("storage unavailable");
    if (journal?.backupSha256 !== undefined && journal.backupSha256 !== null && (typeof journal.backupSha256 !== "string" || !SHA256_RE.test(journal.backupSha256))) throw Error("invalid backup fingerprint");
    text = JSON.stringify(journal);
    storage.setItem(IMPORT_JOURNAL_KEY, text);
    if (storage.getItem(IMPORT_JOURNAL_KEY) !== text) throw Error("write was not confirmed");
  } catch (e) {
    throw Error("Could not write the import recovery journal (" + (e?.message ?? e) + ").");
  }
}

export function clearImportJournal(storage) {
  try {
    storage?.removeItem?.(IMPORT_JOURNAL_KEY);
    return true;
  } catch {
    return false;
  }
}

// Explicit user action: forget the recovery notice only. Imported data are
// never touched.
export function abandonImportJournal(storage) {
  return clearImportJournal(storage);
}

// Sequential, journaled per-section import. There is no cross-engine atomicity:
// each adapter merges idempotently and preserves existing data. A failure in one
// section does not undo another that already succeeded; the journal keeps the
// per-section state and re-importing the same file safely finishes the rest.
// An existing journal is bound to the SHA-256 of the selected file content:
// a different file (or a legacy journal without fingerprint) cannot replace it
// silently; the user must explicitly abandon the old notice first.
export async function applyGlobalImport({ parsed, backupSha256 = null, journalStorage, applyFinance, applyPython, applyPreferences: applyPrefs, now = () => new Date().toISOString() }) {
  const existing = readImportJournal(journalStorage);
  if (existing && !journalMatchesBackup(existing, backupSha256)) {
    return {
      ok: false,
      partial: false,
      results: {},
      journal: existing,
      journalConflict: true,
      journalError: null,
      error: "This backup file is not the one named by the interrupted import (fingerprint differs, or the older recovery notice has no fingerprint). Nothing was changed and the recovery notice was kept. Select the same backup file to resume, or explicitly abandon the recovery notice to start with a different file; already imported data are kept.",
    };
  }
  const startedAt = now();
  const journal = {
    format: JOURNAL_FORMAT,
    version: JOURNAL_VERSION,
    id: `import-${startedAt}`,
    startedAt,
    exportedAt: parsed.exportedAt,
    backupSha256: backupSha256 ?? null,
    state: "in_progress",
    sections: { finance: "pending", python: "pending", preferences: "pending" },
  };
  try {
    writeImportJournal(journalStorage, journal);
  } catch (e) {
    return { ok: false, partial: false, results: {}, journal: null, journalError: null, error: "Could not record the import recovery journal; nothing was changed. " + (e?.message ?? e) };
  }
  const adapters = { finance: applyFinance, python: applyPython, preferences: applyPrefs };
  const results = {};
  let journalError = null;
  const saveJournal = () => {
    try {
      writeImportJournal(journalStorage, journal);
    } catch (e) {
      journalError = e?.message ?? String(e);
    }
  };
  journal.state = "in_progress";
  for (const section of ["finance", "python", "preferences"]) {
    journal.sections[section] = "running";
    saveJournal();
    let r;
    try {
      r = (await adapters[section](parsed)) ?? {};
    } catch (e) {
      r = { ok: false, error: String(e?.message ?? e) };
    }
    const ok = r.ok !== false;
    results[section] = { ...r, ok };
    journal.sections[section] = ok ? "done" : "failed";
    saveJournal();
  }
  const allOk = ["finance", "python", "preferences"].every((s) => results[s]?.ok === true);
  if (allOk) {
    const cleared = clearImportJournal(journalStorage);
    if (!cleared) journalError = journalError ?? "The import recovery notice could not be cleared.";
    return { ok: true, partial: false, results, journal: cleared ? null : journal, journalError };
  }
  journal.state = "incomplete";
  saveJournal();
  return { ok: false, partial: Object.values(results).some((r) => r.ok === true), results, journal, journalError };
}
