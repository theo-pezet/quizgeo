// CSS that changes nothing. tests/browser/test_atlas_no_effect.py asks a real
// browser about the same examples.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as content from "./content.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";
import { FORMS_ALL_ITEMS, isPageItem } from "./forms-curriculum.mjs";
import { pageNotes, readPage, readThemes } from "./page-engine.mjs";

const EXAMPLES = JSON.parse(readFileSync(new URL("../tests/atlas-no-effect.json", import.meta.url), "utf8"));
const page = (html, css) => `<style>\n${css}\n</style>\n${html}`;

test("each example gets its advice, and the corrected CSS gets none", () => {
  for (const { html, css, says, right } of EXAMPLES) {
    const [note = "", more] = pageNotes(page(html, css), "");
    assert.ok(note.includes(says), `${css}: ${note}`);
    assert.equal(more, undefined, css);
    if (right) assert.deepEqual(pageNotes(page(html, right), ""), [], right);
  }
});

test("a page with another mistake, or a rule of the start code, gets no note", () => {
  assert.deepEqual(pageNotes(page("<p>Open", ".note { color: teal; }"), ""), []);
  assert.deepEqual(pageNotes(page("<p>Open</p>", ".note { color: teal; }"), page("<p>Closed</p>", ".note { color: teal; }")), []);
});

test("CSS that works in another place, state or width is left alone", () => {
  for (const [html, css] of [
    ["<p>Open</p>", "p { gap: 0; margin: 0; order: 0; }"],
    ['<div class="a"><p>Open</p></div>', ".a { gap: 8px; } @media (min-width: 700px) { .a { display: flex; } }"],
    ['<div class="a"><a href="#top">Go</a></div>', ".a { display: flex; } .a a { height: 44px; margin-top: 4px; }"],
    ['<button type="button">Buy</button>', "button:hover { border-color: teal; } button { width: 200px; }"],
    ["<main><p>Open</p></main>", "main { max-width: 400px; margin: 0 auto; }"],
    ["<table><tr><td>1</td></tr></table>", "table { margin: 0 auto; }"],
    ['<a class="buy" href="#top">Buy</a>', "a { color: teal; } a:hover { color: gold; } .buy { color: crimson; }"],
    ['<p class="a">1</p><p>2</p>', "p { color: teal; } .a { color: gold; }"],
    ['<p class="a">1</p>', "p { color: teal; } .a { color: teal; }"],
    ["<p>1</p>", "p { font-size: 1rem; } @media (min-width: 700px) { p { font-size: 1.2rem; } }"],
    ["<p>Open</p><p><em>now</em></p>", "p, em { width: 200px; }"],
  ]) assert.deepEqual(pageNotes(page(html, css), ""), [], css);
});

test("a link or a label that reaches nothing", () => {
  for (const [html, words, right] of [
    ['<a href="#ordr">Order</a><h2 id="order">Order</h2>', "Did you mean order?", '<a href="#order">Order</a><h2 id="order">Order</h2>'],
    ["<a>Order</a>", "is not a link", '<a href="https://shop.example/">Order</a>'],
    ['<label for="mail">Mail</label><input id="email">', "Did you mean email?", '<label for="email">Mail</label><input id="email">'],
    ['<label for="town">Town</label><input id="x1">', "Write this id on the tag", "<label>Town <input></label>"],
  ]) {
    const notes = pageNotes(html, "");
    assert.equal(notes.length, 1, html);
    assert.ok(notes[0].includes(words), notes[0]);
    assert.deepEqual(pageNotes(right, ""), [], right);
    assert.deepEqual(pageNotes(html, html), [], "already in the start code");
  }
  assert.deepEqual(pageNotes('<a href="#top">Up</a>', ""), [], "every browser knows #top");
});

test("no solution of the course gets a note", () => {
  let read = 0;
  for (const item of FORMS_ALL_ITEMS.filter(isPageItem)) {
    read++;
    assert.deepEqual(pageNotes(item.solution, "", item.themes), [], item.id);
    assert.equal((item.themes ? readThemes : readPage)(item.solution).problems.length, 0, item.id);
  }
  assert.ok(read > 20, String(read));
});

test("Modules 0 and 1: a note after a failed check, none after a success", () => {
  let told = 0;
  for (const work of Object.values(content).flat().filter((x) => typeof x?.solutionHtml === "string" && x.solutionCss)) {
    const notes = (css) => { const r = evaluateAtlasWork(work, { html: work.solutionHtml, css }); return [r.ok, r.diagnostics.filter((d) => d.code === "css-note").length]; };
    assert.deepEqual(notes(work.solutionCss), [true, 0], work.id);
    const [ok, count] = notes(work.solutionCss.replace(/(^|\n)\s*\.([a-z-]+)/, "$1$2"));
    if (ok) assert.equal(count, 0, work.id); else { assert.ok(count > 0, work.id); told++; }
  }
  assert.ok(told >= 7, String(told));
});
