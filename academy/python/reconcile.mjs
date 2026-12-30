// QA13.1-LIVE-004 / QA13-LIVE-005: reconciliation of fallback work written
// while IndexedDB was unavailable. It uses the existing validation/merge rules
// (never overwrite, current saved head stays first, incoming revisions stay in
// history), verifies the recorded content fingerprint before and during
// reconciliation, and only confirms success after the IndexedDB queue reported
// success. Any divergence or missing provenance is kept unresolved.
import { LEGACY_KEY, fallbackMarkerProof, markFallbackConflict, readFallbackMarker, sha256Sync, writeFallbackMarker, FALLBACK_MARKER_VERSION } from "./idb.mjs";
import { BACKUP_FORMAT, mergeBackup } from "./store.mjs";

const readLocal = (legacy) => {
  try {
    return legacy?.getItem?.(LEGACY_KEY) ?? null;
  } catch {
    return null;
  }
};

const hashOrNull = (text) => {
  if (text == null) return null;
  try {
    return sha256Sync(text);
  } catch {
    return null;
  }
};

const hasVerifiedPendingMarker = (marker, text, expectedHash) =>
  Boolean(
    marker &&
      marker.version === FALLBACK_MARKER_VERSION &&
      marker.state === "pending" &&
      typeof marker.textHash === "string" &&
      typeof expectedHash === "string" &&
      marker.textHash === expectedHash &&
      text != null &&
      hashOrNull(text) === expectedHash,
  );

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
  const fallbackExpectedHash = fallback ? (typeof report?.fallbackExpectedHash === "string" ? report.fallbackExpectedHash : null) : null;
  if (fallback) {
    const currentText = readLocal(legacy);
    const currentHash = hashOrNull(currentText);
    const currentMarker = readFallbackMarker(legacy);
    const verified = hasVerifiedPendingMarker(currentMarker, currentText, fallbackExpectedHash) && currentText === incomingText;
    if (!verified) {
      if (!(currentMarker && currentMarker.state === "conflict")) {
        markFallbackConflict(legacy, {
          previous: currentMarker,
          expectedHash: fallbackExpectedHash ?? currentMarker?.textHash ?? null,
          foundHash: currentHash,
          reason: currentText !== incomingText || (currentMarker?.textHash && currentHash !== currentMarker.textHash)
            ? "changed-before-reconcile"
            : "marker-changed-before-reconcile",
          now,
        });
      }
      return {
        handled: true,
        ok: false,
        unresolved: true,
        notice: "The local Python copy no longer matches the fingerprint recorded for the fallback work, or its marker changed before reconciliation. Both copies are kept; nothing uncertain was merged and a complete backup remains unavailable.",
      };
    }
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
    if (fallback) {
      markFallbackConflict(legacy, { expectedHash: fallbackExpectedHash, foundHash: hashOrNull(incomingText), reason: "invalid-fallback-document", now });
    }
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
    const afterText = readLocal(legacy);
    const afterHash = hashOrNull(afterText);
    const afterMarker = readFallbackMarker(legacy);
    if (!hasVerifiedPendingMarker(afterMarker, afterText, fallbackExpectedHash) || afterText !== incomingText || afterHash !== fallbackExpectedHash) {
      markFallbackConflict(legacy, {
        previous: afterMarker,
        expectedHash: fallbackExpectedHash,
        foundHash: afterHash,
        reason: "changed-during-reconcile",
        now,
      });
      return {
        handled: true,
        ok: false,
        unresolved: true,
        conflicts,
        notice: "The local Python copy or its fallback marker changed while reconciliation was running. The verified snapshot was saved, but the newer local copy is kept unchanged and not merged; a complete backup remains unavailable until this is resolved.",
      };
    }
    if (blocking.length) {
      writeFallbackMarker(legacy, {
        version: FALLBACK_MARKER_VERSION,
        state: "conflict",
        textHash: afterHash,
        expectedHash: fallbackExpectedHash,
        foundHash: afterHash,
        reason: "merge-conflict",
        conflicts: blocking.length,
        updatedAt: now(),
        ...(afterMarker.since ? { since: afterMarker.since } : {}),
        ...(afterMarker.writes ? { writes: afterMarker.writes } : {}),
      });
      return {
        handled: true,
        ok: false,
        unresolved: true,
        conflicts,
        notice: "Some work saved during the storage outage conflicted with your saved Python work and was not merged. Both copies are kept; the older local copy is unchanged. A complete backup remains unavailable until this is resolved.",
      };
    }
    const marked = writeFallbackMarker(legacy, {
      version: FALLBACK_MARKER_VERSION,
      state: "reconciled",
      textHash: afterHash,
      since: afterMarker.since,
      writes: afterMarker.writes,
      updatedAt: now(),
      reconciledAt: now(),
      conflicts: conflicts.length,
    });
    if (!marked) {
      return {
        handled: true,
        ok: false,
        unresolved: true,
        conflicts,
        notice: "Work was reconciled into saved work, but the reconciliation marker could not be confirmed. The local copy is kept and a complete backup remains unavailable until the marker can be updated.",
      };
    }
    const confirmedText = readLocal(legacy);
    const confirmedMarker = readFallbackMarker(legacy);
    const confirmedProof = confirmedMarker ? fallbackMarkerProof(confirmedMarker, confirmedText) : null;
    if (
      !confirmedProof ||
      confirmedProof.status !== "reconciled" ||
      confirmedProof.actualHash !== fallbackExpectedHash ||
      confirmedText !== incomingText
    ) {
      const confirmedHash = hashOrNull(confirmedText);
      markFallbackConflict(legacy, {
        previous: confirmedMarker,
        expectedHash: fallbackExpectedHash,
        foundHash: confirmedHash,
        reason: "changed-during-reconcile",
        now,
      });
      return {
        handled: true,
        ok: false,
        unresolved: true,
        conflicts,
        notice: "The local Python copy or its fallback marker changed while reconciliation was finishing. The verified snapshot was saved, but the newer local copy is kept unchanged and not merged; a complete backup remains unavailable until this is resolved.",
      };
    }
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
