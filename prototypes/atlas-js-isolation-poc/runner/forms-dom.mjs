// atlas-js-forms@1 — virtual document with form controls (Worker side).
// Built from a validated tree; never touches a real DOM. Node references given
// to the guest are opaque "_nN" tokens, never HTML ids.
import { FORMS_CONTRACT, FORMS_LIMITS, isFormsClass, sanitizeFormValue } from "/shared/forms-protocol.mjs";

export function formsError(name, message) {
  return Object.assign(new Error(message), { name });
}

const CONTROLS = new Set(["input", "select", "button"]);

export function createFormsDom(document) {
  const refs = new Map();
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
  const get = (ref) => refs.get(ref) ?? (() => { throw formsError("UnknownElementError", "Unknown element. Run your code again."); })();
  const attached = (node) => { let n = node; while (n.parent) n = n.parent; return n === root; };
  const text = (node) => (node.tag === undefined ? node.text : node.children.map(text).join(""));
  const isText = (node) => node.tag === "input" && node.attrs.type !== "checkbox";
  const valueOf = (node) => (node.tag === "select" ? node.children.find((o) => o.selected)?.value ?? "" : node.tag === "input" || node.tag === "option" ? node.value : null);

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
    if (["input", "select", "form", "fieldset"].includes(node.tag)) throw formsError("TypeError", `Setting textContent on <${node.tag}> is not supported here${node.tag === "input" || node.tag === "select" ? "; use value" : ""}.`);
    // Children are replaced as in a real DOM: earlier references stay usable but detached.
    for (const child of node.children) child.parent = null;
    node.children = value ? [{ text: value, parent: node }] : [];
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
        if (control && !node.disabled && attached(node)) focused = node;
        return undefined;
      case "getAttribute":
        if (arg !== "aria-invalid") throw formsError("UnsupportedApiError", 'Only the "aria-invalid" attribute is available here. Use value, checked, disabled, textContent or classList.');
        return control ? node.invalid : null;
      case "setAttribute":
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
    if (!node) return { id, exists: false, text: "", classes: [], value: null, checked: null, disabled: null, invalid: null, focused: false };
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
    };
  }

  function serialize(node) {
    if (node.tag === undefined) return { type: "text", text: node.text };
    const attrs = { ...node.attrs };
    if (node.id) attrs.id = node.id;
    if (node.classes.length) attrs.class = node.classes.join(" ");
    if (node.disabled) attrs.disabled = "";
    if (node.invalid) attrs["aria-invalid"] = node.invalid;
    if (node.tag === "input" || node.tag === "option") attrs.value = node.value;
    if (node.tag === "input" && !isText(node) && node.checked) attrs.checked = "";
    if (node.tag === "option" && node.selected) attrs.selected = "";
    return { type: "element", tag: node.tag, attrs, children: node.children.map(serialize) };
  }

  return {
    query, op, byId, setValue, path, reading, isText,
    formOf(node) { let n = node; while (n && n.tag !== "form") n = n.parent; return n?.tag === "form" ? n : null; },
    submitButton: (form) => find((n) => n.tag === "button" && n.attrs.type === "submit", form),
    snapshot: () => ({ contract: FORMS_CONTRACT, nodes: root.children.map(serialize) }),
    focus: () => (focused && attached(focused) ? focused.id : null),
  };
}
