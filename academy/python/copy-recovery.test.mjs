// QA13-LIVE-006: explicit exit for an uncertain Python copy. Regression tests
// for the offline format-2 write refusal, interrupted first writes, and the
// Backup choices Add this work / Keep it aside / Continue with this copy.
import test from "node:test";
import assert from "node:assert/strict";
import { createPythonSummary } from "./summary.mjs";
import { createPythonUI } from "./ui.mjs";
import { openPythonStore } from "./store.mjs";
import { FALLBACK_KEY, FALLBACK_MARKER_VERSION, LEGACY_KEY, MARKER_KEY, PRIMARY_KEY, sha256Sync, createFallbackStorage } from "./idb.mjs";

function memory(init = {}) {
  const map = new Map(Object.entries(init));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    map,
  };
}

function storageView(backing) {
  return {
    getItem: (key) => backing.getItem(key),
    setItem: (key, value) => backing.setItem(key, value),
    removeItem: (key) => backing.removeItem(key),
  };
}

function fakeIndexedDB({ seed = {} } = {}) {
  const dbs = new Map();
  const state = { failOpen: false, failGet: false, failPut: null };
  const later = (fn) => setTimeout(fn, 0);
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
        if (mode === "readwrite") {
          open += 1;
          return request(() => {
            open -= 1;
            finish();
            if (state.failGet) throw new DOMException("Synthetic IndexedDB read failure", "UnknownError");
            return structuredClone(pending.has(key) ? pending.get(key) : db.data.get(key));
          });
        }
        return request(() => {
          if (state.failGet) throw new DOMException("Synthetic IndexedDB read failure", "UnknownError");
          return structuredClone(db.data.get(key));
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

function idbText(idb) {
  return idb.dbs.get("skilltrail-python")?.data.get("state")?.text ?? null;
}

function exercise(code, id = null) {
  const rid = id ?? "rev-" + code.replace(/[^a-z0-9]/gi, "").slice(0, 24);
  return { head: rid, revisions: [{ id: rid, at: "2027-04-01T10:00:00.000Z", kind: "run", code }] };
}

function attempt(id, exerciseId = "py0.ctr") {
  return {
    id, exerciseId, version: 1, at: "2027-04-01T10:02:00.000Z", seed: 1, mode: "tests",
    passed: 1, total: 1, ok: true, passedTests: ["test_ok"], failed: [], evaluationRef: `${exerciseId}@1`,
  };
}

function docWith({ exercises = {}, attempts = [], help = [], projects = {} } = {}) {
  return { schema: "skilltrail.python", version: 2, exercises, attempts, help, projects };
}

function backup(doc) {
  return JSON.stringify({ format: "skilltrail.python.backup", version: 2, notice: "Python practice data from this browser.", exportedAt: "2027-04-01T10:10:00.000Z", data: doc });
}

function codeOf(doc, exerciseId) {
  const entry = doc?.exercises?.[exerciseId];
  return entry ? entry.revisions.find((r) => r.id === entry.head)?.code : undefined;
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

function markerPending(text, previousText = null) {
  return JSON.stringify({
    version: FALLBACK_MARKER_VERSION,
    state: "pending",
    since: "2027-04-01T10:00:00.000Z",
    updatedAt: "2027-04-01T10:01:00.000Z",
    writes: 1,
    textHash: sha256Sync(text),
    previousHash: previousText == null ? null : sha256Sync(previousText),
  });
}

test("QA13-LIVE-006 point 1: valid format-2 and format-1 copies without any IndexedDB trace stay editable; unreadable is not overwritten", async () => {
  for (const version of [2, 1]) {
    const localDoc = version === 1
      ? { schema: "skilltrail.python", version: 1, exercises: { "py0.pacing": exercise("print('offline-v1')") }, attempts: [], help: [] }
      : docWith({ exercises: { "py0.pacing": exercise("print('offline-v2')") } });
    const raw = JSON.stringify(localDoc);
    const idb = fakeIndexedDB();
    idb.state.failOpen = true;
    const backing = memory({ [LEGACY_KEY]: raw });
    await withGlobals({ indexedDB: idb }, async () => {
      const summary = createPythonSummary(summaryCtx(storageView(backing)));
      const before = await summary.todaySummary();
      assert.equal(before.primaryAvailable, false);
      assert.equal(before.readOnly, false, `format ${version} stays editable without IndexedDB history`);
      assert.equal(summary.copyStatus().kind, "offline-continue");
      await summary.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('new-save')") } })));
      const marker = JSON.parse(backing.getItem(FALLBACK_KEY));
      assert.equal(marker.version, 2);
      assert.equal(marker.state, "pending");
      assert.equal(marker.textHash, sha256Sync(backing.getItem(LEGACY_KEY)));
      assert.equal(marker.previousHash, sha256Sync(raw));
      const saved = JSON.parse(backing.getItem(LEGACY_KEY));
      assert.equal(codeOf(saved, "py0.pacing"), version === 1 ? "print('offline-v1')" : "print('offline-v2')");
      assert.equal(codeOf(saved, "py0.ctr"), "print('new-save')");
      await summary.close();
    });
  }
  const broken = "{broken";
  const idb = fakeIndexedDB();
  idb.state.failOpen = true;
  const backing = memory({ [LEGACY_KEY]: broken });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const result = await summary.todaySummary();
    assert.equal(result.readOnly, true);
    assert.equal(result.completeness, "unreadable");
    assert.equal(backing.getItem(LEGACY_KEY), broken);
    await assert.rejects(summary.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('no')") } }))), /read-only/i);
    assert.equal(backing.getItem(LEGACY_KEY), broken, "an unreadable local copy is never overwritten");
    assert.equal(backing.getItem(FALLBACK_KEY), null);
  });
});

test("QA13-LIVE-006 point 2: an interrupted fallback write accepts the previous text; a cut first write creates no conflict", async () => {
  const oldDoc = docWith({ exercises: { "py0.pacing": exercise("print('old-local')") } });
  const newDoc = docWith({ exercises: { "py0.pacing": exercise("print('intended-new')") } });
  const oldText = JSON.stringify(oldDoc);
  const newText = JSON.stringify(newDoc);
  const alpha = docWith({ exercises: { "py0.ctr": exercise("print('saved-alpha')") } });
  const idb = seededIdb(alpha);
  const backing = memory({ [LEGACY_KEY]: oldText, [FALLBACK_KEY]: markerPending(newText, oldText) });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const result = await summary.todaySummary();
    assert.equal(result.completeness, "complete");
    assert.equal(codeOf(result.data, "py0.pacing"), "print('old-local')", "the previous text is accepted through previousHash");
    assert.equal(backing.getItem(LEGACY_KEY), oldText);
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).state, "reconciled");
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).textHash, sha256Sync(oldText));
  });

  // A different text matches neither fingerprint and stays a divergence.
  const otherText = JSON.stringify(docWith({ exercises: { "py0.pacing": exercise("print('third-text')") } }));
  const idbDiverged = seededIdb(alpha);
  const diverged = memory({ [LEGACY_KEY]: otherText, [FALLBACK_KEY]: markerPending(newText, oldText) });
  await withGlobals({ indexedDB: idbDiverged }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(diverged)));
    const result = await summary.todaySummary();
    assert.equal(result.completeness, "unresolved");
    assert.equal(codeOf(result.data, "py0.pacing"), undefined);
    assert.equal(JSON.parse(diverged.getItem(FALLBACK_KEY)).state, "conflict");
    assert.equal(diverged.getItem(LEGACY_KEY), otherText);
  });

  // First write interrupted after the marker: no previous text exists and no
  // conflict is created; offline the user can simply write new work.
  const first = memory({ [FALLBACK_KEY]: JSON.stringify({ version: 2, state: "pending", since: "2027-04-01T10:00:00.000Z", updatedAt: "2027-04-01T10:01:00.000Z", writes: 1, textHash: sha256Sync(newText), previousHash: null }) });
  const idbFirst = seededIdb(alpha);
  await withGlobals({ indexedDB: idbFirst }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(first)));
    const result = await summary.todaySummary();
    assert.equal(result.completeness, "complete");
    assert.equal(codeOf(result.data, "py0.ctr"), "print('saved-alpha')");
    assert.equal(JSON.parse(first.getItem(FALLBACK_KEY)).state, "pending", "no false conflict is written");
    assert.equal(first.getItem(LEGACY_KEY), null);
  });
  const idbOffline = fakeIndexedDB();
  idbOffline.state.failOpen = true;
  const firstOffline = memory({ [FALLBACK_KEY]: JSON.stringify({ version: 2, state: "pending", since: "2027-04-01T10:00:00.000Z", updatedAt: "2027-04-01T10:01:00.000Z", writes: 1, textHash: sha256Sync(newText), previousHash: null }) });
  await withGlobals({ indexedDB: idbOffline }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(firstOffline)));
    const result = await summary.todaySummary();
    assert.equal(result.readOnly, false, "a cut first write leaves the fallback empty but writable");
    await summary.applyBackupText(backup(alpha));
    assert.equal(codeOf(JSON.parse(firstOffline.getItem(LEGACY_KEY)), "py0.ctr"), "print('saved-alpha')");
    assert.equal(JSON.parse(firstOffline.getItem(FALLBACK_KEY)).state, "pending");
  });
});

test("QA13-LIVE-006 exit: Add this work shows what is extra, merges without overwrite, confirms IndexedDB and survives reload", async () => {
  const saved = docWith({ exercises: { "py0.ctr": exercise("print('saved-native')") }, attempts: [attempt("att-saved")] });
  const local = docWith({
    exercises: { "py0.pacing": exercise("print('local-pacing')"), "py0.roas-action": exercise("print('local-roas')") },
    attempts: [attempt("att-local", "py0.pacing"), attempt("att-local-2", "py0.roas-action")],
    projects: { "proj-local": { id: "proj-local", entry: "main.py", template: "blank", updatedAt: "2027-04-01T10:00:00.000Z", files: { "main.py": { type: "python", head: "file-rev", revisions: [{ id: "file-rev", at: "2027-04-01T10:00:00.000Z", kind: "start", content: "print('project')" }] } }, deleted: [] } },
  });
  const localText = JSON.stringify(local);
  const idb = seededIdb(saved);
  const backing = memory({ [LEGACY_KEY]: localText });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const before = await summary.todaySummary();
    assert.equal(before.completeness, "unresolved");
    const status = summary.copyStatus();
    assert.equal(status.kind, "unresolved");
    assert.deepEqual({ exercises: status.counts.exercises, attempts: status.counts.attempts, projects: status.counts.projects }, { exercises: 2, attempts: 2, projects: 1 });
    assert.match(status.message, /2 exercises/);
    assert.match(status.message, /2 attempts/);
    assert.match(status.message, /1 project/);
    const added = await summary.addLocalCopy();
    assert.equal(added.ok, true);
    const marker = JSON.parse(backing.getItem(FALLBACK_KEY));
    assert.equal(marker.state, "reconciled");
    assert.equal(marker.textHash, sha256Sync(localText));
    assert.equal(backing.getItem(LEGACY_KEY), localText, "local copy is preserved");
    const savedAfter = JSON.parse(idbText(idb));
    assert.equal(codeOf(savedAfter, "py0.ctr"), "print('saved-native')", "saved head is not overwritten");
    assert.equal(codeOf(savedAfter, "py0.pacing"), "print('local-pacing')");
    assert.equal(codeOf(savedAfter, "py0.roas-action"), "print('local-roas')");
    assert.ok(savedAfter.attempts.some((a) => a.id === "att-saved") && savedAfter.attempts.some((a) => a.id === "att-local"));
    assert.ok(savedAfter.projects["proj-local"]);
    assert.equal(summary.saveStatus().state, "saved");
    const complete = await summary.exportCompleteBackup();
    assert.equal(codeOf(complete.data, "py0.pacing"), "print('local-pacing')");
    await summary.close();

    const reloaded = createPythonSummary(summaryCtx(storageView(backing)));
    const after = await reloaded.todaySummary();
    assert.equal(after.completeness, "complete");
    assert.equal(reloaded.copyStatus(), null);
    const complete2 = await reloaded.exportCompleteBackup();
    assert.equal(codeOf(complete2.data, "py0.roas-action"), "print('local-roas')");
  });
});

test("QA13-LIVE-006 exit: Keep it aside preserves and downloads the copy, restores complete backup, and a later change asks again", async () => {
  const saved = docWith({ exercises: { "py0.ctr": exercise("print('saved-native')") } });
  const localText = JSON.stringify(docWith({ exercises: { "py0.pacing": exercise("print('keep-aside')") } }));
  const idb = seededIdb(saved);
  const backing = memory({ [LEGACY_KEY]: localText });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const before = await summary.todaySummary();
    assert.equal(before.completeness, "unresolved");
    const result = await summary.keepLocalCopyAside();
    assert.equal(result.ok, true);
    assert.equal(result.needsReload, false);
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).state, "aside");
    assert.equal(backing.getItem(LEGACY_KEY), localText);
    assert.equal(summary.localCopyText(), localText);
    const status = summary.copyStatus();
    assert.equal(status.kind, "aside");
    assert.equal(status.canDownload, true);
    assert.equal(status.canAdd, false);
    assert.equal(summary.saveStatus().state, "saved");
    assert.equal((await summary.todaySummary()).completeness, "complete");
    const complete = await summary.exportCompleteBackup();
    assert.equal(codeOf(complete.data, "py0.ctr"), "print('saved-native')", "aside work is not merged");
    await summary.close();

    const reloaded = createPythonSummary(summaryCtx(storageView(backing)));
    const after = await reloaded.todaySummary();
    assert.equal(after.completeness, "complete");
    assert.equal(reloaded.copyStatus().kind, "aside");
    assert.equal(reloaded.localCopyText(), localText);
    assert.equal((await reloaded.exportCompleteBackup()).data.exercises["py0.pacing"], undefined);
    await reloaded.close();

    // If the kept-aside copy changes, the question returns.
    const changedText = JSON.stringify(docWith({ exercises: { "py0.roas-action": exercise("print('aside-changed')") } }));
    backing.setItem(LEGACY_KEY, changedText);
    const changed = createPythonSummary(summaryCtx(storageView(backing)));
    const detected = await changed.todaySummary();
    assert.equal(detected.completeness, "unresolved");
    assert.equal(changed.copyStatus().kind, "unresolved");
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).state, "conflict");
    assert.equal(backing.getItem(LEGACY_KEY), changedText);
    const completeChanged = await changed.addLocalCopy();
    assert.equal(completeChanged.ok, true);
    assert.equal(codeOf(JSON.parse(idbText(idb)), "py0.roas-action"), "print('aside-changed')");
  });
});

test("QA13-LIVE-006 exit: an unreadable copy offers only download and Keep it aside; Add is refused and nothing is overwritten", async () => {
  const saved = docWith({ exercises: { "py0.ctr": exercise("print('saved-native')") } });
  const broken = "{not a python save";
  const idb = seededIdb(saved);
  const backing = memory({ [LEGACY_KEY]: broken });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const before = await summary.todaySummary();
    assert.equal(before.completeness, "unresolved");
    const status = summary.copyStatus();
    assert.equal(status.kind, "unresolved-unreadable");
    assert.equal(status.canAdd, false);
    assert.equal(status.canKeep, true);
    assert.equal(status.canDownload, true);
    await assert.rejects(summary.addLocalCopy(), /cannot be read|not read/i);
    assert.equal(backing.getItem(LEGACY_KEY), broken);
    assert.equal(idbText(idb), JSON.stringify(saved));
    const kept = await summary.keepLocalCopyAside();
    assert.equal(kept.ok, true);
    assert.equal(backing.getItem(LEGACY_KEY), broken);
    assert.equal(summary.localCopyText(), broken);
    assert.equal(summary.copyStatus().kind, "aside");
    assert.equal(summary.copyStatus().readable, false);
    assert.equal((await summary.todaySummary()).completeness, "complete");
    await summary.close();
    const reloaded = createPythonSummary(summaryCtx(storageView(backing)));
    assert.equal((await reloaded.todaySummary()).completeness, "complete");
    assert.equal(reloaded.copyStatus().kind, "aside");
    assert.equal((await reloaded.exportCompleteBackup()).data.exercises["py0.pacing"], undefined);
  });
});

test("QA13-LIVE-006 failures: IndexedDB failure or quota during Add leaves the copy unresolved; double click merges once; read-only offers no action", async () => {
  const saved = docWith({ exercises: { "py0.ctr": exercise("print('saved-native')") } });
  const local = docWith({ exercises: { "py0.pacing": exercise("print('local-to-add')") }, attempts: [attempt("att-local", "py0.pacing")] });
  const localText = JSON.stringify(local);
  const idb = seededIdb(saved);
  const backing = memory({ [LEGACY_KEY]: localText });
  const beforeState = JSON.stringify(saved);
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    assert.equal((await summary.todaySummary()).completeness, "unresolved");
    idb.state.failPut = () => true;
    await assert.rejects(summary.addLocalCopy(), /no room|quota|could not be confirmed|not confirmed/i);
    assert.equal(idbText(idb), beforeState);
    assert.equal(backing.getItem(LEGACY_KEY), localText);
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).state, "conflict");
    assert.equal(summary.saveStatus().completeBackupPossible, false);
    await assert.rejects(summary.exportCompleteBackup(), /not confirmed complete|unresolved/i);
    await summary.close();

    idb.state.failPut = null;
    const retry = createPythonSummary(summaryCtx(storageView(backing)));
    assert.equal((await retry.todaySummary()).completeness, "unresolved");
    const [a, b] = await Promise.all([retry.addLocalCopy(), retry.addLocalCopy()]);
    assert.equal(a.ok, true);
    assert.equal(b.ok, true);
    const finalDoc = JSON.parse(idbText(idb));
    assert.equal(finalDoc.attempts.filter((x) => x.id === "att-local").length, 1, "double click does not duplicate");
    assert.equal(codeOf(finalDoc, "py0.pacing"), "print('local-to-add')");
    assert.equal(retry.saveStatus().state, "saved");
    await retry.close();
  });

  const readOnlyBacking = memory({ [LEGACY_KEY]: localText });
  const idbReadOnly = seededIdb(saved);
  await withGlobals({ indexedDB: idbReadOnly }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(readOnlyBacking), false));
    const result = await summary.todaySummary();
    assert.equal(result.readOnly, true);
    const status = summary.copyStatus();
    assert.equal(status.kind, "unresolved-readonly");
    assert.equal(status.canAdd, false);
    assert.equal(status.canKeep, false);
    assert.equal(status.canDownload, false);
    await assert.rejects(summary.addLocalCopy(), /read-only/i);
    await assert.rejects(summary.keepLocalCopyAside(), /read-only/i);
    await assert.rejects(summary.continueWithLocalCopy(), /read-only/i);
    assert.equal(readOnlyBacking.getItem(LEGACY_KEY), localText);
    assert.equal(readOnlyBacking.getItem(FALLBACK_KEY), null);
    assert.equal(idbText(idbReadOnly), JSON.stringify(saved));
  });
});

test("QA13-LIVE-006 QA13 profile after outage, with and without migration history, is shown, addable and blocks completion until resolved", async () => {
  const saved = docWith({ exercises: { "py0.ctr": exercise("print('saved-alpha')") } });
  const local = docWith({ exercises: { "py0.pacing": exercise("print('qa13-outage')") }, attempts: [attempt("att-qa13", "py0.pacing")] });
  const localText = JSON.stringify(local);
  for (const withHistory of [true, false]) {
    const idb = seededIdb(saved, {
      verified: true,
      verifiedAt: "2027-02-01T09:00:00.000Z",
      ...(withHistory ? { migratedFrom: { key: LEGACY_KEY, sha256: sha256Sync(JSON.stringify(saved)), at: "2027-02-01T09:00:00.000Z", chars: 1 } } : {}),
    });
    const backing = memory({ [LEGACY_KEY]: localText });
    await withGlobals({ indexedDB: idb }, async () => {
      const summary = createPythonSummary(summaryCtx(storageView(backing)));
      const before = await summary.todaySummary();
      assert.equal(before.completeness, "unresolved", `migration history=${withHistory}`);
      assert.equal(codeOf(before.data, "py0.pacing"), undefined, "no automatic merge of an unmarked format-2 copy");
      assert.deepEqual({ exercises: summary.copyStatus().counts.exercises, attempts: summary.copyStatus().counts.attempts }, { exercises: 1, attempts: 1 });
      assert.equal(idbText(idb), JSON.stringify(saved));
      await summary.addLocalCopy();
      assert.equal(codeOf(JSON.parse(idbText(idb)), "py0.pacing"), "print('qa13-outage')");
      assert.equal(backing.getItem(LEGACY_KEY), localText);
      assert.equal((await summary.todaySummary()).completeness, "complete");
      assert.equal(summary.saveStatus().state, "saved");
      await summary.close();
    });
  }
});

test("QA13-LIVE-006 offline: never-used IndexedDB can Continue with this copy; already-used stays read-only until later", async () => {
  const localDoc = docWith({ exercises: { "py0.pacing": exercise("print('offline-blocked')") } });
  const localText = JSON.stringify(localDoc);
  const conflictMarker = JSON.stringify({ version: 2, state: "conflict", textHash: sha256Sync(localText), expectedHash: sha256Sync(localText), foundHash: sha256Sync(localText), reason: "diverged", updatedAt: "2027-04-01T10:01:00.000Z" });
  const idb = fakeIndexedDB();
  idb.state.failOpen = true;
  const backing = memory({ [LEGACY_KEY]: localText, [FALLBACK_KEY]: conflictMarker });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const before = await summary.todaySummary();
    assert.equal(before.readOnly, true);
    const status = summary.copyStatus();
    assert.equal(status.kind, "offline-continue");
    assert.equal(status.canContinue, true);
    assert.equal(status.canDownload, true);
    assert.equal(summary.localCopyText(), localText);
    const result = await summary.continueWithLocalCopy();
    assert.equal(result.ok, true);
    assert.equal(result.needsReload, true);
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).state, "pending");
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).textHash, sha256Sync(localText));
    assert.equal(backing.getItem(LEGACY_KEY), localText);
    await summary.close();

    const reloaded = createPythonSummary(summaryCtx(storageView(backing)));
    const after = await reloaded.todaySummary();
    assert.equal(after.readOnly, false, "Continue makes the copy editable after reload");
    await reloaded.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('continued-save')") } })));
    assert.equal(codeOf(JSON.parse(backing.getItem(LEGACY_KEY)), "py0.ctr"), "print('continued-save')");
    assert.equal(backing.getItem(LEGACY_KEY) !== localText, true);
  });

  const usedIdb = fakeIndexedDB();
  usedIdb.state.failOpen = true;
  const usedBacking = memory({ [LEGACY_KEY]: localText, [FALLBACK_KEY]: conflictMarker, [PRIMARY_KEY]: JSON.stringify({ version: 1, at: "2027-04-01T10:00:00.000Z" }) });
  await withGlobals({ indexedDB: usedIdb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(usedBacking)));
    const before = await summary.todaySummary();
    assert.equal(before.readOnly, true);
    const status = summary.copyStatus();
    assert.equal(status.kind, "offline-blocked");
    assert.equal(status.canContinue, false);
    assert.equal(status.canAdd, false);
    assert.equal(status.canKeep, false);
    assert.match(status.message, /try again later/i);
    await assert.rejects(summary.continueWithLocalCopy(), /already been used|read-only|try again/i);
    await assert.rejects(summary.addLocalCopy(), /IndexedDB|read-only/i);
    await assert.rejects(summary.keepLocalCopyAside(), /IndexedDB|read-only|unavailable/i);
    assert.equal(usedBacking.getItem(LEGACY_KEY), localText);
    assert.equal(usedBacking.getItem(FALLBACK_KEY), conflictMarker);
    await assert.rejects(summary.exportCompleteBackup(), /not confirmed complete|unavailable|complete/i);
  });
});

test("QA13-LIVE-006 exit: an unreadable legacy copy with no IndexedDB state offers Keep it aside and resolves after reload", async () => {
  const broken = "{broken legacy";
  const idb = fakeIndexedDB();
  const backing = memory({ [LEGACY_KEY]: broken });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const before = await summary.todaySummary();
    assert.equal(before.completeness, "unreadable");
    const status = summary.copyStatus();
    assert.equal(status.kind, "unresolved-unreadable");
    assert.equal(status.canAdd, false);
    assert.equal(status.canKeep, true);
    assert.equal(status.canDownload, true);
    const kept = await summary.keepLocalCopyAside();
    assert.equal(kept.ok, true);
    assert.equal(kept.needsReload, true);
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).state, "aside");
    assert.equal(backing.getItem(LEGACY_KEY), broken);
    await summary.close();

    const reloaded = createPythonSummary(summaryCtx(storageView(backing)));
    const after = await reloaded.todaySummary();
    assert.equal(after.completeness, "complete");
    assert.equal(reloaded.copyStatus().kind, "aside");
    assert.equal(reloaded.copyStatus().readable, false);
    assert.equal(reloaded.localCopyText(), broken);
    assert.equal(backing.getItem(LEGACY_KEY), broken);
    assert.equal(idbText(idb), null, "the unreadable local copy was never migrated or overwritten");
    const complete = await reloaded.exportCompleteBackup();
    assert.equal(complete.format, "skilltrail.python.backup");
  });
});

test("QA13-LIVE-006 migration history rule 5: a format-1 change from an old tab still merges automatically", async () => {
  const legacyDoc = { schema: "skilltrail.python", version: 1, exercises: { "py0.ctr": exercise("print('v1')") }, attempts: [], help: [] };
  const legacyText = JSON.stringify(legacyDoc);
  const saved = docWith({ exercises: { "py0.ctr": exercise("print('saved-after-migration')") } });
  const baseline = sha256Sync(legacyText);
  const idb = seededIdb(saved, {
    verified: true,
    verifiedAt: "2027-02-01T09:00:00.000Z",
    migratedFrom: { key: LEGACY_KEY, sha256: baseline, at: "2027-02-01T09:00:00.000Z", chars: legacyText.length },
  });
  const changed = { ...legacyDoc, exercises: { ...legacyDoc.exercises, "py0.pacing": exercise("print('old-tab-format-1')") } };
  const changedText = JSON.stringify(changed);
  const backing = memory({ [LEGACY_KEY]: changedText, [MARKER_KEY]: JSON.stringify({ to: "indexeddb", db: "skilltrail-python", at: "2027-02-01T09:00:00.000Z", sha256: baseline, legacyKeptAt: LEGACY_KEY }) });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const result = await summary.todaySummary();
    assert.equal(result.completeness, "complete");
    assert.equal(codeOf(result.data, "py0.pacing"), "print('old-tab-format-1')");
    assert.equal(summary.saveStatus().state, "saved");
    assert.equal(backing.getItem(LEGACY_KEY), changedText);
  });
});

test("QA13-LIVE-006 quota full: first fallback write refused at marker or document never creates a false confirmation", () => {
  const oldText = JSON.stringify(docWith({ exercises: { "py0.ctr": exercise("print('old')") } }));
  const newText = JSON.stringify(docWith({ exercises: { "py0.ctr": exercise("print('new')") } }));
  for (const failKey of [LEGACY_KEY, FALLBACK_KEY]) {
    const initialMarker = JSON.stringify({ version: 2, state: "reconciled", textHash: sha256Sync(oldText), reconciledAt: "2027-04-01T10:00:00.000Z" });
    const storage = memory({ [LEGACY_KEY]: oldText, [FALLBACK_KEY]: initialMarker });
    const baseSet = storage.setItem.bind(storage);
    storage.setItem = (key, value) => {
      if (key === failKey) throw Object.assign(Error("This browser has no room left to save your Python work."), { name: "QuotaExceededError" });
      return baseSet(key, value);
    };
    assert.throws(() => createFallbackStorage(storage).setItem(LEGACY_KEY, newText), /no room|quota|provenance/i);
    assert.equal(storage.getItem(LEGACY_KEY), oldText);
    assert.equal(storage.getItem(FALLBACK_KEY), initialMarker);
  }
});

test("an older copy whose text is gone does not block complete backups for ever", async () => {
  const idb = seededIdb(docWith({ exercises: { "py0.ctr": exercise("print('saved-native')") } }));
  const backing = memory({ [LEGACY_KEY]: JSON.stringify(docWith({ exercises: { "py0.pacing": exercise("print('gone')") } })) });
  await withGlobals({ indexedDB: idb }, async () => {
    const first = createPythonSummary(summaryCtx(storageView(backing)));
    await first.todaySummary();
    await first.close();
    backing.removeItem(LEGACY_KEY);

    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    assert.equal((await summary.todaySummary()).completeness, "unresolved");
    const status = summary.copyStatus();
    assert.equal(status.kind, "unresolved-missing");
    assert.doesNotMatch(status.message, /can still be exported/);
    assert.equal(status.canKeep, true);
    assert.equal(status.keepLabel, "Continue without it");
    const saved = idbText(idb);
    const result = await summary.keepLocalCopyAside();
    assert.match(result.message, /no longer on this device/);
    assert.equal(summary.copyStatus(), null);
    assert.equal(idbText(idb), saved, "saved work is untouched");
    assert.equal(codeOf((await summary.exportCompleteBackup()).data, "py0.ctr"), "print('saved-native')");
    await summary.close();

    const reloaded = createPythonSummary(summaryCtx(storageView(backing)));
    assert.equal((await reloaded.todaySummary()).completeness, "complete");
    assert.equal(reloaded.copyStatus(), null);
    await reloaded.close();

    // If a copy comes back, it is asked about again.
    backing.setItem(LEGACY_KEY, JSON.stringify(docWith({ exercises: { "py0.pacing": exercise("print('back')") } })));
    const again = createPythonSummary(summaryCtx(storageView(backing)));
    assert.equal((await again.todaySummary()).completeness, "unresolved");
    assert.equal(again.copyStatus().kind, "unresolved");
  });
});

test("during an outage, a Python copy that can be written is not called read-only", async () => {
  const text = JSON.stringify(docWith({ exercises: { "py0.pacing": exercise("print('outage')") } }));
  const idb = fakeIndexedDB();
  idb.state.failOpen = true;
  const backing = memory({ [LEGACY_KEY]: text, [FALLBACK_KEY]: markerPending(text), [PRIMARY_KEY]: JSON.stringify({ version: 1, at: "2027-04-01T10:00:00.000Z" }) });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    assert.equal((await summary.todaySummary()).readOnly, false);
    const status = summary.copyStatus();
    assert.equal(status.kind, "offline-saving");
    assert.doesNotMatch(status.title + status.message, /read-only/i);
    assert.equal(status.canDownload, true);
    await summary.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('written')") } })));
    assert.equal(codeOf(JSON.parse(backing.getItem(LEGACY_KEY)), "py0.ctr"), "print('written')");
  });
});
