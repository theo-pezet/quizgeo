// atlas-js-forms@1 — controlled forms extension of the ATLAS JavaScript Runner.
//
// Opt-in contract: a forms session exists only when the host sends one of the
// three forms messages below. Documents, messages and results of the earlier
// contracts (Modules 2 and 3) are neither read nor changed by this file, and a
// Runner without this contract rejects the messages as unknown (fail closed).
//
// No import on purpose: academy/atlas/forms-protocol.mjs is a byte-identical
// copy, because Academy and the Runner are separate origins that never load
// each other's code. academy/atlas/forms.test.mjs checks both copies are equal.
//
// The document travels as a validated tree, never as HTML, in both directions.

export const FORMS_CONTRACT = "atlas-js-forms@1";
// Version 2 adds lists built from data (Module 5): document.createElement,
// append, replaceChildren and remove, one inert JSON data block in the page,
// the texts of a list's items in readings, and the "press" action. It is chosen
// by the document alone; a version 1 document behaves exactly as before.
export const FORMS_LIST_CONTRACT = "atlas-js-forms@2";
// The access contract is version 2 plus what keyboard and screen reader users need
// (Module 10): the hidden, tabindex and button state attributes, a focus that
// is lost when its element is hidden, and seven named keys. A typed letter is
// never sent as a key. Tab moves the focus but is never given to the learner's
// code, so no page can trap the keyboard. aria-modal is left out on purpose:
// inside the preview it would silence the rest of Academy for a screen reader.
export const FORMS_ACCESS_CONTRACT = "atlas-js-forms-access@1";
const CONTRACTS = [FORMS_CONTRACT, FORMS_LIST_CONTRACT, FORMS_ACCESS_CONTRACT];
export const formsHasLists = (contract) => contract === FORMS_LIST_CONTRACT || contract === FORMS_ACCESS_CONTRACT;
export const formsHasKeys = (contract) => contract === FORMS_ACCESS_CONTRACT;
export const FORMS_KEYS = Object.freeze(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Escape"]);
export const FORMS_MOVES = Object.freeze(["Tab", "Shift+Tab"]);
export const FORMS_BUTTON_STATES = Object.freeze(["aria-expanded", "aria-selected", "aria-pressed"]);
export const FORMS_MESSAGE_VERSION = 1;

export const FORMS_LIMITS = Object.freeze({
  codeChars: 12000,
  nodes: 200,
  elements: 100,
  depth: 16,
  children: 60,
  textChars: 2000,
  totalTextChars: 12000,
  attrChars: 200,
  classes: 8,
  valueChars: 500,
  actions: 12,
  observeIds: 8,
  readingTextChars: 500,
  consoleEntries: 100,
  consoleArgs: 16,
  consoleArgChars: 500,
  consoleChars: 12800,
  errorChars: 1000,
});
// A page of version 2 is redrawn after each action, so it needs more calls and
// listeners. Time, memory, stack and the size of the page stay as in version 1.
// created, listeners and hostCalls are per action; kept bounds a live session.
export const FORMS_LIST_LIMITS = Object.freeze({ created: 1500, listeners: 600, hostCalls: 5000, kept: 1000, items: 60, itemChars: 200, dataChars: 8000 });
export const FORMS_CREATE_TAGS = Object.freeze(["li", "p", "div", "span", "strong", "em", "h2", "h3", "button"]);

export const FORMS_REQUESTS = Object.freeze(["evaluate-form", "run-form", "form-event"]);
export const FORMS_RESULT_KINDS = Object.freeze({ "evaluate-form": "form-evaluation", "run-form": "form-run", "form-event": "form-event" });
export const FORMS_ACTIONS = Object.freeze(["focus", "input", "change", "click", "submit"]);
export const FORMS_TAGS = Object.freeze([
  "main", "section", "div", "header", "h1", "h2", "h3", "p", "span", "strong", "em", "ul", "ol", "li",
  "form", "fieldset", "legend", "label", "input", "select", "option", "button",
]);
export const FORMS_INPUT_TYPES = Object.freeze(["text", "email", "number", "checkbox"]);
export const FORMS_CONTROL_TAGS = Object.freeze(["input", "select", "button"]);
export const FORMS_STATUSES = Object.freeze([
  "ok", "out_of_scope", "error", "timeout", "memory", "stack", "output_limit", "dom_limit", "stopped", "runner_error",
]);

const VALIDATION_CODES = ["in-scope", "syntax-error", "out-of-scope", "code-too-large", "not-run"];
const CONSOLE_TYPES = ["string", "number", "boolean", "null", "undefined", "object", "function", "symbol", "bigint"];
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const HTML_ID_RE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const CLASS_RE = /^[A-Za-z_][A-Za-z0-9_-]{0,63}$/;
const NUMBER_RE = /^-?\d{1,12}(\.\d{1,6})?$/;
// HTML valid floating-point number (WHATWG 2.3.4.3): decimal only, one optional
// leading minus, a real digit on each side of a decimal point when present,
// and an optional decimal exponent. Binary/octal/hex prefixes, leading plus,
// and trailing or bare dots are refused.
const FLOAT_RE = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/;
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;
const REF_RE = /^_[nc][1-9]\d{0,6}$/;

const isRecord = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
};
const exact = (v, keys) => isRecord(v) && Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k));
const bounded = (v, max) => typeof v === "string" && v.length <= max;
const nullOr = (v, check) => v === null || check(v);

export const isFormsHtmlId = (v) => typeof v === "string" && HTML_ID_RE.test(v);
export const isFormsClass = (v) => typeof v === "string" && CLASS_RE.test(v);

// ---- Values -------------------------------------------------------------

// Same result as a browser for the supported types: single-line text drops
// line breaks, e-mail is trimmed, and an invalid number becomes empty.
export function sanitizeFormValue(type, raw) {
  let value = String(raw).replace(/[\r\n]/g, "").slice(0, FORMS_LIMITS.valueChars);
  if (type === "email") value = value.trim();
  if (type === "number" && !(FLOAT_RE.test(value) && Number.isFinite(Number(value)))) value = "";
  return value;
}

// ---- Document -----------------------------------------------------------

const oneOf = (...values) => (v) => values.includes(v);
const flag = oneOf("");
const label = (v) => v.trim().length > 0 && !CONTROL_CHARS_RE.test(v);
const idList = (v) => v.split(" ").every((id) => HTML_ID_RE.test(id));

const COMMON_ATTRS = {
  id: isFormsHtmlId,
  class: (v) => { const list = v.split(" "); return list.length <= FORMS_LIMITS.classes && list.every(isFormsClass) && new Set(list).size === list.length; },
  role: oneOf("status", "alert", "group", "region"),
  "aria-live": oneOf("polite", "assertive", "off"),
  "aria-label": label,
  "aria-labelledby": idList,
  "aria-describedby": idList,
};
const CONTROL_ATTRS = { name: isFormsHtmlId, disabled: flag, "aria-invalid": oneOf("true", "false") };
const TAG_ATTRS = {
  form: { name: isFormsHtmlId, novalidate: flag },
  fieldset: {},
  label: { for: isFormsHtmlId },
  input: {
    ...CONTROL_ATTRS,
    type: (v) => FORMS_INPUT_TYPES.includes(v),
    value: (v) => !/[\r\n]/.test(v),
    placeholder: label,
    checked: flag,
    autocomplete: oneOf("off"),
    min: (v) => NUMBER_RE.test(v),
    max: (v) => NUMBER_RE.test(v),
    step: (v) => NUMBER_RE.test(v),
  },
  select: { ...CONTROL_ATTRS },
  option: { value: (v) => !/[\r\n]/.test(v), selected: flag },
  button: { ...CONTROL_ATTRS, type: oneOf("button", "submit") },
};

// Access contract only.
const ACCESS_ATTRS = {
  role: oneOf("status", "alert", "group", "region", "dialog", "tablist", "tab", "tabpanel"),
  hidden: flag,
  tabindex: oneOf("0", "-1"),
};
const ACCESS_BUTTON_ATTRS = { "aria-controls": idList, ...Object.fromEntries(FORMS_BUTTON_STATES.map((name) => [name, oneOf("true", "false")])) };
export const isFormsLabel = (v) => typeof v === "string" && v.length <= FORMS_LIMITS.attrChars && label(v);

// <script type="application/json">: data for the learner's code, never code.
// It exists only in the page Academy sends. The Runner never sends it back.
function cleanData(raw, state) {
  if (!state.lists || state.fromRunner || state.data || raw.children?.length !== 1 || !exact(raw.attrs, ["type", "id"]) || raw.attrs.type !== "application/json" || !isFormsHtmlId(raw.attrs.id) || state.ids.has(raw.attrs.id)) return null;
  const [text] = raw.children;
  if (!exact(text, ["type", "text"]) || text.type !== "text" || !bounded(text.text, FORMS_LIST_LIMITS.dataChars)) return null;
  try { JSON.parse(text.text); } catch { return null; }
  state.data = true;
  state.ids.add(raw.attrs.id);
  return { type: "element", tag: "script", attrs: { type: "application/json", id: raw.attrs.id }, children: [{ type: "text", text: text.text }] };
}

function cleanNode(raw, depth, state, inForm) {
  if (!isRecord(raw) || depth > FORMS_LIMITS.depth || ++state.nodes > FORMS_LIMITS.nodes) return null;
  if (raw.type === "text") {
    if (!exact(raw, ["type", "text"]) || !bounded(raw.text, FORMS_LIMITS.textChars)) return null;
    state.chars += raw.text.length;
    return state.chars > FORMS_LIMITS.totalTextChars ? null : { type: "text", text: raw.text };
  }
  if (exact(raw, ["type", "tag", "attrs", "children"]) && raw.type === "element" && raw.tag === "script") return cleanData(raw, state);
  if (!exact(raw, ["type", "tag", "attrs", "children"]) || raw.type !== "element" || !FORMS_TAGS.includes(raw.tag)) return null;
  if (++state.elements > FORMS_LIMITS.elements || !isRecord(raw.attrs) || !Array.isArray(raw.children) || raw.children.length > FORMS_LIMITS.children) return null;
  const { tag } = raw;
  const attrs = {};
  for (const [name, value] of Object.entries(raw.attrs)) {
    if (name === "data-ref" && tag === "button" && state.lists && state.fromRunner && typeof value === "string" && REF_RE.test(value)) {
      attrs[name] = value; // lets a click on a created button name its target
      continue;
    }
    const access = !state.keys ? null : Object.hasOwn(ACCESS_ATTRS, name) ? ACCESS_ATTRS[name] : tag === "button" && Object.hasOwn(ACCESS_BUTTON_ATTRS, name) ? ACCESS_BUTTON_ATTRS[name] : null;
    const own = access ?? (Object.hasOwn(TAG_ATTRS, tag) && Object.hasOwn(TAG_ATTRS[tag], name) ? TAG_ATTRS[tag][name] : null);
    const check = own ?? (Object.hasOwn(COMMON_ATTRS, name) ? COMMON_ATTRS[name] : null);
    const max = name === "value" ? FORMS_LIMITS.valueChars : FORMS_LIMITS.attrChars;
    if (!check || !bounded(value, max) || !check(value)) return null;
    attrs[name] = value;
  }
  if (attrs.id) {
    if (state.ids.has(attrs.id)) return null; // one id, one element: events and readings are unambiguous
    state.ids.add(attrs.id);
  }
  // A form never validates natively here and never nests, so the learner's own
  // code is the only validation.
  if (tag === "form" && (attrs.novalidate !== "" || inForm)) return null;
  if (tag === "input" && (!attrs.type || raw.children.length)) return null;
  if (tag === "input" && attrs.type !== "checkbox" && attrs.checked !== undefined) return null;
  if (tag === "input" && attrs.value !== undefined && attrs.type !== "checkbox" && sanitizeFormValue(attrs.type, attrs.value) !== attrs.value) return null;
  if (tag === "button" && !attrs.type) return null; // explicit, because the browser default surprises beginners
  if (tag === "option" && (attrs.value === undefined || raw.children.some((c) => c?.type !== "text"))) return null;
  if (tag === "select") {
    if (!raw.children.length || raw.children.some((c) => c?.tag !== "option")) return null;
    if (raw.children.filter((c) => isRecord(c.attrs) && Object.hasOwn(c.attrs, "selected")).length > 1) return null;
    if (new Set(raw.children.map((c) => c.attrs?.value)).size !== raw.children.length) return null;
  }
  const children = [];
  for (const child of raw.children) {
    if (child?.tag === "option" && tag !== "select") return null;
    const clean = cleanNode(child, depth + 1, state, inForm || tag === "form");
    if (!clean) return null;
    children.push(clean);
  }
  return { type: "element", tag, attrs, children };
}

export function validateFormsDocument(document, fromRunner = false) {
  if (!exact(document, ["contract", "nodes"]) || !CONTRACTS.includes(document.contract)) return null;
  if (!Array.isArray(document.nodes) || !document.nodes.length || document.nodes.length > FORMS_LIMITS.children) return null;
  const state = { nodes: 0, elements: 0, chars: 0, ids: new Set(), lists: formsHasLists(document.contract), keys: formsHasKeys(document.contract), data: false, fromRunner };
  const nodes = [];
  for (const raw of document.nodes) {
    const clean = cleanNode(raw, 1, state, false);
    if (!clean) return null;
    nodes.push(clean);
  }
  return { contract: document.contract, nodes };
}

// ---- Requests -----------------------------------------------------------

// focus:  the user moves to a control (value: null, no event)
// input:  the user edits a text field (value: string)
// change: the user commits a field; a select or a checkbox changes here (string or boolean)
// click:  the user activates a button (value: null)
// submit: the user presses Enter in the form (value: null, target: the form)
// Version 2 only:
// press:  the user activates the button named `button` in item `item` (from 1) of the list `target`
// click may also name a created button by its data-ref.
// Access contract only:
// key:    the user presses one of FORMS_KEYS or FORMS_MOVES (value), wherever the focus is (target: null)
// focus may also name a created button by its data-ref.
export function validateFormsAction(action, lists = false, keys = false) {
  if (!exact(action, ["type", "target", "value"])) return null;
  if (keys && action.type === "key") return action.target === null && (FORMS_KEYS.includes(action.value) || FORMS_MOVES.includes(action.value)) ? { type: "key", target: null, value: action.value } : null;
  if (keys && action.type === "focus" && action.value === null && typeof action.target === "string" && REF_RE.test(action.target)) return { type: "focus", target: action.target, value: null };
  if (lists && action.type === "press") {
    const { value } = action;
    return isFormsHtmlId(action.target) && exact(value, ["item", "button"]) && Number.isInteger(value.item) && value.item >= 1 && value.item <= FORMS_LIST_LIMITS.items && bounded(value.button, FORMS_LIST_LIMITS.itemChars) && value.button
      ? { type: "press", target: action.target, value: { item: value.item, button: value.button } } : null;
  }
  if (lists && action.type === "click" && action.value === null && typeof action.target === "string" && REF_RE.test(action.target)) return { type: "click", target: action.target, value: null };
  if (!FORMS_ACTIONS.includes(action.type) || !isFormsHtmlId(action.target)) return null;
  const { type, target, value } = action;
  if (type === "input" && !bounded(value, FORMS_LIMITS.valueChars)) return null;
  if (type === "change" && !(typeof value === "boolean" || bounded(value, FORMS_LIMITS.valueChars))) return null;
  if (["focus", "click", "submit"].includes(type) && value !== null) return null;
  return { type, target, value };
}

const no = (reason) => ({ ok: false, reason });

export function validateFormsRequest(data) {
  if (!isRecord(data)) return no("malformed-message");
  if (data.v !== FORMS_MESSAGE_VERSION) return no("unsupported-version");
  if (!FORMS_REQUESTS.includes(data.type)) return no("unknown-message-type");
  if (data.type === "form-event") {
    if (!exact(data, ["v", "type", "id", "runId", "action"])) return no("unexpected-message");
    if (!ID_RE.test(data.id) || !ID_RE.test(data.runId)) return no("invalid-id");
    const action = data.action?.type === "press" ? null : validateFormsAction(data.action, true, true); // the page's own version decides what an action can reach
    return action ? { ok: true, value: { v: FORMS_MESSAGE_VERSION, type: "form-event", id: data.id, runId: data.runId, action } } : no("invalid-event");
  }
  const evaluation = data.type === "evaluate-form";
  if (!exact(data, evaluation ? ["v", "type", "id", "code", "document", "actions", "observeIds"] : ["v", "type", "id", "code", "document"])) return no("unexpected-message");
  if (typeof data.id !== "string" || !ID_RE.test(data.id)) return no("invalid-id");
  if (typeof data.code !== "string") return no("invalid-code");
  if (data.code.length > FORMS_LIMITS.codeChars) return no("payload-too-large");
  const document = validateFormsDocument(data.document);
  if (!document) return no("invalid-document");
  const value = { v: FORMS_MESSAGE_VERSION, type: data.type, id: data.id, code: data.code, document };
  if (!evaluation) return { ok: true, value };
  if (!Array.isArray(data.actions) || data.actions.length > FORMS_LIMITS.actions) return no("invalid-evaluation");
  value.actions = data.actions.map((action) => validateFormsAction(action, formsHasLists(document.contract), formsHasKeys(document.contract)));
  if (value.actions.includes(null)) return no("invalid-evaluation");
  if (!Array.isArray(data.observeIds) || data.observeIds.length > FORMS_LIMITS.observeIds || !data.observeIds.every(isFormsHtmlId) || new Set(data.observeIds).size !== data.observeIds.length) return no("invalid-evaluation");
  value.observeIds = [...data.observeIds];
  return { ok: true, value };
}

// ---- Results ------------------------------------------------------------

export const FORMS_READING_KEYS = Object.freeze(["id", "exists", "text", "classes", "value", "checked", "disabled", "invalid", "focused"]);

// Access contract. hidden: the element or one that holds it is hidden. within: the
// name of the focused control when it is inside the element.
export const FORMS_ACCESS_KEYS = Object.freeze(["hidden", "expanded", "selected", "pressed", "tabindex", "label", "within"]);
const validAccess = (r) => {
  const state = (v) => v === "true" || v === "false", words = (v) => bounded(v, FORMS_LIST_LIMITS.itemChars);
  return nullOr(r.hidden, (v) => typeof v === "boolean") && [r.expanded, r.selected, r.pressed].every((v) => nullOr(v, state)) &&
    nullOr(r.tabindex, (v) => v === "0" || v === "-1") && nullOr(r.label, words) && nullOr(r.within, words) &&
    (r.exists ? r.hidden !== null : FORMS_ACCESS_KEYS.every((key) => r[key] === null));
};

const validItems = (items) => nullOr(items, (list) => Array.isArray(list) && list.length <= FORMS_LIST_LIMITS.items && list.every((t) => bounded(t, FORMS_LIST_LIMITS.itemChars)));

function validReading(r, lists, keys) {
  return exact(r, [...FORMS_READING_KEYS, ...(lists ? ["items"] : []), ...(keys ? FORMS_ACCESS_KEYS : [])]) && (!keys || validAccess(r)) && (!lists || (validItems(r.items) && (r.exists || r.items === null))) && isFormsHtmlId(r.id) && typeof r.exists === "boolean" &&
    bounded(r.text, FORMS_LIMITS.readingTextChars) &&
    Array.isArray(r.classes) && r.classes.length <= FORMS_LIMITS.classes && r.classes.every(isFormsClass) &&
    nullOr(r.value, (v) => bounded(v, FORMS_LIMITS.valueChars)) &&
    nullOr(r.checked, (v) => typeof v === "boolean") && nullOr(r.disabled, (v) => typeof v === "boolean") &&
    nullOr(r.invalid, (v) => v === "true" || v === "false") && typeof r.focused === "boolean" &&
    (r.exists || (r.text === "" && !r.classes.length && r.value === null && r.checked === null && r.disabled === null && r.invalid === null && !r.focused));
}

// One step per action, after the initial one. `submitted` is null when the
// step fired no submit event, else whether the code called preventDefault().
function validStep(step, observeIds, lists, keys) {
  return exact(step, ["submitted", "readings"]) && nullOr(step.submitted, (v) => v === "prevented" || v === "unprevented") &&
    Array.isArray(step.readings) && step.readings.length === observeIds.length && step.readings.every((r, i) => validReading(r, lists, keys) && r.id === observeIds[i]);
}

function validConsole(entries) {
  if (!Array.isArray(entries) || entries.length > FORMS_LIMITS.consoleEntries) return false;
  let chars = 0;
  for (const entry of entries) {
    if (!exact(entry, ["args"]) || !Array.isArray(entry.args) || entry.args.length > FORMS_LIMITS.consoleArgs) return false;
    for (const arg of entry.args) {
      if (!exact(arg, ["type", "value"]) || !CONSOLE_TYPES.includes(arg.type)) return false;
      if (arg.type === "number" ? !(Number.isFinite(arg.value) || ["NaN", "Infinity", "-Infinity"].includes(arg.value))
        : arg.type === "boolean" ? typeof arg.value !== "boolean"
        : arg.type === "null" || arg.type === "undefined" ? arg.value !== null
        : !bounded(arg.value, FORMS_LIMITS.consoleArgChars)) return false;
      if (typeof arg.value === "string") chars += arg.value.length;
    }
  }
  return chars <= FORMS_LIMITS.consoleChars;
}

const validPosition = (v) => nullOr(v, (n) => Number.isInteger(n) && n >= 1 && n <= FORMS_LIMITS.codeChars + 1000);
const validTime = (v) => Number.isFinite(v) && v >= 0 && v <= 600000;

function validVerdict(v) {
  return exact(v, ["ok", "code", "message", "line", "column"]) && VALIDATION_CODES.includes(v.code) && v.ok === (v.code === "in-scope") &&
    bounded(v.message, 500) && v.message.length > 0 && validPosition(v.line) && validPosition(v.column);
}

const RESULT_KEYS = ["v", "type", "id", "kind", "status", "validation", "steps", "document", "focus", "console", "error", "timings"];

// `request` is what this side asked for: a result can only answer it.
export function validateFormsResult(data, request) {
  if (!exact(data, RESULT_KEYS) || data.v !== FORMS_MESSAGE_VERSION || data.type !== "result") return no("unexpected-result-shape");
  if (data.id !== request.id || data.kind !== FORMS_RESULT_KINDS[request.type]) return no("stale-or-mismatched-command");
  if (!FORMS_STATUSES.includes(data.status)) return no("invalid-status");
  if (!validVerdict(data.validation)) return no("invalid-validation");
  if (!validConsole(data.console)) return no("invalid-console");
  if (!nullOr(data.error, (e) => exact(e, ["name", "message", "line", "column"]) && bounded(e.name, 80) && e.name && bounded(e.message, FORMS_LIMITS.errorChars) && e.message && validPosition(e.line) && validPosition(e.column))) return no("invalid-error");
  if (!exact(data.timings, ["executeMs", "totalMs"]) || !validTime(data.timings.executeMs) || !validTime(data.timings.totalMs)) return no("invalid-timings");
  const lists = formsHasLists(request.document?.contract), keys = formsHasKeys(request.document?.contract);
  const observeIds = request.type === "evaluate-form" ? request.observeIds : [];
  const maxSteps = 1 + (request.type === "evaluate-form" ? request.actions.length : 0);
  if (!Array.isArray(data.steps) || data.steps.length > maxSteps || !data.steps.every((s) => validStep(s, observeIds, lists, keys))) return no("invalid-steps");
  let document = null;
  if (data.status === "ok") {
    if (data.error !== null || !data.validation.ok) return no("ambiguous-status-error");
    // A shorter trace is legitimate only after an unprevented submit: the page would be gone.
    const reloaded = data.steps.at(-1)?.submitted === "unprevented";
    if (!data.steps.length || (data.steps.length < maxSteps && !reloaded) || data.steps.slice(0, -1).some((s) => s.submitted === "unprevented")) return no("invalid-steps");
    document = validateFormsDocument(data.document, true);
    if (!document || (request.document && document.contract !== request.document.contract) || !nullOr(data.focus, (v) => isFormsHtmlId(v) || (formsHasKeys(document.contract) && typeof v === "string" && REF_RE.test(v)))) return no("invalid-document");
  } else {
    if (data.steps.length || data.document !== null || data.focus !== null) return no("inconsistent-failure");
    if (data.status === "out_of_scope" ? data.error !== null || data.validation.ok || data.validation.code === "not-run" : data.error === null || !(data.validation.ok || data.validation.code === "not-run")) return no("ambiguous-status-error");
  }
  return { ok: true, value: { ...structuredClone(data), document } };
}
