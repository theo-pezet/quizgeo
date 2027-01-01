// QA12 INDEPENDENT FINAL FIX 01 - LOT C: Python Runner worker-generation
// lifecycle, reproduced through the real runner.mjs protocol with a simulated Worker.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

const harness = fileURLToPath(new URL("../tests/python-runner-lifecycle-harness.mjs", import.meta.url));
function scenario(name) {
  const out = execFileSync(process.execPath, [harness, name], { encoding: "utf8", timeout: 10000 });
  return JSON.parse(out.trim().split(/\r?\n/).at(-1));
}

test("C1: first worker failing initialization is replaced and the waiting handshake receives ready from the second generation", () => {
  const r = scenario("first-fails-second-loads");
  assert.equal(r.workers, 2, JSON.stringify(r));
  assert.equal(r.terminated[0], true, "the failed first generation was terminated");
  assert.deepEqual(r.types.slice(0, 1), ["starting"]);
  assert.equal(r.failed, null);
  assert.ok(r.ready, "Academy receives ready after the second worker loads: " + JSON.stringify(r));
  assert.equal(r.ready.pyodide, "314.0.8");
  assert.equal(r.ready.loadMs, 12);
});

test("C2: two consecutive failed initializations report failed and never ready", () => {
  const r = scenario("two-failures");
  assert.equal(r.workers, 2);
  assert.equal(r.terminated[0], true);
  assert.equal(r.terminated[1], true);
  assert.equal(r.ready, null);
  assert.ok(r.failed && /Python could not be loaded/.test(r.failed.reason), JSON.stringify(r));
});

test("C3: stop during initialization replaces the worker, ignores late old-generation results, and allows a new run", () => {
  const r = scenario("stop-during-initialization");
  assert.equal(r.workers, 2, JSON.stringify(r));
  assert.equal(r.terminated[0], true);
  assert.equal(r.terminated[1], false);
  assert.ok(r.stopped.some((m) => m.id === "r1" && m.message === "Stopped."), JSON.stringify(r.stopped));
  assert.ok(r.ready, "handshake eventually receives ready: " + JSON.stringify(r));
  assert.equal(r.ready.pyodide, "314.0.9", "ready comes from the replacement, not the late old generation");
  assert.equal(r.lateCount, 0, "late messages from the replaced generation are ignored: " + JSON.stringify(r));
  assert.equal(r.lateText, 0);
  assert.equal(r.run1OnSecondWorker, false, "the stopped run is never sent to the replacement worker");
  assert.equal(r.run2OnSecondWorker, true, "a new run is sent after recovery");
  assert.ok(r.r2Done, "the new run completes: " + JSON.stringify(r));
});

test("C4: a crash after load still recovers, drops late results from the dead generation, and runs again", () => {
  const r = scenario("crash-recovery-rejects-late-old-generation");
  assert.equal(r.workers, 2, JSON.stringify(r));
  assert.equal(r.terminated[0], true);
  assert.ok(r.stopped.some((m) => m.id === "r1"), JSON.stringify(r.stopped));
  assert.ok(r.types.includes("restarted"), JSON.stringify(r.types));
  assert.equal(r.lateCount, 0, "late results from the crashed generation are dropped: " + JSON.stringify(r));
  assert.equal(r.lateText, 0);
  assert.equal(r.run2OnSecondWorker, true);
  assert.equal(r.newOutput, 1);
  assert.ok(r.r2Done);
});

test("the time spent loading pandas is not the learner's: their limit starts after it, once", () => {
  const r = scenario("packages-then-loop");
  assert.ok(r.whileLoading.includes("loading") && !r.whileLoading.includes("stopped"), JSON.stringify(r));
  assert.match(r.stopped?.message ?? "", /Time limit reached \(0\.1 s\)/, JSON.stringify(r));
  assert.equal(r.types.filter((t) => t === "loading").length, 1);
});
