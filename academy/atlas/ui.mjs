// ATLAS UI: Module 0 work is saved on this device in a dedicated IndexedDB
// database (atlas/storage.mjs, schema skilltrail.atlas v1). The UI shows
// explicit Saving…/Saved/Read-only/Storage error states, keeps unsaved drafts
// on screen/sessionStorage on failure, and offers native ATLAS export/import
// plus the adapter hooks used by ACADEMY GLOBAL BACKUP V2 (global version 2).
// ATLAS evidence is projected into the durable Skill passport when ATLAS is
// enabled; only confirmed saved attempts are credited, global backup v1 stays
// unchanged without ATLAS, and public activation stays disabled outside the
// explicit local ?atlas=1 development opt-in.

import { whenReleased } from "../pointer.mjs";
import { codeStuckText, missesInARow } from "../next-step.mjs";
import { codeText } from "../code-text.mjs";
import { rescueHtml } from "../rescue.mjs";
import { focusModule, moduleRows } from "../module-path.mjs";
import { practiseAgain } from "./practise-again.mjs";
import { FOUNDATION_LESSONS } from "./foundations-lessons.mjs";
import { ATLAS_MODULES, ATLAS_PROJECTS, ATLAS_SKILLS, ATLAS_WORK_ITEMS, ATLAS_ROADMAP, atlasWorkItem } from "./content.mjs";
import { ATLAS_LIMITS } from "./limits.mjs";
import { renderPreviewDocument } from "./render.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";
import { ATLAS_STATIC_VIEWPORTS, checksForWork } from "./checks.mjs";
import {
  ATLAS_EVIDENCE_POLICY,
  createAtlasAttempt,
  createAtlasHelpEvent,
  outcomeLabel,
  atlasEvidence,
  exportAtlasBackup,
  parseAtlasBackup,
  previewAtlasImportOutcome,
  mergeAtlasBackup,
  serializeAtlasBackup,
  utf8ByteLength,
} from "./contract.mjs";
import { openAtlasStore, createAtlasMemoryStore, latestWorkDate } from "./storage.mjs";
import { isAtlasHosted, isAtlasJsWorkspaceRequested } from "./activation.mjs";
import { createAtlasJsWorkspace } from "./js-workspace.mjs";
import { createFormsWorkspace, isFormsPage } from "./forms-workspace.mjs";
import { getFormsItem, inModuleOrder, modulesToFollow } from "./forms-curriculum.mjs";
import { createLessons, isLessonPage } from "./js-lessons.mjs";
import { zip } from "../python/zip.mjs";
import { takeAway, takeAwayHtml } from "./take-away.mjs";
import { newAtlasJsId, createAtlasJsAttemptFromSummary } from "./js-storage.mjs";
import { getAtlasJsCurriculumItem } from "./js-curriculum-content.mjs";
import { getAtlasJsDomItem } from "./js-dom-curriculum.mjs";
import { longDate, withLastPractised } from "../ui-kit.mjs";

let idCounter = 0;
function newId(prefix) {
  try {
    if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  } catch {}
  idCounter++;
  return `${prefix}-${Date.now()}-${idCounter}`;
}

const DRAFT_KEY = "skilltrail.atlas.draft";
const JS_DRAFT_KEY = "skilltrail.atlas.js.draft";
const JS_PENDING_ASSISTANCE_KEY = "skilltrail.atlas.js.pending-assistance";
// Emergency fallback only when sessionStorage refuses the pending assistance
// event: keeps an unconfirmed solution/hint consultation across reload so it
// cannot silently become an autonomous confirmed proof. Cleared on persistence.
const JS_PENDING_ASSISTANCE_FALLBACK_KEY = "skilltrail.atlas.js.pending-assistance.fallback";

export function createAtlasUI(ctx) {
  if (!ctx || typeof ctx.esc !== "function" || typeof ctx.btn !== "function" || typeof ctx.heading !== "function" || typeof ctx.go !== "function")
    throw Error("ATLAS UI requires esc, btn, heading and go helpers.");
  const esc = ctx.esc;
  const btn = ctx.btn;
  const heading = ctx.heading;
  const go = ctx.go;
  const rerender = typeof ctx.rerender === "function" ? ctx.rerender : () => {};
  const writable = typeof ctx.writable === "function" ? ctx.writable : () => true;

  let store = null;
  let preparing = null;
  let saveSeq = 0;
  let saving = false;
  let lastWriteError = null;
  let timer = null;
  let pendingEdit = null;
  let exporting = false;
  let editSeq = 0;
  // Latest editor text per work item that has not been confirmed as saved in
  // the validated native document. Kept in memory as well as sessionStorage so
  // a rejected/quota/read-only draft is never silently replaced by an older
  // saved version and native export never claims to include it when it does not.
  const unsavedDrafts = new Map();
  const unsavedJsDrafts = new Map();
  // Pending assistance events live in memory even when sessionStorage is
  // unavailable, so an unconfirmed solution/hint can never silently become an
  // autonomous confirmed attempt in this tab.
  const pendingJsAssistanceMemory = new Map();
  let pendingJsEdit = null;
  let jsTimer = null;
  let jsEditSeq = 0;
  const ui = {
    activityId: null,
    note: "",
    stale: {},
    sessionResults: {},
    importPreview: null,
    importError: "",
    importBusy: false,
    backupStatus: "",
    backupStatusKind: "status",
    storageNotice: "",
    codeNote: "",
    versionsOpen: false,
    previewWidth: "full",
  };
  // Experimental JavaScript workspace: only requested on a loopback page with
  // the normal ?atlas=1 opt-in AND the distinct ?atlas-js=1 flag. A missing or
  // invalid Runner configuration disables it cleanly without changing HTML/CSS.
  // Its drafts, revisions, attempts and assistance share the same ATLAS
  // IndexedDB document/transactions through the persistence adapter below.
  const jsRequested = isAtlasJsWorkspaceRequested(globalThis.location);
  // Hosted private QA: same product, but none of the loopback instructions.
  const hosted = isAtlasHosted(globalThis.location);
  let jsWorkspace = null;
  let formsWorkspace = null;
  let lessons = null;
  let renderedPage = null;

  const checkLabelMaps = new Map();
  function checkLabel(workId, checkId) {
    let labels = checkLabelMaps.get(workId);
    if (!labels) {
      labels = new Map(checksForWork(workId).map((c) => [c.id, c.label]));
      labels.set("safe-content", "Safe, supported HTML and CSS");
      checkLabelMaps.set(workId, labels);
    }
    return labels.get(checkId) ?? checkId;
  }

  function readSessionDrafts() {
    try {
      const value = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch {
      return {};
    }
  }
  function writeSessionDrafts(map) {
    try {
      if (Object.keys(map).length) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(map));
      else sessionStorage.removeItem(DRAFT_KEY);
    } catch {}
  }

  // QA-002-style preservation: a read-only tab keeps typed drafts in
  // sessionStorage and the explicit Resume saving here reload restores them as
  // new import revisions once the tab may write.
  function validDraftEdit(edit) {
    return Boolean(edit && atlasWorkItem(edit.id) && typeof edit.html === "string" && typeof edit.css === "string");
  }
  // The time to write on new work of an exercise: now, but never before what
  // it already holds. A device clock that was ahead, then corrected, must not
  // stop anyone from saving.
  function timeFor(id, at = new Date().toISOString()) {
    return latestWorkDate(store?.doc, id, at);
  }

  function noteUnsaved(edit, at = new Date().toISOString()) {
    if (!validDraftEdit(edit)) return 0;
    const seq = Number.isInteger(edit.seq) && edit.seq > 0 ? edit.seq : ++editSeq;
    if (seq > editSeq) editSeq = seq;
    unsavedDrafts.set(edit.id, { html: edit.html, css: edit.css, at: edit.at ?? at, seq });
    return seq;
  }
  function rememberDraft(edit) {
    if (!validDraftEdit(edit)) return;
    const seq = noteUnsaved(edit);
    const drafts = readSessionDrafts();
    drafts[edit.id] = { html: edit.html, css: edit.css, at: edit.at ?? new Date().toISOString(), seq };
    writeSessionDrafts(drafts);
  }
  function forgetSavedDraft(edit) {
    if (!validDraftEdit(edit)) return;
    const seq = Number.isInteger(edit.seq) && edit.seq > 0 ? edit.seq : editSeq;
    const current = unsavedDrafts.get(edit.id);
    if (current && (current.seq ?? 0) <= seq) unsavedDrafts.delete(edit.id);
    const drafts = readSessionDrafts();
    const stored = drafts[edit.id];
    if (stored && (Number(stored.seq) || 0) <= seq) {
      delete drafts[edit.id];
      writeSessionDrafts(drafts);
    }
  }
  function collectUnsavedCandidates() {
    const candidates = new Map();
    for (const [id, d] of Object.entries(readSessionDrafts())) {
      if (!atlasWorkItem(id) || typeof d?.html !== "string" || typeof d?.css !== "string") continue;
      candidates.set(id, { html: d.html, css: d.css, at: typeof d.at === "string" ? d.at : "", seq: Number(d.seq) || 0 });
    }
    for (const [id, d] of unsavedDrafts) {
      if (!atlasWorkItem(id)) continue;
      candidates.set(id, { ...d });
    }
    if (validDraftEdit(pendingEdit)) {
      candidates.set(pendingEdit.id, { html: pendingEdit.html, css: pendingEdit.css, at: pendingEdit.at ?? "", seq: pendingEdit.seq ?? 0 });
    }
    return candidates;
  }
  function uncoveredUnsavedDrafts() {
    if (!store) return [];
    const uncovered = [];
    for (const [id, draft] of collectUnsavedCandidates()) {
      const saved = store.getDraft(id);
      if (!saved || saved.html !== draft.html || saved.css !== draft.css) uncovered.push({ id, ...draft });
    }
    return uncovered;
  }

  // --- JavaScript Module 2 persistence helpers (same shell lifecycle) -------
  const getAnyJsItem = (id) => getAtlasJsCurriculumItem(id) ?? getAtlasJsDomItem(id);
  function readSessionMap(key) {
    try {
      const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch {
      return {};
    }
  }
  function writeSessionMap(key, map) {
    try {
      if (Object.keys(map).length) sessionStorage.setItem(key, JSON.stringify(map));
      else sessionStorage.removeItem(key);
    } catch {}
  }
  function sessionPendingJsAssistance() {
    try {
      const value = JSON.parse(sessionStorage.getItem(JS_PENDING_ASSISTANCE_KEY) ?? "null");
      return Array.isArray(value) ? value.filter((e) => e && typeof e === "object" && typeof e.id === "string") : [];
    } catch {
      return [];
    }
  }
  function fallbackPendingJsAssistance() {
    try {
      const value = JSON.parse(localStorage.getItem(JS_PENDING_ASSISTANCE_FALLBACK_KEY) ?? "null");
      return Array.isArray(value) ? value.filter((e) => e && typeof e === "object" && typeof e.id === "string") : [];
    } catch {
      return [];
    }
  }
  function pendingJsAssistanceEvents() {
    const byId = new Map();
    for (const event of sessionPendingJsAssistance()) byId.set(event.id, event);
    for (const event of fallbackPendingJsAssistance()) byId.set(event.id, event);
    for (const [id, event] of pendingJsAssistanceMemory) byId.set(id, event);
    return [...byId.values()];
  }
  function readPendingJsAssistance() {
    return pendingJsAssistanceEvents();
  }
  function writePendingJsAssistance(list) {
    try {
      if (list.length) sessionStorage.setItem(JS_PENDING_ASSISTANCE_KEY, JSON.stringify(list));
      else sessionStorage.removeItem(JS_PENDING_ASSISTANCE_KEY);
      return true;
    } catch {
      return false;
    }
  }
  function writeFallbackPendingJsAssistance(list) {
    try {
      if (list.length) localStorage.setItem(JS_PENDING_ASSISTANCE_FALLBACK_KEY, JSON.stringify(list));
      else localStorage.removeItem(JS_PENDING_ASSISTANCE_FALLBACK_KEY);
      return true;
    } catch {
      return false;
    }
  }
  function rememberPendingJsAssistance(event) {
    pendingJsAssistanceMemory.set(event.id, event);
    const list = sessionPendingJsAssistance();
    if (!list.some((entry) => entry.id === event.id)) list.push(event);
    if (!writePendingJsAssistance(list)) {
      const fallback = fallbackPendingJsAssistance();
      if (!fallback.some((entry) => entry.id === event.id)) fallback.push(event);
      writeFallbackPendingJsAssistance(fallback);
    }
  }
  function forgetPendingJsAssistance(eventId) {
    pendingJsAssistanceMemory.delete(eventId);
    const list = sessionPendingJsAssistance();
    const next = list.filter((entry) => entry.id !== eventId);
    if (next.length !== list.length) writePendingJsAssistance(next);
    const fallback = fallbackPendingJsAssistance();
    const nextFallback = fallback.filter((entry) => entry.id !== eventId);
    if (nextFallback.length !== fallback.length) writeFallbackPendingJsAssistance(nextFallback);
  }
  function retryPendingJsAssistanceSession() {
    const list = sessionPendingJsAssistance();
    const ids = new Set(list.map((event) => event.id));
    let changed = false;
    for (const event of fallbackPendingJsAssistance()) {
      if (!ids.has(event.id)) {
        list.push(event);
        ids.add(event.id);
        changed = true;
      }
    }
    for (const [id, event] of pendingJsAssistanceMemory) {
      if (!ids.has(id)) {
        list.push(event);
        ids.add(id);
        changed = true;
      }
    }
    if (changed && writePendingJsAssistance(list)) {
      writeFallbackPendingJsAssistance([]);
    } else if (fallbackPendingJsAssistance().length) {
      const fallback = fallbackPendingJsAssistance();
      const fallbackIds = new Set(fallback.map((event) => event.id));
      let changedFallback = false;
      for (const event of list) {
        if (!fallbackIds.has(event.id)) {
          fallback.push(event);
          fallbackIds.add(event.id);
          changedFallback = true;
        }
      }
      if (changedFallback) writeFallbackPendingJsAssistance(fallback);
    }
    return list;
  }
  function confirmedJsAssistanceIds() {
    const js = store?.confirmedView?.().javascript;
    return new Set([...(js?.assistanceEvents ?? []), ...(js?.module3?.assistanceEvents ?? [])].map((event) => event.id));
  }
  function validJsDraftEdit(edit) {
    return Boolean(edit && getAnyJsItem(edit.id) && typeof edit.code === "string" && edit.code.length <= ATLAS_LIMITS.jsCodeChars);
  }
  function noteUnsavedJs(edit, at = new Date().toISOString()) {
    if (!validJsDraftEdit(edit)) return 0;
    const seq = Number.isInteger(edit.seq) && edit.seq > 0 ? edit.seq : ++jsEditSeq;
    if (seq > jsEditSeq) jsEditSeq = seq;
    const existing = unsavedJsDrafts.get(edit.id);
    // Never let an older in-flight write overwrite a newer typed draft.
    if (existing && (existing.seq ?? 0) > seq) return seq;
    unsavedJsDrafts.set(edit.id, { code: edit.code, at: edit.at ?? at, seq });
    return seq;
  }
  function rememberJsDraft(edit) {
    if (!validJsDraftEdit(edit)) return;
    const seq = noteUnsavedJs(edit);
    const drafts = readSessionMap(JS_DRAFT_KEY);
    const stored = drafts[edit.id];
    if (stored && (Number(stored.seq) || 0) > seq) return;
    drafts[edit.id] = { code: edit.code, at: edit.at ?? new Date().toISOString(), seq };
    writeSessionMap(JS_DRAFT_KEY, drafts);
  }
  function forgetSavedJsDraft(edit) {
    if (!validJsDraftEdit(edit)) return;
    const seq = Number.isInteger(edit.seq) && edit.seq > 0 ? edit.seq : jsEditSeq;
    const current = unsavedJsDrafts.get(edit.id);
    if (current && (current.seq ?? 0) <= seq) unsavedJsDrafts.delete(edit.id);
    const drafts = readSessionMap(JS_DRAFT_KEY);
    const stored = drafts[edit.id];
    if (stored && (Number(stored.seq) || 0) <= seq) {
      delete drafts[edit.id];
      writeSessionMap(JS_DRAFT_KEY, drafts);
    }
  }
  function collectUnsavedJsCandidates() {
    const candidates = new Map();
    for (const [id, d] of Object.entries(readSessionMap(JS_DRAFT_KEY))) {
      if (!getAnyJsItem(id) || typeof d?.code !== "string") continue;
      candidates.set(id, { code: d.code, at: typeof d.at === "string" ? d.at : "", seq: Number(d.seq) || 0 });
    }
    for (const [id, d] of unsavedJsDrafts) {
      if (!getAnyJsItem(id)) continue;
      candidates.set(id, { ...d });
    }
    if (validJsDraftEdit(pendingJsEdit)) {
      candidates.set(pendingJsEdit.id, { code: pendingJsEdit.code, at: pendingJsEdit.at ?? "", seq: pendingJsEdit.seq ?? 0 });
    }
    return candidates;
  }
  function uncoveredUnsavedJsDrafts() {
    if (!store) return [];
    const uncovered = [];
    for (const [id, draft] of collectUnsavedJsCandidates()) {
      const saved = store.getJsDraft(id);
      if (!saved || saved.code !== draft.code) uncovered.push({ id, ...draft });
    }
    return uncovered;
  }
  function loadSessionJsMaps() {
    for (const [id, d] of Object.entries(readSessionMap(JS_DRAFT_KEY))) {
      if (!getAnyJsItem(id) || typeof d?.code !== "string" || d.code.length > ATLAS_LIMITS.jsCodeChars) continue;
      const seq = Number(d.seq) || 0;
      if (seq > jsEditSeq) jsEditSeq = seq;
      if (!unsavedJsDrafts.has(id) || (unsavedJsDrafts.get(id).seq ?? 0) < seq) {
        unsavedJsDrafts.set(id, { code: d.code, at: typeof d.at === "string" ? d.at : new Date().toISOString(), seq });
      }
    }
  }

  function keepDraft() {
    if (!store) {
      if (renderedPage === "atlas:js") jsWorkspace.keepDraft();
      return;
    }
    const drafts = readSessionDrafts();
    let changed = false;
    const id = ui.activityId;
    if (id && atlasWorkItem(id)) {
      const h = document.getElementById("atlasHtml");
      const c = document.getElementById("atlasCss");
      if (h && c) {
        drafts[id] = { html: h.value, css: c.value, at: new Date().toISOString(), seq: ++editSeq };
        changed = true;
      } else {
        const saved = store.getDraft(id);
        if (saved) {
          drafts[id] = { html: saved.html, css: saved.css, at: saved.updatedAt, seq: ++editSeq };
          changed = true;
        }
      }
    }
    if (pendingEdit) {
      drafts[pendingEdit.id] = { html: pendingEdit.html, css: pendingEdit.css, at: new Date().toISOString(), seq: pendingEdit.seq ?? ++editSeq };
      changed = true;
    }
    if (changed) writeSessionDrafts(drafts);
    try {
      retryPendingJsAssistanceSession();
    } catch {}
    if (renderedPage === "atlas:js") jsWorkspace.keepDraft();
    formsWorkspace?.keepDraft();
  }

  async function restoreDraft() {
    const drafts = readSessionDrafts();
    for (const [id, d] of Object.entries(drafts)) {
      if (!atlasWorkItem(id) || typeof d?.html !== "string" || typeof d?.css !== "string") continue;
      const seq = Number(d.seq) || 0;
      if (seq > editSeq) editSeq = seq;
      if (!unsavedDrafts.has(id)) unsavedDrafts.set(id, { html: d.html, css: d.css, at: typeof d.at === "string" ? d.at : new Date().toISOString(), seq });
    }
    if (!store || !store.canWrite()) return;
    const ids = Object.keys(drafts);
    let savedAny = false;
    let failed = false;
    let failureError = null;
    for (const id of ids) {
      const d = drafts[id];
      if (!atlasWorkItem(id) || typeof d?.html !== "string" || typeof d?.css !== "string") {
        delete drafts[id];
        continue;
      }
      const res = await store.saveDraft(id, d.html, d.css, "import", { at: timeFor(id) });
      if (res.ok) {
        delete drafts[id];
        savedAny = true;
        const current = unsavedDrafts.get(id);
        if (current && (current.seq ?? 0) <= (Number(d.seq) || 0)) unsavedDrafts.delete(id);
      } else {
        failed = true;
        failureError = res.error ?? failureError;
        const seq = Number(d.seq) || 0;
        unsavedDrafts.set(id, { html: d.html, css: d.css, at: typeof d.at === "string" ? d.at : new Date().toISOString(), seq });
      }
    }
    writeSessionDrafts(drafts);
    if (failed && failureError) lastWriteError = failureError;
    if (savedAny) ui.storageNotice = failed ? "Some ATLAS work typed while read-only was saved as new revisions; the rest could not be saved yet and is kept in this tab." : "The ATLAS work you typed while this tab was read-only was saved as a new revision.";
    else if (failed) ui.storageNotice = "ATLAS work typed while read-only could not be saved yet. It is still kept in this tab: reload once more to try again.";
    // Pending JavaScript drafts typed while read-only or after a storage
    // failure are replayed as new import revisions once this tab can write.
    const jsDrafts = readSessionMap(JS_DRAFT_KEY);
    let jsSavedAny = false;
    let jsFailed = false;
    let jsFailureError = null;
    for (const id of Object.keys(jsDrafts)) {
      const d = jsDrafts[id];
      if (!getAnyJsItem(id) || typeof d?.code !== "string" || d.code.length > ATLAS_LIMITS.jsCodeChars) {
        delete jsDrafts[id];
        continue;
      }
      const saved = store.getJsDraft(id);
      if (saved && saved.code === d.code) {
        delete jsDrafts[id];
        const current = unsavedJsDrafts.get(id);
        if (current && (current.seq ?? 0) <= (Number(d.seq) || 0)) unsavedJsDrafts.delete(id);
        continue;
      }
      const res = await store.saveJsDraft(id, d.code, "import", { at: timeFor(id) });
      if (res.ok) {
        delete jsDrafts[id];
        jsSavedAny = true;
        const current = unsavedJsDrafts.get(id);
        if (current && (current.seq ?? 0) <= (Number(d.seq) || 0)) unsavedJsDrafts.delete(id);
      } else {
        jsFailed = true;
        jsFailureError = res.error ?? jsFailureError;
        const seq = Number(d.seq) || 0;
        unsavedJsDrafts.set(id, { code: d.code, at: typeof d.at === "string" ? d.at : new Date().toISOString(), seq });
      }
    }
    writeSessionMap(JS_DRAFT_KEY, jsDrafts);
    const pendingAssistance = readPendingJsAssistance();
    let assistanceFailed = false;
    for (const event of pendingAssistance) {
      if (confirmedJsAssistanceIds().has(event.id)) {
        forgetPendingJsAssistance(event.id);
        continue;
      }
      const res = await store.addJsAssistanceEvent(event);
      if (res.ok) forgetPendingJsAssistance(event.id);
      else assistanceFailed = true;
    }
    if (jsFailed && jsFailureError) lastWriteError = jsFailureError;
    else if (assistanceFailed && store.error()) lastWriteError = store.error();
    if (jsSavedAny || pendingAssistance.length) {
      const note = jsSavedAny
        ? (jsFailed || assistanceFailed ? " Some JavaScript drafts were saved as new revisions; the rest could not be saved yet and stays in this tab." : " Saved JavaScript drafts typed while read-only or after an interrupted save were restored as new revisions.")
        : "";
      if (note) ui.storageNotice = (ui.storageNotice ? ui.storageNotice + note : note.trim());
    }
  }

  async function initStorage() {
    const canWriteInitially = Boolean(writable());
    try {
      const opened = await openAtlasStore({ writable: canWriteInitially, now: () => new Date().toISOString() });
      store = opened;
      store.onError(() => {
        saving = false;
        updateSaveStatusDom();
        if (document.getElementById("atlasPassport")) rerender();
      });
      loadSessionJsMaps();
      if (canWriteInitially) await restoreDraft();
    } catch (e) {
      store = createAtlasMemoryStore({ problem: e, now: () => new Date().toISOString() });
      ui.storageNotice = e?.message ?? String(e);
      store.onError(() => {
        updateSaveStatusDom();
        if (document.getElementById("atlasPassport")) rerender();
      });
    }
    await formsWorkspace.restoreSession();
    rerender();
    return store;
  }

  function prepare() {
    preparing ??= initStorage();
    return preparing;
  }

  function statusInfo() {
    if (!store) return { state: "loading", text: "Opening your saved ATLAS work…" };
    const err = store.error();
    if (err) {
      if (err.name === "ConflictError") return { state: "read-only", text: "Read-only — " + err.message };
      return { state: "storage-error", text: "Storage error — " + err.message + " Not saved." };
    }
    if (store.readOnly()) return { state: "read-only", text: "Read-only — " + (store.readOnlyReason() ?? "this tab cannot save ATLAS work.") };
    if (lastWriteError) {
      if (lastWriteError.name === "ReadOnlyError") return { state: "read-only", text: "Read-only — " + lastWriteError.message };
      return { state: "storage-error", text: "Storage error — " + lastWriteError.message + " Not saved." };
    }
    if (saving || formsWorkspace?.unsaved()) return { state: "saving", text: "Saving…" };
    if (uncoveredUnsavedDrafts().length || uncoveredUnsavedJsDrafts().length || formsWorkspace?.unsaved()) {
      return { state: "storage-error", text: "Storage error - your newest on-screen draft is not saved in the validated ATLAS native format. Not saved." };
    }
    if (pendingJsAssistanceEvents().some((event) => !confirmedJsAssistanceIds().has(event.id))) {
      return { state: "storage-error", text: "Storage error - unconfirmed JavaScript assistance is kept in this tab and is not saved yet. Not saved." };
    }
    return { state: "saved", text: "Saved on this device." };
  }

  function saveStatusHtml() {
    const info = statusInfo();
    const cls = info.state === "storage-error" || info.state === "read-only" ? "notice" : "tiny muted";
    return `<p class="${cls}" id="atlasSaveStatus" role="status" data-save-state="${esc(info.state)}">${esc(info.text)}</p>`;
  }

  function updateRevisionSummaryDom() {
    const el = document.getElementById("atlasRevisionSummary");
    if (!el || !store || !ui.activityId) return;
    const count = store.revisionsOf(ui.activityId).length;
    el.textContent = `History: ${count} saved version${count === 1 ? "" : "s"}.`;
  }

  function updateSaveStatusDom() {
    updateRevisionSummaryDom();
    const el = document.getElementById("atlasSaveStatus");
    if (!el) return;
    const info = statusInfo();
    el.textContent = info.text;
    el.dataset.saveState = info.state;
    el.className = info.state === "storage-error" || info.state === "read-only" ? "notice" : "tiny muted";
  }

  function storageNoticeHtml() {
    return ui.storageNotice ? `<p class="notice" id="atlasStorageNotice" role="status">${esc(ui.storageNotice)}</p>` : "";
  }

  function trackStoreWrite(promise, edit = null) {
    const seq = ++saveSeq;
    if (store?.canWrite()) {
      saving = true;
      updateSaveStatusDom();
    }
    const tracked = Promise.resolve(promise)
      .then((res) => {
        if (res?.ok) {
          lastWriteError = null;
          if (edit) forgetSavedDraft(edit);
        } else if (res?.error && !store?.error() && res.error.name !== "ReadOnlyError") lastWriteError = res.error;
        if (seq === saveSeq) {
          saving = false;
          updateSaveStatusDom();
        } else if (!res?.ok) updateSaveStatusDom();
        if (res && !res.ok) {
          try {
            if (edit) rememberDraft(edit);
            else keepDraft();
          } catch {}
        }
        // The Skill passport reads confirmed snapshots; refresh it if a write
        // just committed or failed while the passport is the visible page.
        if (document.getElementById("atlasPassport")) rerender();
        return res;
      })
      .catch((e) => {
        lastWriteError = Object.assign(Error(e?.message ?? String(e)), { name: e?.name ?? "AtlasWriteError" });
        saving = false;
        if (edit) rememberDraft(edit);
        updateSaveStatusDom();
        if (document.getElementById("atlasPassport")) rerender();
        return { ok: false, error: lastWriteError };
      });
    return tracked;
  }

  // Earlier versions of an HTML and CSS exercise, latest first.
  function versionsHtml(item) {
    const revisions = store.revisionsOf(item.id).reverse();
    const now = currentEditorDraft(item.id);
    const same = (r) => r.html === now.html && r.css === now.css;
    const when = (at) => new Date(at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
    const kinds = { check: "checked", start: "original code", restore: "restored", import: "imported" };
    const rows = revisions.slice(0, 10).map((r) => `<li>${esc(when(r.at))}${kinds[r.kind] ? `, ${kinds[r.kind]}` : ""} ${same(r) ? '<span class="tiny muted">on screen</span>' : `<button type="button" class="linkish" data-action="atlas-version-${esc(r.id)}">Restore</button>`}</li>`).join("");
    const off = writable() && store.canWrite() ? "" : " disabled";
    // Drawing the page again never closes what the learner opened.
    const shown = document.getElementById("atlasVersions");
    const open = shown?.dataset.work === item.id ? shown.open : ui.versionsOpen;
    return `<details class="pydocs" id="atlasVersions" data-work="${esc(item.id)}"${open ? " open" : ""}><summary id="atlasRevisionSummary">History: ${revisions.length} saved version${revisions.length === 1 ? "" : "s"}.</summary>${rows ? `<ul class="forms-list">${rows}</ul>` : ""}<div class="actions"><button type="button" class="btn" data-action="atlas-start"${off}>Start again from the original code</button></div></details>`;
  }
  // Puts another version in the editors, only once the current one is saved.
  async function replaceDraft(id, next, kind, note) {
    const say = (text) => {
      ui.codeNote = text;
      if (ui.activityId === id && renderedPage === `atlas:work:${id}`) go(`atlas:work:${id}`, "#atlasCodeNote");
      ui.codeNote = "";
    };
    const now = currentEditorDraft(id);
    const saved = store.getDraft(id);
    if (timer) clearTimeout(timer);
    timer = null;
    pendingEdit = null;
    const seq = ++editSeq;
    if (now.html === next.html && now.css === next.css) return say("This code is already on screen.");
    if (!saved || saved.html !== now.html || saved.css !== now.css) {
      const at = timeFor(id);
      const edit = { id, ...now, seq, at };
      noteUnsaved(edit, at);
      const kept = await trackStoreWrite(store.saveDraft(id, now.html, now.css, "manual", { at }), edit);
      if (!kept?.ok) return say("Your code could not be saved, so nothing was replaced.");
    } else {
      // The automatic save may still be on its way, or have failed.
      await store.flush();
      if (!store.canWrite()) return say("Your code could not be saved, so nothing was replaced.");
    }
    if (editSeq !== seq) return say("You typed something new, so nothing was replaced.");
    const at = timeFor(id);
    const edit = { id, ...next, seq: ++editSeq, at };
    noteUnsaved(edit, at);
    ui.stale[id] = Boolean(latestAttempt(id));
    const done = await trackStoreWrite(store.saveDraft(id, next.html, next.css, kind, { at }), edit);
    ui.versionsOpen = true;
    for (const [field, text] of [["atlasHtml", next.html], ["atlasCss", next.css]]) {
      const el = document.getElementById(field);
      if (el && ui.activityId === id && editSeq === edit.seq) el.value = text;
    }
    say(done?.ok ? note : "The code on screen changed but could not be saved. Your earlier version is in the history.");
  }

  function flushPendingEdit(kind = "autosave") {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (!pendingEdit || !store) return null;
    const edit = pendingEdit;
    pendingEdit = null;
    const promise = store.saveDraft(edit.id, edit.html, edit.css, kind, { at: timeFor(edit.id) });
    const tracked = trackStoreWrite(promise, edit);
    return tracked;
  }

  function updateJsPersistenceViews() {
    if (typeof document === "undefined") return;
    whenReleased("atlas-saved-lists", () => {
      if (jsWorkspace && typeof jsWorkspace.refreshStorageViews === "function") jsWorkspace.refreshStorageViews();
      lessons?.refreshStorageViews();
    });
  }

  function trackJsWrite(promise, edit = null, { kind = "autosave" } = {}) {
    const seq = ++saveSeq;
    if (store?.canWrite()) {
      saving = true;
      updateSaveStatusDom();
    }
    const tracked = Promise.resolve(promise)
      .then((res) => {
        if (res?.ok) {
          lastWriteError = null;
          if (kind === "assistance" && edit?.eventId) forgetPendingJsAssistance(edit.eventId);
          if (edit && typeof edit.code === "string") forgetSavedJsDraft(edit);
        } else if (res?.error && !store?.error() && res.error.name !== "ReadOnlyError") {
          lastWriteError = res.error;
        }
        if (seq === saveSeq) {
          saving = false;
          updateSaveStatusDom();
        } else if (!res?.ok) updateSaveStatusDom();
        if (res && !res.ok && edit && typeof edit.code === "string") {
          try {
            rememberJsDraft(edit);
          } catch {}
        }
        updateSaveStatusDom();
        updateJsPersistenceViews();
        return res;
      })
      .catch((e) => {
        lastWriteError = Object.assign(Error(e?.message ?? String(e)), { name: e?.name ?? "AtlasWriteError" });
        saving = false;
        if (edit && typeof edit.code === "string") {
          try {
            rememberJsDraft(edit);
          } catch {}
        }
        updateSaveStatusDom();
        updateJsPersistenceViews();
        return { ok: false, error: lastWriteError };
      });
    return tracked;
  }

  function flushPendingJsDraft(kind = "autosave") {
    if (jsTimer) {
      clearTimeout(jsTimer);
      jsTimer = null;
    }
    if (!pendingJsEdit || !store) return Promise.resolve(null);
    const edit = pendingJsEdit;
    pendingJsEdit = null;
    const at = timeFor(edit.id, edit.at);
    return trackJsWrite(store.saveJsDraft(edit.id, edit.code, kind, { at }), edit, { kind });
  }

  function saveJsDraftNow(activityId, code, kind = "manual", { at = timeFor(activityId) } = {}) {
    if (!store) return Promise.resolve({ ok: false, error: Object.assign(Error("ATLAS storage is not ready."), { name: "AtlasStorageUnavailableError" }) });
    if (jsTimer) {
      clearTimeout(jsTimer);
      jsTimer = null;
    }
    if (pendingJsEdit && pendingJsEdit.id === activityId) pendingJsEdit = null;
    const edit = { id: activityId, code, seq: ++jsEditSeq, at };
    noteUnsavedJs(edit, at);
    rememberJsDraft(edit);
    const promise = store.saveJsDraft(activityId, code, kind, { at });
    return trackJsWrite(promise, edit, { kind });
  }

  function scheduleJsDraft(activityId, code) {
    if (!store) return;
    const at = timeFor(activityId);
    const edit = { id: activityId, code, seq: ++jsEditSeq, at };
    pendingJsEdit = edit;
    noteUnsavedJs(edit, at);
    rememberJsDraft(edit);
    if (store.readOnly() || store.error() || !writable() || !store.canWrite()) {
      pendingJsEdit = null;
      const promise = store.saveJsDraft(activityId, code, "autosave", { at });
      trackJsWrite(promise, edit, { kind: "autosave" });
      updateSaveStatusDom();
      return;
    }
    ++saveSeq;
    saving = true;
    updateSaveStatusDom();
    if (jsTimer) clearTimeout(jsTimer);
    jsTimer = setTimeout(() => {
      jsTimer = null;
      if (!pendingJsEdit) return;
      const pending = pendingJsEdit;
      pendingJsEdit = null;
      trackJsWrite(store.saveJsDraft(pending.id, pending.code, "autosave", { at: timeFor(pending.id, pending.at) }), pending, { kind: "autosave" });
    }, 350);
  }

  async function replaceJsDraft(activityId, previousCode, nextCode, nextKind) {
    if (!store) return { ok: false, error: Error("ATLAS storage is not ready.") };
    if (!writable() || store.readOnly() || store.error() || !store.canWrite()) {
      return { ok: false, error: store.error() ?? store.readOnlyReason() ?? "this tab cannot write ATLAS work" };
    }
    if (jsTimer) {
      clearTimeout(jsTimer);
      jsTimer = null;
    }
    if (pendingJsEdit && pendingJsEdit.id === activityId) pendingJsEdit = null;
    // Internal starter/restore writes must never erase a newer typed draft
    // that arrives while an earlier preservation write is still in flight.
    let ownSeq = jsEditSeq;
    const writeInternal = (code, kind) => {
      const at = timeFor(activityId);
      const seq = ++jsEditSeq;
      ownSeq = seq;
      const edit = { id: activityId, code, seq, at };
      noteUnsavedJs(edit, at);
      rememberJsDraft(edit);
      return trackJsWrite(store.saveJsDraft(activityId, code, kind, { at }), edit, { kind });
    };
    const superseded = () => jsEditSeq > ownSeq || Boolean(pendingJsEdit && pendingJsEdit.id === activityId);
    const saved = store.getJsDraft(activityId);
    if (previousCode !== nextCode && (!saved || saved.code !== previousCode)) {
      const preserved = await writeInternal(previousCode, "manual");
      if (!preserved?.ok) return preserved;
    } else {
      // The automatic save may still be on its way, or have failed.
      await store.flush();
    }
    if (superseded()) return { ok: true, superseded: true };
    const replaced = store.canWrite() ? await writeInternal(nextCode, nextKind) : { ok: false, error: store.error() };
    // Not saved: the learner's own code stays the one in hand.
    if (!replaced?.ok && !superseded()) jsPersistence.rememberCurrentDraft(activityId, previousCode);
    return replaced;
  }

  async function flushPendingJsAssistance() {
    let failure = null;
    for (const event of pendingJsAssistanceEvents()) {
      if (confirmedJsAssistanceIds().has(event.id)) {
        forgetPendingJsAssistance(event.id);
        continue;
      }
      const res = await store.addJsAssistanceEvent(event);
      if (res?.ok) {
        forgetPendingJsAssistance(event.id);
        lastWriteError = null;
      } else {
        failure = res?.error ?? store.error() ?? Error("ATLAS JavaScript assistance event could not be saved.");
        break;
      }
    }
    if (failure) {
      lastWriteError = failure;
      updateSaveStatusDom();
      updateJsPersistenceViews();
      return { ok: false, error: failure };
    }
    return { ok: true };
  }

  async function persistJsEvaluation({ item, code, summary, assistanceEventIds }) {
    if (!store) return { ok: false, error: Object.assign(Error("ATLAS storage is not ready."), { name: "AtlasStorageUnavailableError" }) };
    if (jsTimer) {
      clearTimeout(jsTimer);
      jsTimer = null;
    }
    // Persist any unconfirmed help first. If assistance cannot be confirmed,
    // refuse to save the attempt: an assisted attempt must never silently
    // become an autonomous confirmed proof.
    if (pendingJsAssistanceEvents().length) {
      const flushed = await flushPendingJsAssistance();
      if (!flushed.ok) return { ok: false, error: flushed.error };
    }
    const confirmedAssistance = confirmedJsAssistanceIds();
    const missingAssistance = assistanceEventIds.filter((eventId) => !confirmedAssistance.has(eventId));
    if (missingAssistance.length) {
      const error = Object.assign(Error("JavaScript assistance history is not confirmed in storage; the evaluation was not saved as an independent or confirmed proof. Reload after storage recovers and try again."), { name: "AtlasAssistanceUnconfirmedError" });
      lastWriteError = error;
      updateSaveStatusDom();
      updateJsPersistenceViews();
      return { ok: false, error };
    }
    const at = timeFor(item.id);
    const codeRevisionId = newAtlasJsId("atlas-js-revision");
    const attemptId = newId("atlas-js-attempt");
    let attempt;
    try {
      attempt = createAtlasJsAttemptFromSummary(summary, { id: attemptId, at, codeRevisionId, assistanceEventIds });
    } catch (e) {
      const error = Object.assign(Error(e?.message ?? String(e)), { name: e?.name && e.name !== "Error" ? e.name : "AtlasValidationError" });
      lastWriteError = error;
      updateSaveStatusDom();
      updateJsPersistenceViews();
      return { ok: false, error };
    }
    if (pendingJsEdit && pendingJsEdit.id === item.id && pendingJsEdit.code === code) pendingJsEdit = null;
    const edit = { id: item.id, code, seq: ++jsEditSeq, at };
    noteUnsavedJs(edit, at);
    rememberJsDraft(edit);
    const promise = store.saveJsCheck({ activityId: item.id, code, attempt, at });
    return trackJsWrite(promise, edit, { kind: "check" }).then((res) => ({
      ...res,
      ...(res?.detail ?? {}),
      attemptId: res?.ok ? attemptId : null,
      codeRevisionId,
    }));
  }

  function persistJsAssistance(event) {
    if (!store) return Promise.resolve({ ok: false, error: Object.assign(Error("ATLAS storage is not ready."), { name: "AtlasStorageUnavailableError" }) });
    rememberPendingJsAssistance(event);
    const edit = { eventId: event.id };
    const promise = store.addJsAssistanceEvent(event);
    return trackJsWrite(promise, edit, { kind: "assistance" }).then((res) => {
      if (!res?.ok && res?.error) lastWriteError = res.error;
      return res;
    });
  }

  function setJsPreference(lastActivityId, moduleId = undefined) {
    if (!store) return Promise.resolve({ ok: false, error: Error("ATLAS storage is not ready.") });
    const scope = moduleId ?? (typeof lastActivityId === "string" ? (getAtlasJsCurriculumItem(lastActivityId) ? "module2" : "module3") : undefined);
    return trackJsWrite(store.setJsPreference({ lastActivityId, scope }), null, { kind: "preference" });
  }

  const jsPersistence = {
    ready: () => Boolean(store),
    canWriteNow: () => Boolean(store && writable() && !store.readOnly() && !store.error() && store.canWrite()),
    now: () => new Date().toISOString(),
    newId: (prefix) => newId(prefix),
    getDraft(activityId) {
      const unsaved = unsavedJsDrafts.get(activityId);
      if (unsaved && typeof unsaved.code === "string") return { code: unsaved.code, updatedAt: unsaved.at };
      const saved = store?.getJsDraft?.(activityId);
      return saved ? { code: saved.code, updatedAt: saved.updatedAt } : null;
    },
    getConfirmedJs() {
      const snapshot = store?.confirmedView?.() ?? (store?.doc ? structuredClone(store.doc) : null);
      return snapshot?.javascript ?? null;
    },
    getAssistanceEvents(moduleId = "all") {
      const events = moduleId === "module2"
        ? (store?.jsAssistanceEvents?.("module2") ?? [])
        : moduleId === "module3"
          ? (store?.jsAssistanceEvents?.("module3") ?? [])
          : [...(store?.jsAssistanceEvents?.("module2") ?? []), ...(store?.jsAssistanceEvents?.("module3") ?? [])];
      for (const pending of readPendingJsAssistance()) {
        if (!events.some((event) => event.id === pending.id)) events.push(pending);
      }
      return events;
    },
    getPreferences(moduleId = "module2") {
      return store?.jsPreferences?.(moduleId) ?? { lastActivityId: null };
    },
    statusHtml: () => saveStatusHtml(),
    storageNoticeHtml: () => storageNoticeHtml(),
    updateStatusDom: () => updateSaveStatusDom(),
    scheduleDraft: scheduleJsDraft,
    flushPendingDraft: flushPendingJsDraft,
    rememberCurrentDraft(activityId, code) {
      if (!validJsDraftEdit({ id: activityId, code })) return;
      const edit = { id: activityId, code, seq: ++jsEditSeq, at: new Date().toISOString() };
      noteUnsavedJs(edit, edit.at);
      rememberJsDraft(edit);
    },
    saveDraftNow: saveJsDraftNow,
    replaceDraft: replaceJsDraft,
    persistEvaluation: persistJsEvaluation,
    persistAssistance: persistJsAssistance,
    setPreference: setJsPreference,
    resumeGuard() {
      const unresolved = pendingJsAssistanceEvents().filter((event) => !confirmedJsAssistanceIds().has(event.id));
      if (!unresolved.length) return { ok: true };
      const durableIds = new Set([...sessionPendingJsAssistance(), ...fallbackPendingJsAssistance()].map((event) => event.id));
      if (unresolved.some((event) => !durableIds.has(event.id))) {
        return {
          ok: false,
          reason: "A solution or hint consultation could not be saved to sessionStorage. Reloading now could lose it and allow an assisted attempt to be recorded as independent. Keep this tab open and free storage before resuming.",
        };
      }
      return { ok: true };
    },
    getStorageInfo: () => (store?.storageInfo?.() ?? null),
  };

  jsWorkspace = createAtlasJsWorkspace({
    esc,
    btn,
    heading,
    go,
    rerender,
    requested: jsRequested,
    hosted,
    isVisible: typeof ctx.isAtlasPage === "function" ? ctx.isAtlasPage : () => true,
    persistence: jsPersistence,
  });

  lessons = createLessons({
    esc,
    btn,
    go,
    requested: jsRequested,
    persistence: jsPersistence,
    statusHtml: () => saveStatusHtml() + storageNoticeHtml(),
    moduleEndHtml,
  });

  formsWorkspace = createFormsWorkspace({
    esc,
    btn,
    go,
    requested: jsRequested,
    store: () => store,
    track: (promise) => trackStoreWrite(promise),
    statusHtml: () => saveStatusHtml() + storageNoticeHtml(),
    statusChanged: () => updateSaveStatusDom(),
    moduleEndHtml,
  });

  // Once the Runner configuration settles, refresh the persisted-work notice
  // in place if it is visible so an unavailable workspace is never offered as
  // a live resume link (and a newly ready workspace is offered honestly).
  jsWorkspace.whenConfigSettled?.().then(() => {
    if (typeof document === "undefined") return;
    const notice = document.getElementById("atlasJsPersistenceNotice");
    if (notice) notice.outerHTML = jsPersistedSummaryHtml();
  });

  function latestAttempt(id) {
    const list = store?.doc.attempts ?? [];
    for (let i = list.length - 1; i >= 0; i--) if (list[i].activityId === id) return list[i];
    return null;
  }

  function helpEventsFor(id, version) {
    return (store?.doc.helpEvents ?? []).filter((e) => e.activityId === id && e.version === version && e.type === "hint");
  }

  function shownHints(id, version) {
    return helpEventsFor(id, version).length;
  }

  function displayDraft(id) {
    const work = atlasWorkItem(id);
    const unsaved = unsavedDrafts.get(id);
    if (work && unsaved && typeof unsaved.html === "string" && typeof unsaved.css === "string") {
      return { html: unsaved.html, css: unsaved.css };
    }
    const saved = store?.getDraft(id);
    return saved ? { html: saved.html, css: saved.css } : { html: work?.starterHtml ?? "", css: work?.starterCss ?? "" };
  }

  function currentEditorDraft(id) {
    const h = document.getElementById("atlasHtml");
    const c = document.getElementById("atlasCss");
    if (ui.activityId === id && h && c) return { html: h.value, css: c.value };
    return displayDraft(id);
  }

  // The page on screen, with the code of its editor as it is now.
  function takePage() {
    const forms = document.getElementById("formsWorkspace")?.dataset.formsItem;
    const lesson = document.getElementById("lessonWorkspace")?.dataset.lesson;
    const item = forms ? getFormsItem(forms) : lesson ? getAtlasJsDomItem(lesson) : atlasWorkItem(ui.activityId);
    if (!item) return;
    const { name, files } = takeAway(item, forms ? document.getElementById("formsCode").value : lesson ? document.getElementById("atlasJsCode").value : currentEditorDraft(item.id));
    downloadText(name, zip(files), "application/zip");
  }

  function downloadText(filename, text, type = "application/json") {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importPreviewHtml() {
    if (ui.importError) return `<p class="notice" id="atlasImportError" role="alert"><strong>Nothing imported:</strong> ${esc(ui.importError)}</p>`;
    if (!ui.importPreview) return "";
    const { fileName, size, backup, preview } = ui.importPreview;
    const conflictsText = preview.conflicts
      .slice(0, 8)
      .map((c) => `${c.kind}${c.workId ? " " + c.workId : ""}${c.id ? " " + c.id : ""}`)
      .join("; ");
    const canImport = Boolean(store && !ui.importBusy && store.canWrite() && !store.readOnly() && !store.error());
    const actionText = ui.importBusy
      ? '<span class="tag">Importing…</span>'
      : canImport
        ? btn(`Import ${preview.totals.added} item${preview.totals.added === 1 ? "" : "s"}`, "atlas-import-confirm", true) + btn("Cancel", "atlas-import-cancel")
        : `<span class="tiny">${store?.readOnly() ? "This tab is read-only (another tab is active). Reload it before importing." : store?.error() ? "Storage error — importing is unavailable in this tab." : "Nothing to import."}</span>`;
    return `<div id="atlasImportBox" role="status">
  <p class="tiny"><strong>${esc(fileName)}</strong> · ATLAS backup v${backup.version} · exported ${esc(longDate(backup.exportedAt))} · ${Number(size).toLocaleString("en-GB")} bytes</p>
  <p><strong>${preview.totals.added} new record${preview.totals.added === 1 ? "" : "s"}</strong> to add · ${preview.totals.duplicates} already here · ${preview.totals.conflicts} conflict${preview.totals.conflicts === 1 ? "" : "s"} (your current versions will be kept)${preview.dropped ? ` · ${preview.dropped} old revision${preview.dropped === 1 ? "" : "s"} would exceed the history cap` : ""}.</p>
  <p class="tiny">Drafts: ${preview.drafts.added} new, ${preview.drafts.duplicates} duplicates, ${preview.drafts.conflicts} conflicts · Revisions: ${preview.revisions.added} new, ${preview.revisions.duplicates} duplicates, ${preview.revisions.conflicts} conflicts · Attempts: ${preview.attempts.added} new, ${preview.attempts.duplicates} duplicates, ${preview.attempts.conflicts} conflicts · Help: ${preview.helpEvents.added} new, ${preview.helpEvents.duplicates} duplicates, ${preview.helpEvents.conflicts} conflicts${preview.javascript ? ` · JavaScript: ${preview.javascript.drafts.added} draft${preview.javascript.drafts.added === 1 ? "" : "s"}, ${preview.javascript.revisions.added} revision${preview.javascript.revisions.added === 1 ? "" : "s"}, ${preview.javascript.attempts.added} attempt${preview.javascript.attempts.added === 1 ? "" : "s"}, ${preview.javascript.assistanceEvents.added} assistance event${preview.javascript.assistanceEvents.added === 1 ? "" : "s"} new; ${preview.javascript.totals.duplicates} duplicate${preview.javascript.totals.duplicates === 1 ? "" : "s"}; ${preview.javascript.totals.conflicts} conflict${preview.javascript.totals.conflicts === 1 ? "" : "s"}` : ""}${preview.javascript?.module3 && (preview.javascript.module3.totals.added || preview.javascript.module3.totals.duplicates || preview.javascript.module3.totals.conflicts || preview.javascript.module3.dropped) ? ` · Module 3 local history: ${preview.javascript.module3.drafts.added} draft${preview.javascript.module3.drafts.added === 1 ? "" : "s"}, ${preview.javascript.module3.revisions.added} revision${preview.javascript.module3.revisions.added === 1 ? "" : "s"}, ${preview.javascript.module3.attempts.added} attempt${preview.javascript.module3.attempts.added === 1 ? "" : "s"}, ${preview.javascript.module3.assistanceEvents.added} assistance event${preview.javascript.module3.assistanceEvents.added === 1 ? "" : "s"} new; ${preview.javascript.module3.totals.duplicates} duplicate${preview.javascript.module3.totals.duplicates === 1 ? "" : "s"}; ${preview.javascript.module3.totals.conflicts} conflict${preview.javascript.module3.totals.conflicts === 1 ? "" : "s"} (confirmed @5 attempts can credit local skills; historical @4 readable under JSDOM-PASS-001 eligibility; @1/@2/@3 experimental never credited)` : ""}${preview.forms ? ` · Modules 1B, 2B and 4 to 12: ${preview.forms.totals.added} new, ${preview.forms.totals.duplicates} duplicates, ${preview.forms.totals.conflicts} conflicts` : ""}</p>
  ${preview.conflicts.length ? `<p class="tiny"><strong>Conflicts (your current versions are kept):</strong> ${esc(conflictsText)}${preview.conflicts.length > 8 ? "; …" : ""}</p>` : ""}
  <div class="actions">${actionText}</div>
</div>`;
  }

  function jsPersistedSummaryHtml() {
    const js = store?.doc?.javascript;
    if (!js) return "";
    const countContainer = (container) => {
      const safe = container && typeof container === "object" ? container : {};
      return {
        drafts: Object.keys(safe.drafts ?? {}).length,
        revisions: Object.values(safe.revisions ?? {}).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0),
        attempts: Array.isArray(safe.attempts) ? safe.attempts.length : 0,
        assistance: Array.isArray(safe.assistanceEvents) ? safe.assistanceEvents.length : 0,
      };
    };
    const m2 = countContainer(js);
    const m3 = countContainer(js.module3);
    if (!m2.drafts && !m2.revisions && !m2.attempts && !m2.assistance && !m3.drafts && !m3.revisions && !m3.attempts && !m3.assistance) return "";
    const availability = jsWorkspace?.availability?.() ?? { requested: false, ready: false, status: "disabled", reason: "" };
    const reloadTarget = "return to a loopback <code>?atlas=1&amp;atlas-js=1</code> page with a valid local Runner configuration to open the editor again.";
    const reopenText = availability.ready
      ? "Open the experimental JavaScript workspace to continue."
      : availability.requested
        ? availability.status === "loading"
          ? `Checking the local JavaScript Runner configuration before the experimental JavaScript workspace can open; if it remains unavailable, ${reloadTarget}`
          : `The experimental JavaScript workspace is not available in this tab${availability.reason ? ` (${esc(availability.reason)})` : ""}; ${reloadTarget}`
        : "Open <code>?atlas=1&amp;atlas-js=1</code> on loopback to open the JavaScript editor again.";
    if (hosted) {
      if (availability.ready || availability.status === "loading") return ""; // the exercises above show their own progress
      return `<div class="notice" id="atlasJsPersistenceNotice" role="status"><strong>The JavaScript exercises cannot run right now.</strong> Your saved JavaScript work is safe on this device. Reload this page to try again.</div>`;
    }
    const m2Text = `<strong>Saved JavaScript Module 2 work on this device:</strong> ${m2.drafts} draft${m2.drafts === 1 ? "" : "s"}, ${m2.revisions} code revision${m2.revisions === 1 ? "" : "s"}, ${m2.attempts} evaluated attempt${m2.attempts === 1 ? "" : "s"} and ${m2.assistance} assistance event${m2.assistance === 1 ? "" : "s"}.`;
    const m3Text = (m3.drafts || m3.revisions || m3.attempts || m3.assistance)
      ? ` <strong>Saved Module 3 work on this device:</strong> ${m3.drafts} draft${m3.drafts === 1 ? "" : "s"}, ${m3.revisions} code revision${m3.revisions === 1 ? "" : "s"}, ${m3.attempts} evaluated attempt${m3.attempts === 1 ? "" : "s"} and ${m3.assistance} assistance event${m3.assistance === 1 ? "" : "s"}; confirmed @5 Module 3 attempts are local durable practice evidence that can credit demonstrated skills in the Skill passport; historical @4 attempts remain readable under JSDOM-PASS-001 eligibility (a new @5 evaluation may be required for web.js-dom-select.apply), while historical @1/@2/@3 attempts remain experimental history and never credit.`
      : "";
    return `<div class="notice" id="atlasJsPersistenceNotice" role="status">${m2Text}${m3Text} It is kept in the same ATLAS IndexedDB document, preserved even when the JavaScript editor is disabled, and included in native ATLAS v2 and global version 2 backups. ${reopenText} Confirmed @3 Module 2 and @5 Module 3 attempts appear as local practice evidence in the Skill passport; historical @4 Module 3 attempts remain readable under JSDOM-PASS-001 eligibility, and experimental Module 2 @1/@2 and Module 3 @1/@2/@3 history are never credited. All records stay local practice data, not a certificate.</div>`;
  }

  function renderHome() {
    const rowsFor = (module) =>
      ATLAS_WORK_ITEMS.filter((item) => item.moduleId === module.id)
        .map((item) => {
          const latest = latestAttempt(item.id);
          const status = latest ? outcomeLabel(latest.outcome) : "Not checked";
          const badge = item.kind === "project" ? "PROJECT" : "ACTIVITY";
          return `<button class="listrow atlas-row" type="button" data-action="atlas-open-${esc(item.id)}"><span class="labicon" aria-hidden="true">›</span><span class="grow"><strong>${esc(item.title)}</strong><small>${esc(item.summary)}</small></span><span class="status">${badge} · ${esc(status)}</span></button>`;
        })
        .join("");
    const here = nextStep()?.module.number;
    const modulesHtml = ATLAS_MODULES.map(
      (module, number) =>
        `<div class="section" data-atlas-module="${esc(module.id)}"><div class="sectionhead"><h2>${esc(module.title)}</h2><span class="tag">${module.activityIds.length} activities, 1 project</span></div><p class="muted">${esc(module.summary)}</p>${moduleRows("atlas", number, module.activityIds.length + 1, rowsFor(module), number === here)}</div>`,
    ).join("");
    const roadmap = ATLAS_ROADMAP.map((area) => `<li>${esc(area.title)}</li>`).join("");
    const sessionCount = new Set(store.doc.attempts.filter((a) => a.passed).map((a) => a.activityId)).size;
    const backupStatusClass = ui.backupStatusKind === "error" ? "notice" : ui.backupStatusKind === "success" ? "notice" : "tiny muted";
    const recoveryHtml = collectUnsavedCandidates().size
      ? `<div class="actions">${btn("Download raw draft recovery (not a backup)", "atlas-export-recovery")}</div><p class="tiny muted" id="atlasRecoveryHelp">Separate raw recovery: downloads unsaved on-screen draft text as a plain-text file explicitly marked <strong>not a native ATLAS backup</strong>. It cannot be imported as a backup.</p>`
      : "";
    return (
      heading(
        "ATLAS · WEB DEVELOPMENT",
        "Build pages you can explain",
        "Write real HTML, CSS and JavaScript, see what your page does, find your errors and finish complete projects.",
      ) +
      (hosted ? `<div class="notice" id="atlasPrototypeNotice" role="status"><strong>ATLAS is in private testing.</strong> Your work is saved in this browser only. To keep it safe or move it to another device, make a backup. ${btn("Open Backup", "backup")}</div>` :
      `<div class="notice" id="atlasPrototypeNotice" role="status"><strong>Foundation prototype — local only.</strong> Your ATLAS drafts, revision history, attempts and help are saved on this device in a dedicated browser database (IndexedDB). They survive reloads here, but browser data can be cleared, nothing is synced across devices, and backups are not tamper-proof. ATLAS is included in the complete global version 2 backup alongside Finance &amp; Analytics, the Python workspace and preferences, and its evidence is shown in the Skill passport on this device. The global version 1 compatibility export does not include ATLAS. Public activation stays blocked.</div>`) +
      saveStatusHtml() +
      storageNoticeHtml() +
      (store.error()?.name === "AtlasUnreadableError" ? rescueHtml("atlas") : "") +
      pathHtml() +
      formsWorkspace.homeEntryHtml(["0A"], here) +
      modulesHtml +
      formsWorkspace.homeEntryHtml(["1B", "1C"], here) +
      lessons.homeHtml({ 2: formsWorkspace.homeEntryHtml(["2B"], here) }, here) +
      formsWorkspace.homeEntryHtml(null, here) +
      jsPersistedSummaryHtml() +
      jsWorkspace.homeEntryHtml() +
      `<p class="tiny muted" id="atlasSessionSummary">Progress saved on this device: ${sessionCount} of ${ATLAS_WORK_ITEMS.length} work items checked successfully in this browser.</p>` +
      `<div class="section panel" id="atlasBackupPanel"><div class="sectionhead"><h2>Save or restore your ATLAS work</h2></div><p class="muted tiny">This file holds your ATLAS work only: code, history, results and hints. To save everything you do in Academy, open Backup in the menu.</p><div class="actions">${btn(exporting ? "Preparing ATLAS backup…" : "Export my ATLAS work", "atlas-export")}<label class="btn">Import ATLAS work <input type="file" id="atlasImport" accept=".json,application/json"${ui.importBusy ? " disabled" : ""} hidden></label></div><p class="${backupStatusClass}" id="atlasBackupStatus" role="${ui.backupStatusKind === "error" ? "alert" : "status"}">${esc(ui.backupStatus)}</p><div id="atlasImportPreview" role="status" aria-live="polite">${importPreviewHtml()}</div>${recoveryHtml}</div>` +
      `<div class="section grid2"><div class="panel" id="atlasIndependenceNote"><h2>How checks and help work</h2><p>Checks read your code and use your page. The same code always gets the same result. They do not judge taste.</p><p>Each exercise has three hints. A success without a hint counts as <strong>${esc(ATLAS_EVIDENCE_POLICY.independent)}</strong>; after a hint, as <strong>${esc(ATLAS_EVIDENCE_POLICY.withHelp)}</strong>.</p><p class="tiny muted">Results are practice records on this device, not a certificate.</p></div><div class="panel"><h2>What you will practise</h2><ul class="tiny">${roadmap}</ul></div></div>`
    );
  }

  // Every module with its exercises in order, as one path.
  function pathModules() {
    const attempts = store?.doc.attempts ?? [];
    const htmlModules = ATLAS_MODULES.map((module, number) => ({
      number, title: module.title.replace(/^Module \d+ · /, ""),
      items: [...module.activityIds, module.projectId].map((id) => {
        const mine = attempts.filter((a) => a.activityId === id);
        return { id, title: atlasWorkItem(id).title, draftAt: store?.getDraft(id)?.updatedAt ?? null, attemptAt: mine.at(-1)?.at ?? null, lastPassed: Boolean(mine.at(-1)?.passed), passed: mine.some((a) => a.passed), action: "atlas-open-" + id };
      }),
    }));
    return inModuleOrder([...htmlModules, ...lessons.progress(), ...formsWorkspace.progress()]);
  }
  // The unfinished exercise touched last, else the first one not passed.
  function nextStep() {
    const all = pathModules();
    const left = (modules) => modules.flatMap((module) => module.items.map((item) => ({ ...item, module, at: [item.draftAt ?? "", item.attemptAt ?? ""].sort().at(-1) }))).filter((item) => !item.passed);
    const items = left(modulesToFollow(all)).concat(left(all));
    const started = items.filter((item) => item.at).sort((a, b) => (a.at < b.at ? 1 : -1))[0];
    return started ? { ...started, started: true } : items[0] ?? null;
  }
  // After the last exercise of a module: the same step as the ATLAS home page.
  function moduleEndHtml(id) {
    const next = nextStep();
    if (!next || next.id === id) return "";
    return `<div class="module-end"><p>That was the last exercise of this module.</p><div class="actions">${btn(`Next: ${next.title}`, "atlas-next", true)} <span class="tiny muted">Module ${next.module.number}: ${esc(next.module.title)}</span></div></div>`;
  }
  function pathHtml() {
    const next = nextStep();
    const links = pathModules().map((module) => {
      const passed = module.items.filter((item) => item.passed).length;
      return `<li><button type="button" data-action="atlas-goto-${module.number}"><span>Module ${module.number}: ${esc(module.title)}</span><span class="tiny muted">${passed} of ${module.items.length} passed</span></button></li>`;
    }).join("");
    const step = next
      ? `<p><strong>${esc(next.title)}</strong><br><span class="tiny muted">Module ${next.module.number} · ${next.started ? "you have started it" : "new"}</span></p><div class="actions">${btn(next.started ? "Continue" : "Start", "atlas-next", true)}</div>`
      : "<p>You have passed every exercise. Try one again without help, or change its rules.</p>";
    const again = practiseAgain(pathModules());
    const againHtml = again.length
      ? `<div id="atlasAgain"><h3>Practise again</h3><p class="tiny muted">You passed ${again.length === 1 ? "this" : "these"} at least a week ago. Can you still do it? Start again from the original code: your earlier version stays in the history.${again.some((item) => item.guided) ? " Passed with a hint? Without a new one, it can now count as “on your own”." : ""}</p><ul class="atlas-path">${again.map((item) => `<li><button type="button" data-action="atlas-again-${esc(item.id)}"><span>${esc(item.title)}</span><span class="tiny muted">${item.guided ? "with a hint, " : ""}${item.days} days ago</span></button></li>`).join("")}</ul></div>`
      : "";
    return `<div class="section panel module-path" id="atlasPath"><h2>Your next step</h2>${step}${againHtml}<h3>All modules</h3><ol class="atlas-path">${links}</ol></div>`;
  }

  function feedbackHtml(item, id) {
    const latest = latestAttempt(id);
    const draft = store.getDraft(id);
    const stale = Boolean(latest && draft && (ui.stale[id] || Date.parse(draft.updatedAt) > Date.parse(latest.at)));
    if (latest && stale) {
      return `<p class="notice" id="atlasStaleResult" role="status">Edited since the last check. Run <strong>Check my work</strong> to evaluate the current text.</p>`;
    }
    if (!latest) {
      return `<p class="muted tiny" id="atlasResultSummary">Nothing checked yet. Look at your page, then press <strong>Check my work</strong>.</p>`;
    }
    const outcome = outcomeLabel(latest.outcome);
    const helpCount = latest.helpEventIds.length;
    const session = ui.sessionResults[id];
    const useSession = session && session.attemptId === latest.id && session.result;
    const checks = useSession
      ? session.result.checks
      : latest.checks.map((check) => ({
          id: check.id,
          label: checkLabel(id, check.id),
          ok: check.ok === true,
          message: check.ok === true ? "Pass" : "This check did not pass.",
        }));
    const passed = checks.filter((c) => c.ok).length;
    const total = checks.length;
    // What is left to repair comes first.
    const list = [...checks.filter((c) => !c.ok), ...checks.filter((c) => c.ok)]
      .map((c) => `<li class="${c.ok ? "pass" : "fail"}"><strong>${esc(c.label)}</strong>${c.ok ? "" : " — " + esc(c.message)}</li>`)
      .join("");
    const diagnostics = useSession && session.result.diagnostics.length
      ? `<div class="notice" id="atlasDiagnostics"><strong>Diagnostics</strong><ul class="tiny">${session.result.diagnostics.map((d) => `<li>${esc(d.message)}</li>`).join("")}</ul></div>`
      : "";
    let helpText;
    if (latest.outcome === "independent") {
      helpText = `No hint was opened for this activity before this check: this attempt is recorded as <strong>${esc(outcome)}</strong>.`;
    } else if (latest.outcome === "with-help") {
      helpText = `${helpCount} hint${helpCount === 1 ? "" : "s"} opened before this check: this attempt counts as <strong>${esc(outcome)}</strong>, not independent success.`;
    } else {
      helpText = "Read the lines that did not pass, change your code and check again.";
    }
    const stuck = latest.outcome === "independent" || latest.outcome === "with-help" ? "" : codeStuckText(missesInARow(store.doc.attempts.filter((a) => a.activityId === id), (a) => a.passed), (atlasWorkItem(id)?.hints ?? []).length - shownHints(id, latest.version));
    const outcomeTag = latest.outcome === "independent" ? "Solved on your own" : latest.outcome === "with-help" ? "Solved with guidance" : "Not yet complete";
    return `<p class="tag" id="atlasOutcomeTag">${esc(outcomeTag)}</p><p class="tiny" id="atlasResultSummary"><strong>${passed} / ${total} deterministic checks passed.</strong> ${helpText}</p><ul class="pytests" id="atlasChecks">${list}</ul>${stuck ? `<p class="notice" id="atlasStuck">${esc(stuck)}</p>` : ""}${latest.passed && ATLAS_WORK_ITEMS.at(-1).id === id ? moduleEndHtml(id) : ""}${diagnostics}<details class="tiny muted"><summary>Reference of this check</summary><code>${esc(latest.evaluationRef)}</code> · attempt <code>${esc(latest.id)}</code></details>`;
  }

  function renderWork(id) {
    const item = atlasWorkItem(id);
    if (!item) return renderHome();
    ui.activityId = id;
    const module = ATLAS_MODULES.find((entry) => entry.id === item.moduleId) ?? ATLAS_MODULES[0];
    const draft = displayDraft(id);
    const preview = renderPreviewDocument({ html: draft.html, css: draft.css });
    const previewMode = ["full", "mobile", "desktop"].includes(ui.previewWidth) ? ui.previewWidth : "full";
    const previewClass = previewMode === "mobile" ? "atlas-preview atlas-preview-mobile" : previewMode === "desktop" ? "atlas-preview atlas-preview-desktop" : "atlas-preview";
    const previewStatus = previewMode === "mobile" ? `${ATLAS_STATIC_VIEWPORTS.mobile}px mobile` : previewMode === "desktop" ? `${ATLAS_STATIC_VIEWPORTS.desktop}px desktop` : "fit panel";
    // Module 0 was published without lessons: its texts live beside the exercises.
    const lesson = FOUNDATION_LESSONS[id];
    const guided = item.guidedExample ?? lesson?.example;
    const guidedCode = guided ? [guided.html ? "HTML:\n" + guided.html : "", guided.css ? "CSS:\n" + guided.css : ""].filter(Boolean).join("\n\n") : "";
    const concept = item.explanation ? [item.explanation] : (lesson?.text ?? []);
    const conceptHtml = concept.length
      ? `<div class="panel" id="atlasConceptPanel"><h2>Concept: what you need to know</h2>${concept.map((text) => `<p>${esc(text)}</p>`).join("")}${guided ? `<h3>Guided example: ${esc(guided.title ?? "worked example")}</h3><div class="tablewrap"><pre class="tiny" tabindex="0" role="region" aria-label="Guided example">${esc(guidedCode)}</pre></div><p class="tiny muted">${esc(guided.note ?? "")}</p>` : ""}</div>`
      : "";
    const shown = shownHints(id, item.version);
    const hints = item.hints ?? [];
    const hintItems = hints
      .slice(0, shown)
      .map((hint, index) => `<p class="tiny" id="atlasHint${index + 1}"><strong>Hint ${index + 1}</strong> — ${codeText(hint)}</p>`)
      .join("");
    const tasks = item.tasks.map((task) => `<li>${codeText(task)}</li>`).join("");
    const skillIds = item.skills ?? [item.skill];
    const next = ATLAS_WORK_ITEMS[ATLAS_WORK_ITEMS.findIndex((w) => w.id === id) + 1] ?? null;
    const nextButton = next ? btn(`Next: ${next.title} →`, `atlas-open-${next.id}`) : "";
    const hintButton = shown < hints.length && shown < ATLAS_LIMITS.hintsPerActivity ? btn(`Show hint ${shown + 1} of ${hints.length}`, "atlas-hint") : "";
    const noteHtml = ui.note ? `<p class="notice" id="atlasNote" role="status">${esc(ui.note)}</p>` : "";
    const latestBand = latestAttempt(id);
    const draftBand = store.getDraft(id);
    const staleBand = Boolean(latestBand && draftBand && (ui.stale[id] || Date.parse(draftBand.updatedAt) > Date.parse(latestBand.at)));
    const bandOutcome = !latestBand ? "none" : staleBand ? "stale" : latestBand.outcome || (latestBand.passed ? "passed" : "failed");
    // Beside the title on a computer, under the editors on a phone.
    const workActions = btn("Update preview", "atlas-preview") + btn("Check my work", "atlas-check", true);
    return (
      `<div class="ws atlas-ws" id="atlasWorkspace" data-pane="main">
       <header class="ws-head">
        <button class="btn small" type="button" data-action="atlas-home">← ATLAS</button>
        <div class="pos"><span class="eyebrow">Module ${module.number} · ${item.kind === "project" ? "Project" : `Activity ${module.activityIds.indexOf(id) + 1} of ${module.activityIds.length}`}</span></div>
        <h1>${esc(item.title)}</h1>
        <span class="spacer"></span>
        <div class="acts ws-acts" role="group" aria-label="Workspace actions">${workActions}</div>
       </header>
       <section class="ws-brief atlas-brief" aria-label="Brief, help and solution">
        ${saveStatusHtml()}
        ${storageNoticeHtml()}
        <div class="panel"><p>${codeText(item.brief ?? item.summary)}</p><h2>Your tasks</h2><ol>${tasks}</ol><p class="tiny muted">You practise: ${esc(skillIds.map((s) => ATLAS_SKILLS[s] ?? s).join("; "))}.</p></div>
        ${conceptHtml}
        <div class="panel" id="atlasHints" tabindex="-1"><h2>Hints</h2>${hintItems || '<p class="tiny muted">No hint opened yet. After a hint, a successful check counts as “with guidance”.</p>'}${hintButton ? `<div class="actions">${hintButton}</div>` : ""}</div>
       </section>
       <div class="ws-main atlas-maincol">
        <div class="atlas-work">
         <div class="atlas-main">
          <div class="panel" id="atlasEditorPanel"><div class="sectionhead"><h2>Your code</h2></div>${ui.codeNote ? `<p class="notice" id="atlasCodeNote" role="status" tabindex="-1">${esc(ui.codeNote)}</p>` : ""}
           <label class="tiny" for="atlasHtml">HTML</label><textarea id="atlasHtml" class="field atlas-code" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" wrap="off" maxlength="${ATLAS_LIMITS.htmlChars}" aria-describedby="atlasEditorHelp">${esc(draft.html)}</textarea>
           <label class="tiny" for="atlasCss">CSS</label><textarea id="atlasCss" class="field atlas-code" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" wrap="off" maxlength="${ATLAS_LIMITS.cssChars}" aria-describedby="atlasEditorHelp">${esc(draft.css)}</textarea>
           <div class="actions phone-acts" role="group" aria-label="Workspace actions">${workActions}</div>
           <p class="tiny muted" id="atlasEditorHelp">The page shows HTML and CSS only. It refuses scripts, forms, images and links to other sites, and in CSS: url(), @import, calc() and repeat().</p>
           ${versionsHtml(item)}</div>
         </div>
         <div class="atlas-side">
          <div class="panel" id="atlasPreviewPanel"><div class="sectionhead"><h2 id="atlasPreviewTitle" tabindex="-1">Your page</h2></div><p class="tiny muted" id="atlasPreviewStatus">What a visitor sees. Press Update preview after a change.</p><div class="actions" id="atlasPreviewWidths" role="group" aria-label="Preview viewport width">${btn(`Mobile ${ATLAS_STATIC_VIEWPORTS.mobile}px`, "atlas-preview-width-mobile", previewMode === "mobile")}${btn(`Desktop ${ATLAS_STATIC_VIEWPORTS.desktop}px`, "atlas-preview-width-desktop", previewMode === "desktop")}${btn("Fit panel", "atlas-preview-width-full", previewMode === "full")}</div><p class="tiny muted" id="atlasPreviewWidthStatus">Page width: ${previewStatus}. Checks look at ${ATLAS_STATIC_VIEWPORTS.mobile}px and ${ATLAS_STATIC_VIEWPORTS.desktop}px; this is not a full responsive rendering audit: an intermediate width can still look wrong.</p><div class="atlas-preview-shell"><iframe id="atlasPreview" class="${previewClass}" title="ATLAS learner page preview" sandbox="" referrerpolicy="no-referrer" srcdoc="${esc(preview.srcdoc)}"></iframe></div>${takeAwayHtml}</div>
          <div class="panel atlas-panel-result" id="atlasFeedbackPanel" data-outcome="${esc(bandOutcome)}"><div class="sectionhead"><h2>Check results</h2></div>${noteHtml}<div id="atlasFeedback" class="ws-result-band" tabindex="-1" aria-live="polite">${feedbackHtml(item, id)}</div><div class="actions">${nextButton}</div></div>
         </div>
        </div>
       </div>
       <p class="exp-banner">Saved on this device only: included in the complete global version 2 backup, not in the version 1 compatibility export. A check is a personal record, never a certificate.</p>
      </div>`
    );
  }

  function render(page) {
    const previousPage = renderedPage;
    renderedPage = page;
    if (previousPage === "atlas:js" && page !== "atlas:js") jsWorkspace.leave();
    if (isLessonPage(previousPage) && previousPage !== page) lessons.leave();
    if (isFormsPage(previousPage) && previousPage !== page) formsWorkspace.reset();
    prepare();
    if (!store) {
      return (
        heading("ATLAS · WEB DEVELOPMENT", "Opening your saved ATLAS work…", "Reading what this device has saved for ATLAS.") +
        `<p class="tiny muted" id="atlasSaveStatus" role="status" data-save-state="loading">Opening your saved ATLAS work…</p>`
      );
    }
    if (page === "atlas") {
      ui.activityId = null;
      return renderHome();
    }
    if (page === "atlas:js") {
      ui.activityId = null;
      if (lessons.takeTouched()) jsWorkspace.resetFromPersistence(); // its editor may hold older code
      return jsWorkspace.render();
    }
    if (jsRequested && isLessonPage(page)) {
      ui.activityId = null;
      return lessons.render(page);
    }
    if (jsRequested && isFormsPage(page)) {
      ui.activityId = null;
      return formsWorkspace.render(page);
    }
    if (typeof page === "string" && page.startsWith("atlas:work:")) {
      const id = page.slice("atlas:work:".length);
      if (!atlasWorkItem(id)) return null;
      return renderWork(id);
    }
    return null;
  }

  function crumb(page) {
    if (page === "atlas:js") return "ATLAS · Experimental JavaScript";
    if (isFormsPage(page)) return formsWorkspace.crumb(page);
    if (isLessonPage(page)) return lessons.crumb(page);
    if (typeof page === "string" && page.startsWith("atlas:work:")) {
      const item = atlasWorkItem(page.slice("atlas:work:".length));
      return item ? `ATLAS · ${item.title}` : "ATLAS";
    }
    return "ATLAS";
  }

  async function exportNativeBackup(at = new Date().toISOString()) {
    if (!store) throw Error("ATLAS storage is not ready.");
    const pending = flushPendingEdit("autosave");
    if (pending) await pending;
    await flushPendingJsDraft("autosave");
    await formsWorkspace.flush();
    const flushed = await store.flush();
    const uncovered = uncoveredUnsavedDrafts();
    const uncoveredJs = uncoveredUnsavedJsDrafts();
    if (uncovered.length || uncoveredJs.length) {
      const reason = lastWriteError?.message ?? flushed.error?.message ?? "a newer draft could not enter the validated native format";
      throw Error("a newer on-screen " + (uncoveredJs.length ? "JavaScript " : "") + "draft is not in the saved native document (" + reason + "). Use the separate raw draft recovery or JavaScript draft preservation before exporting.");
    }
    if (!flushed.ok && flushed.error && !store.error() && !store.readOnly()) {
      throw Error((flushed.error.message ?? String(flushed.error)) + " Use the separate raw draft recovery download to keep any unsaved text.");
    }
    const backup = exportAtlasBackup(store.doc, at);
    const text = serializeAtlasBackup(backup);
    const bytes = utf8ByteLength(text);
    if (bytes > ATLAS_LIMITS.backupBytes) {
      throw Error("ATLAS backup is " + bytes.toLocaleString("en-GB") + " UTF-8 bytes after JSON indentation, above the " + ATLAS_LIMITS.backupBytes.toLocaleString("en-GB") + "-byte limit. No backup file was produced.");
    }
    return { backup, text };
  }

  // Global backup v2 integration: a complete export requires the active
  // writable tab, confirmed writes and no unsaved/rejected ATLAS draft; import
  // waits for the native ATLAS transaction and never claims success before it.
  async function flushPendingForGlobal() {
    await prepare();
    if (!store) return;
    if (pendingEdit) {
      const pending = flushPendingEdit("autosave");
      if (pending) await pending;
    }
    await flushPendingJsDraft("autosave");
    await formsWorkspace.flush();
    await store.flush();
    if (store.error()) throw Error("ATLAS storage error: " + store.error().message + " Nothing was imported.");
    if (uncoveredUnsavedDrafts().length || uncoveredUnsavedJsDrafts().length || formsWorkspace.unsaved()) {
      throw Error("ATLAS has a newer on-screen draft that is not in the validated native document. Save a valid draft or recover it before importing a global backup.");
    }
  }

  async function backupSnapshot() {
    await prepare();
    if (!store) throw Error("ATLAS storage is not ready.");
    if (store.error()) throw Error("ATLAS storage error: " + store.error().message);
    return store.snapshot();
  }

  async function exportCompleteBackup(at = new Date().toISOString()) {
    await prepare();
    if (!store) throw Error("ATLAS storage is not ready.");
    if (!writable() || store.readOnly() || store.error() || !store.canWrite()) {
      const why = store.error()?.message ?? store.readOnlyReason() ?? "this tab cannot write ATLAS work";
      throw Error("ATLAS storage is not in a confirmed writable state (" + why + "). A complete global version 2 backup requires the active tab with confirmed writes; no complete backup was produced.");
    }
    const exported = await exportNativeBackup(at);
    if (!writable() || store.readOnly() || store.error() || uncoveredUnsavedDrafts().length || uncoveredUnsavedJsDrafts().length || lastWriteError || timer || pendingEdit || jsTimer || pendingJsEdit || formsWorkspace.unsaved()) {
      const why = store.error()?.message ?? store.readOnlyReason() ?? lastWriteError?.message ?? "an unsaved ATLAS draft or unconfirmed save remains";
      throw Error("ATLAS storage is not in a confirmed state (" + why + "). A complete global version 2 backup was not produced; use the native ATLAS export or raw draft recovery.");
    }
    return exported;
  }

  async function applyNativeBackup(backup) {
    await prepare();
    if (!store) throw Error("ATLAS storage is not ready.");
    if (pendingEdit) {
      const pending = flushPendingEdit("autosave");
      if (pending) await pending;
    }
    if (store.error() || store.readOnly() || !writable() || !store.canWrite()) {
      const why = store.error()?.message ?? store.readOnlyReason() ?? "this tab cannot write ATLAS work";
      throw Error("ATLAS saving is disabled in this tab (" + why + "). Existing saved ATLAS work is unchanged.");
    }
    await store.flush();
    if (store.error()) throw Error("ATLAS storage error: " + store.error().message + " Existing saved ATLAS work is unchanged.");
    if (uncoveredUnsavedDrafts().length) {
      throw Error("ATLAS has a newer on-screen draft that is not saved in the validated document. Save a valid draft or recover it before importing; existing saved ATLAS work is unchanged.");
    }
    const merged = mergeAtlasBackup(store.doc, backup);
    const report = merged.report;
    if (report.totals.added !== 0 || report.dropped) {
      const result = await store.replaceDoc(merged.state);
      if (!result.ok) throw Error(result.error?.message ?? "ATLAS import could not be saved.");
      const flushed = await store.flush();
      if (!flushed.ok || store.error()) throw Error(store.error()?.message ?? flushed.error?.message ?? "ATLAS import could not be confirmed.");
    } else {
      // Idempotent double import: nothing new to add, so no state/meta write is needed.
      await store.flush();
      if (store.error()) throw Error("ATLAS storage error: " + store.error().message);
    }
    lastWriteError = null;
    ui.sessionResults = {};
    ui.stale = {};
    if (jsWorkspace && typeof jsWorkspace.resetFromPersistence === "function") jsWorkspace.resetFromPersistence();
    lessons.resetFromPersistence();
    formsWorkspace.resetFromPersistence();
    updateSaveStatusDom();
    return {
      ok: true,
      added: report.totals.added,
      duplicates: report.totals.duplicates,
      conflicts: report.totals.conflicts,
      dropped: report.dropped ?? 0,
      attempts: { ...report.attempts },
      helpEvents: { ...report.helpEvents },
      drafts: { ...report.drafts },
      revisions: { ...report.revisions },
      javascript: report.javascript ? {
        added: report.javascript.totals.added,
        duplicates: report.javascript.totals.duplicates,
        conflicts: report.javascript.totals.conflicts,
        dropped: report.javascript.dropped,
        drafts: { ...report.javascript.drafts },
        revisions: { ...report.javascript.revisions },
        attempts: { ...report.javascript.attempts },
        assistanceEvents: { ...report.javascript.assistanceEvents },
        module3: report.javascript.module3 ? {
          added: report.javascript.module3.totals.added,
          duplicates: report.javascript.module3.totals.duplicates,
          conflicts: report.javascript.module3.totals.conflicts,
          dropped: report.javascript.module3.dropped,
          drafts: { ...report.javascript.module3.drafts },
          revisions: { ...report.javascript.module3.revisions },
          attempts: { ...report.javascript.module3.attempts },
          assistanceEvents: { ...report.javascript.module3.assistanceEvents },
        } : null,
      } : null,
      ...(report.forms ? { forms: { added: report.forms.totals.added } } : {}),
    };
  }

  function exportRawRecovery(at = new Date().toISOString()) {
    const entries = [...collectUnsavedCandidates().entries()];
    if (!entries.length) throw Error("No unsaved draft text is available to recover.");
    const lines = [
      "ATLAS UNSAVED DRAFT RECOVERY — NOT A NATIVE BACKUP",
      "This plain-text file is not a validated skilltrail.atlas.backup and cannot be imported as an ATLAS backup.",
      "It contains raw draft text that is not saved in the validated local ATLAS document.",
      "Recovered at: " + at,
      "",
    ];
    for (const [id, draft] of entries) {
      lines.push("===== WORK ITEM: " + id + " =====");
      lines.push("Updated: " + (draft.at || "unknown"));
      lines.push("----- HTML (raw) -----");
      lines.push(draft.html);
      lines.push("----- CSS (raw) -----");
      lines.push(draft.css);
      lines.push("");
    }
    const text = lines.join("\n");
    downloadText(`skilltrail-atlas-unsaved-recovery-${at.slice(0, 10)}.txt`, text, "text/plain");
    return { entries: entries.map(([id]) => id), text };
  }

  async function confirmAtlasImport() {
    if (!ui.importPreview || ui.importBusy) return;
    const { backup } = ui.importPreview;
    if (!store || store.readOnly() || store.error() || !store.canWrite()) {
      ui.importError = store?.readOnly() ? "This tab is read-only (another tab is active). Reload it before importing." : store?.error() ? "Storage error — importing is unavailable in this tab." : "Import is unavailable in this tab.";
      ui.importPreview = null;
      rerender();
      return;
    }
    ui.importBusy = true;
    ui.importError = "";
    ui.backupStatus = "";
    ui.backupStatusKind = "status";
    lastWriteError = null;
    rerender();
    try {
      const merged = mergeAtlasBackup(store.doc, backup);
      const r = merged.report;
      if (r.totals.added !== 0 || r.dropped) {
        const result = await store.replaceDoc(merged.state);
        if (!result.ok) throw result.error ?? Error("Import could not be saved.");
        const flushed = await store.flush();
        if (!flushed.ok || store.error()) throw store.error() ?? flushed.error ?? Error("Import could not be confirmed.");
      } else {
        // Idempotent re-import: nothing new or dropped, so no state/meta write.
        await store.flush();
        if (store.error()) throw Error("ATLAS storage error: " + store.error().message);
      }
      const m3 = r.javascript?.module3;
      const m3Text = m3 && (m3.totals.added || m3.totals.conflicts || m3.totals.duplicates) ? `, ${m3.attempts.added} Module 3 attempt${m3.attempts.added === 1 ? "" : "s"}, ${m3.drafts.added} Module 3 draft${m3.drafts.added === 1 ? "" : "s"}, ${m3.revisions.added} Module 3 revision${m3.revisions.added === 1 ? "" : "s"} (saved locally; confirmed @5 attempts can credit local skills; historical @4 readable under JSDOM-PASS-001 eligibility; @1/@2/@3 history never credited)` : "";
      ui.backupStatusKind = "success";
      ui.backupStatus = `Imported: ${r.attempts.added} attempt${r.attempts.added === 1 ? "" : "s"}, ${r.helpEvents.added} help event${r.helpEvents.added === 1 ? "" : "s"}, ${r.drafts.added} draft${r.drafts.added === 1 ? "" : "s"}, ${r.revisions.added} revision${r.revisions.added === 1 ? "" : "s"}${r.javascript ? `, ${r.javascript.attempts.added} JavaScript attempt${r.javascript.attempts.added === 1 ? "" : "s"}, ${r.javascript.drafts.added} JavaScript draft${r.javascript.drafts.added === 1 ? "" : "s"}, ${r.javascript.revisions.added} JavaScript revision${r.javascript.revisions.added === 1 ? "" : "s"}, ${r.javascript.assistanceEvents.added} JavaScript assistance event${r.javascript.assistanceEvents.added === 1 ? "" : "s"}` : ""}${m3Text}${r.forms ? `, ${r.forms.totals.added} record${r.forms.totals.added === 1 ? "" : "s"} from Modules 1B, 2B and 4 to 12` : ""}; ${r.totals.duplicates} already present; ${r.totals.conflicts} conflict${r.totals.conflicts === 1 ? "" : "s"} kept your current version.`;
      ui.importPreview = null;
      ui.importError = "";
      ui.sessionResults = {};
      ui.stale = {};
      lastWriteError = null;
      if (jsWorkspace && typeof jsWorkspace.resetFromPersistence === "function") jsWorkspace.resetFromPersistence();
      lessons.resetFromPersistence();
      formsWorkspace.resetFromPersistence();
    } catch (e) {
      ui.importPreview = null;
      ui.importError = e?.message ?? String(e);
      ui.backupStatus = "";
      ui.backupStatusKind = "status";
    } finally {
      ui.importBusy = false;
      updateSaveStatusDom();
      rerender();
    }
  }

  function click(action) {
    if (typeof action !== "string" || !action.startsWith("atlas-")) return;
    if (!store) return;
    if (action.startsWith("atlas-again-")) {
      const item = practiseAgain(pathModules()).find((found) => action === "atlas-again-" + found.id);
      if (!item) return;
      click(item.action);
      // Lead to the button that brings the original code back.
      const panel = document.querySelector("#formsHistoryPanel, #lessonHistoryPanel, #atlasVersions");
      if (panel) panel.open = true;
      panel?.querySelector('[data-action="atlas-forms-start"], [data-action="atlas-lesson-start"], [data-action="atlas-start"]')?.focus();
      return;
    }
    if (action === "atlas-next") {
      const next = nextStep();
      if (next) click(next.action);
      return;
    }
    if (action.startsWith("atlas-goto-")) {
      focusModule(action.slice("atlas-goto-".length));
      return;
    }
    if (action === "atlas-take-page") return takePage();
    if (action.startsWith("atlas-forms-")) {
      formsWorkspace.click(action);
      return;
    }
    if (action.startsWith("atlas-lesson-")) {
      lessons.click(action);
      return;
    }
    if (action.startsWith("atlas-js-open-activity:")) {
      if (jsRequested) lessons.open(action.slice("atlas-js-open-activity:".length));
      return;
    }
    if (action.startsWith("atlas-js-")) {
      jsWorkspace.click(action);
      return;
    }
    if (action.startsWith("atlas-preview-width-")) {
      const mode = action.slice("atlas-preview-width-".length);
      if (!["full", "mobile", "desktop"].includes(mode)) return;
      ui.previewWidth = mode;
      return rerender();
    }
    if (action === "atlas-home") {
      flushPendingEdit("autosave");
      ui.activityId = null;
      ui.note = "";
      return go("atlas", "h1");
    }
    if (action.startsWith("atlas-open-")) {
      const id = action.slice("atlas-open-".length);
      if (!atlasWorkItem(id)) return;
      flushPendingEdit("autosave");
      ui.activityId = id;
      ui.note = "";
      ui.versionsOpen = false;
      return go(`atlas:work:${id}`, "#atlasHtml");
    }
    if (action === "atlas-import-cancel") {
      ui.importPreview = null;
      ui.importError = "";
      ui.backupStatus = "";
      ui.backupStatusKind = "status";
      return rerender();
    }
    if (action === "atlas-import-confirm") {
      void confirmAtlasImport();
      return;
    }
    if (action === "atlas-export") {
      if (exporting) return;
      exporting = true;
      ui.backupStatus = "Preparing ATLAS backup: waiting for ATLAS saves to finish…";
      ui.backupStatusKind = "status";
      rerender();
      void (async () => {
        try {
          const { backup, text } = await exportNativeBackup();
          downloadText(`skilltrail-atlas-${backup.exportedAt.slice(0, 10)}.json`, text);
          ctx.onNativeExportInitiated?.("atlasNative");
          exporting = false;
          ui.backupStatusKind = "success";
          const unconfirmed = Boolean(store.error() || store.readOnly() || collectUnsavedCandidates().size);
          ui.backupStatus = `ATLAS backup complete and download started (${backup.exportedAt.slice(0, 10)}). It includes your HTML/CSS drafts, revision history, attempts, help and evaluation references, and your saved JavaScript Module 2 drafts, code revisions, evaluated attempts and assistance history (with any changes currently on screen).` + (unconfirmed ? " Some changes are not saved in browser storage." : "");
        } catch (e) {
          exporting = false;
          ui.backupStatusKind = "error";
          ui.backupStatus = "ATLAS backup was not exported: " + (e?.message ?? e) + " No complete ATLAS backup was produced.";
        }
        updateSaveStatusDom();
        rerender();
      })();
      return;
    }
    if (action === "atlas-export-recovery") {
      try {
        const result = exportRawRecovery();
        ui.backupStatusKind = "status";
        ui.backupStatus = "Raw draft recovery downloaded as plain text (" + result.entries.join(", ") + "). It is not a native ATLAS backup and cannot be imported; your saved ATLAS work was not changed.";
      } catch (e) {
        ui.backupStatusKind = "error";
        ui.backupStatus = e?.message ?? String(e);
      }
      updateSaveStatusDom();
      rerender();
      return;
    }
    const id = ui.activityId;
    const item = atlasWorkItem(id);
    if (!id || !item) return;
    if (action === "atlas-preview") {
      flushPendingEdit("autosave");
      ui.note = "Preview updated.";
      return go(`atlas:work:${id}`, "#atlasPreviewTitle");
    }
    if (action === "atlas-start") {
      void replaceDraft(id, { html: item.starterHtml, css: item.starterCss }, "start", "The original code is back. Your earlier version is in the history, under the editors.");
      return;
    }
    if (action.startsWith("atlas-version-")) {
      const version = store.revisionsOf(id).find((r) => r.id === action.slice("atlas-version-".length));
      if (version) void replaceDraft(id, { html: version.html, css: version.css }, "restore", "Earlier version restored. The one you had is in the history.");
      return;
    }
    if (action === "atlas-hint") {
      const shown = shownHints(id, item.version);
      if (shown >= (item.hints?.length ?? 0) || shown >= ATLAS_LIMITS.hintsPerActivity) return;
      flushPendingEdit("autosave");
      const event = createAtlasHelpEvent({
        id: newId("atlas-help"),
        activityId: id,
        version: item.version,
        index: shown + 1,
        at: new Date().toISOString(),
      });
      trackStoreWrite(store.addHelp(event));
      ui.note = `Hint ${shown + 1} opened. A successful check now counts as “with guidance”.`;
      return go(`atlas:work:${id}`, "#atlasHints");
    }
    if (action === "atlas-check") {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      pendingEdit = null;
      const draft = currentEditorDraft(id);
      const result = evaluateAtlasWork(item, { html: draft.html, css: draft.css });
      const at = timeFor(id);
      const helpEventIds = helpEventsFor(id, item.version).map((e) => e.id);
      const attempt = createAtlasAttempt({
        id: newId("atlas-attempt"),
        activityId: id,
        version: item.version,
        passed: result.ok,
        checks: result.checks.map((c) => ({ id: c.id, ok: c.ok })),
        helpEventIds,
        at,
      });
      ui.stale[id] = false;
      ui.sessionResults[id] = { attemptId: attempt.id, result };
      const checkEdit = { id, html: draft.html, css: draft.css, seq: ++editSeq, at };
      trackStoreWrite(store.saveCheck({ activityId: id, html: draft.html, css: draft.css, attempt, at }), checkEdit);
      ui.note = "";
      return go(`atlas:work:${id}`, "#atlasFeedback");
    }
  }

  function input(el) {
    if (!el) return;
    if (el.id === "atlasJsCode") {
      if (isLessonPage(renderedPage)) lessons.input(el);
      else jsWorkspace.input(el);
      return;
    }
    if (el.id === "formsCode") {
      formsWorkspace.input(el);
      return;
    }
    if (el.id !== "atlasHtml" && el.id !== "atlasCss") return;
    if (!store || !ui.activityId || !atlasWorkItem(ui.activityId)) return;
    const id = ui.activityId;
    const draft = currentEditorDraft(id);
    pendingEdit = { id, html: draft.html, css: draft.css, seq: ++editSeq, at: new Date().toISOString() };
    noteUnsaved(pendingEdit, pendingEdit.at);
    const hadAttempt = Boolean(latestAttempt(id));
    ui.stale[id] = true;
    if (hadAttempt) {
      const feedback = document.getElementById("atlasFeedback");
      if (feedback) feedback.innerHTML = `<p class="notice" id="atlasStaleResult" role="status">Edited since the last check. Run <strong>Check my work</strong> to evaluate the current text.</p>`;
      const panel = document.getElementById("atlasFeedbackPanel");
      if (panel) panel.dataset.outcome = "stale";
    }
    const previewStatus = document.getElementById("atlasPreviewStatus");
    if (previewStatus) previewStatus.textContent = "This page may be older than your code. Press Update preview.";
    if (store.readOnly() || store.error()) {
      const edit = pendingEdit;
      const promise = store.saveDraft(id, draft.html, draft.css, "autosave");
      trackStoreWrite(promise, edit);
      rememberDraft(edit);
      pendingEdit = null;
      updateSaveStatusDom();
      return;
    }
    ++saveSeq;
    saving = true;
    updateSaveStatusDom();
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      if (!pendingEdit) return;
      const edit = pendingEdit;
      pendingEdit = null;
      trackStoreWrite(store.saveDraft(edit.id, edit.html, edit.css, "autosave", { at: timeFor(edit.id) }), edit);
    }, 350);
  }

  async function change(el) {
    if (el && (el.id === "atlasJsPilot" || el.id === "atlasJsActivity" || el.id === "atlasJsDomActivity")) {
      jsWorkspace.change(el);
      return;
    }
    if (el?.id === "lessonExample") return lessons.change(el);
    if (!el || el.id !== "atlasImport") return;
    const file = el.files?.[0];
    if (!file) return;
    // The answer about the previous file must not stand next to this one.
    ui.importPreview = null;
    ui.importError = "";
    document.getElementById("atlasImportPreview")?.replaceChildren();
    let text;
    try {
      text = await file.text();
    } catch (e) {
      ui.importPreview = null;
      ui.importError = "The file could not be read (" + (e?.message ?? e) + ").";
      try {
        el.value = "";
      } catch {}
      rerender();
      return;
    }
    try {
      el.value = "";
    } catch {}
    ui.importPreview = null;
    ui.importError = "";
    ui.backupStatus = "";
    ui.backupStatusKind = "status";
    try {
      if (file.size > ATLAS_LIMITS.backupBytes) throw Error(`File too large (${file.size.toLocaleString("en-GB")} bytes; limit ${ATLAS_LIMITS.backupBytes.toLocaleString("en-GB")} bytes).`);
      const textBytes = utf8ByteLength(text);
      if (textBytes > ATLAS_LIMITS.backupBytes) throw Error(`File too large (${textBytes.toLocaleString("en-GB")} UTF-8 bytes; limit ${ATLAS_LIMITS.backupBytes.toLocaleString("en-GB")} bytes).`);
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw Error("This file is not valid JSON.");
      }
      const backup = parseAtlasBackup(parsed);
      const preview = previewAtlasImportOutcome(store.doc, backup);
      ui.importPreview = { fileName: file.name, size: file.size, backup, preview };
    } catch (e) {
      ui.importError = e?.message ?? String(e);
    }
    rerender();
    document.querySelector('[data-action="atlas-import-confirm"]')?.focus?.();
  }

  function keydown(event) {
    if (!event || !(event.ctrlKey || event.metaKey) || event.key !== "Enter") return;
    const id = event.target?.id;
    if (id === "atlasJsCode") {
      event.preventDefault();
      if (isLessonPage(renderedPage)) void lessons.run();
      else jsWorkspace.keydown(event);
      return;
    }
    if (id === "formsCode") {
      event.preventDefault();
      void formsWorkspace.run();
      return;
    }
    if (id === "atlasHtml" || id === "atlasCss") {
      event.preventDefault();
      click("atlas-check");
    }
  }

  function passport() {
    if (!store) {
      prepare();
      return `<div class="section panel" id="atlasPassport"><h2>ATLAS · Web development</h2><p class="muted tiny" id="atlasPassportLoading" role="status">Opening saved ATLAS evidence…</p></div>`;
    }
    // Evidence is always projected from the last document confirmed by a
    // completed IndexedDB transaction. Optimistic in-memory attempts from an
    // in-flight or failed write are never credited here. If a write fails, the
    // passport says so explicitly; if one is still saving, it refreshes when
    // the transaction settles.
    const data = store.confirmedView();
    const evidence = atlasEvidence(data);
    const storageError = store.error();
    const validationError = !storageError && lastWriteError ? lastWriteError : null;
    const storageFailed = Boolean(storageError || validationError);
    const readOnly = !storageFailed && !saving && store.readOnly();
    const storageNotice = storageError
      ? `<p class="notice" id="atlasPassportStorageNotice" role="alert"><strong>ATLAS storage error.</strong> Recent ATLAS changes are not confirmed as saved and are not credited here; only confirmed saved records are shown. ${esc(storageError?.message ?? "Storage is unavailable.")}</p>`
      : validationError
        ? `<p class="notice" id="atlasPassportStorageNotice" role="alert"><strong>ATLAS write refused by storage validation.</strong> The latest ATLAS attempt or change was not saved by storage validation and is not credited here; only confirmed saved records are shown. ${esc(validationError.message ?? String(validationError))}</p>`
        : saving
          ? '<p class="tiny muted" id="atlasPassportSaving" role="status">Saving ATLAS work… newly checked evidence appears in the passport after the write is confirmed.</p>'
          : readOnly
            ? `<p class="notice" id="atlasPassportReadOnlyNotice" role="status"><strong>Read-only ATLAS tab.</strong> Confirmed saved evidence is shown, but new checks or help recorded in this tab are not saved and are not credited. ${esc(store.readOnlyReason?.() ?? "This tab cannot write ATLAS work.")}</p>`
            : "";
    const unresolvedNotice = evidence.unresolved.length
      ? `<p class="notice" id="atlasPassportUnresolved" role="status"><strong>Unknown historical evaluation reference${evidence.unresolved.length === 1 ? "" : "s"}.</strong> ${evidence.unresolved.length} attempt${evidence.unresolved.length === 1 ? " is" : "s are"} preserved in ATLAS work and shown in the history below, but not credited to any skill: ${evidence.unresolved.map((u) => `<code>${esc(u.evaluationRef)}</code>`).join(", ")}.</p>`
      : "";
    const skillRows = Object.entries(ATLAS_SKILLS)
      .map(([id, label]) => {
        const entry = evidence.skills[id] ?? {
          status: "none",
          label: ATLAS_EVIDENCE_POLICY.noPractice,
          independent: 0,
          withHelp: 0,
          notYet: 0,
          retention: { label: ATLAS_EVIDENCE_POLICY.retentionLabel },
        };
        return `<tr data-practised="${entry.status !== "none" || entry.notYet > 0}" data-atlas-skill="${esc(id)}" data-atlas-evidence="${esc(entry.status)}"><td>${withLastPractised(`<strong>${esc(label)}</strong><br><span class="tiny muted"><code>${esc(id)}</code></span>`, entry.lastAttemptAt)}</td><td><span class="tag" data-atlas-status="${esc(entry.status)}">${esc(entry.label)}</span></td><td>${entry.independent}</td><td>${entry.withHelp}</td><td>${entry.notYet}</td><td class="tiny">${esc(entry.retention.label)}</td></tr>`;
      })
      .join("");
    const projectIds = new Set(ATLAS_PROJECTS.map((project) => project.id));
    const jsOrderProject = getAtlasJsCurriculumItem("atlas.js-order-engine");
    if (jsOrderProject) projectIds.add(jsOrderProject.id);
    const jsDomProject = getAtlasJsDomItem("atlas.js-dom-interactive-cart");
    if (jsDomProject) projectIds.add(jsDomProject.id);
    const projectAttempts = evidence.attempts.filter((attempt) => projectIds.has(attempt.activityId) && !attempt.experimental).reverse();
    const projectRows = projectAttempts
          .map((attempt) => {
            const credited = attempt.creditedSkills;
            const project = ATLAS_PROJECTS.find((entry) => entry.id === attempt.activityId)
              ?? (attempt.activityId === jsOrderProject?.id ? { id: jsOrderProject.id, title: jsOrderProject.title, skills: jsOrderProject.skills } : null)
              ?? (attempt.activityId === jsDomProject?.id ? { id: jsDomProject.id, title: jsDomProject.title, skills: jsDomProject.skills } : null);
            const notYet = (project?.skills ?? attempt.creditedSkills).filter((skill) => !credited.includes(skill));
            const reevaluation = attempt.historicalIneligibleSkills ?? [];
            const reevaluationHtml = reevaluation.length
              ? `<br><span class="tiny muted" data-atlas-project-reevaluation="${esc(reevaluation.join(" "))}">New @5 evaluation required: ${reevaluation.map((skill) => `<code>${esc(skill)}</code>`).join(", ")} (JSDOM-PASS-001 historical @4 eligibility)</span>`
              : "";
            const skillsCell = (credited.length
              ? credited.map((skill) => `<code>${esc(skill)}</code>`).join(", ") + (notYet.length ? `<br><span class="tiny muted">Not yet: ${notYet.map((skill) => `<code>${esc(skill)}</code>`).join(", ")}</span>` : "")
              : "No skill credited") + reevaluationHtml;
            return `<tr data-atlas-project-attempt="${esc(attempt.id)}"${attempt.source === "javascript" ? ' data-atlas-project-source="javascript"' : ""}><td>${longDate(attempt.at)}</td><td>${esc(project?.title ?? attempt.activityId)}</td><td>${esc(attempt.outcomeLabel)}</td><td>${attempt.passedChecks} / ${attempt.totalChecks}${attempt.source === "javascript" ? " tests" : ""}</td><td class="tiny">${skillsCell}</td></tr>`;
          });
    const projectTable = (rows, id = "") => `<div class="tablewrap"><table class="table"${id}><thead><tr><th scope="col">Date</th><th scope="col">Project</th><th scope="col">Result</th><th scope="col">Checks</th><th scope="col">Skills demonstrated</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
    const projectHtml = projectRows.length
      ? projectTable(projectRows.slice(0, 10), ' id="atlasPassportProjectsTable"') + (projectRows.length > 10 ? `<details><summary>${projectRows.length - 10} older project result${projectRows.length === 11 ? "" : "s"}</summary>${projectTable(projectRows.slice(10))}</details>` : "")
      : '<p class="muted tiny" id="atlasPassportNoProject">No project attempt recorded yet.</p>';
    const experimentalRows = evidence.experimental ?? [];
    const experimentalSummary = experimentalRows.length
      ? `<div class="notice" id="atlasPassportExperimentalHistory" role="status"><strong>Experimental JavaScript history — not credited.</strong> ${experimentalRows.length} saved attempt${experimentalRows.length === 1 ? "" : "s"} under frozen experimental referentials (Module 2 @1/@2, Module 3 @1/@2/@3) remain in history and never credit durable JavaScript skills retroactively: ${experimentalRows.map((attempt) => `<code>${esc(attempt.evaluationRef)}</code> (${longDate(attempt.at)})`).join(", ")}. Confirmed @5 Module 3 attempts are listed in the confirmed history and can credit demonstrated Module 3 skills locally; historical @4 attempts remain readable under JSDOM-PASS-001 re-evaluation eligibility, and @1/@2/@3 attempts remain experimental local practice history only and never enter the durable passport.</div>`
      : '<p class="tiny muted" id="atlasPassportExperimentalHistory">Experimental JavaScript history (Module 2 @1/@2, Module 3 @1/@2/@3): no saved attempts. Such history is never credited.</p>';
    const historyRows = evidence.attempts
      .slice()
      .reverse()
      .map((attempt) => {
        const work = atlasWorkItem(attempt.activityId) ?? getAtlasJsCurriculumItem(attempt.activityId) ?? getAtlasJsDomItem(attempt.activityId);
        const title = work ? work.title : attempt.activityId;
        const kind = work ? (work.kind === "project" ? "PROJECT" : "ACTIVITY") : "UNKNOWN REFERENCE";
        const module3Experimental = attempt.module === "module3";
        const reevaluation = attempt.historicalIneligibleSkills ?? [];
        const baseCreditsText = attempt.known
          ? attempt.experimental
            ? module3Experimental
              ? "Experimental referential (Module 3) — saved locally as experimental history; preserved in history, not credited in the passport or any durable skill."
              : "Experimental referential — preserved in history, not credited."
            : attempt.creditedSkills.length
              ? "Skills credited: " + attempt.creditedSkills.map((skill) => `<code>${esc(skill)}</code>`).join(", ")
              : "No skill credited"
          : "Historical evaluation reference not recognised: preserved, not credited.";
        const reevaluationText = reevaluation.length
          ? ` New @5 evaluation required for ${reevaluation.map((skill) => `<code>${esc(skill)}</code>`).join(", ")} (JSDOM-PASS-001 historical @4 eligibility: stored attempt preserved, not credited for this skill).`
          : "";
        const creditsText = baseCreditsText + reevaluationText;
        return `<li data-atlas-attempt="${esc(attempt.id)}" data-atlas-known="${attempt.known ? "true" : "false"}" data-atlas-reevaluation="${esc(reevaluation.join(" "))}"${attempt.source === "javascript" ? ` data-atlas-attempt-source="javascript"${attempt.durable ? ' data-atlas-durable-credit="true"' : ' data-atlas-experimental-credit="false"'}` : ""}><strong>${longDate(attempt.at)}</strong> — ${esc(title)} (${esc(kind)}) — <strong>${esc(attempt.outcomeLabel)}</strong> — ${attempt.passedChecks} / ${attempt.totalChecks} ${attempt.source === "javascript" ? "tests" : "checks"} — ${attempt.helpCount} hint${attempt.helpCount === 1 ? "" : "s"} — <code>${esc(attempt.evaluationRef)}</code><br><span class="tiny muted">${creditsText}</span></li>`;
      });
    const historyHtml = evidence.attempts.length
      ? `<ol class="tiny" id="atlasPassportHistory">${historyRows.slice(0, 20).join("")}</ol>${historyRows.length > 20 ? `<details id="atlasPassportOlder"><summary>${historyRows.length - 20} older result${historyRows.length === 21 ? "" : "s"}</summary><ol class="tiny" start="21">${historyRows.slice(20).join("")}</ol></details>` : ""}`
      : '<p class="muted tiny" id="atlasPassportNoHistory">No ATLAS attempt recorded yet.</p>';
    return `<div class="section panel" id="atlasPassport"><h2>ATLAS · Web development</h2><p class="muted tiny">A skill counts when one saved check passes every point linked to it. A project can prove some of its skills and not others. “On your own” means no hint or solution had been opened before. Drafts, previews and free runs do not count. These are practice records kept on this device, not a certificate.</p>${storageNotice}${unresolvedNotice}<div class="tablewrap"><table class="table" id="atlasPassportSkills"><thead><tr><th scope="col">Skill</th><th scope="col">Best evidence</th><th scope="col">On your own</th><th scope="col">With guidance</th><th scope="col">Not yet complete</th><th scope="col">Retention</th></tr></thead><tbody>${skillRows}</tbody></table></div><p class="tiny muted" id="atlasPassportRetention"><strong>${esc(evidence.retention.label)}.</strong> ${esc(evidence.retention.reason)}</p><h3>Projects</h3><div id="atlasPassportProjects">${projectHtml}</div><h3>Check history</h3>${historyHtml}<h3 id="atlasReferenceTitle">Technical reference</h3><p class="tiny muted">The exact rules, for whoever checks this record. You do not need them to learn.</p><div class="reference-box" role="region" aria-labelledby="atlasReferenceTitle" tabindex="0">${experimentalSummary}<p class="tiny muted" id="atlasPassportPolicy">Policy reference: <code>${esc(evidence.policyId)}</code>. ${esc(ATLAS_EVIDENCE_POLICY.executionRule)}</p><p class="tiny muted" id="atlasPassportJsPolicy">JavaScript durable policies: <code>atlas-js-module2-durable@3</code> and <code>atlas-js-module3-durable@5</code> (historical <code>atlas-js-module3-durable@4</code> readable under JSDOM-PASS-001 eligibility) — ${esc(ATLAS_EVIDENCE_POLICY.javascriptRule)}</p></div><p class="muted tiny">ATLAS is included in the complete global version 2 backup (Finance, Python, ATLAS and preferences); it is not part of the version 1 compatibility export. ${btn("Open the ATLAS module", "atlas-home")}</p></div>${formsWorkspace.passportHtml()}`;
  }

  // Read-only summary for Today/Learn: counts and identifiers from the last
  // confirmed snapshot (no write, no policy verdict recomputation).
  async function todaySummary() {
    await prepare();
    // JavaScript availability includes the real activation gate and Runner
    // configuration state; callers must never offer a dead resume action while
    // the workspace is disabled/loading/unavailable. Bound the wait so an
    // unresponsive config request never leaves Today stuck on loading.
    await Promise.race([
      jsWorkspace?.whenConfigSettled?.() ?? Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
    const jsAvail = jsWorkspace?.availability?.() ?? { requested: false, ready: false, status: "disabled", reason: "" };
    const info = statusInfo();
    const doc = store?.confirmedView?.() ?? null;
    const drafts = doc?.drafts && typeof doc.drafts === "object" ? doc.drafts : {};
    const attempts = Array.isArray(doc?.attempts) ? doc.attempts : [];
    const helpEvents = Array.isArray(doc?.helpEvents) ? doc.helpEvents : [];
    const revisions = doc?.revisions && typeof doc.revisions === "object" ? doc.revisions : {};
    const js = doc?.javascript && typeof doc.javascript === "object" ? doc.javascript : null;
    const jsDrafts = js?.drafts && typeof js.drafts === "object" ? js.drafts : {};
    const jsAttempts = Array.isArray(js?.attempts) ? js.attempts : [];
    const jsAssistance = Array.isArray(js?.assistanceEvents) ? js.assistanceEvents : [];
    const jsRevisions = js?.revisions && typeof js.revisions === "object" ? js.revisions : {};
    const countRevisions = (map) => Object.values(map).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0);
    const unsavedHtmlDrafts = [...collectUnsavedCandidates().entries()].map(([id, d]) => ({ id, at: typeof d?.at === "string" ? d.at : null }));
    const unsavedJsDrafts = [...collectUnsavedJsCandidates().entries()].map(([id, d]) => ({ id, at: typeof d?.at === "string" ? d.at : null }));
    const formsSummary = formsWorkspace.summary();
    const unsavedFormsDrafts = (formsSummary.unsavedDrafts ?? []).map((d) => ({ id: d.id, at: null }));
    const unsavedJsAssistance = pendingJsAssistanceEvents()
      .filter((event) => !confirmedJsAssistanceIds().has(event.id))
      .map((event) => ({ id: event.id, at: typeof event.at === "string" ? event.at : null }));
    const unsavedCount = unsavedHtmlDrafts.length + unsavedJsDrafts.length + unsavedFormsDrafts.length + unsavedJsAssistance.length;
    const module3 = js?.module3 ?? {};
    const jsHasData = Boolean(Object.keys(module3.drafts ?? {}).length || module3.attempts?.length || Object.keys(jsDrafts).length || jsAttempts.length || jsAssistance.length || countRevisions(jsRevisions));
    return {
      ready: Boolean(store),
      state: info.state,
      readOnly: Boolean(store?.readOnly?.()),
      error: store?.error?.()?.message ?? lastWriteError?.message ?? null,
      problem: store?.problem?.() ?? null,
      hasData: Boolean(
        Object.keys(drafts).length ||
          attempts.length ||
          helpEvents.length ||
          countRevisions(revisions) ||
          jsHasData ||
          formsSummary.attempts ||
          formsSummary.drafts ||
          unsavedCount,
      ),
      htmlDrafts: Object.entries(drafts).map(([id, draft]) => ({ id, updatedAt: typeof draft?.updatedAt === "string" ? draft.updatedAt : null })),
      htmlAttempts: attempts.map((attempt) => ({
        activityId: typeof attempt?.activityId === "string" ? attempt.activityId : null,
        at: typeof attempt?.at === "string" ? attempt.at : null,
        passed: Boolean(attempt?.passed),
        outcome: typeof attempt?.outcome === "string" ? attempt.outcome : null,
      })),
      jsRequested: Boolean(jsAvail.requested),
      jsAvailable: Boolean(jsAvail.ready),
      jsStatus: typeof jsAvail.status === "string" ? jsAvail.status : "unavailable",
      jsReason: typeof jsAvail.reason === "string" ? jsAvail.reason : "",
      jsHasData,
      jsDrafts: Object.entries(jsDrafts).map(([id, draft]) => ({ id, updatedAt: typeof draft?.updatedAt === "string" ? draft.updatedAt : null })),
      jsAttempts: jsAttempts.map((attempt) => ({
        activityId: typeof attempt?.activityId === "string" ? attempt.activityId : null,
        at: typeof attempt?.at === "string" ? attempt.at : null,
        outcome: typeof attempt?.outcome === "string" ? attempt.outcome : null,
      })),
      jsModules: inModuleOrder([...lessons.progress(), ...formsWorkspace.progress()]),
      jsLastActivityId: typeof js?.preferences?.lastActivityId === "string" ? js.preferences.lastActivityId : null,
      jsAssistanceCount: jsAssistance.length,
      checkedCount: attempts.length + jsAttempts.length + (module3.attempts?.length ?? 0) + formsSummary.attempts,
      unsavedHtmlDrafts,
      unsavedJsDrafts,
      unsavedFormsDrafts,
      unsavedJsAssistance,
      unsavedCount,
    };
  }

  if (typeof globalThis.addEventListener === "function") {
    const flushOnLeave = () => {
      try {
        flushPendingEdit("autosave");
      } catch {}
      try {
        retryPendingJsAssistanceSession();
      } catch {}
      try {
        void flushPendingJsDraft("autosave");
      } catch {}
      formsWorkspace.keepDraft();
      void formsWorkspace.flush();
    };
    globalThis.addEventListener("pagehide", flushOnLeave);
    globalThis.addEventListener("beforeunload", flushOnLeave);
    // Another application on a phone: the page may never come back.
    globalThis.document?.addEventListener?.("visibilitychange", () => document.visibilityState === "hidden" && flushOnLeave());
  }

  return {
    prepare,
    whenReady: () => prepare(),
    keepDraft,
    exportNativeBackup,
    exportCompleteBackup,
    exportRawRecovery,
    backupSnapshot,
    flushPendingForGlobal,
    applyNativeBackup,
    todaySummary,
    saveStatus: () => statusInfo(),
    storageReport: () => (store ? { ...store.storageInfo(), readOnly: store.readOnly(), problem: store.problem(), error: store.error()?.message ?? null, unsavedDrafts: collectUnsavedCandidates().size, uncoveredDrafts: uncoveredUnsavedDrafts().length, unsavedJsDrafts: collectUnsavedJsCandidates().size, uncoveredJsDrafts: uncoveredUnsavedJsDrafts().length, pendingJsAssistance: pendingJsAssistanceEvents().length, unconfirmedJsAssistance: pendingJsAssistanceEvents().filter((event) => !confirmedJsAssistanceIds().has(event.id)).length } : null),
    resumeGuard: () => (jsPersistence?.resumeGuard ? jsPersistence.resumeGuard() : { ok: true }),
    render,
    activeNav: () => "lab",
    crumb,
    click,
    input,
    change,
    keydown,
    passport,
    _state: ui,
  };
}
