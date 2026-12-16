// Runner page (distinct origin, embedded by the host). It owns one worker
// that runs Pyodide, validates every message from the host, enforces time
// and output limits, and restarts the worker after a stop or a crash.
// It stores nothing: saves belong to the host.

const LIMITS = Object.freeze({
  codeChars: 100_000,
  files: 5,
  fileBytes: 5_000_000,
  timeoutMs: { min: 100, max: 120_000 },
  outputChars: 200_000, // per run, stdout + stderr
  figures: 5,
  figureBytes: 2_000_000,
  graceMs: 1500, // after an interrupt request, before terminate()
});
const PACKAGES = new Set(["numpy", "pandas", "matplotlib", "scipy"]); // allow-list

const { hostOrigin } = await (await fetch("config.json")).json();
let worker = null;
let workerReady = null;
let current = null; // { id, timer, chars, figures }
let sab = typeof SharedArrayBuffer === "function" && self.crossOriginIsolated ? new SharedArrayBuffer(4) : null;
let interrupt = sab ? new Int32Array(sab) : null;

const send = (msg) => parent.postMessage({ v: 1, ...msg }, hostOrigin);

function startWorker() {
  worker?.terminate();
  worker = new Worker("worker.js", { type: "module" });
  workerReady = new Promise((resolve) => {
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === "loaded") return resolve(m);
      onWorker(m);
    };
  });
  worker.onerror = (e) => {
    if (current) finish("error", { message: "The Python worker crashed: " + (e.message || "unknown error") + ". It was restarted." });
    startWorker();
  };
  worker.postMessage({ type: "init", interrupt: sab });
  return workerReady;
}

function onWorker(m) {
  if (!current || m.id !== current.id) return;
  if (m.type === "stdout" || m.type === "stderr") {
    if (current.chars >= LIMITS.outputChars) return;
    let text = String(m.text);
    if (current.chars + text.length > LIMITS.outputChars) {
      text = text.slice(0, LIMITS.outputChars - current.chars) + "\n[Output truncated: more than " + LIMITS.outputChars.toLocaleString("en-GB") + " characters.]\n";
    }
    current.chars += text.length;
    send({ type: m.type, id: m.id, text });
  } else if (m.type === "figure") {
    if (current.figures >= LIMITS.figures || typeof m.png !== "string" || m.png.length > LIMITS.figureBytes * 1.4) return;
    current.figures++;
    send({ type: "figure", id: m.id, png: m.png });
  } else if (m.type === "done" || m.type === "error") {
    finish(m.type, { message: m.message, ms: m.ms, packagesMs: m.packagesMs });
  }
}

function finish(type, extra = {}) {
  if (!current) return;
  clearTimeout(current.timer);
  clearTimeout(current.kill);
  send({ type, id: current.id, ...extra });
  current = null;
}

// Stop: ask Python to raise KeyboardInterrupt (if SharedArrayBuffer is
// available), then terminate the worker if it has not stopped in time.
function stop(reason) {
  if (!current) return;
  const run = current;
  if (interrupt) Atomics.store(interrupt, 0, 2); // SIGINT
  run.kill = setTimeout(async () => {
    if (current !== run) return;
    finish("stopped", { message: reason + " The worker was terminated and restarted.", hard: true });
    await startWorker();
    send({ type: "restarted" });
  }, interrupt ? LIMITS.graceMs : 0);
  run.stopReason = reason;
}

// ---------- Message validation ----------
const isName = (s) => typeof s === "string" && /^[A-Za-z0-9_.-]{1,64}$/.test(s) && !s.startsWith(".");
function valid(m) {
  if (!m || typeof m !== "object" || m.v !== 1 || typeof m.type !== "string") return "bad envelope";
  if (m.type === "run") {
    if (typeof m.id !== "string" || m.id.length > 64) return "bad id";
    if (typeof m.code !== "string") return "bad code";
    if (m.code.length > LIMITS.codeChars) return "code too long";
    if (!Number.isInteger(m.timeoutMs) || m.timeoutMs < LIMITS.timeoutMs.min || m.timeoutMs > LIMITS.timeoutMs.max) return "bad timeout";
    if (!Array.isArray(m.files) || m.files.length > LIMITS.files) return "too many files";
    for (const f of m.files) if (!f || !isName(f.name) || !(f.bytes instanceof ArrayBuffer) || f.bytes.byteLength > LIMITS.fileBytes) return "bad file";
    return null;
  }
  if (m.type === "stop" || m.type === "ping") return null;
  return "unknown type";
}

addEventListener("message", async (e) => {
  // Only the embedding host, from its exact origin, is listened to.
  if (e.origin !== hostOrigin || e.source !== parent) return;
  const m = e.data;
  const problem = valid(m);
  if (problem) return send({ type: "rejected", reason: problem });
  if (m.type === "ping") return send({ type: "pong", isolated: self.crossOriginIsolated === true, interrupt: !!interrupt });
  if (m.type === "stop") return stop("Stopped.");
  if (current) return send({ type: "rejected", reason: "a run is in progress", id: m.id });
  current = { id: m.id, chars: 0, figures: 0 };
  const t0 = performance.now();
  await workerReady;
  if (interrupt) Atomics.store(interrupt, 0, 0);
  current.timer = setTimeout(() => stop(`Time limit reached (${m.timeoutMs / 1000} s).`), m.timeoutMs);
  // Files are copied (structured clone): the worker never sees the host's buffers.
  worker.postMessage({ type: "run", id: m.id, code: m.code, files: m.files.map((f) => ({ name: f.name, bytes: f.bytes.slice(0) })), allowed: [...PACKAGES], queuedMs: performance.now() - t0 });
});

const t0 = performance.now();
const loaded = await startWorker();
send({ type: "ready", loadMs: Math.round(performance.now() - t0), pyodide: loaded.version, isolated: self.crossOriginIsolated === true, interrupt: !!interrupt });

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
