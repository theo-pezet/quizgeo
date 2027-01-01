// ATLAS workspace of Modules 1B, 1C, 2B and 4 to 12.
//
// The learner's code only ever runs in the isolated Runner. This page sends the
// exercise page, the code and user gestures, shows what comes back, and grades
// it here against the reference model (forms-curriculum.mjs).
//
// Module 1B has no JavaScript: its page is read and drawn here (page-engine.mjs),
// in an iframe without scripts, and the Runner is not needed. Module 12 has Git
// commands: git-engine.mjs plays them in memory, and git-view.mjs shows the result.
import { whenReleased } from "../pointer.mjs";
import { codeText } from "../code-text.mjs";
import { moduleRows } from "../module-path.mjs";
import { longDate } from "../ui-kit.mjs";
import { codeStuckText, missesInARow } from "../next-step.mjs";
import { createAtlasJsClient, JS_ENGINE_TEXT, loadAtlasJsRunnerConfig } from "./js-client.mjs";
import {
  FIRST_COURSE, FORMS_COURSES, PAGE_COURSE, START_COURSE, STEPS_COURSE, buildFormsPlan, courseOf, formsPageSource, getFormsItem, gradeForms, isGitItem, isPageItem, isRuleItem, newFormsSeed, observeFormsResult, observeRules, withHarness,
} from "./forms-curriculum.mjs";
import { PROJECT_PLANS } from "./project-plans.mjs";
import { formsDisplayTasks } from "./forms-editorial.mjs";
import { activeAssistance, FORMS_HISTORICAL_REEVALUATION_REASON, formsEvidence, formsVerdict, hintEndsAt, startedAgain, saveFormsAssistance, saveFormsAttempt, saveFormsDraft } from "./forms-storage.mjs";
import { FORMS_LIMITS } from "./forms-protocol.mjs";
import { mountFormsPreview } from "./forms-preview.mjs";
import { canTakeAway, takeAwayHtml } from "./take-away.mjs";
import { pagePreview } from "./page-engine.mjs";
import { playGit } from "./git-curriculum.mjs";
import { gitCommandsHtml, gitViewHtml } from "./git-view.mjs";
import { SHOP_PICTURES } from "./page-pictures.mjs";
import { errorHtml, isHidden, jsHelp, namesIn, shopHelp, strangeValue } from "./js-help.mjs";
import { jsFailureClass, jsFailureText, technicalJsError } from "./js-diagnostics.mjs";
import { slipHtml } from "./js-logic-slips.mjs";
import { pageNotes } from "./page-engine.mjs";

const PAGE = "atlas:forms:";
const DRAFT_KEY = "skilltrail.atlas.forms.drafts";
const SKILL_LABELS = { independent: "On your own", "with-help": "With guidance", "not-yet": "Not yet complete", none: "Not practised" };
// “Activity 3 of 7”: the project has its own name and is not counted.
export function activityPlace(course, exercise) {
  const activities = course.items.filter((i) => i.kind !== "project");
  return [activities.findIndex((i) => i.id === exercise.id) + 1, activities.length];
}
// The button that opened a hint or the solution is gone: continue on the new text,
// unless the learner is already somewhere else.
export function focusHelp(box, kind) {
  const { activeElement } = document;
  if (!box || (activeElement && activeElement !== document.body && !box.contains(activeElement))) return;
  const next = box.querySelector(kind === "hint" ? ".forms-hints li:last-child" : kind === "solution" ? "[id$=Solution] h3" : ".notice");
  if (!next) return;
  next.tabIndex = -1;
  next.focus();
}
export const RUN_FAILURES = {
  timeout: "Your code did not finish within 1 second. Look for a loop that never ends.",
  memory: "Your code used too much memory. Look for a list or a text that keeps growing.",
  stack: "A function calls itself without end.",
  output_limit: "Too much console output. Remove a console.log from a loop.",
  dom_limit: "Too many page operations or elements. Look for a loop that never stops, or a list that is not emptied before it is drawn again.",
};
export const SHORTER = [
  ["function (a) { return a.price; }", "(a) => a.price"],
  ["function () { show(); }", "() => { show(); }"],
  ['"Total: €" + total + "."', "`Total: €${total}.`"],
  ["{ name: name, price: price }", "{ name, price }"],
  ["products.slice()", "[...products]"],
];
const REVISIONS = { autosave: "While typing", check: "Tests run", start: "Started again", restore: "Restored" };

// Shared with js-lessons.mjs.
export const consoleValue = (arg) => (arg.type === "string" ? arg.value : arg.type === "null" || arg.type === "undefined" ? arg.type : String(arg.value));
export function selectLine(editor, line) {
  const lines = editor.value.split("\n");
  const start = lines.slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0);
  editor.focus();
  editor.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));
  editor.scrollTop = Math.max(0, (line - 4) * parseFloat(getComputedStyle(editor).lineHeight));
}

export const isFormsPage = (page) => typeof page === "string" && page.startsWith(PAGE) && Boolean(getFormsItem(page.slice(PAGE.length)));

// The visible reevaluation notice only concerns a passed result that still
// needs a new evaluation. A newer complete pass at the current version settles
// it; failures alone never show the notice and a later failure never settles it.
export function reevaluationNoticeReason(forms, activityId, currentVersion = 1) {
  const revisions = Array.isArray(forms?.revisions?.[activityId]) ? forms.revisions[activityId] : [];
  const revisionById = new Map();
  for (const revision of revisions) {
    if (revision && typeof revision.id === "string") revisionById.set(revision.id, revision);
  }
  const passed = (forms?.attempts ?? [])
    .filter((attempt) => attempt && attempt.activityId === activityId)
    .map((attempt) => {
      const revision = revisionById.get(attempt.codeRevisionId) ?? null;
      const revisionAt = revision && typeof revision.at === "string" ? revision.at : null;
      // A clock set back is clamped on the check revision by addRevision. The
      // revision's recorded time is therefore the logical time of that check.
      const logicalAt = revisionAt && revisionAt > attempt.at ? revisionAt : attempt.at;
      return { attempt, revision, logicalAt, clamped: Boolean(revisionAt && attempt.at < revisionAt), verdict: formsVerdict(forms, attempt) };
    })
    .filter(({ verdict }) => verdict.known && verdict.passed);
  const flagged = passed.filter(({ verdict }) => verdict.needsReevaluation);
  if (!flagged.length) return null;
  const clean = passed.filter(({ attempt, verdict }) => attempt.version === currentVersion && !verdict.needsReevaluation);
  // Array positions are not chronology: mergeFormsData may order equal-date
  // revisions differently for A+B and B+A. A clean pass settles a flagged one
  // only with a strictly later logical time, or, at the same logical time, when
  // its clamped check can only have been clamped by the flagged proof's own
  // check revision (the only other revision at that date). Anything else -
  // independent histories merged at an equal date, missing evidence, other
  // same-date revisions - keeps the notice.
  const settles = (newer, older) => {
    if (newer.logicalAt > older.logicalAt) return true;
    if (newer.logicalAt !== older.logicalAt || !newer.clamped) return false;
    if (!newer.revision || !older.revision || newer.revision.id === older.revision.id) return false;
    const atDate = revisions.filter((revision) => revision && revision.at === newer.logicalAt);
    return atDate.length === 2 && atDate.includes(newer.revision) && atDate.includes(older.revision);
  };
  const unsettled = flagged.filter((older) => !clean.some((newer) => settles(newer, older)));
  if (!unsettled.length) return null;
  unsettled.sort((a, b) => {
    if (a.logicalAt !== b.logicalAt) return a.logicalAt < b.logicalAt ? 1 : -1;
    const ra = a.verdict.reevaluationReason ?? FORMS_HISTORICAL_REEVALUATION_REASON;
    const rb = b.verdict.reevaluationReason ?? FORMS_HISTORICAL_REEVALUATION_REASON;
    return ra < rb ? -1 : ra > rb ? 1 : 0;
  });
  return unsettled[0].verdict.reevaluationReason ?? FORMS_HISTORICAL_REEVALUATION_REASON;
}

export function createFormsWorkspace({ esc, btn, go, requested, store: getStore, track, statusHtml, statusChanged, moduleEndHtml }) {
  let client = null;
  let preview = null;
  let timer = null;
  let drawing = null;
  let phone = false;
  let night = false; // the page as a phone in night mode shows it (item.themes)
  let availability = { status: "loading" };
  const drafts = new Map(); // id -> code typed but not confirmed saved
  const view = { id: null, busy: null, message: "", console: [], error: null, run: null, reloaded: false, result: null, resultCode: null, ranCode: null };
  let queue = [];
  let ticket = 0; // a later run, page change or edit makes earlier answers void

  const $ = (id) => document.getElementById(id);
  const item = () => getFormsItem(view.id);
  const data = () => getStore()?.formsData() ?? null;
  const confirmedDrafts = () => getStore()?.confirmedView()?.forms?.drafts ?? {};
  const codeOf = (id) => drafts.get(id) ?? data()?.drafts[id]?.code ?? getFormsItem(id).starter;
  // Confirmed records only: help that was not saved stays closed.
  // A hint that no longer counts is closed again, and counts if it is reopened.
  const help = (id) => {
    const forms = getStore()?.confirmedView().forms;
    if (!forms) return [];
    const latest = forms.assistanceEvents.reduce((max, e) => (e.activityId === id && e.at > max ? e.at : max), new Date().toISOString());
    return activeAssistance(forms, id, getFormsItem(id).version, latest);
  };
  const write = (change) => track(getStore().updateForms(change));

  if (requested) void loadAtlasJsRunnerConfig().then((config) => { availability = config; paint(); });

  // ---- Drafts -----------------------------------------------------------

  function readSession() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "{}");
      return Object.entries(saved).filter(([id, code]) => getFormsItem(id) && typeof code === "string" && code.length <= FORMS_LIMITS.codeChars);
    } catch {
      return [];
    }
  }
  function writeSession() {
    try {
      if (drafts.size) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(Object.fromEntries(drafts)));
      else sessionStorage.removeItem(DRAFT_KEY);
    } catch {}
  }
  function unsavedDraftList() {
    const confirmed = confirmedDrafts();
    const pending = new Map();
    for (const [id, code] of readSession()) if (confirmed[id]?.code !== code) pending.set(id, { id, at: null });
    for (const [id, code] of drafts) if (confirmed[id]?.code !== code) pending.set(id, { id, at: null });
    return [...pending.values()];
  }

  async function save(id, kind = "autosave") {
    clearTimeout(timer);
    timer = null;
    const code = drafts.get(id);
    if (code === undefined || !getStore()) return;
    const result = await write((forms, at) => saveFormsDraft(forms, { activityId: id, code, kind, at }));
    if (result?.ok && drafts.get(id) === code) drafts.delete(id);
    writeSession();
    statusChanged();
  }
  async function flush() {
    for (const id of [...drafts.keys()]) await save(id);
  }
  // Text typed in a tab that could not save comes back after the reload.
  async function restoreSession() {
    for (const [id, code] of readSession()) if (!drafts.has(id) && data()?.drafts[id]?.code !== code) drafts.set(id, code);
    if (getStore()?.canWrite()) await flush();
  }
  async function replaceCode(code, kind) {
    const { id } = view;
    await save(id);
    if (view.id !== id) return;
    // Still waiting: it could not be saved, or something new was typed.
    if (drafts.has(id)) {
      view.message = "Your code could not be saved, so nothing was replaced.";
      return paint();
    }
    drafts.set(id, code);
    const editor = $("formsCode");
    if (editor) editor.value = code;
    edited();
    await save(id, kind);
    paint();
  }
  function edited() {
    if (view.busy === "run") view.message = "";
    if (isPageItem(item())) {
      clearTimeout(drawing);
      drawing = setTimeout(drawPage, 500); // once the learner pauses
    }
    // As in a terminal: the Enter key plays the commands.
    const editor = $("formsCode");
    if (isGitItem(item()) && editor?.value[editor.selectionStart - 1] === "\n") drawPage();
    paintResults();
  }

  // ---- Module 1B, the page itself; Module 12, the repository ---------------------------------------

  function drawPage() {
    clearTimeout(drawing);
    if (isGitItem(item())) return drawGit();
    const frame = $("pageFrame");
    if (!frame || !isPageItem(item())) return;
    const html = pagePreview(codeOf(view.id), { address: item().address, share: item().share, offer: item().offer, scheme: item().themes ? (night ? "dark" : "light") : null });
    if (frame.srcdoc !== html) frame.srcdoc = html;
  }
  function drawGit() {
    const host = $("formsPreview");
    if (!host) return;
    const code = codeOf(view.id);
    if (host.dataset.code === code) return;
    host.dataset.code = code;
    host.innerHTML = gitViewHtml(esc, playGit(item(), code));
    const terminal = $("gitTerminal");
    terminal.scrollTop = terminal.scrollHeight;
  }
  async function testPage(exercise, code, mine) {
    const { id } = exercise;
    const seed = newFormsSeed();
    const observations = observeRules(exercise, code);
    drawPage();
    await record(id, code, seed, observations, mine);
  }

  // ---- Running ----------------------------------------------------------

  async function connect(mine) {
    client ??= createAtlasJsClient();
    if (client.connected()) return true;
    view.message = "Starting the JavaScript engine…";
    paint();
    let info = null;
    try {
      info = await client.start();
    } catch {}
    if (mine !== ticket) return false;
    if (info) return true;
    stopWith(JS_ENGINE_TEXT.notStarted);
    return false;
  }
  function stopWith(message) {
    view.busy = null;
    view.message = message;
    paint();
    // The news: what went wrong, else the page, the message or the verdict.
    ($("formsError") ?? $(view.run ? "formsPreview" : message ? "formsMessage" : "formsResultsPanel"))?.scrollIntoView?.({ block: "nearest" });
  }
  // Lines after the learner's code belong to the shop's code (Module 6).
  const ownLine = (line) => (line && line <= codeOf(view.id).split("\n").length ? line : null);
  const scopeMessage = ({ message, line }) => {
    if (!line || ownLine(line)) return { name: "Not run", message, line };
    const missing = /^Global identifier "([^"]+)"/.exec(message)?.[1];
    if (missing && isHidden(codeOf(view.id), missing)) return { name: "Not run", line: null, message: `The shop's code cannot see ${missing}: you created it inside another function, or between { and }. Move it out, to the first level of your code.` };
    return { name: "Not run", line: null, message: missing ? (new RegExp(`^(const|let) ${missing}\\b`, "m").test(getFormsItem(view.id)?.solution ?? "") ? `The shop's code reads ${missing}, but your code does not create it. Keep its line: ${missing} = …` : `The shop's code calls ${missing}, but your code does not define it. Write function ${missing}.`) : `${message} Check the end of your code: a } or a ) may be missing.` };
  };
  // A command that did not produce a usable result, in the learner's words.
  function transportMessage(answer) {
    if (["unknown-message-type", "invalid-document"].includes(answer.reason)) return "The JavaScript engine is older than this page and cannot run this exercise yet. Reload the page; if this stays, the engine needs its update.";
    if (answer.type === "watchdog_timeout" || answer.reason === "runner-error") return "The JavaScript engine did not answer in time or hit an internal error and was restarted. Nothing was recorded. Try again.";
    return "The JavaScript engine did not answer correctly and was restarted. Nothing was recorded. Try again.";
  }

  async function run() {
    if (view.busy) return;
    if (isRuleItem(item())) {
      void save(view.id);
      drawPage();
      return $("formsPreview")?.scrollIntoView?.({ block: "nearest" });
    }
    const mine = ++ticket;
    const code = codeOf(view.id);
    void save(view.id);
    Object.assign(view, { busy: "run", message: "Running…", console: [], error: null, run: null, reloaded: false });
    queue = [];
    paint();
    if (!(await connect(mine))) return;
    const { document, harness, given } = item();
    const answer = await client.forms("run-form", { code: withHarness(code, harness?.(given)), document });
    if (mine !== ticket) return;
    if (answer.type !== "result") return stopWith(transportMessage(answer));
    const { result } = answer;
    view.console = result.console;
    view.ranCode = code;
    if (result.status === "ok") {
      view.run = result.id;
      preview?.show(result.document, result.focus);
      stopWith("Your code is running. Use the page as a customer would.");
    } else {
      preview?.show(document);
      failed(result);
    }
  }
  // One sentence on what to do, when the cause is clear and in the learner's code.
  // An error below the learner's last line happened in the shop's code, which
  // used what a function gave back: most often, nothing.
  const helpFor = (code, problem) => (problem?.line > code.split("\n").length ? shopHelp(problem.message) : problem?.line ? jsHelp(code, problem, namesIn(item().harness?.(item().given) ?? "").filter((name) => !name.startsWith("shop"))) : "");
  function failed(result) {
    view.run = null;
    const kind = jsFailureClass(result);
    if (kind === "stopped") {
      view.error = null;
      return stopWith("Stopped.");
    }
    if (kind === "not-run") {
      view.error = scopeMessage(result.validation);
      if (view.error) view.error.help = helpFor(view.busy === "test" ? codeOf(view.id) : (view.ranCode ?? codeOf(view.id)), result.validation);
      return stopWith("Your code was not run.");
    }
    if (kind === "runner-error" || kind === "runner-timeout" || kind === "not-evaluated") {
      view.error = { name: "JavaScript engine error", message: technicalJsError(result.error) || "The isolated JavaScript engine reported an internal error.", line: null, help: "" };
      return stopWith(jsFailureText(result));
    }
    view.error = { ...result.error, line: ownLine(result.error?.line), message: RUN_FAILURES[result.status] ?? result.error?.message ?? "Execution failed." };
    view.error.help = helpFor(view.busy === "test" ? codeOf(view.id) : (view.ranCode ?? codeOf(view.id)), result.error);
    stopWith(jsFailureText(result) + " The page no longer reacts.");
  }

  // Gestures from the preview, one at a time. Typing quickly keeps only the
  // latest text of a field, and the page is redrawn once the user pauses.
  function gesture(action) {
    if (!view.run) return;
    const last = queue.at(-1);
    if (action.type === "input" && last?.type === "input" && last.target === action.target && queue.length > 1) queue.pop();
    queue.push(action);
    if (queue.length === 1) void drain(ticket);
  }
  async function drain(mine) {
    while (queue.length && view.run && mine === ticket) {
      const answer = await client.forms("form-event", { runId: view.run, action: queue[0] });
      if (mine !== ticket) return;
      queue.shift();
      if (answer.type !== "result") { queue = []; view.run = null; return stopWith(transportMessage(answer)); }
      const { result } = answer;
      view.console = [...view.console, ...result.console].slice(-100);
      if (result.status !== "ok") { queue = []; return failed(result); }
      if (result.steps[0].submitted === "unprevented") {
        queue = [];
        view.run = null;
        view.reloaded = true;
        return stopWith("A real browser would now reload the page: everything typed is lost and your code starts again. To keep the page open, call event.preventDefault() in a submit listener.");
      }
      if (!queue.length) preview?.show(result.document, result.focus);
      paint();
    }
  }

  async function test() {
    if (view.busy) return;
    const mine = ++ticket;
    const { id } = view;
    const exercise = item();
    const code = codeOf(id);
    Object.assign(view, { busy: "test", message: "Preparing the tests…", error: null, run: null, result: null, console: [], reloaded: false });
    queue = [];
    paint();
    if (isRuleItem(exercise)) return testPage(exercise, code, mine);
    if (!(await connect(mine))) return;
    const seed = newFormsSeed();
    const plan = buildFormsPlan(exercise, seed);
    const observations = [];
    for (const [i, scenario] of plan.entries()) {
      view.message = `Testing ${i + 1} of ${plan.length}: ${scenario.label}`;
      paint();
      const answer = await client.forms("evaluate-form", { code: withHarness(code, scenario.append), document: scenario.document ?? exercise.document, actions: scenario.actions, observeIds: scenario.observeIds });
      if (mine !== ticket) return;
      if (answer.type !== "result") return stopWith(transportMessage(answer));
      const { result } = answer;
      const failure = jsFailureClass(result);
      if (failure === "not-run") return failed(result);
      if (failure === "stopped") return stopWith("Tests stopped. Nothing was recorded.");
      if (failure === "runner-error" || failure === "runner-timeout" || failure === "not-evaluated") {
        failed(result);
        return stopWith("Tests not evaluated: " + jsFailureText(result));
      }
      if (failure === "program-timeout") {
        // Every remaining scenario would most likely wait for the limit too.
        failed(result);
        return stopWith("Tests stopped: your code did not finish within 1 second. Nothing was recorded.");
      }
      observations.push(observeFormsResult(scenario, result));
    }
    await record(id, code, seed, observations, mine);
  }
  async function record(id, code, seed, observations, mine) {
    view.result = { grade: gradeForms(getFormsItem(id), seed, observations), saved: "saving" };
    view.resultCode = code;
    stopWith("");
    const written = await write((forms, at) => saveFormsAttempt(forms, { activityId: id, code, seed, observations, at }));
    if (written?.ok && drafts.get(id) === code) { drafts.delete(id); writeSession(); statusChanged(); }
    if (mine !== ticket) return;
    view.result.saved = written?.ok ? "saved" : "failed";
    paint();
    if (view.id === id) whenReleased("forms-history", refreshHistory);
  }

  function stop() {
    if (!view.busy) return;
    if (client?.stop()) return;
    ticket++;
    client?.reset();
    stopWith("Stopped. Nothing was recorded.");
  }

  // ---- Rendering --------------------------------------------------------

  const badge = (evidence, exercise) => {
    const mine = evidence.verdicts.filter((v) => v.activityId === exercise.id && v.known);
    if (mine.some((v) => v.outcome === "independent")) return "Passed on your own";
    if (mine.some((v) => v.passed)) return "Passed with guidance";
    return mine.length ? "Started" : data()?.drafts[exercise.id] ? "Draft" : "New";
  };
  // Passed, never alone, and no solution seen: a new start can still show it.
  const hintOnly = (forms, evidence, id) => {
    const passes = evidence.verdicts.filter((v) => v.activityId === id && v.passed);
    return passes.length > 0 && passes.every((v) => v.outcome === "with-help") && !forms.assistanceEvents.some((e) => e.activityId === id && e.kind === "solution");
  };
  const evidenceNow = (course) => formsEvidence(getStore()?.confirmedView().forms, course);

  // Modules 0A, 1B, 1C and 2B have their place around Modules 0, 1 and 2: the page asks for them apart.
  function homeEntryHtml(modules = null, here = null) {
    return requested ? FORMS_COURSES.filter((c) => (modules ? modules.includes(c.module) : ![START_COURSE, PAGE_COURSE, FIRST_COURSE, STEPS_COURSE].includes(c))).map((c) => courseHtml(c, here)).join("") : "";
  }
  function courseHtml(course, here) {
    const evidence = evidenceNow(course);
    const rows = course.items.map((exercise) => `<button class="listrow atlas-row" type="button" data-action="atlas-forms-open-${esc(exercise.id)}"><span class="labicon" aria-hidden="true">›</span><span class="grow"><strong>${esc(exercise.title)}</strong><small>${esc(exercise.summary)}</small></span><span class="status">${exercise.kind === "project" ? "Project" : `Activity ${activityPlace(course, exercise)[0]}`} · ${esc(badge(evidence, exercise))}</span></button>`).join("");
    return `<div class="section" id="${{ 4: "atlasFormsEntry", 5: "atlasListsEntry", 6: "atlasQualityEntry", 7: "atlasServerEntry", 8: "atlasMeasureEntry" }[course.module] ?? `atlasModule${course.module}Entry`}" data-atlas-module="atlas.module-${course.module}"><div class="sectionhead"><h2>Module ${course.module}: ${esc(course.title)}</h2><span class="tag">${evidence.passedItemIds.length} of ${course.items.length} passed</span></div><p class="muted">${esc(course.summary)}</p>${moduleRows("atlas", course.module, course.items.length, rows, course.module === here)}</div>`;
  }

  // General reference, the same everywhere: opening it is not help on the exercise.
  const shorterHtml = () => `<details id="formsShorter"><summary>Shorter ways of writing</summary><p>You will meet these in other people's code. They work here, and none is needed: use them when they read better to you.</p><div class="tablewrap"><table class="table"><thead><tr><th scope="col">In the lessons</th><th scope="col">Shorter</th></tr></thead><tbody>${SHORTER.map((pair) => `<tr>${pair.map((code) => `<td><code>${esc(code)}</code></td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
  const snippet = (code) => `<pre class="forms-snippet" tabindex="0">${esc(code)}</pre>`;
  const lineButton = (line) => (line ? ` <button type="button" class="linkish" data-action="atlas-forms-line-${line}">Go to line ${line}</button>` : "");

  function outputHtml() {
    const entries = view.console.map((entry) => `<li>${esc(entry.args.map(consoleValue).join(" "))}</li>`).join("");
    const error = view.error ? `<p class="notice" id="formsError" role="alert">${errorHtml(esc, view.error)}${lineButton(view.error.line)}</p>` : "";
    return `${error}${entries ? `<h3>Console</h3><ol class="forms-console" id="formsConsole">${entries}</ol>` : ""}`;
  }

  function resultsHtml() {
    if (!view.result && isPageItem(item())) return `<p class="muted">Run tests when your page does what the brief asks. ${Object.keys(item().checks).length} checks read your HTML and your CSS, and say what they find.</p>`;
    if (!view.result && isGitItem(item())) return `<p class="muted">Run tests when the work is done. ${Object.keys(item().checks).length} checks look at the folder, the commits and the server, not at the commands you chose.</p>`;
    if (!view.result) return `<p class="muted">Run tests when the page does what the brief asks. ${Object.keys(item().checks).length} checks use your page like several customers, some with new values each time.</p>`;
    const { grade, saved } = view.result;
    const passed = grade.checks.filter((c) => c.passed).length;
    const told = new Map();
    let strange = "";
    const strangeHtml = (bad) => {
      const text = isPageItem(item()) || isGitItem(item()) ? "" : strangeValue(bad.expected, bad.actual);
      if (!text || text === strange) return "";
      strange = text;
      return `<p class="lesson-cent">${esc(text)}</p>`;
    };
    const rows = grade.checks.map((check) => {
      const bad = grade.results.find((r) => r.check === check.id && !r.passed);
      let why = "";
      if (bad?.failure) why = `<p>${RUN_FAILURES[bad.failure.status] ? esc(RUN_FAILURES[bad.failure.status]) : errorHtml(esc, { ...bad.failure, help: helpFor(view.resultCode, bad.failure) })}${lineButton(bad.failure.line <= view.resultCode.split("\n").length ? bad.failure.line : null)}</p>`;
      else if (bad) why = `<p>${esc(bad.where)}:</p><dl><dt>Expected</dt><dd>${esc(bad.expected)}</dd><dt>${isGitItem(item()) ? "Now" : "Your page"}</dt><dd>${esc(bad.actual)}</dd></dl>`;
      // One cause can fail several checks: explain it once.
      const same = why && told.get(why);
      if (same) why = `<p>Same problem as “${esc(same)}”. Fix that one first.</p>`;
      else if (why) {
        told.set(why, check.label);
        if (!bad.failure) why += strangeHtml(bad);
      }
      return `<li data-check="${esc(check.id)}" data-passed="${check.passed}"><strong><span aria-hidden="true">${check.passed ? "✓" : "✗"}</span> ${esc(check.label)}</strong> <span class="tiny">${check.passed ? "Passed" : "Not yet"}</span>${bad ? `<div class="forms-why"><p class="tiny muted">Test: ${esc(bad.label)}</p>${why}</div>` : ""}</li>`;
    }).join("");
    // An error already has its advice. A wrong result has none: look for its cause in the code.
    const lost = grade.passed || !isPageItem(item()) ? [] : pageNotes(view.resultCode, item().starter, Boolean(item().themes));
    const slip = lost.length ? `<div class="notice" id="logicSlip"><strong>Written, but without effect</strong><ul>${lost.map((text) => `<li>${esc(text)}</li>`).join("")}</ul></div>` : grade.passed || isPageItem(item()) || isGitItem(item()) || grade.results.some((r) => r.failure) ? "" : slipHtml(esc, view.resultCode, item().starter, lineButton);
    const next = courseOf(item()).items[item().number];
    const forms = getStore()?.confirmedView().forms;
    const mine = (forms?.attempts ?? []).filter((a) => a.activityId === item().id).slice(-20);
    const stuck = grade.passed ? "" : codeStuckText(missesInARow(mine, (a) => formsVerdict(forms, a).passed), item().hints.length - help(item().id).filter((e) => e.kind === "hint").length);
    const todo = grade.passed ? null : planSteps().find((step) => !step.done);
    const state = { saving: "Saving this result…", saved: "Result saved on this device.", failed: "This result could not be saved and does not count in your passport." }[saved];
    return `${view.resultCode !== codeOf(view.id) ? '<p class="notice">You changed the code since these tests.</p>' : ""}<p id="formsVerdict"><strong>${grade.passed ? "All checks passed." : `${passed} of ${grade.checks.length} checks passed.`}</strong> <span class="tiny muted" id="formsResultSaved" data-saved="${saved}">${state}</span></p>${slip}<ul class="forms-checks">${rows}</ul>${todo ? `<p id="formsNextStep"><strong>Next step:</strong> ${esc(todo.text)}</p>` : ""}${stuck ? `<p class="notice" id="formsStuck">${esc(stuck)}</p>` : ""}${grade.passed && next ? `<div class="actions">${btn(`Next: ${next.title}`, `atlas-forms-open-${next.id}`, true)}</div>` : grade.passed && saved === "saved" ? moduleEndHtml(item().id) : ""}`;
  }

  // A step without its own check is done when the next one is.
  function planSteps() {
    const plan = PROJECT_PLANS[item().id] ?? [];
    const works = new Set(view.result?.grade.checks.filter((c) => c.passed).map((c) => c.id));
    return plan.map((step, i) => ({ ...step, done: [step, plan[i + 1]].find((s) => s?.checks.length)?.checks.every((c) => works.has(c)) ?? false }));
  }
  function planHtml() {
    const { checks } = item();
    return planSteps().map((step) => `<li data-done="${step.done}">${step.done ? '<strong class="forms-plan-done"><span aria-hidden="true">✓</span> Works.</strong> ' : ""}${codeText(step.text)}<br><span class="tiny muted">${step.checks.length ? `Check${step.checks.length > 1 ? "s" : ""}: ${step.checks.map((c) => esc(checks[c])).join(" · ")}` : "No check for this step alone: press Run page and look."}</span></li>`).join("");
  }

  function againText(hints) {
    if (!hints.length) return "";
    const last = hints.reduce((a, b) => (b.at > a.at ? b : a));
    const day = new Date(hintEndsAt(last)).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
    return startedAgain(getStore().confirmedView().forms, last, new Date().toISOString())
      ? ` You started again from the original code: from ${day}, the hints close and a pass counts as “on your own”.`
      : ` To show it on your own later: open History, choose “Start again from the original code”, then pass the tests from ${day}.`;
  }

  function helpHtml() {
    const exercise = item();
    const events = help(exercise.id);
    const shown = exercise.hints.filter((_, i) => events.some((e) => e.kind === "hint" && e.index === i + 1));
    const solution = events.some((e) => e.kind === "solution");
    return `<p class="tiny muted">After any help, a pass on this exercise counts as “with guidance”.${solution ? "" : againText(events)}</p>${shown.length ? `<ol class="forms-hints">${shown.map((h) => `<li>${codeText(h)}</li>`).join("")}</ol>` : ""}<div class="actions">${shown.length < exercise.hints.length ? btn(`Show hint ${shown.length + 1} of ${exercise.hints.length}`, "atlas-forms-hint") : ""}${solution ? "" : btn("Show a solution", "atlas-forms-solution")}</div>${solution ? `<div id="formsSolution"><h3>One solution</h3>${snippet(exercise.solution)}<p>${esc(exercise.solutionNote)}</p></div>` : ""}`;
  }

  function reevaluationNotice() {
    const forms = getStore()?.confirmedView().forms;
    const reason = view.id ? reevaluationNoticeReason(forms, view.id, item().version) : null;
    if (!reason) return "";
    return `<p class="notice" id="formsReevaluationNotice" role="status" data-forms-reevaluation="${esc(reason)}">A previous result needs a new evaluation. <strong>Do this exercise again</strong> to confirm it. Your saved results are kept.</p>`;
  }

  function historyHtml() {
    const forms = getStore()?.confirmedView().forms;
    const evidence = formsEvidence(forms, courseOf(item()));
    const attempts = evidence.verdicts.filter((v) => v.activityId === view.id).reverse();
    const revisions = [...(forms?.revisions[view.id] ?? [])].reverse();
    const when = (at) => new Date(at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
    if (!attempts.length && !revisions.length) return '<p class="muted">Nothing saved yet for this exercise.</p>';
    return `${attempts.length ? `<h3>Test results</h3><ul class="forms-list">${attempts.slice(0, 10).map((v) => `<li${v.needsReevaluation ? ` data-forms-reevaluation="${esc(v.reevaluationReason ?? FORMS_HISTORICAL_REEVALUATION_REASON)}"` : ""}>${esc(when(v.at))}: ${v.known ? `${v.passedChecks} of ${v.totalChecks} checks${v.passed ? `, ${v.outcome === "independent" ? "on your own" : "with guidance"}` : ""}` : "written by another version of this exercise, not counted"}${v.needsReevaluation ? ` <span class="tiny">Do this exercise again to confirm this result.</span>` : ""}</li>`).join("")}</ul>` : ""}${revisions.length ? `<h3>Earlier code</h3><ul class="forms-list">${revisions.slice(0, 12).map((r) => `<li>${esc(when(r.at))} · ${esc(REVISIONS[r.kind])} <button type="button" class="linkish" data-action="atlas-forms-restore-${esc(r.id)}">Restore</button></li>`).join("")}</ul>` : ""}`;
  }

  function actionsHtml() {
    if (isPageItem(item())) return `<button class="btn" id="formsRun" type="button" data-action="atlas-forms-run">Update page</button><button class="btn primary" id="formsTest" type="button" data-action="atlas-forms-test"${view.busy ? " disabled" : ""}>Run tests</button>`;
    if (isGitItem(item())) return `<button class="btn" id="formsRun" type="button" data-action="atlas-forms-run">Play the commands</button><button class="btn primary" id="formsTest" type="button" data-action="atlas-forms-test"${view.busy ? " disabled" : ""}>Run tests</button>`;
    const off = availability.status === "ready" ? "" : " disabled";
    return `<button class="btn" id="formsRun" type="button" data-action="atlas-forms-run"${view.busy ? " disabled" : off}>Run page</button><button class="btn primary" id="formsTest" type="button" data-action="atlas-forms-test"${view.busy ? " disabled" : off}>Run tests</button><button class="btn" id="formsStop" type="button" data-action="atlas-forms-stop"${view.busy ? "" : " disabled"}>Stop</button>`;
  }
  const defaultMessage = () => (START_COURSE.items.includes(item()) ? "It follows your code. The visitor sees this, never the tags." : isPageItem(item()) ? "It follows your code. You can type in the fields and press Tab. Nothing is sent." : isGitItem(item()) ? "Your commands are played from the first line, each time. This Git is simulated: no file of your device is read or changed." : availability.status === "ready" ? "Press Run page to try your code in the page." : availability.status === "loading" ? "Looking for the JavaScript engine…" : JS_ENGINE_TEXT.absent);

  function render(page) {
    const id = page.slice(PAGE.length);
    if (id !== view.id) {
      reset();
      Object.assign(view, { id, message: "", console: [], error: null, result: null, resultCode: null, ranCode: null });
      // A new idea is shown before the code. Work already started opens on the code.
      const forms = data();
      const exercise = getFormsItem(id);
      view.lesson = exercise?.number === 1 || (exercise?.kind === "activity" && !forms?.drafts[id] && !forms?.attempts.some((a) => a.activityId === id));
    }
    preview = null;
    queueMicrotask(mount);
    const exercise = item();
    const course = courseOf(exercise);
    const ownLines = course.module !== 4;
    const html = isPageItem(exercise);
    const git = isGitItem(exercise);
    return `<div class="js-workspace forms-workspace" id="formsWorkspace" data-forms-item="${esc(id)}">
<header class="ws-head"><button class="btn small" type="button" data-action="atlas-home">← ATLAS</button><div class="pos"><span class="eyebrow">Module ${course.module} · ${exercise.kind === "project" ? "Project" : `Activity ${activityPlace(course, exercise).join(" of ")}`}</span></div><h1>${esc(exercise.title)}</h1></header>
${statusHtml()}
<div id="formsReevaluationNoticeHost">${reevaluationNotice()}</div>
<div class="panel" id="formsBrief"><p>${codeText(exercise.brief)}</p><h2>${/^atlas\.forms-page-.*repair$/.test(exercise.id) ? "What the customers say" : git ? "What you must do" : `What ${course === STEPS_COURSE ? "your functions" : course === FIRST_COURSE ? "your code" : "the page"} must do`}</h2><ol>${formsDisplayTasks(exercise).map((task) => `<li>${codeText(task)}</li>`).join("")}</ol>
${PROJECT_PLANS[id] ? `<details id="formsPlan" open><summary>One way to build it, step by step</summary><p class="tiny muted">Run the tests after each step: the steps that work are ticked here. You can also ${git ? "work" : "build the page"} in your own order.</p><ol class="forms-plan" id="formsPlanSteps">${planHtml()}</ol></details>` : ""}
<details id="formsLesson"${view.lesson ? " open" : ""}><summary>What you need to know</summary>${exercise.concept.map((p) => `<p>${codeText(p)}</p>`).join("")}<h3>Example from another ${git ? "shop" : "page"}</h3>${snippet(exercise.example)}</details>
${course === START_COURSE || exercise.address || exercise.share ? "" : html ? `<details id="pagePictures"><summary>Pictures of the shop</summary><p class="tiny muted">Write only the name of the file in src. Pictures from other sites are not loaded here.</p><ul class="page-pictures">${Object.entries(SHOP_PICTURES).map(([name, p]) => `<li><img src="${esc(p.uri)}" alt="${esc(p.shows)}" width="${p.width}" height="${p.height}"><span><strong>${esc(name)}</strong><br>${p.width} by ${p.height}</span></li>`).join("")}</ul></details>` : git ? `<details id="gitCommands"><summary>Commands of this course</summary>${gitCommandsHtml(esc)}</details>` : `<details><summary>HTML of the page</summary><p class="tiny muted">${course === STEPS_COURSE ? "You do not change this page yourself. The shop’s own code, just below, calls your functions and writes what they give back. The tests give them other data." : ownLines ? `Your code can create li, p, span, strong and button elements, and put them in this page. ${exercise.harness ? "The shop's own code runs after yours; the tests give it other data." : "The tests replace the JSON data with other products."}` : "The HTML is fixed. Your code changes text, values, classes and states. The class “field-error” draws a red border."}</p>${snippet(formsPageSource(exercise.document))}</details>`}
${exercise.harness ? `<details><summary>Code of the shop</summary><p class="tiny muted">It runs after your code. You cannot change it. Its names start with “shop”.</p>${snippet(exercise.harness(exercise.given))}</details>` : ""}</div>
<div class="atlas-work"><div class="atlas-main">
<div class="panel"><label for="formsCode"><strong>${html ? "Your HTML and CSS" : git ? "Your commands, one on each line" : "Your JavaScript"}</strong></label><textarea id="formsCode" class="field atlas-code${exercise.solution.split("\n").length <= 14 ? " short" : ""}"${html ? ' data-keys="page"' : git ? ' data-keys="git"' : ""} spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" wrap="off" maxlength="${FORMS_LIMITS.codeChars - (exercise.harness ? 2000 : 0)}">${esc(codeOf(id))}</textarea><div class="actions" id="formsActions">${actionsHtml()}</div>${html ? `<p class="tiny muted">${exercise.address || exercise.share ? "The title and the description are in &lt;head&gt;. The page is in &lt;body&gt;." : "The CSS goes between &lt;style&gt; and &lt;/style&gt;, at the top. The rest is the body of the page."} Ctrl+Enter updates it at once.</p>` : git ? '<p class="tiny muted">The Enter key plays the commands. A line that starts with # is a note for you. Here you can correct a line; in a real terminal, a command that was played stays played.</p>' : `<p class="tiny muted">Regular expressions, classes and new do not work here. Ctrl+Enter runs the page.</p>${shorterHtml()}`}</div>
<div class="panel atlas-panel-result" id="formsResultsPanel"><h2>Tests</h2><div id="formsResults" role="status">${resultsHtml()}</div></div>
<div class="panel"><h2>Help</h2><div id="formsHelp">${helpHtml()}</div></div>
<details class="panel" id="formsHistoryPanel"><summary>History</summary><div id="formsHistory">${historyHtml()}</div><div class="actions">${btn("Start again from the original code", "atlas-forms-start")}</div></details>
</div><div class="atlas-side"><div class="panel"><h2>${git ? "Terminal" : "Page"}</h2><p class="tiny" id="formsMessage" role="status">${esc(view.message || defaultMessage())}</p>${html ? `<div class="actions"><button type="button" class="btn small" data-action="atlas-forms-width-phone" aria-pressed="${phone}">Phone width</button><button type="button" class="btn small" data-action="atlas-forms-width-full" aria-pressed="${!phone}">Full width</button></div>${exercise.themes ? `<div class="actions"><button type="button" class="btn small" data-action="atlas-forms-day" aria-pressed="${!night}">Day</button><button type="button" class="btn small" data-action="atlas-forms-night" aria-pressed="${night}">Night</button></div>` : ""}` : ""}<div id="formsPreview" class="${git ? "git-view" : `forms-preview${html ? " page-preview" : ""}`}"${html ? ` data-phone="${phone}"` : ""}></div><div id="formsOutput">${outputHtml()}</div>${canTakeAway(exercise) ? takeAwayHtml : ""}</div></div></div></div>`;
  }

  function mount() {
    const host = $("formsPreview");
    if (!host || host.shadowRoot || host.firstChild) return;
    if (isPageItem(item())) {
      const frame = document.createElement("iframe");
      frame.setAttribute("sandbox", ""); // no scripts, no forms, no shared origin
      frame.id = "pageFrame";
      frame.title = "Your page";
      host.append(frame);
      drawPage();
      return paint();
    }
    if (isGitItem(item())) {
      drawPage();
      return paint();
    }
    view.run = null; // the page is drawn again from its HTML
    preview = mountFormsPreview(host, gesture);
    preview.show(item().document);
    paint();
  }
  const setHtml = (id, html) => { const el = $(id); if (el && el.innerHTML !== html) el.innerHTML = html; };
  function paintResults() {
    if (!$("formsWorkspace")) return;
    setHtml("formsResults", resultsHtml());
    if ($("formsPlanSteps")) setHtml("formsPlanSteps", planHtml());
    $("formsResultsPanel").dataset.outcome = !view.result || view.resultCode !== codeOf(view.id) ? "none" : view.result.grade.passed ? "pass" : "partial";
  }
  let origin = null;
  function paint() {
    if (!$("formsWorkspace")) return;
    const focused = document.activeElement?.id;
    setHtml("formsReevaluationNoticeHost", reevaluationNotice());
    setHtml("formsActions", actionsHtml());
    // Run and Stop take turns being disabled: the focus follows, then comes back.
    if (focused && document.activeElement?.id !== focused) {
      const stopped = focused === "formsStop" && $(focused)?.disabled;
      if (focused !== "formsStop") origin = focused;
      ($(focused)?.disabled ? $(stopped ? origin ?? "formsRun" : "formsStop") : $(focused))?.focus();
    }
    const message = view.message || defaultMessage();
    if ($("formsMessage").textContent !== message) $("formsMessage").textContent = message;
    setHtml("formsOutput", outputHtml());
    paintResults();
    preview?.setInert(!view.run);
    $("formsPreview").dataset.live = String(Boolean(view.run) || isRuleItem(item()));
  }
  function refreshHistory() {
    setHtml("formsHistory", historyHtml());
  }

  // A new start can close the hints, and an earlier version brings them back.
  function refreshMoves() {
    refreshHistory();
    if (view.id && $("formsHelp")) setHtml("formsHelp", helpHtml());
  }

  // ---- Events from the page shell ---------------------------------------

  async function assist(kind, index) {
    const { id } = view;
    // Shown only once recorded, so opened help is never lost on a reload.
    const written = await write((forms, at) => saveFormsAssistance(forms, { activityId: id, kind, index, at }));
    const problem = written?.ok ? "" : '<p class="notice" id="formsHelpError">This help could not be recorded, so it was not opened. See the save status above.</p>';
    if (view.id !== id) return;
    setHtml("formsHelp", problem + helpHtml());
    focusHelp($("formsHelp"), written?.ok ? kind : null);
  }
  function click(action) {
    const name = action.slice("atlas-forms-".length);
    if (name.startsWith("open-")) {
      const id = name.slice("open-".length);
      if (getFormsItem(id)) { void flush(); go(PAGE + id); }
    } else if (!item()) return;
    else if (name === "run") void run();
    else if (name === "test") void test();
    else if (name === "stop") stop();
    else if (name === "width-phone" || name === "width-full") {
      phone = name === "width-phone";
      $("formsPreview").dataset.phone = String(phone);
      for (const button of document.querySelectorAll('[data-action^="atlas-forms-width-"]')) button.setAttribute("aria-pressed", String((button.dataset.action === "atlas-forms-width-phone") === phone));
    }
    else if (name === "day" || name === "night") {
      night = name === "night";
      for (const button of document.querySelectorAll('[data-action="atlas-forms-day"], [data-action="atlas-forms-night"]')) button.setAttribute("aria-pressed", String((button.dataset.action === "atlas-forms-night") === night));
      drawPage();
    }
    else if (name === "hint") void assist("hint", help(view.id).filter((e) => e.kind === "hint").length + 1);
    else if (name === "solution") void assist("solution", null);
    else if (name === "start") void replaceCode(item().starter, "start").then(refreshMoves);
    else if (name.startsWith("line-")) selectLine($("formsCode"), Number(name.slice("line-".length)));
    else if (name.startsWith("restore-")) {
      const revision = data()?.revisions[view.id]?.find((r) => r.id === name.slice("restore-".length));
      if (revision) void replaceCode(revision.code, "restore").then(refreshMoves);
    }
  }
  function input(el) {
    const { id } = view;
    drafts.set(id, el.value);
    if (!getStore()?.canWrite()) writeSession();
    clearTimeout(timer);
    timer = setTimeout(() => save(id), 400);
    statusChanged();
    edited();
  }

  function reset() {
    ticket++;
    queue = [];
    view.busy = null;
    view.run = null;
    client?.reset();
  }

  function passportHtml() {
    return requested ? FORMS_COURSES.map(coursePassportHtml).join("") : "";
  }
  function coursePassportHtml(course) {
    const evidence = evidenceNow(course);
    if (!evidence.verdicts.length) return "";
    const rows = Object.values(evidence.skills).map((s) => `<tr data-practised="${s.attempts > 0}" data-forms-skill="${esc(s.id)}" data-forms-evidence="${s.status}"><td><strong>${esc(s.label)}</strong></td><td><span class="tag">${SKILL_LABELS[s.status]}</span></td><td>${s.attempts}</td><td>${s.lastEvidenceAt ? longDate(s.lastEvidenceAt) : "–"}</td></tr>`).join("");
    return `<div class="section panel" id="${{ 4: "formsPassport", 5: "listsPassport", 6: "qualityPassport", 7: "serverPassport", 8: "measurePassport" }[course.module] ?? `module${course.module}Passport`}"><h2>ATLAS · ${esc(course.title)}</h2><p class="muted tiny">A skill counts when one saved test run passes every check linked to it. It is “on your own” if no help had been opened on that exercise. A hint stops counting after 7 days, once you start again from the original code; a solution you have seen always counts. These are practice records kept on this device, not a certificate.</p><div class="tablewrap"><table class="table"><thead><tr><th scope="col">Skill</th><th scope="col">Best evidence</th><th scope="col">Test runs</th><th scope="col">Last shown</th></tr></thead><tbody>${rows}</tbody></table></div>${evidence.unrecognised ? `<p class="notice">${evidence.unrecognised} saved result${evidence.unrecognised === 1 ? "" : "s"} from another version of these exercises: kept, not counted.</p>` : ""}</div>`;
  }

  return {
    render, click, input, homeEntryHtml, passportHtml, flush, restoreSession, reset,
    crumb: (page) => `ATLAS · ${getFormsItem(page.slice(PAGE.length))?.title ?? "Forms"}`,
    run,
    unsaved: () => unsavedDraftList().length,
    unsavedDrafts: () => unsavedDraftList(),
    keepDraft: writeSession,
    progress() {
      const forms = getStore()?.confirmedView().forms;
      return !requested ? [] : FORMS_COURSES.map((course) => [course, evidenceNow(course)]).map(([course, evidence]) => ({
        number: course.module, title: course.title, noEngine: course.items.every(isRuleItem),
        items: course.items.map((exercise) => {
          const last = evidence.verdicts.filter((v) => v.activityId === exercise.id).at(-1);
          return {
            id: exercise.id, title: exercise.title, draftAt: forms?.drafts[exercise.id]?.updatedAt ?? null, attemptAt: last?.at ?? null, lastPassed: Boolean(last?.passed),
            passed: evidence.passedItemIds.includes(exercise.id), guided: hintOnly(forms, evidence, exercise.id), action: `atlas-forms-open-${exercise.id}`,
          };
        }),
      }));
    },
    summary: () => ({ attempts: data()?.attempts.length ?? 0, drafts: Object.keys(data()?.drafts ?? {}).length, unsavedDrafts: unsavedDraftList() }),
    // After an import the saved document is the reference again.
    resetFromPersistence() { reset(); view.id = null; },
  };
}

