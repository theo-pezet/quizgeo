// Deterministic CSS parser and allowlist sanitizer for ATLAS.
//
// Only a small, safe subset relevant to Module 0 is accepted. At-rules
// (@import, @font-face, @media, ...), url(), expression(), javascript:,
// escapes and unknown properties/values are removed and reported. The
// sanitizer serializes validated declarations only; raw learner CSS is never
// copied into the preview document.

import { cssMediaSlip, cssNameSlip, cssPropertySlip, cssSelectorSlip, cssValueSlip } from "./css-slips.mjs";
import { ATLAS_LIMITS } from "./limits.mjs";

const ALLOWED_PROPERTIES = new Set([
  "color",
  "background-color",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "line-height",
  "letter-spacing",
  "text-align",
  "text-decoration",
  "text-transform",
  "margin",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "padding",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "border",
  "border-top",
  "border-right",
  "border-bottom",
  "border-left",
  "border-width",
  "border-style",
  "border-color",
  "border-radius",
  "width",
  "min-width",
  "max-width",
  "height",
  "min-height",
  "max-height",
  "box-sizing",
  "display",
  "gap",
  "row-gap",
  "column-gap",
  "flex-direction",
  "flex-wrap",
  "justify-content",
  "align-items",
  "align-content",
  "justify-items",
  "align-self",
  "justify-self",
  "order",
  "flex-grow",
  "flex-shrink",
  "flex-basis",
  "grid-template-columns",
  "grid-template-rows",
  "grid-auto-flow",
  "overflow",
  "overflow-wrap",
  "word-break",
  "white-space",
]);

const SAFE_FUNCTIONS = new Set(["rgb", "rgba", "hsl", "hsla"]);
const SAFE_DISPLAY_VALUES = new Set(["block", "inline", "inline-block", "flex", "inline-flex", "grid", "inline-grid", "none", "contents"]);

// Standard CSS named colours (+ currentColor). transparent is syntactically
// valid but the pedagogical checks reject it when a visible colour is required.
const NAMED_COLORS = new Set(`aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen transparent currentcolor`.split(/\s+/));

const BORDER_STYLES = new Set(["solid", "dashed", "dotted", "double", "none", "hidden"]);

function collapse(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

export function splitCssValueTokens(value) {
  const tokens = [];
  let current = "";
  let quote = null;
  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (quote) {
      current += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === "(") {
      depth++;
      current += ch;
      continue;
    }
    if (ch === ")") {
      depth--;
      current += ch;
      continue;
    }
    if (/\s/.test(ch) && depth === 0) {
      if (current) {
        tokens.push(current);
        current = "";
      }
      continue;
    }
    current += ch;
  }
  if (current) tokens.push(current);
  return tokens;
}

export function isLengthToken(token, { allowNegative = false } = {}) {
  const lower = String(token ?? "").trim().toLowerCase();
  if (lower === "0") return true;
  const m = /^(-?(?:\d+|\d*\.\d+))(px|rem|em|%|vh|vw|ch|fr|pt)$/.exec(lower);
  if (!m) return false;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return false;
  if (!allowNegative && n < 0) return false;
  return true;
}

function isNumberToken(token) {
  return /^-?(?:\d+|\d*\.\d+)$/.test(String(token ?? "").trim());
}

// The parts of a colour function, in both ways to write it:
// rgb(27, 98, 87) and rgb(27 98 87), with or without “/ 50%” at the end.
export function colorParts(inside) {
  if (inside.includes(",")) return inside.split(",").map((p) => p.trim());
  const [colour, ...alpha] = inside.split("/").map((p) => p.trim());
  return [...colour.split(/\s+/), ...alpha];
}

function isValidColor(value) {
  const v = collapse(value);
  if (!v) return false;
  if (/^[a-z]+$/i.test(v)) return NAMED_COLORS.has(v.toLowerCase());
  if (/^#[0-9a-f]+$/i.test(v) && [4, 5, 7, 9].includes(v.length)) return true;
  const fn = /^(rgba?|hsla?)\(([^()]*)\)$/i.exec(v);
  if (!fn) return false;
  const name = fn[1].toLowerCase();
  const parts = colorParts(fn[2]);
  if (parts.some((p) => !p)) return false;
  if (name === "rgb" || name === "rgba") {
    if (parts.length !== 3 && parts.length !== 4) return false;
    for (let i = 0; i < 3; i++) {
      const m = /^(\d+(?:\.\d+)?)(%?)$/.exec(parts[i]);
      if (!m) return false;
      const n = Number(m[1]);
      const max = m[2] ? 100 : 255;
      if (!Number.isFinite(n) || n < 0 || n > max) return false;
    }
    if (parts.length === 4) {
      const m = /^(\d*(?:\.\d+)?)(%?)$/.exec(parts[3]);
      if (!m || m[1] === "") return false;
      const n = Number(m[1]);
      const max = m[2] ? 100 : 1;
      if (!Number.isFinite(n) || n < 0 || n > max) return false;
    }
    return true;
  }
  if (parts.length !== 3 && parts.length !== 4) return false;
  if (!/^-?\d+(?:\.\d+)?(?:deg)?$/i.test(parts[0])) return false;
  for (let i = 1; i < 3; i++) {
    const m = /^(\d+(?:\.\d+)?)%$/.exec(parts[i]);
    if (!m || Number(m[1]) < 0 || Number(m[1]) > 100) return false;
  }
  if (parts.length === 4) {
    const m = /^(\d*(?:\.\d+)?)(%?)$/.exec(parts[3]);
    if (!m || m[1] === "") return false;
    const n = Number(m[1]);
    const max = m[2] ? 100 : 1;
    if (!Number.isFinite(n) || n < 0 || n > max) return false;
  }
  return true;
}

// True when a syntactically valid colour is fully transparent, across every
// representation accepted by the Module 0 CSS subset: named `transparent`,
// 4/8-digit hex with a zero alpha, and rgb/rgba/hsl/hsla with alpha 0 or 0%.
export function isFullyTransparentColor(value) {
  const v = collapse(value).toLowerCase();
  if (!v) return false;
  if (v === "transparent") return true;
  if (/^#[0-9a-f]+$/.test(v)) {
    if (v.length === 5) return v[4] === "0";
    if (v.length === 9) return v.slice(7) === "00";
    return false;
  }
  const fn = /^(rgba?|hsla?)\(([^()]*)\)$/.exec(v);
  if (!fn) return false;
  const parts = colorParts(fn[2]);
  if (parts.length !== 4) return false;
  const alpha = parts[3];
  if (!alpha) return false;
  const n = alpha.endsWith("%") ? Number(alpha.slice(0, -1)) : Number(alpha);
  return Number.isFinite(n) && n === 0;
}

function isValidFontFamily(value) {
  if (value.includes("(") || /[\\/<>{};:@!]/.test(value)) return false;
  const groups = splitTop(value, ",").map((g) => g.trim());
  if (!groups.length) return false;
  for (const group of groups) {
    if (!group) return false;
    if ((group.startsWith('"') && group.endsWith('"')) || (group.startsWith("'") && group.endsWith("'"))) {
      const inside = group.slice(1, -1).trim();
      if (inside.length < 1 || !/^[A-Za-z0-9][A-Za-z0-9 _-]*$/.test(inside)) return false;
      continue;
    }
    if (/["']/.test(group)) return false;
    const tokens = group.split(/\s+/);
    for (const token of tokens) {
      if (!/^-?[A-Za-z][A-Za-z0-9-]*$/.test(token)) return false;
      if (/^\d/.test(token)) return false;
      if (/[0-9](?:px|rem|em|%|vh|vw|ch|fr|pt)$/i.test(token)) return false;
    }
  }
  return true;
}

function validateLengthList(value, { min = 1, max = 4, allowAuto = false, allowNegative = false, allowNone = false } = {}) {
  const tokens = splitCssValueTokens(value);
  if (tokens.length < min || tokens.length > max) return false;
  return tokens.every((token) => {
    const lower = token.toLowerCase();
    if (lower === "auto" && allowAuto) return true;
    if (lower === "none" && allowNone) return true;
    return isLengthToken(token, { allowNegative });
  });
}

function validateBorderShorthand(value) {
  const tokens = splitCssValueTokens(value);
  if (tokens.length < 1 || tokens.length > 3) return false;
  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (BORDER_STYLES.has(lower)) continue;
    if (["thin", "medium", "thick"].includes(lower)) continue;
    if (isLengthToken(token)) continue;
    if (isValidColor(token)) continue;
    return false;
  }
  return true;
}

function validateLengthKeywordList(value, set, min = 1, max = 1) {
  const tokens = splitCssValueTokens(value).map((t) => t.toLowerCase());
  return tokens.length >= min && tokens.length <= max && tokens.every((t) => set.has(t));
}

const COMPOUND = "(?:\\*|[A-Za-z][A-Za-z0-9-]*(?:\\.[A-Za-z][A-Za-z0-9_-]*|#[A-Za-z][A-Za-z0-9_-]*|:(?:hover|focus))*|\\.[A-Za-z][A-Za-z0-9_-]*(?:\\.[A-Za-z][A-Za-z0-9_-]*|#[A-Za-z][A-Za-z0-9_-]*|:(?:hover|focus))*|#[A-Za-z][A-Za-z0-9_-]*(?:\\.[A-Za-z][A-Za-z0-9_-]*|#[A-Za-z][A-Za-z0-9_-]*|:(?:hover|focus))*)";
const SELECTOR_PART_RE = new RegExp("^" + COMPOUND + "(?:(?:\\s*>\\s*|\\s+)" + COMPOUND + ")*$");

function emptyCssRemoved() {
  return {
    atRules: {},
    selectors: 0,
    declarations: 0,
    unsafeValues: 0,
    unknownProperties: 0,
    malformed: 0,
    limits: 0,
  };
}

export function isAllowedProperty(prop) {
  return ALLOWED_PROPERTIES.has(prop);
}

function stripCssComments(source, errors) {
  let out = "";
  let quote = null;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      out += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      out += ch;
      continue;
    }
    if (ch === "/" && source[i + 1] === "*") {
      const end = source.indexOf("*/", i + 2);
      if (end < 0) {
        errors.push({ code: "css-comment", message: "A comment was opened with /* and never closed with */; the rest was ignored." });
        return out;
      }
      i = end + 1;
      continue;
    }
    out += ch;
  }
  return out;
}

function splitTop(text, delimiter) {
  const parts = [];
  let current = "";
  let quote = null;
  let parens = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      current += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === "(") parens++;
    else if (ch === ")") parens = Math.max(0, parens - 1);
    if (ch === delimiter && parens === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts;
}

// Return normalized selector string and list, or null if the selector is not
// in the safe prototype subset.
export function validateSelectorList(raw) {
  const text = String(raw ?? "").trim();
  if (!text || text.length > ATLAS_LIMITS.cssSelectorChars) return null;
  const parts = splitTop(text, ",").map((part) =>
    part
      .trim()
      .replace(/\s*>\s*/g, " > ")
      .replace(/\s+/g, " ")
      .trim(),
  );
  if (!parts.length || parts.some((part) => !part || !SELECTOR_PART_RE.test(part))) return null;
  return { selector: parts.join(", "), selectors: parts };
}

export function validateCssValue(prop, raw) {
  const value = collapse(raw);
  if (!value || value.length > ATLAS_LIMITS.cssValueChars) return null;
  if (/!important/i.test(value)) return null;
  // Reject escapes, markup delimiters, declaration/selector separators,
  // colons (scheme/data URLs), brackets and at-signs outright.
  if (/[\\<>{};:\[\]@]/.test(value)) return null;
  if (/\b(?:url|expression|javascript|behavior|binding|var|env|attr|calc|min|max|clamp)\s*\(/i.test(value)) return null;
  if (!/^[A-Za-z0-9#%.,()'"\s+-]+$/.test(value)) return null;
  // Balanced parentheses, only safe colour functions.
  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === "(") {
      const nameMatch = /([A-Za-z-]+)\s*$/.exec(value.slice(0, i));
      if (!nameMatch || !SAFE_FUNCTIONS.has(nameMatch[1].toLowerCase())) return null;
      depth++;
    } else if (ch === ")") {
      depth--;
      if (depth < 0) return null;
    }
  }
  if (depth !== 0) return null;
  if (/["']/.test(value)) {
    const dq = (value.match(/"/g) ?? []).length;
    const sq = (value.match(/'/g) ?? []).length;
    if (dq % 2 || sq % 2) return null;
  }
  const lower = value.toLowerCase();

  if (prop === "color" || prop === "background-color") return isValidColor(value) ? value : null;
  if (prop === "border-color") {
    const tokens = splitCssValueTokens(value);
    return tokens.length >= 1 && tokens.length <= 4 && tokens.every(isValidColor) ? value : null;
  }
  if (prop === "font-family") return isValidFontFamily(value) ? value : null;
  if (prop === "font-size") {
    const tokens = splitCssValueTokens(value);
    if (tokens.length !== 1) return null;
    const t = tokens[0];
    if (isLengthToken(t)) return value;
    return ["xx-small", "x-small", "small", "medium", "large", "x-large", "xx-large", "smaller", "larger"].includes(t.toLowerCase()) ? value : null;
  }
  if (prop === "font-weight") {
    if (["normal", "bold", "bolder", "lighter"].includes(lower)) return value;
    const n = Number(value);
    return isNumberToken(value) && Number.isFinite(n) && n >= 1 && n <= 1000 ? value : null;
  }
  if (prop === "font-style") return ["normal", "italic", "oblique"].includes(lower) ? value : null;
  if (prop === "line-height") {
    if (lower === "normal") return value;
    const tokens = splitCssValueTokens(value);
    if (tokens.length !== 1) return null;
    const t = tokens[0];
    if (isNumberToken(t)) return Number(t) > 0 ? value : null;
    return isLengthToken(t) && !t.startsWith("-") ? value : null;
  }
  if (prop === "letter-spacing") {
    if (lower === "normal") return value;
    return validateLengthList(value, { min: 1, max: 1, allowNegative: true }) ? value : null;
  }
  if (prop === "text-align") return ["left", "right", "center", "justify", "start", "end"].includes(lower) ? value : null;
  if (prop === "text-decoration") {
    const tokens = splitCssValueTokens(value).map((t) => t.toLowerCase());
    const allowed = new Set(["none", "underline", "line-through", "overline"]);
    return tokens.length >= 1 && tokens.length <= 3 && tokens.every((t) => allowed.has(t)) ? value : null;
  }
  if (prop === "text-transform") return ["none", "capitalize", "uppercase", "lowercase"].includes(lower) ? value : null;
  if (prop === "margin" || prop === "padding") {
    return validateLengthList(value, { min: 1, max: 4, allowAuto: prop === "margin", allowNegative: prop === "margin" }) ? value : null;
  }
  if (/^(margin|padding)-(top|right|bottom|left)$/.test(prop)) {
    const base = prop.split("-")[0];
    return validateLengthList(value, { min: 1, max: 1, allowAuto: base === "margin", allowNegative: base === "margin" }) ? value : null;
  }
  if (prop === "border" || /^border-(top|right|bottom|left)$/.test(prop)) return validateBorderShorthand(value) ? value : null;
  if (prop === "border-width") return validateLengthList(value, { min: 1, max: 4 }) ? value : null;
  if (prop === "border-style") return validateLengthKeywordList(value, BORDER_STYLES, 1, 4) ? value : null;
  if (prop === "border-radius") return validateLengthList(value, { min: 1, max: 4 }) ? value : null;
  if (prop === "width" || prop === "height" || prop === "min-width" || prop === "max-width" || prop === "min-height" || prop === "max-height") {
    return validateLengthList(value, { min: 1, max: 1, allowAuto: true, allowNone: prop.startsWith("max-") }) ? value : null;
  }
  if (prop === "gap" || prop === "row-gap" || prop === "column-gap") {
    return validateLengthList(value, { min: 1, max: 2 }) ? value : null;
  }
  if (prop === "display") return SAFE_DISPLAY_VALUES.has(lower) ? value : null;
  if (prop === "box-sizing") return lower === "border-box" || lower === "content-box" ? lower : null;
  if (prop === "flex-direction") return ["row", "row-reverse", "column", "column-reverse"].includes(lower) ? value : null;
  if (prop === "flex-wrap") return ["nowrap", "wrap", "wrap-reverse"].includes(lower) ? value : null;
  if (prop === "justify-content") return ["flex-start", "flex-end", "center", "space-between", "space-around", "space-evenly", "start", "end"].includes(lower) ? value : null;
  if (prop === "align-items" || prop === "align-content") {
    const allowed = prop === "align-content" ? ["stretch", "flex-start", "flex-end", "center", "space-between", "space-around", "space-evenly", "start", "end"] : ["stretch", "flex-start", "flex-end", "center", "baseline", "start", "end"];
    return allowed.includes(lower) ? value : null;
  }
  if (prop === "justify-items" || prop === "justify-self") {
    const allowed = prop === "justify-items" ? ["stretch", "flex-start", "flex-end", "center", "start", "end"] : ["auto", "stretch", "flex-start", "flex-end", "center", "start", "end"];
    return allowed.includes(lower) ? value : null;
  }
  if (prop === "align-self") return ["auto", "stretch", "flex-start", "flex-end", "center", "baseline", "start", "end"].includes(lower) ? value : null;
  if (prop === "order") return /^-?\d+$/.test(value) ? value : null;
  if (prop === "flex-grow" || prop === "flex-shrink") return isNumberToken(value) && Number(value) >= 0 ? value : null;
  if (prop === "flex-basis") return validateLengthList(value, { min: 1, max: 1, allowAuto: true }) ? value : null;
  if (prop === "grid-template-columns" || prop === "grid-template-rows") {
    if (lower === "none") return value;
    const tracks = splitCssValueTokens(value);
    if (tracks.length < 1 || tracks.length > 6) return null;
    return tracks.every((track) => {
      const t = track.toLowerCase();
      return ["auto", "min-content", "max-content"].includes(t) || isLengthToken(t);
    })
      ? value
      : null;
  }
  if (prop === "grid-auto-flow") {
    const tokens = splitCssValueTokens(value).map((t) => t.toLowerCase());
    const allowed = new Set(["row", "column", "dense"]);
    if (tokens.length < 1 || tokens.length > 2 || new Set(tokens).size !== tokens.length || !tokens.every((t) => allowed.has(t))) return null;
    if (tokens.length === 2 && !tokens.includes("dense")) return null;
    return value;
  }
  if (prop === "overflow") return validateLengthKeywordList(value, new Set(["visible", "hidden", "clip", "scroll", "auto"]), 1, 2) ? value : null;
  if (prop === "overflow-wrap") return ["normal", "break-word", "anywhere"].includes(lower) ? value : null;
  if (prop === "word-break") return ["normal", "break-all", "keep-all", "break-word"].includes(lower) ? value : null;
  if (prop === "white-space") return ["normal", "nowrap", "pre", "pre-wrap", "pre-line", "break-spaces"].includes(lower) ? value : null;
  return null;
}

// Safe media-query subset: a single width feature, min-width or max-width,
// with an explicit px, rem or em length. Other media features, queries with
// `and`/OR lists, prefers-*, and nested media blocks are refused.
function parseMediaCondition(header) {
  const raw = collapse(header);
  const match = /^@media\s+(.*)$/i.exec(raw);
  if (!match) return null;
  const condition = match[1].trim();
  const part = /^\(\s*(min-width|max-width)\s*:\s*([^()]+?)\s*\)$/i.exec(condition);
  if (!part) return null;
  const feature = part[1].toLowerCase();
  const value = collapse(part[2]).toLowerCase();
  const length = /^(\d+|\d*\.\d+)(px|rem|em)$/.exec(value);
  if (!length) return null;
  const n = Number(length[1]);
  if (!Number.isFinite(n) || n < 0 || n > 10000) return null;
  const px = length[2] === "px" ? n : n * 16;
  if (px > 160000) return null;
  return Object.freeze({ feature, value, px, text: `${feature}: ${value}` });
}

export function mediaMatchesViewport(media, viewportWidth) {
  if (!media) return true;
  if (!Number.isFinite(viewportWidth)) return true;
  return media.feature === "min-width" ? viewportWidth >= media.px : viewportWidth <= media.px;
}

// Correct CSS that this course does not read: say what to write instead. The
// advice changes no result; an unknown property is still ignored and counted.
const INSTEAD = {
  background: "write background-color, for example background-color: #246b59;",
  "background-image": "use a plain background-color here; images are not part of this course.",
  font: "write the longhands: font-family, font-size, font-weight and line-height.",
  flex: "write the longhand: flex-grow: 1; does the same job here.",
  "flex-flow": "write flex-direction and flex-wrap on two lines.",
  "grid-gap": "this is the old name; write gap.",
  "grid-template": "write grid-template-columns.",
  "margin-inline": "write margin-left and margin-right, or margin: 0 auto;",
  "margin-block": "write margin-top and margin-bottom.",
  "padding-inline": "write padding-left and padding-right.",
  "padding-block": "write padding-top and padding-bottom.",
  "place-items": "write align-items and justify-items.",
  "place-content": "write align-content and justify-content.",
  float: "use display: flex on the parent instead.",
  position: "the exercises are solved with flex and grid, without position.",
};
const DECORATIVE = "it is valid CSS, but not part of this course. Remove the line to pass this check.";
function propertyAdvice(prop, more = []) {
  if (Object.hasOwn(INSTEAD, prop)) return INSTEAD[prop];
  if (/^(box-shadow|text-shadow|cursor|transition|transform|opacity|outline|list-style|animation|filter)/.test(prop)) return DECORATIVE;
  const near = [...ALLOWED_PROPERTIES, ...more].find((name) => oneEditApart(prop, name));
  return near ? `did you mean ${near}?` : (cssPropertySlip(prop, (name) => ALLOWED_PROPERTIES.has(name)) ?? "check the spelling, or remove the line.");
}
// One letter missing, added, replaced or two neighbours swapped.
function oneEditApart(a, b) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let start = 0, end = 0;
  while (start < a.length && a[start] === b[start]) start++;
  while (end < Math.min(a.length, b.length) - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  const [x, y] = [a.slice(start, a.length - end), b.slice(start, b.length - end)];
  return (x.length <= 1 && y.length <= 1) || (x.length === 2 && x[0] === y[1] && x[1] === y[0]);
}
// "h2  color: teal; }": a declaration where a selector is expected.
function missingBrace(text) {
  const m = /^\s*([^\s:;{}][^:;{}]*?)\s+[a-z-]+\s*:\s*[^;{}]+[;}]/i.exec(collapse(text));
  return m ? ` The { is missing after ${m[1].slice(0, 40)}.` : "";
}
// What is left when no other rule opens.
const endSlip = (text) => (/^\s*;+\s*$/.test(text) ? " Remove the ; after the last }." : /^\s*<\/style/i.test(text) ? " Remove </style>: the CSS is already in its own place here." : /^\s*[^({[]+[([]/.test(text) ? " The rules go between { and }, not ( ) or [ ]." : "");
function valueAdvice(prop, raw) {
  const value = raw.toLowerCase();
  if (/[\s;][a-z-]+\s*:/.test(value) && !/[()<]/.test(value)) return "a semicolon is probably missing at the end of this line.";
  if (/[“”„‘’«»]/.test(value)) return 'these quotes are curly; CSS needs straight ones: ".';
  if (value.includes("!important")) return "remove !important; a rule placed later, or a more precise selector, is enough.";
  if (/repeat\s*\(\s*\d/.test(value)) return "write each column, for example 1fr 1fr 1fr instead of repeat(3, 1fr).";
  if (/\b(?:calc|min|max|clamp|minmax|var|fit-content)\s*\(/.test(value)) return "functions are not part of this course; write a plain length such as 1rem, 50% or 1fr.";
  if (/url\s*\(/.test(value)) return "external files are never loaded here.";
  if (/^-?(?:\d*\.)?\d+$/.test(value) && Number(value) !== 0) return `add a unit, for example ${value}px or ${value}rem.`;
  if (/\d\s+(?:px|rem|em|%|vh|vw)\b/.test(value)) return "no space between the number and its unit: 16px, not 16 px.";
  if (/^[0-9a-f]{6}$|^[0-9a-f]{3}$/.test(value) && /color/.test(prop)) return `a hexadecimal colour starts with #: #${value}.`;
  if (/^(?:padding|margin|gap)$/.test(prop) && /\s/.test(value)) {
    const bare = /(?:^|\s)([1-9]\d*)(?=\s|$)/.exec(value);
    if (bare) return `add a unit to ${bare[1]}: ${bare[1]}px.`;
  }
  if (/#/.test(value) && /color|^background$/.test(prop)) return "a hexadecimal colour has 3 or 6 characters after #, from 0 to 9 and a to f.";
  // border: 1px solid #c9d1d8, where one of the three parts is wrong.
  if (/^(?:border|outline)/.test(prop)) {
    const hex = /(?:^|\s)(#?)([0-9a-z]{3,8})(?=\s*$)/.exec(value);
    if (hex?.[1] && !/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(hex[2])) return "a hexadecimal colour has 3 or 6 characters after #, from 0 to 9 and a to f.";
    if (hex && !hex[1] && /\d/.test(hex[2]) && /^(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(hex[2])) return `a hexadecimal colour starts with #: #${hex[2]}.`;
    const bare = /(?:^|\s)([1-9]\d*)(?=\s|$)/.exec(value);
    if (bare) return `add a unit to ${bare[1]}: ${bare[1]}px.`;
  }
  const slip = cssValueSlip(prop, raw);
  if (slip) return slip;
  if (prop === "font-size") return "write a length such as 2rem or 32px.";
  return "check the spelling. Accepted: plain colours, lengths with a unit, font names and the usual keywords.";
}

// Parse CSS into validated rules and diagnostics. Invalid or unsafe pieces
// are skipped deterministically; they never reach sanitizeCss().
// A dialect (Module 1B, page-engine.mjs) may read more selectors and
// properties. Without one, the result is exactly what Modules 0 and 1 froze.
export function parseCss(source, dialect = null) {
  const limitsExceeded = [];
  const errors = [];
  const removed = emptyCssRemoved();
  let text = typeof source === "string" ? source : "";
  if (text.length > ATLAS_LIMITS.cssChars) {
    limitsExceeded.push("cssChars");
    text = text.slice(0, ATLAS_LIMITS.cssChars);
  }
  text = stripCssComments(text, errors);
  const rules = [];
  const len = text.length;
  const pushLimit = (key) => {
    if (!limitsExceeded.includes(key)) limitsExceeded.push(key);
    removed.limits++;
  };
  const findBlockEnd = (afterOpen, end) => {
    let depth = 1;
    let quote = null;
    for (let j = afterOpen; j < end; j++) {
      const ch = text[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === "'" || ch === '"') quote = ch;
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) return j;
      }
    }
    return -1;
  };
  const parseRange = (start, end, media) => {
    let i = start;
    while (i < end) {
      while (i < end && /\s/.test(text[i])) i++;
      if (i >= end) break;
      if (text[i] === "}") {
        errors.push({ code: "css-malformed", message: "There is one closing } too many; it was ignored." });
        removed.malformed++;
        i++;
        continue;
      }
      if (text[i] === "@") {
        const atStart = i;
        let j = i;
        let quote = null;
        let parens = 0;
        while (j < end) {
          const ch = text[j];
          if (quote) {
            if (ch === quote) quote = null;
          } else if (ch === "'" || ch === '"') quote = ch;
          else if (ch === "(") parens++;
          else if (ch === ")") parens = Math.max(0, parens - 1);
          else if (parens === 0 && (ch === ";" || ch === "{")) break;
          j++;
        }
        const headerText = text.slice(atStart, j);
        const nameMatch = /^@([A-Za-z-]+)/.exec(headerText);
        const name = nameMatch ? nameMatch[1].toLowerCase() : "unknown";
        if (name === "media" && text[j] === "{") {
          const condition = media ? null : parseMediaCondition(headerText);
          if (!condition) {
            removed.atRules.media = (removed.atRules.media ?? 0) + 1;
            errors.push({
              code: "css-at-rule",
              message: media
                ? "One @media block was inside another and was ignored. Close the first one before opening the next."
                : `This @media condition was ignored. ${cssMediaSlip(headerText) ? cssMediaSlip(headerText) + " For example: @media (min-width: 48rem) { … }." : "Write one condition only, for example @media (min-width: 48rem) { … }."}`,
            });
            const close = findBlockEnd(j + 1, end);
            i = close < 0 ? end : close + 1;
            continue;
          }
          const close = findBlockEnd(j + 1, end);
          if (close < 0) {
            errors.push({ code: "css-malformed", message: "A rule was ignored because its closing } is missing." });
            removed.malformed++;
            break;
          }
          parseRange(j + 1, close, condition);
          i = close + 1;
          continue;
        }
        removed.atRules[name] = (removed.atRules[name] ?? 0) + 1;
        errors.push({ code: "css-at-rule", message: `@${name} was ignored: only @media is part of this course.` });
        if (text[j] === "{") {
          const close = findBlockEnd(j + 1, end);
          i = close < 0 ? end : close + 1;
        } else i = j < end ? j + 1 : end;
        continue;
      }
      const open = text.indexOf("{", i);
      if (open < 0 || open >= end) {
        errors.push({ code: "css-malformed", message: "The end of the stylesheet was ignored: a rule needs a selector and then { … }." + (missingBrace(text.slice(i, end)) || endSlip(text.slice(i, end))) });
        removed.malformed++;
        break;
      }
      const selectorRaw = text.slice(i, open);
      const close = findBlockEnd(open + 1, end);
      if (close < 0) {
        errors.push({ code: "css-malformed", message: "A rule was ignored because its closing } is missing." });
        removed.malformed++;
        break;
      }
      const body = text.slice(open + 1, close);
      i = close + 1;
      const selectorParsed = validateSelectorList(selectorRaw) ?? dialect?.selector(selectorRaw) ?? null;
      if (!selectorParsed) {
        removed.selectors++;
        errors.push({ code: "css-selector", message: missingBrace(selectorRaw) ? `A rule was ignored.${missingBrace(selectorRaw)}` : `The rule for "${selectorRaw.trim().slice(0, 60)}" was ignored: ${cssSelectorSlip(selectorRaw) ?? "this course reads *, tags, .classes, #ids, and combinations such as .card h2."}` });
        continue;
      }
      if (rules.length >= ATLAS_LIMITS.cssRules) {
        pushLimit("cssRules");
        continue;
      }
      if (body.includes("{")) {
        errors.push({ code: "css-malformed", message: "A rule was opened inside another one and was ignored. A closing } is probably missing just before it." });
        removed.malformed++;
        continue;
      }
      const rawDeclarations = [];
      const parts = splitTop(body, ";");
      let declCount = 0;
      for (const part of parts) {
        const trimmed = part.trim();
        if (!trimmed) continue;
        if (++declCount > ATLAS_LIMITS.cssDeclarationsPerRule) {
          pushLimit("cssDeclarationsPerRule");
          continue;
        }
        const colon = trimmed.indexOf(":");
        if (colon < 1) {
          removed.malformed++;
          errors.push({ code: "css-malformed", message: `"${trimmed.slice(0, 60)}" was ignored: a declaration is written property: value; and the colon is missing.` });
          continue;
        }
        const prop = trimmed.slice(0, colon).trim().toLowerCase();
        const rawValue = trimmed.slice(colon + 1).trim();
        if (!/^-?[a-z][a-z-]*$/.test(prop)) {
          removed.unknownProperties++;
          errors.push({ code: "css-property", message: "CSS property is not supported and was ignored: " + prop.slice(0, 60) + (cssNameSlip(prop) ? `. ${cssNameSlip(prop)}` : "") });
          continue;
        }
        const own = dialect?.value(prop, rawValue); // undefined: not a property of the dialect
        if (own === undefined && !isAllowedProperty(prop)) {
          removed.unknownProperties++;
          errors.push({ code: "css-property", message: `"${prop}" was ignored: ${propertyAdvice(prop, dialect?.properties)}` });
          continue;
        }
        const value = own === undefined ? validateCssValue(prop, rawValue) : own;
        if (value === null) {
          removed.unsafeValues++;
          errors.push({ code: "css-value", message: `"${prop}: ${rawValue.split(/\r?\n/)[0].slice(0, 40)}" was refused: ${valueAdvice(prop, rawValue)}` });
          continue;
        }
        rawDeclarations.push([prop, value]);
      }
      if (rawDeclarations.length) {
        // Repeated properties: the last declaration wins. Keep each winning
        // property at the position of its LAST declaration so shorthand/longhand
        // order inside one rule is preserved for both cascade and preview.
        const lastIndex = new Map();
        rawDeclarations.forEach(([prop], index) => lastIndex.set(prop, index));
        const declarations = {};
        const declarationOrder = [];
        rawDeclarations.forEach(([prop, value], index) => {
          if (lastIndex.get(prop) !== index) return;
          declarations[prop] = value;
          declarationOrder.push(prop);
        });
        const rule = { selector: selectorParsed.selector, selectors: selectorParsed.selectors, declarations, declarationOrder };
        if (media) rule.media = media;
        rules.push(rule);
      }
    }
  };
  parseRange(0, len, null);
  return { rules, errors, removed, limitsExceeded };
}

function serializeCssRule(rule) {
  const order = Array.isArray(rule.declarationOrder) ? rule.declarationOrder : Object.keys(rule.declarations);
  const body = order.map((prop) => `${prop}: ${rule.declarations[prop]};`).join(" ");
  return `${rule.selector} { ${body} }`;
}

export function sanitizeCss(parsed) {
  const blocks = [];
  const rules = parsed.rules;
  for (let i = 0; i < rules.length; ) {
    const rule = rules[i];
    if (!rule.media) {
      blocks.push(serializeCssRule(rule));
      i++;
      continue;
    }
    const group = [];
    const mediaText = rule.media.text;
    while (i < rules.length && rules[i].media && rules[i].media.text === mediaText) {
      group.push(serializeCssRule(rules[i]));
      i++;
    }
    blocks.push(`@media (${mediaText}) { ${group.join(" ")} }`);
  }
  return blocks.join("\n");
}

// Helpers used by deterministic checks.
export function declarationsFor(css, selector) {
  const merged = {};
  for (const rule of css.rules) {
    if (!rule.selectors.includes(selector)) continue;
    const order = Array.isArray(rule.declarationOrder) ? rule.declarationOrder : Object.keys(rule.declarations);
    for (const prop of order) merged[prop] = rule.declarations[prop];
  }
  return merged;
}

export function hasSelector(css, selector) {
  return css.rules.some((rule) => rule.selectors.includes(selector));
}

export function cssRemovedTotal(removed) {
  const atRules = Object.values(removed?.atRules ?? {}).reduce((n, x) => n + x, 0);
  return (
    atRules +
    (removed?.selectors ?? 0) +
    (removed?.declarations ?? 0) +
    (removed?.unsafeValues ?? 0) +
    (removed?.unknownProperties ?? 0) +
    (removed?.malformed ?? 0) +
    (removed?.limits ?? 0)
  );
}
