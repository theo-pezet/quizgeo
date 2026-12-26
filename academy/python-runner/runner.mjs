// Skilltrail Python runner (separate origin, embedded by Academy).
// Owns one worker running Pyodide. Validates every message, enforces time,
// output, file and figure limits, and restarts the worker after a forced
// stop or a crash. Stores nothing. Protocol: academy/python/PROTOCOL.md.

export const LIMITS = Object.freeze({
  messageCodeChars: 200_000, // = a project file
  testsChars: 60_000,
  files: 5,
  fileBytes: 2_000_000,
  timeoutMs: { min: 100, max: 60_000 },
  outputChars: 100_000, // per run, stdout + stderr together
  chunkChars: 16_000, // per message to the host
  figures: 3,
  project: { files: 30, fileChars: 200_000, dataChars: 2_000_000, totalChars: 5_000_000 },
  figureBase64Chars: 1_500_000,
  written: { files: 12, chars: 200_000, totalChars: 500_000 }, // files a project wrote, shown as text
  graceMs: 1500, // after an interrupt request, before terminate()
});

const { hostOrigins, packages = [] } = await (await fetch("config.json", { cache: "no-store" })).json();
let host = null; // the origin that said hello first; fixed afterwards
let worker = null;
let workerReady = null;
let current = null;
let sentReady = false;
let initFailure = null; // set when Python could not be loaded at all
let initFailures = 0;
const sab = typeof SharedArrayBuffer === "function" && self.crossOriginIsolated ? new SharedArrayBuffer(4) : null;
const interrupt = sab ? new Int32Array(sab) : null;

const send = (msg) => host && parent.postMessage({ v: 1, ...msg }, host);

// One active worker. A test run never reuses an interpreter that already
// ran code: it switches to a fresh one (a spare is prepared in the
// background after each run, so this is usually instant). Plain runs reuse
// the active interpreter after a partial reset done in the worker.
let workerUsed = false;
let spare = null; // { worker, ready }

function spawn() {
  const w = new Worker("worker.mjs", { type: "module" });
  let resolveReady;
  const ready = new Promise((r) => (resolveReady = r));
  let loaded = false;
  ready.then(() => (loaded = true));
  w.onmessage = (e) => (e.data?.type === "loaded" ? resolveReady(e.data) : e.data?.type === "initFailed" ? w.onerror({ message: String(e.data.message ?? "").slice(0, 120) }) : w === worker && onWorker(e.data));
  w.onerror = (e) => {
    e?.preventDefault?.();
    if (w !== worker) {
      // A spare that failed: forget it; the next fresh start will say why.
      if (spare?.worker === w) spare = null;
      return;
    }
    if (!loaded) {
      // Python never loaded (missing files, blocked download, old browser):
      // say so instead of restarting forever.
      initFailures++;
      if (initFailures >= 2) {
        initFailure = "Python could not be loaded in this browser" + (e?.message ? ` (${String(e.message).slice(0, 120)})` : "") + ".";
        w.terminate();
        resolveReady({ failed: true }); // releases a hello waiting for this worker
        return send({ type: "failed", reason: initFailure });
      }
      return startWorker();
    }
    if (current) finish("stopped", { message: "Python stopped unexpectedly (often: not enough memory). It was restarted; your code is still in the editor." });
    startWorker().then(() => send({ type: "restarted" }));
  };
  w.postMessage({ type: "init", interrupt: sab, packages });
  return { worker: w, ready };
}

function startWorker() {
  worker?.terminate();
  const s = spawn();
  worker = s.worker;
  workerReady = s.ready;
  workerUsed = false;
  return workerReady;
}

function useFreshWorker() {
  if (!workerUsed) return workerReady;
  worker?.terminate();
  if (spare) {
    ({ worker, ready: workerReady } = spare);
    spare = null;
    workerUsed = false;
    return workerReady;
  }
  return startWorker();
}

function prepareSpare() {
  if (spare || initFailure) return;
  spare = spawn();
}

function onWorker(m) {
  if (!m || !current || m.id !== current.id) return; // stale or forged
  if (m.type === "stdout" || m.type === "stderr") {
    if (current.chars >= LIMITS.outputChars) return;
    let text = String(m.text);
    if (current.chars + text.length > LIMITS.outputChars) text = text.slice(0, LIMITS.outputChars - current.chars) + `\n[Output truncated after ${LIMITS.outputChars.toLocaleString("en-GB")} characters.]\n`;
    current.chars += text.length;
    for (let i = 0; i < text.length; i += LIMITS.chunkChars) send({ type: m.type, id: m.id, text: text.slice(i, i + LIMITS.chunkChars) });
  } else if (m.type === "figure") {
    if (current.figures >= LIMITS.figures || typeof m.png !== "string" || m.png.length > LIMITS.figureBase64Chars || !/^[A-Za-z0-9+/]+=*$/.test(m.png)) return;
    current.figures++;
    send({ type: "figure", id: m.id, png: m.png });
  } else if (m.type === "written") {
    if (current.written || !current.project) return; // once, for a project
    current.written = true;
    send({ type: "written", id: m.id, ...checkWritten(m) });
  } else if (m.type === "packages") {
    send({ type: "packages", id: m.id, names: (Array.isArray(m.names) ? m.names : []).slice(0, 10).map((x) => String(x).slice(0, 40)), ms: Number(m.ms) || 0 });
  } else if (m.type === "tests") {
    const results = Array.isArray(m.results) ? m.results.slice(0, 50).map((r) => ({ name: String(r.name).slice(0, 80), doc: String(r.doc).slice(0, 300), ok: r.ok === true, message: String(r.message).slice(0, 600), ...(typeof r.file === "string" ? { file: r.file.slice(0, 120) } : {}) })) : [];
    send({ type: "tests", id: m.id, results, own: m.own === true });
  } else if (m.type === "done" || m.type === "error") {
    finish(m.type, { error: m.error ? String(m.error).slice(0, 80) : undefined, ms: Number(m.ms) || 0 });
  }
}

function finish(type, extra = {}) {
  if (!current) return;
  clearTimeout(current.timer);
  clearTimeout(current.kill);
  send({ type, id: current.id, ...extra });
  current = null;
  setTimeout(prepareSpare, 500);
}

function stop(reason) {
  if (!current) return;
  const run = current;
  if (interrupt) Atomics.store(interrupt, 0, 2); // SIGINT → KeyboardInterrupt
  clearTimeout(run.kill);
  run.kill = setTimeout(async () => {
    if (current !== run) return;
    finish("stopped", { message: reason, restarted: true });
    await startWorker();
    send({ type: "restarted" });
  }, interrupt ? LIMITS.graceMs : 0);
}

// ---------- Validation ----------
// Project paths (same rules as academy/python/projects.mjs, checked again
// here: the runner trusts nothing it receives).
const SEGMENT = /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,59}$/;
const isPath = (p) => typeof p === "string" && p.length <= 120 && /\.(py|csv|json|txt|html|md)$/.test(p) && p.split("/").length <= 3 && p.split("/").every((x) => x !== "." && x !== ".." && SEGMENT.test(x));
function checkProject(p) {
  if (typeof p !== "object" || p === null || Array.isArray(p)) return "bad project";
  if (!Array.isArray(p.files) || p.files.length < 1 || p.files.length > LIMITS.project.files) return "bad project files";
  const seen = new Set();
  let total = 0;
  for (const f of p.files) {
    if (!f || typeof f !== "object" || !isPath(f.path) || typeof f.text !== "string") return "bad project file";
    if (f.text.length > (/\.(csv|json|txt|html)$/.test(f.path) ? LIMITS.project.dataChars : LIMITS.project.fileChars)) return "project file too large";
    if (seen.has(f.path.toLowerCase())) return "duplicate project path";
    seen.add(f.path.toLowerCase());
    total += f.text.length;
  }
  if (total > LIMITS.project.totalChars) return "project too large";
  if (typeof p.entry !== "string" || !p.entry.endsWith(".py") || !p.files.some((f) => f.path === p.entry)) return "bad entry";
  if (p.runTests !== undefined && typeof p.runTests !== "boolean") return "bad project mode";
  return null;
}
// The files a project wrote come from learner code: names and sizes are checked,
// and a content that is refused leaves the name alone.
const WRITTEN_NAME = /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,59}$/;
export function checkWritten(m) {
  const files = [];
  let total = 0;
  for (const f of Array.isArray(m.files) ? m.files.slice(0, LIMITS.written.files) : []) {
    if (!f || typeof f.path !== "string" || f.path.length > 120 || f.path.split("/").length > 3 || !f.path.split("/").every((x) => WRITTEN_NAME.test(x))) continue;
    const text = typeof f.text === "string" && f.text.length <= LIMITS.written.chars && total + f.text.length <= LIMITS.written.totalChars ? f.text : null;
    total += text?.length ?? 0;
    files.push({ path: f.path, size: Number.isSafeInteger(f.size) && f.size >= 0 ? f.size : 0, text });
  }
  return { files, more: Number.isSafeInteger(m.more) && m.more > 0 ? Math.min(m.more, 999) : 0 };
}
const isName = (s) => typeof s === "string" && /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,63}$/.test(s) && !s.includes("..");
export function validate(m) {
  if (!m || typeof m !== "object" || Array.isArray(m) || m.v !== 1 || typeof m.type !== "string") return "bad envelope";
  if (m.type === "hello" || m.type === "stop") return null;
  if (m.type !== "run") return "unknown type";
  if (typeof m.id !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(m.id)) return "bad id";
  if (typeof m.code !== "string") return "bad code";
  if (m.code.length > LIMITS.messageCodeChars) return "code too long";
  if (!Number.isInteger(m.timeoutMs) || m.timeoutMs < LIMITS.timeoutMs.min || m.timeoutMs > LIMITS.timeoutMs.max) return "bad timeout";
  if (!Array.isArray(m.files) || m.files.length > LIMITS.files) return "too many files";
  for (const f of m.files) if (!f || typeof f !== "object" || !isName(f.name) || !(f.bytes instanceof ArrayBuffer) || f.bytes.byteLength > LIMITS.fileBytes) return "bad file";
  if (m.argv !== undefined && (!Array.isArray(m.argv) || m.argv.length > 10 || !m.argv.every((a) => typeof a === "string" && a.length <= 200))) return "bad argv";
  if (m.project !== undefined && m.project !== null) {
    const bad = checkProject(m.project);
    if (bad) return bad;
    if (m.code !== m.project.files.find((f) => f.path === m.project.entry).text) return "code is not the entry file";
  }
  if (m.tests !== undefined && m.tests !== null) {
    if (typeof m.tests !== "object" || typeof m.tests.code !== "string" || m.tests.code.length > LIMITS.testsChars || !Number.isInteger(m.tests.seed)) return "bad tests";
  }
  return null;
}

addEventListener("message", async (e) => {
  if (e.source !== parent || !hostOrigins.includes(e.origin)) return; // anyone else: ignored
  if (host && e.origin !== host) return;
  const m = e.data;
  const problem = validate(m);
  if (problem) return host && send({ type: "rejected", reason: problem, id: typeof m?.id === "string" ? m.id.slice(0, 64) : undefined });
  if (m.type === "hello") {
    if (initFailure) return (host = e.origin), send({ type: "failed", reason: initFailure });
    if (host && sentReady) return; // repeated hellos while starting
    host = e.origin;
    sentReady = true;
    send({ type: "starting" }); // the page is up; Python may still be loading
    // A worker that failed to load is replaced (startWorker): wait for the
    // current one, not the promise of a worker that no longer exists.
    let loaded;
    for (let p = null; p !== workerReady; ) loaded = await (p = workerReady);
    if (initFailure) return send({ type: "failed", reason: initFailure });
    return send({ type: "ready", pyodide: loaded.version, loadMs: Math.round(loaded.ms), isolated: self.crossOriginIsolated === true, interrupt: !!interrupt });
  }
  if (!host) return;
  if (m.type === "stop") return stop("Stopped.");
  if (current) return send({ type: "rejected", reason: "busy", id: m.id });
  current = { id: m.id, chars: 0, figures: 0, project: Boolean(m.project), written: false };
  if (m.tests || m.project?.runTests) await useFreshWorker();
  else await workerReady;
  workerUsed = true;
  if (interrupt) Atomics.store(interrupt, 0, 0);
  current.timer = setTimeout(() => stop(`Time limit reached (${m.timeoutMs / 1000} s).`), m.timeoutMs);
  worker.postMessage({
    type: "run",
    id: m.id,
    code: m.code,
    files: m.files.map((f) => ({ name: f.name, bytes: f.bytes.slice(0) })), // copies: the worker never shares the host's buffers
    tests: m.tests ? { code: m.tests.code, seed: m.tests.seed } : null,
    argv: m.argv ?? [],
    project: m.project ? { entry: m.project.entry, runTests: !!m.project.runTests, files: m.project.files.map((f) => ({ path: f.path, text: f.text })) } : null,
  });
});

startWorker();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
