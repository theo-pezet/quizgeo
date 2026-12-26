// ATLAS Module 4 — live page preview.
//
// Shows the page returned by the Runner and sends the user's gestures back.
// The page arrives as a validated tree (tag and attribute allowlists): nothing
// is parsed as HTML and no learner code runs here. The shadow root keeps its
// ids and styles apart from Academy, and a form is never really submitted.
//
// A page with the access contract (Module 10) also reports a few named keys, and
// shows the focus exactly as the learner's code left it: lost when it is lost.
import { FORMS_KEYS, formsHasKeys } from "./forms-protocol.mjs";

export const STYLE = `
:host { display: block; color: #16202b; background: #fff; font: 400 16px/1.5 system-ui, sans-serif; }
.page { padding: 16px; }
ul { margin: 8px 0; padding: 0; list-style: none; }
li { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px 0; border-bottom: 1px solid #d5dbe1; overflow-wrap: anywhere; }
li button { margin: 0; }
h2 { font-size: 1.1rem; margin: 20px 0 0; }
h1 { font-size: 1.25rem; margin: 0 0 12px; }
p { margin: 8px 0; min-height: 1.5em; }
.field { margin: 0 0 12px; }
.choice { display: grid; grid-template-columns: auto 1fr; gap: 0 8px; align-items: center; }
.choice .error { grid-column: 1 / -1; }
label { display: block; font-weight: 600; }
input:not([type=checkbox]), select { box-sizing: border-box; width: 100%; min-height: 44px; padding: 8px 10px; font: inherit; color: inherit; background: #fff; border: 1px solid #6b7785; border-radius: 6px; }
input[type=checkbox] { width: 22px; height: 22px; }
button { min-height: 44px; margin: 0 8px 8px 0; padding: 8px 16px; font: inherit; font-weight: 600; color: #fff; background: #0f5f59; border: 0; border-radius: 6px; cursor: pointer; }
button[type=button] { color: #0f5f59; background: #fff; border: 1px solid #0f5f59; }
:disabled { opacity: .55; cursor: not-allowed; }
:focus-visible { outline: 3px solid #1d4ed8; outline-offset: 2px; }
.error { min-height: 0; margin: 4px 0 0; color: #a11212; font-weight: 600; }
.error:empty { display: none; }
[aria-invalid=true], .field-error { border: 2px solid #a11212 !important; }
[hidden] { display: none !important; }
[role=dialog] { margin: 16px 0; padding: 16px; border: 2px solid #16202b; border-radius: 8px; }
[role=tablist] { margin: 8px 0; }
button[aria-pressed=true], button[aria-selected=true] { color: #fff; background: #0f5f59; }
button.chosen { box-shadow: 0 0 0 3px #d18a00; }
.access :focus { outline: 3px solid #1d4ed8; outline-offset: 2px; }
`;
const PROPERTIES = { value: "value", checked: "checked", disabled: "disabled", selected: "selected" };

// keyed: a created button is the same one only if its data-ref is the same.
function patch(parent, index, model, keyed) {
  let node = parent.childNodes[index];
  if (model.type === "text") {
    if (node?.nodeType !== 3) {
      node = document.createTextNode("");
      parent.insertBefore(node, parent.childNodes[index] ?? null);
    }
    if (node.data !== model.text) node.data = model.text;
    return;
  }
  if (node?.localName !== model.tag || (keyed && model.tag === "button" && node.getAttribute("data-ref") !== (model.attrs["data-ref"] ?? null))) {
    const fresh = document.createElement(model.tag);
    if (node) node.replaceWith(fresh);
    else parent.append(fresh);
    node = fresh;
  }
  for (const { name } of [...node.attributes]) if (!Object.hasOwn(model.attrs, name)) node.removeAttribute(name);
  for (const [name, value] of Object.entries(model.attrs)) {
    const property = PROPERTIES[name] && !(name === "value" && model.tag === "option");
    if (!property && node.getAttribute(name) !== value) node.setAttribute(name, value);
  }
  model.children.forEach((child, i) => patch(node, i, child, keyed));
  while (node.childNodes.length > model.children.length) node.lastChild.remove();
  // Properties last, and only when they differ: the caret stays where it is.
  for (const [name, property] of Object.entries(PROPERTIES)) {
    if (!(property in node) || node.localName === "select" || (name === "value" && node.localName !== "input")) continue;
    const wanted = name === "value" ? model.attrs.value ?? "" : Object.hasOwn(model.attrs, name);
    if (node[property] !== wanted) node[property] = wanted;
  }
  if (node.localName === "select") node.disabled = Object.hasOwn(model.attrs, "disabled");
}

export function mountFormsPreview(host, onAction, style = STYLE) {
  host.setAttribute("role", "group");
  host.setAttribute("aria-label", "Your page, live");
  const root = host.attachShadow({ mode: "open" });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(style);
  root.adoptedStyleSheets = [sheet];
  const body = document.createElement("div");
  root.append(body);
  let quiet = false;
  let access = false;
  let enter = false;
  const send = (type, el, value = null) => { if (!quiet && el?.id) onAction({ type, target: el.id, value }); };
  // The page's JSON data block is for the learner's code: never drawn. Its
  // <main> becomes a <div>, because Academy already has the only main landmark.
  const drawn = (nodes) => nodes.filter((node) => node.tag !== "script").map((node) => (node.tag === "main" ? { ...node, tag: "div", attrs: { ...node.attrs, class: `page ${node.attrs.class ?? ""}`.trim() } } : node));
  const isText = (el) => el.localName === "input" && el.type !== "checkbox";

  body.addEventListener("focusin", (e) => {
    if (access && !quiet && !e.target.id && e.target.dataset.ref) onAction({ type: "focus", target: e.target.dataset.ref, value: null });
    else if (e.target.matches("input, select, button") || access) send("focus", e.target);
  });
  body.addEventListener("keydown", (e) => {
    if (!access || quiet || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || !FORMS_KEYS.includes(e.key)) return;
    if (!e.target.matches("input, select")) e.preventDefault(); // Home and the arrows would scroll Academy
    onAction({ type: "key", target: null, value: e.key });
  });
  body.addEventListener("input", (e) => { if (isText(e.target)) send("input", e.target, e.target.value); });
  body.addEventListener("change", (e) => { if (e.target.matches("input, select")) send("change", e.target, e.target.type === "checkbox" ? e.target.checked : e.target.value); });
  // Enter in a field makes the browser click the submit button: report what the
  // user did, so the focus stays in the field.
  body.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !isText(e.target)) return;
    enter = true;
    setTimeout(() => { enter = false; });
  });
  body.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    if (access && root.activeElement !== button) button.focus(); // Safari does not do it on a click
    if (enter) send("submit", button.form);
    else if (button.id) send("click", button);
    else if (!quiet && button.dataset.ref) onAction({ type: "click", target: button.dataset.ref, value: null });
    enter = false;
  });
  body.addEventListener("submit", (e) => e.preventDefault());

  return {
    show(model, focusId = null) {
      quiet = true;
      access = formsHasKeys(model.contract);
      body.className = access ? "access" : "";
      const inside = access && root.activeElement !== null;
      const nodes = drawn(model.nodes);
      nodes.forEach((node, i) => patch(body, i, node, access));
      while (body.childNodes.length > nodes.length) body.lastChild.remove();
      if (inside) {
        const target = focusId && (root.getElementById(focusId) ?? root.querySelector(`[data-ref="${CSS.escape(focusId)}"]`));
        if (!target) root.activeElement?.blur();
        else if (target !== root.activeElement) target.focus();
      }
      // Follow the code's focus() only while the user is in the page.
      if (!access && focusId && root.activeElement?.id !== focusId && host.matches(":focus-within")) root.getElementById(focusId)?.focus();
      quiet = false;
    },
    setInert(value) { body.inert = value; },
  };
}
