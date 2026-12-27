import assert from "node:assert/strict";
import test from "node:test";
import { indentOf, languageOf, newLineAt, signsFor } from "./code-keys.mjs";

test("each editor gets the signs of its language, all named, none twice", () => {
  for (const [id, language, needed] of [["pyCode", "python", "():\"'=[]_"], ["atlasHtml", "html", '<>/="'], ["atlasCss", "css", "{}:;"], ["formsCode", "js", '(){};"='], ["atlasJsCode", "js", "[]."]]) {
    assert.equal(languageOf(id), language);
    const signs = signsFor(language);
    assert.ok(signs.every((s) => s.name), language);
    assert.equal(new Set(signs.map((s) => s.sign)).size, signs.length);
    for (const sign of needed) assert.ok(signs.some((s) => s.sign === sign), `${language} ${sign}`);
  }
  assert.equal(indentOf("python").length, 4);
  assert.equal(indentOf("css").length, 2);
});

test("a new line keeps the indentation, and adds a step after an open brace", () => {
  const after = (text) => newLineAt(text, text.length);
  assert.equal(after("let a = 1;"), "\n");
  assert.equal(after("  let a = 1;"), "\n  ");
  assert.equal(after("a\n  if (b) {"), "\n    ");
  assert.equal(after("a {  "), "\n  ");
  assert.equal(newLineAt("  ab\n    cd", 2), "\n  ");
  assert.equal(newLineAt("\n  ab", 0), "\n");
});

test("a formula has its own signs, the first ones first", () => {
  const signs = signsFor("sheet").map((s) => s.sign);
  assert.equal(signs[0], "=");
  for (const sign of '()$:,"+-*/<>&') assert.ok(signs.includes(sign), sign);
  assert.ok(signsFor("sheet").every((s) => s.name) && new Set(signs).size === signs.length);
});
