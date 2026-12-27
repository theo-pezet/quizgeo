// atlas-js-forms@1, @2 and atlas-js-forms-access@1 — virtual document with form controls (Worker side).
// Built from a validated tree; never touches a real DOM. Node references given
// to the guest are opaque "_nN" tokens, never HTML ids.
import { FORMS_BUTTON_STATES, FORMS_CREATE_TAGS, FORMS_LIMITS, FORMS_LIST_LIMITS, formsHasKeys, formsHasLists, isFormsClass, isFormsLabel, sanitizeFormValue } from "/shared/forms-protocol.mjs";

export function formsError(name, message) {
  return Object.assign(new Error(message), { name });
}

const CONTROLS = new Set(["input", "select", "button"]);
const ACCESS = new Set([...FORMS_BUTTON_STATES, "aria-label", "tabindex"]);

export function createFormsDom(document) {
  const lists = formsHasLists(document.contract);
  const keys = formsHasKeys(document.contract);
  const refs = new Map();
  let created = 0; // by the learner, during this step
  let serial = 0;
  let stepNumber = 0;
  let focused = null;

  function build(raw, parent) {
    if (raw.type === "text") return { text: raw.text, parent };
    const { id = null, class: classNames, value, checked, disabled, selected, "aria-invalid": invalid, ...attrs } = raw.attrs;
    const node = { ref: `_n${refs.size + 1}`, tag: raw.tag, id, classes: classNames ? classNames.split(" ") : [], attrs, parent, children: [] };
    refs.set(node.ref, node);
    node.children = raw.children.map((child) => build(child, node));
    if (CONTROLS.has(node.tag)) {
      node.disabled = disabled !== undefined;
      node.invalid = invalid ?? null;
    }
    if (node.tag === "option") Object.assign(node, { value, selected: selected !== undefined });
    if (node.tag === "input") {
      node.checked = checked !== undefined;
      node.value = value ?? (attrs.type === "checkbox" ? "on" : "");
    }
    // Like a browser: with no selected option, the first one is selected.
    if (node.tag === "select" && !node.children.some((o) => o.selected)) node.children[0].selected = true;
    return node;
  }
  const root = { children: [] };
  root.children = document.nodes.map((raw) => build(raw, root));

  function find(match, node = root) {
    for (const child of node.children) {
      if (child.tag === undefined) continue;
      if (match(child)) return child;
      const inside = find(match, child);
      if (inside) return inside;
    }
    return null;
  }
  const byId = (id) => find((n) => n.id === id);
  const get = (ref) => refs.get(ref) ?? (() => { throw formsError("UnknownElementError", "This element left the page long ago. Create it again, or run your code again."); })();
  const attached = (node) => { let n = node; while (n.parent) n = n.parent; return n === root; };
  const text = (node) => (node.tag === undefined ? node.text : node.children.map(text).join(""));
  const isText = (node) => node.tag === "input" && node.attrs.type !== "checkbox";
  const valueOf = (node) => (node.tag === "select" ? node.children.find((o) => o.selected)?.value ?? "" : node.tag === "input" || node.tag === "option" ? node.value : null);

  // ---- Access contract: what is hidden cannot be used, and the focus can be lost --
  const isHidden = (node) => { for (let n = node; n?.tag; n = n.parent) if (n.attrs.hidden !== undefined) return true; return false; };
  const focusable = (node) => attached(node) && !node.disabled && (CONTROLS.has(node.tag) || (keys && node.attrs.tabindex !== undefined)) && !(keys && isHidden(node));
  const dropFocus = () => { if (focused && !focusable(focused)) focused = null; };
  function setAccess(node, name, value) {
    if (value === null) { delete node.attrs[name]; dropFocus(); return; }
    if (name === "tabindex") {
      if (value !== "0" && value !== "-1") throw formsError("TypeError", 'tabindex must be "0" or "-1" here. A higher number would change the order of the whole page.');
    } else if (name === "aria-label") {
      if (!isFormsLabel(value)) throw formsError("TypeError", "aria-label needs a short text.");
    } else {
      if (node.tag !== "button") throw formsError("TypeError", `${name} belongs on the button, not on <${node.tag}>.`);
      if (value !== "true" && value !== "false") throw formsError("TypeError", `${name} must be "true" or "false".`);
    }
    node.attrs[name] = value;
  }
  // Where Tab goes: the next usable control in the order of the page. With no
  // focus, it starts again from the top (or from the end for Shift+Tab).
  function move(back) {
    const all = [];
    const visit = (node) => { for (const child of node.children) if (child.tag) { if (focusable(child) && child.attrs.tabindex !== "-1") all.push(child); visit(child); } };
    visit(root);
    if (focused && !all.includes(focused)) { // on a tabindex="-1" element: leave from its place
      const order = [];
      const list = (node) => { for (const child of node.children) if (child.tag) { order.push(child); list(child); } };
      list(root);
      const here = order.indexOf(focused);
      focused = (back ? all.filter((n) => order.indexOf(n) < here).at(-1) : all.find((n) => order.indexOf(n) > here)) ?? null;
    } else focused = all[focused ? all.indexOf(focused) + (back ? -1 : 1) : back ? all.length - 1 : 0] ?? null;
  }
  const nameOf = (node) => (node.attrs["aria-label"] ?? label(node)).slice(0, FORMS_LIST_LIMITS.itemChars);

  function setValue(node, value) {
    if (node.tag === "select") for (const option of node.children) option.selected = option.value === value;
    else if (node.tag === "input") node.value = isText(node) ? sanitizeFormValue(node.attrs.type, value) : value.slice(0, FORMS_LIMITS.valueChars);
    else throw formsError("TypeError", `<${node.tag}> has no value to set. Use textContent for text.`);
  }

  function query(selector) {
    const m = /^([A-Za-z][A-Za-z0-9]*)?(?:#([A-Za-z_][A-Za-z0-9_-]*))?(?:\.([A-Za-z_][A-Za-z0-9_-]*))?$/.exec(selector.trim());
    if (!m || !m[0]) throw formsError("UnsupportedSelectorError", "Unsupported selector. Use #id, .class, tag, tag#id or tag.class.");
    const tag = m[1]?.toLowerCase();
    return find((n) => (!tag || n.tag === tag) && (!m[2] || n.id === m[2]) && (!m[3] || n.classes.includes(m[3])))?.ref ?? null;
  }

  function setText(node, value) {
    if (value.length > FORMS_LIMITS.textChars) throw formsError("DomLimitError", `textContent exceeds the ${FORMS_LIMITS.textChars} character limit.`);
    if (["input", "select", "form", "fieldset", "script"].includes(node.tag)) throw formsError("TypeError", `Setting textContent on <${node.tag}> is not supported here${node.tag === "input" || node.tag === "select" ? "; use value" : ""}.`);
    // Children are replaced as in a real DOM: earlier references stay usable but detached.
    for (const child of node.children) child.parent = null;
    node.children = value ? [{ text: value, parent: node }] : [];
    if (focused && !attached(focused)) focused = null;
  }

  // ---- Version 2: elements made by the learner ----------------------------

  function create(tag) {
    const name = tag.toLowerCase();
    if (!FORMS_CREATE_TAGS.includes(name)) throw formsError("UnsupportedApiError", `<${name.slice(0, 20)}> cannot be created in this workspace. Use ${FORMS_CREATE_TAGS.join(", ")}.`);
    created++;
    const node = { ref: `_c${++serial}`, seen: stepNumber, tag: name, id: null, classes: [], attrs: name === "button" ? { type: "button" } : {}, parent: null, children: [] };
    if (name === "button") Object.assign(node, { disabled: false, invalid: null });
    refs.set(node.ref, node);
    return node.ref;
  }
  // Redrawing a list leaves its old lines behind. A new step forgets the ones
  // that left the page several steps ago, only when many have piled up: a
  // program that keeps its lines and puts them back never creates that many.
  function beginStep() {
    created = 0;
    stepNumber++;
    if (!lists) return [];
    const mark = (node) => { if (node.tag) { node.seen = stepNumber; node.children.forEach(mark); } };
    root.children.forEach(mark);
    const made = [...refs.values()].filter((node) => node.ref.startsWith("_c"));
    if (made.length <= FORMS_LIST_LIMITS.kept) return [];
    const old = made.filter((node) => node.seen < stepNumber - 5).map((node) => node.ref);
    old.forEach((ref) => refs.delete(ref));
    return old;
  }
  const HOLDERS = new Set(["main", "section", "div", "header", "ul", "ol", "li", "p", "h1", "h2", "h3", "span", "strong", "em", "button"]);
  function detach(node) {
    if (node.parent) node.parent.children = node.parent.children.filter((c) => c !== node);
    node.parent = null;
    if (focused && !attached(focused)) focused = null;
  }
  function append(ref, childRef, value) {
    const node = get(ref);
    if (!HOLDERS.has(node.tag)) throw formsError("TypeError", `Nothing can be added to <${node.tag}> here.`);
    const child = childRef === null ? { text: value, parent: null } : get(childRef);
    if ((node.tag === "ul" || node.tag === "ol") && child.tag !== "li") throw formsError("TypeError", `<${node.tag}> can only hold <li> elements. Create an "li" and append it.`);
    if (child.tag === undefined) {
      if (value.length > FORMS_LIMITS.textChars) throw formsError("DomLimitError", `Text exceeds the ${FORMS_LIMITS.textChars} character limit.`);
      if (!value) return;
    } else {
      for (let n = node; n; n = n.parent) if (n === child) throw formsError("HierarchyRequestError", "An element cannot be put inside itself.");
      detach(child);
    }
    child.parent = node;
    node.children.push(child);
  }
  function clear(ref) {
    const node = get(ref);
    if (!HOLDERS.has(node.tag)) throw formsError("TypeError", `<${node.tag}> cannot be emptied here.`);
    for (const child of node.children) child.parent = null;
    node.children = [];
    if (focused && !attached(focused)) focused = null;
  }

  const label = (node) => text(node).replace(/\s+/g, " ").trim();
  // An item's own words: its buttons are observed by pressing them.
  const words = (node) => (node.tag === undefined ? node.text : node.tag === "button" ? " " : node.children.map(words).join(""));
  const itemsOf = (node) => (node.tag === "ul" || node.tag === "ol" ? node.children.filter((c) => c.tag).slice(0, FORMS_LIST_LIMITS.items).map((c) => words(c).replace(/\s+/g, " ").trim().slice(0, FORMS_LIST_LIMITS.itemChars)) : null);
  function buttonIn(listId, position, name) {
    const item = byId(listId)?.children.filter((c) => c.tag)[position - 1];
    return item ? find((n) => n.tag === "button" && label(n) === name, item) : null;
  }

  // Every guest property goes through this one table. Returns a string,
  // a boolean, null or undefined.
  function op(ref, name, arg, arg2) {
    const node = get(ref);
    const control = CONTROLS.has(node.tag);
    switch (name) {
      case "text": return text(node);
      case "setText": return setText(node, arg);
      case "id": return node.id ?? "";
      case "name": return node.attrs.name ?? "";
      case "tagName": return node.tag.toUpperCase();
      case "value": return valueOf(node) ?? undefined;
      case "setValue": return setValue(node, arg);
      case "checked": return node.tag === "input" ? node.checked : undefined;
      case "setChecked":
        if (node.tag !== "input" || isText(node)) throw formsError("TypeError", "checked can only be set on a checkbox.");
        node.checked = arg;
        return undefined;
      case "disabled": return control ? node.disabled : undefined;
      case "setDisabled":
        if (!control) throw formsError("TypeError", `disabled can only be set on an input, a select or a button, not on <${node.tag}>.`);
        node.disabled = arg;
        if (arg && focused === node) focused = null;
        return undefined;
      case "focus":
        if (focusable(node)) focused = node;
        return undefined;
      case "hidden": return keys ? node.attrs.hidden !== undefined : undefined;
      case "setHidden":
        if (node.tag === "main") throw formsError("TypeError", "The main part of the page cannot be hidden.");
        if (arg) node.attrs.hidden = "";
        else delete node.attrs.hidden;
        dropFocus();
        return undefined;
      case "getAttribute":
        if (keys && ACCESS.has(arg)) return node.attrs[arg] ?? null;
        if (arg !== "aria-invalid") throw formsError("UnsupportedApiError", 'Only the "aria-invalid" attribute is available here. Use value, checked, disabled, textContent or classList.');
        return control ? node.invalid : null;
      case "setAttribute":
        if (keys && arg === "hidden") throw formsError("UnsupportedApiError", "Use the hidden property: panel.hidden = true or panel.hidden = false.");
        if (keys && ACCESS.has(arg)) return setAccess(node, arg, arg2);
        if (keys && arg !== "aria-invalid") throw formsError("UnsupportedApiError", `The attributes available here are ${[...ACCESS].join(", ")} and aria-invalid.`);
        if (arg !== "aria-invalid") throw formsError("UnsupportedApiError", 'Only the "aria-invalid" attribute can be set here. Use value, checked, disabled, textContent or classList.');
        if (!control) throw formsError("TypeError", "aria-invalid belongs on the form control, not on another element.");
        if (arg2 !== null && arg2 !== "true" && arg2 !== "false") throw formsError("TypeError", 'aria-invalid must be "true" or "false".');
        node.invalid = arg2;
        return undefined;
      case "classContains": return node.classes.includes(arg);
      case "classAdd":
      case "classRemove":
        if (!isFormsClass(arg)) throw formsError("TypeError", "Invalid class name.");
        node.classes = node.classes.filter((c) => c !== arg);
        if (name === "classAdd") {
          if (node.classes.length >= FORMS_LIMITS.classes) throw formsError("DomLimitError", `An element can hold ${FORMS_LIMITS.classes} classes.`);
          node.classes.push(arg);
        }
        return undefined;
      default: throw formsError("RunnerError", "Unknown element operation.");
    }
  }

  // Ancestor chain for bubbling, computed before any listener runs.
  function path(node) {
    const list = [];
    for (let n = node; n?.tag; n = n.parent) list.push(n.ref);
    return list;
  }

  function reading(id) {
    const node = byId(id);
    if (!node) return { id, exists: false, text: "", classes: [], value: null, checked: null, disabled: null, invalid: null, focused: false, ...(lists ? { items: null } : {}), ...(keys ? { hidden: null, expanded: null, selected: null, pressed: null, tabindex: null, label: null, within: null } : {}) };
    const control = CONTROLS.has(node.tag);
    return {
      id, exists: true,
      text: text(node).slice(0, FORMS_LIMITS.readingTextChars),
      classes: [...node.classes],
      value: node.tag === "option" ? null : valueOf(node),
      checked: node.tag === "input" && !isText(node) ? node.checked : null,
      disabled: control ? node.disabled : null,
      invalid: control ? node.invalid : null,
      focused: focused === node,
      ...(lists ? { items: itemsOf(node) } : {}),
      ...(keys ? {
        hidden: isHidden(node),
        expanded: node.attrs["aria-expanded"] ?? null, selected: node.attrs["aria-selected"] ?? null, pressed: node.attrs["aria-pressed"] ?? null,
        tabindex: node.attrs.tabindex ?? null, label: node.attrs["aria-label"] ?? null,
        within: focused && focused !== node && find((n) => n === focused, node) ? nameOf(focused) : null,
      } : {}),
    };
  }

  function serialize(node) {
    if (node.tag === undefined) return { type: "text", text: node.text };
    const attrs = { ...node.attrs };
    if (node.id) attrs.id = node.id;
    else if (lists && node.tag === "button") attrs["data-ref"] = node.ref;
    if (node.classes.length) attrs.class = node.classes.join(" ");
    if (node.disabled) attrs.disabled = "";
    if (node.invalid) attrs["aria-invalid"] = node.invalid;
    if (node.tag === "input" || node.tag === "option") attrs.value = node.value;
    if (node.tag === "input" && !isText(node) && node.checked) attrs.checked = "";
    if (node.tag === "option" && node.selected) attrs.selected = "";
    return { type: "element", tag: node.tag, attrs, children: node.children.filter((c) => c.tag !== "script").map(serialize) };
  }

  return {
    lists, beginStep, create, append,
    tooMany: () => created >= FORMS_LIST_LIMITS.created, clear, buttonIn,
    keys, move, hiddenNode: isHidden, focusedNode: () => focused, activeRef: () => focused?.ref ?? null,
    byRef: (ref) => { const node = refs.get(ref); return node && attached(node) ? node : null; },
    remove: (ref) => { const node = get(ref); if (node.tag === "main") throw formsError("TypeError", "The main part of the page cannot be removed."); detach(node); },
    query, op, byId, setValue, path, reading, isText,
    formOf(node) { let n = node; while (n && n.tag !== "form") n = n.parent; return n?.tag === "form" ? n : null; },
    submitButton: (form) => find((n) => n.tag === "button" && n.attrs.type === "submit", form),
    snapshot: () => ({ contract: document.contract, nodes: root.children.filter((c) => c.tag !== "script").map(serialize) }),
    focus: () => (focused && attached(focused) ? focused.id ?? (keys ? focused.ref : null) : null),
  };
}
