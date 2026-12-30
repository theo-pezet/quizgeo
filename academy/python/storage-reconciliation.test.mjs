// QA13.1-LIVE-004: fallback work written while IndexedDB is unavailable must
// be reconciled when IndexedDB returns, without letting an old local copy
// silently replace or pollute newer saved work.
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

// A distinct storage instance over the same persistent map, like a new page.
function storageView(backing) {
  return {
    getItem: (key) => backing.getItem(key),
    setItem: (key, value) => backing.setItem(key, value),
    removeItem: (key) => backing.removeItem(key),
  };
}

function fakeIndexedDB({ seed = {}, delayMs = 0 } = {}) {
  const dbs = new Map();
  const state = { failOpen: false, failGet: false, failPut: null };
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
    const fail = (error) => {
      tx.aborted = true;
      tx.error = error;
      later(() => tx.onerror?.());
      return request(() => {
        throw error;
      });
    };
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
        if (state.failPut && state.failPut(key, value)) {
          return fail(Object.assign(Error("This browser has no room left to save your Python work."), { name: "QuotaExceededError" }));
        }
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

function seededIdb(doc, meta = { verified: true, verifiedAt: "2027-02-01T09:00:00.000Z" }) {
  const entries = [["state", { text: JSON.stringify(doc), rev: 1 }]];
  if (meta !== null) entries.push(["meta", meta]);
  return fakeIndexedDB({ seed: { "skilltrail-python": entries } });
}

function idbState(idb) {
  const raw = idb.dbs.get("skilltrail-python")?.data.get("state");
  return raw ? JSON.parse(raw.text) : null;
}

function idbMeta(idb) {
  return idb.dbs.get("skilltrail-python")?.data.get("meta") ?? null;
}

function codeOf(doc, exerciseId) {
  const ex = doc?.exercises?.[exerciseId];
  return ex ? ex.revisions.find((r) => r.id === ex.head)?.code : undefined;
}

function revisionIds(doc, exerciseId) {
  return (doc?.exercises?.[exerciseId]?.revisions ?? []).map((r) => r.id).sort();
}

function projectSnapshot() {
  const s = openPythonStore(memory(), { now: () => "2027-02-01T10:05:00.000Z" });
  s.startProject("proj-beta", "main.py", { "main.py": "print('beta-project')" });
  return structuredClone(s.data.projects["proj-beta"]);
}

function docWith({ exercises = {}, attempts = [], help = [], projects = {} } = {}) {
  return { schema: "skilltrail.python", version: 2, exercises, attempts, help, projects };
}

function exercise(code, revisions) {
  if (revisions) return { head: revisions.at(-1).id, revisions };
  const id = "rev-" + code.replace(/[^a-z0-9]/gi, "-").slice(0, 24);
  return { head: id, revisions: [{ id, at: "2027-02-01T10:00:00.000Z", kind: "run", code }] };
}

function attempt(id, exerciseId = "py0.ctr") {
  return {
    id, exerciseId, version: 1, at: "2027-02-01T10:02:00.000Z", seed: 1, mode: "tests",
    passed: 1, total: 1, ok: true, passedTests: ["test_ctr_value"], failed: [], evaluationRef: `${exerciseId}@1`,
  };
}

function help(id, exerciseId = "py0.ctr") {
  return { id, exerciseId, type: "hint-1", at: "2027-02-01T10:03:00.000Z" };
}

function backup(doc) {
  return JSON.stringify({ format: "skilltrail.python.backup", version: 2, notice: "Python practice data from this browser.", exportedAt: "2027-02-01T10:10:00.000Z", data: doc });
}

function summaryCtx(view, writable = true) {
  return { storage: () => view, writable: () => writable };
}

function uiCtx(view, writable = true) {
  return {
    esc: (value) => String(value), btn: () => "", heading: () => "", storage: () => view, writable: () => writable,
    initialStorageNotice: null, rerender: () => {}, go: () => {}, onNativeExportInitiated: () => {},
  };
}

function withGlobals({ indexedDB, localStorage = memory(), sessionStorage = memory() }, run) {
  const previous = {
    indexedDB: globalThis.indexedDB, localStorage: globalThis.localStorage,
    sessionStorage: globalThis.sessionStorage, document: globalThis.document,
  };
  globalThis.indexedDB = indexedDB;
  globalThis.localStorage = localStorage;
  globalThis.sessionStorage = sessionStorage;
  globalThis.document = { getElementById: () => null };
  return Promise.resolve().then(run).finally(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });
}

test("QA13-LIVE-004: fallback work saved during an outage is reconciled when IndexedDB returns", async () => {
  const idb = fakeIndexedDB();
  const backing = memory();
  await withGlobals({ indexedDB: idb }, async () => {
    // SESSION 1: native IndexedDB profile, no migration history.
    const view1 = storageView(backing);
    const summary1 = createPythonSummary(summaryCtx(view1));
    assert.deepEqual((await summary1.todaySummary()).data.exercises, {});
    await summary1.close();
    const ui1 = createPythonUI(uiCtx(view1));
    await ui1.prepare();
    const alpha = docWith({ exercises: { "py0.ctr": exercise("print('alpha-previous-edit')") }, attempts: [attempt("att-alpha")], help: [help("help-alpha")] });
    await ui1.applyBackupText(backup(alpha));
    const state1 = idbState(idb);
    assert.equal(codeOf(state1, "py0.ctr"), "print('alpha-previous-edit')");
    assert.equal(idbMeta(idb)?.migratedFrom, undefined, "native profile has no migratedFrom");
    assert.equal(backing.getItem(MARKER_KEY), null, "no historical migration marker");
    assert.equal(idb.state.failOpen, false);

    // SESSION 2: new page, IndexedDB unavailable from the start, work saved in fallback storage.
    idb.state.failOpen = true;
    const view2 = storageView(backing);
    const summary2 = createPythonSummary(summaryCtx(view2));
    const beforeFallback = await summary2.todaySummary();
    assert.equal(beforeFallback.primaryAvailable, false);
    assert.notEqual(summary2.saveStatus().state, "saved");
    await summary2.close();
    const ui2 = createPythonUI(uiCtx(view2));
    await ui2.prepare();
    const beta = docWith({
      exercises: { "py0.pacing": exercise("print('beta-new-edit')") },
      attempts: [attempt("att-beta", "py0.pacing")], help: [help("help-beta", "py0.pacing")], projects: { "proj-beta": projectSnapshot() },
    });
    await ui2.applyBackupText(backup(beta));
    assert.match(backing.getItem(LEGACY_KEY), /beta-new-edit/);
    assert.equal(ui2.saveStatus().state, "storage-error");
    assert.equal(ui2.saveStatus().completeBackupPossible, false);
    await assert.rejects(ui2.exportCompleteBackup(), /not confirmed complete|complete/i);
    const rescue = await ui2.exportNativeBackup();
    assert.equal(codeOf(rescue.data, "py0.pacing"), "print('beta-new-edit')");
    const fallbackMarker = JSON.parse(backing.getItem("skilltrail.python.fallback"));
    assert.equal(fallbackMarker.state, "pending");

    // SESSION 3: IndexedDB is back. The summary must reconcile before the runtime opens.
    idb.state.failOpen = false;
    const view3 = storageView(backing);
    const summary3 = createPythonSummary(summaryCtx(view3));
    const recovered = await summary3.todaySummary();
    assert.equal(recovered.primaryAvailable, true);
    assert.equal(recovered.completeness, "complete");
    assert.equal(recovered.completeBackupPossible, true);
    assert.equal(recovered.error, null);
    assert.equal(codeOf(recovered.data, "py0.ctr"), "print('alpha-previous-edit')");
    assert.equal(codeOf(recovered.data, "py0.pacing"), "print('beta-new-edit')");
    assert.deepEqual(recovered.data.attempts.map((a) => a.id).sort(), ["att-alpha", "att-beta"]);
    assert.deepEqual(recovered.data.help.map((h) => h.id).sort(), ["help-alpha", "help-beta"]);
    assert.equal(recovered.data.projects["proj-beta"].files["main.py"].revisions.at(-1).content, "print('beta-project')");
    assert.equal(summary3.saveStatus().state, "saved");
    const complete = await summary3.exportCompleteBackup("2027-02-01T11:00:00.000Z");
    assert.equal(codeOf(complete.data, "py0.ctr"), "print('alpha-previous-edit')");
    assert.equal(codeOf(complete.data, "py0.pacing"), "print('beta-new-edit')");
    const state3 = idbState(idb);
    assert.equal(codeOf(state3, "py0.ctr"), "print('alpha-previous-edit')");
    assert.equal(codeOf(state3, "py0.pacing"), "print('beta-new-edit')");
    assert.equal(idbMeta(idb)?.migratedFrom, undefined, "reconciliation is not recorded as a legacy migration");
    assert.equal(backing.getItem(MARKER_KEY), null);
    assert.match(backing.getItem(LEGACY_KEY), /beta-new-edit/, "the fallback copy is kept as an archive");
    const marker3 = JSON.parse(backing.getItem("skilltrail.python.fallback"));
    assert.equal(marker3.state, "reconciled");
    assert.match(marker3.textHash, /^[a-f0-9]{64}$/);

    // Runtime opened after the reconciled summary sees the same complete document.
    const ui3 = createPythonUI(uiCtx(view3));
    await ui3.prepare();
    const runtime3 = await ui3.todaySummary();
    assert.equal(codeOf(runtime3.data, "py0.ctr"), "print('alpha-previous-edit')");
    assert.equal(codeOf(runtime3.data, "py0.pacing"), "print('beta-new-edit')");
    assert.equal(ui3.saveStatus().state, "saved");
    const completeRuntime = await ui3.exportCompleteBackup("2027-02-01T11:05:00.000Z");
    assert.equal(codeOf(completeRuntime.data, "py0.pacing"), "print('beta-new-edit')");

    // SESSION 4: another reload is stable and idempotent.
    const stateText3 = idb.dbs.get("skilltrail-python").data.get("state").text;
    const view4 = storageView(backing);
    const summary4 = createPythonSummary(summaryCtx(view4));
    const reloaded = await summary4.todaySummary();
    assert.equal(summary4.saveStatus().state, "saved");
    assert.equal(reloaded.data.attempts.length, 2);
    assert.equal(reloaded.data.help.length, 2);
    assert.deepEqual(Object.keys(reloaded.data.projects), ["proj-beta"]);
    assert.equal(idb.dbs.get("skilltrail-python").data.get("state").text, stateText3, "a second restart does not duplicate or rewrite the reconciled state");
    assert.equal(JSON.parse(backing.getItem("skilltrail.python.fallback")).state, "reconciled");
  });
});

test("QA13-LIVE-004: witness case without earlier IndexedDB work still migrates fallback work cleanly", async () => {
  const idb = fakeIndexedDB();
  const backing = memory();
  await withGlobals({ indexedDB: idb }, async () => {
    idb.state.failOpen = true;
    const view = storageView(backing);
    const ui = createPythonUI(uiCtx(view));
    await ui.prepare();
    const beta = docWith({ exercises: { "py0.pacing": exercise("print('witness-beta')") }, attempts: [attempt("att-witness", "py0.pacing")] });
    await ui.applyBackupText(backup(beta));
    assert.equal(JSON.parse(backing.getItem("skilltrail.python.fallback")).state, "pending");
    idb.state.failOpen = false;
    const view2 = storageView(backing);
    const summary = createPythonSummary(summaryCtx(view2));
    const result = await summary.todaySummary();
    assert.equal(codeOf(result.data, "py0.pacing"), "print('witness-beta')");
    assert.equal(result.data.attempts[0].id, "att-witness");
    assert.equal(summary.saveStatus().state, "saved");
    assert.equal(JSON.parse(backing.getItem("skilltrail.python.fallback")).state, "reconciled");
    assert.equal(JSON.parse(backing.getItem(MARKER_KEY)).to, "indexeddb");
    const witnessBackup = await summary.exportCompleteBackup();
    assert.equal(codeOf(witnessBackup.data, "py0.pacing"), "print('witness-beta')");
  });
});

test("QA13-LIVE-004: several startups during one outage accumulate work and recover it once", async () => {
  const idb = seededIdb(docWith({ exercises: { "py0.ctr": exercise("print('alpha-base')") } }));
  const backing = memory();
  await withGlobals({ indexedDB: idb }, async () => {
    // One fallback startup writes beta...
    idb.state.failOpen = true;
    const v1 = storageView(backing);
    const ui1 = createPythonUI(uiCtx(v1));
    await ui1.prepare();
    await ui1.applyBackupText(backup(docWith({ exercises: { "py0.pacing": exercise("print('beta-first-start')") } })));
    // ...a second startup while still unavailable writes gamma on top of it.
    const v2 = storageView(backing);
    const ui2 = createPythonUI(uiCtx(v2));
    await ui2.prepare();
    assert.equal((await ui2.todaySummary()).primaryAvailable, false);
    assert.equal(codeOf((await ui2.todaySummary()).data, "py0.pacing"), "print('beta-first-start')");
    await ui2.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('gamma-second-start')") } })));
    assert.match(backing.getItem(LEGACY_KEY), /beta-first-start/);
    assert.match(backing.getItem(LEGACY_KEY), /gamma-second-start/);

    idb.state.failOpen = false;
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const recovered = await summary.todaySummary();
    assert.equal(codeOf(recovered.data, "py0.ctr"), "print('alpha-base')");
    assert.equal(codeOf(recovered.data, "py0.pacing"), "print('beta-first-start')");
    assert.ok(revisionIds(recovered.data, "py0.ctr").includes("rev-print--gamma-second-start-") || revisionIds(recovered.data, "py0.ctr").some((id) => id.includes("gamma")), "fallback revision for py0.ctr is preserved alongside the newer saved revision");
    assert.ok((recovered.data.exercises["py0.ctr"].revisions ?? []).some((r) => r.code === "print('gamma-second-start')"), "the fallback history remains accessible");
    // The IndexedDB current version stays the head when both copies changed it, and both revisions are preserved.
    assert.equal(codeOf(recovered.data, "py0.ctr"), "print('alpha-base')");
    assert.equal(summary.saveStatus().state, "saved");
  });
});

test("QA13-LIVE-004: a second outage after recovery saves new work and reconciles it without duplicates", async () => {
  const idb = fakeIndexedDB();
  const backing = memory();
  await withGlobals({ indexedDB: idb }, async () => {
    // Session 1: alpha.
    const ui1 = createPythonUI(uiCtx(storageView(backing)));
    await ui1.prepare();
    await ui1.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('alpha')") } })));
    // Outage 1: beta.
    idb.state.failOpen = true;
    const ui2 = createPythonUI(uiCtx(storageView(backing)));
    await ui2.prepare();
    await ui2.applyBackupText(backup(docWith({ exercises: { "py0.pacing": exercise("print('beta')") } })));
    // Recovery 1.
    idb.state.failOpen = false;
    const s3 = createPythonSummary(summaryCtx(storageView(backing)));
    assert.equal(codeOf((await s3.todaySummary()).data, "py0.pacing"), "print('beta')");
    // Outage 2: gamma added on top of the reconciled fallback archive.
    idb.state.failOpen = true;
    const ui4 = createPythonUI(uiCtx(storageView(backing)));
    await ui4.prepare();
    await ui4.applyBackupText(backup(docWith({ exercises: { "py0.roas-action": exercise("print('gamma')") } })));
    assert.match(backing.getItem(LEGACY_KEY), /beta/);
    assert.match(backing.getItem(LEGACY_KEY), /gamma/);
    // Recovery 2: everything once, stable.
    idb.state.failOpen = false;
    const s5 = createPythonSummary(summaryCtx(storageView(backing)));
    const data = (await s5.todaySummary()).data;
    assert.equal(codeOf(data, "py0.ctr"), "print('alpha')");
    assert.equal(codeOf(data, "py0.pacing"), "print('beta')");
    assert.equal(codeOf(data, "py0.roas-action"), "print('gamma')");
    const stateText = idb.dbs.get("skilltrail-python").data.get("state").text;
    const s6 = createPythonSummary(summaryCtx(storageView(backing)));
    await s6.todaySummary();
    assert.equal(idb.dbs.get("skilltrail-python").data.get("state").text, stateText, "no duplication after another restart");
    assert.equal(s6.saveStatus().state, "saved");
  });
});

test("QA13-LIVE-004: concurrent edits on both copies preserve both histories without replacing the saved head", async () => {
  const idb = fakeIndexedDB();
  const backing = memory();
  await withGlobals({ indexedDB: idb }, async () => {
    const ui1 = createPythonUI(uiCtx(storageView(backing)));
    await ui1.prepare();
    await ui1.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('saved-head')") } })));
    const savedRevisionId = idbState(idb).exercises["py0.ctr"].head;
    idb.state.failOpen = true;
    const ui2 = createPythonUI(uiCtx(storageView(backing)));
    await ui2.prepare();
    // The fallback branch changed the same exercise from its own empty copy.
    const fallbackEdit = exercise("print('fallback-edit')", [
      { id: "rev-fallback-edit", at: "2027-02-01T10:20:00.000Z", kind: "run", code: "print('fallback-edit')" },
    ]);
    await ui2.applyBackupText(backup(docWith({ exercises: { "py0.ctr": fallbackEdit } })));
    idb.state.failOpen = false;
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const result = await summary.todaySummary();
    assert.equal(codeOf(result.data, "py0.ctr"), "print('saved-head')", "saved IndexedDB head stays the head");
    assert.deepEqual(revisionIds(result.data, "py0.ctr"), ["rev-fallback-edit", savedRevisionId].sort(), "both revisions are kept");
    assert.equal(result.completeness, "complete");
    assert.equal(summary.saveStatus().state, "saved");
    const backupOut = await summary.exportCompleteBackup();
    assert.deepEqual(revisionIds(backupOut.data, "py0.ctr"), ["rev-fallback-edit", savedRevisionId].sort());
    // Conflict is mentioned, and a reload is idempotent.
    assert.match(result.storageNotice ?? "", /conflict|differ|both/i);
    const countAfter = revisionIds(result.data, "py0.ctr").length;
    const again = createPythonSummary(summaryCtx(storageView(backing)));
    const reloaded = await again.todaySummary();
    assert.equal(revisionIds(reloaded.data, "py0.ctr").length, countAfter);
  });
});

test("QA13-LIVE-004: an unmarked older local copy is not merged and blocks a complete claim until resolved", async () => {
  const native = docWith({ exercises: { "py0.ctr": exercise("print('native-alpha')") } });
  const idb = seededIdb(native);
  const oldDoc = docWith({ exercises: { "py0.pacing": exercise("print('old-local-copy')") } });
  const oldText = JSON.stringify(oldDoc);
  const backing = memory({ [LEGACY_KEY]: oldText });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const result = await summary.todaySummary();
    assert.equal(codeOf(result.data, "py0.ctr"), "print('native-alpha')");
    assert.equal(codeOf(result.data, "py0.pacing"), undefined, "the unmarked local copy is not merged into saved work");
    assert.equal(codeOf(idbState(idb), "py0.pacing"), undefined);
    assert.equal(backing.getItem(LEGACY_KEY), oldText, "both sources are kept");
    assert.match(result.storageNotice ?? "", /local|older|uncertain|not merged/i);
    assert.notEqual(summary.saveStatus().state, "saved");
    assert.equal(summary.saveStatus().completeBackupPossible, false);
    await assert.rejects(summary.exportCompleteBackup(), /not confirmed complete|unresolved|local/i);
    // A second restart is stable: still no merge, still not complete.
    const again = createPythonSummary(summaryCtx(storageView(backing)));
    const reload = await again.todaySummary();
    assert.equal(codeOf(reload.data, "py0.ctr"), "print('native-alpha')");
    assert.equal(codeOf(reload.data, "py0.pacing"), undefined);
    assert.equal(backing.getItem(LEGACY_KEY), oldText);
    assert.notEqual(again.saveStatus().state, "saved");
  });
});

test("QA13-LIVE-004: a conflict from a fallback archive keeps the local source and blocks completion", async () => {
  const idb = fakeIndexedDB();
  const backing = memory();
  await withGlobals({ indexedDB: idb }, async () => {
    const ui1 = createPythonUI(uiCtx(storageView(backing)));
    await ui1.prepare();
    // Saved work has attempt id att-same with one result.
    const saved = docWith({
      exercises: { "py0.ctr": exercise("print('saved')") },
      attempts: [{ ...attempt("att-same"), at: "2027-02-01T10:00:00.000Z" }],
    });
    await ui1.applyBackupText(backup(saved));
    idb.state.failOpen = true;
    const ui2 = createPythonUI(uiCtx(storageView(backing)));
    await ui2.prepare();
    // Fallback work reuses the same id with a different record: the existing merge rules cannot keep both.
    const fallback = docWith({
      exercises: { "py0.ctr": exercise("print('fallback')") },
      attempts: [{ ...attempt("att-same"), at: "2027-02-01T10:30:00.000Z", passedTests: ["test_other"], passed: 1, total: 1, ok: true }],
    });
    await ui2.applyBackupText(backup(fallback));
    idb.state.failOpen = false;
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const result = await summary.todaySummary();
    assert.equal(codeOf(result.data, "py0.ctr"), "print('saved')");
    assert.equal(result.data.attempts[0].id, "att-same");
    assert.equal(JSON.parse(backing.getItem("skilltrail.python.fallback")).state, "conflict");
    assert.match(result.storageNotice ?? "", /conflict|not merged|kept/i);
    assert.equal(summary.saveStatus().completeBackupPossible, false);
    await assert.rejects(summary.exportCompleteBackup(), /not confirmed complete|unresolved|conflict/i);
    assert.match(backing.getItem(LEGACY_KEY), /fallback/);
  });
});

test("QA13-LIVE-004: transaction failure during recovery preserves both sources and retries later", async () => {
  const idb = fakeIndexedDB();
  const backing = memory();
  await withGlobals({ indexedDB: idb }, async () => {
    const ui1 = createPythonUI(uiCtx(storageView(backing)));
    await ui1.prepare();
    await ui1.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('alpha')") } })));
    const idbBefore = idb.dbs.get("skilltrail-python").data.get("state").text;
    idb.state.failOpen = true;
    const ui2 = createPythonUI(uiCtx(storageView(backing)));
    await ui2.prepare();
    await ui2.applyBackupText(backup(docWith({ exercises: { "py0.pacing": exercise("print('beta')") } })));
    const localBefore = backing.getItem(LEGACY_KEY);
    idb.state.failOpen = false;
    idb.state.failPut = (key, value) => key === "state" && String(value?.text ?? "").includes("beta");
    const failed = createPythonSummary(summaryCtx(storageView(backing)));
    const result = await failed.todaySummary();
    assert.equal(result.primaryAvailable, true);
    assert.equal(codeOf(result.data, "py0.ctr"), "print('alpha')", "unconfirmed fallback work is not shown as merged");
    assert.equal(codeOf(result.data, "py0.pacing"), undefined);
    assert.ok(result.error || result.problem || failed.saveStatus().state !== "saved");
    assert.notEqual(failed.saveStatus().state, "saved");
    assert.equal(failed.saveStatus().completeBackupPossible, false);
    await assert.rejects(failed.exportCompleteBackup(), /not confirmed complete|unresolved|confirm/i);
    assert.equal(backing.getItem(LEGACY_KEY), localBefore, "fallback source is preserved");
    assert.equal(idb.dbs.get("skilltrail-python").data.get("state").text, idbBefore, "IndexedDB persisted state is unchanged");
    assert.equal(JSON.parse(backing.getItem("skilltrail.python.fallback")).state, "pending", "marker remains pending for retry");

    idb.state.failPut = null;
    const retry = createPythonSummary(summaryCtx(storageView(backing)));
    const recovered = await retry.todaySummary();
    assert.equal(codeOf(recovered.data, "py0.ctr"), "print('alpha')");
    assert.equal(codeOf(recovered.data, "py0.pacing"), "print('beta')");
    assert.equal(retry.saveStatus().state, "saved");
    assert.equal(JSON.parse(backing.getItem("skilltrail.python.fallback")).state, "reconciled");
    const retryBackup = await retry.exportCompleteBackup();
    assert.equal(codeOf(retryBackup.data, "py0.pacing"), "print('beta')");
  });
});

test("QA13-LIVE-004: interrupted reconciliation (IDB written, marker still pending) is idempotent on retry", async () => {
  const idb = fakeIndexedDB();
  const backing = memory();
  await withGlobals({ indexedDB: idb }, async () => {
    const ui1 = createPythonUI(uiCtx(storageView(backing)));
    await ui1.prepare();
    await ui1.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('alpha')") }, attempts: [attempt("att-alpha")] })));
    idb.state.failOpen = true;
    const ui2 = createPythonUI(uiCtx(storageView(backing)));
    await ui2.prepare();
    await ui2.applyBackupText(backup(docWith({ exercises: { "py0.pacing": exercise("print('beta')") }, attempts: [attempt("att-beta", "py0.pacing")] })));
    idb.state.failOpen = false;
    const first = createPythonSummary(summaryCtx(storageView(backing)));
    const ok = await first.todaySummary();
    assert.equal(ok.data.attempts.length, 2);
    // Simulate a crash after IndexedDB commit but before the marker was updated:
    // the previous pending marker still carried the verified fingerprint of the local copy.
    const marker = JSON.parse(backing.getItem("skilltrail.python.fallback"));
    const { reconciledAt, conflicts, ...pendingMarker } = marker;
    backing.setItem("skilltrail.python.fallback", JSON.stringify({ ...pendingMarker, state: "pending" }));
    const stateAfterOk = idb.dbs.get("skilltrail-python").data.get("state").text;
    const retry = createPythonSummary(summaryCtx(storageView(backing)));
    const result = await retry.todaySummary();
    assert.equal(result.data.attempts.length, 2, "retry does not duplicate attempts");
    assert.equal(result.data.help.length, 0);
    assert.equal(retry.saveStatus().state, "saved");
    assert.equal(JSON.parse(backing.getItem("skilltrail.python.fallback")).state, "reconciled");
    assert.equal(codeOf(result.data, "py0.ctr"), "print('alpha')");
    assert.equal(codeOf(result.data, "py0.pacing"), "print('beta')");
    assert.equal(idb.dbs.get("skilltrail-python").data.get("state").text.includes("att-alpha"), true);
    assert.ok(stateAfterOk.includes("att-beta"));
  });
});

test("QA13-LIVE-004: read-only tab leaves primary storage and pending fallback sources untouched", async () => {
  const idb = fakeIndexedDB();
  const backing = memory();
  await withGlobals({ indexedDB: idb }, async () => {
    const ui1 = createPythonUI(uiCtx(storageView(backing)));
    await ui1.prepare();
    await ui1.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('alpha')") } })));
    idb.state.failOpen = true;
    const ui2 = createPythonUI(uiCtx(storageView(backing)));
    await ui2.prepare();
    await ui2.applyBackupText(backup(docWith({ exercises: { "py0.pacing": exercise("print('beta')") } })));
    const idbBefore = idb.dbs.get("skilltrail-python").data.get("state").text;
    const localBefore = backing.getItem(LEGACY_KEY);
    const markerBefore = backing.getItem("skilltrail.python.fallback");
    idb.state.failOpen = false;
    const reader = createPythonSummary(summaryCtx(storageView(backing), false));
    const result = await reader.todaySummary();
    assert.equal(codeOf(result.data, "py0.ctr"), "print('alpha')");
    assert.equal(codeOf(result.data, "py0.pacing"), undefined);
    assert.notEqual(reader.saveStatus().state, "saved");
    assert.equal(reader.saveStatus().completeBackupPossible, false);
    await assert.rejects(reader.exportCompleteBackup(), /complete|read-only|unresolved|pending/i);
    assert.equal(backing.getItem(LEGACY_KEY), localBefore);
    assert.equal(backing.getItem("skilltrail.python.fallback"), markerBefore);
    assert.equal(idb.dbs.get("skilltrail-python").data.get("state").text, idbBefore);
    // The writable tab can still reconcile afterwards.
    const writer = createPythonSummary(summaryCtx(storageView(backing)));
    const recovered = await writer.todaySummary();
    assert.equal(codeOf(recovered.data, "py0.pacing"), "print('beta')");
    assert.equal(writer.saveStatus().state, "saved");
  });
});

test("QA13-LIVE-004: verified legacy migration archive stays an archive and is not merged as fallback work", async () => {
  const legacyDoc = docWith({ exercises: { "py0.ctr": exercise("print('from-legacy-migration')") } });
  const legacyText = JSON.stringify(legacyDoc);
  // meta.migratedFrom with the exact legacy hash: the old key is a verified archive.
  const { sha256 } = await import("./idb.mjs");
  const legacyHash = await sha256(legacyText);
  const idb = seededIdb(docWith({ exercises: { "py0.ctr": exercise("print('saved-after-migration')") } }), {
    verified: true,
    verifiedAt: "2027-02-01T09:00:00.000Z",
    migratedFrom: { key: LEGACY_KEY, sha256: legacyHash, at: "2027-02-01T09:00:00.000Z", chars: legacyText.length },
  });
  const marker = JSON.stringify({ to: "indexeddb", db: "skilltrail-python", at: "2027-02-01T09:00:00.000Z", sha256: legacyHash, legacyKeptAt: LEGACY_KEY });
  const backing = memory({ [LEGACY_KEY]: legacyText, [MARKER_KEY]: marker });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const result = await summary.todaySummary();
    assert.equal(codeOf(result.data, "py0.ctr"), "print('saved-after-migration')");
    assert.equal(summary.saveStatus().state, "saved");
    assert.equal(result.completeness, "complete");
    assert.equal(backing.getItem(LEGACY_KEY), legacyText);
    assert.equal(JSON.parse(backing.getItem("skilltrail.python.fallback") ?? "null"), null, "an untouched migration archive is not a fallback work marker");
  });
});
