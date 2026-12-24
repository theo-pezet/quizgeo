// ATLAS JavaScript workspace — local experimental UI adapter.
// - Uses the existing sandboxed ATLAS preview (render.mjs / html.mjs / css.mjs)
//   and the experimental QuickJS-WASM Runner client (js-client.mjs).
// - Module 2 drafts, attempts and assistance are persisted in the ATLAS
//   IndexedDB document; only confirmed saved @3 attempts can credit local
//   durable JavaScript skills in the passport (practice evidence, never a certification).
// - Free Run and diagnostic pilots remain execution diagnostics only.
//   never presented as the result of the current code.

import { createAtlasJsClient, loadAtlasJsRunnerConfig, ATLAS_JS_PROTOCOL, ATLAS_JS_ENGINE } from "./js-client.mjs";
import { buildAtlasJsDocument, ATLAS_JS_DOCUMENT_LIMITS } from "./js-document.mjs";
import { ATLAS_JS_DEMO_HTML, ATLAS_JS_DEMO_CSS, ATLAS_JS_DEMO_SCRIPT } from "./js-demo.mjs";
import { renderPreviewDocument } from "./render.mjs";
import { friendlyJsError, technicalJsError } from "./js-diagnostics.mjs";
import {
  ATLAS_JS_EVALUATION_CONTRACT,
  ATLAS_JS_EVALUATION_REFERENTIAL,
  ATLAS_JS_EVALUATION_DEFAULT_SEED,
  getAtlasJsPilot,
  getAtlasJsEvaluationPlan,
  evaluateAtlasJsScenario,
  summarizeAtlasJsEvaluation,
  createSkippedScenarioResult,
  pilotDisplayList,
} from "./js-evaluation.mjs";
import {
  ATLAS_JS_CURRICULUM_CONTRACT,
  ATLAS_JS_MODULE2_VERSION,
  ATLAS_JS_CURRICULUM_DEFAULT_SEED,
  ATLAS_JS_CURRICULUM_STATUS_LABELS,
  ATLAS_JS_CURRICULUM_OUTCOME_LABELS,
  ATLAS_JS_CURRICULUM_FREE_EXECUTION_LABEL,
  ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS,
  ATLAS_JS_MODULE2_MODULE,
  ATLAS_JS_MODULE2_WORK_ITEMS,
  curriculumDisplayList,
  getAtlasJsCurriculumItem,
  getAtlasJsCurriculumReferential,
  getAtlasJsCurriculumPlan,
  evaluateAtlasJsCurriculumScenario,
  createAtlasJsCurriculumSkippedResult,
  createAtlasJsCurriculumAssistanceEvent,
  summarizeAtlasJsCurriculumEvaluation,
} from "./js-curriculum.mjs";
import { ATLAS_LIMITS } from "./limits.mjs";
import { createStoredAtlasJsAssistanceEvent } from "./js-storage.mjs";

export { friendlyJsError, technicalJsError };

const JS_MAX_CODE_CHARS = 12000;
const DEMO_DOCUMENT = buildAtlasJsDocument(ATLAS_JS_DEMO_HTML);
const DEMO_PREVIEW = renderPreviewDocument({ html: ATLAS_JS_DEMO_HTML, css: ATLAS_JS_DEMO_CSS });

const STATUS_LABELS = {
  ok: "Completed",
  error: "Execution error",
  timeout: "Timed out / stopped by limit",
  memory: "Memory limit reached",
  stack: "Stack limit reached",
  output_limit: "Output limit reached",
  microtask_limit: "Microtask limit reached",
  dom_limit: "Virtual DOM limit reached",
  stopped: "Stopped",
  runner_error: "Runner error",
};

function formatConsoleArg(arg) {
  if (arg.type === "string") return "string " + JSON.stringify(arg.value);
  if (arg.type === "number") return "number " + String(arg.value);
  if (arg.type === "boolean") return "boolean " + String(arg.value);
  if (arg.type === "null") return "null";
  if (arg.type === "undefined") return "undefined";
  return arg.type + " " + String(arg.value);
}



export function createAtlasJsWorkspace({ esc, btn, heading, go, rerender, requested = false, isVisible = () => true, persistence = null }) {
  const state = {
    config: requested ? { status: "loading", reason: "" } : { status: "disabled", reason: "The experimental JavaScript workspace was not requested. Add ?atlas-js=1 to the local ?atlas=1 development URL." },
    code: ATLAS_JS_DEMO_SCRIPT,
    inputRevision: 0,
    session: null,
    running: false,
    active: null,
    error: "",
    notice: "",
    discardNotice: "",
    staleCleared: false,
    servedSha: null,
    runnerOrigin: null,
    pilotId: "pilot-dom-counter",
    evaluation: null,
    evaluationNotice: "",
    evalPreview: null,
    activityId: "atlas.js-variables-types",
    curriculumEvaluation: null,
    curriculumEvaluationNotice: "",
    curriculumSaveNotice: "",
    // The initial editor shows the diagnostic demo script (pilot context,
    // never saved). Module 2 scope begins with a restored preference/draft,
    // loading a Module 2 starter or selecting a Module 2 activity.
    editorScope: "pilot",
    hydrated: false,
    shownHints: {},
    solutionOpen: {},
    solutionConsultations: {},
    assistanceEvents: [],
  };
  let opCounter = 0;
  let client = createAtlasJsClient();

  function selectedActivity() {
    return getAtlasJsCurriculumItem(state.activityId) ?? ATLAS_JS_MODULE2_WORK_ITEMS[0];
  }
  function assistanceEventsForItem(itemId) {
    if (persistence) return persistence.getAssistanceEvents().filter((event) => event.itemId === itemId);
    return state.assistanceEvents.filter((event) => event.itemId === itemId);
  }
  function shownHintsFor(itemId) {
    if (!persistence) {
      const value = state.shownHints[itemId];
      return Number.isInteger(value) ? Math.max(0, Math.min(3, value)) : 0;
    }
    const indices = new Set(assistanceEventsForItem(itemId).filter((event) => event.kind === ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint).map((event) => event.hintIndex));
    return Math.max(0, Math.min(ATLAS_LIMITS.hintsPerActivity, indices.size));
  }
  function solutionConsultationsFor(itemId) {
    if (!persistence) {
      const value = state.solutionConsultations[itemId];
      return Number.isInteger(value) ? Math.max(0, Math.min(99, value)) : 0;
    }
    return Math.max(0, Math.min(99, assistanceEventsForItem(itemId).filter((event) => event.kind === ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution).length));
  }
  function solutionConsultedFor(itemId) {
    return solutionConsultationsFor(itemId) > 0;
  }
  function assistanceEventIdsFor(itemId) {
    return assistanceEventsForItem(itemId).map((event) => event.id);
  }
  function isSolutionOpenFor(itemId) {
    return state.solutionOpen[itemId] === true;
  }
  function recordCurriculumAssistance(item, kind, hintIndex = null) {
    if (persistence) {
      const all = persistence.getAssistanceEvents();
      const event = createStoredAtlasJsAssistanceEvent({
        id: persistence.newId("atlas-js-help"),
        itemId: item.id,
        kind,
        hintIndex,
        at: persistence.now(),
        sequence: all.length,
      });
      void persistence.persistAssistance(event);
      return;
    }
    const event = createAtlasJsCurriculumAssistanceEvent({
      itemId: item.id,
      kind,
      hintIndex,
      sequence: state.assistanceEvents.length,
    });
    state.assistanceEvents = [...state.assistanceEvents, event];
  }
  function confirmedJsData() {
    return persistence?.getConfirmedJs?.() ?? null;
  }
  function hydrateWorkspaceFromPersistence() {
    if (!persistence || state.hydrated || !persistence.ready()) return;
    state.hydrated = true;
    const preferences = persistence.getPreferences?.() ?? { lastActivityId: null };
    if (preferences.lastActivityId) {
      const preferred = getAtlasJsCurriculumItem(preferences.lastActivityId);
      if (preferred) {
        state.activityId = preferred.id;
        state.editorScope = "module2";
      }
    }
    const draft = persistence.getDraft(state.activityId);
    if (draft && typeof draft.code === "string") {
      state.code = draft.code;
      state.editorScope = "module2";
    } else if (preferences.lastActivityId && preferences.lastActivityId === state.activityId) {
      const item = selectedActivity();
      if (item.id !== "atlas.js-variables-types") state.code = item.starterCode;
    }
  }
  function resetFromPersistence() {
    state.hydrated = false;
    state.activityId = "atlas.js-variables-types";
    state.editorScope = "pilot";
    state.code = ATLAS_JS_DEMO_SCRIPT;
    state.inputRevision += 1;
    state.session = null;
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    state.curriculumEvaluation = null;
    state.curriculumEvaluationNotice = "";
    state.curriculumSaveNotice = "";
    state.solutionOpen = {};
    state.error = "";
    state.notice = "";
    state.discardNotice = "";
  }
  function keepDraft() {
    if (!persistence || state.editorScope !== "module2") return;
    const el = typeof document !== "undefined" ? document.getElementById("atlasJsCode") : null;
    const code = el && typeof el.value === "string" ? el.value : state.code;
    if (typeof code === "string" && typeof persistence.rememberCurrentDraft === "function") persistence.rememberCurrentDraft(state.activityId, code);
  }
  function focusById(id) {
    if (typeof document === "undefined") return;
    const el = document.getElementById(id);
    if (el && typeof el.focus === "function") el.focus();
  }
  function activitySkills(item) {
    return item.skills ?? (item.skill ? [item.skill] : []);
  }
  function clearCurriculumDisplay() {
    state.curriculumEvaluation = null;
    state.curriculumEvaluationNotice = "";
    state.curriculumSaveNotice = "";
  }
  function clearPilotDisplay() {
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
  }

  // Config arrives asynchronously. Refresh only when the ATLAS UI is on screen
  // (never replace another page under the user's pointer) and, on the ATLAS
  // home, update only the entry panel in place so unrelated buttons are not
  // detached while a click is in progress.
  function refreshEntryAfterConfig() {
    if (!isVisible()) return;
    if (typeof document !== "undefined") {
      const panel = document.getElementById("atlasJsEntryPanel");
      if (panel) {
        panel.outerHTML = homeEntryHtml();
        return;
      }
    }
    rerender();
  }

  const configSettled = requested
    ? loadAtlasJsRunnerConfig()
        .then((config) => {
          state.config = config;
          if (config.status === "ready") {
            state.runnerOrigin = config.origin;
            state.servedSha = config.servedSha ?? null;
          }
          refreshEntryAfterConfig();
          return state.config;
        })
        .catch(() => {
          state.config = { status: "unavailable", reason: "JavaScript Runner configuration is unavailable." };
          refreshEntryAfterConfig();
          return state.config;
        })
    : Promise.resolve(state.config);

  function configReady() {
    return requested && state.config.status === "ready";
  }

  function basePreview() {
    return DEMO_PREVIEW;
  }

  function currentPreview() {
    const session = state.session;
    if (session && typeof session.snapshotHtml === "string") {
      return renderPreviewDocument({ html: session.snapshotHtml, css: ATLAS_JS_DEMO_CSS });
    }
    if (state.evalPreview && typeof state.evalPreview.snapshotHtml === "string") {
      return renderPreviewDocument({ html: state.evalPreview.snapshotHtml, css: ATLAS_JS_DEMO_CSS });
    }
    return basePreview();
  }

  function previewStatusText() {
    const session = state.session;
    if (session) {
      if (typeof session.snapshotHtml === "string") return `Preview from the displayed ${session.lastAction === "click" ? "click event" : "run"} result (run ${session.runId}); sanitized snapshot in sandbox="" with CSP script-src 'none'.`;
      return "No new snapshot was returned for this result; the built-in sanitized demo document is shown. No learner script runs in the preview.";
    }
    if (state.evalPreview) {
      return `Preview from pilot evaluation scenario "${state.evalPreview.scenarioId}" (${state.evalPreview.pilotTitle}); sanitized snapshot in sandbox="" with CSP script-src 'none'. The preview is static (no learner script); exercise 3 checks that this preview matches the observed virtual DOM readings.`;
    }
    if (state.running) {
      if (state.runningKind === "evaluation") return "Running pilot tests in fresh isolated contexts; the preview will show the DOM scenario snapshot from the current code when available. No stale result is displayed.";
      if (state.runningKind === "curriculum") return "Running Module 2 activity tests in fresh isolated contexts; Module 2 activities do not use the DOM or events, so the preview stays on the built-in sanitized demo document. No stale result is displayed.";
      if (state.runningKind === "run") return "Preview cleared for the new run: showing the built-in sanitized demo document until the current code produces a result. No stale result is displayed.";
      return "Click event running; preview will update when the isolated Runner returns a snapshot.";
    }
    if (state.discardNotice) return "Preview reset to the built-in sanitized demo document. A stale result was discarded and is not shown as the current result.";
    return "Preview of the built-in sanitized demo document (before any JavaScript run). No learner script runs in the preview.";
  }

  function resultBodyHtml() {
    const session = state.session;
    const parts = [];
    if (state.discardNotice) parts.push(`<p class="notice" id="atlasJsDiscardNotice" role="status">${esc(state.discardNotice)}</p>`);
    if (state.notice) parts.push(`<p class="notice" id="atlasJsNotice" role="status">${esc(state.notice)}</p>`);
    if (state.error) {
      parts.push(`<p class="notice" id="atlasJsError" role="alert"><strong>Execution error:</strong> ${esc(state.error)}</p>`);
    }
    if (state.running) {
      const phase = state.active?.phase === "command" ? "command" : "starting";
      const actionText = phase === "starting"
        ? (state.runningKind === "evaluation" ? "Starting the isolated QuickJS Runner for pilot tests…" : state.runningKind === "curriculum" ? "Starting the isolated QuickJS Runner for Module 2 activity tests…" : "Starting the isolated QuickJS Runner…")
        : state.runningKind === "evaluation"
          ? "Running the selected pilot tests in fresh isolated contexts…"
          : state.runningKind === "curriculum"
            ? "Running the selected Module 2 activity tests in fresh isolated contexts…"
            : state.runningKind === "click"
              ? `Triggering controlled click on #${state.active?.targetId ?? "add-item"}…`
              : "Running the current code in a fresh isolated QuickJS context…";
      parts.push(`<p class="tiny" id="atlasJsRunning" data-phase="${phase}" role="status">${esc(actionText)}${state.active?.editorChanged ? " The editor changed while this command is running; its result will be discarded." : ""}</p>`);
    }
    if (session) {
      const actionLabel = session.lastAction === "click" ? `click on #${session.lastTargetId}` : "Run";
      parts.push(`<p class="tiny" id="atlasJsResultSummary" data-result-status="${esc(session.status)}"><strong>${esc(STATUS_LABELS[session.status] ?? session.status)} (${esc(session.status)})</strong> · ${esc(actionLabel)} · run <code>${esc(session.runId)}</code> · execute ${esc(Number(session.timings.executeMs))} ms · worker total ${esc(Number(session.timings.totalMs))} ms</p>`);
      if (session.error) {
        parts.push(`<p class="notice" id="atlasJsError" role="alert"><strong>${esc(session.error.name)}</strong> — ${esc(friendlyJsError(session.error))}<br /><span class="tiny muted">Technical: <code>${esc(technicalJsError(session.error))}</code></span></p>`);
      }
      if (session.consoleEntries.length) {
        parts.push(`<ol class="console" id="atlasJsConsole">${session.consoleEntries.map((entry) => `<li>console.log(${esc(entry.args.map(formatConsoleArg).join(", "))})</li>`).join("")}</ol>`);
      } else {
        parts.push('<p class="tiny muted" id="atlasJsConsoleEmpty">No console output for this displayed result.</p>');
      }
    } else if (!state.running) {
      parts.push('<p class="tiny" id="atlasJsResultSummary" data-result-status="none">No result is displayed for the current editor code. Click <strong>Run</strong> to execute it in a fresh isolated QuickJS context.</p>');
    }
    return parts.join("");
  }

  function executedStateHtml() {
    if (state.session) {
      return `<p class="tiny" id="atlasJsExecutedState"><strong>Executed code:</strong> snapshot of ${state.session.code.length} characters from run <code>${esc(state.session.runId)}</code> — it matches the current editor text.</p><details class="tiny" id="atlasJsExecutedCode"><summary>Show the code snapshot that produced the displayed result</summary><pre>${esc(state.session.code)}</pre></details>`;
    }
    if (state.running) {
      return `<p class="tiny" id="atlasJsExecutedState"><strong>Executed code:</strong> a snapshot of the editor is running now (${esc(state.active?.kind === "click" ? "click event on the active run" : "run")}).${state.active?.editorChanged ? " The editor changed after this command started; the arriving result will be discarded." : ""}</p>`;
    }
    if (state.discardNotice) {
      return '<p class="tiny" id="atlasJsExecutedState"><strong>Executed code:</strong> none displayed — the last result was discarded because the editor changed.</p>';
    }
    return '<p class="tiny" id="atlasJsExecutedState"><strong>Executed code:</strong> none for the current editor text. The code in the editor is kept in tab memory only and has not been executed.</p>';
  }

  function evaluationHtml() {
    const displayedSeed = state.evaluation?.seed ?? state.active?.seed ?? ATLAS_JS_EVALUATION_DEFAULT_SEED;
    const contractLine = `<p class="tiny muted" id="atlasJsEvaluationVersion">Evaluation contract <code>${esc(ATLAS_JS_EVALUATION_CONTRACT)}</code> · pilot referential <code>${esc(ATLAS_JS_EVALUATION_REFERENTIAL)}</code> · generated scenarios seed <code>${esc(String(displayedSeed))}</code> (reproducible) · experimental pilots outside the durable curriculum · no skill credit, no passport entry, no saved code.</p>`;
    let body;
    const evaluationRunning = state.running && state.runningKind === "evaluation";
    if (evaluationRunning) {
      const active = state.active;
      body = `<p class="tiny" id="atlasJsEvaluationRunning" role="status">Running pilot tests in fresh isolated contexts (scenario ${esc(Number(active?.scenarioIndex ?? 0))}/${esc(Number(active?.scenarioTotal ?? 0))})…${active?.editorChanged ? " The editor changed while tests are running; arriving results will be discarded." : ""}</p>`;
    } else if (state.evaluation) {
      const evaluation = state.evaluation;
      const rows = evaluation.results
        .map((result) => {
          const label = result.status === "passed" ? "Passed" : result.status === "failed" ? "Failed" : "Not evaluated";
          return (
            `<li data-test-id="${esc(result.scenarioId)}" data-test-status="${esc(result.status)}" data-scenario-kind="${result.generated ? "generated" : "fixed"}">` +
            `<strong>${esc(result.label)}</strong> — <span class="tag" data-test-label>${esc(label)}</span><br>` +
            `<span class="tiny">Expected: <code>${esc(result.expectedDisplay)}</code> · Obtained: <code>${esc(result.observedDisplay)}</code></span><br>` +
            `<span class="tiny">${esc(result.explanation)}</span>` +
            (result.technical ? `<br><span class="tiny muted">Technical: <code>${esc(result.technical)}</code></span>` : "") +
            `</li>`
          );
        })
        .join("");
      body =
        `<p class="tiny" id="atlasJsEvaluationOverall" data-evaluation-status="${esc(evaluation.status)}" data-evaluation-seed="${esc(String(evaluation.seed))}"><strong>${esc(evaluation.statusLabel)}</strong> — ${esc(Number(evaluation.passedCount))}/${esc(Number(evaluation.total))} tests matched; pilot <code>${esc(evaluation.pilotTitle)}</code>; seed <code>${esc(String(evaluation.seed))}</code> (${esc(Number(evaluation.fixedScenarioCount))} fixed + ${esc(Number(evaluation.generatedScenarioCount))} generated).</p>` +
        `<p class="tiny" id="atlasJsEvaluationExplanation">${esc(evaluation.explanation)}</p>` +
        `<ol class="console" id="atlasJsEvaluationTests">${rows}</ol>`;
    } else if (state.evaluationNotice) {
      body = `<p class="notice" id="atlasJsEvaluationNotice" role="status">${esc(state.evaluationNotice)}</p>`;
    } else {
      body = '<p class="tiny" id="atlasJsEvaluationEmpty">No pilot tests displayed for the current editor code. Select an experimental pilot exercise and click <strong>Run tests</strong> (distinct from Run).</p>';
    }
    return `<div class="panel" id="atlasJsEvaluationPanel"><div class="sectionhead"><h2>Evaluation tests</h2><span class="tag">Pilot only · no credit</span></div>${contractLine}${body}</div>`;
  }

  function checkStatusLabel(status) {
    if (status === "passed") return "Passed";
    if (status === "failed") return "Failed";
    return "Not evaluated";
  }
  function skillStatusLabel(status) {
    if (status === "demonstrated") return "Demonstrated";
    if (status === "not-demonstrated") return "Not yet demonstrated";
    return "Not evaluated";
  }

  function curriculumActivityHtml() {
    const item = selectedActivity();
    const skills = activitySkills(item);
    const shown = shownHintsFor(item.id);
    const solutionOpen = isSolutionOpenFor(item.id);
    const solutionConsulted = solutionConsultedFor(item.id);
    const consultations = solutionConsultationsFor(item.id);
    const solutionEvents = consultations;
    const hints = item.hints ?? [];
    const objectives = (item.objectives ?? []).map((entry) => `<li>${esc(entry)}</li>`).join("");
    const prerequisites = (item.prerequisites ?? []).map((entry) => `<li>${esc(entry)}</li>`).join("");
    const tasks = (item.tasks ?? []).map((entry) => `<li>${esc(entry)}</li>`).join("");
    const tests = (item.tests ?? [])
      .map((test) => `<li data-check-id="${esc(test.id)}"><strong>${esc(test.label)}</strong> — ${esc(test.description)} <span class="tiny muted">(<code>${esc(test.id)}</code>)</span></li>`)
      .join("");
    const hintItems = hints
      .slice(0, shown)
      .map((hint, index) => `<p class="tiny" id="atlasJsActivityHint${index + 1}"><strong>Hint ${index + 1}</strong> — ${esc(hint)}</p>`)
      .join("");
    const guided = item.guidedExample;
    const meta = `${item.kind === "project" ? "Mini-project" : `Activity ${item.number} of ${ATLAS_JS_MODULE2_MODULE.activityIds.length}`} · Version ${item.version} · Referential <code>${esc(item.evaluationRef)}</code> · ${skills.length > 1 ? "Skills" : "Skill"} ${skills.map((skill) => `<code>${esc(skill)}</code>`).join(", ")}`;
    const entries = (item.entryFunctions ?? []).join(", ");
    const guidedHtml = guided
      ? `<h3>Guided example: ${esc(guided.title ?? "worked example")}</h3>` +
        `<div class="tablewrap"><pre class="tiny" id="atlasJsGuidedExampleCode">${esc(guided.code ?? "")}</pre></div>` +
        (guided.expectedOutput ? `<p class="tiny muted">Expected console output: <code>${esc(guided.expectedOutput)}</code></p>` : "") +
        `<p class="tiny muted" id="atlasJsGuidedExampleNote">${esc(guided.note ?? "")}</p>`
      : "";
    return (
      `<p class="tiny muted" id="atlasJsActivityMeta">${meta} · Entry function${(item.entryFunctions ?? []).length > 1 ? "s" : ""}: <code>${esc(entries)}</code></p>` +
      `<h3 id="atlasJsActivityTitle">${esc(item.title)}</h3>` +
      `<p class="tiny muted">${esc(item.summary)}</p>` +
      `<h4 class="tiny">Objectives</h4><ul class="tiny" id="atlasJsActivityObjectives">${objectives}</ul>` +
      `<h4 class="tiny">Prerequisites</h4><ul class="tiny" id="atlasJsActivityPrerequisites">${prerequisites}</ul>` +
      `<div class="panel" id="atlasJsActivityConcept"><h4 class="tiny">Concept</h4><p class="tiny" id="atlasJsActivityExplanation">${esc(item.explanation)}</p>${guidedHtml}</div>` +
      `<p class="tiny" id="atlasJsActivityBrief">${esc(item.brief)}</p>` +
      `<h4 class="tiny">Your tasks</h4><ol class="tiny" id="atlasJsActivityTasks">${tasks}</ol>` +
      `<h4 class="tiny">Pedagogical checks (evaluated by the trusted host corrector)</h4><ul class="tiny" id="atlasJsActivityTests">${tests}</ul>` +
      `<p class="tiny muted" id="atlasJsActivityScenarioInfo">Each Run tests uses ${esc(Number(item.scenarioCounts.fixed))} fixed + ${esc(Number(item.scenarioCounts.generated))} generated scenarios (seed <code>${esc(String(ATLAS_JS_CURRICULUM_DEFAULT_SEED))}</code> by default, reproducible).</p>` +
      `<h4 class="tiny">Hints (help)</h4><div id="atlasJsActivityHints" tabindex="-1">${hintItems || '<p class="tiny muted">No hint opened yet for this activity. Opening a hint before a successful Run tests marks the attempt as solved with guidance, not as independent success.</p>'}<p class="tiny muted">Hints used for this activity: <span id="atlasJsHintCount" data-hints-used="${esc(Number(shown))}">${esc(Number(shown))}</span>. Hints are saved separately from reference-solution consultations in the ATLAS database on this device; they are never reset silently.</p></div>` +
      `<div class="tiny" id="atlasJsSolution" data-solution-open="${solutionOpen ? "true" : "false"}" data-solution-consulted="${solutionConsulted ? "true" : "false"}" data-solution-consultations="${esc(Number(consultations))}" data-assistance-events="${esc(Number(solutionEvents))}">` +
      `<h4 class="tiny">Reference solution (assistance)</h4>` +
      `<p class="tiny muted" id="atlasJsSolutionAssistanceStatus">Consulting the reference solution counts as assistance for this activity and is distinct from hints. Solution consultations saved for this activity: <span id="atlasJsSolutionConsultations" data-solution-consultations="${esc(Number(consultations))}">${esc(Number(consultations))}</span>. Saved on this device only; never reset silently.</p>` +
      `<div class="actions"><button id="atlasJsToggleSolution" class="btn" type="button" data-action="atlas-js-toggle-solution" aria-expanded="${solutionOpen ? "true" : "false"}" aria-controls="atlasJsSolutionContent"${state.running ? " disabled" : ""}>${solutionOpen ? "Hide reference solution" : "Show reference solution"}</button></div>` +
      (solutionOpen || solutionConsulted
        ? '<p class="notice tiny" id="atlasJsSolutionNotice" role="status">Reference solution consulted — this activity can no longer be reported as independent success in this tab. The next Run tests records it as solved with guidance; a previously displayed attempt is not rewritten retroactively.</p>'
        : "") +
      `<div id="atlasJsSolutionContent"${solutionOpen ? "" : " hidden"}><div class="tablewrap"><pre class="tiny" id="atlasJsSolutionCode">${esc(item.solutionCode)}</pre></div><p class="tiny muted" id="atlasJsSolutionExplanation">${esc(item.solutionExplanation)}</p></div>` +
      `</div>`
    );
  }

  function curriculumEvaluationHtml() {
    const item = selectedActivity();
    const displayedSeed = state.curriculumEvaluation?.seed ?? state.active?.seed ?? ATLAS_JS_CURRICULUM_DEFAULT_SEED;
    const versionLine = `<p class="tiny muted" id="atlasJsCurriculumEvaluationVersion">Curriculum contract <code>${esc(ATLAS_JS_CURRICULUM_CONTRACT)}</code> — Module 2 edition <code>${esc(ATLAS_JS_MODULE2_VERSION)}</code> — activity referential <code>${esc(item.evaluationRef)}</code> — generated scenarios seed <code>${esc(String(displayedSeed))}</code> (reproducible) — Run = free execution only; Run tests = evaluated Module 2 attempt. Confirmed saved @3 attempts may credit local JavaScript skills in the passport; free Run and diagnostic pilots never credit.</p>`;
    let body;
    const evaluationRunning = state.running && state.runningKind === "curriculum";
    if (evaluationRunning) {
      const active = state.active;
      body = `<p class="tiny" id="atlasJsCurriculumEvaluationRunning" role="status">Running Module 2 activity tests in fresh isolated contexts (scenario ${esc(Number(active?.scenarioIndex ?? 0))}/${esc(Number(active?.scenarioTotal ?? 0))})…${active?.editorChanged ? " The editor changed while tests are running; arriving results will be discarded." : ""}</p>`;
    } else if (state.curriculumEvaluation) {
      const evaluation = state.curriculumEvaluation;
      const scenarioRows = evaluation.results
        .map((result) => {
          const label = checkStatusLabel(result.status);
          return (
            `<li data-test-id="${esc(result.scenarioId)}" data-test-status="${esc(result.status)}" data-scenario-kind="${result.generated ? "generated" : "fixed"}" data-check-id="${esc(result.checkId)}">` +
            `<strong>${esc(result.label)}</strong> — <span class="tag" data-test-label>${esc(label)}</span> <span class="tiny muted">(<code>${esc(result.checkId)}</code>)</span><br>` +
            `<span class="tiny">Expected: <code>${esc(result.expectedDisplay)}</code> · Obtained: <code>${esc(result.observedDisplay)}</code></span><br>` +
            `<span class="tiny">${esc(result.explanation)}</span>` +
            (result.technical ? `<br><span class="tiny muted">Technical: <code>${esc(result.technical)}</code></span>` : "") +
            `</li>`
          );
        })
        .join("");
      const checkRows = evaluation.checks
        .map((check) => `<li data-check-id="${esc(check.id)}" data-check-status="${esc(check.status)}"><strong>${esc(check.label)}</strong> — ${esc(checkStatusLabel(check.status))}${check.kind === "gate" ? " (integrity gate)" : ""} <span class="tiny muted"><code>${esc(check.id)}</code></span></li>`)
        .join("");
      const skillRows = evaluation.skills
        .map((skill) => `<li data-skill-id="${esc(skill.id)}" data-skill-status="${esc(skill.status)}"><code>${esc(skill.id)}</code> — <strong>${esc(skillStatusLabel(skill.status))}</strong> (${esc(Number(skill.passedChecks))}/${esc(Number(skill.requiredChecks.length))} mapped checks) · ${esc(skill.label)}</li>`)
        .join("");
      body =
        `<p class="tiny" id="atlasJsCurriculumEvaluationOverall" data-curriculum-status="${esc(evaluation.status)}" data-curriculum-outcome="${esc(evaluation.outcome)}" data-curriculum-activity="${esc(evaluation.itemId)}" data-curriculum-seed="${esc(String(evaluation.seed))}" data-hints-used="${esc(Number(evaluation.hintsUsed))}" data-solution-consulted="${evaluation.solutionConsulted === true ? "true" : "false"}" data-solution-consultations="${esc(Number(evaluation.solutionConsultations ?? 0))}"><strong>${esc(evaluation.outcomeLabel)}</strong> — ${esc(Number(evaluation.passedCount))}/${esc(Number(evaluation.total))} scenario tests passed; status <code>${esc(evaluation.status)}</code>; outcome <code>${esc(evaluation.outcome)}</code>; hints used ${esc(Number(evaluation.hintsUsed))}; solution consultations ${esc(Number(evaluation.solutionConsultations ?? 0))}; item <code>${esc(evaluation.itemTitle)}</code>; seed <code>${esc(String(evaluation.seed))}</code> (${esc(Number(evaluation.fixedScenarioCount))} fixed + ${esc(Number(evaluation.generatedScenarioCount))} generated).</p>` +
        `<p class="tiny" id="atlasJsCurriculumEvaluationExplanation">${esc(evaluation.explanation)}</p>` +
        (state.curriculumSaveNotice ? `<p class="notice tiny" id="atlasJsCurriculumSaveNotice" role="status">${esc(state.curriculumSaveNotice)}</p>` : "") +
        `<p class="tiny muted" id="atlasJsCurriculumOutcomeLegend">${esc(ATLAS_JS_CURRICULUM_FREE_EXECUTION_LABEL)}: free Run is never an evaluation outcome. Run tests outcomes: ${esc(ATLAS_JS_CURRICULUM_OUTCOME_LABELS.failed)} — ${esc(ATLAS_JS_CURRICULUM_OUTCOME_LABELS.partial)} — ${esc(ATLAS_JS_CURRICULUM_OUTCOME_LABELS["with-help"])} — ${esc(ATLAS_JS_CURRICULUM_OUTCOME_LABELS.independent)} — ${esc(ATLAS_JS_CURRICULUM_OUTCOME_LABELS["not-evaluated"])}. Hints and reference-solution consultation are distinct assistance events; consulting the solution prevents any later independent success for this activity in this tab. Confirmed saved @3 attempts can credit local JavaScript skills in the passport; experimental @1/@2 history stays uncredited and retention is not assessed.</p>` +
        `<h3 class="tiny">Checks (${esc(Number(evaluation.checks.length))})</h3><ul class="tiny" id="atlasJsCurriculumChecks">${checkRows}</ul>` +
        `<h3 class="tiny">Skills (${esc(Number(evaluation.skills.length))})</h3><ul class="tiny" id="atlasJsCurriculumSkills">${skillRows}</ul>` +
        `<h3 class="tiny">Scenario tests (${esc(Number(evaluation.total))})</h3><ol class="console" id="atlasJsCurriculumTests">${scenarioRows}</ol>`;
    } else if (state.curriculumEvaluationNotice) {
      body = `<p class="notice" id="atlasJsCurriculumEvaluationNotice" role="status">${esc(state.curriculumEvaluationNotice)}</p>`;
    } else {
      body = '<p class="tiny" id="atlasJsCurriculumEvaluationEmpty">No Module 2 activity result displayed for the current editor code. Select an activity or the mini-project, load its starter or write a solution, then click <strong>Run tests</strong>. Run is free execution and is never an evaluation outcome.</p>';
    }
    return `<div class="panel" id="atlasJsCurriculumEvaluationPanel"><div class="sectionhead"><h2>Module 2 evaluation</h2><span class="tag">Local practice evidence — local credit only when confirmed saved</span></div>${versionLine}${body}</div>`;
  }

  function savedStateText() {
    const item = selectedActivity();
    const confirmed = confirmedJsData();
    const revisions = confirmed?.revisions?.[item.id] ?? [];
    const drafts = confirmed?.drafts ?? {};
    const saved = Boolean(drafts[item.id]);
    return `Saved code: ${saved ? "autosaved on this device in the ATLAS IndexedDB document" : "none yet for this activity"} (${revisions.length} saved code revision${revisions.length === 1 ? "" : "s"} for this item). Saved JavaScript drafts, revisions, evaluated attempts and assistance are included in native ATLAS backup v2 and global version 2 backups; confirmed saved @3 attempts can credit local JavaScript skills in the passport (practice evidence, not a certification), while experimental @1/@2 history is never credited. The demo HTML/CSS document is built in and read-only.`;
  }
  function persistencePanelHtml() {
    const item = selectedActivity();
    const confirmed = confirmedJsData();
    const revisions = confirmed?.revisions?.[item.id] ?? [];
    const attempts = confirmed?.attempts ?? [];
    const assistanceById = new Map((confirmed?.assistanceEvents ?? []).map((event) => [event.id, event]));
    const attemptRevisionIds = new Set(attempts.filter((attempt) => attempt.activityId === item.id).map((attempt) => attempt.codeRevisionId));
    const evidenceRevisionCount = revisions.filter((revision) => attemptRevisionIds.has(revision.id)).length;
    const draftRevisionCount = revisions.length - evidenceRevisionCount;
    const hints = shownHintsFor(item.id);
    const solutions = solutionConsultationsFor(item.id);
    const revisionRows = revisions.slice().reverse().map((revision) => {
      const snippet = String(revision.code).replace(/\s+/g, " ").trim().slice(0, 80);
      return `<li data-js-revision-id="${esc(revision.id)}" data-js-revision-kind="${esc(revision.kind)}"><code>${esc(revision.kind)}</code> · ${esc(String(revision.at).slice(0, 19).replace("T", " "))} · ${esc(Number(revision.code.length))} chars · <span class="tiny muted">${esc(snippet)}</span> <button class="btn" type="button" data-action="atlas-js-restore-revision:${esc(revision.id)}">Restore</button></li>`;
    }).join("");
    const visibleAttempts = attempts.slice(-50).reverse();
    const attemptRows = visibleAttempts.map((attempt) => {
      const title = getAtlasJsCurriculumItem(attempt.activityId)?.title ?? attempt.activityId;
      const statusText = attempt.status === "passed" ? "Passed" : attempt.status === "failed" ? "Failed" : "Not evaluated";
      const outcomeText = attempt.status === "passed"
        ? (attempt.outcome === "with-help" ? "Solved with guidance" : "Solved on your own")
        : attempt.outcome === "partial" ? "Partial completion" : attempt.outcome === "failed" ? "Not yet complete" : "Not evaluated";
      const gatesText = `sync-subset ${attempt.gates["sync-subset"]}, observations-valid ${attempt.gates["observations-valid"]}`;
      const resultRows = attempt.results.map((result) => `<div class="tiny" data-js-result-scenario="${esc(result.scenarioId)}" data-js-result-status="${esc(result.status)}">${esc(result.scenarioId)} — ${esc(result.status)}${result.reasonCode ? ` (${esc(result.reasonCode)})` : ""} <span class="tiny muted">${esc(result.checkId)}</span></div>`).join("");
      const referencedEvents = (attempt.assistanceEventIds ?? []).map((eventId) => assistanceById.get(eventId)).filter(Boolean);
      const hintEventCount = referencedEvents.filter((event) => event.kind === ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint).length;
      const solutionEventCount = referencedEvents.filter((event) => event.kind === ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution).length;
      const hintAssistanceText = `${Number(attempt.hintsUsed)} hint${Number(attempt.hintsUsed) === 1 ? "" : "s"}${hintEventCount > attempt.hintsUsed ? ` (${hintEventCount} historical hint events)` : ""}`;
      const solutionAssistanceText = `${Number(attempt.solutionConsultations)} solution consultation${Number(attempt.solutionConsultations) === 1 ? "" : "s"}${solutionEventCount > attempt.solutionConsultations ? ` (${solutionEventCount} historical solution events)` : ""}`;
      const referential = getAtlasJsCurriculumReferential(attempt.activityId, attempt.version);
      return `<li data-js-attempt-id="${esc(attempt.id)}" data-js-attempt-status="${esc(attempt.status)}" data-js-attempt-outcome="${esc(attempt.outcome)}" data-js-attempt-ref="${esc(attempt.evaluationRef)}" data-js-attempt-seed="${esc(String(attempt.seed))}" data-js-attempt-assistance="${esc(attempt.assistance)}" data-js-attempt-hint-events="${esc(Number(hintEventCount))}" data-js-attempt-solution-events="${esc(Number(solutionEventCount))}" data-js-attempt-credit="${esc(referential?.durableCredit === true ? "durable-local-when-confirmed" : "experimental-not-credited")}"><strong>${esc(String(attempt.at).slice(0, 19).replace("T", " "))}</strong> — ${esc(title)} — <strong>${esc(statusText)} / ${esc(outcomeText)}</strong> — referential <code>${esc(attempt.evaluationRef)}</code> (${referential?.durableCredit === true ? "durable-credit @3; local practice evidence when confirmed" : "experimental — never credited"}) — version <code>${esc(String(attempt.version))}</code> — seed <code>${esc(String(attempt.seed))}</code> — ${esc(Number(attempt.passedCount))}/${esc(Number(attempt.total))} tests passed (${esc(Number(attempt.failedCount))} failed, ${esc(Number(attempt.notEvaluatedCount))} not evaluated) — gates: ${esc(gatesText)} — assistance: ${esc(hintAssistanceText)}, ${esc(solutionAssistanceText)} — code revision <code>${esc(attempt.codeRevisionId)}</code>${attempt.reasonCode ? ` — reason <code>${esc(attempt.reasonCode)}</code>` : ""}<details class="tiny"><summary>Individual results (${esc(Number(attempt.results.length))})</summary>${resultRows}</details></li>`;
    }).join("");
    return `<div class="panel" id="atlasJsPersistencePanel"><div class="sectionhead"><h2>Saved Module 2 work</h2><span class="tag">This device only — local practice evidence, not a certification</span></div>` +
      `<p class="tiny muted" id="atlasJsPersistenceSummary">Local storage: ATLAS IndexedDB <code>skilltrail-atlas</code>, same transaction and lock as HTML/CSS. Saved code revisions: ${esc(Number(draftRevisionCount))}/${esc(Number(ATLAS_LIMITS.jsRevisionsPerWork))} draft revisions, ${esc(Number(evidenceRevisionCount))} evaluated-attempt evidence revision${evidenceRevisionCount === 1 ? "" : "s"} retained (${esc(Number(revisions.length))} total) for this item; saved attempts: ${esc(Number(attempts.length))}. Confirmed saved @3 attempts can credit local JavaScript skills in the passport as persisted practice evidence (never a professional certification); experimental @1/@2 attempts remain history only and are never credited.</p>` +
      `<p class="tiny" id="atlasJsAssistanceSummary" data-hints-used="${esc(Number(hints))}" data-solution-consultations="${esc(Number(solutions))}">Saved assistance for this activity: <strong>${esc(Number(hints))} hint${hints === 1 ? "" : "s"}</strong> consulted and <strong>${esc(Number(solutions))} solution consultation${solutions === 1 ? "" : "s"}</strong>. Hints and solution consultations are stored separately and are never reset by reload, Reset, starter loading or activity changes.</p>` +
      `<h3 class="tiny">Code revisions for this item</h3><ul class="tiny" id="atlasJsRevisionHistory">${revisionRows || '<li class="tiny muted" id="atlasJsRevisionHistoryEmpty">No saved code revision yet for this item.</li>'}</ul>` +
      `<h3 class="tiny">Saved evaluated attempts (${esc(Number(attempts.length))})</h3>${attemptRows ? `<ol class="tiny" id="atlasJsAttemptHistory">${attemptRows}</ol>${attempts.length > 50 ? `<p class="tiny muted">Showing the 50 most recent saved attempts of ${esc(Number(attempts.length))}.</p>` : ""}` : '<p class="tiny muted" id="atlasJsAttemptHistoryEmpty">No saved Run tests attempt yet. Free Run never creates an attempt.</p>'}` +
      `</div>`;
  }
  function refreshStorageViews() {
    if (typeof document === "undefined") return;
    const stateEl = document.getElementById("atlasJsSavedState");
    if (stateEl) stateEl.innerHTML = `<strong>${esc("Saved code:")}</strong>${esc(savedStateText().slice("Saved code:".length))}`;
    const holder = document.getElementById("atlasJsPersistenceViews");
    if (holder) holder.innerHTML = persistencePanelHtml();
  }

  function dynamicHtml() {
    const preview = currentPreview();
    const ready = configReady();
    const canClick = ready && !state.running && Boolean(state.session?.sessionActive);
    return (
      curriculumEvaluationHtml() +
      evaluationHtml() +
      `<div class="panel" id="atlasJsResultPanel"><div class="sectionhead"><h2>Execution result</h2><span class="tag">Diagnostic only</span></div>` +
      `<p class="tiny muted" id="atlasJsSavedState"><strong>Saved code:</strong>${esc(savedStateText().slice("Saved code:".length))}</p>` +
      executedStateHtml() +
      `<div id="atlasJsResultBody" role="status" aria-live="polite">${resultBodyHtml()}</div>` +
      `<div class="actions">${btn("Open the ATLAS module", "atlas-home")}</div>` +
      `</div>` +
      `<div class="panel" id="atlasJsPreviewPanel"><div class="sectionhead"><h2 id="atlasJsPreviewTitle" tabindex="-1">Sandboxed HTML/CSS preview</h2><span class="tag">sandbox="" · no scripts</span></div>` +
      `<p class="tiny muted" id="atlasJsPreviewStatus">${esc(previewStatusText())}</p>` +
      `<div class="atlas-preview-shell"><iframe id="atlasJsPreview" class="atlas-preview" title="ATLAS experimental JavaScript preview — no scripts" sandbox="" referrerpolicy="no-referrer" srcdoc="${esc(preview.srcdoc)}"></iframe></div>` +
      `<p class="tiny muted">The preview renders only sanitized HTML/CSS snapshots in an empty sandbox with CSP <code>script-src 'none'</code>. Clicking inside the preview does nothing; use the trusted click trigger in the editor panel. Supported click target: <code>#add-item</code>${canClick ? "" : " (available after a successful Run)"}.</p></div>`
    );
  }

  function controlsDisabled() {
    const item = selectedActivity();
    const shown = shownHintsFor(item.id);
    return {
      run: !configReady() || state.running,
      runTests: !configReady() || state.running,
      runCurriculumTests: !configReady() || state.running,
      loadStarter: !configReady() || state.running,
      loadActivityStarter: !configReady() || state.running,
      showHint: !configReady() || state.running || shown >= (item.hints?.length ?? 0),
      pilot: !configReady() || state.running,
      activity: !configReady() || state.running,
      stop: !configReady() || !state.running,
      click: !configReady() || state.running || !state.session?.sessionActive,
      reset: !configReady(),
      demo: !configReady() || state.running,
    };
  }

  function updateControlsDom() {
    if (typeof document === "undefined") return;
    const disabled = controlsDisabled();
    const map = {
      atlasJsRun: disabled.run,
      atlasJsRunTests: disabled.runTests,
      atlasJsCurriculumRunTests: disabled.runCurriculumTests,
      atlasJsLoadStarter: disabled.loadStarter,
      atlasJsLoadActivityStarter: disabled.loadActivityStarter,
      atlasJsShowHint: disabled.showHint,
      atlasJsActivity: disabled.activity,
      atlasJsPilot: disabled.pilot,
      atlasJsStop: disabled.stop,
      atlasJsClickButton: disabled.click,
      atlasJsReset: disabled.reset,
      atlasJsRestoreDemo: disabled.demo,
    };
    for (const [id, value] of Object.entries(map)) {
      const el = document.getElementById(id);
      if (el) el.disabled = Boolean(value);
    }
  }

  function refreshDynamicDom() {
    if (typeof document === "undefined") return;
    const holder = document.getElementById("atlasJsDynamic");
    if (holder) holder.innerHTML = dynamicHtml();
    updateControlsDom();
  }

  function homeEntryHtml() {
    if (!requested) return "";
    const config = state.config;
    if (config.status === "loading") {
      return '<div class="section panel" id="atlasJsEntryPanel"><h2>Experimental JavaScript workspace</h2><p class="tiny muted" id="atlasJsConfigLoading" role="status">Checking the local experimental JavaScript Runner configuration… HTML/CSS ATLAS activities remain available.</p></div>';
    }
    if (config.status === "ready") {
      return (
        '<div class="section panel" id="atlasJsEntryPanel"><div class="sectionhead"><h2>Experimental JavaScript workspace (local only)</h2><span class="tag">Opt-in · local</span></div>' +
        '<p class="tiny muted">QuickJS-WASM isolated Runner on a separate local origin. Contract <code>atlas-js-execution-contract@1</code>: synchronous JavaScript + virtual DOM + controlled click. Module 2 — JavaScript Fundamentals offers six progressive activities and an order-engine mini-project under <code>atlas-js-curriculum@1</code>, alongside three separate diagnostic pilots. Promise/async/await are experimental and outside evaluated competencies. Module 2 drafts, code revisions, evaluated attempts and assistance are saved on this device in the ATLAS IndexedDB database and included in native ATLAS v2 and global version 2 backups. Confirmed saved @3 Module 2 attempts are local practice evidence in the Skill passport (never a professional certification); free Run, diagnostic pilots and experimental @1/@2 history never credit.</p>' +
        `<div class="actions">${btn("Open experimental JavaScript workspace", "atlas-js-open", true)}</div>` +
        `<p class="tiny muted" id="atlasJsServedSha">Runner origin: <code>${esc(config.origin)}</code>${config.servedSha ? ` · served commit <code>${esc(config.servedSha)}</code>` : ""}</p></div>`
      );
    }
    return (
      '<div class="section panel" id="atlasJsEntryPanel"><h2>Experimental JavaScript workspace unavailable</h2>' +
      `<p class="notice" id="atlasJsUnavailable" role="status">${esc(config.reason || "No valid JavaScript Runner configuration is available.")} The experimental JavaScript workspace is disabled cleanly; HTML/CSS ATLAS activities remain available.</p></div>`
    );
  }

  function render() {
    if (!configReady()) {
      return (
        heading("ATLAS · EXPERIMENTAL JAVASCRIPT", "Experimental JavaScript workspace", "Local opt-in only; execution diagnostics are not pedagogical proofs.") +
        `<div class="actions back">${btn("← ATLAS module", "atlas-home")}</div>` +
        `<div class="section panel" id="atlasJsPanel">${state.config.status === "loading" ? '<p class="tiny muted" id="atlasJsUnavailable" role="status">Checking the local experimental JavaScript Runner configuration… HTML/CSS ATLAS activities remain available.</p>' : `<p class="notice" id="atlasJsUnavailable" role="status">${esc(state.config.reason || "The experimental JavaScript workspace is disabled in this mode.")} HTML/CSS ATLAS activities remain available.</p>`}</div>`
      );
    }
    hydrateWorkspaceFromPersistence();
    const disabled = controlsDisabled();
    const code = state.code;
    const selectedPilot = getAtlasJsPilot(state.pilotId) ?? pilotDisplayList()[0];
    const pilotOptions = pilotDisplayList()
      .map((pilot) => `<option value="${esc(pilot.id)}"${pilot.id === selectedPilot.id ? " selected" : ""}>${esc(pilot.title)}</option>`)
      .join("");
    const selectedActivityItem = selectedActivity();
    const activityOptions = curriculumDisplayList()
      .map((entry) => `<option value="${esc(entry.id)}"${entry.id === selectedActivityItem.id ? " selected" : ""}>${esc(entry.kind === "project" ? "Mini-project — " : `Activity ${entry.number} — `)}${esc(entry.title)}</option>`)
      .join("");
    const activityShown = shownHintsFor(selectedActivityItem.id);
    const activityHintsTotal = selectedActivityItem.hints?.length ?? 0;
    const showHintLabel = activityShown >= activityHintsTotal ? "All hints shown" : `Show hint ${activityShown + 1} of ${activityHintsTotal}`;
    return (
      `<div class="js-workspace" id="atlasJsWorkspace">
      <header class="ws-head">
       <button class="btn small" type="button" data-action="atlas-home">← ATLAS module</button>
       <div class="pos"><span class="eyebrow">ATLAS · EXPERIMENTAL JAVASCRIPT</span></div>
       <h1>JavaScript laboratory — Module 2 Fundamentals and diagnostic pilots</h1>
       <span class="spacer"></span><span class="chip exp">Experimental</span>
      </header>
      <div class="exp-banner" role="status"><strong>Experimental — local opt-in only.</strong> QuickJS-WASM runs in an isolated local Runner. Run is free execution and never evidence; Run tests evaluates the selected item with the trusted host corrector. Module 2 activities and diagnostic pilots stay separate. Only confirmed saved @3 Module 2 attempts can credit local JavaScript skills in the Skill passport (local practice evidence, never a certification); experimental @1/@2 history, free Run and pilots never credit.</div>` +
      (persistence ? persistence.statusHtml() + persistence.storageNoticeHtml() : "") +
      `<div class="notice" id="atlasJsContractNotice" role="status"><strong>Execution contract 01 (<code>atlas-js-execution-contract@1</code>).</strong> Evaluated scope: synchronous JavaScript features, virtual DOM <code>querySelector/textContent/classList</code>, typed <code>console.log</code> and one controlled <code>click</code> on <code>#add-item</code>. Promise / async / await are experimental and outside the first-module evaluated competencies; a technical <code>ok</code> is not a pedagogical proof. Free Run and diagnostic pilots never credit; confirmed saved @3 Module 2 attempts feed local JavaScript evidence in the Skill passport only, never a professional certification. Runner origin: <code>${esc(state.runnerOrigin ?? "")}</code>${state.servedSha ? ` — served commit <code>${esc(state.servedSha)}</code>` : ""} — protocol <code>${esc(ATLAS_JS_PROTOCOL)}</code> — engine <code>${esc(ATLAS_JS_ENGINE)}</code>.</div>` +
      `<div class="atlas-work">` +
      `<div class="atlas-main">` +
      `<div class="panel" id="atlasJsModule2Panel"><div class="sectionhead"><h2>Module 2 — JavaScript Fundamentals</h2><span class="tag">6 activities + mini-project · local only</span></div>` +
      `<p class="tiny muted" id="atlasJsCurriculumNotice">Curriculum contract <code>${esc(ATLAS_JS_CURRICULUM_CONTRACT)}</code> — Module 2 edition <code>${esc(ATLAS_JS_MODULE2_VERSION)}</code> (policy <code>atlas-js-module2-durable@3</code>). Six progressive activities and a mini-project in the fictional Harbor &amp; Pine e-commerce universe, written as pure synchronous functions: they do not use the DOM, events, network or storage; the sandboxed preview belongs to the separate diagnostic pilots. <strong>Run</strong> is free execution and never records a result; <strong>Run tests</strong> evaluates the selected activity with fixed and generated scenarios in fresh isolated contexts. Drafts, code revisions, evaluated attempts and assistance are saved per activity in the ATLAS IndexedDB document on this device and included in native ATLAS v2 and global version 2 backups. Confirmed saved @3 attempts can credit local JavaScript skills in the Skill passport as persisted practice evidence (never a certification); experimental @1/@2 history and diagnostic pilots never credit. Long-term retention is not assessed.</p>` +
      `<label class="tiny" for="atlasJsActivity">Module 2 activity or mini-project (saved on this device; local durable credit only after confirmed save)</label>` +
      `<select id="atlasJsActivity" class="field"${disabled.activity ? " disabled" : ""}>${activityOptions}</select>` +
      `<div class="actions"><button id="atlasJsLoadActivityStarter" class="btn" type="button" data-action="atlas-js-load-activity-starter"${disabled.loadActivityStarter ? " disabled" : ""}>Load activity starter</button><button id="atlasJsShowHint" class="btn" type="button" data-action="atlas-js-show-hint"${disabled.showHint ? " disabled" : ""}>${esc(showHintLabel)}</button><button id="atlasJsCurriculumRunTests" class="btn primary" type="button" data-action="atlas-js-curriculum-run-tests"${disabled.runCurriculumTests ? " disabled" : ""}>Run tests</button></div>` +
      `<div id="atlasJsActivityDetails">${curriculumActivityHtml()}</div>` +
      `</div>` +
      (persistence ? `<div id="atlasJsPersistenceViews">${persistencePanelHtml()}</div>` : "") +
      `<div class="panel" id="atlasJsPilotPanel"><div class="sectionhead"><h2>Experimental pilot exercise</h2><span class="tag">Outside curriculum · no credit</span></div>` +
      `<label class="tiny" for="atlasJsPilot">Pilot exercise (in memory only — not saved, no skill credit)</label>` +
      `<select id="atlasJsPilot" class="field"${disabled.pilot ? " disabled" : ""}>${pilotOptions}</select>` +
      `<div class="actions"><button id="atlasJsLoadStarter" class="btn" type="button" data-action="atlas-js-load-starter"${disabled.loadStarter ? " disabled" : ""}>Load pilot starter</button></div>` +
      `<p class="tiny muted" id="atlasJsPilotPrompt">${esc(selectedPilot.prompt)}</p>` +
      `<p class="tiny muted">Evaluation contract <code>${esc(ATLAS_JS_EVALUATION_CONTRACT)}</code> · pilot referential <code>${esc(ATLAS_JS_EVALUATION_REFERENTIAL)}</code>. Entry: <code>${esc(selectedPilot.entry ? selectedPilot.entry : "none (script with click listener)")}</code>. Expected values and grading stay in the trusted host corrector; Run tests is distinct from Run and always produces a pilot-only result, never a durable skill, passport entry or saved code.</p></div>` +
      `<div class="panel" id="atlasJsEditorPanel"><div class="sectionhead"><h2>JavaScript editor</h2><span class="tag">Saved on this device — local practice evidence, not a certification</span></div>` +
      `<label class="tiny" for="atlasJsCode">JavaScript (synchronous subset; Module 2 code is autosaved on this device; pilot code stays in memory only)</label>` +
      `<textarea id="atlasJsCode" class="field atlas-code" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" maxlength="${JS_MAX_CODE_CHARS}" aria-describedby="atlasJsEditorHelp">${esc(code)}</textarea>` +
      `<p class="tiny muted" id="atlasJsEditorHelp">Edit with the keyboard; Ctrl+Enter (or Cmd+Enter) runs the current code. Module 2 code is autosaved as JavaScript text in the local ATLAS database; it is untrusted text and is never executed when read, restored or imported. Changing it clears any displayed result, and a result arriving after a change is discarded. The demo document is a fixed Harbor &amp; Pine mini-cart built from the ATLAS HTML subset and is not saved.</p>` +
      `<div class="actions">` +
      `<button id="atlasJsRun" class="btn" type="button" data-action="atlas-js-run"${disabled.run ? " disabled" : ""}>Run</button>` +
      `<button id="atlasJsRunTests" class="btn" type="button" data-action="atlas-js-run-tests"${disabled.runTests ? " disabled" : ""}>Run tests</button>` +
      `<button id="atlasJsStop" class="btn" type="button" data-action="atlas-js-stop"${disabled.stop ? " disabled" : ""}>Stop</button>` +
      `<button id="atlasJsClickButton" class="btn" type="button" data-action="atlas-js-click"${disabled.click ? " disabled" : ""}>Trigger click on #add-item (virtual DOM)</button>` +
      `<button id="atlasJsReset" class="btn" type="button" data-action="atlas-js-reset"${disabled.reset ? " disabled" : ""}>Reset execution session</button>` +
      `<button id="atlasJsRestoreDemo" class="btn" type="button" data-action="atlas-js-restore-demo"${disabled.demo ? " disabled" : ""}>Restore demo script</button>` +
      `</div></div>` +
      `<div class="panel" id="atlasJsSupportedPanel"><h2>Supported features and explicit limits</h2>` +
      `<p class="tiny"><strong>Supported synchronous JavaScript:</strong> variables, operators, conditions, loops, functions/closures, arrays/objects, strings/numbers/booleans/null/undefined, JSON/Math and standard built-ins, synchronous <code>try/catch/finally/throw</code>.</p>` +
      `<p class="tiny"><strong>Virtual DOM:</strong> <code>document.querySelector()</code> supports only <code>#id</code>, <code>.class</code>, <code>tag</code>, <code>tag#id</code>, <code>tag.class</code>; tag names are case-insensitive while ids and classes are case-sensitive like HTML querySelector. <code>textContent</code> (≤ 2,000 characters per write); <code>classList.add/remove/toggle/contains</code> (≤ ${ATLAS_JS_DOCUMENT_LIMITS.maxClassesPerElement} classes per element, tokens ≤ 64 characters); <code>addEventListener('click', handler)</code>; typed <code>console.log</code> (≤ 100 entries, ≤ 16 args, ≤ 500 characters per arg). One controlled click target: <code>#add-item</code>. Replacing <code>textContent</code> detaches element descendants: they leave document queries, the preview and controlled click targets. Preexisting references to a detached element remain usable detached objects, but <code>appendChild</code>/<code>remove</code> are unavailable (no reattachment).</p>` +
      `<p class="tiny"><strong>Document/snapshot limits:</strong> ≤ ${ATLAS_JS_DOCUMENT_LIMITS.maxNodes} nodes, ≤ ${ATLAS_JS_DOCUMENT_LIMITS.maxElements} elements, depth ≤ ${ATLAS_JS_DOCUMENT_LIMITS.maxDepth}, ≤ ${ATLAS_JS_DOCUMENT_LIMITS.maxTextChars} text characters, snapshot ≤ 12,000 characters. Duplicate and missing HTML ids are preserved; internal engine references are never exposed; <code>#id</code> and controlled click targets resolve the first attached element with that exact HTML id in document order.</p>` +
      `<p class="tiny"><strong>Not available:</strong> browser DOM, <code>innerHTML</code>/CSSOM, <code>querySelectorAll</code>, bubbling, network, storage, <code>setTimeout</code>/timers, forms, layout. <strong>Promise/async/await are experimental and outside the evaluated contract;</strong> an unhandled rejection is a non-success diagnostic, and a code path whose promise tracking is incomplete (for example an abandoned async function promise) is indeterminate — an <code>ok</code> is never proof of absence of rejection. No parser or modified QuickJS is introduced and the Promise facade is not extended.</p>` +
      `<p class="tiny"><strong>Diagnostics:</strong> syntax/runtime errors are explained for learners and paired with a bounded technical name/message/line/column. Resource limits: 1,000 ms, 8 MiB QuickJS memory, 128 KiB stack, 250 microtasks, 300 DOM operations, 1,000 host calls, 12,000-character code, 1,600 ms Worker watchdog. Statuses are execution facts, never pedagogical proof or skill credit.</p></div>` +
      `<p class="tiny muted" id="atlasJsDemoInfo">Built-in demo document (fixed, read-only, ATLAS allowlist): a fictional Harbor &amp; Pine mini-cart with <code>#add-item</code>, <code>#qty</code>, <code>#cart-status</code>, <code>#cart-total</code>, <code>#cart-note</code> and <code>#cart</code>. The default script adds one chair per click, increments quantity, recalculates the total and toggles CSS classes.</p>` +
      `</div>` +
      `<div class="atlas-side" id="atlasJsDynamic">${dynamicHtml()}</div>` +
      `</div>` +
      `</div>`
    );
  }

  function cancelCurrentForReset() {
    opCounter += 1;
    state.running = false;
    state.active = null;
  }

  function applyRunResponse(op, captured, response) {
    if (state.active?.op !== op) return; // reset/other operation superseded this response
    state.running = false;
    state.active = null;
    if (response.type === "result") {
      const result = response.result;
      const stale = state.inputRevision !== captured.revision || state.code !== captured.code;
      if (stale) {
        state.session = null;
        state.staleCleared = false;
        state.discardNotice = "The editor changed while this run was in progress. The arriving result was discarded and is not displayed as the result of the current code. Run the current code again.";
        state.error = "";
        state.notice = "";
      } else {
        state.session = {
          runId: result.id,
          code: captured.code,
          revision: captured.revision,
          status: result.status,
          error: result.error,
          snapshotHtml: result.snapshotHtml,
          consoleEntries: result.console.map((entry) => ({ args: entry.args.map((arg) => ({ ...arg })) })),
          timings: result.timings,
          lastAction: "run",
          lastTargetId: "add-item",
          sessionActive: result.status === "ok",
        };
        state.discardNotice = "";
        state.error = "";
        state.notice = "";
        state.staleCleared = false;
      }
    } else if (response.type === "reset") {
      return;
    } else if (response.type === "rejected") {
      state.session = null;
      state.discardNotice = "";
      state.error = `Command rejected (${response.reason ?? "rejected"}). The result is not a success.`;
      state.notice = "";
    } else {
      state.session = null;
      state.discardNotice = "";
      state.error = response.message || "The experimental JavaScript Runner did not complete; no result is shown.";
      state.notice = "";
    }
    rerender();
  }

  async function runCurrent() {
    if (!configReady() || state.running) return;
    const code = state.code;
    if (typeof code !== "string" || code.length > JS_MAX_CODE_CHARS) {
      state.session = null;
      state.error = `The JavaScript source must be a string of at most ${JS_MAX_CODE_CHARS.toLocaleString("en-GB")} characters. No code was executed.`;
      rerender();
      return;
    }
    const docResult = buildAtlasJsDocument(ATLAS_JS_DEMO_HTML);
    if (!docResult.ok) {
      state.session = null;
      state.error = docResult.error || "The built-in demo HTML document is outside the experimental subset. No code was executed.";
      rerender();
      return;
    }
    const op = ++opCounter;
    const captured = { op, code, revision: state.inputRevision };
    state.running = true;
    state.runningKind = "run";
    state.active = { ...captured, kind: "run", phase: "starting", editorChanged: false };
    state.session = null; // never display a previous result while the current code runs
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    clearCurriculumDisplay();
    state.discardNotice = "";
    state.error = "";
    state.notice = "";
    state.staleCleared = false;
    rerender();
    try {
      const info = await client.start();
      if (state.active?.op !== op) return;
      if (!info) {
        state.running = false;
        state.active = null;
        state.error = "The experimental JavaScript Runner is not configured in this mode. No code was executed; HTML/CSS ATLAS activities remain available.";
        rerender();
        return;
      }
      // client.run registers the pending command synchronously; phase "command"
      // tells the UI/tests that Stop can now interrupt an actually sent command.
      const runPromise = client.run({ code, document: docResult.document });
      if (state.active?.op !== op) return;
      state.active.phase = "command";
      rerender();
      const response = await runPromise;
      applyRunResponse(op, captured, response);
    } catch (error) {
      if (state.active?.op !== op) return;
      state.running = false;
      state.active = null;
      state.session = null;
      state.error = "The experimental JavaScript Runner could not be started: " + String(error?.message ?? error).slice(0, 240) + " No code was executed; check the local integration server.";
      rerender();
    }
  }

  async function runEvaluationTests() {
    if (!configReady() || state.running) return;
    if (persistence && state.editorScope === "module2") void persistence.flushPendingDraft("autosave");
    state.editorScope = "pilot";
    const code = state.code;
    if (typeof code !== "string" || code.length > JS_MAX_CODE_CHARS) {
      state.evaluation = null;
      state.evalPreview = null;
      state.evaluationNotice = "";
      clearCurriculumDisplay();
      state.error = `The JavaScript source must be a string of at most ${JS_MAX_CODE_CHARS.toLocaleString("en-GB")} characters. No test was executed.`;
      rerender();
      return;
    }
    let plan;
    try {
      plan = getAtlasJsEvaluationPlan(state.pilotId);
    } catch (error) {
      state.evaluation = null;
      state.evalPreview = null;
      state.evaluationNotice = "";
      clearCurriculumDisplay();
      state.error = String(error?.message ?? error).slice(0, 240);
      rerender();
      return;
    }
    const op = ++opCounter;
    const captured = { op, code, revision: state.inputRevision, pilotId: state.pilotId };
    state.running = true;
    state.runningKind = "evaluation";
    state.active = { ...captured, kind: "evaluation", phase: "starting", seed: plan.seed, scenarioIndex: 0, scenarioTotal: plan.scenarios.length, editorChanged: false };
    state.session = null;
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    clearCurriculumDisplay();
    state.discardNotice = "";
    state.error = "";
    state.notice = "";
    state.staleCleared = false;
    rerender();
    const results = [];
    const discardStale = () => {
      if (state.active?.op !== op) return;
      state.running = false;
      state.active = null;
      state.session = null;
      state.evaluation = null;
      state.evalPreview = null;
      state.evaluationNotice = "Editor changed while pilot tests were running. The arriving results were discarded and are not displayed for the current code. Click Run tests to evaluate the current code.";
      state.discardNotice = "";
      state.error = "";
      state.notice = "";
      state.staleCleared = true;
      try {
        client.reset();
      } catch {}
      client = createAtlasJsClient();
      rerender();
    };
    try {
      const info = await client.start();
      if (state.active?.op !== op) return;
      if (!info) {
        state.running = false;
        state.active = null;
        state.error = "The experimental JavaScript Runner is not configured in this mode. No code was executed; HTML/CSS ATLAS activities remain available.";
        rerender();
        return;
      }
      for (let index = 0; index < plan.scenarios.length; index++) {
        if (state.active?.op !== op) return;
        if (state.inputRevision !== captured.revision || state.code !== captured.code || state.pilotId !== captured.pilotId) {
          discardStale();
          return;
        }
        const scenario = plan.scenarios[index];
        state.active.scenarioIndex = index + 1;
        state.active.phase = "starting";
        state.active.editorChanged = false;
        rerender();
        const payload = { code: captured.code, entry: scenario.entry, args: scenario.args, clicks: scenario.clicks, observeIds: scenario.observeIds };
        if (scenario.document !== undefined) payload.document = scenario.document;
        const evalPromise = client.evaluate(payload);
        if (state.active?.op !== op) return;
        state.active.phase = "command";
        rerender();
        const response = await evalPromise;
        if (state.active?.op !== op) return;
        if (state.inputRevision !== captured.revision || state.code !== captured.code || state.pilotId !== captured.pilotId) {
          discardStale();
          return;
        }
        const graded = evaluateAtlasJsScenario(plan.pilot, scenario, response);
        results.push(graded);
        if (
          response.type === "result" &&
          response.result &&
          response.result.kind === "evaluation" &&
          response.result.status === "ok" &&
          typeof response.result.snapshotHtml === "string" &&
          scenario.observeIds.length > 0
        ) {
          state.evalPreview = {
            snapshotHtml: response.result.snapshotHtml,
            scenarioId: scenario.id,
            pilotId: plan.pilot.id,
            pilotTitle: plan.pilot.title,
            revision: captured.revision,
          };
        }
        if (graded.status === "not-evaluated") {
          for (let rest = index + 1; rest < plan.scenarios.length; rest++) {
            results.push(createSkippedScenarioResult(plan.pilot, plan.scenarios[rest], graded));
          }
          break;
        }
      }
      if (state.active?.op !== op) return;
      if (state.inputRevision !== captured.revision || state.code !== captured.code || state.pilotId !== captured.pilotId) {
        discardStale();
        return;
      }
      state.evaluation = summarizeAtlasJsEvaluation(plan.pilot, results, {
        codeRevision: captured.revision,
        scenariosRun: results.length,
        expectedScenarios: plan.scenarios,
        seed: plan.seed,
        fixedScenarioCount: plan.fixedScenarioCount,
        generatedScenarioCount: plan.generatedScenarioCount,
      });
      state.evaluationNotice = "";
      state.running = false;
      state.active = null;
      rerender();
    } catch (error) {
      if (state.active?.op !== op) return;
      state.running = false;
      state.active = null;
      state.session = null;
      state.evaluation = null;
      state.evalPreview = null;
      state.error = "The experimental JavaScript Runner could not be started: " + String(error?.message ?? error).slice(0, 240) + " No code was executed; check the local integration server.";
      rerender();
    }
  }

  async function runCurriculumTests() {
    if (!configReady() || state.running) return;
    state.editorScope = "module2";
    const code = state.code;
    const item = selectedActivity();
    if (typeof code !== "string" || code.length > JS_MAX_CODE_CHARS) {
      clearCurriculumDisplay();
      clearPilotDisplay();
      state.error = `The JavaScript source must be a string of at most ${JS_MAX_CODE_CHARS.toLocaleString("en-GB")} characters. No test was executed.`;
      rerender();
      return;
    }
    let plan;
    try {
      plan = getAtlasJsCurriculumPlan(item.id);
    } catch (error) {
      clearCurriculumDisplay();
      state.error = String(error?.message ?? error).slice(0, 240);
      rerender();
      return;
    }
    const hintsUsed = shownHintsFor(item.id);
    const solutionConsultations = solutionConsultationsFor(item.id);
    const solutionConsulted = solutionConsultations > 0;
    const assistanceEventIds = assistanceEventIdsFor(item.id);
    const op = ++opCounter;
    const captured = { op, code, revision: state.inputRevision, activityId: item.id, hintsUsed, solutionConsulted, solutionConsultations, assistanceEventIds };
    state.running = true;
    state.runningKind = "curriculum";
    state.active = { ...captured, kind: "curriculum", phase: "starting", seed: plan.seed, scenarioIndex: 0, scenarioTotal: plan.scenarios.length, editorChanged: false };
    state.session = null;
    clearPilotDisplay();
    clearCurriculumDisplay();
    state.discardNotice = "";
    state.error = "";
    state.notice = "";
    state.staleCleared = false;
    rerender();
    const results = [];
    const discardStale = () => {
      if (state.active?.op !== op) return;
      state.running = false;
      state.active = null;
      state.session = null;
      clearCurriculumDisplay();
      state.curriculumEvaluationNotice = "Editor changed while Module 2 activity tests were running. The arriving results were discarded and are not displayed for the current code. Click Run tests to evaluate the current code.";
      state.discardNotice = "";
      state.error = "";
      state.notice = "";
      state.staleCleared = true;
      try {
        client.reset();
      } catch {}
      client = createAtlasJsClient();
      rerender();
    };
    try {
      const info = await client.start();
      if (state.active?.op !== op) return;
      if (!info) {
        state.running = false;
        state.active = null;
        state.error = "The experimental JavaScript Runner is not configured in this mode. No code was executed; HTML/CSS ATLAS activities remain available.";
        rerender();
        return;
      }
      for (let index = 0; index < plan.scenarios.length; index++) {
        if (state.active?.op !== op) return;
        if (state.inputRevision !== captured.revision || state.code !== captured.code || state.activityId !== captured.activityId) {
          discardStale();
          return;
        }
        const scenario = plan.scenarios[index];
        state.active.scenarioIndex = index + 1;
        state.active.phase = "starting";
        state.active.editorChanged = false;
        rerender();
        const payload = { code: captured.code, entry: scenario.entry, args: scenario.args, clicks: scenario.clicks, observeIds: scenario.observeIds };
        const evalPromise = client.evaluate(payload);
        if (state.active?.op !== op) return;
        state.active.phase = "command";
        rerender();
        const response = await evalPromise;
        if (state.active?.op !== op) return;
        if (state.inputRevision !== captured.revision || state.code !== captured.code || state.activityId !== captured.activityId) {
          discardStale();
          return;
        }
        const graded = evaluateAtlasJsCurriculumScenario(plan.item, scenario, response);
        results.push(graded);
        if (graded.status === "not-evaluated") {
          for (let rest = index + 1; rest < plan.scenarios.length; rest++) {
            results.push(createAtlasJsCurriculumSkippedResult(plan.item, plan.scenarios[rest], graded));
          }
          break;
        }
      }
      if (state.active?.op !== op) return;
      if (state.inputRevision !== captured.revision || state.code !== captured.code || state.activityId !== captured.activityId) {
        discardStale();
        return;
      }
      const summary = summarizeAtlasJsCurriculumEvaluation(plan.item, results, {
        codeRevision: captured.revision,
        scenariosRun: results.length,
        expectedScenarios: plan.scenarios,
        seed: plan.seed,
        fixedScenarioCount: plan.fixedScenarioCount,
        generatedScenarioCount: plan.generatedScenarioCount,
        hintsUsed: captured.hintsUsed,
        solutionConsulted: captured.solutionConsulted,
        solutionConsultations: captured.solutionConsultations,
      });
      let saveNotice = "";
      if (persistence) {
        let saved;
        try {
          saved = await persistence.persistEvaluation({ item: plan.item, code: captured.code, summary, assistanceEventIds: captured.assistanceEventIds });
        } catch (e) {
          saved = { ok: false, error: e };
        }
        if (state.active?.op !== op) return;
        if (state.inputRevision !== captured.revision || state.code !== captured.code || state.activityId !== captured.activityId) {
          state.running = false;
          state.active = null;
          rerender();
          return;
        }
        if (saved?.ok) {
          if (saved.droppedAttempts) {
            saveNotice = "Saved on this device in the local ATLAS history, but an internal retention warning reported that an evaluated attempt was retired. Export a backup immediately and report this warning.";
          } else if (saved.droppedRevisions) {
            saveNotice = "Saved on this device in the local ATLAS history (local practice evidence; confirmed @3 attempts can feed the local Skill passport; never a professional certification). The oldest draft revision exceeded the 40-draft retention cap and was retired; evaluated-attempt evidence revisions are retained. Export a backup to keep long draft histories.";
          } else {
            saveNotice = "Saved on this device in the local ATLAS history (local practice evidence; confirmed @3 attempts can feed the local Skill passport; never a professional certification).";
          }
        } else {
          saveNotice = "Not saved: " + String(saved?.error?.message ?? saved?.error ?? "storage error") + " The result above is a live diagnostic only, does not appear in saved history, and credits no JavaScript skill in the passport.";
        }
      }
      state.curriculumEvaluation = summary;
      state.curriculumSaveNotice = saveNotice;
      state.curriculumEvaluationNotice = "";
      state.running = false;
      state.active = null;
      rerender();
    } catch (error) {
      if (state.active?.op !== op) return;
      state.running = false;
      state.active = null;
      state.session = null;
      clearCurriculumDisplay();
      state.error = "The experimental JavaScript Runner could not be started: " + String(error?.message ?? error).slice(0, 240) + " No code was executed; check the local integration server.";
      rerender();
    }
  }

  function applyEventResponse(op, captured, response) {
    if (state.active?.op !== op) return;
    state.running = false;
    state.active = null;
    if (response.type === "result") {
      const result = response.result;
      const previous = captured.previousSession;
      const stale =
        state.inputRevision !== captured.revision ||
        state.code !== captured.code ||
        !state.session ||
        state.session.runId !== captured.runId ||
        state.session.revision !== captured.revision;
      if (stale) {
        state.session = null;
        state.discardNotice = "The editor changed while the click event was running. The arriving result was discarded and is not displayed as the result of the current code. Run the current code again.";
        state.error = "";
        state.notice = "";
      } else {
        state.session = {
          runId: previous.runId,
          code: previous.code,
          revision: previous.revision,
          status: result.status,
          error: result.error,
          snapshotHtml: result.snapshotHtml,
          consoleEntries: [...previous.consoleEntries, ...result.console.map((entry) => ({ args: entry.args.map((arg) => ({ ...arg })) }))],
          timings: result.timings,
          lastAction: "click",
          lastTargetId: captured.targetId,
          sessionActive: result.status === "ok",
        };
        state.discardNotice = "";
        state.error = "";
        state.notice = "";
      }
    } else if (response.type === "reset") {
      return;
    } else if (response.type === "rejected") {
      state.session = null;
      state.discardNotice = "";
      state.error = `Click command rejected (${response.reason ?? "rejected"}). The result is not a success.`;
      state.notice = "";
    } else {
      state.session = null;
      state.discardNotice = "";
      state.error = response.message || "The click event did not complete; no result is shown.";
      state.notice = "";
    }
    rerender();
  }

  async function triggerClick() {
    if (!configReady() || state.running || !state.session?.sessionActive) return;
    const session = state.session;
    const captured = {
      op: ++opCounter,
      runId: session.runId,
      code: state.code,
      revision: state.inputRevision,
      targetId: "add-item",
      previousSession: {
        runId: session.runId,
        code: session.code,
        revision: session.revision,
        consoleEntries: session.consoleEntries.map((entry) => ({ args: entry.args.map((arg) => ({ ...arg })) })),
      },
    };
    state.running = true;
    state.runningKind = "event";
    state.active = { ...captured, kind: "click", phase: "starting", editorChanged: false };
    state.discardNotice = "";
    state.error = "";
    state.notice = "";
    rerender();
    try {
      const eventPromise = client.event({ runId: session.runId, eventType: "click", targetId: "add-item" });
      if (state.active?.op !== captured.op) return;
      state.active.phase = "command";
      rerender();
      const response = await eventPromise;
      applyEventResponse(captured.op, captured, response);
    } catch (error) {
      if (state.active?.op !== captured.op) return;
      state.running = false;
      state.active = null;
      state.session = null;
      state.error = "The click event could not be completed: " + String(error?.message ?? error).slice(0, 240) + " No result is shown.";
      rerender();
    }
  }

  function stopCurrent() {
    if (!state.running) return;
    const sent = client.stop();
    if (!sent) {
      // The Runner handshake/startup was still in progress and no learner
      // command had been sent yet: cancel the pending operation and reset the
      // client so no late result can be shown.
      opCounter += 1;
      state.running = false;
      state.active = null;
      state.session = null;
      clearCurriculumDisplay();
      state.discardNotice = "";
      state.error = "";
      state.staleCleared = false;
      state.notice = "Run cancelled before the command was sent. The isolated Runner was reset; no result is displayed.";
      try { client.reset(); } catch {}
      client = createAtlasJsClient();
      rerender();
      return;
    }
    state.notice = "Stop requested. Waiting for the isolated Runner to stop and discard the session…";
    rerender();
  }

  function resetSession() {
    cancelCurrentForReset();
    state.session = null;
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    clearCurriculumDisplay();
    state.discardNotice = "";
    state.error = "";
    state.notice = "Execution session reset. The isolated Runner page and Worker were torn down; the next Run starts a fresh Worker and virtual DOM. Displayed execution, pilot evaluation and Module 2 activity results were cleared. Saved JavaScript drafts, code revisions, evaluated attempts and assistance remain saved on this device; hints and solution consultations remain counted and are never reset silently.";
    state.staleCleared = false;
    try {
      client.reset();
    } catch {}
    // A fresh client is created on the next Run via lazy recreation below.
    client = createAtlasJsClient();
    rerender();
  }

  function leave() {
    // Called when the ATLAS UI navigates away from the experimental workspace.
    // Pending Module 2 edits are flushed through the same ATLAS transaction;
    // pending Runner work is cancelled explicitly so no hidden iframe, port or
    // timer survives outside the workspace.
    if (persistence && state.editorScope === "module2") void persistence.flushPendingDraft("autosave");
    if (!state.running) return;
    opCounter += 1;
    state.running = false;
    state.active = null;
    state.session = null;
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    clearCurriculumDisplay();
    state.discardNotice = "";
    state.error = "";
    state.staleCleared = false;
    state.notice = "Workspace closed while the Runner was starting or running. The pending operation was cancelled and the isolated Runner session was reset; no result is displayed. Saved Module 2 work remains saved on this device.";
    try {
      client.reset();
    } catch {}
    client = createAtlasJsClient();
  }

  function restoreDemoScript() {
    if (state.running) return;
    if (persistence && state.editorScope === "module2") void persistence.flushPendingDraft("autosave");
    state.editorScope = "pilot";
    state.code = ATLAS_JS_DEMO_SCRIPT;
    state.inputRevision += 1;
    state.session = null;
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    clearCurriculumDisplay();
    state.discardNotice = "";
    state.error = "";
    state.staleCleared = false;
    state.notice = "Demo script restored in the editor (pilot/demo context, not saved into a Module 2 draft). No code was executed; click Run or Run tests to execute the restored code.";
    rerender();
  }

  function loadPilotStarter() {
    if (state.running) return;
    const pilot = getAtlasJsPilot(state.pilotId);
    if (!pilot) return;
    if (persistence && state.editorScope === "module2") void persistence.flushPendingDraft("autosave");
    state.editorScope = "pilot";
    state.code = pilot.starterCode;
    state.inputRevision += 1;
    state.session = null;
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    clearCurriculumDisplay();
    state.discardNotice = "";
    state.error = "";
    state.staleCleared = false;
    state.notice = `Starter code for ${pilot.title} loaded in the editor (pilot exercise, in memory only and outside Module 2 persistence). No code was executed; click Run or Run tests.`;
    rerender();
  }

  function loadActivityStarter() {
    if (state.running) return;
    const item = selectedActivity();
    if (!item) return;
    if (persistence && !persistence.canWriteNow()) {
      state.notice = "";
      state.error = "";
      state.notice = "Load activity starter is unavailable while saving is read-only or in storage error, so your current JavaScript work is not overwritten. Your code is kept in this tab; reload after storage recovers or export your work first.";
      rerender();
      return;
    }
    const previousCode = state.code;
    state.editorScope = "module2";
    state.code = item.starterCode;
    state.inputRevision += 1;
    state.session = null;
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    clearPilotDisplay();
    clearCurriculumDisplay();
    state.discardNotice = "";
    state.error = "";
    state.staleCleared = false;
    state.notice = `Starter code for ${item.title} loaded in the editor. Your previous code was kept as a saved revision before the starter was saved as a new revision; hints and reference-solution consultations already received remain counted; no code was executed. Click Run for free execution or Run tests for Module 2 evaluation.`;
    if (persistence) void persistence.replaceDraft(item.id, previousCode, item.starterCode, "start");
    rerender();
  }

  function change(el) {
    if (!el || state.running) return;
    if (el.id === "atlasJsActivity") {
      const item = getAtlasJsCurriculumItem(String(el.value ?? ""));
      if (!item || item.id === state.activityId) return;
      if (persistence && state.editorScope === "module2") void persistence.flushPendingDraft("autosave");
      state.activityId = item.id;
      state.editorScope = "module2";
      const draft = persistence?.getDraft?.(item.id) ?? null;
      state.code = draft && typeof draft.code === "string" ? draft.code : item.starterCode;
      state.inputRevision += 1;
      state.session = null;
      state.evaluation = null;
      state.evaluationNotice = "";
      state.evalPreview = null;
      clearCurriculumDisplay();
      state.curriculumEvaluationNotice = `Module 2 item selected: ${item.title}. ${draft ? "Saved code draft restored." : "Starter code loaded."} No tests were executed; the displayed Module 2 result was cleared. Hints and reference-solution consultations already recorded remain counted. Click Load activity starter or edit the code, then Run tests. Run remains free execution.`;
      state.discardNotice = "";
      state.error = "";
      state.notice = "";
      if (persistence) void persistence.setPreference(item.id);
      rerender();
      return;
    }
    if (el.id !== "atlasJsPilot") return;
    const pilot = getAtlasJsPilot(String(el.value ?? ""));
    if (!pilot || pilot.id === state.pilotId) return;
    if (persistence && state.editorScope === "module2") void persistence.flushPendingDraft("autosave");
    state.editorScope = "pilot";
    state.pilotId = pilot.id;
    state.evaluation = null;
    state.evalPreview = null;
    state.discardNotice = "";
    state.error = "";
    state.notice = "";
    state.evaluationNotice = `Experimental pilot selected: ${pilot.title}. Pilot code stays in memory only and is not saved into Module 2 drafts. No code was executed; click Run tests to evaluate the current code against this pilot.`;
    rerender();
  }

  function input(el) {
    if (!el || el.id !== "atlasJsCode") return;
    const value = typeof el.value === "string" ? el.value : "";
    if (value === state.code) return;
    state.code = value;
    state.inputRevision += 1;
    if (persistence && state.editorScope === "module2") persistence.scheduleDraft(state.activityId, value);
    const hadSession = Boolean(state.session);
    const hadPilotEvaluation = Boolean(state.evaluation) || Boolean(state.evalPreview) || Boolean(state.evaluationNotice);
    const hadCurriculumEvaluation = Boolean(state.curriculumEvaluation) || Boolean(state.curriculumEvaluationNotice);
    const hadEvaluation = hadPilotEvaluation || hadCurriculumEvaluation;
    state.session = null;
    clearPilotDisplay();
    clearCurriculumDisplay();
    if (hadSession) {
      state.staleCleared = true;
      state.error = "";
      state.notice = "";
      state.discardNotice = "Editor changed. The previously displayed result belonged to an earlier version of the code and has been cleared; it is not the result of the current editor text. Click Run to execute the current code.";
    } else if (hadEvaluation) {
      state.staleCleared = true;
      state.error = "";
      state.notice = "";
      state.discardNotice = hadCurriculumEvaluation && !hadPilotEvaluation
        ? "Editor changed. The previously displayed Module 2 activity results belonged to an earlier version of the code and have been cleared; they are not the result of the current editor text. Click Run tests to evaluate the current code."
        : "Editor changed. The previously displayed pilot evaluation results belonged to an earlier version of the code and have been cleared; they are not the result of the current editor text. Click Run tests to evaluate the current code.";
      if (hadCurriculumEvaluation && !hadPilotEvaluation) {
        state.curriculumEvaluationNotice = "Editor changed. The previously displayed Module 2 activity results belonged to an earlier version of the code and have been cleared; they are not the result of the current editor text. Click Run tests to evaluate the current code.";
      }
    }
    if (state.running && state.active) {
      state.active.editorChanged = true;
    }
    if (hadSession || hadEvaluation || state.running) refreshDynamicDom();
    else updateControlsDom();
  }

  function keydown(event) {
    if (!event || !(event.ctrlKey || event.metaKey) || event.key !== "Enter") return;
    if (event.target?.id === "atlasJsCode") {
      event.preventDefault();
      void runCurrent();
    }
  }

  function restoreRevision(revisionId) {
    if (state.running) return;
    const item = selectedActivity();
    if (persistence && !persistence.canWriteNow()) {
      state.notice = "Restore revision is unavailable while saving is read-only or in storage error, so your current JavaScript work is not overwritten. Your code is kept in this tab.";
      rerender();
      return;
    }
    const confirmed = confirmedJsData();
    const revision = (confirmed?.revisions?.[item.id] ?? []).find((entry) => entry.id === revisionId);
    if (!revision) {
      state.notice = "That saved code revision is no longer available in the current history.";
      rerender();
      return;
    }
    const previousCode = state.code;
    state.editorScope = "module2";
    state.code = revision.code;
    state.inputRevision += 1;
    state.session = null;
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    clearCurriculumDisplay();
    state.discardNotice = "";
    state.error = "";
    state.staleCleared = false;
    state.notice = `Saved revision ${revision.kind} from ${String(revision.at).slice(0, 19).replace("T", " ")} restored in the editor. Your previous code is preserved as a saved revision before this restored code is saved as a new restore revision.`;
    if (persistence && typeof revision.code === "string") void persistence.replaceDraft(item.id, previousCode, revision.code, "restore");
    rerender();
  }

  function click(action) {
    if (!action.startsWith("atlas-js-")) return false;
    if (action.startsWith("atlas-js-open-activity:")) {
      if (!configReady()) return true;
      const item = getAtlasJsCurriculumItem(action.slice("atlas-js-open-activity:".length));
      if (!item) return true;
      if (!persistence?.ready?.()) {
        go("atlas:js", "#atlasJsCode");
        return true;
      }
      if (state.editorScope === "module2") void persistence.flushPendingDraft("autosave");
      state.activityId = item.id;
      state.editorScope = "module2";
      state.hydrated = true;
      const draft = persistence.getDraft?.(item.id) ?? null;
      state.code = draft && typeof draft.code === "string" ? draft.code : item.starterCode;
      state.inputRevision += 1;
      state.session = null;
      state.evaluation = null;
      state.evaluationNotice = "";
      state.evalPreview = null;
      clearCurriculumDisplay();
      state.curriculumEvaluationNotice = `Module 2 item selected: ${item.title}. ${draft ? "Saved code draft restored." : "Starter code loaded."} No tests were executed; the displayed Module 2 result was cleared. Hints and reference-solution consultations already recorded remain counted. Click Load activity starter or edit the code, then Run tests. Run remains free execution.`;
      state.discardNotice = "";
      state.error = "";
      state.notice = "";
      void persistence.setPreference(item.id);
      go("atlas:js", "#atlasJsCode");
      return true;
    }
    if (action === "atlas-js-open") {
      if (!configReady()) return true;
      go("atlas:js", "#atlasJsCode");
      return true;
    }
    if (!configReady()) return true;
    if (action === "atlas-js-run") {
      void runCurrent();
      return true;
    }
    if (action === "atlas-js-run-tests") {
      void runEvaluationTests();
      return true;
    }
    if (action === "atlas-js-curriculum-run-tests") {
      void runCurriculumTests();
      return true;
    }
    if (action === "atlas-js-load-starter") {
      loadPilotStarter();
      return true;
    }
    if (action === "atlas-js-load-activity-starter") {
      loadActivityStarter();
      return true;
    }
    if (action === "atlas-js-show-hint") {
      if (state.running) return true;
      const item = selectedActivity();
      const shown = shownHintsFor(item.id);
      const total = item.hints?.length ?? 0;
      if (shown < total) {
        if (!persistence) state.shownHints = { ...state.shownHints, [item.id]: shown + 1 };
        recordCurriculumAssistance(item, ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, shown + 1);
        rerender();
        focusById("atlasJsShowHint");
      }
      return true;
    }
    if (action === "atlas-js-toggle-solution") {
      if (state.running) return true;
      const item = selectedActivity();
      const nextOpen = !isSolutionOpenFor(item.id);
      state.solutionOpen = { ...state.solutionOpen, [item.id]: nextOpen };
      if (nextOpen) {
        if (!persistence) {
          const nextCount = Math.min(99, solutionConsultationsFor(item.id) + 1);
          state.solutionConsultations = { ...state.solutionConsultations, [item.id]: nextCount };
        }
        recordCurriculumAssistance(item, ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution);
      }
      rerender();
      focusById("atlasJsToggleSolution");
      return true;
    }
    if (action.startsWith("atlas-js-restore-revision:")) {
      restoreRevision(action.slice("atlas-js-restore-revision:".length));
      return true;
    }
    if (action === "atlas-js-stop") {
      stopCurrent();
      return true;
    }
    if (action === "atlas-js-click") {
      void triggerClick();
      return true;
    }
    if (action === "atlas-js-reset") {
      resetSession();
      return true;
    }
    if (action === "atlas-js-restore-demo") {
      restoreDemoScript();
      return true;
    }
    return true;
  }

  return {
    render,
    homeEntryHtml,
    click,
    input,
    change,
    keydown,
    keepDraft,
    refreshStorageViews,
    resetFromPersistence,
    flushPending: () => (persistence ? persistence.flushPendingDraft("autosave") : Promise.resolve(null)),
    whenConfigSettled: () => configSettled,
    availability: () => ({
      requested,
      ready: configReady(),
      status: state.config.status,
      reason: state.config.reason ?? "",
    }),
    reset: resetSession,
    leave,
    _state: state,
    _configReady: configReady,
  };
}
