// Habits from Python, SQL or a spreadsheet, with the real messages of the
// Runner. What the advice proposes is run too: it must work here.
import assert from "node:assert/strict";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import { FORMS_ALL_ITEMS } from "./forms-curriculum.mjs";
import { jsHelp } from "./js-help.mjs";

const { document } = FORMS_ALL_ITEMS.find((item) => item.document && item.scenarios);
const HEAD = 'const items = [1, 2, 3];\nconst name = "Ada";\nconst row = { price: 1 };\nconst n = 3;\nlet x = 0;\n';
const WRONG = [
  ["x = items.size()", "items.length"],
  ["x = items.count(2)", "items.length"],
  ["x = items.max()", "Math.max(...items)"],
  ["x = max(1, 2)", "Math.max(a, b)"],
  ["x = SUM(items)", "for (const item of items)"],
  ["x = IF(n > 2, 1, 0)", "if (total > 50)"],
  ["x = name.upper()", ".toUpperCase()"],
  ['x = ", ".join(items)', 'items.join(", ")'],
  ["x = row.keys()", "Object.keys(row)"],
  ['x = row.get("price")', "row.price"],
  ["items.remove(2)", "items.splice(position, 1)"],
  ["x = name.reverse()", 'split("").reverse().join("")'],
  ["x = items.sort().reverse().join().upper()", ".toUpperCase()"],
  ["x = JSON.dumps(row)", "JSON.stringify"],
  ["x = json.loads(name)", "JSON.parse"],
  ["from math import sqrt", "nothing to import"],
  ['raise Error("x")', "throw Error("],
  ["x = not n", "! for not"],
  ["x = 1 if n else 2", '? "free" : "paid"'],
  ["for i in items:", "for (const item of items)"],
  ["if (n is None) { x = 1; }", "value === null"],
  ["x = items[1:2]", "items.slice(1, 3)"],
  ['x = "a" in name', 'name.includes("word")'],
  ["x = n <> 3", "!=="],
  ['x = n ? "a"', "two answers"],
  ["x = n * 20%", "0.2"],
  ["x = n * 20%;", "0.2"],
  ["console.log n", "console.log(total)"],
];
const RIGHT = [
  "x = Math.max(...items)", "x = Math.min(...items)", "x = items.slice().sort()", "x = items.slice().reverse()", "x = typeof n", 'x = name.split("").reverse().join("")',
  "x = Object.entries(row)", "x = Object.values(row)", "items.splice(1, 1)", "items.splice(1, 0, 9)", "items.unshift(4)", "x = items.concat([4])", "items.length = 0",
  "x = items[items.length - 1]", "x = name[0].toUpperCase() + name.slice(1)", "x = Math.pow(2, 3)", "x = Boolean(n)", "x = name.trimStart().trimEnd()", 'x = name.replaceAll("a", "b")',
  "x = isNaN(Number(name))", "for (let i = 0; i < items.length; i++) { x = x + items[i]; }", 'x = n > 2 ? "free" : "paid"', "x = JSON.parse(JSON.stringify(row))",
];

const runner = await createNodeFormsRunner();
const problem = async (line, head = HEAD) => {
  const { result } = await runner.runForm({ code: `${head}${line}\n`, document });
  return result.validation && !result.validation.ok ? result.validation : result.error;
};

for (const [line, expected] of WRONG)
  test(line, async () => {
    const found = await problem(line);
    assert.ok(found, "the Runner refuses this line");
    const help = jsHelp(`${HEAD}${line}\n`, found);
    assert.ok(help.includes(expected), `${found.message}\n→ ${help}`);
  });

test("what the advice proposes works in the Runner", async () => {
  for (const line of RIGHT) assert.equal(await problem(line), null, line);
});

test("a method of the learner's own object is not a borrowed one", async () => {
  const head = "const cart = { total: 0, count: 3 };\n", line = "cart.count()";
  assert.doesNotMatch(jsHelp(`${head}${line}\n`, await problem(line, head)), /items\.length/);
});

test("a misspelled JavaScript name still gets its own spelling", async () => {
  for (const [line, word] of [["x = name.toUppercase()", "toUpperCase"], ["x = items.indexof(2)", "indexOf"]]) assert.match(jsHelp(`${HEAD}${line}\n`, await problem(line)), new RegExp(`Did you mean ${word}`));
});
