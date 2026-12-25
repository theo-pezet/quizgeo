// Backups: export everything the Academy stored, import it back without
// ever replacing what is already there.
//
// A backup file holds the raw text of every Academy storage key (so even an
// unreadable save travels with it, byte for byte) plus the readable state.
// The current save is written once: its raw text is left out when it is
// exactly the state.
// Import accepts this format and also older exports (plain v3, v2 or v1
// saves). Records are merged by id: known ids are skipped, ids with a
// different content are reported as conflicts and the current version wins.

import { key, merge, validate, fromLegacy, quarantinePrefix, sortOpen, storageKeys, prefKeys } from "./progress.mjs";

export const FORMAT = "skilltrail.academy.backup";
// Earlier versions wrote the current save twice, indented: a full browser
// storage (about 5 million characters) then gave a file of about 15 MB.
export const MAX_IMPORT_BYTES = 20_000_000;

export function exportBundle(raw, state, at = new Date().toISOString()) {
  const same = Boolean(state) && raw[key] === JSON.stringify(state);
  const keys = Object.keys(raw).filter(
    (k) => !(same && k === key) && (storageKeys.includes(k) || prefKeys.includes(k) || k.startsWith(quarantinePrefix)),
  );
  return {
    format: FORMAT,
    version: 1,
    notice: "Practice data recorded by this browser. Not a certificate and not tamper-proof.",
    exportedAt: at,
    raw: Object.fromEntries(keys.map((k) => [k, raw[k]])),
    state,
  };
}

const empty = () => ({ attempts: [], helpEvents: [], notes: [], games: [] });

function addAll(into, from) {
  for (const k of ["attempts", "helpEvents", "notes", "games"]) into[k].push(...(from[k] ?? []));
}

// Turns any supported object into records. Throws if unsupported.
function extract(obj) {
  if (obj?.schema === "skilltrail.academy.finance" && obj.version === 3) {
    const s = validate(sortOpen(obj));
    return { attempts: s.attempts, helpEvents: s.helpEvents, notes: s.notes, games: s.games ?? [] };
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
  let session = null;
  const prefs = {};
  if (obj?.format === FORMAT) {
    if (obj.version !== 1 || !obj.raw || typeof obj.raw !== "object")
      throw Error("Unsupported backup version.");
    for (const [k, value] of Object.entries(obj.raw)) {
      if (value === null) continue;
      if (prefKeys.includes(k)) {
        if (typeof value === "string" && value.length < 100) prefs[k] = value;
        continue;
      }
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
        session = sessionOf(sortOpen(obj.state));
        sources.push("state");
      } catch {
        unreadable.push("state");
      }
    }
  } else {
    try {
      addAll(records, extract(obj));
      if (obj.version === 3) session = sessionOf(sortOpen(obj));
      sources.push(`save v${obj.version}`);
    } catch {
      throw Error("This file is not a Skilltrail Academy backup.");
    }
  }
  // The same record may appear in several sources of one file.
  const dedup = empty();
  const inside = merge(dedup, records);
  return { records: dedup, sources, unreadable, internalConflicts: inside.conflicts, session, prefs };
}

// Where the learner was: case numbers and open exercises (v3 only; the
// state was validated by extract()).
function sessionOf(state) {
  return { seeds: { ...state.seeds }, exerciseSeeds: { ...(state.exerciseSeeds ?? {}) }, pending: structuredClone(state.pending), ...(state.openLater ? { openLater: structuredClone(state.openLater) } : {}) };
}

// Full restore, on top of the merge: an explicit learner choice. An open
// exercise is restored only where none is open now (the current one is
// never replaced); case numbers move forward only. Returns what was
// restored and what was kept.
export function restoreSession(state, session) {
  const report = { seeds: false, restored: [], kept: [] };
  if (!session) return report;
  for (const [m, p] of Object.entries(session.pending)) {
    if (state.pending[m]) report.kept.push(m);
    else {
      state.pending[m] = structuredClone(p);
      report.restored.push(m);
    }
  }
  // Exercises of a newer version keep waiting here too.
  for (const [m, p] of Object.entries(session.openLater ?? {})) if (!state.openLater?.[m]) (state.openLater ??= {})[m] = structuredClone(p);
  // Case numbers never go back: take the furthest of here, the backup and
  // any open exercise, so a case already seen is not served again as new.
  for (const [m, seed] of Object.entries(session.seeds)) {
    const open = state.pending[m]?.generator?.seed ?? -1;
    state.seeds[m] = Math.max(state.seeds[m] ?? 0, seed, open);
  }
  // Same rule for lesson items (Summit): per item, never back.
  const slots = new Set([...Object.keys(session.exerciseSeeds ?? {}), ...Object.keys(state.exerciseSeeds ?? {})]);
  for (const slot of slots) {
    const open = state.pending[slot]?.generator?.seed ?? 0;
    const seed = Math.max(state.exerciseSeeds?.[slot] ?? 1, session.exerciseSeeds?.[slot] ?? 1, open);
    if (seed > 1 || state.exerciseSeeds?.[slot]) (state.exerciseSeeds ??= {})[slot] = seed;
  }
  report.seeds = true;
  return report;
}

// What an import would do, computed on a copy. Nothing is changed.
export function previewImport(state, records) {
  return merge(structuredClone(state), records);
}

export function applyImport(state, records) {
  return merge(state, records);
}
