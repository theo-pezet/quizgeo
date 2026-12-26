// Deterministic HTML tokenizer, tree builder and allowlist sanitizer for ATLAS.
//
// The prototype never hands learner HTML to the main Academy DOM. This module
// parses the submitted text with a small, dependency-free scanner, inspects
// the resulting tree for deterministic pedagogy checks, and serializes only
// an allowlisted subset back into freshly escaped markup for the sandboxed
// preview iframe. No browser HTML parser is involved, so Node tests and
// browser tests exercise exactly the same code.

import { ATLAS_LIMITS } from "./limits.mjs";

const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const RAW_TEXT_TAGS = new Set(["script", "style", "title", "textarea", "xmp", "iframe", "noembed", "noframes", "plaintext"]);

// Tags the preview may render. `html`, `head`, `body` are structural wrappers
// handled separately; everything not in this set is dropped by the sanitizer.
const RENDER_TAGS = new Set([
  "header", "nav", "main", "section", "article", "aside", "footer",
  "h1", "h2", "h3", "h4", "h5", "h6", "p", "ul", "ol", "li", "dl", "dt", "dd",
  "a", "strong", "em", "b", "i", "small", "mark", "abbr", "code", "pre", "blockquote",
  "figure", "figcaption", "div", "span", "br", "hr", "button",
]);

// Shared allowlist for the experimental JavaScript workspace document model
// (document HTML comes from this sanitizer; button is needed for controlled
// virtual click demos and stays inert in the static preview).
export const ATLAS_RENDER_TAGS = Object.freeze([...RENDER_TAGS]);

const ROLES = new Set(["banner", "navigation", "main", "contentinfo", "region", "article", "complementary", "list", "listitem", "note", "presentation", "none"]);
const ID_RE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const CLASS_TOKEN_RE = /^[A-Za-z_][A-Za-z0-9_-]{0,63}$/;
const LINK_TEXT_FRAGMENT_RE = /^#[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const LANG_RE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
};
// Names that are common in a shop's page. Their capitals matter: &Eacute; is É.
const MORE_ENTITIES = {
  euro: "€", pound: "£", yen: "¥", cent: "¢", copy: "©", reg: "®", trade: "™", deg: "°", times: "×", divide: "÷", plusmn: "±", minus: "−", frac12: "½", sup2: "²", sup3: "³",
  hellip: "…", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»", bull: "•", middot: "·", larr: "←", rarr: "→", check: "✓",
  agrave: "à", acirc: "â", auml: "ä", ccedil: "ç", eacute: "é", egrave: "è", ecirc: "ê", euml: "ë", icirc: "î", iuml: "ï", ntilde: "ñ", ocirc: "ô", ouml: "ö", oelig: "œ", ugrave: "ù", ucirc: "û", uuml: "ü", szlig: "ß",
  Agrave: "À", Ccedil: "Ç", Eacute: "É", Egrave: "È", Ecirc: "Ê", Ocirc: "Ô", Ouml: "Ö", OElig: "Œ", Uuml: "Ü",
};

export function decodeEntities(text) {
  return String(text).replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z][a-z0-9]*);/gi, (whole, body) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        try {
          return String.fromCodePoint(code);
        } catch {}
      }
      return whole;
    }
    if (Object.hasOwn(MORE_ENTITIES, body)) return MORE_ENTITIES[body];
    const key = body.toLowerCase();
    return Object.hasOwn(NAMED_ENTITIES, key) ? NAMED_ENTITIES[key] : whole;
  });
}

export function escapeText(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function escapeAttr(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function emptyRemoved() {
  return {
    tags: {},
    attributes: {},
    unsafeUrls: 0,
    eventAttributes: 0,
    styleAttributes: 0,
    limits: 0,
  };
}

function bump(map, key) {
  map[key] = (map[key] ?? 0) + 1;
}

function emptyLimits() {
  return [];
}

// Parse attributes from the text between the tag name and the end of the open
// tag. Returns { attrs, end, selfClosing, malformed }. Attribute names are
// lower-cased; the first occurrence of a name wins; entities are decoded.
function parseAttributes(source, start) {
  const attrs = {};
  let i = start;
  const len = source.length;
  let malformed = false;
  while (i < len) {
    while (i < len && /\s/.test(source[i])) i++;
    if (i >= len) break;
    if (source[i] === ">") return { attrs, end: i + 1, selfClosing: false, malformed };
    if (source[i] === "/" && source[i + 1] === ">") return { attrs, end: i + 2, selfClosing: true, malformed };
    if (source[i] === "/") {
      i++;
      continue;
    }
    const nameStart = i;
    while (i < len && !/[\s=/>]/.test(source[i])) i++;
    const name = source.slice(nameStart, i).toLowerCase();
    if (!name) {
      malformed = true;
      i++;
      continue;
    }
    while (i < len && /\s/.test(source[i])) i++;
    let value = "";
    if (source[i] === "=") {
      i++;
      while (i < len && /\s/.test(source[i])) i++;
      if (source[i] === '"' || source[i] === "'") {
        const quote = source[i++];
        const valueStart = i;
        while (i < len && source[i] !== quote) i++;
        if (i >= len) {
          // Unclosed quote: treat the rest as malformed and stop scanning.
          malformed = true;
          return { attrs, end: len, selfClosing: false, malformed };
        }
        value = source.slice(valueStart, i);
        i++;
      } else {
        const valueStart = i;
        while (i < len && !/[\s>]/.test(source[i])) i++;
        value = source.slice(valueStart, i);
      }
    }
    if (Object.hasOwn(attrs, name)) continue;
    attrs[name] = decodeEntities(value);
  }
  return { attrs, end: len, selfClosing: false, malformed: true };
}

function findRawTextEnd(source, from, tag) {
  const lower = source.toLowerCase();
  const needle = "</" + tag;
  let pos = from;
  while (pos < source.length) {
    const found = lower.indexOf(needle, pos);
    if (found < 0) return null;
    const after = lower[found + needle.length] ?? "";
    if (after && !/[\s/>]/.test(after)) {
      pos = found + needle.length;
      continue;
    }
    const close = source.indexOf(">", found + needle.length);
    return { contentEnd: found, end: close < 0 ? source.length : close + 1 };
  }
  return null;
}

// Parse HTML text into an inert tree. Lenient with broken markup; never
// evaluates anything. Returns { root, doctype, warnings, limitsExceeded }.
export function parseHtml(source) {
  const limitsExceeded = emptyLimits();
  const warnings = [];
  let text = typeof source === "string" ? source : "";
  if (text.length > ATLAS_LIMITS.htmlChars) {
    limitsExceeded.push("htmlChars");
    text = text.slice(0, ATLAS_LIMITS.htmlChars);
  }
  const root = { type: "root", tag: "#root", attrs: {}, children: [] };
  const stack = [root];
  let doctype = null;
  let seenHtml = false;
  let lateDoctype = false;
  let nodes = 0;
  let nodeLimitHit = false;
  let pos = 0;
  const len = text.length;

  const current = () => stack[stack.length - 1];

  function addNode(node) {
    if (nodeLimitHit) return false;
    nodes++;
    if (nodes > ATLAS_LIMITS.htmlNodes) {
      nodeLimitHit = true;
      limitsExceeded.push("htmlNodes");
      return false;
    }
    const parent = current();
    if (node.type === "text" && parent.children.length && parent.children[parent.children.length - 1].type === "text") {
      parent.children[parent.children.length - 1].text += node.text;
    } else {
      parent.children.push(node);
    }
    return true;
  }

  function addText(raw) {
    if (!raw) return;
    addNode({ type: "text", text: decodeEntities(raw) });
  }

  while (pos < len) {
    const lt = text.indexOf("<", pos);
    if (lt < 0) {
      addText(text.slice(pos));
      break;
    }
    if (lt > pos) addText(text.slice(pos, lt));

    if (text.startsWith("<!--", lt)) {
      const end = text.indexOf("-->", lt + 4);
      if (end < 0) break;
      pos = end + 3;
      continue;
    }
    if (text.startsWith("<![CDATA[", lt)) {
      const end = text.indexOf("]]>", lt + 9);
      if (end < 0) break;
      pos = end + 3;
      continue;
    }
    if (text.startsWith("<!", lt)) {
      const end = text.indexOf(">", lt + 2);
      if (end < 0) break;
      const body = text.slice(lt + 2, end).trim().replace(/\s+/g, " ");
      if (/^doctype\s+html$/i.test(body)) {
        doctype = "html";
        if (seenHtml) lateDoctype = true;
      } else warnings.push("Unsupported declaration ignored.");
      pos = end + 1;
      continue;
    }
    if (text.startsWith("<?", lt)) {
      const end = text.indexOf(">", lt + 2);
      if (end < 0) break;
      pos = end + 1;
      continue;
    }
    if (text[lt + 1] === "/") {
      const end = text.indexOf(">", lt + 2);
      if (end < 0) break;
      const name = text.slice(lt + 2, end).trim().toLowerCase();
      if (name) {
        for (let i = stack.length - 1; i > 0; i--) {
          if (stack[i].tag === name) {
            stack.length = i;
            break;
          }
        }
      }
      pos = end + 1;
      continue;
    }
    if (!/[A-Za-z]/.test(text[lt + 1] ?? "")) {
      addText("<");
      pos = lt + 1;
      continue;
    }
    const nameStart = lt + 1;
    let nameEnd = nameStart;
    while (nameEnd < len && /[A-Za-z0-9:-]/.test(text[nameEnd])) nameEnd++;
    const tag = text.slice(nameStart, nameEnd).toLowerCase();
    if (tag === "html") seenHtml = true;
    const parsedAttrs = parseAttributes(text, nameEnd);
    pos = parsedAttrs.end;
    if (parsedAttrs.malformed) warnings.push("Malformed HTML tag treated leniently.");

    if (RAW_TEXT_TAGS.has(tag)) {
      const endInfo = findRawTextEnd(text, pos, tag);
      const raw = endInfo ? text.slice(pos, endInfo.contentEnd) : text.slice(pos);
      if (endInfo) pos = endInfo.end;
      else pos = len;
      const node = { type: "element", tag, attrs: parsedAttrs.attrs, children: [] };
      if (tag === "title") {
        const decoded = decodeEntities(raw);
        if (decoded) node.children.push({ type: "text", text: decoded });
      }
      // script/style/textarea/iframe/... raw content is never kept.
      addNode(node);
      continue;
    }

    const node = { type: "element", tag, attrs: parsedAttrs.attrs, children: [] };
    if (tag === "li" && current().tag === "li") stack.pop();
    if (tag === "p" && current().tag === "p") stack.pop();
    addNode(node);
    if (!parsedAttrs.selfClosing && !VOID_TAGS.has(tag)) stack.push(node);
  }

  return { root, doctype, lateDoctype, warnings, limitsExceeded };
}

function findFirstElement(node, tag) {
  if (!node) return null;
  if (node.type === "element" && node.tag === tag) return node;
  for (const child of node.children ?? []) {
    const found = findFirstElement(child, tag);
    if (found) return found;
  }
  return null;
}

export function bodyChildren(parsed) {
  const body = findFirstElement(parsed.root, "body");
  if (body) return body.children;
  const html = findFirstElement(parsed.root, "html");
  if (html) return html.children.filter((child) => !(child.type === "element" && child.tag === "head"));
  return parsed.root.children.filter((child) => !(child.type === "element" && child.tag === "head"));
}

export function documentLang(parsed) {
  const html = findFirstElement(parsed.root, "html");
  const raw = typeof html?.attrs?.lang === "string" ? html.attrs.lang.trim() : "";
  return LANG_RE.test(raw) ? raw : null;
}

// Depth-first walk over every node (including the root).
export function walk(node, visit) {
  if (!node) return;
  visit(node);
  for (const child of node.children ?? []) walk(child, visit);
}

export function elements(node, tag) {
  const out = [];
  walk(node, (n) => {
    if (n.type === "element" && (!tag || n.tag === tag)) out.push(n);
  });
  return out;
}

export function textContent(node) {
  if (!node) return "";
  if (node.type === "text") return node.text;
  return (node.children ?? []).map(textContent).join("");
}

export function cleanText(node) {
  return textContent(node).replace(/\s+/g, " ").trim();
}

function sanitizeAttributes(tag, attrs, removed, limits) {
  const out = [];
  let count = 0;
  const originalEntries = Object.entries(attrs ?? {});
  for (const [rawName, rawValue] of originalEntries) {
    if (++count > ATLAS_LIMITS.attributesPerTag) {
      if (!limits.includes("attributesPerTag")) limits.push("attributesPerTag");
      removed.limits++;
      continue;
    }
    const name = rawName.toLowerCase();
    let value = String(rawValue ?? "");
    if (name.startsWith("on")) {
      removed.eventAttributes++;
      continue;
    }
    if (name === "style") {
      removed.styleAttributes++;
      continue;
    }
    if (value.length > ATLAS_LIMITS.attributeChars) {
      if (!limits.includes("attributeChars")) limits.push("attributeChars");
      removed.limits++;
      continue;
    }
    const rawTrim = rawValue.trim();
    if (/^(?:javascript|vbscript|data)\s*:/i.test(rawValue.trim()) || /url\s*\(/i.test(rawValue)) {
      removed.unsafeUrls++;
      continue;
    }
    if (name === "href") {
      if (tag !== "a") {
        bump(removed.attributes, name);
        continue;
      }
      if (!LINK_TEXT_FRAGMENT_RE.test(rawTrim)) {
        removed.unsafeUrls++;
        continue;
      }
      out.push(["href", rawTrim]);
      continue;
    }
    if (name === "id") {
      if (!ID_RE.test(rawTrim)) {
        bump(removed.attributes, name);
        continue;
      }
      out.push(["id", rawTrim]);
      continue;
    }
    if (name === "class") {
      const tokens = [...new Set(rawTrim.split(/\s+/).filter(Boolean))];
      if (!tokens.length || tokens.length > ATLAS_LIMITS.allowedClassTokens || !tokens.every((t) => CLASS_TOKEN_RE.test(t))) {
        bump(removed.attributes, name);
        continue;
      }
      out.push(["class", tokens.join(" ")]);
      continue;
    }
    if (name === "title" || name === "aria-label") {
      value = value.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
      if (!value) {
        bump(removed.attributes, name);
        continue;
      }
      out.push([name, value]);
      continue;
    }
    if (name === "type") {
      if (tag === "button" && rawTrim.toLowerCase() === "button") {
        out.push(["type", "button"]);
        continue;
      }
      bump(removed.attributes, name);
      continue;
    }
    if (name === "lang") {
      if (!LANG_RE.test(rawTrim)) {
        bump(removed.attributes, name);
        continue;
      }
      out.push(["lang", rawTrim]);
      continue;
    }
    if (name === "dir") {
      if (!["ltr", "rtl", "auto"].includes(rawTrim.toLowerCase())) {
        bump(removed.attributes, name);
        continue;
      }
      out.push(["dir", rawTrim.toLowerCase()]);
      continue;
    }
    if (name === "role") {
      if (!ROLES.has(rawTrim.toLowerCase())) {
        bump(removed.attributes, name);
        continue;
      }
      out.push(["role", rawTrim.toLowerCase()]);
      continue;
    }
    if (name === "aria-labelledby" || name === "aria-describedby") {
      const ids = rawTrim.split(/\s+/).filter(Boolean);
      if (!ids.length || !ids.every((id) => ID_RE.test(id))) {
        bump(removed.attributes, name);
        continue;
      }
      out.push([name, ids.join(" ")]);
      continue;
    }
    bump(removed.attributes, name);
  }
  return out;
}

function sanitizeNode(node, out, removed, limits) {
  if (node.type === "text") {
    out.push(escapeText(node.text));
    return;
  }
  const tag = node.tag;
  if (tag === "html" || tag === "body") {
    // Wrapper attributes are never serialized, but dangerous ones are still
    // counted so diagnostics do not silently ignore e.g. <body onload=...>.
    sanitizeAttributes(tag, node.attrs, removed, limits);
    for (const child of node.children ?? []) sanitizeNode(child, out, removed, limits);
    return;
  }
  if (tag === "head") {
    // A <head> nested outside the expected document head (for example inside
    // <body>) is never rendered: audit it and its whole subtree so hidden
    // scripts/links cannot disappear silently.
    bump(removed.tags, tag);
    sanitizeAttributes(tag, node.attrs, removed, limits);
    for (const child of node.children ?? []) auditHeadNode(child, removed);
    return;
  }
  if (!RENDER_TAGS.has(tag)) {
    bump(removed.tags, tag);
    return;
  }
  const attrs = sanitizeAttributes(tag, node.attrs, removed, limits);
  const attrText = attrs.length ? " " + attrs.map(([name, value]) => `${name}="${escapeAttr(value)}"`).join(" ") : "";
  out.push(`<${tag}${attrText}>`);
  if (VOID_TAGS.has(tag)) return;
  for (const child of node.children ?? []) sanitizeNode(child, out, removed, limits);
  out.push(`</${tag}>`);
}

function auditHeadAttributes(tag, attrs, removed) {
  const allowed = tag === "meta" ? new Set(["charset", "name", "content"]) : new Set();
  for (const [rawName] of Object.entries(attrs ?? {})) {
    const name = rawName.toLowerCase();
    if (name.startsWith("on")) removed.eventAttributes++;
    else if (name === "style") removed.styleAttributes++;
    else if (!allowed.has(name)) bump(removed.attributes, name);
  }
}

function auditHeadNode(node, removed) {
  if (!node) return;
  if (node.type === "text") return;
  if (node.type !== "element") return;
  if (node.tag === "title" || node.tag === "meta") {
    auditHeadAttributes(node.tag, node.attrs, removed);
    return;
  }
  bump(removed.tags, node.tag);
  for (const child of node.children ?? []) auditHeadNode(child, removed);
}

// Audit an entire non-rendered subtree (root-level sibling, extra element
// outside body, etc.): every element tag is reported and attributes are
// inspected, recursively, so nothing hidden there is silently ignored.
function auditHiddenNode(node, removed, limits) {
  if (!node || node.type !== "element") return;
  bump(removed.tags, node.tag);
  sanitizeAttributes(node.tag, node.attrs, removed, limits);
  for (const child of node.children ?? []) auditHiddenNode(child, removed, limits);
}

// Parse and sanitize learner HTML for the preview iframe. Returns only freshly
// serialized allowlisted markup; no source substring is ever copied through.
// Elements outside the rendered body (including <head>) are still audited so
// a disallowed script/link/meta-refresh is reported, never silently ignored.
export function sanitizeHtml(source) {
  const parsed = parseHtml(source);
  const removed = emptyRemoved();
  const limits = [...parsed.limitsExceeded];
  const out = [];
  const htmlNode = findFirstElement(parsed.root, "html");
  const bodyNode = findFirstElement(parsed.root, "body");
  const headNode = htmlNode ? findFirstElement(htmlNode, "head") : findFirstElement(parsed.root, "head");
  // Wrapper attributes are sanitized once and returned so renderPreviewDocument
  // serializes exactly the allowlisted html/body attributes that evaluation saw.
  // Dangerous or unsupported ones are counted and never serialized.
  const htmlAttrs = htmlNode ? sanitizeAttributes("html", htmlNode.attrs, removed, limits) : [];
  const auditHeadForRemoval = (head, isExpected) => {
    if (!isExpected) bump(removed.tags, head.tag);
    sanitizeAttributes("head", head.attrs, removed, limits);
    for (const child of head.children ?? []) auditHeadNode(child, removed);
  };
  if (htmlNode) {
    // Audit every direct <head> of <html> (the expected one is kept out of
    // the preview, duplicates are reported), and every non-head/body child.
    for (const child of htmlNode.children ?? []) {
      if (child.type !== "element") continue;
      if (child.tag === "head") {
        auditHeadForRemoval(child, child === headNode);
        continue;
      }
      if (child === bodyNode) continue;
      auditHiddenNode(child, removed, limits);
    }
  }
  let bodyAttrs = [];
  if (bodyNode) {
    bodyAttrs = sanitizeAttributes("body", bodyNode.attrs, removed, limits);
    if (!htmlNode) {
      for (const child of parsed.root.children ?? []) {
        if (child.type !== "element" || child === bodyNode) continue;
        if (child.tag === "head") auditHeadForRemoval(child, false);
        else auditHiddenNode(child, removed, limits);
      }
    }
  }
  // Elements at the document root outside <html> are never rendered, but are
  // audited so they cannot hide scripts or other disallowed content silently.
  if (htmlNode) {
    for (const child of parsed.root.children ?? []) {
      if (child.type === "element" && child !== htmlNode) auditHiddenNode(child, removed, limits);
    }
  } else if (!bodyNode) {
    for (const child of parsed.root.children ?? []) {
      if (child.type !== "element") continue;
      if (child.tag === "head") auditHeadForRemoval(child, false);
    }
  }
  for (const child of bodyChildren(parsed)) sanitizeNode(child, out, removed, limits);
  return {
    html: out.join(""),
    lang: documentLang(parsed),
    htmlAttrs,
    bodyAttrs,
    removed,
    limitsExceeded: limits,
    warnings: parsed.warnings,
    parsed,
  };
}

export function removedTotal(removed) {
  const tagCount = Object.values(removed?.tags ?? {}).reduce((n, x) => n + x, 0);
  const attrCount = Object.values(removed?.attributes ?? {}).reduce((n, x) => n + x, 0);
  return (
    tagCount +
    attrCount +
    (removed?.unsafeUrls ?? 0) +
    (removed?.eventAttributes ?? 0) +
    (removed?.styleAttributes ?? 0) +
    (removed?.limits ?? 0)
  );
}

export function isFragmentHref(value) {
  return typeof value === "string" && LINK_TEXT_FRAGMENT_RE.test(value.trim());
}
