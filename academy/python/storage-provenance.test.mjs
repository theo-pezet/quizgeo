// QA13-LIVE-005: provenance of fallback copies. Every confirmed fallback write
// is fingerprinted; independent modifications, missing proofs, old markers and
// changes during reconciliation are never merged automatically or treated as
// complete.
import test from "node:test";
import assert from "node:assert/strict";
import { createPythonSummary } from "./summary.mjs";
import { createPythonUI } from "./ui.mjs";
import { openPythonStore } from "./store.mjs";
import { createHash } from "node:crypto";
import * as idb from "./idb.mjs";
import { reconcileOnOpen } from "./reconcile.mjs";

const { createFallbackStorage, FALLBACK_KEY, LEGACY_KEY, MARKER_KEY, sha256 } = idb;
const FALLBACK_MARKER_VERSION = idb.FALLBACK_MARKER_VERSION ?? 2;
const sha256Sync = idb.sha256Sync ?? ((text) => createHash("sha256").update(String(text)).digest("hex"));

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

function idbText(idb) {
  return idb.dbs.get("skilltrail-python")?.data.get("state")?.text ?? null;
}

function exercise(code, id = null) {
  const rid = id ?? "rev-" + code.replace(/[^a-z0-9]/gi, "").slice(0, 20);
  return { head: rid, revisions: [{ id: rid, at: "2027-03-01T10:00:00.000Z", kind: "run", code }] };
}

function attempt(id, exerciseId = "py0.ctr") {
  return {
    id, exerciseId, version: 1, at: "2027-03-01T10:02:00.000Z", seed: 1, mode: "tests",
    passed: 1, total: 1, ok: true, passedTests: ["test_ctr_value"], failed: [], evaluationRef: `${exerciseId}@1`,
  };
}

function docWith({ exercises = {}, attempts = [], help = [], projects = {} } = {}) {
  return { schema: "skilltrail.python", version: 2, exercises, attempts, help, projects };
}

function backup(doc) {
  return JSON.stringify({ format: "skilltrail.python.backup", version: 2, notice: "Python practice data from this browser.", exportedAt: "2027-03-01T10:10:00.000Z", data: doc });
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

async function fallbackBeta(backing, idb) {
  const ui = createPythonUI(uiCtx(storageView(backing)));
  await ui.prepare();
  await ui.applyBackupText(backup(docWith({ exercises: { "py0.pacing": exercise("print('beta-new-edit')") }, attempts: [attempt("att-beta", "py0.pacing")] })));
  assert.equal(idb.state.failOpen, true);
}

async function session1Alpha(backing) {
  const ui = createPythonUI(uiCtx(storageView(backing)));
  await ui.prepare();
  await ui.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('alpha-previous-edit')") }, attempts: [attempt("att-alpha")] })));
}

function tamperLocal(backing) {
  const current = JSON.parse(backing.getItem(LEGACY_KEY));
  const modified = structuredClone(current);
  modified.exercises["py0.roas-action"] = exercise("print('independent-local-edit')");
  modified.attempts.push(attempt("att-independent", "py0.roas-action"));
  const text = JSON.stringify(modified);
  backing.setItem(LEGACY_KEY, text);
  return text;
}

test("QA13-LIVE-005 A: independent modification of a pending fallback copy is detected, not merged and blocks completion", async () => {
  const idb = fakeIndexedDB();
  const backing = memory();
  await withGlobals({ indexedDB: idb }, async () => {
    await session1Alpha(backing);
    idb.state.failOpen = true;
    await fallbackBeta(backing, idb);
    const pendingRaw = backing.getItem(LEGACY_KEY);
    const pendingMarker = JSON.parse(backing.getItem(FALLBACK_KEY));
    assert.equal(pendingMarker.state, "pending");
    const tamperedText = tamperLocal(backing);
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).textHash, pendingMarker.textHash, "independent edit leaves the marker unchanged");

    idb.state.failOpen = false;
    const stateBefore = idbText(idb);
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const result = await summary.todaySummary();
    assert.equal(codeOf(result.data, "py0.ctr"), "print('alpha-previous-edit')");
    assert.equal(codeOf(result.data, "py0.pacing"), undefined, "no part of the diverged local source is merged automatically");
    assert.equal(codeOf(result.data, "py0.roas-action"), undefined, "the unverified independent edit is not merged");
    assert.deepEqual(result.data.attempts.map((a) => a.id).sort(), ["att-alpha"]);
    assert.equal(codeOf(idbState(idb), "py0.roas-action"), undefined);
    assert.equal(idbText(idb), stateBefore, "IndexedDB is not modified by an uncertain copy");
    assert.equal(backing.getItem(LEGACY_KEY), tamperedText, "the modified local source is preserved exactly");
    assert.ok(result.error, "the divergence is reported");
    assert.equal(result.completeness, "unresolved");
    assert.equal(result.completeBackupPossible, false);
    assert.notEqual(summary.saveStatus().state, "saved");
    assert.equal(summary.saveStatus().completeBackupPossible, false);
    await assert.rejects(summary.exportCompleteBackup(), /not confirmed complete|unresolved|provenance|diverg|local/i);
    const marker = JSON.parse(backing.getItem(FALLBACK_KEY));
    assert.equal(marker.state, "conflict");
    assert.equal(marker.expectedHash, pendingMarker.textHash);
    assert.equal(marker.foundHash, sha256Sync(tamperedText));
    const native = await summary.exportNativeBackup();
    assert.equal(codeOf(native.data, "py0.roas-action"), undefined, "the native export of saved work excludes the unverified edit");
    assert.equal(codeOf(native.data, "py0.pacing"), undefined);
    assert.equal(pendingMarker.version, FALLBACK_MARKER_VERSION);
    assert.equal(pendingMarker.textHash, sha256Sync(pendingRaw));
    assert.equal(pendingMarker.textHash, await sha256(pendingRaw), "marker fingerprint matches the standard SHA-256");

    // A second restart stays stable and does not merge later.
    const again = createPythonSummary(summaryCtx(storageView(backing)));
    const reloaded = await again.todaySummary();
    assert.equal(codeOf(reloaded.data, "py0.roas-action"), undefined);
    assert.equal(idbText(idb), stateBefore);
    assert.equal(backing.getItem(LEGACY_KEY), tamperedText);
    assert.notEqual(again.saveStatus().state, "saved");
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).state, "conflict");
  });
});

test("QA13-LIVE-005 A-offline: a modified pending copy cannot be reused for writing while IndexedDB is still unavailable", async () => {
  const idb = fakeIndexedDB();
  const backing = memory();
  await withGlobals({ indexedDB: idb }, async () => {
    await session1Alpha(backing);
    idb.state.failOpen = true;
    await fallbackBeta(backing, idb);
    const pendingMarker = JSON.parse(backing.getItem(FALLBACK_KEY));
    const tamperedText = tamperLocal(backing);

    const offline = createPythonUI(uiCtx(storageView(backing)));
    await offline.prepare();
    const result = await offline.todaySummary();
    assert.equal(result.primaryAvailable, false);
    assert.equal(result.readOnly, true, "an unverified fallback copy is not writable");
    assert.ok(result.error);
    assert.notEqual(offline.saveStatus().state, "saved");
    assert.equal(offline.saveStatus().completeBackupPossible, false);
    await assert.rejects(offline.exportCompleteBackup(), /complete|not confirmed/i);
    await assert.rejects(offline.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('must not write')") } }))), /read-only/i);
    assert.equal(backing.getItem(LEGACY_KEY), tamperedText, "the modified local source is untouched");
    assert.deepEqual(JSON.parse(backing.getItem(FALLBACK_KEY)), pendingMarker, "no write was allowed to repend the marker");

    idb.state.failOpen = false;
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const recovered = await summary.todaySummary();
    assert.equal(codeOf(recovered.data, "py0.roas-action"), undefined);
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).state, "conflict");
    await assert.rejects(summary.exportCompleteBackup(), /not confirmed complete|unresolved|provenance|diverg|local/i);
  });
});

test("QA13-LIVE-005 B: a divergence after reconciliation stays unresolved through a new outage and write attempt", async () => {
  const idb = fakeIndexedDB();
  const backing = memory();
  await withGlobals({ indexedDB: idb }, async () => {
    await session1Alpha(backing);
    idb.state.failOpen = true;
    await fallbackBeta(backing, idb);
    idb.state.failOpen = false;
    const reconciled = createPythonSummary(summaryCtx(storageView(backing)));
    const good = await reconciled.todaySummary();
    assert.equal(good.completeness, "complete");
    assert.equal(reconciled.saveStatus().state, "saved");
    const localReconciled = backing.getItem(LEGACY_KEY);
    const goodMarker = JSON.parse(backing.getItem(FALLBACK_KEY));
    assert.equal(goodMarker.state, "reconciled");
    assert.equal(goodMarker.textHash, sha256Sync(localReconciled));
    const stateAfterGood = idbText(idb);

    // Independent local edit after reconciliation, marker untouched.
    const tamperedText = tamperLocal(backing);
    assert.notEqual(sha256Sync(tamperedText), goodMarker.textHash);
    const afterTamper = createPythonSummary(summaryCtx(storageView(backing)));
    const detected = await afterTamper.todaySummary();
    assert.equal(codeOf(detected.data, "py0.roas-action"), undefined);
    assert.equal(idbText(idb), stateAfterGood);
    assert.equal(backing.getItem(LEGACY_KEY), tamperedText);
    assert.equal(detected.completeness, "unresolved");
    assert.notEqual(afterTamper.saveStatus().state, "saved");
    await assert.rejects(afterTamper.exportCompleteBackup(), /not confirmed complete|unresolved|provenance|diverg|local/i);
    const conflictMarker = JSON.parse(backing.getItem(FALLBACK_KEY));
    assert.equal(conflictMarker.state, "conflict");
    assert.equal(conflictMarker.expectedHash, goodMarker.textHash);
    assert.equal(conflictMarker.foundHash, sha256Sync(tamperedText));

    // New outage: the already detected divergence is not turned back into writable pending work.
    idb.state.failOpen = true;
    const offlineUi = createPythonUI(uiCtx(storageView(backing)));
    await offlineUi.prepare();
    const offline = await offlineUi.todaySummary();
    assert.equal(offline.readOnly, true);
    assert.notEqual(offlineUi.saveStatus().state, "saved");
    await assert.rejects(offlineUi.exportCompleteBackup(), /complete|not confirmed/i);
    await assert.rejects(offlineUi.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('new outage write')") } }))), /read-only/i);
    assert.equal(backing.getItem(LEGACY_KEY), tamperedText);
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).state, "conflict", "the marker cannot go back to pending");

    // Restoring IndexedDB still does not merge the uncertain source or claim completion.
    idb.state.failOpen = false;
    const recovered = createPythonSummary(summaryCtx(storageView(backing)));
    const final = await recovered.todaySummary();
    assert.equal(codeOf(final.data, "py0.roas-action"), undefined);
    assert.equal(idbText(idb), stateAfterGood);
    assert.equal(backing.getItem(LEGACY_KEY), tamperedText);
    assert.equal(final.completeness, "unresolved");
    await assert.rejects(recovered.exportCompleteBackup(), /not confirmed complete|unresolved|provenance|diverg|local/i);
    const again = createPythonSummary(summaryCtx(storageView(backing)));
    const stable = await again.todaySummary();
    assert.equal(stable.completeness, "unresolved");
    assert.equal(idbText(idb), stateAfterGood);
  });
});

test("QA13-LIVE-005 compatibility: old pending markers without proof are never auto-merged, old reconciled markers with a matching proof stay recognized", async () => {
  const alpha = docWith({ exercises: { "py0.ctr": exercise("print('saved-alpha')") } });
  const beta = docWith({ exercises: { "py0.pacing": exercise("print('fallback-beta')") } });
  const betaText = JSON.stringify(beta);
  const idb = seededIdb(alpha);
  const backing = memory({
    [LEGACY_KEY]: betaText,
    [FALLBACK_KEY]: JSON.stringify({ version: 1, state: "pending", since: "2027-03-01T10:00:00.000Z", updatedAt: "2027-03-01T10:01:00.000Z", writes: 1 }),
  });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const result = await summary.todaySummary();
    assert.equal(codeOf(result.data, "py0.ctr"), "print('saved-alpha')");
    assert.equal(codeOf(result.data, "py0.pacing"), undefined, "an old pending marker without fingerprint is not proof");
    assert.equal(result.completeness, "unresolved");
    assert.notEqual(summary.saveStatus().state, "saved");
    await assert.rejects(summary.exportCompleteBackup(), /not confirmed complete|unresolved|fingerprint|provenance|local/i);
    assert.equal(backing.getItem(LEGACY_KEY), betaText);
    assert.equal(JSON.parse(backing.getItem(FALLBACK_KEY)).state, "pending", "the old marker is kept conservatively");

    // Offline, the old marker also gives no write permission.
    idb.state.failOpen = true;
    const offline = createPythonUI(uiCtx(storageView(backing)));
    await offline.prepare();
    const off = await offline.todaySummary();
    assert.equal(off.readOnly, true);
    assert.notEqual(offline.saveStatus().state, "saved");
    await assert.rejects(offline.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('cannot write')") } }))), /read-only/i);
    assert.equal(backing.getItem(LEGACY_KEY), betaText);
  });

  const compatible = memory({
    [LEGACY_KEY]: betaText,
    [FALLBACK_KEY]: JSON.stringify({ version: 1, state: "reconciled", textHash: sha256Sync(betaText), reconciledAt: "2027-03-01T10:05:00.000Z" }),
  });
  const idb2 = seededIdb(alpha);
  await withGlobals({ indexedDB: idb2 }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(compatible)));
    const result = await summary.todaySummary();
    assert.equal(codeOf(result.data, "py0.ctr"), "print('saved-alpha')");
    assert.equal(codeOf(result.data, "py0.pacing"), undefined);
    assert.equal(result.completeness, "complete", "a legacy reconciled marker with the matching fingerprint stays a known archive");
    assert.equal(summary.saveStatus().state, "saved");
  });

  const invalid = memory({
    [LEGACY_KEY]: betaText,
    [FALLBACK_KEY]: "{broken",
  });
  const idb3 = seededIdb(alpha);
  await withGlobals({ indexedDB: idb3 }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(invalid)));
    const result = await summary.todaySummary();
    assert.equal(codeOf(result.data, "py0.pacing"), undefined);
    assert.equal(result.completeness, "unresolved");
    await assert.rejects(summary.exportCompleteBackup(), /not confirmed complete|unresolved|fingerprint|provenance|local/i);
    assert.equal(invalid.getItem(LEGACY_KEY), betaText);
    assert.equal(invalid.getItem(FALLBACK_KEY), "{broken");
  });
});

test("QA13-LIVE-005 robustness: interrupted marker/document writes and quota failures never create a false provenance match", async () => {
  // QA13-LIVE-006: an interrupted write keeps the previous text's fingerprint
  // too, so the old document is accepted instead of becoming a false conflict.
  const old = docWith({ exercises: { "py0.pacing": exercise("print('old-local')") } });
  const newText = JSON.stringify(docWith({ exercises: { "py0.pacing": exercise("print('intended-new-local')") } }));
  const oldText = JSON.stringify(old);
  const alpha = docWith({ exercises: { "py0.ctr": exercise("print('saved-alpha')") } });
  const idb = seededIdb(alpha);
  const pendingMarker = (textHash, previousHash = undefined) => JSON.stringify({
    version: 2, state: "pending", since: "2027-03-01T10:00:00.000Z", updatedAt: "2027-03-01T10:01:00.000Z", writes: 1,
    textHash, ...(previousHash === undefined ? {} : { previousHash }),
  });
  const interrupted = memory({
    [LEGACY_KEY]: oldText,
    [FALLBACK_KEY]: pendingMarker(sha256Sync(newText), sha256Sync(oldText)),
  });
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(interrupted)));
    const result = await summary.todaySummary();
    assert.equal(codeOf(result.data, "py0.pacing"), "print('old-local')", "the previous document matches previousHash and is accepted");
    assert.equal(result.completeness, "complete");
    assert.equal(interrupted.getItem(LEGACY_KEY), oldText);
    const marker = JSON.parse(interrupted.getItem(FALLBACK_KEY));
    assert.equal(marker.state, "reconciled");
    assert.equal(marker.textHash, sha256Sync(oldText));
  });

  // Any third text matches neither accepted fingerprint: real divergence.
  const other = docWith({ exercises: { "py0.pacing": exercise("print('other-local-edit')") } });
  const otherText = JSON.stringify(other);
  const idbOther = seededIdb(alpha);
  const diverged = memory({ [LEGACY_KEY]: otherText, [FALLBACK_KEY]: pendingMarker(sha256Sync(newText), sha256Sync(oldText)) });
  await withGlobals({ indexedDB: idbOther }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(diverged)));
    const result = await summary.todaySummary();
    assert.equal(codeOf(result.data, "py0.pacing"), undefined, "a third text is not merged");
    assert.equal(result.completeness, "unresolved");
    assert.equal(diverged.getItem(LEGACY_KEY), otherText);
    const marker = JSON.parse(diverged.getItem(FALLBACK_KEY));
    assert.equal(marker.state, "conflict");
    assert.equal(marker.expectedHash, sha256Sync(newText));
    assert.equal(marker.foundHash, sha256Sync(otherText));
  });

  // Quota failure on the document write restores the previous marker.
  const backing = memory({ [LEGACY_KEY]: oldText });
  const previousMarker = JSON.stringify({ version: 2, state: "reconciled", textHash: sha256Sync(oldText), reconciledAt: "2027-03-01T10:03:00.000Z" });
  backing.setItem(FALLBACK_KEY, previousMarker);
  const quotaDoc = memory({ [LEGACY_KEY]: oldText, [FALLBACK_KEY]: previousMarker });
  const baseSet = quotaDoc.setItem.bind(quotaDoc);
  quotaDoc.setItem = (key, value) => {
    if (key === LEGACY_KEY) throw Object.assign(Error("Synthetic quota"), { name: "QuotaExceededError" });
    return baseSet(key, value);
  };
  const wrapped = createFallbackStorage(quotaDoc);
  assert.throws(() => wrapped.setItem(LEGACY_KEY, newText), /Synthetic quota|quota|room/i);
  assert.equal(quotaDoc.getItem(LEGACY_KEY), oldText);
  assert.equal(quotaDoc.getItem(FALLBACK_KEY), previousMarker, "the previous marker is restored after a failed document write");

  // Quota failure on the marker write leaves the document untouched.
  const quotaMarker = memory({ [LEGACY_KEY]: oldText, [FALLBACK_KEY]: previousMarker });
  const baseMarkerSet = quotaMarker.setItem.bind(quotaMarker);
  quotaMarker.setItem = (key, value) => {
    if (key === FALLBACK_KEY) throw Object.assign(Error("Synthetic quota"), { name: "QuotaExceededError" });
    return baseMarkerSet(key, value);
  };
  const wrappedMarker = createFallbackStorage(quotaMarker);
  assert.throws(() => wrappedMarker.setItem(LEGACY_KEY, newText), /provenance|quota|room|record/i);
  assert.equal(quotaMarker.getItem(LEGACY_KEY), oldText);
  assert.equal(quotaMarker.getItem(FALLBACK_KEY), previousMarker);

  // Defense in depth: a wrapper opened over a diverged or uncertain marker
  // refuses to overwrite the local source or repend the marker.
  const divergedCurrent = memory({
    [LEGACY_KEY]: oldText,
    [FALLBACK_KEY]: JSON.stringify({ version: 2, state: "pending", since: "2027-03-01T10:00:00.000Z", updatedAt: "2027-03-01T10:01:00.000Z", writes: 1, textHash: sha256Sync(newText) }),
  });
  assert.throws(() => createFallbackStorage(divergedCurrent).setItem(LEGACY_KEY, newText), /conflict|provenance/i);
  assert.equal(divergedCurrent.getItem(LEGACY_KEY), oldText);
  assert.equal(JSON.parse(divergedCurrent.getItem(FALLBACK_KEY)).state, "pending");
  const uncertainCurrent = memory({ [LEGACY_KEY]: oldText, [FALLBACK_KEY]: "{broken" });
  assert.throws(() => createFallbackStorage(uncertainCurrent).setItem(LEGACY_KEY, newText), /conflict|provenance/i);
  assert.equal(uncertainCurrent.getItem(LEGACY_KEY), oldText);
  assert.equal(uncertainCurrent.getItem(FALLBACK_KEY), "{broken");

  // A successful write records the exact new fingerprint before the document.
  const okStorage = memory({ [LEGACY_KEY]: oldText, [FALLBACK_KEY]: previousMarker });
  createFallbackStorage(okStorage).setItem(LEGACY_KEY, newText);
  const okMarker = JSON.parse(okStorage.getItem(FALLBACK_KEY));
  assert.equal(okMarker.version, FALLBACK_MARKER_VERSION);
  assert.equal(okMarker.state, "pending");
  assert.equal(okMarker.textHash, sha256Sync(newText));
  assert.equal(okMarker.previousHash, sha256Sync(oldText));
  assert.equal(okStorage.getItem(LEGACY_KEY), newText);
});

test("QA13-LIVE-005 robustness: a local change during reconciliation is detected and keeps both sources unresolved", async () => {
  const alpha = docWith({ exercises: { "py0.ctr": exercise("print('alpha')") } });
  const beta = docWith({ exercises: { "py0.pacing": exercise("print('beta')") } });
  const betaText = JSON.stringify(beta);
  const tampered = JSON.stringify(docWith({ exercises: { "py0.roas-action": exercise("print('changed-mid-reconcile')") } }));
  const local = memory({
    [LEGACY_KEY]: betaText,
    [FALLBACK_KEY]: JSON.stringify({ version: 2, state: "pending", since: "2027-03-01T10:00:00.000Z", updatedAt: "2027-03-01T10:01:00.000Z", writes: 1, textHash: sha256Sync(betaText) }),
  });
  const store = openPythonStore(memory(), { writable: true });
  store.replace(alpha);
  const result = await reconcileOnOpen({
    store,
    backing: {
      flush: async () => {
        local.setItem(LEGACY_KEY, tampered);
      },
      error: () => null,
    },
    report: { fallbackWork: true, fallbackText: betaText, fallbackExpectedHash: sha256Sync(betaText) },
    legacy: local,
    writable: true,
    now: () => "2027-03-01T11:00:00.000Z",
  });
  assert.equal(result.ok, false);
  assert.equal(result.unresolved, true);
  assert.match(result.notice, /changed|both|complete|unavailable/i);
  assert.equal(local.getItem(LEGACY_KEY), tampered, "the local source changed during reconciliation is kept");
  const marker = JSON.parse(local.getItem(FALLBACK_KEY));
  assert.equal(marker.state, "conflict");
  assert.equal(marker.reason, "changed-during-reconcile");
  assert.equal(marker.expectedHash, sha256Sync(betaText));
  assert.equal(marker.foundHash, sha256Sync(tampered));
  assert.equal(codeOf(store.data, "py0.pacing"), "print('beta')", "the verified snapshot that was merged stays saved");
  assert.equal(codeOf(store.data, "py0.roas-action"), undefined, "the newer local change was not merged");
});

test("QA13-LIVE-005 provenance: SHA-256 fingerprints stay available without crypto.subtle and match standard vectors", async () => {
  const vectors = [
    ["", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"],
    ["abc", "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"],
    ["print('héllo 😀')\n", null],
  ];
  assert.equal(typeof idb.sha256Sync, "function", "synchronous fingerprint implementation is exported");
  for (const [text, expected] of vectors) {
    if (expected) assert.equal(sha256Sync(text), expected);
    assert.equal(await sha256(text), sha256Sync(text));
  }
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  let overridden = false;
  try {
    Object.defineProperty(globalThis, "crypto", { value: undefined, configurable: true, writable: true });
    overridden = true;
  } catch {}
  try {
    if (overridden) assert.equal(await sha256("abc"), vectors[1][1], "sha256 falls back to the synchronous implementation");
    assert.equal(sha256Sync("abc"), vectors[1][1]);
  } finally {
    if (overridden && descriptor) Object.defineProperty(globalThis, "crypto", descriptor);
  }
});

test("QA13-LIVE-006 point 1: a valid unmarked format-2 copy stays editable while IndexedDB is unavailable if it has never been used", async () => {
  // QA13 f212475b working through an outage wrote a format-2 document without
  // a fallback marker. With no trace of IndexedDB use it must keep working; its
  // first write records a v2 pending marker with both fingerprints.
  const beta = docWith({ exercises: { "py0.pacing": exercise("print('unmarked-format-two')") } });
  const betaText = JSON.stringify(beta);
  const idb = fakeIndexedDB();
  idb.state.failOpen = true;
  const backing = memory({ [LEGACY_KEY]: betaText });
  await withGlobals({ indexedDB: idb }, async () => {
    const ui = createPythonUI(uiCtx(storageView(backing)));
    await ui.prepare();
    const result = await ui.todaySummary();
    assert.equal(result.primaryAvailable, false);
    assert.equal(result.readOnly, false, "a valid unmarked format-2 copy with no IndexedDB trace stays editable");
    assert.equal(codeOf(result.data, "py0.pacing"), "print('unmarked-format-two')");
    assert.equal(ui.saveStatus().completeBackupPossible, false);
    assert.notEqual(ui.saveStatus().state, "saved");
    await ui.applyBackupText(backup(docWith({ exercises: { "py0.ctr": exercise("print('new-offline-work')") } })));
    assert.equal(backing.getItem(FALLBACK_KEY), JSON.stringify({ version: 2, state: "pending", since: JSON.parse(backing.getItem(FALLBACK_KEY)).since, updatedAt: JSON.parse(backing.getItem(FALLBACK_KEY)).updatedAt, writes: 1, textHash: sha256Sync(backing.getItem(LEGACY_KEY)), previousHash: sha256Sync(betaText) }));
    assert.equal(codeOf(JSON.parse(backing.getItem(LEGACY_KEY)), "py0.ctr"), "print('new-offline-work')");
    assert.equal(codeOf(JSON.parse(backing.getItem(LEGACY_KEY)), "py0.pacing"), "print('unmarked-format-two')");
    assert.equal(ui.copyStatus().kind, "offline-continue");
  });
});

test("QA13-LIVE-005 missing markers: a changed unmarked format-2 copy is not merged into existing state; historical empty-storage migration is preserved", async () => {
  // Existing saved state with a migration baseline: a changed format-2 local
  // copy without a fallback marker is not treated as an older-tab merge.
  const migratedText = JSON.stringify(docWith({ exercises: { "py0.ctr": exercise("print('migrated-baseline')") } }));
  const saved = docWith({ exercises: { "py0.ctr": exercise("print('saved-native')") } });
  const idb = seededIdb(saved, {
    verified: true,
    verifiedAt: "2027-02-01T09:00:00.000Z",
    migratedFrom: { key: LEGACY_KEY, sha256: sha256Sync(migratedText), at: "2027-02-01T09:00:00.000Z", chars: migratedText.length },
  });
  const unmarkedText = JSON.stringify(docWith({ exercises: { "py0.roas-action": exercise("print('unmarked-format-two')") } }));
  const backing = memory({ [LEGACY_KEY]: unmarkedText });
  const stateBefore = JSON.stringify(saved);
  await withGlobals({ indexedDB: idb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(backing)));
    const result = await summary.todaySummary();
    assert.equal(codeOf(result.data, "py0.ctr"), "print('saved-native')");
    assert.equal(codeOf(result.data, "py0.roas-action"), undefined, "the unproven format-2 copy is not merged");
    assert.equal(idbText(idb), stateBefore);
    assert.equal(backing.getItem(LEGACY_KEY), unmarkedText);
    assert.equal(result.completeness, "unresolved");
    await assert.rejects(summary.exportCompleteBackup(), /not confirmed complete|unresolved|local/i);
    const marker = JSON.parse(backing.getItem(FALLBACK_KEY));
    assert.equal(marker.state, "conflict");
    assert.equal(marker.reason, "unmarked-modified-local-copy");
    assert.equal(marker.expectedHash, sha256Sync(migratedText));
    assert.equal(marker.foundHash, sha256Sync(unmarkedText));
  });

  // No IndexedDB state: historical local-storage migration is preserved
  // (QA13-LIVE-001): an unmarked profile is moved once and kept as an archive.
  const emptyIdb = fakeIndexedDB();
  const noStateBacking = memory({ [LEGACY_KEY]: unmarkedText });
  await withGlobals({ indexedDB: emptyIdb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(noStateBacking)));
    const result = await summary.todaySummary();
    assert.equal(idbText(emptyIdb), unmarkedText, "historical local-storage migration still happens when IndexedDB is empty");
    assert.equal(noStateBacking.getItem(LEGACY_KEY), unmarkedText, "the old key is kept unchanged");
    assert.equal(codeOf(result.data, "py0.roas-action"), "print('unmarked-format-two')");
    assert.equal(result.completeness, "complete");
    assert.notEqual(summary.saveStatus().state, "storage-error");
  });

  // A verified pending fallback marked copy with no IDB state is not complete
  // in a read-only tab (it waits for the writable tab to reconcile/migrate it).
  const pendingText = JSON.stringify(docWith({ exercises: { "py0.pacing": exercise("print('pending-readonly')") } }));
  const pendingIdb = fakeIndexedDB();
  const pendingBacking = memory({
    [LEGACY_KEY]: pendingText,
    [FALLBACK_KEY]: JSON.stringify({ version: FALLBACK_MARKER_VERSION, state: "pending", since: "2027-03-01T10:00:00.000Z", updatedAt: "2027-03-01T10:01:00.000Z", writes: 1, textHash: sha256Sync(pendingText) }),
  });
  await withGlobals({ indexedDB: pendingIdb }, async () => {
    const summary = createPythonSummary(summaryCtx(storageView(pendingBacking), false));
    const result = await summary.todaySummary();
    assert.equal(result.readOnly, true);
    assert.equal(result.completeness, "unresolved");
    assert.equal(result.completeBackupPossible, false);
    assert.ok(result.error);
    await assert.rejects(summary.exportCompleteBackup(), /not confirmed complete|unresolved|read-only/i);
    assert.equal(idbText(pendingIdb), null, "the read-only tab wrote nothing");
    assert.equal(pendingBacking.getItem(LEGACY_KEY), pendingText);
    assert.equal(JSON.parse(pendingBacking.getItem(FALLBACK_KEY)).state, "pending");
  });
});
