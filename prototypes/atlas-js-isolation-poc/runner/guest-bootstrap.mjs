// ATLAS JS ISOLATION POC 01 — trusted bootstrap evaluated inside the QuickJS
// context BEFORE learner code. It captures host bridge functions in closures,
// removes them from globalThis, and exposes only the small virtual DOM/console
// API. It never gets a reference to a host object: every bridge exchange uses
// primitive strings/numbers/booleans only.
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

  function Element(id) {
    elementIds.set(this, id);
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
        host.setText(elementIds.get(this), String(value));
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
      host.addListener(elementIds.get(this), String(type), handler);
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

  var documentObject = {};
  Object.defineProperties(documentObject, {
    querySelector: {
      enumerable: true,
      value: function querySelector(selector) {
        if (arguments.length !== 1) {
          throw new TypeError("document.querySelector expects exactly one selector argument.");
        }
        var id = host.query(String(selector));
        return id === null ? null : new Element(id);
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

  function createEvent(type, targetId) {
    var target = new Element(targetId);
    var defaultPrevented = false;
    return {
      type: type,
      target: target,
      currentTarget: target,
      get defaultPrevented() { return defaultPrevented; },
      preventDefault: function () { defaultPrevented = true; },
      stopPropagation: function () {}
    };
  }

  return Object.freeze({ createEvent: createEvent });
})()
`;
