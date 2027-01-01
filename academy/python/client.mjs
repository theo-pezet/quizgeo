// Academy side of the Python runner protocol (v1, academy/python/PROTOCOL.md).
// Creates the runner iframe on first use only (Pyodide is never loaded by
// the Finance Lab), checks the origin and the source of every message, and
// matches replies to the current request id: anything stale is dropped.

export const HOST_LIMITS = Object.freeze({ outputChars: 120_000, pngBase64Chars: 1_500_000, figures: 3, testResults: 50, written: { files: 12, chars: 200_000 }, startMs: 60_000, packagesMs: 180_000 });

let configPromise = null;
// The runner's address, null when this copy has none, or OFFLINE when the
// question got no answer: that says nothing about this copy, so it is asked
// again at the next start.
const OFFLINE = Symbol("offline");
export function runnerOrigin() {
  configPromise ??= (async () => {
    try {
      // In the single-file preview there is no file next to this module.
      const url = new URL("./runner-origin.json", import.meta.url);
      const r = await fetch(url, { cache: "no-store" }).catch(() => null);
      if (!r) {
        if (!/^https?:$/.test(url.protocol)) return null;
        configPromise = null;
        return OFFLINE;
      }
      const c = r.ok ? await r.json() : {};
      const o = typeof c.runnerOrigin === "string" ? new URL(c.runnerOrigin).origin : null;
      // The runner must never run on Academy's own origin.
      return o && o !== location.origin && /^https?:$/.test(location.protocol) ? o : null;
    } catch {
      return null;
    }
  })();
  return configPromise;
}

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/;
// The message shown when Python did not start in time (exported for tests).
export function startFailure(heard, limit, hostname = globalThis.location?.hostname ?? "") {
  const s = Math.round(limit / 1000);
  if (heard) return `Python did not finish loading within ${s} s. A slow connection can cause this the first time. Reload the page and try again; your code is kept.`;
  if (LOCAL.test(hostname)) return `The Python runner did not answer within ${s} s. Check that it is running (python3 academy/tools/serve-python.py), then try again.`;
  return `The Python runner did not answer within ${s} s. Reload the page and try again; your code is kept. If it happens again, note the time and your browser.`;
}

export function createClient() {
  let origin = null;
  let frame = null;
  let readyInfo = null;
  let heard = false; // the runner page answered at least once (QA-001 diagnostics)
  let readyWaiters = [];
  let current = null; // { id, resolve, out, tests, figures, onOutput }
  const listeners = new Set();
  let seq = 0;

  function onMessage(e) {
    if (!frame || e.source !== frame.contentWindow || e.origin !== origin) return;
    const m = e.data;
    if (!m || typeof m !== "object" || m.v !== 1 || typeof m.type !== "string") return;
    heard = true;
    if (m.type === "starting") return emit({ type: "starting" });
    if (m.type === "ready") {
      clearTimeout(startTimer);
      readyInfo = { pyodide: String(m.pyodide).slice(0, 20), loadMs: Number(m.loadMs) || 0, isolated: m.isolated === true, interrupt: m.interrupt === true };
      readyWaiters.splice(0).forEach((r) => r(readyInfo));
      return emit({ type: "ready", info: readyInfo });
    }
    if (m.type === "restarted") return emit({ type: "restarted" });
    if (m.type === "failed") return fail(typeof m.reason === "string" ? m.reason.slice(0, 200) : "Python could not be loaded.");
    if (!current || m.id !== current.id) return; // stale reply from an earlier request
    const run = current;
    if (m.type === "stdout" || m.type === "stderr") {
      if (run.chars >= HOST_LIMITS.outputChars || typeof m.text !== "string") return;
      const text = m.text.slice(0, HOST_LIMITS.outputChars - run.chars);
      run.chars += text.length;
      run.out.push([m.type, text]);
      run.onOutput?.(m.type, text);
    } else if (m.type === "figure") {
      if (run.figures.length < HOST_LIMITS.figures && typeof m.png === "string" && m.png.length <= HOST_LIMITS.pngBase64Chars && /^[A-Za-z0-9+/]+=*$/.test(m.png)) run.figures.push(m.png);
    } else if (m.type === "written") {
      // Files a project wrote: names and texts only, never opened as a page.
      if (run.project && !run.written)
        run.written = {
          files: (Array.isArray(m.files) ? m.files : [])
            .slice(0, HOST_LIMITS.written.files)
            .filter((f) => typeof f?.path === "string" && f.path.length <= 120 && /^[A-Za-z0-9_-][A-Za-z0-9_.-]*(\/[A-Za-z0-9_-][A-Za-z0-9_.-]*){0,2}$/.test(f.path))
            .map((f) => ({ path: f.path, size: Number(f.size) || 0, text: typeof f.text === "string" && f.text.length <= HOST_LIMITS.written.chars ? f.text : null })),
          more: Math.max(0, Math.min(999, Math.trunc(Number(m.more)) || 0)),
        };
    } else if (m.type === "started") {
      run.watch();
    } else if (m.type === "loading") {
      if (run.loading) return;
      run.loading = true;
      run.watch(HOST_LIMITS.packagesMs);
      run.onOutput?.("status", `Loading ${Array.isArray(m.names) ? m.names.slice(0, 10).map((x) => String(x).slice(0, 40)).join(", ") : "packages"}… (longer the first time)`);
    } else if (m.type === "packages") {
      run.watch();
      run.packages = { names: Array.isArray(m.names) ? m.names.slice(0, 10).map(String) : [], ms: Number(m.ms) || 0 };
      run.onOutput?.("status", `Loaded ${run.packages.names.join(", ")} in ${(run.packages.ms / 1000).toFixed(1)} s`);
    } else if (m.type === "tests") {
      run.tests = Array.isArray(m.results)
        ? m.results.slice(0, HOST_LIMITS.testResults).map((r) => ({ name: String(r?.name ?? "").slice(0, 80), doc: String(r?.doc ?? "").slice(0, 300), ok: r?.ok === true, message: String(r?.message ?? "").slice(0, 600), ...(typeof r?.file === "string" ? { file: r.file.slice(0, 120) } : {}) }))
        : [];
      run.ownTests = m.own === true;
    } else if (["done", "error", "stopped", "rejected"].includes(m.type)) {
      current = null;
      clearTimeout(run.watchdog);
      run.resolve({ type: m.type, error: typeof m.error === "string" ? m.error.slice(0, 80) : null, message: typeof m.message === "string" ? m.message.slice(0, 200) : typeof m.reason === "string" ? m.reason.slice(0, 80) : null, out: run.out, tests: run.tests, figures: run.figures, packages: run.packages ?? null, written: run.written ?? null, ownTests: run.ownTests === true, ms: Number(m.ms) || 0, wallMs: performance.now() - run.t0 });
    }
  }
  const emit = (ev) => listeners.forEach((f) => f(ev));
  let startTimer = null;
  // Gives up on starting: removes the iframe and its listener so that a new
  // attempt starts clean, and tells every waiter why.
  function fail(reason) {
    clearTimeout(startTimer);
    teardown();
    readyWaiters.splice(0).forEach((r) => r({ error: reason }));
    current?.giveUp();
    emit({ type: "failed", reason });
  }
  function teardown() {
    frame?.remove();
    frame = null;
    readyInfo = null;
    heard = false;
    removeEventListener("message", onMessage);
  }

  return {
    on: (f) => (listeners.add(f), () => listeners.delete(f)),
    info: () => readyInfo,
    origin: () => origin,
    busy: () => !!current,
    // Starts the runner if needed. Resolves with ready info, or null if no
    // runner is configured for this Academy (e.g. the single-file preview).
    // Resolves with the ready info; with null if no runner is configured
    // here (single-file preview); or with { error } if it did not start in
    // time or Python could not load. Call start() again to retry.
    async start() {
      if (readyInfo) return readyInfo;
      if (!origin) {
        const found = await runnerOrigin();
        if (found === OFFLINE) return { error: "The connection was cut before Python could load." };
        origin = found;
      }
      if (!origin) return null;
      if (!frame) {
        clearTimeout(startTimer);
        // (globalThis.__skilltrailPythonStartMs shortens the wait in browser tests.)
        const limit = Number(globalThis.__skilltrailPythonStartMs) || HOST_LIMITS.startMs;
        // Two different failures, two different messages: the runner page
        // never answered (it could not be opened or loaded), or it answered
        // but Python itself did not finish loading.
        startTimer = setTimeout(() => fail(startFailure(heard, limit)), limit);
        addEventListener("message", onMessage);
        frame = document.createElement("iframe");
        frame.title = "Python runner";
        frame.hidden = true;
        frame.setAttribute("sandbox", "allow-scripts allow-same-origin"); // its own origin: not Academy's
        frame.setAttribute("allow", "cross-origin-isolated");
        // The runner may still be starting when its page fires "load": say
        // hello until it answers (it replies once Python is ready).
        frame.addEventListener("load", () => {
          const hello = () => !readyInfo && frame && (frame.contentWindow.postMessage({ v: 1, type: "hello" }, origin), setTimeout(hello, 300));
          hello();
        });
        frame.addEventListener("error", () => fail("The Python runner page could not be opened."));
        // "/" and not "/index.html": the hosted runner redirects
        // /index.html to /, and a redirect must never sit between Academy
        // and the runner page (QA-001).
        frame.src = origin + "/";
        document.body.append(frame);
      }
      return new Promise((r) => readyWaiters.push(r));
    },
    // project: { entry, files: [{ path, text }], runTests? } — a multi-file
    // project (only the open project's files: never the whole save).
    // code is then the entry file's text.
    run(code, { files = [], tests = null, timeoutMs = 10000, argv = [], onOutput, project = null } = {}) {
      if (!readyInfo) return Promise.resolve({ type: "rejected", message: "not ready", out: [], tests: null, figures: [] });
      if (current) return Promise.resolve({ type: "rejected", message: "busy", out: [], tests: null, figures: [] });
      const id = "r" + ++seq + "-" + Math.random().toString(36).slice(2, 10);
      return new Promise((resolve) => {
        current = { id, resolve, project: Boolean(project), out: [], tests: null, figures: [], chars: 0, onOutput, t0: performance.now() };
        // If the runner itself stops answering (its process crashed), give
        // up on this run and rebuild the runner on the next start().
        const giveUp = (current.giveUp = () => {
          if (current?.id !== id) return;
          const run = current;
          current = null;
          teardown();
          emit({ type: "lost" });
          resolve({ type: "stopped", error: null, message: "The Python runner stopped answering while running your code. It will be restarted at the next run; your code is still in the editor.", out: run.out, tests: null, figures: [], ms: 0, wallMs: performance.now() - run.t0 });
        });
        current.watch = (more = 0) => {
          clearTimeout(run.watchdog);
          run.watchdog = setTimeout(giveUp, timeoutMs + more + 15000);
        };
        const run = current;
        run.watch(HOST_LIMITS.startMs); // a fresh Python may have to start first
        frame.contentWindow.postMessage({ v: 1, type: "run", id, code, files, tests, timeoutMs, argv, ...(project ? { project } : {}) }, origin);
      });
    },
    stop() {
      if (current && frame) frame.contentWindow.postMessage({ v: 1, type: "stop" }, origin);
    },
    // For tests only: the frame's window, to post raw messages.
    _frame: () => frame,
  };
}
