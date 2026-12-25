// ATLAS native persistence (PERSISTENCE 01): a dedicated, namespaced
// IndexedDB database. It stores the same validated `skilltrail.atlas` v1
// document as the native backup, with serialized transactional writes,
// revision checks against concurrent tabs, and explicit read-only/error
// states. It never touches Finance localStorage, Python IndexedDB or the
// global backup format.
//
// Honest limits: browser storage is local to this device/profile. It is not
// permanent (browser data can be cleared), not synchronised across devices and
// not tamper-proof. Exports are plain JSON practice records.

import { ATLAS_LIMITS } from "./limits.mjs";
import {
  ATLAS_STATE_SCHEMA,
  ATLAS_STATE_VERSION,
  ATLAS_BACKUP_FORMAT,
  ATLAS_BACKUP_VERSION,
  ATLAS_REVISION_KINDS,
  createAtlasState,
  cloneAtlasState,
  validateAtlasStateStructure,
  migrateAtlasStateDocument,
  isValidAtlasDate,
  utf8ByteLength,
  supersededJsAttempts,
} from "./contract.mjs";
import {
  newAtlasJsId,
  applyAtlasJsDraft,
  applyAtlasJsCheck,
  appendAtlasJsAssistanceEvent,
  setAtlasJsPreference,
  cloneAtlasJsData,
  getAtlasJsModule,
  pruneAtlasJsHistory,
} from "./js-storage.mjs";
import { atlasWorkItem } from "./content.mjs";
import { createFormsData, thinFormsHistory } from "./forms-storage.mjs";

export const ATLAS_DB_NAME = "skilltrail-atlas";
export const ATLAS_DB_VERSION = 1;
export const ATLAS_STORE_NAME = "kv";
export const ATLAS_STATE_KEY = "state";
export const ATLAS_META_KEY = "meta";
export const ATLAS_NATIVE_FORMAT = ATLAS_BACKUP_FORMAT;
export const ATLAS_NATIVE_VERSION = ATLAS_BACKUP_VERSION;

let idCounter = 0;
export function newRevisionId() {
  try {
    if (globalThis.crypto?.randomUUID) return `atlas-revision-${globalThis.crypto.randomUUID()}`;
  } catch {}
  idCounter++;
  return `atlas-revision-${Date.now()}-${idCounter}`;
}

const requestPromise = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? Object.assign(Error("IndexedDB request failed"), { name: "UnknownError" }));
  });

function transactionDone(tx) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const fail = (e) => {
      if (settled) return;
      settled = true;
      reject(e ?? Object.assign(Error("IndexedDB transaction failed"), { name: "UnknownError" }));
    };
    tx.oncomplete = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    tx.onabort = () => fail(tx.error ?? Object.assign(Error("IndexedDB transaction was aborted"), { name: "AbortError" }));
    tx.onerror = () => fail(tx.error ?? Object.assign(Error("IndexedDB transaction failed"), { name: "UnknownError" }));
  });
}

export function describeAtlasStorageError(error, { opening = false } = {}) {
  const name = error?.name ?? "Error";
  const message = String(error?.message ?? error ?? "unknown error");
  if (opening) {
    if (name === "AtlasNewerVersionError" || name === "VersionError") {
      return Object.assign(Error("Your saved ATLAS work was written by a newer version of this page and was left untouched. Update the page before continuing; do not overwrite it."), { name: "AtlasNewerVersionError" });
    }
    if (name === "AtlasStorageBlockedError") return error;
    if (name === "SecurityError") return Object.assign(Error("This browser refused access to ATLAS storage. Nothing was read or overwritten; check browser privacy settings and reload."), { name });
    if (name === "AtlasUnreadableError") return error;
    return Object.assign(Error("Could not open ATLAS storage on this device" + (message && !/^Error/.test(message) ? ": " + message : "" ) + ". Nothing was overwritten."), { name });
  }
  if (name === "QuotaExceededError") {
    return Object.assign(Error("This browser has no room left to save your ATLAS work. Nothing new was saved; export your work or free some space, then reload."), { name });
  }
  if (name === "ConflictError") {
    return Object.assign(Error("Your ATLAS work changed in another tab. Saving is paused in this tab; reload the page to continue with the saved version."), { name });
  }
  if (name === "AbortError" || name === "TransactionInactiveError") {
    return Object.assign(Error("Saving was interrupted before confirmation. Your edits are still on screen but were not saved; export your work and reload."), { name: name === "TransactionInactiveError" ? "AbortError" : name });
  }
  return Object.assign(Error("Saving failed (" + (message || name) + "). Your edits are still on screen but were not saved; export your work and reload."), { name });
}

function openAtlasDb(idb) {
  return new Promise((resolve, reject) => {
    let request;
    try {
      request = idb.open(ATLAS_DB_NAME, ATLAS_DB_VERSION);
    } catch (e) {
      reject(describeAtlasStorageError(e, { opening: true }));
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames || typeof db.objectStoreNames.contains !== "function" || !db.objectStoreNames.contains(ATLAS_STORE_NAME)) {
        try {
          db.createObjectStore(ATLAS_STORE_NAME);
        } catch (e) {
          if (e?.name !== "ConstraintError") {
            reject(describeAtlasStorageError(e, { opening: true }));
          }
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(describeAtlasStorageError(request.error, { opening: true }));
    request.onblocked = () => reject(Object.assign(Error("ATLAS storage is blocked by another tab that still has it open. Close the other Academy tabs and reload this page."), { name: "AtlasStorageBlockedError" }));
  });
}

async function writeTransaction(db, text, expectedRev, metaPrev, now) {
  const tx = db.transaction(ATLAS_STORE_NAME, "readwrite");
  const finished = transactionDone(tx);
  try {
    const store = tx.objectStore(ATLAS_STORE_NAME);
    const current = await requestPromise(store.get(ATLAS_STATE_KEY));
    if ((current?.rev ?? 0) !== expectedRev) {
      try {
        tx.abort();
      } catch {}
      try {
        await finished;
      } catch {}
      throw Object.assign(Error("ATLAS storage revision changed"), { name: "ConflictError" });
    }
    const writeRev = expectedRev + 1;
    const createdAt = metaPrev?.createdAt ?? now;
    const nextMeta = { schema: ATLAS_STATE_SCHEMA, version: ATLAS_STATE_VERSION, rev: writeRev, createdAt, updatedAt: now };
    const putState = store.put({ text, rev: writeRev }, ATLAS_STATE_KEY);
    if (putState) putState.onerror = () => {};
    const putMeta = store.put(nextMeta, ATLAS_META_KEY);
    if (putMeta) putMeta.onerror = () => {};
    await finished;
    return { meta: nextMeta, rev: writeRev };
  } catch (e) {
    try {
      tx.abort();
    } catch {}
    try {
      await finished;
    } catch {}
    throw e;
  }
}

// The latest date among the records of one exercise of Modules 0 to 3 and `at`.
export function latestWorkDate(doc, activityId, at) {
  const records = [...(doc?.revisions?.[activityId] ?? []), ...[...(doc?.attempts ?? []), ...(doc?.helpEvents ?? [])].filter((r) => r.activityId === activityId)];
  for (const js of [doc?.javascript, doc?.javascript?.module3]) {
    records.push(...(js?.revisions?.[activityId] ?? []), ...(js?.attempts ?? []).filter((r) => r.activityId === activityId), ...(js?.assistanceEvents ?? []).filter((r) => r.itemId === activityId));
  }
  return records.reduce((last, r) => (Date.parse(r.at) > Date.parse(last) ? r.at : last), at);
}

export function applyAtlasDraft(doc, { activityId, html, css, kind = "autosave", at, id = newRevisionId() }) {
  if (typeof activityId !== "string" || !activityId || !atlasWorkItem(activityId)) throw Error("ATLAS draft: unknown work item.");
  if (typeof html !== "string" || typeof css !== "string") throw Error("ATLAS draft: HTML and CSS must be strings.");
  if (html.length > ATLAS_LIMITS.htmlChars || css.length > ATLAS_LIMITS.cssChars) throw Error("ATLAS draft: text exceeds the supported size limit.");
  if (!ATLAS_REVISION_KINDS.includes(kind)) throw Error("ATLAS draft: unknown revision kind.");
  if (!isValidAtlasDate(at)) throw Error("ATLAS draft: invalid date.");
  doc.revisions ??= {};
  doc.drafts ??= {};
  // Same content saved again by itself: not an edit, so the date stays.
  const before = doc.drafts[activityId];
  doc.drafts[activityId] = { html, css, updatedAt: kind === "autosave" && before?.html === html && before.css === css ? before.updatedAt : at };
  const list = (doc.revisions[activityId] ??= []);
  const last = list[list.length - 1];
  let revision;
  if (kind === "autosave" && last && last.kind === "autosave" && Date.parse(at) >= Date.parse(last.at) && Date.parse(at) - Date.parse(last.at) < ATLAS_LIMITS.autosaveMergeMs) {
    // Autosave coalescing: continuing typing updates one recent autosave
    // revision instead of flooding the capped history. Checks, imports and
    // manual snapshots are always kept as separate revisions.
    last.html = html;
    last.css = css;
    last.at = at;
    revision = last;
  } else {
    revision = { id, at, kind, html, css };
    list.push(revision);
    list.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  }
  while (list.length > ATLAS_LIMITS.revisionsPerWork) list.shift();
  return revision;
}

// Old versions and superseded results go before saving or exporting becomes
// impossible. Drafts, help and every result that carries evidence stay.
export function makeRoom(state) {
  const size = () => utf8ByteLength(JSON.stringify(state));
  if (size() <= ATLAS_LIMITS.largeStateBytes) return false;
  for (const keep of [ATLAS_LIMITS.historyWhenLarge, ...ATLAS_LIMITS.historyWhenVeryLarge]) {
    for (const list of Object.values(state.revisions ?? {})) list.splice(0, Math.max(0, list.length - keep));
    for (const container of [state.javascript, state.javascript?.module3]) {
      if (!container) continue;
      const drop = supersededJsAttempts(container, keep);
      if (drop.size) container.attempts = container.attempts.filter((a) => !drop.has(a));
      for (const activityId of Object.keys(container.revisions ?? {})) pruneAtlasJsHistory(container, activityId, keep);
    }
    if (state.forms) thinFormsHistory(state.forms, keep);
    if (size() <= ATLAS_LIMITS.veryLargeStateBytes) break;
  }
  return true;
}

export function createAtlasMemoryStore({ problem, now = () => new Date().toISOString() } = {}) {
  const message = problem?.message ?? String(problem ?? "Storage is unavailable.");
  const failure = Object.assign(Error(message), { name: problem?.name ?? "AtlasStorageError" });
  let doc = createAtlasState();
  const confirmedDoc = createAtlasState();
  function attempt(mutator, optimistic) {
    let next;
    try {
      next = cloneAtlasState(doc);
      const detail = mutator(next);
      validateAtlasStateStructure(next);
      const bytes = utf8ByteLength(JSON.stringify(next));
      if (bytes > ATLAS_LIMITS.stateBytes) {
        throw Error("ATLAS work is " + bytes.toLocaleString("en-GB") + " UTF-8 bytes, above the " + ATLAS_LIMITS.stateBytes.toLocaleString("en-GB") + "-byte storage limit.");
      }
      if (optimistic) doc = next;
      return Promise.resolve({ ok: false, error: failure, detail });
    } catch (e) {
      return Promise.resolve({ ok: false, error: Object.assign(Error(e?.message ?? String(e)), { name: "AtlasValidationError" }) });
    }
  }
  return {
    get doc() {
      return doc;
    },
    getDraft: (id) => (doc.drafts[id] ? { ...doc.drafts[id] } : null),
    revisionsOf: (id) => (doc.revisions?.[id] ?? []).map((r) => ({ ...r })),
    getJsDraft: (activityId) => {
      const moduleId = getAtlasJsModule(activityId);
      const container = moduleId === "module3" ? doc.javascript?.module3 : doc.javascript;
      return container?.drafts?.[activityId] ? { ...container.drafts[activityId] } : null;
    },
    jsRevisionsOf: (activityId) => {
      const moduleId = getAtlasJsModule(activityId);
      const container = moduleId === "module3" ? doc.javascript?.module3 : doc.javascript;
      return (container?.revisions?.[activityId] ?? []).map((r) => ({ ...r }));
    },
    jsAttempts: (moduleId = "module2") => {
      const container = moduleId === "module3" ? doc.javascript?.module3 : doc.javascript;
      return (container?.attempts ?? []).map((a) => cloneAtlasState(a));
    },
    jsAssistanceEvents: (moduleId = "module2") => {
      const container = moduleId === "module3" ? doc.javascript?.module3 : doc.javascript;
      return (container?.assistanceEvents ?? []).map((e) => cloneAtlasState(e));
    },
    jsPreferences: (moduleId = "module2") => {
      const container = moduleId === "module3" ? doc.javascript?.module3 : doc.javascript;
      return { ...(container?.preferences ?? { lastActivityId: null }) };
    },
    saveJsDraft: (activityId, code, kind = "autosave", { at = now() } = {}) => attempt((next) => {
      const r = applyAtlasJsDraft(next.javascript, { activityId, code, kind, at, id: newAtlasJsId("atlas-js-revision") });
      return { revision: r.revision, droppedRevisions: r.droppedRevisions.length, droppedAttempts: r.droppedAttempts.length };
    }, true),
    saveJsCheck: ({ activityId, code, attempt: jsAttempt, at = now() }) => attempt((next) => {
      if (!jsAttempt || typeof jsAttempt !== "object") throw Error("ATLAS JavaScript check: attempt is required.");
      if (jsAttempt.at !== at) throw Error("ATLAS JavaScript check: attempt date must match the check date.");
      const r = applyAtlasJsCheck(next.javascript, { activityId, code, attempt: jsAttempt, at });
      return { attemptId: jsAttempt.id, codeRevisionId: jsAttempt.codeRevisionId, droppedRevisions: r.droppedRevisions.length, droppedAttempts: r.droppedAttempts.length };
    }, true),
    addJsAssistanceEvent: (event) => attempt((next) => { appendAtlasJsAssistanceEvent(next.javascript, event); return { eventId: event.id }; }, true),
    setJsPreference: ({ lastActivityId, scope = undefined }) => attempt((next) => { const r = setAtlasJsPreference(next.javascript, { lastActivityId, scope }); return { lastActivityId: r.lastActivityId, scope: r.scope }; }, true),
    saveDraft: (activityId, html, css, kind = "autosave", { at = now() } = {}) => attempt((next) => applyAtlasDraft(next, { activityId, html, css, kind, at }), true),
    saveCheck: ({ activityId, html, css, attempt: checkAttempt, at = now() }) => attempt((next) => { applyAtlasDraft(next, { activityId, html, css, kind: "check", at }); next.attempts.push(cloneAtlasState(checkAttempt)); }, true),
    addHelp: (event) => attempt((next) => { next.helpEvents.push(cloneAtlasState(event)); }, true),
    addAttempt: (checkAttempt) => attempt((next) => { next.attempts.push(cloneAtlasState(checkAttempt)); }, true),
    formsData: () => (doc.forms ? cloneAtlasState(doc.forms) : null),
    updateForms: (change) => attempt((next) => change((next.forms ??= createFormsData()), now()), true),
    replaceDoc: () => Promise.resolve({ ok: false, error: failure }),
    flush: () => Promise.resolve({ ok: false, error: failure }),
    error: () => failure,
    readOnly: () => true,
    readOnlyReason: () => message,
    problem: () => message,
    canWrite: () => false,
    onError: () => () => {},
    snapshot: () => cloneAtlasState(doc),
    confirmedSnapshot: () => cloneAtlasState(confirmedDoc),
    confirmedView: () => cloneAtlasState(confirmedDoc),
    storageInfo: () => ({ engine: "memory", database: null, databaseVersion: null, store: null, stateVersion: ATLAS_STATE_VERSION, rev: 0, fresh: true, writable: false }),
    meta: () => null,
    close: () => {},
  };
}

export async function openAtlasStore({ indexedDB: idb = globalThis.indexedDB, writable = true, validate = validateAtlasStateStructure, now = () => new Date().toISOString() } = {}) {
  if (!idb) {
    throw Object.assign(Error("IndexedDB is not available in this browser, so ATLAS cannot save on this device. Export your work before closing the tab."), { name: "AtlasStorageUnavailableError" });
  }
  const db = await openAtlasDb(idb);
  let stateRec = null;
  let meta = null;
  let doc;
  try {
    stateRec = (await requestPromise(db.transaction(ATLAS_STORE_NAME, "readonly").objectStore(ATLAS_STORE_NAME).get(ATLAS_STATE_KEY))) ?? null;
    meta = (await requestPromise(db.transaction(ATLAS_STORE_NAME, "readonly").objectStore(ATLAS_STORE_NAME).get(ATLAS_META_KEY))) ?? null;
    if (meta) {
      if (meta.schema !== ATLAS_STATE_SCHEMA) throw Object.assign(Error("ATLAS storage metadata has an unexpected schema."), { name: "AtlasUnreadableError" });
      if (!Number.isInteger(meta.version) || meta.version < 1) throw Object.assign(Error("ATLAS storage metadata has an invalid version."), { name: "AtlasUnreadableError" });
      if (meta.version > ATLAS_STATE_VERSION) throw Object.assign(Error("ATLAS state: unsupported version " + meta.version + " (written by a newer version; left untouched)"), { name: "AtlasNewerVersionError" });
      if (meta.version < 1 || ![1, ATLAS_STATE_VERSION].includes(meta.version)) throw Object.assign(Error("ATLAS storage uses an older format without a registered migration."), { name: "AtlasUnreadableError" });
      if (stateRec && Number.isInteger(meta.rev) && meta.rev !== stateRec.rev) throw Object.assign(Error("ATLAS storage metadata does not match the saved document."), { name: "AtlasUnreadableError" });
      if (!stateRec && Number.isInteger(meta.rev) && meta.rev > 0) throw Object.assign(Error("ATLAS storage metadata points to a missing saved document."), { name: "AtlasUnreadableError" });
    }
    if (stateRec) {
      if (typeof stateRec !== "object" || typeof stateRec.text !== "string" || !Number.isInteger(stateRec.rev) || stateRec.rev < 1) {
        throw Object.assign(Error("The saved ATLAS document is unreadable."), { name: "AtlasUnreadableError" });
      }
      try {
        const parsedDoc = JSON.parse(stateRec.text);
        if (!parsedDoc || typeof parsedDoc !== "object" || Array.isArray(parsedDoc)) throw Error("ATLAS state: expected an object.");
        if (parsedDoc.version > ATLAS_STATE_VERSION) throw Object.assign(Error("ATLAS state: unsupported version " + parsedDoc.version + " (written by a newer version; left untouched)"), { name: "AtlasNewerVersionError" });
        if (meta && Number.isInteger(meta.version) && meta.version !== parsedDoc.version) throw Error("ATLAS storage metadata version does not match the saved document.");
        doc = migrateAtlasStateDocument(parsedDoc);
        validate(doc);
      } catch (e) {
        if (e?.name === "AtlasNewerVersionError") throw e;
        throw Object.assign(Error("The saved ATLAS work is invalid: " + (e?.message ?? e)), { name: "AtlasUnreadableError", cause: e });
      }
    } else {
      doc = createAtlasState();
    }
  } catch (e) {
    try {
      db.close();
    } catch {}
    if (e?.name === "AtlasUnreadableError") {
      throw Object.assign(Error("Your saved ATLAS work could not be read, so it was left untouched. " + (e?.message ?? e) + " You can still work in memory and export your new draft, but saving is disabled in this tab.", { name: "AtlasUnreadableError", cause: e.cause ?? e }));
    }
    throw describeAtlasStorageError(e, { opening: true });
  }

  const initialProblem = writable ? null : "Another tab is active: this tab can read your ATLAS work but not save it.";
  let currentDoc = doc;
  // Last document confirmed by a completed IndexedDB transaction. Optimistic
  // in-memory writes are visible to the editor but never used as passport
  // evidence until they are actually committed (or on any storage failure).
  let confirmedDoc = cloneAtlasState(doc);
  let view = { of: null, copy: null };
  let storedRev = stateRec?.rev ?? 0;
  let queuedRev = storedRev;
  let chain = Promise.resolve();
  let failure = null;
  let mutationSeq = 0;
  let pendingRejection = null;
  const listeners = new Set();
  let closed = false;

  function notify() {
    for (const listener of [...listeners]) {
      try {
        listener(failure);
      } catch {}
    }
  }

  // The size limit is part of the validation.
  function validateNext(next) {
    validateAtlasStateStructure(next);
    return JSON.stringify(next);
  }

  function enqueueNext(next, text, optimistic, seq) {
    if (failure) {
      if (optimistic) currentDoc = next;
      return Promise.resolve({ ok: false, error: failure });
    }
    if (!writable) {
      if (optimistic) currentDoc = next;
      return Promise.resolve({ ok: false, readOnly: true, error: Object.assign(Error(initialProblem), { name: "ReadOnlyError" }) });
    }
    const expected = queuedRev;
    queuedRev = expected + 1;
    if (optimistic) currentDoc = next;
    const operation = chain.then(async () => {
      if (failure) return { ok: false, error: failure };
      try {
        const result = await writeTransaction(db, text, expected, meta, now());
        meta = result.meta;
        storedRev = result.rev;
        if (optimistic) confirmedDoc = cloneAtlasState(next);
        if (pendingRejection && seq > pendingRejection.seq) pendingRejection = null;
        return { ok: true, rev: storedRev };
      } catch (e) {
        failure = describeAtlasStorageError(e);
        notify();
        return { ok: false, error: failure };
      }
    });
    chain = operation.then(
      () => undefined,
      () => undefined,
    );
    return operation.then((result) => {
      if (result.ok && !optimistic) {
        currentDoc = next;
        confirmedDoc = cloneAtlasState(next);
      }
      return result;
    });
  }

  function commitMutation(mutator, { optimistic = true } = {}) {
    const seq = ++mutationSeq;
    let next;
    let text;
    let detail;
    try {
      next = cloneAtlasState(currentDoc);
      detail = mutator(next);
      makeRoom(next);
      text = validateNext(next);
    } catch (e) {
      const error = Object.assign(Error(e?.message ?? String(e)), { name: e?.name && e.name !== "Error" ? e.name : "AtlasValidationError" });
      pendingRejection = { seq, error };
      return Promise.resolve({ ok: false, error });
    }
    return enqueueNext(next, text, optimistic, seq).then((result) => ({ ...result, detail }));
  }

  const store = {
    get doc() {
      return currentDoc;
    },
    getDraft(activityId) {
      const draft = currentDoc.drafts[activityId];
      return draft ? { ...draft } : null;
    },
    revisionsOf(activityId) {
      return (currentDoc.revisions?.[activityId] ?? []).map((revision) => ({ ...revision }));
    },
    getJsDraft(activityId) {
      const moduleId = getAtlasJsModule(activityId);
      const container = moduleId === "module3" ? currentDoc.javascript?.module3 : currentDoc.javascript;
      const draft = container?.drafts?.[activityId];
      return draft ? { ...draft } : null;
    },
    jsRevisionsOf(activityId) {
      const moduleId = getAtlasJsModule(activityId);
      const container = moduleId === "module3" ? currentDoc.javascript?.module3 : currentDoc.javascript;
      return (container?.revisions?.[activityId] ?? []).map((revision) => ({ ...revision }));
    },
    jsAttempts(moduleId = "module2") {
      const container = moduleId === "module3" ? currentDoc.javascript?.module3 : currentDoc.javascript;
      return (container?.attempts ?? []).map((attempt) => cloneAtlasState(attempt));
    },
    jsAssistanceEvents(moduleId = "module2") {
      const container = moduleId === "module3" ? currentDoc.javascript?.module3 : currentDoc.javascript;
      return (container?.assistanceEvents ?? []).map((event) => cloneAtlasState(event));
    },
    jsPreferences(moduleId = "module2") {
      const container = moduleId === "module3" ? currentDoc.javascript?.module3 : currentDoc.javascript;
      return { ...(container?.preferences ?? { lastActivityId: null }) };
    },
    saveJsDraft(activityId, code, kind = "autosave", { at = now() } = {}) {
      return commitMutation(
        (next) => {
          const r = applyAtlasJsDraft(next.javascript, { activityId, code, kind, at, id: newAtlasJsId("atlas-js-revision") });
          return { revision: r.revision, droppedRevisions: r.droppedRevisions.length, droppedAttempts: r.droppedAttempts.length };
        },
        { optimistic: true },
      );
    },
    saveJsCheck({ activityId, code, attempt: jsAttempt, at = now() }) {
      return commitMutation(
        (next) => {
          if (!jsAttempt || typeof jsAttempt !== "object") throw Error("ATLAS JavaScript check: attempt is required.");
          if (jsAttempt.at !== at) throw Error("ATLAS JavaScript check: attempt date must match the check date.");
          const r = applyAtlasJsCheck(next.javascript, { activityId, code, attempt: jsAttempt, at });
          return { attemptId: jsAttempt.id, codeRevisionId: jsAttempt.codeRevisionId, droppedRevisions: r.droppedRevisions.length, droppedAttempts: r.droppedAttempts.length };
        },
        { optimistic: true },
      );
    },
    addJsAssistanceEvent(event) {
      return commitMutation(
        (next) => {
          appendAtlasJsAssistanceEvent(next.javascript, event);
          return { eventId: event.id };
        },
        { optimistic: true },
      );
    },
    setJsPreference({ lastActivityId, scope = undefined }) {
      return commitMutation(
        (next) => {
          const r = setAtlasJsPreference(next.javascript, { lastActivityId, scope });
          return { lastActivityId: r.lastActivityId, scope: r.scope };
        },
        { optimistic: true },
      );
    },
    saveDraft(activityId, html, css, kind = "autosave", { at = now() } = {}) {
      return commitMutation(
        (next) => {
          const revision = applyAtlasDraft(next, { activityId, html, css, kind, at, id: newRevisionId() });
          return { revision: { ...revision } };
        },
        { optimistic: true },
      );
    },
    saveCheck({ activityId, html, css, attempt, at = now() }) {
      return commitMutation(
        (next) => {
          applyAtlasDraft(next, { activityId, html, css, kind: "check", at, id: newRevisionId() });
          if (next.attempts.length >= ATLAS_LIMITS.attempts) throw Error("ATLAS attempts history limit reached; export your work and archive/clear old records before checking again.");
          next.attempts.push(cloneAtlasState(attempt));
          return { attemptId: attempt.id };
        },
        { optimistic: true },
      );
    },
    addHelp(event) {
      return commitMutation(
        (next) => {
          if (next.helpEvents.length >= ATLAS_LIMITS.helpEvents) throw Error("ATLAS help history limit reached; export your work before continuing.");
          next.helpEvents.push(cloneAtlasState(event));
          return { eventId: event.id };
        },
        { optimistic: true },
      );
    },
    addAttempt(attempt) {
      return commitMutation(
        (next) => {
          if (next.attempts.length >= ATLAS_LIMITS.attempts) throw Error("ATLAS attempts history limit reached; export your work before continuing.");
          next.attempts.push(cloneAtlasState(attempt));
          return { attemptId: attempt.id };
        },
        { optimistic: true },
      );
    },
    // Module 4: `change` receives its section, created on the first save, and
    // the time of the change (see forms-storage.mjs).
    formsData: () => (currentDoc.forms ? cloneAtlasState(currentDoc.forms) : null),
    updateForms: (change) => commitMutation((next) => change((next.forms ??= createFormsData()), now())),
    replaceDoc(nextDoc) {
      const seq = ++mutationSeq;
      let next;
      let text;
      try {
        next = cloneAtlasState(nextDoc);
        text = validateNext(next);
      } catch (e) {
        const error = Object.assign(Error(e?.message ?? String(e)), { name: e?.name && e.name !== "Error" ? e.name : "AtlasValidationError" });
        pendingRejection = { seq, error };
        return Promise.resolve({ ok: false, error });
      }
      return enqueueNext(next, text, false, seq);
    },
    async flush() {
      await chain;
      const error = failure ?? pendingRejection?.error ?? null;
      return { ok: !error, error };
    },
    error: () => failure,
    readOnly: () => !writable || failure?.name === "ConflictError",
    readOnlyReason: () => (failure?.name === "ConflictError" ? failure.message : !writable ? initialProblem : null),
    problem: () => failure?.message ?? initialProblem,
    canWrite: () => Boolean(writable && !failure),
    onError(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    snapshot: () => cloneAtlasState(currentDoc),
    confirmedSnapshot: () => cloneAtlasState(confirmedDoc),
    // The same facts, copied once per confirmed save and shared by every reader:
    // for display only, never to be changed.
    confirmedView() {
      if (view.of !== confirmedDoc) view = { of: confirmedDoc, copy: cloneAtlasState(confirmedDoc) };
      return view.copy;
    },
    storageInfo: () => ({
      engine: "IndexedDB",
      database: ATLAS_DB_NAME,
      databaseVersion: ATLAS_DB_VERSION,
      store: ATLAS_STORE_NAME,
      stateVersion: ATLAS_STATE_VERSION,
      rev: storedRev,
      fresh: !stateRec,
      writable: Boolean(writable && !failure),
      conflict: failure?.name === "ConflictError",
    }),
    meta: () => (meta ? { ...meta } : null),
    close() {
      if (closed) return;
      closed = true;
      try {
        db.close();
      } catch {}
    },
  };
  return store;
}
