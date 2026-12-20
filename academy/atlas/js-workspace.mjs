// ATLAS JavaScript workspace — experimental local UI adapter.
// - Uses the existing sandboxed ATLAS preview (render.mjs / html.mjs / css.mjs)
//   and the experimental QuickJS-WASM Runner client (js-client.mjs).
// - No JavaScript code, draft, attempt, help event, passport or backup data is
//   persisted. Results are execution diagnostics only, never pedagogical proof.
// - The displayed result is cleared as soon as the editor code changes and a
//   result arriving after an editor change is discarded, so stale results are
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



export function createAtlasJsWorkspace({ esc, btn, heading, go, rerender, requested = false, isVisible = () => true }) {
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
  };
  let opCounter = 0;
  let client = createAtlasJsClient();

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

  if (requested) {
    loadAtlasJsRunnerConfig()
      .then((config) => {
        state.config = config;
        if (config.status === "ready") {
          state.runnerOrigin = config.origin;
          state.servedSha = config.servedSha ?? null;
        }
        refreshEntryAfterConfig();
      })
      .catch(() => {
        state.config = { status: "unavailable", reason: "JavaScript Runner configuration is unavailable." };
        refreshEntryAfterConfig();
      });
  }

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
        ? (state.runningKind === "evaluation" ? "Starting the isolated QuickJS Runner for pilot tests…" : "Starting the isolated QuickJS Runner…")
        : state.runningKind === "evaluation"
          ? "Running the selected pilot tests in fresh isolated contexts…"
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

  function dynamicHtml() {
    const preview = currentPreview();
    const ready = configReady();
    const canClick = ready && !state.running && Boolean(state.session?.sessionActive);
    return (
      evaluationHtml() +
      `<div class="panel" id="atlasJsResultPanel"><div class="sectionhead"><h2>Execution result</h2><span class="tag">Diagnostic only</span></div>` +
      `<p class="tiny muted" id="atlasJsSavedState"><strong>Saved code:</strong> none — JavaScript code is not saved in browser storage (no IndexedDB, revision history, native or global backup entry, and no passport evidence). The demo HTML/CSS document is built in and read-only.</p>` +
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
    return {
      run: !configReady() || state.running,
      runTests: !configReady() || state.running,
      loadStarter: !configReady() || state.running,
      pilot: !configReady() || state.running,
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
      atlasJsLoadStarter: disabled.loadStarter,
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
        '<p class="tiny muted">QuickJS-WASM isolated Runner on a separate local origin. Contract <code>atlas-js-execution-contract@1</code>: synchronous JavaScript + virtual DOM + controlled click. Promise/async/await are experimental and outside evaluated competencies. Execution diagnostics are never pedagogical proofs, never credit a skill, never enter the passport, and JavaScript code is not saved or backed up.</p>' +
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
    const disabled = controlsDisabled();
    const code = state.code;
    const selectedPilot = getAtlasJsPilot(state.pilotId) ?? pilotDisplayList()[0];
    const pilotOptions = pilotDisplayList()
      .map((pilot) => `<option value="${esc(pilot.id)}"${pilot.id === selectedPilot.id ? " selected" : ""}>${esc(pilot.title)}</option>`)
      .join("");
    return (
      heading("ATLAS · EXPERIMENTAL JAVASCRIPT", "Mini-cart JavaScript workspace", "Experimental local integration of the isolated QuickJS-WASM Runner with an ATLAS-sanitized virtual DOM document, controlled click and sandboxed preview. Diagnostics only — no JavaScript skill credit, passport entry or saved JavaScript code.") +
      `<div class="actions back">${btn("← ATLAS module", "atlas-home")}</div>` +
      `<div class="notice" id="atlasJsContractNotice" role="status"><strong>Execution contract 01 (<code>atlas-js-execution-contract@1</code>).</strong> Evaluated scope: synchronous JavaScript features, virtual DOM <code>querySelector/textContent/classList</code>, typed <code>console.log</code> and one controlled <code>click</code> on <code>#add-item</code>. Promise / async / await are experimental and outside the first-module evaluated competencies; a technical <code>ok</code> is not a pedagogical proof. No JavaScript skill is credited, no passport evidence is written and no save format changes. Runner origin: <code>${esc(state.runnerOrigin ?? "")}</code>${state.servedSha ? ` · served commit <code>${esc(state.servedSha)}</code>` : ""} · protocol <code>${esc(ATLAS_JS_PROTOCOL)}</code> · engine <code>${esc(ATLAS_JS_ENGINE)}</code>.</div>` +
      `<div class="atlas-work">` +
      `<div class="atlas-main">` +
      `<div class="panel" id="atlasJsPilotPanel"><div class="sectionhead"><h2>Experimental pilot exercise</h2><span class="tag">Outside curriculum · no credit</span></div>` +
      `<label class="tiny" for="atlasJsPilot">Pilot exercise (in memory only — not saved, no skill credit)</label>` +
      `<select id="atlasJsPilot" class="field"${disabled.pilot ? " disabled" : ""}>${pilotOptions}</select>` +
      `<div class="actions"><button id="atlasJsLoadStarter" class="btn" type="button" data-action="atlas-js-load-starter"${disabled.loadStarter ? " disabled" : ""}>Load pilot starter</button></div>` +
      `<p class="tiny muted" id="atlasJsPilotPrompt">${esc(selectedPilot.prompt)}</p>` +
      `<p class="tiny muted">Evaluation contract <code>${esc(ATLAS_JS_EVALUATION_CONTRACT)}</code> · pilot referential <code>${esc(ATLAS_JS_EVALUATION_REFERENTIAL)}</code>. Entry: <code>${esc(selectedPilot.entry ? selectedPilot.entry : "none (script with click listener)")}</code>. Expected values and grading stay in the trusted host corrector; Run tests is distinct from Run and always produces a pilot-only result, never a durable skill, passport entry or saved code.</p></div>` +
      `<div class="panel" id="atlasJsEditorPanel"><div class="sectionhead"><h2>JavaScript editor</h2><span class="tag">In-memory only · not saved</span></div>` +
      `<label class="tiny" for="atlasJsCode">JavaScript (synchronous subset; kept in this tab only — not saved)</label>` +
      `<textarea id="atlasJsCode" class="field atlas-code" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" maxlength="${JS_MAX_CODE_CHARS}" aria-describedby="atlasJsEditorHelp">${esc(code)}</textarea>` +
      `<p class="tiny muted" id="atlasJsEditorHelp">Edit with the keyboard; Ctrl+Enter (or Cmd+Enter) runs the current code. The demo document is a fixed Harbor &amp; Pine mini-cart built from the ATLAS HTML subset and is not saved. The editor code is kept in memory only: changing it clears any displayed result, and a result arriving after a change is discarded.</p>` +
      `<div class="actions">` +
      `<button id="atlasJsRun" class="btn primary" type="button" data-action="atlas-js-run"${disabled.run ? " disabled" : ""}>Run</button>` +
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
    const code = state.code;
    if (typeof code !== "string" || code.length > JS_MAX_CODE_CHARS) {
      state.evaluation = null;
      state.evalPreview = null;
      state.evaluationNotice = "";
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
    state.discardNotice = "";
    state.error = "";
    state.notice = "Execution session reset. The isolated Runner page and Worker were torn down; the next Run starts a fresh Worker and virtual DOM. Displayed execution and pilot evaluation results were cleared. The JavaScript code stays in this tab's editor (in memory only, not saved).";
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
    // A pending handshake/command is cancelled explicitly so the hidden Runner
    // iframe, port and timers never survive outside the workspace; the next
    // Run starts from a fresh client.
    if (!state.running) return;
    opCounter += 1;
    state.running = false;
    state.active = null;
    state.session = null;
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    state.discardNotice = "";
    state.error = "";
    state.staleCleared = false;
    state.notice = "Workspace closed while the Runner was starting or running. The pending operation was cancelled and the isolated Runner session was reset; no result is displayed.";
    try {
      client.reset();
    } catch {}
    client = createAtlasJsClient();
  }

  function restoreDemoScript() {
    if (state.running) return;
    state.code = ATLAS_JS_DEMO_SCRIPT;
    state.inputRevision += 1;
    state.session = null;
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    state.discardNotice = "";
    state.error = "";
    state.staleCleared = false;
    state.notice = "Demo script restored in the editor. No code was executed; click Run or Run tests to execute the restored code.";
    rerender();
  }

  function loadPilotStarter() {
    if (state.running) return;
    const pilot = getAtlasJsPilot(state.pilotId);
    if (!pilot) return;
    state.code = pilot.starterCode;
    state.inputRevision += 1;
    state.session = null;
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    state.discardNotice = "";
    state.error = "";
    state.staleCleared = false;
    state.notice = `Starter code for ${pilot.title} loaded in the editor (in memory only, not saved). No code was executed; click Run or Run tests.`;
    rerender();
  }

  function change(el) {
    if (!el || el.id !== "atlasJsPilot" || state.running) return;
    const pilot = getAtlasJsPilot(String(el.value ?? ""));
    if (!pilot || pilot.id === state.pilotId) return;
    state.pilotId = pilot.id;
    state.evaluation = null;
    state.evalPreview = null;
    state.discardNotice = "";
    state.error = "";
    state.notice = "";
    state.evaluationNotice = `Experimental pilot selected: ${pilot.title}. No code was executed; click Run tests to evaluate the current code against this pilot.`;
    rerender();
  }

  function input(el) {
    if (!el || el.id !== "atlasJsCode") return;
    const value = typeof el.value === "string" ? el.value : "";
    if (value === state.code) return;
    state.code = value;
    state.inputRevision += 1;
    const hadSession = Boolean(state.session);
    const hadEvaluation = Boolean(state.evaluation) || Boolean(state.evalPreview) || Boolean(state.evaluationNotice);
    state.session = null;
    state.evaluation = null;
    state.evaluationNotice = "";
    state.evalPreview = null;
    if (hadSession) {
      state.staleCleared = true;
      state.error = "";
      state.notice = "";
      state.discardNotice = "Editor changed. The previously displayed result belonged to an earlier version of the code and has been cleared; it is not the result of the current editor text. Click Run to execute the current code.";
    } else if (hadEvaluation) {
      state.staleCleared = true;
      state.error = "";
      state.notice = "";
      state.discardNotice = "Editor changed. The previously displayed pilot evaluation results belonged to an earlier version of the code and have been cleared; they are not the result of the current editor text. Click Run tests to evaluate the current code.";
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

  function click(action) {
    if (!action.startsWith("atlas-js-")) return false;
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
    if (action === "atlas-js-load-starter") {
      loadPilotStarter();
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
    reset: resetSession,
    leave,
    _state: state,
    _configReady: configReady,
  };
}
