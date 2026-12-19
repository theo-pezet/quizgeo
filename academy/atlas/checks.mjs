// Deterministic ATLAS checks for Modules 0-1. They inspect the parsed HTML tree
// and a small static CSS cascade over the allowlisted rules. No check executes
// learner code, touches the live DOM or scores design beauty/subjective advice.
//
// Honest limits: the static cascade knows only the supported selector subset
// and properties; it does not render a layout engine, resolve inherited
// properties, fonts availability or pixel-perfect visual quality.
//
// Static viewport reference widths are the single source used by the checks,
// the preview width buttons/classes and the browser tests. They are two
// reference points only: no claim is made for every intermediate width.

import { cleanText, documentLang, elements, walk } from "./html.mjs";
import { splitCssValueTokens, isFullyTransparentColor, isLengthToken, mediaMatchesViewport } from "./css.mjs";

// Static checks evaluate the supported CSS subset at these two viewport
// widths. They validate declarations and media-query logic, not a real layout
// engine or pixel output; browser tests separately check real computed layout
// and the matching preview iframe widths.
export const ATLAS_STATIC_VIEWPORTS = Object.freeze({ mobile: 375, desktop: 900 });
const ATLAS_BREAKPOINT_FLOOR_PX = 640; // 40rem, the documented lower bound for a wider-layout breakpoint

const GENERIC_LINK_TEXT = new Set(["here", "click here", "link", "read more", "more", "this", "this link"]);
const HEADING_TAGS = ["h1", "h2", "h3", "h4", "h5", "h6"];
const VISIBLE_BORDER_STYLES = new Set(["solid", "dashed", "dotted", "double"]);

function attr(node, name) {
  return typeof node?.attrs?.[name] === "string" ? node.attrs[name] : "";
}

function isElementNode(node) {
  return node && node.type === "element";
}

export function documentParts(parsed) {
  const rootEls = (parsed?.root?.children ?? []).filter(isElementNode);
  const html = rootEls.length === 1 && rootEls[0].tag === "html" ? rootEls[0] : null;
  const htmlChildren = html ? (html.children ?? []).filter(isElementNode) : [];
  const heads = htmlChildren.filter((node) => node.tag === "head");
  const bodies = htmlChildren.filter((node) => node.tag === "body");
  return { rootEls, html, htmlChildren, heads, bodies, head: heads.length === 1 ? heads[0] : null, body: bodies.length === 1 ? bodies[0] : null };
}

function bodyOf(parsed) {
  return documentParts(parsed).body;
}

function headOf(parsed) {
  return documentParts(parsed).head;
}

function headingsInOrder(root) {
  const found = [];
  const visit = (node) => {
    if (!node) return;
    if (node.type === "element" && /^h[1-6]$/.test(node.tag)) found.push(node);
    for (const child of node.children ?? []) visit(child);
  };
  visit(root);
  return found;
}

function headingLevel(node) {
  return Number(node.tag.slice(1));
}

function idsIn(root) {
  const ids = new Set();
  if (!root) return ids;
  for (const el of elements(root)) {
    const id = attr(el, "id");
    if (id) ids.add(id);
  }
  return ids;
}

function linkProblems(links, ids) {
  const problems = [];
  for (const a of links) {
    const href = attr(a, "href");
    const text = cleanText(a);
    if (!href.startsWith("#") || !ids.has(href.slice(1))) problems.push("a link has no existing fragment target (" + (href || "missing href") + ")");
    else if (text.length < 3 || GENERIC_LINK_TEXT.has(text.toLowerCase())) problems.push("a link needs descriptive text instead of " + JSON.stringify(text || "(empty)"));
  }
  return problems;
}

function hasNonEmptyTitle(parsed) {
  const head = headOf(parsed);
  if (!head) return false;
  return elements(head, "title").some((t) => cleanText(t).length > 0);
}

function metaInHead(parsed) {
  const head = headOf(parsed);
  return head ? elements(head, "meta") : [];
}

function hasCharset(parsed) {
  return metaInHead(parsed).some((m) => attr(m, "charset").trim().toLowerCase() === "utf-8");
}

function hasViewport(parsed) {
  return metaInHead(parsed).some((m) => attr(m, "name").toLowerCase() === "viewport" && /width\s*=\s*device-width/i.test(attr(m, "content")));
}

export function lengthPx(token) {
  const raw = String(token ?? "").trim().toLowerCase();
  if (raw === "0") return 0;
  const match = /^(-?(?:\d+|\d*\.\d+))(px|rem|em)$/i.exec(raw);
  if (!match) return null;
  const n = Number(match[1]);
  if (!Number.isFinite(n)) return null;
  const unit = match[2].toLowerCase();
  return unit === "px" ? n : n * 16;
}

export function spacingLengths(value) {
  return splitCssValueTokens(String(value ?? ""))
    .map(lengthPx)
    .filter((n) => n !== null);
}

export function hasSpacingAtLeast(value, min = 16) {
  return spacingLengths(value).some((n) => n >= min);
}

export function hasPositiveLength(value) {
  return spacingLengths(value).some((n) => n > 0);
}

export function isVisibleColor(value) {
  const raw = String(value ?? "").trim();
  return Boolean(raw) && !isFullyTransparentColor(raw);
}

function borderTokensParts(value) {
  let widthPx = null;
  let style = null;
  let color = null;
  for (const rawToken of splitCssValueTokens(String(value ?? ""))) {
    const lower = rawToken.toLowerCase();
    if (["thin", "medium", "thick"].includes(lower)) {
      widthPx = lower === "thin" ? 1 : lower === "medium" ? 3 : 5;
    } else if (VISIBLE_BORDER_STYLES.has(lower) || lower === "none" || lower === "hidden") {
      style = lower;
    } else if (lengthPx(rawToken) !== null) {
      widthPx = lengthPx(rawToken);
    } else if (/^(?:#|rgb|rgba|hsl|hsla)/i.test(rawToken) || /^[a-z]+$/i.test(rawToken)) {
      color = rawToken;
    }
  }
  return { widthPx, style, color };
}

export function isBorder(value) {
  const parsed = borderTokensParts(value);
  return parsed.widthPx !== null && parsed.widthPx > 0 && VISIBLE_BORDER_STYLES.has(parsed.style) && (parsed.color === null || !isFullyTransparentColor(parsed.color));
}

// ---------- Static selector matching and cascade (supported subset only) ----------

// Bounded LRU cache shared by repeated evaluations: learner selectors cannot
// grow process memory without limit across many checks. Per-evaluation work is
// already bounded by input limits (CSS chars, rules, selector/value lengths).
export const ATLAS_SELECTOR_CACHE_LIMIT = 256;
const selectorCache = new Map();

export function selectorCacheSize() {
  return selectorCache.size;
}

function parseCompound(token) {
  let rest = token;
  let tag = null;
  let id = null;
  let ids = 0;
  const classes = [];
  const pseudos = [];
  if (rest.startsWith("*")) {
    rest = rest.slice(1);
  } else {
    const m = /^[A-Za-z][A-Za-z0-9-]*/.exec(rest);
    if (m) {
      tag = m[0].toLowerCase();
      rest = rest.slice(m[0].length);
    }
  }
  while (rest) {
    if (rest[0] === ".") {
      const m = /^\.([A-Za-z][A-Za-z0-9_-]*)/.exec(rest);
      if (!m) return null;
      classes.push(m[1]);
      rest = rest.slice(m[0].length);
    } else if (rest[0] === "#") {
      const m = /^#([A-Za-z][A-Za-z0-9_-]*)/.exec(rest);
      if (!m) return null;
      id = m[1];
      ids++;
      rest = rest.slice(m[0].length);
    } else if (rest[0] === ":") {
      const m = /^:(hover|focus)/.exec(rest);
      if (!m) return null;
      pseudos.push(m[1]);
      rest = rest.slice(m[0].length);
    } else {
      return null;
    }
  }
  return { tag, id, classes, pseudos, statePseudo: pseudos.length > 0, specificity: [ids, classes.length + pseudos.length, tag ? 1 : 0] };
}

function compileSelectorString(selector) {
  const tokens = String(selector ?? "")
    .trim()
    .replace(/\s*>\s*/g, " > ")
    .replace(/\s+/g, " ")
    .split(" ");
  const parts = [];
  let nextCombinator = null;
  for (const token of tokens) {
    if (token === ">") {
      nextCombinator = ">";
      continue;
    }
    const compound = parseCompound(token);
    if (!compound) return null;
    parts.push({ ...compound, combinator: parts.length === 0 ? null : nextCombinator ?? " " });
    nextCombinator = null;
  }
  return parts.length ? parts : null;
}

function compiledSelector(selector) {
  if (selectorCache.has(selector)) {
    const hit = selectorCache.get(selector);
    selectorCache.delete(selector);
    selectorCache.set(selector, hit);
    return hit;
  }
  const compiled = compileSelectorString(selector);
  selectorCache.set(selector, compiled);
  while (selectorCache.size > ATLAS_SELECTOR_CACHE_LIMIT) {
    const oldest = selectorCache.keys().next().value;
    selectorCache.delete(oldest);
  }
  return compiled;
}

function compareSpecificity(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

// Specificity of the whole supported selector (sum of every compound), so a
// descendant selector such as `main .card` correctly outranks `.card`.
function compiledSpecificity(compiled) {
  const total = [0, 0, 0];
  for (const part of compiled) {
    for (let i = 0; i < 3; i++) total[i] += part.specificity[i];
  }
  return total;
}

function matchesCompound(el, compound) {
  if (!isElementNode(el) || compound.statePseudo) return false;
  if (compound.tag && el.tag !== compound.tag) return false;
  if (compound.id && attr(el, "id") !== compound.id) return false;
  if (compound.classes.length) {
    const classes = new Set(attr(el, "class").split(/\s+/).filter(Boolean));
    if (!compound.classes.every((name) => classes.has(name))) return false;
  }
  return true;
}

function matchesCompiled(el, parts, index, parentMap) {
  if (!matchesCompound(el, parts[index])) return false;
  if (index === 0) return true;
  const parent = parentMap.get(el);
  if (parts[index].combinator === ">") return Boolean(parent && isElementNode(parent) && matchesCompiled(parent, parts, index - 1, parentMap));
  let ancestor = parent;
  while (ancestor && isElementNode(ancestor)) {
    if (matchesCompiled(ancestor, parts, index - 1, parentMap)) return true;
    ancestor = parentMap.get(ancestor);
  }
  return false;
}

function buildParentMap(root) {
  const map = new Map();
  const visit = (node, parent) => {
    if (!node) return;
    if (isElementNode(node)) map.set(node, parent);
    for (const child of node.children ?? []) visit(child, isElementNode(node) ? node : parent);
  };
  visit(root, null);
  return map;
}

export function createStyleEngine(parsed, css, { viewportWidth = ATLAS_STATIC_VIEWPORTS.desktop } = {}) {
  const parentMap = buildParentMap(parsed.root);
  const rules = css.rules
    .map((rule, ruleIndex) => ({ rule, ruleIndex }))
    .filter(({ rule }) => mediaMatchesViewport(rule.media, viewportWidth))
    .map(({ rule, ruleIndex }) => ({
      rule,
      ruleIndex,
      declarationOrder: Array.isArray(rule.declarationOrder) ? rule.declarationOrder : Object.keys(rule.declarations),
      selectors: rule.selectors.map(compiledSelector).filter(Boolean),
    }));
  const cache = new WeakMap();

  function entries(el) {
    if (!isElementNode(el)) return {};
    if (cache.has(el)) return cache.get(el);
    const resolved = {};
    for (const { rule, ruleIndex, declarationOrder, selectors } of rules) {
      let bestSpec = null;
      for (const compiled of selectors) {
        if (!compiled || !matchesCompiled(el, compiled, compiled.length - 1, parentMap)) continue;
        const spec = compiledSpecificity(compiled);
        if (!bestSpec || compareSpecificity(spec, bestSpec) > 0) bestSpec = spec;
      }
      if (!bestSpec) continue;
      for (let declIndex = 0; declIndex < declarationOrder.length; declIndex++) {
        const prop = declarationOrder[declIndex];
        const value = rule.declarations[prop];
        if (value === undefined) continue;
        // Global source order = rule position then declaration position inside
        // that rule, so shorthand/longhand order is exact within a rule too.
        const order = ruleIndex * 1000 + declIndex;
        const previous = resolved[prop];
        if (!previous || compareSpecificity(bestSpec, previous.spec) > 0 || (compareSpecificity(bestSpec, previous.spec) === 0 && order >= previous.order)) {
          resolved[prop] = { value, spec: bestSpec, order };
        }
      }
    }
    cache.set(el, resolved);
    return resolved;
  }

  function value(el, prop) {
    const entry = entries(el)[prop];
    return entry ? entry.value : null;
  }

  function matchesSelector(el, selector) {
    const compiled = compiledSelector(selector);
    return Boolean(compiled && matchesCompiled(el, compiled, compiled.length - 1, parentMap));
  }

  return { entries, value, matchesSelector, parentMap };
}

function entryAfter(entry, base) {
  if (!entry) return false;
  if (!base) return true;
  const cmp = compareSpecificity(entry.spec, base.spec);
  return cmp > 0 || (cmp === 0 && entry.order >= base.order);
}

function spacingToken(token) {
  const lower = String(token ?? "").toLowerCase();
  if (lower === "auto") return { auto: true, px: null };
  const px = lengthPx(token);
  return { auto: false, px };
}

function expandBoxTokens(value) {
  const tokens = splitCssValueTokens(String(value ?? ""));
  if (tokens.length < 1 || tokens.length > 4) return null;
  const vals = tokens.map(spacingToken);
  if (vals.length === 1) return [vals[0], vals[0], vals[0], vals[0]];
  if (vals.length === 2) return [vals[0], vals[1], vals[0], vals[1]];
  if (vals.length === 3) return [vals[0], vals[1], vals[2], vals[1]];
  return vals;
}

function resolvedBoxSides(engine, el, kind) {
  const style = engine.entries(el);
  const shorthand = style[kind];
  const base = shorthand ? expandBoxTokens(shorthand.value) : null;
  const sides = ["top", "right", "bottom", "left"].map((side, index) => {
    let result = base ? base[index] : null;
    const longhand = style[`${kind}-${side}`];
    if (longhand && entryAfter(longhand, shorthand)) result = spacingToken(longhand.value);
    return result;
  });
  return sides;
}

function spacingCheck(engine, el, kind, min) {
  const sides = resolvedBoxSides(engine, el, kind);
  if (!sides.some((side) => side && !side.auto && side.px !== null && side.px >= min)) return false;
  if (sides.some((side) => side && !side.auto && (side.px === null || side.px < 0))) return false;
  return true;
}

function positiveLengthOn(engine, el, prop) {
  const value = engine.value(el, prop);
  if (!value) return false;
  return splitCssValueTokens(value).some((token) => {
    const px = lengthPx(token);
    return px !== null && px > 0;
  });
}

function expandFourTokens(value) {
  const tokens = splitCssValueTokens(String(value ?? ""));
  if (tokens.length < 1 || tokens.length > 4) return null;
  if (tokens.length === 1) return [tokens[0], tokens[0], tokens[0], tokens[0]];
  if (tokens.length === 2) return [tokens[0], tokens[1], tokens[0], tokens[1]];
  if (tokens.length === 3) return [tokens[0], tokens[1], tokens[2], tokens[1]];
  return tokens;
}

function borderWidthValue(token) {
  const lower = String(token ?? "").trim().toLowerCase();
  if (["thin", "medium", "thick"].includes(lower)) return lower === "thin" ? 1 : lower === "medium" ? 3 : 5;
  return lengthPx(token);
}

// Resolve every side independently across border shorthand, side shorthands
// (border-top/...), and border-width/style/color longhands, honoring full
// specificity then source/declaration order. Omitted components in a border
// shorthand reset to CSS initial values (medium width, style none, currentColor).
function effectiveBorderSides(engine, el) {
  const style = engine.entries(el);
  const sideNames = ["top", "right", "bottom", "left"];
  const result = Object.fromEntries(sideNames.map((side) => [side, { widthPx: null, style: null, color: null }]));
  const entries = [];
  for (const prop of ["border", "border-width", "border-style", "border-color", "border-top", "border-right", "border-bottom", "border-left"]) {
    if (style[prop]) entries.push({ prop, entry: style[prop] });
  }
  entries.sort((a, b) => {
    const bySpec = compareSpecificity(a.entry.spec, b.entry.spec);
    return bySpec !== 0 ? bySpec : a.entry.order - b.entry.order;
  });
  const applyShorthand = (side, value) => {
    const parsed = borderTokensParts(value);
    result[side].widthPx = parsed.widthPx !== null ? parsed.widthPx : 3;
    result[side].style = parsed.style !== null ? parsed.style : "none";
    result[side].color = parsed.color;
  };
  for (const { prop, entry } of entries) {
    if (prop === "border") {
      for (const side of sideNames) applyShorthand(side, entry.value);
    } else if (/^border-(top|right|bottom|left)$/.test(prop)) {
      applyShorthand(prop.slice("border-".length), entry.value);
    } else if (prop === "border-width") {
      const vals = expandFourTokens(entry.value);
      if (vals) sideNames.forEach((side, index) => {
        const px = borderWidthValue(vals[index]);
        if (px !== null) result[side].widthPx = px;
      });
    } else if (prop === "border-style") {
      const vals = expandFourTokens(entry.value);
      if (vals) sideNames.forEach((side, index) => { result[side].style = String(vals[index]).toLowerCase(); });
    } else if (prop === "border-color") {
      const vals = expandFourTokens(entry.value);
      if (vals) sideNames.forEach((side, index) => { result[side].color = vals[index]; });
    }
  }
  return result;
}

function inheritedValue(engine, el, prop) {
  let node = el;
  while (isElementNode(node)) {
    const entry = engine.entries(node)[prop];
    if (entry) return entry.value;
    node = engine.parentMap.get(node);
  }
  return null;
}

// `color: currentColor` on the color property behaves as inherited color;
// skip it when resolving the effective text colour of an element.
function inheritedTextColor(engine, el) {
  let node = el;
  while (isElementNode(node)) {
    const entry = engine.entries(node).color;
    if (entry && entry.value.trim().toLowerCase() !== "currentcolor") return entry.value;
    node = engine.parentMap.get(node);
  }
  return null;
}

function directText(node) {
  return (node.children ?? [])
    .filter((child) => child.type === "text")
    .map((child) => child.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function isZeroFontSize(value) {
  const tokens = splitCssValueTokens(String(value ?? ""));
  if (tokens.length !== 1) return false;
  const token = tokens[0].toLowerCase();
  const match = /^([+-]?(?:\d+|\d*\.\d+))(?:px|rem|em|%|vh|vw|ch|fr|pt)?$/.exec(token);
  return Boolean(match) && Number(match[1]) === 0;
}

function borderCheck(engine, el) {
  const sides = effectiveBorderSides(engine, el);
  for (const side of ["top", "right", "bottom", "left"]) {
    const border = sides[side];
    if (border.widthPx === null || border.widthPx <= 0 || !VISIBLE_BORDER_STYLES.has(border.style)) return false;
    let color = border.color;
    // The default border colour and currentColor both use the element's color.
    if (color === null || color.toLowerCase() === "currentcolor") color = inheritedTextColor(engine, el);
    if (color && isFullyTransparentColor(color)) return false;
  }
  return true;
}

function elementsWithClass(root, className) {
  if (!root) return [];
  return elements(root).filter((el) => new Set(attr(el, "class").split(/\s+/).filter(Boolean)).has(className));
}

function bodyOrFail(parsed, label = "page content") {
  const body = bodyOf(parsed);
  return body ? { body } : { error: `Add a real <body> element containing the ${label}.` };
}

// ---------- Module 1 layout helpers (supported static subset only) ----------

function eachViewport(context, testFn) {
  const widths = [ATLAS_STATIC_VIEWPORTS.mobile, ATLAS_STATIC_VIEWPORTS.desktop];
  for (const width of widths) {
    const engine = typeof context.engineAt === "function" ? context.engineAt(width) : context.engine;
    if (!engine || !testFn(engine, width)) return false;
  }
  return true;
}

function engineAtWidth(context, width) {
  return typeof context.engineAt === "function" ? context.engineAt(width) : context.engine;
}

function cssText(engine, el, prop) {
  const value = engine?.value(el, prop);
  return value === null || value === undefined ? "" : String(value).trim().toLowerCase();
}

function isFlexContainer(engine, el) {
  return ["flex", "inline-flex"].includes(cssText(engine, el, "display"));
}

function isGridContainer(engine, el) {
  return ["grid", "inline-grid"].includes(cssText(engine, el, "display"));
}

function hasGapAtLeast(engine, el, minPx = 8) {
  return spacingLengths(engine?.value(el, "gap")).some((n) => n >= minPx);
}

function horizontalGapPx(value) {
  const tokens = splitCssValueTokens(String(value ?? "").trim().toLowerCase());
  if (!tokens.length || tokens.length > 2) return null;
  // CSS gap shorthand: one value sets row and column gaps; two values set row then column.
  const columnToken = tokens.length === 2 ? tokens[1] : tokens[0];
  return lengthPx(columnToken);
}

// Static, deliberately bounded grid-column inspection (not a layout engine):
// - a column track must be a supported keyword or a strictly positive length
//   (zero-sized tracks such as 0px are refused);
// - at a reference viewport, the sum of definite widths we can estimate
//   (px, rem/em at 16px, pt, %/vw of the reference width) plus the known
//   horizontal gaps must not exceed that viewport width. This refuses manifest
//   contradictions such as three 1000px columns at the 900px desktop reference
//   while still accepting fixed tracks that fit (for example 200px 1fr 200px).
// - fr, auto/min-content/max-content and ch/vh tracks are counted as positive
//   tracks but not measured: container caps, minmax()/repeat() (unsupported),
//   wrapping, nested grids and actual rendered glyph widths are not simulated.
function gridTrackCount(value, viewportWidth = null, gapValue = "") {
  const tokens = splitCssValueTokens(String(value ?? "")).map((t) => t.toLowerCase());
  if (!tokens.length || (tokens.length === 1 && tokens[0] === "none")) return 0;
  if (tokens.length > 6) return 0;
  let definitePx = 0;
  for (const token of tokens) {
    if (["auto", "min-content", "max-content"].includes(token)) continue;
    if (!isLengthToken(token) || token === "0") return 0;
    const match = /^(\d+|\d*\.\d+)(px|rem|em|%|vh|vw|ch|fr|pt)$/.exec(token);
    if (!match) return 0;
    const amount = Number(match[1]);
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    const unit = match[2];
    if (unit === "px") definitePx += amount;
    else if (unit === "rem" || unit === "em") definitePx += amount * 16;
    else if (unit === "pt") definitePx += amount * (4 / 3);
    else if ((unit === "%" || unit === "vw") && Number.isFinite(viewportWidth)) definitePx += (amount / 100) * viewportWidth;
    // fr, vh and ch remain accepted positive tracks without a definite width estimate.
  }
  if (Number.isFinite(viewportWidth)) {
    const gap = horizontalGapPx(gapValue);
    const totalGapPx = gap !== null && gap > 0 ? (tokens.length - 1) * gap : 0;
    if (definitePx + totalGapPx > viewportWidth) return 0;
  }
  return tokens.length;
}

function flexGrowAtLeast(engine, el, min = 1) {
  const raw = cssText(engine, el, "flex-grow");
  return /^(?:\d+|\d*\.\d+)$/.test(raw) && Number(raw) >= min;
}

function isPercent(value, percent) {
  const tokens = splitCssValueTokens(String(value ?? "")).map((t) => t.toLowerCase());
  return tokens.length === 1 && tokens[0] === `${percent}%`;
}

function relativeRemValue(value) {
  const tokens = splitCssValueTokens(String(value ?? "")).map((t) => t.toLowerCase());
  if (tokens.length !== 1) return null;
  const m = /^(\d+|\d*\.\d+)(rem|em)$/.exec(tokens[0]);
  return m ? Number(m[1]) : null;
}

function pxLengthValue(value) {
  const tokens = splitCssValueTokens(String(value ?? "").trim());
  if (tokens.length !== 1) return null;
  return lengthPx(tokens[0]);
}

function vhValue(value) {
  const tokens = splitCssValueTokens(String(value ?? "")).map((t) => t.toLowerCase());
  if (tokens.length !== 1) return null;
  const m = /^(\d+|\d*\.\d+)vh$/.exec(tokens[0]);
  return m ? Number(m[1]) : null;
}

function baseDeclarations(css, selector) {
  const merged = {};
  for (const rule of css.rules) {
    if (rule.media || !rule.selectors.includes(selector)) continue;
    const order = Array.isArray(rule.declarationOrder) ? rule.declarationOrder : Object.keys(rule.declarations);
    for (const prop of order) merged[prop] = rule.declarations[prop];
  }
  return merged;
}

function baseValue(css, selector, prop) {
  const v = baseDeclarations(css, selector)[prop];
  return v === undefined ? "" : String(v).trim().toLowerCase();
}

function maxMediaRules(css, feature) {
  return css.rules.filter((rule) => rule.media?.feature === feature);
}

function hasBreakpoint(css, minPx = ATLAS_BREAKPOINT_FLOOR_PX, maxPx = ATLAS_STATIC_VIEWPORTS.desktop) {
  return css.rules.some((rule) => rule.media?.feature === "min-width" && rule.media.px >= minPx && rule.media.px <= maxPx);
}

function classElements(parsed, className) {
  const body = bodyOf(parsed);
  return body ? elementsWithClass(body, className) : [];
}

function flexNavigationOk(engine, el) {
  return isFlexContainer(engine, el) && cssText(engine, el, "flex-wrap") === "wrap";
}

function universalBorderBoxAt(css, context) {
  if (!css.rules.some((rule) => !rule.media && rule.selectors.includes("*") && rule.declarations["box-sizing"] === "border-box")) return false;
  const body = bodyOf(context.parsed);
  if (!body) return false;
  return eachViewport(context, (engine) => elements(body).concat([body]).every((el) => cssText(engine, el, "box-sizing") === "border-box"));
}

// ---------- Common checks (every work item) ----------

const documentStructureCheck = {
  id: "document-structure",
  label: "Valid HTML document skeleton",
  test: ({ parsed }) => {
    if (parsed.doctype !== "html") return "Start the file with <!doctype html>.";
    if (parsed.lateDoctype) return "Place <!doctype html> before the <html> element.";
    const parts = documentParts(parsed);
    if (!parts.html) return "Root the document with a single <html> element.";
    if (parts.rootEls.length !== 1) return "Keep a single <html> element at the document root (no elements outside it).";
    const hasStrayText = (parsed.root.children ?? []).some((child) => child.type === "text" && child.text.trim().length > 0)
      || (parts.html.children ?? []).some((child) => child.type === "text" && child.text.trim().length > 0);
    if (hasStrayText) return "Keep visible text inside <body> and elements inside <head> or <body>.";
    const childTags = parts.htmlChildren.map((child) => child.tag);
    if (childTags.length !== 2 || childTags[0] !== "head" || childTags[1] !== "body") {
      return "Structure the document as <html><head>...</head><body>...</body></html> with one <head> followed by one <body>.";
    }
    return true;
  },
};

const cssContradictionsCheck = {
  id: "css-contradictions",
  label: "No contradictory CSS hiding the expected result",
  test: (context) => {
    const { parsed, engine } = context;
    if (!engine) return true;
    const engines = Array.isArray(context.engines) && context.engines.length ? context.engines : [engine];
    const parts = documentParts(parsed);
    const nodes = new Set();
    if (parts.html) {
      walk(parts.html, (node) => {
        if (isElementNode(node)) nodes.add(node);
      });
    }
    for (const viewEngine of engines) {
      for (const node of nodes) {
        const display = viewEngine.value(node, "display");
        if (typeof display === "string" && display.toLowerCase() === "none") {
          const isStructural = node === parts.html || node === parts.head || node === parts.body;
          if (isStructural || cleanText(node).trim().length > 0) {
            return "A CSS rule hides content with display: none, which contradicts the expected visible page.";
          }
        }
      }
      // Text visibility: the static engine only models inheritance of the two
      // inherited properties relevant here (font-size, color), not full layout.
      // A direct text node hidden by an inherited zero font-size or a fully
      // transparent colour contradicts the expected visible page.
      const scope = parts.body ?? parts.html;
      if (scope) {
        let hidden = null;
        walk(scope, (node) => {
          if (hidden || !isElementNode(node) || !directText(node)) return;
          const fontSize = inheritedValue(viewEngine, node, "font-size");
          if (fontSize && isZeroFontSize(fontSize)) {
            hidden = "font-size: 0 hides inherited text";
            return;
          }
          const color = inheritedTextColor(viewEngine, node);
          if (color && isFullyTransparentColor(color)) hidden = "a fully transparent colour hides inherited text";
        });
        if (hidden) return `A CSS rule is contradictory: ${hidden}, which contradicts the expected visible page.`;
      }
    }
    return true;
  },
};

const headingChecks = {
  id: "heading-hierarchy",
  label: "Heading hierarchy",
  test: ({ parsed }) => {
    const body = bodyOf(parsed);
    if (!body) return "Add a <body> element with headings.";
    const headings = headingsInOrder(body);
    if (!headings.length) return "Add headings to the page.";
    if (!headings.every((h) => cleanText(h).length > 0)) return "Every heading needs visible text.";
    const levels = headings.map(headingLevel);
    if (levels[0] !== 1) return "The first heading must be an h1.";
    for (let i = 1; i < levels.length; i++) {
      if (levels[i] > levels[i - 1] + 1) return `The outline skips from h${levels[i - 1]} to h${levels[i]}; do not skip heading levels.`;
    }
    return true;
  },
};

const checksByWork = {
  "atlas.html-document": [
    {
      id: "doctype",
      label: "HTML5 doctype",
      test: ({ parsed }) => (parsed.doctype === "html" && !parsed.lateDoctype ? true : "Start the document with <!doctype html> before <html>."),
    },
    {
      id: "html-lang",
      label: "Document language",
      test: ({ parsed }) => (documentLang(parsed) ? true : 'Add a valid lang attribute to <html>, for example lang="en".'),
    },
    {
      id: "title",
      label: "Non-empty title in head",
      test: ({ parsed }) => (hasNonEmptyTitle(parsed) ? true : "Add a non-empty <title> inside <head>."),
    },
    {
      id: "charset",
      label: "UTF-8 charset in head",
      test: ({ parsed }) => (hasCharset(parsed) ? true : 'Add <meta charset="utf-8"> inside <head>.'),
    },
    {
      id: "viewport",
      label: "Mobile viewport in head",
      test: ({ parsed }) => (hasViewport(parsed) ? true : 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> inside <head>.'),
    },
    {
      id: "body-content",
      label: "Real body with visible content",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a real <body> element with visible content.";
        return cleanText(body).trim().length > 0 ? true : "Add visible content inside <body> (the head and title do not count).";
      },
    },
  ],
  "atlas.html-headings": [
    {
      id: "single-h1",
      label: "Exactly one h1",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> element with one <h1>.";
        const h1s = elements(body, "h1");
        if (h1s.length !== 1) return `Use exactly one <h1> in the body; found ${h1s.length}.`;
        if (cleanText(h1s[0]).length === 0) return "The <h1> needs visible text.";
        return true;
      },
    },
    {
      id: "three-headings",
      label: "At least three headings",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> element with headings.";
        return headingsInOrder(body).length >= 3 ? true : "Use at least three headings in the body to structure the page.";
      },
    },
    {
      id: "first-heading-h1",
      label: "First heading is h1",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> element with headings.";
        const headings = headingsInOrder(body);
        if (!headings.length) return "Add a page heading in the body.";
        return headingLevel(headings[0]) === 1 ? true : "The first heading in the body must be the <h1>.";
      },
    },
    headingChecks,
  ],
  "atlas.html-sections-links": [
    {
      id: "landmarks",
      label: "Header, nav, main and footer landmarks",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> with header, nav, main and footer landmarks.";
        const missing = ["header", "nav", "main", "footer"].filter((tag) => elements(body, tag).length === 0);
        return missing.length ? `Add these landmarks inside <body>: ${missing.map((t) => `<${t}>`).join(", ")}.` : true;
      },
    },
    {
      id: "main-sections",
      label: "At least two main sections",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        const main = body ? elements(body, "main")[0] : null;
        if (!main) return "Add a <main> landmark inside <body>.";
        const sections = elements(main, "section");
        if (sections.length < 2) return "Inside <main>, add at least two <section> elements.";
        const missingHeading = sections.some((s) => !["h2", "h3", "h4", "h5", "h6"].some((tag) => elements(s, tag).some((h) => cleanText(h).length > 0)));
        return missingHeading ? "Each <section> needs a non-empty heading." : true;
      },
    },
    {
      id: "services-list",
      label: "List of at least three items",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        const main = body ? elements(body, "main")[0] : null;
        if (!main) return "Add a <main> landmark with a list inside.";
        const lists = elements(main, "ul").concat(elements(main, "ol"));
        const ok = lists.some((list) => {
          const items = (list.children ?? []).filter((node) => node.type === "element" && node.tag === "li");
          return items.length >= 3 && items.every((li) => cleanText(li).length > 0);
        });
        return ok ? true : "Add a <ul> or <ol> inside <main> with at least three non-empty <li> items.";
      },
    },
    {
      id: "nav-links",
      label: "Descriptive internal navigation links",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        const nav = body ? elements(body, "nav")[0] : null;
        if (!nav) return "Add a <nav> inside <body> with links to the page sections.";
        const links = elements(nav, "a");
        if (links.length < 2) return "Add at least two links inside <nav>.";
        const problems = linkProblems(links, idsIn(body));
        if (problems.length) return problems[0] + ".";
        const targets = new Set(links.map((a) => attr(a, "href").slice(1)));
        if (!targets.has("about") || !targets.has("services")) return "Link to both #about and #services from <nav>.";
        return true;
      },
    },
  ],
  "atlas.html-accessibility": [
    {
      id: "lang",
      label: "Valid document language",
      test: ({ parsed }) => (documentLang(parsed) ? true : 'Add a valid lang attribute to <html>, for example lang="en".'),
    },
    {
      id: "main-and-h1",
      label: "Main landmark with id main and one h1",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> with one <main> and one <h1>.";
        const mains = elements(body, "main");
        if (mains.length !== 1 || attr(mains[0], "id") !== "main") return 'Use one <main> element with id="main" in the body.';
        const h1s = elements(body, "h1");
        if (h1s.length !== 1 || cleanText(h1s[0]).length === 0) return "Keep exactly one non-empty <h1> in the body.";
        return true;
      },
    },
    {
      id: "nav-label",
      label: "Labelled navigation",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> with a <nav> landmark.";
        const navs = elements(body, "nav");
        if (!navs.length) return "Add a <nav> landmark in the body.";
        return navs.every((nav) => attr(nav, "aria-label").trim().length > 0) ? true : 'Give each <nav> a non-empty aria-label, for example aria-label="Main navigation".';
      },
    },
    {
      id: "skip-link",
      label: "Skip link to main content",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> with a skip link as its first link.";
        const links = elements(body, "a");
        if (!links.length) return "Add a skip link as the first link in <body>.";
        const first = links[0];
        const href = attr(first, "href");
        const text = cleanText(first);
        return href === "#main" && /skip/i.test(text) ? true : 'Make the first link in <body> a skip link: <a href="#main">Skip to main content</a>.';
      },
    },
    {
      id: "descriptive-links",
      label: "Descriptive links with existing targets",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> with descriptive links.";
        const problems = linkProblems(elements(body, "a"), idsIn(body));
        return problems.length ? problems[0] + "." : true;
      },
    },
  ],
  "atlas.css-selectors": [
    {
      id: "body-typography",
      label: "Body font-family and visible color",
      test: ({ parsed, engine }) => {
        const parts = documentParts(parsed);
        if (!parts.body) return "Add a real <body> element in the HTML.";
        if (!isVisibleColor(engine.value(parts.body, "color"))) return "Give the body element a valid visible color (hex, rgb/hsl or named CSS colour); invalid values such as not-a-real-colour are refused.";
        if (!engine.value(parts.body, "font-family")) return "Give the body element a valid font-family list (not a length such as 20px).";
        return true;
      },
    },
    {
      id: "header-colours",
      label: ".site-header background-color and color on a matching element",
      test: ({ parsed, engine }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> containing an element with class site-header.";
        const headers = elementsWithClass(body, "site-header");
        if (!headers.length) return "Add an element with class site-header in the body so the .site-header rule applies to it.";
        return headers.every((header) => isVisibleColor(engine.value(header, "background-color")) && isVisibleColor(engine.value(header, "color")))
          ? true
          : "The .site-header element needs a valid visible background-color and color.";
      },
    },
    {
      id: "h1-size",
      label: "h1 font-size on a real h1",
      test: ({ parsed, engine }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> containing an h1.";
        const h1s = elements(body, "h1");
        if (!h1s.length) return "Add an h1 element in the body so the h1 rule applies to it.";
        return h1s.every((h1) => positiveLengthOn(engine, h1, "font-size")) ? true : "Give h1 a positive font-size with a valid unit (for example 2rem).";
      },
    },
    {
      id: "link-colour",
      label: "a visible color on a real link",
      test: ({ parsed, engine }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> containing a link.";
        const links = elements(body, "a");
        if (!links.length) return "Add an a element in the body so the a rule applies to it.";
        return links.every((link) => isVisibleColor(engine.value(link, "color"))) ? true : "Give links a valid visible color.";
      },
    },
  ],
  "atlas.css-box-model": [
    {
      id: "box-sizing",
      label: "Universal border-box sizing",
      test: ({ parsed, css, engine }) => {
        const hasUniversal = css.rules.some((rule) => !rule.media && rule.selectors.includes("*") && rule.declarations["box-sizing"] === "border-box");
        if (!hasUniversal) return "Add * { box-sizing: border-box; }.";
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> element to apply box-sizing to.";
        const cands = elements(body).concat([body]);
        return cands.every((el) => engine.value(el, "box-sizing") === "border-box")
          ? true
          : "Another CSS rule overrides border-box sizing; keep * { box-sizing: border-box; } effective on the page elements.";
      },
    },
    {
      id: "card-padding",
      label: ".card padding of at least 16px on a matching element",
      test: ({ parsed, engine }) => {
        const body = bodyOf(parsed);
        const cards = body ? elementsWithClass(body, "card") : [];
        if (!cards.length) return "Add an element with class card in the body.";
        return cards.every((card) => spacingCheck(engine, card, "padding", 16))
          ? true
          : "Give .card padding of at least 16px (for example padding: 24px;).";
      },
    },
    {
      id: "card-border",
      label: ".card visible border on a matching element",
      test: ({ parsed, engine }) => {
        const body = bodyOf(parsed);
        const cards = body ? elementsWithClass(body, "card") : [];
        if (!cards.length) return "Add an element with class card in the body.";
        return cards.every((card) => borderCheck(engine, card))
          ? true
          : "Give .card a visible border with a positive width and a solid/dashed/dotted/double style, for example border: 1px solid #d6dde0;.";
      },
    },
    {
      id: "card-margin",
      label: ".card margin spacing of at least 16px on a matching element",
      test: ({ parsed, engine }) => {
        const body = bodyOf(parsed);
        const cards = body ? elementsWithClass(body, "card") : [];
        if (!cards.length) return "Add an element with class card in the body.";
        return cards.every((card) => spacingCheck(engine, card, "margin", 16))
          ? true
          : "Give .card margin spacing of at least 16px (for example margin: 24px auto;).";
      },
    },
  ],
  "atlas.company-page": [
    {
      id: "doctype-lang",
      label: "HTML5 doctype and document language",
      test: ({ parsed }) => (parsed.doctype === "html" && !parsed.lateDoctype && documentLang(parsed) ? true : 'Start with <!doctype html> before <html> and give <html> a valid lang attribute such as lang="en".'),
    },
    {
      id: "head-meta",
      label: "Title, charset and mobile viewport in head",
      test: ({ parsed }) => {
        if (!hasNonEmptyTitle(parsed)) return "Add a non-empty <title> in <head>.";
        if (!hasCharset(parsed)) return 'Add <meta charset="utf-8"> in <head>.';
        if (!hasViewport(parsed)) return 'Add a viewport <meta> tag with width=device-width in <head>.';
        return true;
      },
    },
    {
      id: "landmarks",
      label: "Header, nav, main and footer landmarks",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> with header, nav, main and footer landmarks.";
        const missing = ["header", "nav", "main", "footer"].filter((tag) => elements(body, tag).length === 0);
        if (missing.length) return `Add these landmarks inside <body>: ${missing.map((t) => `<${t}>`).join(", ")}.`;
        if (elements(body, "main").length !== 1) return "Use exactly one <main> landmark inside <body>.";
        return true;
      },
    },
    {
      id: "heading-hierarchy",
      label: "One h1 and no skipped heading levels",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> with headings.";
        const h1s = elements(body, "h1");
        if (h1s.length !== 1 || cleanText(h1s[0]).length === 0) return "Use exactly one non-empty <h1> in the body.";
        const headings = headingsInOrder(body);
        if (!headings.length || headingLevel(headings[0]) !== 1) return "The first heading in the body must be the h1.";
        if (!headings.every((h) => cleanText(h).length > 0)) return "Every heading needs visible text.";
        for (let i = 1; i < headings.length; i++) {
          if (headingLevel(headings[i]) > headingLevel(headings[i - 1]) + 1) return `The outline skips from h${headingLevel(headings[i - 1])} to h${headingLevel(headings[i])}.`;
        }
        if (headings.filter((h) => h.tag === "h2").length < 2) return "Use at least two <h2> section headings.";
        return true;
      },
    },
    {
      id: "sections",
      label: "About, services and contact sections",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        const main = body ? elements(body, "main")[0] : null;
        if (!main) return "Add a <main> landmark inside <body>.";
        for (const id of ["about", "services", "contact"]) {
          const section = elements(main, "section").find((s) => attr(s, "id") === id);
          if (!section) return `Add <section id="${id}"> inside <main>.`;
          if (!["h2", "h3", "h4", "h5", "h6"].some((tag) => elements(section, tag).some((h) => cleanText(h).length > 0))) return `The ${id} section needs a non-empty heading.`;
        }
        return true;
      },
    },
    {
      id: "services-list",
      label: "Service list with at least three items",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        const main = body ? elements(body, "main")[0] : null;
        const section = main ? elements(main, "section").find((s) => attr(s, "id") === "services") : null;
        if (!section) return "Add the services section inside <main>.";
        const lists = elements(section, "ul").concat(elements(section, "ol"));
        const ok = lists.some((list) => {
          const items = (list.children ?? []).filter((n) => n.type === "element" && n.tag === "li");
          return items.length >= 3 && items.every((li) => cleanText(li).length > 0);
        });
        return ok ? true : "In #services, add a <ul> or <ol> with at least three non-empty <li> items.";
      },
    },
    {
      id: "nav-links",
      label: "Descriptive navigation to all sections",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        const nav = body ? elements(body, "nav")[0] : null;
        if (!nav) return "Add a <nav> landmark inside <body>.";
        const links = elements(nav, "a");
        if (links.length < 3) return "Add at least three links in <nav>.";
        const problems = linkProblems(links, idsIn(body));
        if (problems.length) return problems[0] + ".";
        const targets = new Set(links.map((a) => attr(a, "href").slice(1)));
        for (const id of ["about", "services", "contact"]) if (!targets.has(id)) return `Add a navigation link to #${id}.`;
        return true;
      },
    },
    {
      id: "accessibility",
      label: "Skip link, labelled nav and main target",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> with an accessible main landmark.";
        const mains = elements(body, "main");
        if (mains.length !== 1 || attr(mains[0], "id") !== "main") return 'Give the single <main> element id="main".';
        const navs = elements(body, "nav");
        if (!navs.length || !navs.every((nav) => attr(nav, "aria-label").trim().length > 0)) return 'Give every <nav> a non-empty aria-label, for example aria-label="Main navigation".';
        const links = elements(body, "a");
        if (!links.length) return "Add a skip link as the first link in <body>.";
        const first = links[0];
        if (attr(first, "href") !== "#main" || !/skip/i.test(cleanText(first))) return 'Make the first link in <body> a skip link: <a href="#main">Skip to main content</a>.';
        const problems = linkProblems(links, idsIn(body));
        return problems.length ? problems[0] + "." : true;
      },
    },
    {
      id: "css-typography",
      label: "CSS body typography and visible colour",
      test: ({ parsed, engine }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a real <body> element in the HTML.";
        if (!engine.value(body, "font-family")) return "Give body a valid font-family list (not a length such as 20px).";
        if (!isVisibleColor(engine.value(body, "color"))) return "Give body a valid visible color (hex, rgb/hsl or named CSS colour).";
        return true;
      },
    },
    {
      id: "css-header",
      label: "CSS site header colours",
      test: ({ parsed, engine }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> with a .site-header element.";
        const headers = elementsWithClass(body, "site-header");
        if (!headers.length) return "Add an element with class site-header in the body.";
        return headers.every((header) => isVisibleColor(engine.value(header, "background-color")) && isVisibleColor(engine.value(header, "color")))
          ? true
          : "In .site-header, set a valid visible background-color and color.";
      },
    },
    {
      id: "css-box-sizing",
      label: "CSS universal border-box sizing",
      test: ({ parsed, css, engine }) => {
        const hasUniversal = css.rules.some((rule) => !rule.media && rule.selectors.includes("*") && rule.declarations["box-sizing"] === "border-box");
        if (!hasUniversal) return "Add * { box-sizing: border-box; }.";
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> element to apply box-sizing to.";
        const cands = elements(body).concat([body]);
        return cands.every((el) => engine.value(el, "box-sizing") === "border-box")
          ? true
          : "Another CSS rule overrides border-box sizing; keep * { box-sizing: border-box; } effective on the page elements.";
      },
    },
    {
      id: "css-content-layout",
      label: "CSS .content max-width and padding",
      test: ({ parsed, engine }) => {
        const body = bodyOf(parsed);
        const contents = body ? elementsWithClass(body, "content") : [];
        if (!contents.length) return "Add an element with class content in the body.";
        return contents.every((content) => positiveLengthOn(engine, content, "max-width") && spacingCheck(engine, content, "padding", 16))
          ? true
          : "In .content, set a positive max-width and effective padding of at least 16px.";
      },
    },
    {
      id: "css-section-spacing",
      label: "CSS section border and padding",
      test: ({ parsed, engine }) => {
        const body = bodyOf(parsed);
        const sections = body ? elements(body, "section") : [];
        if (!sections.length) return "Add <section> elements in the body.";
        return sections.every((section) => borderCheck(engine, section) && spacingCheck(engine, section, "padding", 16))
          ? true
          : "In the CSS rules applying to section, set a visible border and effective padding of at least 16px.";
      },
    },
  ],
  "atlas.layout-flex-row": [
    {
      id: "flex-bar-display",
      label: ".bar is a flex container at every supported width",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "bar");
        if (!els.length) return "Add an element with class bar in the body (for example <header class=\"bar\">).";
        return eachViewport(context, (engine) => els.every((el) => isFlexContainer(engine, el)))
          ? true
          : "Set .bar { display: flex; } (or inline-flex) so the brand and navigation share a flex row.";
      },
    },
    {
      id: "flex-bar-direction",
      label: ".bar uses a horizontal row",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "bar");
        if (!els.length) return "Add an element with class bar in the body.";
        return eachViewport(context, (engine) => els.every((el) => cssText(engine, el, "flex-direction") === "row"))
          ? true
          : "Set flex-direction: row on .bar.";
      },
    },
    {
      id: "flex-bar-gap",
      label: ".bar separates flex children with gap",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "bar");
        if (!els.length) return "Add an element with class bar in the body.";
        return eachViewport(context, (engine) => els.every((el) => hasGapAtLeast(engine, el, 8)))
          ? true
          : "Set a gap of at least 0.5rem (8px) on .bar instead of relying on margins between flex children.";
      },
    },
    {
      id: "flex-nav-row",
      label: ".nav is a horizontal flex row with a gap",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "nav");
        if (!els.length) return "Add an element with class nav in the body.";
        const ok = eachViewport(context, (engine) =>
          els.every((el) => isFlexContainer(engine, el) && cssText(engine, el, "flex-direction") === "row" && hasGapAtLeast(engine, el, 4)),
        );
        return ok ? true : "Make .nav a flex row (display: flex; flex-direction: row) with a gap between its links.";
      },
    },
    {
      id: "flex-nav-grow",
      label: ".nav flex-grow fills the remaining space",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "nav");
        if (!els.length) return "Add an element with class nav in the body.";
        return eachViewport(context, (engine) => els.every((el) => flexGrowAtLeast(engine, el, 1)))
          ? true
          : "Set flex-grow: 1 (or more) on .nav so it can take the remaining space in .bar.";
      },
    },
  ],
  "atlas.layout-align-distribute": [
    {
      id: "align-justify",
      label: ".toolbar distributes items with justify-content: space-between",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "toolbar");
        if (!els.length) return "Add an element with class toolbar in the body.";
        return eachViewport(context, (engine) => els.every((el) => cssText(engine, el, "justify-content") === "space-between"))
          ? true
          : "Set justify-content: space-between on .toolbar to push the heading and badge apart along the main axis.";
      },
    },
    {
      id: "align-items",
      label: ".toolbar centres items on the cross axis",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "toolbar");
        if (!els.length) return "Add an element with class toolbar in the body.";
        return eachViewport(context, (engine) => els.every((el) => cssText(engine, el, "align-items") === "center"))
          ? true
          : "Set align-items: center on .toolbar to centre its children on the cross axis.";
      },
    },
    {
      id: "align-wrap-gap",
      label: ".toolbar wraps with gap",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "toolbar");
        if (!els.length) return "Add an element with class toolbar in the body.";
        const ok = eachViewport(context, (engine) =>
          els.every((el) => isFlexContainer(engine, el) && cssText(engine, el, "flex-wrap") === "wrap" && hasGapAtLeast(engine, el, 8)),
        );
        return ok ? true : "Make .toolbar a flex container with flex-wrap: wrap and a gap of at least 0.5rem (8px) so items can wrap cleanly.";
      },
    },
    {
      id: "align-self",
      label: ".badge overrides its cross-axis alignment with align-self",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "badge");
        if (!els.length) return "Add an element with class badge in the body.";
        const allowed = new Set(["flex-start", "start", "flex-end", "end"]);
        return eachViewport(context, (engine) => els.every((el) => allowed.has(cssText(engine, el, "align-self"))))
          ? true
          : "Give .badge an explicit align-self override such as align-self: flex-start (or flex-end/start/end), not automatic stretch.";
      },
    },
  ],
  "atlas.layout-grid-cards": [
    {
      id: "grid-display",
      label: ".cards is a CSS Grid container at every supported width",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "cards");
        if (!els.length) return "Add an element with class cards in the body.";
        return eachViewport(context, (engine) => els.every((el) => isGridContainer(engine, el)))
          ? true
          : "Set .cards { display: grid; }.";
      },
    },
    {
      id: "grid-columns-three",
      label: ".cards defines three grid columns",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "cards");
        if (!els.length) return "Add an element with class cards in the body.";
        return eachViewport(context, (engine, width) => els.every((el) => gridTrackCount(cssText(engine, el, "grid-template-columns"), width, engine.value(el, "gap")) === 3))
          ? true
          : `Set grid-template-columns on .cards with exactly three positive tracks that fit the ${ATLAS_STATIC_VIEWPORTS.mobile}px mobile and ${ATLAS_STATIC_VIEWPORTS.desktop}px desktop reference widths (for example 1fr 1fr 1fr or fitting fixed tracks). Functions such as repeat() are not supported in this safe subset; zero-sized or overflowing tracks are refused.`;
      },
    },
    {
      id: "grid-gap",
      label: ".cards spaces grid items with gap",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "cards");
        if (!els.length) return "Add an element with class cards in the body.";
        return eachViewport(context, (engine) => els.every((el) => hasGapAtLeast(engine, el, 8)))
          ? true
          : "Set a gap of at least 0.5rem (8px) on .cards.";
      },
    },
    {
      id: "grid-align-items",
      label: ".cards stretches items on the block axis",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "cards");
        if (!els.length) return "Add an element with class cards in the body.";
        return eachViewport(context, (engine) => els.every((el) => cssText(engine, el, "align-items") === "stretch"))
          ? true
          : "Set align-items: stretch on .cards so cards share the same row height.";
      },
    },
  ],
  "atlas.layout-fluid-panel": [
    {
      id: "sizing-box-sizing",
      label: "Universal border-box sizing applies to fluid containers",
      test: (context) => (universalBorderBoxAt(context.css, context) ? true : "Add * { box-sizing: border-box; } and keep it effective on .page, .hero-panel and the body."),
    },
    {
      id: "sizing-page-fluid",
      label: ".page fills the available width and caps itself with a relative max-width",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "page");
        if (!els.length) return "Add an element with class page in the body.";
        const ok = eachViewport(context, (engine) =>
          els.every((el) => {
            const maxRem = relativeRemValue(cssText(engine, el, "max-width"));
            return isPercent(engine.value(el, "width"), 100) && maxRem !== null && maxRem >= 30 && maxRem <= 90;
          }),
        );
        return ok ? true : "Set width: 100% on .page and cap it with max-width between 30rem and 90rem (for example 64rem).";
      },
    },
    {
      id: "sizing-hero-fluid",
      label: ".hero-panel uses a fluid width",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "hero-panel");
        if (!els.length) return "Add an element with class hero-panel in the body.";
        return eachViewport(context, (engine) => els.every((el) => isPercent(engine.value(el, "width"), 100)))
          ? true
          : "Set width: 100% on .hero-panel so it follows the container.";
      },
    },
    {
      id: "sizing-viewport-height",
      label: ".hero-panel uses a viewport-relative minimum height",
      test: (context) => {
        const { parsed } = context;
        const els = classElements(parsed, "hero-panel");
        if (!els.length) return "Add an element with class hero-panel in the body.";
        const ok = eachViewport(context, (engine) =>
          els.every((el) => {
            const vh = vhValue(engine.value(el, "min-height"));
            return vh !== null && vh >= 20 && vh <= 100;
          }),
        );
        return ok ? true : "Set min-height on .hero-panel with a vh unit between 20vh and 100vh (for example min-height: 40vh).";
      },
    },
  ],
  "atlas.layout-media-query": [
    {
      id: "media-query-min-width",
      label: "A supported min-width media query defines the wider layout",
      test: ({ css }) => (hasBreakpoint(css) ? true : `Add a supported @media (min-width: 48rem) block with a breakpoint from 40rem up to the ${ATLAS_STATIC_VIEWPORTS.desktop}px desktop reference width for the wider layout. Other conditions and functions are refused.`),
    },
    {
      id: "media-mobile-base",
      label: "The base layout stacks vertically and fills the width on small screens",
      test: (context) => {
        const { parsed } = context;
        const layouts = classElements(parsed, "layout");
        const sidebars = classElements(parsed, "sidebar");
        const contents = classElements(parsed, "content");
        if (!layouts.length || !sidebars.length || !contents.length) return "Add elements with classes layout, sidebar and content.";
        const mobile = engineAtWidth(context, ATLAS_STATIC_VIEWPORTS.mobile);
        const ok =
          layouts.every((el) => isFlexContainer(mobile, el) && cssText(mobile, el, "flex-direction") === "column") &&
          sidebars.every((el) => isPercent(mobile.value(el, "width"), 100)) &&
          contents.every((el) => isPercent(mobile.value(el, "width"), 100));
        return ok ? true : "Base styles are mobile-first: .layout uses flex-direction: column and .sidebar/.content use width: 100% before any media query.";
      },
    },
    {
      id: "media-desktop-row",
      label: "The wider layout switches .layout to a spaced row",
      test: (context) => {
        const layouts = classElements(context.parsed, "layout");
        if (!layouts.length) return "Add an element with class layout.";
        const desktop = engineAtWidth(context, ATLAS_STATIC_VIEWPORTS.desktop);
        const ok = layouts.every((el) => isFlexContainer(desktop, el) && cssText(desktop, el, "flex-direction") === "row" && hasGapAtLeast(desktop, el, 8));
        return ok ? true : "Inside @media (min-width: 48rem), set .layout to display: flex, flex-direction: row and a positive gap.";
      },
    },
    {
      id: "media-sidebar-desktop",
      label: "The sidebar adapts from full width on mobile to a fixed relative width on desktop",
      test: (context) => {
        const sidebars = classElements(context.parsed, "sidebar");
        if (!sidebars.length) return "Add an element with class sidebar.";
        const mobile = engineAtWidth(context, ATLAS_STATIC_VIEWPORTS.mobile);
        const desktop = engineAtWidth(context, ATLAS_STATIC_VIEWPORTS.desktop);
        const ok = sidebars.every((el) => {
          const px = pxLengthValue(desktop.value(el, "width"));
          return isPercent(mobile.value(el, "width"), 100) && px !== null && px >= 160 && px <= 400;
        });
        return ok ? true : "Keep .sidebar at width: 100% on mobile and set a desktop width between 10rem and 25rem (for example 16rem) inside @media (min-width: 48rem).";
      },
    },
  ],
  "atlas.layout-mobile-first": [
    {
      id: "mobile-first-base",
      label: "Base styles stack header and navigation for mobile",
      test: ({ css }) => {
        const head = baseDeclarations(css, ".site-head");
        const nav = baseDeclarations(css, ".site-nav");
        const display = String(head.display ?? "").trim().toLowerCase();
        const navDisplay = String(nav.display ?? "").trim().toLowerCase();
        const ok = ["flex", "inline-flex"].includes(display) && String(head["flex-direction"] ?? "").trim().toLowerCase() === "column" && ["flex", "inline-flex"].includes(navDisplay) && String(nav["flex-direction"] ?? "").trim().toLowerCase() === "column";
        return ok ? true : "Write the base (non-media) rules first: .site-head and .site-nav are flex containers with flex-direction: column.";
      },
    },
    {
      id: "mobile-first-grid-base",
      label: "Base styles use a one-column grid for mobile",
      test: ({ css }) => {
        const grid = baseDeclarations(css, ".page-grid");
        const display = String(grid.display ?? "").trim().toLowerCase();
        return ["grid", "inline-grid"].includes(display) && gridTrackCount(grid["grid-template-columns"], ATLAS_STATIC_VIEWPORTS.mobile, grid.gap) === 1
          ? true
          : `Base .page-grid on mobile with display: grid and a single positive grid-template-columns track that fits the ${ATLAS_STATIC_VIEWPORTS.mobile}px mobile reference (for example 1fr).`;
      },
    },
    {
      id: "mobile-first-min-width",
      label: "A min-width media query layers wider styles (no max-width desktop-first query)",
      test: ({ css }) => {
        if (css.rules.some((rule) => rule.media?.feature === "max-width")) return "Use @media (min-width: 48rem) after the mobile base styles, not max-width desktop-first rules.";
        return hasBreakpoint(css) ? true : `Add a supported @media (min-width: 48rem) block active at the ${ATLAS_STATIC_VIEWPORTS.desktop}px desktop reference for wider screens.`;
      },
    },
    {
      id: "mobile-first-desktop",
      label: "The wider layout upgrades header, navigation and grid",
      test: (context) => {
        const { parsed, css } = context;
        const heads = classElements(parsed, "site-head");
        const navs = classElements(parsed, "site-nav");
        const grids = classElements(parsed, "page-grid");
        if (!heads.length || !navs.length || !grids.length) return "Add elements with classes site-head, site-nav and page-grid.";
        const desktop = engineAtWidth(context, ATLAS_STATIC_VIEWPORTS.desktop);
        const rowOk = heads.every((el) => cssText(desktop, el, "flex-direction") === "row") && navs.every((el) => cssText(desktop, el, "flex-direction") === "row");
        const gridOk = grids.every((el) => isGridContainer(desktop, el) && gridTrackCount(cssText(desktop, el, "grid-template-columns"), ATLAS_STATIC_VIEWPORTS.desktop, desktop.value(el, "gap")) === 3 && hasGapAtLeast(desktop, el, 8));
        return rowOk && gridOk && !css.rules.some((rule) => rule.media?.feature === "max-width")
          ? true
          : "Inside @media (min-width: 48rem), switch .site-head and .site-nav to flex-direction: row and .page-grid to three grid columns with a positive gap.";
      },
    },
  ],
  "atlas.storefront-collection": [
    {
      id: "doctype-lang",
      label: "HTML5 doctype and document language",
      test: ({ parsed }) => (parsed.doctype === "html" && !parsed.lateDoctype && documentLang(parsed) ? true : 'Start with <!doctype html> before <html> and give <html> a valid lang attribute such as lang="en".'),
    },
    {
      id: "head-meta",
      label: "Title, charset and mobile viewport in head",
      test: ({ parsed }) => {
        if (!hasNonEmptyTitle(parsed)) return "Add a non-empty <title> in <head>.";
        if (!hasCharset(parsed)) return 'Add <meta charset="utf-8"> in <head>.';
        if (!hasViewport(parsed)) return 'Add a viewport <meta> tag with width=device-width in <head>.';
        return true;
      },
    },
    {
      id: "heading-hierarchy",
      label: "One h1, at least two h2 sections and no skipped heading levels",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> with headings.";
        const h1s = elements(body, "h1");
        if (h1s.length !== 1 || cleanText(h1s[0]).length === 0) return "Use exactly one non-empty <h1> in the body.";
        const headings = headingsInOrder(body);
        if (!headings.length || headingLevel(headings[0]) !== 1) return "The first heading in the body must be the h1.";
        if (!headings.every((h) => cleanText(h).length > 0)) return "Every heading needs visible text.";
        for (let i = 1; i < headings.length; i++) {
          if (headingLevel(headings[i]) > headingLevel(headings[i - 1]) + 1) return `The outline skips from h${headingLevel(headings[i - 1])} to h${headingLevel(headings[i])}.`;
        }
        if (headings.filter((h) => h.tag === "h2").length < 2) return "Use at least two <h2> section headings.";
        return true;
      },
    },
    {
      id: "landmarks",
      label: "Header, nav, main and footer landmarks",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> with header, nav, main and footer landmarks.";
        const missing = ["header", "nav", "main", "footer"].filter((tag) => elements(body, tag).length === 0);
        if (missing.length) return `Add these landmarks inside <body>: ${missing.map((t) => `<${t}>`).join(", ")}.`;
        return elements(body, "main").length === 1 ? true : "Use exactly one <main> landmark inside <body>.";
      },
    },
    {
      id: "storefront-sections",
      label: "Collection, products and contact sections with three product cards",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        const main = body ? elements(body, "main")[0] : null;
        if (!main) return "Add a <main> landmark inside <body>.";
        for (const id of ["collection", "products", "contact"]) {
          const section = elements(main, "section").find((s) => attr(s, "id") === id);
          if (!section) return `Add <section id="${id}"> inside <main>.`;
          if (!["h2", "h3", "h4", "h5", "h6"].some((tag) => elements(section, tag).some((h) => cleanText(h).length > 0))) return `The ${id} section needs a non-empty heading.`;
        }
        const products = elements(main, "section").find((s) => attr(s, "id") === "products");
        const cards = products ? elements(products, "article").filter((a) => new Set(attr(a, "class").split(/\s+/).filter(Boolean)).has("product-card")) : [];
        if (cards.length < 3) return "Inside #products, add at least three <article class=\"product-card\"> product cards.";
        if (!cards.every((card) => cleanText(card).trim().length > 0)) return "Each product card needs visible product information.";
        return true;
      },
    },
    {
      id: "nav-links",
      label: "Descriptive navigation to collection, products and contact",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        const nav = body ? elements(body, "nav")[0] : null;
        if (!nav) return "Add a <nav> landmark inside <body>.";
        const links = elements(nav, "a");
        if (links.length < 3) return "Add at least three links in <nav>.";
        const problems = linkProblems(links, idsIn(body));
        if (problems.length) return problems[0] + ".";
        const targets = new Set(links.map((a) => attr(a, "href").slice(1)));
        for (const id of ["collection", "products", "contact"]) if (!targets.has(id)) return `Add a navigation link to #${id}.`;
        return true;
      },
    },
    {
      id: "accessibility",
      label: "Skip link, labelled nav and main target",
      test: ({ parsed }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a <body> with an accessible main landmark.";
        const mains = elements(body, "main");
        if (mains.length !== 1 || attr(mains[0], "id") !== "main") return 'Give the single <main> element id="main".';
        const navs = elements(body, "nav");
        if (!navs.length || !navs.every((nav) => attr(nav, "aria-label").trim().length > 0)) return 'Give every <nav> a non-empty aria-label, for example aria-label="Main navigation".';
        const links = elements(body, "a");
        if (!links.length) return "Add a skip link as the first link in <body>.";
        const first = links[0];
        if (attr(first, "href") !== "#main" || !/skip/i.test(cleanText(first))) return 'Make the first link in <body> a skip link: <a href="#main">Skip to main content</a>.';
        const problems = linkProblems(links, idsIn(body));
        return problems.length ? problems[0] + "." : true;
      },
    },
    {
      id: "css-typography",
      label: "CSS body typography and visible colour",
      test: ({ parsed, engine }) => {
        const body = bodyOf(parsed);
        if (!body) return "Add a real <body> element in the HTML.";
        if (!engine.value(body, "font-family")) return "Give body a valid font-family list.";
        if (!isVisibleColor(engine.value(body, "color"))) return "Give body a valid visible color.";
        return true;
      },
    },
    {
      id: "css-header",
      label: "CSS site header colours and readable header links",
      test: ({ parsed, engine }) => {
        const body = bodyOf(parsed);
        const headers = body ? elementsWithClass(body, "site-header") : [];
        if (!headers.length) return "Add an element with class site-header in the body.";
        const headerOk = headers.every((header) => isVisibleColor(engine.value(header, "background-color")) && isVisibleColor(engine.value(header, "color")));
        const links = headers.flatMap((header) => elements(header, "a"));
        const linkOk = links.length > 0 && links.every((link) => isVisibleColor(engine.value(link, "color")));
        return headerOk && linkOk ? true : "In .site-header, set a visible background-color and color, and give header links a visible color.";
      },
    },
    {
      id: "css-box-sizing",
      label: "Universal border-box sizing applies across the storefront",
      test: (context) => (universalBorderBoxAt(context.css, context) ? true : "Add * { box-sizing: border-box; } and keep it effective on the storefront elements."),
    },
    {
      id: "product-card-box",
      label: "Product cards have padding and a visible border",
      test: (context) => {
        const { parsed } = context;
        const cards = classElements(parsed, "product-card");
        if (!cards.length) return "Add elements with class product-card in the body.";
        const ok = eachViewport(context, (engine) => cards.every((card) => spacingCheck(engine, card, "padding", 16) && borderCheck(engine, card)));
        return ok ? true : "Give .product-card effective padding of at least 16px and a visible border.";
      },
    },
    {
      id: "storefront-nav-flex",
      label: "The navigation is a wrapping flex container at every supported width",
      test: (context) => {
        const { parsed } = context;
        const navs = classElements(parsed, "site-nav");
        if (!navs.length) return "Add an element with class site-nav in the header.";
        return eachViewport(context, (engine) => navs.every((el) => flexNavigationOk(engine, el)))
          ? true
          : "Set .site-nav { display: flex; flex-wrap: wrap; } so navigation links can wrap on narrow screens.";
      },
    },
    {
      id: "storefront-nav-alignment",
      label: "The header row distributes brand and navigation and centres them",
      test: (context) => {
        const { parsed } = context;
        const rows = classElements(parsed, "header-inner");
        if (!rows.length) return "Add an element with class header-inner inside .site-header.";
        const desktop = engineAtWidth(context, ATLAS_STATIC_VIEWPORTS.desktop);
        const gapOk = eachViewport(context, (engine) => rows.every((el) => hasGapAtLeast(engine, el, 8)));
        const ok = rows.every((el) => cssText(desktop, el, "justify-content") === "space-between" && cssText(desktop, el, "align-items") === "center");
        return ok && gapOk ? true : "In the wider layout, set .header-inner to justify-content: space-between and align-items: center, and keep a positive gap between brand and navigation.";
      },
    },
    {
      id: "storefront-grid",
      label: "The product grid adapts from one mobile column to three desktop columns",
      test: (context) => {
        const { parsed } = context;
        const grids = classElements(parsed, "product-grid");
        if (!grids.length) return "Add an element with class product-grid around the product cards.";
        const mobile = engineAtWidth(context, ATLAS_STATIC_VIEWPORTS.mobile);
        const desktop = engineAtWidth(context, ATLAS_STATIC_VIEWPORTS.desktop);
        const ok =
          grids.every((el) => isGridContainer(mobile, el) && gridTrackCount(cssText(mobile, el, "grid-template-columns"), ATLAS_STATIC_VIEWPORTS.mobile, mobile.value(el, "gap")) === 1 && hasGapAtLeast(mobile, el, 8)) &&
          grids.every((el) => isGridContainer(desktop, el) && gridTrackCount(cssText(desktop, el, "grid-template-columns"), ATLAS_STATIC_VIEWPORTS.desktop, desktop.value(el, "gap")) === 3 && hasGapAtLeast(desktop, el, 8));
        return ok ? true : `Make .product-grid a one-column grid at the ${ATLAS_STATIC_VIEWPORTS.mobile}px mobile reference and a three-column grid at the ${ATLAS_STATIC_VIEWPORTS.desktop}px desktop reference, with positive track sizes that fit the viewport and a gap of at least 0.5rem.`;
      },
    },
    {
      id: "storefront-container",
      label: "Header and page containers are fluid with a relative max-width",
      test: (context) => {
        const { parsed } = context;
        const heads = classElements(parsed, "header-inner");
        const pages = classElements(parsed, "page");
        if (!heads.length || !pages.length) return "Add elements with classes header-inner and page.";
        const ok = eachViewport(context, (engine) => {
          const containerOk = (el) => {
            const maxRem = relativeRemValue(cssText(engine, el, "max-width"));
            return isPercent(engine.value(el, "width"), 100) && maxRem !== null && maxRem >= 40 && maxRem <= 90;
          };
          return heads.every(containerOk) && pages.every((el) => containerOk(el) && spacingCheck(engine, el, "padding", 16));
        });
        return ok ? true : "Set width: 100% and max-width between 40rem and 90rem on .header-inner and .page, with padding of at least 16px on .page.";
      },
    },
    {
      id: "storefront-media-query",
      label: "A supported min-width media query upgrades the header and product grid",
      test: ({ css }) => {
        const media = css.rules.filter((rule) => rule.media?.feature === "min-width" && rule.media.px >= ATLAS_BREAKPOINT_FLOOR_PX && rule.media.px <= ATLAS_STATIC_VIEWPORTS.desktop);
        if (!media.length) return `Add a supported @media (min-width: 48rem) block active at the ${ATLAS_STATIC_VIEWPORTS.desktop}px desktop reference (breakpoint from 40rem up to ${ATLAS_STATIC_VIEWPORTS.desktop}px).`;
        if (!media.some((rule) => rule.selectors.includes(".header-inner")) || !media.some((rule) => rule.selectors.includes(".product-grid"))) {
          return "Inside @media (min-width: 48rem), place the wider .header-inner and .product-grid overrides.";
        }
        return true;
      },
    },
    {
      id: "storefront-mobile-first",
      label: "Base styles are mobile-first and wider changes are layered with min-width",
      test: (context) => {
        const { parsed, css } = context;
        if (css.rules.some((rule) => rule.media?.feature === "max-width")) return "Use mobile-first @media (min-width: 48rem) rules after the base styles, not max-width desktop-first rules.";
        if (!hasBreakpoint(css)) return `Add a supported @media (min-width: 48rem) block active at the ${ATLAS_STATIC_VIEWPORTS.desktop}px desktop reference for the wider layout.`;
        const headBase = baseDeclarations(css, ".header-inner");
        const navBase = baseDeclarations(css, ".site-nav");
        const gridBase = baseDeclarations(css, ".product-grid");
        const baseOk =
          String(headBase["flex-direction"] ?? "").trim().toLowerCase() === "column" &&
          String(navBase["flex-direction"] ?? "").trim().toLowerCase() === "column" &&
          ["grid", "inline-grid"].includes(String(gridBase.display ?? "").trim().toLowerCase()) &&
          gridTrackCount(gridBase["grid-template-columns"], ATLAS_STATIC_VIEWPORTS.mobile, gridBase.gap) === 1;
        if (!baseOk) return `Start mobile-first: base .header-inner and .site-nav use flex-direction: column and base .product-grid uses one positive grid column that fits the ${ATLAS_STATIC_VIEWPORTS.mobile}px mobile reference.`;
        const heads = classElements(parsed, "header-inner");
        const navs = classElements(parsed, "site-nav");
        const grids = classElements(parsed, "product-grid");
        if (!heads.length || !navs.length || !grids.length) return "Add elements with classes header-inner, site-nav and product-grid.";
        const desktop = engineAtWidth(context, ATLAS_STATIC_VIEWPORTS.desktop);
        const desktopOk =
          heads.every((el) => cssText(desktop, el, "flex-direction") === "row" && cssText(desktop, el, "justify-content") === "space-between" && cssText(desktop, el, "align-items") === "center") &&
          navs.every((el) => cssText(desktop, el, "flex-direction") === "row") &&
          grids.every((el) => isGridContainer(desktop, el) && gridTrackCount(cssText(desktop, el, "grid-template-columns"), ATLAS_STATIC_VIEWPORTS.desktop, desktop.value(el, "gap")) === 3);
        return desktopOk ? true : `In the min-width layout active at the ${ATLAS_STATIC_VIEWPORTS.desktop}px desktop reference, .header-inner becomes a row with justify-content: space-between and align-items: center, .site-nav becomes a row, and .product-grid gets three positive columns that fit the viewport.`;
      },
    },
  ],
};

export function checksForWork(workId) {
  return [documentStructureCheck, cssContradictionsCheck, ...(checksByWork[workId] ?? [])];
}

export function headingOrder(parsed) {
  const body = bodyOf(parsed);
  return body ? headingsInOrder(body).map((h) => ({ tag: h.tag, text: cleanText(h) })) : [];
}
