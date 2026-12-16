// Python worker: loads Pyodide from the runner origin and runs one program
// at a time in a fresh namespace. The page around it enforces limits.
import { loadPyodide } from "./pyodide/pyodide.mjs";

let py = null;
const post = (m) => self.postMessage(m);

self.onmessage = async (e) => {
  const m = e.data;
  if (m.type === "init") {
    const t0 = performance.now();
    py = await loadPyodide({ indexURL: new URL("./pyodide/", import.meta.url).href, env: { MPLBACKEND: "Agg", HOME: "/home/learner" } });
    if (m.interrupt) py.setInterruptBuffer(new Int32Array(m.interrupt));
    // Defence in depth only (the origin and its CSP are the boundary): remove
    // network and storage APIs the learner's code has no use for.
    // Some are own properties of the global object, others accessors on
    // its prototypes: remove them along the whole chain.
    for (const k of ["XMLHttpRequest", "WebSocket", "EventSource", "indexedDB", "caches", "BroadcastChannel", "importScripts", "WebTransport"]) {
      for (let o = self; o; o = Object.getPrototypeOf(o)) {
        try {
          delete o[k];
        } catch {}
      }
    }
    post({ type: "loaded", version: py.version, ms: performance.now() - t0 });
    return;
  }
  if (m.type !== "run") return;
  const id = m.id;
  const t0 = performance.now();
  let packagesMs = 0;
  try {
    // A clean /data for each run, holding only the files sent with it.
    py.runPython("import shutil, os\nshutil.rmtree('/data', ignore_errors=True)\nos.makedirs('/data')");
    for (const f of m.files) py.FS.writeFile("/data/" + f.name, new Uint8Array(f.bytes));
    py.setStdout({ batched: (text) => post({ type: "stdout", id, text: text + "\n" }) });
    py.setStderr({ batched: (text) => post({ type: "stderr", id, text: text + "\n" }) });
    const wanted = py.pyimport("pyodide.code").find_imports(m.code).toJs();
    const known = new Set(Object.keys(py.lockfile?.packages ?? {}));
    const needed = wanted.filter((n) => known.has(n.toLowerCase()) || ["numpy", "pandas", "matplotlib", "scipy"].includes(n));
    const refused = needed.filter((n) => !m.allowed.includes(n));
    if (refused.length) throw new Error("Package not available in this workspace: " + refused.join(", "));
    if (needed.length) {
      const p0 = performance.now();
      await py.loadPackage(needed, { messageCallback: () => {}, errorCallback: (t) => post({ type: "stderr", id, text: t + "\n" }) });
      packagesMs = performance.now() - p0;
    }
    const ns = py.globals.get("dict")();
    ns.set("__name__", "__main__");
    try {
      await py.runPythonAsync(m.code, { globals: ns, filename: "main.py" });
      if (needed.includes("matplotlib")) {
        const figs = py.runPython(`
import io, base64, sys
out = []
if "matplotlib.pyplot" in sys.modules:
    import matplotlib.pyplot as plt
    for n in plt.get_fignums()[:5]:
        b = io.BytesIO(); plt.figure(n).savefig(b, format="png", dpi=96); out.append(base64.b64encode(b.getvalue()).decode())
    plt.close("all")
out`).toJs();
        for (const png of figs) post({ type: "figure", id, png });
      }
    } finally {
      ns.destroy();
    }
    post({ type: "done", id, ms: performance.now() - t0, packagesMs });
  } catch (err) {
    // Python errors arrive as PythonError with the traceback in .message.
    post({ type: "stderr", id, text: String(err.message ?? err) + "\n" });
    post({ type: "error", id, message: String(err.type ?? err.name ?? "Error"), ms: performance.now() - t0, packagesMs });
  }
};
