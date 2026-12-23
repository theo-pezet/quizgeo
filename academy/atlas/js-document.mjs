// ATLAS JavaScript workspace — builds the bounded virtual-DOM document payload
// from HTML parsed and sanitized by the existing ATLAS allowlist (html.mjs).
// The payload contains plain JSON nodes only; no browser DOM reference, no
// script, event handler or external URL can survive sanitizeHtml. The same
// sanitized HTML is used for the sandboxed preview, so model and preview start
// from the same approved document.

import { ATLAS_RENDER_TAGS, parseHtml, bodyChildren, sanitizeHtml, removedTotal } from "./html.mjs";

export const ATLAS_JS_DOCUMENT_LIMITS = Object.freeze({
  maxNodes: 300,
  maxElements: 120,
  maxDepth: 24,
  maxTextChars: 12000,
  maxAttrs: 12,
  maxAttrChars: 200,
  maxClassesPerElement: 8,
  maxTextNodeChars: 12000,
});

const ALLOWED_TAGS = new Set(ATLAS_RENDER_TAGS);
const ALLOWED_ATTRS = new Set(["id", "class", "href", "title", "aria-label", "lang", "dir", "role", "aria-labelledby", "aria-describedby", "type"]);

function textNode(node, counts, depth) {
  if (!node.text) return null;
  counts.nodes += 1;
  if (counts.nodes > ATLAS_JS_DOCUMENT_LIMITS.maxNodes) throw Error(`The document exceeds the ${ATLAS_JS_DOCUMENT_LIMITS.maxNodes}-node limit of the experimental JavaScript workspace.`);
  if (node.text.length > ATLAS_JS_DOCUMENT_LIMITS.maxTextNodeChars) throw Error(`A text node exceeds the ${ATLAS_JS_DOCUMENT_LIMITS.maxTextNodeChars}-character limit of the experimental JavaScript workspace.`);
  counts.textChars += node.text.length;
  if (counts.textChars > ATLAS_JS_DOCUMENT_LIMITS.maxTextChars) throw Error(`The document text exceeds the ${ATLAS_JS_DOCUMENT_LIMITS.maxTextChars}-character limit of the experimental JavaScript workspace.`);
  if (depth > ATLAS_JS_DOCUMENT_LIMITS.maxDepth) throw Error(`The document exceeds the depth limit (${ATLAS_JS_DOCUMENT_LIMITS.maxDepth}) of the experimental JavaScript workspace.`);
  return { type: "text", text: node.text };
}

function elementNode(node, counts, depth) {
  if (!ALLOWED_TAGS.has(node.tag)) throw Error(`Element <${String(node.tag).slice(0, 20)}> is outside the experimental JavaScript workspace subset.`);
  counts.nodes += 1;
  if (counts.nodes > ATLAS_JS_DOCUMENT_LIMITS.maxNodes) throw Error(`The document exceeds the ${ATLAS_JS_DOCUMENT_LIMITS.maxNodes}-node limit of the experimental JavaScript workspace.`);
  counts.elements += 1;
  if (counts.elements > ATLAS_JS_DOCUMENT_LIMITS.maxElements) throw Error(`The document exceeds the ${ATLAS_JS_DOCUMENT_LIMITS.maxElements}-element limit of the experimental JavaScript workspace.`);
  if (depth > ATLAS_JS_DOCUMENT_LIMITS.maxDepth) throw Error(`The document exceeds the depth limit (${ATLAS_JS_DOCUMENT_LIMITS.maxDepth}) of the experimental JavaScript workspace.`);
  const attrs = {};
  const entries = Object.entries(node.attrs ?? {});
  if (entries.length > ATLAS_JS_DOCUMENT_LIMITS.maxAttrs) throw Error(`An element has more than ${ATLAS_JS_DOCUMENT_LIMITS.maxAttrs} attributes.`);
  for (const [name, value] of entries) {
    if (!ALLOWED_ATTRS.has(name) || typeof value !== "string") throw Error(`Attribute "${String(name).slice(0, 30)}" is outside the experimental JavaScript workspace subset.`);
    if (value.length > ATLAS_JS_DOCUMENT_LIMITS.maxAttrChars) throw Error(`An attribute exceeds the ${ATLAS_JS_DOCUMENT_LIMITS.maxAttrChars}-character limit.`);
    if (name === "class") {
      const tokens = value.trim().split(/\s+/).filter(Boolean);
      if (!tokens.length || tokens.length > ATLAS_JS_DOCUMENT_LIMITS.maxClassesPerElement) throw Error(`An element has more than ${ATLAS_JS_DOCUMENT_LIMITS.maxClassesPerElement} classes.`);
    }
    attrs[name] = value;
  }
  const children = [];
  for (const child of node.children ?? []) {
    if (child.type === "text") {
      const converted = textNode(child, counts, depth + 1);
      if (converted) children.push(converted);
    } else if (child.type === "element") {
      children.push(elementNode(child, counts, depth + 1));
    }
  }
  return { type: "element", tag: node.tag, attrs, children };
}

// Returns { ok: true, document, safeHtml, removed, sanitized } or
// { ok: false, error, safeHtml, removed }. The input is always sanitized by the
// existing ATLAS HTML allowlist first; scripts, event handlers, unsafe URLs,
// forms, media, SVG/iframes and unsupported attributes never enter the model.
export function buildAtlasJsDocument(html) {
  const safe = sanitizeHtml(typeof html === "string" ? html : "");
  const removed = removedTotal(safe.removed);
  try {
    const reparsed = parseHtml(safe.html);
    const counts = { nodes: 0, elements: 0, textChars: 0 };
    const nodes = [];
    for (const raw of bodyChildren(reparsed)) {
      if (raw.type === "text") {
        const converted = textNode(raw, counts, 1);
        if (converted) nodes.push(converted);
      } else if (raw.type === "element") {
        nodes.push(elementNode(raw, counts, 1));
      }
    }
    return { ok: true, document: { nodes }, safeHtml: safe.html, removed, sanitized: removed === 0 };
  } catch (error) {
    return { ok: false, error: String(error?.message ?? error).slice(0, 300), safeHtml: safe.html, removed };
  }
}
