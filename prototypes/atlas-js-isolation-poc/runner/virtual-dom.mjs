// ATLAS JS ISOLATION POC 01 — trusted host-side virtual DOM model.
// Runs inside the dedicated Worker. It never touches real browser DOM APIs.
//
// Integration 01: in addition to the fixed prototype fixture (no argument),
// createVirtualDom(document) builds a bounded model from a validated document
// payload { nodes: [...] } produced by the Academy ATLAS HTML sanitizer. The
// document model has no browser DOM dependency; missing or duplicate HTML ids
// are handled with unique internal element ids (first occurrence keeps the HTML
// id as internal id, later duplicates/missing ids get "el-N").
import { LIMITS, DOCUMENT_ELEMENT_TAGS, isValidClassToken, isValidElementId } from "/shared/protocol.mjs";

const TAG_ALLOWLIST = new Set(["main", "h1", "p", "button"]);
const DOCUMENT_TAG_SET = new Set(DOCUMENT_ELEMENT_TAGS);
const DOCUMENT_VOID_TAGS = new Set(["br", "hr"]);

export function hostError(name, message) {
  const error = new Error(message);
  error.name = name;
  return error;
}

function textNode(text) {
  return { kind: "text", text };
}

function elementNode(tag, id, classes, children, attrs = {}) {
  return { kind: "element", tag, id, htmlId: id, classes: [...classes], children, attrs: { ...attrs } };
}

function createFixtureVirtualDom() {
  const root = elementNode("main", "app", ["app"], [
    elementNode("h1", "title", [], [textNode("Harbor & Pine JS isolation PoC")]),
    elementNode("p", "status", [], [textNode("Cart: 0 items")]),
    elementNode("button", "add-button", ["btn"], [textNode("Add item")], { type: "button" }),
    elementNode("p", "summary", ["summary", "muted"], [textNode("No item added yet.")]),
  ]);
  const elements = new Map();

  function index(node) {
    if (node.kind === "text") return;
    if (!TAG_ALLOWLIST.has(node.tag)) throw hostError("DomError", "Unsupported element in fixed fixture.");
    if (!isValidElementId(node.id)) throw hostError("DomError", "Invalid element id in fixed fixture.");
    if (elements.has(node.id)) throw hostError("DomError", "Duplicate element id in fixed fixture.");
    elements.set(node.id, node);
    for (const child of node.children) index(child);
  }
  index(root);
  return buildDomApi(root, elements, { mode: "fixture", maxClassesPerElement: LIMITS.maxClassesPerElement });
}

function createDocumentVirtualDom(document) {
  const elements = new Map();
  let generated = 0;
  function nextInternalId() {
    let id;
    do {
      generated += 1;
      id = `el-${generated}`;
    } while (elements.has(id));
    return id;
  }
  function buildNode(raw) {
    if (raw.type === "text") return textNode(raw.text);
    if (!DOCUMENT_TAG_SET.has(raw.tag)) throw hostError("DomError", "Unsupported element in document model.");
    const attrs = {};
    for (const [name, value] of Object.entries(raw.attrs ?? {})) {
      if (name !== "class") attrs[name] = value;
    }
    const classes = typeof raw.attrs?.class === "string" ? raw.attrs.class.trim().split(/\s+/).filter(Boolean) : [];
    const htmlId = typeof attrs.id === "string" && attrs.id ? attrs.id : null;
    let id = null;
    if (htmlId && isValidElementId(htmlId) && !elements.has(htmlId)) id = htmlId;
    if (!id) id = nextInternalId();
    const node = { kind: "element", tag: raw.tag, id, htmlId, classes: [...classes], children: [], attrs };
    elements.set(id, node);
    for (const child of raw.children ?? []) node.children.push(buildNode(child));
    return node;
  }
  const children = [];
  for (const raw of document?.nodes ?? []) children.push(buildNode(raw));
  const root = { kind: "root", children };
  return buildDomApi(root, elements, {
    mode: "document",
    maxClassesPerElement: LIMITS.maxDocumentClassesPerElement,
    documentOrder: true,
  });
}

function buildDomApi(root, elements, options) {
  function nodeById(id) {
    if (!isValidElementId(id)) throw hostError("UnknownElementError", "Invalid virtual element reference. Use document.querySelector().");
    const node = elements.get(id);
    if (!node) throw hostError("UnknownElementError", "Unknown virtual element. The DOM may belong to a previous execution; run your code again.");
    return node;
  }

  function parseSelector(selector) {
    if (typeof selector !== "string") throw hostError("TypeError", "document.querySelector expects one string selector.");
    const trimmed = selector.trim();
    if (trimmed.length < 1 || trimmed.length > LIMITS.maxSelectorChars) {
      throw hostError("UnsupportedSelectorError", `Unsupported selector: use 1 to ${LIMITS.maxSelectorChars} characters (#id, .class, tag, tag#id, or tag.class).`);
    }
    if (/[\s>+~,:\[\]()="'\\]/.test(trimmed)) {
      throw hostError("UnsupportedSelectorError", "Unsupported selector syntax. This prototype supports only #id, .class, tag, tag#id and tag.class; descendant combinators, attribute selectors and pseudo-classes are not available.");
    }
    const match = /^([a-z][a-z0-9]*)?(?:#([A-Za-z_][A-Za-z0-9_-]*))?(?:\.([A-Za-z_][A-Za-z0-9_-]*))?$/.exec(trimmed.toLowerCase());
    if (!match || (!match[1] && !match[2] && !match[3])) {
      throw hostError("UnsupportedSelectorError", "Unsupported selector syntax. This prototype supports only #id, .class, tag, tag#id and tag.class.");
    }
    return { tag: match[1] ?? null, id: match[2] ?? null, className: match[3] ?? null };
  }

  function textContent(node) {
    if (node.kind === "text") return node.text;
    return (node.children ?? []).map(textContent).join("");
  }

  function query(selector) {
    const parsed = parseSelector(selector);
    for (const node of elements.values()) {
      if (parsed.tag && node.tag !== parsed.tag) continue;
      if (parsed.id && node.htmlId !== parsed.id) continue;
      if (parsed.className && !node.classes.includes(parsed.className)) continue;
      return node.id;
    }
    return null;
  }

  function getText(id) {
    return textContent(nodeById(id));
  }

  function setText(id, text) {
    if (typeof text !== "string") throw hostError("TypeError", "textContent expects a string value.");
    if (text.length > LIMITS.maxTextChars) {
      throw hostError("DomLimitError", `textContent exceeds the ${LIMITS.maxTextChars} character limit.`);
    }
    const node = nodeById(id);
    node.children = text.length ? [textNode(text)] : [];
  }

  function classOp(id, op, token, force) {
    if (!["add", "remove", "toggle", "contains"].includes(op)) {
      throw hostError("TypeError", "Unsupported classList operation.");
    }
    if (!isValidClassToken(token)) {
      throw hostError("TypeError", `Invalid class token. Use 1 to ${LIMITS.maxClassTokenChars} characters: letters, digits, "_" or "-".`);
    }
    const node = nodeById(id);
    const present = node.classes.includes(token);
    if (op === "contains") return present;
    if (op === "remove") {
      if (present) node.classes = node.classes.filter((name) => name !== token);
      return undefined;
    }
    let add = false;
    if (op === "add") add = true;
    else {
      if (force === true) add = true;
      else if (force === false) add = false;
      else add = !present;
    }
    if (add && !present) {
      if (node.classes.length >= options.maxClassesPerElement) {
        throw hostError("DomLimitError", `classList exceeds the ${options.maxClassesPerElement} classes per element limit.`);
      }
      node.classes.push(token);
    } else if (!add && present) {
      node.classes = node.classes.filter((name) => name !== token);
    }
    return op === "toggle" ? add : undefined;
  }

  function elementList() {
    return [...elements.values()].map((node) => ({
      id: node.id,
      tag: node.tag,
      classes: [...node.classes],
      text: textContent(node),
    }));
  }

  return { root, nodeById, query, getText, setText, classOp, elementList, mode: options.mode };
}

export function createVirtualDom(document) {
  return document === undefined ? createFixtureVirtualDom() : createDocumentVirtualDom(document);
}

function escapeText(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function escapeAttr(value) {
  return escapeText(value).replaceAll('"', "&quot;");
}

function renderElement(node, depth) {
  if (!TAG_ALLOWLIST.has(node.tag)) throw hostError("DomError", "Element tag is outside the fixed allowlist.");
  const attrs = [`id="${escapeAttr(node.id)}"`];
  if (node.classes.length) attrs.push(`class="${escapeAttr(node.classes.join(" "))}"`);
  if (node.tag === "button" && node.attrs.type === "button") attrs.push('type="button"');
  const open = `<${node.tag} ${attrs.join(" ")}>`;
  const close = `</${node.tag}>`;
  if (!node.children.length) return `${open}${close}`;
  if (node.children.every((child) => child.kind === "text")) {
    return `${open}${node.children.map((child) => escapeText(child.text)).join("")}${close}`;
  }
  const pad = "  ".repeat(depth + 1);
  const inner = node.children
    .map((child) => (child.kind === "text" ? `${pad}${escapeText(child.text)}` : `${pad}${renderElement(child, depth + 1)}`))
    .join("\n");
  return `${open}\n${inner}\n${"  ".repeat(depth)}${close}`;
}

function renderDocumentNode(node) {
  if (node.kind === "text") return escapeText(node.text);
  if (!DOCUMENT_TAG_SET.has(node.tag)) throw hostError("DomError", "Element tag is outside the document allowlist.");
  const attrs = [];
  for (const [name, value] of Object.entries(node.attrs)) attrs.push(`${name}="${escapeAttr(value)}"`);
  if (node.classes.length) attrs.push(`class="${escapeAttr(node.classes.join(" "))}"`);
  const open = `<${node.tag}${attrs.length ? " " + attrs.join(" ") : ""}>`;
  if (DOCUMENT_VOID_TAGS.has(node.tag)) return open;
  return `${open}${node.children.map(renderDocumentNode).join("")}</${node.tag}>`;
}

export function serializeVirtualDom(dom) {
  if (dom.mode === "document") return dom.root.children.map(renderDocumentNode).join("");
  return renderElement(dom.root, 0);
}

export function snapshotVirtualDom(dom) {
  return serializeVirtualDom(dom).slice(0, LIMITS.maxSnapshotHtmlChars);
}
