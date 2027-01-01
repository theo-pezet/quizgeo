// ATLAS Modules 2 and 3: one page per exercise.
//
// Same exercises, Runner, corrector and saved records as the full JavaScript
// workspace (js-workspace.mjs, kept as the diagnostic page). This file only
// presents one exercise at a time, in the learner's words.
import { createAtlasJsClient, JS_ENGINE_TEXT, loadAtlasJsRunnerConfig } from "./js-client.mjs";
import { codeText } from "../code-text.mjs";
import { moduleRows } from "../module-path.mjs";
import { codeStuckText, missesInARow } from "../next-step.mjs";
import { friendlyJsError, jsFailureClass, jsFailureText, technicalJsError } from "./js-diagnostics.mjs";
import { errorFrom, errorHtml, jsHelp, strangeValue } from "./js-help.mjs";
import { slipHtml } from "./js-logic-slips.mjs";
import { buildAtlasJsDocument } from "./js-document.mjs";
import {
  ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS as HELP, ATLAS_JS_MODULE2_WORK_ITEMS, createAtlasJsCurriculumSkippedResult, evaluateAtlasJsCurriculumScenario,
  getAtlasJsCurriculumPlan, summarizeAtlasJsCurriculumEvaluation,
} from "./js-curriculum.mjs";
import {
  ATLAS_JS_DOM_CSS, ATLAS_JS_DOM_DOCUMENT, ATLAS_JS_DOM_HTML, ATLAS_JS_DOM_WORK_ITEMS, createAtlasJsDomSkippedResult,
  evaluateAtlasJsDomScenario, getAtlasJsDomPlan, summarizeAtlasJsDomEvaluation,
} from "./js-dom-curriculum.mjs";
import { createStoredAtlasJsAssistanceEvent } from "./js-storage.mjs";
import { mountFormsPreview } from "./forms-preview.mjs";
import { takeAwayHtml } from "./take-away.mjs";
import { RUN_FAILURES, consoleValue, focusHelp, selectLine } from "./forms-workspace.mjs";

const PAGE = "atlas:lesson:";
const MAX_CODE = 12000;
const MODULES = [
  {
    id: "module2", number: 2, title: "JavaScript fundamentals", items: ATLAS_JS_MODULE2_WORK_ITEMS,
    summary: "Values, decisions, functions, lists and debugging. Ends with the calculation engine of a Harbor & Pine order.",
    plan: getAtlasJsCurriculumPlan, grade: evaluateAtlasJsCurriculumScenario, summarize: summarizeAtlasJsCurriculumEvaluation, skip: createAtlasJsCurriculumSkippedResult,
  },
  {
    id: "module3", number: 3, title: "The page and its events", items: ATLAS_JS_DOM_WORK_ITEMS,
    summary: "Find elements, change text and styles, react to clicks. Ends with the Harbor & Pine shopping cart.",
    plan: getAtlasJsDomPlan, grade: evaluateAtlasJsDomScenario, summarize: summarizeAtlasJsDomEvaluation, skip: createAtlasJsDomSkippedResult,
  },
];
const ITEMS = MODULES.flatMap((module) => module.items.map((item) => ({ module, item })));
const REVISIONS = { autosave: "While typing", manual: "Before a change", check: "Tests run", start: "Started again", restore: "Restored", import: "Imported" };
const PAGE_STYLE = `* { box-sizing: border-box; } :host { display: block; background: #f7f8fa; } .page, h1, h2, p { margin: 0 0 8px; } button { min-height: 44px; font: inherit; cursor: pointer; } :focus-visible { outline: 3px solid #1d4ed8; outline-offset: 2px; }\n${ATLAS_JS_DOM_CSS}`;

export const getLesson = (id) => ITEMS.find((entry) => entry.item.id === id) ?? null;
export const isLessonPage = (page) => typeof page === "string" && page.startsWith(PAGE) && Boolean(getLesson(page.slice(PAGE.length)));

// What differs, one line per element, from the corrector's explanation.
export function lessonDifferences(result) {
  // The saved sentence calls the learner's code “the solution”.
  if (result.reasonCode === "runtime-error") return [result.explanation.replace(/^Test failed\s*[—-]\s*(the solution raised an error: )?/, (_, known) => (known ? "Your code stopped with an error. " : ""))];
  return result.explanation.replace(/^Test failed - /, "").replace(/\.$/, "").split(/; (?=#[\w-]+(?::| classes:) )/);
}
// A cent of difference looks like a mystery: say where it comes from.
export function centAdvice(expected, returned) {
  const [want, got] = [expected, returned].map((text) => Number(/^-?\d+(?:\.\d+)?(?:e-?\d+)?/.exec(text)?.[0] ?? NaN));
  const gap = Math.abs(want - got);
  if (!(gap > 0 && gap < 0.0101)) return "";
  if (gap < 0.0051 && Math.round(got * 100) / 100 !== got) return "The amount is right, but not rounded to the cent. Round the final result.";
  return gap > 0.0099 ? "One cent away. Calculate in the order of the brief, and round once, at the end: JavaScript keeps decimals approximately, so another order can fall on the other side of a half cent." : "";
}
// Long lesson texts, two sentences at a time: easier to read on a phone.
export function lessonParagraphs(text) {
  const sentences = text.replace(/([.!?]) (?=[A-Z])/g, "$1\0").split("\0");
  return sentences.flatMap((_, i) => (i % 2 ? [] : [sentences.slice(i, i + 2).join(" ")]));
}
// The project asks for a data check that no earlier exercise has shown. Its own
// text (published) stays as it is: this panel of the page gives the tools, on
// another object than the one to check.
const CHECK_TOOLS = Object.freeze({
  "atlas.js-order-engine": Object.freeze({
    title: "New here: look at a value before you trust it",
    rows: Object.freeze([
      ["typeof value", "Says the kind of a value, as a text: \"number\", \"string\", \"boolean\", \"object\" or \"undefined\"."],
      ["value === null", "null means “no value”. Ask it first: typeof null is also \"object\", and reading a property of null stops the program."],
      ["Array.isArray(value)", "true for a list. Needed because typeof [] is \"object\" too."],
      ["isFinite(value)", "false for Infinity and for NaN, the result of an impossible calculation. Both have the kind \"number\"."],
      ["!test", "Turns true into false, and false into true: !isFinite(price) means “price is not a real number”."],
      ["a || b", "true when at least one of the two is true. JavaScript stops at the first true: what follows is not read."],
    ]),
    code: `function validParcel(parcel) {
  if (parcel === null || typeof parcel !== "object" || Array.isArray(parcel)) {
    return false;
  }
  if (typeof parcel.weight !== "number" || !isFinite(parcel.weight)) {
    return false;
  }
  return parcel.weight > 0;
}
console.log(validParcel({ weight: 2.5 }), validParcel(null), validParcel({ weight: "2.5" }));`,
    output: "true false false",
    note: "Each line refuses one kind of wrong data, then the next line can read further without danger.",
  }),
});
export const checkTools = (id) => (Object.hasOwn(CHECK_TOOLS, id) ? CHECK_TOOLS[id] : null);
// A saved attempt counts for the exercise only under its current version.
export function lessonStatus(item, attempts, hasDraft) {
  const mine = attempts.filter((a) => a.activityId === item.id && a.evaluationRef === item.evaluationRef);
  if (mine.some((a) => a.status === "passed" && a.assistance === "independent")) return "Passed on your own";
  if (mine.some((a) => a.status === "passed")) return "Passed with guidance";
  return mine.length ? "Started" : hasDraft ? "Draft" : "New";
}

export function createLessons({ esc, btn, go, requested, persistence, statusHtml, moduleEndHtml }) {
  let client = null;
  let preview = null;
  let availability = { status: "loading" };
  let touched = false;
  let ticket = 0; // a later run or page change makes earlier answers void
  const view = { id: null };
  const clean = () => ({ busy: null, message: "", console: [], error: null, output: null, run: null, result: null, resultCode: null, example: 0 });

  const $ = (id) => document.getElementById(id);
  const lesson = () => getLesson(view.id);
  const usesPage = () => lesson().module.id === "module3";
  const codeOf = (id) => persistence.getDraft(id)?.code ?? getLesson(id).item.starterCode;
  const help = (id) => persistence.getAssistanceEvents().filter((e) => e.itemId === id);
  const saved = (module) => { const js = persistence.getConfirmedJs(); return (module.id === "module3" ? js?.module3 : js) ?? {}; };
  const examples = () => lesson().module.plan(view.id).scenarios.filter((s) => !s.generated);
  const callText = (s) => `${s.entry}(${s.args.map((a) => JSON.stringify(a)).join(", ")})`;

  if (requested) void loadAtlasJsRunnerConfig().then((config) => { availability = config; paint(); }, () => { availability = { status: "unavailable" }; paint(); });

  // ---- Running ----------------------------------------------------------

  function stopWith(message) {
    view.busy = null;
    view.message = message;
    paint();
    // The news: what went wrong, else what the code gave, else the verdict.
    ($("lessonError") ?? $("lessonOutput") ?? $(view.run ? "lessonPreview" : message ? "lessonMessage" : "lessonResultsPanel"))?.scrollIntoView?.({ block: "nearest" });
  }
  async function begin(kind, message) {
    const mine = ++ticket;
    Object.assign(view, { busy: kind, message, console: [], error: null, output: null, run: null });
    if (kind === "test") view.result = null;
    paint();
    client ??= createAtlasJsClient();
    let started = true;
    if (!client.connected()) {
      view.message = "Starting the JavaScript engine…";
      paint();
      try {
        started = Boolean(await client.start());
      } catch {
        started = false;
      }
      if (mine !== ticket) return null;
    }
    if (!started) { stopWith(JS_ENGINE_TEXT.notStarted); return null; }
    return mine;
  }
  const lostAnswer = (answer) => stopWith(answer?.type === "watchdog_timeout"
    ? "The JavaScript engine did not answer in time and was restarted. Nothing was recorded. Try again."
    : "The JavaScript engine did not answer correctly and was restarted. Nothing was recorded. Try again.");
  function showFailure(result, code) {
    view.run = null;
    const kind = jsFailureClass(result);
    if (kind === "stopped") return stopWith("Stopped.");
    if (kind === "not-run") {
      view.error = { name: result.validation.code === "syntax-error" ? "Syntax error" : "Not supported here", message: result.validation.message, line: result.validation.line, help: jsHelp(code, result.validation) };
      return stopWith("Your code was not run.");
    }
    if (kind === "runner-error" || kind === "runner-timeout" || kind === "not-evaluated") {
      view.error = { name: "JavaScript engine error", message: technicalJsError(result.error) || "The isolated JavaScript engine reported an internal error.", line: null, help: "" };
      return stopWith(jsFailureText(result));
    }
    view.error = { name: result.error?.name ?? "Error", message: RUN_FAILURES[result.status] ?? friendlyJsError(result.error), line: result.error?.line, help: jsHelp(code, result.error ?? {}) };
    return stopWith(jsFailureText(result));
  }

  async function run() {
    if (view.busy) return;
    const code = codeOf(view.id);
    void persistence.flushPendingDraft("autosave");
    const scenario = usesPage() ? null : examples()[view.example];
    const mine = await begin("run", "Running…");
    if (mine === null) return;
    const answer = await (scenario ? client.evaluate({ code, entry: scenario.entry, args: scenario.args }) : client.run({ code, document: ATLAS_JS_DOM_DOCUMENT }));
    if (mine !== ticket) return;
    if (answer.type !== "result") return lostAnswer(answer);
    const { result } = answer;
    view.console = result.console;
    if (result.status !== "ok") { preview?.show(ATLAS_JS_DOM_DOCUMENT); return showFailure(result, code); }
    if (scenario) {
      const { type, value } = result.observation;
      view.output = { call: callText(scenario), returned: type === "string" ? JSON.stringify(value) : type === "null" || type === "undefined" ? type : String(value), expected: JSON.stringify(scenario.expectedValue) };
      return stopWith("Your function ran with this example.");
    }
    view.run = result.id;
    view.ranCode = code;
    showPage(result);
    stopWith("Your code is running. Use the buttons of the page.");
  }
  function showPage(result) {
    const page = buildAtlasJsDocument(result.snapshotHtml);
    if (page.ok) preview?.show(page.document);
  }
  async function gesture({ type, target }) {
    if (type !== "click" || !view.run || view.busy) return;
    const mine = ticket;
    view.busy = "click";
    const answer = await client.event({ runId: view.run, targetId: target });
    if (mine !== ticket) return;
    if (answer.type !== "result") { view.run = null; return lostAnswer(answer); }
    view.console = [...view.console, ...answer.result.console].slice(-100);
    if (answer.result.status !== "ok") return showFailure(answer.result, view.ranCode);
    showPage(answer.result);
    view.busy = null;
    paint();
  }

  async function test() {
    if (view.busy) return;
    const { id } = view;
    const { module, item } = lesson();
    const code = codeOf(id);
    const plan = module.plan(id);
    const events = help(id);
    const mine = await begin("test", "Preparing the tests…");
    if (mine === null) return;
    const results = [];
    for (const [i, s] of plan.scenarios.entries()) {
      view.message = `Testing ${i + 1} of ${plan.scenarios.length}`;
      paint();
      const answer = await client.evaluate({
        code, entry: s.entry ?? null, args: s.args ?? [], clicks: s.clicks, observeIds: s.observeIds,
        ...(module.id === "module3" ? { document: s.document ?? plan.document } : {}),
      });
      if (mine !== ticket) return;
      if (answer.type !== "result") return lostAnswer(answer);
      const graded = module.grade(plan.item, s, answer.result ? answer : null);
      if (graded.status === "not-evaluated") {
        // Nothing to grade: say why, and keep the history to real test runs.
        if (answer.result.status === "ok") return lostAnswer(answer);
        const kind = jsFailureClass(answer.result);
        showFailure(answer.result, code);
        if (kind === "stopped") return stopWith("Tests stopped. Nothing was recorded.");
        if (kind === "runner-error" || kind === "runner-timeout" || kind === "not-evaluated") return stopWith("Tests not evaluated: " + jsFailureText(answer.result));
        if (kind === "program-timeout") return stopWith("Tests stopped: your code did not finish within 1 second. Nothing was recorded.");
        return stopWith("Tests stopped: your code could not be tested. Nothing was recorded.");
      }
      results.push(graded);
    }
    const hints = new Set(events.filter((e) => e.kind === HELP.hint).map((e) => e.hintIndex)).size;
    const solutions = events.filter((e) => e.kind === HELP.solution).length;
    const summary = module.summarize(plan.item, results, {
      codeRevision: ticket, scenariosRun: results.length, expectedScenarios: plan.scenarios, seed: plan.seed,
      fixedScenarioCount: plan.fixedScenarioCount, generatedScenarioCount: plan.generatedScenarioCount,
      hintsUsed: hints, solutionConsulted: solutions > 0, solutionConsultations: solutions,
    });
    const shown = { summary, saved: "saving" };
    Object.assign(view, { result: shown, resultCode: code });
    stopWith("");
    const written = await persistence.persistEvaluation({ item: plan.item, code, summary, assistanceEventIds: events.map((e) => e.id) }).catch(() => null);
    shown.saved = written?.ok ? "saved" : "failed";
    paint();
  }

  function stop() {
    if (!view.busy || client?.stop()) return;
    ticket++;
    client?.reset();
    view.run = null;
    stopWith("Stopped. Nothing was recorded.");
  }

  // ---- Rendering --------------------------------------------------------

  // `after` gives what comes after the section of a module, by module number.
  function homeHtml(after = {}, here = null) {
    if (!requested) return "";
    return MODULES.map((module) => {
      const { attempts = [], drafts = {} } = saved(module);
      const status = module.items.map((item) => lessonStatus(item, attempts, Boolean(drafts[item.id])));
      const rows = module.items.map((item, i) => `<button class="listrow atlas-row" type="button" data-action="atlas-lesson-open-${esc(item.id)}"><span class="labicon" aria-hidden="true">›</span><span class="grow"><strong>${esc(titleOf(item))}</strong><small>${esc(item.summary)}</small></span><span class="status">${item.kind === "project" ? "Project" : `Activity ${item.number}`} · ${esc(status[i])}</span></button>`).join("");
      return `<div class="section" id="atlasLessons-${module.id}"><div class="sectionhead"><h2>Module ${module.number}: ${esc(module.title)}</h2><span class="tag">${status.filter((s) => s.startsWith("Passed")).length} of ${module.items.length} passed</span></div><p class="muted">${esc(module.summary)}</p>${moduleRows("atlas", module.number, module.items.length, rows, module.number === here)}</div>${after[module.number] ?? ""}`;
    }).join("");
  }
  const titleOf = (item) => item.title.replace(/^Mini-project [—-] /, "");
  const snippet = (code) => `<pre class="forms-snippet" tabindex="0">${esc(code)}</pre>`;
  // Closed under its own title: a project first shows the task.
  const toolsHtml = (tools) => (tools ? `<details id="lessonTools"><summary>${esc(tools.title)}</summary><dl>${tools.rows.map(([code, text]) => `<dt><code>${esc(code)}</code></dt><dd>${esc(text)}</dd>`).join("")}</dl><h3>An example</h3>${snippet(tools.code)}<p class="tiny">Console: <code>${esc(tools.output)}</code></p><p>${esc(tools.note)}</p></details>` : "");
  const lineButton = (line) => (line ? ` <button type="button" class="linkish" data-action="atlas-lesson-line-${line}">Go to line ${line}</button>` : "");

  function outputHtml() {
    const { error, output } = view;
    const entries = view.console.map((entry) => `<li>${esc(entry.args.map(consoleValue).join(" "))}</li>`).join("");
    return `${error ? `<p class="notice" id="lessonError" role="alert">${errorHtml(esc, error)}${lineButton(error.line)}</p>` : ""}${output ? `<div class="forms-why lesson-output" id="lessonOutput"><p><code>${esc(output.call)}</code></p><dl><dt>Expected</dt><dd>${esc(output.expected)}</dd><dt>Returned</dt><dd>${esc(output.returned)}</dd></dl></div>` : ""}${entries ? `<h3>Console</h3><ol class="forms-console" id="lessonConsole">${entries}</ol>` : ""}`;
  }

  function whyHtml(result, plan) {
    const scenario = plan.scenarios.find((s) => s.id === result.scenarioId);
    const error = result.reasonCode === "runtime-error" ? errorFrom(result.technical) : null;
    const advice = error && jsHelp(view.resultCode, error);
    if (advice) return `<p>Your code stopped with an error. ${errorHtml(esc, { ...error, help: advice })}${lineButton(error.line)}</p>`;
    if (result.reasonCode === "runtime-error" || usesPage()) return `<ul class="lesson-diff">${lessonDifferences(result).map((d) => `<li>${esc(d)}</li>`).join("")}</ul>`;
    const cent = centAdvice(result.expectedDisplay, result.observedDisplay);
    return `<p><code>${esc(callText(scenario))}</code></p><dl><dt>Expected</dt><dd>${esc(result.expectedDisplay)}</dd><dt>Returned</dt><dd>${esc(result.observedDisplay)}</dd></dl>${cent ? `<p class="lesson-cent">${esc(cent)}</p>` : ""}`;
  }
  function resultsHtml() {
    const { module, item } = lesson();
    if (!view.result) return `<p class="muted">Run tests when your code does what the brief asks. The tests use several examples, including values you have not seen.</p>`;
    const { summary, saved: state } = view.result;
    const checks = summary.checks.filter((c) => c.kind !== "gate");
    const passed = checks.filter((c) => c.status === "passed").length;
    const plan = module.plan(item.id);
    const told = new Map();
    const rows = checks.map((check) => {
      const ok = check.status === "passed";
      const bad = ok ? null : summary.results.find((r) => r.checkId === check.id && r.status !== "passed");
      let why = bad ? whyHtml(bad, plan) : "";
      // One cause can fail several checks: explain it once.
      const same = told.get(why);
      if (why && same) why = `<p>Same problem as “${esc(same)}”. Fix that one first.</p>`;
      else {
        told.set(why, check.label);
        // “NaN” or “undefined” says nothing to a beginner: explain it, once.
        const text = bad ? strangeValue(bad.expectedDisplay, bad.observedDisplay) : "";
        if (text && !told.has(text)) why += `<p class="lesson-cent">${esc(text)}</p>`;
        told.set(text, "");
      }
      return `<li data-check="${esc(check.id)}" data-passed="${ok}"><strong><span aria-hidden="true">${ok ? "✓" : "✗"}</span> ${esc(check.label)}</strong> <span class="tiny">${ok ? "Passed" : "Not yet"}</span>${bad ? `<div class="forms-why"><p class="tiny muted">Test: ${esc(bad.label)}</p>${why}</div>` : ""}</li>`;
    }).join("");
    const done = summary.status === "passed";
    // An error already has its advice. A wrong result has none: look for its cause in the code.
    const slip = done || summary.results.some((r) => r.reasonCode === "runtime-error") ? "" : slipHtml(esc, view.resultCode, item.starterCode, lineButton);
    const hintsLeft = item.hints.length - help(item.id).filter((e) => e.kind === HELP.hint).length;
    const stuck = done ? "" : codeStuckText(missesInARow((saved(module).attempts ?? []).filter((a) => a.activityId === item.id), (a) => a.status === "passed"), hintsLeft);
    const next = module.items[module.items.indexOf(item) + 1];
    const text = { saving: "Saving this result…", saved: "Result saved on this device.", failed: "This result could not be saved and does not count in your passport." }[state];
    return `${view.resultCode !== codeOf(view.id) ? '<p class="notice">You changed the code since these tests.</p>' : ""}<p id="lessonVerdict"><strong>${done ? "All checks passed." : `${passed} of ${checks.length} checks passed.`}</strong> <span class="tiny muted" id="lessonResultSaved" data-saved="${state}">${text}</span></p>${slip}<ul class="forms-checks">${rows}</ul>${stuck ? `<p class="notice" id="lessonStuck">${esc(stuck)}</p>` : ""}${done && next ? `<div class="actions">${btn(`Next: ${titleOf(next)}`, `atlas-lesson-open-${next.id}`, true)}</div>` : done && state === "saved" ? moduleEndHtml(item.id) : ""}`;
  }

  function helpHtml() {
    const { item } = lesson();
    const events = help(item.id);
    const shown = item.hints.filter((_, i) => events.some((e) => e.kind === HELP.hint && e.hintIndex === i + 1));
    const solution = events.some((e) => e.kind === HELP.solution);
    return `<p class="tiny muted">After any help, a pass on this exercise counts as “with guidance”.</p>${shown.length ? `<ol class="forms-hints">${shown.map((h) => `<li>${codeText(h)}</li>`).join("")}</ol>` : ""}<div class="actions">${shown.length < item.hints.length ? btn(`Show hint ${shown.length + 1} of ${item.hints.length}`, "atlas-lesson-hint") : ""}${solution ? "" : btn("Show a solution", "atlas-lesson-solution")}</div>${solution ? `<div id="lessonSolution"><h3>One solution</h3>${snippet(item.solutionCode)}<p>${esc(item.solutionExplanation)}</p></div>` : ""}`;
  }

  function historyHtml() {
    const { module, item } = lesson();
    const data = saved(module);
    const attempts = (data.attempts ?? []).filter((a) => a.activityId === item.id).reverse();
    const revisions = [...(data.revisions?.[item.id] ?? [])].reverse();
    const when = (at) => new Date(at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
    if (!attempts.length && !revisions.length) return '<p class="muted">Nothing saved yet for this exercise.</p>';
    return `${attempts.length ? `<h3>Test results</h3><ul class="forms-list">${attempts.slice(0, 10).map((a) => `<li>${esc(when(a.at))}: ${Number(a.passedCount)} of ${Number(a.total)} tests${a.status === "passed" ? `, ${a.assistance === "independent" ? "on your own" : "with guidance"}` : ""}${a.evaluationRef === item.evaluationRef ? "" : " (earlier version of this exercise)"}</li>`).join("")}</ul>` : ""}${revisions.length ? `<h3>Earlier code</h3><ul class="forms-list">${revisions.slice(0, 12).map((r) => `<li>${esc(when(r.at))} · ${esc(REVISIONS[r.kind] ?? r.kind)} <button type="button" class="linkish" data-action="atlas-lesson-restore-${esc(r.id)}">Restore</button></li>`).join("")}</ul>` : ""}`;
  }

  function actionsHtml() {
    const off = availability.status !== "ready" || view.busy ? " disabled" : "";
    const picker = usesPage() ? "" : `<label class="lesson-example" for="lessonExample">Example <select id="lessonExample" class="field"${off}>${examples().map((s, i) => `<option value="${i}"${i === view.example ? " selected" : ""}>${esc(s.label)}</option>`).join("")}</select></label>`;
    return `${picker}<button class="btn" id="lessonRun" type="button" data-action="atlas-lesson-run"${off}>${usesPage() ? "Run page" : "Run example"}</button><button class="btn primary" id="lessonTest" type="button" data-action="atlas-lesson-test"${off}>Run tests</button><button class="btn" id="lessonStop" type="button" data-action="atlas-lesson-stop"${view.busy ? "" : " disabled"}>Stop</button>`;
  }
  const defaultMessage = () => (availability.status === "ready" ? (usesPage() ? "Press Run page to try your code in the page." : "Press Run example to call your function with real values.") : availability.status === "loading" ? "Looking for the JavaScript engine…" : JS_ENGINE_TEXT.absent);

  function render(page) {
    const id = page.slice(PAGE.length);
    if (id !== view.id) {
      reset();
      Object.assign(view, clean(), { id });
      // Same rule as Modules 4 to 8: a new idea is shown before the code.
      const { module, item } = lesson();
      const { attempts = [], drafts = {} } = saved(module);
      view.lesson = item.kind !== "project" && (item.number === 1 || (!drafts[id] && !attempts.some((a) => a.activityId === id)));
    }
    preview = null;
    queueMicrotask(mount);
    const { module, item } = lesson();
    const example = item.guidedExample;
    const body = ATLAS_JS_DOM_HTML.split("\n").slice(8, -2).map((line) => line.slice(4)).join("\n");
    return `<div class="js-workspace forms-workspace" id="lessonWorkspace" data-lesson="${esc(id)}">
<header class="ws-head"><button class="btn small" type="button" data-action="atlas-home">← ATLAS</button><div class="pos"><span class="eyebrow">Module ${module.number} · ${item.kind === "project" ? "Project" : `Activity ${item.number} of ${module.items.length - 1}`}</span></div><h1>${esc(titleOf(item))}</h1></header>
${statusHtml()}
<div class="panel" id="lessonBrief"><p>${codeText(item.brief)}</p><h2>What your code must do</h2><ol>${item.tasks.map((task) => `<li>${codeText(task)}</li>`).join("")}</ol>
<details id="lessonConcept"${view.lesson ? " open" : ""}><summary>What you need to know</summary>${example ? `<h3>${esc(example.title)}</h3>${snippet(example.code)}${example.expectedOutput ? `<p class="tiny">Console: <code>${esc(example.expectedOutput)}</code></p>` : ""}<p>${esc(example.note ?? "")}</p><h3>In detail</h3>` : ""}${lessonParagraphs(item.explanation).map((text) => `<p>${codeText(text)}</p>`).join("")}</details>${toolsHtml(checkTools(item.id))}
${usesPage() ? `<details><summary>HTML of the page</summary>${snippet(body)}</details>` : ""}</div>
<div class="atlas-work"><div class="atlas-main">
<div class="panel"><label for="atlasJsCode"><strong>Your JavaScript</strong></label><textarea id="atlasJsCode" class="field atlas-code" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" wrap="off" maxlength="${MAX_CODE}">${esc(codeOf(id))}</textarea><div class="actions" id="lessonActions">${actionsHtml()}</div><p class="tiny muted">Use function, const, let, if, for and objects. Arrow functions and template literals are not supported here yet. Ctrl+Enter runs your code.</p></div>
<div class="panel atlas-panel-result" id="lessonResultsPanel"><h2>Tests</h2><div id="lessonResults" role="status">${resultsHtml()}</div></div>
<div class="panel"><h2>Help</h2><div id="lessonHelp">${helpHtml()}</div></div>
<details class="panel" id="lessonHistoryPanel"><summary>History</summary><div id="lessonHistory">${historyHtml()}</div><div class="actions">${btn("Start again from the original code", "atlas-lesson-start")}</div></details>
</div><div class="atlas-side"><div class="panel"><h2>${usesPage() ? "Page" : "Result"}</h2><p class="tiny" id="lessonMessage" role="status">${esc(view.message || defaultMessage())}</p>${usesPage() ? '<div id="lessonPreview" class="forms-preview"></div>' : ""}<div id="lessonOutputs">${outputHtml()}</div>${usesPage() ? takeAwayHtml : ""}</div></div></div></div>`;
  }
  function mount() {
    const host = $("lessonPreview");
    if (host && !host.shadowRoot) {
      view.run = null; // the page is drawn again from its HTML
      preview = mountFormsPreview(host, gesture, PAGE_STYLE);
      preview.show(ATLAS_JS_DOM_DOCUMENT);
    }
    paint();
  }
  const setHtml = (id, html) => { const el = $(id); if (el && (el.dataset.html ?? el.innerHTML) !== html) { el.innerHTML = html; el.dataset.html = html; } };
  let origin = null;
  function paint() {
    if (typeof document === "undefined" || !$("lessonWorkspace") || !lesson()) return;
    const focused = document.activeElement?.id;
    setHtml("lessonActions", actionsHtml());
    // Run and Stop take turns being disabled: the focus follows, then comes back.
    if (focused && document.activeElement?.id !== focused) {
      const stopped = focused === "lessonStop" && $(focused)?.disabled;
      if (focused !== "lessonStop") origin = focused;
      ($(focused)?.disabled ? $(stopped ? origin ?? "lessonRun" : "lessonStop") : $(focused))?.focus();
    }
    const message = view.message || defaultMessage();
    if ($("lessonMessage").textContent !== message) $("lessonMessage").textContent = message;
    setHtml("lessonOutputs", outputHtml());
    setHtml("lessonResults", resultsHtml());
    $("lessonResultsPanel").dataset.outcome = !view.result || view.resultCode !== codeOf(view.id) ? "none" : view.result.summary.status === "passed" ? "pass" : "partial";
    if (!preview) return;
    preview.setInert(!view.run);
    $("lessonPreview").dataset.live = String(Boolean(view.run));
  }

  // ---- Events from the page shell ---------------------------------------

  // The help is remembered before it is shown; while it is not saved, no test
  // result can be saved either (persistEvaluation refuses).
  async function assist(kind, hintIndex = null) {
    const { id } = view;
    const written = persistence.persistAssistance(createStoredAtlasJsAssistanceEvent({
      id: persistence.newId("atlas-js-help"), itemId: id, kind: HELP[kind], hintIndex, at: persistence.now(), sequence: persistence.getAssistanceEvents().length,
    }));
    touched = true;
    setHtml("lessonHelp", helpHtml());
    focusHelp($("lessonHelp"), kind);
    await written;
  }
  function replaceCode(code, kind) {
    const before = codeOf(view.id);
    if (!persistence.canWriteNow()) {
      view.message = "This tab cannot save right now, so your code was left as it is.";
      return paint();
    }
    touched = true;
    const { id } = view;
    return persistence.replaceDraft(id, before, code, kind).then((result) => {
      const editor = $("atlasJsCode");
      if (view.id !== id || !editor) return;
      if (!result?.ok) view.message = "Your code could not be saved, so nothing was replaced.";
      else if (!result.superseded && editor.value === before) editor.value = code;
      paint();
    });
  }
  function click(action) {
    const name = action.slice("atlas-lesson-".length);
    if (name.startsWith("open-")) return open(name.slice("open-".length));
    if (!lesson()) return;
    if (name === "run") void run();
    else if (name === "test") void test();
    else if (name === "stop") stop();
    else if (name === "hint") void assist("hint", lesson().item.hints.findIndex((_, i) => !help(view.id).some((e) => e.kind === HELP.hint && e.hintIndex === i + 1)) + 1);
    else if (name === "solution") void assist("solution");
    else if (name === "start") void replaceCode(lesson().item.starterCode, "start");
    else if (name.startsWith("line-")) selectLine($("atlasJsCode"), Number(name.slice("line-".length)));
    else if (name.startsWith("restore-")) {
      const revision = saved(lesson().module).revisions?.[view.id]?.find((r) => r.id === name.slice("restore-".length));
      if (revision) void replaceCode(revision.code, "restore");
    }
  }
  function open(id) {
    if (getLesson(id)) go(PAGE + id);
  }
  function input(el) {
    touched = true;
    persistence.scheduleDraft(view.id, el.value);
    paint();
  }
  function reset() {
    ticket++;
    view.busy = null;
    view.run = null;
    client?.reset();
  }

  return {
    render, click, open, input, run, homeHtml,
    // Saved facts per module, for Today and Learn.
    progress: () => (requested ? MODULES : []).map((module) => {
      const { attempts = [], drafts = {} } = saved(module);
      return {
        number: module.number, title: module.title,
        items: module.items.map((item) => {
          const last = attempts.filter((a) => a.activityId === item.id).at(-1);
          return {
            id: item.id, title: titleOf(item), draftAt: drafts[item.id]?.updatedAt ?? null, attemptAt: last?.at ?? null, lastPassed: last?.status === "passed",
            passed: lessonStatus(item, attempts, false).startsWith("Passed"),
            action: (module.number === 2 ? "atlas-js-open-activity:" : "atlas-lesson-open-") + item.id,
          };
        }),
      };
    }),
    change(el) {
      if (el.id === "lessonExample") view.example = Number(el.value);
    },
    crumb: (page) => `ATLAS · ${titleOf(getLesson(page.slice(PAGE.length)).item)}`,
    leave() {
      void persistence.flushPendingDraft("autosave");
      reset();
    },
    refreshStorageViews() {
      if (typeof document === "undefined" || !$("lessonWorkspace") || !lesson()) return;
      setHtml("lessonHistory", historyHtml());
      setHtml("lessonHelp", helpHtml());
    },
    // True once if saved JavaScript work changed here since the last call.
    takeTouched() { const was = touched; touched = false; return was; },
    resetFromPersistence() { reset(); view.id = null; },
  };
}
