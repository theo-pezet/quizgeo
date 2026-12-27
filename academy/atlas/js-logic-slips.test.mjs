import test from "node:test";
import assert from "node:assert/strict";
import { JS_LOGIC_SLIPS, jsLogicSlip, masked } from "./js-logic-slips.mjs";
import { ATLAS_JS_MODULE2_WORK_ITEMS } from "./js-curriculum.mjs";
import { ATLAS_JS_DOM_WORK_ITEMS } from "./js-dom-curriculum.mjs";
import { FORMS_ALL_ITEMS } from "./forms-curriculum.mjs";

// kind, line, wrong code, right code
const EXAMPLES = [
  ["misspelled-value", 1, "const n = items.lenght;", "const n = items.length;"],
  ["misspelled-value", 1, "show(field.vlaue);", "const p = { vlaue: 1 };\nshow(p.vlaue);"],
  ["return-in-loop", 5, "function add(list) {\n  let total = 0;\n  for (const n of list) {\n    total += n;\n    return total;\n  }\n}", "function add(list) {\n  let total = 0;\n  for (const n of list) {\n    total += n;\n  }\n  return total;\n}"],
  ["both-return", 6, "function all(list) {\n  for (const n of list) {\n    if (n < 0) {\n      return false;\n    } else {\n      return true;\n    }\n  }\n}", "function all(list) {\n  for (const n of list) {\n    if (n < 0) {\n      return false;\n    }\n  }\n  return true;\n}"],
  ["replaced-not-added", 3, "let total = 0;\nfor (const n of list) {\n  total = n;\n}\nshow(total);", "let best = 0;\nfor (const n of list) {\n  if (n > best) { best = n; }\n}\nshow(best);"],
  ["missing-last", 1, "for (let i = 0; i < list.length - 1; i++) { show(list[i]); }", "for (let i = 0; i < list.length - 1; i++) { show(list[i + 1] - list[i]); }"],
  ["missing-last", 1, "for (let i = 0; i <= list.length; i++) { show(list[i]); }", "for (let i = 0; i < list.length; i++) { show(list[i]); }"],
  ["gives-nothing", 1, "const p = list.map(function (n) { n * 2; });", "const p = list.map(function (n) { return n * 2; });"],
  ["gives-nothing", 1, "const p = list.filter((n) => { n > 2; });", "const p = list.filter((n) => n > 2);"],
  ["return-in-foreach", 2, "list.forEach(function (n) {\n  if (n > 2) { return n; }\n});", "list.forEach(function (n) {\n  if (n > 2) { return; }\n  show(n);\n});"],
  ["return-in-foreach", 1, "const p = list.forEach(show);", "const p = list.map(show);"],
  ["one-equals", 1, "if (member = true) { show(1); }", "if (member === true) { show(1); }"],
  ["compare-alone", 2, "let ok = false;\nok === true;", "let ok = false;\nok = true;"],
  ["equals-plus", 2, "let n = 1;\nn =+ 2;", "let n = 1;\nn += 2;"],
  ["always-true", 1, 'if (size === "S" || "M") { show(1); }', 'if (size === "S" || size === "M") { show(1); }'],
  ["result-lost", 2, 'let name = " Lamp ";\nname.trim();', 'let name = " Lamp ";\nname = name.trim();'],
  ["push-result", 1, "const more = list.push(3);", "list.push(3);\nconst more = list;"],
  ["not-called", 2, "function send(event) {\n  event.preventDefault;\n}", "function send(event) {\n  event.preventDefault();\n}"],
  ["called-at-once", 1, 'button.addEventListener("click", show());', 'button.addEventListener("click", show);'],
  ["text-plus-number", 1, "const next = field.value + 1;", 'const next = Number(field.value) + 1;\nconst hello = "Hi " + field.value + "!";'],
  ["empty-block", 1, "if (total > 50); {\n  show(1);\n}", "if (total > 50) {\n  show(1);\n}"],
  ["return-then-line", 2, "function add(a, b) {\n  return\n    a + b;\n}", "function add(a, b) {\n  return a + b;\n}"],
  ["never-runs", 3, "function add(a, b) {\n  return a + b;\n  show(a);\n}", "function add(a, b) {\n  show(a);\n  return a + b;\n}"],
  ["name-in-quotes", 3, 'function add(a, b) {\n  const total = a + b;\n  return "total";\n}', "function add(a, b) {\n  const total = a + b;\n  return total;\n}"],
  ["other-length", 2, "const big = prices.filter(isBig);\nshow(big.size);", "const shirts = [{ size: 38 }];\nshow(shirts.length);"],
  ["other-length", 2, "const list = [1, 2];\nshow(list.len);", "const list = [1, 2];\nshow(list.length);"],
  ["negative-position", 1, "show(items[-1]);", "show(items[items.length - 1]);\nshow([-1, 2]);"],
  ["max-of-array", 2, "const prices = [1, 2];\nshow(Math.max(prices));", "const prices = [1, 2];\nshow(Math.max(...prices));"],
  ["slash-comment", 1, "const half = total // 2;", "const half = Math.floor(total / 2); // 2\nconst link = \"https://shop.example/2\";"],
  ["double-comparison", 1, "if (10 < price < 30) { show(1); }", "for (let i = 0; i < n; i++) { if (10 < price && price < 30) { show(1); } }"],
  ["equals-empty-array", 1, "if (found === []) { show(0); }", "if (found.length === 0) { show(0); }"],
  ["equals-nan", 1, "if (n === NaN) { show(0); }", "if (isNaN(n)) { show(0); }"],
];
const items = [...ATLAS_JS_MODULE2_WORK_ITEMS, ...ATLAS_JS_DOM_WORK_ITEMS, ...FORMS_ALL_ITEMS].map((i) => ({ id: i.id, starter: i.starterCode ?? i.starter, solution: i.solutionCode ?? i.solution }));

test("no solution of the course is suspected", () => {
  const read = items.filter((i) => typeof i.solution === "string");
  assert.ok(read.length > 90, String(read.length));
  for (const i of read) assert.equal(jsLogicSlip(i.solution), null, `${i.id}: ${JSON.stringify(jsLogicSlip(i.solution))}`);
});

test("each slip is seen, on its line, and its corrected form is not", () => {
  assert.deepEqual([...new Set(EXAMPLES.map(([kind]) => kind))].sort(), [...JS_LOGIC_SLIPS].sort());
  for (const [kind, line, wrong, right] of EXAMPLES) {
    const found = jsLogicSlip(wrong);
    assert.deepEqual([found?.kind, found?.line], [kind, line], wrong);
    assert.match(found.text, /[.!…]$/);
    assert.equal(jsLogicSlip(right), null, right);
  }
});

test("the bug that an exercise asks to find is not told", () => {
  let hidden = 0;
  for (const { id, starter } of items.filter((i) => typeof i.starter === "string")) {
    assert.equal(jsLogicSlip(starter, starter), null, id);
    if (jsLogicSlip(starter)) hidden++;
  }
  assert.ok(hidden >= 3, String(hidden));
  // A place left empty for the learner is not a bug: the slip is told once they have written there.
  const starter = "const p = list.map(function (n) {\n  // Give back the double.\n});", wrong = "const p = list.map(function (n) {\n  n * 2;\n});";
  assert.equal(jsLogicSlip(starter), null);
  assert.equal(jsLogicSlip(wrong, starter)?.kind, "gives-nothing");
});

test("texts and comments are not read as code, and broken code never stops the reader", () => {
  assert.equal(jsLogicSlip('show("if (a = 1) x.lenght");\n// items.lenght =+ 2\n/* return\n 3 */'), null);
  assert.equal(masked('a = "x{"; // {\nb').length, 'a = "x{"; // {\nb'.length);
  const broken = ["", "for (", "for (;;) {", "list.map(function (n) {", "return", '"', "/*", "}}}", "if ("];
  for (const code of [...broken, ...items.filter((i) => typeof i.solution === "string").flatMap((i) => [i.solution.slice(0, i.solution.length >> 1), i.solution.slice(i.solution.length >> 1)])]) jsLogicSlip(code);
});
