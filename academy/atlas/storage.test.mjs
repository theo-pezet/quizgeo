// ATLAS PERSISTENCE 01 — native contract revisions, IndexedDB engine and
// reliability failures on an in-memory IndexedDB stand-in. Browser tests run
// the same engine on real IndexedDB in Chromium/Firefox/WebKit.
import test from "node:test";
import assert from "node:assert/strict";
import {
  ATLAS_STATE_SCHEMA,
  ATLAS_STATE_VERSION,
  ATLAS_BACKUP_FORMAT,
  ATLAS_BACKUP_VERSION,
  ATLAS_REVISION_KINDS,
  ATLAS_EVIDENCE_POLICY,
  createAtlasState,
  createAtlasAttempt,
  createAtlasHelpEvent,
  validateAtlasState,
  validateAtlasStateStructure,
  exportAtlasBackup,
  parseAtlasBackup,
  previewAtlasMerge,
  mergeAtlasBackup,
  creditedSkills,
  atlasEvidence,
  migrateAtlasStateDocument,
  getReferential,
  utf8ByteLength,
  serializeAtlasBackup,
} from "./contract.mjs";
import { ATLAS_LIMITS } from "./limits.mjs";
import {
  ATLAS_DB_NAME,
  ATLAS_DB_VERSION,
  ATLAS_STORE_NAME,
  ATLAS_STATE_KEY,
  ATLAS_META_KEY,
  openAtlasStore,
  createAtlasMemoryStore,
  applyAtlasDraft,
  describeAtlasStorageError,
} from "./storage.mjs";
import { FORMAT as GLOBAL_FORMAT, VERSION as GLOBAL_VERSION } from "../global-backup.mjs";
import { renderPreviewDocument } from "./render.mjs";
import {
  createStoredAtlasJsAssistanceEvent,
  createAtlasJsAttemptFromSummary,
} from "./js-storage.mjs";
import { ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS, getAtlasJsCurriculumItem } from "./js-curriculum-content.mjs";
import { evaluateAtlasJsCurriculumScenario, getAtlasJsCurriculumPlan, summarizeAtlasJsCurriculumEvaluation } from "./js-curriculum.mjs";
import {
  ATLAS_JS_DOM_VERSION,
  ATLAS_JS_DOM_POLICY,
  getAtlasJsDomItem,
  getAtlasJsDomPlan,
  evaluateAtlasJsDomScenario,
  summarizeAtlasJsDomEvaluation,
} from "./js-dom-curriculum.mjs";
import { createAtlasJsData } from "./js-storage.mjs";

const T0 = "2026-12-19T10:00:00.000Z";
const T1 = "2026-12-19T10:00:01.000Z";
const T2 = "2026-12-19T10:00:02.000Z";
const addSeconds = (iso, seconds) => new Date(Date.parse(iso) + seconds * 1000).toISOString();

function checksFor(id, mutate = null) {
  const list = getReferential(id, 1).checks.map((checkId) => ({ id: checkId, ok: true }));
  return mutate ? mutate(list) : list;
}

function fullBackup() {
  const state = createAtlasState();
  state.drafts["atlas.html-document"] = { html: "<h1>Saved draft</h1>", css: "", updatedAt: T1 };
  state.revisions["atlas.html-document"] = [{ id: "rev-1", at: T0, kind: "autosave", html: "<h1>Old</h1>", css: "" }, { id: "rev-2", at: T1, kind: "check", html: "<h1>Saved draft</h1>", css: "" }];
  state.helpEvents.push(createAtlasHelpEvent({ id: "help-1", activityId: "atlas.html-document", version: 1, index: 1, at: T0 }));
  state.attempts.push(createAtlasAttempt({ id: "attempt-1", activityId: "atlas.html-document", version: 1, passed: true, checks: checksFor("atlas.html-document"), helpEventIds: ["help-1"], at: T1 }));
  return exportAtlasBackup(state, T2);
}

// Minimal independent IndexedDB stand-in: one database with a kv map,
// asynchronous requests/transactions, delayed completion and fault injection.
function fakeIndexedDB({ failPut = null, failGet = null, seed = {}, delayCompleteMs = 0 } = {}) {
  const dbs = new Map();
  const later = (f, ms = 0) => setTimeout(f, ms);
  function makeError(value, fallbackName = "UnknownError") {
    if (value instanceof Error) return value;
    if (value && typeof value === "object" && value.name) return Object.assign(Error(value.message ?? value.name), { name: value.name });
    return Object.assign(Error("Synthetic IndexedDB failure"), { name: fallbackName });
  }
  function request(run) {
    const r = { onsuccess: null, onerror: null, result: undefined, error: null };
    later(() => {
      try {
        r.result = run();
        r.onsuccess?.();
      } catch (e) {
        r.error = e;
        r.onerror?.();
      }
    });
    return r;
  }
  function transaction(db, mode) {
    const pending = new Map();
    const tx = { oncomplete: null, onabort: null, onerror: null, aborted: false, done: false, error: null };
    let open = 0;
    const finish = () => later(() => {
      if (open || tx.done) return;
      if (tx.aborted) {
        tx.done = true;
        return tx.onabort?.();
      }
      later(() => {
        if (tx.done) return;
        tx.done = true;
        if (tx.aborted) return tx.onabort?.();
        for (const [k, v] of pending) db.data.set(k, v);
        tx.oncomplete?.();
      }, delayCompleteMs);
    });
    tx.objectStore = () => ({
      get: (k) => {
        open++;
        return request(() => {
          open--;
          if (failGet?.(k)) {
            const e = makeError(failGet(k));
            tx.error = e;
            tx.aborted = true;
            later(() => tx.onerror?.());
            throw e;
          }
          deferFinish();
          return structuredClone(pending.has(k) ? pending.get(k) : db.data.get(k));
        });
      },
      put: (v, k) => {
        if (mode !== "readwrite") throw Error("read-only transaction");
        open++;
        return request(() => {
          open--;
          const fault = failPut?.(k, v);
          if (fault) {
            const e = makeError(fault, "QuotaExceededError");
            tx.error = e;
            tx.aborted = true;
            later(() => tx.onerror?.());
            throw e;
          }
          pending.set(k, structuredClone(v));
          deferFinish();
          return k;
        });
      },
    });
    function deferFinish() {
      finish();
    }
    tx.abort = () => {
      if (tx.done) return;
      tx.aborted = true;
      tx.error ??= Object.assign(Error("Transaction aborted"), { name: "AbortError" });
      finish();
    };
    return tx;
  }
  return {
    dbs,
    open(name, version = 1) {
      const r = { onsuccess: null, onerror: null, onupgradeneeded: null, onblocked: null, result: undefined, error: null };
      later(() => {
        let db = dbs.get(name);
        if (!db) {
          const stores = new Set();
          const dbRecord = {
            version,
            stores,
            data: new Map(seed[name] ?? []),
            objectStoreNames: { contains: (n) => stores.has(n) },
            createObjectStore(n) {
              stores.add(n);
            },
            close() {
              this.closed = true;
            },
            transaction(storeName, txMode) {
              if (!stores.has(storeName)) throw Error("missing object store " + storeName);
              return transaction(dbRecord, txMode);
            },
          };
          db = dbRecord;
          dbs.set(name, db);
          r.result = db;
          r.onupgradeneeded?.();
        }
        r.result = db;
        r.onsuccess?.();
      });
      return r;
    },
  };
}

const storeDb = async (idb, writable = true, now = () => new Date().toISOString()) => openAtlasStore({ indexedDB: idb, writable, now });
const rawRecord = (idb, key) => idb.dbs.get(ATLAS_DB_NAME)?.data.get(key);

test("PERSISTENCE01 contract: revision history, limits, migrations and native backup round-trip", () => {
  assert.equal(ATLAS_STATE_SCHEMA, "skilltrail.atlas");
  assert.equal(ATLAS_STATE_VERSION, 2);
  assert.equal(ATLAS_BACKUP_FORMAT, "skilltrail.atlas.backup");
  assert.equal(ATLAS_BACKUP_VERSION, 2);
  assert.equal(GLOBAL_FORMAT, "skilltrail.academy.global-backup");
  assert.equal(GLOBAL_VERSION, 1, "global backup v1 remains unchanged");
  assert.equal(ATLAS_EVIDENCE_POLICY.id, "atlas@1");
  assert.deepEqual([...ATLAS_REVISION_KINDS], ["autosave", "check", "import", "manual", "restore", "start"]);
  const empty = createAtlasState();
  assert.deepEqual(empty, {
    schema: "skilltrail.atlas", version: 2, attempts: [], helpEvents: [], drafts: {}, revisions: {},
    javascript: {
      schema: "skilltrail.atlas.javascript", version: 2, drafts: {}, revisions: {}, attempts: [], assistanceEvents: [],
      preferences: { lastActivityId: null, lastScope: "module2" },
      module3: { schema: "skilltrail.atlas.javascript.module3", version: 1, drafts: {}, revisions: {}, attempts: [], assistanceEvents: [], preferences: { lastActivityId: null } },
    },
  });
  const state = createAtlasState();
  const revision = applyAtlasDraft(state, { activityId: "atlas.html-document", html: "<h1>A</h1>", css: "body { color: #20282b; }", kind: "autosave", at: T0, id: "rev-1" });
  assert.equal(revision.id, "rev-1");
  assert.deepEqual(state.drafts["atlas.html-document"], { html: "<h1>A</h1>", css: "body { color: #20282b; }", updatedAt: T0 });
  assert.equal(state.revisions["atlas.html-document"].length, 1);
  assert.equal(validateAtlasState(state), true);

  // Legacy proposed exports without `revisions` remain valid/importable and
  // migrate non-destructively to v2 with an empty JavaScript section.
  const legacy = { schema: "skilltrail.atlas", version: 1, attempts: [], helpEvents: [], drafts: { "atlas.html-document": { html: "<p>x</p>", css: "", updatedAt: T0 } } };
  assert.throws(() => validateAtlasState(legacy), /unsupported version/);
  assert.equal(validateAtlasState(migrateAtlasStateDocument(legacy)), true);
  assert.equal(parseAtlasBackup({ format: ATLAS_BACKUP_FORMAT, version: 1, exportedAt: T0, data: legacy }).data.revisions, undefined);
  const mergedLegacy = mergeAtlasBackup(createAtlasState(), { format: ATLAS_BACKUP_FORMAT, version: 1, exportedAt: T0, data: legacy });
  assert.equal(mergedLegacy.state.drafts["atlas.html-document"].html, "<p>x</p>");
  assert.equal(validateAtlasState(mergedLegacy.state), true);

  // Invalid revisions are refused: bad kind/date/order/duplicate id/size/cap.
  const bad = (mutate) => {
    const copy = structuredClone(state);
    mutate(copy);
    assert.throws(() => validateAtlasState(copy));
  };
  bad((d) => (d.revisions["atlas.html-document"][0].kind = "weird"));
  bad((d) => (d.revisions["atlas.html-document"][0].at = "2026-02-30T10:00:00Z"));
  bad((d) => (d.revisions["atlas.html-document"][0].html = "x".repeat(ATLAS_LIMITS.htmlChars + 1)));
  bad((d) => (d.revisions["atlas.html-document"].unshift({ id: "rev-0", at: T2, kind: "autosave", html: "", css: "" })));
  bad((d) => d.revisions["atlas.html-document"].unshift({ id: "rev-1", at: T0, kind: "autosave", html: "", css: "" }));
  bad((d) => (d.revisions["atlas.html-document"] = []));
  bad((d) => (d.revisions["bad id"] = [{ id: "rev-bad", at: T0, kind: "autosave", html: "", css: "" }]));
  bad((d) => (d.revisions["atlas.html-document"] = Array.from({ length: ATLAS_LIMITS.revisionsPerWork + 1 }, (_, i) => ({ id: "r" + i, at: addSeconds(T0, i), kind: "autosave", html: "", css: "" }))));
  bad((d) => (d.attempts = Array.from({ length: ATLAS_LIMITS.attempts + 1 }, () => ({ id: "a" }))));

  // Migration hook: current version accepted; a newer version is refused explicitly and never migrated.
  assert.equal(migrateAtlasStateDocument(state), state);
  assert.throws(() => migrateAtlasStateDocument({ ...state, version: 3 }), /newer version|unsupported version/i);
  assert.throws(() => migrateAtlasStateDocument({ ...state, schema: "other" }), /schema/);

  const backup = fullBackup();
  assert.equal(backup.format, ATLAS_BACKUP_FORMAT);
  assert.equal(backup.version, 2);
  assert.equal(backup.data.revisions["atlas.html-document"].length, 2);
  assert.equal(backup.data.drafts["atlas.html-document"].html, "<h1>Saved draft</h1>");
  assert.equal(backup.data.attempts[0].evaluationRef, "atlas:atlas.html-document@1");
  assert.equal(backup.data.attempts[0].checks.length, getReferential("atlas.html-document", 1).checks.length);
  assert.deepEqual(parseAtlasBackup(backup), backup);
  assert.throws(() => parseAtlasBackup({ ...backup, format: "wrong" }), /format/i);
  assert.throws(() => parseAtlasBackup({ ...backup, version: 3 }), /version/i);
  assert.throws(() => parseAtlasBackup({ ...backup, exportedAt: "bad" }), /exportedAt/i);
  assert.throws(() => parseAtlasBackup({ ...backup, data: { ...backup.data, revisions: { "atlas.html-document": [{ id: "bad", at: T0, kind: "weird", html: "", css: "" }] } } }), /revision kind/i);
  const parsed = parseAtlasBackup(backup);
  assert.notEqual(parsed.data, backup.data, "parsed backup is cloned");
});

test("PERSISTENCE01 contract: preview/merge revisions are additive, idempotent and keep current conflicts", () => {
  const backup = fullBackup();
  const empty = createAtlasState();
  const preview = previewAtlasMerge(empty, backup);
  assert.equal(preview.attempts.added, 1);
  assert.equal(preview.helpEvents.added, 1);
  assert.equal(preview.drafts.added, 1);
  assert.equal(preview.revisions.added, 2);
  assert.equal(preview.totals.added, 5);
  const first = mergeAtlasBackup(empty, backup);
  assert.equal(first.state.attempts.length, 1);
  assert.equal(first.state.helpEvents.length, 1);
  assert.equal(first.state.revisions["atlas.html-document"].length, 2);
  assert.equal(validateAtlasState(first.state), true);
  assert.deepEqual(creditedSkills(first.state), { "web.html-structure.apply": { independent: false, withHelp: true, attempts: 1 } });
  const secondPreview = previewAtlasMerge(first.state, backup);
  assert.equal(secondPreview.totals.added, 0);
  assert.equal(secondPreview.totals.duplicates, 5);
  const second = mergeAtlasBackup(first.state, backup);
  assert.deepEqual(second.state, first.state, "double import adds no duplicates");

  // Conflict: current draft/attempt/help/revision versions are kept; only new records are added.
  const current = structuredClone(first.state);
  current.drafts["atlas.html-document"].html = "<h1>Current edit</h1>";
  current.attempts[0].passed = false;
  current.attempts[0].outcome = "not-yet";
  current.attempts[0].checks = current.attempts[0].checks.map((c, i) => (i === 0 ? { ...c, ok: false } : c));
  current.revisions["atlas.html-document"][1].html = "<h1>Current check</h1>";
  const incoming = fullBackup();
  incoming.data.attempts.push(createAtlasAttempt({ id: "attempt-2", activityId: "atlas.html-document", version: 1, passed: true, checks: checksFor("atlas.html-document"), helpEventIds: [], at: T2 }));
  incoming.data.revisions["atlas.html-document"].push({ id: "rev-3", at: T2, kind: "import", html: "<h1>Incoming</h1>", css: "" });
  const conflictPreview = previewAtlasMerge(current, incoming);
  assert.equal(conflictPreview.attempts.conflicts, 1);
  assert.equal(conflictPreview.drafts.conflicts, 1);
  assert.equal(conflictPreview.revisions.conflicts, 1);
  assert.ok(conflictPreview.revisions.added >= 1);
  assert.ok(conflictPreview.attempts.added >= 1);
  const merged = mergeAtlasBackup(current, incoming);
  assert.equal(merged.state.drafts["atlas.html-document"].html, "<h1>Current edit</h1>", "draft conflict keeps current");
  assert.equal(merged.state.revisions["atlas.html-document"].find((r) => r.id === "rev-2").html, "<h1>Current check</h1>", "revision conflict keeps current");
  assert.equal(merged.state.attempts.find((a) => a.id === "attempt-1").passed, false, "attempt conflict keeps current");
  assert.ok(merged.state.attempts.some((a) => a.id === "attempt-2"), "new incoming attempt added");
  assert.ok(merged.state.revisions["atlas.html-document"].some((r) => r.id === "rev-3"), "new incoming revision added");
  assert.equal(validateAtlasState(merged.state), true);

  // Cap: importing beyond 40 revisions keeps the newest 40 and reports dropped ones.
  const many = createAtlasState();
  many.revisions["atlas.html-document"] = Array.from({ length: ATLAS_LIMITS.revisionsPerWork }, (_, i) => ({ id: "base-" + i, at: addSeconds(T0, i), kind: "manual", html: "", css: "" }));
  const extra = createAtlasState();
  extra.revisions["atlas.html-document"] = [0, 1, 2].map((i) => ({ id: "extra-" + i, at: addSeconds(T0, 100 + i), kind: "manual", html: "", css: "" }));
  const capped = mergeAtlasBackup(many, exportAtlasBackup(extra, T2));
  assert.equal(capped.state.revisions["atlas.html-document"].length, ATLAS_LIMITS.revisionsPerWork);
  assert.equal(capped.report.dropped, 3);
  assert.ok(capped.state.revisions["atlas.html-document"].some((r) => r.id === "extra-2"));
  assert.equal(validateAtlasState(capped.state), true);
});

test("PERSISTENCE01 storage: dedicated IndexedDB, serialized writes confirmed only after commit, reload restores all data", async () => {
  const idb = fakeIndexedDB({ delayCompleteMs: 35 });
  let tick = 0;
  const now = () => [T0, T1, T2, addSeconds(T0, 3)][Math.min(tick++, 3)];
  const store = await storeDb(idb, true, now);
  assert.equal(store.storageInfo().engine, "IndexedDB");
  assert.equal(store.storageInfo().database, ATLAS_DB_NAME);
  assert.equal(store.storageInfo().databaseVersion, ATLAS_DB_VERSION);
  assert.equal(store.storageInfo().store, ATLAS_STORE_NAME);
  assert.equal(store.storageInfo().rev, 0);
  assert.equal(store.storageInfo().fresh, true);
  assert.equal(rawRecord(idb, ATLAS_STATE_KEY), undefined);

  let resolved = false;
  const draftPromise = store.saveDraft("atlas.html-document", "<h1>Draft</h1>", "body { color: #20282b; }", "autosave").then((r) => {
    resolved = true;
    return r;
  });
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(resolved, false, "confirmation waits for the IndexedDB transaction to complete");
  assert.equal(rawRecord(idb, ATLAS_STATE_KEY), undefined, "nothing is confirmed before the transaction commits");
  const draftResult = await draftPromise;
  assert.equal(draftResult.ok, true);
  assert.equal(draftResult.rev, 1);
  const persistedAfterDraft = rawRecord(idb, ATLAS_STATE_KEY);
  assert.equal(persistedAfterDraft.rev, 1);
  assert.equal(JSON.parse(persistedAfterDraft.text).drafts["atlas.html-document"].html, "<h1>Draft</h1>");
  assert.equal(JSON.parse(persistedAfterDraft.text).revisions["atlas.html-document"][0].kind, "autosave");

  const help = createAtlasHelpEvent({ id: "help-1", activityId: "atlas.html-document", version: 1, index: 1, at: T1 });
  const helpResult = await store.addHelp(help);
  assert.equal(helpResult.ok, true);
  const attempt = createAtlasAttempt({ id: "attempt-1", activityId: "atlas.html-document", version: 1, passed: true, checks: checksFor("atlas.html-document"), helpEventIds: ["help-1"], at: T2 });
  const checkResult = await store.saveCheck({ activityId: "atlas.html-document", html: "<h1>Checked</h1>", css: "body { color: #20282b; }", attempt, at: T2 });
  assert.equal(checkResult.ok, true);
  const flush = await store.flush();
  assert.equal(flush.ok, true);
  assert.equal(store.storageInfo().rev, 3);
  assert.equal(rawRecord(idb, ATLAS_META_KEY).schema, ATLAS_STATE_SCHEMA);
  assert.equal(rawRecord(idb, ATLAS_META_KEY).version, ATLAS_STATE_VERSION);
  assert.equal(rawRecord(idb, ATLAS_META_KEY).rev, 3);
  const finalDoc = JSON.parse(rawRecord(idb, ATLAS_STATE_KEY).text);
  assert.equal(finalDoc.drafts["atlas.html-document"].html, "<h1>Checked</h1>");
  assert.equal(finalDoc.revisions["atlas.html-document"].length, 2);
  assert.equal(finalDoc.revisions["atlas.html-document"][1].kind, "check");
  assert.equal(finalDoc.helpEvents[0].id, "help-1");
  assert.equal(finalDoc.attempts[0].evaluationRef, "atlas:atlas.html-document@1");
  assert.equal(finalDoc.attempts[0].checks.length, getReferential("atlas.html-document", 1).checks.length);
  assert.equal(idb.dbs.size, 1, "only the dedicated skilltrail-atlas database is used");
  store.close();

  const reopened = await storeDb(idb, true, () => addSeconds(T0, 4));
  assert.equal(reopened.storageInfo().fresh, false);
  assert.equal(reopened.storageInfo().rev, 3);
  assert.equal(reopened.getDraft("atlas.html-document").html, "<h1>Checked</h1>");
  assert.equal(reopened.revisionsOf("atlas.html-document").length, 2);
  assert.equal(reopened.doc.helpEvents[0].id, "help-1");
  assert.equal(reopened.doc.attempts[0].id, "attempt-1");
  assert.equal(validateAtlasState(reopened.doc), true);
  reopened.close();
});

test("PERSISTENCE01 storage: autosave coalescing and bounded revision history", async () => {
  const idb = fakeIndexedDB();
  let time = T0;
  const store = await storeDb(idb, true, () => time);
  const first = await store.saveDraft("atlas.css-box-model", "<p>A</p>", "p { color: #20282b; }", "autosave");
  assert.equal(first.ok, true);
  time = addSeconds(T0, 30);
  const mergedAutosave = await store.saveDraft("atlas.css-box-model", "<p>AB</p>", "p { color: #20282b; }", "autosave");
  assert.equal(mergedAutosave.ok, true);
  assert.equal(mergedAutosave.detail.revision.id, first.detail.revision.id, "recent autosaves share one revision");
  assert.equal(store.revisionsOf("atlas.css-box-model").length, 1);
  time = addSeconds(T0, 30 + ATLAS_LIMITS.autosaveMergeMs / 1000 + 1);
  const separateAutosave = await store.saveDraft("atlas.css-box-model", "<p>ABC</p>", "p { color: #20282b; }", "autosave");
  assert.equal(separateAutosave.detail.revision.id === first.detail.revision.id, false, "an old autosave opens a new revision");
  assert.equal(store.revisionsOf("atlas.css-box-model").length, 2);
  time = addSeconds(time, 1);
  const check = await store.saveDraft("atlas.css-box-model", "<p>ABC</p>", "p { color: #20282b; }", "check");
  assert.equal(check.ok, true);
  assert.equal(store.revisionsOf("atlas.css-box-model").length, 3, "check snapshots are kept apart from autosaves");
  for (let i = 0; i < ATLAS_LIMITS.revisionsPerWork + 7; i++) {
    time = addSeconds(time, 1);
    const r = await store.saveDraft("atlas.css-box-model", "<p>" + i + "</p>", "p { color: #20282b; }", "manual");
    assert.equal(r.ok, true);
  }
  await store.flush();
  const revisions = store.revisionsOf("atlas.css-box-model");
  assert.equal(revisions.length, ATLAS_LIMITS.revisionsPerWork);
  assert.equal(revisions.at(-1).html, "<p>" + (ATLAS_LIMITS.revisionsPerWork + 6) + "</p>");
  assert.equal(validateAtlasState(store.doc), true);
  const persisted = JSON.parse(rawRecord(idb, ATLAS_STATE_KEY).text);
  assert.equal(persisted.revisions["atlas.css-box-model"].length, ATLAS_LIMITS.revisionsPerWork);
  store.close();
});

test("PERSISTENCE01 storage: queued writes are serialized; a stale concurrent tab is stopped as a conflict; read-only never writes", async () => {
  const idb = fakeIndexedDB();
  const a = await storeDb(idb, true, () => T0);
  const b = await storeDb(idb, true, () => T0);
  const writes = [];
  for (let i = 0; i < 4; i++) writes.push(a.saveDraft("atlas.html-document", "<p>" + i + "</p>", "", "autosave", { at: addSeconds(T0, i) }));
  const results = await Promise.all(writes);
  assert.ok(results.every((r) => r.ok));
  assert.deepEqual(results.map((r) => r.rev), [1, 2, 3, 4]);
  await a.flush();
  assert.equal(JSON.parse(rawRecord(idb, ATLAS_STATE_KEY).text).drafts["atlas.html-document"].html, "<p>3</p>");
  assert.equal(rawRecord(idb, ATLAS_STATE_KEY).rev, 4);

  // b loaded rev 0 and never saw a's writes: its write is refused in the transaction.
  const stale = await b.saveDraft("atlas.html-document", "<p>stale tab</p>", "", "autosave");
  assert.equal(stale.ok, false);
  assert.equal(stale.error.name, "ConflictError");
  assert.match(stale.error.message, /another tab/i);
  assert.equal(b.readOnly(), true);
  assert.match(b.readOnlyReason(), /another tab/i);
  assert.equal(b.doc.drafts["atlas.html-document"].html, "<p>stale tab</p>", "the stale tab keeps its edit on screen");
  assert.equal(JSON.parse(rawRecord(idb, ATLAS_STATE_KEY).text).drafts["atlas.html-document"].html, "<p>3</p>", "the persisted current version is untouched");
  assert.equal(rawRecord(idb, ATLAS_STATE_KEY).rev, 4);
  a.close();
  b.close();

  const ro = await storeDb(idb, false, () => T2);
  assert.equal(ro.readOnly(), true);
  assert.match(ro.readOnlyReason(), /Another tab is active/i);
  assert.equal(ro.getDraft("atlas.html-document").html, "<p>3</p>", "a read-only tab can read saved work");
  const roSave = await ro.saveDraft("atlas.html-document", "<p>read only</p>", "", "autosave");
  assert.equal(roSave.ok, false);
  assert.equal(roSave.readOnly, true);
  assert.equal(ro.doc.drafts["atlas.html-document"].html, "<p>read only</p>", "read-only edits stay in memory for the screen/session draft");
  assert.equal(rawRecord(idb, ATLAS_STATE_KEY).rev, 4, "read-only writes never reach IndexedDB");
  const roReplace = await ro.replaceDoc(createAtlasState());
  assert.equal(roReplace.ok, false);
  assert.equal(ro.doc.drafts["atlas.html-document"].html, "<p>read only</p>", "a read-only import cannot replace in-memory work either");
  ro.close();
});

test("PERSISTENCE01 storage: quota and interrupted transactions fail clearly, preserve drafts and never overwrite persisted data", async () => {
  const quotaIdb = fakeIndexedDB({ failPut: (key) => (key === ATLAS_STATE_KEY ? { name: "QuotaExceededError", message: "Synthetic quota" } : null) });
  const quota = await storeDb(quotaIdb, true, () => T0);
  const q = await quota.saveDraft("atlas.html-document", "<h1>Keep me</h1>", "", "autosave");
  assert.equal(q.ok, false);
  assert.equal(q.error.name, "QuotaExceededError");
  assert.match(q.error.message, /no room left/i);
  assert.equal(quota.error().name, "QuotaExceededError");
  assert.equal(quota.canWrite(), false);
  assert.equal(quota.getDraft("atlas.html-document").html, "<h1>Keep me</h1>", "the draft stays in memory on screen");
  assert.equal(rawRecord(quotaIdb, ATLAS_STATE_KEY), undefined, "nothing half-written on quota failure");
  const next = await quota.saveDraft("atlas.html-document", "<h1>Later</h1>", "", "autosave");
  assert.equal(next.ok, false, "saving remains blocked after the failure");
  assert.equal(rawRecord(quotaIdb, ATLAS_STATE_KEY), undefined);
  quota.close();

  // Atomic state+meta write: failing meta leaves the state untouched too.
  const metaFailIdb = fakeIndexedDB({ failPut: (key) => (key === ATLAS_META_KEY ? { name: "UnknownError", message: "Synthetic meta failure" } : null) });
  const metaFail = await storeDb(metaFailIdb, true, () => T0);
  const m = await metaFail.saveDraft("atlas.html-document", "<p>meta fail</p>", "", "autosave");
  assert.equal(m.ok, false);
  assert.match(m.error.message, /Saving failed/i);
  assert.ok(metaFail.getDraft("atlas.html-document").html.includes("meta fail"));
  assert.equal(rawRecord(metaFailIdb, ATLAS_STATE_KEY), undefined, "state and meta commit together or not at all");
  assert.equal(rawRecord(metaFailIdb, ATLAS_META_KEY), undefined);
  metaFail.close();

  const abortIdb = fakeIndexedDB({ failPut: (key) => (key === ATLAS_STATE_KEY ? { name: "AbortError", message: "Synthetic abort" } : null) });
  const aborted = await storeDb(abortIdb, true, () => T0);
  const a = await aborted.saveDraft("atlas.html-document", "<p>aborted</p>", "", "autosave");
  assert.equal(a.ok, false);
  assert.match(a.error.message, /interrupted before confirmation/i);
  assert.equal(aborted.getDraft("atlas.html-document").html, "<p>aborted</p>");
  assert.equal(rawRecord(abortIdb, ATLAS_STATE_KEY), undefined);
  aborted.close();

  // After a real failure, reopening a fresh tab reads the last confirmed state (nothing half-saved).
  const successIdb = fakeIndexedDB();
  const okStore = await storeDb(successIdb, true, () => T0);
  assert.equal((await okStore.saveDraft("atlas.html-document", "<p>confirmed</p>", "", "autosave")).ok, true);
  okStore.close();
  const faultLater = { failPut: null };
  // Reuse the same DB by wrapping put failure only for the next transaction via direct fake data check.
  const reopened = await storeDb(successIdb, true, () => T1);
  assert.equal(reopened.getDraft("atlas.html-document").html, "<p>confirmed</p>");
  reopened.close();
});

test("PERSISTENCE01 storage: unreadable/corrupt/newer saved data and unavailable IndexedDB are refused without overwriting; memory fallback works", async () => {
  const corruptSeed = new Map([[ATLAS_STATE_KEY, { text: "{broken json", rev: 1 }], [ATLAS_META_KEY, { schema: ATLAS_STATE_SCHEMA, version: ATLAS_STATE_VERSION, rev: 1, createdAt: T0, updatedAt: T0 }]]);
  const corruptIdb = fakeIndexedDB({ seed: { [ATLAS_DB_NAME]: corruptSeed } });
  await assert.rejects(() => storeDb(corruptIdb, true), /could not be read|left untouched/i);
  assert.equal(rawRecord(corruptIdb, ATLAS_STATE_KEY).text, "{broken json", "unreadable data is never overwritten");

  const invalidDoc = { ...createAtlasState(), attempts: [{ id: "x" }] };
  const invalidSeed = new Map([[ATLAS_STATE_KEY, { text: JSON.stringify(invalidDoc), rev: 1 }], [ATLAS_META_KEY, { schema: ATLAS_STATE_SCHEMA, version: ATLAS_STATE_VERSION, rev: 1, createdAt: T0, updatedAt: T0 }]]);
  const invalidIdb = fakeIndexedDB({ seed: { [ATLAS_DB_NAME]: invalidSeed } });
  await assert.rejects(() => storeDb(invalidIdb, true), /could not be read|left untouched/i);
  assert.equal(JSON.parse(rawRecord(invalidIdb, ATLAS_STATE_KEY).text).attempts[0].id, "x");

  const newerDoc = { ...createAtlasState(), version: 3 };
  const newerSeed = new Map([[ATLAS_STATE_KEY, { text: JSON.stringify(newerDoc), rev: 1 }], [ATLAS_META_KEY, { schema: ATLAS_STATE_SCHEMA, version: 3, rev: 1, createdAt: T0, updatedAt: T0 }]]);
  const newerIdb = fakeIndexedDB({ seed: { [ATLAS_DB_NAME]: newerSeed } });
  await assert.rejects(() => storeDb(newerIdb, true), /newer version|left untouched/i);
  assert.equal(JSON.parse(rawRecord(newerIdb, ATLAS_STATE_KEY).text).version, 3, "newer saved state is left untouched");

  await assert.rejects(() => openAtlasStore({ indexedDB: null }), /IndexedDB is not available/i);
  assert.match(describeAtlasStorageError(Object.assign(Error("q"), { name: "QuotaExceededError" })).message, /no room left/i);
  assert.match(describeAtlasStorageError(Object.assign(Error("c"), { name: "ConflictError" })).message, /another tab/i);
  assert.match(describeAtlasStorageError(Object.assign(Error("a"), { name: "AbortError" })).message, /interrupted before confirmation/i);

  const fallback = createAtlasMemoryStore({ problem: Object.assign(Error("IndexedDB is unavailable; nothing was overwritten."), { name: "AtlasStorageUnavailableError" }), now: () => T0 });
  assert.equal(fallback.readOnly(), true);
  assert.equal(fallback.canWrite(), false);
  assert.equal(fallback.error().name, "AtlasStorageUnavailableError");
  const saved = await fallback.saveDraft("atlas.html-document", "<p>memory</p>", "", "autosave");
  assert.equal(saved.ok, false);
  assert.equal(fallback.getDraft("atlas.html-document").html, "<p>memory</p>", "fallback keeps work in memory for export");
  assert.equal(fallback.snapshot().drafts["atlas.html-document"].html, "<p>memory</p>");
  const replaced = await fallback.replaceDoc(createAtlasState());
  assert.equal(replaced.ok, false);
  assert.equal(fallback.getDraft("atlas.html-document").html, "<p>memory</p>");
  assert.equal((await fallback.flush()).ok, false);
});

test("PERSISTENCE01 storage: replaceDoc (import) is atomic and leaves current saved state unchanged on failure", async () => {
  const idb = fakeIndexedDB();
  const store = await storeDb(idb, true, () => T0);
  assert.equal((await store.saveDraft("atlas.html-document", "<p>current</p>", "", "autosave")).ok, true);
  await store.flush();
  const before = JSON.parse(rawRecord(idb, ATLAS_STATE_KEY).text);
  const imported = structuredClone(createAtlasState());
  imported.drafts["atlas.html-document"] = { html: "<p>imported</p>", css: "", updatedAt: T1 };
  imported.revisions["atlas.html-document"] = [{ id: "import-rev", at: T1, kind: "import", html: "<p>imported</p>", css: "" }];
  const replaced = await store.replaceDoc(imported);
  assert.equal(replaced.ok, true);
  await store.flush();
  assert.equal(store.getDraft("atlas.html-document").html, "<p>imported</p>");
  assert.equal(JSON.parse(rawRecord(idb, ATLAS_STATE_KEY).text).drafts["atlas.html-document"].html, "<p>imported</p>");
  assert.equal(store.revisionsOf("atlas.html-document")[0].id, "import-rev");
  assert.ok(store.storageInfo().rev >= 2);

  // A validation failure (invalid document) changes neither memory nor database.
  const beforeFail = JSON.parse(rawRecord(idb, ATLAS_STATE_KEY).text);
  const bad = await store.replaceDoc({ ...imported, attempts: [{ id: "forged" }] });
  assert.equal(bad.ok, false);
  assert.equal(store.getDraft("atlas.html-document").html, "<p>imported</p>");
  assert.deepEqual(JSON.parse(rawRecord(idb, ATLAS_STATE_KEY).text), beforeFail);
  assert.equal(beforeFail.schema, "skilltrail.atlas");
  store.close();
});

test("PERSISTENCE REVIEW01 AP-001: unknown historical references stay valid on save/import/reopen without crediting skills; corrupt and newer documents are still refused", async () => {
  const legacyState = createAtlasState();
  legacyState.attempts.push({
    id: "attempt-legacy-v999",
    activityId: "atlas.html-document",
    version: 999,
    evaluationRef: "atlas:atlas.html-document@999",
    at: T0,
    passed: true,
    checks: [{ id: "legacy-check", ok: true }],
    helpEventIds: [],
    outcome: "independent",
  });
  // Strict validation remains available for callers that ask for it, while all
  // persistence/backup paths share the structural rule.
  assert.throws(() => validateAtlasState(legacyState), /unknown activity\/version/i);
  assert.equal(validateAtlasStateStructure(legacyState), true);
  const exported = exportAtlasBackup(legacyState, T1);
  assert.deepEqual(parseAtlasBackup(exported).data, legacyState);
  assert.deepEqual(creditedSkills(legacyState), {}, "unknown historical version credits no skill");
  assert.deepEqual(mergeAtlasBackup(createAtlasState(), exported).state.attempts[0].evaluationRef, "atlas:atlas.html-document@999");

  const idb = fakeIndexedDB();
  const store = await storeDb(idb, true, () => T1);
  const imported = parseAtlasBackup(exported);
  assert.equal((await store.replaceDoc(imported.data)).ok, true);
  assert.equal((await store.flush()).ok, true);
  assert.equal(store.doc.attempts[0].evaluationRef, "atlas:atlas.html-document@999");
  assert.deepEqual(creditedSkills(store.doc), {});
  store.close();

  // The independent reproduction case: reopening the exact saved document must
  // not turn it unreadable/read-only, and new writes must still work.
  const reopened = await storeDb(idb, true, () => T2);
  assert.equal(reopened.readOnly(), false);
  assert.equal(reopened.error(), null);
  assert.equal(reopened.canWrite(), true);
  assert.equal(reopened.doc.attempts.length, 1);
  assert.equal(reopened.doc.attempts[0].evaluationRef, "atlas:atlas.html-document@999");
  assert.deepEqual(creditedSkills(reopened.doc), {});
  const later = await reopened.saveDraft("atlas.html-document", "<p>after reopen</p>", "", "autosave");
  assert.equal(later.ok, true);
  assert.equal((await reopened.flush()).ok, true);
  assert.equal(reopened.getDraft("atlas.html-document").html, "<p>after reopen</p>");
  reopened.close();

  // Truly corrupt historical records and incompatible schema versions stay refused.
  const corrupt = structuredClone(legacyState);
  corrupt.attempts[0].checks[0].ok = "yes";
  assert.throws(() => validateAtlasStateStructure(corrupt), /boolean/i);
  assert.throws(() => exportAtlasBackup(corrupt, T1), /boolean/i);
  assert.throws(() => parseAtlasBackup({ format: ATLAS_BACKUP_FORMAT, version: 2, exportedAt: T1, data: corrupt }), /boolean/i);
  const badIdb = fakeIndexedDB();
  const badStore = await storeDb(badIdb, true, () => T1);
  const refused = await badStore.replaceDoc(corrupt);
  assert.equal(refused.ok, false);
  assert.equal(rawRecord(badIdb, ATLAS_STATE_KEY), undefined, "corrupt documents never reach IndexedDB");
  const corruptSaved = structuredClone(legacyState);
  corruptSaved.attempts[0].checks = [];
  assert.throws(() => validateAtlasStateStructure(corruptSaved), /non-empty/i, "corrupt check list still refused");
  badStore.close();
});

test("PERSISTENCE REVIEW01 AP-002: real UTF-8 bytes (ASCII, accents, CJK, emoji, JSON indentation) bound state and backups; accepted exports stay re-importable", async () => {
  for (const [text, expected] of [["", 0], ["abc", 3], ["éàç", 6], ["漢字", 6], ["😀", 4], ["Aé漢😀", 10]]) {
    assert.equal(utf8ByteLength(text), expected);
    assert.equal(utf8ByteLength(text), Buffer.byteLength(text, "utf8"));
  }
  const draftsState = (text, count) => {
    const state = createAtlasState();
    for (let i = 0; i < count; i++) state.drafts[`atlas.work-${i}`] = { html: text, css: "", updatedAt: T0 };
    return state;
  };
  const acceptedCases = [
    ["ascii", "a".repeat(20000), 90],
    ["accent", "é".repeat(20000), 60],
    ["cjk", "漢".repeat(20000), 50],
    ["emoji", "😀".repeat(10000), 80],
  ];
  for (const [label, text, count] of acceptedCases) {
    const state = draftsState(text, count);
    const compactBytes = utf8ByteLength(JSON.stringify(state));
    assert.ok(compactBytes <= ATLAS_LIMITS.stateBytes, label + " compact state fits the byte limit");
    const backup = exportAtlasBackup(state, T2);
    const textOut = serializeAtlasBackup(backup);
    assert.equal(utf8ByteLength(textOut), Buffer.byteLength(textOut, "utf8"), label + " export byte count matches disk bytes");
    assert.ok(utf8ByteLength(textOut) <= ATLAS_LIMITS.backupBytes);
    assert.deepEqual(parseAtlasBackup(JSON.parse(textOut)), backup, label + " export is re-importable");
    assert.equal(parseAtlasBackup(backup).data.drafts["atlas.work-0"].html.length, text.length);
  }

  // Independent reproduction: 90 drafts of 20,000 CJK chars are under the old
  // JavaScript length limit but over 5 MB UTF-8 on disk.
  const repro = draftsState("漢".repeat(20000), 90);
  assert.ok(JSON.stringify(repro).length < ATLAS_LIMITS.stateChars);
  assert.ok(utf8ByteLength(JSON.stringify(repro)) > ATLAS_LIMITS.backupBytes);
  assert.throws(() => validateAtlasStateStructure(repro), /UTF-8 bytes|byte storage limit/i);
  assert.throws(() => exportAtlasBackup(repro, T2), /UTF-8 bytes|byte storage limit/i);
  assert.throws(() => parseAtlasBackup({ format: ATLAS_BACKUP_FORMAT, version: 1, exportedAt: T2, data: repro }), /UTF-8 bytes|byte storage limit/i);
  const emojiOver = draftsState("😀".repeat(10000), 100);
  assert.throws(() => validateAtlasStateStructure(emojiOver), /UTF-8 bytes|byte storage limit/i);

  // JSON indentation effect: the compact state fits the 4 MB byte limit, but
  // the final indented backup file exceeds 5 MB. Both export and import refuse it.
  const indented = createAtlasState();
  for (let a = 0; a < 1000; a++) {
    const checks = [];
    for (let c = 0; c < 100; c++) checks.push({ id: "c" + c, ok: true });
    indented.attempts.push({
      id: "a" + a,
      activityId: "atlas.html-document",
      version: 999,
      evaluationRef: "atlas:atlas.html-document@999",
      at: T0,
      passed: true,
      checks,
      helpEventIds: [],
      outcome: "independent",
    });
  }
  assert.equal(validateAtlasStateStructure(indented), true);
  const compact = utf8ByteLength(JSON.stringify(indented));
  const pretty = utf8ByteLength(serializeAtlasBackup({ format: ATLAS_BACKUP_FORMAT, version: 1, exportedAt: T2, data: indented }));
  assert.ok(compact < ATLAS_LIMITS.stateBytes, "compact state " + compact + " fits 4 MB");
  assert.ok(pretty > ATLAS_LIMITS.backupBytes, "indented backup " + pretty + " exceeds 5 MB");
  assert.throws(() => exportAtlasBackup(indented, T2), /UTF-8 bytes after JSON indentation|5,000,000-byte limit/i);
  assert.throws(() => parseAtlasBackup({ format: ATLAS_BACKUP_FORMAT, version: 1, exportedAt: T2, data: indented }), /UTF-8 bytes after JSON indentation|5,000,000-byte limit/i);

  // Storage validation uses the same real byte count and never writes the oversized state.
  const idb = fakeIndexedDB();
  const store = await storeDb(idb, true, () => T0);
  const refused = await store.replaceDoc(repro);
  assert.equal(refused.ok, false);
  assert.match(refused.error.message, /UTF-8 bytes|byte storage limit/i);
  assert.equal((await store.flush()).ok, false);
  assert.equal(rawRecord(idb, ATLAS_STATE_KEY), undefined);
  store.close();
});

test("PERSISTENCE REVIEW01 AP-003: a rejected draft keeps the previous saved version, flush does not report success, and later valid saves still work", async () => {
  const idb = fakeIndexedDB();
  const store = await storeDb(idb, true, () => T0);
  assert.equal((await store.saveDraft("atlas.html-document", "<p>old saved</p>", "", "autosave")).ok, true);
  assert.equal((await store.flush()).ok, true);
  const before = JSON.parse(rawRecord(idb, ATLAS_STATE_KEY).text);
  const tooLong = "<p>" + "x".repeat(ATLAS_LIMITS.htmlChars) + "</p>";
  const failed = await store.saveDraft("atlas.html-document", tooLong, "", "autosave");
  assert.equal(failed.ok, false);
  assert.equal(failed.error.name, "AtlasValidationError");
  assert.match(failed.error.message, /size limit/i);
  assert.equal(store.getDraft("atlas.html-document").html, "<p>old saved</p>", "the failed draft does not replace the saved version");
  const flushed = await store.flush();
  assert.equal(flushed.ok, false, "flush surfaces the rejected write instead of claiming success");
  assert.match(flushed.error.message, /size limit/i);
  assert.equal(store.error(), null, "a validation rejection does not permanently lock storage");
  assert.equal(store.canWrite(), true);
  assert.deepEqual(JSON.parse(rawRecord(idb, ATLAS_STATE_KEY).text), before, "the persisted state is untouched");

  assert.equal((await store.saveDraft("atlas.html-document", "<p>later valid</p>", "", "autosave")).ok, true);
  const flushedLater = await store.flush();
  assert.equal(flushedLater.ok, true);
  assert.equal(flushedLater.error, null);
  assert.equal(store.getDraft("atlas.html-document").html, "<p>later valid</p>");
  store.close();
});

test("ATLAS SKILL PASSPORT: confirmedSnapshot advances only after commit and excludes failed optimistic attempts", async () => {
  let failStatePut = false;
  const idb = fakeIndexedDB({
    failPut: (key) => (failStatePut && key === ATLAS_STATE_KEY ? { name: "QuotaExceededError", message: "Synthetic quota failure" } : null),
  });
  const store = await storeDb(idb, true, () => T0);
  assert.equal(store.confirmedSnapshot().attempts.length, 0);
  const firstAttempt = createAtlasAttempt({
    id: "saved-attempt",
    activityId: "atlas.html-document",
    version: 1,
    passed: true,
    checks: checksFor("atlas.html-document"),
    helpEventIds: [],
    at: T1,
  });
  const first = await store.saveCheck({
    activityId: "atlas.html-document",
    html: "<!doctype html><html lang='en'>…</html>",
    css: "",
    attempt: firstAttempt,
    at: T1,
  });
  assert.equal(first.ok, true);
  assert.equal((await store.flush()).ok, true);
  assert.equal(store.confirmedSnapshot().attempts.length, 1);
  assert.equal(store.confirmedSnapshot().attempts[0].id, "saved-attempt");
  assert.deepEqual(creditedSkills(store.confirmedSnapshot()), {
    "web.html-structure.apply": { independent: true, withHelp: false, attempts: 1 },
  });

  failStatePut = true;
  const secondAttempt = createAtlasAttempt({
    id: "unsaved-attempt",
    activityId: "atlas.html-document",
    version: 1,
    passed: true,
    checks: checksFor("atlas.html-document"),
    helpEventIds: [],
    at: T2,
  });
  const second = await store.saveCheck({
    activityId: "atlas.html-document",
    html: "<!doctype html><html lang='en'>…</html>",
    css: "",
    attempt: secondAttempt,
    at: T2,
  });
  assert.equal(second.ok, false);
  assert.equal(store.doc.attempts.length, 2, "the editor's optimistic document may include the unsaved attempt");
  assert.equal(store.confirmedSnapshot().attempts.length, 1, "the confirmed snapshot keeps only the committed attempt");
  assert.equal(store.confirmedSnapshot().attempts[0].id, "saved-attempt");
  assert.equal(creditedSkills(store.confirmedSnapshot())["web.html-structure.apply"].attempts, 1, "failed write never increases credited evidence");
  assert.equal(store.error()?.name, "QuotaExceededError");
  store.close();
});

test("PERSISTENCE01 preview: internal fragment links resolve inside the same srcdoc document without changing CSP", () => {
  const preview = renderPreviewDocument({
    html: '<!doctype html><html lang="en"><head><title>x</title></head><body><a href="#main">Skip to main content</a><main id="main">Main</main><a href="https://evil.invalid">External</a><script>window.__x=1</script></body></html>',
    css: "html { scroll-behavior: smooth; }",
  });
  assert.match(preview.srcdoc, /<a href="about:srcdoc#main">Skip to main content<\/a>/);
  assert.ok(!preview.srcdoc.includes('href="#main"'), "a bare fragment would leave the sandboxed srcdoc document");
  assert.ok(!preview.srcdoc.includes("evil.invalid") && !preview.srcdoc.includes("window.__x"));
  assert.ok(!preview.srcdoc.includes("<base"), "base-uri 'none' forbids a base element");
  assert.ok(preview.srcdoc.includes("base-uri 'none'") && preview.srcdoc.includes("script-src 'none'"));
  assert.ok(preview.srcdoc.includes("about:srcdoc#main"));
  assert.match(preview.safeHtml.html, /href="#main"/, "the sanitized document keeps its original fragment for checks");
});

function jsPassingSummary(itemId = "atlas.js-variables-types", meta = {}) {
  const item = getAtlasJsCurriculumItem(itemId);
  const plan = getAtlasJsCurriculumPlan(itemId);
  const envelope = (scenario) => ({ type: "result", result: {
    v: 1, type: "result", id: "js-eval-1", kind: "evaluation", status: "ok",
    validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
    observation: { type: scenario.expectedType, value: scenario.expectedValue },
    domReadings: [], console: [], snapshotHtml: null, elements: null, error: null, timings: { executeMs: 1, totalMs: 2 },
  } });
  const results = plan.scenarios.map((scenario) => evaluateAtlasJsCurriculumScenario(item, scenario, envelope(scenario)));
  return summarizeAtlasJsCurriculumEvaluation(item, results, {
    expectedScenarios: plan.scenarios, seed: plan.seed, fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount, hintsUsed: 0, ...meta,
  });
}

function jsStoredAssistance(id, kind, hintIndex, at, itemId = "atlas.js-variables-types") {
  return createStoredAtlasJsAssistanceEvent({ id, itemId, kind, hintIndex, at, sequence: 0 });
}

function domPassingSummary(itemId = "atlas.js-dom-updating", meta = {}) {
  const item = getAtlasJsDomItem(itemId);
  const plan = getAtlasJsDomPlan(itemId);
  const envelope = (scenario) => {
    const snapshotHtml = `<main id="snap">${[...new Set([...scenario.observeIds, ...Object.keys(scenario.expectedClasses)])].map((id) => {
      const text = scenario.observeIds.includes(id) ? scenario.expectedTexts[id] : "";
      const cls = scenario.expectedClasses[id]?.join(" ") || "";
      return `<p id="${id}"${cls ? ` class="${cls}"` : ""}>${String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</p>`;
    }).join("")}</main>`;
    return { type: "result", result: {
      v: 1, type: "result", id: "dom-eval-1", kind: "evaluation", status: "ok",
      validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
      observation: { type: "undefined", value: null },
      domReadings: scenario.observeIds.map((id) => ({ id, exists: true, text: scenario.expectedTexts[id] })),
      console: [], snapshotHtml, elements: [], error: null, timings: { executeMs: 1, totalMs: 2 },
    } };
  };
  const results = plan.scenarios.map((scenario) => evaluateAtlasJsDomScenario(item, scenario, envelope(scenario)));
  return summarizeAtlasJsDomEvaluation(item, results, {
    expectedScenarios: plan.scenarios, seed: plan.seed, fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount, hintsUsed: 0, ...meta,
  });
}

test("JSPERSIST storage: v1 saved document migrates to v2 non-destructively and JS data survives reload in the same ATLAS database", async () => {
  const v1Doc = {
    schema: ATLAS_STATE_SCHEMA, version: 1,
    attempts: [createAtlasAttempt({ id: "html-attempt-1", activityId: "atlas.html-document", version: 1, passed: true, checks: checksFor("atlas.html-document"), helpEventIds: ["html-help-1"], at: T1 })],
    helpEvents: [createAtlasHelpEvent({ id: "html-help-1", activityId: "atlas.html-document", version: 1, index: 1, at: T0 })],
    drafts: { "atlas.html-document": { html: "<h1>Preserved HTML draft</h1>", css: "body { color: #20282b; }", updatedAt: T1 } },
    revisions: { "atlas.html-document": [{ id: "html-rev-1", at: T0, kind: "import", html: "<h1>Preserved HTML draft</h1>", css: "body { color: #20282b; }" }] },
  };
  const v1Seed = new Map([
    [ATLAS_STATE_KEY, { text: JSON.stringify(v1Doc), rev: 1 }],
    [ATLAS_META_KEY, { schema: ATLAS_STATE_SCHEMA, version: 1, rev: 1, createdAt: T0, updatedAt: T0 }],
  ]);
  const idb = fakeIndexedDB({ seed: { [ATLAS_DB_NAME]: v1Seed } });
  let tick = 0;
  const now = () => addSeconds(T0, ++tick);
  const store = await storeDb(idb, true, now);
  assert.equal(store.doc.version, 2);
  assert.equal(store.doc.schema, "skilltrail.atlas");
  assert.equal(store.doc.drafts["atlas.html-document"].html, "<h1>Preserved HTML draft</h1>");
  assert.equal(store.doc.revisions["atlas.html-document"][0].id, "html-rev-1");
  assert.equal(store.doc.attempts[0].id, "html-attempt-1");
  assert.equal(store.doc.helpEvents[0].id, "html-help-1");
  assert.deepEqual(store.doc.javascript.drafts, {});
  assert.equal(store.doc.javascript.schema, "skilltrail.atlas.javascript");

  const first = await store.saveJsDraft("atlas.js-variables-types", "function productPriceLabel() { return 'v1'; }", "start");
  assert.equal(first.ok, true);
  const nowAt = addSeconds(T0, 50);
  const hint = jsStoredAssistance("js-help-hint-1", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, addSeconds(T0, 40));
  assert.equal((await store.addJsAssistanceEvent(hint)).ok, true);
  const attempt = createAtlasJsAttemptFromSummary(jsPassingSummary("atlas.js-variables-types", { hintsUsed: 1 }), {
    id: "js-attempt-1", at: nowAt, codeRevisionId: "js-check-1", assistanceEventIds: [hint.id],
  });
  const check = await store.saveJsCheck({ activityId: "atlas.js-variables-types", code: "function productPriceLabel() { return 'checked'; }", attempt, at: nowAt });
  assert.equal(check.ok, true);
  assert.equal((await store.setJsPreference({ lastActivityId: "atlas.js-variables-types" })).ok, true);
  assert.equal((await store.flush()).ok, true);
  assert.equal(rawRecord(idb, ATLAS_META_KEY).version, ATLAS_STATE_VERSION);
  assert.equal(rawRecord(idb, ATLAS_META_KEY).version, 2);
  const raw = JSON.parse(rawRecord(idb, ATLAS_STATE_KEY).text);
  assert.equal(raw.version, 2);
  assert.equal(raw.drafts["atlas.html-document"].html, "<h1>Preserved HTML draft</h1>");
  assert.equal(raw.javascript.attempts.length, 1);
  assert.equal(raw.javascript.attempts[0].status, "passed");
  assert.equal(raw.javascript.attempts[0].outcome, "with-help");
  assert.equal(raw.javascript.attempts[0].assistanceEventIds[0], hint.id);
  assert.equal(raw.javascript.assistanceEvents.length, 1);
  assert.equal(raw.javascript.preferences.lastActivityId, "atlas.js-variables-types");
  assert.equal(store.confirmedSnapshot().javascript.attempts.length, 1);
  store.close();

  const reopened = await storeDb(idb, true, () => addSeconds(T0, 80));
  assert.equal(reopened.doc.version, 2);
  assert.equal(reopened.getDraft("atlas.html-document").html, "<h1>Preserved HTML draft</h1>");
  assert.equal(reopened.getJsDraft("atlas.js-variables-types").code, "function productPriceLabel() { return 'checked'; }");
  assert.equal(reopened.jsRevisionsOf("atlas.js-variables-types").length, 2);
  assert.equal(reopened.jsAttempts().length, 1);
  assert.equal(reopened.jsAttempts()[0].id, "js-attempt-1");
  assert.equal(reopened.jsAssistanceEvents()[0].id, "js-help-hint-1");
  assert.equal(reopened.jsPreferences().lastActivityId, "atlas.js-variables-types");
  assert.equal(reopened.confirmedSnapshot().attempts[0].id, "html-attempt-1");
  assert.equal(reopened.confirmedSnapshot().javascript.attempts[0].id, "js-attempt-1");
  assert.deepEqual(creditedSkills(reopened.doc), {
    "web.html-structure.apply": { independent: false, withHelp: true, attempts: 1 },
    "web.js-variables-types.apply": { independent: false, withHelp: true, attempts: 1 },
  });
  assert.equal(atlasEvidence(reopened.doc).totals.attempts, 2, "confirmed HTML/CSS and durable @3 JavaScript attempts are both projected");
  reopened.close();
});

test("JSPERSIST storage: serialized JS writes confirm only after transaction commit; quota failure never confirms an optimistic attempt; read-only and memory fallback stay honest", async () => {
  let failStatePut = false;
  const idb = fakeIndexedDB({
    delayCompleteMs: 20,
    failPut: (key) => (failStatePut && key === ATLAS_STATE_KEY ? { name: "QuotaExceededError", message: "Synthetic quota failure" } : null),
  });
  let tick = 0;
  const now = () => addSeconds(T0, ++tick);
  const store = await storeDb(idb, true, now);
  const save1 = store.saveJsDraft("atlas.js-variables-types", "const first = 1;", "autosave");
  assert.equal(store.getJsDraft("atlas.js-variables-types").code, "const first = 1;", "optimistic editor draft is visible");
  assert.equal(store.confirmedSnapshot().javascript.drafts["atlas.js-variables-types"], undefined, "nothing is confirmed before transaction completion");
  assert.equal((await save1).ok, true);
  assert.equal((await store.flush()).ok, true);
  assert.equal(store.confirmedSnapshot().javascript.drafts["atlas.js-variables-types"].code, "const first = 1;");

  const hint = jsStoredAssistance("js-help-hint-1", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, 1, addSeconds(T0, 5));
  const attempt1 = createAtlasJsAttemptFromSummary(jsPassingSummary("atlas.js-variables-types", { hintsUsed: 1 }), {
    id: "js-attempt-1", at: addSeconds(T0, 6), codeRevisionId: "js-check-1", assistanceEventIds: [hint.id],
  });
  assert.equal((await store.addJsAssistanceEvent(hint)).ok, true);
  const savedCheck = await store.saveJsCheck({ activityId: "atlas.js-variables-types", code: "const checked = 1;", attempt: attempt1, at: addSeconds(T0, 6) });
  assert.equal(savedCheck.ok, true);
  assert.equal((await store.flush()).ok, true);
  assert.equal(store.confirmedSnapshot().javascript.attempts.length, 1);
  const beforeFailureRaw = rawRecord(idb, ATLAS_STATE_KEY).text;

  failStatePut = true;
  const attempt2 = createAtlasJsAttemptFromSummary(jsPassingSummary("atlas.js-variables-types", { hintsUsed: 1 }), {
    id: "js-attempt-2", at: addSeconds(T0, 12), codeRevisionId: "js-check-2", assistanceEventIds: [hint.id],
  });
  const failedCheck = await store.saveJsCheck({ activityId: "atlas.js-variables-types", code: "const unsaved = 2;", attempt: attempt2, at: addSeconds(T0, 12) });
  assert.equal(failedCheck.ok, false);
  assert.equal(store.error()?.name, "QuotaExceededError");
  assert.equal(store.doc.javascript.attempts.length, 2, "optimistic editor document may hold the unsaved attempt");
  assert.equal(store.confirmedSnapshot().javascript.attempts.length, 1, "confirmed snapshot excludes the unconfirmed attempt");
  assert.equal(store.confirmedSnapshot().javascript.attempts[0].id, "js-attempt-1");
  assert.equal(rawRecord(idb, ATLAS_STATE_KEY).text, beforeFailureRaw, "quota failure leaves stored document byte-for-byte unchanged");
  const afterFailDraft = await store.saveJsDraft("atlas.js-variables-types", "const third = 3;", "autosave");
  assert.equal(afterFailDraft.ok, false);
  assert.equal(rawRecord(idb, ATLAS_STATE_KEY).text, beforeFailureRaw, "no later JS write overwrites saved data after a storage failure");
  store.close();

  // Read-only tab: JS writes never reach IndexedDB; optimistic currentDoc is in memory only.
  const readOnlyIdb = fakeIndexedDB();
  const writer = await storeDb(readOnlyIdb, true, () => T1);
  const ro = await storeDb(readOnlyIdb, false, () => T2);
  assert.equal(ro.canWrite(), false);
  assert.equal(ro.readOnly(), true);
  const roSave = await ro.saveJsDraft("atlas.js-variables-types", "const readonly = 1;", "autosave");
  assert.equal(roSave.ok, false);
  assert.equal(roSave.readOnly, true);
  assert.equal(roSave.error?.name, "ReadOnlyError");
  const roCheck = await ro.addJsAssistanceEvent(jsStoredAssistance("js-help-ro", ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution, null, T2));
  assert.equal(roCheck.ok, false);
  assert.equal(ro.confirmedSnapshot().javascript.drafts["atlas.js-variables-types"], undefined);
  assert.equal(rawRecord(readOnlyIdb, ATLAS_STATE_KEY), undefined, "read-only JS writes never create or change stored data");
  ro.close();
  writer.close();

  // Memory fallback reports failures and exposes optimistic JS work only in memory.
  const fallback = createAtlasMemoryStore({ problem: Object.assign(Error("IndexedDB unavailable"), { name: "AtlasStorageUnavailableError" }), now: () => T0 });
  const memSave = await fallback.saveJsDraft("atlas.js-variables-types", "const memory = 1;", "autosave");
  assert.equal(memSave.ok, false);
  assert.equal(fallback.getJsDraft("atlas.js-variables-types").code, "const memory = 1;");
  assert.equal(fallback.confirmedSnapshot().javascript.drafts["atlas.js-variables-types"], undefined);
  const memAttempt = createAtlasJsAttemptFromSummary(jsPassingSummary(), { id: "js-mem-attempt", at: T0, codeRevisionId: "js-mem-check", assistanceEventIds: [] });
  const memCheck = await fallback.saveJsCheck({ activityId: "atlas.js-variables-types", code: "const memory = 1;", attempt: memAttempt, at: T0 });
  assert.equal(memCheck.ok, false);
  assert.equal(fallback.confirmedSnapshot().javascript.attempts.length, 0);
});

test("JSPERSIST storage: queued JS writes collide safely across stale revisions and retention never leaves orphan attempt references", async () => {
  const idb = fakeIndexedDB({ delayCompleteMs: 5 });
  let tick = 0;
  const now = () => addSeconds(T0, ++tick);
  const a = await storeDb(idb, true, now);
  const b = await storeDb(idb, true, now);
  assert.equal((await a.saveJsDraft("atlas.js-variables-types", "const a = 1;", "autosave")).ok, true);
  assert.equal((await a.flush()).ok, true);
  // Store b has a stale queued revision: its write is refused as a conflict.
  const stale = await b.saveJsDraft("atlas.js-variables-types", "const stale = 1;", "autosave");
  assert.equal(stale.ok, false);
  assert.equal(stale.error?.name, "ConflictError");
  assert.match(b.readOnlyReason() ?? "", /another tab|reload/i);
  a.close();
  b.close();

  // JSP-003 through the public storage API: ordinary draft revisions keep the
  // 40-draft cap while an evaluated attempt and its check revision survive.
  const capIdb = fakeIndexedDB();
  let capTick = 0;
  const capNow = () => addSeconds(T0, ++capTick * 200);
  const cap = await storeDb(capIdb, true, capNow);
  const firstAt = capNow();
  const firstAttempt = createAtlasJsAttemptFromSummary(jsPassingSummary(), { id: "cap-attempt-0", at: firstAt, codeRevisionId: "cap-check-0", assistanceEventIds: [] });
  const firstCheck = await cap.saveJsCheck({ activityId: "atlas.js-variables-types", code: "const cap = 0;", attempt: firstAttempt, at: firstAt });
  assert.equal(firstCheck.ok, true);
  let lastDraft;
  for (let i = 1; i <= 100; i++) {
    lastDraft = await cap.saveJsDraft("atlas.js-variables-types", `const capDraft = ${i};`, "manual");
    assert.equal(lastDraft.ok, true);
  }
  assert.equal((await cap.flush()).ok, true);
  const revisions = cap.jsRevisionsOf("atlas.js-variables-types");
  const attempts = cap.jsAttempts();
  const revisionIds = new Set(revisions.map((r) => r.id));
  assert.equal(attempts.length, 1);
  assert.equal(attempts[0].id, "cap-attempt-0");
  assert.equal(revisionIds.has("cap-check-0"), true, "evaluated attempt check revision is retained after 100 draft saves");
  assert.equal(revisions.length, ATLAS_LIMITS.jsRevisionsPerWork + 1);
  for (const attempt of attempts) assert.ok(revisionIds.has(attempt.codeRevisionId), "every persisted attempt references a retained revision");
  assert.equal(validateAtlasStateStructure(cap.confirmedSnapshot()), true);
  cap.close();
});

test("JSPERSIST DOM storage: Module 3 records persist in module3, migrate from JS v1, survive reopen/read-only/quota without touching Module 2", async () => {
  const idb = fakeIndexedDB();
  let tick = 0;
  const now = () => addSeconds(T0, ++tick * 200);
  const store = await storeDb(idb, true, now);
  const item = getAtlasJsDomItem("atlas.js-dom-updating");
  const t1 = now();
  assert.equal((await store.saveJsDraft(item.id, item.starterCode, "start", { at: t1 })).ok, true);
  assert.equal((await store.saveJsDraft(item.id, "// autosave one", "autosave", { at: addSeconds(t1, 5) })).ok, true);
  assert.equal((await store.saveJsDraft(item.id, "// autosave two", "autosave", { at: addSeconds(t1, 10) })).ok, true);
  assert.equal(store.jsRevisionsOf(item.id).length, 2, "Module 3 autosaves coalesce in their own history");
  const hintAt = now();
  const hint = createStoredAtlasJsAssistanceEvent({
    id: "dom-store-hint-1", itemId: item.id, kind: ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, hintIndex: 1, at: hintAt, sequence: 0,
  });
  assert.equal((await store.addJsAssistanceEvent(hint)).ok, true);
  const checkAt = now();
  const attempt = createAtlasJsAttemptFromSummary(domPassingSummary(item.id, { hintsUsed: 1 }), {
    id: "dom-store-attempt-1", at: checkAt, codeRevisionId: "dom-store-check-1", assistanceEventIds: [],
  });
  assert.equal(attempt.version, 5);
  assert.equal(attempt.evaluationRef, "atlas:atlas.js-dom-updating@5");
  assert.equal(attempt.moduleVersion, ATLAS_JS_DOM_VERSION);
  assert.equal(attempt.policy, ATLAS_JS_DOM_POLICY);
  const check = await store.saveJsCheck({ activityId: item.id, code: item.solutionCode, attempt, at: checkAt });
  assert.equal(check.ok, true);
  assert.equal(check.detail.codeRevisionId, "dom-store-check-1");
  assert.equal((await store.setJsPreference({ lastActivityId: item.id, scope: "module3" })).ok, true);
  assert.equal((await store.flush()).ok, true);
  assert.equal(store.getJsDraft(item.id).code, item.solutionCode);
  assert.equal(store.jsRevisionsOf(item.id).some((r) => r.kind === "check" && r.id === "dom-store-check-1"), true);
  assert.equal(store.jsAttempts("module3").length, 1);
  assert.equal(store.jsAttempts().length, 0, "default jsAttempts remains the Module 2 list");
  assert.equal(store.jsAssistanceEvents("module3").length, 1);
  assert.equal(store.jsAssistanceEvents("module3")[0].durable, true, "confirmed @5 Module 3 assistance is durable local practice help");
  assert.equal(store.jsPreferences("module3").lastActivityId, item.id);
  assert.equal(store.jsPreferences("module2").lastScope, "module3");
  assert.equal(store.jsPreferences("module2").lastActivityId, null);
  const savedDoc = store.confirmedSnapshot();
  assert.equal(validateAtlasStateStructure(savedDoc), true);
  assert.deepEqual(savedDoc.javascript.drafts, {}, "Module 3 draft does not appear in Module 2 drafts");
  assert.deepEqual(savedDoc.javascript.revisions, {}, "Module 3 revisions do not appear in Module 2 revisions");
  assert.deepEqual(savedDoc.javascript.attempts, []);
  assert.equal(savedDoc.javascript.module3.attempts[0].outcome, "with-help");
  assert.deepEqual(creditedSkills(savedDoc), {
    "web.js-dom-text.apply": { independent: false, withHelp: true, attempts: 1 },
  }, "confirmed @5 attempt survives storage flush and credits with guidance only");
  store.close();

  // Reopen in a new read-only tab: Module 3 records are readable, no write occurs.
  const reader = await storeDb(idb, false, now);
  assert.equal(reader.readOnly(), true);
  assert.equal(reader.getJsDraft(item.id).code, item.solutionCode);
  assert.equal(reader.jsAttempts("module3").length, 1);
  assert.equal(reader.jsAssistanceEvents("module3")[0].id, "dom-store-hint-1");
  assert.equal(reader.jsPreferences("module3").lastActivityId, item.id);
  const denied = await reader.saveJsDraft(item.id, "// read-only denied", "manual");
  assert.equal(denied.ok, false);
  assert.equal(denied.readOnly, true);
  reader.close();
  const writer = await storeDb(idb, true, now);
  assert.equal(writer.getJsDraft(item.id).code, item.solutionCode, "read-only attempt never replaced the saved Module 3 draft");
  writer.close();

  // Quota and interruption on Module 3 writes leave the saved Module 2 and 3 state intact.
  for (const faultName of ["QuotaExceededError", "AbortError"]) {
    let failState = false;
    const faultIdb = fakeIndexedDB({ failPut: (key) => (failState && key === ATLAS_STATE_KEY ? { name: faultName, message: "Synthetic " + faultName } : null) });
    let fTick = 0;
    const fNow = () => addSeconds(T0, ++fTick * 200);
    const faultStore = await storeDb(faultIdb, true, fNow);
    const firstAt = fNow();
    assert.equal((await faultStore.saveJsDraft(item.id, item.starterCode, "start", { at: firstAt })).ok, true);
    assert.equal((await faultStore.flush()).ok, true);
    const beforeText = rawRecord(faultIdb, ATLAS_STATE_KEY).text;
    failState = true;
    const failed = await faultStore.saveJsDraft(item.id, "// unsaved module3 draft", "manual");
    assert.equal(failed.ok, false);
    assert.equal(failed.error?.name, faultName);
    assert.equal((await faultStore.flush()).ok, false);
    assert.equal(rawRecord(faultIdb, ATLAS_STATE_KEY).text, beforeText, `${faultName}: persisted document is untouched`);
    assert.equal(faultStore.confirmedSnapshot().javascript.module3.drafts[item.id].code, item.starterCode, `${faultName}: optimistic draft is not confirmed`);
    faultStore.close();
  }

  // Memory fallback also dispatches Module 3 writes without confirming them.
  const memory = createAtlasMemoryStore({ problem: { name: "AtlasStorageUnavailableError", message: "IndexedDB unavailable" } });
  assert.equal((await memory.saveJsDraft(item.id, "// memory module3", "manual")).ok, false);
  assert.deepEqual(memory.confirmedSnapshot().javascript.module3.drafts, {}, "unconfirmed Module 3 draft never becomes confirmed evidence");
  assert.equal(memory.confirmedSnapshot().javascript.module3.attempts.length, 0);
  assert.equal(validateAtlasStateStructure({ ...createAtlasState(), javascript: createAtlasJsData() }), true);
});

// The same database behind connections the browser can cut, as Safari does to a
// tab left in the background. `mute` commits a write and loses its confirmation.
function cuttable(idb) {
  const lost = () => Object.assign(Error("Connection to Indexed Database server lost."), { name: "UnknownError" });
  const all = [];
  const self = {
    all,
    mute: false,
    cut: () => all.forEach((c) => (c.gone = true)),
    open(...args) {
      let c;
      return new Proxy(idb.open(...args), {
        get(r, k) {
          if (k !== "result" || !r.result) return r[k];
          const db = r.result;
          if (!c) all.push((c = {
            gone: false,
            objectStoreNames: db.objectStoreNames,
            createObjectStore: (n) => db.createObjectStore(n),
            close: () => (c.gone = true),
            transaction(...a) {
              if (c.gone) throw Object.assign(Error("The database connection is closing."), { name: "InvalidStateError" });
              const tx = db.transaction(...a);
              if (!self.mute || a[1] !== "readwrite") return tx;
              self.mute = false;
              return new Proxy(tx, {
                get: (t, n) => (n === "error" ? lost() : t[n]),
                set: (t, n, f) => ((t[n] = n === "oncomplete" ? () => t.onabort() : f), true),
              });
            },
          }));
          return c;
        },
        set: (r, k, v) => ((r[k] = v), true),
      });
    },
  };
  return self;
}

const typed = (n) => ["atlas.html-document", "<p>" + n + "</p>", ""];
const openCuttable = async (raw = fakeIndexedDB()) => {
  const idb = cuttable(raw);
  return { raw, idb, open: () => openAtlasStore({ indexedDB: idb }) };
};

test("a connection cut by the browser: the next ATLAS write opens the database again", async () => {
  const { idb, open } = await openCuttable();
  const store = await open();
  assert.equal((await store.saveDraft(...typed(1))).ok, true);
  idb.cut();
  const both = await Promise.all([store.saveDraft(...typed(2)), store.saveDraft(...typed(3))]);
  assert.deepEqual(both.map((r) => r.ok), [true, true]);
  assert.equal(idb.all.length, 2, "opened again once");
  assert.equal((await open()).getDraft("atlas.html-document").html, "<p>3</p>");
});

test("an ATLAS write kept whose confirmation was lost is not taken for another tab's work", async () => {
  const { idb, open } = await openCuttable();
  const store = await open();
  idb.mute = true;
  assert.equal((await store.saveDraft(...typed(1))).ok, true);
  assert.equal((await store.saveDraft(...typed(2))).ok, true);
});

test("after a cut, ATLAS never overwrites another tab's work, and a closed store stays closed", async () => {
  const { idb, open } = await openCuttable();
  const mine = await open();
  await mine.saveDraft(...typed("mine"));
  const other = await open();
  await other.saveDraft(...typed("other"));
  idb.cut();
  assert.equal((await mine.saveDraft(...typed("mine again"))).error.name, "ConflictError");
  const third = await open();
  assert.equal(third.getDraft("atlas.html-document").html, "<p>other</p>");
  const connections = idb.all.length;
  third.close();
  assert.equal((await third.saveDraft(...typed("too late"))).ok, false);
  assert.equal(idb.all.length, connections);
});

test("ATLAS work erased by the browser: the page says to export, not that another tab changed it", async () => {
  const { raw, idb, open } = await openCuttable();
  const store = await open();
  await store.saveDraft(...typed(1));
  raw.dbs.clear();
  idb.cut();
  const { ok, error } = await store.saveDraft(...typed(2));
  assert.equal(ok, false);
  assert.notEqual(error.name, "ConflictError");
  assert.match(error.message, /no longer in this browser.*export/);
});
