// QA13-LIVE-006: explicit, non-destructive choices for an older Python copy
// that is not reconciled with IndexedDB. Add merges with the existing backup
// rules and confirms the IndexedDB write before resolving; Keep aside leaves
// the local copy untouched and downloadable; Continue is only for a browser
// that has never used IndexedDB for Python.
import {
  FALLBACK_KEY,
  FALLBACK_MARKER_VERSION,
  LEGACY_KEY,
  fallbackMarkerProof,
  markFallbackConflict,
  readFallbackMarker,
  sha256Sync,
  writeFallbackMarker,
} from "./idb.mjs";
import { BACKUP_FORMAT, mergeBackup, validate } from "./store.mjs";

export function readLocalCopy(storage) {
  try {
    return storage?.getItem?.(LEGACY_KEY) ?? null;
  } catch {
    return null;
  }
}

export function parseLocalCopy(text) {
  if (typeof text !== "string" || !text) return { readable: false, error: "The older Python copy is empty." };
  try {
    const parsed = JSON.parse(text);
    return { readable: true, data: validate(structuredClone(parsed)) };
  } catch (e) {
    return { readable: false, error: String(e?.message ?? e ?? "The older Python copy cannot be read.") };
  }
}

export function diffCopy(savedData, localData) {
  const savedExercises = savedData?.exercises && typeof savedData.exercises === "object" ? savedData.exercises : {};
  const localExercises = localData?.exercises && typeof localData.exercises === "object" ? localData.exercises : {};
  let exercises = 0;
  let revisions = 0;
  for (const [id, entry] of Object.entries(localExercises)) {
    const saved = savedExercises[id];
    if (!saved) {
      exercises += 1;
      revisions += Array.isArray(entry?.revisions) ? entry.revisions.length : 0;
      continue;
    }
    const known = new Set((saved.revisions ?? []).map((r) => r?.id));
    const extra = (entry?.revisions ?? []).filter((r) => !known.has(r?.id)).length;
    if (extra) {
      exercises += 1;
      revisions += extra;
    }
  }
  const savedAttempts = new Set((savedData?.attempts ?? []).map((a) => a?.id));
  const attempts = (localData?.attempts ?? []).filter((a) => !savedAttempts.has(a?.id)).length;
  const savedHelp = new Set((savedData?.help ?? []).map((h) => h?.id));
  const help = (localData?.help ?? []).filter((h) => !savedHelp.has(h?.id)).length;
  const savedProjects = savedData?.projects && typeof savedData.projects === "object" ? savedData.projects : {};
  const localProjects = localData?.projects && typeof localData.projects === "object" ? localData.projects : {};
  let projects = 0;
  for (const [id, project] of Object.entries(localProjects)) {
    if (!savedProjects[id] || JSON.stringify(savedProjects[id]) !== JSON.stringify(project)) projects += 1;
  }
  return { exercises, attempts, projects, help, revisions };
}

export function describeCopy(counts) {
  const parts = [];
  if (counts?.exercises) parts.push(`${counts.exercises} exercise${counts.exercises === 1 ? "" : "s"}`);
  if (counts?.attempts) parts.push(`${counts.attempts} attempt${counts.attempts === 1 ? "" : "s"}`);
  if (counts?.projects) parts.push(`${counts.projects} project${counts.projects === 1 ? "" : "s"}`);
  if (counts?.help) parts.push(`${counts.help} help record${counts.help === 1 ? "" : "s"}`);
  if (!parts.length) return "It has no new exercises, attempts or projects compared with your saved work.";
  return "It has work not in your saved copy: " + parts.join(", ") + ".";
}

function localShape(raw) {
  if (raw == null) return { exists: false, readable: false, counts: null, summary: "" };
  const parsed = parseLocalCopy(raw);
  if (!parsed.readable) return { exists: true, readable: false, counts: null, summary: "" };
  return { exists: true, readable: true, data: parsed.data, summary: "" };
}

export function copyStatus({ report, legacy, savedData, writable = true, storeReadOnly = false } = {}) {
  const raw = readLocalCopy(legacy);
  const marker = readFallbackMarker(legacy);
  const proof = marker ? fallbackMarkerProof(marker, raw) : null;
  const mode = report?.mode ?? "";
  const legacyUnreadable = report?.fallbackErrorName === "LegacyUnreadable";
  const offline = mode === "localstorage" || mode === "localstorage-readonly";
  const unresolved = Boolean(report?.unresolvedLegacy || report?.fallbackWork || report?.legacyChanged || legacyUnreadable);
  const shape = localShape(raw);
  if (shape.readable) {
    shape.counts = diffCopy(savedData, shape.data);
    shape.summary = describeCopy(shape.counts);
  }

  if (marker && proof?.status === "aside" && !unresolved) {
    return {
      kind: "aside",
      title: "Kept-aside Python copy",
      message: raw == null
        ? "A kept-aside Python copy is recorded, but its text is no longer on this device."
        : "An older Python copy is kept aside and is not part of your saved work. It is unchanged and remains downloadable.",
      readable: shape.readable,
      counts: shape.counts,
      canDownload: raw != null,
      downloadLabel: "Download kept-aside copy",
      canAdd: false,
      canKeep: false,
      canContinue: false,
      readOnly: false,
    };
  }

  if (offline && !legacyUnreadable) {
    if (report?.idbUsed && report.fallbackWritable && writable && !storeReadOnly) {
      return {
        kind: "offline-saving",
        title: "Python is saved in this browser's older storage for now",
        message: "IndexedDB is unavailable right now. You can keep working: new Python work is saved in the older storage of this browser, and is added to your saved work when IndexedDB returns. A complete backup is not possible until then.",
        readable: shape.readable,
        counts: shape.counts,
        canDownload: raw != null,
        downloadLabel: "Download this copy",
        canAdd: false,
        canKeep: false,
        canContinue: false,
        readOnly: false,
      };
    }
    if (report?.idbUsed) {
      return {
        kind: "offline-blocked",
        title: "Python is read-only while IndexedDB is unavailable",
        message: raw != null
          ? "IndexedDB has already been used for Python in this browser and is unavailable right now. Your older Python copy is kept unchanged and read-only. Try again later; nothing was overwritten."
          : "IndexedDB has already been used for Python in this browser and is unavailable right now. Python is read-only until it returns; nothing was erased.",
        readable: shape.readable,
        counts: shape.counts,
        canDownload: raw != null && Boolean(writable),
        downloadLabel: "Download this copy",
        canAdd: false,
        canKeep: false,
        canContinue: false,
        readOnly: !writable,
      };
    }
    if (raw != null && shape.readable) {
      if (!writable) {
        return {
          kind: "offline-readonly",
          title: "Python copy is read-only in this tab",
          message: "This tab is read-only because another tab is active. Open Backup in the active tab to download or continue with this older Python copy.",
          readable: true,
          counts: shape.counts,
          canDownload: false,
          canAdd: false,
          canKeep: false,
          canContinue: false,
          readOnly: true,
        };
      }
      return {
        kind: "offline-continue",
        title: "Continue with this older Python copy",
        message: "IndexedDB is unavailable, and it has not been used for Python in this browser yet. You can download this copy, or continue with it and keep working here; the copy stays editable and will be reconciled when IndexedDB becomes available.",
        readable: true,
        counts: shape.counts,
        canDownload: true,
        downloadLabel: "Download this copy",
        canAdd: false,
        canKeep: false,
        canContinue: true,
        readOnly: false,
      };
    }
    if (raw != null) {
      return {
        kind: "offline-unreadable",
        title: "This older Python copy cannot be read",
        message: "The older Python copy cannot be read, so it is kept unchanged and nothing new can be saved over it. You can download it as it is.",
        readable: false,
        counts: null,
        canDownload: Boolean(writable),
        downloadLabel: "Download this copy",
        canAdd: false,
        canKeep: false,
        canContinue: false,
        readOnly: !writable,
      };
    }
    return null;
  }

  if (!unresolved) return null;

  const readOnlyTab = !writable || (!legacyUnreadable && storeReadOnly);
  if (readOnlyTab) {
    return {
      kind: "unresolved-readonly",
      title: "Older Python copy not reconciled",
      message: "This tab is read-only because another tab is active. Open Backup in the active tab to choose what to do with this older Python copy. Nothing has been changed." + (shape.readable && shape.summary ? " " + shape.summary : ""),
      readable: shape.readable,
      counts: shape.counts,
      canDownload: false,
      canAdd: false,
      canKeep: false,
      canContinue: false,
      readOnly: true,
    };
  }

  if (raw == null) {
    return {
      kind: "unresolved-missing",
      title: "Older Python copy not found",
      message: "An older Python copy was recorded, but its text is no longer on this device, so it cannot be added. Your saved Python work is unchanged. \"Continue without it\" makes complete backups possible again.",
      readable: false,
      counts: null,
      canDownload: false,
      canAdd: false,
      canKeep: true,
      keepLabel: "Continue without it",
      canContinue: false,
      readOnly: false,
    };
  }

  if (shape.readable) {
    return {
      kind: "unresolved",
      title: "Older Python copy not added yet",
      message: "An older Python copy has not been reconciled with your saved work. " + shape.summary + ' "Add this work" merges it without overwriting anything. "Keep it aside" leaves the copy unchanged and downloadable.',
      readable: true,
      counts: shape.counts,
      canDownload: true,
      downloadLabel: "Download this copy",
      canAdd: true,
      canKeep: true,
      canContinue: false,
      readOnly: false,
    };
  }
  return {
    kind: "unresolved-unreadable",
    title: "Older Python copy cannot be read",
    message: "The older Python copy cannot be read. Nothing in it will be added to your saved work. You can download it as it is or keep it aside; keeping it aside leaves the copy unchanged and downloadable and makes complete backups possible again.",
    readable: false,
    counts: null,
    canDownload: true,
    downloadLabel: "Download this copy",
    canAdd: false,
    canKeep: true,
    canContinue: false,
    readOnly: false,
  };
}

function blockingConflicts(store, conflicts) {
  return (Array.isArray(conflicts) ? conflicts : []).filter((c) => {
    if (c?.kind === "head") {
      if (typeof c.exerciseId === "string" && typeof c.other === "string") {
        return !store.revisions(c.exerciseId).some((r) => r.id === c.other);
      }
      return false;
    }
    return true;
  });
}

function clearResolvedReport(report, state, aside = false) {
  report.unresolvedLegacy = false;
  report.fallbackWork = false;
  report.legacyChanged = false;
  report.legacyText = null;
  report.legacyReason = null;
  report.fallbackConflict = null;
  report.fallbackText = null;
  report.fallbackExpectedHash = null;
  report.fallbackActualHash = null;
  report.fallbackMarker = { version: FALLBACK_MARKER_VERSION, state };
  report.fallbackAside = aside;
  report.fallbackReconciled = state === "reconciled";
}

export async function addLocalCopyAction({ store, backing, legacy, report, writable = true, now = () => new Date().toISOString() } = {}) {
  if (!writable) throw Error("This tab is read-only because another tab is active. Add this work from the active tab.");
  if (report?.mode !== "indexeddb") throw Error("IndexedDB is unavailable right now, so this copy cannot be added yet. Download it or keep it aside, then try again later.");
  if (!report?.unresolvedLegacy && !report?.fallbackWork && !report?.legacyChanged) throw Error("There is no unresolved older Python copy to add.");
  if (store.readOnly()) throw Error("Python saving is read-only in this tab, so the copy was not added.");
  if (backing?.error?.()) throw Error(backing.error()?.message ?? String(backing.error()));
  const text = readLocalCopy(legacy);
  if (text == null) throw Error("The older Python copy is no longer on this device, so there is nothing to add.");
  const parsed = parseLocalCopy(text);
  if (!parsed.readable) throw Error("The older Python copy cannot be read, so it cannot be added. You can download it or keep it aside.");
  const snapshotHash = sha256Sync(text);
  await backing?.flush?.();
  if (backing?.error?.()) throw Error(backing.error()?.message ?? String(backing.error()));
  const before = structuredClone(store.data);
  let merged;
  try {
    merged = mergeBackup(store, JSON.stringify({ format: BACKUP_FORMAT, version: 2, data: parsed.data }));
  } catch (e) {
    try {
      store.restore?.(before);
    } catch {}
    throw Error("This older Python copy could not be added: " + (e?.message ?? e) + " Nothing was marked resolved and both copies are kept.");
  }
  const blocking = blockingConflicts(store, merged?.conflicts);
  try {
    await backing?.flush?.();
    if (backing?.error?.()) throw Error(backing.error()?.message ?? String(backing.error()));
  } catch (e) {
    try {
      store.restore?.(before);
    } catch {}
    markFallbackConflict(legacy, { expectedHash: snapshotHash, foundHash: sha256Sync(text), reason: "add-write-failed", now });
    report.unresolvedLegacy = true;
    report.legacyReason = "The older Python copy could not be confirmed in saved work (" + (e?.message ?? e) + "). Both copies are kept and it is not resolved.";
    throw Error("Saved Python work could not be confirmed (" + (e?.message ?? e) + "). Nothing was marked resolved; both copies are kept.");
  }
  if (blocking.length) {
    markFallbackConflict(legacy, { expectedHash: snapshotHash, foundHash: sha256Sync(text), reason: "merge-conflict", now });
    report.unresolvedLegacy = true;
    report.legacyReason = "Some of the older Python copy conflicts with saved work (same record id with different content). The copy is unchanged and not marked resolved.";
    throw Error("Some of this older Python copy conflicts with your saved Python work (same record id with different content). Compatible work was kept; the copy is unchanged and not marked resolved.");
  }
  const currentText = readLocalCopy(legacy);
  if (currentText !== text) {
    const currentHash = currentText != null ? sha256Sync(currentText) : null;
    markFallbackConflict(legacy, { expectedHash: snapshotHash, foundHash: currentHash, reason: "changed-during-add", now });
    report.unresolvedLegacy = true;
    report.legacyReason = "The older Python copy changed while it was being added. Both copies are kept; review the new copy.";
    throw Error("The older Python copy changed while it was being added. The verified snapshot was saved, but the newer copy is unchanged and is asked about again; nothing was marked resolved.");
  }
  const previous = readFallbackMarker(legacy);
  const at = now();
  const okMarker = writeFallbackMarker(legacy, {
    version: FALLBACK_MARKER_VERSION,
    state: "reconciled",
    textHash: snapshotHash,
    since: previous?.since ?? at,
    writes: previous?.writes ?? 1,
    updatedAt: at,
    reconciledAt: at,
    conflicts: Array.isArray(merged?.conflicts) ? merged.conflicts.length : 0,
    source: "backup-add",
  });
  if (!okMarker) {
    report.unresolvedLegacy = true;
    report.legacyReason = "The older Python copy was added, but the reconciliation marker could not be saved. Complete backups remain unavailable until it is confirmed.";
    throw Error("The older Python copy was added, but the reconciliation marker could not be saved. The copy is kept and complete backups remain unavailable until it is confirmed.");
  }
  const afterText = readLocalCopy(legacy);
  const proof = fallbackMarkerProof(readFallbackMarker(legacy), afterText);
  if (afterText !== text || proof?.status !== "reconciled" || proof.expectedHash !== snapshotHash) {
    const afterHash = afterText != null ? sha256Sync(afterText) : null;
    markFallbackConflict(legacy, { expectedHash: snapshotHash, foundHash: afterHash, reason: "changed-during-add", now });
    report.unresolvedLegacy = true;
    report.legacyReason = "The older Python copy changed while the addition was finishing. Both copies are kept and the newer copy is asked about again.";
    throw Error("The older Python copy changed while the addition was finishing. Both copies are kept; the newer copy is asked about again and nothing was marked resolved.");
  }
  clearResolvedReport(report, "reconciled", false);
  return {
    ok: true,
    conflicts: Array.isArray(merged?.conflicts) ? merged.conflicts : [],
    message: "The older Python copy was added to your saved work without overwriting anything. Complete backups are available again.",
  };
}

export async function keepLocalCopyAsideAction({ backing, legacy, report, writable = true, now = () => new Date().toISOString() } = {}) {
  if (!writable) throw Error("This tab is read-only because another tab is active. Keep this copy aside from the active tab.");
  const legacyUnreadable = report?.fallbackErrorName === "LegacyUnreadable";
  if (report?.mode !== "indexeddb" && !legacyUnreadable) {
    throw Error("IndexedDB is unavailable right now. Keep this copy unchanged and try again later.");
  }
  if (report?.mode === "indexeddb") {
    await backing?.flush?.();
    if (backing?.error?.()) throw Error(backing.error()?.message ?? String(backing.error()));
  }
  const text = readLocalCopy(legacy);
  if (text == null) {
    // Nothing is left to protect but the marker. A copy that comes back without it is asked about again.
    legacy.removeItem(FALLBACK_KEY);
    if (readFallbackMarker(legacy)) throw Error("The record of the missing copy could not be cleared. Nothing was changed.");
    clearResolvedReport(report, null);
    report.fallbackMarker = null;
    return {
      ok: true,
      needsReload: false,
      message: "The older Python copy is no longer on this device, so nothing was kept aside. Your saved work is unchanged. Complete backups are available again.",
    };
  }
  const hash = sha256Sync(text);
  const previous = readFallbackMarker(legacy);
  const at = now();
  const marker = {
    version: FALLBACK_MARKER_VERSION,
    state: "aside",
    textHash: hash,
    since: previous?.since ?? at,
    writes: previous?.writes ?? 1,
    updatedAt: at,
    reason: "kept-aside",
    source: "backup-aside",
  };
  if (!writeFallbackMarker(legacy, marker)) {
    report.unresolvedLegacy = true;
    report.legacyReason = "The kept-aside status could not be saved. The copy is unchanged and complete backups remain unavailable until it is recorded.";
    throw Error("The kept-aside status could not be saved. The copy is unchanged and complete backups remain unavailable until it is recorded.");
  }
  const afterText = readLocalCopy(legacy);
  if (afterText !== text) {
    const afterHash = afterText != null ? sha256Sync(afterText) : null;
    markFallbackConflict(legacy, { expectedHash: hash, foundHash: afterHash, reason: "changed-during-aside", now });
    report.unresolvedLegacy = true;
    report.legacyReason = "The older Python copy changed while it was being kept aside. Both copies are kept; review the new copy.";
    throw Error("The older Python copy changed while it was being kept aside. Both copies are kept; the new copy is asked about again and nothing was marked resolved.");
  }
  clearResolvedReport(report, "aside", true);
  return {
    ok: true,
    needsReload: report?.mode !== "indexeddb",
    message: "The older Python copy was kept aside. It is unchanged, not merged, and still downloadable. Complete backups are available again.",
  };
}

export function continueWithLocalCopyAction({ legacy, report, writable = true, now = () => new Date().toISOString() } = {}) {
  if (!writable) throw Error("This tab is read-only because another tab is active. Continue from the active tab.");
  const offline = report?.mode === "localstorage" || report?.mode === "localstorage-readonly";
  if (!offline || report?.fallbackErrorName === "LegacyUnreadable") throw Error("IndexedDB is available or this copy is part of a different storage state; Continue is not needed.");
  if (report?.idbUsed) throw Error("IndexedDB has already been used for Python in this browser. This copy stays read-only; try again later.");
  const text = readLocalCopy(legacy);
  if (text == null) throw Error("There is no older Python copy to continue with.");
  const parsed = parseLocalCopy(text);
  if (!parsed.readable) throw Error("The older Python copy cannot be read, so it cannot be made editable. You can download it as it is.");
  const hash = sha256Sync(text);
  const previous = readFallbackMarker(legacy);
  const at = now();
  const marker = {
    version: FALLBACK_MARKER_VERSION,
    state: "pending",
    textHash: hash,
    previousHash: null,
    since: previous?.since ?? at,
    writes: (Number(previous?.writes) || 0) + 1,
    updatedAt: at,
    source: "continue",
  };
  if (!writeFallbackMarker(legacy, marker)) throw Error("The copy could not be marked editable. Nothing was changed.");
  const afterText = readLocalCopy(legacy);
  if (afterText !== text) {
    const afterHash = afterText != null ? sha256Sync(afterText) : null;
    markFallbackConflict(legacy, { expectedHash: hash, foundHash: afterHash, reason: "changed-during-continue", now });
    report.unresolvedLegacy = true;
    report.legacyReason = "The older Python copy changed while it was being made editable. Both copies are kept; review the new copy.";
    throw Error("The older Python copy changed while it was being made editable. Both copies are kept; the new copy is asked about again.");
  }
  return {
    ok: true,
    needsReload: true,
    marker,
    message: "This older Python copy is editable again. New work is saved in local storage until IndexedDB returns.",
  };
}
