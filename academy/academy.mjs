import { TRADE_WORDS, findTradeWords } from "./trade-words.mjs";
import { CODE_WORDS } from "./code-words.mjs";
import { codeText } from "./code-text.mjs";
import { formulaLines } from "./sheet/formula-text.mjs";
import { coach } from "./coaching.mjs";
import {
  begin,
  help,
  helpOf,
  score,
  openStore,
  scenario,
  submit,
  nextCase,
  note as saveNote,
  recommendation,
  recommendations,
  compute,
  decimalNote,
  readAnswer,
} from "./progress.mjs";
import { metricSkill } from "./skills.mjs";
import { skillEvidence, attemptLabel, pendingLabel, POLICY } from "./evidence.mjs";
import { openGame, simOf } from "./games.mjs";
import { createLessonsUI } from "./lessons-ui.mjs";
import { answers, offerHtml, unsent } from "./unsent.mjs";
import { isAtlasHosted, isAtlasJsWorkspaceRequested, isAtlasPreviewEnabled } from "./atlas/activation.mjs";
import { itemOf, lessonById, LESSONS, lessonSkills, CHAPTERS } from "./content/index.mjs";
import { PY_MODULE_CATALOG as PY_MODULES_CATALOG, PY_EXERCISE_CATALOG, PY_PARTS_CATALOG, PY_AFTER_FIRST_LINES } from "./python/content/catalog.mjs";
import { pythonOverviewPreview } from "./python/overview.mjs";
import { findReference, pythonReference } from "./python/reference.mjs";
import { WEB_NOTE_TITLES } from "./atlas/web-note-titles.mjs";
import { ORDERS, PRODUCTS, SAME_QUESTIONS, TOOLS } from "./content/same-question.mjs";
import { ATLAS_MODULE_CATALOG, ATLAS_WORK_ITEM_CATALOG, ATLAS_SKILL_CATALOG, ATLAS_JS_MODULE_CATALOG, ATLAS_FORMS_COURSE_CATALOG } from "./atlas/catalog.mjs";
import { focusHeading, focusModule } from "./module-path.mjs";
import { installCodeKeys } from "./code-keys.mjs";
import { askToKeep, firstBackupDue, forgetsAfterAWeek, keepState, KEEP_TEXT, WEEK_TEXT } from "./keep-work.mjs";
import { openTabLock } from "./tab-lock.mjs";
import { searchAcademy, searchEntry, searchNormalize } from "./search.mjs";
import { dailyPick, nextAfter, nextFinanceStep, paceOffers, practisedLessons, solved, toRework, itemDone } from "./next-step.mjs";
import { exportBundle, MAX_IMPORT_BYTES, parseBackup, previewImport, applyImport, restoreSession } from "./backup.mjs";
import { calculate, round2, parseAnswer } from "./finance-engine.mjs";
import { installSignKeys } from "./answer-sign.mjs";
import { btn, esc, heading, labRowButton, labRows, longDate, longTime, navHtml, tabbarHtml } from "./ui-kit.mjs";
import { alreadyHere } from "./already-here.mjs";
import { DELIVERY_CASE, MONDAY_CASE, OPENDAY_CASE, ADVERT_CASE, SEARCH_CASE, journeySteps } from "./journey.mjs";
import { createLabRegistry, PLANNED_LABS } from "./labs.mjs";
import { createFinanceLabDefinition } from "./labs-finance.mjs";
import { createDeferredPythonLabDefinition, createDeferredAtlasLabDefinition } from "./labs-deferred.mjs";
import { loadVersion, showVersion } from "./version.mjs";
import { rescueAction } from "./rescue.mjs";
import { cardTables } from "./card-tables.mjs";
import { createPythonSummary } from "./python/summary.mjs";
import { createAtlasSummary } from "./atlas/summary.mjs";
import { readImportJournal, journalMatchesBackup, abandonImportJournal } from "./import-journal.mjs";
import { importLazy } from "./lazy-import.mjs";

// Browsers without these built-ins cannot run the shell's own code. Fail before
// any work starts so start-guard.js can explain it instead of showing a blank
// page now that some checks live in modules loaded later.
if (typeof Object.hasOwn !== "function" || typeof structuredClone !== "function") {
  throw Error("This browser is too old for the Academy.");
}

// Shell data filled from the catalogues first, then from the full laboratory
// modules loaded on demand with import(). The shell never imports these labs
// statically at start-up.
let PY_MODULES = PY_MODULES_CATALOG;
let pyExerciseById = PY_EXERCISE_CATALOG;
let PRACTICE_TEMPLATES = {};
let PROJECT_TEMPLATES = {};
let PROJECT_AFTER = {};
let PROJECT_GOALS = {};
let ATLAS_MODULES = ATLAS_MODULE_CATALOG;
let ATLAS_WORK_ITEMS = ATLAS_WORK_ITEM_CATALOG;
let ATLAS_SKILLS = ATLAS_SKILL_CATALOG;
let ATLAS_JS_MODULE2_WORK_ITEMS = [];
let ATLAS_JS_DOM_WORK_ITEMS = [];
let FORMS_COURSES = [];
let getFormsItem = (id) => ATLAS_FORMS_COURSE_CATALOG.flatMap((course) => course.items).find((item) => item.id === id) ?? null;
let isGitItem = () => false;
let isPageItem = () => false;
const moduleRank = (number) => ({ "0A": -0.5, "1B": 1.5, "1C": 1.6, "2B": 2.5 })[number] ?? number;
const inModuleOrder = (modules) => [...modules].sort((a, b) => moduleRank(a.number) - moduleRank(b.number));
const modulesToFollow = (modules) => {
  const all = inModuleOrder(modules);
  return all.filter((module, i) => !["0A", "1C"].includes(module.number) || module.items.some((item) => item.passed || item.draftAt || item.attemptAt) || !all.slice(i + 1).some((later) => moduleRank(later.number) >= Math.ceil(moduleRank(module.number)) && later.items.some((item) => item.passed)));
};
const atlasWorkItem = (id) => ATLAS_WORK_ITEMS.find((item) => item.id === id) ?? null;

// Global backup module is loaded only when Backup is opened or an action needs it.
let MAX_GLOBAL_BACKUP_BYTES = 20_000_000;
let VERSION_V1 = 1;
let VERSION_V2 = 2;
let buildGlobalBackup = null;
let pythonWithinLimit = null;
let parseGlobalBackup = null;
let previewGlobalImport = null;
let serializeGlobalBackup = null;
let readPreferences = null;
let readPreferenceRaw = null;
let applyPreferences = null;
let applyGlobalImport = null;
let mergeFinanceIntoState = null;
let sha256Text = null;
let globalBackup = null;
let globalBackupPromise = null;
let globalBackupError = "";

// Deferred laboratory loading state (module import() on open; visible retry).
let pythonRuntime = null;
let atlasRuntime = null;
let pythonRuntimePromise = null;
let atlasRuntimePromise = null;
const labLoadAttempts = { python: 0, atlas: 0 };
let pythonContentPromise = null;
let atlasSearchPromise = null;
let learnPythonPreload = "idle";
let navEpoch = 0;
let labRetryEpoch = 0;
let labRetryNotice = null;
let lastWorkLocation = null;
let WEB_REFERENCE_CATALOG = null;
let PY_REFERENCE_CATALOG = null;
let libraryAssetsPromise = null;
let libraryAssetError = "";
let libraryAssetAttempts = 0;
let searchContentAttempts = 0;
let globalBackupAttempts = 0;
const labLoadState = { python: { status: "idle", error: null }, atlas: { status: "idle", error: null } };
const labFailure = { python: null, atlas: null };
let activeErrorLab = null;
let passportLoadPromise = null;
// The visit (navEpoch) that already asked for the missing labs: the page is
// drawn again after a failure, and must not ask again by itself.
let passportAsked = null;
let learnAtlasAsked = null;

// Sentier V2 navigation (Lot 2). Visible buttons keep the historical action
// names where existing journeys/tests rely on them (lab, mission, skill, book,
// backup, home); the click handler also accepts the canonical new names
// (today, learn, missions, passport, library) as navigation aliases.
const NAV_MAIN = [
  { key: "today", label: "Today", action: "today", icon: "home", sub: "What to do now", group: "primary", groupLabel: "Workspace" },
  { key: "learn", label: "Learn", action: "lab", icon: "route", sub: "Labs and your path", group: "primary" },
  { key: "missions", label: "Missions", action: "mission", icon: "mission", sub: "Real business cases", group: "primary" },
  { key: "passport", label: "Passport", action: "skill", icon: "passport", sub: "What you can prove", group: "primary" },
];
const NAV_SECONDARY = [
  { key: "library", label: "Library", action: "book", icon: "book", sub: "Formulas, words, code", group: "secondary" },
  { key: "backup", label: "Backup", action: "backup", icon: "backup", sub: "Keep your work safe", group: "secondary" },
  { key: "settings", label: "Settings", action: "settings", icon: "settings", sub: "Preferences on this device", group: "secondary" },
];
const NAV_ALL = [...NAV_MAIN, ...NAV_SECONDARY];
const TABBAR = [
  { key: "today", label: "Today", action: "today", icon: "home" },
  { key: "learn", label: "Learn", action: "lab", icon: "route" },
  { key: "missions", label: "Missions", action: "mission", icon: "mission" },
  { key: "passport", label: "Passport", action: "skill", icon: "passport" },
  { key: "more", label: "More", action: "more", icon: "more" },
];
// Static glossary for Library > Academy words (no user data, no network).
const ACADEMY_WORDS = [
  ["Lab", "A workspace where you practise one field for real: spreadsheets and finance, Python, or web pages."],
  ["Your path", "The suggested order across labs towards your goal. Prerequisites are recommendations, not locks."],
  ["Mission", "A long, realistic professional case: you analyse, decide and justify, like at work."],
  ["Review", "A short check of something practised earlier, brought back later as a new case with no lesson shown first."],
  ["Passport", "The record of the skills you have shown, with your best evidence for each one and the policy that decides it."],
  ["Light", "5–10 minutes. Read a worked example; nothing is graded."],
  ["Training", "15–25 minutes. Exercises with hints and solutions available when you need them; help is recorded."],
  ["Deep work", "30–60 minutes. A professional case, on your own."],
  ["On your own", "You passed without using anything the exercise counts as help."],
  ["With help", "You used something the exercise counts as help: a hint, the worked solution, or in some labs the documentation. It is recorded as practice history, not as independent evidence."],
  ["Practice history", "Every checked attempt kept on this device. A success is not the same as a skill level in the Passport."],
  ["Evidence", "A checked success linked to a skill. The Passport level comes from the lab's rules and all the evidence for that skill."],
  ["Know · Do · Explain", "Know: remember it. Do: compute or build it. Explain: say what it means for a business (Finance uses recall, apply and interpret)."],
  ["Foundations", "The first module of a lab. No prerequisites."],
  ["Version", "Your work and revisions are kept on this device; history is bounded and older revisions are never rewritten."],
  ["Experimental lab", isAtlasHosted() ? "Still being built. It is available for private testing and may change." : "Still being built. It only works when Academy runs locally with the experimental flag on, and may change."],
  ["Check my answer", "Runs the checks and records an attempt according to the lab's policy. Run only tries code: your draft is saved, but a run is never evidence."],
  ["Saved on this device", "Academy has no account: your work lives in this browser. A backup file is a copy made at one moment; later changes are not in the file."],
];
const formulas = [
  [
    "Paid-media CAC",
    "Advertising spend ÷ ad-attributed new customers",
    "€12,000 ÷ 300 = €40",
    "Advertising-only acquisition cost; excludes other acquisition expenses.",
  ],
  [
    "Gross Profit",
    "Net revenue − cost of goods sold",
    "€50,000 − €20,000 = €30,000",
    "Profit before operating costs.",
  ],
  [
    "Gross Margin Rate",
    "Gross profit ÷ net revenue × 100",
    "€30,000 ÷ €50,000 × 100 = 60%",
    "Share of revenue remaining after COGS.",
  ],
  [
    "ROAS",
    "Ad-attributed revenue ÷ advertising spend",
    "€30,000 ÷ €10,000 = 3×",
    "Revenue ratio, not profit or causal incremental impact.",
  ],
  [
    "Gross Profit Less Ads",
    "Gross profit − advertising spend",
    "€30,000 − €10,000 = €20,000",
    "Not net profit; other costs are excluded.",
  ],
];
let page = "today",
  session = 0,
  mode = "learn",
  step = 0,
  learnTab = "finance",
  libraryTab = "formulas";
// Read-only Today/Learn data loaded asynchronously from the existing stores.
// `*Loaded` distinguishes "not read yet" from "read and empty".
let keepWork = ""; // answer of the browser, see keep-work.mjs
const todayData = { python: null, pythonLoaded: false, pythonError: null, atlas: null, atlasLoaded: false, atlasError: null };
let todayRefresh = null;
let todayRefreshSeq = 0;
const $ = (id) => document.getElementById(id);
// Additive device-local preferences and export metadata (never part of any
// backup format, never passed to labs as pedagogical data).
const DEVICE_KEYS = Object.freeze({
  themeMode: "skilltrail.academy.device.themeMode",
  motion: "skilltrail.academy.device.reduceMotion",
  codeSize: "skilltrail.academy.device.codeSize",
  codeWrap: "skilltrail.academy.device.codeWrap",
  lastExport: "skilltrail.academy.device.lastExport",
});
const LAST_EXPORT_SCHEMA = "skilltrail.academy.device-export-dates";
const LAST_EXPORT_VERSION = 1;
const EXPORT_SCOPE_LABELS = Object.freeze({
  globalV2: "Global version 2 complete backup (Finance, Python, ATLAS and preferences)",
  globalV1: "Global version 1 compatibility backup (Finance, Python and preferences; excludes ATLAS)",
  financeNative: "Finance & Analytics native backup",
  pythonNative: "Python workspace native backup",
  atlasNative: "ATLAS native backup",
});
function readDeviceValue(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeDeviceValue(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
function sanitizeCodeSize(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 12 && n <= 20 ? n : null;
}
function pythonLabLoading() {
  return !pythonRuntime && learnPythonPreload === "loading" ? "python" : null;
}
function labrows(all = false) {
  return labRows(registry.all(), all, pythonLabLoading());
}
const sessions = [
  ["Light", "5–10 min", "Explore a worked example. No test."],
  ["Training", "15–25 min", "Practice with help when you need it."],
  ["Deep work", "30–60 min", "Work through a professional case."],
];
const isoDate = (v) => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);
// Async Today/Learn refreshes must never swap the DOM between pointerdown and
// click, which can swallow a navigation click on a slow device.
let pointerHeld = false;
let clickAwaited = false; // pressed, and the click not delivered yet
let pointerReleaseTimer = null;
let deferredRefreshRender = null;
function flushDeferredRefreshRender() {
  if (pointerHeld || !deferredRefreshRender) return;
  const fn = deferredRefreshRender;
  deferredRefreshRender = null;
  fn();
}
function renderWhenPointerFree(fn) {
  if (!pointerHeld) return fn();
  const pending = deferredRefreshRender;
  deferredRefreshRender = pending ? () => { pending(); fn(); } : fn;
}
document.addEventListener("pointerdown", () => {
  pointerHeld = true;
  clickAwaited = true;
  if (pointerReleaseTimer) {
    clearTimeout(pointerReleaseTimer);
    pointerReleaseTimer = null;
  }
}, true);
const releasePointer = () => {
  if (!pointerHeld) return;
  if (pointerReleaseTimer) clearTimeout(pointerReleaseTimer);
  // Keep the current DOM through the click event and its microtasks: a
  // deferred laboratory that becomes ready now must not swap the element
  // under the pointer before the click is delivered.
  pointerReleaseTimer = setTimeout(() => {
    pointerReleaseTimer = null;
    pointerHeld = false;
    clickAwaited = false;
    flushDeferredRefreshRender();
  }, 0);
};
document.addEventListener("pointerup", releasePointer, true);
document.addEventListener("pointercancel", releasePointer, true);
document.addEventListener("click", (e) => {
  if (e.isTrusted) clickAwaited = false;
}, true);

// Load real data for Today/Learn from the existing stores (read only). Until a
// source has been read, its `*Loaded` flag is false: an unread store is never
// presented as "no data" or "first visit".
function refreshTodayData(force = false) {
  if (todayRefresh && !force) return todayRefresh;
  const seq = ++todayRefreshSeq;
  const before = JSON.stringify(todayData);
  if (!atlasUI) {
    todayData.atlas = null;
    todayData.atlasLoaded = true;
    todayData.atlasError = null;
  }
  todayRefresh = (async () => {
    const jobs = [
      Promise.resolve()
        .then(() => pythonUI.todaySummary())
        .then((summary) => {
          if (seq !== todayRefreshSeq) return;
          todayData.python = summary.data;
          todayData.pythonLoaded = true;
          todayData.pythonError = summary.error ?? null;
        })
        .catch((e) => {
          if (seq !== todayRefreshSeq) return;
          todayData.python = null;
          todayData.pythonLoaded = true;
          todayData.pythonError = e?.message ?? String(e);
        }),
    ];
    if (atlasUI) {
      jobs.push(
        Promise.resolve()
          .then(() => atlasUI.todaySummary())
          .then((summary) => {
            if (seq !== todayRefreshSeq) return;
            todayData.atlas = summary;
            todayData.atlasLoaded = true;
            todayData.atlasError = summary?.error ?? summary?.problem ?? null;
          })
          .catch((e) => {
            if (seq !== todayRefreshSeq) return;
            todayData.atlas = null;
            todayData.atlasLoaded = true;
            todayData.atlasError = e?.message ?? String(e);
          }),
      );
    }
    await Promise.allSettled(jobs);
    scheduleSaveIndicatorUpdate(); // a store may have opened behind a page that is not drawn again
    if (seq === todayRefreshSeq) {
      todayRefresh = null;
      const changed = JSON.stringify(todayData) !== before;
      if (changed && ["today", "learn", "missions", "passport"].includes(page)) {
        const apply = () => {
          if (!["today", "learn", "missions", "passport"].includes(page)) return;
          renderKeepingFocus();
        };
        renderWhenPointerFree(apply);
      }
    }
  })();
  return todayRefresh;
}

// Draws the page again without losing a keyboard user's place: the same
// element if it is still there, else the title of the page.
function renderKeepingFocus() {
  const active = document.activeElement;
  const activeId = active?.id;
  const action = active?.dataset?.action;
  const tag = active?.tagName;
  const text = ["H1", "H2", "H3", "H4"].includes(tag) ? active.textContent?.trim() : "";
  render();
  if (!active || active === document.body || (active.isConnected && document.activeElement === active)) return;
  const same =
    (activeId && document.getElementById(activeId)) ||
    (action && document.querySelector(`#main [data-action="${CSS.escape(action)}"]`)) ||
    (tag && text && [...document.querySelectorAll(`#main ${tag.toLowerCase()}`)].find((el) => el.textContent.trim() === text));
  if (same) {
    if (!same.matches("button,input") && !same.hasAttribute("tabindex")) same.tabIndex = -1;
    return same.focus();
  }
  const h = document.querySelector("#main h1");
  if (h) {
    h.tabIndex = -1;
    h.focus();
  }
}

function financeHasData() {
  const s = state || {};
  return Boolean(
    (s.attempts?.length ?? 0) ||
      Object.keys(s.pending ?? {}).length ||
      (s.notes?.length ?? 0) ||
      (s.games?.length ?? 0) ||
      (s.helpEvents?.length ?? 0) ||
      s.prefs?.last?.lessonId ||
      (store?.unreadable?.().length ?? 0),
  );
}
function pythonHasData() {
  let pending = null;
  try {
    pending = pythonUI.pendingSessionDraft?.() ?? null;
  } catch {}
  if (pending) return true;
  const d = todayData.python;
  if (!d) return false;
  return Boolean((d.attempts?.length ?? 0) || (d.help?.length ?? 0) || Object.keys(d.exercises ?? {}).length || Object.keys(d.projects ?? {}).length);
}
function atlasHasData() {
  return Boolean(todayData.atlas?.hasData);
}
function todayIssues() {
  const issues = [];
  const unreadable = store?.unreadable?.() ?? [];
  if (unreadable.length) {
    issues.push({
      key: "finance",
      kind: "error",
      section: "Finance & Analytics",
      text: "A saved Finance file could not be read. It is kept untouched and remains available in backups; only the readable data is shown.",
    });
  }
  if (!todayData.pythonLoaded) {
    issues.push({ key: "python", kind: "loading", section: "Python Workspace", text: "Saved Python work is still being checked." });
  } else if (todayData.pythonError) {
    issues.push({
      key: "python",
      kind: "error",
      section: "Python Workspace",
      text: `${todayData.pythonError} Existing Python data is left untouched; it was not treated as empty.`,
    });
  }
  if (atlasUI) {
    if (!todayData.atlasLoaded) {
      issues.push({ key: "atlas", kind: "loading", section: "ATLAS", text: "Saved ATLAS work is still being checked." });
    } else if (todayData.atlasError) {
      issues.push({
        key: "atlas",
        kind: "error",
        section: "ATLAS",
        text: `${todayData.atlasError} Existing ATLAS data is left untouched; it was not treated as empty.`,
      });
    }
  }
  return issues;
}
function todayUnconfirmed() {
  const items = [];
  let pending = null;
  try {
    pending = pythonUI.pendingSessionDraft?.() ?? null;
  } catch {}
  if (pending) {
    items.push({
      key: "python",
      section: "Python Workspace",
      text: pending.project
        ? `Project ${pending.project} has a draft kept in this tab only; it has not been saved to storage yet and is not confirmed saved.`
        : `Exercise ${pending.exercise} has code kept in this tab only; it has not been saved to storage yet and is not confirmed saved.`,
    });
  }
  const html = todayData.atlas?.unsavedHtmlDrafts ?? [];
  const js = todayData.atlas?.unsavedJsDrafts ?? [];
  const forms = todayData.atlas?.unsavedFormsDrafts ?? [];
  const assistance = todayData.atlas?.unsavedJsAssistance ?? [];
  if (html.length) {
    items.push({ key: "atlas", section: "ATLAS", text: `${html.length} HTML/CSS on-screen draft${html.length === 1 ? "" : "s"} not confirmed saved to storage yet; kept in this tab.` });
  }
  if (js.length) {
    items.push({ key: "atlas-js", section: "ATLAS JavaScript", text: `${js.length} JavaScript on-screen draft${js.length === 1 ? "" : "s"} not confirmed saved to storage yet; kept in this tab.` });
  }
  if (forms.length) {
    items.push({ key: "atlas-forms", section: "ATLAS Forms", text: `${forms.length} Forms on-screen draft${forms.length === 1 ? "" : "s"} not confirmed saved to storage yet; kept in this tab.` });
  }
  if (assistance.length) {
    items.push({ key: "atlas-js-assistance", section: "ATLAS JavaScript", text: `${assistance.length} unconfirmed JavaScript assistance event${assistance.length === 1 ? "" : "s"} kept in this tab; it is not confirmed saved yet.` });
  }
  return items;
}
function todayStateInfo() {
  const finance = financeHasData();
  const python = pythonHasData();
  const atlas = atlasUI ? atlasHasData() : false;
  const loaded = todayData.pythonLoaded && todayData.atlasLoaded;
  const unreadable = store?.unreadable?.() ?? [];
  const financeError = unreadable.length ? "A saved Finance file could not be read." : null;
  const errors = Boolean(financeError || todayData.pythonError || todayData.atlasError);
  const hasData = finance || python || atlas;
  const stateName = hasData ? "returning" : !loaded ? "loading" : errors ? "attention" : "first";
  return { state: stateName, loaded, hasData, errors, finance, python, atlas, financeError, pythonError: todayData.pythonError ?? null, atlasError: todayData.atlasError ?? null, unreadable, issues: todayIssues(), unconfirmed: todayUnconfirmed() };
}

// Resume priority (documented in SENTIER-V2.md):
//   rank 0 = open unfinished work: pending case/exercise/game, project, or a
//            current draft modified after its last saved check,
//   rank 1 = most recent checked attempt/note/game whose current text was not
//            edited after that check,
//   rank 2 = last opened Finance lesson (no stored timestamp).
// Inside a rank: most recent real timestamp first, then fixed lab order
// Finance, Python, ATLAS, then a stable key. Nothing is invented: entries
// come only from stored records, and an old attempt never validates a newer draft.
function financeCandidates() {
  const out = [];
  const s = state || {};
  for (const [slot, p] of Object.entries(s.pending ?? {})) {
    if (!p) continue;
    const at = isoDate(p.startedAt);
    if (slot === "train" || slot === "pro") {
      out.push({
        rank: 0,
        at,
        labOrder: 0,
        key: "pending:" + slot,
        lab: "Finance & Analytics",
        title: "Customer acquisition cost · " + (slot === "train" ? "Training" : "Deep work"),
        detail: "Open practice case in progress — not checked yet.",
        action: "mode-" + slot,
        cta: "Resume case →",
      });
    } else if (slot.startsWith("ex:")) {
      const [lessonId, itemId] = slot.slice(3).split("/");
      const l = lessonById[lessonId];
      if (!l) continue;
      const it = [...(l.exercises ?? []), ...(l.checks ?? [])].find((x) => x.id === itemId);
      out.push({
        rank: 0,
        at,
        labOrder: 0,
        key: "pending:" + slot,
        lab: "Finance & Analytics",
        title: l.title + (it?.title ? " · " + it.title : ""),
        detail: "Exercise opened — not checked yet.",
        action: `l-item-${lessonId}|${itemId}`,
        lessonAction: "l-lesson-" + lessonId,
        cta: "Resume exercise →",
      });
    } else if (slot.startsWith("rv:")) {
      const m = /^rv:([^/]+)\/([^@]+)@(.+)$/.exec(slot);
      const l = m ? lessonById[m[1]] : null;
      if (l) {
        out.push({
          rank: 0,
          at,
          labOrder: 0,
          key: "pending:" + slot,
          lab: "Finance & Analytics",
          title: "Review · " + l.title,
          detail: "Review in progress.",
          action: m ? `l-review-${m[1]}|${m[2]}|${m[3]}` : "review",
          cta: "Resume review →",
        });
      }
    }
  }
  const attempts = Array.isArray(s.attempts) ? s.attempts.filter((a) => a && isoDate(a.at)) : [];
  if (attempts.length) {
    const last = [...attempts].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
    if (last.lessonId && lessonById[last.lessonId]) {
      const next = solved(last) ? (nextFinanceStep(attempts, last, { chapters: CHAPTERS, lessonById }) ?? missionText(last.lessonId) ?? dueReviewsStep()) : null;
      // Reading a lesson opens its quick check without touching it. Something
      // solved since then leads to what follows, as if it were not open.
      if (next) for (const c of out) if (c.key.startsWith("pending:ex:") && c.action !== next.action && Date.parse(c.at) < Date.parse(last.at)) c.next = next;
      out.push({
        rank: 1,
        at: last.at,
        labOrder: 0,
        key: "attempt:" + last.id,
        lab: "Finance & Analytics",
        title: lessonById[last.lessonId].title,
        detail: `Last checked attempt · ${score(last)}/${last.skills?.length ?? 0} correct · ${attemptLabel(state, last)}`,
        action: "l-lesson-" + last.lessonId,
        cta: "Resume →",
        next,
      });
    } else if (last.mode) {
      const m = last.mode === "train" ? "train" : "pro";
      out.push({
        rank: 1,
        at: last.at,
        labOrder: 0,
        key: "attempt:" + last.id,
        lab: "Finance & Analytics",
        title: "Customer acquisition cost · " + (m === "train" ? "Training" : "Deep work"),
        detail: `Last checked attempt · ${score(last)}/${last.skills?.length ?? 0} correct · ${attemptLabel(state, last)}`,
        action: "mode-" + m,
        cta: "Resume →",
      });
    }
  }
  const notes = Array.isArray(s.notes) ? s.notes.filter((n) => n && (n.at === null || isoDate(n.at))) : [];
  if (notes.length) {
    const noteTime = (n) => (isoDate(n.at) ? Date.parse(n.at) : -Infinity);
    const lastNote = [...notes].sort((a, b) => noteTime(b) - noteTime(a))[0];
    const info = resolveFinanceNote(lastNote);
    out.push({
      rank: 1,
      at: lastNote.at,
      labOrder: 0,
      key: "note:" + lastNote.id,
      lab: "Finance & Analytics",
      title: info.title,
      detail: info.detail,
      action: info.action,
      cta: info.cta,
    });
  }
  const lessonId = s.prefs?.last?.lessonId;
  if (lessonId && lessonById[lessonId]) {
    out.push({
      rank: 2,
      at: null,
      labOrder: 0,
      key: "last:" + lessonId,
      lab: "Finance & Analytics",
      title: lessonById[lessonId].title,
      detail: "Last lesson opened on this device.",
      action: "l-lesson-" + lessonId,
      cta: "Resume →",
    });
  }
  // Run a quarter simulator games. An in-progress game or a played quarter
  // waiting for its debrief is open work; an unsupported historical model is
  // offered for read-only consultation only, never as a destructive resume.
  const allGames = Array.isArray(s.games) ? s.games : [];
  const seenGameMissions = new Set();
  for (const sample of allGames) {
    if (!sample || typeof sample !== "object" || typeof sample.mission !== "string") continue;
    const mission = lessonById[sample.mission];
    if (!mission || mission.game !== sample.mission || seenGameMissions.has(sample.mission)) continue;
    seenGameMissions.add(sample.mission);
    // Match exactly the game quarter(m) opens: the existing simulator policy
    // picks the last open game in storage order, else the last game.
    const missionGames = allGames.filter((x) => x && x.mission === sample.mission);
    const g = openGame(s, sample.mission) ?? missionGames.at(-1);
    if (!g || typeof g.id !== "string") continue;
    const sim = simOf(g);
    const months = Array.isArray(g.months) ? g.months : [];
    const lastMonthAt = isoDate(months.at(-1)?.at);
    const at = [lastMonthAt, isoDate(g.closedAt), isoDate(g.startedAt)].filter(Boolean).sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;
    const title = mission.title.replace(/^Mission: /, "");
    const action = `l-item-${mission.id}|quarter`;
    if (!sim) {
      out.push({
        rank: 1,
        at,
        labOrder: 0,
        key: "game:" + g.id,
        gameId: g.id,
        lab: "Finance & Analytics",
        title,
        detail: `Saved with simulator version ${g.model?.version ?? "unknown"} — this version cannot replay it; kept for consultation only.`,
        action,
        cta: "View saved quarter →",
      });
    } else if (!g.closedAt) {
      const debriefReady = months.length >= sim.MONTHS;
      out.push({
        rank: 0,
        at,
        labOrder: 0,
        key: "game:" + g.id,
        gameId: g.id,
        lab: "Finance & Analytics",
        title,
        detail: debriefReady ? "Quarter played — debrief still to do." : `Quarter in progress — month ${Math.min(months.length + 1, sim.MONTHS)} of ${sim.MONTHS}.`,
        action,
        cta: debriefReady ? "Resume debrief →" : "Resume quarter →",
      });
    } else {
      out.push({
        rank: 1,
        at,
        labOrder: 0,
        key: "game:" + g.id,
        gameId: g.id,
        lab: "Finance & Analytics",
        title,
        detail: "Quarter debriefed — review available.",
        action,
        cta: "Review quarter →",
      });
    }
  }
  return out;
}

// Resolve a saved note to its real activity: mission recommendations and
// self-assessments stay on their mission; old CAC notes stay on the CAC case.
function resolveFinanceNote(n) {
  const caseId = typeof n?.caseId === "string" ? n.caseId : "";
  const self = caseId.endsWith("#self-assessment");
  const base = self ? caseId.slice(0, -"#self-assessment".length) : caseId;
  const m = /^(.+)@1$/.exec(base);
  const mission = m ? lessonById[m[1]] : null;
  if (mission?.recommendation && typeof mission.id === "string" && mission.id.startsWith("mission.")) {
    return {
      title: mission.title.replace(/^Mission: /, ""),
      detail: self ? "Self-assessment saved on this device." : "Recommendation saved on this device.",
      action: `l-item-${mission.id}|recommend`,
      cta: "Resume →",
    };
  }
  if (caseId.startsWith("finance-v1-") || caseId.startsWith("finance-v2-")) {
    return { title: "Customer acquisition cost · Deep work", detail: "Recommendation saved on this device.", action: "mode-pro", cta: "Resume →" };
  }
  return { title: "Saved note", detail: "Note saved on this device; its original activity could not be identified.", action: "l-overview", cta: "Open Finance overview →" };
}

function pythonCandidates() {
  const out = [];
  const d = todayData.python;
  const attempts = Array.isArray(d?.attempts) ? d.attempts : [];
  const latestAttempt = (exId) => {
    let best = null;
    for (const a of attempts) if (a && a.exerciseId === exId && isoDate(a.at) && (!best || Date.parse(a.at) > Date.parse(best.at))) best = a;
    return best;
  };
  const passed = new Set(attempts.filter((a) => a?.ok).map((a) => a.exerciseId));
  const nextOf = (exId, att) => {
    const id = att?.ok ? nextAfter(PY_MODULES.flatMap((m) => m.exercises.map((e) => e.id)), passed, exId) : null;
    return id ? { title: pyExerciseById[id].title, action: "py-open-" + id } : att?.ok ? dueReviewsStep() : null;
  };
  const attemptDetail = (att) => `Last test run · ${att.passed}/${att.total} tests passed${att.ok ? " (all passed)" : ""}.`;
  const savedExercises = d?.exercises && typeof d.exercises === "object" ? d.exercises : {};
  if (d) {
    for (const [exId, entry] of Object.entries(savedExercises)) {
      const ex = pyExerciseById[exId];
      if (!ex) continue;
      const revs = Array.isArray(entry?.revisions) ? entry.revisions : [];
      const lastRev = revs.filter((r) => isoDate(r?.at)).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0] ?? null;
      const lastRevAt = isoDate(lastRev?.at);
      const att = latestAttempt(exId);
      const attAt = isoDate(att?.at);
      const editedSinceAttempt = Boolean(lastRevAt && attAt && Date.parse(lastRevAt) > Date.parse(attAt));
      const testedCurrent = Boolean(lastRevAt && attAt && Date.parse(lastRevAt) <= Date.parse(attAt));
      const at = [lastRevAt, attAt].filter(Boolean).sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;
      out.push({
        rank: testedCurrent ? 1 : 0,
        at,
        labOrder: 1,
        key: "py:" + exId,
        lab: "Python Workspace",
        title: ex.title,
        detail: testedCurrent
          ? attemptDetail(att)
          : editedSinceAttempt
            ? "Draft saved on this device — edited since the last test run, not tested yet."
            : "Draft saved on this device — not tested yet.",
        action: "py-open-" + exId,
        cta: "Resume exercise →",
        next: testedCurrent ? nextOf(exId, att) : null,
      });
    }
    const attByEx = new Map();
    for (const a of attempts) {
      if (!a || !a.exerciseId || savedExercises[a.exerciseId] || !isoDate(a.at)) continue;
      const ex = pyExerciseById[a.exerciseId];
      if (!ex) continue;
      const prev = attByEx.get(a.exerciseId);
      if (!prev || Date.parse(a.at) > Date.parse(prev.at)) attByEx.set(a.exerciseId, a);
    }
    for (const [exId, att] of attByEx) {
      const ex = pyExerciseById[exId];
      out.push({
        rank: 1,
        at: att.at,
        labOrder: 1,
        key: "py:" + exId,
        lab: "Python Workspace",
        title: ex.title,
        detail: attemptDetail(att),
        action: "py-open-" + exId,
        cta: "Resume exercise →",
        next: nextOf(exId, att),
      });
    }
    for (const [pid, project] of Object.entries(d.projects ?? {})) {
      const files = project?.files && typeof project.files === "object" ? Object.keys(project.files).length : 0;
      out.push({
        rank: 0,
        at: isoDate(project?.updatedAt),
        labOrder: 1,
        key: "pyp:" + pid,
        lab: "Python Workspace",
        title: "Project: " + pid,
        detail: `Multi-file project · ${files} file${files === 1 ? "" : "s"} saved on this device.`,
        action: "py-pjopen-" + pid,
        cta: "Resume project →",
      });
    }
  }
  const pending = pythonUI.pendingSessionDraft?.();
  if (pending?.project) {
    out.push({
      rank: 0,
      at: null,
      labOrder: 1,
      key: "pyp-draft:" + pending.project,
      lab: "Python Workspace",
      title: "Project: " + pending.project,
      detail: "Code typed in this tab has not been saved yet.",
      action: "py-pjopen-" + pending.project,
      cta: "Resume project →",
    });
  } else if (pending?.exercise) {
    const ex = pyExerciseById[pending.exercise];
    if (ex) {
      out.push({
        rank: 0,
        at: null,
        labOrder: 1,
        key: "py-draft:" + pending.exercise,
        lab: "Python Workspace",
        title: ex.title,
        detail: "Code typed in this tab has not been saved yet.",
        action: "py-open-" + pending.exercise,
        cta: "Resume exercise →",
      });
    }
  }
  return out;
}

// Without its engine, only the web modules that run no JavaScript are offered.
const readyJsModules = (s) => (s?.jsModules ?? []).filter((m) => s.jsAvailable === true || m.noEngine);
function atlasCandidates() {
  const out = [];
  const s = todayData.atlas;
  if (!s) return out;
  const ordered = [
    ...ATLAS_MODULES.map((m, number) => ({ number, items: ATLAS_WORK_ITEMS.filter((w) => w.moduleId === m.id).map((w) => ({ id: w.id, title: w.title, action: "atlas-open-" + w.id, passed: (s.htmlAttempts ?? []).some((a) => a?.passed && a.activityId === w.id) })) })),
    ...readyJsModules(s),
  ];
  const steps = modulesToFollow(ordered).flatMap((m) => m.items);
  const nextOf = (id, ok) => {
    const next = ok ? nextAfter(steps.map((x) => x.id), new Set(steps.filter((x) => x.passed).map((x) => x.id)), id) : null;
    return next ? steps.find((x) => x.id === next) : ok ? dueReviewsStep() : null;
  };
  const htmlLatest = new Map();
  for (const a of s.htmlAttempts ?? []) {
    if (!a?.activityId || !isoDate(a.at)) continue;
    const prev = htmlLatest.get(a.activityId);
    if (!prev || Date.parse(a.at) > Date.parse(prev.at)) htmlLatest.set(a.activityId, a);
  }
  for (const d of s.htmlDrafts ?? []) {
    if (!d?.id) continue;
    const item = atlasWorkItem(d.id);
    const att = htmlLatest.get(d.id);
    const draftAt = isoDate(d.updatedAt);
    const attAt = isoDate(att?.at);
    const testedCurrent = Boolean(attAt && draftAt && Date.parse(draftAt) <= Date.parse(attAt));
    const editedSinceCheck = Boolean(attAt && draftAt && Date.parse(draftAt) > Date.parse(attAt));
    const at = [draftAt, attAt].filter(Boolean).sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;
    out.push({
      rank: testedCurrent ? 1 : 0,
      at,
      labOrder: 2,
      key: "atlas:" + d.id,
      lab: "ATLAS · Web development",
      title: item?.title ?? d.id,
      detail: testedCurrent
        ? `Last check saved on this device · ${att.passed ? "passed" : "not yet complete"}.`
        : editedSinceCheck
          ? "Saved HTML/CSS draft on this device — edited since the last check, not checked yet."
          : "Saved HTML/CSS draft on this device — not checked yet.",
      action: "atlas-open-" + d.id,
      cta: "Resume activity →",
      next: nextOf(d.id, testedCurrent && att.passed),
    });
  }
  for (const [id, att] of htmlLatest) {
    if ((s.htmlDrafts ?? []).some((d) => d.id === id)) continue;
    const item = atlasWorkItem(id);
    if (!item) continue;
    out.push({
      rank: 1,
      at: isoDate(att.at),
      labOrder: 2,
      key: "atlas:" + id,
      lab: "ATLAS · Web development",
      title: item.title,
      detail: `Last check saved on this device · ${att.passed ? "passed" : "not yet complete"}.`,
      action: "atlas-open-" + id,
      cta: "Resume activity →",
      next: nextOf(id, att.passed),
    });
  }
  // JavaScript candidates exist only when the JavaScript modules are truly
  // available (requested gate AND ready Runner configuration). Preserved JS
  // records stay in storage/backups and are reported honestly by todayPage.
  for (const module of readyJsModules(s)) {
    for (const item of module.items) {
      const draftAt = isoDate(item.draftAt);
      const attemptAt = isoDate(item.attemptAt);
      if (!draftAt && !attemptAt) continue;
      const edited = Boolean(draftAt && (!attemptAt || Date.parse(draftAt) > Date.parse(attemptAt)));
      out.push({
        rank: edited ? 0 : 1,
        at: edited ? draftAt : attemptAt,
        labOrder: 2,
        key: "atlas-js:" + item.id,
        lab: `ATLAS · Module ${module.number}`,
        title: item.title,
        detail: edited
          ? `Saved Module ${module.number} JavaScript draft — ${attemptAt ? "edited since the last tests, not tested yet" : "not tested yet"}.`
          : `Last tests saved on this device · ${item.lastPassed ? "passed" : "not yet complete"}.`,
        action: item.action,
        cta: "Resume →",
        next: nextOf(item.id, !edited && item.lastPassed),
      });
    }
  }
  return out;
}

function resumeCandidate() {
  const all = [...financeCandidates(), ...pythonCandidates(), ...atlasCandidates()];
  if (!all.length) return null;
  return all.slice().sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    const ta = a.at ? Date.parse(a.at) : -Infinity;
    const tb = b.at ? Date.parse(b.at) : -Infinity;
    if (ta !== tb) return tb - ta;
    if (a.labOrder !== b.labOrder) return a.labOrder - b.labOrder;
    return String(a.key).localeCompare(String(b.key));
  })[0];
}

// Nothing new after this success: the text of a solved mission, else the
// reviews that are due.
function missionText(id) {
  const m = lessonsUI.missionSummaries().find((x) => x.id === id);
  return m?.solved && !m.written ? { title: lessonById[id].game ? "Write the review" : "Write the recommendation", action: `l-item-${id}|recommend` } : null;
}
const dueReviewsStep = () => (lessonsUI.dueReviewCount() ? { title: "Reviews", action: "review" } : null);
function todayResumeCard(c) {
  return `<section class="card hero" id="today-resume" data-game-id="${esc(c.gameId ?? "")}" aria-labelledby="today-resume-title">
    <div class="stack">
      <span class="eyebrow">Continue where you left off</span>
      <h1 id="today-resume-title">Continue: ${esc(c.title)}</h1>
      <p class="muted">${esc(c.lab)}</p>
      <p>${esc(c.detail)}</p>
      <div class="row">${c.next ? `<button class="btn next-step" type="button" data-action="${esc(c.next.action)}">Next: ${esc(c.next.title)} →</button>` : ""}<button class="btn primary" type="button" data-action="${esc(c.action)}">${esc(c.cta)}</button>${c.lessonAction ? `<button class="btn" type="button" data-action="${esc(c.lessonAction)}">Open the lesson</button>` : ""}<button class="btn" type="button" data-action="lab">Browse labs</button></div>
    </div>
  </section>`;
}
function todayStartCard(tag = "h1") {
  const t = tag === "h2" ? "h2" : "h1";
  const last = lessonsUI.resume();
  if (last) {
    return `<section class="card hero" id="today-start" aria-labelledby="today-start-title">
      <div class="stack"><span class="eyebrow">Continue where you left off</span><${t} id="today-start-title">Continue: ${esc(last.title)}</${t}>
      <p class="muted">Finance &amp; Analytics</p><p>Last lesson opened on this device.</p>
      <div class="row"><button class="btn primary" type="button" data-action="l-lesson-${esc(last.id)}">Resume →</button><button class="btn" type="button" data-action="l-overview">Open the programme</button></div></div>
    </section>`;
  }
  return `<section class="card hero" id="today-start" aria-labelledby="today-start-title">
    <div class="stack"><span class="eyebrow">Start here</span><${t} id="today-start-title">Start with the foundations</${t}>
    <p class="muted">Ratios, percentages, margins and break-even: short lessons you can read without calculating, then practise step by step.</p>
    <div class="row"><button class="btn primary" type="button" data-action="l-lesson-math.ratios">Start: Fractions and ratios →</button><button class="btn" type="button" data-action="l-overview">Open the programme</button></div></div>
  </section>${otherStartsHtml()}`;
}
// Not everyone comes for the ratios: the first step of each other subject.
function otherStartsHtml() {
  const rows = [
    ["Spreadsheets", "Write your first formulas on the numbers of a shop.", "l-lesson-fin.sheet-first"],
    ["Python", "Your first line of code. You need no experience.", "py-open-py0.first-print"],
    ["Databases", "Your first questions in SQL, one word at a time.", "py-open-py8.first-columns"],
    ...(atlasUI ? [["Web pages", "A title, a paragraph, a list: your first page.", isAtlasJsWorkspaceRequested(globalThis.location) ? "atlas-forms-open-atlas.forms-start-title" : "atlas-open-atlas.html-document"]] : []),
  ];
  return `<section class="section" id="otherStarts" aria-labelledby="other-starts-title"><h2 id="other-starts-title">Or start with something else</h2><div class="rows">${rows.map(([title, text, action]) => `<button class="listrow" type="button" data-action="${action}"><span class="grow"><strong>${title}</strong><small>${text}</small></span><span aria-hidden="true">›</span></button>`).join("")}</div></section>`;
}
// Reviews are planned in Finance only. Python and ATLAS have their own way to
// come back to a skill: say where, to a learner who has worked there.
function otherReviewsHtml() {
  const rows = [
    pythonHasData() ? ["Python", "Another activity on a skill you have already shown, whenever you like.", "Python reviews", "py-reviews"] : null,
    atlasUI && atlasHasData() ? ["ATLAS · Web development", "Exercises you passed at least a week ago come back under “Practise again”.", "Open ATLAS", "atlas-home"] : null,
  ].filter(Boolean);
  if (!rows.length) return "";
  return `<div class="section" id="otherReviews"><h2>In your other labs</h2><div class="rows">${rows.map(([lab, text, label, action]) => `<div class="listrow"><span class="grow"><strong>${lab}</strong><small>${text}</small></span>${btn(label, action)}</div>`).join("")}</div></div>`;
}
function todayTiles() {
  const due = lessonsUI.dueReviewCount();
  const missions = lessonsUI.missionSummaries();
  const mission = missions.find((m) => !m.finished) ?? missions[0];
  return `<div class="grid-3 today-tiles section">
    <button class="card tile" type="button" data-action="review"><span class="small muted">Reviews</span><b>${due ? `${due} to review` : "Nothing due yet"}</b><span class="small muted">Quick checks of past lessons</span><span class="go">Open reviews →</span></button>
    <button class="card tile" type="button" data-action="mission"><span class="small muted">Mission</span><b>${esc(mission ? mission.title.replace(/^Mission: /, "") : "Missions")}</b><span class="small muted">${esc(mission ? mission.status : "Professional cases")}</span><span class="go">Open missions →</span></button>
    <button class="card tile" type="button" data-action="skill"><span class="small muted">Passport</span><b>What you can prove</b><span class="small muted">Skills and evidence from your checked work, under each lab's policy</span><span class="go">Open passport →</span></button>
  </div>`;
}
// One formula a day to find again from memory, among the lessons already
// practised. Opening it counts as help, like in the Library (data-lesson).
function formulaOfTheDay() {
  const practised = practisedLessons(state?.attempts ?? []);
  const l = dailyPick(LESSONS.filter((x) => x.formula && practised.has(x.id)), new Date());
  if (!l) return `<span class="visual-label">A first formula</span>${btn("Reveal CAC formula", "reveal")}<p class="tiny muted">How much does paid media cost per new customer?</p>`;
  return `<span class="visual-label">Today’s formula</span><p id="formulaOfTheDay">From memory: ${esc(l.title)}</p><p class="tiny muted">${esc(l.formula.name)}. Say it or write it down before you look.</p><details data-lesson="${esc(l.id)}"><summary>Show the formula</summary><div class="formula">${formulaLines(l.formula.text)}</div>${l.formula.note ? `<p class="tiny muted">${esc(l.formula.note)}</p>` : ""}${btn("Open the lesson", "l-lesson-" + l.id)}</details>`;
}
function sessionPacesHtml() {
  const offer = paceOffers(state?.attempts ?? [], { chapters: CHAPTERS, lessonById })[session];
  return `<div class="section"><div class="sectionhead"><h2>Choose your pace</h2><span class="muted tiny">No penalties for taking a lighter session</span></div><div class="sessions">${sessions.map((s, i) => `<button class="session ${session === i ? "selected" : ""}" aria-pressed="${session === i}" data-action="session-${i}"><span class="num">${s[1]}</span><strong>${s[0]}</strong><span>${s[2]}</span></button>`).join("")}</div></div><div class="section feature"><div class="featurecopy"><div class="eyebrow">${["GUIDED LESSON", "PRACTICE SESSION", "PROFESSIONAL CASE"][session]} · FINANCE & ANALYTICS</div><h2>${offer ? esc(offer.title) : ["Understand customer acquisition cost", "Practice customer acquisition cost", "Review a campaign investment"][session]}</h2><p class="muted">${offer ? esc(offer.text) : ["Follow a solved example, understand the formula and discover what the number means for a real business.", "Try a calculation on your own, with progressive hints available whenever you get stuck.", "Interpret the economics of a fictional campaign and decide what evidence you need before scaling."][session]}</p>${btn(offer ? ["Open lesson →", "Continue training →", "Open mission →"][session] : ["Explore lesson →", "Start training →", "Open case →"][session], offer?.action ?? "start", true)}</div><div class="featurevisual">${formulaOfTheDay()}${btn("Open formula library", "book")}</div></div>`;
}
function todayPage() {
  const info = todayStateInfo();
  const candidate = resumeCandidate();
  const returning = info.state === "returning";
  const errorIssues = info.issues.filter((i) => i.kind === "error");
  const issuesHtml = info.issues.length
    ? `<div class="notice stack" id="todayIssues" role="status" aria-live="polite">
        <p id="todayAttention"><strong>${errorIssues.length ? "Some saved work could not be opened yet." : "Checking your saved work on this device."}</strong>${errorIssues.length ? " Existing files are untouched; you can still open the workspace concerned." : ""}</p>
        <ul>${info.issues.map((i) => `<li data-today-issue="${esc(i.key)}:${esc(i.kind)}"><strong>${esc(i.section)}</strong> — ${esc(i.text)}</li>`).join("")}</ul>
      </div>`
    : "";
  const unconfirmedHtml = info.unconfirmed.length
    ? `<div class="notice stack" id="todayUnconfirmed" role="status" aria-live="polite">
        <strong>Work kept in this tab is not confirmed saved yet.</strong>
        <ul>${info.unconfirmed.map((i) => `<li data-today-unconfirmed="${esc(i.key)}"><strong>${esc(i.section)}</strong> — ${esc(i.text)}</li>`).join("")}</ul>
      </div>`
    : "";
  const reminder = returning ? backupReminderInfo() : null;
  const reminderHtml = reminder ? `<p class="notice tiny" id="todayBackupReminder" role="status">${esc(reminder.text)} ${btn("Open Backup", "backup")}</p>` : info.loaded && firstBackupMissing() ? `<p class="notice tiny row" id="todayFirstBackup" role="status"><span>Your work is in this browser only, and you have not saved a copy yet. ${forgetsAfterAWeek() ? "This browser deletes it after seven days of use without a visit here. " : ""}It takes one click.</span> ${btn("Open Backup", "backup")}</p>` : "";
  const atlas = todayData.atlas;
  const jsUnavailable = Boolean(atlasUI && atlas && atlas.jsAvailable === false && atlas.jsHasData);
  let jsUnavailableHtml = "";
  if (jsUnavailable) {
    const drafts = atlas.jsDrafts?.length ?? 0;
    const attempts = atlas.jsAttempts?.length ?? 0;
    const reason = atlas.jsReason || "The experimental JavaScript workspace is not available in this mode.";
    const disabledHint = !atlas.jsRequested && !isAtlasHosted() ? " Open ?atlas=1&atlas-js=1 on loopback to reopen the JavaScript editor." : "";
    jsUnavailableHtml = `<div class="notice stack" id="todayJsUnavailable" role="status" aria-live="polite">
      <strong>Saved JavaScript work is preserved, but the JavaScript modules are currently unavailable.</strong>
      <p>${drafts} JavaScript draft${drafts === 1 ? "" : "s"} and ${attempts} evaluated attempt${attempts === 1 ? "" : "s"} are kept in ATLAS storage and included in native ATLAS v2 and global version 2 backups. No resume action is offered while the workspace is unavailable.${disabledHint}</p>
      <p>${esc(reason)}</p>
    </div>`;
  }
  const unavailableCard = `<section class="card hero" id="todayUnavailable" aria-labelledby="today-unavailable-title">
    <div class="stack"><span class="eyebrow">Saved work unavailable</span><h1 id="today-unavailable-title">Some saved work could not be opened</h1>
    <p class="muted">Nothing was deleted or overwritten. The sections listed above are kept untouched and your backups remain available. You can open the workspace concerned, export a backup, or browse the available labs.</p>
    <div class="row"><button class="btn" type="button" data-action="backup">Open backup</button><button class="btn" type="button" data-action="lab">Browse labs</button></div></div>
  </section>`;
  const loadingCard = `<section class="card hero" id="today-loading-card" aria-labelledby="today-loading-title">
    <div class="stack"><span class="eyebrow">Opening saved work</span><h1 id="today-loading-title">Checking your saved work on this device</h1>
    <p class="muted">Your existing work is being read; it is not treated as empty before every storage has answered.</p></div>
  </section>`;
  const mainCard = candidate
    ? todayResumeCard(candidate)
    : errorIssues.length
      ? unavailableCard
      : !info.loaded && info.state === "loading"
        ? loadingCard
        : todayStartCard(info.state === "first" ? "h2" : "h1");
  return `<div id="today" data-today-state="${info.state}" data-today-loaded="${info.loaded ? "true" : "false"}" data-resume-kind="${candidate ? esc(candidate.key.split(":")[0]) : ""}">
    ${info.state === "loading" && !issuesHtml ? '<p class="notice" id="todayLoading" role="status">Checking your saved work on this device…</p>' : ""}
    ${issuesHtml}
    ${jsUnavailableHtml}
    ${unconfirmedHtml}
    ${reminderHtml}
    ${info.state === "first" ? `<section class="welcome"><div class="stack"><span class="eyebrow">Welcome to Skilltrail Academy</span><h1>Practise real work, one step at a time.</h1><p class="muted lead">Spreadsheets, Python, web pages: here you do the work, and you get feedback on every attempt. Your work stays on this device.</p></div></section>` : ""}
    ${mainCard}
    ${info.state === "first" ? `<section class="stack" aria-labelledby="how-title"><h2 id="how-title">How Academy works</h2><ol class="how clean"><li><div><b>Learn</b> — pick a lab and follow its steps. Each step says how long it takes.</div></li><li><div><b>Missions</b> — when you are ready, solve a full professional business case.</div></li><li><div><b>Passport</b> — every skill you show is recorded, on your own or with help, under each lab's policy.</div></li></ol></section><div class="callout"><div>Already use the Skilltrail mobile app? It teaches the ideas; Academy is where you apply them. Progress is <b>not shared</b> between the two yet.</div></div>` : ""}
    <div class="section quicklinks"><span class="eyebrow">Explore</span><div class="row"><button class="btn small" type="button" data-action="review">Reviews</button><button class="btn small" type="button" data-action="route">Your path →</button><button class="btn small" type="button" data-action="lab">Browse labs →</button></div></div>
    ${returning && !info.errors ? todayTiles() : ""}
    ${registry.reviewBanners().map((entry) => entry.html).join("")}
    ${sessionPacesHtml()}
  </div>`;
}

function pathSection() {
  return `<section class="section" id="path" tabindex="-1" aria-labelledby="path-title">
    <div class="page-head"><span class="eyebrow">Your path</span><h2 id="path-title">Marketing director</h2><p class="muted">A progressive pathway from foundational knowledge to real-world decisions and projects.</p></div>
    <div class="rows">${[
      ["01", "Financial fundamentals", "Learn how revenue, costs and acquisition interact.", "Finance", "l-chapter-business"],
      ["02", "Acquisition & measurement", "Evaluate channels and experiments.", "Finance", "l-chapter-acquisition"],
      ["03", "Strategy & leadership", "Allocate resources and defend decisions.", "Finance", "l-chapter-executive"],
      ["04", "Web development & AI", "Build and evaluate useful digital systems.", atlasUI ? "ATLAS" : "Python", atlasUI ? "learn-tab-atlas" : "learn-tab-python"],
    ]
      .map((r) => `<div class="listrow"><span class="labicon">${r[0]}</span><span class="grow"><strong>${r[1]}</strong><small>${r[2]}</small></span><button class="btn small" type="button" data-action="${r[4]}" aria-label="Open ${esc(r[1])} in ${r[3]}">${r[3]}</button></div>`)
      .join("")}</div>
  </section>`;
}

function learnTabsHtml() {
  const tabs = [
    { key: "finance", label: "Finance & Analytics", action: "learn-tab-finance" },
    { key: "python", label: "Python Workspace", action: "learn-tab-python" },
    ...(atlasUI ? [{ key: "atlas", label: "ATLAS", action: "learn-tab-atlas", exp: true }] : []),
    { key: "planned", label: "Coming later", action: "learn-tab-planned" },
  ];
  if (!tabs.some((t) => t.key === learnTab)) learnTab = "finance";
  return `<div class="labtabs" role="tablist" aria-label="Labs">${tabs
    .map(
      (t) =>
        `<button type="button" role="tab" id="learn-tab-${t.key}" aria-selected="${learnTab === t.key}" aria-controls="learn-labpanel" tabindex="${learnTab === t.key ? 0 : -1}" data-action="${t.action}" data-lab-key="${t.key}">${esc(t.label)}${t.exp ? ' <span class="chip exp">Experimental</span>' : ""}</button>`,
    )
    .join("")}</div>`;
}
const trailLink = (action, title, state) => `<button type="button" class="t" data-action="${action}">${esc(title)}<span class="sr">${state}</span></button>`;
function learnFinancePanel() {
  const idx = registry.indexOf("finance");
  const attempts = Array.isArray(state?.attempts) ? state.attempts : [];
  const practised = practisedLessons(attempts);
  const lessonsTotal = CHAPTERS.reduce((n, c) => n + c.lessons.length, 0);
  // Missions are recorded like lessons, but they are not lessons of a chapter.
  const lessonsDone = CHAPTERS.flatMap((c) => c.lessons).filter((id) => practised.has(id)).length;
  let nowSet = false;
  const trail = CHAPTERS.map((c, i) => {
    const done = c.lessons.filter((lid) => practised.has(lid)).length;
    const cls = !c.lessons.length ? "goal" : done === c.lessons.length && c.lessons.length ? "done" : !nowSet ? ((nowSet = true), "now") : "";
    const meta = c.lessons.length ? `${done}/${c.lessons.length} practised` : "Planned";
    return `<li class="${cls}"><span class="dot" aria-hidden="true">${cls === "done" ? "✓" : i + 1}</span>${trailLink(`l-chapter-${c.id}`, c.title, cls === "done" ? " (done)" : cls === "now" ? " (current)" : cls === "goal" ? " (goal)" : "")}<span class="small muted">${esc(meta)}</span></li>`;
  }).join("");
  return `<div class="labpanel">
    <div class="card stack"><div class="row"><h2>Finance &amp; Analytics</h2><span class="spacer"></span><span class="small muted">${practised.size ? `${lessonsDone} lesson${lessonsDone === 1 ? "" : "s"} practised` : "Not started"}</span></div>
      <p class="small muted">Nine chapters, ${lessonsTotal} lessons, spreadsheet exercises, decision simulators and professional missions, on the numbers of fictional shops.</p>
      <ol class="trail">${trail}</ol>
      <div class="row"><button class="btn primary" type="button" data-action="lab-${idx}">${practised.size || lessonsUI.resume() ? "Continue Finance & Analytics →" : "Start Finance & Analytics →"}</button></div>
    </div>
    <aside class="stack">
      <div class="card soft stack"><h3>In this lab</h3><ul class="small"><li>Short lessons with worked examples</li><li>Spreadsheet exercises with checks</li><li>Decision simulators and professional missions</li></ul></div>
      <button class="card tile" type="button" data-action="review"><b>${lessonsUI.dueReviewCount() ? `${lessonsUI.dueReviewCount()} to review` : "Reviews"}</b><span class="small muted">${lessonsUI.dueReviewCount() ? "Quick checks ready now" : "Nothing due yet"}</span><span class="go">Open reviews →</span></button>
      <div class="card soft stack"><h3>Session length</h3><p class="small">Every step shows its pace: Light, Training or Deep work.</p></div>
    </aside>
  </div>`;
}
function learnPythonPanel() {
  const idx = registry.indexOf("python");
  const data = todayData.python;
  const loaded = todayData.pythonLoaded;
  const attempts = Array.isArray(data?.attempts) ? data.attempts : [];
  const passed = new Set(attempts.filter((a) => a?.ok && a.exerciseId).map((a) => a.exerciseId));
  const tried = new Set(attempts.filter((a) => a?.exerciseId).map((a) => a.exerciseId));
  const codeIds = new Set(Object.keys(data?.exercises ?? {}));
  const projects = Object.keys(data?.projects ?? {}).length;
  let nowSet = false;
  const trail = PY_MODULES.map((m, i) => {
    const ids = m.exercises.map((e) => e.id);
    const p = ids.filter((id) => passed.has(id)).length;
    const t = ids.filter((id) => tried.has(id) || codeIds.has(id)).length;
    const cls = !loaded ? "" : p === ids.length && ids.length ? "done" : !nowSet && (t > 0 || i === 0) ? ((nowSet = true), "now") : "";
    const meta = !loaded ? (todayData.pythonError ? "Could not be read" : "Opening saved work…") : todayData.pythonError && !t && !p ? "Could not be read" : `${t}/${ids.length} tried · ${p} passed`;
    return `<li class="${cls}"><span class="dot" aria-hidden="true">${cls === "done" ? "✓" : i}</span>${trailLink(`learn-module-python-${i}`, m.title, cls === "done" ? " (done)" : cls === "now" ? " (current)" : "")}<span class="small muted">${esc(meta)}</span></li>`;
  }).join("");
  return `<div class="labpanel">
    <div class="card stack"><div class="row"><h2>Python Workspace</h2><span class="spacer"></span><span class="small muted">${loaded ? (tried.size || projects || codeIds.size ? `${passed.size} passed · ${projects} project${projects === 1 ? "" : "s"}${todayData.pythonError ? " (not confirmed complete)" : ""}` : todayData.pythonError ? "Progress unavailable" : "Not started") : todayData.pythonError ? "Could not be read" : "Opening saved work…"}</span></div>
      <p class="small muted">Write and run real Python in your browser, on marketing and finance tasks. Real Python runs on this device; some scientific modules need extra packages.</p>
      ${todayData.pythonError ? `<p class="notice" id="learnPythonStorageNotice" role="status">${esc(todayData.pythonError)} Python progress is not confirmed complete; it is not treated as empty.</p>` : ""}
      <ol class="trail">${trail}</ol>
      <div class="row"><button class="btn primary" type="button" data-action="lab-${idx}">${tried.size || codeIds.size || projects ? "Continue Python Workspace →" : "Open Python Workspace →"}</button></div>
    </div>
    <aside class="stack">
      <div class="card soft stack"><h3>In this lab</h3><ul class="small"><li>Real Python, run on this device</li><li>NumPy, pandas, SciPy and Matplotlib where installed</li><li>SQL on a real database</li><li>Multi-file projects</li></ul></div>
      <div class="card soft stack"><h3>First time only</h3><p class="small">Python takes a few seconds to load the first time you open an exercise.</p></div>
    </aside>
  </div>`;
}
function learnAtlasPanel() {
  const idx = registry.indexOf("atlas");
  const loadNotice = atlasUI && !atlasRuntime && labLoadState.atlas.status === "error"
    ? `<p class="notice" id="learnAtlasLoadError" role="alert">${esc(labLoadState.atlas.error)} ${btn("Try again", "retry-load-lab-atlas")}</p>`
    : "";
  const modules = ATLAS_MODULES;
  const activities = ATLAS_WORK_ITEMS;
  const summary = todayData.atlas;
  const loaded = todayData.atlasLoaded;
  const passed = new Set((summary?.htmlAttempts ?? []).filter((a) => a?.passed && a?.activityId).map((a) => a.activityId));
  for (const item of (summary?.jsModules ?? []).flatMap((m) => m.items)) if (item.passed) passed.add(item.id);
  let nowSet = false;
  const toFollow = new Set(modulesToFollow([...modules.map((m, number) => ({ number, items: activities.filter((a) => a.moduleId === m.id).map((a) => ({ passed: passed.has(a.id) })) })), ...(summary?.jsModules ?? [])]).map((m) => m.number));
  const all = inModuleOrder([
    ...modules.map((m, number) => ({ number, title: m.title, ids: activities.filter((a) => a.moduleId === m.id).map((a) => a.id) })),
    ...(summary?.jsModules ?? []).map((m) => ({ number: m.number, title: `Module ${m.number} · ${m.title}`, ids: m.items.map((item) => item.id) })),
  ]);
  const trail = all.map((m, i) => {
    const { ids } = m;
    const number = m.title.match(/^Module (\w+)/)?.[1] ?? i;
    const p = ids.filter((id) => passed.has(id)).length;
    const cls = !loaded ? "" : p === ids.length && ids.length ? "done" : !nowSet && toFollow.has(m.number) ? ((nowSet = true), "now") : "";
    const meta = !loaded ? (todayData.atlasError ? "Could not be read" : "Opening saved work…") : `${p}/${ids.length} activities passed`;
    return `<li class="${cls}"><span class="dot" aria-hidden="true">${cls === "done" ? "✓" : number}</span>${trailLink(`learn-module-atlas-${number}`, m.title, cls === "done" ? " (done)" : cls === "now" ? " (current)" : "")}<span class="small muted">${esc(meta)}</span></li>`;
  }).join("");
  return `${loadNotice}<div class="labpanel">
    <div class="card stack"><div class="row"><h2>ATLAS · Web development</h2><span class="chip exp">Experimental</span><span class="spacer"></span><span class="small muted">${loaded ? `${passed.size} activit${passed.size === 1 ? "y" : "ies"} passed` : todayData.atlasError ? "Could not be read" : "Opening saved work…"}</span></div>
      <p class="small muted">HTML and CSS first, then responsive design and JavaScript. Each module ends with a project.</p>
      <ol class="trail">${trail}</ol>
      <div class="row"><button class="btn primary" type="button" data-action="lab-${idx}">Open ATLAS lab →</button></div>
    </div>
    <aside class="stack"><div class="callout warn"><div>${isAtlasHosted() ? "<b>In private testing.</b> ATLAS is still being built. Your work stays in this browser: export a backup regularly." : "<b>Not publicly available.</b> ATLAS only runs when Academy is started locally with the experiment switched on (<code>?atlas=1</code> on loopback)."}</div></div></aside>
  </div>`;
}
const already = (labId) => alreadyHere(labId, { atlas: Boolean(atlasUI) });
function alreadyHtml(labId) {
  const list = already(labId);
  if (!list.length) return "";
  return `<b class="small">You can already do</b><ul class="already">${list.map((x) => `<li><button type="button" class="linkish" data-action="${esc(x.action)}">${esc(x.title)}</button> <span class="tiny muted">${x.lab}</span></li>`).join("")}</ul>`;
}
function learnPlannedPanel() {
  const planned = registry.planned();
  return `<div class="stack"><p class="muted">These labs are planned: they show where Academy is going. Part of their work is already taught in the open labs.</p><div class="grid-3">${planned
    .map((lab) => `<div class="card flat stack planned-card"><b>${esc(lab.name)}</b><span class="small muted">${esc(lab.description)}</span><span class="small muted">Planned</span>${alreadyHtml(lab.id)}</div>`)
    .join("")}</div></div>`;
}
function learnPage() {
  const panel = learnTab === "python" ? learnPythonPanel() : learnTab === "atlas" && atlasUI ? learnAtlasPanel() : learnTab === "planned" ? learnPlannedPanel() : learnFinancePanel();
  return `<div id="learn">
    <div class="page-head"><span class="eyebrow">Learn</span><h1>Your labs</h1><p class="intro">Each lab is a workspace where you do the work. Steps are in the suggested order — your path towards <b>Marketing director with web and AI skills</b>.</p><div class="row"><button class="btn small" type="button" data-action="review">Reviews</button><button class="btn small" type="button" data-action="route">Your path →</button></div></div>
    <p class="notice" id="labNote" role="status" tabindex="-1" hidden></p>
    ${learnTabsHtml()}
    <section id="learn-labpanel" role="tabpanel" aria-labelledby="learn-tab-${learnTab}" tabindex="0" class="section">${panel}</section>
    ${pathSection()}
    <section class="section" id="all-labs"><div class="sectionhead"><h2>Laboratories</h2><span class="muted tiny">Available now and planned</span></div><div class="rows">${labRows(registry.all(), true, pythonLabLoading())}</div><p class="muted tiny section-note">${atlasUI ? (isAtlasHosted() ? "ATLAS is in private testing. Planned labs are not open yet. Choose one to see what you can already do." : "ATLAS runs on a local copy only. Planned labs are not open yet. Choose one to see what you can already do.") : "Planned labs are not open yet. Choose one to see what you can already do."}</p></section>
  </div>`;
}
function settingsPage() {
  const themeMode = readThemeMode();
  let editor = false;
  try {
    editor = localStorage.getItem("skilltrail.academy.prefs.pyeditor") === "codemirror";
  } catch {}
  const reduceMotion = readDeviceValue(DEVICE_KEYS.motion) === "reduced";
  const codeSize = currentCodeSize();
  const wrap = readDeviceValue(DEVICE_KEYS.codeWrap) === "on";
  return `<div id="settings">
    <div class="page-head"><span class="eyebrow">Settings</span><h1>Settings</h1><p class="intro">Your choices for this device.</p></div>
    <section class="section card stack" aria-labelledby="settings-appearance"><h2 id="settings-appearance">Appearance</h2>
      <div class="setting-row"><span class="lbl" id="settings-theme-label">Theme</span><div class="seg" role="group" aria-labelledby="settings-theme-label"><button type="button" id="settings-theme-light" data-action="settings-theme-light" aria-pressed="${themeMode === "light"}">Light</button><button type="button" id="settings-theme-dark" data-action="settings-theme-dark" aria-pressed="${themeMode === "dark"}">Dark</button><button type="button" id="settings-theme-system" data-action="settings-theme-system" aria-pressed="${themeMode === "system"}">System</button></div></div>
      <p class="tiny muted">System follows the appearance of this device. The moon button at the top switches between light and dark.</p>
      <label class="check"><input type="checkbox" id="settings-reduce-motion"${reduceMotion ? " checked" : ""}> Reduce animations</label>
      <p class="tiny muted">If your device already asks for less movement, Academy follows it.</p>
    </section>
    <section class="section card stack" aria-labelledby="settings-editor"><h2 id="settings-editor">Code editor</h2>
      <label class="check"><input type="checkbox" id="pyEditorPref"${editor ? " checked" : ""}> Use CodeMirror in Python projects (beta): syntax colours, line numbers, search.</label>
      <p class="tiny muted">The simple editor stays available: untick to go back.</p>
      <div class="field"><label class="lbl" for="settings-code-size">Code size</label><div class="range-row"><input type="range" id="settings-code-size" min="12" max="20" step="1" value="${codeSize}" aria-describedby="settings-code-size-note"><output id="settings-code-size-value" for="settings-code-size">${codeSize}px</output></div></div>
      <p class="tiny muted" id="settings-code-size-note">For every code editor of Academy. On a touch screen, never less than 16px: an iPhone would enlarge the whole page at each tap.</p>
      <label class="check"><input type="checkbox" id="settings-code-wrap"${wrap ? " checked" : ""}> Wrap long lines in code editors</label>
      <p class="tiny muted">Only the display changes, never your code. A backup contains your theme and your Python editor choice, not the other settings.</p>
      <p class="tiny" id="settings-pref-status" role="status" aria-live="polite"></p>
    </section>
    <section class="section card stack" aria-labelledby="settings-keys"><h2 id="settings-keys">Keyboard shortcuts</h2>
      <div class="tablewrap"><table class="table"><caption class="sr">Shortcuts</caption><thead><tr><th>Keys</th><th>Action</th></tr></thead><tbody>
        <tr><td><kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd></td><td>Open global search (Ctrl/⌘+K stays with the optional CodeMirror editor when it has focus)</td></tr>
        <tr><td><kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd></td><td>Run code in the Python / JavaScript editor (in Python, starts or stops the run/check)</td></tr>
        <tr><td><kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd></td><td>Indent / unindent in the editor</td></tr>
        <tr><td><kbd>Esc</kbd> then <kbd>Tab</kbd></td><td>Leave the editor</td></tr>
        <tr><td>Arrow keys, <kbd>Tab</kbd>, <kbd>Enter</kbd></td><td>Move between spreadsheet answer cells; Enter on the last cell checks the answer</td></tr>
        <tr><td><kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>D</kbd> / <kbd>R</kbd></td><td>Fill down / fill right a spreadsheet formula (or use the Fill down/right buttons)</td></tr>
        <tr><td><kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>F</kbd></td><td>Search in the optional CodeMirror editor</td></tr>
        <tr><td><kbd>Esc</kbd></td><td>Close search, the save-status panel, menus or open disclosures and return focus</td></tr>
      </tbody></table></div>
    </section>
  </div>`;
}
function morePage() {
  const due = lessonsUI.dueReviewCount();
  return `<div id="more">
    <div class="page-head"><span class="eyebrow">More</span><h1>More</h1><p class="intro">Every other destination: reviews, library, backup and settings.</p></div>
    <div class="stack">
      <button class="card row tile" type="button" data-action="review"><b>Reviews</b><span class="spacer"></span><span class="small muted">${due ? `${due} to review` : "Nothing due yet"}</span><span aria-hidden="true">›</span></button>
      <button class="card row tile" type="button" data-action="book"><b>Library</b><span class="spacer"></span><span class="small muted">formulas and words</span><span aria-hidden="true">›</span></button>
      <button class="card row tile" type="button" data-action="backup"><b>Backup</b><span class="spacer"></span><span class="small muted">export and import</span><span aria-hidden="true">›</span></button>
      <button class="card row tile" type="button" data-action="settings"><b>Settings</b><span class="spacer"></span><span class="small muted">theme and editor</span><span aria-hidden="true">›</span></button>
    </div>
  </div>`;
}
function workspace() {
  const learn = mode === "learn",
    train = mode === "train";
  const labels = [
    "Understand the concept",
    "See the formula",
    "Follow the calculation",
    "Interpret the result",
  ];
  return (
    heading(
      "FINANCE & ANALYTICS / 01",
      "Customer acquisition cost",
      "All amounts exclude VAT. A fictional retailer invests in paid advertising. Understand the economics before making a decision.",
    ) +
    `<div class="tabs" role="group" aria-label="Learning mode">${[
      ["learn", "Light"],
      ["train", "Training"],
      ["pro", "Deep work"],
    ]
      .map(
        ([m, l]) =>
          `<button class="${mode === m ? "active" : ""}" aria-pressed="${mode === m}" data-action="mode-${m}">${l}</button>`,
      )
      .join(
        "",
      )}</div><div class="workspace"><div class="lesson"><span class="eyebrow">${learn ? "WORKED EXAMPLE · NO TEST" : train ? "GUIDED PRACTICE" : "E-COMMERCE PROFITABILITY"}</span><h2>${learn ? labels[step] : train ? "Calculate paid-media CAC" : "Should the business scale its campaign?"}</h2><p>${learn ? ["Imagine 300 first-time buyers and 100 returning buyers from one month of ads. Only the 300 new buyers count here. We measure ad spend alone. Full CAC would also include costs such as staff and agency fees.", "Divide the advertising spend by the number of new customers attributed to those ads.", "Split €12,000 equally across 300 buyers. Cancel two zeros on each side to get 120 ÷ 3. Check by multiplying €40 by 300 to recover the budget.", "If each first order contributes €32 after variable costs but before ads, you are €8 short per buyer. At €50 contribution, €10 remains before overhead. The same €40 CAC can lead to different decisions."][step] : train ? "Calculate the advertising-only cost per new customer. Hints are available at any time." : "Your manager proposes doubling the advertising budget. Explain whether the information provided is enough to support that decision."}</p>${learn ? `<div class="data"><div class="datum"><small>Advertising spend</small><strong>€12,000</strong></div><div class="datum"><small>Ad-attributed new customers</small><strong>300</strong></div></div>${step >= 1 ? '<div class="explain"><div class="formula">Paid-media CAC = <span class="fraction"><span>Ad spend</span><span>New attributed customers</span></span></div>' + (step >= 2 ? "<strong>€12,000 ÷ 300 = €40</strong>" : "") + "</div>" : ""}${step === 3 ? '<div class="notice">Next evidence: contribution margin per customer, retention, full acquisition costs and incremental lift.</div>' : ""}<div class="actions">${step > 0 ? btn("← Back", "step-back") : ""}${step < 3 ? btn("Continue →", "step-next", true) : btn("Continue to training →", "mode-train", true)}</div>` : practice(train)}</div><aside><div class="panel"><h3>${learn ? "Lesson outline" : train ? "Your support toolkit" : "Decision toolkit"}</h3>${learn ? `<ol class="steps">${labels.map((l, i) => `<li class="${i === step ? "current" : ""}"><span class="stepnum">${i < step ? "✓" : i + 1}</span>${l}</li>`).join("")}</ol>` : `<p class="muted tiny">${train ? "Use hints whenever you need them. Your passport shows what you solved with support and what you solved on your own." : "Open-ended reasoning requires a rubric and review; no automatic mastery claim."}</p>`}<div class="actions">${btn("Formula library", "book")}</div>${calculator()}</div><div class="panel" style="margin-top:12px"><h3>Why this matters</h3><p class="muted tiny">As a marketing director, you need to connect acquisition costs to the economics of the business, not simply memorize a KPI.</p></div></aside></div>`
  );
}
const LIBRARY_TABS = Object.freeze(["formulas", "compare", "words", "python", "web"]);
// The free documentation of the Python activities: nothing is recorded here.
const libraryTabs = () => (atlasUI ? LIBRARY_TABS : LIBRARY_TABS.filter((tab) => tab !== "web"));
let pythonNotes = null;
const pythonNoteHtml = (e) => `<div class="refnote"><p><strong>${esc(e.title)}</strong> — ${codeText(e.text)}</p><p class="tiny muted">In the activity <button type="button" class="linkish" data-action="py-open-${esc(e.exercise)}">${esc(e.activity)}</button></p></div>`;
function pythonNotesHtml(query) {
  pythonNotes ??= PY_REFERENCE_CATALOG ?? pythonReference(PY_MODULES);
  const found = findReference(pythonNotes, query);
  const count = `<p class="tiny muted" role="status">${found.length ? `${found.length} explanation${found.length > 1 ? "s" : ""}` : "Nothing found. Try one word, or the name of a function."}</p>`;
  if (query.trim()) return count + found.slice(0, 60).map(pythonNoteHtml).join("") + (found.length > 60 ? '<p class="tiny muted">Only the first 60 are shown: add a word.</p>' : "");
  return count + PY_MODULES.map((m) => [m.title, found.filter((e) => e.module === m.title)]).map(([title, list]) => `<details><summary>${esc(title)} <span class="tiny muted">${list.length}</span></summary>${list.map(pythonNoteHtml).join("")}</details>`).join("");
}
// The lesson of each web exercise, with its example: nothing is recorded either.
let webModules = null;
const webNoteHtml = (n, open) => `<details${open ? " open" : ""}><summary>${esc(n.title)}</summary>${n.paragraphs.map((p) => `<p>${codeText(p)}</p>`).join("")}${n.exampleTitle ? `<p><strong>${esc(n.exampleTitle)}</strong></p>` : ""}${n.code.map((code) => `<pre class="forms-snippet" tabindex="0">${esc(code)}</pre>`).join("")}${n.output ? `<p class="tiny">Console: <code>${esc(n.output)}</code></p>` : ""}${n.note ? `<p>${codeText(n.note)}</p>` : ""}<p class="tiny muted">In the exercise <button type="button" class="linkish" data-action="${esc(n.action)}">${esc(n.title)}</button></p></details>`;
function webNotesHtml(query) {
  webModules ??= WEB_REFERENCE_CATALOG;
  const all = webModules.flatMap((m) => m.notes);
  const found = findReference(all, query);
  const count = `<p class="tiny muted" role="status">${found.length ? `${found.length} lesson${found.length > 1 ? "s" : ""}` : "Nothing found. Try one word, or the name of a tag, a property or a function."}</p>`;
  if (query.trim()) return count + found.map((n, i) => webNoteHtml(n, i === 0)).join("");
  return count + webModules.map((m) => `<details><summary>${esc(m.title)} <span class="tiny muted">${m.notes.length}</span></summary>${m.notes.map((n) => webNoteHtml(n)).join("")}</details>`).join("");
}
// The same question in four tools. Reading it is never recorded.
function compareHtml() {
  const small = (caption, rows) => {
    const heads = Object.keys(rows[0]);
    return `<table class="table"><caption>${caption}</caption><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${heads.map((h) => `<td>${esc(String(row[h]))}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  };
  const action = { sheet: (id) => "l-lesson-" + id, sql: (id) => "py-open-" + id, python: (id) => "py-open-" + id, js: (id) => "atlas-forms-open-" + id };
  const title = { sheet: (id) => lessonById[id].title, sql: (id) => pyExerciseById[id].title, python: (id) => pyExerciseById[id].title, js: (id) => getFormsItem(id).title };
  const tools = TOOLS.filter((t) => t.key !== "js" || atlasUI);
  return `<p>The tools change, the questions do not. All the code below works on these two small tables.</p>
<div class="comparetables">${small("orders (cells A1:D6 of the sheet)", ORDERS)}${small("products (cells F1:G4)", PRODUCTS)}</div>
<div class="panel" id="compareList">${SAME_QUESTIONS.map((q) => `<details data-question="${q.id}"><summary>${esc(q.question)} <span class="tiny muted">${esc(q.idea)}</span></summary>${tools
    .map((t) => `<h3>${t.name}</h3><pre class="forms-snippet" tabindex="0" aria-label="${t.name}">${esc(q[t.key])}</pre>${t.key === "sheet" ? `<p class="tiny">Gives ${esc(q.sheetGives[1])}</p>` : ""}<p class="tiny muted">Practise: <button type="button" class="linkish" data-action="${esc(action[t.key](q.practise[t.key]))}">${esc(title[t.key](q.practise[t.key]))}</button></p>`)
    .join("")}<p class="comparetrap"><strong>Watch out.</strong> ${esc(q.trap)}</p></details>`).join("")}</div>`;
}
// The words of the job, then those of the Academy. Reading them is never recorded.
// A word of the web stays readable without ATLAS: only its link is missing.
const wordGroups = [...TRADE_WORDS, ...CODE_WORDS];
function wordLink(w) {
  const link = (action, title) => `<button type="button" class="linkish" data-action="${esc(action)}">${esc(title)}</button>`;
  if (w.lesson) return `Lesson: ${link("l-lesson-" + w.lesson, lessonById[w.lesson].title)}`;
  if (w.activity.startsWith("py")) return `Activity: ${link("py-open-" + w.activity, pyExerciseById[w.activity].title)}`;
  if (!atlasUI) return "";
  const note = WEB_NOTE_TITLES[w.activity];
  return note ? `Activity: ${link(note.action, note.title)}` : "";
}
const tradeWordRow = (w) => `<tr data-academy-word="${esc(w.word)}"><td><b>${esc(w.word)}</b>${w.long ? `<small>${esc(w.long)}</small>` : ""}</td><td>${esc(w.text)}<small>In French: <span lang="fr">${esc(w.fr)}</span></small><small>${wordLink(w)}</small></td></tr>`;
const wordTable = (caption, rows) => `<div class="tablewrap"><table class="table wordtable"><caption>${esc(caption)}</caption><thead><tr><th scope="col">Word</th><th scope="col">Meaning</th></tr></thead><tbody>${rows}</tbody></table></div>`;
function tradeWordsHtml(query) {
  const found = findTradeWords(query, wordGroups);
  const n = found.reduce((sum, x) => sum + x.words.length, 0);
  return `<p class="tiny muted" role="status">${n ? `${n} word${n > 1 ? "s" : ""}` : "Nothing found. Try the abbreviation, or the French name."}</p>` + found.map((x) => wordTable(x.title, x.words.map(tradeWordRow).join(""))).join("");
}
function library() {
  const assetsReady = Boolean(PY_REFERENCE_CATALOG && (!atlasUI || WEB_REFERENCE_CATALOG));
  const tab = libraryTabs().includes(libraryTab) ? libraryTab : "formulas";
  const loadingTab = (tab === "python" || tab === "web") && !assetsReady;
  const disabled = (key) => (!assetsReady && !libraryAssetError && (key === "python" || key === "web") ? " disabled" : "");
  const panel = loadingTab
    ? `<div id="libpanel" role="tabpanel" aria-labelledby="lib-tab-${tab}" class="section" tabindex="0">${libraryAssetError ? `<div class="notice" id="libraryAssetError" role="alert"><p>${esc(libraryAssetError)}</p><div class="actions">${btn("Try again", "retry-library-assets", true)}</div></div>` : `<p class="muted" id="libraryLoading" role="status">Loading the Library explanations…</p>`}</div>`
    : tab === "python"
      ? `<div id="libpanel" role="tabpanel" aria-labelledby="lib-tab-python" class="section"><input class="field filter" id="pythonSearch" type="search" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Search the Python explanations" placeholder="Search sorted, groupby, %, LEFT JOIN."><div class="panel" id="pythonNotes">${pythonNotesHtml("")}</div></div>`
      : tab === "compare"
      ? `<div id="libpanel" role="tabpanel" aria-labelledby="lib-tab-compare" class="section">${compareHtml()}</div>`
      : tab === "web"
      ? `<div id="libpanel" role="tabpanel" aria-labelledby="lib-tab-web" class="section"><input class="field filter" id="webSearch" type="search" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Search the web lessons" placeholder="Search flex, label, addEventListener."><div class="panel" id="webNotes">${webNotesHtml("")}</div></div>`
      : tab === "words"
      ? `<div id="libpanel" role="tabpanel" aria-labelledby="lib-tab-words" class="section"><h2>Words of the job and of code</h2><input class="field filter" id="wordSearch" type="search" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Search the words" placeholder="Search CAC, marge, commit."><div id="tradeWords">${tradeWordsHtml("")}</div><h2>Words of the Academy</h2>${wordTable("How the Academy works", ACADEMY_WORDS.map(([w, d], wi) => `<tr data-academy-word="${esc(w)}" data-word-index="${wi}"><td><b>${esc(w)}</b></td><td>${esc(d)}</td></tr>`).join(""))}</div>`
      : `<div id="libpanel" role="tabpanel" aria-labelledby="lib-tab-formulas" class="section"><input class="field filter" id="search" type="search" aria-label="Search formulas" placeholder="Search CAC, margin, markup, break-even."><div class="panel" id="formulaList">${formulaItems("")}</div></div>`;
  return (
    heading(
      "LIBRARY",
      "Formulas, words and code",
      `Every formula used in the labs, the words of the job and of code, and the explanations of the Python${atlasUI ? " and web" : ""} exercises, in one place.`,
    ) +
    `${resume()}<div class="seg libtabs" role="tablist" aria-label="Library sections"><button type="button" role="tab" id="lib-tab-formulas" aria-selected="${tab === "formulas"}" aria-controls="libpanel" tabindex="${tab === "formulas" ? 0 : -1}" data-action="library-tab-formulas">Formulas</button><button type="button" role="tab" id="lib-tab-compare" aria-selected="${tab === "compare"}" aria-controls="libpanel" tabindex="${tab === "compare" ? 0 : -1}" data-action="library-tab-compare">Compare</button><button type="button" role="tab" id="lib-tab-words" aria-selected="${tab === "words"}" aria-controls="libpanel" tabindex="${tab === "words" ? 0 : -1}" data-action="library-tab-words">Words</button><button type="button" role="tab" id="lib-tab-python" aria-selected="${tab === "python"}" aria-controls="libpanel" tabindex="${tab === "python" ? 0 : -1}" data-action="library-tab-python"${disabled("python")}>Python</button>${atlasUI ? `<button type="button" role="tab" id="lib-tab-web" aria-selected="${tab === "web"}" aria-controls="libpanel" tabindex="${tab === "web" ? 0 : -1}" data-action="library-tab-web"${disabled("web")}>Web</button>` : ""}</div>` +
    panel
  );
}
function libraryAssetsLoaded() {
  if (page !== "library") return;
  if (libraryTab === "python" || libraryTab === "web") {
    renderKeepingFocus();
    return;
  }
  for (const id of ["lib-tab-python", "lib-tab-web"]) {
    const button = document.getElementById(id);
    if (button) button.disabled = false;
  }
}

// Lesson formulas, after the acquisition formulas. Opening one records a
// reference for that lesson's skills, like opening the lesson.
function lessonFormulaItems(q) {
  let chapter = "";
  const group = (l) => (l.chapter === chapter ? "" : `<h2 class="formula-group">${esc(CHAPTERS.find((c) => c.id === (chapter = l.chapter))?.title ?? "")}</h2>`);
  return LESSONS.filter((l) => l.formula && [l.title, l.formula.text, l.formula.note ?? ""].join(" ").toLowerCase().includes(q.toLowerCase()))
    .map((l) => `${group(l)}<details data-lesson="${l.id}"><summary>${esc(l.title)}</summary><div class="formula">${formulaLines(l.formula.text)}</div>${l.formula.note ? `<p class="muted">${l.formula.note.split(/\s{3,}/).map(esc).join("<br>")}</p>` : ""}<p>${btn("Open the lesson", "l-lesson-" + l.id)}</p></details>`)
    .join("");
}
function formulaItems(q) {
  const a = formulas.filter((f) =>
    f.join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  const extra = lessonFormulaItems(q);
  return a.length || extra
    ? extra + (a.length ? '<h2 class="formula-group">More on acquisition</h2>' : "") + a
        .map(
          (f) =>
            `<details data-index="${formulas.indexOf(f)}"><summary>${f[0]}</summary><p>${definitions[formulas.indexOf(f)]}</p><div class="formula">${formulaLines(f[1])}</div><p class="muted">${f[3]}</p><details data-example="${formulas.indexOf(f)}"><summary>Worked example</summary><p>${f[2]}</p></details></details>`,
        )
        .join("")
    : "<p>No matching formula.</p>";
}

// ---------- Lot 4 — Global local search (published content only) ----------
const SEARCH_PAGES = Object.freeze([
  { title: "Today", route: "today", subtitle: "What to do now: resume, reviews and practice", keywords: "today home overview resume what to do now saved work" },
  { title: "Learn", route: "learn", subtitle: "Labs, chapters, lessons and your path", keywords: "learn labs finance python atlas path chapters lessons coming later" },
  { title: "Missions", route: "missions", subtitle: "Run Harbor & Pine, finance missions and recommendations", keywords: "harbor pine company journey missions professional cases deep work recommendations" },
  { title: "Passport", route: "passport", subtitle: "Skills, evidence and practice history", keywords: "passport skills evidence practice history levels" },
  { title: "Library", route: "library", subtitle: "Formulas, words of the job, Python and web explanations", keywords: "compare tools library formulas glossary words definitions python web html css javascript reference documentation cheat sheet" },
  { title: "Backup", route: "backup", subtitle: "Export or merge a backup file", keywords: "backup export import restore merge save download file" },
  { title: "Settings", route: "settings", subtitle: "Theme, animations, code size, line wrap and shortcuts", keywords: "settings preferences theme dark light system motion code size wrap shortcuts" },
  { title: "Reviews", route: "review", subtitle: "Optional reviews of earlier skills", keywords: "reviews review practice retention" },
]);
let searchOpen = false;
let searchReturnFocus = null;
let searchEntries = [];
let searchResults = [];
let searchActive = -1;
let searchIndexReady = false;
let searchBuildPromise = null;

function buildSearchIndex() {
  const entries = [];
  const add = (entry) => {
    const title = String(entry.title ?? "").trim();
    if (!title) return;
    const subtitle = String(entry.subtitle ?? "").trim();
    entries.push(searchEntry({ ...entry, title, subtitle }, entries.length));
  };

  for (const pageEntry of SEARCH_PAGES) add({ kind: "page", category: "Page", ...pageEntry });

  for (const lesson of LESSONS) {
    if (!lesson?.id || !lesson?.title) continue;
    const chapter = CHAPTERS.find((c) => c.id === lesson.chapter)?.title ?? "";
    const isMission = lesson.kind === "mission";
    const formulaBits = lesson.formula ? [lesson.formula.name, lesson.formula.text, lesson.formula.note].filter(Boolean).join(" ") : "";
    add({
      kind: isMission ? "mission" : "lesson",
      category: isMission ? "Mission" : "Finance lesson",
      title: lesson.title,
      subtitle: lesson.summary || chapter,
      keywords: [chapter, lesson.summary ?? "", lesson.keywords ?? "", formulaBits, isMission ? "professional mission case recommendation" : "finance lesson concept"].join(" "),
      lesson: [...(lesson.explain ?? []), ...(lesson.mistakes ?? []).flatMap((m) => [m.title, m.text]), lesson.professional ?? ""].join(" "),
      action: `l-lesson-${lesson.id}`,
    });
  }

  formulas.forEach((f, fi) => {
    add({
      kind: "formula",
      category: "Formula",
      title: f[0],
      subtitle: f[3],
      keywords: [f[1], f[3], definitions[fi] ?? "", keys[fi] ?? "", "formula finance"].join(" "),
      formulaIndex: fi,
      query: f[0],
    });
  });
  for (const lesson of LESSONS) {
    if (!lesson?.formula?.text) continue;
    const name = lesson.formula.name || "Formula";
    add({
      kind: "formula",
      category: "Formula",
      title: name,
      subtitle: lesson.title,
      keywords: [lesson.title, lesson.summary ?? "", lesson.formula.text, lesson.formula.note ?? "", "lesson formula"].join(" "),
      lessonId: lesson.id,
      query: lesson.title,
    });
  }

  for (const q of SAME_QUESTIONS) {
    add({
      kind: "compare",
      category: "Compare",
      title: q.question,
      subtitle: `${q.idea}: spreadsheet, SQL, Python${atlasUI ? ", JavaScript" : ""}`,
      keywords: [q.sheet, q.sql, q.python, atlasUI ? q.js : "", "compare same question tools"].join(" "),
      question: q.id,
    });
  }
  for (const w of wordGroups.flatMap((x) => x.words))
    add({ kind: "word", category: "Word", title: w.word, subtitle: w.text, keywords: [w.long, w.fr, "glossary word definition"].join(" "), word: w.word });
  for (const [word, definition] of ACADEMY_WORDS) {
    add({
      kind: "word",
      category: "Glossary",
      title: word,
      subtitle: definition,
      keywords: definition + " academy word glossary",
      word,
    });
  }

  for (const exercise of Object.values(pyExerciseById ?? {})) {
    if (!exercise?.id || !exercise?.title) continue;
    const module = PY_MODULES.find((m) => m.id === exercise.module);
    add({
      kind: "python",
      category: "Python exercise",
      title: exercise.title,
      subtitle: exercise.goal || module?.title || "Python workspace exercise",
      keywords: [exercise.goal ?? "", module?.title ?? "", module?.summary ?? "", exercise.kind ?? "", "python code exercise workspace"].join(" "),
      lesson: [].concat(exercise.instructions ?? []).filter((x) => typeof x === "string").join(" "),
      action: `py-open-${exercise.id}`,
    });
  }

  for (const id of Object.keys(PROJECT_AFTER)) {
    const t = PRACTICE_TEMPLATES[id] ?? PROJECT_TEMPLATES[id];
    add({ kind: "python", category: "Python project", title: t.label.replace(/^Project \d+ — /, ""), subtitle: PROJECT_GOALS[id], keywords: "guided project several files", lesson: t.files["README.md"], action: `py-pjshow-${id}` });
  }

  for (const e of (pythonNotes ??= pythonReference(PY_MODULES)))
    add({ kind: "note", category: "Python explanation", title: e.title, subtitle: e.text, keywords: e.activity, query: e.title });

  if (atlasUI) {
    for (const item of ATLAS_WORK_ITEMS) {
      if (!item?.id || !item?.title) continue;
      const module = ATLAS_MODULES.find((m) => m.id === item.moduleId);
      add({
        kind: "atlas",
        category: item.kind === "project" ? "ATLAS project" : "ATLAS activity",
        title: item.title,
        subtitle: item.summary || module?.title || "ATLAS HTML/CSS workspace",
        keywords: [item.summary ?? "", item.brief ?? "", module?.title ?? "", module?.summary ?? "", "atlas html css web page layout"].join(" "),
        action: `atlas-open-${item.id}`,
      });
    }
    if (todayData.atlas?.jsAvailable === true) {
      const found = [
        ...ATLAS_JS_MODULE2_WORK_ITEMS.map((item) => [2, "atlas-js-open-activity:", item]),
        ...ATLAS_JS_DOM_WORK_ITEMS.map((item) => [3, "atlas-lesson-open-", item]),
        ...FORMS_COURSES.flatMap(({ module, items, skills }) => items.map((item) => [module, "atlas-forms-open-", item, item.skills.map((id) => skills[id]).join(" ")])),
      ];
      for (const [module, action, item, skills] of found) {
        add({
          kind: "atlas-js",
          category: isPageItem(item) ? "HTML and CSS" : isGitItem(item) ? "Git" : skills ? "JavaScript" : "Experimental JavaScript",
          title: item.title,
          subtitle: item.summary,
          keywords: [item.brief, skills ?? "", item.kind === "project" ? "mini-project project" : "activity", (item.objectives ?? []).join(" "), `atlas ${isPageItem(item) ? "html css web page" : isGitItem(item) ? "git" : "javascript"} module ${module}`].join(" "),
          lesson: (item.concept ?? []).join(" "),
          action: action + item.id,
        });
      }
    }
  }
  return entries;
}

let searchLoadError = "";
async function ensureSearchIndex() {
  if (searchIndexReady) return;
  if (!searchBuildPromise) {
    searchBuildPromise = (async () => {
      try {
        if (atlasUI && !todayData.atlasLoaded) await refreshTodayData();
        await ensurePythonContent();
        if (atlasUI) await ensureAtlasSearchContent();
        searchEntries = buildSearchIndex();
        searchIndexReady = true;
        searchLoadError = "";
      } catch (e) {
        searchLoadError = "Search files could not be loaded: " + (e?.message ?? e);
        searchBuildPromise = null;
        throw e;
      }
    })();
  }
  return searchBuildPromise;
}

function searchResultHtml(entry, index, active) {
  return `<button type="button" class="search-result" role="option" id="search-result-${index}" data-action="search-result" data-search-index="${index}" aria-selected="${active}" tabindex="-1"><span class="tag">${esc(entry.category)}</span><span class="search-result-main"><strong>${esc(entry.title)}</strong><span class="tiny muted">${esc(entry.subtitle)}</span></span></button>`;
}

function renderSearchResults(query = $("globalSearchInput")?.value ?? "") {
  const results = $("globalSearchResults");
  const status = $("globalSearchStatus");
  const input = $("globalSearchInput");
  if (!results || !status) return;
  searchResults = [];
  searchActive = -1;
  if (input) input.removeAttribute("aria-activedescendant");
  results.setAttribute("role", "group"); // a list box without an option is an error for screen readers
  if (!searchIndexReady) {
    status.textContent = searchLoadError ? "Search could not be loaded." : "Preparing the local index.";
    results.innerHTML = searchLoadError
      ? `<div class="search-empty" role="alert" id="searchLoadError"><p>${esc(searchLoadError)}</p>${loadAgainHtml("retry-search-load", searchContentAttempts)}</div>`
      : '<p class="search-empty tiny muted" role="status">Reading the published lessons, exercises, formulas and glossary on this device.</p>';
    return;
  }
  const q = String(query ?? "").trim();
  const qn = searchNormalize(q);
  if (!qn) {
    status.textContent = "Type to search published Academy content.";
    results.innerHTML = `<div class="search-empty"><p><strong>Search published lessons, exercises, formulas, glossary words and pages.</strong></p><p class="tiny muted">Try <button type="button" class="linkish" data-action="search-example" data-query="CAC">CAC</button>, <button type="button" class="linkish" data-action="search-example" data-query="break-even">break-even</button>, <button type="button" class="linkish" data-action="search-example" data-query="percentages">percentages</button>, <button type="button" class="linkish" data-action="search-example" data-query="Python variables">Python variables</button> or <button type="button" class="linkish" data-action="search-example" data-query="Evidence">Evidence</button>.</p><p class="tiny muted">Local only. Your drafts, code, answers, notes, recommendations, histories and backups are never indexed or searched.</p></div>`;
    return;
  }
  const { results: all, also } = searchAcademy(searchEntries, q);
  const limit = 30;
  searchResults = all.slice(0, limit);
  if (!all.length) {
    status.textContent = `No results for “${q}”.`;
    results.innerHTML = `<div class="search-empty" role="status"><p><strong>No matching content.</strong></p><p class="tiny muted">Nothing in the published lessons, exercises, formulas, glossary or pages matches “${esc(q)}”. Try a shorter word, check the spelling, or browse <button type="button" class="linkish" data-action="learn-tab-finance">Learn</button>, <button type="button" class="linkish" data-action="book">Library</button> or <button type="button" class="linkish" data-action="mission">Missions</button>.</p></div>`;
    return;
  }
  status.textContent = `${all.length} result${all.length === 1 ? "" : "s"} for “${q}”${all.length > limit ? ` (showing the first ${limit} ranked matches)` : ""}.${also ? ` Also looked for “${also}”.` : ""}`;
  results.innerHTML = searchResults.map((entry, i) => searchResultHtml(entry, i, false)).join("");
  results.setAttribute("role", "listbox");
  updateSearchActive(-1);
}

function updateSearchActive(index) {
  const input = $("globalSearchInput");
  const results = $("globalSearchResults");
  if (!results) return;
  const buttons = [...results.querySelectorAll(".search-result")];
  searchActive = index >= 0 && index < buttons.length ? index : -1;
  buttons.forEach((b, i) => {
    const selected = i === searchActive;
    b.classList.toggle("active", selected);
    b.setAttribute("aria-selected", String(selected));
  });
  if (input) {
    if (searchActive >= 0) input.setAttribute("aria-activedescendant", `search-result-${searchActive}`);
    else input.removeAttribute("aria-activedescendant");
  }
  if (searchActive >= 0) buttons[searchActive].scrollIntoView?.({ block: "nearest" });
}

async function openGlobalSearch() {
  if (searchOpen) {
    $("globalSearchInput")?.focus();
    return;
  }
  setSavePanelOpen(false);
  searchOpen = true;
  const active = document.activeElement;
  searchReturnFocus = active instanceof HTMLElement && active !== document.body ? active : $("globalSearchBtn");
  const overlay = $("globalSearch");
  const input = $("globalSearchInput");
  if (!overlay || !input) return;
  overlay.hidden = false;
  input.value = "";
  searchEntries = [];
  searchResults = [];
  searchIndexReady = false;
  searchBuildPromise = null;
  searchLoadError = "";
  renderSearchResults("");
  input.focus();
  try {
    await ensureSearchIndex();
  } catch {}
  if (!searchOpen) return;
  renderSearchResults(input.value);
}

function closeGlobalSearch(restoreFocus = true) {
  if (!searchOpen) return;
  searchOpen = false;
  const overlay = $("globalSearch");
  if (overlay) overlay.hidden = true;
  $("globalSearchResults") && ($("globalSearchResults").innerHTML = "");
  if (restoreFocus) {
    const target = searchReturnFocus instanceof HTMLElement && searchReturnFocus.isConnected ? searchReturnFocus : $("globalSearchBtn");
    target?.focus?.();
  }
}

async function activateSearchResult(index) {
  const entry = searchResults[index];
  if (!entry) return;
  closeGlobalSearch(false);
  if (entry.kind === "formula") {
    libraryTab = "formulas";
    go("library", "#search");
    const input = $("search");
    if (input) {
      input.value = entry.query ?? entry.title;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    const list = $("formulaList");
    const target = entry.lessonId ? list?.querySelector(`details[data-lesson="${entry.lessonId}"]`) : list?.querySelector(`details[data-index="${entry.formulaIndex}"]`);
    if (target) {
      if (!target.open) {
        // Reuse the historical summary activation so the existing reference
        // help policy records this consultation exactly like a Library click.
        const summary = target.querySelector("summary");
        if (summary) summary.click();
        else target.open = true;
      }
      target.setAttribute("tabindex", "-1");
      target.focus();
      target.scrollIntoView?.({ block: "nearest" });
    } else input?.focus();
    return;
  }
  if (entry.kind === "note") {
    libraryTab = "python";
    try {
      await ensureLibraryAssets();
    } catch {}
    go("library", "#pythonSearch");
    const input = $("pythonSearch");
    input.value = entry.query;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }
  if (entry.kind === "compare") {
    libraryTab = "compare";
    go("library", "h1");
    const details = document.querySelector(`#compareList [data-question="${entry.question}"]`);
    details.open = true;
    details.querySelector("summary").focus();
    details.scrollIntoView({ block: "start" });
    return;
  }
  if (entry.kind === "word") {
    libraryTab = "words";
    go("library", "h1");
    const rows = [...document.querySelectorAll("#libpanel tr[data-academy-word]")];
    const row = rows.find((r) => r.dataset.academyWord === entry.word);
    if (row) {
      rows.forEach((r) => r.classList.remove("search-hit"));
      row.classList.add("search-hit");
      row.tabIndex = -1;
      row.focus();
      row.scrollIntoView?.({ block: "nearest" });
    }
    return;
  }
  if (entry.kind === "page") return go(entry.route, "h1");
  if (entry.kind === "python" || entry.action?.startsWith("py-")) {
    try {
      await pythonUI?.whenReady?.();
    } catch {}
  }
  if (entry.kind === "atlas" || entry.kind === "atlas-js" || entry.action?.startsWith("atlas-")) {
    try {
      await atlasUI?.whenReady?.();
    } catch {}
  }
  if (entry.action) registry.click(entry.action);
}

function openSearchExample(query) {
  const input = $("globalSearchInput");
  if (!input) return;
  input.value = query;
  renderSearchResults(query);
  input.focus();
}

// Legacy Career path destination: merged visually into Learn's "Your path".
function career() {
  return learnPage();
}
function pathRows(steps) {
  const known = steps.every((step) => step.state !== "loading");
  const next = known ? steps.find((step) => step.state !== "passed") : null;
  let stage = "";
  return steps.map((step) => {
    const head = step.stage === stage ? "" : `<h3>${esc((stage = step.stage))}</h3>`;
    const other = step.company ? ` <span>Case: ${esc(step.company)}, another fictional shop.</span>` : "";
    return `${head}<button class="listrow" type="button" data-action="${esc(step.action)}" data-journey="${esc(step.key ?? step.id)}" data-state="${step.state}"${step === next ? ' aria-current="step"' : ""}><span class="grow"><strong>${esc(step.title)}${step === next ? ' <span class="tag">Next</span>' : ""}</strong><small>${esc(step.why)}</small><small>${esc(step.make)}.${other}</small></span><span class="status">${esc(step.labName)}<span${step.state === "new" ? ' class="status-new"' : ""}> · ${esc(step.text)}</span></span><span aria-hidden="true">›</span></button>`;
  }).join("");
}
function journeySection() {
  const rows = pathRows(journeySteps(todayData, lessonsUI.missionSummaries(), { atlas: Boolean(atlasUI) }));
  return `<div class="section" id="journey"><div class="sectionhead"><h2>Run Harbor &amp; Pine</h2><span class="tag">Optional</span></div><p class="muted">Harbor &amp; Pine is a fictional shop that sells wooden furniture and lamps. Build it, sell, then decide with figures: one project from each step of a company's life. Do them in any order. If one is too hard, its lab teaches what you need first.</p><div class="rows">${rows}</div></div>`;
}
function deliveryCase() {
  const rows = pathRows(journeySteps(todayData, lessonsUI.missionSummaries(), { atlas: Boolean(atlasUI), steps: DELIVERY_CASE }));
  return `<div class="section" id="deliveryCase"><div class="sectionhead"><h2>One question, three labs</h2><span class="tag">Case</span></div><p class="muted">Harbor &amp; Pine offers free delivery from €50. Is it the right limit? Follow one decision from the first calculation to the final advice: by hand, with Python, then with a page for the owner. The same orders are used from start to end. Each step also gives you the figures of the previous one, so you can start anywhere.</p><div class="rows">${rows}</div></div>`;
}
function searchCase() {
  const rows = pathRows(journeySteps(todayData, lessonsUI.missionSummaries(), { atlas: Boolean(atlasUI), steps: SEARCH_CASE }));
  return `<div class="section" id="searchCase"><div class="sectionhead"><h2>From a search to a sale</h2><span class="tag">Case</span></div><p class="muted">People search, see the shop in a list of results, and few open it. Which page deserves the work, and what must change in it? Calculate by hand, read the whole report with Python, repair the page, write your plan, then check what it really changed. You can start anywhere.</p><div class="rows">${rows}</div></div>`;
}
function mondayCase() {
  const rows = pathRows(journeySteps(todayData, lessonsUI.missionSummaries(), { atlas: Boolean(atlasUI), steps: MONDAY_CASE }));
  return `<div class="section" id="mondayCase"><div class="sectionhead"><h2>The report of every Monday</h2><span class="tag">Case</span></div><p class="muted">Someone makes the weekly report again and again, and it takes an hour each time. Do it once in a spreadsheet, write the message to the owner, then write the program that does the rest. The same orders are used from start to end, and you can stop after the second step.</p><div class="rows">${rows}</div></div>`;
}
function opendayCase() {
  const rows = pathRows(journeySteps(todayData, lessonsUI.missionSummaries(), { atlas: Boolean(atlasUI), steps: OPENDAY_CASE }));
  return `<div class="section" id="opendayCase"><div class="sectionhead"><h2>An open day at the workshop</h2><span class="tag">Case</span></div><p class="muted">Harbor &amp; Pine opens its workshop for a day. Repair what people see when the page is shared, name the links so that you know where visitors come from, then count and advise the owner. The calculations use only the first chapter of Finance. You can start anywhere.</p><div class="rows">${rows}</div></div>`;
}
function advertCase() {
  const rows = pathRows(journeySteps(todayData, lessonsUI.missionSummaries(), { atlas: Boolean(atlasUI), steps: ADVERT_CASE }));
  return `<div class="section" id="advertCase"><div class="sectionhead"><h2>An advert that loses money</h2><span class="tag">Case</span></div><p class="muted">The shop pays for 2,000 clicks a week, and almost nobody buys. Repair the page, compare it fairly with the old one, find the searches that waste the money, then answer the owner. The last step needs some Python, and you can stop before it. You can start anywhere.</p><div class="rows">${rows}</div></div>`;
}
// What the page holds, before its forty rows: where to go, how far you are.
function missionsMap() {
  const done = (list, passed) => `${list.filter(passed).length} of ${list.length} done`;
  const path = (steps) => { const all = journeySteps(todayData, lessonsUI.missionSummaries(), { atlas: Boolean(atlasUI), ...(steps ? { steps } : {}) }); return all.some((s) => s.state === "loading") ? "" : done(all, (s) => s.state === "passed"); };
  const uses = (steps) => { const labs = new Set(steps.map((s) => s.lab)); return [["finance", "Finance"], ["python", "Python"], ...(atlasUI ? [["atlas", "ATLAS"]] : [])].filter(([id]) => labs.has(id)).map(([, name]) => name).join(", "); };
  const cases = lessonsUI.missionSummaries();
  const parts = [
    ["journey", "Run Harbor &amp; Pine", "Projects from each lab.", path()],
    ["deliveryCase", "One question, three labs", "Is free delivery from €50 right?", path(DELIVERY_CASE), uses(DELIVERY_CASE)],
    ["searchCase", "From a search to a sale", "Which page should be improved first?", path(SEARCH_CASE), uses(SEARCH_CASE)],
    ["mondayCase", "The report of every Monday", "How do you make it once, for all the weeks?", path(MONDAY_CASE), uses(MONDAY_CASE)],
    ["opendayCase", "An open day at the workshop", "Should the shop do it every month?", path(OPENDAY_CASE), uses(OPENDAY_CASE)],
    ["advertCase", "An advert that loses money", "Shall the shop stop its adverts?", path(ADVERT_CASE), uses(ADVERT_CASE)],
    ["financeMissions", "Missions without code", "A calculator is enough, then you write your advice.", done(cases, (m) => m.finished)],
  ];
  return `<div class="section panel" id="missionsMap"><h2>On this page</h2><ul class="atlas-path">${parts
    .map(([id, name, what, state, labs]) => `<li><button type="button" data-action="missions-goto-${id}"><span>${name}<br><small class="muted">${what}${labs ? ` ${labs}.` : ""}</small></span><span class="tiny muted">${state}</span></button></li>`)
    .join("")}</ul></div>`;
}
function missions() {
  return (
    heading(
      "PRACTICAL WORK",
      "Missions",
      "Practice in realistic business contexts, with support before independent assessment.",
    ) +
    missionsMap() +
    journeySection() +
    deliveryCase() +
    searchCase() +
    mondayCase() +
    opendayCase() +
    advertCase() +
    (lessonsUI.missionRows() ? `<div class="section" id="financeMissions"><h2>Missions without code</h2><p class="muted">No code: a calculator is enough. Each one ends with a short text for the person who decides.</p><div class="rows">${lessonsUI.missionRows()}</div></div>` : "") +
    `<div class="section panel"><span class="tag">Deep work</span><h2 style="margin-top:14px">Should we scale paid acquisition?</h2><p class="muted">Analyze campaign economics and identify evidence required before committing more budget.</p>${btn("Open mission", "professional", true)}</div><div class="notice">The Python lab${atlasUI ? " and ATLAS have projects of their own" : " has projects of its own"}: open ${atlasUI ? "a lab" : "the lab"} from Learn.</div>`
  );
}
function labCatalogPage() {
  const names = registry.available().map((lab) => lab.name);
  const note = names.length === 1
    ? `${names[0]} is the only available laboratory. Other laboratories are planned.`
    : names.length
      ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} are available laboratories. Other laboratories are planned.`
      : "No laboratory is available yet.";
  return (
    heading("EXPLORE", "Laboratories", "Choose a domain to develop through practice.") +
    '<div class="section">' +
    labrows(true) +
    '</div><div class="notice" id="labNote">' + esc(note) + "</div>"
  );
}
const PAGE_LABELS = { today: "Today", learn: "Learn", missions: "Missions", passport: "Passport", library: "Library", backup: "Backup", settings: "Settings", more: "More" };
function render() {
  // A very early tap (theme, menu): start() draws the page asked for, once the
  // saved work is open.
  if (!store) return;
  if (page !== "learn" && learnPythonPreload === "failed") learnPythonPreload = "idle";
  const loadingLab = deferredLabForPage(page);
  const labReady = loadingLab ? (loadingLab === "python" ? pythonRuntime : atlasRuntime) : true;
  const owned = page === "lab-load-error" || (loadingLab && !labReady) ? null : registry.page(page);
  const reviewsPage = page === "review" || page.startsWith("review-item:");
  let html;
  let crumb;
  let activeKey;
  if (page === "lab-load-error") {
    const failedLab = activeErrorLab ?? (labLoadState.atlas.status === "error" ? "atlas" : "python");
    html = labErrorHtml(failedLab, labLoadState[failedLab].error);
    crumb = labLabel(failedLab);
    activeKey = "learn";
  } else if (loadingLab && !labReady) {
    const state = labLoadState[loadingLab];
    if (state.status === "error") {
      activeErrorLab = loadingLab;
      html = labErrorHtml(loadingLab, state.error);
    } else {
      html = loadingLab === "python" && page === "python"
        ? pythonOverviewPreview({ esc, btn, heading, modules: PY_MODULES, parts: PY_PARTS_CATALOG, afterFirstLines: PY_AFTER_FIRST_LINES })
        : loadingLab === "python"
          ? deferredPythonLoadingHtml(page)
          : `<div class="section panel" id="labLoading" role="status" data-lab="${esc(loadingLab)}"><h1>Opening ${esc(labLabel(loadingLab))}…</h1><p class="muted">Loading the ${esc(labLabel(loadingLab))} files only when you open this laboratory.</p></div>`;
      const target = page;
      const loadEpoch = navEpoch;
      void loadDeferredRuntime(loadingLab).then(() => {
        renderWhenPointerFree(() => {
          if (page === target && navEpoch === loadEpoch) renderKeepingFocus();
        });
      }).catch(() => {
        renderWhenPointerFree(() => {
          if (page === target && navEpoch === loadEpoch) {
            activeErrorLab = loadingLab;
            render();
          }
        });
      });
    }
    crumb = labLabel(loadingLab);
    activeKey = "learn";
  } else if (owned) {
    html = page === "review" ? owned.html + otherReviewsHtml() : owned.html;
    crumb = owned.crumb;
    activeKey = reviewsPage ? "today" : "learn";
  } else if (page === "today") {
    html = todayPage();
    crumb = "Today";
    activeKey = "today";
  } else if (page === "learn") {
    if (learnTab === "atlas" && atlasUI && !atlasRuntime) ensureLearnAtlas();
    prepareLearnPython();
    html = learnPage();
    crumb = "Learn";
    activeKey = "learn";
  } else if (page === "missions") {
    html = missions();
    crumb = "Missions";
    activeKey = "missions";
  } else if (page === "passport") {
    html = passport();
    crumb = "Passport";
    activeKey = "passport";
    void ensurePassportSections();
  } else if (page === "library") {
    html = library();
    crumb = "Library";
    activeKey = "library";
    if (!(PY_REFERENCE_CATALOG && (!atlasUI || WEB_REFERENCE_CATALOG)) && !libraryAssetError) {
      void ensureLibraryAssets().then(libraryAssetsLoaded).catch(() => {
        if (page === "library") render();
      });
    }
  } else if (page === "backup") {
    html = backupPage();
    crumb = "Backup";
    activeKey = "backup";
  } else if (page === "settings") {
    html = settingsPage();
    crumb = "Settings";
    activeKey = "settings";
  } else if (page === "more") {
    html = morePage();
    crumb = "More";
    activeKey = "more";
  } else {
    html = todayPage();
    crumb = "Today";
    activeKey = "today";
  }
  const sidebarActive = ["today", "learn", "missions", "passport", "library", "backup", "settings"].includes(activeKey) ? activeKey : "today";
  const mobileActive = reviewsPage || ["library", "backup", "settings", "more"].includes(activeKey) ? "more" : activeKey;
  const navMarkup = navHtml(NAV_ALL, sidebarActive);
  const tabMarkup = tabbarHtml(TABBAR, mobileActive);
  const nav = $("nav");
  const tabbar = $("tabbar");
  const main = $("main");
  // Keep nodes that did not change: an identical refresh leaves focus and an
  // in-progress click targets untouched.
  if (nav._html !== navMarkup) {
    nav.innerHTML = navMarkup;
    nav._html = navMarkup;
  }
  if (tabbar._html !== tabMarkup) {
    tabbar.innerHTML = tabMarkup;
    tabbar._html = tabMarkup;
  }
  // “ATLAS · A title and a paragraph”: on a phone, only the end has room (academy.css).
  const cut = crumb.startsWith("Mission: ") ? 9 : crumb.lastIndexOf(" · ") + 3;
  const where = document.createElement("span");
  where.className = "crumb-lab";
  where.textContent = cut > 2 ? crumb.slice(0, cut) : "";
  $("crumb").replaceChildren(where, cut > 2 ? crumb.slice(cut) : crumb);
  if (main._html !== html) {
    main.innerHTML = html;
    main._html = html;
  }
  if (page === "backup") {
    restoreGlobalImportFileInput();
    showKeepWork();
    if (!keepWork) void refreshKeepWork(keepState());
  }
  scheduleSaveIndicatorUpdate();
}
const definitions = [
  "Average advertising cost per first-time buyer credited to the campaign. Full CAC also includes non-media costs such as salaries and agency fees.",
  "Money left after paying for goods sold. Advertising and overhead still need to be covered.",
  "Cents left per euro of sales after product costs. Dividing by cost instead would give markup.",
  "Revenue credited to ads per euro spent. A high ratio can still hide a loss when product costs are high.",
  "Amount left across the store after product and advertising costs. This cannot isolate the campaign’s contribution.",
];
const keys = [
  "paidMediaCAC",
  "grossProfit",
  "grossMarginRate",
  "roas",
  "grossProfitLessAds",
];
const units = ["€", "€", "%", "×", "€"];
const drafts = { train: {}, pro: {} },
  results = {};
let store, state, returnMode;
let financeBlockedMessage = null;
let exportMetaWriteError = "";
const pending = () => Object.keys(state.pending).length > 0;
const fmtPlain = (n) => String(n);
const fmt = (n) => n.toLocaleString("en-GB", { maximumFractionDigits: 2 });
// Help recorded for an open attempt, plus help seen just before it started.
function supportOf(p) {
  const skills = (p.mode === "train" ? ["paidMediaCAC"] : keys).map((k) => metricSkill[k]);
  const start = Date.parse(p.startedAt);
  const before = state.helpEvents
    .filter(
      (e) =>
        e.attemptId === null &&
        e.skills.some((k) => skills.includes(k)) &&
        start - Date.parse(e.at) >= 0 &&
        start - Date.parse(e.at) <= POLICY.exposureWindowMinutes * 60000,
    )
    .map((e) => e.label + " (just before)");
  return [...before, ...helpOf(state, p.id).map((e) => e.label)];
}
function calculator() {
  return `<details><summary>Calculator</summary><form id="calc">
 <label>First number<input class="field" name="left"></label>
 <label>Operation<select class="field" name="op">${["÷", "×", "+", "−"].map((op) => `<option>${op}</option>`).join("")}</select></label>
 <label>Second number<input class="field" name="right"></label>
 <button class="btn">Calculate</button> <output aria-live="polite"></output><p class="tiny muted" id="calcExact"></p><button type="button" class="btn" data-action="calc-reuse" hidden>Use as first number</button></form></details>`;
}
// Back from the Library to the session of this visit, else to the exercise
// opened last.
function resume() {
  const open = financeCandidates().filter((c) => c.key.startsWith("pending:")).sort((a, b) => (a.at < b.at ? 1 : -1))[0];
  const back = returnMode ? btn("← Return to session", "mode-" + returnMode) : open ? btn(open.action.startsWith("mode-") ? "← Return to session" : `← Return to ${open.title}`, open.action) : "";
  return `<div class="actions">${back}</div>
 ${pending() ? '<p class="notice" id="aid" role="status">Opening a formula is recorded as using a reference, and its worked example as guidance, for that metric only. The calculator is never counted.</p>' : ""}`;
}
function feedback(result, d) {
  const v = calculate(d);
  const expressions = [
    d.adSpend + " ÷ " + d.newCustomers,
    d.revenue + " − " + d.cogs,
    v.grossProfit + " ÷ " + d.revenue + " × 100",
    d.attributedRevenue + " ÷ " + d.adSpend,
    v.grossProfit + " − " + d.adSpend,
  ];
  return `<div class="explain" id="review" tabindex="-1"><h2>${score(result.attempt)}/${result.items.length} correct · ${attemptLabel(state, result.attempt)}</h2>
 ${result.items
   .map((item) => {
     const i = keys.indexOf(item.key);
     return `<p><strong>${formulas[i][0]} · ${item.status}</strong><br>Your answer: ${item.answer} ${units[i]}. ${coach(item, d)}<br>${expressions[i]} ≈ ${item.expected.toFixed(2)} ${units[i]}<br>${definitions[i]}</p>`;
   })
   .join("")}
 <p>${mode === "train" ? "Compare this cost per buyer with contribution per buyer before ads. Revenue alone cannot tell you whether acquisition pays back." : v.grossProfitLessAds < 0 ? "Store gross profit cannot cover ads this month. Check product costs and attribution before increasing spend." : "Covering ads at store level does not prove that the next euro of ad spend will pay back."}</p></div>
 <div class="actions">${btn("Retry this case", "retry")}${btn("New case →", "next", true)}</div>`;
}
function practice(train) {
  const d = scenario(state, mode),
    r = results[mode],
    p = state.pending[mode];
  drafts[mode] = { ...(p && answers.of(mode, p.id)), ...drafts[mode] };
  const rows = [
    ["Net revenue", d.revenue],
    ["Cost of goods sold", d.cogs],
    ["Ad-attributed revenue", d.attributedRevenue],
    ["Advertising spend", d.adSpend],
    ["Ad-attributed new customers", d.newCustomers],
  ];
  const hints = [
    "Think in euros per first-time buyer. Ignore repeat orders and keep both figures in the same month.",
    "Paid-media CAC = advertising spend ÷ ad-attributed new customers.",
    `€${fmt(d.adSpend)} ÷ ${d.newCustomers} ≈ €${round2(calculate(d).paidMediaCAC).toFixed(2)} per buyer. Round only after dividing.`,
  ];
  return `${d.simulated ? `<p class="notice tiny">Simulated ${esc(d.label.toLowerCase())}. The figures are consistent with each other but come from teaching assumptions, not sector statistics.</p>` : ""}<p class="tiny muted">${d.id} · One month · Fictional data. Attribution assigns credit and cannot establish incremental sales.</p>
 <div class="data">${rows
   .slice(train ? 3 : 0)
   .map(
     ([label, n]) =>
       `<div class="datum"><small>${label}</small><strong>${label.endsWith("customers") ? "" : "€"}${fmt(n)}</strong></div>`,
   )
   .join("")}</div>
 ${
   r
     ? feedback(r, d)
     : `<p class="tag">Counts as: ${pendingLabel(state, p, (train ? ["paidMediaCAC"] : keys).map((k) => metricSkill[k]))}${supportOf(p).length ? " · " + esc(supportOf(p).join(", ")) : ""}</p>
 <p class="muted tiny">Round to two decimal places. Use a dot or comma, no thousands separators. A unit is optional (€, %, ×) but must match the metric. Hints, lessons and formulas are recorded for the metric they cover. The calculator is never counted.</p>
 <form id="answers">${(train ? [0] : [1, 2, 0, 3, 4]).map((i) => `<label><strong>${formulas[i][0]} (${units[i]})</strong><input class="field" name="${keys[i]}" autocomplete="off" maxlength="24" value="${esc(drafts[mode][keys[i]] ?? "")}"></label>`).join("")}
 <p role="alert" id="error"></p><button class="btn primary">${train ? "Check answer" : "Submit calculations"}</button></form><div class="actions">${btn("Skip to new case", "next")}</div>
 ${
   train
     ? `<div class="actions">${btn(["I need a hint", "Show formula", "Show calculation", "Review example"][p.hint], "hint")}</div>
 ${
   p.hint
     ? `<div class="explain" tabindex="-1" id="hint">${hints
         .slice(0, p.hint)
         .map((text, i) => `<p><strong>Hint ${i + 1}</strong> · ${text}</p>`)
         .join("")}${btn("Back to answer","answer-focus")}</div>`
     : ""
 }`
     : ""
 }`
 }
 ${
   train
     ? ""
     : `<h2>Budget decision</h2><p>Would you double ad spend? Cite two KPIs, explain one limitation and propose a test. Your recommendation is for human review only.</p>
 <label>Your recommendation<textarea class="field" id="decision" data-unsent="${esc(d.id)}" rows="5" maxlength="4000">${esc(drafts.pro.note ?? recommendation(state, d.id) ?? "")}</textarea></label>
 ${btn("Save recommendation", "note")}<p role="status" id="saved"></p>
 <p class="tiny muted" id="recommendationDraftNotice" role="note">Unsaved edits stay in this tab only. If the page reloads, you can bring them back here; closing the tab discards them. Save recommendation stores them on this device and in backups.</p>${offerHtml(d.id, recommendation(state, d.id) ?? "")}
 <details><summary>Self-review checklist</summary>${["Did I connect the figures to a specific budget choice?", "Did I distinguish store results from attributed sales and acknowledge missing costs?", "Did I request retention and marginal acquisition data?", "Did I propose a holdout test and a threshold for scaling?"].map((q) => `<p><label><input type="checkbox"> ${q}</label></p>`).join("")}</details>`
 }`;
}
// First what is shown, then the rest on request: the full tables hold over 300 rows.
let passportAll = false;
// The latest results first; the rest is folded, or the page grows without end.
const HISTORY_SHOWN = 20;
function practiceHistory() {
  const rows = state.attempts
    .slice()
    .reverse()
    .map(
      (a) =>
         `<p>${longDate(a.at)} · ${a.mode === "exercise" ? esc(lessonById[a.lessonId]?.title ?? a.lessonId) : a.legacy && a.legacy.mode === null ? "Finance v1" : a.mode === "train" ? "CAC · Training" : "CAC · Deep work"} · ${esc((a.mode === "exercise" && itemOf(a.lessonId, a.itemId)?.title) || a.caseId)} · ${score(a)}/${a.skills.length} · ${attemptLabel(state, a)}${helpOf(state, a.id).length ? " · support used: " + esc(helpOf(state, a.id).map((e) => e.label).join(", ")) : ""}</p>`,
    );
  const older = rows.slice(HISTORY_SHOWN);
  return (rows.slice(0, HISTORY_SHOWN).join("") || "No completed attempts yet.") + (older.length ? `<details id="olderPractice"><summary>${countText(older.length, "older result")}</summary>${older.join("")}</details>` : "");
}
// Three labs, one list. Same rule as Today: no JavaScript exercise is offered
// while its engine is not available.
function reworkList() {
  const { python, atlas } = todayData;
  const finance = (Array.isArray(state?.attempts) ? state.attempts : []).map((a) => {
    const lesson = lessonById[a.lessonId];
    if (a.mode === "exercise") return lesson && itemOf(a.lessonId, a.itemId) && { key: `${a.lessonId}|${itemDone(a.itemId)}`, lab: "Finance & Analytics", title: [lesson.title, itemOf(a.lessonId, a.itemId).title].filter(Boolean).join(" · "), action: `l-item-${a.lessonId}|${itemDone(a.itemId)}`, at: a.at, ok: solved(a) };
    return ["train", "pro"].includes(a.mode) && { key: a.mode, lab: "Finance & Analytics", title: `Customer acquisition cost · ${a.mode === "train" ? "Training" : "Deep work"}`, action: "mode-" + a.mode, at: a.at, ok: solved(a) };
  });
  const py = (Array.isArray(python?.attempts) ? python.attempts : []).map((a) => pyExerciseById[a?.exerciseId] && { key: "py:" + a.exerciseId, lab: "Python", title: pyExerciseById[a.exerciseId].title, action: "py-open-" + a.exerciseId, at: a.at, ok: Boolean(a.ok) });
  const html = (atlas?.htmlAttempts ?? []).map((a) => atlasWorkItem(a.activityId) && { key: "atlas:" + a.activityId, lab: "ATLAS · Web development", title: atlasWorkItem(a.activityId).title, action: "atlas-open-" + a.activityId, at: a.at, ok: a.passed });
  const js = readyJsModules(atlas).flatMap((m) => m.items).map((i) => ({ key: "atlas:" + i.id, lab: "ATLAS · Web development", title: i.title, action: i.action, at: i.attemptAt, ok: i.lastPassed }));
  return toRework([...finance, ...py, ...html, ...js].filter((r) => r && isoDate(r.at)));
}
const REWORK_SHOWN = 5;
function reworkHtml() {
  const rows = reworkList().map((r) => `<button class="listrow" type="button" data-action="${esc(r.action)}"><span class="grow"><strong>${esc(r.title)}</strong><small>${esc(r.lab)} · ${longDate(r.at)}</small></span></button>`);
  if (!rows.length) return "";
  const older = rows.slice(REWORK_SHOWN);
  return `<div class="section" id="passportRework"><h2>Work on these again</h2><p class="muted tiny">Your latest result on these exercises is not complete yet. An exercise leaves the list when you pass it.</p><div class="rows">${rows.slice(0, REWORK_SHOWN).join("")}</div>${older.length ? `<details><summary>${countText(older.length, "older exercise")}</summary><div class="rows">${older.join("")}</div></details>` : ""}</div>`;
}
function passport() {
  const loadProblems = [
    labLoadState.python.status === "error" ? { lab: "python", error: labLoadState.python.error } : null,
    atlasUI && labLoadState.atlas.status === "error" ? { lab: "atlas", error: labLoadState.atlas.error } : null,
  ].filter(Boolean);
  const loadNotice = loadProblems.length
    ? `<div class="notice" id="passportLoadError" role="alert"><strong>Some passport sections could not be loaded.</strong>${loadProblems.map((p) => `<p>${esc(p.error)} ${btn("Try again", "retry-load-lab-" + p.lab)}</p>`).join("")}</div>`
    : "";
  const pyPassportStatus = pythonSaveStatus();
  const pyPassportStorageIssue = pyPassportStatus.primaryAvailable === false || pyPassportStatus.completeness === "unknown" || pyPassportStatus.completeness === "unreadable" || pyPassportStatus.completeness === "unresolved";
  const pythonStorageNotice = pyPassportStorageIssue
    ? `<p class="notice" id="passportPythonStorageNotice" role="status"><strong>Python workspace progress is not confirmed complete:</strong> ${esc(pyPassportStatus.text || "Python storage is unavailable.")} It is not shown as an empty or never-started profile.</p>`
    : "";
  const sections = registry.passportSections().map(({ lab, html }) => {
    const rows = html.match(/data-practised="(?:true|false)"(?! data-group)/g) ?? [];
    return { lab, html: cardTables(html), total: rows.length, practised: rows.filter((r) => r.includes("true")).length };
  });
  const summary = sections.map((s) => `<li><button type="button" data-action="passport-goto-${esc(s.lab.id)}"><span>${esc(s.lab.name)}</span><span class="tiny muted">${s.practised} skill${s.practised === 1 ? "" : "s"} practised</span></button></li>`).join("");
  const labs = sections.map((s) => `<div id="passport-${esc(s.lab.id)}">${s.practised || !s.total ? s.html : s.html.replace("</h2>", '</h2><p class="passport-empty">No skill practised yet. Pass an exercise and it appears here.</p>')}</div>`).join("");
  return (
    heading(
      "COMPETENCY RECORD",
      "Skill passport",
      "Local practice only. Mobile knowledge is not synced. Results do not certify professional mastery.",
    ) +
    loadNotice +
    pythonStorageNotice +
    `${sections.some((x) => x.practised) || pyPassportStorageIssue ? "" : `<div class="section" id="passportStart"><p>Your first exercise puts your first skill here. A few minutes are enough.</p>${todayStartCard("h2")}</div>`}<div class="section panel" id="passportSummary"><h2>Your skills</h2><ul class="atlas-path">${summary}</ul><label class="check"><input type="checkbox" id="passportAll"${passportAll ? " checked" : ""}> Also show the skills not practised yet</label></div>${reworkHtml()}<div id="passportLabs"${passportAll ? "" : ' class="only-practised"'}>${labs}</div>` +
    ` <div class="section panel" id="financeBackup"><div class="sectionhead"><h2>Finance backup (advanced)</h2>${btn("Export Finance data only", "export")}</div>
 <p class="muted tiny">This Finance-only backup keeps your Finance &amp; Analytics progress, attempts, help, notes, simulator games and theme preference, including Finance saves that could not be read. It does not include Python work. To save everything, use Backup in the navigation. Importing adds what is missing and never replaces what you already have.</p>
 <label class="tiny">Restore or merge a Finance backup <input type="file" id="importFile" accept=".json,application/json"></label>
 <div id="importPreview" role="status">${importView()}</div></div>
 <div class="section panel"><div class="sectionhead"><h2>Practice history</h2></div><p class="muted tiny">Finance &amp; Analytics only. The other labs keep the results of each exercise on its own page.</p>
 ${practiceHistory()}
 ${Object.entries(recommendations(state))
   .map(
     ([id, n]) =>
       `<details><summary>Recommendation · ${esc(lessonById[id.split("@")[0]]?.title ?? id)}</summary><p>${esc(n)}</p></details>`,
   )
   .join("")}</div>`
  );
}
const lessonsUI = createLessonsUI({
  esc,
  btn,
  heading,
  calculator: () => calculator(),
  state: () => state,
  save: () => store.save(),
  blocked: () => store.blocked(),
  go: (target, focus) => go(target, focus),
  openWorkspace: (m = "learn") => {
    // A review opens a fresh case: never show the previous correction.
    if (m !== "learn") delete results[m];
    setMode(m);
  },
});
const PAGE_ALIASES = { home: "today", skill: "passport", book: "library", mission: "missions", route: "learn", lab: "learn" };
function go(target, focus = "h1") {
  const from = page;
  rememberWorkLocation();
  navEpoch++;
  target = PAGE_ALIASES[target] ?? target;
  if (target !== "lab-load-error") {
    labRetryNotice = null;
    // A later visit to a lab is a new request, even if its module still fails.
    labFailure.python = null;
    labFailure.atlas = null;
  }
  if (savePanelOpen) setSavePanelOpen(false);
  // Leaving a workspace screen flushes its bounded pending draft first, so
  // changing screen never drops typed work and Today reads the latest facts.
  const pendingFlush = [];
  if (from && from !== target) {
    if (from.startsWith("atlas") && atlasUI?.flushPendingForGlobal) {
      try {
        pendingFlush.push(Promise.resolve(atlasUI.flushPendingForGlobal()).catch(() => {}));
      } catch {}
    }
    if (from.startsWith("python") && pythonUI?.flushPending) {
      try {
        pendingFlush.push(Promise.resolve(pythonUI.flushPending()).catch(() => {}));
      } catch {}
    }
  }
  page = target;
  render();
  if (["today", "learn", "missions", "passport"].includes(target)) {
    if (pendingFlush.length) Promise.allSettled(pendingFlush).then(() => refreshTodayData(true));
    else refreshTodayData(true);
  }
  // Not every page has the element that was asked for: the title is always there.
  const el = document.querySelector(focus) ?? document.querySelector("#main h1");
  if (el) {
    if (!el.matches("button,input")) el.tabIndex = -1;
    el.focus();
    // Taller than the screen, it is read from its first line.
    if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  }
  // WebKit does not always scroll to a focused title.
  if (focus === "h1" || el?.matches("h1")) window.scrollTo(0, 0);
}
// The Light lesson reveals the method step by step: step 0 is context only,
// step 1 shows the formula (a reference), steps 2–3 solve an example
// (guidance). Help is recorded only once it is actually on screen.
function lessonSeen() {
  if (step >= 1) help(state, "definition", [metricSkill.paidMediaCAC], "lesson formula");
  if (step >= 2) help(state, "worked-example", [metricSkill.paidMediaCAC], "worked lesson");
}
function setMode(m) {
  if (!["learn", "train", "pro"].includes(m)) return;
  mode = m;
  session = ["learn", "train", "pro"].indexOf(m);
  returnMode = m;
  if (m === "learn") lessonSeen();
  else if (!results[m]) begin(state, m);
  store.save();
  go("workspace");
}
function note() {
  const id = scenario(state, "pro").id;
  if (drafts.pro.note !== undefined) saveNote(state, id, drafts.pro.note);
  return store.save();
}
let importing = null,
  importResult = "",
  restoreSessionChoice = false;
let globalImport = null,
  globalPreviewError = "",
  globalBusy = false,
  backupStatusText = "",
  backupStatusKind = "status",
  globalOutcome = null,
  journalConflict = null;
function importView() {
  if (!importing) return importResult;
  if (importing.error) return `<p class="notice">${esc(importing.error)}</p>`;
  const { preview, parsed } = importing;
  const conflicts = preview.conflicts.length + parsed.internalConflicts.length;
  return `<div class="notice"><p><strong>${preview.added} new record${preview.added === 1 ? "" : "s"}</strong> to add${preview.extended ? ` · ${preview.extended} game${preview.extended === 1 ? "" : "s"} continued further in the file` : ""} · ${preview.duplicates} already here${conflicts ? ` · ${conflicts} conflict${conflicts === 1 ? "" : "s"}: your current version will be kept` : ""}${parsed.unreadable.length ? ` · ${parsed.unreadable.length} unreadable part${parsed.unreadable.length === 1 ? "" : "s"} left in the file` : ""}.</p>
 ${parsed.session || Object.keys(parsed.prefs).length ? `<label class="tiny"><input type="checkbox" id="restoreSession"${restoreSessionChoice ? " checked" : ""}> Also restore where I was: case numbers, open exercises (if none is open here) and theme</label>` : ""}
 <div class="actions">${store.blocked() ? "<span class=\"tiny\">Import is unavailable while saving is disabled.</span>" : btn("Import " + (preview.added + (preview.extended ?? 0)), "import-confirm", true)}${btn("Cancel", "import-cancel")}</div></div>`;
}
function recovery() {
  const keys = store.unreadable();
  if (!keys.length) return "";
  return `<div class="actions">${btn("Download a backup", "export")}${btn("Set the unreadable save aside…", "aside-ask")}</div><p class="tiny" id="asideText" hidden>The unreadable data is copied to a separate place in this browser, kept in your backups, and you continue with everything that can still be read. Nothing is deleted. ${btn("Set aside and continue", "aside-confirm", true)}</p>`;
}
function prefStorage() {
  try {
    return window.localStorage;
  } catch {
    throw Error("Browser storage is unavailable.");
  }
}
function downloadText(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function download(at = new Date().toISOString()) {
  const bundle = exportBundle(store.raw(), store.unreadable().length ? null : state, at);
  downloadText(`skilltrail-academy-backup-${bundle.exportedAt.slice(0, 10)}.json`, JSON.stringify(bundle, null, 1));
  return bundle;
}


// ---------- Lot 4 — last backup download dates (additive device metadata) ----------
// Stored separately from pedagogical data and never embedded in any backup
// format. A date means "the browser download was initiated", nothing about
// disk persistence.
function parseValidDate(value) {
  if (typeof value !== "string") return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}
function readExportMetadata() {
  let raw;
  try {
    raw = localStorage.getItem(DEVICE_KEYS.lastExport);
  } catch {
    return { readable: false, schemaOk: false, scopes: {}, invalidScopes: {}, quality: {}, confirmed: {}, completeScopes: {}, problem: "Browser storage is unavailable; last backup download dates cannot be read or saved on this device." };
  }
  if (!raw) return { readable: true, schemaOk: true, scopes: {}, invalidScopes: {}, quality: {}, confirmed: {}, completeScopes: {}, problem: "" };
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { readable: true, schemaOk: false, scopes: {}, invalidScopes: {}, quality: {}, confirmed: {}, completeScopes: {}, problem: "The stored last backup download date is unreadable; no date is shown." };
  }
  if (!parsed || parsed.schema !== LAST_EXPORT_SCHEMA || parsed.version !== LAST_EXPORT_VERSION || !parsed.downloads || typeof parsed.downloads !== "object" || Array.isArray(parsed.downloads)) {
    return { readable: true, schemaOk: false, scopes: {}, invalidScopes: {}, quality: {}, confirmed: {}, completeScopes: {}, problem: "The stored last backup download date has an unexpected format; no date is shown." };
  }
  const now = Date.now();
  const scopes = {};
  const invalidScopes = {};
  for (const scope of Object.keys(EXPORT_SCOPE_LABELS)) {
    const value = parsed.downloads[scope];
    if (value == null) continue;
    const ms = parseValidDate(value);
    if (ms == null) invalidScopes[scope] = "invalid";
    else if (ms > now + 5 * 60 * 1000) invalidScopes[scope] = "future";
    else scopes[scope] = new Date(ms).toISOString();
  }
  const quality = {};
  if (parsed.quality && typeof parsed.quality === "object" && !Array.isArray(parsed.quality)) {
    for (const scope of Object.keys(EXPORT_SCOPE_LABELS)) {
      const q = parsed.quality[scope];
      if (!q || typeof q !== "object" || Array.isArray(q)) continue;
      quality[scope] = {
        complete: q.complete === true,
        caveats: Array.isArray(q.caveats) ? q.caveats.filter((x) => typeof x === "string").map((x) => x.slice(0, 500)).slice(0, 20) : [],
      };
    }
  }
  const confirmed = {};
  if (parsed.confirmed && typeof parsed.confirmed === "object" && !Array.isArray(parsed.confirmed)) {
    for (const scope of Object.keys(EXPORT_SCOPE_LABELS)) {
      const ms = parseValidDate(parsed.confirmed[scope]);
      if (ms != null && ms <= now + 5 * 60 * 1000) confirmed[scope] = new Date(ms).toISOString();
    }
  }
  const completeScopes = {};
  for (const scope of Object.keys(EXPORT_SCOPE_LABELS)) {
    if (confirmed[scope]) completeScopes[scope] = confirmed[scope];
    else if (scopes[scope] && quality[scope]?.complete === true) completeScopes[scope] = scopes[scope];
    // Older metadata with a date only has unknown completeness: keep the date
    // visible but never promote it to a confirmed complete backup.
  }
  const problem = Object.keys(invalidScopes).length ? "A stored backup-download date is invalid or in the future; it is ignored and never used for a reminder." : "";
  return { readable: true, schemaOk: true, scopes, invalidScopes, quality, confirmed, completeScopes, problem };
}
function exportScopeCaveats(scope) {
  const caveats = [];
  const hasFinance = ["globalV1", "globalV2", "financeNative"].includes(scope);
  const hasPython = ["globalV1", "globalV2", "pythonNative"].includes(scope);
  const hasAtlas = ["globalV2", "atlasNative"].includes(scope);
  if (hasFinance) {
    if (!store) caveats.push("Finance storage is not open, so current Finance work is not confirmed.");
    else {
      if (!tabWritable) caveats.push("Finance is read-only in this tab (another tab is active or browser locks are unavailable); unsaved Finance changes are not in the file.");
      else if (store.blocked()) caveats.push("Finance saving is disabled (" + (financeBlockedMessage || "storage error") + "); unconfirmed Finance changes are not in the file.");
      if (store.unreadable().length) caveats.push("Finance has unreadable saved parts; only the raw saved data is included.");
    }
    if (financeHasUnsavedDrafts()) caveats.push("Finance has unsaved answers, notes or drafts kept only in this tab's memory; they are not in the file.");
  }
  if (hasPython) {
    const ps = pythonSaveStatus();
    if (ps.state !== "saved") {
      caveats.push(ps.primaryAvailable === false
        ? "Python workspace is not confirmed complete (" + ps.text + "); this export cannot be presented as a complete backup of Python progress."
        : "Python workspace is not confirmed saved (" + ps.text + "); current unconfirmed Python changes may not be in the file.");
    } else if (ps.completeBackupPossible === false || (ps.completeness !== undefined && ps.completeness !== "complete")) {
      caveats.push("Python workspace completeness could not be confirmed; this export cannot be presented as a complete backup of Python progress.");
    }
  }
  if (hasAtlas) {
    const as = atlasSaveStatus();
    if (as.state !== "saved") caveats.push("ATLAS is not confirmed saved (" + as.text + "); current unconfirmed ATLAS changes may not be in the file.");
  }
  return caveats;
}
function assessExportScope(scope) {
  const caveats = exportScopeCaveats(scope);
  return { complete: caveats.length === 0, caveats };
}
function recordExportDownload(scope, assessment = null) {
  if (!Object.prototype.hasOwnProperty.call(EXPORT_SCOPE_LABELS, scope)) return false;
  const at = new Date().toISOString();
  const parsed = readExportMetadata();
  const downloads = { ...(parsed.readable && parsed.schemaOk ? parsed.scopes : {}), [scope]: at };
  const quality = { ...(parsed.readable && parsed.schemaOk ? parsed.quality : {}) };
  const confirmed = { ...(parsed.readable && parsed.schemaOk ? parsed.confirmed : {}) };
  // Legacy dates without quality/confirmed remain legacy dates in downloads;
  // they are never seeded into confirmed by a later unrelated export.
  const verdict = assessment || assessExportScope(scope);
  quality[scope] = { complete: verdict?.complete === true, caveats: Array.isArray(verdict?.caveats) ? verdict.caveats.filter((x) => typeof x === "string").map((x) => x.slice(0, 500)).slice(0, 20) : [] };
  if (quality[scope].complete) confirmed[scope] = at;
  exportMetaWriteError = "";
  let ok = false;
  try {
    localStorage.setItem(DEVICE_KEYS.lastExport, JSON.stringify({ schema: LAST_EXPORT_SCHEMA, version: LAST_EXPORT_VERSION, downloads, quality, confirmed }));
    ok = true;
  } catch {
    exportMetaWriteError = "The download started, but its last-download date could not be saved on this device.";
  }
  scheduleSaveIndicatorUpdate();
  return ok;
}
function latestExportEntry(scopes, keys) {
  let best = null;
  for (const key of keys) {
    const at = scopes?.[key];
    const ms = parseValidDate(at);
    if (at && ms != null && (!best || ms > best.ms)) best = { scope: key, at, ms };
  }
  return best;
}
function exportAgeDays(at) {
  const ms = parseValidDate(at);
  return ms == null ? null : Math.max(0, Math.floor((Date.now() - ms) / 86_400_000));
}
function formatExportDate(at) {
  const ms = parseValidDate(at);
  if (ms == null) return "";
  return new Date(ms).toISOString().slice(0, 16).replace("T", " ") + " UTC";
}
function globalCompleteExportEntry(info = readExportMetadata()) {
  if (!info.readable || !info.schemaOk) return null;
  const atlasAvailable = backupSectionPresence().atlas;
  return latestExportEntry(info.completeScopes, atlasAvailable ? ["globalV2"] : ["globalV1", "globalV2"]);
}
function firstBackupMissing() {
  const info = readExportMetadata();
  if (!info.readable || !info.schemaOk) return false;
  const checked = (state?.attempts?.length ?? 0) + (todayData.python?.attempts?.length ?? 0) + (todayData.atlas?.checkedCount ?? 0);
  return firstBackupDue({ checked, downloads: { ...info.scopes, ...info.invalidScopes } });
}
function backupReminderInfo() {
  const info = readExportMetadata();
  if (!info.readable || !info.schemaOk) return null;
  const atlasAvailable = backupSectionPresence().atlas;
  const complete = globalCompleteExportEntry(info);
  if (complete) {
    const days = exportAgeDays(complete.at);
    if (days != null && days >= 7) {
      const scopeText = complete.scope === "globalV2"
        ? "global version 2 complete backup" + (atlasAvailable ? ", including ATLAS" : "")
        : "global version 1 compatibility backup" + (atlasAvailable ? "" : "; ATLAS is unavailable in this mode and is not included");
      return { due: true, days, scope: complete.scope, at: complete.at, text: `Last backup download initiated ${days} days ago (${scopeText}). Later changes are not in that file.` };
    }
  } else if (atlasAvailable && info.completeScopes.globalV1) {
    const days = exportAgeDays(info.completeScopes.globalV1);
    if (days != null && days >= 7) {
      return { due: true, days, scope: "globalV1", at: info.completeScopes.globalV1, incompleteOnly: true, text: `Only a global version 1 compatibility backup download was initiated ${days} days ago: it excludes ATLAS. No complete backup including ATLAS is recorded on this device. Later changes are not in that file.` };
    }
  }
  return null;
}
function lastExportPanelHtml() {
  const info = readExportMetadata();
  const atlasAvailable = backupSectionPresence().atlas;
  const complete = globalCompleteExportEntry(info);
  const reminder = backupReminderInfo();
  const rows = [];
  if (info.readable && info.schemaOk) {
    for (const [scope, label] of Object.entries(EXPORT_SCOPE_LABELS)) {
      if (scope === "globalV2" && !atlasAvailable) {
        rows.push(`<li data-export-scope="${scope}"><strong>${esc(label)}:</strong> cannot be produced in this mode because ATLAS is unavailable. ${info.scopes[scope] ? "A previous download was initiated " + esc(formatExportDate(info.scopes[scope])) + "." : "Not recorded on this device."}</li>`);
        continue;
      }
      if (scope === "atlasNative" && !atlasAvailable) {
        rows.push(`<li data-export-scope="${scope}"><strong>${esc(label)}:</strong> unavailable in this mode (ATLAS gate not enabled).</li>`);
        continue;
      }
      if (info.invalidScopes[scope]) {
        rows.push(`<li data-export-scope="${scope}" data-export-invalid="${esc(info.invalidScopes[scope])}"><strong>${esc(label)}:</strong> stored date is ${info.invalidScopes[scope] === "future" ? "in the future" : "invalid"} — not used.</li>`);
      } else if (info.scopes[scope]) {
        const q = info.quality?.[scope];
        let qualityText = "";
        if (q) {
          qualityText = q.complete
            ? ' <span data-export-quality="complete">Confirmed complete in its announced scope.</span>'
            : ` <span data-export-quality="incomplete">Not a confirmed complete backup of current work${q.caveats.length ? ": " + esc(q.caveats.join(" ")) : ""}.</span>`;
          const oldComplete = info.completeScopes?.[scope];
          if (!q.complete && oldComplete && oldComplete !== info.scopes[scope]) qualityText += ` Last confirmed complete in this scope: ${esc(formatExportDate(oldComplete))}.`;
        } else {
          qualityText = ' <span data-export-quality="unknown">Completeness unknown — this older date is kept but it is not counted as a confirmed complete backup.</span>';
        }
        rows.push(`<li data-export-scope="${scope}"><strong>${esc(label)}:</strong> ${esc(formatExportDate(info.scopes[scope]))} (initiated ${exportAgeDays(info.scopes[scope])} day${exportAgeDays(info.scopes[scope]) === 1 ? "" : "s"} ago)${qualityText}</li>`);
      } else {
        rows.push(`<li data-export-scope="${scope}"><strong>${esc(label)}:</strong> not recorded on this device.</li>`);
      }
    }
  }
  const latestGlobal = latestExportEntry(info.scopes, ["globalV1", "globalV2"]);
  const latestGlobalQuality = latestGlobal ? info.quality?.[latestGlobal.scope] : null;
  const incompleteLatest = Boolean(latestGlobal && latestGlobalQuality && !latestGlobalQuality.complete);
  const legacyLatest = Boolean(latestGlobal && !latestGlobalQuality);
  const summary = !info.readable || !info.schemaOk
    ? ""
    : complete
      ? `Last complete global backup download initiated: ${esc(formatExportDate(complete.at))} (${complete.scope === "globalV2" ? "global version 2" : "global version 1 compatibility"}). Later changes are not in that file.`
      : atlasAvailable && info.completeScopes?.globalV1 && !incompleteLatest && !legacyLatest
        ? `Last global download was a version 1 compatibility backup (${esc(formatExportDate(info.completeScopes.globalV1))}), which excludes ATLAS. No complete backup including ATLAS is recorded on this device.`
        : incompleteLatest
          ? `No complete global backup download is confirmed on this device yet. The latest global download (${esc(formatExportDate(latestGlobal.at))}) was initiated, but it was not a confirmed complete backup of current work.`
          : legacyLatest
            ? "No complete global backup download is recorded on this device yet. The latest global download date is from older metadata with unknown completeness and is not counted as a confirmed complete backup."
            : "No complete global backup download is recorded on this device yet.";
  return `<div class="section panel card" id="lastBackupPanel" data-export-meta-state="${info.readable && info.schemaOk ? "ok" : "problem"}">
    <h2>Last backup download initiated</h2>
    <p id="lastBackupSummary">${summary}</p>
    ${exportMetaWriteError ? `<p class="notice" id="exportMetaWriteError" role="status">${esc(exportMetaWriteError)}</p>` : ""}
    ${!info.readable || !info.schemaOk || info.problem ? `<p class="notice" id="lastBackupMetaProblem" role="status">${esc(info.problem)}</p>` : ""}
    ${reminder ? `<p class="notice" id="backupAgeReminder" role="status">${esc(reminder.text)}</p>` : ""}
    <h3>Every kind of file, and what these dates mean</h3>
    ${referenceBox("Backup dates", `<p class="tiny muted">This is the date the browser download was started for each scope — not proof that a file was written to disk, where it was saved, or that it is still present. Changes made after that download are not in that file. These dates are stored only on this device in a separate local preference and are not part of any backup format.</p>${info.readable && info.schemaOk ? `<ul class="tiny" id="lastBackupScopes">${rows.join("")}</ul>` : ""}`)}
  </div>`;
}

// ---------- Central Backup page (DR-001 + global backup v2) ----------
// Availability comes from the common laboratory registry: labs register their
// native backup adapters; preferences are owned by the shell. ATLAS stays
// disabled in normal mode, so its section is explicitly shown as unavailable
// instead of being silently omitted from a "complete" version 2 export.
function backupSectionPresence() {
  const adapters = registry.backupAdapters();
  const sections = new Set(adapters.map((adapter) => adapter.section));
  return {
    finance: sections.has("finance"),
    python: sections.has("python"),
    atlas: sections.has("atlas") && Boolean(atlasUI),
    preferences: true,
  };
}
function backupAvailableSections() {
  const presence = backupSectionPresence();
  return ["finance", "python", "atlas", "preferences"].filter((section) => presence[section]);
}
function globalJournalHtml() {
  let journal = null;
  try {
    journal = readImportJournal(window.localStorage);
  } catch {}
  if (!journal) return "";
  const names = journal.version === 2 ? ["finance", "python", "atlas", "preferences"] : ["finance", "python", "preferences"];
  const sections = names.map((s) => `${s}: ${journal.sections[s]}`).join(", ");
  const versionLabel = journal.version === 2 ? ` Global backup version ${journal.backupVersion ?? 2};` : "";
  const fingerprint = journal.backupSha256
    ? `Linked backup fingerprint (SHA-256, identity check only — not proof of authenticity): <code>${esc(journal.backupSha256.slice(0, 12))}…</code>. Only the same backup file can resume this recovery; another file is refused until you abandon this notice.`
    : "This older recovery notice has no backup fingerprint, so another selected file cannot be verified as the same one. You can explicitly abandon this notice to continue; already imported data are kept.";
  const actions = globalBusy
    ? ""
    : tabWritable
      ? `<div class="actions">${btn("Abandon recovery notice (imported data is kept)", "global-journal-abandon")}</div>`
      : '<p class="tiny">This tab is read-only (another tab is active): the recovery notice cannot be abandoned here. Reload this tab after the active tab closes.</p>';
  return `<div class="notice" id="globalJournalNotice" role="status"><strong>An earlier global import did not finish.</strong>${esc(versionLabel)} Started ${journal.startedAt ? esc(longTime(journal.startedAt)) : "earlier"}; ${esc(sections)}. Select the same backup file again to finish: records already imported are skipped as duplicates and existing data is never overwritten. <span class="tiny">${fingerprint} The journal contains no backup data.</span>${actions}</div>`;
}
function globalOutcomeHtml() {
  if (!globalOutcome) return "";
  const lines = (globalOutcome.lines ?? []).map((l) => `<p class="tiny">${esc(l)}</p>`).join("");
  const title = globalOutcome.title ?? "";
  const state = /incomplete/i.test(title) ? "incomplete" : /import complete/i.test(title) ? "complete" : /abandon|recovery notice/i.test(title) ? "neutral" : "failed";
  const stateLabel = state === "complete" ? "Complete" : state === "incomplete" ? "Incomplete" : state === "failed" ? "Failed" : "Notice";
  const lead = globalOutcome.lead ? `<p id="globalOutcomeSummary">${esc(globalOutcome.lead)}</p>` : "";
  return `<div class="notice" id="globalOutcome" data-outcome-state="${state}" role="${globalOutcome.kind === "success" ? "status" : "alert"}"><p><strong>${esc(title)}</strong> <span class="tag">${stateLabel}</span></p>${lead}${lead ? referenceBox("Exact counts", lines) : lines}</div>`;
}
function journalConflictHtml() {
  if (!journalConflict) return "";
  const oldHash = journalConflict.existing?.backupSha256;
  const oldLabel = oldHash ? `fingerprint ${esc(oldHash.slice(0, 12))}…` : "no fingerprint (older recovery notice)";
  return `<div class="notice" id="globalJournalConflict" role="alert">
  <p><strong>A different backup is already being recovered.</strong></p>
  <p class="tiny">The interrupted import is linked to ${oldLabel}; the file you selected (${esc(journalConflict.fileName)}) has fingerprint ${esc(journalConflict.hash.slice(0, 12))}… . Nothing was imported and the existing recovery notice was not replaced.</p>
  <p class="tiny">These fingerprints only check that the same file is selected; they do not prove authenticity. Select the same backup file to resume, or explicitly abandon the previous recovery notice. Abandoning only clears the notice; data already imported are kept.</p>
  ${tabWritable ? `<div class="actions">${btn("Abandon recovery notice (imported data is kept)", "global-journal-abandon")}${btn("Cancel", "global-import-cancel")}</div>` : '<p class="tiny">This tab is read-only (another tab is active): the recovery notice cannot be abandoned here. Reload this tab after the active tab closes.</p><div class="actions">' + btn("Cancel", "global-import-cancel") + "</div>"}</div>`;
}
// The short answer first; the exact counts stay below, in a scrolling box.
const countText = (n, one) => `${n.toLocaleString("en-GB")} ${one}${n === 1 ? "" : "s"}`;
const perLab = (counts) => Object.entries(counts).filter(([, n]) => n).map(([name, n]) => `${name} ${n.toLocaleString("en-GB")}`).join(", ");
const keptText = (verb, dropped) => {
  const now = verb === "have";
  return dropped
    ? `Nothing you ${verb} here ${now ? "is" : "was"} replaced. To make room, ${countText(dropped, "old record")} ${now ? "will not be" : dropped === 1 ? "was not" : "were not"} kept; the most recent work ${now ? "stays" : "stayed"}.`
    : `Nothing you ${verb} here ${now ? "is" : "was"} erased or replaced.`;
};
function globalPreviewSummary(preview) {
  const { finance, python, atlas } = preview;
  const counts = { Finance: finance.added, Python: python.revisions + python.attempts + python.help, ATLAS: atlas?.added ?? 0, Settings: preview.preferences.added.length };
  const added = preview.totals.added
    ? `This file adds ${countText(preview.totals.added, "item")} to this device${perLab(counts) ? ` (${perLab(counts)})` : ""}.`
    : "Everything in this file is already on this device.";
  const different = preview.conflicts.length ? ` ${countText(preview.conflicts.length, "item")} differ${preview.conflicts.length === 1 ? "s" : ""} from yours: your current version stays.` : "";
  return `<p id="globalPreviewSummary"><strong>${added}</strong> ${preview.totals.added ? "An item is a saved version, a result, a hint opened or a setting. " : ""}${keptText("have", (atlas?.dropped ?? 0) + (python.dropped ?? 0))}${different}</p>`;
}
function globalPreviewHtml() {
  if (journalConflict) return journalConflictHtml();
  if (globalPreviewError) return `<p class="notice" role="alert" id="globalPreviewError" data-preview-state="invalid"><span class="tag">Invalid file</span> <strong>Nothing imported:</strong> ${esc(globalPreviewError)}</p>`;
  if (!globalImport) return "";
  const { parsed, preview, fileName, size, resuming } = globalImport;
  const f = preview.finance,
    py = preview.python,
    at = preview.atlas,
    pr = preview.preferences;
  const conflictText = preview.conflicts
    .slice(0, 8)
    .map((c) => `${c.section}: ${c.kind}${c.key ? " " + c.key : ""}${c.id ? " " + c.id : ""}`)
    .join("; ");
  const sessionNote = f.session ? " Case numbers move forward; an unfinished Finance exercise is restored only where none is open here (the current open exercise is kept)." : "";
  const unreadableNote = f.unreadable ? ` ${f.unreadable} unreadable Finance part${f.unreadable === 1 ? "" : "s"} in the file will not be imported.` : "";
  const atlasLine =
    parsed.version === VERSION_V2 && at
      ? `<p><strong>ATLAS:</strong> ${at.added} new record${at.added === 1 ? "" : "s"} to add (${at.drafts.added} HTML/CSS draft${at.drafts.added === 1 ? "" : "s"}, ${at.revisions.added} HTML/CSS revision${at.revisions.added === 1 ? "" : "s"}, ${at.attempts.added} HTML/CSS attempt${at.attempts.added === 1 ? "" : "s"}, ${at.helpEvents.added} HTML/CSS help event${at.helpEvents.added === 1 ? "" : "s"}${at.javascript ? `, ${at.javascript.added} JavaScript record${at.javascript.added === 1 ? "" : "s"} to add (${at.javascript.drafts.added} draft${at.javascript.drafts.added === 1 ? "" : "s"}, ${at.javascript.revisions.added} code revision${at.javascript.revisions.added === 1 ? "" : "s"}, ${at.javascript.attempts.added} evaluated attempt${at.javascript.attempts.added === 1 ? "" : "s"}, ${at.javascript.assistanceEvents.added} assistance event${at.javascript.assistanceEvents.added === 1 ? "" : "s"})` : ""}${at.javascript?.module3 && (at.javascript.module3.added || at.javascript.module3.duplicates || at.javascript.module3.conflicts) ? `, Module 3 local history: ${at.javascript.module3.added} new record${at.javascript.module3.added === 1 ? "" : "s"} (${at.javascript.module3.drafts.added} draft${at.javascript.module3.drafts.added === 1 ? "" : "s"}, ${at.javascript.module3.revisions.added} revision${at.javascript.module3.revisions.added === 1 ? "" : "s"}, ${at.javascript.module3.attempts.added} evaluated attempt${at.javascript.module3.attempts.added === 1 ? "" : "s"}, ${at.javascript.module3.assistanceEvents.added} assistance event${at.javascript.module3.assistanceEvents.added === 1 ? "" : "s"}; saved locally; confirmed @5 attempts can credit local skills; historical @4 readable under JSDOM-PASS-001 eligibility; @1/@2/@3 experimental history never credited)` : ""}${at.forms ? `, ${at.forms.added} record${at.forms.added === 1 ? "" : "s"} from Modules 1B, 2B and 4 to 12` : ""}); ${at.duplicates} already present; ${at.conflicts} conflict${at.conflicts === 1 ? "" : "s"} (current kept).${at.dropped ? ` ${at.dropped} old revision${at.dropped === 1 ? "" : "s"} would exceed the native history cap.` : ""}</p>`
      : "";
  const sectionScope =
    parsed.version === VERSION_V2
      ? "Sections present: Finance &amp; Analytics, Python workspace, ATLAS, Preferences."
      : "Sections present: Finance &amp; Analytics, Python workspace, Preferences (version 1 compatibility; no ATLAS section).";
  const duplicatesTotal = f.duplicates + py.duplicates + pr.duplicates.length + (at ? at.duplicates : 0);
  return `<div id="globalPreviewBox" role="status" data-preview-state="confirm">
  <p class="tiny"><strong>${esc(fileName)}</strong> · global backup v${parsed.version} · exported ${esc(longDate(parsed.exportedAt))} · ${Number(size).toLocaleString("en-GB")} bytes</p>
  ${globalPreviewSummary(preview)}
  ${resuming ? '<p class="tiny"><strong>Resuming the interrupted import:</strong> this is the same backup file (SHA-256 fingerprint matches). Records already imported are skipped as duplicates.</p>' : ""}
  ${referenceBox("Exact counts", `<p class="tiny">${sectionScope}</p>
  <p class="tiny"><strong>To add:</strong> ${preview.totals.added} item${preview.totals.added === 1 ? "" : "s"} · <strong>Already here (skipped):</strong> ${duplicatesTotal} duplicate${duplicatesTotal === 1 ? "" : "s"} · <strong>Conflicts (your current version is kept):</strong> ${preview.conflicts.length}. <strong>Nothing has been written yet.</strong></p>
  <p><strong>Finance &amp; Analytics:</strong> ${f.added} new record${f.added === 1 ? "" : "s"}${f.extended ? ` (${f.extended} game${f.extended === 1 ? "" : "s"} continued further)` : ""}; ${f.duplicates} already present; ${f.conflicts} conflict${f.conflicts === 1 ? "" : "s"} (current kept).${sessionNote}${unreadableNote}</p>
  <p><strong>Python workspace:</strong> ${py.revisions} code/file revision${py.revisions === 1 ? "" : "s"}, ${py.attempts} attempt${py.attempts === 1 ? "" : "s"} and ${py.help} help record${py.help === 1 ? "" : "s"} to add; ${py.duplicates} already present; ${py.conflicts} conflict${py.conflicts === 1 ? "" : "s"} (current kept). Historical evaluation references and multi-file project histories are kept.${py.dropped ? ` ${py.dropped} old record${py.dropped === 1 ? "" : "s"} would be dropped by native caps.` : ""}</p>
  ${atlasLine}
  <p><strong>Preferences:</strong> ${pr.added.length ? "will add " + esc(pr.added.join(", ")) : "nothing to add"}; ${pr.duplicates.length} already present; ${pr.conflicts} conflict${pr.conflicts === 1 ? "" : "s"} (current kept).</p>
  ${preview.conflicts.length ? `<p class="tiny"><strong>Conflicts (your current versions are kept):</strong> ${esc(conflictText)}${preview.conflicts.length > 8 ? "; …" : ""}</p>` : ""}`)}
  <div class="actions">${
    !tabWritable
      ? '<span class="tiny">This tab is read-only (another tab is active). Reload it before importing.</span>'
      : globalBusy
        ? '<span class="tag">Importing…</span>'
        : btn("Back up my current work first", "backup-export-before-import") + btn("Import " + preview.totals.added + " item" + (preview.totals.added === 1 ? "" : "s"), "global-import-confirm", true) + btn("Cancel", "global-import-cancel")
  }</div></div>`;
}
// Exact rules kept on the page, in a small scrolling box.
const referenceBox = (label, html) => `<div class="reference-box" role="region" aria-label="${esc(label)}" tabindex="0">${html}</div>`;
function pythonCopyStatus() {
  try {
    return pythonUI.copyStatus?.() ?? null;
  } catch {
    return null;
  }
}
function pythonCopyPanelHtml() {
  const s = pythonCopyStatus();
  if (!s) return "";
  const buttons = [];
  if (!globalBusy) {
    if (s.canDownload) buttons.push(btn(s.downloadLabel || "Download this copy", "python-copy-download"));
    if (s.canAdd) buttons.push(btn("Add this work", "python-copy-add", true));
    if (s.canKeep) buttons.push(btn(s.keepLabel || "Keep it aside", "python-copy-aside"));
    if (s.canContinue) buttons.push(btn("Continue with this copy", "python-copy-continue", true));
  } else {
    buttons.push('<span class="tag">Working.</span>');
  }
  return `<div class="section panel" id="pythonCopyPanel" data-copy-state="${esc(s.kind)}">
    <h2>${esc(s.title || "Older Python copy")}</h2>
    <p>${esc(s.message || "")}</p>
    ${s.readOnly ? '<p class="tiny muted">No action is available in this tab. Nothing has been changed.</p>' : ""}
    ${buttons.length ? `<div class="actions">${buttons.join("")}</div>` : ""}
  </div>`;
}
function backupPage() {
  if (!globalBackup) {
    if (!globalBackupError && !globalBackupPromise) {
      void ensureGlobalBackup().then(() => {
        if (page === "backup") renderKeepingFocus();
      }).catch(() => {
        if (page === "backup") render();
      });
    }
    if (globalBackupError) {
      return heading("DATA & RECOVERY", "Backup & restore", "Save or restore all of your Skilltrail Academy data stored in this browser.") +
        globalJournalHtml() +
        `<div class="section panel" id="backupLoadError" role="alert"><p class="notice">${esc(globalBackupError)}</p><p class="tiny muted">Backup files are loaded only when Backup opens. Nothing saved on this device has been changed.</p>${loadAgainHtml("retry-global-backup", globalBackupAttempts)}</div>`;
    }
    return heading("DATA & RECOVERY", "Backup & restore", "Save or restore all of your Skilltrail Academy data stored in this browser.") +
      globalJournalHtml() +
      '<div class="section panel" id="backupLoading" role="status"><p class="muted">Loading backup tools…</p></div>';
  }
  let status = `<p class="tiny muted" id="backupStatus" role="status"></p>`;
  if (backupStatusText) status = `<p class="notice" id="backupStatus" role="${backupStatusKind === "error" ? "alert" : "status"}">${esc(backupStatusText)}</p>`;
  const presence = backupSectionPresence();
  const atlasAvailable = Boolean(presence.atlas);
  const sectionSummary = `<ul class="tiny" id="backupSectionList">
  <li><strong>Finance &amp; Analytics</strong> — available (localStorage): progress, attempts, help events, notes, simulator games and unreadable raw parts kept for recovery.</li>
  <li><strong>Python workspace</strong> — available (IndexedDB): code and project revision history, attempts, hints, evaluation references and multi-file projects.</li>
  <li><strong>ATLAS</strong> — ${atlasAvailable ? `available (dedicated IndexedDB${isAtlasHosted() ? "" : ", local development opt-in <code>?atlas=1</code>"}): HTML/CSS drafts, revision history, attempts, help events, evaluation references and project, plus saved JavaScript Module 2 drafts, code revisions, evaluated attempts and assistance history. Saved JavaScript data is preserved and included in native ATLAS v2 and global version 2 backups even when the JavaScript editor is unavailable.` : "<strong>unavailable in this normal mode</strong>: ATLAS is disabled and exposed only with the local development opt-in <code>?atlas=1</code> on loopback. A complete global version 2 backup cannot be produced here; the version 1 compatibility export excludes ATLAS explicitly."}</li>
  <li><strong>Preferences</strong> — available (localStorage): supported theme and Python editor preferences.</li>
  </ul>`;
  const pyBackupStatus = pythonSaveStatus();
  const pythonStorageCaveat = pyBackupStatus.primaryAvailable === false || pyBackupStatus.completeness === "unresolved" || pyBackupStatus.state === "storage-error"
    ? `<p class="notice" id="pythonBackupCaveat" role="status"><strong>Python storage is degraded:</strong> ${esc(pyBackupStatus.text || "IndexedDB is unavailable.")} A complete global version 2 backup cannot be produced until Python storage is confirmed complete. Native Python and global version 1 compatibility exports remain available and will be recorded as not confirmed complete.</p>`
    : "";
  const primaryButtons = atlasAvailable
    ? btn("Export all my Skilltrail data (global v2)", "global-export", true)
    : btn("Export all my Skilltrail data (global v1 compatibility — ATLAS unavailable)", "global-export", true);
  return (
    heading("DATA & RECOVERY", "Backup & restore", "Save or restore all of your Skilltrail Academy data stored in this browser.") +
    globalOutcomeHtml() +
    globalJournalHtml() +
    status +
    pythonCopyPanelHtml() +
    `<div class="section panel card" id="exportPanel"><h2>Save a copy of your work</h2>
  <p>Your work is in this browser only. If you clear its data or lose this device, it is gone. Save a file from time to time and keep it somewhere else.</p>
  ${pythonStorageCaveat}
  <div class="actions">${globalBusy ? '<span class="tag">Working…</span>' : primaryButtons}</div>
  ${forgetsAfterAWeek() ? `<p class="notice" id="weekNotice">${WEEK_TEXT}</p>` : ""}
  <div class="section" id="keepWork" role="status" tabindex="-1"></div>
  <h3>What the file holds</h3>
  ${referenceBox("What the file holds", `<p class="muted tiny"><strong>Export all my Skilltrail data</strong> with a global backup. ${atlasAvailable ? "Global version 2 includes Finance &amp; Analytics, the Python workspace, ATLAS (including saved JavaScript Module 2 work, preserved even when the JavaScript editor is disabled) and supported preferences; a separate version 1 compatibility export remains available for QA6 and does not contain ATLAS." : "In this normal mode ATLAS is disabled and its section is unavailable, so a complete global version 2 backup cannot be produced here. The export button creates an explicit global version 1 compatibility backup for Finance &amp; Analytics, the Python workspace and supported preferences; ATLAS is not included."}</p>${sectionSummary}<p class="tiny muted">A local backup is a practice record, not a certificate and not tamper-proof. Keep it private. Version 1 compatibility exports stay readable and importable; version 2 adds the ATLAS section additively.</p>`)}
  <h3>Save one part only</h3>
  <div class="actions">${globalBusy ? "" : btn("Export Finance data only", "global-export-finance") + btn("Export Python work only", "global-export-python") + (atlasAvailable ? btn("Export ATLAS work only", "global-export-atlas") : "") + btn("Export global v1 compatibility (QA6 — no ATLAS)", "global-export-v1")}</div>
  ${referenceBox("About saving one part only", `<p class="tiny muted">Finance-only, Python-only and ATLAS-only native backups remain available. Their dedicated restore controls are in the Skill passport (Finance), the Python workspace and the ATLAS module. Raw draft recovery for an unsaved ATLAS draft remains on the ATLAS page and is never presented as a validated native backup. Version 1 compatibility exports always exclude ATLAS.</p>`)}</div>` +
    lastExportPanelHtml() +
    `<div class="section panel card" id="importPanel"><h2>Restore or merge a backup</h2>
  <p>Choose a file you saved here. You first see what it would add. Nothing you already have is replaced.</p>
  <label class="tiny">Restore or merge a backup <input type="file" id="globalImportFile" accept=".json,application/json"${globalBusy ? " disabled" : ""}></label>
  <div id="globalImportPreview" role="status" aria-live="polite">${globalPreviewHtml()}</div>
  <h3>Exact rules</h3>
  ${referenceBox("Exact rules of a restore", `<p class="muted tiny">Select a Skilltrail global backup (version 1 or version 2). All sections are validated and previewed before anything changes. Existing records and preferences are kept when they conflict; nothing is overwritten silently. Imports are idempotent, and old Finance-only, Python-only or ATLAS-only exports still use their dedicated restore controls. A version 2 backup containing ATLAS is refused before any write when the ATLAS adapter is unavailable in this normal mode.</p>`)}</div>` +
    `<div class="section panel"><h2>Limits and recovery</h2>
  ${referenceBox("Limits and recovery", `<p class="tiny muted" id="globalLimitsNote"><strong>Global version 1 compatibility (QA6) limits:</strong> Finance and Python sections are limited to 5,000,000 JavaScript characters each (historical character count, not UTF-8 bytes) and the global file to ${MAX_GLOBAL_BACKUP_BYTES.toLocaleString("en-GB")} UTF-8 bytes; no per-section UTF-8 limit is applied to version 1. A valid QA6 version 1 backup with a Unicode section over 5,000,000 UTF-8 bytes but under 5,000,000 JavaScript characters remains readable, importable and re-exportable without truncation. Version 1 never includes ATLAS.</p>
  <p class="tiny muted" id="globalV2LimitsNote"><strong>Global version 2 (complete) limits:</strong> the global file is limited to ${MAX_GLOBAL_BACKUP_BYTES.toLocaleString("en-GB")} UTF-8 bytes of the final indented JSON; Finance, Python and ATLAS sections each have a strict limit of 5,000,000 UTF-8 bytes (ATLAS measured on its canonical indented native backup). If a section exceeds a version 2 limit, no data is truncated: the version 2 export is refused with an explicit message, and the global version 1 compatibility export and native Finance, Python and ATLAS exports remain available.</p>
  <p class="tiny muted">Finance (localStorage), Python (IndexedDB), ATLAS (dedicated IndexedDB) and preferences are separate browser stores and engines: an import is applied section by section with a small SHA-256-bound recovery journal, not as one cross-engine transaction. If an import fails or the page closes early, select the same backup again to finish; already imported records are skipped. Global version 1 backups and journals remain readable and importable.</p>`)}</div>`
  );
}
// What a button did is said at the top of the page; the button may be far below.
function showBackupNews() {
  if (page !== "backup") return;
  render();
  // Between a preview and its import, only a failure leaves the import button.
  if (globalImport && backupStatusKind !== "error") return;
  const el = $("globalOutcome") ?? $("backupStatus");
  if (!el?.textContent) return;
  el.tabIndex = -1;
  el.focus({ preventScroll: true });
  if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
}
async function handlePythonCopyAction(action) {
  if (globalBusy) return;
  if (action === "python-copy-download") {
    try {
      const text = pythonUI.localCopyText();
      if (text == null) throw Error("No older Python copy is available to download.");
      downloadText("skilltrail-python-local-copy.txt", text);
      backupStatusKind = "status";
      backupStatusText = "Downloaded the older Python copy exactly as it is kept on this device.";
    } catch (e) {
      backupStatusKind = "error";
      backupStatusText = "Python copy download failed: " + (e?.message ?? e) + " No file was produced.";
    }
    if (page === "backup") renderKeepingFocus();
    return;
  }
  globalBusy = true;
  globalOutcome = null;
  backupStatusKind = "status";
  backupStatusText = action === "python-copy-add"
    ? "Adding the older Python copy to your saved work..."
    : action === "python-copy-aside"
      ? "Updating the older Python copy..."
      : "Preparing to continue with this copy...";
  if (page === "backup") render();
  let reload = false;
  try {
    const result = action === "python-copy-add"
      ? await pythonUI.addLocalCopy()
      : action === "python-copy-aside"
        ? await pythonUI.keepLocalCopyAside()
        : await pythonUI.continueWithLocalCopy();
    if (result?.needsReload) {
      reload = true;
    } else {
      backupStatusKind = "success";
      backupStatusText = result?.message || "Done.";
    }
    refreshTodayData(true);
  } catch (e) {
    backupStatusKind = "error";
    backupStatusText = (action === "python-copy-add"
      ? "Add this work failed: "
      : action === "python-copy-aside"
        ? "The older Python copy was not updated: "
        : "Continue failed: ") + (e?.message ?? e);
    refreshTodayData(true);
  } finally {
    globalBusy = false;
    if (reload) location.reload();
    else if (page === "backup") renderKeepingFocus();
  }
}
async function exportGlobal({ version = null } = {}) {
  if (globalBusy) return;
  try {
    await ensureGlobalBackup();
  } catch (e) {
    backupStatusKind = "error";
    backupStatusText = "Backup tools could not be loaded: " + (e?.message ?? e) + " No backup was produced.";
    if (page === "backup") render();
    return;
  }
  const presence = backupSectionPresence();
  const targetVersion = version ?? (presence.atlas && presence.finance && presence.python ? VERSION_V2 : VERSION_V1);
  if (targetVersion === VERSION_V2 && !presence.atlas) {
    globalOutcome = null;
    backupStatusKind = "error";
    backupStatusText =
      "Global export failed: ATLAS is disabled in this normal mode, so its section is unavailable. No complete global version 2 backup was produced. Use the explicit global version 1 compatibility export (Finance & Analytics, Python workspace and supported preferences; ATLAS is not included).";
    if (page === "backup") render();
    return;
  }
  globalBusy = true;
  globalOutcome = null;
  backupStatusKind = "status";
  backupStatusText =
    targetVersion === VERSION_V2
      ? "Preparing global version 2 backup: waiting for Finance, Python and ATLAS saves to finish…"
      : "Preparing global version 1 compatibility backup: waiting for Python saves to finish…";
  if (page === "backup") render();
  let olderVersions = 0;
  try {
    const at = new Date().toISOString();
    if (targetVersion === VERSION_V2) {
      // Wait for confirmed writes in each lab before reading its section. No
      // section is read from an unconfirmed/error/read-only state for a file
      // presented as a complete global version 2 backup.
      if (!tabWritable || store.blocked()) {
        throw Error("Finance saving is disabled in this tab (another tab active, storage failure or unreadable saved data). A complete global version 2 backup requires the active writable tab; no complete backup was produced.");
      }
      if (!store.save()) throw Error("Finance data could not be saved and confirmed in browser storage. No complete global version 2 backup was produced.");
      const finance = exportBundle(store.raw(), state, at);
      const { python, setAside } = pythonWithinLimit(await pythonUI.exportCompleteBackup(at), VERSION_V2);
      olderVersions = setAside;
      const atlas = await atlasUI.exportCompleteBackup(at);
      const preferences = readPreferences(prefStorage());
      const envelope = buildGlobalBackup({ version: VERSION_V2, finance, python, atlas: atlas.backup, preferences, exportedAt: at });
      const text = serializeGlobalBackup(envelope);
      if (new TextEncoder().encode(text).length > MAX_GLOBAL_BACKUP_BYTES) throw Error("Global version 2 backup is larger than the supported UTF-8 byte limit.");
      downloadText(`skilltrail-academy-global-backup-v2-${at.slice(0, 10)}.json`, text);
      const assessment = assessExportScope("globalV2");
      recordExportDownload("globalV2", assessment);
      backupStatusKind = "success";
      if (assessment.complete) {
        backupStatusText = `Global backup complete and download started: global version 2 — Finance & Analytics, Python workspace, ATLAS (including saved JavaScript Module 2 work) and supported preferences (${at.slice(0, 10)}).` + (exportMetaWriteError ? " " + exportMetaWriteError : "");
      } else {
        backupStatusText = `Global version 2 backup download started (${at.slice(0, 10)}), but it was not a confirmed complete backup of current work: ${assessment.caveats.join(" ")} The file is still a valid global version 2 download for the confirmed data it contains.` + (exportMetaWriteError ? " " + exportMetaWriteError : "");
      }
    } else {
      const { python, setAside } = pythonWithinLimit(await pythonUI.exportNativeBackup(at), VERSION_V1);
      olderVersions = setAside;
      const finance = exportBundle(store.raw(), store.unreadable().length ? null : state, at);
      const envelope = buildGlobalBackup({ version: VERSION_V1, finance, python, preferences: readPreferences(prefStorage()), exportedAt: at });
      const text = serializeGlobalBackup(envelope);
      if (new TextEncoder().encode(text).length > MAX_GLOBAL_BACKUP_BYTES) throw Error("Global backup is larger than the supported UTF-8 byte limit.");
      downloadText(`skilltrail-academy-global-backup-${at.slice(0, 10)}.json`, text);
      const assessment = assessExportScope("globalV1");
      recordExportDownload("globalV1", assessment);
      backupStatusKind = "success";
      if (assessment.complete) {
        backupStatusText = `Global backup complete and download started: global version 1 compatibility backup — Finance & Analytics, Python workspace and supported preferences (${at.slice(0, 10)}). ATLAS is not included in this version 1 export.` + (exportMetaWriteError ? " " + exportMetaWriteError : "");
      } else {
        backupStatusText = `Global version 1 compatibility backup download started (${at.slice(0, 10)}), but it was not a confirmed complete backup of current work: ${assessment.caveats.join(" ")} The file remains a valid QA6-compatible download and excludes ATLAS.` + (exportMetaWriteError ? " " + exportMetaWriteError : "");
      }
    }
    if (olderVersions) backupStatusText += ` To keep the file within its limit, ${olderVersions.toLocaleString("en-GB")} older version${olderVersions === 1 ? "" : "s"} of your Python code stay${olderVersions === 1 ? "s" : ""} on this device only. Your current code and your results are all in the file; the Python backup has every version.`;
  } catch (e) {
    backupStatusKind = "error";
    backupStatusText = "Global export failed: " + (e?.message ?? e) + " No complete global backup was produced. You can still save each part on its own, under “Save one part only”.";
  } finally {
    globalBusy = false;
    showBackupNews();
  }
}
async function exportPythonOnly() {
  if (globalBusy) return;
  globalBusy = true;
  globalOutcome = null;
  backupStatusKind = "status";
  backupStatusText = "Preparing Python backup: waiting for saves to finish…";
  if (page === "backup") render();
  try {
    const b = await pythonUI.exportNativeBackup();
    downloadText(`skilltrail-python-${b.exportedAt.slice(0, 10)}.json`, JSON.stringify(b, null, 1));
    const assessment = assessExportScope("pythonNative");
    recordExportDownload("pythonNative", assessment);
    backupStatusKind = "success";
    backupStatusText = (assessment.complete
      ? `Python-only backup complete and download started (${b.exportedAt.slice(0, 10)}). It does not include Finance data.`
      : `Python-only backup download started (${b.exportedAt.slice(0, 10)}), but it was not a confirmed complete backup of current Python work: ${assessment.caveats.join(" ")} It does not include Finance data.`) + (exportMetaWriteError ? " " + exportMetaWriteError : "");
  } catch (e) {
    backupStatusKind = "error";
    backupStatusText = "Python export failed: " + (e?.message ?? e) + " No Python backup was produced.";
  } finally {
    globalBusy = false;
    showBackupNews();
  }
}
async function exportAtlasOnly() {
  if (globalBusy || !atlasUI) return;
  globalBusy = true;
  globalOutcome = null;
  backupStatusKind = "status";
  backupStatusText = "Preparing ATLAS backup: waiting for ATLAS saves to finish…";
  if (page === "backup") render();
  try {
    const { backup, text } = await atlasUI.exportNativeBackup();
    downloadText(`skilltrail-atlas-${backup.exportedAt.slice(0, 10)}.json`, text);
    const assessment = assessExportScope("atlasNative");
    recordExportDownload("atlasNative", assessment);
    backupStatusKind = "success";
    backupStatusText = (assessment.complete
      ? `ATLAS-only backup complete and download started (${backup.exportedAt.slice(0, 10)}). It does not include Finance, Python or preferences.`
      : `ATLAS-only backup download started (${backup.exportedAt.slice(0, 10)}), but it was not a confirmed complete backup of current ATLAS work: ${assessment.caveats.join(" ")} It does not include Finance, Python or preferences.`) + (exportMetaWriteError ? " " + exportMetaWriteError : "");
  } catch (e) {
    backupStatusKind = "error";
    backupStatusText = "ATLAS export failed: " + (e?.message ?? e) + " No ATLAS backup was produced.";
  } finally {
    globalBusy = false;
    showBackupNews();
  }
}
async function handleGlobalFile(input) {
  const file = input.files?.[0];
  if (!file || globalBusy) return;
  try {
    await ensureGlobalBackup();
  } catch (e) {
    globalPreviewError = "Backup tools could not be loaded: " + (e?.message ?? e);
    if (page === "backup") render();
    return;
  }
  globalImport = null;
  globalPreviewError = "";
  globalOutcome = null;
  journalConflict = null;
  backupStatusKind = "status";
  backupStatusText = "Checking backup…";
  if (file.size > MAX_GLOBAL_BACKUP_BYTES) {
    globalPreviewError = `File too large (${file.size.toLocaleString("en-GB")} bytes; limit ${MAX_GLOBAL_BACKUP_BYTES.toLocaleString("en-GB")} bytes).`;
    backupStatusText = "";
    try {
      input.value = "";
    } catch {}
    if (page === "backup") render();
    return;
  }
  globalBusy = true;
  if (page === "backup") render();
  try {
    const text = await file.text();
    const sha = await sha256Text(text);
    let existing = null;
    try {
      existing = readImportJournal(prefStorage());
    } catch {}
    if (existing && !journalMatchesBackup(existing, sha)) {
      // Never replace an interrupted import's journal with a different file.
      journalConflict = { fileName: file.name, hash: sha, existing };
      backupStatusText = "";
      try {
        input.value = "";
      } catch {}
      return;
    }
    // Validate the whole file and adapter availability BEFORE writing anything:
    // a v2 backup containing ATLAS is refused here when ATLAS is unavailable.
    const parsed = parseGlobalBackup(text, { availableSections: backupAvailableSections() });
    if (parsed.version === VERSION_V2 && !atlasUI) {
      throw Error("This global version 2 backup contains an ATLAS section, but the ATLAS adapter is not available in this mode. Nothing was imported and no section was written.");
    }
    // Only after full validation do pending lab drafts get flushed so the
    // preview reflects confirmed native state.
    await pythonUI.flushPending();
    if (parsed.version === VERSION_V2) await atlasUI.flushPendingForGlobal();
    const current = {
      financeState: state,
      pythonData: await pythonUI.dataSnapshot(),
      preferenceRaw: readPreferenceRaw(prefStorage()),
      ...(parsed.version === VERSION_V2 ? { atlasState: await atlasUI.backupSnapshot() } : {}),
    };
    const preview = previewGlobalImport(parsed, current);
    globalImport = { parsed, preview, fileName: file.name, size: file.size, sha256: sha, resuming: Boolean(existing), file };
    backupStatusText = "";
  } catch (e) {
    globalPreviewError = e?.message ?? String(e);
    globalImport = null;
    journalConflict = null;
    backupStatusText = "";
    try {
      input.value = "";
    } catch {}
  } finally {
    globalBusy = false;
    if (page === "backup") {
      render();
      $("globalImportPreview")?.querySelector("button")?.focus();
    }
  }
}
async function confirmGlobalImport() {
  if (!globalImport || globalBusy) return;
  try {
    await ensureGlobalBackup();
  } catch (e) {
    globalPreviewError = "Backup tools could not be loaded: " + (e?.message ?? e);
    render();
    return;
  }
  if (!tabWritable) {
    globalPreviewError = "This tab is read-only (another tab is active). Reload it before importing.";
    render();
    return;
  }
  const { parsed, sha256 } = globalImport;
  globalBusy = true;
  journalConflict = null;
  globalOutcome = null;
  backupStatusKind = "status";
  backupStatusText = "Importing all sections…";
  render();
  const applyFinanceSection = async (p) => {
    if (!tabWritable || store.blocked()) throw Error("Finance saving is disabled in this tab (other tab active or storage failure).");
    const before = structuredClone(state);
    try {
      const merged = mergeFinanceIntoState(state, p.finance.records, p.finance.session);
      for (const m of merged.session.restored) delete results[m];
      if (!store.save()) throw Error("Finance data could not be saved; existing saved Finance data is unchanged.");
      return { ok: true, added: merged.report.added, extended: merged.report.extended ?? 0, duplicates: merged.report.duplicates, conflicts: merged.report.conflicts.length, restored: merged.session.restored, kept: merged.session.kept };
    } catch (e) {
      for (const k of Object.keys(state)) delete state[k];
      Object.assign(state, before);
      throw Error(e?.message ?? "Finance data could not be saved; existing saved Finance data is unchanged.");
    }
  };
  const applyPythonSection = async (p) => {
    const report = await pythonUI.applyBackupText(p.python.text);
    return { ok: true, revisions: report.revisions, attempts: report.attempts, help: report.help, duplicates: report.duplicates, conflicts: report.conflicts.length, updated: report.updated ?? 0, dropped: report.dropped ?? 0 };
  };
  const applyAtlasSection = async (p) => {
    if (!atlasUI) throw Error("The ATLAS adapter is not available in this mode. Existing saved ATLAS work is unchanged.");
    if (!tabWritable) throw Error("ATLAS saving is disabled in this tab (read-only or another tab active). Existing saved ATLAS work is unchanged.");
    const report = await atlasUI.applyNativeBackup(p.atlas.backup);
    return { ok: true, ...report };
  };
  const applyPreferencesSection = (p) => {
    if (!tabWritable) throw Error("Preferences saving is disabled in this tab (read-only or another tab active).");
    const r = applyPreferences(prefStorage(), p.preferences);
    if (r.applied.includes("theme")) applyImportedThemePreference(p.preferences.theme === "dark");
    return { ok: true, added: r.added.length, applied: r.applied, duplicates: r.duplicates.length, conflicts: r.conflicts.length };
  };
  let result;
  try {
    result = await applyGlobalImport({
      parsed,
      backupSha256: sha256,
      journalStorage: prefStorage(),
      applyFinance: applyFinanceSection,
      applyPython: applyPythonSection,
      ...(parsed.version === VERSION_V2 ? { applyAtlas: applyAtlasSection } : {}),
      applyPreferences: applyPreferencesSection,
    });
  } catch (e) {
    result = { ok: false, partial: false, results: {}, error: e?.message ?? String(e), journal: null, journalError: null };
  }
  globalImport = null;
  globalBusy = false;
  backupStatusText = "";
  const lines = [];
  const r = result.results ?? {};
  if (result.error) lines.push(result.error);
  if (r.finance)
    lines.push(
      r.finance.ok
        ? `Finance & Analytics: imported ${r.finance.added} new record${r.finance.added === 1 ? "" : "s"}${r.finance.extended ? ` (${r.finance.extended} game${r.finance.extended === 1 ? "" : "s"} continued)` : ""}; ${r.finance.duplicates} already present; ${r.finance.conflicts} conflict${r.finance.conflicts === 1 ? "" : "s"} kept current.${r.finance.restored?.length ? " Open exercise restored: " + registry.describeSessionSlots(r.finance.restored).join(", ") + "." : ""}${r.finance.kept?.length ? " Current open exercise kept: " + registry.describeSessionSlots(r.finance.kept).join(", ") + "." : ""}`
        : `Finance & Analytics: failed — ${r.finance.error || "not saved"}. Existing saved Finance data is unchanged.`,
    );
  if (r.python)
    lines.push(
      r.python.ok
        ? `Python workspace: imported ${r.python.revisions} code/file revision${r.python.revisions === 1 ? "" : "s"}, ${r.python.attempts} attempt${r.python.attempts === 1 ? "" : "s"}, ${r.python.help} help record${r.python.help === 1 ? "" : "s"}; ${r.python.duplicates} already present; ${r.python.conflicts} conflict${r.python.conflicts === 1 ? "" : "s"} kept current.`
        : `Python workspace: failed — ${r.python.error || "not saved"}. Existing saved Python work is unchanged.`,
    );
  if (r.atlas)
    lines.push(
      r.atlas.ok
        ? `ATLAS: imported ${r.atlas.added} new record${r.atlas.added === 1 ? "" : "s"} (${r.atlas.drafts?.added ?? 0} HTML/CSS draft${(r.atlas.drafts?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.revisions?.added ?? 0} HTML/CSS revision${(r.atlas.revisions?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.attempts?.added ?? 0} HTML/CSS attempt${(r.atlas.attempts?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.helpEvents?.added ?? 0} HTML/CSS help event${(r.atlas.helpEvents?.added ?? 0) === 1 ? "" : "s"}${r.atlas.javascript ? `, ${r.atlas.javascript.added} JavaScript record${r.atlas.javascript.added === 1 ? "" : "s"} (${r.atlas.javascript.drafts?.added ?? 0} draft${(r.atlas.javascript.drafts?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.javascript.revisions?.added ?? 0} code revision${(r.atlas.javascript.revisions?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.javascript.attempts?.added ?? 0} evaluated attempt${(r.atlas.javascript.attempts?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.javascript.assistanceEvents?.added ?? 0} assistance event${(r.atlas.javascript.assistanceEvents?.added ?? 0) === 1 ? "" : "s"})` : ""}${r.atlas.javascript?.module3 && (r.atlas.javascript.module3.added || r.atlas.javascript.module3.duplicates || r.atlas.javascript.module3.conflicts) ? `, Module 3 local history: ${r.atlas.javascript.module3.attempts?.added ?? 0} evaluated attempt${(r.atlas.javascript.module3.attempts?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.javascript.module3.drafts?.added ?? 0} draft${(r.atlas.javascript.module3.drafts?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.javascript.module3.revisions?.added ?? 0} revision${(r.atlas.javascript.module3.revisions?.added ?? 0) === 1 ? "" : "s"} and ${r.atlas.javascript.module3.assistanceEvents?.added ?? 0} assistance event${(r.atlas.javascript.module3.assistanceEvents?.added ?? 0) === 1 ? "" : "s"} (saved locally; confirmed @5 attempts can credit local skills; historical @4 readable under JSDOM-PASS-001 eligibility; @1/@2/@3 experimental history never credited)` : ""}${r.atlas.forms ? `, ${r.atlas.forms.added} record${r.atlas.forms.added === 1 ? "" : "s"} from Modules 1B, 2B and 4 to 12` : ""}); ${r.atlas.duplicates} already present; ${r.atlas.conflicts} conflict${r.atlas.conflicts === 1 ? "" : "s"} kept current.${r.atlas.dropped ? ` ${r.atlas.dropped} old revision${r.atlas.dropped === 1 ? "" : "s"} exceeded the native history cap.` : ""}`
        : `ATLAS: failed — ${r.atlas.error || "not saved"}. Existing saved ATLAS work is unchanged.`,
    );
  if (r.preferences)
    lines.push(
      r.preferences.ok
        ? `Preferences: added ${r.preferences.applied?.length ?? 0} (${(r.preferences.applied ?? []).join(", ") || "none"}); ${r.preferences.duplicates} already present; ${r.preferences.conflicts} conflict${r.preferences.conflicts === 1 ? "" : "s"} kept current.`
        : `Preferences: failed — ${r.preferences.error || "not saved"}.`,
    );
  if (result.journal) lines.push("Recovery notice kept: select the same backup file again to finish; already imported records are skipped and existing data is never overwritten.");
  if (result.journalError) lines.push("Recovery journal warning: " + result.journalError);
  if (result.ok) {
    const counts = { Finance: r.finance?.added ?? 0, Python: (r.python?.revisions ?? 0) + (r.python?.attempts ?? 0) + (r.python?.help ?? 0), ATLAS: r.atlas?.added ?? 0, Settings: r.preferences?.applied?.length ?? 0 };
    const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
    const lead = `${total ? `${countText(total, "item")} from the file ${total === 1 ? "is" : "are"} now on this device (${perLab(counts)}).` : "Your work was already on this device."} ${keptText("had", (r.atlas?.dropped ?? 0) + (r.python?.dropped ?? 0))}`;
    globalOutcome = { kind: "success", title: "Global import complete.", lead, lines };
  } else {
    globalOutcome = { kind: "error", title: result.partial ? "Global import incomplete — review the section results." : "Global import failed — no success was saved.", lines };
  }
  showBackupNews();
}
document.addEventListener("change", async (e) => {
  if (e.target.id === "globalImportFile") {
    await handleGlobalFile(e.target);
    return;
  }
  if (e.target.id === "passportAll") {
    passportAll = e.target.checked;
    $("passportLabs")?.classList.toggle("only-practised", !passportAll);
    return;
  }
  if (e.target.id === "restoreSession") {
    restoreSessionChoice = e.target.checked;
    return;
  }
  if (e.target.id === "settings-reduce-motion") {
    const ok = writeDeviceValue(DEVICE_KEYS.motion, e.target.checked ? "reduced" : null);
    if (!ok) e.target.checked = !e.target.checked;
    applyMotionPref();
    settingsPrefStatus(ok ? "" : "This device preference could not be saved in browser storage.");
    return;
  }
  if (e.target.id === "settings-code-wrap") {
    const ok = writeDeviceValue(DEVICE_KEYS.codeWrap, e.target.checked ? "on" : null);
    if (!ok) e.target.checked = !e.target.checked;
    applyWrapPref();
    settingsPrefStatus(ok ? "" : "This device preference could not be saved in browser storage.");
    return;
  }
  if (e.target.id === "settings-code-size") {
    applyCodeSizeControl(e.target.value);
    return;
  }
  if (e.target.id === "pyEditorPref") {
    try {
      if (e.target.checked) localStorage.setItem("skilltrail.academy.prefs.pyeditor", "codemirror");
      else localStorage.removeItem("skilltrail.academy.prefs.pyeditor");
    } catch {}
    return;
  }
  if (e.target.id !== "importFile" || !e.target.files[0]) return;
  const file = e.target.files[0];
  try {
    if (file.size > MAX_IMPORT_BYTES) throw Error("File too large.");
    const parsed = parseBackup(await file.text());
    importing = { parsed, preview: previewImport(state, parsed.records) };
  } catch (err) {
    importing = { error: err.message };
  }
  importResult = "";
  restoreSessionChoice = false;
  $("importPreview").innerHTML = importView();
  $("importPreview").querySelector("button")?.focus();
});
document.addEventListener("keydown", (e) => registry.dispatchKeydown(e));
// Escape closes an open disclosure/menu in the page content and returns focus
// to its trigger. Editors keep their own Escape handling.
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || e.defaultPrevented) return;
  const t = e.target;
  if (t && t.closest?.("input, textarea, select, [contenteditable='true'], .cm-editor")) return;
  const open = [...document.querySelectorAll("main details[open]")];
  if (!open.length) return;
  const last = open[open.length - 1];
  const summary = last.querySelector("summary");
  last.open = false;
  summary?.focus();
});
// Arrow-key navigation inside the Sentier tab lists (Learn labs, Library).
document.addEventListener("keydown", async (e) => {
  const tab = e.target?.closest?.('.labtabs [role="tab"], .libtabs [role="tab"]');
  if (!tab) return;
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
  const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')];
  const i = tabs.indexOf(tab);
  if (i < 0 || tabs.length < 2) return;
  let j = i;
  if (e.key === "ArrowRight") j = (i + 1) % tabs.length;
  else if (e.key === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
  else if (e.key === "Home") j = 0;
  else j = tabs.length - 1;
  e.preventDefault();
  if (tabs[j].disabled) {
    const targetId = tabs[j].id;
    try {
      await ensureLibraryAssets();
    } catch {}
    if (page !== "library") return;
    const target = document.getElementById(targetId);
    if (target && !target.disabled) {
      target.click();
      target.focus();
    }
    return;
  }
  tabs[j].click();
});
document.addEventListener("change", (e) => registry.dispatchChange(e.target));
document.addEventListener("focusin", (e) => registry.dispatchFocusin(e.target));
installCodeKeys(esc);
installSignKeys();
document.addEventListener("input", (e) => {
  registry.dispatchInput(e.target);
  const t = e.target;
  if (t.id === "settings-code-size") applyCodeSizeControl(t.value);
  if (t.id === "globalSearchInput") renderSearchResults(t.value);
  if (t.id === "pythonSearch" && $("pythonNotes")) $("pythonNotes").innerHTML = pythonNotesHtml(t.value);
  if (t.id === "wordSearch" && $("tradeWords")) $("tradeWords").innerHTML = tradeWordsHtml(t.value);
  if (t.id === "webSearch" && $("webNotes")) $("webNotes").innerHTML = webNotesHtml(t.value);
  if (t.id === "search" && $("formulaList")) $("formulaList").innerHTML = formulaItems(t.value);
  if (t.form?.id === "answers") {
    drafts[mode][t.name] = t.value;
    const { note: _, ...figures } = drafts[mode]; // the recommendation has its own copy
    answers.keep(mode, state.pending[mode]?.id, figures);
  }
  if (t.id === "decision") {
    drafts.pro.note = t.value;
    unsent.keep(t.dataset.unsent, t.value);
  }
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  if (registry.submit(form)) return;
  const values = Object.fromEntries(new FormData(form));
  if (form.id === "calc") {
    const r = compute(values.left, values.op, values.right);
    const rounded = r === null ? null : round2(r);
    form.querySelector("output").textContent =
      r === null ? "Use valid numbers and a nonzero divisor." : fmtPlain(rounded);
    $("calcExact").textContent = r === null ? "" : [
      r !== rounded ? "Rounded to 2 decimals. Exact: " + String(+r.toPrecision(12)) : "",
      ...new Set([decimalNote(values.left), decimalNote(values.right)]),
    ].filter(Boolean).join(" ");
    form.querySelector('[data-action="calc-reuse"]').hidden = r === null;
    form.dataset.result = r === null ? "" : String(+r.toPrecision(12));
    return;
  }
  if (form.id !== "answers" || results[mode]) return;
  const read = Object.fromEntries(Object.keys(values).map((k) => [k, readAnswer(values[k], k)]));
  const invalid = Object.keys(values).filter(
    (k) => read[k].error || parseAnswer(read[k].text) === null,
  );
  const unitError = invalid.map((k) => read[k].error).find(Boolean);
  for (const k of Object.keys(values))
    form.elements[k].setAttribute("aria-invalid", invalid.includes(k));
  if (invalid.length) {
    $("error").textContent =
      unitError ??
      "Enter a number in every field, with at most two decimal places and no thousands separators.";
    form.elements[invalid[0]].focus();
    return;
  }
  results[mode] = submit(state, mode, values);
  answers.sent(mode);
  const saved = mode === "pro" && drafts.pro.note !== undefined ? note() : store.save();
  if (saved) drafts[mode] = {};
  go("workspace", "#review");
});
document.addEventListener("click", (e) => {
  // Library: the definition and the worked example are two levels of help
  // (with reference / guided), recorded separately for that metric only.
  const detail = e.target.closest("summary")?.parentElement;
  if (detail && !detail.open && detail.dataset.lesson) {
    const l = lessonById[detail.dataset.lesson];
    const modes = help(state, "definition", lessonSkills(l), l.title + " formula");
    store.save();
    if ($("aid"))
      $("aid").textContent = modes.length
        ? modes.map((m) => (m === "train" ? "Training" : m === "pro" ? "Deep work" : "Open exercise")).join(" and ") + " · reference recorded for " + l.title + "."
        : "No open case uses this formula. Noted as recent study.";
  }
  const entry = detail?.dataset.index ?? detail?.dataset.example;
  if (detail && !detail.open && entry !== undefined) {
    const i = Number(entry);
    const example = detail.dataset.example !== undefined;
    const modes = help(
      state,
      example ? "worked-example" : "definition",
      [metricSkill[keys[i]]],
      formulas[i][0] + (example ? " worked example" : ""),
    );
    store.save();
    if ($("aid"))
      $("aid").textContent = modes.length
        ? modes.map((m) => (m === "train" ? "Training" : "Deep work")).join(" and ") +
          (example ? " · worked example" : " · reference") + " recorded for " + formulas[i][0] + " only."
        : "No open case uses this formula. Noted as recent study.";
  }
  const a = e.target.closest("[data-action]")?.dataset.action;
  if (!a) return;
  rememberWorkLocation();
  if (a.startsWith("retry-load-lab-")) {
    const lab = a.slice("retry-load-lab-".length);
    if (lab === "python" || lab === "atlas") void retryDeferredLab(lab);
    return;
  }
  if (a === "retry-keep-work") {
    const saved = labRetryNotice?.workLocation ?? lastWorkLocation;
    labRetryNotice = null;
    if (saved && ["learn", "train", "pro"].includes(saved.mode)) {
      mode = saved.mode;
      session = ["learn", "train", "pro"].indexOf(saved.mode);
    }
    go(saved?.page ?? "learn");
    return;
  }
  if (a === "reload-page") {
    location.reload();
    return;
  }
  if (a === "retry-global-backup") {
    globalBackupError = "";
    globalBackupPromise = null;
    globalBackupAttempts++;
    if (page === "backup") render();
    void ensureGlobalBackup().then(() => {
      if (page === "backup") renderKeepingFocus();
    }).catch(() => {
      if (page === "backup") render();
    });
    return;
  }
  if (a === "retry-library-assets") {
    libraryAssetError = "";
    libraryAssetsPromise = null;
    libraryAssetAttempts++;
    render();
    void ensureLibraryAssets().then(libraryAssetsLoaded).catch(() => {
      if (page === "library") render();
    });
    return;
  }
  if (a === "retry-search-load") {
    searchLoadError = "";
    searchBuildPromise = null;
    searchContentAttempts++;
    renderSearchResults($("globalSearchInput")?.value ?? "");
    void ensureSearchIndex().then(() => {
      if (searchOpen) renderSearchResults($("globalSearchInput")?.value ?? "");
    }).catch(() => {
      if (searchOpen) renderSearchResults($("globalSearchInput")?.value ?? "");
    });
    return;
  }
  if (!pythonRuntime && (a === "py-goto-top" || a.startsWith("py-goto-"))) {
    if (a === "py-goto-top") focusHeading(document.querySelector("#pyPath h3"));
    else focusModule(a.slice("py-goto-".length));
    return;
  }
  const deferredActionLab = deferredLabForAction(a);
  if (deferredActionLab && !(deferredActionLab === "python" ? pythonRuntime : atlasRuntime)) {
    e.preventDefault();
    const failure = { lab: deferredActionLab, page, action: a, focus: null };
    labFailure[deferredActionLab] = failure;
    labLoadState[deferredActionLab] = { status: "loading", error: null };
    if (deferredActionLab === "python") {
      if (a.startsWith("py-open-")) page = "python:" + a.slice("py-open-".length);
      else if (a === "py-projects") page = "python:projects";
      else if (a === "py-reviews") page = "python:reviews";
      else if (a.startsWith("py-pjopen-")) page = "python:project:" + a.slice("py-pjopen-".length);
      else if (a.startsWith("py-pjshow-")) page = "python:projects";
    }
    const pendingPage = page;
    const loadEpoch = navEpoch;
    render();
    void loadDeferredRuntime(deferredActionLab).then(() => {
      if (labFailure[deferredActionLab] !== failure || navEpoch !== loadEpoch) return;
      labFailure[deferredActionLab] = null;
      // The learner may have moved to another page while the files loaded:
      // never run a stale action or pull them back after a later navigation.
      if (page !== pendingPage) return;
      renderWhenPointerFree(() => {
        if (page === pendingPage && navEpoch === loadEpoch) registry.click(a);
      });
    }).catch(() => {
      if (labFailure[deferredActionLab] !== failure || navEpoch !== loadEpoch) return;
      renderWhenPointerFree(() => {
        if (page !== pendingPage || navEpoch !== loadEpoch) return;
        activeErrorLab = deferredActionLab;
        page = "lab-load-error";
        render();
      });
    });
    return;
  }
  if (registry.click(a)) return;
  if (a.startsWith("unsent-")) {
    const field = document.querySelector(`#main [data-unsent="${CSS.escape(a.slice("unsent-".length))}"]`);
    const text = field && unsent.bringBack(field.dataset.unsent, field.value);
    const box = e.target.closest(".unsent");
    if (text == null) {
      const p = box?.querySelector("p");
      if (p) p.textContent = "Both texts together are too long. Save or shorten the one below first.";
      return;
    }
    field.value = text;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    box?.remove();
    field.focus();
    return;
  }
  if (a.startsWith("missions-goto-")) return focusHeading(document.querySelector(`#${CSS.escape(a.slice("missions-goto-".length))} h2`));
  if (a.startsWith("passport-goto-")) {
    const h = document.querySelector(`#passport-${a.slice("passport-goto-".length)} h2`);
    h?.setAttribute("tabindex", "-1");
    h?.focus({ preventScroll: true });
    h?.scrollIntoView({ block: "start" });
    return;
  }
  if (a.startsWith("learn-tab-")) {
    const next = a.slice("learn-tab-".length);
    learnTab = ["finance", "python", "planned"].includes(next) || (next === "atlas" && atlasUI) ? next : "finance";
    render();
    if (learnTab === "atlas" && atlasUI && !atlasRuntime) ensureLearnAtlas();
    document.getElementById("learn-tab-" + learnTab)?.focus();
    return;
  }
  if (a.startsWith("learn-module-")) {
    const [lab, number] = a.slice("learn-module-".length).split("-");
    go(registry.get(lab).navigation.homePage);
    // The lab may still be opening its saved work.
    const seek = (tries) => {
      if (page === registry.get(lab).navigation.homePage && !focusModule(number) && tries) setTimeout(() => seek(tries - 1), 100);
    };
    return seek(50);
  }
  if (a.startsWith("library-tab-")) {
    libraryTab = LIBRARY_TABS.find((tab) => a === "library-tab-" + tab) ?? "formulas";
    if ((libraryTab === "python" || libraryTab === "web") && !(PY_REFERENCE_CATALOG && (!atlasUI || WEB_REFERENCE_CATALOG)) && !libraryAssetError) {
      render();
      document.getElementById("lib-tab-" + libraryTab)?.focus();
      void ensureLibraryAssets().then(libraryAssetsLoaded).catch(() => {
        if (page === "library") render();
      });
      return;
    }
    render();
    document.getElementById("lib-tab-" + libraryTab)?.focus();
    return;
  }
  if (a === "settings-theme-light" || a === "settings-theme-dark" || a === "settings-theme-system") {
    if (a === "settings-theme-system") setThemeMode("system");
    else setTheme(a === "settings-theme-dark", true);
    if (page === "settings") {
      render();
      document.getElementById(a)?.focus();
    }
    return;
  }
  const NAV_ROUTES = {
    today: "today",
    home: "today",
    learn: "learn",
    lab: "learn",
    route: "learn",
    missions: "missions",
    mission: "missions",
    passport: "passport",
    skill: "passport",
    library: "library",
    book: "library",
    backup: "backup",
    settings: "settings",
    more: "more",
    review: "review",
  };
  if (Object.prototype.hasOwnProperty.call(NAV_ROUTES, a)) {
    return go(NAV_ROUTES[a], a === "route" ? "#path" : "h1");
  }
  if (a.startsWith("session-")) {
    session = Number(a.slice(8));
    return go("today", ".selected");
  }
  if (a.startsWith("mode-")) return setMode(a.slice(5));
  if (a.startsWith("lab-")) {
    const lab = registry.at(Number(a.slice(4)));
    if (!lab) return;
    if (lab.status === "available") return go(lab.navigation.homePage);
    page = "learn";
    learnTab = "planned";
    render();
    const note = $("labNote");
    if (note) {
      note.hidden = false;
      note.textContent = lab.name + " is planned." + (already(lab.id).length ? " What you can already do is listed below." : " It has no content yet.");
      note.focus?.();
    }
    return;
  }
  switch (a) {
    case "theme":
      setTheme(!document.body.classList.contains("dark"), true);
      if (page === "settings") {
        render();
        document.getElementById("theme")?.focus();
      }
      break;
    case "start":
      setMode(["learn", "train", "pro"][session]);
      break;
    case "professional":
      setMode("pro");
      break;
    case "reveal":
      step = 1;
      setMode("learn");
      break;
    case "step-next":
    case "step-back":
      step += a === "step-next" ? 1 : -1;
      lessonSeen();
      store.save();
      go("workspace", ".lesson h2");
      break;
    case "calc-reuse": {
      const form = $("calc");
      form.elements.left.value = form.dataset.result;
      form.elements.right.value = "";
      form.elements.right.focus();
      break;
    }
    case "answer-focus":
      $("answers").elements.paidMediaCAC.focus();
      break;
    case "hint": {
      const p = state.pending.train;
      if (p.hint === 3) return setMode("learn");
      p.hint++;
      help(
        state,
        ["hint", "definition", "solution"][p.hint - 1],
        [metricSkill.paidMediaCAC],
        "CAC hint " + p.hint,
      );
      store.save();
      go("workspace", "#hint");
      break;
    }
    case "retry":
    case "next": {
      if (mode === "pro" && drafts.pro.note !== undefined) note();
      if (a === "next" && !nextCase(state, mode)) {
        $("warning").textContent = "Case limit reached.";
        return;
      }
      drafts[mode] = {};
      answers.sent(mode);
      delete results[mode];
      setMode(mode);
      break;
    }
    case "note": {
      const ok = note();
      if (ok) {
        delete drafts.pro.note;
        unsent.saved($("decision").dataset.unsent);
        document.querySelector("#main .unsent")?.remove();
      }
      $("saved").textContent = ok ? "Saved locally." : "In memory only. Export before leaving.";
      break;
    }
    case "export":
      try {
        download();
        recordExportDownload("financeNative", assessExportScope("financeNative"));
      } catch (e) {
        backupStatusKind = "error";
        backupStatusText = "Finance export failed: " + (e?.message ?? e) + " No Finance backup was produced.";
      }
      break;
    case "keep-work":
      return void refreshKeepWork(askToKeep(), true);
    case "global-export":
      return void exportGlobal();
    case "global-export-v1":
      return void exportGlobal({ version: VERSION_V1 });
    case "backup-export-before-import": {
      if (globalBusy) break;
      const presence = backupSectionPresence();
      return void exportGlobal({ version: presence.atlas ? VERSION_V2 : VERSION_V1 });
    }
    case "global-export-v2":
      return void exportGlobal({ version: VERSION_V2 });
    case "global-export-atlas":
      return void exportAtlasOnly();
    case "global-export-finance": {
      if (globalBusy) break;
      try {
        const b = download();
        const assessment = assessExportScope("financeNative");
        recordExportDownload("financeNative", assessment);
        globalOutcome = null;
        backupStatusKind = "success";
        backupStatusText = (assessment.complete
          ? `Finance-only backup complete and download started (${b.exportedAt.slice(0, 10)}). It does not include Python work.`
          : `Finance-only backup download started (${b.exportedAt.slice(0, 10)}), but it was not a confirmed complete backup of current Finance work: ${assessment.caveats.join(" ")} It does not include Python work.`) + (exportMetaWriteError ? " " + exportMetaWriteError : "");
      } catch (e) {
        backupStatusKind = "error";
        backupStatusText = "Finance export failed: " + (e?.message ?? e) + " No Finance backup was produced.";
      }
      showBackupNews();
      break;
    }
    case "global-export-python":
      return void exportPythonOnly();
    case "python-copy-download":
    case "python-copy-add":
    case "python-copy-aside":
    case "python-copy-continue":
      return void handlePythonCopyAction(a);
    case "global-import-cancel":
      globalImport = null;
      globalPreviewError = "";
      globalOutcome = null;
      journalConflict = null;
      backupStatusText = "";
      if (page === "backup") render();
      break;
    case "global-journal-abandon": {
      if (globalBusy) break;
      if (!tabWritable) {
        backupStatusKind = "error";
        backupStatusText = "This tab is read-only (another tab is active); it cannot abandon the recovery notice.";
        if (page === "backup") render();
        break;
      }
      try {
        if (!abandonImportJournal(prefStorage())) throw Error("The recovery notice could not be cleared by browser storage.");
        journalConflict = null;
        globalImport = null;
        globalPreviewError = "";
        backupStatusKind = "status";
        backupStatusText = "";
        globalOutcome = { kind: "success", title: "Recovery notice abandoned.", lines: ["Only the recovery notice was cleared. Data already imported were kept; nothing was deleted. You can now select a backup file."] };
      } catch (e) {
        backupStatusKind = "error";
        backupStatusText = "Could not abandon the recovery notice: " + (e?.message ?? e);
      }
      if (page === "backup") render();
      break;
    }
    case "global-import-confirm":
      return void confirmGlobalImport();
    case "use-tab":
      return void useThisTab(false);
    case "use-tab-anyway":
      return void useThisTab(true);
    case "resume-writing":
      // QA-002: this tab now holds the lock (the other tab closed). Drafts
      // typed here while read-only are kept for the reloaded page, which
      // saves them as new revisions (history keeps every earlier one).
      pythonUI.keepDraft();
      try {
        sessionStorage.setItem("skilltrail.python.resume", "1");
      } catch {}
      atlasUI?.keepDraft?.();
      {
        const guard = atlasUI?.resumeGuard?.();
        if (guard && !guard.ok) {
          $("warning").innerHTML = `<strong>Resume paused.</strong> ${esc(guard.reason ?? "A pending assistance event could not be kept for the reload.")} ${btn("Resume saving here", "resume-writing")}`;
          break;
        }
      }
      location.reload();
      break;
    case "import-cancel":
      importing = null;
      restoreSessionChoice = false;
      importResult = "";
      $("importPreview").innerHTML = importView();
      break;
    case "import-confirm": {
      const report = applyImport(state, importing.parsed.records);
      let restored = "";
      const restoreSessionOn = document.getElementById("restoreSession")
        ? document.getElementById("restoreSession").checked
        : restoreSessionChoice;
      if (restoreSessionOn) {
        const r = restoreSession(state, importing.parsed.session);
        for (const [k, v] of Object.entries(importing.parsed.prefs))
          if (k === THEME_KEY) applyImportedThemePreference(v === "dark");
        restored =
          " Case numbers restored." +
          (r.restored.length ? ` Open exercise restored: ${registry.describeSessionSlots(r.restored).join(", ")}.` : "") +
          (r.kept.length ? ` Your current open exercise was kept: ${registry.describeSessionSlots(r.kept).join(", ")}.` : "");
        for (const m of r.restored) delete results[m];
      }
      const ok = store.save();
      importing = null;
      restoreSessionChoice = false;
      importResult = `<p class="notice">${ok ? `Imported ${report.added} record${report.added === 1 ? "" : "s"}${report.extended ? ` and continued ${report.extended} game${report.extended === 1 ? "" : "s"}` : ""}.${restored}` : "Imported in memory only. Saving is disabled."}${report.conflicts.length ? ` ${report.conflicts.length} conflict${report.conflicts.length === 1 ? "" : "s"} kept your current version.` : ""}</p>`;
      go("skill", "#importPreview");
      break;
    }
    case "rescue-download-python":
    case "rescue-ask-python":
    case "rescue-aside-python":
    case "rescue-download-atlas":
    case "rescue-ask-atlas":
    case "rescue-aside-atlas":
      void rescueAction(a, { writable: () => tabWritable, download: downloadText, reload: () => location.reload() });
      break;
    case "aside-ask":
      $("asideText").hidden = false;
      $("asideText").querySelector("button").focus();
      break;
    case "aside-confirm":
      if (store.setAside()) location.reload();
      else $("warning").textContent = "Could not set the save aside. Download a backup, then close other Academy tabs and try again.";
      break;
  }
});
$("theme").dataset.action = "theme";
// Display preference only: kept apart from progress so read-only tabs can
// still remember it. Defaults to the system setting. The historical key still
// only accepts light/dark; explicit System is an additive device preference.
const THEME_KEY = "skilltrail.academy.prefs.theme";
const SYSTEM_THEME_MEDIA = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;
function systemPrefersDark() {
  return Boolean(SYSTEM_THEME_MEDIA?.matches);
}
function readThemeMode() {
  if (readDeviceValue(DEVICE_KEYS.themeMode) === "system") return "system";
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark") return "dark";
    if (saved === "light") return "light";
  } catch {}
  return "system";
}
function effectiveThemeDark() {
  if (readDeviceValue(DEVICE_KEYS.themeMode) === "system") return systemPrefersDark();
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark") return true;
    if (saved === "light") return false;
  } catch {}
  return systemPrefersDark();
}
function applyThemeVisual(dark) {
  // Sentier V2 (data-theme on <html>) and the historical `.dark` class on
  // <body> are kept in lockstep; the saved preference format is unchanged.
  document.body.classList.toggle("dark", dark);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  const btnTheme = $("theme");
  if (btnTheme) {
    btnTheme.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    btnTheme.setAttribute("title", dark ? "Switch to light theme" : "Switch to dark theme");
  }
}
function setTheme(dark, remember) {
  if (remember) {
    writeDeviceValue(DEVICE_KEYS.themeMode, null);
    try {
      localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
    } catch {}
  }
  applyThemeVisual(dark);
}
// Imported historical Light/Dark preferences are recorded in their old key,
// but a local explicit System mode stays in force and is never erased.
function applyImportedThemePreference(dark) {
  if (readDeviceValue(DEVICE_KEYS.themeMode) === "system") {
    try {
      localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
    } catch {}
    applyThemeVisual(effectiveThemeDark());
    return;
  }
  setTheme(dark, true);
}
function setThemeMode(mode) {
  if (mode === "system") {
    writeDeviceValue(DEVICE_KEYS.themeMode, "system");
  } else {
    writeDeviceValue(DEVICE_KEYS.themeMode, null);
    try {
      localStorage.setItem(THEME_KEY, mode === "dark" ? "dark" : "light");
    } catch {}
  }
  applyThemeVisual(effectiveThemeDark());
}
function onSystemThemeChange() {
  if (readDeviceValue(DEVICE_KEYS.themeMode) === "system") applyThemeVisual(systemPrefersDark());
}
if (SYSTEM_THEME_MEDIA?.addEventListener) SYSTEM_THEME_MEDIA.addEventListener("change", onSystemThemeChange);
else if (SYSTEM_THEME_MEDIA?.addListener) SYSTEM_THEME_MEDIA.addListener(onSystemThemeChange);
function currentCodeSize() {
  return sanitizeCodeSize(readDeviceValue(DEVICE_KEYS.codeSize)) ?? 14;
}
function applyCodeSize() {
  document.documentElement.style.setProperty("--code-size", currentCodeSize() + "px");
}
function applyMotionPref() {
  if (readDeviceValue(DEVICE_KEYS.motion) === "reduced") document.documentElement.dataset.motion = "reduced";
  else delete document.documentElement.dataset.motion;
}
function applyWrapPref() {
  if (readDeviceValue(DEVICE_KEYS.codeWrap) === "on") document.documentElement.dataset.codeWrap = "on";
  else delete document.documentElement.dataset.codeWrap;
}
function applyDevicePreferences() {
  applyCodeSize();
  applyMotionPref();
  applyWrapPref();
}
try {
  applyThemeVisual(effectiveThemeDark());
  applyDevicePreferences();
} catch {}
function settingsPrefStatus(text) {
  const el = $("settings-pref-status");
  if (el) el.textContent = text;
}
function applyCodeSizeControl(value) {
  const v = sanitizeCodeSize(value);
  if (v == null) return;
  const ok = writeDeviceValue(DEVICE_KEYS.codeSize, String(v));
  applyCodeSize();
  const out = $("settings-code-size-value");
  if (out) out.textContent = v + "px";
  if (page === "settings") settingsPrefStatus(ok ? "" : "This device preference could not be saved in browser storage.");
}
let tabWritable = false;
// Python and ATLAS open their storage in the background: the page of another lab shows
// nothing of theirs, and drawing it again would interrupt what is being typed there.
// A lab answers a click on its own pages at once. What ends in the background (a run, a
// save that fails) waits for the click in progress, which would be lost with its button.
const labRerender = (lab, otherLab) => () => {
  if (page.startsWith(lab) && !clickAwaited) return renderKeepingFocus();
  renderWhenPointerFree(() => {
    if (!isFinanceWorkPage(page) && page !== "library" && !page.startsWith(otherLab)) renderKeepingFocus();
  });
};
const pythonCtx = {
  esc: (x) => esc(x),
  btn: (...a) => btn(...a),
  heading: (...a) => heading(...a),
  go: (t, f) => go(t, f),
  storage: () => {
    try {
      return window.localStorage;
    } catch {
      return { getItem: () => null, setItem: () => { throw Error("no storage"); } };
    }
  },
  writable: () => tabWritable,
  rerender: labRerender("python", "atlas"),
  onNativeExportInitiated: (scope) => recordExportDownload(scope),
};
const atlasCtx = {
  esc: (x) => esc(x),
  btn: (...a) => btn(...a),
  heading: (...a) => heading(...a),
  go: (t, f) => go(t, f),
  writable: () => tabWritable,
  rerender: labRerender("atlas", "python"),
  onNativeExportInitiated: (scope) => recordExportDownload(scope),
  isAtlasPage: () => typeof page === "string" && (page === "atlas" || page.startsWith("atlas:")),
};
const pythonSummary = createPythonSummary({ storage: pythonCtx.storage, writable: () => tabWritable });
const atlasSummary = createAtlasSummary({ writable: () => tabWritable });

function ensureLibraryAssets() {
  if (WEB_REFERENCE_CATALOG && PY_REFERENCE_CATALOG) return Promise.resolve();
  if (!libraryAssetsPromise) {
    libraryAssetError = "";
    libraryAssetsPromise = Promise.all([
      importLazy("./python/reference-catalog.mjs", libraryAssetAttempts),
      importLazy("./atlas/web-notes-catalog.mjs", libraryAssetAttempts),
    ]).then(([py, web]) => {
      PY_REFERENCE_CATALOG = py.PY_REFERENCE_CATALOG;
      pythonNotes = PY_REFERENCE_CATALOG;
      WEB_REFERENCE_CATALOG = web.WEB_REFERENCE_CATALOG;
      webModules = WEB_REFERENCE_CATALOG;
      libraryAssetError = "";
    }).catch((e) => {
      libraryAssetError = "Library files could not be loaded. Check your connection and try again. (" + (e?.message ?? e) + ")";
      libraryAssetsPromise = null;
      throw e;
    });
  }
  return libraryAssetsPromise;
}

async function ensurePythonContent() {
  if (pythonContentPromise) return pythonContentPromise;
  pythonContentPromise = Promise.all([
    importLazy("./python/content/index.mjs", searchContentAttempts),
    importLazy("./python/content/harbor-pine.mjs", searchContentAttempts),
    importLazy("./python/content/projects.mjs", searchContentAttempts),
    importLazy("./python/project-brief.mjs", searchContentAttempts),
  ]).then(([content, harbor, projects, brief]) => {
    PY_MODULES = content.MODULES;
    pyExerciseById = content.exerciseById;
    PRACTICE_TEMPLATES = harbor.PRACTICE_TEMPLATES;
    PROJECT_TEMPLATES = projects.PROJECT_TEMPLATES;
    PROJECT_AFTER = brief.PROJECT_AFTER;
    PROJECT_GOALS = brief.PROJECT_GOALS;
  }).catch((e) => {
    pythonContentPromise = null;
    throw e;
  });
  return pythonContentPromise;
}

async function ensureAtlasSearchContent() {
  if (atlasSearchPromise) return atlasSearchPromise;
  atlasSearchPromise = Promise.all([
    importLazy("./atlas/content.mjs", searchContentAttempts),
    importLazy("./atlas/forms-curriculum.mjs", searchContentAttempts),
    importLazy("./atlas/js-curriculum-content.mjs", searchContentAttempts),
    importLazy("./atlas/js-dom-curriculum.mjs", searchContentAttempts),
  ]).then(([content, forms, js2, js3]) => {
    ATLAS_MODULES = content.ATLAS_MODULES;
    ATLAS_WORK_ITEMS = content.ATLAS_WORK_ITEMS;
    ATLAS_SKILLS = content.ATLAS_SKILLS;
    FORMS_COURSES = forms.FORMS_COURSES;
    getFormsItem = forms.getFormsItem;
    isGitItem = forms.isGitItem;
    isPageItem = forms.isPageItem;
    ATLAS_JS_MODULE2_WORK_ITEMS = js2.ATLAS_JS_MODULE2_WORK_ITEMS;
    ATLAS_JS_DOM_WORK_ITEMS = js3.ATLAS_JS_DOM_WORK_ITEMS;
  }).catch((e) => {
    atlasSearchPromise = null;
    throw e;
  });
  return atlasSearchPromise;
}

function loadPythonRuntime() {
  if (pythonRuntime) return Promise.resolve(pythonRuntime);
  if (!pythonRuntimePromise) {
    labLoadState.python = { status: "loading", error: null };
    pythonRuntimePromise = (async () => {
      const carriedNotice = await pythonSummary.close();
      const attempt = labLoadAttempts.python++;
      const mod = await importLazy("./python/ui.mjs", attempt);
      pythonCtx.initialStorageNotice = carriedNotice ?? null;
      const ui = mod.createPythonUI(pythonCtx);
      pythonCtx.initialStorageNotice = null;
      await ui.whenReady();
      pythonRuntime = ui;
      labLoadState.python = { status: "ready", error: null };
      return ui;
    })().catch((e) => {
      labLoadState.python = { status: "error", error: "Python Workspace files could not be loaded. Check your connection and try again. (" + (e?.message ?? e) + ")" };
      pythonRuntimePromise = null;
      throw e;
    });
  }
  return pythonRuntimePromise;
}

function loadAtlasRuntime() {
  if (atlasRuntime) return Promise.resolve(atlasRuntime);
  if (!atlasRuntimePromise) {
    labLoadState.atlas = { status: "loading", error: null };
    atlasRuntimePromise = (async () => {
      const attempt = labLoadAttempts.atlas++;
      const mod = await importLazy("./atlas/ui.mjs", attempt);
      const ui = mod.createAtlasUI(atlasCtx);
      await ui.whenReady();
      atlasRuntime = ui;
      labLoadState.atlas = { status: "ready", error: null };
      return ui;
    })().catch((e) => {
      labLoadState.atlas = { status: "error", error: "ATLAS files could not be loaded. Check your connection and try again. (" + (e?.message ?? e) + ")" };
      atlasRuntimePromise = null;
      throw e;
    });
  }
  return atlasRuntimePromise;
}

function ensureGlobalBackup() {
  if (globalBackup) return Promise.resolve(globalBackup);
  if (!globalBackupPromise) {
    globalBackupPromise = importLazy("./global-backup.mjs", globalBackupAttempts).catch(async (e) => {
      // One request lost on the way: when the file answers now, load it once more,
      // under a new name since the browser may remember the failure.
      if (e instanceof SyntaxError || !(await fetch(new URL("global-backup.mjs", import.meta.url)).then((r) => r.ok, () => false))) throw e;
      return importLazy("./global-backup.mjs", `${globalBackupAttempts}b`);
    }).then((m) => {
      globalBackup = m;
      globalBackupError = "";
      MAX_GLOBAL_BACKUP_BYTES = m.MAX_GLOBAL_BACKUP_BYTES;
      VERSION_V1 = m.VERSION_V1;
      VERSION_V2 = m.VERSION_V2;
      buildGlobalBackup = m.buildGlobalBackup;
      pythonWithinLimit = m.pythonWithinLimit;
      parseGlobalBackup = m.parseGlobalBackup;
      previewGlobalImport = m.previewGlobalImport;
      serializeGlobalBackup = m.serializeGlobalBackup;
      readPreferences = m.readPreferences;
      readPreferenceRaw = m.readPreferenceRaw;
      applyPreferences = m.applyPreferences;
      applyGlobalImport = m.applyGlobalImport;
      mergeFinanceIntoState = m.mergeFinanceIntoState;
      sha256Text = m.sha256Text;
      return m;
    }).catch((e) => {
      globalBackupError = "Backup files could not be loaded. Check your connection and try again. (" + (e?.message ?? e) + ")";
      globalBackupPromise = null;
      throw e;
    });
  }
  return globalBackupPromise;
}

// QA13.1-LIVE-001: while python/ui.mjs is opening, its storage is handed over
// from pythonSummary. Data reads and exports must never observe the summary
// after it was closed for that handover: wait for the runtime that is already
// loading, then read the same confirmed storage. A failed load leaves the
// summary in charge (it safely reopens the confirmed document).
async function withPythonRuntimeOrSummary(method, args, fallback) {
  if (pythonRuntime) return pythonRuntime[method](...args);
  if (pythonRuntimePromise) {
    try {
      const runtime = await pythonRuntimePromise;
      if (runtime) return runtime[method](...args);
    } catch {}
    if (pythonRuntime) return pythonRuntime[method](...args);
  }
  return fallback();
}
const pythonUI = {
  prepare: () => withPythonRuntimeOrSummary("prepare", [], () => pythonSummary.prepare()),
  whenReady: () => (pythonRuntime ? pythonRuntime.whenReady() : (pythonRuntimePromise ?? loadPythonRuntime()).then((rt) => rt.whenReady())),
  todaySummary: () => withPythonRuntimeOrSummary("todaySummary", [], () => pythonSummary.todaySummary()),
  pendingSessionDraft: () => (pythonRuntime ? pythonRuntime.pendingSessionDraft() : pythonSummary.pendingSessionDraft()),
  saveStatus: () => {
    if (pythonRuntime) return pythonRuntime.saveStatus();
    if (pythonRuntimePromise) return { state: "loading", text: "Opening your saved Python work." };
    return pythonSummary.saveStatus();
  },
  flushPending: () => withPythonRuntimeOrSummary("flushPending", [], () => pythonSummary.flushPending()),
  exportNativeBackup: (...a) => withPythonRuntimeOrSummary("exportNativeBackup", a, () => pythonSummary.exportNativeBackup(...a)),
  exportCompleteBackup: (...a) => withPythonRuntimeOrSummary("exportCompleteBackup", a, () => pythonSummary.exportCompleteBackup(...a)),
  dataSnapshot: () => withPythonRuntimeOrSummary("dataSnapshot", [], () => pythonSummary.dataSnapshot()),
  applyBackupText: (text) => withPythonRuntimeOrSummary("applyBackupText", [text], () => pythonSummary.applyBackupText(text)),
  addLocalCopy: (...a) => withPythonRuntimeOrSummary("addLocalCopy", a, () => pythonSummary.addLocalCopy(...a)),
  keepLocalCopyAside: (...a) => withPythonRuntimeOrSummary("keepLocalCopyAside", a, () => pythonSummary.keepLocalCopyAside(...a)),
  continueWithLocalCopy: (...a) => withPythonRuntimeOrSummary("continueWithLocalCopy", a, () => pythonSummary.continueWithLocalCopy(...a)),
  copyStatus: () => (pythonRuntime ? pythonRuntime.copyStatus?.() ?? null : pythonSummary.copyStatus()),
  localCopyText: () => (pythonRuntime ? pythonRuntime.localCopyText?.() ?? null : pythonSummary.localCopyText()),
  keepDraft: () => pythonRuntime?.keepDraft?.(),
  storageReport: () => (pythonRuntime ? pythonRuntime.storageReport() : pythonSummary.storageReport()),
  storageHealth: () => (pythonRuntime ? pythonRuntime.storageHealth() : pythonSummary.storageHealth()),
  statusOf: (id) => (pythonRuntime ? pythonRuntime.statusOf(id) : pythonSummary.statusOf(id)),
  render: (page) => (pythonRuntime ? pythonRuntime.render(page) : null),
  crumb: (page) => (pythonRuntime ? pythonRuntime.crumb(page) : "Python workspace"),
  click: (action) => pythonRuntime?.click(action),
  input: (el) => pythonRuntime?.input(el),
  change: (el) => pythonRuntime?.change(el),
  keydown: (event) => pythonRuntime?.keydown(event),
  passport: () => (pythonRuntime ? pythonRuntime.passport() : ""),
};

// ATLAS stays a local development prototype: disabled by default, enabled
// only on a localhost/loopback origin with the explicit ?atlas=1 opt-in.
// A build without the reviewed hosted descriptor (atlas/hosted.mjs) keeps Web
// Development announced as planned and exposes no ATLAS page, action, passport
// section or evidence. The private QA bundle enables it. See atlas/activation.mjs.
const atlasPreviewEnabled = isAtlasPreviewEnabled(globalThis.location);
const atlasUI = atlasPreviewEnabled
  ? {
      prepare: () => (atlasRuntime ? atlasRuntime.prepare() : atlasSummary.prepare()),
      whenReady: () => (atlasRuntime ? atlasRuntime.whenReady() : loadAtlasRuntime().then((rt) => rt.whenReady())),
      todaySummary: async () => {
        if (atlasRuntime) return atlasRuntime.todaySummary();
        const summary = await atlasSummary.todaySummary();
        if (summary?.needsFull) {
          const rt = await loadAtlasRuntime();
          return rt.todaySummary();
        }
        return summary;
      },
      keepDraft: () => atlasRuntime?.keepDraft?.(),
      flushPendingForGlobal: () => (atlasRuntime ? atlasRuntime.flushPendingForGlobal() : Promise.resolve()),
      backupSnapshot: async () => (await loadAtlasRuntime()).backupSnapshot(),
      exportNativeBackup: async (...a) => (await loadAtlasRuntime()).exportNativeBackup(...a),
      exportCompleteBackup: async (...a) => (await loadAtlasRuntime()).exportCompleteBackup(...a),
      applyNativeBackup: async (backup) => (await loadAtlasRuntime()).applyNativeBackup(backup),
      saveStatus: () => {
        if (atlasRuntime) return atlasRuntime.saveStatus();
        if (todayData.atlasError) return { state: "storage-error", text: "Storage error - " + todayData.atlasError + " Not saved." };
        if (!todayData.atlasLoaded) return { state: "loading", text: "Opening your saved ATLAS work." };
        const summary = todayData.atlas;
        if (!summary || summary.ready === false || summary.state === "storage-error" || summary.state === "error") {
          return { state: "storage-error", text: "Storage error - " + (summary?.error ?? "ATLAS saved work could not be checked.") + " Not saved." };
        }
        if (!tabWritable || summary.readOnly || summary.state === "readonly") {
          return { state: "readonly", text: "Read-only - this tab cannot save ATLAS work." };
        }
        if (summary.state === "notsaved" || (summary.unsavedCount ?? 0) > 0 || (summary.unsavedFormsDrafts?.length ?? 0) > 0 || (summary.unsavedJsAssistance?.length ?? 0) > 0) {
          return { state: "notsaved", text: "Not saved - ATLAS work is kept only in this tab until it is saved to storage." };
        }
        return { state: "saved", text: "Saved on this device." };
      },
      storageReport: () => (atlasRuntime ? atlasRuntime.storageReport() : null),
      resumeGuard: () => (atlasRuntime ? atlasRuntime.resumeGuard() : { ok: true }),
      render: (page) => (atlasRuntime ? atlasRuntime.render(page) : null),
      crumb: (page) => (atlasRuntime ? atlasRuntime.crumb(page) : "ATLAS"),
      click: (action) => atlasRuntime?.click(action),
      input: (el) => atlasRuntime?.input(el),
      change: (el) => atlasRuntime?.change(el),
      keydown: (event) => atlasRuntime?.keydown(event),
      passport: () => (atlasRuntime ? atlasRuntime.passport() : ""),
      describeSessionSlot: (slot) => {
        if (atlasRuntime && typeof atlasRuntime._state === "object") {
          if (slot === "atlas") return "ATLAS";
          const id = typeof slot === "string" ? slot.replace(/^atlas:(?:work:|forms:|lesson:)?/, "") : "";
          const item = atlasWorkItem(id);
          return item ? "ATLAS � " + item.title : null;
        }
        return null;
      },
    }
  : null;
const registry = createLabRegistry([
  createFinanceLabDefinition({ lessonsUI, renderWorkspace: () => workspace() }),
  createDeferredPythonLabDefinition({ ui: pythonUI }),
  ...(atlasUI ? [createDeferredAtlasLabDefinition({ ui: atlasUI })] : []),
  ...PLANNED_LABS.filter((lab) => !(atlasUI && lab.id === "web-development")),
]);

function deferredLabForPage(pageName) {
  if (pageName === "python" || pageName.startsWith("python:")) return "python";
  if (pageName === "atlas" || pageName.startsWith("atlas:")) return atlasUI ? "atlas" : null;
  return null;
}
function deferredLabForAction(action) {
  if (action.startsWith("py-")) return "python";
  if (action.startsWith("atlas-")) return atlasUI ? "atlas" : null;
  return null;
}
function labLabel(lab) {
  return lab === "python" ? "Python Workspace" : "ATLAS";
}
function deferredPythonLoadingHtml(pageName) {
  if (pageName === "python:projects") {
    return heading("PYTHON PROJECTS", "Loading projects…", "Several files, one entry point, your own tests.") +
      `<div class="section panel" id="labLoading" role="status"><p class="muted">Loading Python projects…</p><p class="tiny muted">A .zip of text files (.py, .csv, .json, .txt, .html, .md), at most 12 files. Archives that point outside the project, contain links, or unpack to more than 2 MB are refused.</p></div>`;
  }
  return `<div class="section panel" id="labLoading" role="status" data-lab="python"><p class="tag" id="pyStatus" role="status" data-runs="0">Loading Python workspace.</p><p class="muted">Loading the Python Workspace files only when you open this laboratory.</p></div>`;
}
function labRetryNoticeHtml(lab) {
  const notice = labRetryNotice;
  if (!notice || notice.lab !== lab) return "";
  if (notice.kind === "storage") {
    return `<div class="notice" id="labRetryStorageError" role="alert"><p><strong>Automatic reload is unavailable.</strong> The marker for resuming this laboratory could not be saved or read back in this tab, so nothing was reloaded. Your saved work is unchanged. Try again, or reload the page yourself when ready.</p></div>`;
  }
  const reasons = (notice.reasons ?? []).map((reason) => `<li>${esc(reason)}</li>`).join("");
  return `<div class="notice" id="labRetryKeptWork" role="status"><p><strong>Automatic reload was paused to keep your unsaved work.</strong> Reloading now could lose work that is not confirmed saved:</p><ul>${reasons}</ul><p>Nothing was reloaded and nothing was submitted automatically. Return to your work to save or submit it, then try again.</p><div class="actions">${btn("Return to my work", "retry-keep-work", true)}</div></div>`;
}
// A file that failed once stays failed in this page, whatever the network does
// next: when a second try fails too, only a reload can bring it in.
function loadAgainHtml(action, attempts) {
  if (!attempts) return `<div class="actions">${btn("Try again", action, true)}</div>`;
  const reasons = workAtRiskReasons().map((reason) => `<li>${esc(reason)}</li>`).join("");
  return `<p>If your connection is back, reload the page, then come back here.${reasons ? " Reloading now could lose:" : ""}</p>${reasons ? `<ul>${reasons}</ul>` : ""}<div class="actions">${btn("Reload the page", "reload-page", true)}${btn("Try again", action)}</div>`;
}
function labErrorHtml(lab, error) {
  return `<div class="section panel" id="labLoadError" role="alert" data-lab="${esc(lab)}"><h1>${esc(labLabel(lab))} could not be loaded</h1><p class="notice">${esc(error || "A required file could not be loaded. Check your connection and try again.")}</p><p class="tiny muted">The files of this laboratory are loaded only when it opens. Nothing saved on this device has been changed.</p>${labRetryNoticeHtml(lab)}<div class="actions">${btn("Try again", "retry-load-lab-" + lab, true)}</div></div>`;
}
function loadDeferredRuntime(lab) {
  return lab === "python" ? loadPythonRuntime() : loadAtlasRuntime();
}
const LAB_RETRY_KEY = "skilltrail.academy.lab-retry";
function clearLabRetryIntent() {
  try {
    sessionStorage.removeItem(LAB_RETRY_KEY);
  } catch {}
}
function saveLabRetryIntent(intent) {
  let text;
  try {
    text = JSON.stringify(intent);
  } catch {
    return { ok: false, error: "The resume marker could not be written." };
  }
  try {
    sessionStorage.setItem(LAB_RETRY_KEY, text);
    if (sessionStorage.getItem(LAB_RETRY_KEY) !== text) {
      clearLabRetryIntent();
      return { ok: false, error: "The resume marker could not be read back." };
    }
    return { ok: true };
  } catch {
    clearLabRetryIntent();
    return { ok: false, error: "The browser refused to keep the resume marker." };
  }
}
function takeLabRetryIntent() {
  try {
    const raw = sessionStorage.getItem(LAB_RETRY_KEY);
    if (!raw) return null;
    clearLabRetryIntent();
    const intent = JSON.parse(raw);
    if (!intent || (intent.lab !== "python" && intent.lab !== "atlas")) return null;
    return intent;
  } catch {
    return null;
  }
}
function applyLabRetryIntent(intent) {
  if (!intent || (intent.lab === "atlas" && !atlasUI)) return;
  labLoadState[intent.lab] = { status: "loading", error: null };
  go(intent.lab === "python" ? "python" : "atlas");
  const epoch = navEpoch;
  const op = ++labRetryEpoch;
  const target = page;
  void loadDeferredRuntime(intent.lab).then(() => {
    // A later navigation or newer request invalidates this intent; the
    // technical module load itself is left to finish.
    if (navEpoch !== epoch || labRetryEpoch !== op || page !== target) return;
    if (intent.action) registry.click(intent.action);
    else renderKeepingFocus();
  }).catch(() => {
    if (navEpoch !== epoch || labRetryEpoch !== op) return;
    activeErrorLab = intent.lab;
    renderWhenPointerFree(() => {
      if (navEpoch === epoch && labRetryEpoch === op) render();
    });
  });
}
function retryDeferredLab(lab) {
  const failure = labFailure[lab];
  const epoch = navEpoch;
  const op = ++labRetryEpoch;
  const current = () => navEpoch === epoch && labRetryEpoch === op;
  labLoadState[lab] = { status: "loading", error: null };
  return loadDeferredRuntime(lab).then(() => {
    if (!current()) return;
    labFailure[lab] = null;
    if (labRetryNotice?.lab === lab) labRetryNotice = null;
    if (failure?.action) {
      if (failure.page && page !== failure.page) {
        page = failure.page;
        render();
      }
      registry.click(failure.action);
      return;
    }
    if (failure?.page) page = failure.page;
    else if (page === "lab-load-error") page = lab === "python" ? "python" : "atlas";
    renderKeepingFocus();
  }).catch(async () => {
    if (!current()) return;
    const stillOnFailure = () =>
      page === "lab-load-error" ? activeErrorLab === lab : deferredLabForPage(page) === lab && labLoadState[lab].status === "error";
    // A failed static dependency stays in this document's module map. When
    // the entry file is reachable again and the learner is still on this
    // failure, reload once with a one-shot intent so a fresh module map loads
    // the lab and returns to the same place - never when unconfirmed work would
    // be lost, never without a verified marker, and never for a stale request.
    if (stillOnFailure()) {
      let entry = null;
      try {
        entry = new URL(lab === "python" ? "./python/ui.mjs" : "./atlas/ui.mjs", import.meta.url).href;
      } catch {}
      let reachable = false;
      if (entry) {
        try {
          const response = await fetch(entry, { cache: "no-store" });
          reachable = response.ok;
        } catch {}
      }
      if (!current() || !stillOnFailure()) return;
      if (reachable && typeof location !== "undefined" && typeof location.reload === "function") {
        const reasons = workAtRiskReasons();
        if (reasons.length) {
          labRetryNotice = { lab, kind: "work", reasons, workLocation: lastWorkLocation ? { ...lastWorkLocation } : null };
          renderKeepingFocus();
          return;
        }
        const stored = saveLabRetryIntent({ lab, action: failure?.action ?? null, page: failure?.page ?? null });
        if (!stored.ok) {
          labRetryNotice = { lab, kind: "storage", reasons: [stored.error] };
          renderKeepingFocus();
          return;
        }
        // Last-moment check: work may have appeared during the async probe.
        const lateReasons = workAtRiskReasons();
        if (lateReasons.length) {
          clearLabRetryIntent();
          labRetryNotice = { lab, kind: "work", reasons: lateReasons, workLocation: lastWorkLocation ? { ...lastWorkLocation } : null };
          renderKeepingFocus();
          return;
        }
        if (!current() || !stillOnFailure()) {
          clearLabRetryIntent();
          return;
        }
        location.reload();
        return;
      }
    }
    if (!current() || !stillOnFailure()) return;
    render();
  });
}
function loadFailurePage(lab, failure) {
  labFailure[lab] = failure ?? labFailure[lab] ?? { lab, page: deferredLabForPage(page) === lab ? page : null, action: null };
  activeErrorLab = lab;
  page = "lab-load-error";
  render();
}
function ensurePassportSections() {
  if (passportLoadPromise) return passportLoadPromise;
  if (passportAsked === navEpoch) return Promise.resolve();
  passportAsked = navEpoch;
  const jobs = [];
  if (!pythonRuntime) jobs.push(loadPythonRuntime());
  if (atlasUI && !atlasRuntime) jobs.push(loadAtlasRuntime());
  if (!jobs.length) return Promise.resolve();
  passportLoadPromise = Promise.allSettled(jobs).then(() => {
    passportLoadPromise = null;
    renderWhenPointerFree(() => {
      if (page === "passport") renderKeepingFocus();
    });
  });
  return passportLoadPromise;
}
function ensureLearnAtlas() {
  if (!atlasUI || atlasRuntime) return;
  if (labLoadState.atlas.status === "loading" || learnAtlasAsked === navEpoch) return;
  learnAtlasAsked = navEpoch;
  labLoadState.atlas = { status: "loading", error: null };
  const redraw = () => renderWhenPointerFree(() => {
    if (page === "learn" && learnTab === "atlas") renderKeepingFocus();
  });
  void loadAtlasRuntime().then(redraw, redraw);
}
// The Learn page offers the Python Workspace row. Opening it must never show
// an empty or half-loaded workspace: start loading the runtime as soon as the
// lab list is shown, keep the row busy (not clickable) until it is ready, then
// draw the row. If loading fails silently here, the row comes back and the
// normal lab error page and Try again stay available when it is opened.
function refreshLearnPythonRows() {
  const labs = registry.all();
  const i = labs.findIndex((lab) => lab.id === "python");
  if (i < 0) return;
  for (const el of document.querySelectorAll('[data-loading-lab="python"]')) {
    if (el.isConnected) el.outerHTML = labRowButton(labs[i], i);
  }
}
function prepareLearnPython() {
  if (pythonRuntime) {
    learnPythonPreload = "ready";
    return;
  }
  if (learnPythonPreload !== "idle") return;
  learnPythonPreload = "loading";
  void loadPythonRuntime().then(() => {
    learnPythonPreload = "ready";
    if (page === "learn") refreshLearnPythonRows();
  }).catch(() => {
    learnPythonPreload = "failed";
    if (page === "learn") refreshLearnPythonRows();
  });
}
// UX-003: optional, same-origin static metadata generated by packaging; local
// files or standalone builds fall back honestly without inventing a version.
loadVersion().then((loaded) => showVersion(document.getElementById("versionBadge"), loaded));

// ---------- Lot 4 — import file preservation, global save indicator ----------
// Fills its own box only: drawing the page again could drop a backup file the
// learner has just chosen.
function showKeepWork() {
  const box = $("keepWork");
  if (!box || !KEEP_TEXT[keepWork]) return;
  box.innerHTML = `<p>${KEEP_TEXT[keepWork]}</p>${keepWork === "ask" ? `<div class="actions">${btn("Ask it to keep my work", "keep-work")}</div>` : ""}`;
}
async function refreshKeepWork(answer, focus = false) {
  keepWork = (await answer) || keepWork;
  if (page !== "backup") return;
  showKeepWork();
  if (focus) $("keepWork")?.focus();
}
function restoreGlobalImportFileInput() {
  const file = globalImport?.file;
  const input = $("globalImportFile");
  if (!file || !input) return;
  try {
    if (input.files?.length === 1 && input.files[0] === file) return;
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
  } catch {}
}

let savePanelOpen = false;
let saveIndicatorScheduled = false;
let saveLastAnnounced = "";
function normalizeSaveState(state) {
  if (state === "read-only") return "readonly";
  if (state === "failed" || state === "not-saved" || state === "error") return "notsaved";
  if (["saved", "saving", "notsaved", "readonly", "storage-error", "loading"].includes(state)) return state;
  return "";
}
const ENGINE_SAVE_TEXT = Object.freeze({
  saved: "Saved on this device",
  saving: "Saving…",
  notsaved: "Not saved",
  readonly: "Read-only",
  "storage-error": "Storage error",
  loading: "Loading…",
});
// Missing or unknown engine states must never be read as a save confirmation.
export function interpretEngineSaveStatus(status, label = "Engine") {
  const state = normalizeSaveState(status?.state);
  if (!state) return { state: "notsaved", text: `Not saved — ${label} saving status could not be confirmed.` };
  const text = typeof status?.text === "string" && status.text ? status.text : ENGINE_SAVE_TEXT[state];
  const out = { state, text };
  for (const key of ["primaryAvailable", "completeness", "completeBackupPossible", "fallback", "fallbackKind", "fallbackWriteConfirmed"]) {
    if (status && status[key] !== undefined) out[key] = status[key];
  }
  return out;
}
function financeHasUnsavedDrafts() {
  if (!state) return false;
  try {
    if (Object.values(drafts).some((d) => d && Object.values(d).some((v) => String(v ?? "").trim() !== ""))) return true;
    if (drafts.pro.note !== undefined) {
      const currentCaseId = scenario(state, "pro").id;
      const savedNote = recommendation(state, currentCaseId) ?? "";
      if (drafts.pro.note !== savedNote) return true;
    }
    if (lessonsUI?.hasUnsavedDrafts?.()) return true;
  } catch {}
  return false;
}
function isFinanceWorkPage(pageName) {
  return pageName === "workspace" || pageName === "finance" || pageName === "review" || pageName.startsWith("lesson:") || pageName.startsWith("chapter:") || pageName.startsWith("review-item:");
}
function pythonWorkRiskReasons() {
  const reasons = [];
  if (pythonUI?.pendingSessionDraft?.()) reasons.push("Python code kept only in this tab is not confirmed saved.");
  if (pythonRuntime) {
    try {
      const status = interpretEngineSaveStatus(pythonRuntime.saveStatus?.(), "Python workspace");
      if (status.state !== "saved") reasons.push("Python workspace changes are not confirmed saved (" + (status.text || status.state) + ").");
    } catch {
      reasons.push("Python workspace saving status could not be confirmed.");
    }
  }
  return reasons;
}
function atlasWorkRiskReasons() {
  const reasons = [];
  if (atlasRuntime) {
    try {
      const status = interpretEngineSaveStatus(atlasRuntime.saveStatus?.(), "ATLAS");
      if (status.state !== "saved") reasons.push("ATLAS changes are not confirmed saved (" + (status.text || status.state) + ").");
      const guard = atlasRuntime.resumeGuard?.();
      if (guard && !guard.ok) reasons.push("An ATLAS assistance event is kept only in this tab.");
    } catch {
      reasons.push("ATLAS saving status could not be confirmed.");
    }
  } else if (todayData.atlas && ((todayData.atlas.unsavedCount ?? 0) > 0 || (todayData.atlas.unsavedFormsDrafts?.length ?? 0) > 0 || (todayData.atlas.unsavedJsAssistance?.length ?? 0) > 0)) {
    reasons.push("ATLAS drafts or assistance are kept only in this tab and are not confirmed saved.");
  }
  return reasons;
}
// Anything that an automatic reload could lose and that the user did not
// confirm saved yet. Checked just before the reload fallback of a failed lab
// load; a lab failure alone is never treated as permission to reload.
function workAtRiskReasons() {
  const reasons = [];
  if (financeHasUnsavedDrafts()) reasons.push("Finance answers, spreadsheet cells or lesson drafts are kept only in this tab and are not confirmed saved.");
  if (importing) reasons.push("A Finance import file is selected or being imported.");
  if (globalImport || globalBusy) reasons.push("A global backup import or export is waiting for confirmation or in progress.");
  reasons.push(...pythonWorkRiskReasons(), ...atlasWorkRiskReasons());
  return reasons;
}
function rememberWorkLocation() {
  if (!page || page === "learn" || page === "lab-load-error") return;
  if (isFinanceWorkPage(page) && financeHasUnsavedDrafts()) lastWorkLocation = { page, mode };
  else if ((page === "backup" || page === "passport") && (importing || globalImport || globalBusy)) lastWorkLocation = { page, mode };
  else if (page.startsWith("python") && pythonWorkRiskReasons().length) lastWorkLocation = { page, mode };
  else if (page.startsWith("atlas") && atlasWorkRiskReasons().length) lastWorkLocation = { page, mode };
}
function financeSaveStatus() {
  if (!store) return { state: "loading", text: "Opening your saved Finance work…" };
  if (!tabWritable) return { state: "readonly", text: "Read-only — " + (navigator.locks ? "Skilltrail is open in another tab." : "this browser cannot save safely across tabs.") };
  if (store.unreadable().length || store.blocked()) {
    return { state: "storage-error", text: "Storage error — " + (financeBlockedMessage || "local Finance saving is disabled.") };
  }
  if (financeHasUnsavedDrafts()) {
    return { state: "notsaved", text: "Not saved — Finance answers or drafts are kept only in this tab's memory until you submit or save them." };
  }
  return { state: "saved", text: "Saved on this device" };
}
function pythonSaveStatus() {
  try {
    if (typeof pythonUI?.saveStatus !== "function") return interpretEngineSaveStatus(null, "Python workspace");
    return interpretEngineSaveStatus(pythonUI.saveStatus(), "Python workspace");
  } catch {
    return { state: "storage-error", text: "Storage error — Python status unavailable." };
  }
}
function atlasSaveStatus() {
  try {
    if (typeof atlasUI?.saveStatus !== "function") return interpretEngineSaveStatus(null, "ATLAS");
    return interpretEngineSaveStatus(atlasUI.saveStatus(), "ATLAS");
  } catch {
    return { state: "storage-error", text: "Storage error — ATLAS status unavailable." };
  }
}
function globalSaveStatus() {
  const engines = [
    { key: "finance", label: "Finance & Analytics", ...financeSaveStatus() },
    { key: "python", label: "Python workspace", ...pythonSaveStatus() },
  ];
  if (atlasUI) engines.push({ key: "atlas", label: "ATLAS", ...atlasSaveStatus() });
  else engines.push({ key: "atlas", label: "ATLAS", state: "not-enabled", text: "Not enabled in this mode (outside this URL's active scope)." });
  const active = engines.filter((e) => e.state !== "not-enabled");
  const pick = ["storage-error", "notsaved", "readonly", "loading", "saving"].map((s) => active.find((e) => e.state === s)).find(Boolean);
  const state = pick?.state ?? (active.length && active.every((e) => e.state === "saved") ? "saved" : "notsaved");
  const labels = { saved: "Saved on this device", saving: "Saving…", notsaved: "Not saved", readonly: "Read-only", "storage-error": "Storage error", loading: "Loading…" };
  const shortLabels = { saved: "Saved", saving: "Saving…", notsaved: "Not saved", readonly: "Read-only", "storage-error": "Storage error", loading: "Loading…" };
  return { state, label: labels[state], shortLabel: shortLabels[state], engines, detail: pick ? `${pick.label}: ${pick.text}` : state === "saved" ? "All active workspaces are saved on this device." : "Saving status for an active workspace could not be confirmed." };
}
function lastBackupPanelSummaryText() {
  const info = readExportMetadata();
  const parts = [];
  if (!info.readable || !info.schemaOk) parts.push(info.problem || "Last backup download date unavailable.");
  else {
    const atlasAvailable = backupSectionPresence().atlas;
    const complete = globalCompleteExportEntry(info);
    if (complete) parts.push(`${formatExportDate(complete.at)} — ${complete.scope === "globalV2" ? "global version 2 complete backup" : "global version 1 compatibility backup"} (initiated ${exportAgeDays(complete.at)} day${exportAgeDays(complete.at) === 1 ? "" : "s"} ago). Changes after it are not in that file.`);
    else parts.push("no complete global backup download recorded on this device yet.");
    const latestGlobal = latestExportEntry(info.scopes, ["globalV1", "globalV2"]);
    if (latestGlobal && !info.quality?.[latestGlobal.scope]) {
      parts.push(`Latest global download (${formatExportDate(latestGlobal.at)}) is from older metadata with unknown completeness; it is not counted as a confirmed complete backup.`);
    } else if (latestGlobal && info.quality?.[latestGlobal.scope] && !info.quality[latestGlobal.scope].complete) {
      const q = info.quality[latestGlobal.scope];
      parts.push(`Latest global download (${formatExportDate(latestGlobal.at)}) was initiated, but it was not a confirmed complete backup of current work${q.caveats.length ? ": " + q.caveats.join(" ") : "."}`);
    }
    if (atlasAvailable && !complete && info.completeScopes?.globalV1) parts.push(`A global version 1 compatibility download was initiated ${formatExportDate(info.completeScopes.globalV1)}; it excludes ATLAS and is not a complete backup here.`);
    const partial = ["financeNative", "pythonNative", "atlasNative"].map((k) => ({ k, at: info.scopes[k] })).filter((x) => x.at).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
    if (partial) {
      let line = `Latest native/partial download: ${EXPORT_SCOPE_LABELS[partial.k]} — ${formatExportDate(partial.at)}.`;
      const pq = info.quality?.[partial.k];
      if (pq && !pq.complete) line += " It was not a confirmed complete backup of current work in that scope.";
      parts.push(line);
    }
    if (info.problem) parts.push(info.problem);
  }
  if (exportMetaWriteError) parts.push(exportMetaWriteError);
  return parts.join(" ");
}
function renderSavePanel(summary = globalSaveStatus()) {
  const panel = $("saveIndicatorPanel");
  if (!panel) return;
  const rows = summary.engines
    .map((e) => `<li data-save-engine="${esc(e.key)}" data-state="${esc(e.state)}"><strong>${esc(e.label)}</strong> — ${esc(e.state === "saved" ? "Saved on this device" : e.text)}</li>`)
    .join("");
  const resume = document.querySelector('#warning [data-action="resume-writing"]');
  panel.innerHTML = `<div class="sectionhead"><h2>Save status</h2><button type="button" class="btn small" data-action="save-indicator-close" aria-label="Close save status">Close</button></div>
    <p class="tiny" role="status"><strong>${esc(summary.label)}</strong>${summary.state === "saved" ? "" : " — " + esc(summary.detail)}</p>
    <ul class="tiny save-engine-list">${rows}</ul>
    <p class="tiny muted">Saving keeps your work in this browser. A backup download is a separate file copied at one moment; later changes are not in that file and Academy cannot confirm that a downloaded file was written to disk.</p>
    <p class="tiny" id="savePanelBackupSummary"><strong>Last backup download initiated:</strong> ${esc(lastBackupPanelSummaryText())}</p>
    <div class="actions">${btn("Open Backup", "backup")}${btn("Export Finance now", "global-export-finance")}${btn("Export Python now", "global-export-python")}${atlasUI ? btn("Export ATLAS now", "global-export-atlas") : ""}${resume ? btn("Resume saving here", "resume-writing") : ""}</div>`;
}
function updateSaveIndicator() {
  const btn = $("saveIndicator");
  if (!btn) return;
  const summary = globalSaveStatus();
  if (btn.dataset.saveState !== summary.state) btn.dataset.saveState = summary.state;
  const full = btn.querySelector(".save-full");
  const short = btn.querySelector(".save-short");
  if (full && full.textContent !== summary.label) full.textContent = summary.label;
  if (short && short.textContent !== summary.shortLabel) short.textContent = summary.shortLabel;
  const aria = `Save status: ${summary.label}. Open save status details`;
  if (btn.getAttribute("aria-label") !== aria) btn.setAttribute("aria-label", aria);
  const title = `${summary.label} — open save status details`;
  if (btn.getAttribute("title") !== title) btn.setAttribute("title", title);
  const live = $("saveIndicatorLive");
  if (live && summary.label !== saveLastAnnounced) {
    saveLastAnnounced = summary.label;
    const concerned = summary.engines.find((e) => e.state !== "saved" && e.state !== "not-enabled" && e.state !== "saving" && e.state !== "loading");
    live.textContent = summary.state === "saved"
      ? `Save status: ${summary.label}.`
      : `Save status: ${summary.label}${concerned ? ` — ${concerned.label}` : ""}. Open save status for details.`;
  }
  if (savePanelOpen) renderSavePanel(summary);
}
function scheduleSaveIndicatorUpdate() {
  if (saveIndicatorScheduled) return;
  saveIndicatorScheduled = true;
  const run = () => {
    saveIndicatorScheduled = false;
    try {
      updateSaveIndicator();
    } catch {}
  };
  if (typeof queueMicrotask === "function") queueMicrotask(run);
  else setTimeout(run, 0);
}
function setSavePanelOpen(open, restoreFocus = false) {
  const panel = $("saveIndicatorPanel");
  const btn = $("saveIndicator");
  savePanelOpen = Boolean(open);
  if (panel) panel.hidden = !savePanelOpen;
  if (btn) btn.setAttribute("aria-expanded", String(savePanelOpen));
  if (savePanelOpen) {
    if (searchOpen) closeGlobalSearch(false);
    renderSavePanel(globalSaveStatus());
  } else if (restoreFocus) btn?.focus();
}

// Search and save-panel keyboard handling (registered once, capture phase).
document.addEventListener("keydown", (e) => {
  if (searchOpen) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      closeGlobalSearch();
      return;
    }
    if (e.key === "Tab") {
      const dialog = document.querySelector("#globalSearch .search-dialog");
      const focusables = dialog ? [...dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')].filter((el) => el.getClientRects().length > 0) : [];
      if (focusables.length) {
        const idx = focusables.indexOf(document.activeElement);
        const next = e.shiftKey ? (idx <= 0 ? focusables.length - 1 : idx - 1) : (idx < 0 || idx === focusables.length - 1 ? 0 : idx + 1);
        e.preventDefault();
        focusables[next].focus();
      }
      return;
    }
    const input = $("globalSearchInput");
    if (e.target === input) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (searchResults.length) updateSearchActive((searchActive + 1) % searchResults.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (searchResults.length) updateSearchActive(searchActive <= 0 ? searchResults.length - 1 : searchActive - 1);
        return;
      }
      if (e.key === "Enter" && searchActive >= 0) {
        e.preventDefault();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        activateSearchResult(searchActive);
        return;
      }
    } else if (e.target?.closest?.("#globalSearchResults")) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const buttons = [...document.querySelectorAll("#globalSearchResults .search-result")];
        const idx = buttons.indexOf(e.target.closest(".search-result"));
        const next = e.key === "ArrowDown" ? Math.min(buttons.length - 1, idx + 1) : Math.max(0, idx - 1);
        if (buttons[next]) {
          updateSearchActive(next);
          buttons[next].focus();
        }
        return;
      }
    }
    return;
  }
  if (savePanelOpen && e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    setSavePanelOpen(false, true);
    return;
  }
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
    if (e.defaultPrevented) return;
    const target = e.target instanceof Element ? e.target : null;
    // CodeMirror has its own Ctrl-K command: never intercept it inside that editor.
    if (target?.closest?.(".cm-editor")) return;
    e.preventDefault();
    openGlobalSearch();
  }
}, true);

// Search / save-panel click actions and outside-click handling.
document.addEventListener("click", (e) => {
  const target = e.target instanceof Element ? e.target : null;
  const action = target?.closest?.("[data-action]")?.dataset.action;
  if (action === "global-search-open") {
    e.preventDefault();
    openGlobalSearch();
    return;
  }
  if (action === "global-search-close") {
    e.preventDefault();
    closeGlobalSearch();
    return;
  }
  if (action === "search-result") {
    e.preventDefault();
    const idx = Number(target.closest("[data-search-index]")?.dataset.searchIndex);
    activateSearchResult(idx);
    return;
  }
  if (action === "search-example") {
    e.preventDefault();
    openSearchExample(target.closest("[data-query]")?.dataset.query ?? "");
    return;
  }
  if (action === "save-indicator") {
    e.preventDefault();
    setSavePanelOpen(!savePanelOpen);
    return;
  }
  if (action === "save-indicator-close") {
    e.preventDefault();
    setSavePanelOpen(false, true);
    return;
  }
  if (searchOpen && target?.id === "globalSearch") closeGlobalSearch();
  if (savePanelOpen && !target?.closest?.("#saveIndicatorPanel") && !target?.closest?.("#saveIndicator")) setSavePanelOpen(false);
});

document.addEventListener("input", () => scheduleSaveIndicatorUpdate());
document.addEventListener("change", () => scheduleSaveIndicatorUpdate());
document.addEventListener("submit", () => queueMicrotask(scheduleSaveIndicatorUpdate));
document.addEventListener("click", () => queueMicrotask(scheduleSaveIndicatorUpdate));
window.addEventListener("pageshow", () => scheduleSaveIndicatorUpdate());
let hiddenSince = Infinity;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    hiddenSince = Date.now();
    return;
  }
  scheduleSaveIndicatorUpdate();
  // Left open since another day: what is due has changed.
  if (Date.now() - hiddenSince < 3_600_000) return;
  renderWhenPointerFree(() => {
    if (["today", "learn", "more", "review"].includes(page)) renderKeepingFocus();
  });
});
// Chrome offers to translate the page to a learner who reads another language:
// "print" must not become "imprimer" in an example, an output or a sheet.
const leaveCodeAlone = () => {
  for (const e of document.querySelectorAll("pre, code, kbd, samp, table.sheet, .cm-editor")) if (e.getAttribute("translate") !== "no") e.setAttribute("translate", "no");
};
new MutationObserver(leaveCodeAlone).observe(document.body, { childList: true, subtree: true });
leaveCodeAlone();
// Safari does not stop on a zone that only scrolls: the end of a long line of code was out of reach of the keyboard.
document.addEventListener("keydown", (e) => {
  if (e.key !== "Tab") return;
  for (const zone of document.querySelectorAll("#main :is(pre, .tablewrap, .atlas-preview-shell):not([tabindex])"))
    if ((zone.scrollWidth > zone.clientWidth + 2 || zone.scrollHeight > zone.clientHeight + 2) && /auto|scroll/.test(getComputedStyle(zone).overflow) && !zone.querySelector("a[href], button, input, select, textarea")) zone.tabIndex = 0;
}, true);
const saveStateObserver = new MutationObserver(() => scheduleSaveIndicatorUpdate());
for (const id of ["main", "warning", "recovery"]) {
  const el = $(id);
  if (el)
    saveStateObserver.observe(el, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state", "data-save-state", "data-result", "data-save-engine", "class"],
    });
}

scheduleSaveIndicatorUpdate();
function start(writable) {
  tabWritable = writable;
  let storage;
  try {
    storage = window.localStorage;
  } catch {}
  financeBlockedMessage = null;
  store = openStore(
    storage,
    writable,
    (message) => {
      financeBlockedMessage = message;
      $("warning").textContent = message;
      scheduleSaveIndicatorUpdate();
    },
  );
  state = store.state;
  $("recovery").innerHTML = recovery();
  if (!writable && navigator.locks) showOtherTab();
  const differ = store.conflicts().length;
  if (differ)
    $("recovery").insertAdjacentHTML(
      "beforeend",
      `<p class="tiny">${differ} record${differ === 1 ? "" : "s"} from an older save differ${differ === 1 ? "s" : ""} from the version already saved here. The saved version was kept; the older save is unchanged. ${btn("Export backup", "export")}</p>`,
    );
  render();
  const pythonPrepare = pythonUI.prepare();
  if (pythonPrepare?.then) {
    pythonPrepare.then(() => {
      scheduleSaveIndicatorUpdate();
      if (page === "backup") renderKeepingFocus();
    }).catch(() => {
      if (page === "backup") renderKeepingFocus();
    });
  }
  atlasUI?.prepare();
  refreshTodayData(true);
  const retryIntent = takeLabRetryIntent();
  if (retryIntent) applyLabRetryIntent(retryIntent);
}
// QA-002: a read-only tab waits for the lock. When the other tab closes,
// this tab gets the lock (so no third tab can take it) and offers to resume
// saving. It does not start writing by itself: its screen may be older than
// what the other tab saved, so resuming reloads from storage first.
let tabLock = null;
const OTHER_TAB = Object.freeze({
  open: ["<strong>Another tab is active.</strong> Skilltrail is already open there, so nothing you do here is saved.", "Use this tab"],
  asking: ["Saving the work of the other tab…", ""],
  unsaved: ["The other tab holds work that is not saved, such as an answer not checked yet. If you continue here, that part is lost.", "Use this tab anyway"],
  busy: ["The other tab is importing or exporting a backup. Wait until it has finished, then try again.", "Use this tab"],
  silent: ["The other tab did not answer. Close it, then come back to this one.", "Try again"],
});
function showOtherTab(state = "open") {
  const [text, label] = OTHER_TAB[state];
  $("warning").innerHTML = `<p>${text}</p>${label ? `<div class="actions">${btn(label, state === "unsaved" ? "use-tab-anyway" : "use-tab")}</div>` : ""}`;
}
async function useThisTab(force) {
  showOtherTab("asking");
  const answer = await tabLock.ask(force);
  if (answer !== "done") showOtherTab(answer);
}
// The other tab wants to be the one that saves: finish saving here first.
async function leaveTab(force) {
  if (globalBusy) return "busy";
  try {
    await pythonUI.flushPending();
    await atlasUI?.flushPendingForGlobal();
  } catch {
    if (!force) return "unsaved";
  }
  return force || globalSaveStatus().state === "saved" ? "leaving" : "unsaved";
}
function canSaveAgain(asked) {
  $("warning").innerHTML =
    `The other Skilltrail tab was closed. This tab can save again once it is reloaded from what is saved. ${btn("Resume saving here", "resume-writing")}<span class="tiny"> Python code and ATLAS drafts on screen are kept. Finance Lab answers and new ATLAS checks/help given in this tab since it became read-only are not.</span>`;
  if (asked && !financeHasUnsavedDrafts()) $("warning").querySelector("button").click();
}
if (navigator.locks) {
  tabLock = openTabLock({ start, free: canSaveAgain, leave: leaveTab, go: () => location.reload() });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
} else {
  start(false);
  $("warning").textContent =
    "This browser cannot guarantee safe saving across tabs, so progress is read-only here. Please use a recent version of Chrome, Edge, Firefox or Safari. You can still export a backup.";
}
