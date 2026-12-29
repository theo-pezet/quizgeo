// QA13 INDEPENDENT FINAL FIX 01 - LOT A/B:
// the lightweight ATLAS summary must never confirm invalid stored data or
// unconfirmed session work as saved.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  ATLAS_STATE_SCHEMA,
  ATLAS_STATE_VERSION,
  createAtlasState,
  createAtlasAttempt,
  createAtlasHelpEvent,
  getReferential,
  parseAtlasBackup,
} from "./contract.mjs";
import { openAtlasStore } from "./storage.mjs";
import { createAtlasSummary } from "./summary.mjs";
import { applyAtlasJsDraft, createAtlasJsData, createStoredAtlasJsAssistanceEvent } from "./js-storage.mjs";
import { createFormsData } from "./forms-storage.mjs";

const T0 = "2027-01-10T10:00:00.000Z";
const T1 = "2027-01-10T10:00:01.000Z";
const DB = "skilltrail-atlas";
const fixture = (name) => JSON.parse(readFileSync(new URL(`../tests/fixtures/atlas-forms/${name}`, import.meta.url), "utf8"));
const checksFor = (id, ok = true) => getReferential(id, 1).checks.map((check) => ({ id: check, ok }));
const clone = (value) => structuredClone(value);

function fakeIndexedDB({ seed = {}, failGet = null, delayMs = 0 } = {}) {
  const dbs = new Map();
  const later = (fn, ms = 0) => setTimeout(fn, ms);
  const makeError = (value) => {
    if (value instanceof Error) return value;
    if (value && typeof value === "object" && value.name) return Object.assign(Error(value.message ?? value.name), { name: value.name });
    return Object.assign(Error("Synthetic IndexedDB failure"), { name: "UnknownError" });
  };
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
    const tx = { oncomplete: null, onabort: null, onerror: null, done: false, error: null };
    const finish = () =>
      later(() => {
        if (tx.done) return;
        tx.done = true;
        if (tx.aborted) return tx.onabort?.();
        for (const [k, v] of pending) db.data.set(k, v);
        tx.oncomplete?.();
      });
    tx.objectStore = () => ({
      get: (key) =>
        request(() => {
          if (failGet?.(key)) {
            const error = makeError(failGet(key));
            tx.error = error;
            tx.aborted = true;
            throw error;
          }
          finish();
          return clone(pending.has(key) ? pending.get(key) : db.data.get(key));
        }),
      put: (value, key) => {
        if (mode !== "readwrite") throw Error("read-only transaction");
        pending.set(key, clone(value));
        finish();
        return request(() => key);
      },
    });
    return tx;
  }
  return {
    open(name) {
      const r = { onsuccess: null, onerror: null, onupgradeneeded: null, onblocked: null, result: undefined, error: null };
      later(() => {
        let db = dbs.get(name);
        if (!db) {
          const stores = new Set(["kv"]);
          const record = {
            name,
            data: new Map(seed[name] ?? []),
            objectStoreNames: { contains: (store) => stores.has(store) },
            createObjectStore(store) {
              stores.add(store);
            },
            close() {},
            transaction(store) {
              if (!stores.has(store)) throw Error("missing object store " + store);
              return transaction(record, "readonly");
            },
          };
          db = record;
          dbs.set(name, db);
          r.result = db;
          r.onupgradeneeded?.();
        }
        r.result ??= db;
        r.onsuccess?.();
      }, delayMs);
      return r;
    },
  };
}

function storageSeed({ state, text, meta, rev = 1, metaRev = rev, omitState = false } = {}) {
  const entries = [];
  if (!omitState) {
    const record = text !== undefined ? { text, rev } : { text: JSON.stringify(state), rev };
    entries.push(["state", record]);
  }
  if (meta !== undefined) entries.push(["meta", meta]);
  return { [DB]: entries };
}

const metaFor = (version = ATLAS_STATE_VERSION, rev = 1) => ({
  schema: ATLAS_STATE_SCHEMA,
  version,
  rev,
  createdAt: T0,
  updatedAt: T1,
});

function validHtmlState() {
  const state = createAtlasState();
  state.drafts["atlas.html-document"] = { html: "<h1>Saved draft</h1>", css: "h1 { color: red; }", updatedAt: T1 };
  state.revisions["atlas.html-document"] = [
    { id: "rev-1", at: T0, kind: "autosave", html: "<h1>Old draft</h1>", css: "" },
    { id: "rev-2", at: T1, kind: "check", html: "<h1>Saved draft</h1>", css: "h1 { color: red; }" },
  ];
  state.helpEvents.push(createAtlasHelpEvent({ id: "help-1", activityId: "atlas.html-document", version: 1, index: 1, at: T0 }));
  state.attempts.push(createAtlasAttempt({
    id: "attempt-1", activityId: "atlas.html-document", version: 1, passed: true,
    checks: checksFor("atlas.html-document"), helpEventIds: ["help-1"], at: T1,
  }));
  return state;
}

function validJsState() {
  const state = createAtlasState();
  state.javascript = createAtlasJsData();
  applyAtlasJsDraft(state.javascript, {
    activityId: "atlas.js-variables-types", code: "const productPrice = 12;", kind: "autosave", at: T1, id: "atlas-js-revision-1",
  });
  return state;
}

function validFormsState() {
  return parseAtlasBackup(clone(fixture("qa9-v1-native-backup.json"))).data;
}

function mockStorage(entries = {}) {
  const map = new Map(Object.entries(entries));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    map,
  };
}

async function exercise({ seed, session = {}, local = {}, delayMs = 0, failGet = null, writable = true }) {
  const idb = fakeIndexedDB({ seed, delayMs, failGet });
  const sStorage = mockStorage(session);
  const lStorage = mockStorage(local);
  const prev = {
    indexedDB: globalThis.indexedDB,
    sessionStorage: globalThis.sessionStorage,
    localStorage: globalThis.localStorage,
    location: globalThis.location,
  };
  globalThis.indexedDB = idb;
  globalThis.sessionStorage = sStorage;
  globalThis.localStorage = lStorage;
  globalThis.location = { href: "http://127.0.0.1/?atlas=1", search: "?atlas=1", protocol: "http:", hostname: "127.0.0.1" };
  try {
    const summary = createAtlasSummary({ writable: () => writable });
    const result = await summary.todaySummary();
    let engine;
    try {
      const store = await openAtlasStore({ indexedDB: idb, writable, now: () => T1 });
      engine = { ok: true, doc: store.confirmedView(), readOnly: store.readOnly(), storageInfo: store.storageInfo() };
      store.close?.();
    } catch (error) {
      engine = { ok: false, error: error?.message ?? String(error), name: error?.name };
    }
    return { summary: result, engine, session: sStorage.map, local: lStorage.map };
  } finally {
    for (const [key, value] of Object.entries(prev)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
}

function assertRefused(summary, engine) {
  assert.equal(engine.ok, false, "the real engine must refuse the invalid document");
  assert.notEqual(summary.state, "saved", "the lightweight reader must not claim saved");
  assert.ok(summary.error || summary.problem || summary.ready === false, "the lightweight reader must report an unconfirmed error");
  assert.equal(summary.hasData, null, "an invalid document is not presented as valid progress");
  assert.deepEqual(summary.htmlAttempts ?? [], [], "no unvalidated attempt is exposed");
}

function assertAccepted(summary, engine) {
  assert.equal(engine.ok, true, "the real engine accepts this witness document");
  assert.notEqual(summary.state, "error");
  assert.ok(!summary.error, summary.error);
  if (summary.needsFull) return; // accepted lightweight handoff to the full validating engine
  assert.equal(summary.state, "saved");
}

test("QA13-LOAD-001: lightweight ATLAS reader refuses every invalid stored case like openAtlasStore", async () => {
  const cases = [];
  {
    const state = validHtmlState();
    state.javascript.version = 999;
    cases.push(["future javascript section version", storageSeed({ state, meta: metaFor() })]);
  }
  {
    const state = validHtmlState();
    state.forms = { ...createFormsData(), version: 999 };
    cases.push(["future empty Forms section version", storageSeed({ state, meta: metaFor() })]);
  }
  {
    const state = validHtmlState();
    cases.push(["state.rev and meta.rev mismatch", storageSeed({ state, meta: metaFor(ATLAS_STATE_VERSION, 2), rev: 1, metaRev: 2 })]);
  }
  cases.push(["metadata points to a missing state document", storageSeed({ omitState: true, meta: metaFor(ATLAS_STATE_VERSION, 1), metaRev: 1 })]);
  cases.push(["state record text is not a string", storageSeed({ text: { not: "text" }, meta: metaFor(), rev: 1, metaRev: 1 })]);
  {
    const state = validHtmlState();
    state.attempts.push({
      id: "attempt-incomplete",
      activityId: "atlas.html-document",
      version: 1,
      at: T1,
      passed: true,
    });
    cases.push(["incomplete HTML/CSS attempt claiming passed:true", storageSeed({ state, meta: metaFor() })]);
  }
  for (const [label, seed] of cases) {
    const { summary, engine } = await exercise({ seed });
    assertRefused(summary, engine);
    assert.match(engine.error, /ATLAS|invalid|unreadable|metadata|newer|unsupported/i, label);
  }
});

test("QA13-LOAD-001: valid witnesses match the real engine (blank, valid, historical, forms, future unknown)", async () => {
  {
    const { summary, engine } = await exercise({ seed: {} });
    assertAccepted(summary, engine);
    assert.equal(summary.hasData, false);
    assert.equal(summary.unsavedCount, 0);
    assert.equal(engine.doc.version, ATLAS_STATE_VERSION);
  }
  {
    const state = validHtmlState();
    const { summary, engine } = await exercise({ seed: storageSeed({ state, meta: metaFor() }) });
    assertAccepted(summary, engine);
    assert.equal(summary.hasData, true);
    assert.equal(summary.htmlDrafts.length, 1);
    assert.equal(summary.htmlAttempts.length, 1);
    assert.equal(summary.htmlAttempts[0].passed, true);
    assert.equal(summary.checkedCount, engine.doc.attempts.length);
    assert.equal(summary.state, "saved");
  }
  {
    const v1 = {
      schema: ATLAS_STATE_SCHEMA,
      version: 1,
      attempts: [],
      helpEvents: [],
      drafts: { "atlas.html-document": { html: "<h1>Historic</h1>", css: "", updatedAt: T1 } },
      revisions: { "atlas.html-document": [{ id: "v1-rev", at: T1, kind: "autosave", html: "<h1>Historic</h1>", css: "" }] },
    };
    const { summary, engine } = await exercise({ seed: storageSeed({ state: v1, meta: metaFor(1) }) });
    assertAccepted(summary, engine);
    assert.equal(summary.hasData, true);
    assert.equal(summary.htmlDrafts.length, 1);
    assert.equal(engine.doc.version, ATLAS_STATE_VERSION);
  }
  {
    const state = validFormsState();
    const { summary, engine } = await exercise({ seed: storageSeed({ state, meta: metaFor() }) });
    assertAccepted(summary, engine);
    assert.equal(summary.needsFull, true, "authentic Forms data hand off to the full validating workspace");
  }
  {
    const state = validHtmlState();
    state.attempts.push({
      id: "attempt-future",
      activityId: "atlas.unknown-future",
      version: 999,
      evaluationRef: "atlas:atlas.unknown-future@999",
      passed: true,
      checks: [{ id: "future-check", ok: true }],
      helpEventIds: [],
      outcome: "independent",
      at: T1,
    });
    const { summary, engine } = await exercise({ seed: storageSeed({ state, meta: metaFor() }) });
    assertAccepted(summary, engine);
    assert.equal(summary.error ?? null, null);
    assert.ok(engine.doc.attempts.some((a) => a.activityId === "atlas.unknown-future"));
  }
});

test("QA13-LOAD-001: read failure and delayed read never confirm saved", async () => {
  {
    const seed = storageSeed({ state: validHtmlState(), meta: metaFor() });
    const { summary, engine } = await exercise({ seed, failGet: () => Object.assign(Error("read denied"), { name: "UnknownError" }) });
    assertRefused(summary, engine);
  }
  {
    const seed = storageSeed({ state: validHtmlState(), meta: metaFor() });
    const idb = fakeIndexedDB({ seed, delayMs: 30 });
    const prevIDB = globalThis.indexedDB;
    const prevSession = globalThis.sessionStorage;
    const prevLocal = globalThis.localStorage;
    const prevLocation = globalThis.location;
    globalThis.indexedDB = idb;
    globalThis.sessionStorage = mockStorage();
    globalThis.localStorage = mockStorage();
    globalThis.location = { href: "http://127.0.0.1/?atlas=1", search: "?atlas=1", protocol: "http:", hostname: "127.0.0.1" };
    try {
      const summary = createAtlasSummary();
      let done = false;
      const pending = summary.todaySummary().then((value) => {
        done = true;
        return value;
      });
      await new Promise((resolve) => setTimeout(resolve, 5));
      assert.equal(done, false, "the summary is still loading, not saved");
      const result = await pending;
      assert.equal(result.state, "saved");
    } finally {
      globalThis.indexedDB = prevIDB;
      globalThis.sessionStorage = prevSession;
      globalThis.localStorage = prevLocal;
      globalThis.location = prevLocation;
    }
  }
});

const HTML_DRAFT = { html: "<h1>Typed in this tab</h1>", css: "h1 { color: blue; }", at: T1, seq: 2 };
const JS_DRAFT = { code: "const x = 42;", at: T1, seq: 2 };
const FORMS_CODE = "document.querySelector('#answer').textContent = 'tab only';";

test("QA13-LOAD-001: read-only summary matches the real engine read-only state and keeps drafts unconfirmed", async () => {
  const state = validHtmlState();
  const { summary, engine, session } = await exercise({
    seed: storageSeed({ state, meta: metaFor() }),
    session: { "skilltrail.atlas.draft": JSON.stringify({ "atlas.html-document": HTML_DRAFT }) },
    writable: false,
  });
  assert.equal(engine.ok, true);
  assert.equal(engine.readOnly, true);
  assert.equal(summary.readOnly, true);
  assert.equal(summary.state, "readonly");
  assert.equal(summary.unsavedHtmlDrafts.length, 1);
  assert.ok(session.has("skilltrail.atlas.draft"));
});

test("QA13-LOAD-002: HTML/CSS, JS and Forms session drafts are detected, covered copies ignored, and session content kept", async () => {
  {
    const { summary, session } = await exercise({ seed: {}, session: { "skilltrail.atlas.draft": JSON.stringify({ "atlas.html-document": HTML_DRAFT }) } });
    assert.notEqual(summary.state, "saved");
    assert.equal(summary.hasData, true);
    assert.equal(summary.unsavedHtmlDrafts.length, 1);
    assert.ok(summary.unsavedCount >= 1);
    assert.ok(session.has("skilltrail.atlas.draft"), "session content is never silently deleted");
  }
  {
    const state = validHtmlState();
    const same = { html: state.drafts["atlas.html-document"].html, css: state.drafts["atlas.html-document"].css, at: T0, seq: 1 };
    const { summary } = await exercise({ seed: storageSeed({ state, meta: metaFor() }), session: { "skilltrail.atlas.draft": JSON.stringify({ "atlas.html-document": same }) } });
    assert.equal(summary.state, "saved");
    assert.equal(summary.unsavedHtmlDrafts.length, 0);
    const newer = { ...same, html: "<h1>Newer</h1>", seq: 3 };
    const second = await exercise({ seed: storageSeed({ state, meta: metaFor() }), session: { "skilltrail.atlas.draft": JSON.stringify({ "atlas.html-document": newer }) } });
    assert.notEqual(second.summary.state, "saved");
    assert.equal(second.summary.unsavedHtmlDrafts.length, 1);
  }
  {
    const state = validJsState();
    const same = { code: state.javascript.drafts["atlas.js-variables-types"].code, at: T0, seq: 1 };
    const { summary } = await exercise({ seed: storageSeed({ state, meta: metaFor() }), session: { "skilltrail.atlas.js.draft": JSON.stringify({ "atlas.js-variables-types": same }) } });
    assert.equal(summary.state, "saved");
    assert.equal(summary.unsavedJsDrafts.length, 0);
    const blank = await exercise({ seed: {}, session: { "skilltrail.atlas.js.draft": JSON.stringify({ "atlas.js-variables-types": JS_DRAFT }) } });
    assert.notEqual(blank.summary.state, "saved");
    assert.equal(blank.summary.unsavedJsDrafts.length, 1);
    assert.equal(blank.summary.hasData, true);
  }
  {
    const blank = await exercise({ seed: {}, session: { "skilltrail.atlas.forms.drafts": JSON.stringify({ "atlas.forms-reading": FORMS_CODE }) } });
    assert.notEqual(blank.summary.state, "saved");
    assert.equal(blank.summary.hasData, true);
    assert.equal(blank.summary.unsavedFormsDrafts.length, 1);
    assert.ok(blank.summary.unsavedCount >= 1);
    assert.ok(blank.session.has("skilltrail.atlas.forms.drafts"));
    const state = validHtmlState();
    state.forms = createFormsData();
    state.forms.drafts["atlas.forms-reading"] = { code: FORMS_CODE, updatedAt: T1 };
    const same = await exercise({ seed: storageSeed({ state, meta: metaFor() }), session: { "skilltrail.atlas.forms.drafts": JSON.stringify({ "atlas.forms-reading": FORMS_CODE }) } });
    assert.equal(same.summary.unsavedFormsDrafts.length, 0);
    const changed = await exercise({ seed: storageSeed({ state, meta: metaFor() }), session: { "skilltrail.atlas.forms.drafts": JSON.stringify({ "atlas.forms-reading": FORMS_CODE + " // newer" }) } });
    assert.notEqual(changed.summary.state, "saved");
    assert.equal(changed.summary.unsavedFormsDrafts.length, 1);
  }
});

test("QA13-LOAD-002: unconfirmed JS assistance is detected; confirmed copies are ignored", async () => {
  const event = createStoredAtlasJsAssistanceEvent({
    id: "atlas-js-assistance-1", itemId: "atlas.js-variables-types", kind: "hint-opened", hintIndex: 1, at: T1, sequence: 1,
  });
  for (const [key, storage, target] of [
    ["skilltrail.atlas.js.pending-assistance", "session", "session"],
    ["skilltrail.atlas.js.pending-assistance.fallback", "local", "local"],
  ]) {
    const result = await exercise({ seed: {}, [storage]: { [key]: JSON.stringify([event]) } });
    assert.notEqual(result.summary.state, "saved", key);
    assert.equal(result.summary.hasData, true, key);
    assert.equal(result.summary.unsavedJsAssistance.length, 1, key);
    assert.ok(result[target].has(key), "pending assistance is never silently deleted");
  }
  const state = validJsState();
  state.javascript.assistanceEvents.push(event);
  const covered = await exercise({
    seed: storageSeed({ state, meta: metaFor() }),
    session: { "skilltrail.atlas.js.pending-assistance": JSON.stringify([event]) },
  });
  assert.equal(covered.summary.unsavedJsAssistance.length, 0);
  assert.equal(covered.summary.state, "saved");
});
