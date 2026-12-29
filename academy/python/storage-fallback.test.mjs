// QA13.1-LIVE-003: when IndexedDB becomes unavailable, the Python runtime
// fallback to older local storage must never present an unreadable or
// incomplete progression as saved, empty or a complete backup source.
import test from "node:test";
import assert from "node:assert/strict";
import { createPythonSummary } from "./summary.mjs";
import { createPythonUI } from "./ui.mjs";
import { openPythonStore } from "./store.mjs";
import { LEGACY_KEY, MARKER_KEY } from "./idb.mjs";

function memory(init = {}) {
  const map = new Map(Object.entries(init));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    map,
  };
}

function fakeIndexedDB({ seed = {}, delayMs = 0 } = {}) {
  const dbs = new Map();
  const state = { failOpen: false, failGet: false };
  const later = (fn) => setTimeout(fn, delayMs);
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
    const tx = { oncomplete: null, onabort: null, onerror: null, aborted: false, error: null, done: false };
    let open = 0;
    const finish = () => later(() => {
      if (open || tx.done) return;
      tx.done = true;
      if (tx.aborted) return tx.onabort?.();
      for (const [k, v] of pending) db.data.set(k, v);
      tx.oncomplete?.();
    });
    tx.objectStore = () => ({
      get: (key) => {
        open += 1;
        return request(() => {
          open -= 1;
          finish();
          if (state.failGet) throw new DOMException("Synthetic IndexedDB read failure", "UnknownError");
          return structuredClone(pending.has(key) ? pending.get(key) : db.data.get(key));
        });
      },
      put: (value, key) => {
        if (mode !== "readwrite") throw Error("read-only");
        open += 1;
        return request(() => {
          pending.set(key, structuredClone(value));
          open -= 1;
          finish();
          return key;
        });
      },
    });
    tx.abort = () => {
      tx.aborted = true;
      finish();
    };
    finish();
    return tx;
  }
  return {
    dbs,
    state,
    open(name) {
      const r = { onsuccess: null, onerror: null, onupgradeneeded: null, onblocked: null, result: null, error: null };
      if (state.failOpen) {
        later(() => {
          r.error = new DOMException("Synthetic IndexedDB unavailable", "UnknownError");
          r.onerror?.();
        });
        return r;
      }
      later(() => {
        let db = dbs.get(name);
        if (!db) {
          db = {
            data: new Map((seed[name] ?? []).map(([key, value]) => [key, structuredClone(value)])),
            close() {},
            createObjectStore() {},
            transaction: (store, mode) => transaction(db, mode),
          };
          dbs.set(name, db);
          r.result = db;
          r.onupgradeneeded?.();
        }
        r.result ??= db;
        r.onsuccess?.();
      });
      return r;
    },
  };
}

function syntheticPythonDoc() {
  let tick = Date.parse("2027-01-10T10:00:00.000Z");
  const store = openPythonStore(memory(), { now: () => new Date((tick += 1000)).toISOString() });
  store.save("py0.ctr", "print('synthetic')", "run");
  const passedExercises = ["py0.ctr", "py0.pacing", "py0.roas-action", "py0.first-print"];
  for (let i = 0; i < passedExercises.length; i += 1) {
    store.attempt(passedExercises[i], 1, i + 1, [{ name: "test_a", ok: true }], "tests", null, `${passedExercises[i]}@1`);
  }
  for (const id of ["proj-a", "proj-b", "proj-c"]) {
    store.startProject(id, "main.py", { "main.py": `print("${id}")` });
  }
  return store.data;
}

function oldLegacyDoc() {
  let tick = Date.parse("2027-01-09T10:00:00.000Z");
  const store = openPythonStore(memory(), { now: () => new Date((tick += 1000)).toISOString() });
  store.save("py0.ctr", "print('older copy')", "run");
  store.attempt("py0.ctr", 1, 7, [{ name: "test_old", ok: true }], "tests", null, "py0.ctr@1");
  return store.data;
}

function format1Doc(doc) {
  return { schema: "skilltrail.python", version: 1, exercises: doc.exercises, attempts: doc.attempts, help: doc.help };
}

function seededIdb(doc, delayMs = 0) {
  return fakeIndexedDB({
    delayMs,
    seed: {
      "skilltrail-python": [
        ["state", { text: JSON.stringify(doc), rev: 1 }],
        ["meta", { verified: true, verifiedAt: "2027-01-10T09:00:00.000Z" }],
      ],
    },
  });
}

function idbDoc(idb) {
  return JSON.parse(idb.dbs.get("skilltrail-python").data.get("state").text);
}

function counts(result) {
  return {
    passed: new Set((result?.data?.attempts ?? []).filter((a) => a?.ok).map((a) => a.exerciseId)).size,
    attempts: result?.data?.attempts?.length ?? 0,
    projects: Object.keys(result?.data?.projects ?? {}).length,
  };
}

function summaryCtx({ storage, writable = true }) {
  return { storage: () => storage, writable: () => writable };
}

function uiCtx({ storage, writable = true, initialStorageNotice = null }) {
  return {
    esc: (value) => String(value),
    btn: () => "",
    heading: () => "",
    storage: () => storage,
    writable: () => writable,
    initialStorageNotice,
    rerender: () => {},
  };
}

function withGlobals({ indexedDB, localStorage = memory(), sessionStorage = memory() }, run) {
  const previous = {
    indexedDB: globalThis.indexedDB,
    localStorage: globalThis.localStorage,
    sessionStorage: globalThis.sessionStorage,
    document: globalThis.document,
  };
  globalThis.indexedDB = indexedDB;
  globalThis.localStorage = localStorage;
  globalThis.sessionStorage = sessionStorage;
  globalThis.document = { getElementById: () => null };
  return Promise.resolve()
    .then(run)
    .finally(() => {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete globalThis[key];
        else globalThis[key] = value;
      }
    });
}

test("QA13-LIVE-003: summary then runtime with IndexedDB gone and empty legacy storage is degraded, not saved or complete", async () => {
  const doc = syntheticPythonDoc();
  const idb = seededIdb(doc);
  const legacy = memory();
  await withGlobals({ indexedDB: idb, localStorage: legacy }, async () => {
    const summary = createPythonSummary(summaryCtx({ storage: legacy }));
    assert.deepEqual(counts(await summary.todaySummary()), { passed: 4, attempts: 4, projects: 3 });
    await summary.close();
    idb.state.failOpen = true;
    const ui = createPythonUI(uiCtx({ storage: legacy }));
    await ui.prepare();
    const summaryResult = await ui.todaySummary();
    assert.equal(summaryResult.primaryAvailable, false, "the runtime must say primary storage is unavailable");
    assert.equal(summaryResult.completeness, "unknown");
    assert.equal(summaryResult.completeBackupPossible, false);
    assert.ok(summaryResult.error, "an unavailable source must be reported as an error");
    const status = ui.saveStatus();
    assert.notEqual(status.state, "saved", JSON.stringify(status));
    assert.equal(status.primaryAvailable, false);
    assert.equal(status.completeBackupPossible, false);
    assert.match(status.text, /IndexedDB/i);
    assert.match(status.text, /complete|could not|unavailable/i);
    await assert.rejects(ui.exportCompleteBackup(), /complete|not confirmed|degraded/i);
    const native = await ui.exportNativeBackup();
    assert.equal(native.format, "skilltrail.python.backup");
    assert.equal(native.version, 2);
    assert.deepEqual(counts({ data: idbDoc(idb) }), { passed: 4, attempts: 4, projects: 3 }, "original IndexedDB document is untouched");
    assert.equal(legacy.getItem(LEGACY_KEY), null, "empty legacy storage was not written by the read/export");
  });
});

test("QA13-LIVE-003: a stale legacy copy after the summary handover is read-only recovery, never saved or complete", async () => {
  const doc = syntheticPythonDoc();
  const old = oldLegacyDoc();
  const oldText = JSON.stringify(old);
  const idb = seededIdb(doc);
  const legacy = memory({ [LEGACY_KEY]: oldText });
  await withGlobals({ indexedDB: idb, localStorage: legacy }, async () => {
    const summary = createPythonSummary(summaryCtx({ storage: legacy }));
    assert.deepEqual(counts(await summary.todaySummary()), { passed: 4, attempts: 4, projects: 3 });
    await summary.close();
    idb.state.failOpen = true;
    const ui = createPythonUI(uiCtx({ storage: legacy }));
    await ui.prepare();
    const result = await ui.todaySummary();
    assert.equal(result.readOnly, true, "the old copy must not be writable over the known primary storage");
    assert.equal(result.primaryAvailable, false);
    assert.equal(result.completeness, "unknown");
    assert.equal(result.completeBackupPossible, false);
    assert.ok(result.error);
    assert.equal(counts(result).attempts, 1, "the recovery copy can be shown for what it is");
    const status = ui.saveStatus();
    assert.notEqual(status.state, "saved");
    assert.equal(status.completeBackupPossible, false);
    assert.match(status.text, /IndexedDB|recovery|older/i);
    await assert.rejects(ui.exportCompleteBackup(), /complete|not confirmed|degraded/i);
    const native = await ui.exportNativeBackup();
    assert.equal(counts({ data: native.data }).attempts, 1, "native recovery export stays available");
    assert.equal(legacy.getItem(LEGACY_KEY), oldText, "the old legacy copy is preserved byte for byte");
    assert.deepEqual(counts({ data: idbDoc(idb) }), { passed: 4, attempts: 4, projects: 3 }, "IndexedDB is untouched");
  });
});

test("QA13-LIVE-003: migration marker makes a legacy copy an obsolete recovery snapshot", async () => {
  const old = oldLegacyDoc();
  const oldText = JSON.stringify(old);
  const marker = JSON.stringify({ to: "indexeddb", db: "skilltrail-python", at: "2027-01-10T09:00:00.000Z", sha256: "0".repeat(64), legacyKeptAt: LEGACY_KEY });
  const idb = fakeIndexedDB();
  idb.state.failOpen = true;
  const legacy = memory({ [LEGACY_KEY]: oldText, [MARKER_KEY]: marker });
  await withGlobals({ indexedDB: idb, localStorage: legacy }, async () => {
    const summary = createPythonSummary(summaryCtx({ storage: legacy }));
    const result = await summary.todaySummary();
    assert.equal(result.readOnly, true, "a migrated legacy archive is recovery only when IndexedDB is unavailable");
    assert.equal(result.primaryAvailable, false);
    assert.equal(result.completeBackupPossible, false);
    assert.equal(counts(result).attempts, 1);
    const status = summary.saveStatus();
    assert.notEqual(status.state, "saved");
    assert.match(status.text, /IndexedDB|recovery|older/i);
    await assert.rejects(summary.exportCompleteBackup(), /complete|not confirmed|degraded/i);
    const native = await summary.exportNativeBackup();
    assert.equal(counts({ data: native.data }).attempts, 1);
    assert.equal(legacy.getItem(LEGACY_KEY), oldText);
    assert.equal(legacy.getItem(MARKER_KEY), marker);
  });
});

test("QA13-LIVE-003: a genuine legacy profile keeps working and exporting, but never claims a complete backup", async () => {
  const old = oldLegacyDoc();
  const oldText = JSON.stringify(format1Doc(old));
  const idb = fakeIndexedDB();
  idb.state.failOpen = true;
  const legacy = memory({ [LEGACY_KEY]: oldText });
  await withGlobals({ indexedDB: idb, localStorage: legacy }, async () => {
    const summary = createPythonSummary(summaryCtx({ storage: legacy }));
    const result = await summary.todaySummary();
    assert.equal(counts(result).attempts, 1, "the genuine legacy work is readable");
    assert.equal(result.primaryAvailable, false);
    assert.equal(result.completeness, "unknown");
    assert.equal(result.completeBackupPossible, false);
    assert.equal(result.readOnly, false, "the genuine legacy profile remains writable");
    assert.ok(result.error, "the primary storage outage is still reported");
    const status = summary.saveStatus();
    assert.notEqual(status.state, "saved");
    assert.equal(status.primaryAvailable, false);
    assert.equal(status.completeBackupPossible, false);
    assert.equal(status.fallbackWriteConfirmed, true, "a confirmed write in older storage is distinguished");
    assert.match(status.text, /older|fallback|local storage/i);
    await assert.rejects(summary.exportCompleteBackup(), /complete|not confirmed|degraded/i);
    const native = await summary.exportNativeBackup();
    assert.equal(native.format, "skilltrail.python.backup");
    assert.equal(counts({ data: native.data }).attempts, 1);
    assert.equal(legacy.getItem(LEGACY_KEY), oldText, "reading and exporting do not alter the legacy document");
  });
});

test("QA13-LIVE-003: a truly blank profile with working IndexedDB stays saved and complete", async () => {
  const idb = fakeIndexedDB();
  const legacy = memory();
  await withGlobals({ indexedDB: idb, localStorage: legacy }, async () => {
    const ui = createPythonUI(uiCtx({ storage: legacy }));
    await ui.prepare();
    const result = await ui.todaySummary();
    assert.equal(result.primaryAvailable, true);
    assert.equal(result.completeness, "complete");
    assert.equal(result.completeBackupPossible, true);
    assert.equal(result.error, null);
    assert.deepEqual(counts(result), { passed: 0, attempts: 0, projects: 0 });
    const status = ui.saveStatus();
    assert.equal(status.state, "saved");
    assert.equal(status.primaryAvailable, true);
    assert.equal(status.completeness, "complete");
    assert.equal(status.completeBackupPossible, true);
    const backup = await ui.exportCompleteBackup("2027-01-10T10:10:00.000Z");
    assert.deepEqual(counts({ data: backup.data }), { passed: 0, attempts: 0, projects: 0 });
  });
});

test("QA13-LIVE-003: normal IndexedDB control still serves all four attempts and three projects", async () => {
  const doc = syntheticPythonDoc();
  const idb = seededIdb(doc);
  const legacy = memory();
  await withGlobals({ indexedDB: idb, localStorage: legacy }, async () => {
    const summary = createPythonSummary(summaryCtx({ storage: legacy }));
    const before = await summary.todaySummary();
    assert.equal(before.error, null);
    assert.equal(before.primaryAvailable, true);
    assert.equal(before.completeness, "complete");
    assert.equal(before.completeBackupPossible, true);
    assert.equal(summary.saveStatus().state, "saved");
    await summary.close();
    const ui = createPythonUI(uiCtx({ storage: legacy }));
    await ui.prepare();
    const result = await ui.todaySummary();
    assert.deepEqual(counts(result), { passed: 4, attempts: 4, projects: 3 });
    assert.equal(result.error, null);
    assert.equal(result.primaryAvailable, true);
    assert.equal(ui.saveStatus().state, "saved");
    const backup = await ui.exportCompleteBackup("2027-01-10T10:10:00.000Z");
    assert.deepEqual(counts({ data: backup.data }), { passed: 4, attempts: 4, projects: 3 });
  });
});

test("QA13-LIVE-003: read-only tab keeps reading IndexedDB and never claims complete export", async () => {
  const doc = syntheticPythonDoc();
  const idb = seededIdb(doc);
  const legacy = memory();
  await withGlobals({ indexedDB: idb, localStorage: legacy }, async () => {
    const ui = createPythonUI(uiCtx({ storage: legacy, writable: false }));
    await ui.prepare();
    const result = await ui.todaySummary();
    assert.deepEqual(counts(result), { passed: 4, attempts: 4, projects: 3 });
    assert.equal(result.readOnly, true);
    assert.equal(result.primaryAvailable, true);
    assert.equal(result.error, null);
    const status = ui.saveStatus();
    assert.equal(status.state, "readonly");
    assert.equal(status.completeBackupPossible, false);
    await assert.rejects(ui.exportCompleteBackup(), /read-only|another tab/i);
    const native = await ui.exportNativeBackup();
    assert.deepEqual(counts({ data: native.data }), { passed: 4, attempts: 4, projects: 3 });
  });
});

test("QA13-LIVE-003: reopening the summary after close with IndexedDB unavailable stays degraded and preserves the original document", async () => {
  const doc = syntheticPythonDoc();
  const idb = seededIdb(doc);
  const legacy = memory();
  await withGlobals({ indexedDB: idb, localStorage: legacy }, async () => {
    const summary = createPythonSummary(summaryCtx({ storage: legacy }));
    assert.deepEqual(counts(await summary.todaySummary()), { passed: 4, attempts: 4, projects: 3 });
    await summary.close();
    idb.state.failOpen = true;
    const result = await summary.todaySummary();
    assert.equal(result.primaryAvailable, false);
    assert.equal(result.completeness, "unknown");
    assert.equal(result.completeBackupPossible, false);
    assert.equal(result.readOnly, true, "after a confirmed primary session the empty legacy copy is not writable");
    assert.ok(result.error);
    const status = summary.saveStatus();
    assert.notEqual(status.state, "saved");
    await assert.rejects(summary.exportCompleteBackup(), /complete|not confirmed|degraded/i);
    assert.deepEqual(counts({ data: idbDoc(idb) }), { passed: 4, attempts: 4, projects: 3 });
  });
});

test("QA13-LIVE-003: transaction read error on IndexedDB falls back degraded, never saved or complete", async () => {
  const doc = syntheticPythonDoc();
  const idb = seededIdb(doc);
  idb.state.failGet = true;
  const legacy = memory();
  await withGlobals({ indexedDB: idb, localStorage: legacy }, async () => {
    const summary = createPythonSummary(summaryCtx({ storage: legacy }));
    const result = await summary.todaySummary();
    assert.equal(result.primaryAvailable, false);
    assert.equal(result.completeBackupPossible, false);
    assert.ok(result.error);
    assert.equal(result.readOnly, true, "unknown fallback storage is not writable when there is no evidence it is the real legacy source");
    const status = summary.saveStatus();
    assert.notEqual(status.state, "saved");
    await assert.rejects(summary.exportCompleteBackup(), /complete|not confirmed|degraded/i);
    assert.deepEqual(counts({ data: idbDoc(idb) }), { passed: 4, attempts: 4, projects: 3 });
  });
});

test("QA13-LIVE-003: unreadable legacy save is kept untouched and never exported as complete", async () => {
  const idb = fakeIndexedDB();
  const legacy = memory({ [LEGACY_KEY]: "{broken" });
  await withGlobals({ indexedDB: idb, localStorage: legacy }, async () => {
    const ui = createPythonUI(uiCtx({ storage: legacy }));
    await ui.prepare();
    const result = await ui.todaySummary();
    assert.equal(result.primaryAvailable, false);
    assert.equal(result.completeness, "unreadable");
    assert.equal(result.completeBackupPossible, false);
    assert.match(result.error, /could not be read/i);
    const status = ui.saveStatus();
    assert.equal(status.state, "storage-error");
    assert.match(status.text, /Storage error/i);
    await assert.rejects(ui.exportCompleteBackup(), /complete|not confirmed|degraded/i);
    await assert.rejects(ui.exportNativeBackup(), /could not be read/i);
    assert.equal(legacy.getItem(LEGACY_KEY), "{broken", "unreadable legacy data is preserved");
    assert.equal(idb.dbs.get("skilltrail-python")?.data.get("state"), undefined, "nothing migrated from unreadable legacy data");
  });
});
