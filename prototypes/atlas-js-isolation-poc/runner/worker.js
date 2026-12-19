// ATLAS JS ISOLATION POC 01 — dedicated Web Worker.
// Loads QuickJS-WASM once (release-sync variant), creates a brand new QuickJS
// runtime/context for every Run, and exposes only a tiny virtual DOM + typed
// console bridge. The learner code is executed by QuickJS's C API
// (context.evalCode); this host file never invokes host-side dynamic evaluation.

import { newQuickJSWASMModuleFromVariant } from "./vendor/quickjs/quickjs-core.mjs";
import RELEASE_SYNC from "./vendor/quickjs/quickjs-release-sync.mjs";
import {
  ENGINE,
  LIMITS,
  PROTOCOL_VERSION,
  validateWorkerControlMessage,
} from "/shared/protocol.mjs";
import { BOOTSTRAP_CODE } from "./guest-bootstrap.mjs";
import { createVirtualDom, hostError, serializeVirtualDom } from "./virtual-dom.mjs";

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

function safeDump(context, handle) {
  try {
    const dumped = context.dump(handle);
    return dumped;
  } catch {
    return { name: "Error", message: "The error could not be serialized." };
  }
}

function clampLine(value) {
  if (!Number.isInteger(value) || value < 1 || value > LIMITS.maxCodeChars + 1000) return null;
  return value;
}

function normalizeError(raw) {
  let name = typeof raw?.name === "string" && raw.name ? raw.name.slice(0, 80) : "Error";
  let message = typeof raw?.message === "string" && raw.message
    ? raw.message
    : typeof raw === "string" && raw
      ? raw
      : "Unknown execution error.";
  const stack = typeof raw?.stack === "string" ? raw.stack : "";
  const match = /learner\.js:(\d+):(\d+)/.exec(stack) || /learner\.js:(\d+)/.exec(stack);
  let line = match ? clampLine(Number(match[1])) : null;
  let column = match && match[2] ? clampLine(Number(match[2])) : null;
  if (name === "ReferenceError") {
    const missing = /^'?([A-Za-z_$][A-Za-z0-9_$]*)'? is not defined$/.exec(message);
    if (missing && BROWSER_API_NAMES.has(missing[1])) {
      message = `Unsupported browser API: ${missing[1]} is not available in the isolated runner.`;
    }
  }
  message = message.slice(0, LIMITS.maxErrorChars);
  if (!message) message = "Unknown execution error.";
  if (line === null) column = null;
  return { name, message, line, column };
}

function limitError(status, raw) {
  const parsed = raw ? normalizeError(raw) : null;
  const line = parsed?.line ?? null;
  const column = parsed?.column ?? null;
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

function classifyFailure(raw, step) {
  if (step.interruptReason === "output_limit") return "output_limit";
  if (step.interruptReason === "dom_limit") return "dom_limit";
  if (step.interruptReason === "microtask_limit") return "microtask_limit";
  if (step.interruptReason === "timeout") return "timeout";
  const name = typeof raw?.name === "string" ? raw.name : "";
  const message = typeof raw?.message === "string" ? raw.message : "";
  if (name === "InternalError" && /out of memory/i.test(message)) return "memory";
  if ((name === "InternalError" || name === "RangeError") && /stack overflow/i.test(message)) return "stack";
  if (name === "InternalError" && /interrupted/i.test(message)) return "timeout";
  return "error";
}

function newStepState() {
  return {
    deadline: Date.now() + LIMITS.timeoutMs,
    interruptReason: null,
    hostCalls: 0,
    domOps: 0,
    consoleEntries: [],
    consoleChars: 0,
  };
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
    const step = guardStep(session);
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

function disposeSessionObject(session) {
  if (!session) return;
  session.alive = false;
  try {
    for (const listener of session.listeners ?? []) {
      try {
        listener.handler?.dispose?.();
      } catch {}
    }
    session.listeners = [];
  } catch {}
  try {
    session.createEventHandle?.dispose?.();
  } catch {}
  session.createEventHandle = null;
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

function drainMicrotasks(session, step) {
  const context = session.context;
  let total = 0;
  while (session.runtime.hasPendingJob()) {
    if (step.interruptReason) return null;
    if (Date.now() > step.deadline) {
      step.interruptReason = step.interruptReason || "timeout";
      return null;
    }
    if (total >= LIMITS.maxMicrotasks) {
      step.interruptReason = step.interruptReason || "microtask_limit";
      return null;
    }
    const jobResult = session.runtime.executePendingJobs(LIMITS.microtaskBatchSize);
    if (jobResult.error) {
      const raw = safeDump(context, jobResult.error);
      jobResult.dispose();
      return raw;
    }
    const executed = typeof jobResult.value === "number" ? jobResult.value : 0;
    jobResult.dispose();
    if (executed === 0) break;
    total += executed;
  }
  return null;
}

async function executeRun(id, code) {
  disposeActiveSession();
  const t0 = performance.now();
  const step = newStepState();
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
    runtime.setMemoryLimit(LIMITS.memoryLimitBytes);
    runtime.setMaxStackSize(LIMITS.maxStackBytes);
    const context = runtime.newContext();
    session = {
      runId: id,
      runtime,
      context,
      dom: createVirtualDom(),
      listeners: [],
      createEventHandle: null,
      currentStep: step,
      alive: true,
    };
    runtime.setInterruptHandler(() => {
      const current = session.currentStep;
      if (!current) return false;
      if (current.interruptReason) return true;
      if (Date.now() > current.deadline) {
        current.interruptReason = "timeout";
        return true;
      }
      return false;
    });

    const bridgeHandles = installHostBridge(session, context);
    for (const handle of bridgeHandles) {
      try { handle.dispose(); } catch {}
    }
    const bootstrapResult = context.evalCode(BOOTSTRAP_CODE, "atlas-bootstrap.js");
    if (bootstrapResult.error) {
      const raw = safeDump(context, bootstrapResult.error);
      bootstrapResult.error.dispose();
      throw hostError("RunnerError", `Bootstrap failed: ${String(raw?.message ?? "unknown error").slice(0, 200)}`);
    }
    const bootstrapObject = bootstrapResult.value;
    session.createEventHandle = context.getProp(bootstrapObject, "createEvent");
    bootstrapObject.dispose();
    if (context.typeof(session.createEventHandle) !== "function") {
      throw hostError("RunnerError", "Bootstrap did not provide the event factory.");
    }

    const execStart = performance.now();
    const evalResult = context.evalCode(typeof code === "string" ? code : "", "learner.js");
    let rawError = null;
    if (evalResult.error) {
      rawError = safeDump(context, evalResult.error);
      evalResult.error.dispose();
    } else {
      evalResult.value.dispose();
      rawError = drainMicrotasks(session, step);
    }
    executeMs = performance.now() - execStart;
    if (rawError || step.interruptReason) {
      status = classifyFailure(rawError, step);
      error = status === "error" ? normalizeError(rawError) : limitError(status, rawError);
    }
    snapshotHtml = serializeVirtualDom(session.dom);
    elements = session.dom.elementList();
    consoleEntries = step.consoleEntries.map((entry) => ({ args: entry.args.map((arg) => ({ ...arg })) }));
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
    let rawError = null;
    try {
      session.dom.nodeById(targetId);
    } catch (domError) {
      rawError = { name: domError.name || "UnknownElementError", message: domError.message };
    }
    if (!rawError) {
      const listeners = session.listeners.filter((listener) => listener.id === targetId && listener.type === "click");
      for (const listener of listeners) {
        if (step.interruptReason) break;
        let typeHandle = null;
        let targetHandle = null;
        let eventHandle = null;
        let currentTargetHandle = null;
        try {
          typeHandle = context.newString("click");
          targetHandle = context.newString(targetId);
          const eventResult = context.callFunction(session.createEventHandle, context.undefined, [typeHandle, targetHandle]);
          if (eventResult.error) {
            rawError = safeDump(context, eventResult.error);
            eventResult.error.dispose();
            break;
          }
          eventHandle = eventResult.value;
          currentTargetHandle = context.getProp(eventHandle, "currentTarget");
          const callResult = context.callFunction(listener.handler, currentTargetHandle, [eventHandle]);
          if (callResult.error) {
            rawError = safeDump(context, callResult.error);
            callResult.error.dispose();
            break;
          }
          callResult.value.dispose();
        } finally {
          try { typeHandle?.dispose?.(); } catch {}
          try { targetHandle?.dispose?.(); } catch {}
          try { currentTargetHandle?.dispose?.(); } catch {}
          try { eventHandle?.dispose?.(); } catch {}
        }
      }
      if (!rawError && !step.interruptReason) rawError = drainMicrotasks(session, step);
    }
    executeMs = performance.now() - execStart;
    if (rawError || step.interruptReason) {
      status = classifyFailure(rawError, step);
      error = status === "error" ? normalizeError(rawError) : limitError(status, rawError);
    }
    snapshotHtml = serializeVirtualDom(session.dom);
    elements = session.dom.elementList();
    consoleEntries = step.consoleEntries.map((entry) => ({ args: entry.args.map((arg) => ({ ...arg })) }));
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

self.addEventListener("message", async (event) => {
  const validation = validateWorkerControlMessage(event.data);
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
    if (message.type === "execute-run") {
      const result = await executeRun(message.id, message.code);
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
