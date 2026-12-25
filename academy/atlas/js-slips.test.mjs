// One small slip in right code: the advice must name that slip, not another.
import assert from "node:assert/strict";
import test from "node:test";
import { validateSynchronousSource } from "../../prototypes/atlas-js-isolation-poc/shared/js-subset.mjs";
import { jsHelp } from "./js-help.mjs";

const said = (lines) => {
  const code = lines.join("\n"), found = validateSynchronousSource(code, { syntax: 2 });
  assert.equal(found.ok, false, code);
  return jsHelp(code, found) ?? "";
};
const CASES = [
  [["const a = 1;", "if (a > 0 and a < 3) {", "}"], /This is Python\. JavaScript writes && for and/],
  [["const a = 1;", "const ok = a > 0 or a < 3;"], /writes \|\| for or/],
  [["const list = [];", "list.push(1;)"], /The ; goes after the \)/],
  [["const product = { name: \"Lamp\" };", "console.log(productname);"], /A dot is missing: product\.name/],
  [["function show(product) {", "return productprice;", "}"], /If price belongs to product, write product\.price with a dot/],
  [["const list = [1];", "console.log(list.indexOf(1)toFixed(2));"], /A dot is missing before toFixed/],
  [["const costs = 1;", "cost = 2;"], /Did you mean costs\?.*If cost is a new name, write const or let/],
  [["const list = [1];", "list.forEach(function (n) {", "if (n > 0) {", "console.log(n);", "});"], /This line closes something.*one \{ or \} is probably missing/],
  [["const f = 1;", "document.addEventListener(\"click\", function ( {", "});"], /A \) is missing before the \{/],
  [["function add(a, b)", "return a + b;", "}"], /The \{ that opens the function is missing, at the end of the line above/],
  [["const list = [1];", "for (item of list) {", "}"], /for \(const item of items\)/],
  [["const a = 1;", "if (a > 0) {", "console.log(1);", "else {", "}"], /else follows the \} of its if/],
  [["const a = 1, b = 2;", "const ok = a > 0 && b = 2;"], /write === \(three signs\)/],
  [["const price = 2;", "console.log(\"Total: \" + : €\" + price);"], /missing quote/],
];
for (const [lines, expected] of CASES) test(lines.join(" ⏎ "), () => assert.match(said(lines), expected));

test("ordinary names are not taken for Python or for a missing dot", () => {
  assert.doesNotMatch(said(["const total = 1;", "console.log(totla);"]), /dot|Python/);
  assert.doesNotMatch(said(["console.log(\"this and that\" \"x\");"]), /Python/);
});
