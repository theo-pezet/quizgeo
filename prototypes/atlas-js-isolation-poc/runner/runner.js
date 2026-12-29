// ATLAS JS ISOLATION POC 01 — trusted Runner page (distinct local origin).
// - Validates origin/source for window handshake, then upgrades the control
//   channel to a dedicated MessagePort (MessageChannel).
// - Owns the Web Worker and a watchdog that can terminate a busy Worker from
//   this reactive page thread.
// - Stores nothing and never evaluates learner code on this thread.

import {
  ENGINE,
  LIMITS,
  PROTOCOL,
  PROTOCOL_VERSION,
  REJECT_REASONS,
  isValidProtocolId,
  validateHostHandshake,
  validateHostPortMessage,
  validateRunnerHandshake,
  validateRunnerPortMessage,
  validateWorkerReadyMessage,
} from "/shared/protocol.mjs";
import { FORMS_REQUESTS, FORMS_RESULT_KINDS, validateFormsRequest, validateFormsResult } from "/shared/forms-protocol.mjs";

const FORMS_KINDS = new Set(Object.values(FORMS_RESULT_KINDS));

const pageStart = performance.now();
const ownOrigin = location.origin;

let hostOrigin = null;
let servedSha = null;
let connected = false;
let controlPort = null;
let worker = null;
let workerGeneration = 0;
let workerReadyPromise = null;
let firstWorkerReadyMs = null;
let lastRestartReadyMs = null;
let workerRestartCount = 0;
let active = null; // { id, kind, startedAt, timer, workerGen }
let activeSessionRunId = null;
let activeFormsRunId = null;
let totalCommands = 0;
let totalRejections = 0;
let lastRejectReason = null;
const seenRunIds = new Set();
const seenEventIds = new Set();
const blockedReasons = new Set(REJECT_REASONS);

const configPromise = fetch("/config.json", { cache: "no-store" })
  .then((response) => {
    if (!response.ok) throw new Error("Runner config unavailable.");
    return response.json();
  })
  .then((config) => {
    if (!config || typeof config.hostOrigin !== "string") throw new Error("Runner config invalid.");
    const parsed = new URL(config.hostOrigin);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("Runner config protocol invalid.");
    if (parsed.origin === ownOrigin) throw new Error("Runner refuses a host origin equal to its own origin.");
    hostOrigin = parsed.origin;
    servedSha = typeof config.servedSha === "string" ? config.servedSha.slice(0, 64) : "unknown";
    return hostOrigin;
  });
configPromise.catch(() => {});

function nowMs() {
  return performance.now();
}

function roundMs(value) {
  return Math.max(0, Math.round(Number(value) * 1000) / 1000);
}

function makeResult(id, kind, status, error, startedAt, extra = {}) {
  const elapsed = startedAt ? nowMs() - startedAt : 0;
  const timings = {
    executeMs: roundMs(extra.executeMs ?? 0),
    totalMs: roundMs(extra.totalMs ?? elapsed),
  };
  if (FORMS_KINDS.has(kind)) {
    return {
      v: PROTOCOL_VERSION,
      type: "result",
      id,
      kind,
      status,
      validation: { ok: false, code: "not-run", message: "The run did not complete in the Worker.", line: null, column: null },
      steps: [],
      document: null,
      focus: null,
      console: [],
      error,
      timings,
    };
  }
  if (kind === "evaluation") {
    // Runner-originated failures (watchdog, Stop, Worker error) never claim a
    // completed validation/execution. Expected values/grading live in Academy.
    return {
      v: PROTOCOL_VERSION,
      type: "result",
      id,
      kind: "evaluation",
      status,
      validation: { ok: false, code: "not-run", message: "Evaluation did not complete in the Worker.", line: null, column: null },
      observation: { type: "undefined", value: null },
      domReadings: [],
      console: [],
      snapshotHtml: null,
      elements: null,
      error,
      timings,
    };
  }
  return {
    v: PROTOCOL_VERSION,
    type: "result",
    id,
    kind,
    status,
    console: Array.isArray(extra.console) ? extra.console : [],
    snapshotHtml: typeof extra.snapshotHtml === "string" ? extra.snapshotHtml : null,
    elements: Array.isArray(extra.elements) ? extra.elements : null,
    error,
    timings,
  };
}

function normalizeLimitError(name, message) {
  return { name, message: String(message).slice(0, LIMITS.maxErrorChars), line: null, column: null };
}

function startWorker() {
  const generation = ++workerGeneration;
  const startedAt = nowMs();
  const w = new Worker("./worker.js", { type: "module" });
  worker = w;
  let resolveReady;
  let rejectReady;
  const readyPromise = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  workerReadyPromise = readyPromise;
  const startupTimer = setTimeout(() => {
    if (generation !== workerGeneration || worker !== w) return;
    rejectReady(new Error("Worker did not become ready within 10 s."));
    failWorker(generation, "Worker startup timed out.");
  }, 10000);

  w.addEventListener("message", (event) => {
    if (generation !== workerGeneration || worker !== w) return;
    const data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "worker-ready") {
      const valid = validateWorkerReadyMessage(data);
      if (!valid.ok) return;
      clearTimeout(startupTimer);
      const readyMs = nowMs() - startedAt;
      if (firstWorkerReadyMs === null) firstWorkerReadyMs = nowMs() - pageStart;
      else lastRestartReadyMs = readyMs;
      resolveReady({ worker: w, generation });
      return;
    }
    if (data.type === "worker-error") {
      clearTimeout(startupTimer);
      rejectReady(new Error(String(data.message ?? "Worker error.").slice(0, 200)));
      failWorker(generation, String(data.message ?? "Worker error."));
      return;
    }
    if (data.type === "worker-rejected") {
      const reason = blockedReasons.has(data.reason) ? data.reason : "worker-unavailable";
      if (active) {
        finishActiveWithError(active.id, active.kind, "runner_error", "RunnerError", `Worker rejected control message (${reason}).`);
      }
      return;
    }
    if (data.type === "worker-execution-start") {
      if (Object.keys(data).length !== 3 || data.v !== PROTOCOL_VERSION || data.type !== "worker-execution-start" || typeof data.id !== "string") return;
      const current = active;
      if (!current || current.id !== data.id || current.watchdogReset) return;
      current.watchdogReset = true;
      armWatchdog(current);
      return;
    }
    if (data.type === "result") {
      handleWorkerResult(data, generation);
    }
  });

  w.addEventListener("error", (event) => {
    if (generation !== workerGeneration || worker !== w) return;
    clearTimeout(startupTimer);
    const message = String(event?.message ?? "Worker error event.").slice(0, 200);
    rejectReady(new Error(message));
    failWorker(generation, message);
  });

  w.addEventListener("messageerror", () => {
    if (generation !== workerGeneration || worker !== w) return;
    clearTimeout(startupTimer);
    rejectReady(new Error("Worker message could not be deserialized."));
    failWorker(generation, "Worker message could not be deserialized.");
  });

  return readyPromise;
}

function terminateWorkerOnly() {
  const old = worker;
  worker = null;
  workerReadyPromise = null;
  workerGeneration += 1;
  if (old) {
    try {
      old.terminate();
    } catch {}
  }
}

function restartWorker() {
  terminateWorkerOnly();
  workerRestartCount += 1;
  return startWorker().catch(() => null);
}

function ensureWorkerReady() {
  if (!worker || !workerReadyPromise) return startWorker();
  return workerReadyPromise;
}

function clearActiveTimer(current) {
  if (current?.timer) {
    clearTimeout(current.timer);
    current.timer = null;
  }
}

// The Worker tells us when trusted technical setup has finished and learner
// execution really begins. From that point the learner gets the normal
// execution + watchdog budget; technical setup has its own bounded window
// before this notification.
function armWatchdog(current) {
  clearActiveTimer(current);
  current.timer = setTimeout(() => {
    if (!active || active !== current) return;
    terminateWorkerOnly();
    const elapsed = nowMs() - current.startedAt;
    active = null;
    endSessions();
    const result = makeResult(current.id, current.kind, "timeout", normalizeLimitError("WorkerWatchdogError", `Worker did not answer within ${LIMITS.timeoutMs + LIMITS.watchdogGraceMs} ms and was terminated.`), current.startedAt, { executeMs: 0, totalMs: elapsed });
    forwardResult(result);
    restartWorker();
  }, LIMITS.timeoutMs + LIMITS.watchdogGraceMs);
}

function forwardResult(result) {
  if (!controlPort) return;
  controlPort.postMessage(result);
}

function finishActiveWithError(id, kind, status, name, message, startedAt = null) {
  const current = active;
  if (current) clearActiveTimer(current);
  active = null;
  endSessions();
  const result = makeResult(id, kind, status, normalizeLimitError(name, message), startedAt ?? current?.startedAt ?? nowMs());
  forwardResult(result);
}

function failWorker(generation, message) {
  if (generation !== workerGeneration) return;
  const current = active;
  if (current) {
    finishActiveWithError(current.id, current.kind, "runner_error", "RunnerError", `Worker failed: ${String(message).slice(0, 200)}`);
  }
  // Start a fresh Worker for the next command when already connected; before
  // the handshake, let the next hello/command start it explicitly (avoids an
  // infinite restart loop on a broken environment).
  if (connected && workerRestartCount < 20) restartWorker();
  else terminateWorkerOnly();
}

function handleWorkerResult(data, generation) {
  // Defense in depth: only the current Worker generation may resolve a command.
  if (generation !== workerGeneration || !worker) return;
  const current = active;
  if (!current) return; // stale/unsolicited worker result: ignore
  const validation = current.request ? validateFormsResult(data, current.request) : validateRunnerPortMessage(data);
  if (!validation.ok) {
    finishActiveWithError(current.id, current.kind, "runner_error", "RunnerError", `Worker returned an invalid result (${validation.reason}).`);
    if (generation === workerGeneration) restartWorker();
    return;
  }
  const result = validation.value;
  if (result.id !== current.id || result.kind !== current.kind) return; // stale result for another command
  clearActiveTimer(current);
  active = null;
  if (result.kind === "form-run") {
    activeFormsRunId = result.status === "ok" ? result.id : null;
  } else if (result.kind === "form-event") {
    if (result.status !== "ok" || result.steps[0].submitted === "unprevented") activeFormsRunId = null;
  } else if (result.kind === "run") {
    activeSessionRunId = result.status === "ok" ? result.id : null;
  } else if (result.kind === "event" && result.status !== "ok") {
    activeSessionRunId = null;
  }
  forwardResult(result);
}

function safeRawId(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  try {
    if (Object.getPrototypeOf(data) !== Object.prototype && Object.getPrototypeOf(data) !== null) return null;
    return isValidProtocolId(data.id) ? data.id : null;
  } catch {
    return null;
  }
}

function rememberBounded(history, id, limit) {
  history.add(id);
  while (history.size > limit) {
    const oldest = history.values().next().value;
    history.delete(oldest);
  }
}

function rejectMessage(port, id, reason) {
  const safeId = isValidProtocolId(id) ? id : null;
  const safeReason = blockedReasons.has(reason) ? reason : "unexpected-message";
  totalRejections += 1;
  lastRejectReason = safeReason;
  try {
    port.postMessage({ v: PROTOCOL_VERSION, type: "rejected", id: safeId, reason: safeReason });
  } catch {}
}

function dispatchToWorker(command, kind, id, request = null) {
  active = {
    id,
    request, // forms commands only: the validated request its result must answer
    kind,
    startedAt: nowMs(),
    timer: null,
    workerGen: null,
    watchdogReset: false,
  };
  if (controlPort) controlPort.postMessage({ v: PROTOCOL_VERSION, type: "started", id, kind });
  ensureWorkerReady()
    .then((ready) => {
      if (!active || active.id !== id || active.kind !== kind) return;
      const current = active;
      current.workerGen = ready.generation;
      // First window covers queueing + trusted technical setup. The Worker
      // resets it once, on worker-execution-start, without extending either
      // phase beyond timeoutMs + watchdogGraceMs.
      armWatchdog(current);
      ready.worker.postMessage(command);
    })
    .catch((error) => {
      if (!active || active.id !== id) return;
      finishActiveWithError(id, kind, "runner_error", "RunnerError", `Worker unavailable: ${String(error?.message ?? error).slice(0, 160)}`);
    });
}

function handleStop(port, stopId) {
  const current = active;
  if (!current) {
    rejectMessage(port, stopId, "no-active-run");
    return;
  }
  if (stopId !== current.id) {
    rejectMessage(port, stopId, "stale-run");
    return;
  }
  clearActiveTimer(current);
  active = null;
  endSessions();
  const elapsed = nowMs() - current.startedAt;
  terminateWorkerOnly();
  const result = makeResult(current.id, current.kind, "stopped", normalizeLimitError("StoppedError", "Execution stopped by user."), current.startedAt, { executeMs: 0, totalMs: elapsed });
  forwardResult(result);
  restartWorker();
}

// Any new session, or a lost Worker, ends the previous one of either contract.
function endSessions() {
  activeSessionRunId = null;
  activeFormsRunId = null;
}

function handleFormsMessage(message) {
  const validation = validateFormsRequest(message);
  if (!validation.ok) return rejectMessage(controlPort, safeRawId(message), validation.reason);
  const request = validation.value;
  const event = request.type === "form-event";
  const seen = event ? seenEventIds : seenRunIds;
  if (seen.has(request.id)) return rejectMessage(controlPort, request.id, event ? "duplicate-event-id" : "duplicate-run-id");
  if (active) return rejectMessage(controlPort, request.id, "busy");
  if (event && (!activeFormsRunId || request.runId !== activeFormsRunId)) return rejectMessage(controlPort, request.id, "stale-run");
  rememberBounded(seen, request.id, event ? LIMITS.maxEventIdHistory : LIMITS.maxRunIdHistory);
  if (!event) endSessions();
  dispatchToWorker(request, FORMS_RESULT_KINDS[request.type], request.id, request);
}

function handleControlMessage(message) {
  totalCommands += 1;
  if (FORMS_REQUESTS.includes(message?.type)) {
    handleFormsMessage(message);
    return;
  }
  const validation = validateHostPortMessage(message);
  if (!validation.ok) {
    rejectMessage(controlPort, safeRawId(message), validation.reason);
    return;
  }
  const msg = validation.value;
  if (msg.type === "run") {
    if (seenRunIds.has(msg.id)) {
      rejectMessage(controlPort, msg.id, "duplicate-run-id");
      return;
    }
    if (active) {
      rejectMessage(controlPort, msg.id, "busy");
      return;
    }
    rememberBounded(seenRunIds, msg.id, LIMITS.maxRunIdHistory);
    endSessions();
    const command = { v: PROTOCOL_VERSION, type: "execute-run", id: msg.id, code: msg.code };
    if (msg.document !== undefined) command.document = msg.document;
    dispatchToWorker(command, "run", msg.id);
    return;
  }
  if (msg.type === "evaluate") {
    if (seenRunIds.has(msg.id)) {
      rejectMessage(controlPort, msg.id, "duplicate-run-id");
      return;
    }
    if (active) {
      rejectMessage(controlPort, msg.id, "busy");
      return;
    }
    rememberBounded(seenRunIds, msg.id, LIMITS.maxRunIdHistory);
    endSessions();
    const command = {
      v: PROTOCOL_VERSION,
      type: "execute-evaluation",
      id: msg.id,
      code: msg.code,
      entry: msg.entry,
      args: msg.args,
      clicks: msg.clicks,
      observeIds: msg.observeIds,
    };
    if (msg.document !== undefined) command.document = msg.document;
    dispatchToWorker(command, "evaluation", msg.id);
    return;
  }
  if (msg.type === "event") {
    if (seenEventIds.has(msg.id)) {
      rejectMessage(controlPort, msg.id, "duplicate-event-id");
      return;
    }
    if (active) {
      rejectMessage(controlPort, msg.id, "busy");
      return;
    }
    if (!activeSessionRunId || msg.runId !== activeSessionRunId) {
      rejectMessage(controlPort, msg.id, "stale-run");
      return;
    }
    rememberBounded(seenEventIds, msg.id, LIMITS.maxEventIdHistory);
    dispatchToWorker({ v: PROTOCOL_VERSION, type: "execute-event", runId: msg.runId, id: msg.id, eventType: msg.eventType, targetId: msg.targetId }, "event", msg.id);
    return;
  }
  if (msg.type === "stop") {
    handleStop(controlPort, msg.id);
  }
}

async function onWindowMessage(event) {
  if (event.source !== window.parent) return;
  if (!hostOrigin || event.origin !== hostOrigin) return;
  if (connected) return; // after the port upgrade, window messages are ignored
  const validation = validateHostHandshake(event.data);
  if (!validation.ok) return;
  if (validation.value.type === "hello") {
    try {
      await configPromise;
      await ensureWorkerReady();
    } catch {
      return;
    }
    if (connected || event.source !== window.parent || event.origin !== hostOrigin) return;
    const runnerReadyMs = firstWorkerReadyMs ?? Math.max(0, nowMs() - pageStart);
    const payload = {
      v: PROTOCOL_VERSION,
      type: "ready",
      protocol: PROTOCOL,
      engine: ENGINE,
      limits: { ...LIMITS },
      runner: { workerReadyMs: roundMs(runnerReadyMs) },
    };
    if (!validateRunnerHandshake(payload, "ready").ok) return;
    window.parent.postMessage(payload, hostOrigin);
    return;
  }
  if (validation.value.type === "connect") {
    if (event.ports.length !== 1 || connected || controlPort) {
      if (event.ports.length > 0) {
        try { event.ports[0].close(); } catch {}
      }
      return;
    }
    connected = true;
    controlPort = event.ports[0];
    controlPort.onmessage = (portEvent) => handleControlMessage(portEvent.data);
    controlPort.start?.();
    const runnerReadyMs = firstWorkerReadyMs ?? Math.max(0, nowMs() - pageStart);
    const payload = {
      v: PROTOCOL_VERSION,
      type: "connected",
      protocol: PROTOCOL,
      engine: ENGINE,
      limits: { ...LIMITS },
      runner: { workerReadyMs: roundMs(runnerReadyMs) },
    };
    if (validateRunnerHandshake(payload, "connected").ok) {
      controlPort.postMessage(payload);
    }
  }
}

window.addEventListener("message", (event) => {
  void onWindowMessage(event);
});

function snapshotMetrics() {
  return Object.freeze({
    ownOrigin,
    hostOrigin,
    servedSha,
    connected,
    workerRestartCount,
    firstWorkerReadyMs,
    lastRestartReadyMs,
    totalCommands,
    workerPresent: worker !== null,
    workerGeneration,
    runIdHistorySize: seenRunIds.size,
    eventIdHistorySize: seenEventIds.size,
    totalRejections,
    lastRejectReason,
    activeCommandKind: active ? active.kind : null,
    activeCommandId: active ? active.id : null,
    sessionActive: activeSessionRunId !== null,
  });
}

// Expose only read-only diagnostics on the Runner's own origin for tests and
// debugging; never expose ports, worker objects, guest code or host data.
Object.defineProperty(window, "__pocRunnerMetrics", {
  value: Object.freeze({
    snapshot() {
      return snapshotMetrics();
    },
  }),
  writable: false,
  configurable: false,
  enumerable: false,
});

// Test-only injection hook (Runner iframe loaded with ?test=1) for deterministic
// stale-generation/stale-result checks. Never installed on the normal path.
if (new URLSearchParams(location.search).get("test") === "1") {
  Object.defineProperty(window, "__pocRunnerTest", {
    value: Object.freeze({
      snapshot() {
        return snapshotMetrics();
      },
      injectWorkerResult(data, generation) {
        handleWorkerResult(data, generation);
        return snapshotMetrics();
      },
    }),
    writable: false,
    configurable: false,
    enumerable: false,
  });
}

void startWorker().catch(() => {});
