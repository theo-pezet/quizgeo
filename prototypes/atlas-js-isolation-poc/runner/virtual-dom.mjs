// ATLAS JS ISOLATION POC 01 — trusted host-side virtual DOM model.
// Runs inside the dedicated Worker. It never touches real browser DOM APIs.
//
// Integration 01 + REVIEW 01:
// - The fixed prototype fixture (no argument) keeps its legacy ids.
// - createVirtualDom(document) builds a bounded model from a validated document
//   payload { nodes: [...] } produced by the Academy ATLAS HTML sanitizer.
// - Internal engine references and HTML ids are strictly disjoint: document
//   mode internal references are opaque "_nN" tokens (valid protocol element
//   references, never valid ATLAS HTML ids because HTML ids start with a letter)
//   and `htmlId` carries the original HTML id (case preserved, duplicates and
//   missing ids allowed). Internal references are never serialized or exposed
//   to learner code; document.querySelector() and controlled events resolve
//   through the attached tree only.
// - parseSelector() follows HTML querySelector within the supported subset:
//   tag names are case-insensitive, ids and classes stay case-sensitive.
// - The model is a tree. Replacing textContent detaches descendants from the
//   document tree/index/preview and from controlled event targets. Preexisting
//   learner references to a detached node remain usable detached objects (like
//   DOM node references), but mutating them never changes the snapshot. Native
//   reattachment/insertion APIs (appendChild/remove/insertBefore) are outside
//   the supported subset and are explicitly unsupported in the guest bridge.
import { LIMITS, DOCUMENT_ELEMENT_TAGS, isValidClassToken, isValidElementId } from "/shared/protocol.mjs";

const TAG_ALLOWLIST = new Set(["main", "h1", "p", "button"]);
const DOCUMENT_TAG_SET = new Set(DOCUMENT_ELEMENT_TAGS);
const DOCUMENT_VOID_TAGS = new Set(["br", "hr"]);
const DOCUMENT_HTML_ID_RE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;

export function hostError(name, message) {
  const error = new Error(message);
  error.name = name;
  return error;
}

function textNode(text) {
  return { kind: "text", text };
}

function elementNode(tag, id, htmlId, classes, children, attrs = {}) {
  return { kind: "element", tag, id, htmlId, classes: [...classes], children, attrs: { ...attrs } };
}

function createFixtureVirtualDom() {
  const root = elementNode("main", "app", "app", ["app"], [
    elementNode("h1", "title", "title", [], [textNode("Harbor & Pine JS isolation PoC")]),
    elementNode("p", "status", "status", [], [textNode("Cart: 0 items")]),
    elementNode("button", "add-button", "add-button", ["btn"], [textNode("Add item")], { type: "button" }),
    elementNode("p", "summary", "summary", ["summary", "muted"], [textNode("No item added yet.")]),
  ]);
  const nodes = new Map();

  function index(node) {
    if (node.kind === "text") return;
    if (!TAG_ALLOWLIST.has(node.tag)) throw hostError("DomError", "Unsupported element in fixed fixture.");
    if (!isValidElementId(node.id)) throw hostError("DomError", "Invalid element id in fixed fixture.");
    if (nodes.has(node.id)) throw hostError("DomError", "Duplicate element id in fixed fixture.");
    nodes.set(node.id, node);
    for (const child of node.children) index(child);
  }
  index(root);
  return buildDomApi(root, nodes, { mode: "fixture", maxClassesPerElement: LIMITS.maxClassesPerElement });
}

function createDocumentVirtualDom(document) {
  const nodes = new Map();
  let generated = 0;
  function nextInternalRef() {
    generated += 1;
    return `_n${generated}`;
  }
  function buildNode(raw) {
    if (raw.type === "text") return textNode(raw.text);
    if (!DOCUMENT_TAG_SET.has(raw.tag)) throw hostError("DomError", "Unsupported element in document model.");
    const attrs = {};
    for (const [name, value] of Object.entries(raw.attrs ?? {})) {
      if (name !== "class") attrs[name] = value;
    }
    const classes = typeof raw.attrs?.class === "string" ? raw.attrs.class.trim().split(/\s+/).filter(Boolean) : [];
    // HTML ids come from the validated ATLAS document model (letter start,
    // case preserved, duplicates allowed). The internal reference is always a
    // separate opaque token from the "_nN" namespace, so it can never collide
    // with an HTML id, including generated-looking ids such as "el-1".
    const htmlId = typeof attrs.id === "string" && DOCUMENT_HTML_ID_RE.test(attrs.id) ? attrs.id : null;
    const id = nextInternalRef();
    const node = { kind: "element", tag: raw.tag, id, htmlId, classes: [...classes], children: [], attrs };
    nodes.set(id, node);
    for (const child of raw.children ?? []) node.children.push(buildNode(child));
    return node;
  }
  const children = [];
  for (const raw of document?.nodes ?? []) children.push(buildNode(raw));
  const root = { kind: "root", children };
  return buildDomApi(root, nodes, {
    mode: "document",
    maxClassesPerElement: LIMITS.maxDocumentClassesPerElement,
  });
}

// Depth-first, pre-order traversal of the *attached* tree. Detached subtrees
// were removed from their former parent's children when textContent replaced
// them, so they are never visited here even though old references stay alive
// in the `nodes` map for direct reference operations.
function walkElements(node, visit) {
  if (node.kind === "element" && visit(node)) return true;
  for (const child of node.children ?? []) {
    if (walkElements(child, visit)) return true;
  }
  return false;
}

function buildDomApi(root, nodes, options) {
  function nodeById(id) {
    if (!isValidElementId(id)) throw hostError("UnknownElementError", "Invalid virtual element reference. Use document.querySelector().");
    const node = nodes.get(id);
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
    // Match before lowercasing: only the tag part is case-insensitive (as in
    // HTML). Id and class names preserve their exact case and are compared
    // case-sensitively against the model, matching real document.querySelector
    // within the supported subset.
    const match = /^([A-Za-z][A-Za-z0-9]*)?(?:#([A-Za-z_][A-Za-z0-9_-]*))?(?:\.([A-Za-z_][A-Za-z0-9_-]*))?$/.exec(trimmed);
    if (!match || (!match[1] && !match[2] && !match[3])) {
      throw hostError("UnsupportedSelectorError", "Unsupported selector syntax. This prototype supports only #id, .class, tag, tag#id and tag.class.");
    }
    return {
      tag: match[1] ? match[1].toLowerCase() : null,
      id: match[2] ?? null,
      className: match[3] ?? null,
    };
  }

  function textContent(node) {
    if (node.kind === "text") return node.text;
    return (node.children ?? []).map(textContent).join("");
  }

  function query(selector) {
    const parsed = parseSelector(selector);
    let found = null;
    walkElements(root, (node) => {
      if (parsed.tag && node.tag !== parsed.tag) return false;
      if (parsed.id && node.htmlId !== parsed.id) return false;
      if (parsed.className && !node.classes.includes(parsed.className)) return false;
      found = node.id;
      return true;
    });
    return found;
  }

  // Controlled click target resolution: event commands name an HTML id, never
  // an internal reference. The first *attached* element in document order with
  // that exact (case-sensitive) HTML id is targeted; detached elements are
  // ignored, so a detached element can never be an active preview target.
  function resolveTarget(htmlId) {
    if (typeof htmlId !== "string" || htmlId.length < 1 || htmlId.length > 64) return null;
    let found = null;
    walkElements(root, (node) => {
      if (node.htmlId === htmlId) {
        found = node.id;
        return true;
      }
      return false;
    });
    return found;
  }

  // The element and its parents, from the inside out: the way of a click.
  function path(id) {
    const list = [];
    const inside = (node) => {
      const found = node.id === id || (node.children ?? []).some(inside);
      if (found && node.kind === "element") list.push(node.id);
      return found;
    };
    inside(root);
    return list;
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
    // Replacing children detaches any element descendants from the attached
    // tree (query, event targets and snapshot). Their old node objects stay in
    // `nodes` so existing references remain usable as detached objects, but
    // their later mutations cannot reach the snapshot or the document query.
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
    const list = [];
    walkElements(root, (node) => {
      list.push({
        id: node.id,
        tag: node.tag,
        classes: [...node.classes],
        text: textContent(node),
      });
      return false;
    });
    return list;
  }

  return { root, nodeById, query, resolveTarget, path, getText, setText, classOp, elementList, mode: options.mode };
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
