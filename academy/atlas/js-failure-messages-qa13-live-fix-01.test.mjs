// QA13.1-LIVE-002 / leading JS failure messages: never claim a save that was
// not confirmed and never present an internal Runner failure as a learner error.
import test from "node:test";
import assert from "node:assert/strict";
import { JS_ENGINE_TEXT } from "./js-config.mjs";
import { jsFailureClass, jsFailureText, isTechnicalJsFailure } from "./js-diagnostics.mjs";

test("QA13.1-LIVE-002: notStarted never promises that the code is saved", () => {
  assert.match(JS_ENGINE_TEXT.notStarted, /did not start/i);
  assert.match(JS_ENGINE_TEXT.notStarted, /nothing was run/i);
  assert.doesNotMatch(JS_ENGINE_TEXT.notStarted, /saved/i);
  assert.doesNotMatch(JS_ENGINE_TEXT.notStarted, /as usual/i);
});

test("QA13.1-LIVE-002: failure classes separate learner errors from technical failures", () => {
  const cases = [
    [{ status: "ok", error: null }, "ok", false, /^$/],
    [{ status: "error", error: { name: "TypeError", message: "x is not a function" } }, "program-error", false, /Your code stopped on an error/],
    [{ status: "timeout", error: { name: "TimeoutError", message: "Execution exceeded" } }, "program-timeout", false, /did not finish within 1 second/],
    [{ status: "timeout", error: { name: "WorkerWatchdogError", message: "Worker did not answer" } }, "runner-timeout", true, /did not answer in time.*Nothing was recorded/i],
    [{ status: "runner_error", error: { name: "RunnerError", message: "Bootstrap failed." } }, "runner-error", true, /internal error.*Nothing was recorded.*not judged/i],
    [{ status: "stopped", error: { name: "StoppedError", message: "stopped" } }, "stopped", false, /^Stopped\.$/],
    [{ status: "out_of_scope", validation: { code: "syntax-error", message: "bad syntax" } }, "not-run", false, /Your code was not run/],
    [{ status: "memory", error: { name: "MemoryLimitError", message: "limit" } }, "program-limit", false, /execution limit/],
    [{ status: "stack", error: { name: "StackLimitError", message: "limit" } }, "program-limit", false, /execution limit/],
    [{ status: "output_limit", error: { name: "OutputLimitError", message: "limit" } }, "program-limit", false, /execution limit/],
    [{ status: "microtask_limit", error: { name: "MicrotaskLimitError", message: "limit" } }, "program-limit", false, /execution limit/],
    [{ status: "dom_limit", error: { name: "DomLimitError", message: "limit" } }, "program-limit", false, /execution limit/],
    [{ status: "unknown" }, "not-evaluated", true, /not evaluated.*Nothing was recorded/i],
  ];
  for (const [result, expectedClass, technical, pattern] of cases) {
    assert.equal(jsFailureClass(result), expectedClass, JSON.stringify(result));
    assert.equal(isTechnicalJsFailure(result), technical, expectedClass);
    const text = jsFailureText(result);
    assert.match(text, pattern);
    if (technical) {
      assert.doesNotMatch(text, /Your code stopped on an error/i);
      assert.doesNotMatch(text, /Your code did not finish/i);
      assert.doesNotMatch(text, /passed|success/i);
    }
  }
});
