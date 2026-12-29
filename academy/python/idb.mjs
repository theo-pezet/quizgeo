// IndexedDB storage for the Python workspace (format 2), with a careful
// migration from localStorage (format 1, key "skilltrail.python.v1").
//
// The workspace keeps one validated document in memory (python/store.mjs)
// and persists it through a small Web-Storage-like shim. Here that shim is
// backed by IndexedDB: reads come from the copy loaded at start, writes go
// to IndexedDB in order, each in one transaction that also checks a
// revision number (another tab that wrote in between stops this one).
//
// Migration (STORAGE.md §Migration):
//   1. Nothing in IndexedDB yet and a valid format-1 save exists → write the
//      document AND a record of where it came from (sha256 of the old text)
//      in ONE transaction. An interruption leaves either nothing or both.
//   2. Read it back and compare: only then is the migration "verified"; a
//      marker is written in localStorage (skilltrail.python.migration).
//   3. The format-1 key is NEVER deleted by this code (no confirmation flow
//      exists yet): it stays as an archive. Running the migration again
//      changes nothing (idempotent).
//   4. If an older Academy tab later changed the format-1 save (its hash
//      differs from the recorded one), the caller merges it in (import
//      rules: never overwrite) and the recorded hash is updated.
// The Finance Lab's data are never read or written here.

export const DB_NAME = "skilltrail-python";
export const LEGACY_KEY = "skilltrail.python.v1";
export const MARKER_KEY = "skilltrail.python.migration";

// QA13.1-LIVE-003: storage evidence used when IndexedDB cannot be opened.
// The marker proves a verified migration; the WeakSet remembers a primary
// storage confirmed earlier in this page session (for example before the
// summary-to-runtime handover) even when no migration marker exists.
const confirmedPrimaryStorages = new WeakSet();
export function rememberPrimaryConfirmed(storage) {
  try {
    if (storage && (typeof storage === "object" || typeof storage === "function")) confirmedPrimaryStorages.add(storage);
  } catch {}
}
export function wasPrimaryConfirmed(storage) {
  try {
    return Boolean(storage && (typeof storage === "object" || typeof storage === "function") && confirmedPrimaryStorages.has(storage));
  } catch {
    return false;
  }
}
export function readMigrationMarker(storage) {
  try {
    const raw = storage?.getItem?.(MARKER_KEY);
    if (!raw) return null;
    const marker = JSON.parse(raw);
    return marker && marker.to === "indexeddb" ? marker : null;
  } catch {
    return null;
  }
}

const unreadableProblem = (problem) => typeof problem === "string" && /could not be read/i.test(problem);

// Classifies the localStorage fallback after openIdbStorage failed.
// - archive: IndexedDB was known/used before (marker or confirmed session) or
//   a read of an opened database failed: the old copy is recovery-only.
// - legacy: no evidence of prior IndexedDB use and a legacy document exists:
//   the real legacy profile keeps working and can still be migrated later.
// - empty: no primary evidence and no legacy document: old-browser fallback
//   can still be used to work, but completeness is unknown.
export function classifyLocalFallback({ storage, error, rememberedPrimary = false } = {}) {
  if (error?.name === "LegacyUnreadable") {
    return {
      kind: "archive",
      writable: false,
      problem: "Your earlier Python work was not moved to the new storage because it could not be read. It is kept untouched.",
      reason: String(error?.message ?? error),
    };
  }
  const marker = readMigrationMarker(storage);
  const primaryKnown = Boolean(marker || rememberedPrimary || wasPrimaryConfirmed(storage) || error?.indexedDbReadFailed);
  let raw = null;
  try {
    raw = storage?.getItem?.(LEGACY_KEY) ?? null;
  } catch {}
  if (primaryKnown) {
    return {
      kind: "archive",
      writable: false,
      problem: raw != null
        ? "IndexedDB is unavailable. The older local copy is shown for recovery only; it may be out of date and is not saved over."
        : "IndexedDB is unavailable and your Python work could not be read from its main storage. Nothing has been erased.",
      reason: String(error?.message ?? error ?? "IndexedDB is unavailable"),
    };
  }
  if (raw != null) {
    return {
      kind: "legacy",
      writable: true,
      problem: null,
      reason: String(error?.message ?? error ?? "IndexedDB is unavailable"),
    };
  }
  return {
    kind: "empty",
    writable: true,
    problem: null,
    reason: String(error?.message ?? error ?? "IndexedDB is unavailable"),
  };
}

export function fallbackNotice(kind) {
  if (kind === "archive") {
    return "IndexedDB is unavailable. An older local copy is shown for recovery only; it may be out of date, is not saved over, and a complete backup cannot be produced until IndexedDB is available again.";
  }
  if (kind === "legacy") {
    return "IndexedDB is unavailable. Your Python work is read from the older local storage; it is saved there, but it cannot be confirmed complete and a complete backup cannot be produced while IndexedDB stays unavailable.";
  }
  return "IndexedDB is unavailable. This tab is using the older local storage; Python progress read here is not confirmed complete and a complete backup cannot be produced while IndexedDB stays unavailable.";
}

export function storageHealth(backing, store) {
  const report = backing?.report ?? {};
  const mode = report.mode ?? "";
  const problem = typeof store?.problem === "function" ? store.problem() ?? null : null;
  const unreadable = unreadableProblem(problem);
  const readOnly = Boolean(store?.readOnly?.());
  if (mode === "indexeddb" || mode === "localstorage-readonly") {
    const error = backing?.error?.() ?? null;
    return {
      mode,
      fallback: false,
      primary: "indexeddb",
      primaryAvailable: true,
      completeness: unreadable ? "unreadable" : "complete",
      completeBackupPossible: !unreadable && !readOnly && !problem && !error,
      fallbackKind: null,
      fallbackWritable: false,
      fallbackWriteConfirmed: false,
      readOnly,
      unreadable,
      reason: null,
      primaryError: error?.message ?? (error ? String(error) : null),
    };
  }
  const kind = report.fallbackKind ?? "archive";
  const rawReason = report.reason ? String(report.reason) : "";
  const reason = report.primaryReason
    ? String(report.primaryReason)
    : rawReason
      ? "IndexedDB is unavailable (" + rawReason + ")"
      : "IndexedDB is unavailable";
  return {
    mode: mode || "localstorage",
    fallback: true,
    primary: "unavailable",
    primaryAvailable: false,
    completeness: unreadable ? "unreadable" : "unknown",
    completeBackupPossible: false,
    fallbackKind: kind,
    fallbackWritable: Boolean(report.fallbackWritable) && !readOnly && !unreadable,
    fallbackWriteConfirmed: Boolean(report.fallbackWritable) && !readOnly && !unreadable,
    readOnly,
    unreadable,
    reason,
    primaryError: reason,
  };
}

const req = (r) => new Promise((ok, ko) => ((r.onsuccess = () => ok(r.result)), (r.onerror = () => ko(r.error))));
const done = (tx) => new Promise((ok, ko) => ((tx.oncomplete = () => ok()), (tx.onabort = tx.onerror = () => ko(tx.error ?? Error("transaction aborted")))));

export async function sha256(text) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

function openDb(idb) {
  return new Promise((ok, ko) => {
    const r = idb.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
    r.onblocked = () => ko(Error("blocked by another tab"));
  });
}

// validate(text) must throw on an invalid format-1/2 document.
// migrate: false (a tab without the write lock) never writes anything: with
// nothing in IndexedDB yet it reads the format-1 save as it is.
export async function openIdbStorage({ indexedDB: idb = globalThis.indexedDB, legacy = globalThis.localStorage, validate, migrate = true, now = () => new Date().toISOString() } = {}) {
  if (!idb) throw Error("IndexedDB is not available");
  let db;
  try {
    db = await openDb(idb);
  } catch (e) {
    if (e && typeof e === "object") e.indexedDbOpenFailed = true;
    throw e;
  }
  const get = async (key) => {
    const tx = db.transaction("kv", "readonly");
    return req(tx.objectStore("kv").get(key));
  };
  let state;
  let meta;
  try {
    state = await get("state"); // { text, rev }
    meta = (await get("meta")) ?? null;
  } catch (e) {
    try {
      db.close();
    } catch {}
    if (e && typeof e === "object") e.indexedDbReadFailed = true;
    throw e;
  }
  const report = { mode: "indexeddb", migrated: false, verified: !!meta?.verified, legacyChanged: false, legacyText: null };
  let legacyText = null;
  try {
    legacyText = legacy?.getItem(LEGACY_KEY) ?? null;
  } catch {}
  if (!state && legacyText != null && !migrate) {
    db.close();
    return { storage: { getItem: (k) => (k === LEGACY_KEY ? legacyText : null), setItem() { throw Error("read-only tab"); } }, report: { ...report, mode: "localstorage-readonly" }, flush: async () => {}, onError() {}, error: () => null, acceptLegacy: async () => {}, close() {}, meta: () => null };
  }
  if (!state && legacyText != null) {
    try {
      validate(legacyText); // an unreadable legacy save is not migrated (and stays untouched)
    } catch (e) {
      db.close();
      throw Object.assign(Error("The saved format-1 work could not be read: " + (e?.message ?? e)), { name: "LegacyUnreadable" });
    }
    const hash = await sha256(legacyText);
    const tx = db.transaction("kv", "readwrite");
    tx.objectStore("kv").put({ text: legacyText, rev: 1 }, "state");
    tx.objectStore("kv").put({ migratedFrom: { key: LEGACY_KEY, sha256: hash, at: now(), chars: legacyText.length }, verified: false }, "meta");
    await done(tx);
    report.migrated = true;
    state = await get("state");
    meta = await get("meta");
  }
  if (meta?.migratedFrom && !meta.verified && state && migrate) {
    // Verify: the stored document is exactly the old text, or (if the
    // workspace has written since) a valid document — never empty.
    const ok = state.text === legacyText ? true : (validate(state.text), true);
    if (ok) {
      meta = { ...meta, verified: true, verifiedAt: now() };
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(meta, "meta");
      await done(tx);
      try {
        legacy?.setItem(MARKER_KEY, JSON.stringify({ to: "indexeddb", db: DB_NAME, at: meta.verifiedAt, sha256: meta.migratedFrom.sha256, legacyKeptAt: LEGACY_KEY }));
      } catch {}
    }
  }
  report.verified = !!meta?.verified;
  if (meta?.migratedFrom && legacyText != null && (await sha256(legacyText)) !== meta.migratedFrom.sha256) {
    report.legacyChanged = true; // an older tab wrote format 1 after the migration
    report.legacyText = legacyText;
  }
  let cache = state?.text ?? null;
  let rev = state?.rev ?? 0;
  let queue = Promise.resolve();
  let writing = 0; // writes the database has not confirmed yet
  let error = null;
  const listeners = new Set();
  const storage = {
    getItem: (key) => (key === LEGACY_KEY ? cache : null),
    setItem(key, text) {
      if (key !== LEGACY_KEY) throw Error("unexpected key");
      if (error) throw error;
      cache = text;
      const expected = rev;
      writing++;
      queue = queue.then(async () => {
        try {
          if (error) return;
          const tx = db.transaction("kv", "readwrite");
          const store = tx.objectStore("kv");
          const current = await req(store.get("state"));
          if ((current?.rev ?? 0) !== expected) {
            tx.abort();
            throw Object.assign(Error("Your Python work changed in another tab. Saving is paused here; reload the page."), { name: "ConflictError" });
          }
          store.put({ text, rev: expected + 1 }, "state");
          await done(tx);
          rev = expected + 1;
        } catch (e) {
          error = e.name === "QuotaExceededError" ? Object.assign(Error("This browser has no room left to save your Python work. Export it, then free some space."), { name: e.name }) : e.name === "ConflictError" ? e : Object.assign(Error("Saving failed: " + (e.message || e.name)), { name: e.name });
          listeners.forEach((f) => f(error));
        } finally {
          writing--;
        }
      });
      rev = expected + 1; // the next write expects the one queued just now
    },
  };
  // After a successful merge of the legacy text: record its hash.
  async function acceptLegacy(text) {
    meta = { ...(meta ?? {}), migratedFrom: { ...(meta?.migratedFrom ?? { key: LEGACY_KEY }), sha256: await sha256(text), mergedAt: now() } };
    const tx = db.transaction("kv", "readwrite");
    tx.objectStore("kv").put(meta, "meta");
    await done(tx);
  }
  return { storage, report, flush: () => queue, writing: () => writing > 0, onError: (f) => listeners.add(f), error: () => error, acceptLegacy, close: () => db.close(), meta: () => meta };
}
