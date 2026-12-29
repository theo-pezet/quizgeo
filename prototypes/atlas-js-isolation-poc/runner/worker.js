// ATLAS JS ISOLATION POC 01 — dedicated Web Worker.
// Loads QuickJS-WASM once (release-sync variant), creates a brand new QuickJS
// runtime/context for every Run, and exposes only a tiny virtual DOM + typed
// console bridge. The learner code is executed by QuickJS's C API
// (context.evalCode); this host file never invokes host-side dynamic evaluation.
//
// Hardening 01: exception presence is tracked independently from the thrown
// value; diagnostics are produced by the trusted bootstrap extractor from
// bounded own data-property strings (never generic QuickJS object
// serialization), and Promise rejections are reported as unhandled errors.

import { newQuickJSWASMModuleFromVariant, DefaultIntrinsics } from "./vendor/quickjs/quickjs-core.mjs";
import RELEASE_SYNC from "./vendor/quickjs/quickjs-release-sync.mjs";
import {
  ENGINE,
  LIMITS,
  PROTOCOL_VERSION,
  validateWorkerControlMessage,
} from "/shared/protocol.mjs";
import { BOOTSTRAP_CODE } from "./guest-bootstrap.mjs";
import { BROWSER_RULES_CODE } from "./forms-guest.mjs";
import { createVirtualDom, hostError, serializeVirtualDom } from "./virtual-dom.mjs";
import { validateSynchronousSource } from "/shared/js-subset.mjs";
import { FORMS_REQUESTS, validateFormsRequest } from "/shared/forms-protocol.mjs";
import { createFormsRuntime } from "./forms-runtime.mjs";

// Trusted evaluation-profile lockdown evaluated in the isolated QuickJS context
// AFTER the bootstrap and BEFORE learner code. Evaluation contexts are created
// with the Promise and Proxy intrinsics disabled; this additionally removes
// global eval and the Function constructor (including
// Function.prototype.constructor) so indirect constructor access cannot compile
// or evaluate code. It is defense in depth with the AST subset validator, not a
// replacement for it. Learner code never sees this source.
const EVALUATION_LOCKDOWN_CODE = String.raw`(function () {
  "use strict";
  var g = globalThis;
  var F = g.Function;
  try { Object.defineProperty(g, "eval", { value: undefined, writable: false, configurable: false }); } catch (e) { try { g.eval = undefined; } catch (e2) {} }
  try { if (F && F.prototype) Object.defineProperty(F.prototype, "constructor", { value: undefined, writable: false, configurable: false }); } catch (e3) {}
  try { Object.defineProperty(g, "Function", { value: undefined, writable: false, configurable: false }); } catch (e4) { try { g.Function = undefined; } catch (e5) {} }
})();`;

const INSPECTION_BUDGET_MS = 50;

const BROWSER_API_NAMES = new Set([
  "fetch", "XMLHttpRequest", "WebSocket", "EventSource", "localStorage", "sessionStorage",
  "indexedDB", "caches", "navigator", "location", "window", "parent", "top", "opener",
  "postMessage", "importScripts", "setTimeout", "setInterval", "clearTimeout", "clearInterval",
  "Worker", "SharedWorker", "ServiceWorker", "alert", "confirm", "prompt", "requestAnimationFrame",
  "performance", "document", "Function", "eval",
]);

let QuickJS = null;
let activeSession = null;
let workerBusy = false;
const moduleLoadStart = performance.now();

const bootPromise = newQuickJSWASMModuleFromVariant(RELEASE_SYNC).then(
  (module) => {
    QuickJS = module;
    self.postMessage({ v: PROTOCOL_VERSION, type: "worker-ready", engine: ENGINE });
    return module;
  },
  (error) => {
    self.postMessage({
      v: PROTOCOL_VERSION,
      type: "worker-error",
      message: String(error?.message ?? error).slice(0, 300),
    });
    throw error;
  },
);

function roundMs(value) {
  return Math.max(0, Math.round(Number(value) * 1000) / 1000);
}

function disposeHandle(handle) {
  try {
    handle?.dispose?.();
  } catch {}
}

function releaseResult(result) {
  if (!result) return;
  let composite = false;
  try {
    if (typeof result.dispose === "function") {
      result.dispose();
      composite = true;
    }
  } catch {}
  if (!composite) {
    disposeHandle(result.error);
    disposeHandle(result.value);
  }
}

function clampLine(value) {
  if (!Number.isInteger(value) || value < 1 || value > LIMITS.maxCodeChars + 1000) return null;
  return value;
}

function extractLocation(stack) {
  if (typeof stack !== "string" || !stack) return { line: null, column: null };
  const match = /learner\.js:(\d+)(?::(\d+))?/.exec(stack);
  if (!match) return { line: null, column: null };
  const line = clampLine(Number(match[1]));
  const column = match[2] ? clampLine(Number(match[2])) : null;
  return { line, column: line === null ? null : column };
}

function normalizeError(meta, options = {}) {
  const safe = meta && typeof meta === "object" ? meta : {};
  let name = typeof safe.name === "string" && safe.name ? safe.name.slice(0, 80) : "UncaughtValueError";
  let message = typeof safe.message === "string" ? safe.message : "";
  if (!message) {
    message = safe.inspected === false
      ? "Uncaught value could not be inspected within the diagnostic budget."
      : "Unknown execution error.";
  }
  if (options.unhandled) {
    const count = typeof safe.count === "string" && safe.count ? safe.count : "1";
    const overflow = typeof safe.overflow === "string" && safe.overflow ? safe.overflow : "0";
    const innerName = name;
    const prefix = `Unhandled promise rejection${count !== "1" ? ` (${count})` : ""}: `;
    name = "UnhandledRejectionError";
    if (innerName === "UnhandledRejectionLimitError") {
      message = `${prefix}${message}`;
    } else {
      message = `${prefix}${innerName}: ${message}`;
      if (overflow !== "0") {
        message += ` [tracking capacity exceeded: ${overflow} additional unhandled rejection(s) were not inspected]`;
      }
    }
  }
  const { line, column } = extractLocation(safe.stack);
  if (name === "ReferenceError") {
    const missing = /^'?([A-Za-z_$][A-Za-z0-9_$]*)'? is not defined$/.exec(message);
    if (missing && BROWSER_API_NAMES.has(missing[1])) {
      message = `Unsupported browser API: ${missing[1]} is not available in the isolated runner.`;
    }
  }
  message = message.slice(0, LIMITS.maxErrorChars);
  if (!message) message = "Unknown execution error.";
  return { name, message, line: line === null ? null : line, column: line === null ? null : column };
}

function limitError(status, meta) {
  const { line, column } = extractLocation(meta?.stack);
  if (status === "timeout") {
    return { name: "TimeoutError", message: `Execution exceeded the ${LIMITS.timeoutMs} ms limit.`, line, column };
  }
  if (status === "memory") {
    const mib = Math.round(LIMITS.memoryLimitBytes / (1024 * 1024));
    return { name: "MemoryLimitError", message: `Execution exceeded the ${mib} MiB isolated runtime memory limit.`, line, column };
  }
  if (status === "stack") {
    const kib = Math.round(LIMITS.maxStackBytes / 1024);
    return { name: "StackLimitError", message: `Execution exceeded the ${kib} KiB stack limit.`, line, column };
  }
  if (status === "output_limit") {
    return {
      name: "OutputLimitError",
      message: `Console output exceeded the configured limit (${LIMITS.maxConsoleEntries} entries or ${LIMITS.maxConsoleTotalChars} characters).`,
      line,
      column,
    };
  }
  if (status === "microtask_limit") {
    return {
      name: "MicrotaskLimitError",
      message: `Execution exceeded the ${LIMITS.maxMicrotasks} microtask limit.`,
      line: null,
      column: null,
    };
  }
  if (status === "dom_limit") {
    return {
      name: "DomLimitError",
      message: `Virtual DOM or host-call limit exceeded (${LIMITS.maxDomOperations} DOM operations / ${LIMITS.maxHostCalls} host calls).`,
      line,
      column,
    };
  }
  return { name: "RunnerError", message: "The isolated runner did not complete.", line: null, column: null };
}

function classifyFailure(meta, step) {
  if (step.interruptReason === "output_limit") return "output_limit";
  if (step.interruptReason === "dom_limit") return "dom_limit";
  if (step.interruptReason === "microtask_limit") return "microtask_limit";
  if (step.interruptReason === "timeout") return "timeout";
  const name = typeof meta?.name === "string" ? meta.name : "";
  const message = typeof meta?.message === "string" ? meta.message : "";
  if (name === "InternalError" && /out of memory/i.test(message)) return "memory";
  if ((name === "InternalError" || name === "RangeError") && /stack overflow/i.test(message)) return "stack";
  if (name === "InternalError" && /interrupted/i.test(message)) return "timeout";
  return "error";
}

function newStepState(deadline = Date.now() + LIMITS.timeoutMs) {
  return {
    deadline,
    interruptReason: null,
    hostCalls: 0,
    domOps: 0,
    consoleEntries: [],
    consoleChars: 0,
  };
}

// Technical initialization (QuickJS runtime/context, trusted bootstrap,
// lockdown) is not learner execution. Give it no learner deadline, then start
// the learner's budget only when their code is about to run.
function beginLearnerStep(step) {
  step.deadline = Date.now() + LIMITS.timeoutMs;
  step.interruptReason = null;
  step.hostCalls = 0;
  step.domOps = 0;
  step.consoleEntries = [];
  step.consoleChars = 0;
}

// Internal Runner-page/Worker notification (never forwarded to the Academy):
// lets the page restart its watchdog when learner execution really starts.
function notifyExecutionStart(id) {
  try {
    self.postMessage({ v: PROTOCOL_VERSION, type: "worker-execution-start", id });
  } catch {}
}

function guardStep(session) {
  const step = session.currentStep;
  if (!step) throw hostError("RunnerError", "No active execution step.");
  if (Date.now() > step.deadline) {
    step.interruptReason = step.interruptReason || "timeout";
    throw hostError("TimeoutError", `Execution exceeded the ${LIMITS.timeoutMs} ms limit.`);
  }
  step.hostCalls += 1;
  if (step.hostCalls > LIMITS.maxHostCalls) {
    step.interruptReason = step.interruptReason || "dom_limit";
    throw hostError("DomLimitError", "Host call limit exceeded.");
  }
  if (step.interruptReason) throw hostError("LimitReachedError", "An execution limit was reached.");
  return step;
}

function noteDomOp(session) {
  const step = session.currentStep;
  step.domOps += 1;
  if (step.domOps > LIMITS.maxDomOperations) {
    step.interruptReason = step.interruptReason || "dom_limit";
    throw hostError("DomLimitError", `Virtual DOM operation limit exceeded (${LIMITS.maxDomOperations}).`);
  }
}

function describeConsoleArg(context, handle) {
  const type = context.typeof(handle);
  if (type === "string") {
    let value = context.getString(handle);
    if (value.length > LIMITS.maxConsoleArgChars) value = value.slice(0, LIMITS.maxConsoleArgChars - 3) + "...";
    return { type: "string", value };
  }
  if (type === "number") {
    const value = context.getNumber(handle);
    return { type: "number", value: Number.isFinite(value) ? value : String(value) };
  }
  if (type === "boolean") {
    return { type: "boolean", value: context.eq(handle, context.true) };
  }
  if (type === "undefined") return { type: "undefined", value: null };
  if (type === "object") {
    if (context.eq(handle, context.null)) return { type: "null", value: null };
    return { type: "object", value: "[object]" };
  }
  if (type === "function") return { type: "function", value: "[function]" };
  if (type === "symbol") return { type: "symbol", value: "[symbol]" };
  if (type === "bigint") return { type: "bigint", value: "[bigint]" };
  return { type: "object", value: "[unknown]" };
}

function installHostBridge(session, context) {
  const disposableFunctions = [];
  function register(name, callback) {
    const handle = context.newFunction(name, callback);
    context.setProp(context.global, name, handle);
    disposableFunctions.push(handle);
  }

  register("__atlas_host_log", (...args) => {
    const step = guardStep(session);
    if (args.length > LIMITS.maxConsoleArgsPerCall) {
      step.interruptReason = step.interruptReason || "output_limit";
      throw hostError("OutputLimitError", "Console call has too many arguments.");
    }
    if (step.consoleEntries.length >= LIMITS.maxConsoleEntries) {
      step.interruptReason = step.interruptReason || "output_limit";
      throw hostError("OutputLimitError", "Console entry limit reached.");
    }
    const entryArgs = [];
    let addedChars = 0;
    for (const arg of args) {
      const described = describeConsoleArg(context, arg);
      if (typeof described.value === "string") addedChars += described.value.length;
      entryArgs.push(described);
    }
    if (step.consoleChars + addedChars > LIMITS.maxConsoleTotalChars) {
      step.interruptReason = step.interruptReason || "output_limit";
      throw hostError("OutputLimitError", "Console character limit reached.");
    }
    step.consoleChars += addedChars;
    step.consoleEntries.push({ args: entryArgs });
    return context.undefined;
  });

  register("__atlas_host_query", (selectorHandle) => {
    guardStep(session);
    if (context.typeof(selectorHandle) !== "string") {
      throw hostError("TypeError", "document.querySelector expects one string selector.");
    }
    noteDomOp(session);
    const selector = context.getString(selectorHandle);
    const id = session.dom.query(selector);
    return id === null ? context.null : context.newString(id);
  });

  register("__atlas_host_get_text", (idHandle) => {
    guardStep(session);
    if (context.typeof(idHandle) !== "string") throw hostError("TypeError", "Invalid element reference.");
    noteDomOp(session);
    const id = context.getString(idHandle);
    return context.newString(session.dom.getText(id));
  });

  register("__atlas_host_set_text", (idHandle, textHandle) => {
    guardStep(session);
    if (context.typeof(idHandle) !== "string" || context.typeof(textHandle) !== "string") {
      throw hostError("TypeError", "textContent expects a string value.");
    }
    noteDomOp(session);
    session.dom.setText(context.getString(idHandle), context.getString(textHandle));
    return context.undefined;
  });

  register("__atlas_host_class_op", (...args) => {
    const step = guardStep(session);
    if (args.length < 3 || args.length > 4) throw hostError("TypeError", "classList expects 3 or 4 arguments.");
    const [idHandle, opHandle, tokenHandle, forceHandle] = args;
    if (context.typeof(idHandle) !== "string" || context.typeof(opHandle) !== "string" || context.typeof(tokenHandle) !== "string") {
      throw hostError("TypeError", "classList expects string arguments.");
    }
    let force;
    if (args.length === 4) {
      const forceType = context.typeof(forceHandle);
      if (forceType === "boolean") force = context.eq(forceHandle, context.true);
      else if (forceType !== "undefined") throw hostError("TypeError", "classList.toggle force argument must be a boolean.");
    }
    noteDomOp(session);
    const result = session.dom.classOp(
      context.getString(idHandle),
      context.getString(opHandle),
      context.getString(tokenHandle),
      force,
    );
    if (typeof result === "boolean") return result ? context.true : context.false;
    return context.undefined;
  });

  register("__atlas_host_add_listener", (idHandle, typeHandle, handlerHandle) => {
    const step = guardStep(session);
    if (context.typeof(idHandle) !== "string" || context.typeof(typeHandle) !== "string") {
      throw hostError("TypeError", "addEventListener expects an event type string and a handler function.");
    }
    const type = context.getString(typeHandle);
    if (type !== "click") {
      throw hostError("UnsupportedEventError", `Unsupported event type "${type.slice(0, 30)}". This prototype supports only click events.`);
    }
    if (context.typeof(handlerHandle) !== "function") {
      throw hostError("TypeError", "addEventListener expects a handler function.");
    }
    const id = context.getString(idHandle);
    session.dom.nodeById(id);
    if (session.listeners.length >= LIMITS.maxListeners) {
      step.interruptReason = step.interruptReason || "dom_limit";
      throw hostError("DomLimitError", `Listener limit exceeded (${LIMITS.maxListeners}).`);
    }
    noteDomOp(session);
    const duplicate = handlerHandle.dup();
    session.listeners.push({ id, type, handler: duplicate });
    return context.undefined;
  });

  return disposableFunctions;
}

function readStringProp(context, objectHandle, key, max) {
  let propHandle = null;
  try {
    propHandle = context.getProp(objectHandle, key);
    if (context.typeof(propHandle) !== "string") return "";
    return context.getString(propHandle).slice(0, max);
  } catch {
    return "";
  } finally {
    disposeHandle(propHandle);
  }
}

function inspectThrownHandle(session, handle) {
  const context = session.context;
  const inspectHandle = session.inspectErrorHandle;
  if (!context || !inspectHandle) {
    return { name: "", message: "", stack: "", inspected: false };
  }
  const previousPhase = session.phase;
  const previousDeadline = session.inspectDeadline;
  session.phase = "inspect";
  session.inspectDeadline = Date.now() + INSPECTION_BUDGET_MS;
  let callResult = null;
  try {
    callResult = context.callFunction(inspectHandle, context.undefined, [handle]);
    if (callResult.error) {
      return { name: "", message: "", stack: "", inspected: false };
    }
    const resultHandle = callResult.value;
    return {
      name: readStringProp(context, resultHandle, "name", 80),
      message: readStringProp(context, resultHandle, "message", LIMITS.maxErrorChars + 64),
      stack: readStringProp(context, resultHandle, "stack", 1600),
      inspected: true,
    };
  } catch {
    return { name: "", message: "", stack: "", inspected: false };
  } finally {
    releaseResult(callResult);
    session.phase = previousPhase;
    session.inspectDeadline = previousDeadline;
  }
}

function readUnhandledRejection(session) {
  const context = session.context;
  const takeHandle = session.takeUnhandledHandle;
  if (!context || !takeHandle) return { failed: false, meta: null };
  const previousPhase = session.phase;
  const previousDeadline = session.inspectDeadline;
  session.phase = "inspect";
  session.inspectDeadline = Date.now() + INSPECTION_BUDGET_MS;
  let callResult = null;
  try {
    callResult = context.callFunction(takeHandle, context.undefined);
    if (callResult.error) return { failed: true, meta: null };
    const resultHandle = callResult.value;
    const present = readStringProp(context, resultHandle, "present", 8) === "true";
    if (!present) return { failed: false, meta: null };
    return {
      failed: false,
      meta: {
        name: readStringProp(context, resultHandle, "name", 80),
        message: readStringProp(context, resultHandle, "message", LIMITS.maxErrorChars + 64),
        stack: readStringProp(context, resultHandle, "stack", 1600),
        count: readStringProp(context, resultHandle, "count", 16),
        overflow: readStringProp(context, resultHandle, "overflow", 16),
        kind: readStringProp(context, resultHandle, "kind", 32),
        inspected: true,
      },
    };
  } catch {
    return { failed: true, meta: null };
  } finally {
    releaseResult(callResult);
    session.phase = previousPhase;
    session.inspectDeadline = previousDeadline;
  }
}

function disposeSessionObject(session) {
  if (!session) return;
  session.alive = false;
  try {
    for (const listener of session.listeners ?? []) {
      disposeHandle(listener.handler);
    }
    session.listeners = [];
  } catch {}
  disposeHandle(session.createEventHandle);
  session.createEventHandle = null;
  disposeHandle(session.inspectErrorHandle);
  session.inspectErrorHandle = null;
  disposeHandle(session.takeUnhandledHandle);
  session.takeUnhandledHandle = null;
  try {
    session.context?.dispose?.();
  } catch {}
  session.context = null;
  try {
    session.runtime?.dispose?.();
  } catch {}
  session.runtime = null;
}

function disposeActiveSession() {
  const session = activeSession;
  activeSession = null;
  disposeSessionObject(session);
}

function buildResult(id, kind, status, consoleEntries, snapshotHtml, elements, error, timings) {
  return {
    v: PROTOCOL_VERSION,
    type: "result",
    id,
    kind,
    status,
    console: consoleEntries,
    snapshotHtml,
    elements,
    error,
    timings: { executeMs: roundMs(timings.executeMs), totalMs: roundMs(timings.totalMs) },
  };
}

function buildEvaluationResult(id, status, validation, observation, domReadings, consoleEntries, snapshotHtml, elements, error, timings) {
  return {
    v: PROTOCOL_VERSION,
    type: "result",
    id,
    kind: "evaluation",
    status,
    validation,
    observation,
    domReadings,
    console: consoleEntries,
    snapshotHtml,
    elements,
    error,
    timings: { executeMs: roundMs(timings.executeMs), totalMs: roundMs(timings.totalMs) },
  };
}

function normalizeValidation(checked) {
  if (checked && checked.ok === true) {
    return { ok: true, code: "in-scope", message: String(checked.message || "Source accepted by the synchronous subset validator.").slice(0, LIMITS.maxEvaluationValidationMessageChars), line: null, column: null };
  }
  const safeCode = checked && ["syntax-error", "out-of-scope", "code-too-large"].includes(checked.code) ? checked.code : "out-of-scope";
  const safeLine = Number.isInteger(checked?.line) && checked.line >= 1 && checked.line <= LIMITS.maxCodeChars + 1000 ? checked.line : null;
  const safeColumn = Number.isInteger(checked?.column) && checked.column >= 1 && checked.column <= LIMITS.maxCodeChars + 1000 ? checked.column : null;
  return {
    ok: false,
    code: safeCode,
    message: String(checked?.message || "Source rejected by the synchronous subset validator.").slice(0, LIMITS.maxEvaluationValidationMessageChars),
    line: safeLine,
    column: safeLine === null ? null : safeColumn,
  };
}

function describeObservation(context, handle) {
  const type = context.typeof(handle);
  if (type === "string") return { type: "string", value: context.getString(handle).slice(0, LIMITS.maxEvaluationStringChars) };
  if (type === "number") {
    const value = context.getNumber(handle);
    return { type: "number", value: Number.isFinite(value) ? value : String(value) };
  }
  if (type === "boolean") return { type: "boolean", value: context.eq(handle, context.true) };
  if (type === "undefined") return { type: "undefined", value: null };
  if (type === "object") {
    if (context.eq(handle, context.null)) return { type: "null", value: null };
    return { type: "object", value: "[object]" };
  }
  if (type === "function") return { type: "function", value: "[function]" };
  if (type === "symbol") return { type: "symbol", value: "[symbol]" };
  if (type === "bigint") return { type: "bigint", value: "[bigint]" };
  return { type: "object", value: "[unknown]" };
}

function drainMicrotasks(session, step) {
  let total = 0;
  while (session.runtime.hasPendingJob()) {
    if (step.interruptReason) return { errorPresent: false, meta: null };
    if (Date.now() > step.deadline) {
      step.interruptReason = step.interruptReason || "timeout";
      return { errorPresent: false, meta: null };
    }
    if (total >= LIMITS.maxMicrotasks) {
      step.interruptReason = step.interruptReason || "microtask_limit";
      return { errorPresent: false, meta: null };
    }
    let jobResult = null;
    try {
      jobResult = session.runtime.executePendingJobs(LIMITS.microtaskBatchSize);
      if (jobResult.error) {
        const meta = inspectThrownHandle(session, jobResult.error);
        return { errorPresent: true, meta };
      }
      const executed = typeof jobResult.value === "number" ? jobResult.value : 0;
      if (executed === 0) break;
      total += executed;
    } finally {
      releaseResult(jobResult);
    }
  }
  return { errorPresent: false, meta: null };
}

function collectStepOutput(session) {
  const step = session.currentStep;
  const consoleEntries = step.consoleEntries.map((entry) => ({ args: entry.args.map((arg) => ({ ...arg })) }));
  const serialized = serializeVirtualDom(session.dom);
  if (serialized.length > LIMITS.maxSnapshotHtmlChars) {
    return { ok: false, consoleEntries };
  }
  return {
    ok: true,
    snapshotHtml: serialized,
    // Integration document mode uses snapshotHtml as the bounded observation;
    // the fixed prototype fixture keeps its traditional element summary.
    elements: session.documentMode ? [] : session.dom.elementList(),
    consoleEntries,
  };
}

function snapshotOverflowError() {
  return {
    name: "DomLimitError",
    message: `Serialized virtual DOM snapshot exceeds the ${LIMITS.maxSnapshotHtmlChars} character limit.`,
    line: null,
    column: null,
  };
}

async function executeRun(id, code, document) {
  disposeActiveSession();
  const t0 = performance.now();
  const step = newStepState(Number.POSITIVE_INFINITY);
  let session = null;
  let snapshotHtml = null;
  let elements = null;
  let consoleEntries = [];
  let status = "ok";
  let error = null;
  let executeMs = 0;
  try {
    await bootPromise;
    const runtime = QuickJS.newRuntime();
    session = {
      runId: id,
      runtime,
      context: null,
      dom: createVirtualDom(document),
      documentMode: document !== undefined,
      listeners: [],
      createEventHandle: null,
      inspectErrorHandle: null,
      takeUnhandledHandle: null,
      currentStep: step,
      phase: "execute",
      inspectDeadline: 0,
      alive: true,
    };
    runtime.setMemoryLimit(LIMITS.memoryLimitBytes);
    runtime.setMaxStackSize(LIMITS.maxStackBytes);
    const context = runtime.newContext();
    session.context = context;
    runtime.setInterruptHandler(() => {
      const current = session.currentStep;
      if (!current) return false;
      if (session.phase === "inspect") return Date.now() > session.inspectDeadline;
      if (current.interruptReason) return true;
      if (Date.now() > current.deadline) {
        current.interruptReason = "timeout";
        return true;
      }
      return false;
    });

    const bridgeHandles = installHostBridge(session, context);
    try {
      // Bridge globals are deleted by the bootstrap; dispose host function handles now.
    } finally {
      for (const handle of bridgeHandles) disposeHandle(handle);
    }
    let bootstrapResult = null;
    try {
      bootstrapResult = context.evalCode(BROWSER_RULES_CODE + BOOTSTRAP_CODE, "atlas-bootstrap.js");
      if (bootstrapResult.error) {
        throw hostError("RunnerError", "Bootstrap failed.");
      }
      const bootstrapObject = bootstrapResult.value;
      try {
        session.createEventHandle = context.getProp(bootstrapObject, "createEvent");
        session.inspectErrorHandle = context.getProp(bootstrapObject, "inspectError");
        session.takeUnhandledHandle = context.getProp(bootstrapObject, "takeUnhandledRejection");
      } finally {
        disposeHandle(bootstrapObject);
      }
    } finally {
      releaseResult(bootstrapResult);
    }
    if (
      context.typeof(session.createEventHandle) !== "function" ||
      context.typeof(session.inspectErrorHandle) !== "function" ||
      context.typeof(session.takeUnhandledHandle) !== "function"
    ) {
      throw hostError("RunnerError", "Bootstrap did not provide the trusted execution helpers.");
    }

    notifyExecutionStart(id);
    beginLearnerStep(step);
    const execStart = performance.now();
    let exceptionPresent = false;
    let exceptionMeta = null;
    let unhandledMeta = null;
    let unhandledFailed = false;
    let evalResult = null;
    try {
      evalResult = context.evalCode(typeof code === "string" ? code : "", "learner.js");
      if (evalResult.error) {
        // Presence is the error-handle itself, never the truthiness of the thrown value.
        exceptionPresent = true;
        exceptionMeta = inspectThrownHandle(session, evalResult.error);
      } else {
        const jobOutcome = drainMicrotasks(session, step);
        if (jobOutcome.errorPresent) {
          exceptionPresent = true;
          exceptionMeta = jobOutcome.meta;
        }
        if (!exceptionPresent && !step.interruptReason) {
          const unhandled = readUnhandledRejection(session);
          unhandledFailed = unhandled.failed;
          unhandledMeta = unhandled.meta;
        }
      }
    } finally {
      releaseResult(evalResult);
    }

    if (step.interruptReason || exceptionPresent || unhandledFailed || unhandledMeta) {
      if (!exceptionPresent && !unhandledMeta && !step.interruptReason && unhandledFailed) {
        status = "error";
        error = {
          name: "UnhandledRejectionInspectionError",
          message: "Unhandled promise rejection state could not be inspected within the diagnostic budget.",
          line: null,
          column: null,
        };
      } else {
        const meta = exceptionPresent ? exceptionMeta : unhandledMeta;
        status = classifyFailure(meta, step);
        if (status === "error") {
          error = exceptionPresent || !unhandledMeta
            ? normalizeError(meta)
            : normalizeError(meta, { unhandled: true });
        } else {
          error = limitError(status, meta);
        }
      }
    }
    executeMs = performance.now() - execStart;
    const output = collectStepOutput(session);
    consoleEntries = output.consoleEntries;
    if (output.ok) {
      snapshotHtml = output.snapshotHtml;
      elements = output.elements;
    } else if (status === "ok") {
      status = "dom_limit";
      error = snapshotOverflowError();
    }
    step.interruptReason = null;
  } catch (unexpected) {
    status = "runner_error";
    error = {
      name: "RunnerError",
      message: String(unexpected?.message ?? "The isolated runner failed.").slice(0, LIMITS.maxErrorChars),
      line: null,
      column: null,
    };
    consoleEntries = step.consoleEntries.map((entry) => ({ args: entry.args.map((arg) => ({ ...arg })) }));
    snapshotHtml = null;
    elements = null;
  }
  if (session) session.currentStep = null;
  const totalMs = performance.now() - t0;
  if (status === "ok" && session) {
    activeSession = session;
  } else if (session) {
    disposeSessionObject(session);
  }
  return buildResult(id, "run", status, consoleEntries, snapshotHtml, elements, error, { executeMs, totalMs });
}

async function executeEvent(runId, eventId, targetId) {
  const t0 = performance.now();
  const session = activeSession;
  const emptyTimings = { executeMs: 0, totalMs: performance.now() - t0 };
  if (!session || session.runId !== runId) {
    return buildResult(eventId, "event", "error", [], null, null, {
      name: "NoActiveSessionError",
      message: "No active execution session for that run id. Run code again.",
      line: null,
      column: null,
    }, emptyTimings);
  }
  const step = newStepState();
  session.currentStep = step;
  let snapshotHtml = null;
  let elements = null;
  let consoleEntries = [];
  let status = "ok";
  let error = null;
  let executeMs = 0;
  try {
    const context = session.context;
    const execStart = performance.now();
    let exceptionPresent = false;
    let exceptionMeta = null;
    let unhandledMeta = null;
    let unhandledFailed = false;
    let targetRef = null;
    try {
      // Event commands carry an HTML id, never an internal reference. Resolve
      // it against the attached tree in document order; a detached element is
      // never an active click target.
      targetRef = session.dom.resolveTarget(targetId);
      if (targetRef === null) {
        throw hostError("UnknownElementError", "Unknown virtual element or the target is not attached to the document. Run your code again.");
      }
    } catch (domError) {
      exceptionPresent = true;
      exceptionMeta = {
        name: typeof domError?.name === "string" && domError.name ? domError.name : "UnknownElementError",
        message: typeof domError?.message === "string" ? domError.message : "Unknown virtual element.",
        stack: "",
        inspected: true,
      };
    }
    if (!exceptionPresent) {
      const listeners = clickListeners(session, targetRef);
      let stoppedAt = null; // stopPropagation: the other functions of this element still run
      for (const listener of listeners) {
        if (step.interruptReason || (stoppedAt !== null && listener.id !== stoppedAt)) break;
        let typeHandle = null;
        let targetHandle = null;
        let listenerHandle = null;
        let stoppedHandle = null;
        let currentTargetHandle = null;
        let eventResult = null;
        let callResult = null;
        try {
          typeHandle = context.newString("click");
          targetHandle = context.newString(targetRef);
          listenerHandle = context.newString(listener.id);
          eventResult = context.callFunction(session.createEventHandle, context.undefined, [typeHandle, targetHandle, listenerHandle]);
          if (eventResult.error) {
            exceptionPresent = true;
            exceptionMeta = inspectThrownHandle(session, eventResult.error);
            break;
          }
          const eventHandle = eventResult.value;
          currentTargetHandle = context.getProp(eventHandle, "currentTarget");
          callResult = context.callFunction(listener.handler, currentTargetHandle, [eventHandle]);
          if (callResult.error) {
            exceptionPresent = true;
            exceptionMeta = inspectThrownHandle(session, callResult.error);
            break;
          }
          stoppedHandle = context.getProp(eventHandle, "cancelBubble");
          if (context.eq(stoppedHandle, context.true)) stoppedAt = listener.id;
        } finally {
          disposeHandle(typeHandle);
          disposeHandle(targetHandle);
          disposeHandle(listenerHandle);
          disposeHandle(stoppedHandle);
          disposeHandle(currentTargetHandle);
          releaseResult(eventResult);
          releaseResult(callResult);
        }
      }
      if (!exceptionPresent && !step.interruptReason) {
        const jobOutcome = drainMicrotasks(session, step);
        if (jobOutcome.errorPresent) {
          exceptionPresent = true;
          exceptionMeta = jobOutcome.meta;
        }
      }
      if (!exceptionPresent && !step.interruptReason) {
        const unhandled = readUnhandledRejection(session);
        unhandledFailed = unhandled.failed;
        unhandledMeta = unhandled.meta;
      }
    }
    if (step.interruptReason || exceptionPresent || unhandledFailed || unhandledMeta) {
      if (!exceptionPresent && !unhandledMeta && !step.interruptReason && unhandledFailed) {
        status = "error";
        error = {
          name: "UnhandledRejectionInspectionError",
          message: "Unhandled promise rejection state could not be inspected within the diagnostic budget.",
          line: null,
          column: null,
        };
      } else {
        const meta = exceptionPresent ? exceptionMeta : unhandledMeta;
        status = classifyFailure(meta, step);
        if (status === "error") {
          error = exceptionPresent || !unhandledMeta
            ? normalizeError(meta)
            : normalizeError(meta, { unhandled: true });
        } else {
          error = limitError(status, meta);
        }
      }
    }
    executeMs = performance.now() - execStart;
    const output = collectStepOutput(session);
    consoleEntries = output.consoleEntries;
    if (output.ok) {
      snapshotHtml = output.snapshotHtml;
      elements = output.elements;
    } else if (status === "ok") {
      status = "dom_limit";
      error = snapshotOverflowError();
    }
  } catch (unexpected) {
    status = "runner_error";
    error = {
      name: "RunnerError",
      message: String(unexpected?.message ?? "The isolated runner failed during the event.").slice(0, LIMITS.maxErrorChars),
      line: null,
      column: null,
    };
    consoleEntries = step.consoleEntries.map((entry) => ({ args: entry.args.map((arg) => ({ ...arg })) }));
    snapshotHtml = null;
    elements = null;
  }
  if (session.currentStep === step) session.currentStep = null;
  const totalMs = performance.now() - t0;
  if (status !== "ok") {
    disposeActiveSession();
  }
  return buildResult(eventId, "event", status, consoleEntries, snapshotHtml, elements, error, { executeMs, totalMs });
}

// The functions that hear a click: those of the element, then those of its parents.
function clickListeners(session, targetRef) {
  return session.dom.path(targetRef).flatMap((ref) => session.listeners.filter((listener) => listener.id === ref && listener.type === "click"));
}

function runClickListeners(session, targetId) {
  const context = session.context;
  let targetRef = null;
  try {
    targetRef = session.dom.resolveTarget(targetId);
    if (targetRef === null) {
      throw hostError("UnknownElementError", "Unknown virtual element or the target is not attached to the document. Run your code again.");
    }
  } catch (domError) {
    return {
      exceptionPresent: true,
      exceptionMeta: {
        name: typeof domError?.name === "string" && domError.name ? domError.name : "UnknownElementError",
        message: typeof domError?.message === "string" ? domError.message : "Unknown virtual element.",
        stack: "",
        inspected: true,
      },
    };
  }
  const listeners = clickListeners(session, targetRef);
  let stoppedAt = null; // stopPropagation: the other functions of this element still run
  for (const listener of listeners) {
    if (session.currentStep?.interruptReason || (stoppedAt !== null && listener.id !== stoppedAt)) break;
    let typeHandle = null;
    let targetHandle = null;
    let listenerHandle = null;
    let stoppedHandle = null;
    let currentTargetHandle = null;
    let eventResult = null;
    let callResult = null;
    try {
      typeHandle = context.newString("click");
      targetHandle = context.newString(targetRef);
      listenerHandle = context.newString(listener.id);
      eventResult = context.callFunction(session.createEventHandle, context.undefined, [typeHandle, targetHandle, listenerHandle]);
      if (eventResult.error) {
        return { exceptionPresent: true, exceptionMeta: inspectThrownHandle(session, eventResult.error) };
      }
      const eventHandle = eventResult.value;
      currentTargetHandle = context.getProp(eventHandle, "currentTarget");
      callResult = context.callFunction(listener.handler, currentTargetHandle, [eventHandle]);
      if (callResult.error) {
        return { exceptionPresent: true, exceptionMeta: inspectThrownHandle(session, callResult.error) };
      }
      stoppedHandle = context.getProp(eventHandle, "cancelBubble");
      if (context.eq(stoppedHandle, context.true)) stoppedAt = listener.id;
    } finally {
      disposeHandle(typeHandle);
      disposeHandle(targetHandle);
      disposeHandle(listenerHandle);
      disposeHandle(stoppedHandle);
      disposeHandle(currentTargetHandle);
      releaseResult(eventResult);
      releaseResult(callResult);
    }
  }
  return { exceptionPresent: false, exceptionMeta: null };
}

// Experimental evaluation scenario under atlas-js-evaluation@1. The source is
// validated against the explicit synchronous subset BEFORE any QuickJS runtime
// is created. The evaluation context has Promise/Proxy intrinsics disabled and
// neutralises eval/Function before learner code; trusted wrapper code (local
// names reserved by the validator) invokes the requested entry function and
// returns a bounded technical observation. Expected values and grading stay in
// the Academy host corrector: the Worker never receives expected results.
async function executeEvaluation(id, code, entry, args, clicks, observeIds, document) {
  disposeActiveSession();
  const t0 = performance.now();
  const undefinedObservation = { type: "undefined", value: null };
  const checked = validateSynchronousSource(typeof code === "string" ? code : "");
  if (!checked.ok) {
    return buildEvaluationResult(
      id,
      "out_of_scope",
      normalizeValidation(checked),
      undefinedObservation,
      [],
      [],
      null,
      null,
      null,
      { executeMs: 0, totalMs: performance.now() - t0 },
    );
  }
  const validation = normalizeValidation(checked);
  const step = newStepState(Number.POSITIVE_INFINITY);
  let session = null;
  let status = "ok";
  let error = null;
  let observation = undefinedObservation;
  let domReadings = [];
  let consoleEntries = [];
  let snapshotHtml = null;
  let elements = null;
  let executeMs = 0;
  let wrapperPrefixLength = 0;
  try {
    await bootPromise;
    const runtime = QuickJS.newRuntime();
    session = {
      runId: id,
      runtime,
      context: null,
      dom: createVirtualDom(document),
      documentMode: document !== undefined,
      listeners: [],
      createEventHandle: null,
      inspectErrorHandle: null,
      takeUnhandledHandle: null,
      currentStep: step,
      phase: "execute",
      inspectDeadline: 0,
      alive: true,
      evaluation: true,
    };
    runtime.setMemoryLimit(LIMITS.memoryLimitBytes);
    runtime.setMaxStackSize(LIMITS.maxStackBytes);
    const context = runtime.newContext({ intrinsics: { ...DefaultIntrinsics, Promise: false, Proxy: false } });
    session.context = context;
    runtime.setInterruptHandler(() => {
      const current = session.currentStep;
      if (!current) return false;
      if (session.phase === "inspect") return Date.now() > session.inspectDeadline;
      if (current.interruptReason) return true;
      if (Date.now() > current.deadline) {
        current.interruptReason = "timeout";
        return true;
      }
      return false;
    });

    const bridgeHandles = installHostBridge(session, context);
    try {
    } finally {
      for (const handle of bridgeHandles) disposeHandle(handle);
    }
    let bootstrapResult = null;
    try {
      bootstrapResult = context.evalCode(BROWSER_RULES_CODE + BOOTSTRAP_CODE, "atlas-bootstrap.js");
      if (bootstrapResult.error) throw hostError("RunnerError", "Bootstrap failed.");
      const bootstrapObject = bootstrapResult.value;
      try {
        session.createEventHandle = context.getProp(bootstrapObject, "createEvent");
        session.inspectErrorHandle = context.getProp(bootstrapObject, "inspectError");
        session.takeUnhandledHandle = context.getProp(bootstrapObject, "takeUnhandledRejection");
      } finally {
        disposeHandle(bootstrapObject);
      }
    } finally {
      releaseResult(bootstrapResult);
    }
    if (
      context.typeof(session.createEventHandle) !== "function" ||
      context.typeof(session.inspectErrorHandle) !== "function" ||
      context.typeof(session.takeUnhandledHandle) !== "function"
    ) {
      throw hostError("RunnerError", "Bootstrap did not provide the trusted evaluation helpers.");
    }

    let lockdownResult = null;
    try {
      lockdownResult = context.evalCode(EVALUATION_LOCKDOWN_CODE, "atlas-evaluation-lockdown.js");
      if (lockdownResult.error) throw hostError("RunnerError", "Evaluation lockdown failed.");
    } finally {
      releaseResult(lockdownResult);
    }

    let wrapperSource;
    if (entry) {
      const argsJson = JSON.stringify(args);
      // Escape JS line separators so the JSON string literal cannot terminate
      // a line inside the trusted wrapper source.
      const argsLiteral = JSON.stringify(argsJson).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
      const prefix = `(function(){"use strict";var __atlas_parse=JSON.parse;var __atlas_args=__atlas_parse(${argsLiteral});`;
      wrapperPrefixLength = prefix.length;
      const callArgs = args.map((_, index) => `__atlas_args[${index}]`).join(", ");
      wrapperSource = `${prefix}${code}\nreturn ${entry}(${callArgs});\n})()`;
    } else {
      const prefix = `(function(){"use strict";`;
      wrapperPrefixLength = prefix.length;
      wrapperSource = `${prefix}${code}\nreturn undefined;\n})()`;
    }
    // The exact validated source string must be embedded verbatim in the
    // trusted wrapper without any normalization or rewriting (line endings,
    // Unicode separators and positions are preserved as validated).
    if (wrapperSource.slice(wrapperPrefixLength, wrapperPrefixLength + code.length) !== code) {
      throw hostError("RunnerError", "Evaluation wrapper did not preserve the validated source verbatim.");
    }

    notifyExecutionStart(id);
    beginLearnerStep(step);
    const execStart = performance.now();
    let exceptionPresent = false;
    let exceptionMeta = null;
    let unhandledMeta = null;
    let unhandledFailed = false;
    let evalResult = null;
    try {
      evalResult = context.evalCode(wrapperSource, "learner.js");
      if (evalResult.error) {
        exceptionPresent = true;
        exceptionMeta = inspectThrownHandle(session, evalResult.error);
      } else {
        observation = describeObservation(context, evalResult.value);
        releaseResult(evalResult);
        evalResult = null;
        for (const targetId of clicks) {
          if (step.interruptReason) break;
          const clickOutcome = runClickListeners(session, targetId);
          if (clickOutcome.exceptionPresent) {
            exceptionPresent = true;
            exceptionMeta = clickOutcome.exceptionMeta;
            break;
          }
        }
        if (!exceptionPresent && !step.interruptReason) {
          const jobOutcome = drainMicrotasks(session, step);
          if (jobOutcome.errorPresent) {
            exceptionPresent = true;
            exceptionMeta = jobOutcome.meta;
          }
        }
        if (!exceptionPresent && !step.interruptReason) {
          const unhandled = readUnhandledRejection(session);
          unhandledFailed = unhandled.failed;
          unhandledMeta = unhandled.meta;
        }
      }
    } finally {
      releaseResult(evalResult);
    }

    if (step.interruptReason || exceptionPresent || unhandledFailed || unhandledMeta) {
      if (!exceptionPresent && !unhandledMeta && !step.interruptReason && unhandledFailed) {
        status = "error";
        error = {
          name: "UnhandledRejectionInspectionError",
          message: "Unhandled promise rejection state could not be inspected within the diagnostic budget.",
          line: null,
          column: null,
        };
      } else {
        const meta = exceptionPresent ? exceptionMeta : unhandledMeta;
        status = classifyFailure(meta, step);
        if (status === "error") {
          error = exceptionPresent || !unhandledMeta
            ? normalizeError(meta)
            : normalizeError(meta, { unhandled: true });
        } else {
          error = limitError(status, meta);
        }
      }
    }
    if (error && error.line === 1 && Number.isInteger(error.column)) {
      // The learner source begins after the trusted wrapper prefix on line 1.
      error.column = Math.max(1, error.column - wrapperPrefixLength);
    }
    executeMs = performance.now() - execStart;
    consoleEntries = step.consoleEntries.map((entry) => ({ args: entry.args.map((arg) => ({ ...arg })) }));
    if (status === "ok" && document !== undefined) {
      const serialized = serializeVirtualDom(session.dom);
      if (serialized.length > LIMITS.maxSnapshotHtmlChars) {
        status = "dom_limit";
        error = snapshotOverflowError();
      } else {
        snapshotHtml = serialized;
        elements = [];
        domReadings = observeIds.map((targetId) => {
          let ref = null;
          try {
            ref = session.dom.resolveTarget(targetId);
          } catch {
            ref = null;
          }
          if (ref === null) return { id: targetId, exists: false, text: "" };
          let text = "";
          try {
            text = session.dom.getText(ref);
          } catch {
            text = "";
          }
          return { id: targetId, exists: true, text: String(text).slice(0, LIMITS.maxEvaluationDomTextChars) };
        });
      }
    }
    if (status !== "ok") {
      snapshotHtml = null;
      elements = null;
      domReadings = [];
    }
    step.interruptReason = null;
  } catch (unexpected) {
    status = "runner_error";
    error = {
      name: "RunnerError",
      message: String(unexpected?.message ?? "The isolated runner failed during evaluation.").slice(0, LIMITS.maxErrorChars),
      line: null,
      column: null,
    };
    consoleEntries = step.consoleEntries.map((entry) => ({ args: entry.args.map((arg) => ({ ...arg })) }));
    snapshotHtml = null;
    elements = null;
    domReadings = [];
    observation = undefinedObservation;
  }
  if (session) {
    try {
      session.currentStep = null;
    } catch {}
    disposeSessionObject(session);
  }
  const totalMs = performance.now() - t0;
  return buildEvaluationResult(id, status, validation, observation, domReadings, consoleEntries, snapshotHtml, elements, error, { executeMs, totalMs });
}

// atlas-js-forms@1: opt-in sessions with their own document, guest API and
// result shape. The code paths above are unchanged.
const forms = createFormsRuntime({
  LIMITS,
  intrinsics: DefaultIntrinsics,
  lockdownCode: EVALUATION_LOCKDOWN_CODE,
  validateSource: validateSynchronousSource,
  describeConsoleArg,
  classifyFailure,
  normalizeError,
  limitError,
  normalizeValidation,
  onExecutionStart: notifyExecutionStart,
});

self.addEventListener("message", async (event) => {
  const isForms = FORMS_REQUESTS.includes(event.data?.type);
  const validation = isForms ? validateFormsRequest(event.data) : validateWorkerControlMessage(event.data);
  if (!validation.ok) {
    self.postMessage({ v: PROTOCOL_VERSION, type: "worker-rejected", reason: validation.reason });
    return;
  }
  if (workerBusy) {
    self.postMessage({ v: PROTOCOL_VERSION, type: "worker-rejected", reason: "busy" });
    return;
  }
  workerBusy = true;
  try {
    const message = validation.value;
    if (isForms) {
      await bootPromise;
      if (message.type !== "form-event") disposeActiveSession();
      self.postMessage(message.type === "form-event" ? forms.event(message) : forms.execute(QuickJS, message));
      return;
    }
    if (message.type !== "execute-event") forms.close();
    if (message.type === "execute-run") {
      const result = await executeRun(message.id, message.code, message.document);
      self.postMessage(result);
    } else if (message.type === "execute-evaluation") {
      const result = await executeEvaluation(message.id, message.code, message.entry, message.args, message.clicks, message.observeIds, message.document);
      self.postMessage(result);
    } else if (message.type === "execute-event") {
      const result = await executeEvent(message.runId, message.id, message.targetId);
      self.postMessage(result);
    }
  } catch (unexpected) {
    self.postMessage({
      v: PROTOCOL_VERSION,
      type: "worker-error",
      message: String(unexpected?.message ?? unexpected).slice(0, 300),
    });
  } finally {
    workerBusy = false;
  }
});

// Keep a reference so future diagnostics can report module load duration without
// weakening the strict host-facing handshake schema.
void moduleLoadStart;
