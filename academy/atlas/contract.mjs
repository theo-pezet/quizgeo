// ATLAS native storage, backup and evidence contract (foundation, PERSISTENCE
// 01 and PERSISTENCE REVIEW 01). Pure functions only: no browser storage and
// no global backup integration live here. Browser persistence is implemented
// in storage.mjs; global backup v1 stays unchanged and ATLAS is not part of it.
//
// Evidence honesty: local JSON is not signed or tamper-proof. A record is a
// practice fact, not a professional certificate. Unknown historical
// references are preserved but never credited with skills.

import { ATLAS_LIMITS } from "./limits.mjs";

export const ATLAS_STATE_SCHEMA = "skilltrail.atlas";
export const ATLAS_STATE_VERSION = 1;
export const ATLAS_BACKUP_FORMAT = "skilltrail.atlas.backup";
export const ATLAS_BACKUP_VERSION = 1;

export const ATLAS_SECTION_PROPOSAL = Object.freeze({
  section: "atlas",
  nativeFormat: ATLAS_BACKUP_FORMAT,
  versions: Object.freeze([1]),
  engine: "IndexedDB (database skilltrail-atlas, object store kv)",
  capabilities: Object.freeze(["export", "preview", "merge", "restore"]),
});

export const ATLAS_REVISION_KINDS = Object.freeze(["autosave", "check", "import", "manual", "restore", "start"]);

export const ATLAS_GLOBAL_V2_PROPOSAL = Object.freeze({
  format: "skilltrail.academy.global-backup",
  version: 2,
  v1Sections: Object.freeze(["finance", "python", "preferences"]),
  additiveSection: "atlas",
  note: "Implemented by ACADEMY GLOBAL BACKUP V2: keep v1 sections, readers and the explicit v1 compatibility export unchanged; add the atlas section through its registered native adapter and extend the sequential recovery journal. ATLAS remains disabled in normal mode; a v2 import containing ATLAS is refused before any write when its adapter is unavailable.",
});

export const ATLAS_EVIDENCE_POLICY = Object.freeze({
  id: "atlas@1",
  version: 1,
  independent: "Solved on your own",
  withHelp: "Solved with guidance",
  incomplete: "Not yet complete",
  rule: "An attempt is independent only when every deterministic check passes and no hint was opened for that activity before the attempt. Any hint makes the attempt solved with guidance, never independent.",
  tamperEvidence: "Local ATLAS backups are plain JSON, not signed: they are practice records, not a certificate or tamper-proof proof.",
});

export function evaluationRef(activityId, version = 1) {
  return `atlas:${activityId}@${version}`;
}

export function evidenceId(activityId, version = 1, attemptId = "") {
  return `atlas:${activityId}@${version}:${attemptId}`;
}

export function outcomeLabel(outcome) {
  if (outcome === "independent") return ATLAS_EVIDENCE_POLICY.independent;
  if (outcome === "with-help") return ATLAS_EVIDENCE_POLICY.withHelp;
  return ATLAS_EVIDENCE_POLICY.incomplete;
}

// Append-only evaluation referentials (FORGE principle): each activity
// version freezes the exact check ids and skills it can credit. These entries
// are declared statically and never rebuilt from current objectives. A future
// change to checks or skills must increment the activity version and APPEND a
// new entry; review01-contract.test.mjs fails if code and this table drift.
const REFERENTIAL_ENTRIES = Object.freeze([
  {
    activityId: "atlas.html-document",
    version: 1,
    checks: ["document-structure", "css-contradictions", "doctype", "html-lang", "title", "charset", "viewport", "body-content", "safe-content"],
    skills: ["web.html-structure.apply"],
  },
  {
    activityId: "atlas.html-headings",
    version: 1,
    checks: ["document-structure", "css-contradictions", "single-h1", "three-headings", "first-heading-h1", "heading-hierarchy", "safe-content"],
    skills: ["web.html-headings.apply"],
  },
  {
    activityId: "atlas.html-sections-links",
    version: 1,
    checks: ["document-structure", "css-contradictions", "landmarks", "main-sections", "services-list", "nav-links", "safe-content"],
    skills: ["web.html-sections-links.apply"],
  },
  {
    activityId: "atlas.html-accessibility",
    version: 1,
    checks: ["document-structure", "css-contradictions", "lang", "main-and-h1", "nav-label", "skip-link", "descriptive-links", "safe-content"],
    skills: ["web.html-accessibility.apply"],
  },
  {
    activityId: "atlas.css-selectors",
    version: 1,
    checks: ["document-structure", "css-contradictions", "body-typography", "header-colours", "h1-size", "link-colour", "safe-content"],
    skills: ["web.css-selectors.apply"],
  },
  {
    activityId: "atlas.css-box-model",
    version: 1,
    checks: ["document-structure", "css-contradictions", "box-sizing", "card-padding", "card-border", "card-margin", "safe-content"],
    skills: ["web.css-box-model.apply"],
  },
  {
    activityId: "atlas.company-page",
    version: 1,
    checks: [
      "document-structure",
      "css-contradictions",
      "doctype-lang",
      "head-meta",
      "landmarks",
      "heading-hierarchy",
      "sections",
      "services-list",
      "nav-links",
      "accessibility",
      "css-typography",
      "css-header",
      "css-box-sizing",
      "css-content-layout",
      "css-section-spacing",
      "safe-content",
    ],
    skills: [
      "web.html-structure.apply",
      "web.html-headings.apply",
      "web.html-sections-links.apply",
      "web.html-accessibility.apply",
      "web.css-selectors.apply",
      "web.css-box-model.apply",
    ],
  },
]);

function buildReferentials() {
  const table = Object.create(null);
  for (const entry of REFERENTIAL_ENTRIES) {
    const key = evaluationRef(entry.activityId, entry.version);
    if (Object.hasOwn(table, key)) throw Error("ATLAS referential: duplicate entry " + key);
    table[key] = Object.freeze({
      activityId: entry.activityId,
      version: entry.version,
      checks: Object.freeze([...entry.checks]),
      skills: Object.freeze([...entry.skills]),
      policy: ATLAS_EVIDENCE_POLICY.id,
    });
  }
  return Object.freeze(table);
}

export const ATLAS_EVALUATION_REFERENTIALS = buildReferentials();

export function getReferential(activityId, version = 1) {
  const key = evaluationRef(activityId, version);
  return Object.hasOwn(ATLAS_EVALUATION_REFERENTIALS, key) ? ATLAS_EVALUATION_REFERENTIALS[key] : null;
}

export function knownActivityVersion(activityId, version = 1) {
  return Boolean(getReferential(activityId, version));
}

// Strict real calendar/timestamp validation (ISO 8601, explicit timezone).
export function isValidAtlasDate(value) {
  if (typeof value !== "string") return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = Number(m[6]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  if (hour > 23 || minute > 59 || second > 59) return false;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return false;
  if (m[8] !== "Z") {
    const [oh, om] = m[8].slice(1).split(":").map(Number);
    if (oh > 23 || om > 59) return false;
  }
  return !Number.isNaN(Date.parse(value));
}

export function classifyAttempt({ passed, helpEventIds = [] }) {
  if (!passed) return "not-yet";
  return helpEventIds.length ? "with-help" : "independent";
}

export function createAtlasState() {
  return { schema: ATLAS_STATE_SCHEMA, version: ATLAS_STATE_VERSION, attempts: [], helpEvents: [], drafts: {}, revisions: {} };
}

// Measure real UTF-8 bytes, not JavaScript UTF-16 code units: a CJK/emoji
// character is 3–4 bytes on disk even though `.length` counts it as 1–2.
let utf8Encoder = null;
export function utf8ByteLength(value) {
  const text = String(value ?? "");
  if (typeof TextEncoder === "function") {
    utf8Encoder ??= new TextEncoder();
    return utf8Encoder.encode(text).length;
  }
  if (typeof Buffer !== "undefined") return Buffer.byteLength(text, "utf8");
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff && text.charCodeAt(i + 1) >= 0xdc00 && text.charCodeAt(i + 1) <= 0xdfff) {
      bytes += 4;
      i++;
    } else bytes += 3;
  }
  return bytes;
}

// Canonical pretty serialization used by the native backup download.
export function serializeAtlasBackup(backup) {
  return JSON.stringify(backup, null, 1);
}

// Future document migrations hook. Version 1 is the only current format; a
// newer saved version is refused (left untouched) rather than misread. To add
// a future version, append an explicit migration case here and bump
// ATLAS_STATE_VERSION / ATLAS_BACKUP_VERSION only with an approved contract.
export function migrateAtlasStateDocument(doc) {
  if (!isRecord(doc)) throw Error("ATLAS state: expected an object.");
  if (doc.schema !== ATLAS_STATE_SCHEMA) throw Error("ATLAS state: schema must be " + ATLAS_STATE_SCHEMA);
  if (!Number.isInteger(doc.version) || doc.version < 1) throw Error("ATLAS state: unsupported version " + doc.version);
  if (doc.version > ATLAS_STATE_VERSION) {
    throw Object.assign(Error("ATLAS state: unsupported version " + doc.version + " (written by a newer version; left untouched)"), { name: "AtlasNewerVersionError" });
  }
  if (doc.version < ATLAS_STATE_VERSION) throw Error("ATLAS state: no migration is registered from version " + doc.version + " to " + ATLAS_STATE_VERSION + ".");
  return doc;
}

function validateAttemptChecks(activityId, version, checks, passed, { allowUnknownReferences = false } = {}) {
  if (!Array.isArray(checks) || checks.length === 0) throw Error("ATLAS attempt checks must be a non-empty list of individual check results.");
  const seen = new Set();
  for (const check of checks) {
    if (!check || typeof check !== "object" || Array.isArray(check)) throw Error("ATLAS attempt checks must contain { id, ok } objects.");
    if (typeof check.id !== "string" || !check.id) throw Error("ATLAS attempt check missing id.");
    if (seen.has(check.id)) throw Error("ATLAS attempt has duplicate check id " + check.id);
    seen.add(check.id);
    if (typeof check.ok !== "boolean") throw Error("ATLAS attempt check ok must be a boolean.");
  }
  const ref = getReferential(activityId, version);
  if (!ref) {
    if (!allowUnknownReferences) throw Error(`ATLAS attempt references unknown activity/version: ${activityId}@${version}.`);
  } else {
    const expected = new Set(ref.checks);
    for (const id of seen) if (!expected.has(id)) throw Error(`ATLAS attempt has an unknown check id for ${activityId}@${version}: ${id}.`);
    const missing = [...expected].filter((id) => !seen.has(id));
    if (missing.length) throw Error(`ATLAS attempt is missing check results for ${activityId}@${version}: ${missing.join(", ")}.`);
  }
  const computedPassed = checks.every((c) => c.ok === true);
  if (passed !== computedPassed) throw Error("ATLAS attempt passed must equal the combined individual check results.");
}

export function createAtlasAttempt({ id, activityId, version = 1, passed, checks = [], helpEventIds = [], at }) {
  if (typeof id !== "string" || !id.trim()) throw Error("ATLAS attempt needs an id.");
  if (typeof activityId !== "string" || !activityId.trim()) throw Error("ATLAS attempt needs an activityId.");
  if (!Number.isInteger(version) || version < 1) throw Error("ATLAS attempt version must be a positive integer.");
  if (!knownActivityVersion(activityId, version)) throw Error(`ATLAS attempt references unknown activity/version: ${activityId}@${version}.`);
  if (!isValidAtlasDate(at)) throw Error("ATLAS attempt at must be a real ISO 8601 date-time string.");
  if (typeof passed !== "boolean") throw Error("ATLAS attempt passed must be a boolean.");
  if (!Array.isArray(helpEventIds) || !helpEventIds.every((h) => typeof h === "string" && h)) throw Error("ATLAS attempt helpEventIds must be a list of ids.");
  if (new Set(helpEventIds).size !== helpEventIds.length) throw Error("ATLAS attempt helpEventIds contains a duplicate id.");
  validateAttemptChecks(activityId, version, checks, passed);
  const attempt = {
    id,
    activityId,
    version,
    evaluationRef: evaluationRef(activityId, version),
    at,
    passed,
    checks: checks.map((c) => ({ id: c.id, ok: c.ok })),
    helpEventIds: [...helpEventIds],
    outcome: classifyAttempt({ passed, helpEventIds }),
  };
  return attempt;
}

export function createAtlasHelpEvent({ id, activityId, version = 1, index = 1, at, type = "hint" }) {
  if (typeof id !== "string" || !id.trim()) throw Error("ATLAS help event needs an id.");
  if (typeof activityId !== "string" || !activityId.trim()) throw Error("ATLAS help event needs an activityId.");
  if (!Number.isInteger(version) || version < 1) throw Error("ATLAS help event version must be a positive integer.");
  if (!knownActivityVersion(activityId, version)) throw Error(`ATLAS help event references unknown activity/version: ${activityId}@${version}.`);
  if (!Number.isInteger(index) || index < 1 || index > ATLAS_LIMITS.hintsPerActivity) throw Error("ATLAS help event index must be between 1 and " + ATLAS_LIMITS.hintsPerActivity + ".");
  if (type !== "hint") throw Error("ATLAS prototype only records hint help events.");
  if (!isValidAtlasDate(at)) throw Error("ATLAS help event at must be a real ISO 8601 date-time string.");
  return { id, activityId, version, type, index, at };
}

const isRecord = (x) => Boolean(x) && typeof x === "object" && !Array.isArray(x);

export function validateAtlasState(doc, { allowUnknownReferences = false } = {}) {
  if (!isRecord(doc)) throw Error("ATLAS state: expected an object.");
  if (doc.schema !== ATLAS_STATE_SCHEMA) throw Error("ATLAS state: schema must be " + ATLAS_STATE_SCHEMA);
  if (doc.version !== ATLAS_STATE_VERSION) throw Error("ATLAS state: unsupported version " + doc.version);
  if (!Array.isArray(doc.attempts)) throw Error("ATLAS state: attempts must be a list.");
  if (!Array.isArray(doc.helpEvents)) throw Error("ATLAS state: helpEvents must be a list.");
  if (!isRecord(doc.drafts)) throw Error("ATLAS state: drafts must be an object.");
  if (doc.attempts.length > ATLAS_LIMITS.attempts) throw Error("ATLAS state: too many attempts.");
  if (doc.helpEvents.length > ATLAS_LIMITS.helpEvents) throw Error("ATLAS state: too many help events.");

  const helpById = new Map();
  for (const h of doc.helpEvents) {
    if (!isRecord(h)) throw Error("ATLAS state: help event must be an object.");
    if (typeof h.id !== "string" || !h.id.trim()) throw Error("ATLAS state: help event id missing.");
    if (helpById.has(h.id)) throw Error("ATLAS state: duplicate help event id " + h.id);
    if (typeof h.activityId !== "string" || !h.activityId.trim()) throw Error("ATLAS state: help event activityId missing.");
    if (!Number.isInteger(h.version) || h.version < 1) throw Error("ATLAS state: help event version invalid.");
    if (!allowUnknownReferences && !knownActivityVersion(h.activityId, h.version)) throw Error(`ATLAS state: help event references unknown activity/version: ${h.activityId}@${h.version}.`);
    if (h.type !== "hint") throw Error("ATLAS state: help event type invalid.");
    if (!Number.isInteger(h.index) || h.index < 1 || h.index > ATLAS_LIMITS.hintsPerActivity) throw Error("ATLAS state: help event index invalid.");
    if (!isValidAtlasDate(h.at)) throw Error("ATLAS state: help event date invalid.");
    helpById.set(h.id, h);
  }

  const attemptIds = new Set();
  for (const a of doc.attempts) {
    if (!isRecord(a)) throw Error("ATLAS state: attempt must be an object.");
    if (typeof a.id !== "string" || !a.id.trim()) throw Error("ATLAS state: attempt id missing.");
    if (attemptIds.has(a.id)) throw Error("ATLAS state: duplicate attempt id " + a.id);
    attemptIds.add(a.id);
    if (typeof a.activityId !== "string" || !a.activityId.trim()) throw Error("ATLAS state: attempt activityId missing.");
    if (!Number.isInteger(a.version) || a.version < 1) throw Error("ATLAS state: attempt version invalid.");
    if (a.evaluationRef !== evaluationRef(a.activityId, a.version)) throw Error("ATLAS state: attempt evaluationRef does not match activity and version.");
    if (!isValidAtlasDate(a.at)) throw Error("ATLAS state: attempt date invalid.");
    if (typeof a.passed !== "boolean") throw Error("ATLAS state: attempt passed must be boolean.");
    if (!Array.isArray(a.helpEventIds) || !a.helpEventIds.every((h) => typeof h === "string" && h)) throw Error("ATLAS state: attempt helpEventIds invalid.");
    if (new Set(a.helpEventIds).size !== a.helpEventIds.length) throw Error("ATLAS state: attempt helpEventIds contains a duplicate id.");
    if (!["independent", "with-help", "not-yet"].includes(a.outcome)) throw Error("ATLAS state: attempt outcome invalid.");
    validateAttemptChecks(a.activityId, a.version, a.checks, a.passed, { allowUnknownReferences });
    if (a.outcome !== classifyAttempt(a)) throw Error("ATLAS state: attempt outcome contradicts its passed/help facts.");
    const attemptTime = Date.parse(a.at);
    for (const helpId of a.helpEventIds) {
      const h = helpById.get(helpId);
      if (!h) throw Error(`ATLAS state: attempt ${a.id} references a missing help event ${helpId}.`);
      if (h.activityId !== a.activityId || h.version !== a.version) throw Error(`ATLAS state: help event ${helpId} belongs to another activity/version than attempt ${a.id}.`);
      if (Date.parse(h.at) > attemptTime) throw Error(`ATLAS state: help event ${helpId} is dated after attempt ${a.id}.`);
    }
  }

  const draftIds = Object.keys(doc.drafts);
  if (draftIds.length > ATLAS_LIMITS.drafts) throw Error("ATLAS state: too many drafts.");
  for (const id of draftIds) {
    const d = doc.drafts[id];
    if (!isRecord(d)) throw Error("ATLAS state: draft must be an object.");
    if (typeof d.html !== "string" || typeof d.css !== "string") throw Error("ATLAS state: draft html/css must be strings.");
    if (d.html.length > ATLAS_LIMITS.htmlChars || d.css.length > ATLAS_LIMITS.cssChars) throw Error("ATLAS state: draft exceeds size limits.");
    if (!isValidAtlasDate(d.updatedAt)) throw Error("ATLAS state: draft date invalid.");
  }

  for (const id of attemptIds) if (helpById.has(id)) throw Error("ATLAS state: duplicate record id " + id);
  // Optional for old proposed exports: revision histories are append-only
  // snapshots per work item (drafts hold the current working copy).
  const revisions = doc.revisions ?? {};
  if (!isRecord(revisions)) throw Error("ATLAS state: revisions must be an object.");
  const revisionWorkIds = Object.keys(revisions);
  if (revisionWorkIds.length > ATLAS_LIMITS.drafts) throw Error("ATLAS state: too many revision histories.");
  const revisionIds = new Set();
  for (const workId of revisionWorkIds) {
    if (!/^atlas\.[a-z0-9-]+$/.test(workId)) throw Error("ATLAS state: invalid revision work id " + workId);
    const list = revisions[workId];
    if (!Array.isArray(list) || list.length === 0) throw Error("ATLAS state: revision list invalid for " + workId);
    if (list.length > ATLAS_LIMITS.revisionsPerWork) throw Error("ATLAS state: too many revisions for " + workId);
    let previousTime = -Infinity;
    for (const revision of list) {
      if (!isRecord(revision)) throw Error("ATLAS state: revision must be an object.");
      if (typeof revision.id !== "string" || !revision.id.trim()) throw Error("ATLAS state: revision id missing.");
      if (revisionIds.has(revision.id) || attemptIds.has(revision.id) || helpById.has(revision.id)) throw Error("ATLAS state: duplicate record id " + revision.id);
      revisionIds.add(revision.id);
      if (!ATLAS_REVISION_KINDS.includes(revision.kind)) throw Error("ATLAS state: revision kind invalid.");
      if (!isValidAtlasDate(revision.at)) throw Error("ATLAS state: revision date invalid.");
      const time = Date.parse(revision.at);
      if (time < previousTime) throw Error("ATLAS state: revisions out of chronological order for " + workId);
      previousTime = time;
      if (typeof revision.html !== "string" || typeof revision.css !== "string") throw Error("ATLAS state: revision html/css must be strings.");
      if (revision.html.length > ATLAS_LIMITS.htmlChars || revision.css.length > ATLAS_LIMITS.cssChars) throw Error("ATLAS state: revision exceeds size limits.");
    }
  }
  const stateBytes = utf8ByteLength(JSON.stringify(doc));
  if (stateBytes > ATLAS_LIMITS.stateBytes) {
    throw Error("ATLAS state: document is " + stateBytes.toLocaleString("en-GB") + " UTF-8 bytes, above the " + ATLAS_LIMITS.stateBytes.toLocaleString("en-GB") + "-byte storage limit.");
  }
  return true;
}

export function cloneAtlasState(state) {
  if (typeof structuredClone === "function") return structuredClone(state);
  return JSON.parse(JSON.stringify(state));
}

// Structural validation shared by storage read/write/import/export: unknown
// historical activity versions and their check ids are kept as facts (never
// credited by creditedSkills), while schema versions, dates, references,
// bool checks, limits and corrupted documents remain strictly rejected.
export function validateAtlasStateStructure(doc) {
  return validateAtlasState(doc, { allowUnknownReferences: true });
}

export function exportAtlasBackup(state, exportedAt = new Date().toISOString(), { allowUnknownReferences = true } = {}) {
  validateAtlasState(state, { allowUnknownReferences });
  if (!isValidAtlasDate(exportedAt)) throw Error("ATLAS backup: exportedAt must be a real ISO 8601 date-time string.");
  const backup = { format: ATLAS_BACKUP_FORMAT, version: ATLAS_BACKUP_VERSION, exportedAt, data: cloneAtlasState(state) };
  const bytes = utf8ByteLength(serializeAtlasBackup(backup));
  if (bytes > ATLAS_LIMITS.backupBytes) {
    throw Error("ATLAS backup: export is " + bytes.toLocaleString("en-GB") + " UTF-8 bytes after JSON indentation, above the " + ATLAS_LIMITS.backupBytes.toLocaleString("en-GB") + "-byte limit. No backup file was produced.");
  }
  return backup;
}

export function parseAtlasBackup(doc) {
  if (!isRecord(doc)) throw Error("ATLAS backup: expected an object.");
  if (doc.format !== ATLAS_BACKUP_FORMAT) throw Error("ATLAS backup: format must be " + ATLAS_BACKUP_FORMAT);
  if (doc.version !== ATLAS_BACKUP_VERSION) throw Error("ATLAS backup: unsupported version " + doc.version);
  if (!isValidAtlasDate(doc.exportedAt)) throw Error("ATLAS backup: exportedAt invalid.");
  const bytes = utf8ByteLength(serializeAtlasBackup(doc));
  if (bytes > ATLAS_LIMITS.backupBytes) {
    throw Error("ATLAS backup: file is " + bytes.toLocaleString("en-GB") + " UTF-8 bytes after JSON indentation, above the " + ATLAS_LIMITS.backupBytes.toLocaleString("en-GB") + "-byte limit.");
  }
  // Preserve unknown historical activity references structurally, but never
  // credit them (see creditedSkills) — they remain visible facts without skills.
  validateAtlasStateStructure(doc.data);
  return cloneAtlasState(doc);
}

const canonical = (x) => JSON.stringify(x);

export function previewAtlasMerge(current, backupDoc) {
  validateAtlasStateStructure(current);
  const backup = parseAtlasBackup(backupDoc);
  const conflicts = [];
  const currentRevisions = current.revisions ?? {};
  const usedRevisionIds = new Set([
    ...current.attempts.map((item) => item.id),
    ...current.helpEvents.map((item) => item.id),
    ...Object.values(currentRevisions).flat().map((item) => item.id),
  ]);
  const report = {
    attempts: { added: 0, duplicates: 0, conflicts: 0 },
    helpEvents: { added: 0, duplicates: 0, conflicts: 0 },
    drafts: { added: 0, duplicates: 0, conflicts: 0 },
    revisions: { added: 0, duplicates: 0, conflicts: 0 },
    dropped: 0,
    conflicts,
    totals: { added: 0, duplicates: 0, conflicts: 0 },
  };
  for (const kind of ["attempts", "helpEvents"]) {
    const currentById = new Map(current[kind].map((item) => [item.id, item]));
    for (const item of backup.data[kind]) {
      const existing = currentById.get(item.id);
      if (!existing) {
        if (usedRevisionIds.has(item.id)) {
          report[kind].conflicts++;
          conflicts.push({ kind: "id used elsewhere", target: kind, id: item.id });
        } else {
          report[kind].added++;
          usedRevisionIds.add(item.id);
        }
      } else if (canonical(existing) === canonical(item)) report[kind].duplicates++;
      else {
        report[kind].conflicts++;
        conflicts.push({ kind, id: item.id });
      }
    }
  }
  for (const [id, draft] of Object.entries(backup.data.drafts)) {
    const existing = current.drafts[id];
    if (!existing) report.drafts.added++;
    else if (canonical(existing) === canonical(draft)) report.drafts.duplicates++;
    else {
      report.drafts.conflicts++;
      conflicts.push({ kind: "draft", id });
    }
  }
  for (const [workId, list] of Object.entries(backup.data.revisions ?? {})) {
    const mine = currentRevisions[workId] ?? [];
    const byId = new Map(mine.map((item) => [item.id, item]));
    let addedHere = 0;
    for (const revision of list) {
      const existing = byId.get(revision.id);
      if (!existing) {
        if (usedRevisionIds.has(revision.id)) {
          report.revisions.conflicts++;
          conflicts.push({ kind: "revision id used elsewhere", workId, id: revision.id });
        } else {
          report.revisions.added++;
          addedHere++;
          usedRevisionIds.add(revision.id);
        }
      } else if (canonical(existing) === canonical(revision)) report.revisions.duplicates++;
      else {
        report.revisions.conflicts++;
        conflicts.push({ kind: "revision", workId, id: revision.id });
      }
    }
    const projected = mine.length + addedHere;
    if (projected > ATLAS_LIMITS.revisionsPerWork) report.dropped += projected - ATLAS_LIMITS.revisionsPerWork;
  }
  report.totals.added = report.attempts.added + report.helpEvents.added + report.drafts.added + report.revisions.added;
  report.totals.duplicates = report.attempts.duplicates + report.helpEvents.duplicates + report.drafts.duplicates + report.revisions.duplicates;
  report.totals.conflicts = report.attempts.conflicts + report.helpEvents.conflicts + report.drafts.conflicts + report.revisions.conflicts;
  return report;
}

export function mergeAtlasBackup(current, backupDoc) {
  validateAtlasStateStructure(current);
  const backup = parseAtlasBackup(backupDoc);
  const report = previewAtlasMerge(current, backup);
  report.dropped = 0;
  const next = cloneAtlasState(current);
  next.revisions ??= {};
  const allUsedIds = new Set([
    ...next.attempts.map((item) => item.id),
    ...next.helpEvents.map((item) => item.id),
    ...Object.values(next.revisions).flat().map((item) => item.id),
  ]);
  for (const kind of ["attempts", "helpEvents"]) {
    const existing = new Set(next[kind].map((item) => item.id));
    for (const item of backup.data[kind]) {
      if (!existing.has(item.id) && !allUsedIds.has(item.id)) {
        next[kind].push(cloneAtlasState(item));
        existing.add(item.id);
        allUsedIds.add(item.id);
      }
    }
  }
  for (const [id, draft] of Object.entries(backup.data.drafts)) {
    if (!Object.hasOwn(next.drafts, id)) next.drafts[id] = cloneAtlasState(draft);
  }
  for (const [workId, list] of Object.entries(backup.data.revisions ?? {})) {
    const mine = (next.revisions[workId] ??= []);
    const existing = new Set(mine.map((item) => item.id));
    for (const revision of list) {
      if (existing.has(revision.id) || allUsedIds.has(revision.id)) continue;
      mine.push(cloneAtlasState(revision));
      existing.add(revision.id);
      allUsedIds.add(revision.id);
    }
    mine.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    if (mine.length > ATLAS_LIMITS.revisionsPerWork) {
      report.dropped += mine.length - ATLAS_LIMITS.revisionsPerWork;
      mine.splice(0, mine.length - ATLAS_LIMITS.revisionsPerWork);
    }
    if (!mine.length) delete next.revisions[workId];
  }
  validateAtlasStateStructure(next);
  return { state: next, report };
}

// Evidence projection: only structurally valid attempts with a known frozen
// referential can credit skills. Unknown historical references are preserved
// by state/merge but ignored here. This is practice evidence, not certification.
export function creditedSkills(state) {
  validateAtlasStateStructure(state);
  const helpById = new Map(state.helpEvents.map((h) => [h.id, h]));
  const credited = {};
  for (const attempt of state.attempts) {
    if (!attempt.passed) continue;
    if (!attempt.checks.every((c) => c.ok === true)) continue;
    if (attempt.outcome !== "independent" && attempt.outcome !== "with-help") continue;
    if (attempt.outcome === "independent" && attempt.helpEventIds.length) continue;
    if (attempt.outcome === "with-help" && !attempt.helpEventIds.length) continue;
    const ref = getReferential(attempt.activityId, attempt.version);
    if (!ref) continue; // unknown historical reference: never credit skills
    for (const skill of ref.skills) {
      const entry = (credited[skill] ??= { independent: false, withHelp: false, attempts: 0 });
      entry.attempts++;
      if (attempt.outcome === "independent") entry.independent = true;
      else entry.withHelp = true;
    }
  }
  return credited;
}
