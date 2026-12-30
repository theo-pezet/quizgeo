// QA13.1-LIVE-001: the lightweight Python summary must stay coherent while
// the full Python workspace takes over its storage. A concurrent close and
// read used to fall back to the empty legacy document.
import test from "node:test";
import assert from "node:assert/strict";
import { createPythonSummary } from "./summary.mjs";
import { openPythonStore } from "./store.mjs";
import { LEGACY_KEY } from "./idb.mjs";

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
    open(name) {
      const r = { onsuccess: null, onerror: null, onupgradeneeded: null, onblocked: null, result: null };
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

const counts = (result) => ({
  passed: new Set((result?.data?.attempts ?? []).filter((attempt) => attempt?.ok).map((attempt) => attempt.exerciseId)).size,
  projects: Object.keys(result?.data?.projects ?? {}).length,
});

function withGlobals({ indexedDB, localStorage = memory(), sessionStorage = memory() }, run) {
  const previous = {
    indexedDB: globalThis.indexedDB,
    localStorage: globalThis.localStorage,
    sessionStorage: globalThis.sessionStorage,
  };
  globalThis.indexedDB = indexedDB;
  globalThis.localStorage = localStorage;
  globalThis.sessionStorage = sessionStorage;
  return Promise.resolve()
    .then(run)
    .finally(() => {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete globalThis[key];
        else globalThis[key] = value;
      }
    });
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

test("QA13-LIVE-001: close during a concurrent read never returns the empty fallback document", async () => {
  const doc = syntheticPythonDoc();
  const idb = seededIdb(doc);
  await withGlobals({ indexedDB: idb }, async () => {
    const py = createPythonSummary({ storage: () => globalThis.localStorage, writable: () => true });
    const before = await py.todaySummary();
    assert.deepEqual(counts(before), { passed: 4, projects: 3 });
    const close = py.close();
    const concurrent = Promise.resolve().then(() => py.todaySummary());
    await close;
    const during = await concurrent;
    const reopened = await py.todaySummary();
    assert.deepEqual(counts(during), { passed: 4, projects: 3 }, "a read racing with close must keep the confirmed document");
    assert.deepEqual(counts(reopened), { passed: 4, projects: 3 });
    assert.equal(during.error, null);
    assert.equal(reopened.error, null);
    assert.equal(JSON.parse(idb.dbs.get("skilltrail-python").data.get("state").text).attempts.length, 4, "stored data are unchanged");
    await py.close();
  });
});

test("QA13-LIVE-001: a slow read finishes before close and stays confirmed", async () => {
  const doc = syntheticPythonDoc();
  await withGlobals({ indexedDB: seededIdb(doc, 25) }, async () => {
    const py = createPythonSummary({ storage: () => globalThis.localStorage, writable: () => true });
    const read = py.todaySummary();
    const closing = py.close();
    const result = await read;
    await closing;
    assert.deepEqual(counts(result), { passed: 4, projects: 3 });
    assert.equal(result.error, null);
  });
});

test("QA13-LIVE-001: export during the summary-to-runtime handover stays complete", async () => {
  const doc = syntheticPythonDoc();
  await withGlobals({ indexedDB: seededIdb(doc) }, async () => {
    const py = createPythonSummary({ storage: () => globalThis.localStorage, writable: () => true });
    const exporting = py.exportCompleteBackup("2027-01-10T10:10:00.000Z");
    const closing = py.close();
    const backup = await exporting;
    await closing;
    assert.deepEqual(counts({ data: backup.data }), { passed: 4, projects: 3 });
    assert.equal(backup.data.attempts.length, 4);
  });
});

test("QA13-LIVE-001: read-only summary reads the confirmed IndexedDB document and never writes", async () => {
  const doc = syntheticPythonDoc();
  const idb = seededIdb(doc);
  await withGlobals({ indexedDB: idb }, async () => {
    const py = createPythonSummary({ storage: () => globalThis.localStorage, writable: () => false });
    const result = await py.todaySummary();
    assert.deepEqual(counts(result), { passed: 4, projects: 3 });
    assert.equal(result.readOnly, true);
    assert.equal(result.error, null);
    await assert.rejects(py.exportCompleteBackup(), /read-only or another tab active/);
    assert.equal(JSON.parse(idb.dbs.get("skilltrail-python").data.get("state").text).attempts.length, 4);
  });
});

test("QA13-LIVE-001: legacy local-storage document is migrated and read after close", async () => {
  const doc = syntheticPythonDoc();
  const legacy = memory({ [LEGACY_KEY]: JSON.stringify(doc) });
  const idb = fakeIndexedDB();
  await withGlobals({ indexedDB: idb, localStorage: legacy }, async () => {
    const py = createPythonSummary({ storage: () => globalThis.localStorage, writable: () => true });
    const result = await py.todaySummary();
    assert.deepEqual(counts(result), { passed: 4, projects: 3 });
    assert.equal(result.error, null);
    await py.close();
    assert.equal(legacy.getItem(LEGACY_KEY), JSON.stringify(doc), "the old key is kept as it was");
    const reopened = await py.todaySummary();
    assert.deepEqual(counts(reopened), { passed: 4, projects: 3 });
    await py.close();
  });
});
