// Proposed ATLAS native storage, backup and evidence contract (foundation
// stage). These pure functions define and test the future contract without
// wiring any browser storage or the global v1 backup. The local prototype UI
// deliberately keeps its attempts in memory only, and the ATLAS lab descriptor
// does not declare an active backup adapter yet: public activation stays
// blocked until this contract is approved and its recovery path is tested.

import { ATLAS_LIMITS } from "./limits.mjs";

export const ATLAS_STATE_SCHEMA = "skilltrail.atlas";
export const ATLAS_STATE_VERSION = 1;
export const ATLAS_BACKUP_FORMAT = "skilltrail.atlas.backup";
export const ATLAS_BACKUP_VERSION = 1;

export const ATLAS_SECTION_PROPOSAL = Object.freeze({
  section: "atlas",
  nativeFormat: ATLAS_BACKUP_FORMAT,
  versions: Object.freeze([1]),
  engine: "undecided (isolated browser storage, to approve)",
  capabilities: Object.freeze(["export", "preview", "merge", "restore"]),
});

export const ATLAS_GLOBAL_V2_PROPOSAL = Object.freeze({
  format: "skilltrail.academy.global-backup",
  version: 2,
  v1Sections: Object.freeze(["finance", "python", "preferences"]),
  additiveSection: "atlas",
  note: "Proposal only: keep v1 sections and readers unchanged, add the atlas section through its adapter, and generalise the sequential recovery journal. Not implemented or wired in this foundation.",
});

export const ATLAS_EVIDENCE_POLICY = Object.freeze({
  id: "atlas@1",
  version: 1,
  independent: "Solved on your own",
  withHelp: "Solved with guidance",
  incomplete: "Not yet complete",
  rule: "An attempt is independent only when every deterministic check passes and no hint was opened for that activity before the attempt. Any hint makes the attempt solved with guidance, never independent.",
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

export function classifyAttempt({ passed, helpEventIds = [] }) {
  if (!passed) return "not-yet";
  return helpEventIds.length ? "with-help" : "independent";
}

export function createAtlasState() {
  return { schema: ATLAS_STATE_SCHEMA, version: ATLAS_STATE_VERSION, attempts: [], helpEvents: [], drafts: {} };
}

export function createAtlasAttempt({ id, activityId, version = 1, passed, checks = [], helpEventIds = [], at }) {
  if (!id || typeof id !== "string") throw Error("ATLAS attempt needs an id.");
  if (!activityId || typeof activityId !== "string") throw Error("ATLAS attempt needs an activityId.");
  if (!Number.isInteger(version) || version < 1) throw Error("ATLAS attempt version must be a positive integer.");
  if (typeof passed !== "boolean") throw Error("ATLAS attempt passed must be a boolean.");
  if (!Array.isArray(checks) || !checks.every((c) => typeof c === "string")) throw Error("ATLAS attempt checks must be a list of check ids.");
  if (!Array.isArray(helpEventIds) || !helpEventIds.every((h) => typeof h === "string")) throw Error("ATLAS attempt helpEventIds must be a list of ids.");
  if (typeof at !== "string" || !/^\d{4}-\d{2}-\d{2}T/.test(at)) throw Error("ATLAS attempt at must be an ISO date string.");
  const attempt = {
    id,
    activityId,
    version,
    evaluationRef: evaluationRef(activityId, version),
    at,
    passed,
    checks: [...checks],
    helpEventIds: [...helpEventIds],
    outcome: classifyAttempt({ passed, helpEventIds }),
  };
  return attempt;
}

export function createAtlasHelpEvent({ id, activityId, index = 1, at, type = "hint" }) {
  if (!id || typeof id !== "string") throw Error("ATLAS help event needs an id.");
  if (!activityId || typeof activityId !== "string") throw Error("ATLAS help event needs an activityId.");
  if (!Number.isInteger(index) || index < 1) throw Error("ATLAS help event index must be a positive integer.");
  if (type !== "hint") throw Error("ATLAS prototype only records hint help events.");
  if (typeof at !== "string" || !/^\d{4}-\d{2}-\d{2}T/.test(at)) throw Error("ATLAS help event at must be an ISO date string.");
  return { id, activityId, type, index, at };
}

const isRecord = (x) => Boolean(x) && typeof x === "object" && !Array.isArray(x);
const isIso = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}T/.test(x);

export function validateAtlasState(doc) {
  if (!isRecord(doc)) throw Error("ATLAS state: expected an object.");
  if (doc.schema !== ATLAS_STATE_SCHEMA) throw Error("ATLAS state: schema must be " + ATLAS_STATE_SCHEMA);
  if (doc.version !== ATLAS_STATE_VERSION) throw Error("ATLAS state: unsupported version " + doc.version);
  if (!Array.isArray(doc.attempts)) throw Error("ATLAS state: attempts must be a list.");
  if (!Array.isArray(doc.helpEvents)) throw Error("ATLAS state: helpEvents must be a list.");
  if (!isRecord(doc.drafts)) throw Error("ATLAS state: drafts must be an object.");
  if (doc.attempts.length > 5000) throw Error("ATLAS state: too many attempts.");
  if (doc.helpEvents.length > 5000) throw Error("ATLAS state: too many help events.");
  const attemptIds = new Set();
  for (const a of doc.attempts) {
    if (!isRecord(a)) throw Error("ATLAS state: attempt must be an object.");
    if (typeof a.id !== "string" || !a.id) throw Error("ATLAS state: attempt id missing.");
    if (attemptIds.has(a.id)) throw Error("ATLAS state: duplicate attempt id " + a.id);
    attemptIds.add(a.id);
    if (typeof a.activityId !== "string" || !a.activityId) throw Error("ATLAS state: attempt activityId missing.");
    if (!Number.isInteger(a.version) || a.version < 1) throw Error("ATLAS state: attempt version invalid.");
    if (a.evaluationRef !== evaluationRef(a.activityId, a.version)) throw Error("ATLAS state: attempt evaluationRef does not match activity and version.");
    if (!isIso(a.at)) throw Error("ATLAS state: attempt date invalid.");
    if (typeof a.passed !== "boolean") throw Error("ATLAS state: attempt passed must be boolean.");
    if (!Array.isArray(a.checks) || !a.checks.every((c) => typeof c === "string")) throw Error("ATLAS state: attempt checks invalid.");
    if (!Array.isArray(a.helpEventIds) || !a.helpEventIds.every((h) => typeof h === "string")) throw Error("ATLAS state: attempt helpEventIds invalid.");
    if (!["independent", "with-help", "not-yet"].includes(a.outcome)) throw Error("ATLAS state: attempt outcome invalid.");
    if (a.outcome !== classifyAttempt(a)) throw Error("ATLAS state: attempt outcome contradicts its passed/help facts.");
  }
  const helpIds = new Set();
  for (const h of doc.helpEvents) {
    if (!isRecord(h)) throw Error("ATLAS state: help event must be an object.");
    if (typeof h.id !== "string" || !h.id) throw Error("ATLAS state: help event id missing.");
    if (helpIds.has(h.id)) throw Error("ATLAS state: duplicate help event id " + h.id);
    helpIds.add(h.id);
    if (typeof h.activityId !== "string" || !h.activityId) throw Error("ATLAS state: help event activityId missing.");
    if (h.type !== "hint") throw Error("ATLAS state: help event type invalid.");
    if (!Number.isInteger(h.index) || h.index < 1) throw Error("ATLAS state: help event index invalid.");
    if (!isIso(h.at)) throw Error("ATLAS state: help event date invalid.");
  }
  const draftIds = Object.keys(doc.drafts);
  if (draftIds.length > 100) throw Error("ATLAS state: too many drafts.");
  for (const id of draftIds) {
    const d = doc.drafts[id];
    if (!isRecord(d)) throw Error("ATLAS state: draft must be an object.");
    if (typeof d.html !== "string" || typeof d.css !== "string") throw Error("ATLAS state: draft html/css must be strings.");
    if (d.html.length > ATLAS_LIMITS.htmlChars || d.css.length > ATLAS_LIMITS.cssChars) throw Error("ATLAS state: draft exceeds size limits.");
    if (!isIso(d.updatedAt)) throw Error("ATLAS state: draft date invalid.");
  }
  return true;
}

export function cloneAtlasState(state) {
  if (typeof structuredClone === "function") return structuredClone(state);
  return JSON.parse(JSON.stringify(state));
}

export function exportAtlasBackup(state, exportedAt = new Date().toISOString()) {
  validateAtlasState(state);
  if (!isIso(exportedAt)) throw Error("ATLAS backup: exportedAt must be an ISO date string.");
  return { format: ATLAS_BACKUP_FORMAT, version: ATLAS_BACKUP_VERSION, exportedAt, data: cloneAtlasState(state) };
}

export function parseAtlasBackup(doc) {
  if (!isRecord(doc)) throw Error("ATLAS backup: expected an object.");
  if (doc.format !== ATLAS_BACKUP_FORMAT) throw Error("ATLAS backup: format must be " + ATLAS_BACKUP_FORMAT);
  if (doc.version !== ATLAS_BACKUP_VERSION) throw Error("ATLAS backup: unsupported version " + doc.version);
  if (!isIso(doc.exportedAt)) throw Error("ATLAS backup: exportedAt invalid.");
  validateAtlasState(doc.data);
  return cloneAtlasState(doc);
}

const canonical = (x) => JSON.stringify(x);

export function previewAtlasMerge(current, backupDoc) {
  validateAtlasState(current);
  const backup = parseAtlasBackup(backupDoc);
  const conflicts = [];
  const report = {
    attempts: { added: 0, duplicates: 0, conflicts: 0 },
    helpEvents: { added: 0, duplicates: 0, conflicts: 0 },
    drafts: { added: 0, duplicates: 0, conflicts: 0 },
    conflicts,
    totals: { added: 0, duplicates: 0, conflicts: 0 },
  };
  for (const kind of ["attempts", "helpEvents"]) {
    const currentById = new Map(current[kind].map((item) => [item.id, item]));
    for (const item of backup.data[kind]) {
      const existing = currentById.get(item.id);
      if (!existing) report[kind].added++;
      else if (canonical(existing) === canonical(item)) report[kind].duplicates++;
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
  report.totals.added = report.attempts.added + report.helpEvents.added + report.drafts.added;
  report.totals.duplicates = report.attempts.duplicates + report.helpEvents.duplicates + report.drafts.duplicates;
  report.totals.conflicts = report.attempts.conflicts + report.helpEvents.conflicts + report.drafts.conflicts;
  return report;
}

// Additive, idempotent merge: missing records are added, identical records
// are ignored as duplicates, and conflicting records keep the current version.
export function mergeAtlasBackup(current, backupDoc) {
  validateAtlasState(current);
  const backup = parseAtlasBackup(backupDoc);
  const report = previewAtlasMerge(current, backup);
  const next = cloneAtlasState(current);
  for (const kind of ["attempts", "helpEvents"]) {
    const existing = new Set(next[kind].map((item) => item.id));
    for (const item of backup.data[kind]) {
      if (!existing.has(item.id)) {
        next[kind].push(cloneAtlasState(item));
        existing.add(item.id);
      }
    }
  }
  for (const [id, draft] of Object.entries(backup.data.drafts)) {
    if (!Object.hasOwn(next.drafts, id)) next.drafts[id] = cloneAtlasState(draft);
  }
  validateAtlasState(next);
  return { state: next, report };
}
