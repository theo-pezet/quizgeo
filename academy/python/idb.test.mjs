// IndexedDB storage and migration, on a small in-memory IndexedDB stand-in
// (Node has none). The browser tests run the same code on real IndexedDB.
import test from "node:test";
import assert from "node:assert/strict";
import { openIdbStorage, LEGACY_KEY, MARKER_KEY, sha256 } from "./idb.mjs";
import { openPythonStore, validate, mergeBackup, BACKUP_FORMAT } from "./store.mjs";

// Minimal IndexedDB: one database, object stores of key → structured clone,
// transactions that commit after their requests, abort, and fault injection.
function fakeIndexedDB({ failPut = null } = {}) {
  const dbs = new Map();
  const later = (f) => setTimeout(f, 0);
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
    const tx = { oncomplete: null, onabort: null, onerror: null, aborted: false, error: null };
    let open = 0;
    const finish = () => later(() => {
      if (open || tx.done) return;
      tx.done = true;
      if (tx.aborted) return tx.onabort?.();
      for (const [k, v] of pending) db.data.set(k, v);
      tx.oncomplete?.();
    });
    tx.objectStore = () => ({
      get: (k) => (open++, Object.assign(request(() => { open--; finish(); return structuredClone(pending.has(k) ? pending.get(k) : db.data.get(k)); }))),
      put: (v, k) => {
        if (mode !== "readwrite") throw Error("read-only");
        if (failPut?.(k, v)) {
          tx.aborted = true;
          tx.error = Object.assign(Error("quota"), { name: "QuotaExceededError" });
          later(() => tx.onerror?.());
          return request(() => { throw tx.error; });
        }
        open++;
        return request(() => { pending.set(k, structuredClone(v)); open--; finish(); });
      },
    });
    tx.abort = () => ((tx.aborted = true), finish());
    finish();
    return tx;
  }
  return {
    dbs,
    open(name) {
      const r = { onsuccess: null, onerror: null, onupgradeneeded: null, onblocked: null };
      later(() => {
        let db = dbs.get(name);
        if (!db) {
          db = { data: new Map(), close() {}, createObjectStore() {}, transaction: (s, mode) => transaction(db, mode) };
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
const memory = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
};
const check = (text) => validate(JSON.parse(text));
const v1 = () => {
  const s = openPythonStore(memory(), {});
  s.save("py0.ctr", "print(1)", "run");
  s.attempt("py0.ctr", 1, 4, [{ name: "test_a", ok: true }]);
  // A real format-1 document, as Forge tranche 2–3 wrote it.
  return JSON.stringify({ ...s.data, version: 1, projects: undefined });
};

test("migration: verified, idempotent, the old key kept, a marker written", async () => {
  const idb = fakeIndexedDB();
  const legacy = memory({ [LEGACY_KEY]: v1() });
  const before = legacy.getItem(LEGACY_KEY);
  const a = await openIdbStorage({ indexedDB: idb, legacy, validate: check });
  assert.equal(a.report.migrated, true);
  assert.equal(a.report.verified, true);
  assert.equal(legacy.getItem(LEGACY_KEY), before, "format 1 kept as it was");
  assert.equal(JSON.parse(legacy.getItem(MARKER_KEY)).sha256, await sha256(before));
  const store = openPythonStore(a.storage, {});
  assert.equal(store.code("py0.ctr"), "print(1)");
  store.save("py0.ctr", "print(2)", "run");
  await a.flush();
  // Opening again: nothing migrated twice, the new code is there.
  const b = await openIdbStorage({ indexedDB: idb, legacy, validate: check });
  assert.equal(b.report.migrated, false);
  assert.equal(openPythonStore(b.storage, {}).code("py0.ctr"), "print(2)");
  assert.equal(legacy.getItem(LEGACY_KEY), before);
});

test("migration: an interruption leaves nothing half-written; an unreadable old save is not migrated nor touched", async () => {
  const broken = fakeIndexedDB({ failPut: (k) => k === "meta" });
  const legacy = memory({ [LEGACY_KEY]: v1() });
  await assert.rejects(openIdbStorage({ indexedDB: broken, legacy, validate: check }));
  assert.equal(broken.dbs.get("skilltrail-python").data.size, 0, "state and meta are written together or not at all");
  // Next time (no failure; the database is still empty), the migration happens.
  const r = await openIdbStorage({ indexedDB: fakeIndexedDB(), legacy, validate: check });
  assert.equal(r.report.migrated, true);
  const bad = memory({ [LEGACY_KEY]: "{oops" });
  await assert.rejects(openIdbStorage({ indexedDB: fakeIndexedDB(), legacy: bad, validate: check }));
  assert.equal(bad.getItem(LEGACY_KEY), "{oops");
});

test("an older tab writing format 1 after the migration: detected, merged without overwriting", async () => {
  const idb = fakeIndexedDB();
  const legacy = memory({ [LEGACY_KEY]: v1() });
  const a = await openIdbStorage({ indexedDB: idb, legacy, validate: check });
  const s = openPythonStore(a.storage, {});
  s.save("py0.pacing", "new in IndexedDB", "run");
  await a.flush();
  // Old Academy code in another tab keeps using format 1.
  const old = JSON.parse(legacy.getItem(LEGACY_KEY));
  old.exercises["py0.roas-action"] = { head: "r-old", revisions: [{ id: "r-old", at: "2026-12-16T09:00:00.000Z", kind: "run", code: "from the old tab" }] };
  legacy.setItem(LEGACY_KEY, JSON.stringify(old));
  const b = await openIdbStorage({ indexedDB: idb, legacy, validate: check });
  assert.equal(b.report.legacyChanged, true);
  const t = openPythonStore(b.storage, {});
  mergeBackup(t, JSON.stringify({ format: BACKUP_FORMAT, version: 2, data: JSON.parse(b.report.legacyText) }));
  await b.acceptLegacy(b.report.legacyText);
  await b.flush();
  assert.equal(t.code("py0.roas-action"), "from the old tab");
  assert.equal(t.code("py0.pacing"), "new in IndexedDB");
  const c = await openIdbStorage({ indexedDB: idb, legacy, validate: check });
  assert.equal(c.report.legacyChanged, false, "merged once");
});

test("another tab's write and a full disk stop saving with a clear message", async () => {
  const idb = fakeIndexedDB();
  const a = await openIdbStorage({ indexedDB: idb, legacy: memory(), validate: check });
  const b = await openIdbStorage({ indexedDB: idb, legacy: memory(), validate: check });
  const sa = openPythonStore(a.storage, {});
  sa.save("py0.ctr", "A", "run");
  await a.flush();
  const sb = openPythonStore(b.storage, {});
  sb.save("py0.ctr", "B", "run");
  await b.flush();
  assert.match(b.error().message, /another tab/);
  const full = fakeIndexedDB({ failPut: (k, v) => k === "state" && v.text.length > 2000 });
  const f = await openIdbStorage({ indexedDB: full, legacy: memory(), validate: check });
  const sf = openPythonStore(f.storage, {});
  sf.save("py0.ctr", "x".repeat(3000), "run");
  await f.flush();
  assert.equal(f.error().name, "QuotaExceededError");
  assert.equal(sf.save("py0.ctr", "y", "run"), false);
  assert.match(sf.problem(), /no room left/);
  assert.equal(sf.code("py0.ctr"), "y", "the code stays in memory, on screen");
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

test("a connection cut by the browser: the next write opens the database again", async () => {
  const idb = cuttable(fakeIndexedDB());
  const s = await openIdbStorage({ indexedDB: idb, legacy: memory(), validate: () => {} });
  s.storage.setItem(LEGACY_KEY, "one");
  await s.flush();
  idb.cut();
  s.storage.setItem(LEGACY_KEY, "two");
  s.storage.setItem(LEGACY_KEY, "three");
  await s.flush();
  assert.equal(s.error(), null);
  assert.equal(idb.all.length, 2, "opened again once");
  const again = await openIdbStorage({ indexedDB: idb, legacy: memory(), validate: () => {} });
  assert.equal(again.storage.getItem(LEGACY_KEY), "three");
});

test("a write kept whose confirmation was lost is not taken for another tab's work", async () => {
  const idb = cuttable(fakeIndexedDB());
  const s = await openIdbStorage({ indexedDB: idb, legacy: memory(), validate: () => {} });
  idb.mute = true;
  s.storage.setItem(LEGACY_KEY, "one");
  s.storage.setItem(LEGACY_KEY, "two");
  await s.flush();
  assert.equal(s.error(), null);
  const again = await openIdbStorage({ indexedDB: idb, legacy: memory(), validate: () => {} });
  assert.equal(again.storage.getItem(LEGACY_KEY), "two");
});

test("after a cut, another tab's work is never overwritten, and a closed storage stays closed", async () => {
  const idb = cuttable(fakeIndexedDB());
  const open = () => openIdbStorage({ indexedDB: idb, legacy: memory(), validate: () => {} });
  const mine = await open();
  mine.storage.setItem(LEGACY_KEY, "mine");
  await mine.flush();
  const other = await open();
  other.storage.setItem(LEGACY_KEY, "other");
  await other.flush();
  idb.cut();
  mine.storage.setItem(LEGACY_KEY, "mine again");
  await mine.flush();
  assert.equal(mine.error()?.name, "ConflictError");
  const third = await open();
  assert.equal(third.storage.getItem(LEGACY_KEY), "other");
  const connections = idb.all.length;
  third.close();
  third.storage.setItem(LEGACY_KEY, "too late");
  await third.flush();
  assert.ok(third.error());
  assert.equal(idb.all.length, connections);
});

test("saved work erased by the browser: the page says to export, not to reload", async () => {
  const raw = fakeIndexedDB();
  const idb = cuttable(raw);
  const s = await openIdbStorage({ indexedDB: idb, legacy: memory(), validate: () => {} });
  s.storage.setItem(LEGACY_KEY, "one");
  await s.flush();
  raw.dbs.clear();
  idb.cut();
  s.storage.setItem(LEGACY_KEY, "two");
  await s.flush();
  assert.notEqual(s.error()?.name, "ConflictError");
  assert.match(s.error().message, /no longer in this browser.*[Ee]xport/);
});

test("typing between two saves that end one after the other is not taken for another tab", async () => {
  const idb = fakeIndexedDB();
  const s = await openIdbStorage({ indexedDB: idb, legacy: memory(), validate: () => {} });
  s.storage.setItem(LEGACY_KEY, "one");
  s.storage.setItem(LEGACY_KEY, "two");
  const kept = () => [...idb.dbs.values()][0].data.get("state")?.text;
  while (kept() !== "one") await new Promise((r) => setTimeout(r));
  await new Promise((r) => setTimeout(r));
  assert.equal(kept(), "one", "the second save is still under way");
  s.storage.setItem(LEGACY_KEY, "three");
  await s.flush();
  assert.equal(s.error(), null);
  assert.equal(kept(), "three");
});
