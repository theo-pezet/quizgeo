// atlas-js-forms@1 — guest API evaluated inside QuickJS before learner code.
// Every exchange with the host is a primitive. The bridge functions are
// removed from globalThis; the learner sees only document and console.
export const FORMS_GUEST_CODE = String.raw`
(function () {
  "use strict";
  var op = globalThis.__atlas_forms_op, query = globalThis.__atlas_forms_query;
  var listen = globalThis.__atlas_forms_listen, log = globalThis.__atlas_forms_log;
  delete globalThis.__atlas_forms_op; delete globalThis.__atlas_forms_query;
  delete globalThis.__atlas_forms_listen; delete globalThis.__atlas_forms_log;
  // Present for a version 2 page only.
  var create = globalThis.__atlas_forms_create, append = globalThis.__atlas_forms_append;
  var clear = globalThis.__atlas_forms_clear, removeNode = globalThis.__atlas_forms_remove;
  delete globalThis.__atlas_forms_create; delete globalThis.__atlas_forms_append;
  delete globalThis.__atlas_forms_clear; delete globalThis.__atlas_forms_remove;
  var lists = typeof create === "function";
  // Present for a page with the access contract only.
  var active = globalThis.__atlas_forms_active;
  delete globalThis.__atlas_forms_active;
  var keys = typeof active === "function";

  // Captured before learner code, so later changes to globals cannot reach here.
  var freeze = Object.freeze, define = Object.defineProperty, descriptor = Object.getOwnPropertyDescriptor;
  var StringOf = String, apply = Reflect.apply, slice = StringOf.prototype.slice, split = StringOf.prototype.split, protoOf = Object.getPrototypeOf;
  var TypeErr = TypeError, Err = Error;
  var refs = new WeakMap(), refGet = WeakMap.prototype.get, refSet = WeakMap.prototype.set;
  var cache = Object.create(null);
  var errorTypes = [[Error.prototype, "Error"], [TypeError.prototype, "TypeError"], [ReferenceError.prototype, "ReferenceError"], [SyntaxError.prototype, "SyntaxError"], [RangeError.prototype, "RangeError"], [InternalError.prototype, "InternalError"]];

  function refOf(element) {
    var ref = apply(refGet, refs, [element]);
    if (typeof ref !== "string") throw new TypeErr("This is not a page element.");
    return ref;
  }
  function unsupported(api, hint) {
    var error = new Err(api + " is not available in this workspace. " + hint);
    error.name = "UnsupportedApiError";
    return error;
  }

  // The functions already given to each element: the same one twice counts once.
  var heard = new WeakMap();

  function Element(ref) {
    apply(refSet, refs, [this, ref]);
    apply(refSet, heard, [this, new WeakMap()]);
    define(this, "classList", { enumerable: true, value: freeze({
      add: function (name) { op(ref, "classAdd", StringOf(name)); },
      remove: function (name) { op(ref, "classRemove", StringOf(name)); },
      contains: function (name) { return op(ref, "classContains", StringOf(name)); },
      toggle: function (name, force) {
        var key = StringOf(name);
        var on = arguments.length > 1 ? !!force : !op(ref, "classContains", key);
        op(ref, on ? "classAdd" : "classRemove", key);
        return on;
      }
    }) });
    freeze(this);
  }
  // One wrapper per element, so event.target === emailField works as in a browser.
  function wrap(ref) {
    return cache[ref] || (cache[ref] = new Element(ref));
  }
  function property(name, read, write, convert) {
    define(Element.prototype, name, {
      enumerable: true,
      get: function () { return op(refOf(this), read); },
      set: write ? function (value) { op(refOf(this), write, convert(value)); } : function () { throw new TypeErr(name + " is read-only here."); }
    });
  }
  function toText(value) { return value === null ? "" : StringOf(value); }
  function toFlag(value) { return !!value; }
  property("textContent", "text", "setText", toText);
  property("value", "value", "setValue", toText);
  property("checked", "checked", "setChecked", toFlag);
  property("disabled", "disabled", "setDisabled", toFlag);
  property("id", "id");
  property("name", "name");
  property("tagName", "tagName");
  property("nodeName", "tagName");
  function method(name, value) { define(Element.prototype, name, { value: value }); }
  method("addEventListener", function (type, handler) {
    if (typeof handler !== "function") throw new TypeErr("addEventListener needs a function as its second argument. Pass the function itself, without parentheses.");
    // The third argument was ignored: a function for one click ran at each click.
    var once = arguments.length > 2 && arguments[2] !== null && typeof arguments[2] === "object" && !!arguments[2].once, done = false;
    var ref = refOf(this), kind = StringOf(type), given = apply(refGet, heard, [this]);
    var kinds = apply(refGet, given, [handler]);
    if (!kinds) apply(refSet, given, [handler, kinds = Object.create(null)]);
    if (kinds[kind]) return;
    listen(ref, kind, !once ? handler : function (event) {
      if (done) return;
      done = true;
      kinds[kind] = false;
      apply(handler, this, [event]);
    });
    kinds[kind] = true;
  });
  method("focus", function () { op(refOf(this), "focus"); });
  method("getAttribute", function (name) { return op(refOf(this), "getAttribute", StringOf(name)); });
  method("setAttribute", function (name, value) { op(refOf(this), "setAttribute", StringOf(name), StringOf(value)); });
  method("removeAttribute", function (name) { op(refOf(this), "setAttribute", StringOf(name), null); });
  function blocked(name, hint) {
    define(Element.prototype, name, { get: function () { throw unsupported(name, hint); }, set: function () { throw unsupported(name, hint); } });
  }
  function group(names, hint) { return apply(split, names, [" "]).map(function (name) { return [name, hint]; }); }
  blocked("innerHTML", "Use textContent: it never turns a customer's text into HTML.");
  blocked("outerHTML", "Use textContent.");
  blocked("style", "Use classList and the classes listed in the brief.");
  blocked("removeEventListener", "Listeners are cleared on every run.");
  if (lists) {
    // An element is moved; anything else becomes text, never HTML.
    var put = function (parent, child) {
      var ref = child !== null && typeof child === "object" ? apply(refGet, refs, [child]) : undefined;
      if (typeof ref === "string") append(parent, ref, null);
      else if (child === null || (typeof child !== "object" && typeof child !== "function" && typeof child !== "undefined")) append(parent, null, StringOf(child));
      else throw new TypeErr("append needs an element or a text.");
    };
    method("append", function () { var i, ref = refOf(this); for (i = 0; i < arguments.length; i++) put(ref, arguments[i]); });
    method("appendChild", function (child) { if (child === null || typeof child !== "object") throw new TypeErr("appendChild needs an element. Use append for a text."); put(refOf(this), child); return child; });
    method("replaceChildren", function () { var i, ref = refOf(this); clear(ref); for (i = 0; i < arguments.length; i++) put(ref, arguments[i]); });
    method("remove", function () { removeNode(refOf(this)); });
    blocked("className", "Use classList.add('name').");
    blocked("children", "Rebuild the list from your data instead of reading it back.");
    blocked("insertBefore", "Rebuild the list in the right order with replaceChildren and append.");
  } else {
    blocked("appendChild", "The page structure is fixed; change text, values and classes.");
    blocked("remove", "The page structure is fixed; change text, values and classes.");
  }
  if (keys) {
    property("hidden", "hidden", "setHidden", toFlag);
    blocked("tabIndex", "Use setAttribute('tabindex', '-1').");
    blocked("ariaExpanded", "Use setAttribute('aria-expanded', 'true').");
    blocked("ariaSelected", "Use setAttribute('aria-selected', 'true').");
    blocked("ariaPressed", "Use setAttribute('aria-pressed', 'true').");
    blocked("ariaLabel", "Use setAttribute('aria-label', 'Remove Oak lamp').");
    blocked("onkeydown", "Use addEventListener('keydown', yourFunction).");
    blocked("blur", "Move the focus to a useful place with focus().");
    blocked("toggleAttribute", "Use the hidden property, or setAttribute with 'true' or 'false'.");
    blocked("showModal", "Use dialog.hidden = false, then focus() on a button.");
    blocked("contains", "Compare document.activeElement with the elements you know.");
    blocked("closest", "Keep the elements you need in variables.");
  }
  blocked("reset", "Set each value yourself.");
  blocked("submit", "Listen for the submit event instead.");
  blocked("elements", "Read each field with document.querySelector.");
  // Common names that would otherwise be undefined, or fail without a reason.
  [
    ["innerText", "Use textContent."],
    ["insertAdjacentHTML", "Use textContent: it never turns a customer's text into HTML."],
    ["querySelectorAll", "Use document.querySelector('#id')."],
    ["onclick", "Use addEventListener('click', yourFunction)."],
    ["onsubmit", "Use addEventListener('submit', yourFunction)."],
    ["oninput", "Use addEventListener('input', yourFunction)."],
    ["onchange", "Use addEventListener('change', yourFunction)."],
    ["firstChild", lists ? "To empty an element, use replaceChildren()." : "Use document.querySelector('#id')."],
    ["childNodes", lists ? "Rebuild the list from your data instead of reading it back." : "Use document.querySelector('#id')."]
  ].concat(
    // In a browser these exist. Here they were undefined, without a word, and a
    // right program gave a wrong page: “if (event.target.closest)”, “line.dataset.id”.
    group("closest matches contains", "Compare the element with one that you know, or read its tagName."),
    group("dataset", "Keep the data in your program, and use it in the function of the button."),
    group("parentElement parentNode children firstElementChild lastElementChild nextElementSibling previousElementSibling childElementCount lastChild nextSibling previousSibling offsetParent", lists ? "Keep in a variable the elements that you create." : "Use document.querySelector('#id')."),
    group("querySelector getElementsByTagName getElementsByClassName", "Use document.querySelector('#id')."),
    group("hidden tabIndex", "On this page, change the text or the classes."),
    group("hasAttribute toggleAttribute", "Use getAttribute, and compare with null."),
    group("className", "Use classList.add('name')."),
    group("appendChild append prepend before after insertBefore replaceChildren replaceChild removeChild replaceWith cloneNode insertAdjacentElement insertAdjacentText remove", lists ? "Use append, replaceChildren and remove." : "The page structure is fixed; change text, values and classes."),
    group("type min max step required placeholder readOnly title htmlFor role", "It is written in the page and does not change: use the value that you read there."),
    group("options selectedIndex selectedOptions defaultValue defaultChecked", "Read value: it is the choice of the visitor."),
    group("valueAsNumber", "Use Number(field.value)."),
    group("valueAsDate", "Read value: it is a text."),
    group("form labels", "Use document.querySelector('#id')."),
    group("checkValidity reportValidity setCustomValidity validity validationMessage willValidate", "Check the value yourself, then write the error in the page."),
    group("requestSubmit click dispatchEvent", "Call your own function instead."),
    group("blur select setSelectionRange scrollIntoView scrollTo", "Use focus()."),
    group("onfocus onblur onkeydown onkeyup onkeypress", "Use addEventListener.")
  ).forEach(function (one) { if (!descriptor(Element.prototype, one[0])) blocked(one[0], one[1]); });
  freeze(Element.prototype);

  var page = {};
  define(page, "querySelector", { enumerable: true, value: function (selector) {
    var ref = query(StringOf(selector));
    return ref === null ? null : wrap(ref);
  } });
  define(page, "getElementById", { enumerable: true, value: function (id) {
    var ref = query("#" + StringOf(id));
    return ref === null ? null : wrap(ref);
  } });
  if (lists) define(page, "createElement", { enumerable: true, value: function (tag) { return wrap(create(StringOf(tag))); } });
  (lists ? ["querySelectorAll", "addEventListener", "forms"] : ["querySelectorAll", "createElement", "addEventListener", "forms"]).forEach(function (name) {
    define(page, name, { get: function () { throw unsupported("document." + name, keys && name === "addEventListener" ? "Listen on the element that contains the buttons: a key press goes up to its parents." : "Use document.querySelector('#id')."); } });
  });
  [["body", "Use document.querySelector('main')."], ["documentElement", "Use document.querySelector('main')."], ["head", "This page only has a <main>."], ["title", "Change the text of the <h1> instead."],
    ["getElementsByTagName", "Use document.querySelector('#id')."], ["getElementsByClassName", "Use document.querySelector('.name')."], ["getElementsByName", "Use document.querySelector('#id')."],
    ["createTextNode", lists ? "append takes a text too: line.append('Oak lamp')." : "Use textContent."], ["createDocumentFragment", lists ? "Use append with several elements: list.append(first, second)." : "Use textContent."],
    ["removeEventListener", "Listeners are cleared on every run."]
  ].forEach(function (one) { define(page, one[0], { get: function () { throw unsupported("document." + one[0], one[1]); }, set: function () { throw unsupported("document." + one[0], one[1]); } }); });
  if (keys) define(page, "activeElement", { enumerable: true, get: function () { var ref = active(); return ref === null ? null : wrap(ref); } });
  define(globalThis, "document", { value: freeze(page), enumerable: true });
  function show() { apply(log, null, arguments); }
  define(globalThis, "console", { value: freeze({ log: show, info: show, warn: show, error: show, debug: show, table: show }), enumerable: true });

  // Runs one listener. Returns "p" (default prevented), "s" (stopped), "ps" or "".
  function dispatch(handler, type, targetRef, currentRef, alreadyPrevented, key) {
    var prevented = alreadyPrevented, stopped = false, target = wrap(targetRef), current = wrap(currentRef);
    var event = {
      type: type, target: target, currentTarget: current,
      get defaultPrevented() { return prevented; },
      preventDefault: function () { prevented = true; },
      stopPropagation: function () { stopped = true; }
    };
    if (typeof key === "string") define(event, "key", { enumerable: true, value: key });
    freeze(event);
    apply(handler, current, [event]);
    return (prevented ? "p" : "") + (stopped ? "s" : "");
  }

  // Bounded description of a thrown value: own data properties only, no getter,
  // no toString, no traversal.
  function describe(value) {
    var out = { name: "", message: "", stack: "" }, keys = ["name", "message", "stack"], i, d, proto;
    try {
      if (value === null || (typeof value !== "object" && typeof value !== "function")) {
        out.name = "UncaughtValueError";
        out.message = "Uncaught " + (value === null ? "null" : typeof value) + (typeof value === "string" ? ": " + apply(slice, value, [0, 200]) : " value");
        return out;
      }
      for (i = 0; i < keys.length; i++) {
        d = descriptor(value, keys[i]);
        if (d && typeof d.value === "string") out[keys[i]] = apply(slice, d.value, [0, 1600]);
      }
      if (!out.name) {
        proto = protoOf(value);
        for (i = 0; i < errorTypes.length; i++) if (errorTypes[i][0] === proto) out.name = errorTypes[i][1];
      }
    } catch (e) {}
    return out;
  }
  function forget(ref) { delete cache[ref]; }
  return freeze({ dispatch: dispatch, describe: describe, forget: forget });
})()
`;

// Where QuickJS and the browsers answer differently, without a word: guest code
// evaluated in the isolated context, before the bootstrap and learner code. It
// only replaces built-ins of that context. It adds no global, no bridge
// and no access: the host is never called from here.
//
// - sort, toSorted: same steps as Chrome below 64 items, so that a function which never
//   answers 0 gives the same order there. A function that answers true or false
//   “works” in QuickJS and does nothing in Chrome: it stops with an explanation.
// - localeCompare: letters first, then accents, then capitals. QuickJS compares
//   the numbers of the characters, and puts “Zebra” before “apple”.
// - Number toLocaleString: QuickJS returns the number unchanged. Refused.
export const BROWSER_RULES_CODE = String.raw`
(function () {
  "use strict";
  var apply = Reflect.apply, define = Object.defineProperty, TypeErr = TypeError, Err = Error, StringOf = String, NumberOf = Number;
  var list = Array.prototype, words = String.prototype;
  var nativeSort = list.sort, nativeToSorted = list.toSorted, normalize = words.normalize, lower = words.toLowerCase, upper = words.toUpperCase, codeAt = words.charCodeAt, indexOf = words.indexOf;
  function replace(owner, name, value) { define(owner, name, { value: value, writable: true, configurable: true, enumerable: false }); }

  function checked(order) {
    return function (a, b) {
      var answer = order(a, b);
      if (answer === true || answer === false)
        throw new TypeErr("The function given to sort must return a number, not true or false. For numbers: a.price - b.price. With > or <, Chrome leaves the list as it was.");
      return answer;
    };
  }
  // Chrome: find the run at the start, then insert each item in its place.
  function chromeSort(items, order) {
    var n = items.length, i, k, x;
    if (n < 2) return;
    function before(a, b) { return NumberOf(order(a, b)) < 0; }
    var down = before(items[1], items[0]), run = 2;
    while (run < n && before(items[run], items[run - 1]) === down) run++;
    if (down) for (i = 0, k = run - 1; i < k; i++, k--) { x = items[i]; items[i] = items[k]; items[k] = x; }
    for (i = run; i < n; i++) {
      var left = 0, right = i, item = items[i];
      while (left < right) {
        var middle = left + ((right - left) >> 1);
        if (before(item, items[middle])) right = middle; else left = middle + 1;
      }
      for (k = i; k > left; k--) items[k] = items[k - 1];
      items[left] = item;
    }
  }
  function sort(order) {
    if (typeof order !== "function") return apply(nativeSort, this, [order]);
    var rule = checked(order), n = Array.isArray(this) ? this.length : 64, i;
    if (n >= 64) return apply(nativeSort, this, [rule]);
    var items = [], empty = 0;
    for (i = 0; i < n; i++) if (!(i in this)) return apply(nativeSort, this, [rule]);
    // define, not assign: learner code may have changed Array.prototype.
    for (i = 0; i < n; i++) if (this[i] === undefined) empty++; else define(items, items.length, { value: this[i], writable: true, enumerable: true, configurable: true });
    chromeSort(items, rule);
    for (i = 0; i < n; i++) this[i] = i < items.length ? items[i] : undefined;
    return this;
  }
  replace(list, "sort", sort);
  if (nativeToSorted) replace(list, "toSorted", function toSorted(order) {
    var copy = apply(nativeToSorted, this, [function () { return 0; }]); // a copy, in the same order
    return apply(sort, copy, [order]);
  });

  var SIGNS = "_-,;:!?.'\"()[]{}@*/\\&#%\u0060^+<=>|~$";
  var DOUBLE = Object.assign(Object.create(null), { "\u00df": "ss", "\u00e6": "ae", "\u0153": "oe", "\u00f8": "o" });
  // [letters, accents, capitals] of a text, each as a list of numbers.
  function parts(text, numeric) {
    var plain = apply(normalize, text, ["NFD"]), base = [], accents = [], capitals = [], i, k;
    function add(a, value) { define(a, a.length, { value: value, writable: true, enumerable: true, configurable: true }); }
    for (i = 0; i < plain.length; i++) {
      var code = apply(codeAt, plain, [i]);
      if (code >= 0x300 && code <= 0x36f) { if (accents.length) accents[accents.length - 1] = accents[accents.length - 1] * 128 + (code === 0x300 ? 2 : code === 0x301 ? 1 : code - 0x2ff); continue; }
      var small = apply(lower, plain[i], []), letters = DOUBLE[small] || small;
      if (code >= 48 && code <= 57) {
        // A whole number: its length first, then its digits. A long order number
        // turned into one value would lose its last digits.
        var end = i + 1, first = i;
        if (numeric) while (end < plain.length && plain[end] >= "0" && plain[end] <= "9") end++;
        while (first < end - 1 && plain[first] === "0") first++;
        if (numeric) { add(base, 1000 + (end - first) / 1e5); add(accents, 0); add(capitals, 0); }
        for (k = first; k < end; k++) { add(base, 1000 + apply(codeAt, plain, [k]) - 48); add(accents, 0); add(capitals, 0); }
        i = end - 1;
        continue;
      }
      for (k = 0; k < letters.length; k++) {
        var c = apply(codeAt, letters, [k]), sign = apply(indexOf, SIGNS, [letters[k]]);
        add(base, c <= 32 || c === 160 ? 1 : sign >= 0 ? 10 + sign : apply(lower, letters[k], []) !== apply(upper, letters[k], []) ? 2000 + c : 100 + c / 1e3);
        add(accents, letters === small ? 0 : 1); add(capitals, small === plain[i] ? 0 : 1);
      }
    }
    return [base, accents, capitals];
  }
  function compare(a, b) {
    for (var i = 0; i < a.length && i < b.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
    return a.length === b.length ? 0 : a.length < b.length ? -1 : 1;
  }
  replace(words, "localeCompare", function localeCompare(other, locales, options) {
    if (this === undefined || this === null) throw new TypeErr("localeCompare needs a text.");
    var how = options ? options.sensitivity : undefined, numeric = options ? options.numeric === true : false;
    var mine = parts(StringOf(this), numeric), theirs = parts(StringOf(other), numeric);
    return compare(mine[0], theirs[0]) || (how === "base" || how === "case" ? 0 : compare(mine[1], theirs[1])) || (how === "base" || how === "accent" ? 0 : compare(mine[2], theirs[2]));
  });

  replace(NumberOf.prototype, "toLocaleString", function toLocaleString() {
    var error = new Err("toLocaleString is not available in this workspace. It follows the country of each visitor. Use toFixed(2) for a price.");
    error.name = "UnsupportedApiError";
    throw error;
  });
})();
`;
