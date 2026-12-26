// A right page stays right when it is written another way. Each function below
// writes the same page differently: the browser would draw the same thing.
import assert from "node:assert/strict";
import test from "node:test";
import { ATLAS_WORK_ITEMS as SHORT } from "./content.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";
import * as C from "./forms-curriculum.mjs";
import { decodeEntities } from "./html.mjs";
import { solidColor } from "./page-engine.mjs";

const TEXT = /<(p|td|li|label|legend|button|h1|h2|a)\b([^>]*)>([^<>\n]+)<\/\1>/g;
const channels = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const HTML = {
  "single quotes": (h) => h.replace(/="([^"']*)"/g, "='$1'"),
  "no quotes": (h) => h.replace(/="([\w#.-]+)"/g, "=$1"),
  "tags in capitals": (h) => h.replace(/<(\/?)([a-z][a-z0-9]*)/g, (_, end, tag) => `<${end}${tag.toUpperCase()}`),
  "attributes in capitals": (h) => h.replace(/ (class|id|for|type|name|href|src|alt)=/g, (m) => m.toUpperCase()),
  "<img />": (h) => h.replace(/<(img|input|br|meta)\b([^>]*)>/g, "<$1$2 />"),
  comments: (h) => h.replace(/\n(\s*)<(p|h2|img)\b/g, "\n$1<!-- my part -->\n$1<$2"),
  "one attribute on each line": (h) => h.replace(/ (\w[\w-]*)="/g, '\n      $1="'),
  "a class on everything": (h) => h.replace(/<(p|h2|li|section|button|label)>/g, '<$1 class="mine">'),
  "spaces around the words": (h) => h.replace(/>([^<>\n]+)</g, "> $1 <"),
  "words in strong": (h) => h.replace(TEXT, "<$1$2><strong>$3</strong></$1>"),
  "words in span": (h) => h.replace(TEXT, "<$1$2><span>$3</span></$1>"),
  "a box in main": (h) => h.replace(/<main([^>]*)>/, '<main$1><div class="wrap">').replace("</main>", "</div></main>"),
  "&euro;": (h) => h.replace(/€/g, "&euro;"),
  "&nbsp; before a unit": (h) => h.replace(/(\d) (cm|kg|ml|days|hours|minutes)\b/g, "$1&nbsp;$2"),
  "required=required": (h) => h.replace(/ (required|checked|disabled)(?=[ >])/g, ' $1="$1"'),
};
const CSS = {
  comments: (c) => c.replace(/\{/g, "{ /* note */"),
  "one line for each property": (c) => c.replace(/;\s*/g, ";\n    "),
  "no last semicolon": (c) => c.replace(/;\s*\}/g, " }"),
  "#ABCDEF": (c) => c.replace(/#[0-9a-f]{6}\b/gi, (m) => m.toUpperCase()),
  "rgb(1, 2, 3)": (c) => c.replace(/#([0-9a-f]{6})\b/gi, (_, h) => `rgb(${channels(h).join(", ")})`),
  "rgb(1 2 3)": (c) => c.replace(/#([0-9a-f]{6})\b/gi, (_, h) => `rgb(${channels(h).join(" ")})`),
  rem: (c) => c.replace(/\b(\d+)px\b/g, (_, n) => `${n / 16}rem`),
  "outline in three lines": (c) => c.replace(/outline: (\S+) (\w+) (#\w+)/g, "outline-width: $1; outline-style: $2; outline-color: $3"),
  "outline in another order": (c) => c.replace(/outline: (\S+) (\w+) (#\w+)/g, "outline: $3 $2 $1"),
  "background-color": (c) => c.replace(/background: (#\w+)/g, "background-color: $1"),
  "a first rule for the whole page": (c) => `\n* { box-sizing: border-box; }\nbody { margin: 0; line-height: 1.5; }\n${c}`,
};
const ALL = {
  "ends of line of Windows": (t) => t.replace(/\n/g, "\r\n"),
  tabs: (t) => t.replace(/^ +/gm, "\t"),
};
const styles = (code, f) => code.replace(/<style>([\s\S]*?)<\/style>/g, (_, body) => `<style>${f(body)}</style>`);
const tags = (code, f) => code.split(/(<style>[\s\S]*?<\/style>)/).map((part) => (part.startsWith("<style>") ? part : f(part))).join("");

test("Modules 0A and 1B: the same page, written another way, passes", () => {
  const items = C.FORMS_ALL_ITEMS.filter((i) => i.language === "html" && i.rules);
  const ways = [...Object.entries(HTML).map(([n, f]) => [n, (c) => tags(c, f)]), ...Object.entries(CSS).map(([n, f]) => [n, (c) => styles(c, f)]), ...Object.entries(ALL)];
  let tried = 0;
  for (const [name, write] of ways) for (const item of items) {
    const code = write(item.solution);
    if (code === item.solution) continue;
    tried++;
    assert.deepEqual(C.gradeForms(item, 0, C.observeRules(item, code)).results.filter((r) => !r.passed).map((r) => `${r.check}: ${r.actual}`), [], `${item.id}, ${name}`);
  }
  assert.ok(items.length >= 17 && tried > 280, `${items.length} exercises, ${tried} pages`);
});

test("Modules 0 and 1: the same page, written another way, passes", () => {
  let tried = 0;
  const bad = [];
  for (const [part, ways] of [["html", { ...HTML, ...ALL }], ["css", { ...CSS, ...ALL }]]) for (const [name, write] of Object.entries(ways)) for (const item of SHORT) {
    const work = { html: item.solutionHtml, css: item.solutionCss };
    const code = write(work[part] ?? "");
    if (!work[part] || code === work[part]) continue;
    tried++;
    for (const c of evaluateAtlasWork(item, { ...work, [part]: code }).checks) if (!c.ok) bad.push(`${item.id}, ${part}, ${name}: ${JSON.stringify(c).slice(0, 220)}`);
  }
  assert.deepEqual(bad, []);
  assert.ok(tried > 150, String(tried));
});

test("both ways to write a colour give the same colour", () => {
  assert.deepEqual(solidColor("rgb(27 98 87)"), solidColor("#1b6257"));
  assert.deepEqual(solidColor("hsl(171 57% 25%)"), solidColor("hsl(171, 57%, 25%)"));
});

test("the names of common characters are read, with their capitals", () => {
  assert.equal(decodeEntities("&euro;24 &eacute;t&eacute; &Eacute;t&eacute; &frac12; &AMP; &unknown;"), "€24 été Été ½ & &unknown;");
});
