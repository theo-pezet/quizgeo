// ATLAS Module 1B: reads and shows a page with pictures, tables and forms
// (atlas-page@1). See IMAGES-TABLES-FORMS.md for the threat analysis.
//
// The learner writes one text: an optional <style> block, then HTML. It goes
// through the tokenizer of Modules 0 and 1, then through the allowlists below.
// Nothing of the text is copied: the preview is written again from the tree,
// and shown in an iframe without scripts, network, forms or shared origin.
import { escapeAttr, escapeText, bodyChildren, cleanText, elements, parseHtml, walk } from "./html.mjs";
import { colorParts, isFullyTransparentColor, isLengthToken, mediaMatchesViewport, parseCss, sanitizeCss, splitCssValueTokens, validateCssValue } from "./css.mjs";
import { cssNoEffect } from "./css-no-effect.mjs";
import { closest } from "./js-help.mjs";
import { ATLAS_LIMITS } from "./limits.mjs";
import { themed } from "./page-themes.mjs";
import { SHOP_PICTURES, shopPicture } from "./page-pictures.mjs";

// The only difference with the CSP of Modules 0 and 1 is img-src data:, for the
// shop's own drawings. A learner cannot write a data: address (see `src`).
export const PAGE_PREVIEW_CSP =
  "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; media-src 'none'; object-src 'none'; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";

// ---- What a page may contain ---------------------------------------------

const VOID = new Set(["br", "hr", "img", "input", "meta"]);
const DOCUMENT_TAGS = new Set(["html", "head", "body", "title", "meta"]); // accepted, never drawn
const ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const text = (v) => v.length <= ATLAS_LIMITS.attributeChars && !/[\u0000-\u001f\u007f]/.test(v);
const oneOf = (...values) => (v) => values.includes(v.trim().toLowerCase());
const ids = (v) => v.trim() !== "" && v.trim().split(/\s+/).every((id) => ID.test(id));
const id = (v) => ID.test(v.trim());
const whole = (v) => /^\d{1,4}$/.test(v.trim());
const number = (v) => /^-?\d{1,9}(\.\d{1,4})?$/.test(v.trim());
const flag = () => true;
const word = (v) => /^[A-Za-z][A-Za-z0-9_. -]{0,63}$/.test(v.trim());

const COMMON = {
  id, class: (v) => v.trim() !== "" && v.trim().split(/\s+/).every((c) => /^[A-Za-z_][A-Za-z0-9_-]{0,63}$/.test(c)), title: text, lang: (v) => /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(v.trim()), dir: oneOf("ltr", "rtl", "auto"),
  role: oneOf("banner", "navigation", "main", "contentinfo", "region", "article", "complementary", "list", "listitem", "note", "presentation", "none", "group", "status", "alert"),
  tabindex: oneOf("0", "-1"), "aria-label": text, "aria-labelledby": ids, "aria-describedby": ids, "aria-hidden": oneOf("true", "false"),
};
const FIELD = { name: word, required: flag, disabled: flag, autocomplete: word, "aria-invalid": oneOf("true", "false") };
const cell = { colspan: whole, rowspan: whole, scope: oneOf("col", "row", "colgroup", "rowgroup") };
// The address of another site, a mail or a phone number. It is read, never
// followed: the preview shows the link without its address.
export const outsideLink = (v) => v.length <= 300 && /^(?:https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:[/?#:][^\s"'<>]*)?|mailto:[^\s"'<>@]+@[^\s"'<>@]+|tel:\+?[0-9 .-]+)$/i.test(v.trim());

export const PAGE_TAGS = Object.freeze({
  ...Object.fromEntries("header nav main section article aside footer h1 h2 h3 h4 h5 h6 p ul ol li dl dt dd strong em b i small mark abbr code pre blockquote figure figcaption div span br hr table caption thead tbody tfoot tr legend".split(" ").map((tag) => [tag, {}])),
  a: { href: (v) => /^#[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(v.trim()) || outsideLink(v) },
  img: { src: (v) => shopPicture(v.trim()) !== null, alt: text, width: whole, height: whole, loading: oneOf("lazy", "eager"), decoding: oneOf("async", "sync", "auto") },
  th: { ...cell, abbr: text }, td: cell,
  form: { novalidate: flag, autocomplete: word, name: word, action: text, method: oneOf("get", "post") },
  label: { for: id }, fieldset: { disabled: flag, name: word },
  input: { ...FIELD, type: oneOf("text", "email", "tel", "number", "radio", "checkbox", "date", "search", "url"), value: text, placeholder: text, checked: flag, readonly: flag, min: number, max: number, step: number, minlength: whole, maxlength: whole, inputmode: word, size: whole },
  select: FIELD, optgroup: { label: text, disabled: flag }, option: { value: text, selected: flag, disabled: flag },
  textarea: { ...FIELD, rows: whole, cols: whole, placeholder: text, minlength: whole, maxlength: whole, readonly: flag },
  button: { type: oneOf("submit", "button", "reset"), disabled: flag, name: word, value: text },
});
// Correct in a real page, and without effect here: the preview never sends anything.
const NOT_DRAWN = new Set(["action", "method", "autofocus"]);
const PHRASE = new Set("a strong em b i small mark abbr code span br img input select textarea button label".split(" "));

// Attributes that people invent, and the one that does this work.
const ATTRIBUTES = { a: { link: "href", url: "href", to: "href", src: "href", address: "href" }, img: { href: "src", source: "src", url: "src", link: "src", picture: "src", file: "src", description: "alt", text: "alt", caption: "alt", legend: "alt" }, label: { field: "for", input: "for", "for-id": "for" }, input: { default: "value", hint: "placeholder", mandatory: "required", obligatory: "required" } };
function attributeProblem(tag, name, value) {
  const at = `<${tag}>`;
  const meant = Object.hasOwn(ATTRIBUTES, tag) && Object.hasOwn(ATTRIBUTES[tag], name) ? ATTRIBUTES[tag][name] : null;
  if (meant) return `${name} is not an attribute of ${at}. Here, it is called ${meant}: ${meant}="…".`;
  if (name.startsWith("on")) return `${name} on ${at} is JavaScript. This page is only HTML and CSS: remove it.`;
  if (name === "style") return `Remove the style attribute of ${at} and write a rule in the <style> block.`;
  const rule = Object.hasOwn(COMMON, name) ? COMMON[name] : Object.hasOwn(PAGE_TAGS[tag], name) ? PAGE_TAGS[tag][name] : null;
  if (!rule && /^["']/.test(name)) return `The = is missing in ${at}, just before ${name.slice(0, 40)}.`;
  if (!rule && /^[a-z-]+:["']/.test(name)) return `In HTML, an attribute takes = and not :. Write ${name.replace(/:.*/, "")}="…" in ${at}.`;
  if (!rule && /["']/.test(name)) return `The = is missing in ${at}: write ${name.replace(/["'].*/, "")}="…".`;
  const near = rule ? null : closest(name, [...Object.keys(COMMON), ...Object.keys(PAGE_TAGS[tag])]);
  if (near) return `${name} is not an attribute of ${at}. Did you mean ${near}?`;
  if (!rule && (name === "target" || name.startsWith("data-") || name === "hidden")) return `${name} exists, but not in this course. Remove it: the page works without it.`;
  if (!rule) return `${name} is not an attribute of ${at} in this course. Check the spelling, or remove it.`;
  if (rule(value)) return "";
  if (name === "src") return `There is no picture called “${value.slice(0, 60)}”. The shop has ${Object.keys(SHOP_PICTURES).join(", ")}.`;
  if (name === "href" && ID.test(value.trim())) return `For the part of this page with id="${value.trim()}", write a # first: href="#${value.trim()}". For another site, write its whole address: href="https://…".`;
  if (name === "href") return /^http:/i.test(value.trim()) ? "Write https:// and not http://: without the s, anyone on the way can read or change the page." : `This address is not understood. For a part of this page, write # and its id: href="#order". For another site, write its whole address: href="https://…".`;
  if ((name === "width" || name === "height") && tag === "img") return `${name}="${value.slice(0, 20)}" is not a whole number. Write ${name}="600", without px.`;
  if (tag === "input" && name === "type" && /^(?:submit|button|reset|image)$/i.test(value.trim())) return "For a button, write <button>Send</button>: its text goes between the two tags.";
  if (name === "class" && !value.trim()) return `class has no value on ${at}. Write class="…" with a name, or remove it.`;
  if (name === "class" && /(?:^|\s)\.[A-Za-z]/.test(value)) return `The dot is for CSS only. In HTML, write class="${value.trim().replace(/(^|\s)\./g, "$1").slice(0, 40)}".`;
  if ((name === "id" || name === "for") && ID.test(value.trim().replace(/^#/, "")) && value.trim()[0] === "#") return `The # is for CSS and for links. Here, write ${name}="${value.trim().slice(1, 41)}".`;
  if ((name === "id" || name === "for") && /\S\s+\S/.test(value)) return `${name}="${value.slice(0, 40)}": an id is one name, without spaces. Write ${name}="${value.trim().replace(/\s+/g, "-").slice(0, 40)}".`;
  if ((name === "class" || name === "id" || name === "for") && /^\d/.test(value.trim())) return `${name}="${value.slice(0, 40)}": the name starts with a letter, such as step1.`;
  return `${name}="${value.slice(0, 40)}" is not a value of ${name} on ${at} in this course.`;
}

// ---- Tags that are not closed --------------------------------------------

const blank = (source, re) => source.replace(re, (m) => m.replace(/[^\n]/g, " "));
// Data for other sites. It is text: read below, never run and never drawn. Every
// other script stays an unknown tag.
const DATA = /<script\s+type\s*=\s*(["'])application\/ld\+json\1\s*>([\s\S]*?)<\/script\s*>/gi;
const STYLE = /<style(?:\s[^>]*)?>([\s\S]*?)<\/style\s*>/gi;

// Tags that people invent, and the one that does this work. <paragraph> is left
// out: an exercise asks the learner to find it (start-curriculum.mjs).
const INVENTED = {
  bold: "strong", italic: "em", title1: "h1", title2: "h2", title3: "h3", heading: "h2", heading1: "h1", heading2: "h2", heading3: "h3", h7: "h6", h0: "h1", text: "p", par: "p", para: "p",
  list: "ul", item: "li", photo: "img", box: "div", block: "div", container: "div", row: "tr", column: "td", cell: "td", field: "input", dropdown: "select", choice: "option", quote: "blockquote", url: "a", linebreak: "br", newline: "br",
};
// Signs in the wrong place. Read only when the tags do not match.
function signSlip(html) {
  const line = (at) => `on line ${html.slice(0, at).split("\n").length}`;
  let m = /<\s+\/?\s*([a-z][a-z0-9]*)\s*>/i.exec(html);
  if (m && Object.hasOwn(PAGE_TAGS, m[1].toLowerCase())) return `No space just after the < ${line(m.index)}: write ${m[0].replace(/\s+/g, "")}.`;
  m = /<\\([a-z][a-z0-9]*)\s*>/i.exec(html);
  if (m) return `The closing tag takes a / ${line(m.index)}, not a \\: </${m[1]}>.`;
  m = /<([a-z][a-z0-9]*)\s*\/>/i.exec(html);
  if (m && Object.hasOwn(PAGE_TAGS, m[1].toLowerCase()) && !VOID.has(m[1].toLowerCase())) return `<${m[1]}/> ${line(m.index)} opens a tag. To close it, the / goes first: </${m[1]}>.`;
  return "";
}
// A comment without its end hides the rest of the page.
function openComment(code) {
  const m = /<!--(?![\s\S]*?-->)[\s\S]*$/.exec(code.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, " ")));
  return m && /<\/?[a-z]/i.test(m[0]) ? `The comment that starts on line ${code.slice(0, m.index).split("\n").length} never ends: write -->. It hides everything after it.` : "";
}

// <aticle>: named before the tags that no longer match because of it.
function misspelledTag(html) {
  const known = [...Object.keys(PAGE_TAGS), "style"];
  for (const m of html.matchAll(/<(\/?)([a-z][a-z0-9]*)(?=[\s>\/])/gi)) {
    const tag = m[2].toLowerCase();
    if (known.includes(tag) || DOCUMENT_TAGS.has(tag) || VOID.has(tag) || ELSEWHERE.has(tag)) continue;
    const near = tag === "ig" || tag === "im" ? "img" : Object.hasOwn(INVENTED, tag) ? INVENTED[tag] : closest(tag, known);
    if (near) return `<${m[1]}${tag}> on line ${html.slice(0, m.index).split("\n").length} is not a tag. Did you mean <${m[1]}${near}>?`;
  }
  return "";
}
// Real tags that this course does not use: not spelling mistakes.
const ELSEWHERE = new Set("u s i b tt del ins sub sup dl dt dd div pre code kbd samp var q cite dfn time data link base area map nav menu col colgroup audio video embed object iframe script template slot svg path math canvas dialog details summary progress meter output datalist picture source track wbr hgroup search address blockquote center font big".split(" "));

const EMPTY = new Set("area base col embed link param source track wbr".split(" "));
const OLD_LOOK = "belongs to old pages. The look of a page is written in CSS, in the <style> block";
const INSTEAD = {
  link: "is right in a real page, to load another file. Here, the page is alone: write the rules in the <style> block.",
  script: "is not part of this page: it holds JavaScript or loads it, and here there is only HTML and CSS. Remove it.",
  video: "is a real tag, but nothing can be loaded here except the pictures of the shop. Use <img>.",
  center: `${OLD_LOOK}: text-align: center.`, font: `${OLD_LOOK}: color, font-size.`, big: `${OLD_LOOK}: font-size.`, marquee: `${OLD_LOOK}. Moving text is also hard to read.`,
};
for (const tag of ["audio", "iframe", "embed", "object"]) INSTEAD[tag] = "is a real tag, but nothing can be loaded here except the pictures of the shop. Remove it.";
for (const tag of ["picture", "source"]) INSTEAD[tag] = "is a real tag, to offer the same picture in several sizes. Here, one <img> is enough.";
for (const tag of ["svg", "canvas", "path"]) INSTEAD[tag] = "is a real tag, to draw. Here, use one of the pictures of the shop, with <img>.";
const foreignTag = (tag) => (Object.hasOwn(INSTEAD, tag) ? `<${tag}> ${INSTEAD[tag]}` : ELSEWHERE.has(tag) ? `<${tag}> is a real tag, but it is not part of this course. Use another one here.` : `<${tag}> is not part of this course. Check the spelling, or remove it.`);

// The browser guesses when a tag is not closed. A learner needs to know where.
function balanceProblem(html) {
  const open = [];
  const line = (at) => html.slice(0, at).split("\n").length;
  const re = /<(\/?)([a-z][a-z0-9-]*)/gi;
  for (let m; (m = re.exec(html)); ) {
    const [, slash, raw] = m;
    const tag = raw.toLowerCase();
    let end = re.lastIndex, quote = "";
    for (; end < html.length; end++) {
      const ch = html[end];
      if (quote) { if (ch === quote) quote = ""; }
      else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === ">" || ch === "<") break;
    }
    if (html[end] !== ">") return `The tag <${slash}${tag} on line ${line(m.index)} does not end. A > or a quote is missing.`;
    if (/=\s*(?:"[^"]*<[^"]*"|'[^']*<[^']*')/.test(html.slice(m.index, end))) return `A quote is probably missing in <${tag}> on line ${line(m.index)}.`;
    re.lastIndex = end + 1;
    if (VOID.has(tag)) {
      if (slash) return `<${tag}> has no closing tag: remove </${tag}> on line ${line(m.index)}.`;
      continue;
    }
    // Of another course, and never closed: <link …>, <circle … />.
    if (EMPTY.has(tag) || (html[end - 1] === "/" && !Object.hasOwn(PAGE_TAGS, tag))) continue;
    if (!slash) { open.push({ tag, at: m.index }); continue; }
    const last = open.pop();
    if (last?.tag === tag) continue;
    if (last && open.some((o) => o.tag === tag)) return `<${last.tag}> on line ${line(last.at)} is not closed. Write </${last.tag}> before </${tag}>.`;
    return `</${tag}> on line ${line(m.index)} closes nothing. ${last ? `The tag open at this place is <${last.tag}>, from line ${line(last.at)}.` : "Remove it, or write its opening tag."}`;
  }
  const last = open.at(-1);
  return last ? `<${last.tag}> on line ${line(last.at)} is never closed. Write </${last.tag}>.` : "";
}

const PARENTS = { caption: ["table"], thead: ["table"], tbody: ["table"], tfoot: ["table"], tr: ["table", "thead", "tbody", "tfoot"], td: ["tr"], th: ["tr"], legend: ["fieldset"], figcaption: ["figure"], option: ["select", "optgroup"], optgroup: ["select"], li: ["ul", "ol"] };
const CHILDREN = { table: ["caption", "thead", "tbody", "tfoot", "tr"], thead: ["tr"], tbody: ["tr"], tfoot: ["tr"], tr: ["td", "th"], select: ["option", "optgroup"], ul: ["li"], ol: ["li"] };
const NEVER_INSIDE_ITSELF = new Set(["a", "button", "form", "label"]);

function treeProblems(nodes) {
  const out = [];
  const seen = new Set();
  const visit = (node, parents) => {
    if (node.type !== "element") {
      const inside = parents.at(-1);
      if (CHILDREN[inside] && node.text.trim()) out.push(`“${node.text.trim().slice(0, 40)}” is directly inside <${inside}>. Put it in ${CHILDREN[inside].slice(-2).map((t) => `<${t}>`).join(" or ")}.`);
      return;
    }
    const { tag } = node;
    if (DOCUMENT_TAGS.has(tag)) { if (tag !== "head") for (const c of node.children) visit(c, parents); return; }
    if (!Object.hasOwn(PAGE_TAGS, tag)) { out.push(foreignTag(tag)); return; }
    const parent = parents.at(-1) ?? "body";
    if (PARENTS[tag] && !PARENTS[tag].includes(parent)) out.push(`<${tag}> must be directly inside ${PARENTS[tag].map((t) => `<${t}>`).join(" or ")}, not in <${parent}>.`);
    else if (CHILDREN[parent] && !CHILDREN[parent].includes(tag)) out.push(`<${tag}> cannot be directly inside <${parent}>.`);
    else if (parents.includes("p") && !PHRASE.has(tag)) out.push(`<${tag}> cannot be inside <p>. Close the paragraph first.`);
    else if (NEVER_INSIDE_ITSELF.has(tag) && parents.includes(tag)) out.push(`<${tag}> cannot be inside another <${tag}>.`);
    for (const [name, value] of Object.entries(node.attrs)) {
      if (NOT_DRAWN.has(name)) continue;
      const problem = attributeProblem(tag, name, value);
      if (problem) out.push(problem);
    }
    const own = node.attrs.id?.trim();
    if (own) {
      if (seen.has(own)) out.push(`Two elements have id="${own.slice(0, 40)}". An id is used once in a page.`);
      seen.add(own);
    }
    for (const child of node.children) visit(child, [...parents, tag]);
  };
  for (const node of nodes) visit(node, []);
  return out;
}

// ---- CSS: what Module 1B adds to the subset of Modules 0 and 1 -----------

const NAME = "[A-Za-z][A-Za-z0-9_-]*";
const PSEUDO = ":(?:hover|focus|focus-visible|focus-within|disabled|checked|required|first-child|last-child|nth-child\\((?:even|odd)\\))(?![A-Za-z-])";
const PART = `(?:\\.${NAME}|#${NAME}|\\[[a-z-]+(?:="[A-Za-z0-9 _.-]*")?\\]|${PSEUDO})`;
const COMPOUND = `(?:(?:\\*|${NAME})${PART}*|${PART}+)`;
const SELECTOR = new RegExp(`^${COMPOUND}(?:(?: > | )${COMPOUND})*$`);
const TOKENS = new RegExp(`\\*|\\.${NAME}|#${NAME}|\\[[a-z-]+(?:="[^"]*")?\\]|${PSEUDO}|${NAME}`, "g");

const length = (v) => isLengthToken(v) && !/fr$/i.test(v);
const keyword = (...values) => (v) => values.includes(v.toLowerCase());
const color = (v) => validateCssValue("color", v) !== null;
const outline = (v) => {
  const tokens = splitCssValueTokens(v);
  return tokens.length <= 3 && tokens.every((t) => ["none", "solid", "dashed", "dotted", "double", "auto", "thin", "medium", "thick"].includes(t.toLowerCase()) || length(t) || color(t));
};
const EXTRA = {
  background: color, outline, "outline-color": color, "outline-width": length, "outline-style": keyword("none", "solid", "dashed", "dotted", "double", "auto"), "outline-offset": (v) => isLengthToken(v, { allowNegative: true }),
  "object-fit": keyword("cover", "contain", "fill", "none", "scale-down"), "aspect-ratio": (v) => /^(?:auto|\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?)$/i.test(v) && v.split("/").every((n) => /auto/i.test(n) || Number(n) > 0),
  color: (v) => v.toLowerCase() === "inherit" || color(v),
  "border-collapse": keyword("collapse", "separate"), "caption-side": keyword("top", "bottom"), "vertical-align": keyword("top", "middle", "bottom", "baseline"),
  "overflow-x": keyword("auto", "scroll", "hidden", "visible"), "accent-color": color, opacity: (v) => /^(?:0|1|1\.0|0?\.\d+)$/.test(v),
  cursor: keyword("pointer", "not-allowed", "default", "auto", "text"), "list-style": keyword("none", "disc", "decimal"),
};
const dialect = {
  properties: Object.keys(EXTRA), // for the spelling advice
  selector(raw) {
    if (raw.length > ATLAS_LIMITS.cssSelectorChars) return null;
    const selectors = raw.split(",").map((s) => s.replace(/\s*>\s*/g, " > ").replace(/\s+/g, " ").replace(/'/g, '"').trim());
    return selectors.every((s) => SELECTOR.test(s)) ? { selector: selectors.join(", "), selectors } : null;
  },
  value(prop, raw) {
    if (!Object.hasOwn(EXTRA, prop)) return undefined;
    const value = raw.replace(/\s+/g, " ").trim();
    return value && value.length <= ATLAS_LIMITS.cssValueChars && !/[\\<>{};:@"']/.test(value) && EXTRA[prop](value) ? value : null;
  },
};

const compiled = new Map();
function compile(selector) {
  if (!compiled.has(selector)) {
    if (compiled.size > 500) compiled.clear();
    const parts = [];
    let child = false;
    for (const token of selector.split(/ (?![^[]*\])/)) {
      if (token === ">") { child = true; continue; }
      parts.push({ child, tests: token.match(TOKENS) });
      child = false;
    }
    const all = parts.flatMap((p) => p.tests);
    compiled.set(selector, { parts, weight: all.filter((t) => t[0] === "#").length * 1e6 + all.filter((t) => /^[.[:]/.test(t)).length * 1e3 + all.filter((t) => /^[a-z]/i.test(t)).length });
  }
  return compiled.get(selector);
}

// ---- One page, ready to be read ------------------------------------------

// class=“offer”: curly quotes open no value, so the next words become attributes.
// A curly quote inside a straight one, or in a text, is ordinary writing.
const CURLY_ATTRIBUTE = /<[a-z][a-z0-9]*(?:\s+[a-z-]+(?:=(?:"[^"]*"|'[^']*'|[^\s"'<>=“”„‘’«»]+))?)*\s+([a-z-]+)\s?=\s?[“”„‘’«»]/i;
const curlyNote = ([, name]) => `The quotes around the value of ${name.toLowerCase()} are curly. HTML needs straight ones: ${name.toLowerCase()}="…". Phones and documents often change them.`;
// scheme: "light" or "dark", for the exercises about named colours. Without it,
// nothing changes: var(), :root and prefers-color-scheme are refused as before.
export function readPage(source, { scheme = null } = {}) {
  const code = typeof source === "string" ? source : "";
  const plain = blank(code, /<!--[\s\S]*?(?:-->|$)/g);
  const styles = [...plain.matchAll(STYLE)].map((m) => m[1]);
  const data = [...plain.matchAll(DATA)].map((m) => m[2]);
  const html = blank(blank(plain, DATA), STYLE);
  const parsed = parseHtml(html);
  const nodes = bodyChildren(parsed);
  const theme = scheme ? themed(styles.join("\n"), scheme) : null;
  const css = parseCss(theme ? theme.css : styles.join("\n"), dialect);
  const inTree = treeProblems(nodes);
  const root = { type: "root", children: nodes };
  // Like a browser: rows written directly in a table get a <tbody>.
  for (const table of elements(root, "table")) {
    const body = { type: "element", tag: "tbody", attrs: {}, children: table.children.filter((c) => c.tag === "tr") };
    if (body.children.length) table.children = table.children.flatMap((c) => (c === body.children[0] ? [body] : c.tag === "tr" ? [] : [c]));
  }
  // <html> and <body> are there even when the learner did not write them: a
  // rule for body gives its colour to the whole page.
  const frame = (tag, children) => ({ type: "element", tag, attrs: elements(parsed.root, tag)[0]?.attrs ?? {}, children });
  const body = frame("body", nodes), top = frame("html", [frame("head", []), body]);
  const parents = new Map();
  walk(top, (node) => { for (const c of node.children ?? []) parents.set(c, node); });
  const above = (el) => parents.get(el) ?? null;
  const parent = (el) => { const p = above(el); return p === body || p === top ? null : p; };

  const loose = /<\/?style/i.test(html) ? "The <style> block is not closed. Write </style> after your last rule." : "";
  const curly = CURLY_ATTRIBUTE.exec(html);
  const script = /<script\b[^>]*>\s*[{[]/i.test(html) ? 'These data need <script type="application/ld+json">, and </script> after them. With another type, a browser would run them as JavaScript.' : "";
  const unbalanced = balanceProblem(html), invented = misspelledTag(html);
  // Said once: the same tag, without the line and the right name, adds nothing.
  const again = /^<\/?([a-z0-9]+)> on line/.exec(invented)?.[1];
  const problems = [
    openComment(code), script || invented || loose || (curly ? curlyNote(curly) : unbalanced && (signSlip(html) || unbalanced)),
    ...(curly ? [] : inTree.filter((problem) => !again || script || problem !== foreignTag(again))),
    ...(theme?.problems ?? []).map((problem) => `CSS: ${problem}`),
    ...css.errors.map((e) => `CSS: ${e.message}`),
    parsed.limitsExceeded.length || css.limitsExceeded.length ? "The page is too long for this exercise." : "",
  ].filter(Boolean);

  function matches(el, { parts }, i, states) {
    const ok = parts[i].tests.every((t) => {
      if (t === "*") return true;
      if (t[0] === ".") return (el.attrs.class ?? "").split(/\s+/).includes(t.slice(1));
      if (t[0] === "#") return el.attrs.id?.trim() === t.slice(1);
      if (t[0] === "[") { const [, name, value] = /^\[([a-z-]+)(?:="([^"]*)")?\]$/.exec(t); return el.attrs[name] !== undefined && (value === undefined || el.attrs[name] === value); }
      if (t[0] !== ":") return el.tag === t.toLowerCase();
      const name = t.slice(1);
      if (["disabled", "checked", "required"].includes(name)) return el.attrs[name] !== undefined;
      if (/child/.test(name)) {
        const line = (parents.get(el)?.children ?? [el]) // <html> is alone
          .filter((c) => c.type === "element" && !["title", "meta"].includes(c.tag));
        const place = line.indexOf(el) + 1;
        return name === "first-child" ? place === 1 : name === "last-child" ? place === line.length : place % 2 === (name.includes("odd") ? 1 : 0);
      }
      return i === parts.length - 1 && states.includes(name === "focus-within" ? "focus" : name);
    });
    if (!ok) return false;
    if (i === 0) return true;
    for (let up = above(el); up; up = above(up)) {
      if (matches(up, { parts }, i - 1, states)) return true;
      if (parts[i].child) return false;
    }
    return false;
  }

  // The declarations that win on this element. states: "hover", "focus",
  // "focus-visible". A disabled control still reacts to :hover, as in a browser.
  function winners(el, states, width) {
    const won = {};
    css.rules.forEach((rule, order) => {
      if (!mediaMatchesViewport(rule.media, width)) return;
      const weight = Math.max(-1, ...rule.selectors.map(compile).filter((s) => matches(el, s, s.parts.length - 1, states)).map((s) => s.weight));
      if (weight < 0) return;
      const set = (prop, value) => { if (!won[prop] || weight >= won[prop].weight) won[prop] = { value, weight, order, rule }; };
      for (const prop of rule.declarationOrder) {
        const value = rule.declarations[prop];
        if (prop === "background") set("background-color", value);
        else if (prop === "overflow") set("overflow-x", splitCssValueTokens(value)[0]);
        else if (prop === "outline") {
          const tokens = splitCssValueTokens(value).map((t) => t.toLowerCase());
          set("outline-style", tokens.find((t) => EXTRA["outline-style"](t)) ?? "none");
          set("outline-width", tokens.find((t) => length(t) || ["thin", "medium", "thick"].includes(t)) ?? "medium");
          set("outline-color", tokens.find(color) ?? "currentcolor");
        } else set(prop, value);
      }
    });
    return won;
  }
  const style = (el, states = [], width = 900) => Object.fromEntries(Object.entries(winners(el, states, width)).map(([prop, { value }]) => [prop, value.toLowerCase()]));
  function inherited(el, prop, states, width) {
    for (let node = el; node; node = above(node)) {
      const value = style(node, node === el ? states : [], width)[prop];
      if (value !== undefined && value !== "inherit" && !(prop === "color" && value === "currentcolor")) return value;
      // A field does not take the colour of the page around it, unless a rule says so.
      if (value === undefined && prop === "color" && OWN[node.tag]) return OWN[node.tag][0];
      if (node === body && prop === "color") return null; // the preview has its own colours for body
    }
    return null;
  }

  // What <head> says about the page. It is read, never drawn.
  const head = {
    titles: elements(parsed.root, "title").map(cleanText),
    metas: elements(parsed.root, "meta").map((m) => m.attrs),
    lang: top.attrs.lang?.trim() ?? "",
  };

  // For css-no-effect.mjs: which tags a selector fits, in any state, and the
  // value of a property on a tag.
  const looks = new Map();
  const sheet = () => ({
    rules: css.rules, parent: above,
    tags: elements(top).filter((el) => !["head", "title", "meta"].includes(el.tag)),
    hits(selector) { const s = compile(selector); return this.tags.filter((el) => matches(el, s, s.parts.length - 1, ["hover", "focus", "focus-visible"])); },
    won(el, prop, width) {
      if (!looks.has(el)) looks.set(el, {});
      return (looks.get(el)[width] ??= winners(el, [], width))[prop === "background" ? "background-color" : prop];
    },
    from(el, prop, width) { const won = this.won(el, prop, width); return won && [won.rule]; },
    value(el, prop, width) { return this.won(el, prop, width)?.value; },
  });

  return {
    problems, css, theme, sheet, nodes, parent, above, style, inherited, head, data,
    all: (tag, within = root) => elements(within, tag).filter((el) => el !== within),
    byId: (name) => elements(root).find((el) => el.attrs.id?.trim() === name) ?? null,
    text: (node) => (node ? cleanText(node) : ""),
    inside: (el, tag) => { for (let up = parent(el); up; up = parent(up)) if (up.tag === tag) return up; return null; },
  };
}

// HTML that is right and goes nowhere.
function htmlNoEffect(page) {
  const ids = page.all().map((el) => el.attrs.id?.trim()).filter(Boolean);
  const none = (id) => { const near = id.length > 2 ? closest(id, ids) : null; return `the page has no id="${id.slice(0, 40)}".${near ? ` Did you mean ${near}?` : " Write this id on the tag to reach."}`; };
  return [
    ...page.all("a").map((el) => el.attrs.href === undefined ? `<a> without href is not a link: nobody can click “${page.text(el).slice(0, 30)}”. Write href="…".` : /^#./.test(el.attrs.href.trim()) && el.attrs.href.trim() !== "#top" && !ids.includes(el.attrs.href.trim().slice(1)) ? `The link “${page.text(el).slice(0, 30)}” goes nowhere: ${none(el.attrs.href.trim().slice(1))}` : ""),
    ...page.all("label").map((el) => el.attrs.for !== undefined && !ids.includes(el.attrs.for.trim()) ? `The label “${page.text(el).slice(0, 30)}” is tied to no field: ${none(el.attrs.for.trim())}` : ""),
  ].filter(Boolean);
}

// CSS that is right and changes nothing, once the page has no other mistake.
export function pageNotes(code, starter, themes = false) {
  const read = themes ? readThemes : readPage, page = read(code);
  if (page.problems.length) return [];
  const start = read(starter), given = htmlNoEffect(start);
  return [...new Set([...htmlNoEffect(page).filter((text) => !given.includes(text)), ...cssNoEffect(page.sheet(), start.sheet())])].slice(0, 2);
}

// The same reading for Modules 0 and 1, whose own sanitizer removes a tag and
// says no more. Notes only: they never change a grade. allowed: the tags of
// those lessons. A name is proposed only if it is one of them.
export function sourceNotes(source, allowed) {
  const code = typeof source === "string" ? source : "";
  const html = blank(blank(blank(code, /<!--[\s\S]*?(?:-->|$)/g), DATA), STYLE);
  const invented = misspelledTag(html), curly = CURLY_ATTRIBUTE.exec(html);
  const right = /Did you mean <\/?([a-z0-9]+)>/.exec(invented)?.[1];
  const comment = openComment(code);
  const notes = [comment, right && allowed.includes(right) ? invented : ""];
  if (curly) notes.push(curlyNote(curly));
  else {
    const unbalanced = balanceProblem(html);
    if (!invented && !comment && unbalanced) notes.push(signSlip(html) || unbalanced);
    for (const tag of allowed)
      if (Object.hasOwn(PAGE_TAGS, tag))
        for (const el of elements(parseHtml(html).root, tag))
          for (const [name, value] of Object.entries(el.attrs)) {
            const problem = attributeProblem(tag, name, value);
            if (/Did you mean|it is called|^The = is missing|takes = and not|^The dot is for CSS|^The # is for CSS|without spaces|starts with a letter/.test(problem)) notes.push(problem);
          }
  }
  return [...new Set(notes.filter(Boolean))].slice(0, 3);
}

// A page with a day and a night version: the day, with the night next to it.
export function readThemes(source) {
  const day = readPage(source, { scheme: "light" }), night = readPage(source, { scheme: "dark" });
  return { ...day, night, problems: [...new Set([...day.problems, ...night.problems])] };
}

// ---- Colours --------------------------------------------------------------

const NAMED = { black: "000000", white: "ffffff", gray: "808080", grey: "808080", silver: "c0c0c0", lightgray: "d3d3d3", lightgrey: "d3d3d3", darkgray: "a9a9a9", darkgrey: "a9a9a9", dimgray: "696969", red: "ff0000", darkred: "8b0000", crimson: "dc143c", firebrick: "b22222", orange: "ffa500", darkorange: "ff8c00", gold: "ffd700", yellow: "ffff00", brown: "a52a2a", maroon: "800000", green: "008000", darkgreen: "006400", seagreen: "2e8b57", olive: "808000", lime: "00ff00", teal: "008080", darkcyan: "008b8b", cyan: "00ffff", blue: "0000ff", darkblue: "00008b", navy: "000080", midnightblue: "191970", royalblue: "4169e1", steelblue: "4682b4", dodgerblue: "1e90ff", purple: "800080", indigo: "4b0082", violet: "ee82ee", pink: "ffc0cb", beige: "f5f5dc", ivory: "fffff0", whitesmoke: "f5f5f5", tomato: "ff6347", coral: "ff7f50", salmon: "fa8072", lightblue: "add8e6", lightgreen: "90ee90", darkslategray: "2f4f4f", slategray: "708090", rebeccapurple: "663399" };
// [r, g, b] from 0 to 255, or null when the colour is see-through or not known here.
export function solidColor(value) {
  const v = String(value ?? "").trim().toLowerCase();
  const hex = NAMED[v] ?? (/^#[0-9a-f]{3}$/.test(v) ? [...v.slice(1)].map((c) => c + c).join("") : /^#[0-9a-f]{6}$/.test(v) ? v.slice(1) : null);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const fn = /^(rgb|hsl)\(([^)]*)\)$/.exec(v);
  if (!fn) return null;
  const parts = colorParts(fn[2]);
  if (fn[1] === "rgb") return parts.map((p) => (p.endsWith("%") ? parseFloat(p) * 2.55 : Number(p)));
  const [h, s, l] = [parseFloat(parts[0]), parseFloat(parts[1]) / 100, parseFloat(parts[2]) / 100];
  const k = (n) => (((n + h / 30) % 12) + 12) % 12;
  return [0, 8, 4].map((n) => 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
}
export function contrast(a, b) {
  const light = (rgb) => rgb.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
const FIELD_PAINT = ["#000000", "#ffffff"];
const OWN = { button: ["#000000", "#efefef"], a: ["#0000ee", null], input: FIELD_PAINT, select: FIELD_PAINT, textarea: FIELD_PAINT }; // what browsers draw without CSS
// The text and background of an element: { color, background } as written.
export function paint(page, el, states = [], width = 900) {
  const color = page.inherited(el, "color", states, width) ?? "#20282b";
  let background = null;
  // The body is white (BASE): behind it, <html> shows only when the body is made transparent.
  for (let node = el; node && !background; node = page.above(node)) {
    const value = page.style(node, node === el ? states : [], width)["background-color"] ?? (node.tag === "body" ? "#ffffff" : OWN[node.tag]?.[1]);
    if (value && !isFullyTransparentColor(value)) background = value;
  }
  return { color, background: background ?? "#ffffff" };
}

// ---- The preview -----------------------------------------------------------

// In :where(), like the browser's own style: any rule of the learner wins, * too.
export const BASE = `:where(html, body) { margin: 0; }
:where(body) { padding: 16px; color: #20282b; background: #ffffff; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; line-height: 1.5; }
:where(input, select, textarea, button) { font: inherit; }
:where(a[data-outside]) { color: #0000ee; text-decoration: underline; }`;

function draw(node) {
  if (node.type === "text") return escapeText(node.text);
  if (node.type !== "element") return "";
  const { tag } = node;
  if (DOCUMENT_TAGS.has(tag)) return tag === "html" || tag === "body" ? node.children.map(draw).join("") : "";
  if (!Object.hasOwn(PAGE_TAGS, tag)) return "";
  const attrs = Object.entries(node.attrs).filter(([name, value]) => !NOT_DRAWN.has(name) && !attributeProblem(tag, name, value)).map(([name, value]) => {
    let shown = value;
    if (name === "src") shown = shopPicture(value.trim()).uri;
    // The address of another site is never given to the preview: no href at all.
    if (name === "href" && outsideLink(value)) return " data-outside";
    if (name === "href") shown = "about:srcdoc" + value.trim(); // see render.mjs
    return ` ${name}="${escapeAttr(shown)}"`;
  }).join("");
  return VOID.has(tag) ? `<${tag}${attrs}>` : `<${tag}${attrs}>${node.children.map(draw).join("")}</${tag}>`;
}

// How a search engine may show the page: an imitation, above the page itself.
// Long texts are cut near the usual length; real results are cut by width.
export const RESULT_LENGTH = Object.freeze({ title: 60, description: 160 });
export function searchResult(page, address) {
  const cut = (words, size) => (words.length > size ? words.slice(0, size).replace(/\s+\S*$/, "") + " …" : words);
  const description = page.head.metas.find((m) => m.name?.trim().toLowerCase() === "description")?.content?.replace(/\s+/g, " ").trim() ?? "";
  return {
    address,
    title: cut(page.head.titles[0] ?? "", RESULT_LENGTH.title) || address,
    description: cut(description, RESULT_LENGTH.description),
  };
}
// The data of a product (schema.org), written in JSON by the learner. A comma too
// many is told once, and does not hide the rest.
export function productData(page) {
  if (!page.data.length) return { problem: 'There is no <script type="application/ld+json"> with its </script> in the page.', product: null };
  let text = page.data[0].trim(), problem = "";
  const parse = (code) => { try { return JSON.parse(code); } catch { return undefined; } };
  let value = parse(text);
  if (value === undefined) {
    const lines = (at) => text.slice(0, at).split("\n").length, comma = /,\s*[}\]]/.exec(text), gap = /["\d}\]]\s*\n\s*"/.exec(text);
    problem = /[“”„]/.test(text) ? "The data have curly quotes. JSON needs straight ones: \"name\"."
      : comma ? `A comma comes just before } or ], on line ${lines(comma.index)} of the data. JSON refuses it: remove it.`
      : /'\s*:|:\s*'/.test(text) ? "The data have single quotes. JSON needs double ones: \"name\"."
      : gap ? `A comma is missing at the end of line ${lines(gap.index)} of the data.`
      : "The data cannot be read. Check each quote, each comma and each brace.";
    value = parse(text.replace(/,(\s*[}\]])/g, "$1"));
  }
  const list = (v) => (Array.isArray(v) ? v : [v]);
  const all = list(value).flatMap((v) => (v && typeof v === "object" && Array.isArray(v["@graph"]) ? v["@graph"].map((x) => ({ "@context": v["@context"], ...x })) : [v])).filter((v) => v && typeof v === "object");
  return { problem, product: all.find((v) => list(v["@type"]).includes("Product")) ?? null };
}
export const offerOf = (product) => { const o = Array.isArray(product?.offers) ? product.offers[0] : product?.offers; return o && typeof o === "object" ? o : null; };
function drawOffer(page) {
  const { problem, product } = productData(page), offer = offerOf(product), rating = product?.aggregateRating;
  if (problem || !offer) return "Price and stock: nothing can be read.";
  const said = (v) => (typeof v === "string" || typeof v === "number" ? String(v).slice(0, 40) : "?");
  return `${rating && typeof rating === "object" ? `★ ${said(rating.ratingValue)} (${said(rating.reviewCount ?? rating.ratingCount)} reviews) · ` : ""}${said(offer.priceCurrency)} ${said(offer.price)} · ${said(offer.availability).replace(/^https?:\/\/schema\.org\//, "").replace(/([a-z])([A-Z])/g, "$1 $2")}`;
}

// What a social network or a chat shows of a shared link: og: tags, read in <head>.
export const shared = (page, name) => page.head.metas.filter((m) => [m.property, m.name].some((v) => v?.trim().toLowerCase() === "og:" + name));
export const sharedText = (page, name) => shared(page, name)[0]?.content?.replace(/\s+/g, " ").trim() ?? "";
function drawShared(page, { picture, shows }) {
  const known = sharedText(page, "image") === picture ? shopPicture(shows) : null, address = /^https:\/\/([a-z0-9.-]+)/i.exec(sharedText(page, "url"));
  const image = known ? `<img src="${escapeAttr(known.uri)}" alt="${escapeAttr(sharedText(page, "image:alt"))}" style="display:block;width:100%;height:auto">` : `<span style="display:block;padding:32px 16px;background:#e4e7e8;text-align:center">No picture</span>`;
  return `<div role="note" aria-label="When someone shares the link" style="max-width:360px;margin:0 0 24px;border:1px solid #5f6b70;border-radius:8px;background:#ffffff;color:#20282b;font-size:1rem;text-align:left;overflow:hidden"><small style="display:block;padding:8px 16px;color:#4d5156">When someone shares the link (an imitation)</small>${image}<span style="display:block;padding:12px 16px"><small style="color:#4d5156">${escapeText(address ? address[1] : "no address")}</small><br><strong>${escapeText(sharedText(page, "title") || page.head.titles[0] || "No title")}</strong><br>${escapeText(sharedText(page, "description"))}</span></div>`;
}
function drawResult({ address, title, description, offer }) {
  return `<div role="note" aria-label="In a list of results" style="margin:0 0 24px;padding:12px 16px;border:1px solid #5f6b70;border-radius:8px;background:#ffffff;color:#20282b;font-size:1rem;text-align:left"><small style="color:#4d5156">In a list of results (an imitation)<br>${escapeText(address)}</small><br><span style="color:#1a0dab;font-size:1.15rem">${escapeText(title)}</span><br><span style="color:#4d5156">${escapeText(description || "No description: the search engine takes some words of your page.")}</span>${offer ? `<br><strong>${escapeText(offer)}</strong>` : ""}</div>`;
}

export function pagePreview(source, { address = "", share = null, offer = false, scheme = null } = {}) {
  const page = readPage(source, { scheme });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${escapeAttr(PAGE_PREVIEW_CSP)}">
<title>Your page</title>
<style>${BASE}
${scheme === "dark" && /dark/.test(page.theme.colorScheme) ? ":root { color-scheme: dark; }\n" : ""}${sanitizeCss(page.css)}</style>
</head>
<body>${address ? drawResult({ ...searchResult(page, address), offer: offer ? drawOffer(page) : "" }) : ""}${share ? drawShared(page, share) : ""}${page.nodes.map(draw).join("")}</body>
</html>`;
}
