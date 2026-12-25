// Modules 0 and 1: other right answers stay accepted, and CSS that this course
// does not read is explained with what to write instead. No result changes.
import test from "node:test";
import assert from "node:assert/strict";
import { atlasWorkItem } from "./content.mjs";
import { parseCss } from "./css.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";

// [exercise, "html" or "css", text of the solution, other way of writing it]
const OTHER = [
  ["html-document", "html", 'charset="utf-8"', 'charset="UTF-8"'],
  ["html-document", "html", "<!doctype html>", "<!DOCTYPE HTML>"],
  ["html-document", "html", 'lang="en"', "lang='fr-FR'"],
  ["html-document", "html", ", initial-scale=1", ""],
  ["html-headings", "html", "<p>Who we are.</p>", "<p>Who<br>we <em>are</em>.</p><hr>"],
  ["html-headings", "html", "<h1>Harbor &amp; Pine</h1>", "<header><h1><strong>Harbor</strong> &amp; Pine</h1></header>"],
  ["html-sections-links", "html", '<nav aria-label="Main navigation">', "<nav>"],
  ["html-sections-links", "html", "<h2>Our services</h2>", "<div><h2>Our services</h2></div>"],
  ["html-accessibility", "html", '<a href="#main">Skip to main content</a>', '<div><a class="skip" href="#main">Skip to content</a></div>'],
  ["css-selectors", "css", "#20282b", "rgb(32, 40, 43)"],
  ["css-selectors", "css", "color: #ffffff", "color: white"],
  ["css-selectors", "css", "2rem", "32px"],
  ["css-box-model", "css", "padding: 24px", "padding: 16px 20px"],
  ["css-box-model", "css", "1px solid #d6dde0", "2px dashed teal"],
  ["css-box-model", "css", "border: 1px solid #d6dde0", "border-width: 1px; border-style: solid; border-color: gray"],
  ["layout-flex-row", "css", "gap: 1rem; padding", "gap: 8px 16px; padding"],
  ["layout-align-distribute", "css", "align-self: flex-start", "align-self: flex-end"],
  ["layout-grid-cards", "css", "1fr 1fr 1fr", "2fr 1fr 1fr"],
  ["layout-media-query", "css", "48rem", "768px"],
  ["layout-media-query", "css", "16rem", "250px"],
  ["layout-mobile-first", "css", "grid-template-columns: 1fr;", "grid-template-columns: 100%;"],
  ["company-page", "css", "\nsection {", "\n.content section {"],
  ["company-page", "css", "60rem", "800px"],
];

test("other right answers of Modules 0 and 1 are accepted", () => {
  for (const [name, part, from, to] of OTHER) {
    const item = atlasWorkItem("atlas." + name), work = { html: item.solutionHtml, css: item.solutionCss };
    assert.ok(work[part].includes(from), `${name}: ${from}`);
    work[part] = work[part].replace(from, to);
    const result = evaluateAtlasWork(item, work);
    assert.deepEqual(result.checks.filter((check) => !check.ok), [], `${name}: ${to}`);
  }
});

test("ignored CSS says what to write instead", () => {
  const said = (css) => parseCss(css).errors.map((error) => error.message).join(" ");
  for (const [line, advice] of [
    ["background: red", /background-color/],
    ["flex: 1", /flex-grow: 1/],
    ["grid-template-columns: repeat(3, 1fr)", /1fr 1fr 1fr/],
    ["widht: 100%", /did you mean width\?/],
    ["colr: red", /did you mean color\?/],
    ["dispaly: flex", /did you mean display\?/],
    ["box-shadow: 0 0 2px black", /not part of this course/],
    ["padding: 16", /16px/],
    ["padding: 16 px", /no space/],
    ["color: 246b59", /#246b59/],
    ["color: red\n  background-color: blue", /semicolon/],
    ["color red", /colon is missing/],
    ["constructor: red", /check the spelling/],
  ]) assert.match(said(`a { ${line}; }`), advice, line);
  assert.match(said("a { color: red;"), /closing \}/);
  assert.match(said("a { color: red; b { color: blue; } }"), /closing \}/);
  assert.match(said("@media screen and (min-width: 48rem) { a { color: red; } }"), /one condition/i);
  for (const line of ["color: red", "margin: 0 auto", "font-family: Arial, sans-serif", "padding: 0"]) assert.equal(said(`a { ${line}; }`), "");
});

test("no message calls the course a prototype", () => {
  const { diagnostics, checks } = evaluateAtlasWork("atlas.css-selectors", { html: "<img src=a.png><p>Hi</p>", css: "a { background: red; } @import 'x';" });
  assert.doesNotMatch(JSON.stringify([diagnostics, checks]), /prototype/i);
  assert.ok(diagnostics.some((note) => /background-color/.test(note.message)));
});
