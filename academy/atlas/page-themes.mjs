// Named colours and the night version of a page (atlas-page@1, `themes`).
//
// The CSS reader of the course knows neither --names nor prefers-color-scheme,
// and it stays as it is. This file only rewrites the text of the <style> block:
// each var(--name) becomes its value, for the day or for the night. The result
// is ordinary CSS, and it goes through the same reader and the same allowlists
// as before. Nothing written here reaches the preview without that filter.
import { closest } from "./js-help.mjs";

export const THEME_LIMITS = Object.freeze({ names: 40, valueChars: 120, resolvedChars: 200, depth: 6 });
const NIGHT = /^@media\s*\(\s*prefers-color-scheme\s*:\s*(dark|light)\s*\)$/i;
const ROOT = /^(?::root|html)$/i;
const NAME = /^--[A-Za-z][A-Za-z0-9_-]{0,39}$/;
const SCHEME = /^(?:normal|(?:only\s+)?(?:light|dark)|light\s+dark|dark\s+light)$/i;
const squash = (s) => s.replace(/\s+/g, " ").trim();

// The blocks of a style sheet: { head, body }. What cannot be cut is given back
// as it is, in `rest`: the reader of the course says what is wrong with it.
function blocksOf(css) {
  const out = [];
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open < 0) break;
    let depth = 1, end = open + 1;
    for (; end < css.length && depth; end++) depth += css[end] === "{" ? 1 : css[end] === "}" ? -1 : 0;
    if (depth) break;
    out.push({ head: squash(css.slice(i, open)), body: css.slice(open + 1, end - 1) });
    i = end;
  }
  return { blocks: out, rest: css.slice(i) };
}
const linesOf = (body) => body.split(";").map((part) => {
  const colon = part.indexOf(":");
  return colon < 1 ? { raw: part } : { prop: part.slice(0, colon).trim(), value: squash(part.slice(colon + 1)), raw: part };
});

// scheme: "light" or "dark".
export function themed(css, scheme) {
  const names = new Map(), problems = new Set(), used = new Set(), direct = [];
  let colorScheme = "";
  const rules = []; // [selector, body, media]

  // First the names: in a real page too, they may come after the rules that use them.
  const read = (text, media, at) => {
    const { blocks, rest } = blocksOf(text);
    for (const { head, body } of blocks) {
      const night = NIGHT.exec(head);
      if (night) {
        if (media || at) { problems.add("One @media block is inside another. Close the first one before you open the next."); continue; }
        if (night[1].toLowerCase() === scheme) read(body, null, night[1].toLowerCase());
        continue;
      }
      if (/^@media/i.test(head) && at) { problems.add("One @media block is inside another. Close the first one before you open the next."); continue; }
      if (/^@media/i.test(head) && !media) { read(body, head, at); continue; }
      const root = ROOT.test(head), kept = [];
      for (const { prop, value, raw } of linesOf(body)) {
        if (prop?.startsWith("--")) {
          if (!root) problems.add(`${prop.slice(0, 40)} is named in “${head.slice(0, 40)}”. In this course, all the names are in :root { … }.`);
          else if (media) problems.add(`${prop.slice(0, 40)} is named in a block about the width of the screen. Here, name the colours in :root, for the day or for the night.`);
          else if (!NAME.test(prop)) problems.add(`${prop.slice(0, 40)} is not a name: two dashes, a letter, then letters, figures or dashes, such as --brand.`);
          else if (!value || value.length > THEME_LIMITS.valueChars || /[\\<>{}@"']|url\(/i.test(value)) problems.add(`${prop} needs a simple value, such as #1b6257.`);
          else if (!names.has(prop) && names.size >= THEME_LIMITS.names) problems.add(`The page names more than ${THEME_LIMITS.names} values. Keep the ones that you use.`);
          else names.set(prop, { value, at });
        } else if (root && prop?.toLowerCase() === "color-scheme") {
          if (SCHEME.test(value)) colorScheme = value.toLowerCase();
          else problems.add(`color-scheme: ${value.slice(0, 30)} is not known. Write color-scheme: light dark.`);
        } else kept.push(raw);
      }
      rules.push([root ? "html" : head, kept.join(";"), media]);
    }
    if (rest.trim()) rules.push([null, rest, null]);
  };
  const bare = css.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, " ");
  // iOS and some keyboards turn -- into one long dash.
  const dash = /[–—]\s*([A-Za-z][\w-]*)/.exec(bare);
  if (dash) problems.add(`The two dashes of --${dash[1].slice(0, 40)} have become one long dash. Phones do this. Delete it, and write two short ones.`);
  read(bare, null, "");

  const resolved = new Map();
  const nameOf = (name, depth) => {
    if (resolved.has(name)) return resolved.get(name);
    if (!names.has(name)) return null;
    const value = depth > THEME_LIMITS.depth ? null : put(names.get(name).value, depth + 1);
    const ok = value !== null && value.length <= THEME_LIMITS.resolvedChars;
    if (!ok) problems.add(`${name} goes round in a circle, or through too many names. Give it a colour.`);
    // A failure is kept too: it is already reported, and trying again at each use
    // would multiply the work at every level.
    resolved.set(name, ok ? value : "");
    return ok ? value : "";
  };
  // var(--name) or var(--name, value). null: something is not understood.
  function put(text, depth = 0) {
    return text.replace(/var\(\s*([^\s,()]*)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)?))?\)/gi, (all, name, other) => {
      if (!name.startsWith("--")) { problems.add(`${all.slice(0, 40)}: a name starts with two dashes. Write var(--${name.replace(/^-+/, "") || "brand"}).`); return ""; }
      used.add(name);
      const value = nameOf(name, depth);
      if (value !== null) return value;
      if (other?.trim()) return depth > THEME_LIMITS.depth ? "" : put(other.trim(), depth + 1);
      const near = closest(name, [...names.keys()]);
      problems.add(`${name.slice(0, 40)} is used, and no name is written like this in :root.${near ? ` Did you mean ${near}?` : ""}`);
      return "";
    });
  }

  const plain = rules.map(([head, body, media]) => {
    if (head === null) return body;
    const text = linesOf(body).filter(({ raw }) => raw.trim()).map(({ prop, value, raw }) => {
      if (!prop) return raw;
      const before = problems.size, now = put(value);
      if (/var\(/i.test(now)) problems.add(`var( is not closed in “${prop}: ${value.slice(0, 40)}”. Write var(--name).`);
      if (!/var\(/i.test(value)) direct.push({ selector: head, prop: prop.toLowerCase(), value });
      return problems.size > before && !now.trim() ? "" : `${prop}: ${now}`;
    }).filter(Boolean).join("; ");
    if (!text) return "";
    return media ? `${media} { ${head} { ${text} } }` : `${head} { ${text} }`;
  }).filter(Boolean).join("\n");

  return { css: plain, problems: [...problems], names, used, direct, colorScheme };
}
