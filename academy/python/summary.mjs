// Lightweight Python storage facade used before the Python workspace module is
// opened. It keeps Today, the save indicator and backups reading the same
// storage without importing the Python UI or its large exercise content.
import { openIdbStorage } from "./idb.mjs";
import { openPythonStore, status, exportBackup, mergeBackup, validate as validateDoc, BACKUP_FORMAT } from "./store.mjs";
import { PY_SESSION_DRAFT_KEY, readPythonSessionDraft, pendingPythonSessionDraft, hasUncoveredPythonSessionDraft } from "./session-draft.mjs";

const PY_RESUME_KEY = "skilltrail.python.resume";

export function createPythonSummary(ctx) {
  let backing = null;
  let store = null;
  let storageNotice = null;
  let preparing = null;

  const st = () => (backing ? (store ??= openPythonStore(backing.storage, { writable: ctx.writable() })) : openPythonStore(ctx.storage(), { writable: false }));

  function prepare() {
    preparing ??= initStorage();
    return preparing;
  }

  async function initStorage() {
    const writable = ctx.writable();
    try {
      const b = await openIdbStorage({ legacy: ctx.storage(), validate: (t) => validateDoc(JSON.parse(t)), migrate: writable });
      backing = b;
      b.onError((e) => {
        store?.fail(e);
      });
      if (b.report.legacyChanged && writable) {
        try {
          const r = mergeBackup(st(), JSON.stringify({ format: BACKUP_FORMAT, version: 2, data: JSON.parse(b.report.legacyText) }));
          await b.flush();
          if (!b.error()) await b.acceptLegacy(b.report.legacyText);
          storageNotice = "Work saved by an older version of this page was added to your Python work." + (r.conflicts.length ? ` ${r.conflicts.length} item(s) differed: the version already here was kept.` : "");
        } catch (e) {
          storageNotice = "Work saved by an older version of this page could not be added (" + (e?.message ?? e) + "). It is kept as it was.";
        }
      }
    } catch (e) {
      backing = { storage: ctx.storage(), report: { mode: "localstorage", reason: String(e?.message ?? e) } };
      storageNotice =
        e?.name === "LegacyUnreadable"
          ? "Your earlier Python work was not moved to the new storage because it could not be read. It is kept untouched."
          : "This browser could not open its database (IndexedDB), so your Python work is saved in the older, smaller storage. Export it regularly.";
    }
    if (writable) await restoreResumeDraft();
    return backing.report;
  }

  async function restoreResumeDraft() {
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
    const s = st();
    let ok = false;
    try {
      if (d.project && typeof d.path === "string") ok = s.saveProjectFile(d.project, d.path, d.text, "import").ok;
      else if (typeof d.exercise === "string") ok = s.code(d.exercise) === d.text || s.save(d.exercise, d.text, "import");
      if (ok && backing?.flush) {
        await backing.flush();
        ok = !backing.error?.();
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
    await prepare();
    await backing?.flush?.();
    if (backing?.error?.()) throw Error(backing.error().message ?? String(backing.error()));
    const s = st();
    if (s.readOnly() && /could not be read/i.test(s.problem() ?? "")) throw Error(s.problem());
    if (s.problem() && !s.readOnly()) throw Error(s.problem());
    return true;
  }

  async function exportNativeBackup(at = new Date().toISOString()) {
    await flushPending();
    return structuredClone(exportBackup(st(), at));
  }

  async function exportCompleteBackup(at = new Date().toISOString()) {
    await prepare();
    if (!ctx.writable() || st().readOnly()) {
      throw Error("Python saving is disabled in this tab (read-only or another tab active). A complete global version 2 backup requires the active writable tab; no complete backup was produced.");
    }
    await flushPending();
    const s = st();
    if (!ctx.writable() || s.readOnly() || s.problem() || backing?.error?.()) {
      const why = backing?.error?.()?.message ?? s.problem() ?? "a pending Python draft or save is not confirmed";
      throw Error("Python storage is not in a confirmed state (" + why + "). A complete global version 2 backup was not produced.");
    }
    return structuredClone(exportBackup(s, at));
  }

  async function dataSnapshot() {
    await prepare();
    const s = st();
    if (s.readOnly() && /could not be read/i.test(s.problem() ?? "")) throw Error(s.problem());
    return structuredClone(s.data);
  }

  async function todaySummary() {
    await prepare();
    const s = st();
    const problem = s.problem() ?? null;
    const readOnly = Boolean(s.readOnly());
    const unreadable = Boolean(problem && (!readOnly || /could not be read/i.test(problem)));
    const fallback = backing?.report?.mode === "localstorage" ? storageNotice || backing.report.reason || "Python primary storage could not be opened." : null;
    const error = unreadable ? problem : backing?.error?.()?.message ?? fallback;
    return { data: structuredClone(s.data), readOnly, problem, error, storageNotice: storageNotice ?? null };
  }

  async function applyBackupText(text) {
    await prepare();
    const s = st();
    if (!ctx.writable() || s.readOnly()) throw Error("Python saving is disabled in this tab (read-only or another tab active).");
    await backing?.flush?.();
    if (backing?.error?.()) throw Error(backing.error().message ?? String(backing.error()));
    if (s.problem() && !s.readOnly()) throw Error(s.problem());
    const before = structuredClone(s.data);
    let mutated = false;
    try {
      const report = mergeBackup(s, text);
      mutated = true;
      await backing?.flush?.();
      if (backing?.error?.()) throw Error(backing.error().message ?? String(backing.error()));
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
    return pendingPythonSessionDraft(globalThis.sessionStorage, backing ? st() : null);
  }

  function saveStatus() {
    if (!backing) return { state: "loading", text: "Opening your saved Python work." };
    const s = st();
    const err = backing.error?.();
    if (err) return { state: "notsaved", text: "Not saved: " + (err.message ?? err) };
    if (s.readOnly()) {
      const problem = s.problem();
      if (problem && /could not be read/i.test(problem)) return { state: "storage-error", text: "Storage error: " + problem };
      return { state: "readonly", text: problem ?? "Read-only - saving is paused in this tab." };
    }
    if (s.problem()) return { state: "notsaved", text: "Not saved: " + s.problem() };
    if (hasUncoveredPythonSessionDraft(globalThis.sessionStorage, s)) {
      return { state: "notsaved", text: "Not saved - Python code kept in this tab only has not been saved to storage yet." };
    }
    return { state: "saved", text: "Saved on this device" };
  }

  async function close() {
    try {
      await preparing;
    } catch {}
    try {
      await backing?.flush?.();
    } catch {}
    try {
      backing?.close?.();
    } catch {}
    const notice = storageNotice;
    backing = null;
    store = null;
    preparing = null;
    storageNotice = null;
    return notice;
  }

  return {
    prepare,
    whenReady: () => prepare(),
    flushPending,
    exportNativeBackup,
    exportCompleteBackup,
    dataSnapshot,
    todaySummary,
    applyBackupText,
    pendingSessionDraft,
    saveStatus,
    storageReport: () => (backing ? { ...(backing.report ?? {}), error: backing.error?.()?.message ?? null } : null),
    rescueHtml: (which) => null,
    statusOf: (id) => status(st(), id),
    close,
  };
}
