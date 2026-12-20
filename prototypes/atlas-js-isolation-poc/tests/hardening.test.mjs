// ATLAS JS ISOLATION HARDENING 01 — Node static/protocol regression tests.
// Run from the repository root:
//   node --test prototypes/atlas-js-isolation-poc/tests/vendor.test.mjs \
//               prototypes/atlas-js-isolation-poc/tests/hardening.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  LIMITS,
  REJECT_REASONS,
  RESULT_STATUSES,
  validateHostHandshake,
  validateHostPortMessage,
  validateRunnerHandshake,
  validateRunnerPortMessage,
  validateWorkerControlMessage,
  validateWorkerReadyMessage,
} from "../shared/protocol.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const POC = path.resolve(HERE, "..");
const read = (...parts) => readFileSync(path.join(POC, ...parts), "utf8");

test("hardening protocol: bounded histories and duplicate-event-id reason are explicit", () => {
  assert.equal(LIMITS.maxRunIdHistory, 128);
  assert.equal(LIMITS.maxEventIdHistory, 128);
  assert.equal(LIMITS.maxRejectionsHistory, 50);
  for (const key of ["maxRunIdHistory", "maxEventIdHistory", "maxRejectionsHistory", "maxMessageKeys", "maxConsoleEntries"]) {
    assert.ok(Number.isInteger(LIMITS[key]) && LIMITS[key] > 0 && LIMITS[key] <= 1000, key);
  }
  assert.ok(REJECT_REASONS.includes("duplicate-event-id"));
  assert.equal(new Set(REJECT_REASONS).size, REJECT_REASONS.length);
  assert.ok(RESULT_STATUSES.includes("error") && RESULT_STATUSES.includes("dom_limit"));
  assert.ok(!RESULT_STATUSES.includes("ok_with_error"));
  // Aggregate fixture text can legitimately exceed one leaf's 2000-char write limit.
  assert.equal(LIMITS.maxElementTextChars, 8000);
  assert.ok(LIMITS.maxElementTextChars >= LIMITS.maxTextChars);
});

test("hardening protocol: host/worker control validators enforce exact shapes and bounds", () => {
  const run = { v: 1, type: "run", id: "run-1", code: "1" };
  const event = { v: 1, type: "event", runId: "run-1", id: "ev-1", eventType: "click", targetId: "add-button" };
  const stop = { v: 1, type: "stop", id: "run-1" };
  assert.equal(validateHostPortMessage(run).ok, true);
  assert.equal(validateHostPortMessage(event).ok, true);
  assert.equal(validateHostPortMessage(stop).ok, true);
  assert.equal(validateHostPortMessage({ ...run, extra: 1 }).reason, "unexpected-message");
  assert.equal(validateHostPortMessage({ ...run, v: 2 }).reason, "unsupported-version");
  assert.equal(validateHostPortMessage({ ...run, id: "bad id" }).reason, "invalid-id");
  assert.equal(validateHostPortMessage({ ...run, code: "x".repeat(LIMITS.maxCodeChars + 1) }).reason, "payload-too-large");
  assert.equal(validateHostPortMessage({ ...event, eventType: "input" }).reason, "invalid-event");
  assert.equal(validateHostPortMessage({ ...event, targetId: "bad target" }).reason, "invalid-event");
  assert.equal(validateHostPortMessage({ ...event, id: "ev dup" }).reason, "invalid-id");
  assert.equal(validateHostPortMessage("not-an-object").reason, "malformed-message");
  assert.equal(validateHostPortMessage({ v: 1, type: "nope" }).reason, "unknown-message-type");
  const manyKeys = { ...run };
  for (let i = 0; i < 30; i += 1) manyKeys[`k${i}`] = i;
  assert.equal(validateHostPortMessage(manyKeys).reason, "payload-too-large");

  const execRun = { v: 1, type: "execute-run", id: "run-1", code: "1" };
  const execEvent = { v: 1, type: "execute-event", runId: "run-1", id: "ev-1", eventType: "click", targetId: "add-button" };
  assert.equal(validateWorkerControlMessage(execRun).ok, true);
  assert.equal(validateWorkerControlMessage(execEvent).ok, true);
  assert.equal(validateWorkerControlMessage({ ...execRun, code: 42 }).reason, "invalid-code");
  assert.equal(validateWorkerControlMessage({ ...execEvent, type: "stop" }).reason, "unknown-message-type");
  assert.equal(validateWorkerControlMessage(null).reason, "malformed-message");
  assert.equal(validateWorkerReadyMessage({ v: 1, type: "worker-ready", engine: "quickjs-emscripten@0.32.0" }).ok, true);
  assert.equal(validateWorkerReadyMessage({ v: 1, type: "worker-ready", engine: "other" }).ok, false);
});

test("hardening protocol: runner result validator never accepts an ambiguous ok/error pair", () => {
  const base = {
    v: 1, type: "result", id: "run-1", kind: "run", status: "ok", console: [],
    snapshotHtml: null, elements: null, error: null, timings: { executeMs: 0, totalMs: 0 },
  };
  const error = { name: "UncaughtValueError", message: "Uncaught number value: 0", line: null, column: null };
  assert.equal(validateRunnerPortMessage(base).ok, true);
  assert.equal(validateRunnerPortMessage({ ...base, status: "error", error }).ok, true);
  assert.equal(validateRunnerPortMessage({ ...base, status: "error", error: null }).ok, false);
  assert.equal(validateRunnerPortMessage({ ...base, error }).ok, false);
  assert.equal(validateRunnerPortMessage({ ...base, status: "stopped", error: { name: "StoppedError", message: "stopped", line: null, column: null } }).ok, true);
  // Falsy-looking / malformed error objects are never valid, so no false success is representable.
  for (const badError of [0, false, "", null, undefined, {}, { name: "", message: "", line: null, column: null }, { ...error, message: "x".repeat(LIMITS.maxErrorChars + 1) }]) {
    const candidate = { ...base, status: "error", error: badError };
    assert.equal(validateRunnerPortMessage(candidate).ok, false, JSON.stringify(badError));
  }
  assert.equal(validateRunnerPortMessage({ ...base, status: "error", error, snapshotHtml: "<main id=\"app\"></main>", elements: null }).ok, false);
  assert.equal(validateRunnerPortMessage({ ...base, console: [{ args: [{ type: "object", value: "[object]" }] }] }).ok, true);
  assert.equal(validateRunnerPortMessage({ ...base, console: [{ args: [{ type: "object", value: "x".repeat(65) }] }] }).ok, false);
  assert.equal(validateRunnerPortMessage({ ...base, timings: { executeMs: -1, totalMs: 0 } }).ok, false);
  assert.equal(validateRunnerPortMessage({ ...base, extra: 1 }).ok, false);

  const ready = {
    v: 1, type: "ready", protocol: "atlas-js-isolation-poc@1", engine: "quickjs-emscripten@0.32.0",
    limits: { ...LIMITS }, runner: { workerReadyMs: 1 },
  };
  assert.equal(validateRunnerHandshake(ready, "ready").ok, true);
  assert.equal(validateRunnerHandshake({ ...ready, limits: { ...LIMITS, maxRunIdHistory: 999 } }, "ready").ok, false);
  assert.equal(validateHostHandshake({ v: 1, type: "hello" }).ok, true);
  assert.equal(validateHostHandshake({ v: 1, type: "connect" }).ok, true);
  assert.equal(validateHostHandshake({ v: 1, type: "run" }).ok, false);
});

test("hardening static: generic context.dump is removed from worker diagnostics", () => {
  const worker = read("runner", "worker.js");
  assert.ok(!/context\.dump|safeDump|\.dump\s*\(/.test(worker), "worker must not use generic QuickJS object dump");
  assert.match(worker, /inspectThrownHandle/);
  assert.match(worker, /readUnhandledRejection/);
  assert.match(worker, /exceptionPresent/);
  assert.match(worker, /unhandledFailed/);
  // No truthiness decision on a dumped error value: presence is tracked separately.
  assert.ok(!/if\s*\(\s*rawError\b/.test(worker));
  assert.ok(!/\brawError\b/.test(worker));
  const bootstrapModule = read("runner", "guest-bootstrap.mjs");
  assert.match(bootstrapModule, /export const BOOTSTRAP_CODE = String\.raw`/);
  const bootstrapStart = bootstrapModule.indexOf("String.raw`") + "String.raw`".length;
  const bootstrapEnd = bootstrapModule.lastIndexOf("`;");
  const bootstrapCode = bootstrapModule.slice(bootstrapStart, bootstrapEnd);
  assert.ok(bootstrapCode.length > 5000);
  assert.ok(!bootstrapCode.includes("`"), "bootstrap template must not be closed early by a backtick");
  assert.ok(!bootstrapCode.includes("${"), "bootstrap must not contain template interpolation");
  assert.match(bootstrapCode, /inspectError:\s*inspectValue/);
  assert.match(bootstrapCode, /takeUnhandledRejection:\s*takeUnhandledRejection/);
  assert.match(bootstrapCode, /getOwnPropertyDescriptor\(value, key\)/);
  assert.match(bootstrapCode, /NativePromise\.prototype\.constructor\s*=\s*TrackedPromise/);
  assert.ok(!/JSON\.stringify|\.toJSON\s*\(/.test(bootstrapCode), "bootstrap extractor must not call generic JSON serialization");
});

test("hardening static: runner/host replay, reload and bounded-history hooks are present", () => {
  const runner = read("runner", "runner.js");
  assert.match(runner, /seenEventIds/);
  assert.match(runner, /duplicate-event-id/);
  assert.match(runner, /rememberBounded\(seenRunIds, msg\.id, LIMITS\.maxRunIdHistory\)/);
  assert.match(runner, /rememberBounded\(seenEventIds, msg\.id, LIMITS\.maxEventIdHistory\)/);
  assert.match(runner, /generation !== workerGeneration \|\| !worker/);
  assert.match(runner, /__pocRunnerTest/);
  const host = read("host", "host.js");
  assert.match(host, /pushBounded\(state\.rejections, .*LIMITS\.maxRejectionsHistory\)/);
  assert.match(host, /resetConnectionForReload/);
  assert.match(host, /totalRejections/);
  assert.match(host, /totalResults/);
  assert.match(host, /sendRawCommand/);
  // Test-only runner hook must be gated on ?test=1.
  assert.match(runner, /new URLSearchParams\(location\.search\)\.get\("test"\) === "1"/);
});

test("execution contract 01: JS-005 overflow counter and served SHA hooks are present", () => {
  const bootstrap = read("runner", "guest-bootstrap.mjs");
  assert.match(bootstrap, /unhandledOverflowCount/);
  assert.match(bootstrap, /state\.overflowed/);
  assert.match(bootstrap, /out\.overflow/);
  assert.match(bootstrap, /UnhandledRejectionLimitError/);
  assert.ok(!/unhandledOverflow\s*=\s*true/.test(bootstrap), "old boolean-only overflow flag must be gone");
  const worker = read("runner", "worker.js");
  assert.match(worker, /overflow:\s*readStringProp\(context, resultHandle, "overflow", 16\)/);
  assert.match(worker, /tracking capacity exceeded:/);
  const serve = read("serve.py");
  assert.match(serve, /def resolve_served_sha\(\):/);
  assert.match(serve, /"servedSha":/);
  const host = read("host", "host.js");
  assert.match(host, /servedSha: document\.getElementById\("servedSha"\)/);
  assert.match(host, /state\.servedSha = typeof config\.servedSha/);
  const hostHtml = read("host", "index.html");
  assert.match(hostHtml, /id="servedSha"/);
  assert.match(hostHtml, /Execution contract 01:/);
  const runner = read("runner", "runner.js");
  assert.match(runner, /servedSha = typeof config\.servedSha/);
  assert.match(runner, /servedSha,/);
});
