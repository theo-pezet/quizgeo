// Tags and attributes that people invent, and signs in the wrong place.
import assert from "node:assert/strict";
import test from "node:test";
import * as content from "./content.mjs";
import { atlasWorkItem } from "./content.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";
import { ATLAS_RENDER_TAGS } from "./html.mjs";
import { readPage, sourceNotes } from "./page-engine.mjs";

const said = (html) => readPage(html).problems.join("\n");
const CASES = [
  // [written, the advice, written as it says]
  ["<bold>New</bold>", "Did you mean <strong>?", "<strong>New</strong>"],
  ["<heading>Shop</heading>", "Did you mean <h2>?", "<h2>Shop</h2>"],
  ["<title1>Shop</title1>", "Did you mean <h1>?", "<h1>Shop</h1>"],
  ["<list>\n<li>Lamp</li>\n</list>", "Did you mean <ul>?", "<ul>\n<li>Lamp</li>\n</ul>"],
  ["<text>Open</text>", "Did you mean <p>?", "<p>Open</p>"],
  ['<a link="#top">Top</a>', "called href", '<a href="#top">Top</a>'],
  ['<img href="lamp.svg" alt="A lamp">', "called src", '<img src="lamp.svg" alt="A lamp">'],
  ['<img src="lamp.svg" description="A lamp">', "called alt", '<img src="lamp.svg" alt="A lamp">'],
  ['<p class=".card">Open</p>', 'write class="card"', '<p class="card">Open</p>'],
  ['<p id="#hours">Open</p>', 'write id="hours"', '<p id="hours">Open</p>'],
  ['<p id="opening hours">Open</p>', 'Write id="opening-hours"', '<p id="opening-hours">Open</p>'],
  ['<p class="1step">Open</p>', "starts with a letter", '<p class="step1">Open</p>'],
  ['<p class "card">Open</p>', 'The = is missing in <p>, just before "card"', '<p class="card">Open</p>'],
  ['<p class:"card">Open</p>', "takes = and not :", '<p class="card">Open</p>'],
  ["< h1>Shop</h1>", "write <h1>", "<h1>Shop</h1>"],
  ["<h1>Shop< /h1>", "write </h1>", "<h1>Shop</h1>"],
  ["<h1>Shop<\\h1>", "takes a /", "<h1>Shop</h1>"],
  ["<p>Open<p/>", "the / goes first: </p>", "<p>Open</p>"],
  ["<!-- note\n<h1>Shop</h1>", "hides everything after it", "<!-- note -->\n<h1>Shop</h1>"],
];
for (const [html, words, right] of CASES)
  test(html.replaceAll("\n", " "), () => {
    assert.ok(said(html).includes(words), said(html));
    assert.equal(said(right), "");
  });

test("an invented tag is named once", () => {
  assert.equal(readPage("<bold>New</bold>").problems.length, 1);
  assert.equal(readPage("<bold>New</bold><blorp>x</blorp>").problems.length, 2);
});

test("a right page is left alone", () => {
  for (const html of ["<!-- one --><p>5 < 6</p><!-- two -->", "<p>Write < h1 to start</p>", "<br/><hr/>", "<p>a \\ b</p>", "<!-- open at the end"]) assert.equal(said(html), "", html);
});

const NOTED = [
  // [in the solution, the slip, words of the note, does the work still pass?]
  ["</h1>", "", "<h1> on line 9 is not closed", true],
  ["</h1>", "</h2>", "</h2> on line 9 closes nothing", true],
  ["</h1>", "<h1>", "<h1> on line 9 is not closed", false],
  ["<h1>", "< h1>", "No space just after the <", false],
  ["<h1>", "<!-- title\n<h1>", "never ends", false],
  ["</p>", "<p/>", "the / goes first", true],
  ["<p>", '<p clas="note">', "Did you mean class?", false],
  ["<p>", "<p class=“note”>", "are curly", false],
];
test("Modules 0 and 1 say the line and the cause, and grade as before", () => {
  const work = atlasWorkItem("atlas.html-headings");
  for (const [right, slip, words, ok] of NOTED) {
    const result = evaluateAtlasWork(work, { html: work.solutionHtml.replace(right, slip), css: work.solutionCss });
    const notes = result.diagnostics.filter((d) => d.code === "html-note").map((d) => d.message);
    assert.equal(notes.length, 1, slip + notes);
    assert.ok(notes[0].includes(words), notes[0]);
    assert.equal(result.ok, ok, slip);
  }
});

test("no solution and no start code of Modules 0 and 1 gets a note", () => {
  let read = 0;
  for (const work of Object.values(content).flat().filter((x) => typeof x?.solutionHtml === "string"))
    for (const html of [work.solutionHtml, work.starterHtml]) { read++; assert.deepEqual(sourceNotes(html, ATLAS_RENDER_TAGS), [], work.id); }
  assert.ok(read >= 28, String(read));
});
