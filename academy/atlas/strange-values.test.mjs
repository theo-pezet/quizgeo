// “NaN” or “undefined” on the page means nothing to a beginner.
import assert from "node:assert/strict";
import test from "node:test";
import { jsHelp, shopHelp, strangeValue } from "./js-help.mjs";

test("a strange word is explained when the page should not show it", () => {
  assert.match(strangeValue("Total: €24", "Total: €NaN"), /not a number/);
  assert.match(strangeValue("Oak lamp x2", "Oak lamp xundefined"), /no value here/);
  assert.match(strangeValue("Oak lamp", "[object Object]"), /whole object/);
  assert.match(strangeValue("Go to /home", "Go to null"), /empty/);
  assert.match(strangeValue("86.4", "undefined"), /gave nothing back/);
  for (const [expected, actual] of [["86.4", "86"], ["Nothing is undefined", "undefined is nothing"], ["null", "null"], ["a", ""]]) assert.equal(strangeValue(expected, actual), "");
});

test("an error on a line of the shop says where to look", () => {
  assert.match(shopHelp("cannot read property 'length' of undefined"), /return missing/);
  for (const message of ["not a function", "not an object", "value is not iterable", "cannot read property 'name' of null"]) assert.match(shopHelp(message), /Compare your return/);
  assert.equal(shopHelp("There is no version -50"), "");
  assert.match(jsHelp("const a = !1;\na.price = 3;", { message: "not an object", line: 2 }), /cannot hold a value/);
});
