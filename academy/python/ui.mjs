// Python workspace interface, inside the Academy shell. Pages: "python"
// (modules and exercises) and "python:<exercise id>" (the workspace).
// The runner (Pyodide, on its own origin) is started only when an exercise
// page opens; the Finance Lab never loads it.
//
// Evidence rules (Bedrock): running code is not evidence; a test run is
// evidence of correct behaviour on the tested cases only; hints and the
// solution are recorded and shown; documentation and Stop cost nothing.

import { MODULES, EXERCISES, exerciseById, moduleOf, MOBILE_TITLES } from "./content/index.mjs";
import { EXPORT_TESTS, EXPORT_README, EXPORT_DATA, PROJECT_GRID } from "./content/module1.mjs";
import { openPythonStore, status, exportBackup, mergeBackup, validate as validateDoc, BACKUP_FORMAT } from "./store.mjs";
import { openIdbStorage } from "./idb.mjs";
import { createClient } from "./client.mjs";
import { explain } from "./errors.mjs";
import { zip } from "./zip.mjs";
import { pythonEvidence, nextActivity, STATUS_LABELS, PY_POLICY } from "./evidence.mjs";
import { PYTHON_SKILLS, FACETS } from "./skills.mjs";



export function createPythonUI(ctx) {
  const { esc, btn, heading } = ctx;
  let store = null;
  const client = createClient();
  const view = {}; // exercise id -> { hints shown count, solution shown, confirmReset }
  let runnerState = "idle"; // idle | loading | ready | unavailable | lost
  let running = false;
  let lastSeed = null;
  let runsFinished = 0; // exposed as data-runs on #pyStatus (for tests and assistive checks)
  // Storage: IndexedDB (format 2, python/idb.mjs), opened once per page
  // load; localStorage when IndexedDB cannot be opened. Until it is open
  // the Python pages show a short "opening" line.
  let backing = null; // { storage, report, notice }
  let storageNotice = null;
  async function prepare() {
    const writable = ctx.writable();
    try {
      const b = await openIdbStorage({ legacy: ctx.storage(), validate: (t) => validateDoc(JSON.parse(t)), migrate: writable });
      backing = b;
      b.onError((e) => {
        store?.fail(e);
        setStatus(e.message);
      });
      if (b.report.legacyChanged && writable) {
        // An older Academy tab saved format 1 after the migration: merge it
        // in with the import rules (nothing already here is overwritten).
        try {
          const r = mergeBackup(st(), JSON.stringify({ format: BACKUP_FORMAT, version: 2, data: JSON.parse(b.report.legacyText) }));
          await b.flush();
          if (!b.error()) await b.acceptLegacy(b.report.legacyText);
          storageNotice = "Work saved by an older version of this page was added to your Python work." + (r.conflicts.length ? ` ${r.conflicts.length} item(s) differed: the version already here was kept.` : "");
        } catch (e) {
          storageNotice = "Work saved by an older version of this page could not be added (" + (e?.message ?? e) + "). It is kept as it was.";
        }
      }
    } catch (e) {
      backing = { storage: ctx.storage(), report: { mode: "localstorage", reason: String(e?.message ?? e) } };
      storageNotice =
        e?.name === "LegacyUnreadable"
          ? "Your earlier Python work was not moved to the new storage because it could not be read. It is kept untouched."
          : "This browser could not open its database (IndexedDB), so your Python work is saved in the older, smaller storage. Export it regularly.";
    }
    ctx.rerender?.();
    return backing.report;
  }
  // Before the database is open: a read-only look (never cached).
  const st = () => (backing ? (store ??= openPythonStore(backing.storage, { writable: ctx.writable() })) : openPythonStore(ctx.storage(), { writable: false }));

  client.on((ev) => {
    if (ev.type === "restarted") setStatus("Python restarted (your code is safe).");
    if (ev.type === "lost") runnerState = "lost";
  });

  // ---------- Pages ----------
  function overview() {
    const s = st();
    const rows = (m) =>
      m.exercises
        .map((e) => {
          const stt = status(s, e.id);
          return `<button class="listrow" data-action="py-open-${esc(e.id)}"><span class="grow"><strong>${esc(e.title)}</strong><small>${esc(kindLabel(e.kind))} · ${esc(e.goal)}</small></span><span class="status">${esc(stt.label)}</span><span aria-hidden="true">›</span></button>`;
        })
        .join("");
    return (
      heading("PYTHON WORKSPACE", "Write and run real Python", "Python runs in your browser, on this device. It loads only when you open an exercise (a few seconds the first time).") +
      (s.problem() ? `<p class="notice" role="alert">${esc(s.problem())}</p>` : "") +
      (storageNotice ? `<p class="notice" role="status">${esc(storageNotice)}</p>` : "") +
      MODULES.map((m, i) => `<div class="section"><div class="sectionhead"><h2>Module ${i} · ${esc(m.title)}</h2></div><p class="muted">${esc(m.summary)}</p><p class="tiny muted">${esc(m.recap)}</p><div class="rows">${rows(m)}</div></div>`).join("") +
      `<div class="section"><h2>Your Python work</h2><p class="muted tiny">Saved on this device, separately from your Finance Lab progress. A test run is evidence of correct behaviour on the tested cases, not a certificate; local tests can be bypassed.</p><div class="actions">${btn("Export my Python work", "py-backup")}<label class="btn">Import Python work <input type="file" id="pyImport" accept=".json,application/json" hidden></label></div><p class="tiny" id="pyImportResult" role="status"></p></div>`
    );
  }

  const expectedTests = (ex) => [...ex.tests.matchAll(/^def (test_\w+)\(/gm)].map((m) => m[1]);
  const kindLabel = (k) => ({ guided: "Guided", function: "Write a function", program: "Write a program", project: "Project step", questions: "Read and explain", debug: "Repair", tests: "Write tests", regression: "Change safely" })[k] ?? k;

  function exercisePage(ex) {
    const s = st();
    const v = (view[ex.id] ??= { hints: s.helpOf(ex.id).filter((h) => h.type.startsWith("hint")).length, solution: s.helpOf(ex.id).some((h) => h.type === "solution"), confirmReset: false });
    const m = moduleOf(ex.id);
    const list = m.exercises;
    const i = list.findIndex((e) => e.id === ex.id);
    const code = s.code(ex.id) ?? ex.starter;
    const stt = status(s, ex.id);
    return `<div class="actions back">${btn("← Python workspace", "py-home")}</div>
<div class="pyws">
 <section class="pybrief" aria-labelledby="pyTitle">
  <p class="eyebrow">${esc(kindLabel(ex.kind).toUpperCase())} · ${i + 1} / ${list.length}</p>
  <h1 id="pyTitle">${esc(ex.title)}</h1>
  <p><strong>${esc(ex.goal)}</strong></p>
  ${ex.instructions.map((p) => `<p>${esc(p)}</p>`).join("")}
  ${ex.files ? `<h2>Files</h2><ul>${Object.keys(ex.files).map((f) => `<li><code>/data/${esc(f)}</code></li>`).join("")}</ul>` : ""}
  <p class="tiny muted">Seen on mobile: ${ex.mobile.map((u) => `<span class="tag">${esc(MOBILE_TITLES[u] ?? u)}</span>`).join(" ")}</p>
  <h2>Help</h2>
  <ol class="pyhints">${ex.hints.slice(0, v.hints).map((h) => `<li>${esc(h)}</li>`).join("")}</ol>
  ${v.hints < 3 ? btn(["I need a hint", "Another hint", "Last hint"][v.hints], "py-hint-" + ex.id) : ""}
  <details class="pydocs"><summary>Documentation (free to use)</summary>${ex.docs.map(([t, d]) => `<p><strong>${esc(t)}</strong> — ${esc(d)}</p>`).join("")}</details>
  <details class="pydocs"><summary>See the tests</summary><p class="tiny muted">Tests marked “new data” draw different values at every test run.</p><pre class="pycode">${esc(ex.tests)}</pre></details>
  <div class="pysolution">${v.solution ? `<h2>Solution</h2><pre class="pycode">${esc(ex.solution)}</pre><p class="tiny muted">${esc(ex.takeaway)}</p>` : btn("Show the solution", "py-solution-" + ex.id)}</div>
 </section>
${ex.kind === "questions" ? questionsSection(ex) : ` <section class="pyeditor" aria-label="Code">
  <div class="between"><span class="pyfile">main.py</span><span class="tiny muted" id="pySaved" role="status">${s.readOnly() ? "Not saved in this tab" : s.code(ex.id) !== undefined ? "Saved on this device" : ""}</span></div>
  <textarea id="pyCode" data-exercise="${esc(ex.id)}" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="Python code for ${esc(ex.title)}" aria-describedby="pyKeys">${esc(code)}</textarea>
  <p class="tiny muted" id="pyKeys">Tab indents · Shift+Tab unindents · Ctrl/⌘+Enter runs · Esc then Tab leaves the editor</p>
  <div class="actions">
   ${btn("Run", "py-run-" + ex.id, true)}${btn("Run the tests", "py-test-" + ex.id)}${btn("Stop", "py-stop")}${btn("Export main.py", "py-export-" + ex.id)}
   ${ex.export ? btn("Export the project (.zip)", "py-zip-" + ex.id) : ""}
   ${v.confirmReset ? `<span class="pyconfirm">Replace your code with the starting code? Your current code stays in the history. ${btn("Yes, reset", "py-resetyes-" + ex.id)} ${btn("Cancel", "py-resetno-" + ex.id)}</span>` : btn("Reset…", "py-reset-" + ex.id)}
  </div>
 </section>
`} <section class="pyresults" aria-label="Results">
  <p class="tag" id="pyStatus" role="status" data-runs="${runsFinished}">${esc(ex.kind === "questions" ? "Read, then answer: nothing runs here" : runnerLine())}</p>
  <h2>Console</h2>
  <pre id="pyConsole" class="pyconsole" tabindex="0" aria-label="Program output"></pre>
  <div id="pyExplain" aria-live="polite"></div>
  <h2>Tests</h2>
  <ul id="pyTests" class="pytests"><li class="muted">${esc(stt.label)}. Tests check your code on the examples and on new data.</li></ul>
  <div id="pyFigures"></div>
  ${ex.export ? projectGrid(ex) : ""}
  <div class="actions">${i > 0 ? btn("← Previous", "py-open-" + list[i - 1].id) : ""}${i < list.length - 1 ? btn("Next →", "py-open-" + list[i + 1].id) : ""}</div>
 </section>
</div>`;
  }

  // Questions (read a traceback, explain a bug): checked here, no Python run.
  function questionsSection(ex) {
    const res = view[ex.id]?.answers;
    return `<section class="pyeditor" aria-label="Questions">
  ${ex.code ? `<pre class="pycode" tabindex="0" aria-label="Code and output to read">${esc(ex.code)}</pre>` : ""}
  <form id="pyQuestions" data-exercise="${esc(ex.id)}">
  ${ex.questions.map((q, qi) => `<fieldset class="choice"><legend><strong>${qi + 1}. ${esc(q.prompt)}</strong></legend>${q.options.map((o, oi) => `<label><input type="radio" name="${esc(q.id)}" value="${oi}"${res?.chosen[q.id] === oi ? " checked" : ""}> ${esc(o)}</label>`).join("")}${res ? `<p class="tiny ${res.chosen[q.id] === q.answer ? "" : "pyfail"}">${res.chosen[q.id] === q.answer ? "✓ Right." : "✗ Not quite."} ${esc(q.explain)}</p>` : ""}</fieldset>`).join("")}
  <div class="actions">${btn("Check my answers", "py-answer-" + ex.id, true)}</div>
  </form>
 </section>
`;
  }
  function answer(ex) {
    const form = document.getElementById("pyQuestions");
    const chosen = Object.fromEntries(ex.questions.map((q) => [q.id, form.querySelector(`input[name="${q.id}"]:checked`) ? Number(form.querySelector(`input[name="${q.id}"]:checked`).value) : null]));
    if (Object.values(chosen).some((v) => v === null)) {
      setStatus("Answer every question first.");
      return;
    }
    const results = ex.questions.map((q) => ({ name: q.id, ok: chosen[q.id] === q.answer }));
    const a = st().attempt(ex.id, ex.version, 0, results, "questions");
    view[ex.id].answers = { chosen };
    rerender(ex, "#pyQuestions .tiny");
    setStatus(`${a.passed} / ${a.total} right`);
    const el = document.getElementById("pyTests");
    if (el) el.innerHTML = `<li class="muted tiny">${a.passed} / ${a.total} right. ${esc(status(st(), ex.id).label)}.</li>`;
  }

  // Open project: self-assessed with a grid and reviewed, never auto-graded.
  function projectGrid(ex) {
    const checked = new Set(st().review(ex.project)?.checked ?? []);
    return `<form id="pyGrid" data-project="${esc(ex.project)}"><h2>Project review</h2><p class="tiny muted">For you (and a reviewer): passing the tests does not show everything below. Not recorded as evidence.</p><fieldset class="choice"><legend><strong>My cleaner…</strong></legend>${PROJECT_GRID.map((c, k) => `<label><input type="checkbox" name="c${k}" value="${k}"${checked.has(k) ? " checked" : ""}> ${esc(c)}</label>`).join("")}</fieldset><p class="tiny muted" role="status" id="pyGridScore">${checked.size}/${PROJECT_GRID.length}</p></form>`;
  }

  function runnerLine() {
    if (runnerState === "failed") return "Python did not start";
    if (runnerState === "unavailable") return "Python is not available here (see the note below the console).";
    if (runnerState === "ready") return `Python ${client.info()?.pyodide ?? ""} ready`;
    return "Loading Python…";
  }
  function setStatus(t) {
    const el = document.getElementById("pyStatus");
    if (el) el.textContent = t;
  }

  async function ensureRunner() {
    if (runnerState === "ready" && client.info()) return true;
    runnerState = "loading";
    setStatus("Loading Python… (a few seconds the first time)");
    const t0 = performance.now();
    const info = await client.start();
    if (info?.error) {
      runnerState = "failed";
      setStatus("Python did not start");
      const ex = document.getElementById("pyExplain");
      if (ex) ex.innerHTML = `<div class="notice" role="alert"><p>${esc(info.error)}</p><p class="tiny">Your code is saved on this device. The Finance Lab is not affected.</p>${btn("Try again", "py-retry")}</div>`;
      return false;
    }
    if (!info) {
      runnerState = "unavailable";
      setStatus("Python is not available here.");
      const ex = document.getElementById("pyExplain");
      if (ex) ex.innerHTML = `<div class="notice">The Python workspace needs Academy to be opened through its local server, with the Python runner on a separate address (for your safety). Run <code>python3 academy/tools/serve-python.py</code> and open the address it prints. The Finance Lab works everywhere.</div>`;
      return false;
    }
    runnerState = "ready";
    setStatus(`Python ${info.pyodide} ready (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
    return true;
  }

  // ---------- Running ----------
  // Output is written once per frame, as text only (never HTML).
  let pending = [];
  let frameQueued = false;
  function out(kind, text) {
    if (kind === "status") return setStatus(text);
    pending.push([kind, text]);
    if (frameQueued) return;
    frameQueued = true;
    requestAnimationFrame(flushOut);
  }
  function flushOut() {
    frameQueued = false;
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
    if (running) return;
    const code = document.getElementById("pyCode")?.value ?? "";
    saveNow(ex.id, code, withTests ? "test" : "run");
    if (!(await ensureRunner())) return void (document.getElementById("pyStatus").dataset.runs = String(++runsFinished));
    running = true;
    const c = document.getElementById("pyConsole");
    if (c) c.textContent = "";
    document.getElementById("pyExplain").textContent = "";
    document.getElementById("pyFigures").textContent = "";
    setStatus(withTests ? "Running your code, then the tests…" : "Running…");
    lastSeed = 1 + Math.floor(Math.random() * 2_000_000_000);
    const files = Object.entries(ex.files ?? {}).map(([name, text]) => ({ name, bytes: new TextEncoder().encode(text).buffer }));
    pending = [];
    const r = await client.run(code, { files, tests: withTests ? { code: ex.tests, seed: lastSeed } : null, timeoutMs: ex.timeoutMs ?? 8000, argv: ex.argv ?? [], onOutput: out });
    running = false;
    flushOut();
    if (r.type === "rejected") return (document.getElementById("pyStatus").dataset.runs = String(++runsFinished)), setStatus(r.message === "busy" ? "Python is still busy: wait or press Stop." : "The runner refused this run (" + r.message + ").");
    const secs = (r.wallMs / 1000).toFixed(2);
    if (r.type === "stopped") {
      out("stderr", `\n[${r.message || "Stopped."}]\n`);
      setStatus("Stopped — that is not a failure. Your code is kept.");
      showExplain(explain("KeyboardInterrupt"));
    } else if (r.type === "error") {
      setStatus(`Your code stopped on an error (${secs} s)`);
      showExplain(explain(r.out.filter(([k]) => k === "stderr").map(([, t]) => t).join("")));
    } else setStatus(`Finished in ${secs} s`);
    for (const png of r.figures) {
      const img = document.createElement("img");
      img.alt = "Chart produced by your code";
      img.src = "data:image/png;base64," + png; // validated base64 PNG only, never SVG/HTML
      document.getElementById("pyFigures").append(img);
    }
    if (withTests) showTests(ex, r);
    const status = document.getElementById("pyStatus");
    if (status) status.dataset.runs = String(++runsFinished);
  }

  function showExplain(x) {
    const el = document.getElementById("pyExplain");
    if (!el || !x) return;
    el.innerHTML = `<div class="pyexplain"><p><strong>${esc(x.type)}${x.line ? ` · line ${x.line}` : ""}</strong> — ${esc(x.what)}</p><p>${esc(x.fix)}</p>${x.mobile.length ? `<p class="tiny muted">On mobile: ${x.mobile.map((u) => esc(MOBILE_TITLES[u] ?? u)).join(", ")}</p>` : ""}</div>`;
  }

  function showTests(ex, r) {
    const el = document.getElementById("pyTests");
    if (!el) return;
    if (!r.tests) {
      el.innerHTML = `<li class="fail">The tests did not run: ${r.type === "error" ? "your code stopped on an error before them (see above)" : "the program was stopped"}. This is not recorded as a failed test.</li>`;
      return;
    }
    const s = st();
    // Only the exercise's own tests count: extra results (e.g. a test_
    // function written by the learner) are ignored, and a missing one fails.
    const expected = expectedTests(ex);
    const byName = new Map(r.tests.map((t) => [t.name, t]));
    const results = expected.map((name) => byName.get(name) ?? { name, doc: name, ok: false, message: "This test did not report a result." });
    r = { ...r, tests: results };
    const a = s.attempt(ex.id, ex.version, lastSeed, results.map(({ name, ok }) => ({ name, ok })));
    el.innerHTML =
      r.tests.map((t) => `<li class="${t.ok ? "pass" : "fail"}"><span>${esc(t.doc)}</span>${t.ok ? "" : `<br><span class="tiny">${esc(t.message)}</span>`}</li>`).join("") +
      `<li class="muted tiny">${a.passed} / ${a.total} passed. ${a.ok ? esc(status(s, ex.id).label) + "." : "Fix one test at a time, starting with the first."}</li>`;
    if (a.ok) setStatus("All tests passed on these cases");
  }

  // ---------- Saving ----------
  let timer = null;
  function saveNow(id, code, kind = "autosave") {
    const s = st();
    const ok = s.save(id, code, kind);
    const el = document.getElementById("pySaved");
    if (el) el.textContent = s.readOnly() || (!ok && s.problem()) ? s.problem() ?? "Not saved" : "Saved on this device";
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

  // ---------- Events from the shell ----------
  function click(action) {
    const [verb, ...rest] = action.slice(3).split("-");
    const arg = rest.join("-");
    const ex = exerciseById[arg];
    switch (verb) {
      case "home":
        return ctx.go("python");
      case "open":
        if (!ex) return;
        return ctx.go("python:" + ex.id, "#pyTitle");
      case "run":
        return ex && execute(ex, false);
      case "test":
        return ex && execute(ex, true);
      case "stop":
        return client.stop();
      case "answer":
        return ex && answer(ex);
      case "retry":
        document.getElementById("pyExplain").textContent = "";
        return ensureRunner();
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
      case "resetyes":
        view[arg].confirmReset = false;
        saveNow(ex.id, document.getElementById("pyCode").value, "autosave");
        st().save(ex.id, ex.starter, "reset");
        return rerender(ex, "#pyCode", true);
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
        return download(`skilltrail-python-${new Date().toISOString().slice(0, 10)}.json`, new Blob([JSON.stringify(exportBackup(st()), null, 1)], { type: "application/json" }));
    }
  }
  function rerender(ex, focus, codeFromStore = false) {
    const code = document.getElementById("pyCode")?.value;
    const consoleNodes = document.getElementById("pyConsole")?.cloneNode(true);
    const keep = ["pyExplain", "pyTests", "pyFigures"].map((id) => document.getElementById(id)?.innerHTML);
    ctx.go("python:" + ex.id, focus);
    if (!codeFromStore && code !== undefined) document.getElementById("pyCode").value = code;
    if (consoleNodes) document.getElementById("pyConsole").replaceWith(consoleNodes);
    ["pyExplain", "pyTests", "pyFigures"].forEach((id, i) => keep[i] !== undefined && (document.getElementById(id).innerHTML = keep[i]));
  }

  function input(el) {
    if (el.form?.id === "pyGrid") {
      const ticked = [...el.form.querySelectorAll("input:checked")].map((x) => Number(x.value));
      st().saveReview(el.form.dataset.project, ticked);
      document.getElementById("pyGridScore").textContent = `${ticked.length}/${PROJECT_GRID.length}`;
      return;
    }
    if (el.id !== "pyCode") return;
    clearTimeout(timer);
    timer = setTimeout(() => saveNow(el.dataset.exercise, el.value), 500);
  }

  async function change(el) {
    if (el.id !== "pyImport" || !el.files?.[0]) return;
    const out = document.getElementById("pyImportResult");
    try {
      const r = mergeBackup(st(), await el.files[0].text());
      out.textContent = `Imported: ${r.revisions} code version${r.revisions === 1 ? "" : "s"}, ${r.attempts} test run${r.attempts === 1 ? "" : "s"}, ${r.help} help record${r.help === 1 ? "" : "s"}; ${r.duplicates} already here.${r.conflicts.length ? ` ${r.conflicts.length} conflict${r.conflicts.length === 1 ? "" : "s"}: your current version was kept, the other one is in the history.` : ""}`;
    } catch (e) {
      out.textContent = "Nothing imported: " + e.message;
    }
    el.value = "";
  }

  // Editor keys: Tab / Shift+Tab indent by 4 spaces, Enter keeps the
  // indentation (and adds 4 after a colon), Ctrl/⌘+Enter runs, Escape lets
  // the next Tab leave the editor (keyboard users are never trapped).
  let escaped = false;
  function keydown(e) {
    const t = e.target;
    if (t.id !== "pyCode") return;
    if (e.key === "Escape") return (escaped = true);
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      return execute(exerciseById[t.dataset.exercise], false);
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
    const rows = Object.entries(PYTHON_SKILLS)
      .map(([id, sk]) => {
        const e = ev[id];
        const next = nextActivity(id, ev, exerciseById);
        const nextText = next ? (next.ready ? `Next: ${next.exercise.title}` : `From ${next.availableFrom.slice(0, 10)}: ${next.exercise.title}`) : "";
        return `<tr><td>${esc(sk.label)}<br><span class="tiny muted">${esc(FACETS[sk.facet])}</span></td><td>${esc(STATUS_LABELS[e.status])}</td><td>${e.proofs.length}${e.generalisations ? ` <span class="tiny muted">(+${e.generalisations} on new data)</span>` : ""}</td><td class="tiny">${esc(nextText)}</td></tr>`;
      })
      .join("");
    const review = s.review("utm-url-cleaner");
    return `<div class="section panel" id="pyPassport"><h2>Python</h2><p class="muted tiny">Each row is a skill and what was shown: reading, writing, debugging, building tests. A passing test shows only the skill it was written for, on the cases it checks — not every notion the program uses. Running a program is not evidence. “Retained” needs success on your own on two different activities, at least ${PY_POLICY.retentionDays} days apart: passing the same program again on new data checks that it generalises, not that you remember. Local tests can be bypassed: this is a practice record, not a certificate.</p><div class="tablewrap"><table class="table"><thead><tr><th>Skill</th><th>Evidence</th><th>Proofs</th><th>To go further</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="tiny">Project · UTM and URL cleaner: ${review ? `review grid ${review.checked.length}/7 (self-assessed, not scored)` : "not reviewed yet"}.</p>
<p class="muted tiny">Python evidence policy v${PY_POLICY.version}. ${btn("Open the Python workspace", "py-home")}</p></div>`;
  }

  function render(page) {
    if (!page.startsWith("python")) return null;
    if (!backing) return heading("PYTHON WORKSPACE", "Opening your Python work…", "Reading what this device has saved.");
    if (page === "python") return overview();
    if (page.startsWith("python:")) {
      const ex = exerciseById[page.slice(7)];
      if (!ex) return overview();
      if (ex.kind !== "questions") queueMicrotask(() => ensureRunner());
      return exercisePage(ex);
    }
    return null;
  }
  const crumb = (page) => (page === "python" ? "Python workspace" : "Python workspace · " + (exerciseById[page.slice(7)]?.title ?? ""));
  return { prepare, storageReport: () => backing?.report ?? null, render, crumb, click, input, change, keydown, passport, statusOf: (id) => status(st(), id), exercises: EXERCISES };
}
