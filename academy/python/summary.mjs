// Lightweight Python storage facade used before the Python workspace module is
// opened. It keeps Today, the save indicator and backups reading the same
// storage without importing the Python UI or its large exercise content.
import { openIdbStorage, classifyLocalFallback, fallbackNotice, rememberPrimaryConfirmed, storageHealth, createFallbackStorage } from "./idb.mjs";
import { reconcileOnOpen } from "./reconcile.mjs";
import { addLocalCopyAction, continueWithLocalCopyAction, copyStatus as copyStatusOf, keepLocalCopyAsideAction, readLocalCopy } from "./copy-recovery.mjs";
import { openPythonStore, status, exportBackup, mergeBackup, validate as validateDoc, BACKUP_FORMAT } from "./store.mjs";
import { PY_SESSION_DRAFT_KEY, readPythonSessionDraft, pendingPythonSessionDraft, hasUncoveredPythonSessionDraft } from "./session-draft.mjs";

const PY_RESUME_KEY = "skilltrail.python.resume";

export function createPythonSummary(ctx) {
  // A session is one opened storage view. close() closes its database, but
  // callers that already acquired that session keep the confirmed in-memory
  // store: a transition to the full Python UI must never turn an in-flight
  // read into an empty fallback document.
  let session = null;
  let preparing = null;
  let lastConfirmed = null;
  let storageNotice = null;
  let copyActionPromise = null;
  let activeOps = 0;
  const idleWaiters = [];

  function finishOp() {
    activeOps -= 1;
    if (activeOps === 0) {
      const waiters = idleWaiters.splice(0);
      for (const wake of waiters) wake();
    }
  }

  function track(fn) {
    return async (...args) => {
      activeOps += 1;
      try {
        return await fn(...args);
      } finally {
        finishOp();
      }
    };
  }

  async function waitIdle() {
    while (activeOps > 0) await new Promise((resolve) => idleWaiters.push(resolve));
  }

  const storeFor = (sess) => {
    if (sess.store) return sess.store;
    const canWrite = ctx.writable() && sess.backing.writable !== false;
    const store = openPythonStore(sess.backing.storage, { writable: canWrite });
    if (sess.backing.writable === false && sess.backing.report?.fallbackProblem && !/could not be read/i.test(store.problem() ?? "")) {
      store.fail(sess.backing.report.fallbackProblem);
    }
    sess.store = store;
    return store;
  };
  // Synchronous status reads may use the last confirmed session while the
  // runtime is opening, but never fabricate a fresh empty document after a
  // successful session has existed.
  const syncStore = () => (session ? storeFor(session) : lastConfirmed ? storeFor(lastConfirmed) : openPythonStore(ctx.storage(), { writable: false }));

  function openSession() {
    if (session) return Promise.resolve(session);
    if (!preparing) {
      preparing = initStorage().then(
        (sess) => {
          session = sess;
          return sess;
        },
        (error) => {
          preparing = null;
          throw error;
        },
      );
    }
    return preparing;
  }

  async function prepare() {
    const sess = await openSession();
    return sess.backing.report;
  }

  async function initStorage() {
    const writable = ctx.writable();
    let sess;
    try {
      const legacy = ctx.storage();
      const b = await openIdbStorage({ legacy, validate: (t) => validateDoc(JSON.parse(t)), migrate: writable });
      rememberPrimaryConfirmed(legacy);
      sess = { backing: b, store: null };
      b.onError((e) => {
        sess.store?.fail(e);
      });
      const rec = await reconcileOnOpen({ store: storeFor(sess), backing: b, report: b.report, legacy, writable });
      if (rec.handled && rec.ok) {
        b.report.fallbackWork = false;
        b.report.legacyChanged = false;
        b.report.unresolvedLegacy = false;
        b.report.legacyReason = null;
        if (rec.notice) storageNotice = rec.notice;
      } else if (rec.unresolved) {
        b.report.unresolvedLegacy = true;
        b.report.legacyReason = rec.notice || b.report.legacyReason || "An older local Python copy is not reconciled.";
        storageNotice = rec.notice || b.report.legacyReason;
      } else if (rec.notice) {
        storageNotice = rec.notice;
      }
    } catch (e) {
      const rawStorage = ctx.storage();
      const info = classifyLocalFallback({ storage: rawStorage, error: e, rememberedPrimary: Boolean(lastConfirmed), validate: (t) => validateDoc(JSON.parse(t)) });
      const storage = info.writable ? createFallbackStorage(rawStorage) : rawStorage;
      const fallback = {
        storage,
        writable: info.writable,
        report: {
          mode: "localstorage",
          reason: String(e?.message ?? e),
          fallbackKind: info.kind,
          fallbackWritable: info.writable,
          fallbackProblem: info.problem,
          fallbackState: info.fallbackState ?? null,
          fallbackDivergence: info.divergence ?? null,
          idbUsed: Boolean(info.idbUsed),
          fallbackErrorName: e?.name ?? null,
        },
      };
      sess = { backing: fallback, store: null };
      storageNotice =
        e?.name === "LegacyUnreadable"
          ? "Your earlier Python work was not moved to the new storage because it could not be read. It is kept untouched."
          : fallbackNotice(info.kind, info);
    }
    if (writable) await restoreResumeDraft(sess);
    return sess;
  }
  async function restoreResumeDraft(sess) {
    let resume = false;
    try {
      resume = sessionStorage.getItem(PY_RESUME_KEY) === "1";
    } catch {}
    if (!resume) return;
    const d = readPythonSessionDraft(globalThis.sessionStorage);
    if (!d) {
      try {
        sessionStorage.removeItem(PY_RESUME_KEY);
      } catch {}
      return;
    }
    const s = storeFor(sess);
    let ok = false;
    try {
      if (d.project && typeof d.path === "string") ok = s.saveProjectFile(d.project, d.path, d.text, "import").ok;
      else if (typeof d.exercise === "string") ok = s.code(d.exercise) === d.text || s.save(d.exercise, d.text, "import");
      if (ok && sess.backing?.flush) {
        await sess.backing.flush();
        ok = !sess.backing.error?.();
      }
    } catch {
      ok = false;
    }
    if (ok) {
      try {
        sessionStorage.removeItem(PY_RESUME_KEY);
        sessionStorage.removeItem(PY_SESSION_DRAFT_KEY);
      } catch {}
      storageNotice = "The code you typed while this tab was read-only was saved.";
    } else storageNotice = "The code you typed while this tab was read-only could not be saved yet. It is still kept in this tab: reload once more to try again.";
  }

  async function flushPending() {
    const sess = await openSession();
    await sess.backing?.flush?.();
    if (sess.backing?.error?.()) throw Error(sess.backing.error().message ?? String(sess.backing.error()));
    const s = storeFor(sess);
    if (s.readOnly() && /could not be read/i.test(s.problem() ?? "")) throw Error(s.problem());
    if (s.problem() && !s.readOnly()) throw Error(s.problem());
    return true;
  }

  async function exportNativeBackup(at = new Date().toISOString()) {
    await flushPending();
    const sess = await openSession();
    return structuredClone(exportBackup(storeFor(sess), at));
  }

  async function exportCompleteBackup(at = new Date().toISOString()) {
    const sess = await openSession();
    const health = storageHealth(sess.backing, storeFor(sess));
    if (!health.primaryAvailable || health.completeness !== "complete") {
      throw Error("Python storage is not confirmed complete (" + (health.reason || "IndexedDB is unavailable") + "). A complete global version 2 backup was not produced.");
    }
    if (!ctx.writable() || storeFor(sess).readOnly()) {
      throw Error("Python saving is disabled in this tab (read-only or another tab active). A complete global version 2 backup requires the active writable tab; no complete backup was produced.");
    }
    await flushPending();
    const s = storeFor(sess);
    if (!ctx.writable() || s.readOnly() || s.problem() || sess.backing?.error?.()) {
      const why = sess.backing?.error?.()?.message ?? s.problem() ?? "a pending Python draft or save is not confirmed";
      throw Error("Python storage is not in a confirmed state (" + why + "). A complete global version 2 backup was not produced.");
    }
    return structuredClone(exportBackup(s, at));
  }

  async function dataSnapshot() {
    const sess = await openSession();
    const s = storeFor(sess);
    if (s.readOnly() && /could not be read/i.test(s.problem() ?? "")) throw Error(s.problem());
    return structuredClone(s.data);
  }

  async function todaySummary() {
    const sess = await openSession();
    const s = storeFor(sess);
    const problem = s.problem() ?? null;
    const readOnly = Boolean(s.readOnly());
    const unreadable = Boolean(problem && (!readOnly || /could not be read/i.test(problem)));
    const fallback = sess.backing?.report?.mode === "localstorage" ? storageNotice || sess.backing.report.reason || "Python primary storage could not be opened." : null;
    const health = storageHealth(sess.backing, s);
    const error = unreadable ? problem : sess.backing?.error?.()?.message ?? fallback ?? (health.completeness === "unresolved" ? health.reason || "An older local Python copy is not reconciled." : null);
    return {
      data: structuredClone(s.data),
      readOnly,
      problem,
      error,
      storageNotice: storageNotice ?? null,
      primaryAvailable: health.primaryAvailable,
      completeness: health.completeness,
      completeBackupPossible: health.completeBackupPossible,
      fallback: health.fallback,
      fallbackKind: health.fallbackKind,
      storage: health,
    };
  }

  async function applyBackupText(text) {
    const sess = await openSession();
    const s = storeFor(sess);
    if (!ctx.writable() || s.readOnly()) throw Error("Python saving is disabled in this tab (read-only or another tab active).");
    await sess.backing?.flush?.();
    if (sess.backing?.error?.()) throw Error(sess.backing.error().message ?? String(sess.backing.error()));
    if (s.problem() && !s.readOnly()) throw Error(s.problem());
    const before = structuredClone(s.data);
    let mutated = false;
    try {
      const report = mergeBackup(s, text);
      mutated = true;
      await sess.backing?.flush?.();
      if (sess.backing?.error?.()) throw Error(sess.backing.error().message ?? String(sess.backing.error()));
      if (s.problem()) throw Error(s.problem());
      return report;
    } catch (e) {
      if (mutated) {
        try {
          s.replace(before);
        } catch {}
      }
      throw Error(e?.message ?? String(e));
    }
  }

  function pendingSessionDraft() {
    return pendingPythonSessionDraft(globalThis.sessionStorage, session ? storeFor(session) : lastConfirmed ? storeFor(lastConfirmed) : null);
  }

  function saveStatus() {
    if (!session) {
      return { state: "loading", text: "Opening your saved Python work.", primaryAvailable: null, completeness: "loading", completeBackupPossible: false, fallback: false, fallbackKind: null, fallbackWriteConfirmed: false };
    }
    const s = storeFor(session);
    const health = storageHealth(session.backing, s);
    const fields = {
      primaryAvailable: health.primaryAvailable,
      completeness: health.completeness,
      completeBackupPossible: health.completeBackupPossible,
      fallback: health.fallback,
      fallbackKind: health.fallbackKind,
      fallbackWriteConfirmed: false,
    };
    const err = session.backing?.error?.();
    if (health.fallback) {
      if (err) return { state: "notsaved", text: "Not saved: " + (err.message ?? err), ...fields };
      if (health.unreadable) return { state: "storage-error", text: "Storage error: " + (s.problem() ?? "Python storage could not be read."), ...fields };
      if (health.fallbackKind === "archive") {
        return { state: "storage-error", text: "Storage error: IndexedDB is unavailable. The older local copy is shown for recovery only and is not confirmed complete.", ...fields };
      }
      if (s.readOnly()) return { state: "readonly", text: s.problem() ?? "Read-only - saving is paused in this tab.", ...fields };
      if (s.problem()) return { state: "notsaved", text: "Not saved: " + s.problem(), ...fields };
      return {
        state: "storage-error",
        text: health.fallbackKind === "legacy"
          ? "Storage error: IndexedDB is unavailable. Your work is saved in the older local storage only, not confirmed complete."
          : health.fallbackKind === "fallback"
            ? "Storage error: IndexedDB is unavailable. Work saved in older local storage is waiting to be reconciled and is not confirmed complete."
            : "Storage error: IndexedDB is unavailable. Python progress is not confirmed complete.",
        ...fields,
        fallbackWriteConfirmed: health.fallbackWriteConfirmed,
      };
    }
    if (err) return { state: "notsaved", text: "Not saved: " + (err.message ?? err), ...fields };
    if (s.readOnly()) {
      const problem = s.problem();
      if (problem && /could not be read/i.test(problem)) return { state: "storage-error", text: "Storage error: " + problem, ...fields };
      return { state: "readonly", text: problem ?? "Read-only - saving is paused in this tab.", ...fields };
    }
    if (s.problem()) return { state: "notsaved", text: "Not saved: " + s.problem(), ...fields };
    if (health.completeness === "unresolved") return { state: "storage-error", text: "Storage error: " + (health.reason || "An older local Python copy is not reconciled."), ...fields };
    if (hasUncoveredPythonSessionDraft(globalThis.sessionStorage, s)) {
      return { state: "notsaved", text: "Not saved - Python code kept in this tab only has not been saved to storage yet.", ...fields };
    }
    return { state: "saved", text: "Saved on this device", ...fields };
  }

  function serializedCopyAction(fn) {
    if (copyActionPromise) return copyActionPromise;
    const pending = (async () => {
      try {
        return await fn();
      } finally {
        if (copyActionPromise === pending) copyActionPromise = null;
      }
    })();
    copyActionPromise = pending;
    return pending;
  }

  function copyStatus() {
    if (!session) return null;
    const s = storeFor(session);
    return copyStatusOf({
      report: session.backing.report,
      legacy: ctx.storage(),
      savedData: s.data,
      writable: ctx.writable(),
      storeReadOnly: s.readOnly(),
    });
  }

  async function addLocalCopy(now = () => new Date().toISOString()) {
    return serializedCopyAction(async () => {
      const sess = await openSession();
      const s = storeFor(sess);
      const result = await addLocalCopyAction({
        store: s,
        backing: sess.backing,
        legacy: ctx.storage(),
        report: sess.backing.report,
        writable: ctx.writable(),
        now,
      });
      storageNotice = result.message;
      return result;
    });
  }

  async function keepLocalCopyAside(now = () => new Date().toISOString()) {
    return serializedCopyAction(async () => {
      const sess = await openSession();
      const result = await keepLocalCopyAsideAction({
        backing: sess.backing,
        legacy: ctx.storage(),
        report: sess.backing.report,
        writable: ctx.writable(),
        now,
      });
      storageNotice = result.message;
      return result;
    });
  }

  async function continueWithLocalCopy(now = () => new Date().toISOString()) {
    return serializedCopyAction(async () => {
      const sess = await openSession();
      const result = continueWithLocalCopyAction({
        legacy: ctx.storage(),
        report: sess.backing.report,
        writable: ctx.writable(),
        now,
      });
      storageNotice = result.message;
      return result;
    });
  }

  async function close() {
    await waitIdle();
    const pendingPrepare = preparing;
    let sess = null;
    try {
      sess = session ?? (pendingPrepare ? await pendingPrepare : null);
    } catch {}
    sess ??= session;
    await waitIdle();
    if (sess) {
      try {
        await sess.backing?.flush?.();
      } catch {}
      await waitIdle();
      try {
        sess.backing?.close?.();
      } catch {}
      lastConfirmed = sess;
    }
    const notice = storageNotice;
    if (session === sess) session = null;
    if (preparing === pendingPrepare) preparing = null;
    storageNotice = null;
    return notice;
  }

  return {
    prepare: track(prepare),
    whenReady: track(prepare),
    flushPending: track(flushPending),
    exportNativeBackup: track(exportNativeBackup),
    exportCompleteBackup: track(exportCompleteBackup),
    dataSnapshot: track(dataSnapshot),
    todaySummary: track(todaySummary),
    applyBackupText: track(applyBackupText),
    addLocalCopy: track(addLocalCopy),
    keepLocalCopyAside: track(keepLocalCopyAside),
    continueWithLocalCopy: track(continueWithLocalCopy),
    copyStatus,
    localCopyText: () => readLocalCopy(ctx.storage()),
    pendingSessionDraft,
    saveStatus,
    storageReport: () => {
      if (!session) return null;
      const s = storeFor(session);
      return { ...(session.backing.report ?? {}), error: session.backing.error?.()?.message ?? null, ...storageHealth(session.backing, s) };
    },
    storageHealth: () => (session ? storageHealth(session.backing, storeFor(session)) : { mode: null, primaryAvailable: null, completeness: "loading", completeBackupPossible: false, fallback: false }),
    rescueHtml: (which) => null,
    statusOf: (id) => status(syncStore(), id),
    close,
  };
}
