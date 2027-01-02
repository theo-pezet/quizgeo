// Python workspace interface, inside the Academy shell. Pages: "python"
// (modules and exercises) and "python:<exercise id>" (the workspace).
// The runner (Pyodide, on its own origin) is started only when an exercise
// page opens; the Finance Lab never loads it.
//
// Evidence rules (Bedrock): running code is not evidence; a test run is
// evidence of correct behaviour on the tested cases only; hints and the
// solution are recorded and shown; documentation and Stop cost nothing.

import { whenReleased } from "../pointer.mjs";
import { focusHeading, focusModule, moduleRows } from "../module-path.mjs";
import { codeStuckText, missesInARow } from "../next-step.mjs";
import { MODULES, PARTS, EXERCISES, exerciseById, moduleOf, MOBILE_TITLES } from "./content/index.mjs";
import { FIRST_LINES } from "./content/first-lines.mjs";
import { EXPORT_TESTS, EXPORT_README, EXPORT_DATA, PROJECT_GRID } from "./content/module1.mjs";
import { openPythonStore, status, exportBackup, mergeBackup, validate as validateDoc, BACKUP_FORMAT } from "./store.mjs";
import { openIdbStorage, classifyLocalFallback, fallbackNotice, rememberPrimaryConfirmed, storageHealth, createFallbackStorage } from "./idb.mjs";
import { reconcileOnOpen } from "./reconcile.mjs";
import { addLocalCopyAction, continueWithLocalCopyAction, copyStatus as copyStatusOf, keepLocalCopyAsideAction, readLocalCopy } from "./copy-recovery.mjs";
import { rescueHtml } from "../rescue.mjs";
import { headOf, runFiles, checkPath, PROJECT_LIMITS } from "./projects.mjs";
import { unzipProject } from "./unzip.mjs";
import { loadDataFiles } from "./datafiles.mjs";
import { codeText } from "../code-text.mjs";
import { whyWrong } from "./content/why-wrong.mjs";
import { BRIEFS } from "./content/briefs.mjs";
import { PROJECT_AFTER, PROJECT_GOALS, filesToWrite, instructionsHtml, projectState, writtenAnswer } from "./project-brief.mjs";
import { PRACTICE_TEMPLATES } from "./content/harbor-pine.mjs";
import { PROJECT_TEMPLATES } from "./content/projects.mjs";
import { lessonById } from "../content/index.mjs";
import { createClient } from "./client.mjs";
import { failureHtml, returnedNothing } from "./check-help.mjs";
import { explain } from "./errors.mjs";
import { logicSlip } from "./logic-slips.mjs";
import { PYTHON_PLANS, stepAtEnd, stepShown, withStep } from "./plans.mjs";
import { zip } from "./zip.mjs";
import { pythonEvidence, nextActivity, reviewPlan, STATUS_LABELS, PY_POLICY, QUESTION_POLICY, fadedHint, freshCorrection, practisedFirst } from "./evidence.mjs";
import { referenceKey } from "./referentials.mjs";
import { PYTHON_SKILLS, FACETS } from "./skills.mjs";
import { layOutTables } from "./console-tables.mjs";
import { PY_SESSION_DRAFT_KEY, pendingPythonSessionDraft, hasUncoveredPythonSessionDraft } from "./session-draft.mjs";
import { longDate, longTime, withLastPractised } from "../ui-kit.mjs";



const count = (k, word) => `${k} ${word}${k === 1 ? "" : "s"}`;
export function createPythonUI(ctx) {
  const { esc, btn, heading } = ctx;
  let store = null;
  const client = createClient();
  const view = {}; // exercise id -> { hints shown count, solution shown, confirmReset }
  let runnerState = "idle"; // idle | loading | ready | unavailable | lost
  let running = false;
  let lastSeed = null;
  let runsFinished = 0; // exposed as data-runs on #pyStatus (for tests and assistive checks)
  let runPhase = "idle"; // idle | loading | ready | running | checking | stopped | timeout | error | done
  let operationKind = null; // "run" | "check" (tests)
  let operationPending = false;
  let operationCancelled = false;
  let activeOp = 0;
  let opSeq = 0;
  let clientRunActive = false;
  let pyPane = "brief";
  let paneOf = null; // the exercise that pyPane is about
  // Pyodide 314.0.8 contains Python 3.14: say the version of the language.
  const pythonName = (pyodide) => `Python${(/^3(\d\d)\./.exec(pyodide ?? "") ?? []).slice(1).map((n) => ` 3.${n}`).join("")}`;
  let pyRenderKey = null;
  // Storage: IndexedDB (format 2, python/idb.mjs), opened once per page
  // load; localStorage when IndexedDB cannot be opened. Until it is open
  // the Python pages show a short "opening" line.
  let backing = null; // { storage, report, notice }
  let storageNotice = ctx.initialStorageNotice ?? null;
  let preparing = null;
  let copyActionPromise = null;
  function prepare() {
    preparing ??= initStorage();
    return preparing;
  }
  async function initStorage() {
    const writable = ctx.writable();
    try {
      const legacy = ctx.storage();
      const b = await openIdbStorage({ legacy, validate: (t) => validateDoc(JSON.parse(t)), migrate: writable });
      rememberPrimaryConfirmed(legacy);
      backing = b;
      b.onError((e) => {
        store?.fail(e);
        setStatus(e.message);
      });
      const rec = await reconcileOnOpen({ store: st(), backing, report: b.report, legacy, writable });
      if (rec.handled && rec.ok) {
        b.report.fallbackWork = false;
        b.report.legacyChanged = false;
        b.report.unresolvedLegacy = false;
        b.report.legacyReason = null;
        if (rec.notice) storageNotice = rec.notice;
      } else if (rec.unresolved) {
        b.report.unresolvedLegacy = true;
        b.report.legacyReason = rec.notice || b.report.legacyReason || "An older local Python copy is not reconciled.";
        storageNotice = rec.notice || b.report.legacyReason;
      } else if (rec.notice) {
        storageNotice = rec.notice;
      }
    } catch (e) {
      const rawStorage = ctx.storage();
      const info = classifyLocalFallback({ storage: rawStorage, error: e, validate: (t) => validateDoc(JSON.parse(t)) });
      const storage = info.writable ? createFallbackStorage(rawStorage) : rawStorage;
      backing = {
        storage,
        writable: info.writable,
        report: {
          mode: "localstorage",
          reason: String(e?.message ?? e),
          fallbackKind: info.kind,
          fallbackWritable: info.writable,
          fallbackProblem: info.problem,
          fallbackState: info.fallbackState ?? null,
          fallbackDivergence: info.divergence ?? null,
          idbUsed: Boolean(info.idbUsed),
          fallbackErrorName: e?.name ?? null,
        },
      };
      storageNotice =
        e?.name === "LegacyUnreadable"
          ? "Your earlier Python work was not moved to the new storage because it could not be read. It is kept untouched."
          : fallbackNotice(info.kind, info);
    }
    if (writable) await restoreDraft();
    ctx.rerender?.();
    return backing.report;
  }
  // QA-002: code typed in a read-only tab survives "Resume saving here".
  // Kept in sessionStorage (this tab only, gone when it closes), then saved
  // once the reloaded tab may write. Never overwrites: a new revision.
  const DRAFT_KEY = PY_SESSION_DRAFT_KEY;
  function keepDraft() {
    const el = document.getElementById("pyCode");
    if (!el) return;
    const d = el.dataset.project ? { project: el.dataset.project, path: el.dataset.path, text: el.value } : { exercise: el.dataset.exercise, text: el.value };
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch {}
  }
  async function restoreDraft() {
    let d = null;
    try {
      d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null");
    } catch {}
    if (!d || typeof d.text !== "string") return;
    const s = st();
    let ok = false;
    try {
      // "import": its own revision, never merged into the other tab's last autosave.
      if (d.project && typeof d.path === "string") ok = s.saveProjectFile(d.project, d.path, d.text, "import").ok;
      else if (typeof d.exercise === "string") ok = s.code(d.exercise) === d.text || s.save(d.exercise, d.text, "import");
      if (ok && backing.flush) {
        await backing.flush();
        ok = !backing.error?.();
      }
    } catch {
      ok = false;
    }
    if (ok) {
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {}
      storageNotice = "The code you typed while this tab was read-only was saved.";
    } else storageNotice = "The code you typed while this tab was read-only could not be saved yet. It is still kept in this tab: reload once more to try again.";
  }
  // Before the database is open: a read-only look (never cached).
  function storeForBacking() {
    if (store) return store;
    const canWrite = ctx.writable() && backing.writable !== false;
    store = openPythonStore(backing.storage, { writable: canWrite });
    if (backing.writable === false && backing.report?.fallbackProblem && !/could not be read/i.test(store.problem() ?? "")) {
      store.fail(backing.report.fallbackProblem);
    }
    return store;
  }
  const st = () => (backing ? storeForBacking() : openPythonStore(ctx.storage(), { writable: false }));
  const storedSavedState = () => {
    const health = backing ? storageHealth(backing, st()) : null;
    if (health?.completeness === "unresolved") return "storage-error";
    return backing?.report?.mode === "localstorage" ? "storage-error" : "saved";
  };
  const storedSavedText = () => {
    const health = backing ? storageHealth(backing, st()) : null;
    if (health?.completeness === "unresolved") return "Saved here, but an older local copy is not reconciled";
    return backing?.report?.mode === "localstorage" ? "Saved in older storage only (not a complete backup)" : "Saved on this device";
  };
  const currentHealth = () => (backing ? storageHealth(backing, st()) : { mode: null, primaryAvailable: null, completeness: "loading", completeBackupPossible: false, fallback: false });

  client.on((ev) => {
    if (ev.type === "restarted") setStatus("Python restarted (your code is still in the editor).");
    if (ev.type === "lost") runnerState = "lost";
  });

  // ---------- Pages ----------
  // Where to go now: the exercise worked on last and not passed yet, else the
  // first one that is not passed. Then every module, with its progress.
  const isFirstLine = (id) => FIRST_LINES.some((e) => e.id === id);
  const AFTER_FIRST_LINES = MODULES[0].exercises.find((e) => !isFirstLine(e.id)).id;
  function pathStep(s) {
    const open = MODULES.flatMap((m, module) => m.exercises.map((e) => ({ e, module }))).filter(({ e }) => ["new", "tried"].includes(status(s, e.id).level));
    const touched = (id) => [s.revisions(id).filter((r) => r.kind !== "start").at(-1)?.at ?? "", s.attemptsOf(id).at(-1)?.at ?? ""].sort().at(-1);
    const started = open.map((x) => ({ ...x, at: touched(x.e.id) })).filter((x) => x.at).sort((a, b) => (a.at < b.at ? 1 : -1))[0];
    if (started) return started;
    // Someone who has already worked further on is not sent back to the first lines.
    const further = EXERCISES.some((e) => !isFirstLine(e.id) && status(s, e.id).level !== "new");
    return (further ? open.find((x) => !isFirstLine(x.e.id)) : null) ?? open[0] ?? null;
  }
  function pathHtml(s) {
    const next = pathStep(s);
    const links = MODULES.map((m, i) => {
      const passed = m.exercises.filter((e) => !["new", "tried"].includes(status(s, e.id).level)).length;
      return `<li><button type="button" data-action="py-goto-${i}"><span>Module ${i}: ${esc(m.title)}</span><span class="tiny muted">${passed} of ${m.exercises.length} passed</span></button></li>`;
    });
    const starts = PARTS.map((part) => MODULES.findIndex((m) => m.id === part.from));
    const parts = PARTS.map((part, n) => `<h4>${esc(part.title)}</h4><ol class="atlas-path">${links.slice(starts[n], starts[n + 1]).join("")}</ol>`).join("");
    const step = next
      ? `<p><strong>${esc(next.e.title)}</strong><br><span class="tiny muted">Module ${next.module} · ${next.at ? "you have started it" : "new"}</span></p><div class="actions">${btn(next.at ? "Continue" : "Start", "py-next", true)}</div>${next.at || !isFirstLine(next.e.id) ? "" : `<p class="tiny muted">Already write a little code? Start at <button type="button" class="link" data-action="py-skipfirst">${esc(exerciseById[AFTER_FIRST_LINES].title)}</button>.</p>`}`
      : `<p>You have passed every exercise. Reviews, at the end of this page, keep your skills alive.</p>`;
    return `<div class="section panel module-path" id="pyPath"><h2>Your next step</h2>${step}<h3>All modules</h3>${parts}</div>`;
  }
  function overview() {
    const s = st();
    const here = pathStep(s)?.module;
    const rows = (m) =>
      m.exercises
        .map((e) => {
          const stt = status(s, e.id);
          return `<button class="listrow" data-action="py-open-${esc(e.id)}"><span class="grow"><strong>${esc(e.title)}</strong><small>${esc(kindLabel(e.kind))} · ${esc(e.goal)}</small></span><span class="status${stt.level === "new" ? " status-new" : ""}">${esc(stt.label)}</span><span aria-hidden="true">›</span></button>`;
        })
        .join("");
    return (
      heading("PYTHON WORKSPACE", "Write and run real Python", "Python runs in your browser, on this device. It loads only when you open an exercise (a few seconds the first time).") +
      (s.problem() ? `<p class="notice" role="alert">${esc(s.problem())}</p>` : "") +
      (storageNotice ? `<p class="notice" role="status">${esc(storageNotice)}</p>` : "") +
      (backing && /could not be read/i.test(s.problem() ?? "") ? rescueHtml("python") : "") +
      pathHtml(s) +
      MODULES.map((m, i) => `<div class="section"><div class="sectionhead"><h2>Module ${i} · ${esc(m.title)}</h2></div><p class="muted">${esc(m.summary)}</p><p class="tiny muted">${esc(m.recap)}</p>${moduleRows("py", i, m.exercises.length, rows(m), i === here)}${guideLinks(m.id)}<button type="button" class="link to-modules" data-action="py-goto-top">All modules <span aria-hidden="true">↑</span></button></div>`).join("") +
      `<div class="section"><h2>Reviews</h2><p class="muted">Consolidate a skill with another activity, when you like.</p><div class="actions">${btn("Python reviews", "py-reviews")}</div></div>` +
      `<div class="section"><h2>Projects</h2><p class="muted">Several files, an entry point and your own tests, like on a computer.</p><div class="actions">${btn("Your projects", "py-projects")}</div></div>` +
      `<div class="section"><h2>Your Python work</h2><p class="muted tiny">Saved on this device, separately from your Finance Lab progress. A test run is evidence of correct behaviour on the tested cases, not a certificate; local tests can be bypassed.</p><div class="actions">${btn("Export my Python work", "py-backup")}<label class="btn">Import Python work <input type="file" id="pyImport" accept=".json,application/json" hidden></label></div><p class="tiny" id="pyImportResult" role="status"></p></div>`
    );
  }

  const expectedTests = (ex) => [...ex.tests.matchAll(/^def (test_\w+)\(/gm)].map((m) => m[1]);
  const unresolvedLabels = { "unknown-reference": "unknown evaluation reference", "invalid-reference": "invalid evaluation reference", "mismatched-reference": "mismatched evaluation reference", "unknown-skill": "unknown skill in referential" };
  function unresolvedNotice(ev) {
    const list = ev.unresolved ?? [];
    if (!list.length) return "";
    const details = list.slice(0, 5).map((x) => `${esc(String(x.exerciseId ?? "?"))}@${esc(String(x.version ?? "?"))} (${esc(String(x.reference ?? "?"))}, ${esc(unresolvedLabels[x.reason] ?? String(x.reason ?? "unresolved"))}, ${esc(String(x.at ?? "").slice(0, 10))})`).join("; ");
    return `<p class="notice" role="status" id="pyUnresolved"><strong>${list.length} historical attempt${list.length === 1 ? "" : "s"} not counted.</strong> ${details}${list.length > 5 ? "; …" : ""}. The stored record is kept; nothing is deleted.</p>`;
  }
  const kindLabel = (k) => ({ guided: "Guided", function: "Write a function", program: "Write a program", project: "Project step", questions: "Read and explain", debug: "Repair", tests: "Write tests", regression: "Change safely" })[k] ?? k;

  function nextExerciseId(ex) {
    const m = moduleOf(ex.id);
    const list = m?.exercises ?? [];
    const i = list.findIndex((e) => e.id === ex.id);
    // After the last exercise of a module: the first one of the module that follows.
    return i < 0 ? null : (list[i + 1] ?? MODULES[MODULES.indexOf(m) + 1]?.exercises[0])?.id ?? null;
  }
  function currentRunPhase() {
    if (operationPending) return "loading";
    if (running) return operationKind === "check" ? "checking" : "running";
    if (runPhase === "idle") {
      if (runnerState === "loading") return "loading";
      if (runnerState === "ready") return "ready";
      if (runnerState === "failed") return "error";
      if (runnerState === "unavailable") return "unavailable";
    }
    return runPhase;
  }
  function syncRunUi() {
    if (typeof document === "undefined") return;
    const phase = currentRunPhase();
    const busy = operationPending || running;
    const loading = !busy && runnerState === "loading";
    const run = document.getElementById("pyRun");
    const stop = document.getElementById("pyStop");
    const check = document.getElementById("pyCheck");
    const active = document.activeElement;
    const focusStop = busy && (active === run || active === check);
    const focusRun = !busy && active === stop;
    if (run) {
      run.hidden = busy;
      run.disabled = busy || loading || (runnerState !== "ready" && runnerState !== "idle");
    }
    if (stop) {
      stop.hidden = !busy;
      stop.disabled = !busy;
    }
    if (check) {
      check.disabled = busy || loading || runnerState !== "ready";
      if (busy && operationKind === "check") check.textContent = "Checking…";
      else if (!check.dataset.keepLabel) check.textContent = checkLabel();
    }
    const status = document.getElementById("pyStatus");
    if (status) status.dataset.state = phase;
    if (focusStop && stop) queueMicrotask(() => { if (document.getElementById("pyStop") === stop && !stop.hidden) stop.focus(); });
    else if (focusRun && run) queueMicrotask(() => { if (document.getElementById("pyRun") === run && !run.hidden) run.focus(); });
  }
  function setPyPane(pane, focus = false) {
    pane = ["brief", "main", "out"].includes(pane) ? pane : "brief";
    pyPane = pane;
    if (typeof document === "undefined") return;
    const ws = document.getElementById("pyWorkspace");
    if (ws) ws.dataset.pane = pane;
    for (const b of document.querySelectorAll(".ws-panes [data-pane-key]")) {
      const selected = b.dataset.paneKey === pane;
      b.setAttribute("aria-selected", String(selected));
      b.tabIndex = selected ? 0 : -1;
      if (selected && focus) b.focus();
    }
  }
  function showResult(kind, heading, detail, opts = {}) {
    const el = document.getElementById("pyResult");
    if (!el) return;
    const cls = kind === "pass" ? "pass" : kind === "neutral" || kind === "stale" ? "neutral" : "partial";
    const stateCls = kind === "pass" ? "pass" : kind === "partial" || kind === "failed" ? "fail" : "todo";
    el.hidden = false;
    el.className = `ws-result ${cls}`;
    el.dataset.result = kind;
    const nextId = opts.nextId ?? null;
    const next = nextId && exerciseById[nextId] ? `<button class="btn primary" type="button" data-action="py-open-${esc(nextId)}">Next: ${esc(exerciseById[nextId].title)} →</button>` : "";
    el.innerHTML = `<span class="state ${stateCls}">${esc(heading)}</span><span class="small ws-result-text">${esc(detail)}</span>${next}`;
    const check = document.getElementById("pyCheck");
    if (check) {
      const nextPrimary = Boolean(kind === "pass" && next);
      check.classList.toggle("primary", !nextPrimary);
      check.dataset.keepLabel = kind === "pass" ? "1" : "";
      if (kind === "pass") check.textContent = "Check again";
      else check.textContent = checkLabel();
    }
  }
  // A project is checked by its own tests, an exercise by ours.
  const checkLabel = () => (document.getElementById("pyCode")?.dataset.project ? "Check my tests" : "Check my answer");
  function resetResult() {
    const el = document.getElementById("pyResult");
    if (el) {
      el.hidden = true;
      el.className = "ws-result neutral";
      el.dataset.result = "none";
      el.innerHTML = "";
    }
    const check = document.getElementById("pyCheck");
    if (check) {
      check.classList.add("primary");
      check.textContent = checkLabel();
      check.dataset.keepLabel = "";
    }
  }
  function markResultStale() {
    const el = document.getElementById("pyResult");
    if (!el || el.hidden || !el.dataset.result || el.dataset.result === "none" || el.dataset.result === "stale") return;
    showResult("stale", "Draft changed since the last check", `Use “${checkLabel()}” again; the previous result no longer applies to the current code. Nothing new was recorded.`);
    const tests = document.getElementById("pyTests");
    // Only replace real test verdicts; a refusal/not-run notice (li.muted) already says to run again.
    if (tests && tests.querySelector("li.pass, li.fail")) tests.innerHTML = `<li class="muted">Draft changed since the last check. Use “${checkLabel()}” again for this code.</li>`;
  }

  // ---------- Operation identity (SNT-WS-002/003) ----------
  function editorIdentity() {
    const el = document.getElementById("pyCode");
    if (!el) return null;
    if (el.dataset.project) return { kind: "project", project: el.dataset.project, path: el.dataset.path ?? "" };
    if (el.dataset.exercise) return { kind: "exercise", exercise: el.dataset.exercise };
    return null;
  }
  function projectStamp(projectId) {
    const p = st().project(projectId);
    if (!p) return "";
    return JSON.stringify({ entry: p.entry, files: Object.keys(p.files).sort().map((path) => [path, p.files[path].head]) });
  }
  function captureExerciseLaunch(ex) {
    const el = document.getElementById("pyCode");
    return { kind: "exercise", exerciseId: ex.id, code: el?.value ?? "", revision: editRevision };
  }
  function captureProjectLaunch(projectId, path) {
    const el = document.getElementById("pyCode");
    return { kind: "project", projectId, path, code: el?.value ?? "", revision: editRevision, stamp: projectStamp(projectId) };
  }
  function launchActivityMatches(launch) {
    const ed = editorIdentity();
    if (!ed) return false;
    if (launch.kind === "exercise") return ed.kind === "exercise" && ed.exercise === launch.exerciseId;
    return ed.kind === "project" && ed.project === launch.projectId && ed.path === launch.path;
  }
  function launchStillCurrent(launch) {
    if (!launchActivityMatches(launch)) return false;
    if (editRevision !== launch.revision) return false;
    const el = document.getElementById("pyCode");
    if (!el || el.value !== launch.code) return false;
    if (launch.kind === "project" && projectStamp(launch.projectId) !== launch.stamp) return false;
    return true;
  }
  function discardStaleResult(launch, withTests) {
    // Only touch a screen that still belongs to the launched activity; a new
    // activity's page must stay untouched by the old operation.
    if (!launchActivityMatches(launch)) return;
    pending = [];
    const c = document.getElementById("pyConsole");
    if (c) c.textContent = "";
    const explain = document.getElementById("pyExplain");
    if (explain) explain.textContent = "";
    const figures = document.getElementById("pyFigures");
    if (figures) figures.textContent = "";
    if (withTests) {
      const tests = document.getElementById("pyTests");
      if (tests) tests.innerHTML = '<li class="muted">Draft or activity changed since this check started. No result is shown for the current text; check again when ready.</li>';
    }
    setStatus("Draft or activity changed — result discarded.");
    showResult("stale", "Result discarded — the draft changed", "The result belongs to an earlier version. Nothing was recorded for the current text; run again when ready.");
  }
  function wsPanesHtml(main = "Code", out = "Console") {
    return `<div class="ws-panes" role="tablist" aria-label="Workspace panels">${[["brief", "Task"], ["main", main], ["out", out]]
      .map(([k, label]) => `<button type="button" role="tab" data-action="py-pane-${k}" data-pane-key="${k}" aria-selected="${pyPane === k}" tabindex="${pyPane === k ? 0 : -1}">${label}</button>`)
      .join("")}</div>`;
  }
  function wsActionsHtml(primaryLabel, runAction, checkAction, primaryDisabled = "") {
    return `<div class="acts ws-acts" role="group" aria-label="Run and check">
      <button id="pyRun" class="btn" type="button" data-action="${esc(runAction)}"${runnerState === "loading" ? " disabled" : ""}>Run</button>
      <button id="pyStop" class="btn danger" type="button" data-action="py-stop" hidden>Stop</button>
      <button id="pyCheck" class="btn primary" type="button" data-action="${esc(checkAction)}"${primaryDisabled}>${esc(primaryLabel)}</button>
    </div>`;
  }

  function exercisePage(ex) {
    const s = st();
    const v = (view[ex.id] ??= { hints: s.helpOf(ex.id).filter((h) => h.type.startsWith("hint")).length, solution: s.helpOf(ex.id).some((h) => h.type === "solution"), confirmReset: false });
    // The words a new exercise needs are shown with its task, until work starts.
    v.docs ??= s.code(ex.id) === undefined && status(s, ex.id).level === "new";
    const m = moduleOf(ex.id);
    const list = m.exercises;
    const i = list.findIndex((e) => e.id === ex.id);
    const code = s.code(ex.id) ?? ex.starter;
    const stt = status(s, ex.id);
    const failed = s.readOnly() ? null : s.problem() ?? backing?.error?.()?.message;
    const saving = showSavingAgain();
    const saveText = saving ? "Saving…" : s.readOnly() ? "Not saved in this tab" : failed ? "Not saved: " + failed.replace(/^Not saved:?\s*/i, "") : s.code(ex.id) !== undefined ? storedSavedText() : "";
    const saveState = saving ? "saving" : s.readOnly() ? "readonly" : failed ? "notsaved" : s.code(ex.id) !== undefined ? storedSavedState() : "";
    const phase = currentRunPhase();
    const isQuestions = ex.kind === "questions";
    // On a phone, another exercise opens on what to do, not on an empty console.
    if (paneOf !== ex.id) { paneOf = ex.id; pyPane = "brief"; }
    return `<div class="actions back">${btn("← Python workspace", "py-home")}</div>
<div class="pyws ws" id="pyWorkspace" data-pane="${esc(pyPane)}" data-lab="python" data-run-state="${esc(phase)}">
 <header class="ws-head">
  <div class="pos"><span class="eyebrow">${esc(kindLabel(ex.kind).toUpperCase())} · ${i + 1} / ${list.length}</span></div>
  <h1 id="pyTitle">${esc(ex.title)}</h1>
  <span class="spacer"></span>
  ${isQuestions ? "" : wsActionsHtml("Check my answer", `py-run-${ex.id}`, `py-test-${ex.id}`)}
 </header>
 ${isQuestions ? wsPanesHtml("Questions", "Result") : wsPanesHtml()}
 <section class="ws-brief pybrief" aria-labelledby="pyTitle">
  <p class="tag">Python · ${esc(kindLabel(ex.kind))} · ${i + 1} of ${list.length}</p>
  ${reviewing[ex.id] ? `<p class="notice" role="status">Review · ${esc(PYTHON_SKILLS[reviewing[ex.id]]?.label ?? "")}. A fresh start: your earlier code for this exercise stays in its history. Hints and documentation are allowed — they are recorded, as always.</p>` : ""}
  <p><strong>${esc(ex.goal)}</strong></p>
  ${ex.requires?.length ? `<p class="tiny muted">Uses ${esc(ex.requires.join(" and "))}. The first run downloads ${ex.requires.length > 1 ? "them" : "it"} once into this browser (a few seconds; about 8 MB for pandas, 18 MB with matplotlib); later runs reuse the copy.</p>` : ""}
  ${BRIEFS[ex.id] ? `<div class="pyrules">${instructionsHtml(BRIEFS[ex.id], "Code of the brief")}</div>` : ex.instructions.map((p) => `<p>${codeText(p)}</p>`).join("")}
  ${ex.files || ex.dataFiles ? `<h2>Files</h2>${ex.dataFiles ? `<ul>${Object.keys(ex.dataFiles).map((f) => `<li><code>/data/${esc(f)}</code></li>`).join("")}</ul>` : ""}${Object.entries(ex.files ?? {}).map(([f, text]) => `<details class="pydocs"><summary>Read /data/${esc(f)}</summary><pre class="pycode">${esc(text)}</pre></details>`).join("")}` : ""}
  ${ex.mobile.length ? `<p class="tiny muted">Seen on mobile: ${ex.mobile.map((u) => `<span class="tag">${esc(MOBILE_TITLES[u] ?? u)}</span>`).join(" ")}</p>` : `<p class="tiny muted">Not on mobile: an Academy extension.</p>`}
  ${ex.summit?.length ? `<p class="tiny muted">In the Finance Lab: ${ex.summit.map((l) => `<span class="tag">${esc(lessonById[l]?.title ?? l)}</span>`).join(" ")}</p>` : ""}
  ${planHtml(ex)}
  <details class="pydocs" id="pyDocs"${v.docs && !reviewing[ex.id] ? " open" : ""}><summary>Documentation (free to use)</summary>${ex.docs.map(([t, d]) => `<p><strong>${esc(t)}</strong> — ${codeText(d)}</p>`).join("")}</details>
  <h2 id="pyHelpTitle">Help</h2>
  <ol class="pyhints">${ex.hints.slice(0, v.hints).map((h) => `<li>${codeText(h)}</li>`).join("")}</ol>
  ${v.hints < 3 ? btn(["I need a hint", "Another hint", "Last hint"][v.hints], "py-hint-" + ex.id) : ""}
  ${isQuestions ? "" : `<details class="pydocs"><summary>See the tests</summary><p class="tiny muted">Tests marked “new data” draw different values at every test run.</p><pre class="pycode">${esc(ex.tests)}</pre></details>`}
  <div class="pysolution">${v.solution ? `<h2>Solution</h2>${isQuestions ? `<ol>${ex.questions.map((q) => `<li><strong>${esc(q.options[q.answer])}</strong> ${codeText(q.explain)}</li>`).join("")}</ol>` : `<pre class="pycode">${esc(ex.solution)}</pre>`}<p class="tiny muted">${codeText(ex.takeaway)}</p>` : btn("Show the solution", "py-solution-" + ex.id)}</div>
 </section>
 ${isQuestions ? questionsSection(ex) : ` <section class="ws-main pyeditor" aria-label="Code">
  <div class="between"><span class="pyfile">main.py · Python</span><span class="tiny muted" id="pySaved" role="status" data-state="${esc(saveState)}">${esc(saveText)}</span></div>
  <textarea id="pyCode" data-exercise="${esc(ex.id)}" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" wrap="off" aria-label="Python code for ${esc(ex.title)}" aria-describedby="pyKeys">${esc(code)}</textarea>
  <p class="tiny muted" id="pyKeys">Tab indents · Shift+Tab unindents · Ctrl/⌘+Enter runs · Esc then Tab leaves the editor</p>
  <div class="actions">
   ${btn("Export main.py", "py-export-" + ex.id)}
   ${ex.export ? btn("Export the project (.zip)", "py-zip-" + ex.id) : ""}
   ${v.confirmReset ? `<span class="pyconfirm">Replace your code with the starting code? Your current code stays in the history. ${btn("Yes, reset", "py-resetyes-" + ex.id)} ${btn("Cancel", "py-resetno-" + ex.id)}</span>` : btn("Reset…", "py-reset-" + ex.id)}
  </div>
  <details class="pydocs" id="pyVersions"><summary>History of your code</summary><div id="pyVersionList">${versionsHtml(ex)}</div></details>
 </section>
 `} <section class="ws-out pyresults" aria-label="Results">
  <div class="ws-statusrow">
   <p class="tag" id="pyStatus" role="status" data-runs="${runsFinished}">${esc(isQuestions ? "Read, then answer: nothing runs here" : runnerLine())}</p>
   <div id="pyResult" class="ws-result neutral" role="status" aria-live="polite" data-result="none" hidden></div>
  </div>
  <div class="ws-outcols">
   <div${isQuestions ? " hidden" : ""}><div id="pyExplain" aria-live="polite"></div><h2>Console</h2><pre id="pyConsole" class="pyconsole" tabindex="0" role="region" aria-label="Program output"></pre><div id="pyFigures"></div></div>
   <button id="pyGoHelp" class="btn" type="button" data-action="py-gohelp">I need help</button>
   <div><h2>Checks</h2><ul id="pyTests" class="pytests"><li class="muted">${esc(stt.label)}. ${isQuestions ? "Your answers are checked together, once every question has one." : "A test run checks your code on the examples and on new data."}</li></ul></div>
  </div>
  ${ex.export ? projectGrid(ex) : ""}
  <div class="actions">${i > 0 ? btn("← Previous", "py-open-" + list[i - 1].id) : ""}${i < list.length - 1 ? btn("Next →", "py-open-" + list[i + 1].id) : ""}</div>
 </section>
</div>`;
  }

  // Questions (read a traceback, explain a bug): checked here, no Python run.
  function questionsSection(ex) {
    const res = view[ex.id]?.answers;
    return `<section class="ws-main pyeditor" aria-label="Questions">
  ${ex.code ? `<pre class="pycode" tabindex="0" role="region" aria-label="Code and output to read">${esc(ex.code)}</pre>` : ""}
  <form id="pyQuestions" data-exercise="${esc(ex.id)}">
  ${ex.questions.map((q, qi) => `<fieldset class="choice"><legend><strong>${qi + 1}. ${codeText(q.prompt)}</strong></legend>${q.options.map((o, oi) => `<label><input type="radio" name="${esc(q.id)}" value="${oi}"${res?.chosen[q.id] === oi ? " checked" : ""}> <span>${codeText(o)}</span></label>`).join("")}${res ? `<p class="tiny ${res.chosen[q.id] === q.answer ? "" : "pyfail"}">${res.chosen[q.id] === q.answer ? "✓ Right." : `✗ Not quite. ${codeText(whyWrong(ex, q, res.chosen[q.id]) ?? "")}</p><p class="tiny">`} ${codeText(q.explain)}</p>` : ""}</fieldset>`).join("")}
  <p id="pyAnswerMsg" class="pyanswermsg" role="status"></p>
  <div class="actions">${btn("Check my answers", "py-answer-" + ex.id, true)}</div>
  </form>
 </section>
`;
  }
  function answer(ex) {
    const form = document.getElementById("pyQuestions");
    const chosen = Object.fromEntries(ex.questions.map((q) => [q.id, form.querySelector(`input[name="${q.id}"]:checked`) ? Number(form.querySelector(`input[name="${q.id}"]:checked`).value) : null]));
    const say = (text) => {
      setStatus(text);
      document.getElementById("pyAnswerMsg").textContent = text;
    };
    const missing = ex.questions.flatMap((q, i) => (chosen[q.id] === null ? [i] : []));
    if (missing.length) {
      say(`Answer every question first. Still open: ${missing.map((i) => i + 1).join(", ")}.`);
      form.querySelector(`input[name="${ex.questions[missing[0]].id}"]`).focus();
      return;
    }
    const results = ex.questions.map((q) => ({ name: q.id, ok: chosen[q.id] === q.answer }));
    const a = st().attempt(ex.id, ex.version, 0, results, "questions", reviewing[ex.id] ? { review: reviewing[ex.id] } : null, referenceKey(ex.id, ex.version));
    view[ex.id].answers = { chosen };
    rerender(ex, "#pyQuestions .tiny");
    say(`${a.passed} / ${a.total} right`);
    const el = document.getElementById("pyTests");
    if (el) {
      const label = a.ok ? attemptOutcome(st(), ex.id, a).label : status(st(), ex.id).label;
      el.innerHTML = `<li class="muted tiny">${a.passed} / ${a.total} right. ${esc(label)}.</li>`;
    }
  }

  // Open project: self-assessed with a grid and reviewed, never auto-graded.
  function projectGrid(ex) {
    const checked = new Set(st().review(ex.project)?.checked ?? []);
    return `<form id="pyGrid" data-project="${esc(ex.project)}"><h2>Project review</h2><p class="tiny muted">For you (and a reviewer): passing the tests does not show everything below. Not recorded as evidence.</p><fieldset class="choice"><legend><strong>My cleaner…</strong></legend>${PROJECT_GRID.map((c, k) => `<label><input type="checkbox" name="c${k}" value="${k}"${checked.has(k) ? " checked" : ""}> ${esc(c)}</label>`).join("")}</fieldset><p class="tiny muted" role="status" id="pyGridScore">${checked.size}/${PROJECT_GRID.length}</p></form>`;
  }

  function runnerLine() {
    if (runnerState === "failed") return "Python did not start";
    if (runnerState === "unavailable") return "Python is not available here (see the note below the console).";
    if (runnerState === "ready") return `${pythonName(client.info()?.pyodide)} ready`;
    return "Loading Python…";
  }
  function setStatus(t) {
    const el = document.getElementById("pyStatus");
    if (el) el.textContent = t;
  }
  function finishRuns() {
    if (pending.length) flushOut();
    layOutTables(document.getElementById("pyConsole"));
    const el = document.getElementById("pyStatus");
    if (!el) return;
    el.dataset.runs = String(++runsFinished);
    // Next frame: the focus going back to Run would scroll the page to the button.
    globalThis.requestAnimationFrame?.(() => {
      const panel = el.closest(".pyresults");
      if (!panel) return;
      // A phone shows the panel alone. On a computer it follows the code: move as little as possible.
      const parts = getComputedStyle(panel).overflowY === "visible" && innerWidth > 900 ? [panel.querySelector("#pyExplain > *") ?? panel.querySelector("#pyConsole"), panel.querySelector("#pyResult:not([hidden])")] : [panel];
      for (const part of parts) part?.scrollIntoView({ block: "nearest" });
    });
  }

  async function ensureRunner() {
    if (runnerState === "ready" && client.info()) return true;
    runnerState = "loading";
    runPhase = "loading";
    setStatus("Loading Python… (a few seconds the first time)");
    syncRunUi();
    const t0 = performance.now();
    const info = await client.start();
    if (info?.error) {
      runnerState = "failed";
      runPhase = "error";
      setStatus("Python did not start");
      syncRunUi();
      const ex = document.getElementById("pyExplain");
      if (ex) ex.innerHTML = `<div class="notice" role="alert"><p>${esc(info.error)}</p><p class="tiny">Python could not start, so nothing was run. Your code is still in the editor; saving works as before. The Finance Lab is not affected.</p>${btn("Try again", "py-retry")}</div>`;
      if (!operationKind) showResult("neutral", "Not evaluated — Python did not start", "Nothing was run or recorded. Your code is still in the editor; saving works as before.");
      return false;
    }
    if (!info) {
      runnerState = "unavailable";
      runPhase = "unavailable";
      setStatus("Python is not available here.");
      syncRunUi();
      const ex = document.getElementById("pyExplain");
      const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === "file:";
      if (ex) ex.innerHTML = local
        ? `<div class="notice">The Python workspace needs Academy to be opened through its local server, with the Python runner on a separate address (for your safety). Run <code>python3 academy/tools/serve-python.py</code> and open the address it prints. The Finance Lab works everywhere.</div>`
        : `<div class="notice">Python is not configured for this copy of Academy, so code cannot run here. The Finance Lab works everywhere.</div>`;
      if (!operationKind) showResult("neutral", "Not evaluated — Python is not available", "Nothing was run or recorded. Your code is still in the editor.");
      return false;
    }
    runnerState = "ready";
    runPhase = "ready";
    if (!operationCancelled) setStatus(`${pythonName(info.pyodide)} ready (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
    syncRunUi();
    return true;
  }

  // ---------- Running ----------
  // Output is written once per frame, as text only (never HTML).
  let pending = [];
  let frameQueued = false;
  let frameId = 0;
  // SNT-WS-006: output and status messages are accepted only while the
  // launched operation is still active AND its workspace/activity/code is the
  // one currently displayed. Queued animation-frame batches re-check it too.
  let outputGuard = null;
  function resetOutputQueue() {
    if (frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
    pending = [];
    frameQueued = false;
  }
  function out(kind, text) {
    if (outputGuard && !outputGuard()) return;
    if (kind === "status") return setStatus(text);
    pending.push([kind, text]);
    if (frameQueued) return;
    frameQueued = true;
    frameId = requestAnimationFrame(flushOut);
  }
  function flushOut() {
    frameQueued = false;
    frameId = 0;
    if (outputGuard && !outputGuard()) {
      pending = [];
      return;
    }
    const c = document.getElementById("pyConsole");
    const items = pending;
    pending = [];
    if (!c) return;
    const frag = document.createDocumentFragment();
    for (const [kind, text] of items) {
      const last = frag.lastChild;
      if (last && last.dataset.kind === kind) last.textContent += text;
      else {
        const span = document.createElement("span");
        span.dataset.kind = kind;
        if (kind === "stderr") span.className = "err";
        span.textContent = text;
        frag.append(span);
      }
    }
    c.append(frag);
    c.scrollTop = c.scrollHeight;
  }

  async function execute(ex, withTests) {
    if (running || operationPending) return;
    const token = ++opSeq;
    activeOp = token;
    operationKind = withTests ? "check" : "run";
    operationPending = true;
    operationCancelled = false;
    clientRunActive = false;
    runPhase = "loading";
    resetResult();
    // Capture the code, revision and activity together BEFORE any await
    // (runner startup, data files, execution, storage confirmation).
    const launch = captureExerciseLaunch(ex);
    resetOutputQueue();
    outputGuard = () => activeOp === token && launchStillCurrent(launch);
    const code = launch.code;
    saveNow(ex.id, code, withTests ? "test" : "run");
    syncRunUi();
    if (!(await ensureRunner())) {
      if (activeOp !== token) return;
      operationPending = false;
      operationKind = null;
      activeOp = 0;
      runPhase = runnerState === "failed" ? "error" : "unavailable";
      syncRunUi();
      finishRuns();
      return;
    }
    if (activeOp !== token) return;
    if (operationCancelled) {
      operationPending = false;
      operationKind = null;
      running = false;
      activeOp = 0;
      runPhase = "stopped";
      setStatus("Stopped — that is not a failure. Your code is kept.");
      showResult("neutral", "Stopped by you — not evaluated", "Nothing was recorded; your draft is kept.");
      syncRunUi();
      finishRuns();
      return;
    }
    if (!launchStillCurrent(launch)) {
      operationPending = false;
      operationKind = null;
      activeOp = 0;
      runPhase = "stale";
      discardStaleResult(launch, withTests);
      syncRunUi();
      if (launchActivityMatches(launch)) finishRuns();
      return;
    }
    running = true;
    operationPending = false;
    runPhase = withTests ? "checking" : "running";
    syncRunUi();
    if (typeof innerWidth === "number" && innerWidth <= 900) setPyPane("out");
    const c = document.getElementById("pyConsole");
    if (c) c.textContent = "";
    document.getElementById("pyExplain").textContent = "";
    document.getElementById("pyFigures").textContent = "";
    setStatus(withTests ? "Running your code, then the tests…" : "Running…");
    lastSeed = 1 + Math.floor(Math.random() * 2_000_000_000);
    let extra = {};
    try {
      extra = await loadDataFiles(ex.dataFiles);
    } catch (e) {
      if (activeOp !== token) return;
      running = false;
      operationKind = null;
      activeOp = 0;
      runPhase = "error";
      setStatus("The data files of this activity could not be loaded: " + e.message);
      showResult("neutral", "Not evaluated — data files unavailable", "Nothing was run or recorded. " + e.message);
      syncRunUi();
      finishRuns();
      return;
    }
    if (activeOp !== token) return;
    if (operationCancelled) {
      running = false;
      operationKind = null;
      activeOp = 0;
      runPhase = "stopped";
      setStatus("Stopped — that is not a failure. Your code is kept.");
      showResult("neutral", "Stopped by you — not evaluated", "Nothing was recorded; your draft is kept.");
      syncRunUi();
      finishRuns();
      return;
    }
    if (!launchStillCurrent(launch)) {
      running = false;
      operationKind = null;
      activeOp = 0;
      runPhase = "stale";
      discardStaleResult(launch, withTests);
      syncRunUi();
      if (launchActivityMatches(launch)) finishRuns();
      return;
    }
    const files = Object.entries({ ...(ex.files ?? {}), ...extra }).map(([name, text]) => ({ name, bytes: new TextEncoder().encode(text).buffer }));
    pending = [];
    clientRunActive = true;
    const r = await client.run(code, { files, tests: withTests ? { code: ex.tests, seed: lastSeed } : null, timeoutMs: ex.timeoutMs ?? 8000, argv: ex.argv ?? [], onOutput: (kind, text) => { if (activeOp === token) out(kind, text); } });
    clientRunActive = false;
    running = false;
    operationKind = null;
    if (activeOp !== token) return;
    if (!launchStillCurrent(launch)) {
      activeOp = 0;
      runPhase = "stale";
      discardStaleResult(launch, withTests);
      syncRunUi();
      if (launchActivityMatches(launch)) finishRuns();
      return;
    }
    if (operationCancelled && r.type !== "stopped") {
      activeOp = 0;
      runPhase = "stopped";
      setStatus("Stopped — that is not a failure. Your code is kept.");
      showResult("neutral", "Stopped by you — not evaluated", "Nothing was recorded; your draft is kept.");
      syncRunUi();
      finishRuns();
      return;
    }
    flushOut();
    if (r.type === "rejected") {
      activeOp = 0;
      runPhase = "error";
      setStatus(r.message === "busy" ? "Python is still busy: wait or press Stop." : "The runner refused this run (" + r.message + ").");
      if (withTests) {
        const testsEl = document.getElementById("pyTests");
        if (testsEl) testsEl.innerHTML = `<li class="fail">The tests did not run: the runner refused this run.</li>`;
      }
      showResult("neutral", "Not evaluated — runner refused this run", "Nothing was checked or recorded. Your code is kept.");
      syncRunUi();
      finishRuns();
      return;
    }
    const secs = (r.wallMs / 1000).toFixed(2);
    if (r.type === "stopped") {
      const timedOut = /time limit/i.test(r.message || "");
      out("stderr", `\n[${r.message || "Stopped."}]\n`);
      flushOut();
      if (timedOut) {
        runPhase = "timeout";
        setStatus("Timeout — time limit reached. Your code is kept.");
        if (!withTests) showResult("neutral", "Timeout — not evaluated", "The code reached the time limit, so nothing was recorded. Your draft is kept.");
      } else {
        runPhase = "stopped";
        setStatus("Stopped — that is not a failure. Your code is kept.");
        if (!withTests) showResult("neutral", "Stopped by you — not evaluated", "Nothing was recorded; your draft is kept.");
      }
      showExplain(explain("KeyboardInterrupt"));
    } else if (r.type === "error") {
      runPhase = "error";
      setStatus(`Your code stopped on an error (${secs} s)`);
      showExplain(explain(r.out.filter(([k]) => k === "stderr").map(([, t]) => t).join(""), code));
      if (!withTests) showResult("neutral", "Not evaluated — execution error", "Nothing was recorded; your draft is kept. Fix the error and run Check my answer when ready.");
    } else {
      runPhase = "done";
      setStatus(`Finished in ${secs} s`);
      if (!withTests && !showStep(ex, launch, r)) showResult("neutral", "Run finished — not evaluated", "A run is never evidence. Nothing was added to your practice history; your draft is kept.");
    }
    for (const png of r.figures) {
      const img = document.createElement("img");
      img.alt = "Chart produced by your code";
      img.src = "data:image/png;base64," + png;
      document.getElementById("pyFigures").append(img);
    }
    if (withTests) await showTests(ex, r, { token, launch });
    if (activeOp !== token) return;
    activeOp = 0;
    syncRunUi();
    if (launchActivityMatches(launch)) finishRuns();
  }

  // One way to build a long exercise. It is a way to work, not help: nothing is recorded.
  function planHtml(ex) {
    const plan = PYTHON_PLANS[ex.id];
    if (!plan) return "";
    return `<details class="pydocs" id="pyPlan"><summary>One way to build it, in ${plan.steps.length} steps</summary><p class="tiny muted">You do not have to write everything at once. After each step, press its button: Academy adds a few lines under your code, runs it and compares. This is not help: it changes nothing in your results.</p>${plan.setup ? `<p class="tiny muted">Each step starts with these lines:</p><pre class="pycode">${esc(plan.setup)}</pre>` : ""}<ol class="forms-plan">${plan.steps.map((step, i) => `<li>${esc(step.text)}<pre class="pycode">${esc(step.code)}</pre><p class="tiny muted">It should show:</p><pre class="pycode">${esc(step.see)}</pre>${btn(`Try step ${i + 1}`, `py-step-${i}:${ex.id}`)}</li>`).join("")}</ol></details>`;
  }
  function tryStep(arg) {
    const [i, id] = [Number(arg.split(":")[0]), arg.slice(arg.indexOf(":") + 1)];
    const el = document.getElementById("pyCode");
    if (!PYTHON_PLANS[id]?.steps[i] || el?.dataset.exercise !== id || running || operationPending) return;
    el.value = withStep(PYTHON_PLANS[id], el.value, i);
    input(el);
    return execute(exerciseById[id], false);
  }
  function showStep(ex, launch, r) {
    const plan = PYTHON_PLANS[ex.id];
    const i = stepAtEnd(plan, launch.code);
    if (i < 0) return false;
    const works = stepShown(plan, i, r.out.filter(([k]) => k === "stdout").map(([, t]) => t).join(""));
    const next = i + 1 < plan.steps.length ? `Go on with step ${i + 2}.` : "It was the last step: press Check my answer.";
    showResult("neutral", works ? `Step ${i + 1} works` : `Step ${i + 1}: not the same yet`, `${works ? next : "Compare the end of the console with what the plan shows."} Nothing is recorded for a run.`);
    if (!works) document.getElementById("pyExplain").innerHTML = `<div class="pyexplain"><p><strong>Step ${i + 1} should show:</strong></p><pre class="pycode">${esc(plan.steps[i].see)}</pre></div>`;
    return true;
  }

  function showExplain(x) {
    const el = document.getElementById("pyExplain");
    if (!el || !x) return;
    const code = document.getElementById("pyCode");
    const files = code?.dataset.project ? st().project(code.dataset.project)?.files : code?.dataset.exercise && { "main.py": 1 };
    const at = x.at && files?.[x.at.file] && !code.hidden ? x.at : null;
    const named = at && code.dataset.project;
    el.innerHTML = `<div class="pyexplain"><p><strong>${esc(x.type)}${named ? ` · ${esc(at.file)}, line ${at.line}` : x.line ? ` · line ${x.line}` : ""}</strong> — ${esc(x.what)}</p><p>${esc(x.fix)}</p>${at ? `<p>${btn(named ? `Open ${at.file} at line ${at.line}` : `Go to line ${at.line}`, `py-line-${at.line}-${at.file}`)}</p>` : ""}${x.mobile.length ? `<p class="tiny muted">On mobile: ${x.mobile.map((u) => esc(MOBILE_TITLES[u] ?? u)).join(", ")}</p>` : ""}</div>`;
  }

  function goToLine(n, file) {
    let code = document.getElementById("pyCode");
    if (code?.dataset.project && code.dataset.path !== file) {
      // The page is drawn again with the other file: the error stays beside it.
      const error = document.getElementById("pyExplain").innerHTML;
      projectClick("pjfile", file);
      document.getElementById("pyExplain").innerHTML = error;
      code = document.getElementById("pyCode");
    }
    if (!code) return;
    setPyPane("main");
    const lines = code.value.split("\n"), before = lines.slice(0, n - 1);
    const start = before.reduce((at, line) => at + line.length + 1, 0);
    code.focus();
    code.setSelectionRange(start, start + (lines[n - 1]?.length ?? 0));
    code.scrollTop = (before.length / lines.length) * code.scrollHeight - code.clientHeight / 3;
    code.scrollIntoView({ block: "nearest" });
  }

  // SNT-WS-001: assistance of a SPECIFIC attempt, using the same policy
  // python@2 rule as evidence.mjs (a hint expires only after a later reset
  // AND helpWindowDays; a seen solution never expires).
  function applicableHelpForAttempt(s, exerciseId, attempt) {
    const at = attempt.at;
    const resets = s
      .revisions(exerciseId)
      .filter((r) => r.kind === "reset")
      .map((r) => r.at);
    const lineage = resets.filter((t) => t <= at).sort().at(-1) ?? "";
    const windowMs = PY_POLICY.helpWindowDays * 86_400_000;
    const expired = (h) => (h.type !== "solution" || PY_POLICY.solutionExpires) && lineage > h.at && Date.parse(at) - Date.parse(h.at) >= windowMs;
    return s.helpOf(exerciseId).filter((h) => h.at <= at && !expired(h) && !fadedHint(h, attempt));
  }
  function attemptOutcome(s, exerciseId, attempt) {
    const help = applicableHelpForAttempt(s, exerciseId, attempt);
    if (help.some((h) => h.type === "solution")) return { level: "solution", outcome: "solution", label: "Passed after seeing the solution" };
    const corrected = freshCorrection(s.attemptsOf(exerciseId), attempt);
    if (corrected) return { level: "correction", outcome: "with-help", label: `Passed after reading the correction. From ${new Date(Date.parse(corrected) + QUESTION_POLICY.correctionDays * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, the same answers count as “on your own”` };
    if (help.length) return { level: "hints", outcome: "with-help", label: `Passed with ${help.length} hint${help.length > 1 ? "s" : ""}` };
    return { level: "independent", outcome: "independent", label: "Passed on your own" };
  }

  async function showTests(ex, r, opCtx = {}) {
    const el = document.getElementById("pyTests");
    if (!el) return;
    if (!r.tests) {
      el.innerHTML = `<li class="fail">The tests did not run: ${r.type === "error" ? "your code stopped on an error before them (see above)" : r.type === "stopped" ? (/time limit/i.test(r.message || "") ? "the time limit was reached before they ran" : "the program was stopped") : "the runner refused the run"}. This is not recorded as a failed test.</li>`;
      const timeout = r.type === "stopped" && /time limit/i.test(r.message || "");
      showResult("neutral", timeout ? "Timeout — not evaluated" : r.type === "error" ? "Not evaluated — execution error" : "Not evaluated — checks did not run", "No check ran against this code, so nothing was recorded. Your draft is kept.");
      return;
    }
    const s = st();
    const expected = expectedTests(ex);
    const byName = new Map(r.tests.map((t) => [t.name, t]));
    const results = expected.map((name) => byName.get(name) ?? { name, doc: name, ok: false, message: "This test did not report a result." });
    r = { ...r, tests: results };
    const list = results.map(({ name, ok }) => ({ name, ok }));
    const canRecord = !s.readOnly() && !s.problem() && !backing?.error?.();
    let a;
    if (canRecord) {
      a = s.attempt(ex.id, ex.version, lastSeed, list, "tests", reviewing[ex.id] ? { review: reviewing[ex.id] } : null, referenceKey(ex.id, ex.version));
    } else {
      const passed = list.filter((x) => x.ok).length;
      a = { passed, total: list.length, ok: list.length > 0 && passed === list.length, saved: false };
    }
    let persisted = canRecord;
    let why = canRecord ? "" : s.problem() ?? backing?.error?.()?.message ?? (s.readOnly() ? "This tab is read-only, so results are not saved on this device." : "Storage is unavailable, so results are not saved.");
    if (persisted) {
      try {
        await backing?.flush?.();
      } catch {}
      const err = backing?.error?.();
      if (err || s.problem()) {
        persisted = false;
        why = err?.message ?? s.problem() ?? "Storage failed.";
      }
    }
    if (opCtx.token !== undefined && activeOp !== opCtx.token) return;
    if (opCtx.launch && !launchStillCurrent(opCtx.launch)) {
      discardStaleResult(opCtx.launch, true);
      return;
    }
    const currentOutcome = persisted && a.ok ? attemptOutcome(s, ex.id, a) : null;
    const summary = persisted
      ? `${a.passed} / ${a.total} passed. ${a.ok ? esc(currentOutcome.label) + "." : "Fix one test at a time, starting with the first."}`
      : `${a.passed} / ${a.total} test details shown. Not saved — not confirmed as evidence: ${esc(why)}`;
    const stuck = persisted && !a.ok ? codeStuckText(missesInARow(s.attemptsOf(ex.id), (x) => x.ok), 3 - (view[ex.id]?.hints ?? 0)) : "";
    const help = { code: opCtx.launch?.code, told: new Set() };
    const lines = r.tests.map((t) => `<li class="${t.ok ? "pass" : "fail"}"><span>${esc(t.doc)}</span>${t.ok ? "" : `<br>${failureHtml(esc, t.message, ex.tests, t.name, help)}`}</li>`).join("");
    // A Python error already has its advice. A wrong result has none: look for its cause in the code.
    const slip = r.tests.every((t) => t.ok) || [...help.told].some(Boolean) || typeof help.code !== "string" ? null : logicSlip(help.code, ex.starter);
    el.innerHTML =
      lines +
      (slip ? `<li class="tiny" id="pySlip"><span class="checkadvice">→ <strong>Look at line ${slip.line}.</strong> ${esc(slip.text)}</span></li>` : "") +
      (r.tests.some((t) => !t.ok && returnedNothing(t.message)) ? '<li class="tiny" id="pyNothing"><strong>None</strong> means that your function gave nothing back. Check that it ends with <code>return</code> and the value, and does not only print it.</li>' : "") +
      (stuck ? `<li id="pyStuck">${esc(stuck)}</li>` : "") +
      `<li class="muted tiny">${persisted ? summary : summary}</li>`;
    if (!persisted) {
      showResult("partial", `Checks ran, but the attempt was not saved`, `${why} These results are not confirmed evidence and will not survive a reload. Your draft is kept.`);
      setStatus("Checks finished — attempt not saved");
      return;
    }
    if (a.ok) {
      setStatus("All tests passed on these cases");
      const { level, outcome } = currentOutcome;
      const solutionSeen = level === "solution";
      const withHints = level === "hints";
      const heading = solutionSeen ? "Passed after seeing the solution" : withHints ? "Passed with help" : "Passed on your own";
      const detail = solutionSeen
        ? "All checks passed, but the solution was consulted: saved as with help, not as independent evidence. Your passport shows the real policy result."
        : withHints
          ? "All checks passed with hints: saved as with help, not independent success. Your passport shows the real policy result."
          : "All checks passed. Attempt saved on this device; your passport shows the real evidence added for this activity. One success does not always confirm a skill.";
      showResult("pass", heading, detail, { nextId: nextExerciseId(ex), outcome });
    } else if (a.passed > 0) {
      setStatus("Some tests passed — retry when ready");
      showResult("partial", `Partially correct — ${a.passed} / ${a.total} checks passed`, "Attempt saved in your practice history; no evidence added for the failed checks. Fix the first failing check and check again.");
    } else {
      setStatus("No test passed yet — retry when ready");
      showResult("failed", `Not yet — 0 / ${a.total} checks passed`, "Attempt saved in your practice history; no evidence added. Read the check messages and try again.");
    }
  }

  // ---------- Saving ----------
  let timer = null;
  let pendingEdit = null;
  // QA-004: "Saved" only once the database confirmed the write (IndexedDB
  // writes finish later); until then "Saving…", and the error if it failed.
  let saveSeq = 0;
  let editRevision = 0;
  let savingWrites = 0;
  const NOT_REPLACED = "Your code could not be saved, so nothing was replaced.";
  const storageBroken = () => Boolean(st().readOnly() || st().problem() || backing?.error?.());

  const when = (at) => new Date(at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
  const VERSION_KINDS = { run: "run", test: "tests run", reset: "starting code", import: "imported" };
  // Every different version of the code, the latest first. Nothing during a
  // review: it starts from the starting code.
  function versionsHtml(ex) {
    if (reviewing[ex.id]) return '<p class="tiny muted">Your earlier versions come back after this review.</p>';
    const s = st();
    const onScreen = s.code(ex.id);
    const seen = new Set();
    const list = s.revisions(ex.id).reverse().filter((r) => !seen.has(r.code) && seen.add(r.code)).slice(0, 12);
    const lines = (n) => `${n} line${n === 1 ? "" : "s"}`;
    return list.length
      ? `<ul class="forms-list">${list.map((r) => `<li>${esc(when(r.at))}, ${lines(r.code.trim().split("\n").length)}${VERSION_KINDS[r.kind] ? ", " + VERSION_KINDS[r.kind] : ""} ${r.code === onScreen ? '<span class="tiny muted">on screen</span>' : `<button type="button" class="linkish" data-action="py-version-${esc(r.id)}">Put back</button>`}</li>`).join("")}</ul><p class="tiny muted">Putting a version back adds it on top: nothing is erased.</p>`
      : '<p class="tiny muted">Nothing saved yet.</p>';
  }
  const projectVersionsHtml = (f) => `${[...f.revisions].reverse().slice(0, 12).map((r) => `<p class="between"><span class="tiny">${longTime(r.at)} · ${esc(r.kind)}${r.id === f.head ? " · current" : ""}</span>${r.id === f.head ? "" : btn("Put back", "py-pjrev-" + r.id)}</p>`).join("")}<p class="tiny muted">Putting a version back adds it on top: nothing is erased.</p>`;
  // The list follows each save; it never moves under the learner's focus.
  function refreshVersions() {
    const box = document.getElementById("pyVersionList");
    const { exercise, project, path } = document.getElementById("pyCode")?.dataset ?? {};
    if (!box || box.contains(document.activeElement)) return;
    const file = project && st().project(project)?.files[path];
    if (exercise) box.innerHTML = versionsHtml(exerciseById[exercise]);
    else if (file) box.innerHTML = projectVersionsHtml(file);
  }

  // A page drawn while a write is still on its way must not say "Saved" yet.
  function showSavingAgain() {
    if (st().readOnly() || st().problem() || backing?.error?.() || !backing?.writing?.()) return false;
    queueMicrotask(() => { const el = document.getElementById("pySaved"); if (el?.dataset.state === "saving") void showSaved(el); });
    return true;
  }
  async function showSaved(el) {
    const n = ++saveSeq;
    savingWrites++;
    el.dataset.state = "saving";
    el.textContent = "Saving…";
    try {
      await backing?.flush?.();
    } catch {}
    savingWrites = Math.max(0, savingWrites - 1);
    if (n !== saveSeq || !el.isConnected) return;
    const e = backing?.error?.();
    if (e) {
      el.dataset.state = "notsaved";
      el.textContent = "Not saved: " + (e.message ?? e);
    } else {
      el.dataset.state = storedSavedState();
      el.textContent = storedSavedText();
      whenReleased("py-versions", refreshVersions);
    }
  }
  function showInputSaveState(el) {
    if (!el) return;
    const s = st();
    const err = backing?.error?.();
    if (s.readOnly()) {
      el.dataset.state = "readonly";
      const msg = s.problem();
      el.textContent = msg ? (/^Not saved\b/i.test(msg) ? msg : "Not saved: " + msg) : "Not saved in this tab";
      return;
    }
    const problem = err?.message ?? s.problem();
    if (problem) {
      el.dataset.state = "notsaved";
      el.textContent = /^Not saved\b/i.test(problem) ? problem : "Not saved: " + problem;
      return;
    }
    el.dataset.state = "saving";
    el.textContent = "Saving…";
  }
  function saveNow(id, code, kind = "autosave") {
    const s = st();
    const ok = s.save(id, code, kind);
    const el = document.getElementById("pySaved");
    if (!el) return ok;
    if (s.readOnly() || (!ok && s.problem())) {
      el.dataset.state = s.readOnly() ? "readonly" : "notsaved";
      const msg = s.problem() ?? (s.readOnly() ? "Not saved in this tab" : "Not saved");
      el.textContent = /^Not saved\b/i.test(msg) ? msg : "Not saved: " + msg;
    } else showSaved(el);
    return ok;
  }

  // Save a pending 500 ms autosave and wait for IndexedDB writes. Used before
  // exports/previews so a global backup never silently misses typed code.
  function flushAutosavePending() {
    if (!timer && !pendingEdit) return;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    const edit = pendingEdit;
    pendingEdit = null;
    if (!edit || st().readOnly()) return;
    const s = st();
    const ta = document.getElementById("pyCode");
    const saved = document.getElementById("pySaved");
    if (edit.project !== undefined) {
      const r = s.saveProjectFile(edit.project, edit.path, edit.value, "autosave");
      if (ta && saved && ta.dataset.project === edit.project && ta.dataset.path === edit.path) {
        if (r.ok) showSaved(saved);
        else {
          saved.dataset.state = s.readOnly() ? "readonly" : "notsaved";
          saved.textContent = "Not saved: " + r.why;
        }
      }
      if (!r.ok) throw Error(r.why ?? s.problem() ?? "Project file could not be saved before this operation.");
      return;
    }
    const ok = s.save(edit.exerciseId, edit.value, "autosave");
    if (ta && saved && ta.dataset.exercise === edit.exerciseId) {
      if (!ok && s.problem()) {
        saved.dataset.state = s.readOnly() ? "readonly" : "notsaved";
        const msg = s.problem();
        saved.textContent = s.readOnly() || /^Not saved\b/i.test(msg) ? msg : "Not saved: " + msg;
      } else showSaved(saved);
    }
    if (!ok && s.problem()) throw Error(s.problem());
  }
  async function flushPending() {
    await prepare();
    flushAutosavePending();
    await backing?.flush?.();
    if (backing?.error?.()) throw Error(backing.error().message ?? String(backing.error()));
    const s = st();
    if (s.readOnly() && /could not be read/i.test(s.problem() ?? "")) throw Error(s.problem());
    if (s.problem() && !s.readOnly()) throw Error(s.problem());
    return true;
  }
  async function exportNativeBackup(at = new Date().toISOString()) {
    await flushPending();
    return structuredClone(exportBackup(st(), at));
  }
  async function exportCompleteBackup(at = new Date().toISOString()) {
    await prepare();
    const health = currentHealth();
    if (!health.primaryAvailable || health.completeness !== "complete") {
      throw Error("Python storage is not confirmed complete (" + (health.reason || "IndexedDB is unavailable") + "). A complete global version 2 backup was not produced.");
    }
    if (!ctx.writable() || st().readOnly()) {
      throw Error("Python saving is disabled in this tab (read-only or another tab active). A complete global version 2 backup requires the active writable tab; no complete backup was produced.");
    }
    await flushPending();
    const s = st();
    if (!ctx.writable() || s.readOnly() || s.problem() || backing?.error?.() || timer || pendingEdit) {
      const why = backing?.error?.()?.message ?? s.problem() ?? "a pending Python draft or save is not confirmed";
      throw Error("Python storage is not in a confirmed state (" + why + "). A complete global version 2 backup was not produced.");
    }
    return structuredClone(exportBackup(s, at));
  }
  async function dataSnapshot() {
    await prepare();
    const s = st();
    if (s.readOnly() && /could not be read/i.test(s.problem() ?? "")) throw Error(s.problem());
    return structuredClone(s.data);
  }
  // Read-only Today summary: also exposes storage/degraded states so Today
  // never presents an unreadable/unopened Python storage as empty.
  async function todaySummary() {
    await prepare();
    const s = st();
    const problem = s.problem() ?? null;
    const readOnly = Boolean(s.readOnly());
    const unreadable = Boolean(problem && (!readOnly || /could not be read/i.test(problem)));
    const fallback = backing?.report?.mode === "localstorage" ? storageNotice || backing.report.reason || "Python primary storage could not be opened." : null;
    const health = storageHealth(backing, s);
    const error = unreadable ? problem : backing?.error?.()?.message ?? fallback ?? (health.completeness === "unresolved" ? health.reason || "An older local Python copy is not reconciled." : null);
    return {
      data: structuredClone(s.data),
      readOnly,
      problem,
      error,
      storageNotice: storageNotice ?? null,
      primaryAvailable: health.primaryAvailable,
      completeness: health.completeness,
      completeBackupPossible: health.completeBackupPossible,
      fallback: health.fallback,
      fallbackKind: health.fallbackKind,
      storage: health,
    };
  }
  const applyBackupText = (text) => savedOrUndone((s) => mergeBackup(s, text));
  // A large write, announced only once the browser has it on disk.
  async function savedOrUndone(write) {
    await prepare();
    const s = st();
    if (!ctx.writable() || s.readOnly()) throw Error("Python saving is disabled in this tab (read-only or another tab active).");
    flushAutosavePending();
    await backing?.flush?.();
    if (backing?.error?.()) throw Error(backing.error().message ?? String(backing.error()));
    if (s.problem() && !s.readOnly()) throw Error(s.problem());
    const before = structuredClone(s.data);
    let mutated = false;
    try {
      const report = write(s);
      mutated = true;
      await backing?.flush?.();
      if (backing?.error?.()) throw Error(backing.error().message ?? String(backing.error()));
      if (s.problem()) throw Error(s.problem());
      return report;
    } catch (e) {
      // The failed IndexedDB transaction leaves the persisted save untouched;
      // restore the in-memory copy so the screen does not show unsaved data.
      if (mutated) {
        try {
          s.replace(before);
        } catch {}
      }
      throw Error(e?.message ?? String(e));
    }
  }

  function download(name, blob) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }



  // ---------- Python Reviews v1 ----------
  // Pick a skill, get a DIFFERENT activity than the ones already passed on
  // your own, start from its starting code (never your saved program).
  // Optional, no schedule, no penalty.
  const reviewing = {}; // exercise id → skill, for this page visit
  function reviewsPage() {
    const s = st();
    const ev = pythonEvidence(s.data, exerciseById);
    const seen = new Set((s.data.help ?? []).filter((h) => h.type === "solution").map((h) => h.exerciseId));
    const near = practisedFirst(exerciseById, s.data.attempts, (x) => moduleOf(x)?.id);
    const rows = Object.entries(PYTHON_SKILLS)
      .filter(([id]) => ev[id].status !== "none")
      .map(([id, sk]) => {
        const e = ev[id];
        const plan = reviewPlan(id, ev, near.exercises, Date.now(), PY_POLICY, seen);
        const pick = plan.candidates[0];
        return `<div class="section"><h2>${esc(sk.label)}</h2>
<p class="tiny"><span class="tag">${esc(STATUS_LABELS[e.status])}</span> First success: ${esc(e.firstSuccess ? `${exerciseById[e.firstSuccess.exerciseId]?.title ?? e.firstSuccess.exerciseId} (${longDate(e.firstSuccess.at)}, ${e.firstSuccess.level === "independent" ? "on your own" : "with help"})` : "—")} · On new data: ${e.generalisations} · Reviews passed: ${e.reviews} · Activities for this skill: ${plan.activities}</p>
<p class="muted">${esc(plan.message)}</p>
${pick ? `<div class="actions">${btn("Review with: " + pick.title, "py-revstart-" + pick.id + "|" + id)}</div>${near.known(pick.id) ? "" : `<p class="tiny muted">It is in “${esc(moduleOf(pick.id)?.title ?? "")}”, a module you have not started: it may use ideas you have not seen yet.</p>`}` : ""}</div>`;
      })
      .join("");
    return `<div class="actions back">${btn("← Python workspace", "py-home")}</div>` +
      heading("PYTHON REVIEWS", "Consolidate a skill", "Optional, whenever you like: no schedule, no streak, nothing lost if you skip. A review uses another activity than the ones you already passed, starting from its starting code.") +
      unresolvedNotice(ev) +
      (reviewRefused ? `<p class="notice" id="pyReviewRefused" role="alert" tabindex="-1">Your last code could not be saved, so the review did not start and nothing was replaced.</p>` : "") +
      (rows || `<p class="muted">Pass a few tests first: skills appear here once you have shown them.</p>`) +
      `<p class="tiny muted">Retention needs success on your own on two different activities, at least ${PY_POLICY.retentionDays} days apart. Redoing the same exercise — even after a reset and a week — tests memory of that exercise, so it never counts as retention. Policy v${PY_POLICY.version}.</p>`;
  }
  let reviewRefused = false;
  async function startReview(arg) {
    const [exId, skill] = arg.split("|");
    const ex = exerciseById[exId];
    if (!ex || !PYTHON_SKILLS[skill]) return;
    // The code of this exercise is replaced: first, it must really be saved.
    await backing?.flush?.();
    reviewRefused = storageBroken();
    if (reviewRefused) return ctx.go("python:reviews", "#pyReviewRefused");
    reviewing[exId] = skill;
    // Never reuse the saved program: start from the starting code (the old
    // code stays in the history, as for any reset).
    const s = st();
    if (ex.kind !== "questions" && s.code(exId) !== undefined && s.code(exId) !== ex.starter) {
      s.save(exId, ex.starter, "reset");
      editRevision++;
    }
    if (view[exId]) view[exId].confirmReset = false;
    return ctx.go("python:" + exId, "#pyTitle");
  }

  // ---------- Optional CodeMirror editor (projects; tranche 5, lot D) ----------
  // Off by default. The textarea stays in the page as the source of truth
  // (saving, running) and as the fallback if the bundle cannot load.
  const EDITOR_PREF = "skilltrail.academy.prefs.pyeditor";
  const editorPref = () => {
    try {
      return localStorage.getItem(EDITOR_PREF) === "codemirror";
    } catch {
      return false;
    }
  };
  let editor = null;
  let editorModule = null;
  async function mountEditor() {
    const ta = document.getElementById("pyCode");
    if (!ta?.dataset.project || !editorPref()) return;
    editor?.destroy();
    editor = null;
    try {
      editorModule ??= await import("../vendor/codemirror/codemirror.bundle.mjs");
    } catch {
      const note = document.getElementById("pyEditorNote");
      if (note) note.textContent = "CodeMirror could not be loaded here; the simple editor is used.";
      return;
    }
    if (document.getElementById("pyCode") !== ta) return; // the page changed meanwhile
    const host = document.createElement("div");
    host.className = "cm-host";
    ta.before(host);
    const typing = document.activeElement === ta && { anchor: ta.selectionStart, head: ta.selectionEnd };
    ta.hidden = true;
    editor = editorModule.createEditor({
      parent: host,
      doc: ta.value,
      label: ta.getAttribute("aria-label") + " (code editor)",
      readOnly: st().readOnly(),
      onChange: (v) => {
        ta.value = v;
        input(ta);
      },
      onRun: () => runProject(false),
    });
    if (typing) editor.view.dispatch({ selection: typing }), editor.focus(); // it arrived while the learner was writing
    document.getElementById("pyKeys").textContent = "Tab indents · Shift+Tab unindents · Ctrl/⌘+F searches · Ctrl/⌘+Enter runs · Esc then Tab leaves the editor";
  }

  // ---------- Multi-file projects ----------
  // A project is a few files with one entry point, run together under
  // /project. Only the open project's files go to the runner.
  const pj = { id: null, path: null, confirmDelete: null, message: "" };
  const TEMPLATES = {
    empty: {
      label: "Empty project",
      entry: "main.py",
      files: {
        "main.py": 'from helpers import greet\n\nif __name__ == "__main__":\n    print(greet("Skilltrail"))\n',
        "helpers.py": 'def greet(name):\n    return f"Hello, {name}!"\n',
        "tests/test_helpers.py": 'from helpers import greet\n\n\ndef test_greet():\n    """greet() puts the name in the sentence"""\n    assert greet("Ana") == "Hello, Ana!"\n',
        "README.md": "# My project\n\nRun: `python main.py`. Tests: `python -m pytest`.\n",
      },
    },
    ...PROJECT_TEMPLATES,
    ...PRACTICE_TEMPLATES,
  };
  const slug = (t) => t.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

  // The projects already prepared: read what it is before anything is created.
  const guideTitle = (key) => TEMPLATES[key].label.replace(/^Project \d+ — /, "");
  const mineFrom = (key) => st().projects().filter((p) => p.template === key); // latest first
  const stateOf = (p) => projectState(TEMPLATES[p.template], (path) => p.files[path] && headOf(p.files[path]), st().review(p.id)?.checked);
  // What is left before the project counts as finished, under the self-assessment.
  function finishText(p) {
    const { left } = stateOf(p);
    return left.length ? `This project counts as finished once this is done: ${left.join(", ")}.` : "✓ Finished, by your own assessment. Take it home with “Export (.zip)”.";
  }
  function guideHtml(key) {
    const t = TEMPLATES[key], n = MODULES.findIndex((m) => m.id === PROJECT_AFTER[key]);
    const mine = mineFrom(key)[0];
    const { files, written, finished } = mine ? stateOf(mine) : projectState(t, (path) => t.files[path]);
    return `<details class="pydocs guide" id="guide-${key}"${pj.guide === key ? " open" : ""}><summary><strong>${esc(guideTitle(key))}</strong><span class="tiny muted">${finished ? "✓ Finished, by your own assessment" : mine ? `Started · ${written} of ${count(files.length, "file")} written` : `After Module ${n}: ${esc(MODULES[n].title)}`}</span><span class="small">${esc(PROJECT_GOALS[key])}</span></summary>
<p>${count(files.length, "file")} to write${writtenAnswer(t) ? ", then your conclusions in a few lines" : ""}. The rest is ready: data, tests and a model answer to compare with.${mine ? "" : " Nothing is created before you start."}</p>
<div class="actions">${btn(mine ? "Continue" : "Start this project", "py-pjguide-" + key, !mine)}</div>${pj.notStarted?.key === key ? `<p class="tiny" role="alert">${esc(pj.notStarted.why)}</p>` : ""}
<h3>Instructions</h3>${instructionsHtml(t.files["README.md"])}</details>`;
  }
  function guideLinks(module) {
    const keys = Object.keys(PROJECT_AFTER).filter((key) => PROJECT_AFTER[key] === module);
    if (!keys.length) return "";
    return `<div class="guide-links"><p class="small muted">Then, ${keys.length === 1 ? "a guided project" : "guided projects"}:</p><ul class="atlas-path">${keys.map((key) => `<li><button type="button" data-action="py-pjshow-${key}"><span>${esc(guideTitle(key))}</span><span class="tiny muted">${mineFrom(key).some((p) => stateOf(p).finished) ? "✓ Finished" : mineFrom(key).length ? "Started" : "›"}</span></button></li>`).join("")}</ul></div>`;
  }

  function projectsPage() {
    const s = st();
    const list = s.projects();
    return `<div class="actions back">${btn("← Python workspace", "py-home")}</div>` +
      heading("PYTHON PROJECTS", "Your projects", "Several files, one entry point, your own tests. Saved on this device with their history.") +
      (s.problem() ? `<p class="notice" role="alert">${esc(s.problem())}</p>` : "") +
      `<div class="section"><div class="rows">${list.length ? list.map((p) => `<button class="listrow" data-action="py-pjopen-${esc(p.id)}"><span class="grow"><strong>${esc(p.id)}</strong><small>${count(Object.keys(p.files).length, "file")} · runs ${esc(p.entry)}${TEMPLATES[p.template]?.grid && stateOf(p).finished ? " · finished" : ""}</small></span><span aria-hidden="true">›</span></button>`).join("") : `<p class="muted">No project yet.</p>`}</div></div>` +
      `<div class="section" id="pyGuides"><h2>Guided projects</h2><p class="muted">A question to answer, several files, tests that tell you where you are. Open one to read what it asks.</p>${Object.keys(PROJECT_AFTER).map(guideHtml).join("")}</div>` +
      `<div class="section"><h2>New project</h2><p class="muted">For your own idea, or a second copy of a guided project.</p><div class="actions"><label>Name <input id="pyNewName" maxlength="40" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="campaign-report"></label><label>Start from <select id="pyNewTemplate">${Object.entries(TEMPLATES).map(([k, t]) => `<option value="${k}">${esc(t.label)}</option>`).join("")}</select></label>${btn("Create", "py-pjnew", true)}</div><p class="tiny" id="pyProjectResult" role="status">${esc(pj.message)}</p></div>` +
      `<div class="section"><h2>Import a project</h2><p class="tiny muted">A .zip of text files (.py, .csv, .json, .txt, .html, .md), at most ${PROJECT_LIMITS.files} files. Archives that point outside the project, contain links, or unpack to more than ${PROJECT_LIMITS.totalChars / 1e6} MB are refused.</p><label class="btn">Import a .zip <input type="file" id="pyProjectImport" accept=".zip,application/zip" hidden></label></div>` +
      `<div class="section"><h2>Editor</h2><label class="check"><input type="checkbox" id="pyEditorPref"${editorPref() ? " checked" : ""}> Use CodeMirror in projects (beta): syntax colours, line numbers, search. About 135 kB more, loaded only when this is on.</label><p class="tiny muted" id="pyEditorNote">The simple editor stays available: untick to go back.</p></div>`;
  }

  function projectPage(id) {
    const s = st();
    const p = s.project(id);
    if (!p) return projectsPage();
    if (pj.id !== id) Object.assign(pj, { id, path: p.entry, confirmDelete: null });
    if (!p.files[pj.path]) pj.path = p.entry;
    const f = p.files[pj.path];
    const paths = Object.keys(p.files).sort((a, b) => (a === p.entry ? -1 : b === p.entry ? 1 : a.localeCompare(b)));
    const failed = s.readOnly() ? null : s.problem() ?? backing?.error?.()?.message;
    const saving = !pj.message && showSavingAgain();
    return `<div class="actions back">${btn("← Your projects", "py-projects")}</div>
<div class="pyws ws" id="pyWorkspace" data-pane="${esc(pyPane)}" data-lab="python" data-run-state="${esc(currentRunPhase())}">
 <header class="ws-head">
  <div class="pos"><span class="eyebrow">PROJECT</span></div>
  <h1 id="pyTitle">${esc(p.id)}</h1>
  <span class="spacer"></span>
  ${wsActionsHtml("Check my tests", "py-pjrun", "py-pjtest")}
 </header>
 ${wsPanesHtml()}
 <section class="ws-brief pybrief" aria-labelledby="pyTitle">
  ${projectBrief(p)}
  <h2>Files</h2>
  <div class="rows pyfiles" role="list">${paths.map((x) => `<div role="listitem" class="between"><button class="linkish${x === pj.path ? " current" : ""}" data-action="py-pjfile-${esc(x)}" aria-current="${x === pj.path}">${esc(x)}</button><span class="tiny muted">${x === p.entry ? "entry point" : esc(p.files[x].type)}</span></div>`).join("")}</div>
  <div class="actions"><label class="tiny">New file <input id="pyNewFile" maxlength="120" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="cleaner.py, data/x.csv, tests/test_x.py"></label>${btn("Add", "py-pjadd")}</div>
  ${p.deleted?.length ? `<details class="pydocs"><summary>Deleted files (${p.deleted.length})</summary>${p.deleted.map((d, i) => `<p class="between"><span>${esc(d.path)} <span class="tiny muted">${longTime(d.at)}</span></span>${btn("Restore", "py-pjrestore-" + i)}</p>`).join("")}</details>` : ""}
  <details class="pydocs"><summary>History of ${esc(pj.path)}</summary><div id="pyVersionList">${projectVersionsHtml(f)}</div></details>
  <p class="tiny muted">Your test files (test_*.py, tests/…) run with Skilltrail's small test runner: test_ functions and assert, no pytest fixtures. The export runs with pytest on your computer.</p>
 </section>
 <section class="ws-main pyeditor" aria-label="Code">
  <div class="between"><span class="pyfile">${esc(pj.path)}</span><span class="tiny muted" id="pySaved" role="status" data-state="${s.readOnly() ? "readonly" : failed ? "notsaved" : saving ? "saving" : storedSavedState()}">${esc((failed && pj.message !== NOT_REPLACED ? "Not saved: " + failed.replace(/^Not saved:?\s*/i, "") : pj.message) || (s.readOnly() ? "Not saved in this tab" : saving ? "Saving…" : storedSavedText()))}</span></div>
  <textarea id="pyCode" data-project="${esc(p.id)}" data-path="${esc(pj.path)}" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" wrap="off" aria-label="${esc(pj.path)}" aria-describedby="pyKeys">${esc(headOf(f))}</textarea>
  <p class="tiny muted" id="pyKeys">Tab indents · Shift+Tab unindents · Run ${esc(p.entry)} with Ctrl/⌘+Enter or the Run button · Esc then Tab leaves the editor</p>
  <div class="actions">
   ${btn("Export (.zip)", "py-pjzip")}
   ${f.type === "python" && pj.path !== p.entry ? btn("Make this the entry point", "py-pjentry-" + pj.path) : ""}
   ${pj.path === p.entry ? "" : pj.confirmDelete === pj.path ? `<span class="pyconfirm">Delete ${esc(pj.path)}? It stays in “Deleted files”. ${btn("Yes, delete", "py-pjdelyes-" + pj.path)} ${btn("Cancel", "py-pjdelno")}</span>` : btn("Delete…", "py-pjdel-" + pj.path)}
  </div>
 </section>
 <section class="ws-out pyresults" aria-label="Results">
  <div class="ws-statusrow">
   <p class="tag" id="pyStatus" role="status" data-runs="${runsFinished}">${esc(runnerLine())}</p>
   <div id="pyResult" class="ws-result neutral" role="status" aria-live="polite" data-result="none" hidden></div>
  </div>
  <div class="ws-outcols">
   <div><div id="pyExplain" aria-live="polite"></div><h2>Console</h2><pre id="pyConsole" class="pyconsole" tabindex="0" role="region" aria-label="Program output"></pre><div id="pyFigures"></div><div id="pyWritten"></div></div>
   <div><h2>Your tests</h2><ul id="pyTests" class="pytests"><li class="muted">Not run yet.</li></ul></div>
  </div>
  ${templateReview(p)}
 </section>
</div>`;
  }

  // What to do, for a project made from a template.
  function projectBrief(p) {
    const t = p.template && TEMPLATES[p.template];
    if (!t || !PROJECT_GOALS[p.template]) return "";
    const files = filesToWrite(t, (path) => p.files[path] && headOf(p.files[path]));
    const answer = writtenAnswer(t);
    const open = (path, action) => (p.files[path] ? btn("Open " + path, action) : `<span>${esc(path)}</span>`);
    return `<div class="pytodo" id="pyTodo"><h2>What to do</h2><p>${esc(PROJECT_GOALS[p.template])}</p>
<ol>
 <li>Write the missing code:<ul>${files.map((f) => `<li data-todo="${f.state === "written" ? "done" : "open"}">${open(f.path, "py-pjtodo-" + f.path)} <span class="tiny muted">${f.state}</span></li>`).join("")}</ul></li>
 <li>Use “Check my tests” after each function.</li>
 <li>When they pass, use Run and read the report in the console.</li>
 ${answer ? `<li>Write your conclusions:<ul><li>${open(answer, "py-pjtodo-" + answer)}</li></ul></li>` : ""}
 <li>Compare with the self-assessment, under the console.</li>
</ol>
<details class="pydocs" id="pyInstructions"><summary>Full instructions and rules</summary>${instructionsHtml(t.files["README.md"])}</details></div>`;
  }

  // Template projects with a review grid (Project 2): self-assessment, then a
  // model answer on request. Neither is a score; the model is one good answer.
  function templateReview(p) {
    const t = p.template && TEMPLATES[p.template];
    if (!t?.grid) return "";
    const checked = new Set(st().review(p.id)?.checked ?? []);
    return `<h2>Self-assessment</h2><p class="tiny muted">Tick what your project really does. Recommendations are not scored automatically: this grid and the model answer help you judge them.</p>
<form id="pyGrid" data-project="${esc(p.id)}">${t.grid.map((g, i) => `<label class="check"><input type="checkbox" value="${i}"${checked.has(i) ? " checked" : ""}> ${esc(g)}</label>`).join("")}</form>
<p class="tiny"><span id="pyGridScore">${checked.size}/${t.grid.length}</span> ticked</p>
<p class="small" id="pyGridDone" role="status">${esc(finishText(p))}</p>
<details class="pydocs" id="pyModel"><summary>Show a professional model answer</summary>${t.model.map((m) => `<p>${esc(m)}</p>`).join("")}${Object.entries(t.modelFiles ?? {}).map(([f, code]) => `<p class="tiny"><strong>Model ${esc(f)}</strong></p><pre class="pycode">${esc(code)}</pre>`).join("")}<p class="tiny muted">One good answer among others: yours can differ and be right if it rests on the figures and states its limits.</p></details>`;
  }

  // The files a program wrote exist only in the runner: shown under the console,
  // as text. They are part of the result, not of the project.
  let writtenFiles = [];
  const fileSize = (n) => (n < 1000 ? `${n} bytes` : n < 1e6 ? `${(n / 1000).toFixed(1)} KB` : `${(n / 1e6).toFixed(1)} MB`);
  function writtenHtml(written) {
    writtenFiles = written?.files ?? [];
    if (!writtenFiles.length) return "";
    return `<h2>Files written by this run</h2><p class="tiny muted">They are part of this result, and not saved with the project. The next run writes them again.</p>
${writtenFiles.map((f, i) => (f.text === null ? `<p class="small"><strong>${esc(f.path)}</strong> <span class="tiny muted">${fileSize(f.size)}. Too long, or not a text: export the project and run it on your computer to open this file.</span></p>` : `<details class="pydocs"><summary>${esc(f.path)} <span class="tiny muted">${fileSize(f.size)}</span></summary><pre class="pycode" tabindex="0" role="region" aria-label="${esc(f.path)}">${esc(f.text)}</pre><button type="button" class="btn" data-action="py-pjwritten-${i}">Download ${esc(f.path.split("/").at(-1))}</button></details>`)).join("")}${written.more ? `<p class="tiny muted">${written.more} more not shown.</p>` : ""}`;
  }

  function saveProjectNow(kind = "autosave") {
    const el = document.getElementById("pyCode");
    if (!el?.dataset.project) return true;
    // This save holds what was waiting: a late one would undo what comes next.
    if (pendingEdit && pendingEdit.project === el.dataset.project && pendingEdit.path === el.dataset.path) {
      clearTimeout(timer);
      timer = pendingEdit = null;
    }
    const r = st().saveProjectFile(el.dataset.project, el.dataset.path, el.value, kind);
    const saved = document.getElementById("pySaved");
    if (saved) {
      if (r.ok) showSaved(saved);
      else {
        saved.dataset.state = st().readOnly() ? "readonly" : "notsaved";
        saved.textContent = "Not saved: " + r.why;
      }
    }
    return r.ok;
  }

  // QA-006: saving a project is asynchronous (IndexedDB). Before telling the
  // learner anything about their files, confirm the real persistence state:
  // the synchronous store result is only provisional; an async write can
  // still fail, a pending write is not yet confirmed, and a read-only tab
  // never persists its edits.
  function saveProjectForRun(kind = "autosave") {
    const el = document.getElementById("pyCode");
    const savedEl = document.getElementById("pySaved");
    const s = st();
    if (!el?.dataset.project) return { state: "failed", done: Promise.resolve("failed") };
    const r = s.saveProjectFile(el.dataset.project, el.dataset.path, el.value, kind);
    if (!r.ok) {
      const state = s.readOnly() ? "readonly" : "failed";
      if (savedEl) {
        savedEl.dataset.state = state === "readonly" ? "readonly" : "notsaved";
        savedEl.textContent = "Not saved: " + r.why;
      }
      return { state, done: Promise.resolve(state) };
    }
    const n = ++saveSeq;
    if (savedEl) {
      savedEl.dataset.state = "saving";
      savedEl.textContent = "Saving…";
    }
    const record = { state: "pending" };
    savingWrites++;
    record.done = Promise.resolve()
      .then(() => backing?.flush?.())
      .catch(() => {})
      .then(() => {
        savingWrites = Math.max(0, savingWrites - 1);
        const e = backing?.error?.();
        let state;
        if (e) {
          state = "failed";
          if (savedEl && n === saveSeq && savedEl.isConnected) {
            savedEl.dataset.state = "notsaved";
            savedEl.textContent = "Not saved: " + (e.message ?? e);
          }
        } else if (s.readOnly() || s.problem()) {
          state = s.readOnly() ? "readonly" : "failed";
          if (savedEl && n === saveSeq && savedEl.isConnected) {
            savedEl.dataset.state = s.readOnly() ? "readonly" : "notsaved";
            savedEl.textContent = s.readOnly() ? "Not saved in this tab" : "Not saved: " + s.problem();
          }
        } else {
          state = "saved";
          if (savedEl && n === saveSeq && savedEl.isConnected) {
            savedEl.dataset.state = "saved";
            savedEl.textContent = "Saved on this device";
          }
          whenReleased("py-versions", refreshVersions);
        }
        record.state = state;
        return state;
      });
    return record;
  }

  const STALE_RUNNER_PREFIX = "The Python runner refused this project (bad project file). If this is the first run after an update, an older cached Runner may still be active; if not, the Runner itself refused a file.";
  const STALE_RUNNER_SAVE_TEXT = Object.freeze({
    saved: " The code from this run was saved on this device. Reload the page once to try the updated Runner. If it still fails after reloading, keep this message (bad project file) and check the project file types and paths.",
    pending: " Saving the code from this run… Do not reload yet. Wait for the editor to confirm the save; if saving fails, Export (.zip) protects only the current unsaved file in the editor, not earlier unsaved edits in other files.",
    readonly: " This tab is read-only, so the code from this run is not saved on this device. If you need to reload the page, Export (.zip) first: it protects only the current unsaved file in the editor, not earlier unsaved edits in other files. If it still fails after a reload, keep this message (bad project file) and check the project file types and paths.",
    failed: " The code from this run is not saved on this device. If you need to reload the page, Export (.zip) first: it protects only the current unsaved file in the editor, not earlier unsaved edits in other files. If it still fails after a reload, keep this message (bad project file) and check the project file types and paths.",
  });
  const staleRunnerMessage = (state) => STALE_RUNNER_PREFIX + (STALE_RUNNER_SAVE_TEXT[state] ?? STALE_RUNNER_SAVE_TEXT.failed);
  const STALE_RUNNER_TEST_TEXT = Object.freeze({
    saved: "The tests did not run: the Runner refused the project. The code from this run was saved on this device: reload the page once to try the updated Runner.",
    pending: "The tests did not run: the Runner refused the project. Saving the code from this run… Do not reload yet; wait for the editor to confirm the save.",
    readonly: "The tests did not run: the Runner refused the project. This tab is read-only, so the code from this run is not saved on this device; Export (.zip) protects only the current unsaved file in the editor, not earlier unsaved edits in other files.",
    failed: "The tests did not run: the Runner refused the project. The code from this run is not saved on this device; Export (.zip) protects only the current unsaved file in the editor, not earlier unsaved edits in other files.",
  });
  const STALE_RUNNER_EDITED_STATUS = "You edited the project after this run was refused (bad project file). The code executed by that run is separate from your newer edits; the previous reload advice no longer applies. Run the project again for an up-to-date result.";
  const STALE_RUNNER_EDITED_TESTS = "You edited the project after these tests were refused. The previous reload advice no longer applies; run the tests again for an up-to-date result.";
  let rejectionSeq = 0;

  // QA-006 review 03: any newer edit invalidates the refusal message's reload
  // advice and blocks the old save confirmation from applying to the new text.
  // The editor's own save indicator remains responsible for later edits.
  function invalidateRejectionAfterEdit() {
    const el = document.getElementById("pyStatus");
    if (!el?.dataset.rejectionToken) return;
    const wasTests = el.dataset.rejectionTests === "1";
    delete el.dataset.rejectionToken;
    delete el.dataset.saveState;
    delete el.dataset.rejectionTests;
    el.textContent = STALE_RUNNER_EDITED_STATUS;
    if (wasTests) {
      const testsEl = document.getElementById("pyTests");
      if (testsEl) testsEl.innerHTML = `<li class="muted">${esc(STALE_RUNNER_EDITED_TESTS)}</li>`;
    }
  }

  async function runProject(withTests) {
    if (running || operationPending || !pj.id) return;
    const token = ++opSeq;
    activeOp = token;
    operationKind = withTests ? "check" : "run";
    operationPending = true;
    operationCancelled = false;
    clientRunActive = false;
    runPhase = "loading";
    resetResult();
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    pendingEdit = null;
    const statusEl = document.getElementById("pyStatus");
    if (statusEl) {
      delete statusEl.dataset.rejectionToken;
      delete statusEl.dataset.saveState;
      delete statusEl.dataset.rejectionTests;
    }
    const save = saveProjectForRun(withTests ? "test" : "run");
    const p = st().project(pj.id);
    const launch = captureProjectLaunch(pj.id, pj.path);
    resetOutputQueue();
    outputGuard = () => activeOp === token && launchStillCurrent(launch);
    const runRevision = launch.revision;
    const done = () => { finishRuns(); syncRunUi(); };
    syncRunUi();
    if (!(await ensureRunner())) {
      if (activeOp !== token) return;
      operationPending = false;
      operationKind = null;
      activeOp = 0;
      runPhase = runnerState === "failed" ? "error" : "unavailable";
      done();
      return;
    }
    if (activeOp !== token) return;
    if (operationCancelled) {
      operationPending = false;
      operationKind = null;
      running = false;
      activeOp = 0;
      runPhase = "stopped";
      setStatus("Stopped — your files are kept.");
      showResult("neutral", "Stopped by you — not evaluated", "Nothing ran; your project files are kept.");
      done();
      return;
    }
    if (!launchStillCurrent(launch)) {
      operationPending = false;
      operationKind = null;
      activeOp = 0;
      runPhase = "stale";
      discardStaleResult(launch, withTests);
      syncRunUi();
      if (launchActivityMatches(launch)) finishRuns();
      return;
    }
    running = true;
    operationPending = false;
    runPhase = withTests ? "checking" : "running";
    syncRunUi();
    if (typeof innerWidth === "number" && innerWidth <= 900) setPyPane("out");
    document.getElementById("pyConsole").textContent = "";
    document.getElementById("pyExplain").textContent = "";
    document.getElementById("pyFigures").textContent = "";
    setStatus(withTests ? "Running your tests…" : `Running ${p.entry}…`);
    pending = [];
    document.getElementById("pyWritten").textContent = "";
    const files = runFiles(p);
    clientRunActive = true;
    const r = await client.run(files.find((x) => x.path === p.entry).text, { timeoutMs: 20000, project: { entry: p.entry, files, ...(withTests ? { runTests: true } : {}) }, onOutput: (kind, text) => { if (activeOp === token) out(kind, text); } });
    clientRunActive = false;
    running = false;
    operationKind = null;
    if (activeOp !== token) return;
    if (!launchStillCurrent(launch)) {
      activeOp = 0;
      runPhase = "stale";
      discardStaleResult(launch, withTests);
      syncRunUi();
      if (launchActivityMatches(launch)) finishRuns();
      return;
    }
    if (operationCancelled && r.type !== "stopped") {
      activeOp = 0;
      runPhase = "stopped";
      setStatus("Stopped — your files are kept.");
      showResult("neutral", "Stopped by you — not evaluated", "Nothing was recorded as evidence; your project files are kept.");
      done();
      return;
    }
    flushOut();
    const secs = ((r.wallMs ?? 0) / 1000).toFixed(2);
    if (r.type === "rejected") {
      activeOp = 0;
      // A "bad project file" rejection of an inert .html project can come
      // from an older cached Runner just after an update, but not always:
      // keep the cache explanation provisional (QA-005) and never promise a
      // reload until the actual persistence state is known (QA-006).
      const possibleOldRunner = r.message === "bad project file" && files.some((f) => f.path.toLowerCase().endsWith(".html"));
      if (possibleOldRunner && editRevision !== runRevision) {
        setStatus(STALE_RUNNER_EDITED_STATUS);
        if (withTests) {
          const testsEl = document.getElementById("pyTests");
          if (testsEl) testsEl.innerHTML = `<li class="muted">${esc(STALE_RUNNER_EDITED_TESTS)}</li>`;
        }
      } else if (possibleOldRunner) {
        const token = String(++rejectionSeq);
        const apply = (state) => {
          const el = document.getElementById("pyStatus");
          if (!el || el.dataset.rejectionToken !== token) return;
          el.dataset.saveState = state;
          el.textContent = staleRunnerMessage(state);
        };
        const applyTests = (state) => {
          const el = document.getElementById("pyStatus");
          if (!withTests || !el || el.dataset.rejectionToken !== token) return;
          const testsEl = document.getElementById("pyTests");
          if (testsEl) testsEl.innerHTML = `<li class="fail">${esc(STALE_RUNNER_TEST_TEXT[state] ?? STALE_RUNNER_TEST_TEXT.failed)}</li>`;
        };
        const el = document.getElementById("pyStatus");
        if (el) {
          el.dataset.rejectionToken = token;
          el.dataset.saveState = save.state;
          el.dataset.rejectionTests = withTests ? "1" : "0";
        }
        apply(save.state);
        applyTests(save.state);
        save.done.then((state) => {
          apply(state);
          applyTests(state);
        });
      } else {
        setStatus("The runner refused this run (" + r.message + ").");
        if (withTests) {
          const el = document.getElementById("pyTests");
          if (el) el.innerHTML = `<li class="fail">The tests did not run: the runner refused this run.</li>`;
        }
      }
      runPhase = "error";
      showResult("neutral", withTests ? "Not evaluated — your tests did not run" : "Not evaluated — the run did not complete", "Nothing was recorded as evidence. Your project files are kept.");
      done();
      return;
    }
    if (r.type === "stopped") {
      const timedOut = /time limit/i.test(r.message || "");
      runPhase = timedOut ? "timeout" : "stopped";
      out("stderr", `\n[${r.message || "Stopped."}]\n`);
      flushOut();
      setStatus("Stopped — your files are kept.");
      showResult("neutral", timedOut ? "Timeout — not evaluated" : "Stopped by you — not evaluated", "Nothing was recorded as evidence; your project files are kept.");
    } else if (r.type === "error") {
      runPhase = "error";
      setStatus(`Stopped on an error (${secs} s)`);
      showExplain(explain(r.out.filter(([k]) => k === "stderr").map(([, t]) => t).join(""), p.entry === "main.py" ? files.find((x) => x.path === p.entry).text : ""));
      showResult("neutral", "Not evaluated — execution error", "Nothing was recorded as evidence; your project files are kept.");
    } else {
      runPhase = "done";
      setStatus(`Finished in ${secs} s`);
      if (!withTests) showResult("neutral", "Run finished — not evaluated", "A run is never evidence. Nothing was added to your practice history; your project files are kept.");
    }
    for (const png of r.figures ?? []) {
      const img = document.createElement("img");
      img.alt = "Chart produced by your code";
      img.src = "data:image/png;base64," + png;
      document.getElementById("pyFigures").append(img);
    }
    if (r.type === "done") document.getElementById("pyWritten").innerHTML = writtenHtml(r.written);
    if (withTests) {
      const el = document.getElementById("pyTests");
      const t = r.tests ?? [];
      const help = { told: new Set() };
      el.innerHTML = t.length
        ? t.map((x) => `<li class="${x.ok ? "pass" : "fail"}"><span>${esc(x.doc)}</span> <span class="tiny muted">${esc(x.file ?? "")}</span>${x.ok ? "" : `<br>${failureHtml(esc, x.message, "", "", help)}`}</li>`).join("") + `<li class="muted tiny">${t.filter((x) => x.ok).length} / ${t.length} passed. These are your own tests: they show what you chose to check, not a grade.</li>`
        : `<li class="muted">No test file found: add a file named test_something.py (or put it in tests/).</li>`;
      if (r.type === "done") {
        const passed = t.filter((x) => x.ok).length;
        showResult("neutral", t.length ? `Own tests finished — ${passed} / ${t.length} passed` : "No test file found — nothing evaluated", "These are your own tests: they show what you chose to check, not a grade or passport evidence.");
      }
    }
    activeOp = 0;
    done();
  }

  function projectRerender(focus = "#pyCode") {
    ctx.go("python:project:" + pj.id, focus);
  }

  async function createProject(name, key, guide = null) {
    pj.notStarted = null;
    const t = { ...(TEMPLATES[key] ?? TEMPLATES.empty), id: TEMPLATES[key]?.grid ? key : null };
    try {
      const data = await loadDataFiles(t.dataFiles);
      if (!document.getElementById("pyGuides")) return; // the learner left while the data was on its way
      st().startProject(name, t.entry, { ...t.files, ...data }, t.id ?? null);
    } catch (e) {
      if (!document.getElementById("pyGuides")) return;
      const why = "Not created: " + e.message;
      if (!guide) return (pj.message = why), ctx.go("python:projects", "#pyNewName");
      pj.guide = guide;
      pj.notStarted = { key: guide, why };
      await ctx.go("python:projects", "#pyTitle");
      return showGuide(document.querySelector(`#guide-${CSS.escape(guide)} summary`));
    }
    pj.message = "";
    pyPane = "brief";
    return ctx.go("python:project:" + name, "#pyTitle");
  }

  // A summary takes the focus by itself: no tabindex, it must stay on the way of the Tab key.
  function showGuide(summary) {
    summary?.focus({ preventScroll: true });
    summary?.scrollIntoView({ block: "start" });
  }

  async function projectClick(verb, arg) {
    const s = st();
    const show = (r, okMessage) => ((pj.message = r.ok ? okMessage : "Not done: " + r.why), projectRerender());
    switch (verb) {
      case "projects":
        pj.message = "";
        pj.guide = pj.notStarted = null;
        return ctx.go("python:projects", "#pyTitle");
      case "pjshow": // from a module or a case: this project, unfolded
        pj.message = "";
        pj.guide = PROJECT_AFTER[arg] ? arg : null;
        pj.notStarted = null;
        await ctx.go("python:projects", "#pyTitle");
        return void showGuide(document.querySelector(`#guide-${CSS.escape(arg)} summary`));
      case "pjguide": {
        if (!PROJECT_AFTER[arg]) return;
        const mine = mineFrom(arg)[0];
        if (mine) return projectClick("pjopen", mine.id);
        let name = arg;
        for (let n = 2; s.project(name); n++) name = `${arg}-${n}`;
        return createProject(name, arg, arg);
      }
      case "pjwritten": {
        const f = writtenFiles[Number(arg)];
        return f && f.text !== null && document.getElementById("pyWritten")?.childElementCount && download(f.path.split("/").at(-1), new Blob([f.text], { type: "application/octet-stream" }));
      }
      case "pjopen":
        pj.message = "";
        pyPane = "brief"; // a project opens on what to do
        return ctx.go("python:project:" + arg, "#pyTitle");
      case "pjnew": {
        const name = slug(document.getElementById("pyNewName")?.value ?? "");
        const key = document.getElementById("pyNewTemplate")?.value;
        if (!name) return (pj.message = "Give the project a name (letters and digits)."), ctx.go("python:projects", "#pyNewName");
        if (s.project(name)) return (pj.message = `A project named ${name} already exists.`), ctx.go("python:projects", "#pyNewName");
        return createProject(name, key);
      }
      case "pjfile":
      case "pjtodo":
        saveProjectNow();
        pyPane = "main"; // on a phone, show the file that was just chosen
        editRevision++;
        Object.assign(pj, { path: arg, confirmDelete: null, message: "" });
        return projectRerender();
      case "pjadd": {
        saveProjectNow();
        const path = (document.getElementById("pyNewFile")?.value ?? "").trim();
        const bad = checkPath(path);
        if (bad) return (pj.message = `“${path}”: ${bad}.`), projectRerender("#pyNewFile");
        const r = s.saveProjectFile(pj.id, path, "", "start");
        if (r.ok) {
          pj.path = path;
          editRevision++;
        }
        return show(r, `${path} added.`);
      }
      case "pjdel":
        pj.confirmDelete = arg;
        return projectRerender('[data-action^="py-pjdelyes"]');
      case "pjdelno":
        pj.confirmDelete = null;
        return projectRerender();
      case "pjdelyes": {
        pj.confirmDelete = null;
        saveProjectNow();
        const r = s.deleteProjectFile(pj.id, arg);
        if (r.ok) editRevision++;
        return show(r, `${arg} moved to “Deleted files”.`);
      }
      case "pjrestore": {
        saveProjectNow();
        const r = s.restoreProjectFile(pj.id, Number(arg));
        if (r.ok) editRevision++;
        return show(r, "File restored.");
      }
      case "pjentry": {
        saveProjectNow();
        const r = s.setProjectEntry(pj.id, arg);
        if (r.ok) editRevision++;
        return show(r, `${arg} is now the entry point.`);
      }
      case "pjrev": {
        const { id, path } = pj;
        const current = document.getElementById("pyCode").value;
        saveProjectNow();
        await backing?.flush?.();
        const editor = document.getElementById("pyCode");
        if (pj.id !== id || pj.path !== path || editor?.value !== current) return;
        if (storageBroken()) {
          pj.message = NOT_REPLACED;
          projectRerender();
          document.getElementById("pyCode").value = current;
          return;
        }
        const r = s.restoreProjectRevision(id, path, arg);
        if (r.ok) editRevision++;
        return show(r, "That version is back on top.");
      }
      case "pjrun":
        return runProject(false);
      case "pjtest":
        return runProject(true);
      case "pjzip": {
        saveProjectNow();
        const p = s.project(pj.id);
        const root = pj.id.replace(/-/g, "_");
        const byPath = new Map(runFiles(p).map((f) => [f.path, f.text]));
        // QA-006: an export is also the proposed way to protect edits that
        // are not persisted yet (read-only tab, pending or failed write), so
        // include the current editor buffer of this project in the archive.
        const ta = document.getElementById("pyCode");
        if (ta?.dataset.project === pj.id && ta.dataset.path) byPath.set(ta.dataset.path, ta.value);
        const files = [...byPath.entries()].map(([path, text]) => [root + "/" + path, text]);
        files.push([root + "/skilltrail-project.json", JSON.stringify({ format: "skilltrail.python.project", version: 2, project: p.id, entry: p.entry, exportedAt: new Date().toISOString(), python: ">=3.10" }, null, 1)]);
        return download(root + ".zip", new Blob([zip(files)], { type: "application/zip" }));
      }
    }
  }

  async function importProject(fileName, bytes) {
    const s = st();
    try {
      const { files, root, skipped, entry: chosen } = await unzipProject(bytes);
      const entry = chosen ?? (files["main.py"] !== undefined ? "main.py" : Object.keys(files).find((p) => p.endsWith(".py") && !/(^|\/)test_/.test(p) && !p.startsWith("tests/")));
      if (!entry) throw Error("No .py file to run in this archive.");
      let name = slug(root || fileName.replace(/\.zip$/i, "")) || "imported";
      for (let i = 2; s.project(name); i++) name = slug(root || "imported").slice(0, 36) + "-" + i;
      await savedOrUndone(() => s.startProject(name, entry, files));
      pj.message = `Imported as ${name}: ${count(Object.keys(files).length, "file")}${skipped.length ? `, ${count(skipped.length, "system file")} skipped` : ""}. Entry point: ${entry}.`;
      return ctx.go("python:project:" + name, "#pyTitle");
    } catch (e) {
      pj.message = "Nothing imported: " + e.message;
      return ctx.go("python:projects", "#pyProjectResult");
    }
  }

  // ---------- Events from the shell ----------
  // Another version comes on screen at once. If the code it replaces could not
  // be saved, that code returns to the screen: it exists nowhere else.
  function replaceCode(ex, next, write, done) {
    if (timer) clearTimeout(timer);
    timer = null;
    pendingEdit = null;
    const current = document.getElementById("pyCode").value;
    saveNow(ex.id, current, "autosave");
    const show = (text, codeFromStore) => {
      rerender(ex, "#pyCode", codeFromStore);
      const tests = document.getElementById("pyTests");
      if (tests) tests.innerHTML = `<li class="muted">${text}</li>`;
    };
    if (storageBroken()) return show(NOT_REPLACED, false);
    write();
    editRevision++;
    if (!running && !operationPending) runPhase = "idle";
    show(done, true);
    void Promise.resolve(backing?.flush?.()).then(() => {
      const editor = document.getElementById("pyCode");
      if (!storageBroken() || editor?.dataset.exercise !== ex.id || editor.value !== next) return;
      st().save(ex.id, current, "autosave");
      editRevision++;
      editor.value = current;
      show(NOT_REPLACED, false);
    });
  }

  function click(action) {
    const [verb, ...rest] = action.slice(3).split("-");
    const arg = rest.join("-");
    const ex = exerciseById[arg];
    if (verb === "projects" || verb.startsWith("pj")) return projectClick(verb, arg);
    if (verb === "reviews") {
      reviewRefused = false;
      return ctx.go("python:reviews", "#pyTitle");
    }
    if (verb === "revstart") return startReview(arg);
    switch (verb) {
      case "home":
        // Save what was just typed first: the page tells where the learner is.
        if (backing) flushAutosavePending();
        return ctx.go("python");
      case "skipfirst":
        return ctx.go("python:" + AFTER_FIRST_LINES, "#pyTitle");
      case "next": {
        const step = pathStep(st());
        return step ? ctx.go("python:" + step.e.id, "#pyTitle") : undefined;
      }
      case "goto":
        return arg === "top" ? focusHeading(document.querySelector("#pyPath h3")) : focusModule(arg);
      case "open":
        if (!ex) return;
        return ctx.go("python:" + ex.id, "#pyTitle");
      case "pane":
        return setPyPane(arg, false);
      case "line":
        return goToLine(Number(rest[0]), rest.slice(1).join("-"));
      case "gohelp":
        setPyPane("brief");
        return focusHeading(document.getElementById("pyHelpTitle"));
      case "run":
        return ex && execute(ex, false);
      case "test":
        return ex && execute(ex, true);
      case "stop":
        if (operationPending) {
          operationCancelled = true;
          runPhase = "stopped";
          setStatus("Stopped — that is not a failure. Your code is kept.");
          showResult("neutral", "Stopped by you — not evaluated", "Nothing was recorded; your draft is kept.");
          syncRunUi();
        } else if (running && !clientRunActive) {
          // Preparation before client.run() (e.g. loadDataFiles): there is no
          // Runner request to interrupt yet, so cancel immediately and make
          // any late resolution of the preparation inert.
          operationCancelled = true;
          running = false;
          operationKind = null;
          activeOp = 0;
          runPhase = "stopped";
          setStatus("Stopped — that is not a failure. Your code is kept.");
          showResult("neutral", "Stopped by you — not evaluated", "Nothing was recorded; your draft is kept.");
          syncRunUi();
          finishRuns();
        } else if (running && clientRunActive) {
          operationCancelled = true;
        }
        client.stop();
        return;
      case "answer":
        return ex && answer(ex);
      case "retry":
        document.getElementById("pyExplain").textContent = "";
        return ensureRunner();
      case "step":
        return tryStep(arg);
      case "hint": {
        const v = view[arg];
        if (!ex || v.hints >= 3) return;
        st().help(ex.id, "hint-" + (v.hints + 1));
        v.hints++;
        return rerender(ex, ".pyhints li:last-child");
      }
      case "solution":
        if (!ex) return;
        st().help(ex.id, "solution");
        view[arg].solution = true;
        return rerender(ex, ".pysolution");
      case "reset":
        view[arg].confirmReset = true;
        return rerender(ex, '[data-action^="py-resetyes"]');
      case "resetno":
        view[arg].confirmReset = false;
        return rerender(ex, '[data-action^="py-reset-"]');
      case "resetyes": {
        view[arg].confirmReset = false;
        return replaceCode(ex, ex.starter, () => st().save(ex.id, ex.starter, "reset"), "Starting code restored. Run the tests to check this version.");
      }
      case "version": {
        const shown = exerciseById[document.getElementById("pyCode")?.dataset.exercise];
        const version = shown && !reviewing[shown.id] && st().revisions(shown.id).find((r) => r.id === arg);
        if (!version) return;
        return replaceCode(shown, version.code, () => st().putBack(shown.id, arg), "Earlier version restored. The one you had is in the history. Run the tests to check this version.");
      }
      case "export":
        return ex && download("main.py", new Blob([document.getElementById("pyCode").value], { type: "text/x-python" }));
      case "zip": {
        if (!ex?.export) return;
        const code = document.getElementById("pyCode").value;
        saveNow(ex.id, code, "run");
        const files = [
          ["utm_cleaner/utm_cleaner.py", code],
          ["utm_cleaner/test_utm_cleaner.py", EXPORT_TESTS],
          ["utm_cleaner/urls.csv", EXPORT_DATA],
          ["utm_cleaner/README.md", EXPORT_README + (code.includes('if __name__ == "__main__"') ? "" : "\nNote: your script has no if __name__ == \"__main__\": block yet, so running it from the command line does nothing.\n")],
          ["utm_cleaner/skilltrail-project.json", JSON.stringify({ format: "skilltrail.python.project", version: 1, project: ex.project, exercise: ex.id, exerciseVersion: ex.version, exportedAt: new Date().toISOString(), python: ">=3.10" }, null, 1)],
        ];
        return download("utm_cleaner.zip", new Blob([zip(files)], { type: "application/zip" }));
      }
      case "backup":
        return exportNativeBackup()
          .then((b) => {
            download(`skilltrail-python-${b.exportedAt.slice(0, 10)}.json`, new Blob([JSON.stringify(b, null, 1)], { type: "application/json" }));
            if (backing?.report?.mode === "localstorage") {
              storageNotice = "Python recovery backup downloaded from older local storage. It is not a confirmed complete backup and may be out of date.";
              ctx.rerender?.();
            }
            ctx.onNativeExportInitiated?.("pythonNative");
          })
          .catch((e) => {
            storageNotice = "Python backup was not exported: " + (e?.message ?? e);
            ctx.rerender?.();
          });
    }
  }
  function rerender(ex, focus, codeFromStore = false) {
    const code = document.getElementById("pyCode")?.value;
    const consoleNodes = codeFromStore ? null : document.getElementById("pyConsole")?.cloneNode(true);
    const resultNode = codeFromStore ? null : document.getElementById("pyResult")?.cloneNode(true);
    const keep = codeFromStore ? [] : ["pyExplain", "pyTests", "pyFigures"].map((id) => document.getElementById(id)?.innerHTML);
    // Answers ticked but not checked yet survive a hint or the solution.
    const ticked = [...document.querySelectorAll("#pyQuestions input:checked")].map((x) => [x.name, x.value]);
    ctx.go("python:" + ex.id, focus);
    for (const [name, value] of ticked) document.querySelector(`#pyQuestions input[name="${name}"][value="${value}"]`).checked = true;
    if (!codeFromStore && code !== undefined) document.getElementById("pyCode").value = code;
    if (consoleNodes) document.getElementById("pyConsole").replaceWith(consoleNodes);
    if (!codeFromStore) {
      ["pyExplain", "pyTests", "pyFigures"].forEach((id, i) => keep[i] !== undefined && (document.getElementById(id).innerHTML = keep[i]));
      if (resultNode) document.getElementById("pyResult")?.replaceWith(resultNode);
    }
    syncRunUi();
  }

  function input(el) {
    if (el.form?.id === "pyGrid") {
      const ticked = [...el.form.querySelectorAll("input:checked")].map((x) => Number(x.value));
      st().saveReview(el.form.dataset.project, ticked);
      document.getElementById("pyGridScore").textContent = `${ticked.length}/${el.form.querySelectorAll("input").length}`;
      const p = st().project(el.form.dataset.project), done = document.getElementById("pyGridDone");
      if (p && done) done.textContent = finishText(p);
      return;
    }
    if (el.id !== "pyCode") return;
    editRevision++;
    // An old async save confirmation must not claim the edited text as saved.
    saveSeq++;
    invalidateRejectionAfterEdit();
    clearTimeout(timer);
    if (el.dataset.project) {
      pendingEdit = { project: el.dataset.project, path: el.dataset.path, value: el.value };
    } else {
      pendingEdit = { exerciseId: el.dataset.exercise, value: el.value };
    }
    markResultStale();
    showInputSaveState(document.getElementById("pySaved"));
    timer = setTimeout(() => {
      timer = null;
      try {
        flushAutosavePending();
      } catch {}
    }, 500);
  }

  async function change(el) {
    if (el.id === "pyEditorPref") {
      try {
        el.checked ? localStorage.setItem(EDITOR_PREF, "codemirror") : localStorage.removeItem(EDITOR_PREF);
      } catch {}
      return;
    }
    if (el.id === "pyProjectImport" && el.files?.[0]) {
      // Read the file before clearing the input: some browsers (WebKit)
      // cannot read a File any more once its input was reset.
      const f = el.files[0];
      let bytes;
      try {
        bytes = await f.arrayBuffer();
      } catch (e) {
        pj.message = "Nothing imported: the file could not be read (" + (e?.message ?? e) + ").";
        return ctx.go("python:projects", "#pyProjectResult");
      } finally {
        el.value = "";
      }
      return importProject(f.name, bytes);
    }
    if (el.id !== "pyImport" || !el.files?.[0]) return;
    const say = (text) => {
      const out = document.getElementById("pyImportResult"); // the page may be drawn again meanwhile
      if (out) out.textContent = text;
    };
    try {
      const r = await applyBackupText(await el.files[0].text());
      say(`Imported: ${r.revisions} code version${r.revisions === 1 ? "" : "s"}, ${r.attempts} test run${r.attempts === 1 ? "" : "s"}, ${r.help} help record${r.help === 1 ? "" : "s"}; ${r.duplicates} already here.${r.conflicts.length ? ` ${r.conflicts.length} conflict${r.conflicts.length === 1 ? "" : "s"}: your current version was kept, the other one is in the history.` : ""}`);
    } catch (e) {
      say("Nothing imported: " + e.message);
    }
    el.value = "";
  }

  // Editor keys: Tab / Shift+Tab indent by 4 spaces, Enter keeps the
  // indentation (and adds 4 after a colon), Ctrl/⌘+Enter runs, Escape lets
  // the next Tab leave the editor (keyboard users are never trapped).
  let escaped = false;
  function keydown(e) {
    const t = e.target;
    if (t.closest?.(".ws-panes") && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      const tabs = [...document.querySelectorAll(".ws-panes [data-pane-key]")];
      const i = tabs.indexOf(t);
      if (i >= 0) {
        e.preventDefault();
        const next = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        const pane = tabs[next].dataset.paneKey;
        setPyPane(pane, true);
      }
      return;
    }
    if (t.id !== "pyCode") return;
    if (e.key === "Escape") return (escaped = true);
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (running || operationPending) return click("py-stop");
      return t.dataset.project ? runProject(false) : execute(exerciseById[t.dataset.exercise], false);
    }
    if (e.key === "Tab" && !escaped) {
      e.preventDefault();
      const { selectionStart: a, selectionEnd: b, value } = t;
      const lineStart = value.lastIndexOf("\n", a - 1) + 1;
      if (e.shiftKey) {
        const line = value.slice(lineStart);
        const n = line.startsWith("    ") ? 4 : line.match(/^ */)[0].length;
        if (n) {
          t.setRangeText("", lineStart, lineStart + n, "preserve");
          t.selectionStart = t.selectionEnd = Math.max(lineStart, a - n);
        }
      } else if (a !== b && value.slice(a, b).includes("\n")) {
        const block = value.slice(lineStart, b).replace(/^/gm, "    ");
        t.setRangeText(block, lineStart, b, "select");
      } else t.setRangeText("    ", a, b, "end");
      return input(t);
    }
    escaped = false;
    if (e.key === "Enter" && !e.shiftKey && !e.altKey) {
      const { selectionStart: a, value } = t;
      const lineStart = value.lastIndexOf("\n", a - 1) + 1;
      const line = value.slice(lineStart, a);
      const indent = line.match(/^ */)[0] + (/:\s*$/.test(line) ? "    " : "");
      e.preventDefault();
      t.setRangeText("\n" + indent, a, t.selectionEnd, "end");
      input(t);
    }
  }

  // Skill passport section: Python evidence, kept apart from the Finance
  // Lab's (different skills, different evidence). Reads only Python's own
  // storage; never loads Python.
  function passport() {
    const s = st();
    const ev = pythonEvidence(s.data, exerciseById);
    const near = practisedFirst(exerciseById, s.data.attempts, (x) => moduleOf(x)?.id);
    const rows = Object.entries(PYTHON_SKILLS)
      .map(([id, sk]) => {
        const e = ev[id];
        const next = nextActivity(id, ev, near.exercises);
        const nextText = next ? (next.ready ? `Next: ${next.exercise.title}` : `From ${new Date(next.availableFrom).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}: ${next.exercise.title}`) + (near.known(next.exercise.id) ? "" : " (in a module not started yet)") : "";
        return `<tr data-practised="${e.lastAt !== null}"><td>${esc(sk.label)}<br><span class="tiny muted">${esc(FACETS[sk.facet])}</span></td><td>${withLastPractised(e.status === "none" && e.lastAt ? "Tried, not shown yet" : esc(STATUS_LABELS[e.status]), e.lastAt)}</td><td>${e.proofs.length}${e.generalisations ? ` <span class="tiny muted">(+${e.generalisations} on new data)</span>` : ""}</td><td class="tiny">${esc(nextText)}</td></tr>`;
      })
      .join("");
    const review = s.review("utm-url-cleaner");
    const hp = currentHealth();
    const storageWarning = hp.primaryAvailable === false || hp.completeness === "unreadable" || hp.completeness === "unresolved"
      ? `<p class="notice" id="pyPassportStorageNotice" role="alert">${hp.completeness === "unreadable" ? "Your saved Python work could not be read, so it is not shown as empty; nothing will be saved over it." : hp.completeness === "unresolved" ? "An older local Python copy is not reconciled with your saved work; both copies are kept and a complete backup is not claimed until this is resolved." : "IndexedDB is unavailable, so Python progress shown here is not confirmed complete; it is not treated as empty."}</p>`
      : "";
    return `<div class="section panel" id="pyPassport"><h2>Python</h2>${storageWarning}${unresolvedNotice(ev)}<p class="muted tiny">Each row is a skill and what was shown: reading, writing, debugging, building tests. A passing test shows only the skill it was written for, on the cases it checks — not every notion the program uses. Running a program is not evidence. “Retained” needs success on your own on two different activities, at least ${PY_POLICY.retentionDays} days apart: passing the same program again on new data checks that it generalises, not that you remember. Local tests can be bypassed: this is a practice record, not a certificate.</p><div class="tablewrap"><table class="table"><thead><tr><th>Skill</th><th>Evidence</th><th>Proofs</th><th>To go further</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="tiny">Project · UTM and URL cleaner: ${review ? `review grid ${review.checked.length}/7 (self-assessed, not scored)` : "not reviewed yet"}.</p>
<p class="muted tiny">Python evidence policy v${PY_POLICY.version}, questions v${QUESTION_POLICY.version}: right answers given less than ${QUESTION_POLICY.correctionDays} days after reading their correction count “with help”. ${btn("Open the Python workspace", "py-home")}</p></div>`;
  }

  function render(page) {
    if (!page.startsWith("python")) return null;
    if (!backing) return heading("PYTHON WORKSPACE", "Opening your Python work…", "Reading what this device has saved.");
    if (page === "python") return overview();
    if (page === "python:projects") return projectsPage();
    if (page === "python:reviews") return reviewsPage();
    if (page.startsWith("python:project:")) {
      queueMicrotask(() => ensureRunner());
      queueMicrotask(() => mountEditor());
      queueMicrotask(() => syncRunUi());
      return projectPage(page.slice(15));
    }
    if (page.startsWith("python:")) {
      const ex = exerciseById[page.slice(7)];
      if (!ex) return overview();
      if (ex.kind !== "questions") queueMicrotask(() => ensureRunner());
      queueMicrotask(() => syncRunUi());
      return exercisePage(ex);
    }
    return null;
  }
  const crumb = (page) =>
    page === "python" ? "Python workspace" : page === "python:projects" ? "Python workspace · Projects" : page === "python:reviews" ? "Python workspace · Reviews" : page.startsWith("python:project:") ? "Python workspace · " + page.slice(15) : "Python workspace · " + (exerciseById[page.slice(7)]?.title ?? "");
  // Read-only existence check for Today: an unsaved tab draft (read-only tab)
  // is real work even before it reaches IndexedDB. The text itself stays in
  // sessionStorage and is not copied into the shell.
  function pendingSessionDraft() {
    return pendingPythonSessionDraft(globalThis.sessionStorage, backing ? st() : null);
  }
  function serializedCopyAction(fn) {
    if (copyActionPromise) return copyActionPromise;
    const pending = (async () => {
      try {
        return await fn();
      } finally {
        if (copyActionPromise === pending) copyActionPromise = null;
      }
    })();
    copyActionPromise = pending;
    return pending;
  }

  function copyStatus() {
    if (!backing) return null;
    const s = st();
    return copyStatusOf({
      report: backing.report,
      legacy: ctx.storage(),
      savedData: s.data,
      writable: ctx.writable(),
      storeReadOnly: s.readOnly(),
    });
  }

  async function addLocalCopy(now = () => new Date().toISOString()) {
    return serializedCopyAction(async () => {
      await prepare();
      const result = await addLocalCopyAction({
        store: st(),
        backing,
        legacy: ctx.storage(),
        report: backing.report,
        writable: ctx.writable(),
        now,
      });
      storageNotice = result.message;
      return result;
    });
  }

  async function keepLocalCopyAside(now = () => new Date().toISOString()) {
    return serializedCopyAction(async () => {
      await prepare();
      const result = await keepLocalCopyAsideAction({
        backing,
        legacy: ctx.storage(),
        report: backing.report,
        writable: ctx.writable(),
        now,
      });
      storageNotice = result.message;
      return result;
    });
  }

  async function continueWithLocalCopy(now = () => new Date().toISOString()) {
    return serializedCopyAction(async () => {
      await prepare();
      const result = continueWithLocalCopyAction({
        legacy: ctx.storage(),
        report: backing.report,
        writable: ctx.writable(),
        now,
      });
      storageNotice = result.message;
      return result;
    });
  }

  // Lightweight synchronous status for the global save indicator (no I/O).
  function saveStatus() {
    if (!backing) {
      return { state: "loading", text: "Opening your saved Python work…", primaryAvailable: null, completeness: "loading", completeBackupPossible: false, fallback: false, fallbackKind: null, fallbackWriteConfirmed: false };
    }
    const s = st();
    const health = storageHealth(backing, s);
    const fields = {
      primaryAvailable: health.primaryAvailable,
      completeness: health.completeness,
      completeBackupPossible: health.completeBackupPossible,
      fallback: health.fallback,
      fallbackKind: health.fallbackKind,
      fallbackWriteConfirmed: false,
    };
    const err = backing.error?.();
    if (health.fallback) {
      if (err) return { state: "notsaved", text: "Not saved: " + (err.message ?? err), ...fields };
      if (health.unreadable) return { state: "storage-error", text: "Storage error: " + (s.problem() ?? "Python storage could not be read."), ...fields };
      if (health.fallbackKind === "archive") {
        return { state: "storage-error", text: "Storage error: IndexedDB is unavailable. The older local copy is shown for recovery only and is not confirmed complete.", ...fields };
      }
      if (s.readOnly()) return { state: "readonly", text: s.problem() ?? "Read-only \u2014 saving is paused in this tab.", ...fields };
      const el = document.getElementById("pySaved");
      const domState = el?.dataset.state;
      if (domState === "saving" || timer || pendingEdit || savingWrites > 0 || backing.writing?.()) return { state: "saving", text: "Saving…", ...fields };
      if (domState === "notsaved") return { state: "notsaved", text: el.textContent || "Not saved", ...fields };
      if (s.problem()) return { state: "notsaved", text: "Not saved: " + s.problem(), ...fields };
      if (hasUncoveredPythonSessionDraft(globalThis.sessionStorage, s)) {
        return { state: "notsaved", text: "Not saved - Python code kept in this tab only has not been saved to storage yet.", ...fields };
      }
      return {
        state: "storage-error",
        text: health.fallbackKind === "legacy"
          ? "Storage error: IndexedDB is unavailable. Your work is saved in the older local storage only, not confirmed complete."
          : health.fallbackKind === "fallback"
            ? "Storage error: IndexedDB is unavailable. Work saved in older local storage is waiting to be reconciled and is not confirmed complete."
            : "Storage error: IndexedDB is unavailable. Python progress is not confirmed complete.",
        ...fields,
        fallbackWriteConfirmed: health.fallbackWriteConfirmed,
      };
    }
    if (err) return { state: "notsaved", text: "Not saved: " + (err.message ?? err), ...fields };
    if (s.readOnly()) {
      const problem = s.problem();
      if (problem && /could not be read/i.test(problem)) return { state: "storage-error", text: "Storage error: " + problem, ...fields };
      return { state: "readonly", text: problem ?? "Read-only — saving is paused in this tab.", ...fields };
    }
    if (s.problem()) return { state: "notsaved", text: "Not saved: " + s.problem(), ...fields };
    if (health.completeness === "unresolved") return { state: "storage-error", text: "Storage error: " + (health.reason || "An older local Python copy is not reconciled."), ...fields };
    const el = document.getElementById("pySaved");
    const domState = el?.dataset.state;
    if (domState === "saving" || timer || pendingEdit || savingWrites > 0 || backing.writing?.()) return { state: "saving", text: "Saving…", ...fields };
    if (domState === "notsaved") return { state: "notsaved", text: el.textContent || "Not saved", ...fields };
    if (domState === "readonly") return { state: "readonly", text: el.textContent || "Read-only", ...fields };
    if (hasUncoveredPythonSessionDraft(globalThis.sessionStorage, s)) {
      return { state: "notsaved", text: "Not saved - Python code kept in this tab only has not been saved to storage yet.", ...fields };
    }
    return { state: "saved", text: "Saved on this device", ...fields };
  }
  // The last keys wait half a second before they are saved: not when the learner
  // goes to another application, which a phone may close.
  // shortcut: a tab closed on a computer within that half second can lose them, until a write no longer reads first.
  const saveBeforeLeaving = () => {
    try {
      if (backing) flushAutosavePending();
    } catch {}
  };
  globalThis.addEventListener?.("pagehide", saveBeforeLeaving);
  globalThis.document?.addEventListener?.("visibilitychange", () => document.visibilityState === "hidden" && saveBeforeLeaving());
  return { prepare, whenReady: () => prepare(), flushPending, exportNativeBackup, exportCompleteBackup, dataSnapshot, todaySummary, applyBackupText, addLocalCopy, keepLocalCopyAside, continueWithLocalCopy, copyStatus, localCopyText: () => readLocalCopy(ctx.storage()), keepDraft, pendingSessionDraft, storageReport: () => (backing ? { ...(backing.report ?? {}), ...currentHealth() } : null), storageHealth: () => currentHealth(), saveStatus, render, crumb, click, input, change, keydown, passport, statusOf: (id) => status(st(), id), exercises: EXERCISES };
}
