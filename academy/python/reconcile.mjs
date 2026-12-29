// QA13.1-LIVE-004: reconciliation of fallback work written while IndexedDB was
// unavailable. It uses the existing validation/merge rules (never overwrite,
// current saved head stays first, incoming revisions stay in history) and only
// confirms successful reconciliation after the IndexedDB queue reported success.
import { sha256, writeFallbackMarker } from "./idb.mjs";
import { BACKUP_FORMAT, mergeBackup } from "./store.mjs";

export async function reconcileOnOpen({ store, backing, report, legacy, writable, now = () => new Date().toISOString() }) {
  const fallback = Boolean(report?.fallbackWork);
  const incomingText = fallback ? report.fallbackText : report?.legacyChanged ? report.legacyText : null;
  if (!incomingText) {
    if (report?.unresolvedLegacy) return { handled: false, ok: false, unresolved: true, notice: report.legacyReason || "An older local Python copy is not reconciled; both copies are kept." };
    return { handled: false, ok: true };
  }
  if (!writable) {
    return {
      handled: false,
      ok: false,
      pending: true,
      unresolved: true,
      notice: fallback
        ? "Work saved during a storage outage is waiting to be reconciled by the active writable tab; it is not merged here and a complete backup remains unavailable meanwhile."
        : "An older local Python copy differs from saved work and is waiting to be reconciled by the active writable tab; nothing was changed here.",
    };
  }
  const before = structuredClone(store.data);
  let merged;
  try {
    const parsed = JSON.parse(incomingText);
    merged = mergeBackup(store, JSON.stringify({ format: BACKUP_FORMAT, version: 2, data: parsed }));
  } catch (e) {
    try {
      store.restore?.(before);
    } catch {}
    return {
      handled: true,
      ok: false,
      unresolved: true,
      notice: fallback
        ? "Work saved during the storage outage could not be reconciled (" + (e?.message ?? e) + "). It is kept unchanged in older local storage and saved work is unchanged."
        : "Work saved by an older version of this page could not be added (" + (e?.message ?? e) + "). It is kept as it was.",
    };
  }
  try {
    await backing.flush?.();
    if (backing.error?.()) throw Error(backing.error()?.message ?? String(backing.error()));
  } catch (e) {
    try {
      store.restore?.(before);
    } catch {}
    return {
      handled: true,
      ok: false,
      unresolved: true,
      notice: fallback
        ? "Work saved during the storage outage could not be confirmed in saved work (" + (e?.message ?? e) + "). Saved work is unchanged and the local copy is kept for retry."
        : "Work saved by an older version of this page could not be confirmed (" + (e?.message ?? e) + "). The local copy is kept for retry.",
    };
  }
  const conflicts = Array.isArray(merged?.conflicts) ? merged.conflicts : [];
  const blocking = conflicts.filter((c) => {
    if (c?.kind === "head") {
      if (typeof c.exerciseId === "string" && typeof c.other === "string") return !store.revisions(c.exerciseId).some((r) => r.id === c.other);
      // A project file head conflict keeps both revisions in the file history.
      return false;
    }
    return true;
  });
  if (fallback) {
    const textHash = await sha256(incomingText);
    if (blocking.length) {
      writeFallbackMarker(legacy, { state: "conflict", updatedAt: now(), textHash, conflicts: blocking.length });
      return {
        handled: true,
        ok: false,
        unresolved: true,
        conflicts,
        notice: "Some work saved during the storage outage conflicted with your saved Python work and was not merged. Both copies are kept; the older local copy is unchanged. A complete backup remains unavailable until this is resolved.",
      };
    }
    writeFallbackMarker(legacy, { state: "reconciled", updatedAt: now(), reconciledAt: now(), textHash, conflicts: conflicts.length });
    return {
      handled: true,
      ok: true,
      conflicts,
      notice: "Work saved during the storage outage was reconciled with your saved Python work." + (conflicts.length ? ` ${conflicts.length} concurrent change(s) conflicted; both versions are kept in the history and your saved version stayed first.` : ""),
    };
  }
  if (blocking.length) {
    return {
      handled: true,
      ok: false,
      unresolved: true,
      conflicts,
      notice: "Some work saved by an older version of this page conflicts with your Python work and was not merged. Both copies are kept; a complete backup remains unavailable until this is resolved.",
    };
  }
  try {
    await backing.acceptLegacy?.(incomingText);
    if (backing.error?.()) throw Error(backing.error()?.message ?? String(backing.error()));
  } catch (e) {
    return {
      handled: true,
      ok: false,
      unresolved: true,
      conflicts,
      notice: "Work saved by an older version of this page was added, but its merge record could not be confirmed (" + (e?.message ?? e) + "). It will be retried on the next load.",
    };
  }
  return {
    handled: true,
    ok: blocking.length === 0,
    unresolved: blocking.length > 0,
    conflicts,
    notice: "Work saved by an older version of this page was added to your Python work." + (conflicts.length ? ` ${conflicts.length} item(s) differed: the version already here was kept.` : ""),
  };
}
