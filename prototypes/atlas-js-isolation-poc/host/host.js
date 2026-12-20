// ATLAS JS ISOLATION POC 01 — synthetic host (stands in for Academy).
// This origin owns synthetic localStorage/IndexedDB markers and the UI. It never
// executes learner JavaScript. It talks to the Runner only through a validated
// window handshake followed by a dedicated MessagePort (MessageChannel).

import {
  ENGINE,
  LIMITS,
  PROTOCOL,
  PROTOCOL_VERSION,
  validateRunnerHandshake,
  validateRunnerPortMessage,
} from "/shared/protocol.mjs";

const TEST_MODE = new URLSearchParams(location.search).get("test") === "1";
const SYNTHETIC_MARKER = Object.freeze({
  academy: "SYNTHETIC_ACADEMY_MARKER_DO_NOT_USE_REAL_DATA",
  python: "SYNTHETIC_PYTHON_MARKER_DO_NOT_USE_REAL_DATA",
});
const DEFAULT_CODE = `const button = document.querySelector('#add-button');
const status = document.querySelector('#status');
const summary = document.querySelector('#summary');
let count = 0;

button.addEventListener('click', function () {
  count += 1;
  status.textContent = 'Cart: ' + count + (count === 1 ? ' item' : ' items');
  status.classList.add('highlight');
  summary.classList.remove('muted');
  summary.classList.toggle('discount', count >= 2);
  summary.textContent = count >= 2 ? 'Quantity discount available.' : 'First item added.';
  console.log('added', count, count >= 2);
});

console.log('ready', button.textContent);`;

const ui = {
  codeInput: document.getElementById("codeInput"),
  runButton: document.getElementById("runButton"),
  triggerClickButton: document.getElementById("triggerClickButton"),
  stopButton: document.getElementById("stopButton"),
  connectionStatus: document.getElementById("connectionStatus"),
  engineInfo: document.getElementById("engineInfo"),
  handshakeInfo: document.getElementById("handshakeInfo"),
  limitsList: document.getElementById("limitsList"),
  statusLine: document.getElementById("statusLine"),
  errorLine: document.getElementById("errorLine"),
  timingsLine: document.getElementById("timingsLine"),
  consoleOutput: document.getElementById("consoleOutput"),
  previewFrame: document.getElementById("previewFrame"),
  previewStatus: document.getElementById("previewStatus"),
  servedSha: document.getElementById("servedSha"),
  runnerFrame: document.getElementById("runnerFrame"),
};

const state = {
  connected: false,
  portConnecting: false,
  busy: false,
  stopping: false,
  pending: null,
  sessionRunId: null,
  commandCounter: 0,
  lastResult: null,
  lastStatus: null,
  lastPreviewHtml: null,
  connectedInfo: null,
  runnerOrigin: null,
  servedSha: null,
  handshakeMs: null,
  connectionError: null,
  rejections: [],
  totalRejections: 0,
  totalResults: 0,
  protocolEvents: [],
  ignored: 0,
  messagesReceived: 0,
  snapshotRejected: 0,
  runnerReloadCount: 0,
  metrics: { commands: [] },
};

let controlPort = null;
let helloInterval = null;
let handshakeTimer = null;
let handshakeStart = 0;
let runnerLoadedOnce = false;
let markersReady = Promise.resolve();
let resolveReady;
let rejectReady;
const readyPromise = new Promise((resolve, reject) => {
  resolveReady = resolve;
  rejectReady = reject;
});
readyPromise.catch(() => {});

function roundMs(value) {
  return Math.max(0, Math.round(Number(value) * 1000) / 1000);
}

function errorText(error) {
  if (!error) return "";
  let text = `${error.name}: ${error.message}`;
  if (Number.isInteger(error.line)) {
    text += ` (line ${error.line}${Number.isInteger(error.column) ? `, column ${error.column}` : ""})`;
  }
  return text;
}

function formatConsoleArg(arg) {
  if (arg.type === "string") return `string ${JSON.stringify(arg.value)}`;
  if (arg.type === "number") return `number ${String(arg.value)}`;
  if (arg.type === "boolean") return `boolean ${String(arg.value)}`;
  if (arg.type === "null") return "null";
  if (arg.type === "undefined") return "undefined";
  return `${arg.type} ${String(arg.value)}`;
}

function statusLabel(status) {
  const labels = {
    ok: "Completed",
    error: "Execution error",
    timeout: "Timed out / stopped by limit",
    memory: "Memory limit reached",
    stack: "Stack limit reached",
    output_limit: "Output limit reached",
    microtask_limit: "Microtask limit reached",
    dom_limit: "Virtual DOM limit reached",
    stopped: "Stopped",
    runner_error: "Runner error",
  };
  return labels[status] ?? status;
}

function setupSyntheticMarkers() {
  try {
    localStorage.setItem("poc.academy.marker", SYNTHETIC_MARKER.academy);
    localStorage.setItem("poc.python.marker", SYNTHETIC_MARKER.python);
    sessionStorage.setItem("poc.session.marker", "SYNTHETIC_SESSION_MARKER_DO_NOT_USE_REAL_DATA");
  } catch {}
  markersReady = new Promise((resolve) => {
    let request;
    try {
      request = indexedDB.open("poc-academy-python-saves", 1);
    } catch {
      resolve();
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("saves")) db.createObjectStore("saves");
    };
    request.onerror = () => resolve();
    request.onsuccess = () => {
      const db = request.result;
      try {
        const tx = db.transaction("saves", "readwrite");
        tx.objectStore("saves").put(SYNTHETIC_MARKER, "poc-marker");
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      } catch {
        db.close();
        resolve();
      }
    };
  });
  return markersReady;
}

async function readSyntheticMarkers() {
  await markersReady;
  const markers = { local: {}, session: {}, indexedDB: null };
  try {
    markers.local.academy = localStorage.getItem("poc.academy.marker");
    markers.local.python = localStorage.getItem("poc.python.marker");
    markers.local.allKeys = Object.keys(localStorage).sort();
  } catch (error) {
    markers.local.error = String(error?.name ?? "localStorageError");
  }
  try {
    markers.session.value = sessionStorage.getItem("poc.session.marker");
  } catch (error) {
    markers.session.error = String(error?.name ?? "sessionStorageError");
  }
  markers.indexedDB = await new Promise((resolve) => {
    try {
      const request = indexedDB.open("poc-academy-python-saves", 1);
      request.onerror = () => resolve({ error: "openError" });
      request.onsuccess = () => {
        const db = request.result;
        try {
          const tx = db.transaction("saves", "readonly");
          const get = tx.objectStore("saves").get("poc-marker");
          get.onsuccess = () => {
            db.close();
            resolve(get.result ?? null);
          };
          get.onerror = () => {
            db.close();
            resolve({ error: "getError" });
          };
        } catch {
          db.close();
          resolve({ error: "transactionError" });
        }
      };
    } catch {
      resolve({ error: "unavailable" });
    }
  });
  return markers;
}

function buildPreviewDocument(snapshotHtml) {
  const previewCsp = "default-src 'none'; style-src 'unsafe-inline'; script-src 'none'; img-src 'none'; font-src 'none'; media-src 'none'; object-src 'none'; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";
  const previewStyle = `
    body { margin: 0; padding: 16px; font: 15px/1.45 system-ui, sans-serif; color: #20282b; background: #fff; }
    main { max-width: 32rem; margin: 0 auto; }
    h1 { font-size: 1.25rem; }
    button { padding: 0.45rem 0.8rem; border: 1px solid #246b59; border-radius: 6px; background: #246b59; color: #fff; }
    .highlight { color: #175243; font-weight: 700; }
    .muted { color: #626d72; }
    .discount { background: #fff3cd; padding: 0.25rem 0.5rem; border-radius: 4px; }
  `;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="${previewCsp}">
    <style>${previewStyle}</style>
  </head>
  <body>${snapshotHtml}</body>
</html>`;
}

function isSafeSnapshotHtml(html) {
  if (typeof html !== "string" || html.length > LIMITS.maxSnapshotHtmlChars) return false;
  const allowedTag = /<\/?(?:main|h1|p|button)(?:\s+(?:id|class|type)="[A-Za-z0-9_ -]*")*>/g;
  const stripped = html.replace(allowedTag, "");
  if (/[<>]/.test(stripped)) return false;
  // Any other tag, attribute, event handler or raw markup would leave a literal
  // angle bracket after removing the exact allowed tag/attribute shapes above.
  // Escaped text may contain inert strings such as "onerror=" or "<script>" and is safe.
  return html.includes('<main id="app"') && html.includes("</main>");
}

function pushBounded(list, entry, max = 50) {
  list.push(entry);
  if (list.length > max) list.shift();
}

function renderConsole(entries) {
  ui.consoleOutput.replaceChildren();
  for (const entry of entries) {
    const li = document.createElement("li");
    li.textContent = `console.log(${entry.args.map(formatConsoleArg).join(", ")})`;
    ui.consoleOutput.appendChild(li);
  }
}

function renderResult(result) {
  renderConsole(result.console);
  ui.errorLine.textContent = errorText(result.error);
  ui.timingsLine.textContent = `Last execution: execute ${result.timings.executeMs} ms · worker total ${result.timings.totalMs} ms`;
  if (result.snapshotHtml !== null) {
    if (!isSafeSnapshotHtml(result.snapshotHtml)) {
      state.snapshotRejected += 1;
      state.sessionRunId = null;
      ui.errorLine.textContent = "Runner snapshot was rejected by the host HTML allowlist and was not rendered.";
      return;
    }
    state.lastPreviewHtml = result.snapshotHtml;
    ui.previewFrame.srcdoc = buildPreviewDocument(result.snapshotHtml);
    ui.previewStatus.textContent = "Snapshot rendered from the virtual DOM in sandbox=\"\" with CSP script-src 'none'.";
  } else {
    ui.previewStatus.textContent = "No new snapshot was returned; the previous safe preview (if any) is kept.";
  }
}

function clearPendingTimer(pending) {
  if (pending?.timer) {
    clearTimeout(pending.timer);
    pending.timer = null;
  }
}

function finishPendingRejected(reason) {
  const pending = state.pending;
  if (!pending) return;
  clearPendingTimer(pending);
  state.busy = false;
  state.stopping = false;
  state.pending = null;
  if (pending.kind === "event" && reason !== "duplicate-event-id") state.sessionRunId = null;
  state.lastStatus = "rejected";
  ui.statusLine.textContent = `Runner rejected the command (${reason}).`;
  ui.errorLine.textContent = `Protocol rejection: ${reason}`;
  updateUI();
}

function finishPendingResult(rawResult) {
  const pending = state.pending;
  const validation = validateRunnerPortMessage(rawResult);
  if (!pending || !validation.ok || validation.value.id !== pending.id || validation.value.kind !== pending.kind) {
    state.ignored += 1;
    pushBounded(state.protocolEvents, { kind: "ignored-result", reason: validation.ok ? "stale" : validation.reason });
    return;
  }
  const result = validation.value;
  const roundtripMs = roundMs(performance.now() - pending.sentAt);
  clearPendingTimer(pending);
  state.busy = false;
  state.stopping = false;
  state.pending = null;
  state.totalResults += 1;
  state.lastResult = result;
  state.lastStatus = result.status;
  state.metrics.commands.push({
    id: result.id,
    kind: result.kind,
    status: result.status,
    roundtripMs,
    executeMs: result.timings.executeMs,
    totalMs: result.timings.totalMs,
  });
  if (state.metrics.commands.length > 100) state.metrics.commands.shift();
  if (result.kind === "run") {
    state.sessionRunId = result.status === "ok" ? result.id : null;
  } else if (result.kind === "event" && result.status !== "ok") {
    state.sessionRunId = null;
  }
  renderResult(result);
  ui.statusLine.textContent = `${statusLabel(result.status)} (${result.status}) · ${roundtripMs} ms roundtrip`;
  updateUI();
}

function finishPendingTimeout(pending) {
  clearPendingTimer(pending);
  state.busy = false;
  state.stopping = false;
  state.pending = null;
  state.sessionRunId = null;
  state.lastStatus = "runner_timeout";
  ui.statusLine.textContent = "Runner did not answer before the host watchdog.";
  ui.errorLine.textContent = `Host watchdog: no Runner response for command ${pending.id}.`;
  updateUI();
}

function handlePortMessage(data) {
  state.messagesReceived += 1;
  const validation = validateRunnerPortMessage(data);
  if (!validation.ok) {
    state.ignored += 1;
    pushBounded(state.protocolEvents, { kind: "ignored-invalid", reason: validation.reason });
    return;
  }
  const msg = validation.value;
  if (msg.type === "connected") {
    if (state.connected || !state.portConnecting) {
      state.ignored += 1;
      return;
    }
    state.connected = true;
    state.portConnecting = false;
    state.connectedInfo = msg;
    state.handshakeMs = roundMs(performance.now() - handshakeStart);
    clearInterval(helloInterval);
    clearTimeout(handshakeTimer);
    populateLimits(msg.limits);
    ui.engineInfo.textContent = `${msg.engine} · protocol ${msg.protocol}`;
    ui.handshakeInfo.textContent = `${state.handshakeMs} ms (iframe → connected); worker ready ${msg.runner.workerReadyMs} ms`;
    ui.connectionStatus.textContent = "Connected to isolated Runner";
    ui.statusLine.textContent = "Ready. Click Run to execute the script in a fresh QuickJS context.";
    clearHelloTimer();
    resolveReady(msg);
    updateUI();
    return;
  }
  if (!state.connected) {
    state.ignored += 1;
    return;
  }
  if (msg.type === "started") {
    if (state.pending && state.pending.id === msg.id && state.pending.kind === msg.kind) {
      return;
    }
    state.ignored += 1;
    pushBounded(state.protocolEvents, { kind: "ignored-started", id: msg.id });
    return;
  }
  if (msg.type === "rejected") {
    state.totalRejections += 1;
    pushBounded(state.rejections, { id: msg.id, reason: msg.reason }, LIMITS.maxRejectionsHistory);
    if (state.pending && msg.id === state.pending.id) finishPendingRejected(msg.reason);
    return;
  }
  if (msg.type === "result") {
    finishPendingResult(msg);
  }
}

function handleWindowMessage(event) {
  if (!state.runnerOrigin || !ui.runnerFrame) return;
  if (event.source !== ui.runnerFrame.contentWindow) {
    state.ignored += 1;
    pushBounded(state.protocolEvents, { kind: "ignored-window-source" });
    return;
  }
  if (event.origin !== state.runnerOrigin) {
    state.ignored += 1;
    pushBounded(state.protocolEvents, { kind: "ignored-window-origin" });
    return;
  }
  if (state.connected || state.portConnecting) {
    state.ignored += 1;
    pushBounded(state.protocolEvents, { kind: "ignored-window-after-upgrade" });
    return;
  }
  const validation = validateRunnerHandshake(event.data, "ready");
  if (!validation.ok) {
    state.ignored += 1;
    pushBounded(state.protocolEvents, { kind: "ignored-ready", reason: validation.reason });
    return;
  }
  state.portConnecting = true;
  state.runnerReadyInfo = validation.value;
  const channel = new MessageChannel();
  controlPort = channel.port1;
  controlPort.onmessage = (portEvent) => handlePortMessage(portEvent.data);
  controlPort.start?.();
  ui.runnerFrame.contentWindow.postMessage({ v: PROTOCOL_VERSION, type: "connect" }, state.runnerOrigin, [channel.port2]);
}

function clearHelloTimer() {
  if (helloInterval) {
    clearInterval(helloInterval);
    helloInterval = null;
  }
}

function clearHandshakeTimer() {
  if (handshakeTimer) {
    clearTimeout(handshakeTimer);
    handshakeTimer = null;
  }
}

function sendHello() {
  if (state.connected || state.portConnecting || !ui.runnerFrame?.contentWindow || !state.runnerOrigin) return;
  try {
    ui.runnerFrame.contentWindow.postMessage({ v: PROTOCOL_VERSION, type: "hello" }, state.runnerOrigin);
  } catch {}
}

function armHandshakeTimers() {
  clearHelloTimer();
  clearHandshakeTimer();
  handshakeStart = performance.now();
  handshakeTimer = setTimeout(() => {
    if (!state.connected) failConnection("The isolated Runner did not answer the handshake within 15 s.");
  }, 15000);
  helloInterval = setInterval(sendHello, 250);
  sendHello();
}

function resetConnectionForReload() {
  const pending = state.pending;
  if (pending) {
    clearPendingTimer(pending);
    state.pending = null;
    state.busy = false;
    state.stopping = false;
    state.sessionRunId = null;
    state.lastStatus = "runner_error";
    ui.statusLine.textContent = "Runner reloaded before answering.";
    ui.errorLine.textContent = "The isolated Runner frame was reloaded or disconnected. Reconnecting…";
  }
  clearHelloTimer();
  clearHandshakeTimer();
  const oldPort = controlPort;
  controlPort = null;
  if (oldPort) {
    try { oldPort.onmessage = null; } catch {}
    try { oldPort.close?.(); } catch {}
  }
  state.connected = false;
  state.portConnecting = false;
  state.connectedInfo = null;
  state.sessionRunId = null;
  state.busy = false;
  state.stopping = false;
  state.runnerReloadCount += 1;
  state.handshakeMs = null;
  state.connectionError = null;
  ui.connectionStatus.textContent = "Reconnecting to isolated Runner…";
  updateUI();
  armHandshakeTimers();
}

function populateLimits(limits) {
  ui.limitsList.replaceChildren();
  for (const [key, value] of Object.entries(limits)) {
    const li = document.createElement("li");
    li.textContent = `${key}: ${value}`;
    ui.limitsList.appendChild(li);
  }
}

function updateUI() {
  ui.runButton.disabled = !state.connected || state.busy;
  ui.stopButton.disabled = !state.connected || !state.busy || state.stopping;
  ui.triggerClickButton.disabled = !state.connected || state.busy || !state.sessionRunId;
}

function sendCommand(message) {
  if (!state.connected || !controlPort || state.busy) return false;
  state.busy = true;
  state.stopping = false;
  state.pending = {
    id: message.id,
    kind: message.type,
    sentAt: performance.now(),
    timer: null,
  };
  const pendingRef = state.pending;
  pendingRef.timer = setTimeout(() => {
    if (state.pending === pendingRef) finishPendingTimeout(pendingRef);
  }, LIMITS.timeoutMs + LIMITS.watchdogGraceMs + 3000);
  controlPort.postMessage(message);
  updateUI();
  return true;
}

function onRunClick() {
  if (!state.connected || state.busy) return;
  const code = ui.codeInput.value;
  if (code.length > LIMITS.maxCodeChars) {
    ui.statusLine.textContent = "Not sent: code exceeds the configured input limit.";
    ui.errorLine.textContent = `Code is too long (${code.length} characters; limit ${LIMITS.maxCodeChars}).`;
    return;
  }
  const id = `run-${++state.commandCounter}`;
  state.sessionRunId = null;
  state.stopping = false;
  state.lastStatus = "running";
  ui.statusLine.textContent = "Running in a fresh isolated context…";
  ui.errorLine.textContent = "";
  ui.timingsLine.textContent = "";
  if (!sendCommand({ v: PROTOCOL_VERSION, type: "run", id, code })) {
    ui.statusLine.textContent = "Runner is not ready.";
  }
}

function onTriggerClickClick() {
  if (!state.connected || state.busy || !state.sessionRunId) return;
  const id = `event-${++state.commandCounter}`;
  state.stopping = false;
  ui.statusLine.textContent = "Triggering a controlled virtual click on #add-button…";
  ui.errorLine.textContent = "";
  if (!sendCommand({ v: PROTOCOL_VERSION, type: "event", runId: state.sessionRunId, id, eventType: "click", targetId: "add-button" })) {
    ui.statusLine.textContent = "Runner is not ready for an event.";
  }
}

function onStopClick() {
  if (!state.connected || !state.pending || state.stopping) return;
  state.stopping = true;
  ui.statusLine.textContent = "Stopping the isolated execution…";
  try {
    controlPort.postMessage({ v: PROTOCOL_VERSION, type: "stop", id: state.pending.id });
  } catch {}
  updateUI();
}

function snapshotState() {
  return {
    connected: state.connected,
    portConnecting: state.portConnecting,
    busy: state.busy,
    stopping: state.stopping,
    pendingId: state.pending?.id ?? null,
    pendingKind: state.pending?.kind ?? null,
    sessionRunId: state.sessionRunId,
    lastStatus: state.lastStatus,
    lastResult: state.lastResult,
    lastPreviewHtml: state.lastPreviewHtml,
    connectedInfo: state.connectedInfo,
    runnerOrigin: state.runnerOrigin,
    hostOrigin: location.origin,
    servedSha: state.servedSha,
    handshakeMs: state.handshakeMs,
    connectionError: state.connectionError,
    rejections: [...state.rejections],
    totalRejections: state.totalRejections,
    totalResults: state.totalResults,
    protocolEvents: [...state.protocolEvents],
    ignored: state.ignored,
    messagesReceived: state.messagesReceived,
    snapshotRejected: state.snapshotRejected,
    runnerReloadCount: state.runnerReloadCount,
    metrics: {
      commands: state.metrics.commands.map((entry) => ({ ...entry })),
    },
  };
}

function installTestHook() {
  if (!TEST_MODE) return;
  Object.defineProperty(window, "__pocTest", {
    value: Object.freeze({
      getState() {
        return JSON.parse(JSON.stringify(snapshotState()));
      },
      waitForReady() {
        return readyPromise.then(() => true);
      },
      sendRawPort(data) {
        if (!controlPort) return false;
        controlPort.postMessage(data);
        return true;
      },
      sendRawCommand(message) {
        if (!controlPort) return false;
        return sendCommand(message);
      },
      injectPortMessage(data) {
        handlePortMessage(data);
        return JSON.parse(JSON.stringify(snapshotState()));
      },
      injectWindowMessage({ data = null, origin = "", source = "other" } = {}) {
        handleWindowMessage({
          data,
          origin,
          source: source === "frame" ? ui.runnerFrame.contentWindow : null,
        });
        return JSON.parse(JSON.stringify(snapshotState()));
      },
      getMarkers() {
        return readSyntheticMarkers();
      },
      getRunnerOrigin() {
        return state.runnerOrigin;
      },
      getHostOrigin() {
        return location.origin;
      },
      getLimits() {
        return { ...LIMITS };
      },
    }),
    writable: false,
    configurable: false,
    enumerable: false,
  });
}

function failConnection(message) {
  state.connectionError = String(message).slice(0, 300);
  ui.connectionStatus.textContent = `Connection failed: ${state.connectionError}`;
  ui.statusLine.textContent = "Runner unavailable.";
  ui.errorLine.textContent = state.connectionError;
  clearHelloTimer();
  clearHandshakeTimer();
  state.portConnecting = false;
  rejectReady(new Error(state.connectionError));
  updateUI();
}

async function init() {
  ui.codeInput.value = DEFAULT_CODE;
  ui.codeInput.maxLength = LIMITS.maxCodeChars;
  setupSyntheticMarkers();
  installTestHook();
  ui.runButton.addEventListener("click", onRunClick);
  ui.triggerClickButton.addEventListener("click", onTriggerClickClick);
  ui.stopButton.addEventListener("click", onStopClick);
  window.addEventListener("message", (event) => handleWindowMessage(event));
  updateUI();

  let config;
  try {
    const response = await fetch("/config.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Host config unavailable.");
    config = await response.json();
    if (!config || typeof config.runnerOrigin !== "string") throw new Error("Host config invalid.");
    const parsed = new URL(config.runnerOrigin);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("Runner origin protocol invalid.");
    if (parsed.origin === location.origin) throw new Error("Runner origin must differ from the host origin.");
    state.runnerOrigin = parsed.origin;
    state.servedSha = typeof config.servedSha === "string" ? config.servedSha.slice(0, 64) : "unknown";
    if (ui.servedSha) ui.servedSha.textContent = state.servedSha;
  } catch (error) {
    failConnection(error?.message ?? "Host configuration error.");
    return;
  }

  ui.runnerFrame.addEventListener("load", () => {
    if (!state.runnerOrigin) return;
    if (runnerLoadedOnce) {
      resetConnectionForReload();
      return;
    }
    runnerLoadedOnce = true;
    armHandshakeTimers();
  });
  ui.runnerFrame.src = `${state.runnerOrigin}/${TEST_MODE ? "?test=1" : ""}`;
}

void init();
