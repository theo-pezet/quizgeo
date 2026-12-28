// Lightweight ATLAS read-only summary for Today/Learn before the ATLAS UI and
// its curricula are opened. Confirmed IndexedDB facts only, no writes.
import { isAtlasJsWorkspaceRequested } from "./activation.mjs";
import { loadAtlasJsRunnerConfig } from "./js-config.mjs";
import { ATLAS_WORK_ITEM_CATALOG, ATLAS_JS_MODULE_CATALOG, ATLAS_FORMS_COURSE_CATALOG } from "./catalog.mjs";
import { ATLAS_STATE_VERSION } from "./version.mjs";
import {
  ATLAS_DB_NAME,
  ATLAS_DB_VERSION,
  ATLAS_STORE_NAME,
  ATLAS_STATE_KEY,
  ATLAS_META_KEY,
  validateAtlasStoredEnvelope,
} from "./storage-envelope.mjs";
import { importLazy } from "../lazy-import.mjs";

const DRAFT_KEY = "skilltrail.atlas.draft";
const JS_DRAFT_KEY = "skilltrail.atlas.js.draft";
const JS_PENDING_ASSISTANCE_KEY = "skilltrail.atlas.js.pending-assistance";
const JS_PENDING_ASSISTANCE_FALLBACK_KEY = "skilltrail.atlas.js.pending-assistance.fallback";
const FORMS_DRAFT_KEY = "skilltrail.atlas.forms.drafts";
// Same code bound as FORMS_LIMITS.codeChars in forms-protocol.mjs (shared value
// to avoid pulling the full forms protocol into the shell summary).
const FORMS_CODE_CHARS = 12000;

const isRecord = (x) => Boolean(x) && typeof x === "object" && !Array.isArray(x);
const ATLAS_WORK_IDS = new Set(ATLAS_WORK_ITEM_CATALOG.map((item) => item.id));
const JS_CATALOG_ITEMS = (() => {
  const map = new Map();
  for (const module of ATLAS_JS_MODULE_CATALOG) {
    const container = module.id === "module2" ? "module2" : "module3";
    for (const item of module.items ?? []) map.set(item.id, { ...item, container });
  }
  return map;
})();
const FORMS_CATALOG_IDS = new Set(ATLAS_FORMS_COURSE_CATALOG.flatMap((course) => course.items.map((item) => item.id)));

function readSessionMap(key) {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    return isRecord(value) ? value : {};
  } catch {
    return {};
  }
}
function readSessionList(key) {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
function readFallbackList() {
  try {
    const value = JSON.parse(localStorage.getItem(JS_PENDING_ASSISTANCE_FALLBACK_KEY) ?? "null");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
const formsHasData = (forms) => Boolean(
  isRecord(forms) && (
    Object.keys(forms.drafts ?? {}).length ||
    Object.values(forms.revisions ?? {}).some((list) => Array.isArray(list) && list.length) ||
    (Array.isArray(forms.attempts) && forms.attempts.length) ||
    (Array.isArray(forms.assistanceEvents) && forms.assistanceEvents.length)
  ),
);

async function readAtlasRecords() {
  if (!globalThis.indexedDB) throw Error("IndexedDB is not available");
  const db = await new Promise((ok, ko) => {
    const r = indexedDB.open(ATLAS_DB_NAME, ATLAS_DB_VERSION);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(ATLAS_STORE_NAME)) r.result.createObjectStore(ATLAS_STORE_NAME);
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
    r.onblocked = () => ko(Error("ATLAS storage is blocked by another tab that still has it open. Close the other Academy tabs and reload this page."));
  });
  try {
    if (!db.objectStoreNames.contains(ATLAS_STORE_NAME)) return { stateRec: null, meta: null };
    const read = (key) =>
      new Promise((ok, ko) => {
        const q = db.transaction(ATLAS_STORE_NAME, "readonly").objectStore(ATLAS_STORE_NAME).get(key);
        q.onsuccess = () => ok(q.result ?? null);
        q.onerror = () => ko(q.error);
      });
    const stateRec = await read(ATLAS_STATE_KEY);
    const meta = await read(ATLAS_META_KEY);
    return { stateRec, meta };
  } finally {
    db.close();
  }
}

function emptySummary(extra = {}) {
  return {
    ready: true, state: "saved", readOnly: false, error: null, problem: null, hasData: false,
    htmlDrafts: [], htmlAttempts: [], jsRequested: false, jsAvailable: false, jsStatus: "disabled",
    jsReason: "The experimental JavaScript workspace was not requested. Add ?atlas-js=1 to the local ?atlas=1 development URL.",
    jsHasData: false, jsDrafts: [], jsAttempts: [], jsModules: [], jsLastActivityId: null,
    jsAssistanceCount: 0, checkedCount: 0, unsavedHtmlDrafts: [], unsavedJsDrafts: [],
    unsavedFormsDrafts: [], unsavedJsAssistance: [], unsavedCount: 0,
    ...extra,
  };
}

function errorSummary(error) {
  return emptySummary({
    ready: false,
    state: "storage-error",
    error: "ATLAS saved work could not be read; it was left untouched. " + (error?.message ?? String(error)),
    hasData: null,
  });
}

function formsModulesFrom(doc) {
  const forms = isRecord(doc?.forms) ? doc.forms : {};
  const drafts = isRecord(forms.drafts) ? forms.drafts : {};
  const attempts = Array.isArray(forms.attempts) ? forms.attempts : [];
  return ATLAS_FORMS_COURSE_CATALOG.map((course) => ({
    number: course.module,
    title: course.title,
    items: course.items.map((item) => {
      const last = attempts.filter((a) => a?.activityId === item.id).at(-1);
      return {
        id: item.id, title: item.title,
        draftAt: drafts[item.id]?.updatedAt ?? null,
        attemptAt: last?.at ?? null,
        lastPassed: false,
        passed: false,
        action: "atlas-forms-open-" + item.id,
      };
    }),
  }));
}
function jsModulesFrom(js, m3, doc) {
  const jsModules = ATLAS_JS_MODULE_CATALOG.map((module) => {
    const container = module.number === 2 ? js : m3;
    const containerAttempts = Array.isArray(container.attempts) ? container.attempts : [];
    const containerDrafts = isRecord(container.drafts) ? container.drafts : {};
    return {
      number: module.number,
      title: module.title,
      items: module.items.map((item) => {
        const last = containerAttempts.filter((a) => a?.activityId === item.id).at(-1);
        const passed = containerAttempts.some((a) => a?.activityId === item.id && a.evaluationRef === item.evaluationRef && a.status === "passed");
        return {
          id: item.id, title: item.title,
          draftAt: containerDrafts[item.id]?.updatedAt ?? null,
          attemptAt: last?.at ?? null,
          lastPassed: last?.status === "passed",
          passed,
          action: item.action,
        };
      }),
    };
  });
  return [...jsModules, ...formsModulesFrom(doc)];
}

function confirmedSessionView(doc) {
  const js = isRecord(doc?.javascript) ? doc.javascript : null;
  const m3 = isRecord(js?.module3) ? js.module3 : null;
  const forms = isRecord(doc?.forms) ? doc.forms : null;
  const confirmedAssistanceIds = new Set();
  for (const event of [...(js?.assistanceEvents ?? []), ...(m3?.assistanceEvents ?? [])]) {
    if (typeof event?.id === "string") confirmedAssistanceIds.add(event.id);
  }
  return { js, m3, forms, confirmedAssistanceIds };
}

function unsavedFromSession(doc) {
  const { js, m3, forms, confirmedAssistanceIds } = confirmedSessionView(doc);
  const drafts = isRecord(doc?.drafts) ? doc.drafts : {};
  const sessionHtml = readSessionMap(DRAFT_KEY);
  const unsavedHtmlDrafts = Object.entries(sessionHtml)
    .filter(([id, d]) => ATLAS_WORK_IDS.has(id) && isRecord(d) && typeof d.html === "string" && typeof d.css === "string" &&
      (!drafts[id] || drafts[id].html !== d.html || drafts[id].css !== d.css))
    .map(([id, d]) => ({ id, at: typeof d.at === "string" ? d.at : null }));

  const sessionJs = readSessionMap(JS_DRAFT_KEY);
  const unsavedJsDrafts = Object.entries(sessionJs)
    .filter(([id, d]) => {
      const item = JS_CATALOG_ITEMS.get(id);
      if (!item || !isRecord(d) || typeof d.code !== "string") return false;
      const container = item.container === "module2" ? js : m3;
      const saved = isRecord(container?.drafts) ? container.drafts[id] : null;
      return !saved || saved.code !== d.code;
    })
    .map(([id, d]) => ({ id, at: typeof d.at === "string" ? d.at : null }));

  const sessionForms = readSessionMap(FORMS_DRAFT_KEY);
  const unsavedFormsDrafts = Object.entries(sessionForms)
    .filter(([id, code]) => FORMS_CATALOG_IDS.has(id) && typeof code === "string" && code.length <= FORMS_CODE_CHARS &&
      forms?.drafts?.[id]?.code !== code)
    .map(([id]) => ({ id, at: null }));

  const pending = new Map();
  for (const event of [...readSessionList(JS_PENDING_ASSISTANCE_KEY), ...readFallbackList()]) {
    if (isRecord(event) && typeof event.id === "string" && event.id && !confirmedAssistanceIds.has(event.id)) {
      pending.set(event.id, { id: event.id, at: typeof event.at === "string" ? event.at : null });
    }
  }
  return { unsavedHtmlDrafts, unsavedJsDrafts, unsavedFormsDrafts, unsavedJsAssistance: [...pending.values()] };
}

export function createAtlasSummary(ctx = {}) {
  let preparing = null;
  const writable = typeof ctx.writable === "function" ? ctx.writable : () => true;

  async function loadDocument() {
    let records;
    try {
      records = await readAtlasRecords();
      validateAtlasStoredEnvelope(records);
    } catch (e) {
      return { error: e };
    }
    if (!records.stateRec) return { doc: null };
    let parsed;
    try {
      parsed = JSON.parse(records.stateRec.text);
    } catch (e) {
      return { error: Object.assign(Error("The saved ATLAS document is unreadable."), { cause: e }) };
    }
    try {
      if (!isRecord(parsed)) throw Error("ATLAS state: expected an object.");
      if (parsed.version > ATLAS_STATE_VERSION) {
        throw Object.assign(Error("ATLAS state: unsupported version " + parsed.version + " (written by a newer version; left untouched)"), { name: "AtlasNewerVersionError" });
      }
      if (records.meta && Number.isInteger(records.meta.version) && records.meta.version !== parsed.version) {
        throw Error("ATLAS storage metadata version does not match the saved document.");
      }
      const contract = await importLazy("./contract.mjs", 0, import.meta.url);
      const doc = contract.migrateAtlasStateDocument(structuredClone(parsed));
      contract.validateAtlasStateStructure(doc);
      return { doc };
    } catch (e) {
      return { error: e };
    }
  }

  function prepare() {
    preparing ??= loadDocument();
    return preparing;
  }

  async function jsAvailability() {
    const jsRequested = isAtlasJsWorkspaceRequested(globalThis.location);
    if (!jsRequested) {
      return {
        requested: false, ready: false, status: "disabled",
        reason: "The experimental JavaScript workspace was not requested. Add ?atlas-js=1 to the local ?atlas=1 development URL.",
      };
    }
    let config;
    try {
      config = await Promise.race([
        loadAtlasJsRunnerConfig(),
        new Promise((resolve) => setTimeout(() => resolve({ status: "unavailable", reason: "JavaScript Runner configuration is unavailable." }), 3000)),
      ]);
    } catch {
      config = { status: "unavailable", reason: "JavaScript Runner configuration is unavailable." };
    }
    return { requested: true, ready: config.status === "ready", status: config.status, reason: config.reason ?? "" };
  }

  async function todaySummary() {
    const loaded = await prepare();
    if (loaded.error) return errorSummary(loaded.error);
    const doc = loaded.doc;
    if (doc?.forms && formsHasData(doc.forms)) {
      const session = unsavedFromSession(doc);
      const unsavedCount =
        session.unsavedHtmlDrafts.length + session.unsavedJsDrafts.length +
        session.unsavedFormsDrafts.length + session.unsavedJsAssistance.length;
      return { needsFull: true, ready: false, state: "unconfirmed", ...session, unsavedCount };
    }

    const js = isRecord(doc?.javascript) ? doc.javascript : {};
    const m3 = isRecord(js.module3) ? js.module3 : {};
    const drafts = isRecord(doc?.drafts) ? doc.drafts : {};
    const attempts = Array.isArray(doc?.attempts) ? doc.attempts : [];
    const helpEvents = Array.isArray(doc?.helpEvents) ? doc.helpEvents : [];
    const revisions = isRecord(doc?.revisions) ? doc.revisions : {};
    const countRevisions = (map) => Object.values(map).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0);
    const jsDrafts = isRecord(js.drafts) ? js.drafts : {};
    const jsAttempts = Array.isArray(js.attempts) ? js.attempts : [];
    const jsAssistance = Array.isArray(js.assistanceEvents) ? js.assistanceEvents : [];
    const jsRevisions = isRecord(js.revisions) ? js.revisions : {};
    const m3Drafts = isRecord(m3.drafts) ? m3.drafts : {};
    const m3Attempts = Array.isArray(m3.attempts) ? m3.attempts : [];
    const m3Assistance = Array.isArray(m3.assistanceEvents) ? m3.assistanceEvents : [];
    const m3Revisions = isRecord(m3.revisions) ? m3.revisions : {};
    const session = unsavedFromSession(doc);
    const unconfirmedCount =
      session.unsavedHtmlDrafts.length + session.unsavedJsDrafts.length +
      session.unsavedFormsDrafts.length + session.unsavedJsAssistance.length;

    const formsSummary = { attempts: isRecord(doc?.forms) && Array.isArray(doc.forms.attempts) ? doc.forms.attempts.length : 0, drafts: 0 };
    const jsHasData = Boolean(
      Object.keys(m3Drafts).length || m3Attempts.length || jsAssistance.length || Object.keys(jsDrafts).length ||
      jsAttempts.length || countRevisions(jsRevisions) || countRevisions(m3Revisions) || Object.keys(m3Assistance).length,
    );

    const avail = await jsAvailability();
    const jsModules = jsModulesFrom(js, m3, doc);
    const readOnly = !writable();
    const state = readOnly ? "readonly" : unconfirmedCount ? "notsaved" : "saved";

    return emptySummary({
      ready: true,
      state,
      readOnly,
      hasData: Boolean(
        Object.keys(drafts).length || attempts.length || helpEvents.length || countRevisions(revisions) ||
        jsHasData || formsSummary.attempts || formsSummary.drafts || unconfirmedCount,
      ),
      htmlDrafts: Object.entries(drafts).map(([id, draft]) => ({ id, updatedAt: typeof draft?.updatedAt === "string" ? draft.updatedAt : null })),
      htmlAttempts: attempts.map((attempt) => ({
        activityId: typeof attempt?.activityId === "string" ? attempt.activityId : null,
        at: typeof attempt?.at === "string" ? attempt.at : null,
        passed: Boolean(attempt?.passed),
        outcome: typeof attempt?.outcome === "string" ? attempt.outcome : null,
      })),
      jsRequested: Boolean(avail.requested),
      jsAvailable: Boolean(avail.ready),
      jsStatus: avail.status,
      jsReason: avail.reason,
      jsHasData,
      jsDrafts: Object.entries(jsDrafts).map(([id, draft]) => ({ id, updatedAt: typeof draft?.updatedAt === "string" ? draft.updatedAt : null })),
      jsAttempts: jsAttempts.map((attempt) => ({
        activityId: typeof attempt?.activityId === "string" ? attempt.activityId : null,
        at: typeof attempt?.at === "string" ? attempt.at : null,
        outcome: typeof attempt?.outcome === "string" ? attempt.outcome : null,
      })),
      jsModules,
      jsLastActivityId: typeof js?.preferences?.lastActivityId === "string" ? js.preferences.lastActivityId : null,
      jsAssistanceCount: jsAssistance.length,
      checkedCount: attempts.length + jsAttempts.length + m3Attempts.length + formsSummary.attempts,
      ...session,
      unsavedCount: unconfirmedCount,
    });
  }

  return {
    prepare,
    todaySummary,
    reset: () => {
      preparing = null;
    },
  };
}
