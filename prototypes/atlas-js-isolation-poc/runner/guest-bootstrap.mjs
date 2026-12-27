// ATLAS JS ISOLATION POC 01 — trusted bootstrap evaluated inside the QuickJS
// context BEFORE learner code. It captures host bridge functions in closures,
// removes them from globalThis, and exposes only the small virtual DOM/console
// API. It never gets a reference to a host object: every bridge exchange uses
// primitive strings/numbers/booleans only.
//
// Hardening 01 additions (bootstrap-side, never exposed as globals):
// - inspectError(): turns any thrown value into a small null-prototype record
//   of bounded strings using captured intrinsics and own data-property
//   descriptors only. It never calls generic serializers (JSON/dump/toString/
//   valueOf/toJSON), never follows prototypes for property reads, never walks
//   object graphs, and ignores accessor properties. Consequently getters,
//   custom toJSON methods, circular/large objects and polluted prototypes are
//   not traversed; only three fixed descriptor probes (name/message/stack) plus
//   one prototype-identity check (for native Error names) can occur. A Proxy may
//   still run its getOwnPropertyDescriptor trap for those probes: that trap is
//   learner code and may perform bounded guest side effects (console/DOM) within
//   the normal budgets; diagnostics are therefore NOT side-effect free for
//   adversarial Proxy objects, and no host code is executed by the trap.
// - Promise facade: tracks rejections produced through the standard Promise
//   API/microtask chains so unhandled rejections are reported as errors instead
//   of being silently treated as success. Up to 4 rejected promises keep an
//   inspected reason record; additional rejections are counted exactly and
//   reported as an explicit tracking-capacity error unless they are handled.
//   This is not an engine hook for every internally-created promise (documented
//   limitation: a discarded promise from a bare async function is not tracked).
//
// This code is not part of the learner script; error stack lines from learner
// code are attributed to the separate filename "learner.js".

export const BOOTSTRAP_CODE = String.raw`
(function () {
  "use strict";
  var host = {
    log: globalThis.__atlas_host_log,
    query: globalThis.__atlas_host_query,
    getText: globalThis.__atlas_host_get_text,
    setText: globalThis.__atlas_host_set_text,
    classOp: globalThis.__atlas_host_class_op,
    addListener: globalThis.__atlas_host_add_listener
  };
  delete globalThis.__atlas_host_log;
  delete globalThis.__atlas_host_query;
  delete globalThis.__atlas_host_get_text;
  delete globalThis.__atlas_host_set_text;
  delete globalThis.__atlas_host_class_op;
  delete globalThis.__atlas_host_add_listener;

  // Capture intrinsics before any learner code can alter globals/prototypes.
  var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
  var getPrototypeOf = Object.getPrototypeOf;
  var createNullObject = Object.create;
  var defineProperty = Object.defineProperty;
  var hasOwn = Object.prototype.hasOwnProperty;
  var reflectApply = Reflect.apply;
  var stringSlice = String.prototype.slice;
  var StringCtor = String;
  var arrayPush = Array.prototype.push;
  var arrayIsArray = Array.isArray;
  var WeakMapCtor = WeakMap;
  var weakMapGet = WeakMap.prototype.get;
  var weakMapSet = WeakMap.prototype.set;
  // Evaluation contexts may be created without the Promise intrinsic
  // (atlas-js-evaluation@1). The Promise facade below is only installed when a
  // native Promise exists; free execution keeps the exact existing behavior.
  var NativePromise = typeof Promise === "function" ? Promise : null;
  var NativeTypeError = TypeError;
  var nativeThen = NativePromise ? NativePromise.prototype.then : null;
  var nativeFinally = NativePromise ? NativePromise.prototype.finally : null;
  var nativeResolve = NativePromise ? NativePromise.resolve : null;
  var nativeReject = NativePromise ? NativePromise.reject : null;
  var nativeAll = NativePromise ? NativePromise.all : null;
  var nativeRace = NativePromise ? NativePromise.race : null;
  var nativeAllSettled = NativePromise ? NativePromise.allSettled : null;
  var nativeAny = NativePromise ? NativePromise.any : null;
  var nativeWithResolvers = NativePromise ? NativePromise.withResolvers : null;

  var errorProtoNames = [];
  function rememberErrorPrototype(ctor, name) {
    if (typeof ctor === "function" && ctor.prototype) {
      errorProtoNames[errorProtoNames.length] = [ctor.prototype, name];
    }
  }
  rememberErrorPrototype(Error, "Error");
  rememberErrorPrototype(TypeError, "TypeError");
  rememberErrorPrototype(ReferenceError, "ReferenceError");
  rememberErrorPrototype(SyntaxError, "SyntaxError");
  rememberErrorPrototype(RangeError, "RangeError");
  rememberErrorPrototype(EvalError, "EvalError");
  rememberErrorPrototype(URIError, "URIError");
  if (typeof AggregateError === "function") rememberErrorPrototype(AggregateError, "AggregateError");
  if (typeof InternalError === "function") rememberErrorPrototype(InternalError, "InternalError");

  function clip(value, max) {
    if (value.length <= max) return value;
    return reflectApply(stringSlice, value, [0, max]);
  }

  function readOwnDataString(value, key) {
    var desc;
    try {
      desc = getOwnPropertyDescriptor(value, key);
    } catch (e) {
      return null;
    }
    if (!desc || typeof desc !== "object") return null;
    var hasValue = false;
    try {
      hasValue = reflectApply(hasOwn, desc, ["value"]);
    } catch (e2) {
      return null;
    }
    if (!hasValue) return null;
    var propValue = desc.value;
    return typeof propValue === "string" ? propValue : null;
  }

  function errorNameFromPrototype(value) {
    var proto;
    try {
      proto = getPrototypeOf(value);
    } catch (e) {
      return null;
    }
    if (!proto) return null;
    for (var i = 0; i < errorProtoNames.length; i++) {
      if (errorProtoNames[i][0] === proto) return errorProtoNames[i][1];
    }
    return null;
  }

  function emptyRecord() {
    var record = createNullObject(null);
    record.kind = "";
    record.name = "";
    record.message = "";
    record.stack = "";
    return record;
  }

  function inspectValue(value) {
    var out = emptyRecord();
    var type = typeof value;
    try {
      if (value === null) {
        out.kind = "null";
        out.name = "UncaughtValueError";
        out.message = "Uncaught null value.";
        return out;
      }
      if (type === "undefined") {
        out.kind = "undefined";
        out.name = "UncaughtValueError";
        out.message = "Uncaught undefined value.";
        return out;
      }
      if (type === "boolean") {
        out.kind = "boolean";
        out.name = "UncaughtValueError";
        out.message = "Uncaught boolean value: " + (value ? "true" : "false");
        return out;
      }
      if (type === "number") {
        out.kind = "number";
        out.name = "UncaughtValueError";
        out.message = "Uncaught number value: " + clip(StringCtor(value), 64);
        return out;
      }
      if (type === "string") {
        out.kind = "string";
        out.name = "UncaughtValueError";
        out.message = "Uncaught string value: \"" + clip(value, 900) + "\"";
        return out;
      }
      if (type === "symbol") {
        out.kind = "symbol";
        out.name = "UncaughtValueError";
        out.message = "Uncaught symbol value.";
        return out;
      }
      if (type === "bigint") {
        out.kind = "bigint";
        out.name = "UncaughtValueError";
        out.message = "Uncaught bigint value.";
        return out;
      }
      if (type === "function") {
        out.kind = "function";
        out.name = "UncaughtValueError";
        out.message = "Uncaught function value.";
        return out;
      }
      if (type !== "object") {
        out.kind = "unknown";
        out.name = "UncaughtValueError";
        out.message = "Uncaught value of unsupported type.";
        return out;
      }
      // Objects: only own data-property descriptors for three fixed keys.
      // Accessors/getters/toJSON/toString are never invoked and no traversal
      // of other keys, elements or prototypes for property values is done.
      var ownName = readOwnDataString(value, "name");
      var ownMessage = readOwnDataString(value, "message");
      var ownStack = readOwnDataString(value, "stack");
      if (ownName === null && ownMessage === null && ownStack === null) {
        out.kind = "object";
        out.name = "UncaughtValueError";
        out.message = "Uncaught object value (no own string name, message or stack).";
        return out;
      }
      var protoName = ownName === null ? errorNameFromPrototype(value) : null;
      out.kind = "object";
      out.name = ownName !== null
        ? clip(ownName, 80)
        : (protoName !== null ? protoName : (ownMessage !== null ? "Error" : "UncaughtValueError"));
      if (ownMessage !== null) {
        out.message = clip(ownMessage, 1000);
      } else if (protoName !== null || ownName !== null) {
        out.message = "Unknown execution error.";
      } else {
        out.message = "Uncaught object value (no own string message).";
      }
      if (ownStack !== null) out.stack = clip(ownStack, 1600);
      return out;
    } catch (e) {
      var fallback = emptyRecord();
      fallback.kind = "unknown";
      fallback.name = "UncaughtValueError";
      fallback.message = "Uncaught value could not be inspected within the diagnostic budget.";
      return fallback;
    }
  }

  function unsupported(api, hint) {
    var error = new Error("Unsupported API: " + api + " is not available in this isolated prototype." + (hint ? " " + hint : ""));
    error.name = "UnsupportedApiError";
    return error;
  }

  var elementIds = new WeakMap();
  var classLists = new WeakMap();

  function createClassList(element) {
    var id = elementIds.get(element);
    var list = {
      add: function (token) {
        host.classOp(id, "add", String(token));
      },
      remove: function (token) {
        host.classOp(id, "remove", String(token));
      },
      toggle: function (token) {
        var name = String(token);
        if (arguments.length >= 2) {
          return !!host.classOp(id, "toggle", name, !!arguments[1]);
        }
        return !!host.classOp(id, "toggle", name);
      },
      contains: function (token) {
        return !!host.classOp(id, "contains", String(token));
      }
    };
    return Object.freeze(list);
  }

  // One object per element, so that event.target === addButton is true, and the
  // functions already given to each element: the same one twice counts once.
  var elements = Object.create(null);
  var heard = new WeakMap();
  function elementOf(id) {
    return elements[id] || (elements[id] = new Element(id));
  }

  function Element(id) {
    elementIds.set(this, id);
    heard.set(this, new WeakMap());
    classLists.set(this, createClassList(this));
    Object.freeze(this);
  }

  Object.defineProperties(Element.prototype, {
    textContent: {
      enumerable: true,
      get: function () {
        return String(host.getText(elementIds.get(this)));
      },
      set: function (value) {
        host.setText(elementIds.get(this), value === null ? "" : String(value));
      }
    },
    classList: {
      enumerable: true,
      get: function () {
        return classLists.get(this);
      }
    },
    innerHTML: {
      enumerable: false,
      get: function () {
        throw unsupported("Element.innerHTML", "Use textContent and classList instead.");
      },
      set: function () {
        throw unsupported("Element.innerHTML", "Use textContent and classList instead.");
      }
    },
    outerHTML: {
      enumerable: false,
      get: function () {
        throw unsupported("Element.outerHTML", "Use textContent instead.");
      },
      set: function () {
        throw unsupported("Element.outerHTML", "Use textContent instead.");
      }
    },
    style: {
      enumerable: false,
      get: function () {
        throw unsupported("Element.style", "This prototype supports only textContent and classList changes.");
      }
    }
  });

  Object.defineProperty(Element.prototype, "addEventListener", {
    enumerable: true,
    value: function addEventListener(type, handler) {
      if (arguments.length !== 2) {
        throw new TypeError("addEventListener expects a type and a handler function.");
      }
      var given = typeof handler === "function" ? heard.get(this) : null;
      if (given && type === "click" && given.get(handler)) return;
      host.addListener(elementIds.get(this), String(type), handler);
      if (given) given.set(handler, true);
    }
  });

  function defineUnsupportedMethod(name, api, hint) {
    Object.defineProperty(Element.prototype, name, {
      enumerable: false,
      value: function () {
        throw unsupported(api, hint);
      }
    });
  }
  defineUnsupportedMethod("removeEventListener", "Element.removeEventListener", "Listeners are scoped to the current execution and reset on each Run.");
  defineUnsupportedMethod("setAttribute", "Element.setAttribute", "Only textContent and classList are supported.");
  defineUnsupportedMethod("getAttribute", "Element.getAttribute", "Only textContent and classList are supported.");
  defineUnsupportedMethod("removeAttribute", "Element.removeAttribute", "Only textContent and classList are supported.");
  defineUnsupportedMethod("appendChild", "Element.appendChild", "The DOM is a fixed virtual fixture; mutate textContent/classList instead.");
  defineUnsupportedMethod("remove", "Element.remove", "The DOM is a fixed virtual fixture.");

  // In a browser these exist. Here they were undefined, without a word.
  function defineAbsent(names, hint) {
    names.split(" ").forEach(function (name) {
      function refuse() { throw unsupported("Element." + name, hint); }
      if (!Object.getOwnPropertyDescriptor(Element.prototype, name)) Object.defineProperty(Element.prototype, name, { enumerable: false, get: refuse, set: refuse });
    });
  }
  defineAbsent("innerText nodeValue", "Use textContent.");
  defineAbsent("className", "Use classList.add('name').");
  defineAbsent("hidden disabled value checked title dataset tagName id name type", "This page only has texts and classes: use textContent and classList.");
  defineAbsent("closest matches parentElement parentNode children childNodes firstChild lastChild firstElementChild lastElementChild nextElementSibling previousElementSibling querySelector querySelectorAll", "Use document.querySelector('#id').");
  defineAbsent("append prepend before after replaceChildren replaceWith insertBefore removeChild cloneNode insertAdjacentHTML", "The parts of this page are fixed: change their text and their classes.");
  defineAbsent("onclick", "Use addEventListener('click', yourFunction).");
  defineAbsent("click focus blur dispatchEvent", "Call your own function instead.");

  var documentObject = {};
  Object.defineProperties(documentObject, {
    querySelector: {
      enumerable: true,
      value: function querySelector(selector) {
        if (arguments.length !== 1) {
          throw new TypeError("document.querySelector expects exactly one selector argument.");
        }
        var id = host.query(String(selector));
        return id === null ? null : elementOf(id);
      }
    }
  });
  function defineUnsupportedDocument(name, api, hint) {
    Object.defineProperty(documentObject, name, {
      enumerable: false,
      value: function () {
        throw unsupported(api, hint);
      }
    });
  }
  defineUnsupportedDocument("querySelectorAll", "document.querySelectorAll", "Use document.querySelector('#id') for one element.");
  defineUnsupportedDocument("getElementById", "document.getElementById", "Use document.querySelector('#id') instead.");
  defineUnsupportedDocument("createElement", "document.createElement", "The virtual DOM is a fixed fixture.");
  defineUnsupportedDocument("addEventListener", "document.addEventListener", "Attach click listeners to an element returned by document.querySelector().");
  defineUnsupportedDocument("write", "document.write", "The virtual DOM is a fixed fixture.");
  Object.freeze(documentObject);

  var consoleObject = Object.freeze({
    log: function log() {
      host.log.apply(null, arguments);
    }
  });

  Object.defineProperty(globalThis, "document", { value: documentObject, writable: false, configurable: false, enumerable: true });
  Object.defineProperty(globalThis, "console", { value: consoleObject, writable: false, configurable: false, enumerable: true });

  // A click goes up from the button to its parents, as in a browser: target is
  // the button, currentTarget is the element that listens.
  function createEvent(type, targetId, currentId) {
    var target = elementOf(targetId);
    var defaultPrevented = false;
    var stopped = false;
    var event = {
      type: type,
      target: target,
      currentTarget: elementOf(currentId),
      get defaultPrevented() { return defaultPrevented; },
      preventDefault: function () { defaultPrevented = true; },
      stopPropagation: function () { stopped = true; }
    };
    // Read by the host after each function: it cannot be replaced by learner code.
    Object.defineProperty(event, "cancelBubble", {
      enumerable: true,
      configurable: false,
      get: function () { return stopped; },
      set: function (value) { if (value) stopped = true; }
    });
    return event;
  }

  // --- Unhandled Promise rejection tracking (standard Promise facade) ---
  // Up to 4 rejected promises keep an inspected reason record. Rejections beyond
  // that capacity are still counted exactly (per-state handled flag + numeric
  // overflow counter, constant memory) so an overflow can never vanish behind a
  // misleading present=false / count=0+ when stored records are later handled.
  var MAX_UNHANDLED_RECORDS = 4;
  var stateMap = new WeakMapCtor();
  var unhandledStates = [];
  var unhandledOverflowCount = 0;

  function trackPromise(promise) {
    if (!NativePromise) return promise;
    if (promise === null || (typeof promise !== "object" && typeof promise !== "function")) return promise;
    var existing = reflectApply(weakMapGet, stateMap, [promise]);
    if (existing) return promise;
    var state = { handled: false, overflowed: false, record: null };
    reflectApply(weakMapSet, stateMap, [promise, state]);
    try {
      reflectApply(nativeThen, promise, [undefined, function (reason) {
        if (state.handled) return;
        if (unhandledStates.length < MAX_UNHANDLED_RECORDS) {
          state.record = inspectValue(reason);
          reflectApply(arrayPush, unhandledStates, [state]);
        } else {
          // Do not inspect an unbounded overflow reason: report the overflow
          // explicitly from the numeric counter instead.
          state.overflowed = true;
          unhandledOverflowCount += 1;
        }
      }]);
    } catch (e) {}
    return promise;
  }

  function markHandled(promise) {
    if (!NativePromise) return;
    if (promise === null || (typeof promise !== "object" && typeof promise !== "function")) return;
    var state = reflectApply(weakMapGet, stateMap, [promise]);
    if (!state || state.handled) return;
    state.handled = true;
    if (state.overflowed) {
      state.overflowed = false;
      if (unhandledOverflowCount > 0) unhandledOverflowCount -= 1;
    }
  }

  function trackedThen(onFulfilled, onRejected) {
    markHandled(this);
    var derived = reflectApply(nativeThen, this, arguments);
    trackPromise(derived);
    return derived;
  }

  function trackedCatch(onRejected) {
    return reflectApply(trackedThen, this, [undefined, onRejected]);
  }

  function trackedFinally(onFinally) {
    markHandled(this);
    var derived = reflectApply(nativeFinally, this, arguments);
    trackPromise(derived);
    return derived;
  }

  function trackedResolve(value) {
    // Preserve Promise.resolve(p) === p for native promises whose constructor
    // was re-pointed to TrackedPromise for await tracking; still attach tracking.
    if (value !== null && (typeof value === "object" || typeof value === "function")) {
      var isNativePromise = false;
      try { isNativePromise = value instanceof NativePromise; } catch (e) { isNativePromise = false; }
      if (isNativePromise) {
        trackPromise(value);
        return value;
      }
    }
    var promise = reflectApply(nativeResolve, NativePromise, [value]);
    trackPromise(promise);
    return promise;
  }

  function trackedReject(reason) {
    var promise = reflectApply(nativeReject, NativePromise, [reason]);
    trackPromise(promise);
    return promise;
  }

  function markArrayInputsHandled(iterable) {
    if (!NativePromise) return;
    var isArray = false;
    try {
      isArray = reflectApply(arrayIsArray, Array, [iterable]);
    } catch (e) {}
    if (!isArray) return;
    var length = 0;
    try { length = iterable.length; } catch (e2) { return; }
    if (typeof length !== "number" || length < 0 || length > 1024) return;
    for (var i = 0; i < length; i++) {
      try { markHandled(iterable[i]); } catch (e3) {}
    }
  }

  function trackedAll(iterable) {
    markArrayInputsHandled(iterable);
    var promise = reflectApply(nativeAll, NativePromise, [iterable]);
    trackPromise(promise);
    return promise;
  }

  function trackedRace(iterable) {
    markArrayInputsHandled(iterable);
    var promise = reflectApply(nativeRace, NativePromise, [iterable]);
    trackPromise(promise);
    return promise;
  }

  function trackedAllSettled(iterable) {
    markArrayInputsHandled(iterable);
    var promise = reflectApply(nativeAllSettled, NativePromise, [iterable]);
    trackPromise(promise);
    return promise;
  }

  function trackedAny(iterable) {
    markArrayInputsHandled(iterable);
    var promise = reflectApply(nativeAny, NativePromise, [iterable]);
    trackPromise(promise);
    return promise;
  }

  function TrackedPromise(executor) {
    if (this === undefined || this === null || !(this instanceof TrackedPromise)) {
      throw new NativeTypeError("Promise constructor cannot be invoked without 'new'");
    }
    var promise = new NativePromise(executor);
    trackPromise(promise);
    return promise;
  }
  if (NativePromise) {
    TrackedPromise.prototype = NativePromise.prototype;
    TrackedPromise.resolve = trackedResolve;
    TrackedPromise.reject = trackedReject;
    TrackedPromise.all = trackedAll;
    TrackedPromise.race = trackedRace;
    TrackedPromise.allSettled = trackedAllSettled;
    if (typeof nativeAny === "function") TrackedPromise.any = trackedAny;
    if (typeof nativeWithResolvers === "function") {
      TrackedPromise.withResolvers = function () {
        var result = reflectApply(nativeWithResolvers, NativePromise, []);
        trackPromise(result.promise);
        return result;
      };
    }
    try {
      NativePromise.prototype.then = trackedThen;
      NativePromise.prototype.catch = trackedCatch;
      NativePromise.prototype.finally = trackedFinally;
      // Make await / PromiseResolve go through the tracked then path instead of
      // returning the native promise by identity, so awaited promises are marked
      // handled and handled rejections never produce false unhandled errors.
      NativePromise.prototype.constructor = TrackedPromise;
    } catch (eProto) {}
    try {
      globalThis.Promise = TrackedPromise;
    } catch (eAssign) {
      try {
        defineProperty(globalThis, "Promise", { value: TrackedPromise, writable: true, configurable: true, enumerable: false });
      } catch (eDefine) {}
    }
  }

  function takeUnhandledRejection() {
    var out = emptyRecord();
    out.present = "false";
    out.count = "0";
    out.overflow = "0";
    var chosen = null;
    var storedUnhandled = 0;
    for (var i = 0; i < unhandledStates.length; i++) {
      var state = unhandledStates[i];
      if (state && !state.handled) {
        storedUnhandled += 1;
        if (!chosen) chosen = state;
      }
    }
    var overflowUnhandled = unhandledOverflowCount;
    var totalUnhandled = storedUnhandled + overflowUnhandled;
    out.count = clip(StringCtor(totalUnhandled), 16);
    out.overflow = clip(StringCtor(overflowUnhandled), 16);
    if (totalUnhandled > 0) {
      out.present = "true";
      if (chosen) {
        var record = chosen.record || emptyRecord();
        out.kind = clip(typeof record.kind === "string" ? record.kind : "unknown", 32);
        out.name = clip(typeof record.name === "string" ? record.name : "UncaughtValueError", 80);
        out.message = clip(typeof record.message === "string" ? record.message : "Unhandled promise rejection.", 1000);
        out.stack = clip(typeof record.stack === "string" ? record.stack : "", 1600);
      } else {
        // Capacity overflow with no stored unhandled record left: explicit,
        // bounded, non-success state. Never present this as a clean run.
        out.kind = "overflow";
        out.name = "UnhandledRejectionLimitError";
        out.message = clip(
          "Promise rejection tracking capacity exceeded; " + StringCtor(overflowUnhandled) +
          " unhandled rejection(s) beyond the " + StringCtor(MAX_UNHANDLED_RECORDS) +
          " inspected record(s) were not inspected and cannot be reported as success.",
          1000
        );
        out.stack = "";
      }
    }
    // Consume records so bounded storage is also released between inspections.
    unhandledStates.length = 0;
    unhandledOverflowCount = 0;
    return out;
  }

  return Object.freeze({
    createEvent: createEvent,
    inspectError: inspectValue,
    takeUnhandledRejection: takeUnhandledRejection
  });
})()
`;


