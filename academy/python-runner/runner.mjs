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
  packagesMs: 180_000, // for pandas and the like to arrive, on a slow connection
  graceMs: 1500, // after an interrupt request, before terminate()
});

const { hostOrigins, packages = [] } = await (await fetch("config.json", { cache: "no-store" })).json();
let host = null; // the origin that said hello first; fixed afterwards
let active = null; // current worker generation: { worker, ready, resolveReady, settled, loaded, cancelled }
let worker = null;
let workerReady = null;
let current = null;
let sentReady = false;
let initFailure = null; // set when Python could not be loaded at all
let initFailures = 0; // consecutive failed initializations
let generation = 0;
const sab = typeof SharedArrayBuffer === "function" && self.crossOriginIsolated ? new SharedArrayBuffer(4) : null;
const interrupt = sab ? new Int32Array(sab) : null;

const send = (msg) => host && parent.postMessage({ v: 1, ...msg }, host);

// One active worker. A test run never reuses an interpreter that already
// ran code: it switches to a fresh one (a spare is prepared in the
// background after each run, so this is usually instant). Plain runs reuse
// the active interpreter after a partial reset done in the worker.
let workerUsed = false;
let spare = null; // generation entry

function settleEntry(entry, value) {
  if (!entry.settled) {
    entry.settled = true;
    entry.resolveReady(value);
  }
}

function cancelEntry(entry, value = { cancelled: true }) {
  if (!entry || entry.cancelled) return;
  entry.cancelled = true;
  settleEntry(entry, value);
  try { entry.worker.terminate(); } catch {}
}

function spawn() {
  const entry = { generation: ++generation, worker: null, ready: null, resolveReady: null, settled: false, loaded: false, cancelled: false };
  entry.ready = new Promise((resolve) => (entry.resolveReady = resolve));
  const w = new Worker("worker.mjs", { type: "module" });
  entry.worker = w;
  const failInit = (message) => {
    if (entry.cancelled) return;
    const text = String(message ?? "").slice(0, 120);
    if (entry !== active) {
      // A spare that failed: forget it; the next fresh start will say why.
      if (spare === entry) spare = null;
      cancelEntry(entry);
      return;
    }
    initFailures++;
    if (initFailures >= 2) {
      // Python never loaded (missing files, blocked download, old browser):
      // say so instead of restarting forever.
      initFailure = "Python could not be loaded in this browser" + (text ? ` (${text})` : "") + ".";
      entry.cancelled = true;
      settleEntry(entry, { failed: true });
      try { w.terminate(); } catch {}
      active = null;
      worker = null;
      workerReady = entry.ready;
      return send({ type: "failed", reason: initFailure });
    }
    // Wake every waiter on this generation, then replace it with the next one.
    settleEntry(entry, { failed: true });
    startWorker();
  };
  w.onmessage = (e) => {
    if (entry.cancelled) return;
    const data = e?.data;
    if (data?.type === "loaded") {
      entry.loaded = true;
      initFailures = 0;
      settleEntry(entry, data);
      return;
    }
    if (data?.type === "initFailed") {
      failInit(data.message);
      return;
    }
    if (entry !== active) return; // late or spare generation: never reports a result
    onWorker(data);
  };
  w.onerror = (e) => {
    e?.preventDefault?.();
    if (entry.cancelled) return;
    if (!entry.loaded) {
      failInit(e?.message);
      return;
    }
    if (entry !== active) {
      if (spare === entry) spare = null;
      cancelEntry(entry);
      return;
    }
    if (current) finish("stopped", { message: "Python stopped unexpectedly (often: not enough memory). It was restarted; your code is still in the editor." });
    startWorker().then(() => send({ type: "restarted" }));
  };
  w.postMessage({ type: "init", interrupt: sab, packages });
  return entry;
}

function startWorker() {
  if (active) cancelEntry(active);
  const entry = spawn();
  active = entry;
  worker = entry.worker;
  workerReady = entry.ready;
  workerUsed = false;
  return entry.ready;
}

// Wait for the current generation only. A replaced generation resolves its
// waiters with a cancelled/failed marker so this loop can follow its successor.
async function waitForReady() {
  for (;;) {
    if (initFailure) return { failed: true };
    const entry = active;
    if (!entry) return { failed: true };
    const loaded = await entry.ready;
    if (initFailure) return { failed: true };
    if (entry !== active || entry.cancelled) continue;
    if (loaded?.failed) continue;
    return loaded;
  }
}

function useFreshWorker() {
  if (!workerUsed) return waitForReady();
  if (active) cancelEntry(active);
  if (spare) {
    active = spare;
    spare = null;
    worker = active.worker;
    workerReady = active.ready;
    workerUsed = false;
    return waitForReady();
  }
  startWorker();
  return waitForReady();
}

function prepareSpare() {
  if (spare || initFailure) return;
  spare = spawn();
}

const namesOf = (m) => (Array.isArray(m.names) ? m.names : []).slice(0, 10).map((x) => String(x).slice(0, 40));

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
  } else if (m.type === "loading") {
    // Once per run: the learner's time starts when the packages are there.
    if (current.loading) return;
    current.loading = true;
    const names = namesOf(m);
    clearTimeout(current.timer);
    current.timer = setTimeout(() => {
      send({ type: "stderr", id: m.id, text: `ModuleNotFoundError: ${names.join(", ")} could not be loaded here (the connection is too slow or was cut).\n` });
      finish("error", { error: "ModuleNotFoundError", ms: LIMITS.packagesMs });
      startWorker().then(() => send({ type: "restarted" }));
    }, LIMITS.packagesMs);
    send({ type: "loading", id: m.id, names });
  } else if (m.type === "packages") {
    if (current.loading === true) {
      current.loading = "done";
      current.startTimer();
    }
    send({ type: "packages", id: m.id, names: namesOf(m), ms: Number(m.ms) || 0 });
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
  if (!run.started) {
    // Stopping during initialization never waits for the old worker (which may
    // be loading Pyodide slowly or never finish): replace it immediately.
    finish("stopped", { message: reason, restarted: true });
    startWorker().then(() => send({ type: "restarted" }));
    return;
  }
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
    // Follow the active generation: a failed worker is replaced by startWorker,
    // and the replacement's loaded promise is the one that releases the waiting handshake.
    const loaded = await waitForReady();
    if (initFailure || !loaded || loaded.failed) {
      if (!initFailure) send({ type: "failed", reason: "Python could not be loaded in this browser." });
      return;
    }
    return send({ type: "ready", pyodide: loaded.version, loadMs: Math.round(loaded.ms), isolated: self.crossOriginIsolated === true, interrupt: !!interrupt });
  }
  if (!host) return;
  if (m.type === "stop") return stop("Stopped.");
  if (current) return send({ type: "rejected", reason: "busy", id: m.id });
  if (initFailure) return send({ type: "failed", reason: initFailure });
  const run = { id: m.id, chars: 0, figures: 0, project: Boolean(m.project), written: false, started: false };
  current = run;
  const loaded = await ((m.tests || m.project?.runTests) ? useFreshWorker() : waitForReady());
  if (current !== run) return; // stopped or replaced while waiting for initialization
  if (initFailure || !loaded || loaded.failed || !active) {
    if (current === run) current = null;
    if (initFailure) send({ type: "failed", reason: initFailure });
    return;
  }
  workerUsed = true;
  if (interrupt) Atomics.store(interrupt, 0, 0);
  run.started = true;
  send({ type: "started", id: run.id });
  run.startTimer = () => {
    clearTimeout(run.timer);
    run.timer = setTimeout(() => stop(`Time limit reached (${m.timeoutMs / 1000} s).`), m.timeoutMs);
  };
  run.startTimer();
  active.worker.postMessage({
    type: "run",
    id: run.id,
    code: m.code,
    files: m.files.map((f) => ({ name: f.name, bytes: f.bytes.slice(0) })), // copies: the worker never shares the host's buffers
    tests: m.tests ? { code: m.tests.code, seed: m.tests.seed } : null,
    argv: m.argv ?? [],
    project: m.project ? { entry: m.project.entry, runTests: !!m.project.runTests, files: m.project.files.map((f) => ({ path: f.path, text: f.text })) } : null,
  });
});

startWorker();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
// end of file
