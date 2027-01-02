// How long the page waits for the runner. Starting Python again, before each
// check, can take half a minute on a slow device: that is not a failure.
import assert from "node:assert/strict";
import test from "node:test";

const ORIGIN = "http://runner.test";
async function opened(t) {
  let listener = null;
  const posted = [];
  const frame = { contentWindow: { postMessage: (m) => posted.push(m) }, setAttribute() {}, addEventListener() {}, remove() {} };
  const fakes = {
    location: { origin: "http://academy.test", protocol: "http:", hostname: "academy.test" },
    document: { createElement: () => frame, body: { append() {} } },
    fetch: async () => ({ ok: true, json: async () => ({ runnerOrigin: ORIGIN }) }),
    addEventListener: (_, f) => (listener = f),
    removeEventListener: () => (listener = null),
  };
  for (const [k, value] of Object.entries(fakes)) {
    const was = Object.getOwnPropertyDescriptor(globalThis, k);
    Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
    t.after(() => (was ? Object.defineProperty(globalThis, k, was) : delete globalThis[k]));
  }
  const { createClient } = await import("./client.mjs");
  const client = createClient();
  const ready = client.start();
  for (let i = 0; i < 50 && !listener; i++) await new Promise((r) => setImmediate(r));
  assert.ok(listener, "the runner page was opened");
  const say = (m) => listener?.({ source: frame.contentWindow, origin: ORIGIN, data: { v: 1, ...m } });
  say({ type: "ready", pyodide: "314.0.8" });
  await ready;
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const run = (timeoutMs) => {
    const out = { answer: null };
    client.run("print(1)", { timeoutMs }).then((r) => (out.answer = r));
    out.id = posted.at(-1).id;
    return out;
  };
  const after = async (ms) => (t.mock.timers.tick(ms), await new Promise((r) => setImmediate(r)));
  return { say, run, after };
}

test("Python starting again for 40 seconds is not a runner that stopped answering", async (t) => {
  const { say, run, after } = await opened(t), r = run(8000);
  await after(40000);
  assert.equal(r.answer, null);
  say({ type: "started", id: r.id });
  await after(20000);
  assert.equal(r.answer, null);
  say({ type: "done", id: r.id });
  await after(0);
  assert.equal(r.answer.type, "done");
});

test("a runner that says nothing more once the program runs is given up 15 seconds after the limit", async (t) => {
  const { say, run, after } = await opened(t), r = run(8000);
  say({ type: "started", id: r.id });
  await after(23001);
  assert.match(r.answer?.message ?? "", /stopped answering/);
});

test("when Python cannot start again, the run ends at once", async (t) => {
  const { say, run, after } = await opened(t), r = run(8000);
  say({ type: "failed", reason: "Python could not be loaded." });
  await after(0);
  assert.equal(r.answer?.type, "stopped");
});
