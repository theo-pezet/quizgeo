// Deterministic CSS parser and allowlist sanitizer for ATLAS.
//
// Only a small, safe subset relevant to Module 0 is accepted. At-rules
// (@import, @font-face, @media, ...), url(), expression(), javascript:,
// escapes and unknown properties/values are removed and reported. The
// sanitizer serializes validated declarations only; raw learner CSS is never
// copied into the preview document.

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
  "order",
  "flex-grow",
  "overflow",
  "overflow-wrap",
  "word-break",
  "white-space",
]);

const SAFE_FUNCTIONS = new Set(["rgb", "rgba", "hsl", "hsla"]);
const SAFE_DISPLAY_VALUES = new Set(["block", "inline", "inline-block", "flex", "inline-flex", "grid", "inline-grid", "none", "contents"]);
const SAFE_KEYWORD_VALUES = new Set([
  "auto", "inherit", "initial", "unset", "none", "normal", "bold", "bolder", "lighter", "italic", "oblique",
  "left", "right", "center", "justify", "underline", "line-through", "overline", "uppercase", "lowercase",
  "capitalize", "solid", "dashed", "dotted", "double", "hidden", "visible", "scroll", "clip",
  "flex", "row", "row-reverse", "column", "column-reverse", "nowrap", "wrap", "wrap-reverse",
  "flex-start", "flex-end", "space-between", "space-around", "space-evenly", "stretch", "baseline",
  "start", "end", "break-word", "pre", "pre-wrap", "pre-line",
]);
const SAFE_UNIT_RE = /^-?(?:\d+|\d*\.\d+)(?:px|rem|em|%|vh|vw|ch|fr|ms|s|deg)?$/i;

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
        errors.push({ code: "css-comment", message: "Unterminated CSS comment was ignored." });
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
  const parts = splitTop(text, ",").map((part) => part.trim().replace(/\s+/g, " "));
  if (!parts.length || parts.some((part) => !part || !SELECTOR_PART_RE.test(part))) return null;
  return { selector: parts.join(", "), selectors: parts };
}

export function validateCssValue(prop, raw) {
  let value = String(raw ?? "").replace(/\s+/g, " ").trim();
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
  if (prop === "display") return SAFE_DISPLAY_VALUES.has(value.toLowerCase()) ? value : null;
  if (prop === "box-sizing") return value.toLowerCase() === "border-box" || value.toLowerCase() === "content-box" ? value.toLowerCase() : null;
  // Values are a whitespace list of numbers/lengths/keywords/colours/functions
  // and quoted font names. Reject arbitrary punctuation already filtered.
  for (const rawToken of value.match(/(?:rgb|rgba|hsl|hsla)\([^)]*\)|"[^"]*"|'[^']*'|\S+/gi) ?? []) {
    if (rawToken === ",") continue;
    const token = rawToken.endsWith(",") ? rawToken.slice(0, -1) : rawToken;
    if (!token) continue;
    const lower = token.toLowerCase();
    if (/^(?:rgb|rgba|hsl|hsla)\([^)]*\)$/i.test(token)) {
      if (!/^[A-Za-z]+\(\s*[0-9.%,\s/]+\)$/.test(token)) return null;
      continue;
    }
    if ((token.startsWith('"') && token.endsWith('"')) || (token.startsWith("'") && token.endsWith("'"))) continue;
    if (/^#[0-9a-f]{3}(?:[0-9a-f]{3})?(?:[0-9a-f]{2})?$/i.test(token)) continue;
    if (SAFE_UNIT_RE.test(token)) continue;
    if (SAFE_KEYWORD_VALUES.has(lower)) continue;
    if (/^[a-z][a-z-]*$/i.test(token)) {
      // Named colours and generic font families / keywords. No slash/url.
      continue;
    }
    return null;
  }
  return value;
}

// Parse CSS into validated rules and diagnostics. Invalid or unsafe pieces
// are skipped deterministically; they never reach sanitizeCss().
export function parseCss(source) {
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
  let i = 0;
  const len = text.length;
  const skipBlock = (from) => {
    let depth = 1;
    let quote = null;
    let j = from;
    while (j < len && depth > 0) {
      const ch = text[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === "'" || ch === '"') quote = ch;
      else if (ch === "{") depth++;
      else if (ch === "}") depth--;
      j++;
    }
    return j;
  };
  while (i < len) {
    while (i < len && /\s/.test(text[i])) i++;
    if (i >= len) break;
    if (text[i] === "}") {
      errors.push({ code: "css-malformed", message: "Unexpected closing brace in CSS was ignored." });
      removed.malformed++;
      i++;
      continue;
    }
    if (text[i] === "@") {
      const start = i;
      let j = i;
      let quote = null;
      let parens = 0;
      while (j < len) {
        const ch = text[j];
        if (quote) {
          if (ch === quote) quote = null;
        } else if (ch === "'" || ch === '"') quote = ch;
        else if (ch === "(") parens++;
        else if (ch === ")") parens = Math.max(0, parens - 1);
        else if (parens === 0 && (ch === ";" || ch === "{")) break;
        j++;
      }
      const nameMatch = /^@([A-Za-z-]+)/.exec(text.slice(start, j));
      const name = nameMatch ? nameMatch[1].toLowerCase() : "unknown";
      removed.atRules[name] = (removed.atRules[name] ?? 0) + 1;
      errors.push({ code: "css-at-rule", message: `CSS at-rule @${name} is not supported in this prototype and was ignored.` });
      if (text[j] === "{") i = skipBlock(j + 1);
      else i = j < len ? j + 1 : len;
      continue;
    }
    const open = text.indexOf("{", i);
    if (open < 0) {
      errors.push({ code: "css-malformed", message: "CSS rule without a block was ignored." });
      removed.malformed++;
      break;
    }
    const selectorRaw = text.slice(i, open);
    let depth = 1;
    let quote = null;
    let j = open + 1;
    while (j < len && depth > 0) {
      const ch = text[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === "'" || ch === '"') quote = ch;
      else if (ch === "{") depth++;
      else if (ch === "}") depth--;
      j++;
    }
    if (depth !== 0) {
      errors.push({ code: "css-malformed", message: "Unclosed CSS block was ignored." });
      removed.malformed++;
      break;
    }
    const body = text.slice(open + 1, j - 1);
    i = j;
    const selectorParsed = validateSelectorList(selectorRaw);
    if (!selectorParsed) {
      removed.selectors++;
      errors.push({ code: "css-selector", message: "Unsupported or malformed CSS selector was ignored: " + selectorRaw.trim().slice(0, 60) });
      continue;
    }
    if (rules.length >= ATLAS_LIMITS.cssRules) {
      if (!limitsExceeded.includes("cssRules")) limitsExceeded.push("cssRules");
      removed.limits++;
      continue;
    }
    if (body.includes("{")) {
      errors.push({ code: "css-malformed", message: "Nested CSS blocks are not supported in this prototype." });
      removed.malformed++;
      continue;
    }
    const declarations = {};
    const parts = splitTop(body, ";");
    let declCount = 0;
    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      if (++declCount > ATLAS_LIMITS.cssDeclarationsPerRule) {
        if (!limitsExceeded.includes("cssDeclarationsPerRule")) limitsExceeded.push("cssDeclarationsPerRule");
        removed.limits++;
        continue;
      }
      const colon = trimmed.indexOf(":");
      if (colon < 1) {
        removed.malformed++;
        errors.push({ code: "css-malformed", message: "Malformed CSS declaration was ignored: " + trimmed.slice(0, 60) });
        continue;
      }
      const prop = trimmed.slice(0, colon).trim().toLowerCase();
      const rawValue = trimmed.slice(colon + 1).trim();
      if (!/^-?[a-z][a-z-]*$/.test(prop)) {
        removed.unknownProperties++;
        errors.push({ code: "css-property", message: "CSS property is not supported and was ignored: " + prop.slice(0, 60) });
        continue;
      }
      if (!isAllowedProperty(prop)) {
        removed.unknownProperties++;
        errors.push({ code: "css-property", message: `CSS property "${prop}" is not supported in this prototype and was ignored.` });
        continue;
      }
      const value = validateCssValue(prop, rawValue);
      if (value === null) {
        removed.unsafeValues++;
        errors.push({ code: "css-value", message: `CSS value for "${prop}" was refused (only safe colours, lengths, fonts and keywords are accepted).` });
        continue;
      }
      declarations[prop] = value;
    }
    if (Object.keys(declarations).length) {
      rules.push({ selector: selectorParsed.selector, selectors: selectorParsed.selectors, declarations });
    }
  }
  return { rules, errors, removed, limitsExceeded };
}

export function sanitizeCss(parsed) {
  return parsed.rules
    .map((rule) => {
      const body = Object.entries(rule.declarations)
        .map(([prop, value]) => `${prop}: ${value};`)
        .join(" ");
      return `${rule.selector} { ${body} }`;
    })
    .join("\n");
}

// Helpers used by deterministic checks.
export function declarationsFor(css, selector) {
  const merged = {};
  for (const rule of css.rules) {
    if (!rule.selectors.includes(selector)) continue;
    Object.assign(merged, rule.declarations);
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
