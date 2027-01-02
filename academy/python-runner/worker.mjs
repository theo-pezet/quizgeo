// Python worker: loads Pyodide from the runner origin and runs one program
// at a time in a fresh namespace, then the exercise's tests. The runner page
// around it enforces the limits.
import { loadPyodide } from "./pyodide/pyodide.mjs";

// Packages beyond the standard library: the allow-list comes from the
// runner's own config.json ("packages"); a package is offered only if its
// wheel is also present next to the runtime (checked by Pyodide's sha256 on
// load). Academy cannot widen this list.
let PACKAGES = [];
let py = null;
let harness = null;
let flushAll = () => {};
const OUTPUT_CAP = 110_000; // the runner page caps at 100,000 and says so
const post = (m) => self.postMessage(m);
// What a project may show of the files it wrote. The runner page checks again.
const WRITTEN = { files: 12, chars: 200_000, total: 500_000, visited: 500 };

// The files that this run created or changed under /project. A file that is not
// text, or too long, is named without its content. Links are not followed.
function writtenFiles(sent) {
  const before = new Map(sent.map((f) => [f.path, f.text]));
  const files = [];
  let visited = 0, more = 0, total = 0;
  const walk = (dir, depth) => {
    for (const name of py.FS.readdir("/project" + dir).sort()) {
      if (name.startsWith(".") || name === "__pycache__" || ++visited > WRITTEN.visited) continue;
      const path = `${dir}/${name}`, { mode, size } = py.FS.lstat("/project" + path);
      if (py.FS.isDir(mode)) {
        if (depth < 3) walk(path, depth + 1);
        continue;
      }
      if (!py.FS.isFile(mode)) continue;
      let text = null;
      if (size <= WRITTEN.chars * 4) {
        try {
          text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(py.FS.readFile("/project" + path));
        } catch {}
      }
      if (text !== null && text === before.get(path.slice(1))) continue;
      if (files.length >= WRITTEN.files) {
        more++;
        continue;
      }
      if (text !== null && (text.length > WRITTEN.chars || total + text.length > WRITTEN.total || text.includes("\0"))) text = null;
      total += text?.length ?? 0;
      files.push({ path: path.slice(1), size, text });
    }
  };
  walk("", 1);
  return { files, more };
}

async function init(m) {
  const t0 = performance.now();
  PACKAGES = Array.isArray(m.packages) ? m.packages.filter((x) => typeof x === "string") : [];
  py = await loadPyodide({ indexURL: new URL("./pyodide/", import.meta.url).href, env: { HOME: "/home/learner", MPLBACKEND: "Agg", PYTHONWARNINGS: "ignore:FigureCanvasAgg is non-interactive" } });
  if (m.interrupt) py.setInterruptBuffer(new Int32Array(m.interrupt));
  harness = py.globals.get("dict")();
  py.runPython(await (await fetch(new URL("./harness.py", import.meta.url))).text(), { globals: harness });
  harness.get("take_baseline")();
  // Defence in depth (the separate origin and its CSP are the boundary):
  // remove network and storage APIs learner code has no use for.
  for (const k of ["XMLHttpRequest", "WebSocket", "EventSource", "indexedDB", "caches", "BroadcastChannel", "WebTransport", "importScripts"])
    for (let o = self; o; o = Object.getPrototypeOf(o))
      try {
        delete o[k];
      } catch {}
  post({ type: "loaded", version: py.version, ms: performance.now() - t0 });
}

self.onmessage = async (e) => {
  const m = e.data;
  if (m.type === "init") {
    // A rejected promise here would not reach the page's onerror: say it.
    const failed = (err) => post({ type: "initFailed", message: String(err?.message ?? err).slice(0, 120) });
    // When its main file is lost on the way, Pyodide only writes a warning and
    // waits without end: listen to the step that loads it.
    const load = WebAssembly.instantiateStreaming;
    WebAssembly.instantiateStreaming = (...args) => {
      const loading = load.apply(WebAssembly, args);
      loading.catch(failed);
      return loading;
    };
    try {
      await init(m);
    } catch (err) {
      failed(err);
    }
    WebAssembly.instantiateStreaming = load;
    return;
  }
  if (m.type !== "run") return;
  const id = m.id;
  const t0 = performance.now();
  const output = [];
  let outputChars = 0;
  let ns = null;
  try {
    harness.get("restore_baseline")();
    py.runPython("import shutil, os\nos.chdir('/')\nshutil.rmtree('/data', ignore_errors=True)\nos.makedirs('/data', exist_ok=True)\nos.chdir('/data')");
    for (const f of m.files) py.FS.writeFile("/data/" + f.name, new Uint8Array(f.bytes));
    // A multi-file project: its files under /project, which becomes the
    // working folder and the first place imports look (like "python main.py"
    // run from the project folder). Removed and rewritten at every run.
    py.runPython("import shutil\nshutil.rmtree('/project', ignore_errors=True)");
    if (m.project) {
      for (const f of m.project.files) {
        const dir = "/project/" + f.path.split("/").slice(0, -1).join("/");
        py.FS.mkdirTree(dir);
        py.FS.writeFile("/project/" + f.path, f.text);
      }
      py.runPython("import os, sys\nos.chdir('/project')\nsys.path.insert(0, '/project')");
    }
    // Output is sent in blocks (one message per line would flood the page)
    // and stops being sent past the cap; tests still see up to 1 MB of it.
    let buf = { stdout: "", stderr: "" };
    let sent = 0;
    const flush = (kind) => {
      if (buf[kind] && sent < OUTPUT_CAP) post({ type: kind, id, text: buf[kind] });
      sent += buf[kind].length;
      buf[kind] = "";
    };
    flushAll = () => (flush("stdout"), flush("stderr"));
    const write = (kind) => (t) => {
      if (kind === "stdout" && outputChars < 1_000_000) (output.push(t + "\n"), (outputChars += t.length + 1));
      if (sent >= OUTPUT_CAP) return;
      if (buf[kind === "stdout" ? "stderr" : "stdout"]) flush(kind === "stdout" ? "stderr" : "stdout"); // keep the order
      buf[kind] += t + "\n";
      if (buf[kind].length >= 8192) flush(kind);
    };
    py.setStdout({ batched: write("stdout") });
    py.setStderr({ batched: write("stderr") });
    const sources = m.project ? m.project.files.filter((f) => f.path.endsWith(".py")).map((f) => f.text) : [m.code];
    const imports = [...new Set(sources.flatMap((src) => { try { return py.pyimport("pyodide.code").find_imports(src).toJs(); } catch { return []; } }))];
    const known = py.lockfile?.packages ?? {};
    const outside = imports.filter((n) => known[n.toLowerCase()] && !PACKAGES.includes(n.toLowerCase()));
    if (outside.length) {
      post({ type: "stderr", id, text: `ModuleNotFoundError: ${outside.join(", ")} is not installed in this copy of the workspace${PACKAGES.length ? "" : " (standard library only)"}. Whoever runs it can add the scientific packages: python3 academy/tools/fetch-pyodide-packages.py numpy pandas matplotlib scipy.\n` });
      return post({ type: "error", id, error: "ModuleNotFoundError", ms: performance.now() - t0 });
    }
    const needed = imports.filter((n) => PACKAGES.includes(n.toLowerCase()));
    // Time-zone data: zoneinfo (and pandas, which uses it) need the tzdata
    // package in Pyodide (no system time-zone database). Loaded with them.
    if (PACKAGES.includes("tzdata") && imports.some((n) => n === "zoneinfo" || n === "pandas") && !needed.includes("tzdata")) needed.push("tzdata");
    if (needed.length) {
      const p0 = performance.now();
      post({ type: "loading", id, names: needed });
      try {
        // Pyodide only reports a package lost on the way: it does not throw.
        let lost = "";
        await py.loadPackage(needed.map((n) => n.toLowerCase()), { messageCallback: () => {}, errorCallback: (text) => { if (/^The following error occurred while loading/.test(text)) lost = "the connection is too slow or was cut"; } });
        if (lost) throw new Error(lost);
        // A project file with the name of a package is the learner's: it runs in their time.
        const own = (n) => m.project?.files.some((f) => f.path === n + ".py" || f.path.startsWith(n + "/"));
        harness.get("preload")(py.toPy(sources), py.toPy(needed.filter((n) => !own(n))));
      } catch (err) {
        post({ type: "stderr", id, text: `ModuleNotFoundError: ${needed.join(", ")} could not be loaded here (${String(err.message ?? err).split("\n")[0].slice(0, 160)}).\n` });
        return post({ type: "error", id, error: "ModuleNotFoundError", ms: performance.now() - t0 });
      }
      post({ type: "packages", id, names: needed, ms: Math.round(performance.now() - p0) });
    }
    ns = py.globals.get("dict")();
    ns.set("__name__", "__main__");
    // Command-line arguments for scripts (e.g. python utm_cleaner.py in.csv out.csv).
    const entry = m.project?.entry ?? "main.py";
    py.pyimport("sys").argv = py.toPy([entry, ...(m.argv ?? [])]);
    if (m.project?.runTests) {
      // The learner's own test files (test_*.py, tests/…): imported and their
      // test_ functions called, one result each. A small runner, not pytest.
      const paths = m.project.files.filter((f) => /(^|\/)test_[^/]*\.py$/.test(f.path) || f.path.startsWith("tests/")).map((f) => f.path);
      const results = harness.get("run_test_files")(py.toPy(paths));
      flushAll();
      post({ type: "tests", id, results: results.toJs({ dict_converter: Object.fromEntries }), own: true });
      results.destroy();
      return post({ type: "done", id, ms: performance.now() - t0 });
    }
    let exitCode = 0;
    try {
      exitCode = await harness.get("run_main")(m.code, ns, m.project ? "/project/" + entry : "main.py");
    } catch (err) {
      flushAll();
      post({ type: "stderr", id, text: cleanTraceback(String(err.message ?? err)) });
      return post({ type: "error", id, error: String(err.type ?? "Error"), ms: performance.now() - t0 });
    }
    if (exitCode !== 0) {
      flushAll();
      post({ type: "stderr", id, text: `[The program exited with code ${exitCode}.]\n` });
      return post({ type: "error", id, error: "SystemExit", ms: performance.now() - t0 });
    }
    flushAll();
    // Charts: figures left open by matplotlib are sent as PNG (never SVG/HTML).
    if (py.runPython("import sys\n'matplotlib.pyplot' in sys.modules")) {
      const figs = py.runPython(`
import io, base64, sys
_out = []
_plt = sys.modules["matplotlib.pyplot"]
for _n in _plt.get_fignums()[:3]:
    _b = io.BytesIO(); _plt.figure(_n).savefig(_b, format="png", dpi=96); _out.append(base64.b64encode(_b.getvalue()).decode())
_out`).toJs();
      for (const png of figs) post({ type: "figure", id, png });
    }
    if (m.project) {
      // Never a reason to lose the run: what cannot be read is left out.
      try {
        const written = writtenFiles(m.project.files);
        if (written.files.length) post({ type: "written", id, ...written });
      } catch {}
    }
    if (m.tests) {
      const results = harness.get("run_tests")(ns, m.tests.code, m.tests.seed, output.join(""));
      post({ type: "tests", id, results: results.toJs({ dict_converter: Object.fromEntries }) });
      results.destroy();
    }
    post({ type: "done", id, ms: performance.now() - t0 });
  } catch (err) {
    flushAll();
    post({ type: "stderr", id, text: cleanTraceback(String(err.message ?? err)) });
    post({ type: "error", id, error: String(err.type ?? err.name ?? "Error"), ms: performance.now() - t0 });
  } finally {
    flushAll = () => {};
    ns?.destroy();
  }
};

// Keeps the learner's frames: drops Pyodide's own internals from the top
// of the traceback ("File "/lib/python…/_pyodide/…"").
function cleanTraceback(text) {
  const lines = text.split("\n");
  const out = [];
  let skip = false;
  for (const line of lines) {
    if (/^\s+File "(\/lib\/python|<exec>)/.test(line)) {
      skip = true;
      continue;
    }
    if (skip && /^\s{4}/.test(line) && !/^\s+File /.test(line)) continue;
    skip = false;
    out.push(line);
  }
  return out.join("\n").trimEnd() + "\n";
}
// end of file
