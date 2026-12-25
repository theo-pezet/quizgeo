// ATLAS JavaScript workspace — Academy-side client for the experimental
// JavaScript Runner. It talks to the Runner ONLY through a dedicated hidden
// iframe on its own origin: origin/source-checked hello/ready/connect
// handshake, then a dedicated MessageChannel port with strict schema checks.
// The Runner/Worker are the existing hardened QuickJS-WASM prototype assets;
// this module never evaluates learner code on the Academy thread and never
// exposes host objects to the Runner.

import { isApprovedJsRunnerOrigin } from "./activation.mjs";
import { FORMS_RESULT_KINDS, validateFormsRequest, validateFormsResult } from "./forms-protocol.mjs";

export const ATLAS_JS_PROTOCOL = "atlas-js-isolation-poc@1";
export const ATLAS_JS_ENGINE = "quickjs-emscripten@0.32.0";
export const ATLAS_JS_VERSION = 1;
export const ATLAS_JS_HANDSHAKE_TIMEOUT_MS = 15000;
export const ATLAS_JS_WATCHDOG_MS = 5000;
export const ATLAS_JS_MAX_SNAPSHOT_CHARS = 12000;
export const ATLAS_JS_MAX_CONSOLE_ENTRIES = 100;
export const ATLAS_JS_MAX_ERROR_CHARS = 1000;

const RESULT_STATUSES = new Set(["ok", "error", "timeout", "memory", "stack", "output_limit", "microtask_limit", "dom_limit", "stopped", "runner_error"]);
const EVALUATION_STATUSES = new Set([...RESULT_STATUSES, "out_of_scope"]);
const EVALUATION_VALIDATION_CODES = new Set(["in-scope", "syntax-error", "out-of-scope", "code-too-large", "not-run"]);
const CONSOLE_TYPES = new Set(["string", "number", "boolean", "null", "undefined", "object", "function", "symbol", "bigint"]);
const HANDSHAKE_KEYS = ["v", "type", "protocol", "engine", "limits", "runner"];
const RESULT_KEYS = ["v", "type", "id", "kind", "status", "console", "snapshotHtml", "elements", "error", "timings"];
const EVALUATION_RESULT_KEYS = ["v", "type", "id", "kind", "status", "validation", "observation", "domReadings", "console", "snapshotHtml", "elements", "error", "timings"];
const VALIDATION_KEYS = ["ok", "code", "message", "line", "column"];
const OBSERVATION_KEYS = ["type", "value"];
const DOM_READING_KEYS = ["id", "exists", "text"];
const ERROR_KEYS = ["name", "message", "line", "column"];
const TIMING_KEYS = ["executeMs", "totalMs"];

const isRecord = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const hasExactKeys = (obj, keys) => Object.keys(obj).length === keys.length && keys.every((key) => Object.prototype.hasOwnProperty.call(obj, key));
const boundedString = (value, max) => typeof value === "string" && value.length <= max;
const finiteNonNegative = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;

let configPromise = null;

// The Python Runner origin is published by the same local Academy server at
// /python/runner-origin.json (tracked default null). A local configuration
// must never point the JavaScript Runner at the Python Runner origin: the two
// isolated runners are distinct trust boundaries. A missing/unreadable file
// simply means no Python Runner origin is known for the comparison.
async function readPythonRunnerOrigin() {
  try {
    const response = await fetch(new URL("../python/runner-origin.json", import.meta.url), { cache: "no-store" });
    if (!response.ok) return null;
    const data = await response.json();
    if (!isRecord(data) || typeof data.runnerOrigin !== "string" || !data.runnerOrigin) return null;
    try {
      return new URL(data.runnerOrigin).origin;
    } catch {
      return null;
    }
  } catch {
    return null;
  }
}

// The Runner address is read once per page: a short network cut at that moment
// must not turn every Run button off. Only a request without answer is resent.
async function fetchThroughCut(url, waits = [1000, 3000, 6000]) {
  for (const wait of waits) {
    try {
      return await fetch(url, { cache: "no-store" });
    } catch {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  return fetch(url, { cache: "no-store" });
}

// What a learner reads; the technical reason stays in the workbench.
export const JS_ENGINE_TEXT = Object.freeze({
  absent: "The JavaScript engine is not available here. You can read and write code, but not run it. If your connection was cut, reload the page.",
  notStarted: "The JavaScript engine did not start, so nothing was run. Check your connection, then try again. Your code is saved as usual. If your connection works, reload the page: you may need to sign in again.",
});

// Reads the local-only Runner origin configuration. The tracked source file
// contains {"runnerOrigin": null}; only the local integration server/hosted
// configuration may provide a real Runner origin, and it must differ from the
// Academy origin and from the Python Runner origin. Missing/null configuration
// disables the workspace cleanly.
export function loadAtlasJsRunnerConfig() {
  configPromise ??= (async () => {
    try {
      const response = await fetchThroughCut(new URL("./js-runner-origin.json", import.meta.url));
      if (!response.ok) return { status: "unavailable", reason: `JavaScript Runner configuration unavailable (HTTP ${response.status}).` };
      const data = await response.json();
      if (!isRecord(data)) return { status: "unavailable", reason: "JavaScript Runner configuration is invalid." };
      if (data.runnerOrigin === null || data.runnerOrigin === undefined || data.runnerOrigin === "") {
        return { status: "disabled", reason: "No JavaScript Runner origin is configured for this local prototype." };
      }
      if (typeof data.runnerOrigin !== "string") return { status: "unavailable", reason: "JavaScript Runner origin configuration is invalid." };
      let parsed;
      try {
        parsed = new URL(data.runnerOrigin);
      } catch {
        return { status: "unavailable", reason: "JavaScript Runner origin configuration is invalid." };
      }
      if (!/^https?:$/.test(parsed.protocol) || parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash) {
        return { status: "unavailable", reason: "JavaScript Runner origin must be a clean http(s) origin." };
      }
      if (!isApprovedJsRunnerOrigin(parsed)) {
        return { status: "unavailable", reason: "JavaScript Runner origin must be a local loopback origin or the approved hosted Runner origin." };
      }
      if (parsed.origin === location.origin) {
        return { status: "unavailable", reason: "JavaScript Runner origin must differ from the Academy origin." };
      }
      const pythonRunnerOrigin = await readPythonRunnerOrigin();
      if (pythonRunnerOrigin && parsed.origin === pythonRunnerOrigin) {
        return { status: "unavailable", reason: "JavaScript Runner origin must differ from the Python Runner origin." };
      }
      const servedSha = typeof data.servedSha === "string" ? data.servedSha.slice(0, 64) : null;
      return { status: "ready", origin: parsed.origin, servedSha };
    } catch {
      return { status: "unavailable", reason: "JavaScript Runner configuration is unavailable." };
    }
  })();
  return configPromise;
}

function validHandshake(data, expectedType) {
  if (!isRecord(data) || !hasExactKeys(data, HANDSHAKE_KEYS)) return false;
  if (data.v !== ATLAS_JS_VERSION || data.type !== expectedType) return false;
  if (data.protocol !== ATLAS_JS_PROTOCOL || data.engine !== ATLAS_JS_ENGINE) return false;
  if (!isRecord(data.limits) || !Object.keys(data.limits).length || !Object.values(data.limits).every((value) => typeof value === "number" && Number.isFinite(value) && value >= 0)) return false;
  return isRecord(data.runner) && hasExactKeys(data.runner, ["workerReadyMs"]) && finiteNonNegative(data.runner.workerReadyMs) && data.runner.workerReadyMs <= 600000;
}

function validConsoleArg(arg) {
  if (!isRecord(arg) || !hasExactKeys(arg, ["type", "value"]) || !CONSOLE_TYPES.has(arg.type)) return false;
  if (arg.type === "string") return boundedString(arg.value, 500);
  if (arg.type === "number") return (typeof arg.value === "number" && Number.isFinite(arg.value)) || (typeof arg.value === "string" && ["NaN", "Infinity", "-Infinity"].includes(arg.value));
  if (arg.type === "boolean") return typeof arg.value === "boolean";
  if (arg.type === "null" || arg.type === "undefined") return arg.value === null;
  return boundedString(arg.value, 64);
}

function validateConsole(entries) {
  if (!Array.isArray(entries) || entries.length > ATLAS_JS_MAX_CONSOLE_ENTRIES) return false;
  let chars = 0;
  for (const entry of entries) {
    if (!isRecord(entry) || !hasExactKeys(entry, ["args"]) || !Array.isArray(entry.args) || entry.args.length > 16) return false;
    for (const arg of entry.args) {
      if (!validConsoleArg(arg)) return false;
      if (typeof arg.value === "string") chars += arg.value.length;
    }
  }
  return chars <= 12000 + ATLAS_JS_MAX_CONSOLE_ENTRIES * 8;
}

function validError(error) {
  if (error === null) return true;
  if (!isRecord(error) || !hasExactKeys(error, ERROR_KEYS)) return false;
  if (!boundedString(error.name, 80) || !error.name.length || !boundedString(error.message, ATLAS_JS_MAX_ERROR_CHARS) || !error.message.length) return false;
  for (const key of ["line", "column"]) {
    const value = error[key];
    if (value !== null && (!Number.isInteger(value) || value < 1 || value > 13000)) return false;
  }
  return true;
}

function validEvaluationValidation(validation) {
  if (!isRecord(validation) || !hasExactKeys(validation, VALIDATION_KEYS)) return false;
  if (typeof validation.ok !== "boolean" || !EVALUATION_VALIDATION_CODES.has(validation.code)) return false;
  if (!boundedString(validation.message, 500) || validation.message.length === 0) return false;
  if (validation.ok !== (validation.code === "in-scope")) return false;
  for (const key of ["line", "column"]) {
    const value = validation[key];
    if (value !== null && (!Number.isInteger(value) || value < 1 || value > 13000)) return false;
  }
  if (validation.ok && (validation.line !== null || validation.column !== null)) return false;
  return true;
}

function validObservation(observation) {
  if (!isRecord(observation) || !hasExactKeys(observation, OBSERVATION_KEYS)) return false;
  if (!CONSOLE_TYPES.has(observation.type)) return false;
  if (observation.type === "string") return boundedString(observation.value, 1000);
  if (observation.type === "number") {
    return (typeof observation.value === "number" && Number.isFinite(observation.value)) ||
      (typeof observation.value === "string" && ["NaN", "Infinity", "-Infinity"].includes(observation.value));
  }
  if (observation.type === "boolean") return typeof observation.value === "boolean";
  if (observation.type === "null" || observation.type === "undefined") return observation.value === null;
  return boundedString(observation.value, 64);
}

function validDomReadings(readings) {
  if (!Array.isArray(readings) || readings.length > 8) return false;
  return readings.every((reading) => {
    if (!isRecord(reading) || !hasExactKeys(reading, DOM_READING_KEYS)) return false;
    if (!boundedString(reading.id, 64) || !reading.id.length || typeof reading.exists !== "boolean") return false;
    if (!boundedString(reading.text, 2000)) return false;
    if (!reading.exists && reading.text.length > 0) return false;
    return true;
  });
}

function validateEvaluationResult(data, expectedId) {
  if (!isRecord(data) || !hasExactKeys(data, EVALUATION_RESULT_KEYS)) return { ok: false, reason: "unexpected-result-shape" };
  if (data.v !== ATLAS_JS_VERSION || data.type !== "result" || data.kind !== "evaluation") return { ok: false, reason: "unexpected-result-shape" };
  if (data.id !== expectedId) return { ok: false, reason: "stale-or-mismatched-command" };
  if (!EVALUATION_STATUSES.has(data.status)) return { ok: false, reason: "invalid-status" };
  if (!validEvaluationValidation(data.validation)) return { ok: false, reason: "invalid-validation" };
  if (!validObservation(data.observation)) return { ok: false, reason: "invalid-observation" };
  if (!validDomReadings(data.domReadings)) return { ok: false, reason: "invalid-dom-readings" };
  if (!validateConsole(data.console)) return { ok: false, reason: "invalid-console" };
  if (data.snapshotHtml !== null && !boundedString(data.snapshotHtml, ATLAS_JS_MAX_SNAPSHOT_CHARS)) return { ok: false, reason: "invalid-snapshot" };
  if (data.elements !== null && (!Array.isArray(data.elements) || data.elements.length !== 0)) return { ok: false, reason: "invalid-elements" };
  if ((data.snapshotHtml === null) !== (data.elements === null)) return { ok: false, reason: "inconsistent-snapshot" };
  if (!validError(data.error)) return { ok: false, reason: "invalid-error" };
  if (data.status === "ok") {
    if (data.error !== null || data.validation.ok !== true) return { ok: false, reason: "ambiguous-status-error" };
  } else if (data.status === "out_of_scope") {
    if (data.error !== null || data.validation.ok === true || data.validation.code === "not-run") return { ok: false, reason: "ambiguous-status-error" };
    if (data.snapshotHtml !== null || data.elements !== null || data.domReadings.length !== 0) return { ok: false, reason: "inconsistent-out-of-scope" };
  } else {
    if (data.error === null) return { ok: false, reason: "ambiguous-status-error" };
    if (!(data.validation.ok === true || data.validation.code === "not-run")) return { ok: false, reason: "invalid-validation" };
  }
  if (!isRecord(data.timings) || !hasExactKeys(data.timings, TIMING_KEYS) || !finiteNonNegative(data.timings.executeMs) || !finiteNonNegative(data.timings.totalMs) || data.timings.totalMs > 600000 || data.timings.executeMs > 600000) return { ok: false, reason: "invalid-timings" };
  return {
    ok: true,
    value: {
      id: data.id,
      kind: "evaluation",
      status: data.status,
      validation: { ok: data.validation.ok, code: data.validation.code, message: data.validation.message, line: data.validation.line, column: data.validation.column },
      observation: { type: data.observation.type, value: data.observation.value },
      domReadings: data.domReadings.map((reading) => ({ id: reading.id, exists: reading.exists, text: reading.text })),
      console: data.console.map((entry) => ({ args: entry.args.map((arg) => ({ type: arg.type, value: arg.value })) })),
      snapshotHtml: data.snapshotHtml,
      elements: data.elements,
      error: data.error ? { name: data.error.name, message: data.error.message, line: data.error.line, column: data.error.column } : null,
      timings: { executeMs: data.timings.executeMs, totalMs: data.timings.totalMs },
    },
  };
}

function validateResult(data, expectedId, expectedKind) {
  if (!isRecord(data) || !hasExactKeys(data, RESULT_KEYS)) return { ok: false, reason: "unexpected-result-shape" };
  if (data.v !== ATLAS_JS_VERSION || data.type !== "result") return { ok: false, reason: "unexpected-result-shape" };
  if (data.id !== expectedId || data.kind !== expectedKind) return { ok: false, reason: "stale-or-mismatched-command" };
  if (!(data.kind === "run" || data.kind === "event")) return { ok: false, reason: "invalid-kind" };
  if (!RESULT_STATUSES.has(data.status)) return { ok: false, reason: "invalid-status" };
  if (!validateConsole(data.console)) return { ok: false, reason: "invalid-console" };
  if (data.snapshotHtml !== null && !boundedString(data.snapshotHtml, ATLAS_JS_MAX_SNAPSHOT_CHARS)) return { ok: false, reason: "invalid-snapshot" };
  if (data.elements !== null && (!Array.isArray(data.elements) || data.elements.length !== 0)) return { ok: false, reason: "invalid-elements" };
  if ((data.snapshotHtml === null) !== (data.elements === null)) return { ok: false, reason: "inconsistent-snapshot" };
  if (!validError(data.error)) return { ok: false, reason: "invalid-error" };
  if ((data.status === "ok") !== (data.error === null)) return { ok: false, reason: "ambiguous-status-error" };
  if (!isRecord(data.timings) || !hasExactKeys(data.timings, TIMING_KEYS) || !finiteNonNegative(data.timings.executeMs) || !finiteNonNegative(data.timings.totalMs) || data.timings.totalMs > 600000 || data.timings.executeMs > 600000) return { ok: false, reason: "invalid-timings" };
  return {
    ok: true,
    value: {
      id: data.id,
      kind: data.kind,
      status: data.status,
      console: data.console.map((entry) => ({ args: entry.args.map((arg) => ({ type: arg.type, value: arg.value })) })),
      snapshotHtml: data.snapshotHtml,
      elements: data.elements,
      error: data.error ? { name: data.error.name, message: data.error.message, line: data.error.line, column: data.error.column } : null,
      timings: { executeMs: data.timings.executeMs, totalMs: data.timings.totalMs },
    },
  };
}

export function createAtlasJsClient() {
  let origin = null;
  let servedSha = null;
  let frame = null;
  let port = null;
  let connected = false;
  let readyInfo = null;
  let startDeferred = null;
  let helloInterval = null;
  let handshakeTimer = null;
  let current = null;
  let seq = 0;
  let windowListener = null;

  function clearHandshakeTimers() {
    if (helloInterval) {
      clearInterval(helloInterval);
      helloInterval = null;
    }
    if (handshakeTimer) {
      clearTimeout(handshakeTimer);
      handshakeTimer = null;
    }
  }

  function cleanupTransport() {
    clearHandshakeTimers();
    if (windowListener) {
      removeEventListener("message", windowListener);
      windowListener = null;
    }
    if (port) {
      try { port.onmessage = null; } catch {}
      try { port.close?.(); } catch {}
      port = null;
    }
    if (frame) {
      try { frame.remove(); } catch {}
      frame = null;
    }
    connected = false;
    readyInfo = null;
  }

  function failStart(message) {
    const deferred = startDeferred;
    if (!deferred) return;
    startDeferred = null;
    cleanupTransport();
    origin = null;
    servedSha = null;
    deferred.reject(Error(String(message).slice(0, 300)));
  }

  function resolveStart(info) {
    const deferred = startDeferred;
    startDeferred = null;
    if (deferred) deferred.resolve(info);
  }

  function sendHello() {
    if (!frame || connected || !origin) return;
    try {
      frame.contentWindow?.postMessage({ v: ATLAS_JS_VERSION, type: "hello" }, origin);
    } catch {}
  }

  function onWindowMessage(event) {
    if (!frame || event.source !== frame.contentWindow || event.origin !== origin) return;
    const data = event.data;
    if (!isRecord(data)) return;
    if (data.type === "ready") {
      if (port || connected || !startDeferred) return;
      if (!validHandshake(data, "ready")) {
        failStart("The experimental JavaScript Runner sent an invalid ready handshake.");
        return;
      }
      // The handshake timeout deliberately stays armed across the entire
      // cycle: ready is only the first phase. It is cleared when a valid
      // `connected` message arrives, or by fail/reset/destroy cleanup.
      if (helloInterval) {
        clearInterval(helloInterval);
        helloInterval = null;
      }
      try {
        const channel = new MessageChannel();
        const nextPort = channel.port1;
        port = nextPort;
        // Ignore anything delivered through an older/closed port after reset,
        // failure or reconnection: only the currently active port may speak.
        nextPort.onmessage = (portEvent) => {
          if (port === nextPort) onPortMessage(portEvent.data);
        };
        nextPort.start?.();
        frame.contentWindow.postMessage({ v: ATLAS_JS_VERSION, type: "connect" }, origin, [channel.port2]);
      } catch (error) {
        failStart("The experimental JavaScript Runner handshake could not be upgraded: " + (error?.message ?? error));
      }
    }
  }

  function onPortMessage(data) {
    if (!isRecord(data)) return;
    if (data.type === "connected") {
      if (connected) return;
      if (!startDeferred) return; // late message after reset/cancel/destroy
      if (!validHandshake(data, "connected")) {
        failStart("The experimental JavaScript Runner sent an invalid connected handshake.");
        return;
      }
      clearHandshakeTimers();
      connected = true;
      readyInfo = {
        engine: data.engine,
        protocol: data.protocol,
        limits: { ...data.limits },
        workerReadyMs: data.runner.workerReadyMs,
        servedSha,
        origin,
      };
      resolveStart(readyInfo);
      return;
    }
    if (!connected) return;
    if (data.type === "started") {
      if (current && data.id === current.id && data.kind === current.kind) return;
      return;
    }
    if (data.type === "rejected") {
      if (!current || data.id !== current.id) return;
      const request = current;
      current = null;
      clearTimeout(request.watchdog);
      request.resolve({ type: "rejected", reason: typeof data.reason === "string" ? data.reason : "rejected", result: null, message: "Runner rejected the command." });
      return;
    }
    if (data.type === "result") {
      if (!current) return; // late/stale result with no pending command
      const request = current;
      const validation = request.forms
        ? validateFormsResult(data, request.forms)
        : request.kind === "evaluation"
        ? validateEvaluationResult(data, request.id)
        : validateResult(data, request.id, request.kind);
      current = null;
      clearTimeout(request.watchdog);
      if (!validation.ok) {
        // Fail closed: invalid or mismatched result is never displayed as a success.
        teardownTransport();
        request.resolve({ type: "protocol_error", reason: validation.reason, result: null, message: `The experimental JavaScript Runner returned an invalid result (${validation.reason}). The session was reset.` });
        return;
      }
      if (validation.value.id !== request.id || validation.value.kind !== request.kind) return;
      request.resolve({ type: "result", result: validation.value });
    }
  }

  function teardownTransport(reason = "Execution session reset.") {
    cleanupTransport();
    origin = null;
    servedSha = null;
    if (startDeferred) {
      const deferred = startDeferred;
      startDeferred = null;
      deferred.reject(Error(reason));
    }
    if (current) {
      const request = current;
      current = null;
      clearTimeout(request.watchdog);
      request.resolve({ type: "reset", reason: "reset", result: null, message: "Execution session was reset." });
    }
  }

  async function start() {
    if (connected && readyInfo) return readyInfo;
    if (!startDeferred) {
      let resolve;
      let reject;
      const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
      });
      const deferred = { promise, resolve, reject };
      startDeferred = deferred;
      void (async () => {
        try {
          const config = await loadAtlasJsRunnerConfig();
          if (startDeferred !== deferred) return;
          if (config.status === "disabled") {
            startDeferred = null;
            resolve(null);
            return;
          }
          if (config.status !== "ready") {
            failStart(config.reason ?? "The experimental JavaScript Runner is unavailable.");
            return;
          }
          origin = config.origin;
          servedSha = config.servedSha;
          windowListener = onWindowMessage;
          addEventListener("message", windowListener);
          const nextFrame = document.createElement("iframe");
          frame = nextFrame;
          nextFrame.id = "atlasJsRunnerFrame";
          nextFrame.title = "ATLAS experimental JavaScript runner (distinct local origin)";
          nextFrame.hidden = true;
          nextFrame.setAttribute("sandbox", "allow-scripts allow-same-origin");
          nextFrame.setAttribute("referrerpolicy", "no-referrer");
          nextFrame.addEventListener("load", () => {
            if (!helloInterval) helloInterval = setInterval(sendHello, 250);
            sendHello();
          });
          nextFrame.addEventListener("error", () => failStart("The experimental JavaScript Runner page could not be opened."));
          handshakeTimer = setTimeout(() => failStart("The experimental JavaScript Runner did not complete the handshake within 15 s. Check the local integration server."), ATLAS_JS_HANDSHAKE_TIMEOUT_MS);
          nextFrame.src = origin + "/";
          document.body.append(nextFrame);
        } catch (error) {
          if (startDeferred === deferred) failStart(error?.message ?? String(error));
          else reject(error);
        }
      })();
    }
    return startDeferred.promise;
  }

  function sendCommand(kind, payload, forms = false) {
    if (!connected || !port) return Promise.resolve({ type: "rejected", reason: "not-ready", result: null, message: "The experimental JavaScript Runner is not ready." });
    if (current) return Promise.resolve({ type: "rejected", reason: "busy", result: null, message: "A command is already running in this JavaScript workspace." });
    const id = `${kind === "run" ? "js-run" : kind === "evaluation" ? "js-eval" : "js-event"}-${++seq}-${Math.random().toString(36).slice(2, 8)}`;
    const message = { v: ATLAS_JS_VERSION, ...payload, id };
    if (forms && !validateFormsRequest(message).ok) return Promise.resolve({ type: "rejected", reason: "invalid-request", result: null, message: "This request is outside the forms contract." });
    return new Promise((resolve) => {
      const request = { id, kind, resolve, watchdog: null, forms: forms ? message : null };
      current = request;
      request.watchdog = setTimeout(() => {
        if (current !== request) return;
        current = null;
        teardownTransport("The experimental JavaScript Runner stopped answering; the session was reset.");
        resolve({ type: "watchdog_timeout", reason: "host-watchdog", result: null, message: "The experimental JavaScript Runner stopped answering before the host watchdog. The session was reset; your code is still in the editor." });
      }, ATLAS_JS_WATCHDOG_MS);
      try {
        port.postMessage(message);
      } catch (error) {
        current = null;
        clearTimeout(request.watchdog);
        resolve({ type: "rejected", reason: "post-failed", result: null, message: "The command could not be sent: " + (error?.message ?? error) });
      }
    });
  }

  return {
    origin: () => origin,
    servedSha: () => servedSha,
    info: () => readyInfo,
    connected: () => connected,
    busy: () => Boolean(current),
    async start() {
      return start();
    },
    run({ code, document: documentModel } = {}) {
      if (typeof code !== "string" || code.length > 12000) {
        return Promise.resolve({ type: "rejected", reason: "invalid-code", result: null, message: "The JavaScript source must be a string of at most 12,000 characters." });
      }
      return sendCommand("run", { type: "run", code, ...(documentModel !== undefined ? { document: documentModel } : {}) });
    },
    evaluate({ code, entry = null, args = [], clicks = [], observeIds = [], document: documentModel } = {}) {
      if (typeof code !== "string" || code.length > 12000) {
        return Promise.resolve({ type: "rejected", reason: "invalid-code", result: null, message: "The JavaScript source must be a string of at most 12,000 characters." });
      }
      if (!(entry === null || typeof entry === "string") || !Array.isArray(args) || !Array.isArray(clicks) || !Array.isArray(observeIds)) {
        return Promise.resolve({ type: "rejected", reason: "invalid-evaluation", result: null, message: "Invalid evaluation request." });
      }
      if (documentModel === undefined && (clicks.length > 0 || observeIds.length > 0)) {
        return Promise.resolve({ type: "rejected", reason: "invalid-evaluation", result: null, message: "Clicks/observations require a document model." });
      }
      return sendCommand("evaluation", {
        type: "evaluate",
        code,
        entry,
        args,
        clicks,
        observeIds,
        ...(documentModel !== undefined ? { document: documentModel } : {}),
      });
    },
    event({ runId, id, eventType = "click", targetId } = {}) {
      return sendCommand("event", { type: "event", runId, id, eventType, targetId });
    },
    // Module 4 (atlas-js-forms@1): `type` is run-form, form-event or
    // evaluate-form, and `fields` the rest of that message.
    forms(type, fields) {
      return sendCommand(FORMS_RESULT_KINDS[type], { type, ...fields }, true);
    },
    stop() {
      if (!current || !connected || !port) return false;
      try {
        port.postMessage({ v: ATLAS_JS_VERSION, type: "stop", id: current.id });
        return true;
      } catch {
        return false;
      }
    },
    reset() {
      const had = Boolean(frame || port || current || startDeferred);
      teardownTransport("Execution session reset.");
      return had;
    },
    destroy() {
      teardownTransport("JavaScript client destroyed.");
    },
    _internals: {
      validateResult,
      validateEvaluationResult,
      validHandshake,
    },
  };
}
