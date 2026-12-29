// atlas-js-forms@1 — runs a forms session inside the Worker.
//
// Same isolation as the evaluation profile: source checked by the synchronous
// subset validator first, fresh QuickJS runtime and context, no Promise, no
// Proxy, no eval, same memory, stack, time and host-call budgets. Free runs use
// this profile too, so code accepted by Run is accepted by Run tests.
import { FORMS_LIMITS, FORMS_LIST_LIMITS, FORMS_MESSAGE_VERSION, FORMS_MOVES, FORMS_RESULT_KINDS, validateFormsDocument } from "/shared/forms-protocol.mjs";
import { createFormsDom, formsError } from "./forms-dom.mjs";
import { BROWSER_RULES_CODE, FORMS_GUEST_CODE } from "./forms-guest.mjs";

const EVENT_TYPES = new Set(["input", "change", "submit", "click"]);
const INSPECTION_MS = 50;

export function createFormsRuntime(tools) {
  const { LIMITS, intrinsics, lockdownCode, validateSource, describeConsoleArg, classifyFailure, normalizeError, limitError, normalizeValidation } = tools;
  let active = null;

  const newStep = (deadline = Date.now() + LIMITS.timeoutMs) => ({ deadline, interruptReason: null, listeners: 0, hostCalls: 0, domOps: 0, consoleEntries: [], consoleChars: 0 });
  const notifyExecutionStart = (id) => { try { tools.onExecutionStart?.(id); } catch {} };

  function release(result) {
    try { result?.dispose?.(); } catch {}
  }

  function dispose(session) {
    if (!session) return;
    for (const listener of session.listeners) release(listener.handler);
    session.listeners = [];
    for (const key of ["dispatchHandle", "describeHandle", "forgetHandle", "context", "runtime"]) {
      release(session[key]);
      session[key] = null;
    }
    if (active === session) active = null;
  }

  function guard(session) {
    const { step } = session;
    if (Date.now() > step.deadline) step.interruptReason ??= "timeout";
    const [hostCalls, domOps] = session.dom.lists ? [FORMS_LIST_LIMITS.hostCalls, FORMS_LIST_LIMITS.hostCalls] : [LIMITS.maxHostCalls, LIMITS.maxDomOperations * 2];
    if (++step.hostCalls > hostCalls || ++step.domOps > domOps) step.interruptReason ??= "dom_limit";
    if (step.interruptReason) throw formsError("LimitReachedError", "An execution limit was reached.");
    return step;
  }

  function install(session) {
    const { context, dom } = session;
    const read = (handle) => {
      const type = context.typeof(handle);
      if (type === "string") return context.getString(handle);
      if (type === "boolean") return context.eq(handle, context.true);
      return null;
    };
    const write = (value) => (typeof value === "string" ? context.newString(value) : typeof value === "boolean" ? (value ? context.true : context.false) : value === null ? context.null : context.undefined);
    const register = (name, callback) => {
      const handle = context.newFunction(name, callback);
      context.setProp(context.global, name, handle);
      handle.dispose();
    };
    register("__atlas_forms_op", (...handles) => {
      guard(session);
      return write(dom.op(...handles.slice(0, 4).map(read)));
    });
    register("__atlas_forms_query", (selector) => {
      guard(session);
      const text = read(selector);
      if (text.length > LIMITS.maxSelectorChars) throw formsError("UnsupportedSelectorError", "This selector is too long.");
      return write(dom.query(text));
    });
    register("__atlas_forms_listen", (refHandle, typeHandle, handler) => {
      const step = guard(session);
      const type = read(typeHandle);
      if (!EVENT_TYPES.has(type) && !(dom.keys && type === "keydown")) throw formsError("UnsupportedEventError", `Unsupported event "${String(type).slice(0, 30)}". Use input, change, submit${dom.keys ? ", click or keydown" : " or click"}.`);
      const max = dom.lists ? FORMS_LIST_LIMITS.listeners : LIMITS.maxListeners;
      if ((dom.lists ? step.listeners++ : session.listeners.length) >= max) {
        step.interruptReason ??= "dom_limit";
        throw formsError("DomLimitError", `Listener limit exceeded (${max}).`);
      }
      session.listeners.push({ ref: read(refHandle), type, handler: handler.dup() });
      return context.undefined;
    });
    if (dom.lists) {
      register("__atlas_forms_create", (tag) => {
        const step = guard(session);
        if (dom.tooMany()) {
          step.interruptReason ??= "dom_limit";
          throw formsError("DomLimitError", "Too many elements were created.");
        }
        return write(dom.create(read(tag)));
      });
      register("__atlas_forms_append", (ref, child, text) => { guard(session); dom.append(read(ref), read(child), read(text)); return context.undefined; });
      register("__atlas_forms_clear", (ref) => { guard(session); dom.clear(read(ref)); return context.undefined; });
      register("__atlas_forms_remove", (ref) => { guard(session); dom.remove(read(ref)); return context.undefined; });
    }
    if (dom.keys) register("__atlas_forms_active", () => { guard(session); return write(dom.activeRef()); });
    register("__atlas_forms_log", (...args) => {
      const step = guard(session);
      const described = args.slice(0, FORMS_LIMITS.consoleArgs + 1).map((arg) => describeConsoleArg(context, arg));
      step.consoleChars += described.reduce((n, a) => n + (typeof a.value === "string" ? a.value.length : 0), 0);
      if (described.length > FORMS_LIMITS.consoleArgs || step.consoleEntries.length >= FORMS_LIMITS.consoleEntries || step.consoleChars > LIMITS.maxConsoleTotalChars) {
        step.interruptReason ??= "output_limit";
        throw formsError("OutputLimitError", "Console output limit reached.");
      }
      step.consoleEntries.push({ args: described });
      return context.undefined;
    });
  }

  function open(quickjs, id, document) {
    const runtime = quickjs.newRuntime();
    const session = { id, runtime, context: null, dom: createFormsDom(document), listeners: [], dispatchHandle: null, describeHandle: null, forgetHandle: null, step: newStep(Number.POSITIVE_INFINITY), inspectUntil: 0 };
    try {
      runtime.setMemoryLimit(LIMITS.memoryLimitBytes);
      runtime.setMaxStackSize(LIMITS.maxStackBytes);
      const context = (session.context = runtime.newContext({ intrinsics: { ...intrinsics, Promise: false, Proxy: false } }));
      runtime.setInterruptHandler(() => {
        if (session.inspectUntil) return Date.now() > session.inspectUntil;
        if (Date.now() > session.step.deadline) session.step.interruptReason ??= "timeout";
        return Boolean(session.step.interruptReason);
      });
      install(session);
      const guest = context.evalCode(BROWSER_RULES_CODE + FORMS_GUEST_CODE, "atlas-forms.js");
      try {
        if (guest.error) throw formsError("RunnerError", "The forms bootstrap failed.");
        session.dispatchHandle = context.getProp(guest.value, "dispatch");
        session.describeHandle = context.getProp(guest.value, "describe");
        session.forgetHandle = context.getProp(guest.value, "forget");
      } finally {
        release(guest);
      }
      const lock = context.evalCode(lockdownCode, "atlas-evaluation-lockdown.js");
      const locked = !lock.error;
      release(lock);
      if (!locked) throw formsError("RunnerError", "The evaluation lockdown failed.");
      return session;
    } catch (error) {
      dispose(session);
      throw error;
    }
  }

  function forgetOld(session) {
    const old = new Set(session.dom.beginStep());
    if (!old.size) return;
    session.listeners = session.listeners.filter((l) => {
      if (old.has(l.ref)) release(l.handler);
      return !old.has(l.ref);
    });
    for (const ref of old) {
      const name = session.context.newString(ref);
      release(session.context.callFunction(session.forgetHandle, session.context.undefined, [name]));
      name.dispose();
    }
  }

  function describeThrown(session, handle) {
    const { context } = session;
    session.inspectUntil = Date.now() + INSPECTION_MS;
    let result = null;
    try {
      result = context.callFunction(session.describeHandle, context.undefined, [handle]);
      if (result.error) return { name: "", message: "", stack: "", inspected: false };
      const meta = { inspected: true };
      for (const key of ["name", "message", "stack"]) {
        const prop = context.getProp(result.value, key);
        meta[key] = context.typeof(prop) === "string" ? context.getString(prop) : "";
        prop.dispose();
      }
      return meta;
    } catch {
      return { name: "", message: "", stack: "", inspected: false };
    } finally {
      release(result);
      session.inspectUntil = 0;
    }
  }

  // Thrown through this file only; carries the bounded description.
  class GuestFailure extends Error {
    constructor(meta) { super("guest failure"); this.meta = meta; }
  }

  function check(session, result) {
    if (!result.error && !session.step.interruptReason) return result;
    // Released here: a leaked handle would abort the engine on dispose.
    const failed = new GuestFailure(result.error ? describeThrown(session, result.error) : {});
    release(result);
    throw failed;
  }

  // Dispatches one event along the ancestor chain, as a browser does.
  function fire(session, type, node, key = null) {
    const { context, dom } = session;
    const target = dom.path(node)[0];
    let prevented = false;
    for (const current of dom.path(node)) {
      let stopped = false;
      for (const listener of session.listeners.filter((l) => l.ref === current && l.type === type)) {
        const args = [context.newString(type), context.newString(target), context.newString(current)];
        const named = key === null ? null : context.newString(key);
        let result = null;
        try {
          result = check(session, context.callFunction(session.dispatchHandle, context.undefined, [listener.handler, ...args, prevented ? context.true : context.false, ...(named ? [named] : [])]));
          const flags = context.getString(result.value);
          prevented = flags.includes("p");
          stopped ||= flags.includes("s");
        } finally {
          release(result);
          args.forEach(release);
          release(named);
        }
      }
      if (stopped) break;
    }
    return prevented;
  }

  const submitForm = (session, form) => (fire(session, "submit", form) ? "prevented" : "unprevented");

  function pressButton(session, node) {
    session.dom.op(node.ref, "focus");
    const prevented = fire(session, "click", node);
    const form = session.dom.formOf(node);
    // As in a browser, a button disabled by its own click handler does not submit.
    return !prevented && !node.disabled && node.attrs.type === "submit" && form ? submitForm(session, form) : null;
  }

  // What a user can really do: a missing or disabled control ignores the action.
  function perform(session, { type, target, value }) {
    const { dom } = session;
    if (type === "key") {
      // Keys go where the focus is. With the focus lost, nothing hears them.
      if (!dom.keys) return null;
      if (FORMS_MOVES.includes(value)) dom.move(value === "Shift+Tab");
      else if (dom.focusedNode()) fire(session, "keydown", dom.focusedNode(), value);
      return null;
    }
    const node = type === "press" ? dom.buttonIn(target, value.item, value.button) : dom.byId(target) ?? ((dom.lists && type === "click") || (dom.keys && type === "focus") ? dom.byRef(target) : null);
    if (!node || node.disabled || (dom.keys && dom.hiddenNode(node))) return null;
    if (type === "focus") {
      dom.op(node.ref, "focus");
      return null;
    }
    if (type === "submit") {
      if (node.tag !== "form") return null;
      const button = dom.submitButton(node);
      if (!button) return submitForm(session, node);
      if (button.disabled) return null;
      const prevented = fire(session, "click", button);
      return prevented || button.disabled ? null : submitForm(session, node);
    }
    if (type === "click" || type === "press") return node.tag === "button" ? pressButton(session, node) : null;
    if (node.tag !== "input" && node.tag !== "select") return null;
    if (dom.isText(node)) {
      if (typeof value !== "string") return null;
      dom.op(node.ref, "focus");
      dom.setValue(node, value);
      fire(session, type, node);
      return null;
    }
    if (type !== "change") return null;
    if (node.tag === "select") {
      if (typeof value !== "string" || !node.children.some((o) => o.value === value)) return null;
      dom.setValue(node, value);
    } else {
      if (typeof value !== "boolean") return null;
      // As in a browser: the box has the focus before its click; a refused click
      // puts the box back, and a box that left the page says nothing more.
      dom.op(node.ref, "focus");
      node.checked = value;
      if (fire(session, "click", node)) {
        node.checked = !value;
        return null;
      }
      if (dom.byId(target) !== node) return null;
      fire(session, "input", node);
      fire(session, "change", node);
      return null;
    }
    dom.op(node.ref, "focus");
    fire(session, "input", node);
    fire(session, "change", node);
    return null;
  }

  // The page the learner built must itself respect the contract's size limits.
  function snapshot(session) {
    const document = session.dom.snapshot();
    if (validateFormsDocument(document, true)) return document;
    session.step.interruptReason = "dom_limit";
    throw new GuestFailure({});
  }

  const IN_SCOPE = { ok: true, code: "in-scope", message: "Source accepted by the synchronous subset validator.", line: null, column: null };

  function result(request, started, executeMs, fields) {
    const round = (n) => Math.max(0, Math.round(n * 1000) / 1000);
    return {
      v: FORMS_MESSAGE_VERSION, type: "result", id: request.id, kind: FORMS_RESULT_KINDS[request.type],
      status: "ok", validation: IN_SCOPE, steps: [], document: null, focus: null, console: [], error: null,
      ...fields, timings: { executeMs: round(executeMs), totalMs: round(performance.now() - started) },
    };
  }

  function failure(session, thrown, prefixLength) {
    if (!(thrown instanceof GuestFailure)) return { status: "runner_error", error: { name: "RunnerError", message: String(thrown?.message ?? thrown).slice(0, 300) || "The isolated runner failed.", line: null, column: null } };
    const status = classifyFailure(thrown.meta, session.step);
    const error = status === "error" ? normalizeError(thrown.meta) : limitError(status, thrown.meta);
    if (error.line === 1 && Number.isInteger(error.column)) error.column = Math.max(1, error.column - prefixLength);
    return { status, error };
  }

  const PREFIX = '(function(){"use strict";';

  function execute(quickjs, request) {
    dispose(active);
    const started = performance.now();
    if (request.type === "form-event") throw new Error("Unexpected request.");
    const checked = validateSource(request.code, { syntax: 2 });
    if (!checked.ok) return result(request, started, 0, { status: "out_of_scope", validation: normalizeValidation(checked) });
    let session = null;
    let runStarted = started;
    try {
      session = open(quickjs, request.id, request.document);
      notifyExecutionStart(request.id);
      session.step = newStep();
      runStarted = performance.now();
      const { context, dom } = session;
      // The validated source is embedded verbatim, so positions stay exact.
      release(check(session, context.evalCode(`${PREFIX}${request.code}\n})()`, "learner.js")));
      const observe = (submitted) => ({ submitted, readings: (request.observeIds ?? []).map(dom.reading) });
      const steps = [observe(null)];
      for (const action of request.actions ?? []) {
        const submitted = perform(session, action);
        steps.push(observe(submitted));
        if (submitted === "unprevented") break; // a real page would have been replaced
      }
      const done = result(request, started, performance.now() - runStarted, { steps, document: snapshot(session), focus: dom.focus(), console: session.step.consoleEntries });
      if (request.type === "run-form") active = session;
      else dispose(session);
      return done;
    } catch (thrown) {
      const fields = session ? { ...failure(session, thrown, PREFIX.length), console: session.step.consoleEntries } : failure(null, thrown, 0);
      dispose(session);
      return result(request, started, performance.now() - runStarted, fields);
    }
  }

  function event(request) {
    const started = performance.now();
    const session = active;
    if (!session || session.id !== request.runId) {
      return result(request, started, 0, { status: "error", error: { name: "NoActiveSessionError", message: "This page is no longer running. Run your code again.", line: null, column: null } });
    }
    session.step = newStep(Number.POSITIVE_INFINITY);
    forgetOld(session);
    notifyExecutionStart(request.id);
    session.step = newStep();
    try {
      const submitted = perform(session, request.action);
      const done = result(request, started, performance.now() - started, { steps: [{ submitted, readings: [] }], document: snapshot(session), focus: session.dom.focus(), console: session.step.consoleEntries });
      if (submitted === "unprevented") dispose(session);
      return done;
    } catch (thrown) {
      const fields = { ...failure(session, thrown, PREFIX.length), console: session.step.consoleEntries };
      dispose(session);
      return result(request, started, performance.now() - started, fields);
    }
  }

  return { execute, event, close: () => dispose(active) };
}
