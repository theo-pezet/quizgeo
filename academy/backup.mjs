// Backups: export everything the Academy stored, import it back without
// ever replacing what is already there.
//
// A backup file holds the raw text of every Academy storage key (so even an
// unreadable save travels with it, byte for byte) plus the readable state.
// Import accepts this format and also older exports (plain v3, v2 or v1
// saves). Records are merged by id: known ids are skipped, ids with a
// different content are reported as conflicts and the current version wins.

import { merge, validate, fromLegacy, quarantinePrefix, storageKeys } from "./progress.mjs";

export const FORMAT = "skilltrail.academy.backup";
export const MAX_IMPORT_BYTES = 5_000_000;

export function exportBundle(raw, state, at = new Date().toISOString()) {
  const keys = Object.keys(raw).filter(
    (k) => storageKeys.includes(k) || k.startsWith(quarantinePrefix),
  );
  return {
    format: FORMAT,
    version: 1,
    exportedAt: at,
    raw: Object.fromEntries(keys.map((k) => [k, raw[k]])),
    state,
  };
}

const empty = () => ({ attempts: [], helpEvents: [], notes: [] });

function addAll(into, from) {
  for (const k of ["attempts", "helpEvents", "notes"]) into[k].push(...from[k]);
}

// Turns any supported object into records. Throws if unsupported.
function extract(obj) {
  if (obj?.schema === "skilltrail.academy.finance" && obj.version === 3) {
    const s = validate(obj);
    return { attempts: s.attempts, helpEvents: s.helpEvents, notes: s.notes };
  }
  if (obj?.version === 2) return fromLegacy(obj, 2);
  if (obj?.version === 1) return fromLegacy(obj, 1);
  throw Error("Unsupported content");
}

// Returns { records, sources, unreadable } or throws with a readable message.
export function parseBackup(text) {
  if (typeof text !== "string" || text.length > MAX_IMPORT_BYTES)
    throw Error("File too large or empty.");
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw Error("This file is not valid JSON.");
  }
  const records = empty(),
    sources = [],
    unreadable = [];
  if (obj?.format === FORMAT) {
    if (obj.version !== 1 || !obj.raw || typeof obj.raw !== "object")
      throw Error("Unsupported backup version.");
    for (const [k, value] of Object.entries(obj.raw)) {
      if (value === null) continue;
      try {
        addAll(records, extract(JSON.parse(value)));
        sources.push(k);
      } catch {
        unreadable.push(k);
      }
    }
    if (obj.state) {
      try {
        addAll(records, extract(obj.state));
        sources.push("state");
      } catch {
        unreadable.push("state");
      }
    }
  } else {
    try {
      addAll(records, extract(obj));
      sources.push(`save v${obj.version}`);
    } catch {
      throw Error("This file is not a Skilltrail Academy backup.");
    }
  }
  // The same record may appear in several sources of one file.
  const dedup = empty();
  const inside = merge(dedup, records);
  return { records: dedup, sources, unreadable, internalConflicts: inside.conflicts };
}

// What an import would do, computed on a copy. Nothing is changed.
export function previewImport(state, records) {
  return merge(structuredClone(state), records);
}

export function applyImport(state, records) {
  return merge(state, records);
}
