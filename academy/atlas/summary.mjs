// Lightweight ATLAS read-only summary for Today/Learn before the ATLAS UI and
// its curricula are opened. Confirmed IndexedDB facts only, no writes.
import { isAtlasJsWorkspaceRequested } from "./activation.mjs";
import { loadAtlasJsRunnerConfig } from "./js-config.mjs";
import { ATLAS_JS_MODULE_CATALOG, ATLAS_FORMS_COURSE_CATALOG } from "./catalog.mjs";

const DRAFT_KEY = "skilltrail.atlas.draft";
const JS_DRAFT_KEY = "skilltrail.atlas.js.draft";
const JS_PENDING_ASSISTANCE_KEY = "skilltrail.atlas.js.pending-assistance";
const JS_PENDING_ASSISTANCE_FALLBACK_KEY = "skilltrail.atlas.js.pending-assistance.fallback";

const isRecord = (x) => Boolean(x) && typeof x === "object" && !Array.isArray(x);
const readSessionMap = (key) => {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    return isRecord(value) ? value : {};
  } catch {
    return {};
  }
};
const readSessionList = (key) => {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};
const formsHasData = (forms) => Boolean(
  isRecord(forms) && (
    Object.keys(forms.drafts ?? {}).length ||
    Object.values(forms.revisions ?? {}).some((list) => Array.isArray(list) && list.length) ||
    (Array.isArray(forms.attempts) && forms.attempts.length) ||
    (Array.isArray(forms.assistanceEvents) && forms.assistanceEvents.length)
  ),
);

async function readAtlasState() {
  if (!globalThis.indexedDB) throw Error("IndexedDB is not available");
  const db = await new Promise((ok, ko) => {
    const r = indexedDB.open("skilltrail-atlas", 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains("kv")) r.result.createObjectStore("kv");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
    r.onblocked = () => ko(Error("blocked by another tab"));
  });
  try {
    if (!db.objectStoreNames.contains("kv")) return null;
    const row = await new Promise((ok, ko) => {
      const q = db.transaction("kv", "readonly").objectStore("kv").get("state");
      q.onsuccess = () => ok(q.result);
      q.onerror = () => ko(q.error);
    });
    return typeof row?.text === "string" ? row.text : null;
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
    jsAssistanceCount: 0, checkedCount: 0, unsavedHtmlDrafts: [], unsavedJsDrafts: [], unsavedCount: 0,
    ...extra,
  };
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

export function createAtlasSummary() {
  let preparing = null;
  let cached = null;

  async function loadRaw() {
    try {
      const text = await readAtlasState();
      if (!text) return { doc: null };
      let doc;
      try {
        doc = JSON.parse(text);
      } catch {
        return { error: "ATLAS saved work could not be read; it was left untouched." };
      }
      if (!isRecord(doc) || doc.schema !== "skilltrail.atlas") return { error: "ATLAS saved work could not be read; it was left untouched." };
      if (Number.isInteger(doc.version) && doc.version > 2) return { error: "ATLAS saved work was written by a newer version of this page and was left untouched." };
      return { doc };
    } catch (e) {
      return { error: "ATLAS saved work could not be opened (" + (e?.message ?? e) + "); it was left untouched." };
    }
  }

  function prepare() {
    preparing ??= loadRaw();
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
    const raw = await prepare();
    if (raw.error) return emptySummary({ ready: false, state: "error", error: raw.error });
    const doc = raw.doc;
    if (!doc) {
      if (!cached) {
        const avail = await jsAvailability();
        const sessionHtml = readSessionMap(DRAFT_KEY);
        const sessionJs = readSessionMap(JS_DRAFT_KEY);
        const pendingAssistance = readSessionList(JS_PENDING_ASSISTANCE_KEY);
        const fallbackAssistance = (() => {
          try {
            const value = JSON.parse(localStorage.getItem(JS_PENDING_ASSISTANCE_FALLBACK_KEY) ?? "null");
            return Array.isArray(value) ? value : [];
          } catch {
            return [];
          }
        })();
        const unsavedHtmlDrafts = Object.entries(sessionHtml).map(([id, d]) => ({ id, at: typeof d?.at === "string" ? d.at : null }));
        const unsavedJsDrafts = Object.entries(sessionJs).map(([id, d]) => ({ id, at: typeof d?.at === "string" ? d.at : null }));
        const unsavedCount = unsavedHtmlDrafts.length + unsavedJsDrafts.length;
        cached = emptySummary({
          hasData: Boolean(unsavedCount || pendingAssistance.length || fallbackAssistance.length),
          jsRequested: Boolean(avail.requested), jsAvailable: Boolean(avail.ready),
          jsStatus: avail.status, jsReason: avail.reason,
          jsModules: jsModulesFrom({}, {}, null),
          unsavedHtmlDrafts, unsavedJsDrafts, unsavedCount,
        });
      }
      return cached;
    }
    if (doc.forms && formsHasData(doc.forms)) return { needsFull: true };
    if (cached) return cached;

    const js = isRecord(doc.javascript) ? doc.javascript : {};
    const m3 = isRecord(js.module3) ? js.module3 : {};
    const drafts = isRecord(doc.drafts) ? doc.drafts : {};
    const attempts = Array.isArray(doc.attempts) ? doc.attempts : [];
    const helpEvents = Array.isArray(doc.helpEvents) ? doc.helpEvents : [];
    const revisions = isRecord(doc.revisions) ? doc.revisions : {};
    const countRevisions = (map) => Object.values(map).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0);
    const jsDrafts = isRecord(js.drafts) ? js.drafts : {};
    const jsAttempts = Array.isArray(js.attempts) ? js.attempts : [];
    const jsAssistance = Array.isArray(js.assistanceEvents) ? js.assistanceEvents : [];
    const jsRevisions = isRecord(js.revisions) ? js.revisions : {};
    const m3Drafts = isRecord(m3.drafts) ? m3.drafts : {};
    const m3Attempts = Array.isArray(m3.attempts) ? m3.attempts : [];
    const m3Assistance = Array.isArray(m3.assistanceEvents) ? m3.assistanceEvents : [];
    const m3Revisions = isRecord(m3.revisions) ? m3.revisions : {};

    const sessionHtml = readSessionMap(DRAFT_KEY);
    const sessionJs = readSessionMap(JS_DRAFT_KEY);
    const pendingAssistance = readSessionList(JS_PENDING_ASSISTANCE_KEY);
    const fallbackAssistance = (() => {
      try {
        const value = JSON.parse(localStorage.getItem(JS_PENDING_ASSISTANCE_FALLBACK_KEY) ?? "null");
        return Array.isArray(value) ? value : [];
      } catch {
        return [];
      }
    })();
    const unsavedHtmlDrafts = Object.entries(sessionHtml)
      .filter(([id, d]) => !drafts[id] || drafts[id].html !== d.html || drafts[id].css !== d.css)
      .map(([id, d]) => ({ id, at: typeof d?.at === "string" ? d.at : null }));
    const unsavedJsDrafts = Object.entries(sessionJs)
      .filter(([id, d]) => !jsDrafts[id] || jsDrafts[id].code !== d.code)
      .map(([id, d]) => ({ id, at: typeof d?.at === "string" ? d.at : null }));
    const unsavedCount = unsavedHtmlDrafts.length + unsavedJsDrafts.length;
    const formsSummary = { attempts: formsHasData(doc.forms) ? (doc.forms.attempts?.length ?? 0) : 0, drafts: 0 };
    const jsHasData = Boolean(
      Object.keys(m3Drafts).length || m3Attempts.length || jsAssistance.length || Object.keys(jsDrafts).length ||
      jsAttempts.length || countRevisions(jsRevisions) || countRevisions(m3Revisions) || Object.keys(m3Assistance).length,
    );

    const avail = await jsAvailability();

    const jsModules = jsModulesFrom(js, m3, doc);

    cached = emptySummary({
      hasData: Boolean(
        Object.keys(drafts).length || attempts.length || helpEvents.length || countRevisions(revisions) ||
        jsHasData || formsSummary.attempts || formsSummary.drafts || unsavedCount ||
        pendingAssistance.length || fallbackAssistance.length,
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
      unsavedHtmlDrafts,
      unsavedJsDrafts,
      unsavedCount,
    });
    return cached;
  }

  return {
    prepare,
    todaySummary,
    reset: () => {
      preparing = null;
      cached = null;
    },
  };
}
