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
export const FALLBACK_KEY = "skilltrail.python.fallback";
export const PRIMARY_KEY = "skilltrail.python.primary";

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

export function readFallbackMarker(storage) {
  let raw;
  try {
    raw = storage?.getItem?.(FALLBACK_KEY);
  } catch {
    return { version: 1, state: "invalid" };
  }
  if (raw == null) return null;
  try {
    const marker = JSON.parse(raw);
    if (!marker || typeof marker !== "object" || Array.isArray(marker)) return { version: 1, state: "invalid" };
    return marker;
  } catch {
    return { version: 1, state: "invalid" };
  }
}

export const FALLBACK_MARKER_VERSION = 2;
const SHA256_HEX = /^[a-f0-9]{64}$/;

export function writeFallbackMarker(storage, marker) {
  try {
    if (!storage || typeof storage.setItem !== "function") return false;
    storage.setItem(FALLBACK_KEY, JSON.stringify({ version: FALLBACK_MARKER_VERSION, ...marker }));
    return true;
  } catch {
    return false;
  }
}

export function fallbackMarkerProof(marker, contentText) {
  if (!marker || typeof marker !== "object" || Array.isArray(marker)) {
    return { status: "uncertain", reason: "no valid fallback marker", expectedHash: null, actualHash: contentText != null ? sha256Sync(contentText) : null };
  }
  const state = marker.state;
  let actualHash = null;
  let hashFailed = false;
  if (contentText != null) {
    try {
      actualHash = sha256Sync(contentText);
    } catch {
      hashFailed = true;
    }
  }
  const textHash = typeof marker.textHash === "string" && SHA256_HEX.test(marker.textHash) ? marker.textHash : null;
  const previousHash = typeof marker.previousHash === "string" && SHA256_HEX.test(marker.previousHash) ? marker.previousHash : null;
  if (state === "conflict") {
    return {
      status: "conflict",
      reason: typeof marker.reason === "string" ? marker.reason : "fallback provenance conflict already recorded",
      expectedHash: typeof marker.expectedHash === "string" ? marker.expectedHash : textHash,
      actualHash,
    };
  }
  if (hashFailed) {
    return { status: "uncertain", reason: "the local copy fingerprint could not be calculated", expectedHash: textHash, actualHash: null };
  }
  if (state === "pending") {
    if (marker.version !== FALLBACK_MARKER_VERSION || !textHash) {
      return { status: "uncertain", reason: "older or incomplete pending fallback marker has no usable content fingerprint", expectedHash: textHash, actualHash };
    }
    if (contentText == null) {
      // A first write cut between the marker and the document leaves no older
      // text and no conflict. If there was a previous document, its absence is
      // a real divergence.
      if (!previousHash) return { status: "empty", reason: "the first fallback write was interrupted before the text was written", expectedHash: textHash, actualHash: null };
      return { status: "diverged", reason: "the local copy recorded by the fallback marker is missing", expectedHash: previousHash, actualHash: null };
    }
    if (actualHash === textHash || (previousHash && actualHash === previousHash)) {
      return { status: "pending", expectedHash: actualHash, actualHash, matched: actualHash === textHash ? "text" : "previous" };
    }
    return {
      status: "diverged",
      reason: "the local copy no longer matches either fingerprint recorded for the pending fallback work",
      expectedHash: textHash,
      actualHash,
    };
  }
  if (state === "reconciled") {
    if (!textHash) {
      return { status: "uncertain", reason: "reconciled fallback marker has no usable content fingerprint", expectedHash: null, actualHash };
    }
    if (contentText != null && actualHash === textHash) return { status: "reconciled", expectedHash: textHash, actualHash };
    return {
      status: "diverged",
      reason: contentText == null ? "the reconciled local copy is missing" : "the local copy changed after reconciliation without a matching fingerprint",
      expectedHash: textHash,
      actualHash,
    };
  }
  if (state === "aside") {
    if (!textHash) {
      return { status: "uncertain", reason: "kept-aside fallback marker has no usable content fingerprint", expectedHash: null, actualHash };
    }
    if (contentText != null && actualHash === textHash) return { status: "aside", expectedHash: textHash, actualHash };
    return {
      status: "diverged",
      reason: contentText == null ? "the kept-aside local copy is missing" : "the kept-aside local copy changed without a matching fingerprint",
      expectedHash: textHash,
      actualHash,
    };
  }
  return { status: "uncertain", reason: "unknown fallback marker state", expectedHash: textHash, actualHash };
}

export function markFallbackConflict(storage, { previous = null, expectedHash = null, foundHash = null, reason = "divergence", now = () => new Date().toISOString() } = {}) {
  const marker = previous && typeof previous === "object" && !Array.isArray(previous) ? previous : readFallbackMarker(storage);
  const priorExpected = expectedHash ?? (typeof marker?.expectedHash === "string" ? marker.expectedHash : null) ?? (typeof marker?.textHash === "string" ? marker.textHash : null);
  const next = {
    version: FALLBACK_MARKER_VERSION,
    state: "conflict",
    textHash: typeof marker?.textHash === "string" ? marker.textHash : priorExpected,
    expectedHash: priorExpected,
    foundHash: foundHash ?? null,
    reason: typeof marker?.reason === "string" && marker.state === "conflict" ? marker.reason : reason,
    updatedAt: now(),
    ...(marker?.since ? { since: marker.since } : {}),
    ...(marker?.writes ? { writes: marker.writes } : {}),
    ...(typeof marker?.previousHash === "string" ? { previousHash: marker.previousHash } : {}),
  };
  writeFallbackMarker(storage, next);
  return next;
}

export function readPrimaryMarker(storage) {
  try {
    const raw = storage?.getItem?.(PRIMARY_KEY);
    if (!raw) return null;
    const marker = JSON.parse(raw);
    return marker && typeof marker === "object" && !Array.isArray(marker) ? marker : null;
  } catch {
    return null;
  }
}

export function markPrimarySeen(storage, at = new Date().toISOString()) {
  try {
    if (!storage || typeof storage.setItem !== "function") return false;
    const raw = storage.getItem?.(PRIMARY_KEY);
    if (raw) {
      try {
        const marker = JSON.parse(raw);
        if (marker && marker.version === 1) return true;
      } catch {}
    }
    storage.setItem(PRIMARY_KEY, JSON.stringify({ version: 1, at }));
    return true;
  } catch {
    return false;
  }
}

// The fallback storage wrapper marks every confirmed document write made in
// older local storage while IndexedDB is unavailable, so a later session can
// tell new fallback work from an old or unknown local copy. The marker is
// technical metadata only; the Python document format is unchanged.
export function createFallbackStorage(storage, { now = () => new Date().toISOString() } = {}) {
  return {
    getItem: (key) => storage.getItem(key),
    setItem(key, value) {
      if (key !== LEGACY_KEY) return storage.setItem(key, value);
      const text = String(value);
      let previousRaw = null;
      try {
        previousRaw = storage.getItem(FALLBACK_KEY);
      } catch {}
      let previousDoc = null;
      try {
        previousDoc = storage.getItem(LEGACY_KEY);
      } catch {}
      const previous = readFallbackMarker(storage);
      if (previous) {
        const proof = fallbackMarkerProof(previous, previousDoc);
        if (!["pending", "reconciled", "empty"].includes(proof.status)) {
          throw Object.assign(Error("The older local Python copy has an unresolved provenance conflict and cannot be overwritten."), { name: "ConflictError" });
        }
      }
      let hash;
      let previousHash = null;
      try {
        hash = sha256Sync(text);
        if (previousDoc != null) previousHash = sha256Sync(previousDoc);
      } catch {
        throw Object.assign(Error("Could not fingerprint the fallback work; it was not saved."), { name: "QuotaExceededError" });
      }
      const at = now();
      const next = previous && previous.version === FALLBACK_MARKER_VERSION && previous.state === "pending"
        ? { version: FALLBACK_MARKER_VERSION, state: "pending", since: previous.since ?? at, updatedAt: at, writes: (Number(previous.writes) || 0) + 1, textHash: hash, previousHash }
        : { version: FALLBACK_MARKER_VERSION, state: "pending", since: at, updatedAt: at, writes: 1, textHash: hash, previousHash };
      // Record the new and previous exact fingerprints before writing the
      // document. An interruption between the two leaves the previous text,
      // which is accepted by previousHash without a false conflict.
      if (!writeFallbackMarker(storage, next)) throw Object.assign(Error("Could not record fallback provenance; the work was not saved."), { name: "QuotaExceededError" });
      try {
        storage.setItem(key, text);
      } catch (e) {
        try {
          if (previousRaw == null) storage.removeItem?.(FALLBACK_KEY);
          else storage.setItem(FALLBACK_KEY, previousRaw);
        } catch {}
        throw e;
      }
    },
    removeItem: (key) => storage.removeItem?.(key),
  };
}

const unreadableProblem = (problem) => typeof problem === "string" && /could not be read/i.test(problem);

// Classifies the localStorage fallback after openIdbStorage failed.
// - archive: IndexedDB was known/used before (marker or confirmed session) or
//   a read of an opened database failed: the old copy is recovery-only.
// - legacy: no evidence of prior IndexedDB use and a legacy document exists:
//   the real legacy profile keeps working and can still be migrated later.
// - empty: no primary evidence and no legacy document: old-browser fallback
//   can still be used to work, but completeness is unknown.
export function classifyLocalFallback({ storage, error, rememberedPrimary = false, validate = null } = {}) {
  if (error?.name === "LegacyUnreadable") {
    return {
      kind: "archive",
      writable: false,
      problem: "Your earlier Python work was not moved to the new storage because it could not be read. It is kept untouched.",
      reason: String(error?.message ?? error),
      idbUsed: true,
    };
  }
  const fallbackMarker = readFallbackMarker(storage);
  let raw = null;
  try {
    raw = storage?.getItem?.(LEGACY_KEY) ?? null;
  } catch {}
  const baseReason = String(error?.message ?? error ?? "IndexedDB is unavailable");
  const migrationMarker = readMigrationMarker(storage);
  const primaryMarker = readPrimaryMarker(storage);
  const remembered = Boolean(rememberedPrimary || wasPrimaryConfirmed(storage) || error?.indexedDbReadFailed);
  const idbUsed = Boolean(migrationMarker || remembered || primaryMarker);
  if (fallbackMarker) {
    const proof = fallbackMarkerProof(fallbackMarker, raw);
    if (proof.status === "pending") {
      return {
        kind: "fallback",
        writable: true,
        problem: null,
        reason: baseReason,
        fallbackState: "pending",
        idbUsed,
        notice: "IndexedDB is unavailable. Work saved in the older local storage is waiting to be reconciled when IndexedDB returns; it is not confirmed complete and a complete backup cannot be produced while IndexedDB is unavailable.",
      };
    }
    if (proof.status === "reconciled") {
      return {
        kind: "fallback",
        writable: true,
        problem: null,
        reason: baseReason,
        fallbackState: "reconciled",
        idbUsed,
        notice: "IndexedDB is unavailable. This tab is using the older local storage copy; new work saved there will be reconciled when IndexedDB returns, and a complete backup cannot be produced while IndexedDB is unavailable.",
      };
    }
    if (proof.status === "empty") {
      return {
        kind: "empty",
        writable: true,
        problem: null,
        reason: baseReason,
        fallbackState: "empty",
        idbUsed,
        notice: "IndexedDB is unavailable. No local text was written before the interruption, so new work can be saved in older local storage and reconciled when IndexedDB returns.",
      };
    }
    if (proof.status === "aside") {
      return {
        kind: "archive",
        writable: false,
        problem: "IndexedDB is unavailable. The older local Python copy is kept aside and is not saved over.",
        reason: baseReason,
        fallbackState: "aside",
        idbUsed,
        notice: "IndexedDB is unavailable. The older local Python copy is kept aside and read-only; it is not saved over and a complete backup cannot be produced while IndexedDB is unavailable.",
      };
    }
    const divergenceProblem = proof.status === "diverged"
      ? "IndexedDB is unavailable. The older local Python copy does not match its recorded provenance fingerprint; it is kept unchanged for recovery and is not saved over."
      : proof.status === "conflict"
        ? "IndexedDB is unavailable. A provenance conflict is already recorded for the older local Python copy; it is kept unchanged for recovery and is not saved over."
        : "IndexedDB is unavailable. The older local Python copy lacks a usable provenance fingerprint; it is kept unchanged for recovery and is not saved over.";
    return {
      kind: "archive",
      writable: false,
      problem: divergenceProblem,
      reason: baseReason,
      fallbackState: proof.status,
      divergence: { expectedHash: proof.expectedHash ?? null, foundHash: proof.actualHash ?? null, reason: proof.reason ?? null },
      idbUsed,
      notice: "IndexedDB is unavailable. The older local Python copy does not match its recorded provenance or cannot be proven; it is kept unchanged for recovery and is not saved over. Both copies are kept and a complete backup cannot be produced while this is unresolved.",
    };
  }
  if (migrationMarker || remembered || (primaryMarker && raw != null)) {
    return {
      kind: "archive",
      writable: false,
      problem: raw != null
        ? "IndexedDB is unavailable. The older local copy is shown for recovery only; it may be out of date and is not saved over."
        : "IndexedDB is unavailable and your Python work could not be read from its main storage. Nothing has been erased.",
      reason: baseReason,
      idbUsed,
    };
  }
  if (raw != null) {
    // A valid format-1 or format-2 local copy without a fallback marker and
    // without any trace that IndexedDB was already used stays editable. Its
    // first write records a v2 pending marker. An unreadable copy is never
    // overwritten.
    let readable = false;
    try {
      if (typeof validate === "function") {
        validate(raw);
        readable = true;
      } else {
        const parsed = JSON.parse(raw);
        const isRecord = (x) => Boolean(x && typeof x === "object" && !Array.isArray(x));
        readable = Boolean(
          isRecord(parsed) &&
            parsed.schema === "skilltrail.python" &&
            [1, 2].includes(parsed.version) &&
            isRecord(parsed.exercises) &&
            Array.isArray(parsed.attempts) &&
            Array.isArray(parsed.help) &&
            (parsed.projects === undefined || isRecord(parsed.projects)),
        );
      }
    } catch {}
    if (readable) {
      return { kind: "legacy", writable: true, problem: null, reason: baseReason, fallbackState: "legacy", idbUsed: false };
    }
    return {
      kind: "archive",
      writable: false,
      problem: "IndexedDB is unavailable. The older local Python copy cannot be read; it is kept unchanged for recovery and is not saved over.",
      reason: baseReason,
      fallbackState: "unreadable",
      idbUsed: false,
      notice: "IndexedDB is unavailable. The older local Python copy cannot be read, so it is kept unchanged for recovery and is not saved over. A complete backup cannot be produced while this is unresolved.",
    };
  }
  return { kind: "empty", writable: true, problem: null, reason: baseReason, fallbackState: "empty", idbUsed: false };
}

export function fallbackNotice(kind, info = null) {
  if (info?.notice) return info.notice;
  if (kind === "archive") {
    return "IndexedDB is unavailable. An older local copy is shown for recovery only; it may be out of date, is not saved over, and a complete backup cannot be produced until IndexedDB is available again.";
  }
  if (kind === "legacy") {
    return "IndexedDB is unavailable. Your Python work is read from the older local storage; it is saved there, but it cannot be confirmed complete and a complete backup cannot be produced while IndexedDB stays unavailable.";
  }
  if (kind === "fallback") {
    return "IndexedDB is unavailable. Work saved in the older local storage is waiting to be reconciled when IndexedDB returns; it is not confirmed complete and a complete backup cannot be produced while IndexedDB is unavailable.";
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
    const unresolved = Boolean(report.unresolvedLegacy || report.fallbackWork || report.legacyChanged);
    return {
      mode,
      fallback: false,
      primary: "indexeddb",
      primaryAvailable: true,
      completeness: unreadable ? "unreadable" : unresolved ? "unresolved" : "complete",
      completeBackupPossible: !unreadable && !unresolved && !readOnly && !problem && !error,
      fallbackKind: null,
      fallbackWritable: false,
      fallbackWriteConfirmed: false,
      readOnly,
      unreadable,
      unresolvedLegacy: unresolved,
      reason: unresolved ? report.legacyReason || "an older local Python copy is not reconciled" : null,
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

// Synchronous SHA-256 used for fallback provenance fingerprints. It must be
// available even when crypto.subtle is unavailable (synchronous storage writes
// and conservative provenance checks cannot wait for an async digest).
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
export function sha256Sync(text) {
  const str = String(text ?? "");
  let bytes;
  if (typeof TextEncoder !== "undefined") bytes = new TextEncoder().encode(str);
  else {
    const out = [];
    for (let i = 0; i < str.length; i += 1) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const c2 = str.charCodeAt(++i);
        const cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    bytes = Uint8Array.from(out);
  }
  const bitLen = bytes.length * 8;
  const total = (((bytes.length + 9 + 63) >> 6) << 6);
  const data = new Uint8Array(total);
  data.set(bytes);
  data[bytes.length] = 0x80;
  const view = new DataView(data.buffer);
  view.setUint32(total - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(total - 4, bitLen >>> 0, false);
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a, h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const x = w[i - 15], y = w[i - 2];
      const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
      const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((x) => x.toString(16).padStart(8, "0")).join("");
}

export async function sha256(text) {
  try {
    if (globalThis.crypto?.subtle?.digest) {
      const b = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
    }
  } catch {}
  return sha256Sync(text);
}

// The browser can cut an open database: Safari does it to a tab left in the background.
const CUT = ["InvalidStateError", "UnknownError", "AbortError"];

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
  const report = {
    mode: "indexeddb",
    migrated: false,
    verified: !!meta?.verified,
    legacyChanged: false,
    legacyText: null,
    fallbackWork: false,
    fallbackText: null,
    fallbackExpectedHash: null,
    fallbackActualHash: null,
    fallbackReconciled: false,
    fallbackAside: false,
    unresolvedLegacy: false,
    legacyReason: null,
    fallbackMarker: null,
    fallbackConflict: null,
  };
  let legacyText = null;
  try {
    legacyText = legacy?.getItem(LEGACY_KEY) ?? null;
  } catch {}
  let legacyHash = null;
  let legacyIsFormat1 = false;
  if (legacyText != null) {
    try {
      legacyHash = sha256Sync(legacyText);
    } catch {}
    try {
      const parsed = JSON.parse(legacyText);
      legacyIsFormat1 = Boolean(parsed && parsed.schema === "skilltrail.python" && parsed.version === 1);
    } catch {}
  }
  let fallbackMarker = readFallbackMarker(legacy);
  let fallbackProof = fallbackMarker ? fallbackMarkerProof(fallbackMarker, legacyText) : null;
  // Historical local-storage profiles (and verified pending/reconciled
  // fallback copies) may migrate when IndexedDB is empty. A marker that fails
  // proof blocks automatic migration; a format-2 local copy changed next to
  // existing saved work without a marker is handled separately below.
  const fallbackBlocksMigration = Boolean(fallbackMarker && fallbackProof && !["pending", "reconciled"].includes(fallbackProof.status));
  if (!state && legacyText != null && !migrate) {
    const reportReadOnly = { ...report, mode: "localstorage-readonly" };
    if (fallbackMarker) reportReadOnly.fallbackMarker = { version: fallbackMarker.version ?? null, state: fallbackMarker.state };
    if (fallbackMarker && fallbackProof?.status === "aside") reportReadOnly.fallbackAside = true;
    if (fallbackMarker && fallbackProof && !["reconciled", "aside", "empty"].includes(fallbackProof.status)) {
      reportReadOnly.unresolvedLegacy = true;
      reportReadOnly.legacyReason = fallbackProof.status === "pending"
        ? "Work saved during a storage outage is waiting to be reconciled by the active writable tab; it is not merged here and a complete backup remains unavailable meanwhile."
        : fallbackProof.status === "diverged"
          ? "The local Python copy no longer matches its recorded fallback fingerprint; both copies are kept and it was not merged automatically."
          : fallbackProof.status === "conflict"
            ? "A Python storage provenance conflict is already recorded for the older local copy; both copies are kept and it was not merged automatically."
            : "The older local Python copy lacks a usable provenance fingerprint; both copies are kept and it was not merged automatically.";
      if (fallbackProof.status !== "pending") {
        reportReadOnly.fallbackConflict = { status: fallbackProof.status, expectedHash: fallbackProof.expectedHash ?? null, foundHash: fallbackProof.actualHash ?? null, reason: fallbackProof.reason ?? null };
      }
    }
    db.close();
    return { storage: { getItem: (k) => (k === LEGACY_KEY ? legacyText : null), setItem() { throw Error("read-only tab"); } }, report: reportReadOnly, flush: async () => {}, onError() {}, error: () => null, acceptLegacy: async () => {}, close() {}, meta: () => null };
  }
  if (!state && legacyText != null && !fallbackBlocksMigration) {
    try {
      validate(legacyText); // an unreadable legacy save is not migrated (and stays untouched)
    } catch (e) {
      db.close();
      throw Object.assign(Error("The saved format-1 work could not be read: " + (e?.message ?? e)), { name: "LegacyUnreadable" });
    }
    const hash = legacyHash ?? (await sha256(legacyText));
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
  if (state && migrate) markPrimarySeen(legacy, now());
  if (report.migrated && fallbackMarker && fallbackProof?.status === "pending" && state && state.text === legacyText && legacyHash) {
    // The fallback document was migrated verbatim: its fallback work is now in IndexedDB.
    writeFallbackMarker(legacy, {
      version: FALLBACK_MARKER_VERSION,
      state: "reconciled",
      since: fallbackMarker.since,
      writes: fallbackMarker.writes,
      updatedAt: now(),
      reconciledAt: now(),
      textHash: legacyHash,
      source: "migration",
    });
    report.fallbackReconciled = true;
    report.fallbackReconciledByMigration = true;
    fallbackMarker = readFallbackMarker(legacy);
    fallbackProof = fallbackMarkerProof(fallbackMarker, legacyText);
  }
  report.fallbackMarker = fallbackMarker ? { version: fallbackMarker.version ?? null, state: fallbackMarker.state } : null;
  if (fallbackMarker) {
    const proof = fallbackMarkerProof(fallbackMarker, legacyText);
    if (proof.status === "pending") {
      report.fallbackWork = true;
      report.fallbackText = legacyText;
      report.fallbackExpectedHash = proof.expectedHash;
      report.fallbackActualHash = proof.actualHash;
    } else if (proof.status === "reconciled") {
      report.fallbackReconciled = true;
    } else if (proof.status === "aside") {
      report.fallbackAside = true;
    } else if (proof.status === "empty") {
      // A cut before the first fallback text wrote no copy and is not a conflict.
    } else {
      report.unresolvedLegacy = true;
      report.legacyReason = proof.status === "diverged"
        ? "The local Python copy no longer matches its recorded fallback fingerprint; both copies are kept and it was not merged automatically."
        : proof.status === "conflict"
          ? "A Python storage provenance conflict is already recorded for the older local copy; both copies are kept and it was not merged automatically."
          : "The older local Python copy lacks a usable provenance fingerprint; both copies are kept and it was not merged automatically.";
      report.fallbackConflict = { status: proof.status, expectedHash: proof.expectedHash ?? null, foundHash: proof.actualHash ?? null, reason: proof.reason ?? null };
      if (migrate && proof.status === "diverged") {
        markFallbackConflict(legacy, { previous: fallbackMarker, expectedHash: proof.expectedHash ?? null, foundHash: proof.actualHash ?? null, reason: "divergence-detected", now });
        report.fallbackMarker = { version: FALLBACK_MARKER_VERSION, state: "conflict" };
      }
    }
  } else {
    const migrationMarker = readMigrationMarker(legacy);
    const baseline = meta?.migratedFrom?.sha256 ?? migrationMarker?.sha256 ?? null;
    if (legacyText != null && baseline && legacyHash !== baseline) {
      if (legacyIsFormat1) {
        report.legacyChanged = true; // an older tab wrote format 1 after the migration
        report.legacyText = legacyText;
      } else {
        // A changed format-2 copy without a fallback marker has no reliable
        // provenance: it may be an independently modified or obsolete copy.
        report.unresolvedLegacy = true;
        report.legacyReason = "An older local Python copy changed without a provenance marker; both copies are kept and it was not merged automatically.";
        report.fallbackConflict = { status: "uncertain", expectedHash: baseline, foundHash: legacyHash, reason: "unmarked-modified-local-copy" };
        if (migrate) markFallbackConflict(legacy, { expectedHash: baseline, foundHash: legacyHash, reason: "unmarked-modified-local-copy", now });
      }
    } else if (legacyText != null && !baseline) {
      report.unresolvedLegacy = true;
      report.legacyReason = "An older local Python copy exists next to saved work without migration history; its origin is uncertain, both copies are kept and it was not merged automatically.";
      report.fallbackConflict = { status: "uncertain", expectedHash: null, foundHash: legacyHash, reason: "unmarked-local-copy" };
      if (migrate) markFallbackConflict(legacy, { expectedHash: null, foundHash: legacyHash, reason: "unmarked-local-copy", now });
    }
  }
  let cache = state?.text ?? null;
  let rev = state?.rev ?? 0;
  let queue = Promise.resolve();
  let writing = 0; // writes the database has not confirmed yet
  let error = null;
  let closed = false;
  const listeners = new Set();
  async function write(text, expected, { again = false } = {}) {
    const tx = db.transaction("kv", "readwrite");
    const store = tx.objectStore("kv");
    const current = await req(store.get("state"));
    // The first try was kept, only its confirmation was lost.
    if (again && current?.rev === expected + 1 && current.text === text) return;
    if ((current?.rev ?? 0) !== expected) {
      tx.abort();
      if (!current) throw Object.assign(Error("your saved work is no longer in this browser. What is on screen is not saved: export it before you reload."), { name: "SavedWorkGoneError" });
      throw Object.assign(Error("Your Python work changed in another tab. Saving is paused here; reload the page."), { name: "ConflictError" });
    }
    store.put({ text, rev: expected + 1 }, "state");
    await done(tx);
  }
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
          await write(text, expected).catch(async (e) => {
            if (closed || !CUT.includes(e?.name)) throw e;
            db = await openDb(idb);
            await write(text, expected, { again: true });
          });
          if (migrate) markPrimarySeen(legacy, now());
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
  return { storage, report, flush: () => queue, writing: () => writing > 0, onError: (f) => listeners.add(f), error: () => error, acceptLegacy, close: () => ((closed = true), db.close()), meta: () => meta };
}
