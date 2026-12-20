// ATLAS JS ISOLATION POC 01 — shared protocol constants and strict validators.
// Prototype only. This file is served by both local origins (host and runner)
// under /shared/protocol.mjs; it never contains credentials or learner data.

export const PROTOCOL = "atlas-js-isolation-poc@1";
export const PROTOCOL_VERSION = 1;
export const ENGINE = "quickjs-emscripten@0.32.0";

export const LIMITS = Object.freeze({
  maxCodeChars: 12000,
  maxConsoleEntries: 100,
  maxConsoleArgsPerCall: 16,
  maxConsoleArgChars: 500,
  maxConsoleTotalChars: 12000,
  timeoutMs: 1000,
  microtaskBatchSize: 25,
  maxMicrotasks: 250,
  memoryLimitBytes: 8 * 1024 * 1024,
  maxStackBytes: 128 * 1024,
  maxSelectorChars: 120,
  maxTextChars: 2000,
  maxClassTokenChars: 64,
  maxClassesPerElement: 20,
  maxListeners: 20,
  maxDomOperations: 300,
  maxHostCalls: 1000,
  maxErrorChars: 1000,
  maxStackLines: 4,
  maxSnapshotHtmlChars: 12000,
  maxElements: 20,
  // Aggregate text of the fixed fixture (root + up to four mutated leaves, each
  // bounded by maxTextChars = 2000) is bounded by 8000; per-node writes remain 2000.
  maxElementTextChars: 8000,
  maxClassesReported: 20,
  maxMessageKeys: 24,
  watchdogGraceMs: 600,
  maxRunIdHistory: 128,
  maxEventIdHistory: 128,
  maxRejectionsHistory: 50,
  // Optional document model (ATLAS HTML subset) accepted by integration hosts.
  maxDocumentNodes: 300,
  maxDocumentElements: 120,
  maxDocumentDepth: 24,
  maxDocumentTextChars: 12000,
  maxDocumentAttrs: 12,
  maxDocumentAttrChars: 200,
  maxDocumentClassesPerElement: 8,
});

export const DOCUMENT_ELEMENT_TAGS = Object.freeze([
  "header", "nav", "main", "section", "article", "aside", "footer",
  "h1", "h2", "h3", "h4", "h5", "h6", "p", "ul", "ol", "li", "dl", "dt", "dd",
  "a", "strong", "em", "b", "i", "small", "mark", "abbr", "code", "pre", "blockquote",
  "figure", "figcaption", "div", "span", "br", "hr", "button",
]);

export const RESULT_STATUSES = Object.freeze([
  "ok",
  "error",
  "timeout",
  "memory",
  "stack",
  "output_limit",
  "microtask_limit",
  "dom_limit",
  "stopped",
  "runner_error",
]);

export const REJECT_REASONS = Object.freeze([
  "malformed-message",
  "unexpected-message",
  "unknown-message-type",
  "unsupported-version",
  "payload-too-large",
  "invalid-id",
  "invalid-code",
  "invalid-event",
  "invalid-document",
  "busy",
  "stale-run",
  "duplicate-run-id",
  "duplicate-event-id",
  "no-active-run",
  "worker-unavailable",
]);

const RESULT_STATUS_SET = new Set(RESULT_STATUSES);
const REJECT_REASON_SET = new Set(REJECT_REASONS);
const CONSOLE_TYPES = new Set(["string", "number", "boolean", "null", "undefined", "object", "function", "symbol", "bigint"]);
const TAGS = new Set(["main", "h1", "p", "button"]);
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const ELEMENT_ID_RE = /^[A-Za-z_][A-Za-z0-9_-]{0,63}$/;
const CLASS_RE = /^[A-Za-z_][A-Za-z0-9_-]{0,63}$/;

export function isPlainRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function isValidProtocolId(value) {
  return typeof value === "string" && ID_RE.test(value);
}

export function isValidElementId(value) {
  return typeof value === "string" && ELEMENT_ID_RE.test(value);
}

export function isValidClassToken(value) {
  return typeof value === "string" && value.length <= LIMITS.maxClassTokenChars && CLASS_RE.test(value);
}

function fail(reason) {
  return { ok: false, reason };
}

function pass(value) {
  return { ok: true, value };
}

function hasExactKeys(obj, required) {
  const keys = Object.keys(obj);
  if (keys.length !== required.length) return false;
  for (const key of required) {
    if (!Object.prototype.hasOwnProperty.call(obj, key)) return false;
  }
  return true;
}

function hasRequiredAndOptionalKeys(obj, required, optional = []) {
  for (const key of Object.keys(obj)) {
    if (!required.includes(key) && !optional.includes(key)) return false;
  }
  for (const key of required) {
    if (!Object.prototype.hasOwnProperty.call(obj, key)) return false;
  }
  return true;
}

const DOCUMENT_TAG_SET = new Set(DOCUMENT_ELEMENT_TAGS);
const DOCUMENT_VOID_TAGS = new Set(["br", "hr"]);
const DOCUMENT_ATTRS = new Set(["id", "class", "href", "title", "aria-label", "lang", "dir", "role", "aria-labelledby", "aria-describedby", "type"]);
const DOCUMENT_ID_RE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const DOCUMENT_LINK_RE = /^#[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const DOCUMENT_LANG_RE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const DOCUMENT_ROLES = new Set(["banner", "navigation", "main", "contentinfo", "region", "article", "complementary", "list", "listitem", "note", "presentation", "none"]);

function validateDocumentNode(raw, depth, counts) {
  if (!isPlainRecord(raw) || depth > LIMITS.maxDocumentDepth) return null;
  counts.nodes += 1;
  if (counts.nodes > LIMITS.maxDocumentNodes) return null;
  if (raw.type === "text") {
    if (!hasExactKeys(raw, ["type", "text"])) return null;
    if (typeof raw.text !== "string" || raw.text.length > LIMITS.maxDocumentTextChars) return null;
    counts.textChars += raw.text.length;
    if (counts.textChars > LIMITS.maxDocumentTextChars) return null;
    return { type: "text", text: raw.text };
  }
  if (raw.type !== "element") return null;
  if (!hasExactKeys(raw, ["type", "tag", "attrs", "children"])) return null;
  if (typeof raw.tag !== "string" || !DOCUMENT_TAG_SET.has(raw.tag)) return null;
  counts.elements += 1;
  if (counts.elements > LIMITS.maxDocumentElements) return null;
  if (!isPlainRecord(raw.attrs)) return null;
  const entries = Object.entries(raw.attrs);
  if (entries.length > LIMITS.maxDocumentAttrs) return null;
  const attrs = {};
  for (const [name, value] of entries) {
    if (!DOCUMENT_ATTRS.has(name) || typeof value !== "string" || value.length > LIMITS.maxDocumentAttrChars) return null;
    if (name === "id") {
      if (!DOCUMENT_ID_RE.test(value)) return null;
      attrs.id = value;
    } else if (name === "class") {
      const tokens = value.trim().split(/\s+/).filter(Boolean);
      if (!tokens.length || tokens.length > LIMITS.maxDocumentClassesPerElement || !tokens.every(isValidClassToken)) return null;
      attrs.class = tokens.join(" ");
    } else if (name === "href") {
      if (raw.tag !== "a" || !DOCUMENT_LINK_RE.test(value.trim())) return null;
      attrs.href = value.trim();
    } else if (name === "lang") {
      if (!DOCUMENT_LANG_RE.test(value.trim())) return null;
      attrs.lang = value.trim();
    } else if (name === "dir") {
      const dir = value.trim().toLowerCase();
      if (!["ltr", "rtl", "auto"].includes(dir)) return null;
      attrs.dir = dir;
    } else if (name === "role") {
      const role = value.trim().toLowerCase();
      if (!DOCUMENT_ROLES.has(role)) return null;
      attrs.role = role;
    } else if (name === "aria-labelledby" || name === "aria-describedby") {
      const ids = value.trim().split(/\s+/).filter(Boolean);
      if (!ids.length || !ids.every((id) => DOCUMENT_ID_RE.test(id))) return null;
      attrs[name] = ids.join(" ");
    } else if (name === "type") {
      if (raw.tag !== "button" || value.trim().toLowerCase() !== "button") return null;
      attrs.type = "button";
    } else {
      // title / aria-label
      const clean = value.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
      if (!clean) return null;
      attrs[name] = clean;
    }
  }
  if (!Array.isArray(raw.children) || raw.children.length > LIMITS.maxDocumentNodes) return null;
  if (DOCUMENT_VOID_TAGS.has(raw.tag) && raw.children.length) return null;
  const children = [];
  for (const child of raw.children) {
    const normalized = validateDocumentNode(child, depth + 1, counts);
    if (!normalized) return null;
    children.push(normalized);
  }
  return { type: "element", tag: raw.tag, attrs, children };
}

export function validateDocumentModel(document) {
  if (!isPlainRecord(document) || !hasExactKeys(document, ["nodes"])) return null;
  if (!Array.isArray(document.nodes) || document.nodes.length > LIMITS.maxDocumentNodes) return null;
  const counts = { nodes: 0, elements: 0, textChars: 0 };
  const nodes = [];
  for (const raw of document.nodes) {
    const normalized = validateDocumentNode(raw, 1, counts);
    if (!normalized) return null;
    nodes.push(normalized);
  }
  return { nodes };
}

function isBoundedString(value, max) {
  return typeof value === "string" && value.length <= max;
}

function isFiniteNonNegative(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function limitsEqual(limits) {
  if (!isPlainRecord(limits)) return false;
  const expectedKeys = Object.keys(LIMITS);
  if (!hasExactKeys(limits, expectedKeys)) return false;
  for (const key of expectedKeys) {
    if (limits[key] !== LIMITS[key]) return false;
  }
  return true;
}

function validRunnerInfo(info) {
  return isPlainRecord(info) && hasExactKeys(info, ["workerReadyMs"]) && isFiniteNonNegative(info.workerReadyMs) && info.workerReadyMs <= 600000;
}

export function validateHostHandshake(data) {
  if (!isPlainRecord(data)) return fail("malformed-message");
  if (Object.keys(data).length > LIMITS.maxMessageKeys) return fail("payload-too-large");
  if (data.v !== PROTOCOL_VERSION) return fail("unsupported-version");
  if (data.type !== "hello" && data.type !== "connect") return fail("unexpected-message");
  if (!hasExactKeys(data, ["v", "type"])) return fail("unexpected-message");
  return pass({ v: PROTOCOL_VERSION, type: data.type });
}

export function validateRunnerHandshake(data, expectedType) {
  if (!isPlainRecord(data)) return fail("malformed-message");
  if (Object.keys(data).length > LIMITS.maxMessageKeys) return fail("payload-too-large");
  if (data.v !== PROTOCOL_VERSION) return fail("unsupported-version");
  if (data.type !== expectedType) return fail("unexpected-message");
  if (expectedType === "ready" || expectedType === "connected") {
    if (!hasExactKeys(data, ["v", "type", "protocol", "engine", "limits", "runner"])) return fail("unexpected-message");
    if (data.protocol !== PROTOCOL || data.engine !== ENGINE) return fail("unexpected-message");
    if (!limitsEqual(data.limits) || !validRunnerInfo(data.runner)) return fail("malformed-message");
    return pass({
      v: PROTOCOL_VERSION,
      type: expectedType,
      protocol: PROTOCOL,
      engine: ENGINE,
      limits: { ...LIMITS },
      runner: { workerReadyMs: data.runner.workerReadyMs },
    });
  }
  return fail("unexpected-message");
}

export function validateHostPortMessage(data) {
  if (!isPlainRecord(data)) return fail("malformed-message");
  if (Object.keys(data).length > LIMITS.maxMessageKeys) return fail("payload-too-large");
  if (data.v !== PROTOCOL_VERSION) return fail("unsupported-version");
  if (typeof data.type !== "string") return fail("malformed-message");
  if (data.type === "run") {
    if (!hasRequiredAndOptionalKeys(data, ["v", "type", "id", "code"], ["document"])) return fail("unexpected-message");
    if (!isValidProtocolId(data.id)) return fail("invalid-id");
    if (typeof data.code !== "string") return fail("invalid-code");
    if (data.code.length > LIMITS.maxCodeChars) return fail("payload-too-large");
    let document;
    if (Object.prototype.hasOwnProperty.call(data, "document")) {
      document = validateDocumentModel(data.document);
      if (!document) return fail("invalid-document");
    }
    return pass({ v: PROTOCOL_VERSION, type: "run", id: data.id, code: data.code, ...(document !== undefined ? { document } : {}) });
  }
  if (data.type === "event") {
    if (!hasExactKeys(data, ["v", "type", "runId", "id", "eventType", "targetId"])) return fail("unexpected-message");
    if (!isValidProtocolId(data.runId) || !isValidProtocolId(data.id)) return fail("invalid-id");
    if (data.eventType !== "click") return fail("invalid-event");
    if (!isValidElementId(data.targetId)) return fail("invalid-event");
    return pass({
      v: PROTOCOL_VERSION,
      type: "event",
      runId: data.runId,
      id: data.id,
      eventType: "click",
      targetId: data.targetId,
    });
  }
  if (data.type === "stop") {
    if (!hasExactKeys(data, ["v", "type", "id"])) return fail("unexpected-message");
    if (!isValidProtocolId(data.id)) return fail("invalid-id");
    return pass({ v: PROTOCOL_VERSION, type: "stop", id: data.id });
  }
  return fail("unknown-message-type");
}

function validConsoleArg(arg) {
  if (!isPlainRecord(arg)) return false;
  if (!hasExactKeys(arg, ["type", "value"])) return false;
  if (!CONSOLE_TYPES.has(arg.type)) return false;
  if (arg.type === "string") return isBoundedString(arg.value, LIMITS.maxConsoleArgChars);
  if (arg.type === "number") {
    return (typeof arg.value === "number" && Number.isFinite(arg.value)) ||
      (typeof arg.value === "string" && ["NaN", "Infinity", "-Infinity"].includes(arg.value));
  }
  if (arg.type === "boolean") return typeof arg.value === "boolean";
  if (arg.type === "null" || arg.type === "undefined") return arg.value === null;
  return isBoundedString(arg.value, 64);
}

function validateConsole(entries) {
  if (!Array.isArray(entries) || entries.length > LIMITS.maxConsoleEntries) return false;
  let chars = 0;
  for (const entry of entries) {
    if (!isPlainRecord(entry) || !hasExactKeys(entry, ["args"])) return false;
    if (!Array.isArray(entry.args) || entry.args.length > LIMITS.maxConsoleArgsPerCall) return false;
    for (const arg of entry.args) {
      if (!validConsoleArg(arg)) return false;
      if (typeof arg.value === "string") chars += arg.value.length;
    }
  }
  return chars <= LIMITS.maxConsoleTotalChars + LIMITS.maxConsoleEntries * 8;
}

function validElement(el) {
  if (!isPlainRecord(el) || !hasExactKeys(el, ["id", "tag", "classes", "text"])) return false;
  if (!isValidElementId(el.id) || !TAGS.has(el.tag)) return false;
  if (!Array.isArray(el.classes) || el.classes.length > LIMITS.maxClassesPerElement) return false;
  if (!el.classes.every(isValidClassToken)) return false;
  return isBoundedString(el.text, LIMITS.maxElementTextChars);
}

function validElements(elements) {
  if (!Array.isArray(elements) || elements.length > LIMITS.maxElements) return false;
  return elements.every(validElement);
}

function validError(error) {
  if (error === null) return true;
  if (!isPlainRecord(error) || !hasExactKeys(error, ["name", "message", "line", "column"])) return false;
  if (!isBoundedString(error.name, 80) || error.name.length === 0) return false;
  if (!isBoundedString(error.message, LIMITS.maxErrorChars) || error.message.length === 0) return false;
  for (const key of ["line", "column"]) {
    const v = error[key];
    if (v !== null && (!Number.isInteger(v) || v < 1 || v > LIMITS.maxCodeChars + 1000)) return false;
  }
  return true;
}

function validTimings(timings) {
  if (!isPlainRecord(timings) || !hasExactKeys(timings, ["executeMs", "totalMs"])) return false;
  return isFiniteNonNegative(timings.executeMs) && isFiniteNonNegative(timings.totalMs) && timings.totalMs <= 600000 && timings.executeMs <= 600000;
}

export function validateRunnerPortMessage(data) {
  if (!isPlainRecord(data)) return fail("malformed-message");
  if (Object.keys(data).length > LIMITS.maxMessageKeys) return fail("payload-too-large");
  if (data.v !== PROTOCOL_VERSION) return fail("unsupported-version");
  if (typeof data.type !== "string") return fail("malformed-message");
  if (data.type === "connected") return validateRunnerHandshake(data, "connected");
  if (data.type === "started") {
    if (!hasExactKeys(data, ["v", "type", "id", "kind"])) return fail("unexpected-message");
    if (!isValidProtocolId(data.id)) return fail("invalid-id");
    if (data.kind !== "run" && data.kind !== "event") return fail("unexpected-message");
    return pass({ v: PROTOCOL_VERSION, type: "started", id: data.id, kind: data.kind });
  }
  if (data.type === "rejected") {
    if (!hasExactKeys(data, ["v", "type", "id", "reason"])) return fail("unexpected-message");
    if (data.id !== null && !isValidProtocolId(data.id)) return fail("invalid-id");
    if (!REJECT_REASON_SET.has(data.reason)) return fail("malformed-message");
    return pass({ v: PROTOCOL_VERSION, type: "rejected", id: data.id, reason: data.reason });
  }
  if (data.type === "result") {
    if (!hasExactKeys(data, ["v", "type", "id", "kind", "status", "console", "snapshotHtml", "elements", "error", "timings"])) {
      return fail("unexpected-message");
    }
    if (!isValidProtocolId(data.id)) return fail("invalid-id");
    if (data.kind !== "run" && data.kind !== "event") return fail("unexpected-message");
    if (!RESULT_STATUS_SET.has(data.status)) return fail("unexpected-message");
    if (!validateConsole(data.console)) return fail("malformed-message");
    if (data.snapshotHtml !== null && !isBoundedString(data.snapshotHtml, LIMITS.maxSnapshotHtmlChars)) return fail("payload-too-large");
    if (data.elements !== null && !validElements(data.elements)) return fail("malformed-message");
    if ((data.snapshotHtml === null) !== (data.elements === null)) return fail("malformed-message");
    if (!validError(data.error)) return fail("malformed-message");
    if (data.status === "ok" && data.error !== null) return fail("malformed-message");
    if (data.status !== "ok" && data.error === null) return fail("malformed-message");
    if (!validTimings(data.timings)) return fail("malformed-message");
    return pass({
      v: PROTOCOL_VERSION,
      type: "result",
      id: data.id,
      kind: data.kind,
      status: data.status,
      console: data.console,
      snapshotHtml: data.snapshotHtml,
      elements: data.elements,
      error: data.error,
      timings: { executeMs: data.timings.executeMs, totalMs: data.timings.totalMs },
    });
  }
  return fail("unknown-message-type");
}

export function validateWorkerControlMessage(data) {
  // Runner page -> Worker (same origin) internal control envelope.
  if (!isPlainRecord(data)) return fail("malformed-message");
  if (Object.keys(data).length > LIMITS.maxMessageKeys) return fail("payload-too-large");
  if (data.v !== PROTOCOL_VERSION) return fail("unsupported-version");
  if (typeof data.type !== "string") return fail("malformed-message");
  if (data.type === "execute-run") {
    if (!hasRequiredAndOptionalKeys(data, ["v", "type", "id", "code"], ["document"])) return fail("unexpected-message");
    if (!isValidProtocolId(data.id)) return fail("invalid-id");
    if (typeof data.code !== "string" || data.code.length > LIMITS.maxCodeChars) return fail("invalid-code");
    let document;
    if (Object.prototype.hasOwnProperty.call(data, "document")) {
      document = validateDocumentModel(data.document);
      if (!document) return fail("invalid-document");
    }
    return pass({ v: PROTOCOL_VERSION, type: "execute-run", id: data.id, code: data.code, ...(document !== undefined ? { document } : {}) });
  }
  if (data.type === "execute-event") {
    if (!hasExactKeys(data, ["v", "type", "runId", "id", "eventType", "targetId"])) return fail("unexpected-message");
    if (!isValidProtocolId(data.runId) || !isValidProtocolId(data.id)) return fail("invalid-id");
    if (data.eventType !== "click" || !isValidElementId(data.targetId)) return fail("invalid-event");
    return pass({ v: PROTOCOL_VERSION, type: "execute-event", runId: data.runId, id: data.id, eventType: "click", targetId: data.targetId });
  }
  return fail("unknown-message-type");
}

export function validateWorkerReadyMessage(data) {
  if (!isPlainRecord(data)) return fail("malformed-message");
  if (!hasExactKeys(data, ["v", "type", "engine"])) return fail("unexpected-message");
  if (data.v !== PROTOCOL_VERSION || data.type !== "worker-ready" || data.engine !== ENGINE) return fail("unexpected-message");
  return pass({ v: PROTOCOL_VERSION, type: "worker-ready", engine: ENGINE });
}
