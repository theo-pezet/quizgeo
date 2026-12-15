// Skilltrail Python runner (separate origin, embedded by Academy).
// Owns one worker running Pyodide. Validates every message, enforces time,
// output, file and figure limits, and restarts the worker after a forced
// stop or a crash. Stores nothing. Protocol: academy/python/PROTOCOL.md.

export const LIMITS = Object.freeze({
  messageCodeChars: 100_000,
  testsChars: 60_000,
  files: 5,
  fileBytes: 2_000_000,
  timeoutMs: { min: 100, max: 60_000 },
  outputChars: 100_000, // per run, stdout + stderr together
  chunkChars: 16_000, // per message to the host
  figures: 3,
  figureBase64Chars: 1_500_000,
  graceMs: 1500, // after an interrupt request, before terminate()
});

const { hostOrigins } = await (await fetch("config.json", { cache: "no-store" })).json();
let host = null; // the origin that said hello first; fixed afterwards
let worker = null;
let workerReady = null;
let current = null;
let sentReady = false;
const sab = typeof SharedArrayBuffer === "function" && self.crossOriginIsolated ? new SharedArrayBuffer(4) : null;
const interrupt = sab ? new Int32Array(sab) : null;

const send = (msg) => host && parent.postMessage({ v: 1, ...msg }, host);

function startWorker() {
  worker?.terminate();
  worker = new Worker("worker.mjs", { type: "module" });
  workerReady = new Promise((resolve) => {
    worker.onmessage = (e) => (e.data?.type === "loaded" ? resolve(e.data) : onWorker(e.data));
  });
  worker.onerror = () => {
    if (current) finish("stopped", { message: "Python stopped unexpectedly (often: not enough memory). It was restarted; your code is safe." });
    startWorker().then(() => send({ type: "restarted" }));
  };
  worker.postMessage({ type: "init", interrupt: sab });
  return workerReady;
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
  } else if (m.type === "tests") {
    const results = Array.isArray(m.results) ? m.results.slice(0, 50).map((r) => ({ name: String(r.name).slice(0, 80), doc: String(r.doc).slice(0, 300), ok: r.ok === true, message: String(r.message).slice(0, 600) })) : [];
    send({ type: "tests", id: m.id, results });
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
    if (host && sentReady) return; // repeated hellos while starting
    host = e.origin;
    sentReady = true;
    const loaded = await workerReady;
    return send({ type: "ready", pyodide: loaded.version, loadMs: Math.round(loaded.ms), isolated: self.crossOriginIsolated === true, interrupt: !!interrupt });
  }
  if (!host) return;
  if (m.type === "stop") return stop("Stopped.");
  if (current) return send({ type: "rejected", reason: "busy", id: m.id });
  current = { id: m.id, chars: 0, figures: 0 };
  await workerReady;
  if (interrupt) Atomics.store(interrupt, 0, 0);
  current.timer = setTimeout(() => stop(`Time limit reached (${m.timeoutMs / 1000} s).`), m.timeoutMs);
  worker.postMessage({
    type: "run",
    id: m.id,
    code: m.code,
    files: m.files.map((f) => ({ name: f.name, bytes: f.bytes.slice(0) })), // copies: the worker never shares the host's buffers
    tests: m.tests ? { code: m.tests.code, seed: m.tests.seed } : null,
    argv: m.argv ?? [],
  });
});

startWorker();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
