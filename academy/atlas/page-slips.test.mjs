// One small slip in a right page: the first problem shown must name it.
import assert from "node:assert/strict";
import test from "node:test";
import { readPage } from "./page-engine.mjs";

const CASES = [
  ["<p clas=\"offer\">x</p>", /Did you mean class\?/],
  ["<h2 id\"address\">x</h2>", /The = is missing in <h2>: write id="…"/],
  ["<article>x</aticle>", /<\/aticle> on line 1 is not a tag\. Did you mean <\/article>\?/],
  ["<ig src=\"lamp.svg\" alt=\"x\">", /Did you mean <img>\?/],
  ["<style>\nh2 { color: teal; }\n</syle>\n<p>x</p>", /Did you mean <\/style>\?/],
  ["<a href=\"address\">x</a>", /href="#address"/],
  ["<style>h2 color: teal; }\np { color: teal; }</style><p>x</p>", /The \{ is missing after h2\./],
  ["<style>h1, h2 color: teal; }</style><p>x</p>", /The \{ is missing after h1, h2\./],
  ["<style>th { border-bottom: 1px solid c9d1d8; }</style><p>x</p>", /starts with #: #c9d1d8/],
  ["<style>th { border-bottom: 1px solid #9d1d8; }</style><p>x</p>", /3 or 6 characters after #/],
  ["<style>th { border: 1 solid #c9d1d8; }</style><p>x</p>", /add a unit to 1: 1px/],
  ["<style>th { padding: 8 12px; }</style><p>x</p>", /add a unit to 8: 8px/],
  ["<style>img { objectFit: cover; }</style><p>x</p>", /did you mean object-fit\?/],
];
for (const [code, expected] of CASES) test(code.replaceAll("\n", " ⏎ "), () => assert.match(readPage(code).problems[0] ?? "", expected));

test("a right page and a real tag of elsewhere are not called misspelled", () => {
  assert.deepEqual(readPage("<style>th { border: 1px solid teal; padding: 0 12px; }</style><h2 id=\"a\">x</h2><p><a href=\"#a\">x</a></p>").problems, []);
  assert.doesNotMatch(readPage("<details>x</details>").problems.join(), /Did you mean/);
  assert.match(readPage("<details>x</details>").problems.join(), /not part of this course/);
  for (const [code, expected] of [
    ['<link rel="stylesheet" href="style.css"><p>x</p>', /rules in the <style> block/], ['<script src="https://cdn.example/x.js"></script>', /holds JavaScript/],
    ['<picture><source srcset="a.webp"><img src="lamp.svg" alt="x"></picture>', /one <img> is enough/], ['<svg width="10"><circle r="5"/></svg>', /pictures of the shop/],
    ["<center>x</center>", /text-align: center/], ['<iframe src="https://a.example"></iframe>', /nothing can be loaded/], ['<input type="submit" value="Send">', /<button>Send<\/button>/],
    ['<a href="https://a.example" target="_blank">x</a>', /target exists/], ['<p data-id="1">x</p>', /data-id exists/],
  ]) {
    const said = readPage(code).problems.join(" | ");
    assert.match(said, expected, code);
    assert.doesNotMatch(said, /not closed|never closed|Check the spelling/, code);
  }
  assert.match(readPage("<my-card>x</my-card>").problems.join(), /Check the spelling/);
});
