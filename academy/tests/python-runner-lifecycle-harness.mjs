// Test helper: loads the real python-runner/runner.mjs in a fresh Node process
// with a simulated Worker/parent protocol (no Pyodide download, no browser).
// One scenario per process so module state, timers and generations are isolated.
const scenario = process.argv[2];
const workers = [];
const sent = [];
let onHostMessage = null;

class MockWorker {
  constructor(url, options) {
    this.url = url;
    this.options = options;
    this.terminated = false;
    this.posted = [];
    workers.push(this);
  }
  postMessage(message) {
    this.posted.push(structuredClone(message));
  }
  terminate() {
    this.terminated = true;
  }
  emit(data) {
    this.onmessage?.({ data: structuredClone(data) });
  }
  fail(message = "boom") {
    this.onerror?.({ message, preventDefault() {} });
  }
}

globalThis.Worker = MockWorker;
globalThis.parent = { postMessage(message) { sent.push(structuredClone(message)); } };
globalThis.fetch = async (url) => {
  if (String(url) !== "config.json") throw Error("unexpected fetch in harness: " + url);
  return { json: async () => ({ hostOrigins: ["http://academy.test"], packages: [] }) };
};
globalThis.addEventListener = (type, fn) => {
  if (type === "message") onHostMessage = fn;
};
globalThis.self = { crossOriginIsolated: false };
Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true, writable: true });
const tick = (ms = 15) => new Promise((resolve) => setTimeout(resolve, ms));
const host = (data) => { onHostMessage?.({ source: parent, origin: "http://academy.test", data }); };

await import(new URL("../python-runner/runner.mjs?qa12-lifecycle=" + scenario, import.meta.url).href);

const result = { scenario };
if (scenario === "first-fails-second-loads") {
  host({ v: 1, type: "hello" });
  await tick();
  workers[0].fail("first worker failed");
  await tick();
  workers[1]?.emit({ type: "loaded", version: "314.0.8", ms: 12 });
  await tick(30);
  Object.assign(result, {
    workers: workers.length,
    terminated: workers.map((w) => w.terminated),
    types: sent.map((m) => m.type),
    ready: sent.find((m) => m.type === "ready") ?? null,
    failed: sent.find((m) => m.type === "failed") ?? null,
  });
} else if (scenario === "two-failures") {
  host({ v: 1, type: "hello" });
  await tick();
  workers[0].fail("first worker failed");
  await tick();
  workers[1]?.fail("second worker failed");
  await tick(30);
  Object.assign(result, {
    workers: workers.length,
    terminated: workers.map((w) => w.terminated),
    types: sent.map((m) => m.type),
    ready: sent.find((m) => m.type === "ready") ?? null,
    failed: sent.find((m) => m.type === "failed") ?? null,
  });
} else if (scenario === "stop-during-initialization") {
  host({ v: 1, type: "hello" });
  await tick();
  host({ v: 1, type: "run", id: "r1", code: "while True: pass", files: [], timeoutMs: 1000, tests: null });
  await tick();
  host({ v: 1, type: "stop" });
  await tick(30);
  const afterStop = sent.map((m) => ({ type: m.type, id: m.id ?? null, text: m.text ?? null }));
  workers[1]?.emit({ type: "loaded", version: "314.0.9", ms: 7 });
  await tick(30);
  const beforeLate = sent.length;
  workers[0].emit({ type: "loaded", version: "0.0.0", ms: 1 });
  workers[0].emit({ type: "stdout", id: "r1", text: "LATE OLD GENERATION" });
  workers[0].emit({ type: "done", id: "r1", ms: 1 });
  await tick(15);
  const lateCount = sent.length - beforeLate;
  host({ v: 1, type: "run", id: "r2", code: "print('ok')", files: [], timeoutMs: 1000, tests: null });
  await tick();
  const run2 = workers[1]?.posted.find((m) => m.type === "run" && m.id === "r2") ?? null;
  workers[1]?.emit({ type: "stdout", id: "r2", text: "ok\n" });
  workers[1]?.emit({ type: "done", id: "r2", ms: 1 });
  await tick(15);
  Object.assign(result, {
    workers: workers.length,
    terminated: workers.map((w) => w.terminated),
    afterStop,
    types: sent.map((m) => m.type),
    ready: sent.find((m) => m.type === "ready") ?? null,
    stopped: sent.filter((m) => m.type === "stopped").map((m) => ({ id: m.id, message: m.message, restarted: m.restarted === true })),
    lateCount,
    lateText: sent.filter((m) => m.text === "LATE OLD GENERATION").length,
    run1OnSecondWorker: Boolean(workers[1]?.posted.some((m) => m.type === "run" && m.id === "r1")),
    run2OnSecondWorker: Boolean(run2),
    r2Done: sent.find((m) => m.type === "done" && m.id === "r2") ?? null,
  });
} else if (scenario === "crash-recovery-rejects-late-old-generation") {
  host({ v: 1, type: "hello" });
  await tick();
  workers[0].emit({ type: "loaded", version: "314.0.8", ms: 5 });
  await tick(20);
  host({ v: 1, type: "run", id: "r1", code: "print('old')", files: [], timeoutMs: 1000, tests: null });
  await tick();
  workers[0].emit({ type: "stdout", id: "r1", text: "old output\n" });
  workers[0].fail("worker ran out of memory");
  await tick(20);
  workers[1]?.emit({ type: "loaded", version: "314.0.10", ms: 9 });
  await tick(20);
  const beforeLate = sent.length;
  workers[0].emit({ type: "stdout", id: "r1", text: "LATE OLD GENERATION" });
  workers[0].emit({ type: "done", id: "r1", ms: 1 });
  await tick(15);
  const lateCount = sent.length - beforeLate;
  host({ v: 1, type: "run", id: "r2", code: "print('new')", files: [], timeoutMs: 1000, tests: null });
  await tick();
  const run2 = workers[1]?.posted.find((m) => m.type === "run" && m.id === "r2") ?? null;
  workers[1]?.emit({ type: "stdout", id: "r2", text: "new output\n" });
  workers[1]?.emit({ type: "done", id: "r2", ms: 1 });
  await tick(15);
  Object.assign(result, {
    workers: workers.length,
    terminated: workers.map((w) => w.terminated),
    types: sent.map((m) => m.type),
    ready: sent.find((m) => m.type === "ready") ?? null,
    stopped: sent.filter((m) => m.type === "stopped").map((m) => ({ id: m.id, message: m.message })),
    lateCount,
    lateText: sent.filter((m) => m.text === "LATE OLD GENERATION").length,
    run2OnSecondWorker: Boolean(run2),
    newOutput: sent.filter((m) => m.text === "new output\n").length,
    r2Done: sent.find((m) => m.type === "done" && m.id === "r2") ?? null,
  });
} else if (scenario === "packages-then-loop") {
  host({ v: 1, type: "hello" });
  workers[0].emit({ type: "loaded", version: "314.0.8", ms: 5 });
  await tick(20);
  host({ v: 1, type: "run", id: "r1", code: "import pandas\nwhile True: pass", files: [], timeoutMs: 100, tests: null });
  await tick();
  workers[0].emit({ type: "loading", id: "r1", names: ["pandas"] });
  await tick(250);
  const whileLoading = sent.map((m) => m.type);
  workers[0].emit({ type: "packages", id: "r1", names: ["pandas"], ms: 250 });
  workers[0].emit({ type: "loading", id: "r1", names: ["again"] }); // the learner's program cannot ask for more time
  await tick(250);
  Object.assign(result, { whileLoading, types: sent.map((m) => m.type), stopped: sent.find((m) => m.type === "stopped") ?? null });
} else {
  throw Error("unknown scenario: " + scenario);
}

console.log(JSON.stringify(result));
process.exit(0);
