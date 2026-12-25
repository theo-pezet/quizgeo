// Global Academy backup (DR-001 + ACADEMY GLOBAL BACKUP V2): a versioned JSON
// envelope around the native Finance, Python and ATLAS backups and a small
// preferences section.
//
// Distinct from the Finance-only format "skilltrail.academy.backup", the
// Python-only format "skilltrail.python.backup" and the ATLAS-only format
// "skilltrail.atlas.backup". Version 1 (Finance + Python + preferences) stays
// readable, importable and explicitly exportable for QA6 compatibility.
// Version 2 adds the ATLAS section additively through the registered native
// adapters and extends the sequential recovery journal to the fourth section.
// This module is pure data validation/merge/preview plus the journal helper;
// the UI owns the live localStorage and IndexedDB adapters. A local backup is
// not tamper-proof and is not a certificate of competence.
//
// Import is merge-only and never replaces silently: existing records win
// conflicts; existing preferences are kept when they differ. Finance
// (localStorage), Python (IndexedDB), ATLAS (separate IndexedDB) and
// preferences are separate engines, so an import is not atomic across them. A
// small journal (no user data copy, bound to the selected file SHA-256)
// records progress and lets the same backup be re-imported safely to finish a
// partial import.

import { parseBackup, previewImport, restoreSession, applyImport } from "./backup.mjs";
import { openPythonStore, mergeBackup, LIMITS as PY_LIMITS, KEY as PY_KEY } from "./python/store.mjs";
import { ATLAS_BACKUP_FORMAT, ATLAS_BACKUP_VERSION, ATLAS_BACKUP_VERSION_V1, parseAtlasBackup, previewAtlasImportOutcome } from "./atlas/contract.mjs";
import { ATLAS_LIMITS } from "./atlas/limits.mjs";

export const FORMAT = "skilltrail.academy.global-backup";
// Kept as the legacy/default version for callers that do not supply ATLAS.
export const VERSION = 1;
export const VERSION_V1 = 1;
export const VERSION_V2 = 2;
export const SUPPORTED_VERSIONS = Object.freeze([1, 2]);
export const V1_SECTIONS = Object.freeze(["finance", "python", "preferences"]);
export const V2_SECTIONS = Object.freeze(["finance", "python", "atlas", "preferences"]);
export const MAX_GLOBAL_BACKUP_BYTES = 20_000_000;
export const IMPORT_JOURNAL_KEY = "skilltrail.academy.global-import.journal";
export const JOURNAL_FORMAT = "skilltrail.academy.global-import-journal";
export const JOURNAL_VERSION = 1;
export const JOURNAL_VERSION_V2 = 2;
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
const utf8Bytes = (text) => new TextEncoder().encode(String(text ?? "")).length;
const SHA256_RE = /^[a-f0-9]{64}$/;
const JOURNAL_STATES = ["pending", "running", "done", "failed"];

// Canonical serialization used by the global backup download. Size checks use
// real UTF-8 bytes of this final text, including JSON indentation.
export function serializeGlobalBackup(envelope) {
  return JSON.stringify(envelope, null, 1);
}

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
  const applied = [];
  try {
    for (const name of preview.added) {
      const key = PREFERENCES[name].storageKey;
      if (storage.getItem(key) !== null) throw Error("preference changed during import");
      storage.setItem(key, incoming[name]);
      if (storage.getItem(key) !== incoming[name]) throw Error("write was not confirmed");
      written.push(name);
      applied.push(name);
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
  return { ...preview, applied };
}

// Kept separate from previewPreferences so failures still return the exact
// conflict shape expected by the v1 UI/tests.

// ---------- Native section validation ----------
function pyMemory(initialData) {
  const m = new Map();
  if (initialData !== undefined) m.set(PY_KEY, JSON.stringify(initialData));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

function parseFinanceSection(section, { strictBytes = false } = {}) {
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
  // Global version 1 keeps its historical QA6 contract: the section limit is
  // counted in JavaScript characters, not UTF-8 bytes. Global version 2 adds
  // the stricter real-UTF-8 byte bound below.
  if (text.length > MAX_FINANCE_SECTION_CHARS) {
    if (strictBytes) {
      throw Error(
        "Finance section too large for global version 2 (limit 5,000,000 characters). No data was truncated. Use the explicit global version 1 compatibility export or the native Finance export instead.",
      );
    }
    throw Error("Finance section too large (limit 5,000,000 characters).");
  }
  if (strictBytes && utf8Bytes(text) > MAX_FINANCE_SECTION_CHARS) {
    throw Error(
      "Finance section too large for global version 2 (limit 5,000,000 UTF-8 bytes). No data was truncated. Use the explicit global version 1 compatibility export or the native Finance export instead.",
    );
  }
  let parsed;
  try {
    parsed = parseBackup(text);
  } catch (e) {
    throw Error("Invalid Finance section: " + (e?.message ?? e));
  }
  return { native, parsed };
}

function parsePythonSection(section, { strictBytes = false } = {}) {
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
  // Global version 1 keeps its historical QA6 character-count limit; version 2
  // enforces the additional real-UTF-8 byte limit without truncating anything.
  if (text.length > PY_LIMITS.importBytes) {
    if (strictBytes) {
      throw Error(
        `Python section too large for global version 2 (limit ${PY_LIMITS.importBytes.toLocaleString("en-GB")} characters). No data was truncated. Use the explicit global version 1 compatibility export or the native Python export instead.`,
      );
    }
    throw Error(`Python section too large (limit ${PY_LIMITS.importBytes.toLocaleString("en-GB")} characters).`);
  }
  if (strictBytes && utf8Bytes(text) > PY_LIMITS.importBytes) {
    throw Error(
      `Python section too large for global version 2 (limit ${PY_LIMITS.importBytes.toLocaleString("en-GB")} UTF-8 bytes). No data was truncated. Use the explicit global version 1 compatibility export or the native Python export instead.`,
    );
  }
  const store = openPythonStore(pyMemory());
  try {
    mergeBackup(store, text);
  } catch (e) {
    throw Error("Invalid Python section: " + (e?.message ?? e));
  }
  return { native, text, counts: pythonCounts(store.data) };
}

function parseAtlasSection(section) {
  if (!isRecord(section) || section.format !== ATLAS_BACKUP_FORMAT) throw Error("Invalid ATLAS section: wrong format.");
  if (![ATLAS_BACKUP_VERSION_V1, ATLAS_BACKUP_VERSION].includes(section.version)) throw Error(`Unsupported ATLAS section version: ${section.version}.`);
  if (!isDate(section.exportedAt)) throw Error("Invalid ATLAS section date.");
  if (!isRecord(section.data)) throw Error("Invalid ATLAS section: expected data.");
  const native = {
    format: ATLAS_BACKUP_FORMAT,
    version: section.version,
    exportedAt: section.exportedAt,
    data: section.data,
  };
  let backup;
  try {
    const parsed = parseAtlasBackup(native);
    // Normalize the in-memory backup envelope so native/global import paths
    // can replay a historical version 1 ATLAS section through the current
    // version 2 merge without coercing the source file itself.
    backup = { ...parsed, version: ATLAS_BACKUP_VERSION };
  } catch (e) {
    throw Error("Invalid ATLAS section: " + (e?.message ?? e));
  }
  return { backup, counts: atlasCounts(backup.data), sourceVersion: section.version };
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

export function atlasCounts(data) {
  const revisions = data?.revisions && typeof data.revisions === "object" ? Object.values(data.revisions) : [];
  const js = data?.javascript && typeof data.javascript === "object" ? data.javascript : {};
  const countContainer = (container) => {
    const safe = container && typeof container === "object" ? container : {};
    const lists = safe.revisions && typeof safe.revisions === "object" ? Object.values(safe.revisions) : [];
    return {
      drafts: safe.drafts && typeof safe.drafts === "object" ? Object.keys(safe.drafts).length : 0,
      revisions: lists.reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0),
      attempts: Array.isArray(safe.attempts) ? safe.attempts.length : 0,
      assistanceEvents: Array.isArray(safe.assistanceEvents) ? safe.assistanceEvents.length : 0,
    };
  };
  return {
    attempts: Array.isArray(data?.attempts) ? data.attempts.length : 0,
    helpEvents: Array.isArray(data?.helpEvents) ? data.helpEvents.length : 0,
    drafts: data?.drafts && typeof data.drafts === "object" ? Object.keys(data.drafts).length : 0,
    revisions: revisions.reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0),
    javascript: {
      ...countContainer(js),
      module3: countContainer(js.module3),
    },
    ...(data?.forms ? { forms: countContainer(data.forms) } : {}),
  };
}

function validateSections(sections, version = VERSION_V1) {
  if (!isRecord(sections)) throw Error("Invalid global backup: missing sections.");
  const allowed = version === VERSION_V2 ? V2_SECTIONS : V1_SECTIONS;
  const keys = Object.keys(sections);
  const unknown = keys.filter((k) => !allowed.includes(k));
  if (unknown.length) throw Error(`Unsupported backup section: ${unknown[0]}.`);
  for (const name of allowed) if (!has(sections, name)) throw Error(`Missing backup section: ${name}.`);
  const strictBytes = version === VERSION_V2;
  const finance = parseFinanceSection(sections.finance, { strictBytes });
  const python = parsePythonSection(sections.python, { strictBytes });
  const prefsSection = sections.preferences;
  if (!isRecord(prefsSection) || prefsSection.format !== "skilltrail.academy.preferences") throw Error("Invalid preferences section: wrong format.");
  if (prefsSection.version !== 1) throw Error(`Unsupported preferences section version: ${prefsSection.version}.`);
  if (!isDate(prefsSection.exportedAt)) throw Error("Invalid preferences section date.");
  const preferences = validatePreferences(prefsSection.data);
  if (version === VERSION_V2) {
    const atlas = parseAtlasSection(sections.atlas);
    return { finance, python, atlas, preferences };
  }
  return { finance, python, preferences };
}

// ---------- Export envelope ----------
export function buildGlobalBackup({ finance, python, atlas, preferences = {}, exportedAt = new Date().toISOString(), product, version } = {}) {
  if (!isDate(exportedAt)) throw Error("Invalid export date.");
  const resolvedVersion = version === undefined ? (atlas === undefined ? VERSION_V1 : VERSION_V2) : version;
  if (resolvedVersion !== VERSION_V1 && resolvedVersion !== VERSION_V2) throw Error(`Unsupported global backup version: ${resolvedVersion}.`);
  if (!isRecord(finance) || finance.format !== "skilltrail.academy.backup" || finance.version !== 1 || !isRecord(finance.raw)) {
    throw Error("Finance export is missing or invalid; no global backup was produced.");
  }
  if (!isRecord(python) || python.format !== "skilltrail.python.backup" || ![1, 2].includes(python.version) || !isRecord(python.data)) {
    throw Error("Python export is missing or invalid; no global backup was produced.");
  }
  const prefs = validatePreferences(preferences);
  if (resolvedVersion === VERSION_V1) {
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
    const parsed = validateSections(sections, VERSION_V1);
    const envelope = {
      format: FORMAT,
      version: VERSION_V1,
      exportedAt,
      product: { name: "Skilltrail Academy", backupFormat: FORMAT, backupVersion: VERSION_V1, ...(isRecord(product) ? product : {}) },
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
  if (!isRecord(atlas) || atlas.format !== ATLAS_BACKUP_FORMAT || ![ATLAS_BACKUP_VERSION_V1, ATLAS_BACKUP_VERSION].includes(atlas.version) || !isRecord(atlas.data)) {
    throw Error("ATLAS export is missing or invalid; no complete global version 2 backup was produced.");
  }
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
    atlas: {
      format: ATLAS_BACKUP_FORMAT,
      version: atlas.version,
      exportedAt: atlas.exportedAt ?? exportedAt,
      data: atlas.data,
    },
    preferences: { format: "skilltrail.academy.preferences", version: 1, exportedAt, data: prefs },
  };
  const parsed = validateSections(sections, VERSION_V2);
  const envelope = {
    format: FORMAT,
    version: VERSION_V2,
    exportedAt,
    product: { name: "Skilltrail Academy", ...(isRecord(product) ? product : {}), backupFormat: FORMAT, backupVersion: VERSION_V2 },
    sections,
    inventory: [
      { section: "finance", format: sections.finance.format, version: 1, exportedAt: sections.finance.exportedAt, counts: financeCounts(parsed.finance.parsed) },
      { section: "python", format: sections.python.format, version: sections.python.version, exportedAt: sections.python.exportedAt, counts: parsed.python.counts },
      { section: "atlas", format: sections.atlas.format, version: sections.atlas.version, exportedAt: sections.atlas.exportedAt, counts: parsed.atlas.counts },
      { section: "preferences", format: sections.preferences.format, version: 1, exportedAt: sections.preferences.exportedAt, counts: { keys: Object.keys(prefs).length } },
    ],
  };
  const compactBytes = utf8Bytes(JSON.stringify(envelope));
  const finalText = serializeGlobalBackup(envelope);
  const finalBytes = utf8Bytes(finalText);
  if (compactBytes > MAX_GLOBAL_BACKUP_BYTES || finalBytes > MAX_GLOBAL_BACKUP_BYTES) {
    throw Error(`Global backup too large (${Math.max(compactBytes, finalBytes).toLocaleString("en-GB")} UTF-8 bytes after JSON indentation; limit ${MAX_GLOBAL_BACKUP_BYTES.toLocaleString("en-GB")} bytes).`);
  }
  return envelope;
}

// ---------- Parse and preview ----------
export function parseGlobalBackup(text, { maxBytes = MAX_GLOBAL_BACKUP_BYTES, availableSections = null } = {}) {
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
    if (obj.format === ATLAS_BACKUP_FORMAT) throw Error("This is an ATLAS-only backup, not a global Skilltrail backup. Use the ATLAS restore option instead.");
    throw Error("This file is not a Skilltrail global backup.");
  }
  if (!SUPPORTED_VERSIONS.includes(obj.version)) throw Error(`Unsupported global backup version: ${obj.version}. This app supports versions 1 and 2.`);
  if (!isDate(obj.exportedAt)) throw Error("Invalid global backup date.");
  if (!isRecord(obj.product) || typeof obj.product.name !== "string" || !obj.product.name.trim()) throw Error("Invalid global backup: missing product information.");
  if (obj.version === VERSION_V2 && (!isRecord(obj.sections) || !has(obj.sections, "atlas"))) {
    // Compatibility shape error for a version 2 envelope without its additive
    // ATLAS section; also keeps the historical v1 parser test's message check.
    throw Error("Unsupported global backup version 2 shape: Missing backup section: atlas. Global version 2 requires finance, python, atlas and preferences.");
  }
  if (obj.inventory !== undefined) {
    if (!Array.isArray(obj.inventory)) throw Error("Invalid global backup inventory.");
    const allowedInventory = obj.version === VERSION_V2 ? V2_SECTIONS : V1_SECTIONS;
    for (const item of obj.inventory) {
      if (!isRecord(item) || !allowedInventory.includes(item.section) || typeof item.format !== "string" || !Number.isInteger(item.version)) throw Error("Invalid global backup inventory entry.");
    }
  }
  const parsedSections = validateSections(obj.sections, obj.version);
  if (obj.version === VERSION_V2 && availableSections !== null) {
    const available = availableSections instanceof Set ? availableSections : new Set(availableSections);
    if (!available.has("atlas")) {
      throw Error("This global version 2 backup contains an ATLAS section, but the ATLAS adapter is not available in this normal mode. Nothing was imported; ATLAS remains disabled unless the local ?atlas=1 development opt-in is active.");
    }
  }
  const result = {
    format: FORMAT,
    version: obj.version,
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
  if (obj.version === VERSION_V2) {
    result.atlas = {
      backup: parsedSections.atlas.backup,
      data: parsedSections.atlas.backup.data,
      counts: parsedSections.atlas.counts,
      sourceVersion: parsedSections.atlas.sourceVersion,
    };
  }
  return result;
}

export function previewPythonImport(currentData, nativeText) {
  const target = openPythonStore(pyMemory(currentData));
  const report = mergeBackup(target, nativeText);
  return { report, merged: target.data };
}

export function previewAtlasImport(currentAtlasState, backup) {
  return previewAtlasImportOutcome(currentAtlasState, backup, { alreadyParsed: true });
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
  let atlasBlock = null;
  if (parsed.version === VERSION_V2) {
    if (!current.atlasState || typeof current.atlasState !== "object") {
      throw Error("ATLAS current state is unavailable; cannot preview a global version 2 import. Nothing was imported.");
    }
    let atlasReport;
    try {
      atlasReport = previewAtlasImport(current.atlasState, parsed.atlas.backup);
    } catch (e) {
      throw Error("ATLAS section preview failed: " + (e?.message ?? e));
    }
    conflicts.push(...atlasReport.conflicts.map((c) => ({ section: "atlas", ...c })));
    atlasBlock = {
      added: atlasReport.totals.added,
      duplicates: atlasReport.totals.duplicates,
      conflicts: atlasReport.totals.conflicts,
      dropped: atlasReport.dropped ?? 0,
      attempts: { ...atlasReport.attempts },
      helpEvents: { ...atlasReport.helpEvents },
      drafts: { ...atlasReport.drafts },
      revisions: { ...atlasReport.revisions },
      javascript: atlasReport.javascript ? {
        added: atlasReport.javascript.totals.added,
        duplicates: atlasReport.javascript.totals.duplicates,
        conflicts: atlasReport.javascript.totals.conflicts,
        drafts: { ...atlasReport.javascript.drafts },
        revisions: { ...atlasReport.javascript.revisions },
        attempts: { ...atlasReport.javascript.attempts },
        assistanceEvents: { ...atlasReport.javascript.assistanceEvents },
        module3: atlasReport.javascript.module3 ? {
          added: atlasReport.javascript.module3.totals.added,
          duplicates: atlasReport.javascript.module3.totals.duplicates,
          conflicts: atlasReport.javascript.module3.totals.conflicts,
          dropped: atlasReport.javascript.module3.dropped ?? 0,
          drafts: { ...atlasReport.javascript.module3.drafts },
          revisions: { ...atlasReport.javascript.module3.revisions },
          attempts: { ...atlasReport.javascript.module3.attempts },
          assistanceEvents: { ...atlasReport.javascript.module3.assistanceEvents },
          totals: { ...atlasReport.javascript.module3.totals },
        } : null,
      } : null,
      ...(atlasReport.forms ? { forms: { added: atlasReport.forms.totals.added } } : {}),
      incomingCounts: parsed.atlas.counts,
    };
  }
  const totals = {
    added: financeReport.added + pyth.revisions + pyth.attempts + pyth.help + preferencePreview.added.length + (atlasBlock?.added ?? 0),
    conflicts: conflicts.length,
  };
  const result = {
    version: parsed.version,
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
    totals,
  };
  if (atlasBlock) result.atlas = atlasBlock;
  return result;
}

// Apply Finance records + session to a live state object. The caller snapshots
// and restores the state if its own save() fails.
export function mergeFinanceIntoState(state, records, session, { merge = applyImport, restore = restoreSession } = {}) {
  const report = merge(state, records);
  const sessionReport = restore(state, session);
  return { report, session: sessionReport };
}

// ---------- Import journal and orchestration ----------
function journalSectionsForVersion(version) {
  return version === VERSION_V2 ? V2_SECTIONS : V1_SECTIONS;
}

function validJournalSections(sections, version) {
  if (!isRecord(sections)) return false;
  const names = journalSectionsForVersion(version);
  if (version === VERSION_V2) {
    const keys = Object.keys(sections);
    if (keys.length !== names.length || names.some((n) => !has(sections, n))) return false;
  }
  for (const name of names) if (!JOURNAL_STATES.includes(sections[name])) return false;
  return true;
}

export function readImportJournal(storage) {
  try {
    const raw = storage?.getItem(IMPORT_JOURNAL_KEY);
    if (!raw) return null;
    const j = JSON.parse(raw);
    if (!isRecord(j) || j.format !== JOURNAL_FORMAT || ![JOURNAL_VERSION, JOURNAL_VERSION_V2].includes(j.version)) return null;
    if (j.backupSha256 !== undefined && j.backupSha256 !== null && (typeof j.backupSha256 !== "string" || !SHA256_RE.test(j.backupSha256))) return null;
    if (!isRecord(j.sections)) return null;
    if (j.version === JOURNAL_VERSION_V2) {
      if (!validJournalSections(j.sections, VERSION_V2)) return null;
      if (j.backupVersion !== undefined && j.backupVersion !== VERSION_V2) return null;
    } else {
      for (const name of V1_SECTIONS) if (!JOURNAL_STATES.includes(j.sections[name])) return null;
    }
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
    if (!isRecord(journal) || journal.format !== JOURNAL_FORMAT || ![JOURNAL_VERSION, JOURNAL_VERSION_V2].includes(journal.version)) throw Error("invalid journal format or version");
    if (!validJournalSections(journal.sections, journal.version === JOURNAL_VERSION_V2 ? VERSION_V2 : VERSION_V1)) throw Error("invalid journal sections");
    if (journal.backupSha256 !== undefined && journal.backupSha256 !== null && (typeof journal.backupSha256 !== "string" || !SHA256_RE.test(journal.backupSha256))) throw Error("invalid backup fingerprint");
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
// Version 2 adds the ATLAS section and refuses before any write when its
// adapter is unavailable or when its section is not part of the v2 format.
// An existing journal is bound to the SHA-256 of the selected file content:
// a different file (or a legacy journal without fingerprint) cannot replace it
// silently; the user must explicitly abandon the old notice first.
export async function applyGlobalImport({ parsed, backupSha256 = null, journalStorage, applyFinance, applyPython, applyAtlas, applyPreferences: applyPrefs, now = () => new Date().toISOString() }) {
  const version = parsed?.version === VERSION_V2 ? VERSION_V2 : VERSION_V1;
  const sections = journalSectionsForVersion(version);
  if (version === VERSION_V2 && typeof applyAtlas !== "function") {
    let existing = null;
    try {
      existing = readImportJournal(journalStorage);
    } catch {}
    return {
      ok: false,
      partial: false,
      results: {},
      journal: existing,
      journalConflict: false,
      journalError: null,
      error: "This global version 2 backup contains an ATLAS section, but the ATLAS adapter is not available in this normal mode. Nothing was imported and no section was written; ATLAS remains disabled unless the local ?atlas=1 development opt-in is active.",
    };
  }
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
    ...(version === VERSION_V2 ? { version: JOURNAL_VERSION_V2, backupVersion: VERSION_V2 } : { version: JOURNAL_VERSION }),
    id: `import-${startedAt}`,
    startedAt,
    exportedAt: parsed.exportedAt,
    backupSha256: backupSha256 ?? null,
    state: "in_progress",
    sections: Object.fromEntries(sections.map((section) => [section, "pending"])),
  };
  try {
    writeImportJournal(journalStorage, journal);
  } catch (e) {
    return { ok: false, partial: false, results: {}, journal: null, journalError: null, error: "Could not record the import recovery journal; nothing was changed. " + (e?.message ?? e) };
  }
  const adapters = { finance: applyFinance, python: applyPython, atlas: applyAtlas, preferences: applyPrefs };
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
  for (const section of sections) {
    journal.sections[section] = "running";
    saveJournal();
    let r;
    try {
      if (typeof adapters[section] !== "function") throw Error(`No adapter is registered for the ${section} section.`);
      r = (await adapters[section](parsed)) ?? {};
    } catch (e) {
      r = { ok: false, error: String(e?.message ?? e) };
    }
    const ok = r.ok !== false;
    results[section] = { ...r, ok };
    journal.sections[section] = ok ? "done" : "failed";
    saveJournal();
  }
  const allOk = sections.every((s) => results[s]?.ok === true);
  if (allOk) {
    const cleared = clearImportJournal(journalStorage);
    if (!cleared) journalError = journalError ?? "The import recovery notice could not be cleared.";
    return { ok: true, partial: false, results, journal: cleared ? null : journal, journalError };
  }
  journal.state = "incomplete";
  saveJournal();
  return { ok: false, partial: Object.values(results).some((r) => r.ok === true), results, journal, journalError };
}
