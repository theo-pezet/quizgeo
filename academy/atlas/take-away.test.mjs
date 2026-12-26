// “Download this page”: real files, the learner's code unchanged, and an honest
// note on who wrote what. The pages are played in tests/browser/test_atlas_take_away.py.
import test from "node:test";
import assert from "node:assert/strict";
import { zip } from "../python/zip.mjs";
import { ATLAS_WORK_ITEMS } from "./content.mjs";
import { FORMS_ALL_ITEMS, getFormsItem } from "./forms-curriculum.mjs";
import { ATLAS_JS_DOM_WORK_ITEMS } from "./js-dom-curriculum.mjs";
import { ATLAS_JS_MODULE2_WORK_ITEMS } from "./js-curriculum-content.mjs";
import { canTakeAway, takeAway } from "./take-away.mjs";

const AT = new Date("2026-12-26T10:00:00Z");
const open = (item, code) => Object.fromEntries(takeAway(item, code, AT).files.map(([name, text]) => [name.split("/")[1], text]));

test("every exercise with a page gives its files, and only those", () => {
  const pages = [...FORMS_ALL_ITEMS.map((item) => [item, item.solution]), ...ATLAS_JS_DOM_WORK_ITEMS.map((item) => [item, item.solutionCode]), ...ATLAS_WORK_ITEMS.map((item) => [item, { html: item.solutionHtml, css: item.solutionCss }])];
  for (const [item, code] of pages) {
    if (!canTakeAway(item)) { assert.equal(item.language, "git"); continue; }
    const files = open(item, code), html = files["index.html"];
    assert.ok(zip(takeAway(item, code, AT).files).length > 500, item.id);
    assert.match(html, /^<!doctype html>/i, item.id);
    assert.equal(html.match(/href="style\.css"/g).length, 1, item.id);
    assert.equal(html.match(/<title>/g).length, 1, item.id);
    assert.equal("script.js" in files, html.includes('<script src="script.js"></script>'), item.id);
    for (const [, name] of html.matchAll(/src="([\w-]+\.svg)"/g)) assert.match(files[name], /^<svg /, `${item.id} ${name}`);
    assert.ok(files["style.css"].length > 100 && !/:host|data-outside/.test(files["style.css"]) && !(item.document && /\.page\b/.test(files["style.css"])), item.id);
    for (const name of ["index.html", "style.css", "README.txt"]) assert.ok(!files[name].includes("undefined"), item.id);
    assert.match(files["README.txt"], /as it was on 26 December 2026[\s\S]*You wrote: [\s\S]*say which part you wrote/);
  }
  for (const item of ATLAS_JS_MODULE2_WORK_ITEMS) assert.equal(canTakeAway(item), false);
});

test("the learner's code is kept as it is, and the shop's code is named", () => {
  const code = "// é “mine” </body>\nfunction receiptLine(a) { return a; }";
  const { "script.js": script, "README.txt": note } = open(getFormsItem("atlas.forms-first-receipt"), code);
  assert.ok(script.startsWith(code + "\n\n// ---- The shop's code: given by the exercise, not written by you ----\nfunction shopWrite("));
  assert.match(note, /down to the line “The shop's code”[\s\S]*no real server/);
  assert.equal(open(getFormsItem("atlas.forms-list-shop"), code)["script.js"], code + "\n");
});

test("a page without a style block, or without a head, is still a whole page", () => {
  const item = getFormsItem("atlas.forms-start-page");
  const bare = open(item, "<h1>My street</h1>");
  assert.match(bare["index.html"], /<body>\n<h1>My street<\/h1>\n<\/body>/);
  const work = open(ATLAS_WORK_ITEMS[0], { html: "<h1>Only this</h1>", css: "h1 { color: green; }" });
  assert.match(work["index.html"], /href="style\.css">\n<\/head>\n<body>\n<h1>Only this/);
  assert.match(work["style.css"], /Your CSS[\s\S]*h1 \{ color: green; \}\n$/);
});

test("a whole document written in a page exercise is not put inside another one", () => {
  const item = getFormsItem("atlas.forms-page-pictures");
  const files = open(item, `<!doctype html>\n<html lang="en">\n<head><title>My shop</title></head>\n<body><img src="lamp.svg" alt="A lamp"></body>\n</html>`), html = files["index.html"];
  assert.deepEqual([html.match(/<!doctype/gi).length, html.match(/<body/g).length, html.match(/<title>/g).length], [1, 1, 1]);
  assert.match(html, /<title>My shop<\/title>[\s\S]*href="style\.css"[\s\S]*<\/head>/);
  assert.match(files["lamp.svg"], /^<svg /);
});

test("the data and the sharing tags of a page leave with it, unchanged", () => {
  for (const [id, part] of [["data", /<script type="application\/ld\+json">[\s\S]*?<\/script>/], ["share", /<meta property="og:image" [^>]*>/]]) {
    const item = getFormsItem(`atlas.forms-page-${id}`), files = open(item, item.solution);
    assert.ok(files["index.html"].includes(part.exec(item.solution)[0]), id);
  }
});
