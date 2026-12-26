// ATLAS Module 5: contract version 2, isolated runtime (real QuickJS), corrector.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import * as P from "./forms-protocol.mjs";
import * as S from "./forms-storage.mjs";
import { LIST_ITEMS, LIST_SKILLS } from "./lists-curriculum.mjs";

const runner = await createNodeFormsRunner();
const item = (name) => C.getFormsItem("atlas.forms-list-" + name);
const SEEDS = [0, 1, 7919, 123456789, 0xffffffff];

async function observe(exercise, seed, code) {
  const observations = [];
  for (const scenario of C.buildFormsPlan(exercise, seed)) {
    const answer = await runner.evaluateForm({ code, document: scenario.document ?? exercise.document, actions: scenario.actions, observeIds: scenario.observeIds });
    assert.equal(answer.type, "result", answer.reason);
    assert.notEqual(answer.result.status, "out_of_scope", answer.result.validation.message);
    observations.push(C.observeFormsResult(scenario, answer.result));
  }
  return observations;
}
const grade = async (exercise, seed, code) => C.gradeForms(exercise, seed, await observe(exercise, seed, code));
const failed = (g) => g.checks.filter((c) => !c.passed).map((c) => c.id);

// ---- Referential --------------------------------------------------------

// Frozen once published: any difference needs a new version, not a new value here.
const FINGERPRINTS = {
  "atlas.forms-list-cart@1": "e0d4c97cff6c30fa2e4a0d59e96329c8",
  "atlas.forms-list-catalogue@1": "4d1fb028440c876391e14dd56f52176b",
  "atlas.forms-list-repair@1": "f1ea8fec75bb5752a42e025ac9fdce62",
  "atlas.forms-list-restock@1": "52e35724a557a736ec1e7aa5a4145080",
  "atlas.forms-list-search@1": "12a5235004c6cf950fd183c33c186f38",
  "atlas.forms-list-shop@1": "1ed5ec95e148a12a176b2432a2e25595",
  "atlas.forms-list-sorting@1": "8e1580b77d7eea1d082cfd3d1a7f1196",
};
function fingerprint(exercise) {
  const { solution, solutionNote, hints, concept, example, ...frozen } = exercise;
  const facts = { ...frozen, model: undefined, scenarios: undefined, plans: SEEDS.map((seed) => C.buildFormsPlan(exercise, seed)) };
  return createHash("sha256").update(JSON.stringify(facts, (_, v) => (v === undefined ? null : v))).digest("hex").slice(0, 32);
}
test("published exercises are frozen: v1 fingerprints", () => {
  assert.deepEqual(Object.fromEntries(LIST_ITEMS.map((i) => [`${i.id}@${i.version}`, fingerprint(i)])), FINGERPRINTS);
});

test("every exercise is well formed, and every skill can be proven", () => {
  const covered = new Set();
  assert.equal(new Set(C.FORMS_ALL_ITEMS.map((i) => i.id)).size, C.FORMS_ALL_ITEMS.length);
  for (const i of LIST_ITEMS) {
    assert.ok(P.validateFormsDocument(i.document), i.id);
    assert.deepEqual(Object.keys(i.skillChecks).sort(), [...i.skills].sort());
    for (const [skill, checks] of Object.entries(i.skillChecks)) {
      covered.add(skill);
      assert.ok(checks.length && checks.every((c) => i.checks[c]), `${i.id} ${skill}`);
    }
    for (const seed of SEEDS) {
      const plan = C.buildFormsPlan(i, seed);
      assert.deepEqual(C.buildFormsPlan(i, seed), plan, "same seed, same plan");
      assert.deepEqual([...new Set(plan.map((s) => s.check))].sort(), Object.keys(i.checks).sort());
      assert.ok(plan.some((s) => s.generated));
      assert.ok(plan.length <= S.FORMS_STORAGE_LIMITS.scenarios);
      for (const s of plan) {
        assert.ok(s.see.length <= S.FORMS_STORAGE_LIMITS.seeKeys && s.observeIds.length <= P.FORMS_LIMITS.observeIds && s.actions.length <= P.FORMS_LIMITS.actions, s.id);
        // A longer value would be cut in the observation and fail a right answer.
        assert.ok(s.expected.flat().every((v) => typeof v !== "string" || v.length < P.FORMS_LIMITS.valueChars), s.id);
        assert.ok(s.expected.some((step, n) => !s.untouched[n] || step.some((v, k) => v !== undefined && v !== s.untouched[n][k])), `${s.id} is not already satisfied by the untouched page`);
      }
    }
  }
  assert.deepEqual([...covered].sort(), Object.keys(LIST_SKILLS).sort());
});

// ---- Corrector ----------------------------------------------------------

test("every solution passes, every starter earns nothing", async () => {
  for (const i of LIST_ITEMS) for (const seed of SEEDS) {
    assert.deepEqual(failed(await grade(i, seed, i.solution)), [], `${i.id} seed ${seed}`);
    for (const code of [i.starter, ""]) assert.deepEqual(failed(await grade(i, seed, code)), Object.keys(i.checks), `${i.id} seed ${seed}`);
  }
});

// [exercise, mistake, text in the solution, replacement, checks that must fail]
const MUTANTS = [
  ["catalogue", "forgets append", "  list.append(line);\n", "", ["every-product"]],
  ["catalogue", "skips the first", "for (const product of products)", "for (const product of products.slice(1))", ["every-product"]],
  ["catalogue", "always plural", "products.length === 1", "products.length === -1", ["count-right"]],
  ["catalogue", "no empty case", "products.length === 0", "products.length === -1", ["count-right"]],
  ["search", "never empties the list", "  list.replaceChildren();\n", "", ["search-works", "filters-combine", "nothing-found"]],
  ["search", "minds capital letters", "search.value.trim().toLowerCase()", "search.value.trim()", ["search-works"]],
  ["search", "minds spaces", "search.value.trim()", "search.value", ["search-works"]],
  ["search", "only the beginning of names", "!== -1", "=== 0", ["search-works"]],
  ["search", "forgets the category", "return nameOk && categoryOk", "return nameOk", ["filters-combine"]],
  ["search", "either filter is enough", "nameOk && categoryOk", "nameOk || categoryOk", ["search-works", "filters-combine"]],
  ["search", "not drawn on load", 'category.addEventListener("change", show);\nshow();', 'category.addEventListener("change", show);', ["opens-full"]],
  ["sorting", "sorts the original", "const shown = products.filter(function (product) {\n    return !available.checked || product.stock > 0;\n  });", "const shown = available.checked ? products.filter(function (product) { return product.stock > 0; }) : products;", ["shop-order-kept"]],
  ["sorting", "compares prices as text", "return a.price - b.price;", 'return "" + a.price < "" + b.price ? -1 : 1;', ["orders-right", "cheapest-right"]],
  ["sorting", "first line is the cheapest", "shown.slice().sort(byPrice)[0]", "shown[0]", ["cheapest-right"]],
  ["sorting", "cheapest ignores the stock", "shown.slice().sort(byPrice)[0]", "products.slice().sort(byPrice)[0]", ["cheapest-right"]],
  ["sorting", "keeps sold-out products", "product.stock > 0", "product.stock >= 0", ["stock-only"]],
  ["cart", "total not updated", "    action();\n    show();", "    action();", ["add-works", "remove-works", "empty-cart"]],
  ["cart", "keeps lines at zero", "other.quantity > 0", "other.quantity >= 0", ["remove-works", "empty-cart"]],
  ["cart", "removes the whole line", "item.quantity = item.quantity - 1", "item.quantity = 0", ["remove-works"]],
  ["cart", "unit price only", "item.price * item.quantity", "item.price", ["cart-shown"]],
  ["cart", "buttons without a name", '"Add " + item.name', '"Add"', ["add-works"]],
  ["restock", "one remark left: the total", "sum + Number(product.price)", "sum + product.price", ["total-right"]],
  ["restock", "the total of what is shown", "for (const product of products) {\n    sum", "for (const product of shown().slice(1)) {\n    sum", ["total-right"]],
  ["restock", "one remark left: texts in order", "Number(a.price) - Number(b.price)", "a.price < b.price ? -1 : 1", ["cheap-first"]],
  ["restock", "the largest first", "Number(a.price) - Number(b.price)", "Number(b.price) - Number(a.price)", ["cheap-first"]],
  ["restock", "one remark left: the first order", "    found.sort(", "    products.sort(", ["cheap-first", "order-back"]],
  ["restock", "one remark left: another product", "products.indexOf(product)", "shown().indexOf(product)", ["right-removed"]],
  ["restock", "removes too many", "products.indexOf(product), 1)", "products.indexOf(product), 2)", ["right-removed"]],
  ["repair", "one bug left: too far", "i < products.length", "i <= products.length", ["opens-right"]],
  ["repair", "one bug left: shared variable", "let i = 0; i < products.length; i = i + 1) {\n    const product", "let i = 0; i < products.length; i = i + 1) {\n    var product", ["right-product"]],
  ["repair", "one bug left: repeated list", "  list.replaceChildren();\n", "", ["no-repeat"]],
  ["repair", "one bug left: sold out", '": sold out"', '": 0 left"', ["sold-out"]],
  ["shop", "no stock limit", ">= product.stock", ">= 99", ["stock-limit"]],
  ["shop", "stock limit off by one", ">= product.stock", "> product.stock", ["stock-limit"]],
  ["shop", "one line per click", "  if (item) {", "  if (false) {", ["cart-lines"]],
  ["shop", "search empties the cart", 'search.addEventListener("input", show);', 'search.addEventListener("input", function () { cart = []; show(); });', ["separate"]],
  ["shop", "empty button always open", "empty.disabled = cart.length === 0;", "empty.disabled = false;", ["remove"]],
];
test("plausible wrong programs fail the check that targets their mistake", async () => {
  for (const [name, label, from, to, expected] of MUTANTS) {
    const exercise = item(name);
    assert.ok(exercise.solution.includes(from), `${name}: ${label} no longer matches the solution`);
    for (const seed of SEEDS) {
      const g = await grade(exercise, seed, exercise.solution.replace(from, to));
      for (const check of expected) assert.ok(failed(g).includes(check), `${name}: ${label} should fail ${check} (seed ${seed}), failed ${failed(g)}`);
    }
  }
});

test("other correct ways of writing the code pass", async () => {
  const read = 'const products = JSON.parse(document.getElementById("shop-data").textContent);\n';
  const alternatives = [
    // Nested elements, appendChild, forEach, text cleared with textContent.
    ["catalogue", `${read}const ul = document.getElementById("products");
products.forEach(function (p) {
  const li = document.createElement("li");
  const name = document.createElement("strong");
  name.append(p.name);
  li.append(name, ": €", p.price);
  ul.appendChild(li);
});
const n = products.length;
document.getElementById("count").textContent = n ? n + (n > 1 ? " products" : " product") : "No products yet.";`],
    // Lines are kept and changed in place, without a full redraw.
    ["cart", `const items = JSON.parse(document.querySelector("#shop-data").textContent);
const list = document.querySelector("#cart");
let left = items.length;
let sum = 0;
function total() {
  document.querySelector("#total").textContent = left ? "Total: €" + sum : "Your cart is empty.";
}
items.forEach(function (item) {
  const li = document.createElement("li");
  const label = document.createElement("span");
  function draw() { label.textContent = item.name + " x" + item.quantity + ": €" + item.price * item.quantity; }
  function make(verb, step) {
    const b = document.createElement("button");
    b.textContent = verb + " " + item.name;
    b.addEventListener("click", function () {
      item.quantity += step;
      sum += step * item.price;
      if (item.quantity === 0) { li.remove(); left -= 1; }
      draw();
      total();
    });
    li.append(b);
  }
  li.append(label);
  make("Remove", -1);
  make("Add", 1);
  sum += item.price * item.quantity;
  draw();
  list.append(li);
});
total();`],
  ];
  for (const [name, code] of alternatives) for (const seed of SEEDS) assert.deepEqual(failed(await grade(item(name), seed, code)), [], name);
});

test("a failure is explained with the lines of the list", async () => {
  const g = await grade(item("cart"), 1, item("cart").solution.replace('" x"', '" × "'));
  const [first] = g.results;
  assert.match(first.expected, /#cart shows “Oak lamp x1: €24”/);
  assert.match(first.actual, /“Oak lamp × 1: €24”/);
  const click = (await grade(item("cart"), 1, item("cart").solution.replace("item.quantity + 1", "item.quantity + 2"))).results.find((r) => !r.passed);
  assert.match(click.where, /clicking “Add Pine shelf” in line 2 of #cart/);
});

// ---- Isolated runtime ---------------------------------------------------

const page = item("catalogue").document;
const once = async (code, document = page, observeIds = ["products"]) => (await runner.evaluateForm({ code, document, actions: [], observeIds })).result;
const LIST = 'const list = document.querySelector("#products");\n';

test("version 1 pages gain nothing: no createElement, no append, no list texts", async () => {
  const old = C.getFormsItem("atlas.forms-reading").document;
  for (const code of ['document.createElement("p");', 'document.querySelector("#signup").appendChild;', 'document.querySelector("#signup").remove();', 'document.querySelector("#signup").append("x");', 'document.querySelector("#signup").replaceChildren();']) {
    assert.equal((await once(code, old, ["name"])).status, "error", code);
  }
  assert.equal(Object.hasOwn((await once("", old, ["name"])).steps[0].readings[0], "items"), false);
  assert.equal(runner.send({ type: "evaluate-form", code: "", document: old, actions: [{ type: "press", target: "name", value: { item: 1, button: "x" } }], observeIds: [] }).type, "rejected");
});

test("created content is text, in allowed elements only", async () => {
  const r = await once(LIST + 'const li = document.createElement("LI");\nli.append("<img src=x onerror=alert(1)>");\nlist.append(li);');
  assert.deepEqual(r.steps[0].readings[0].items, ["<img src=x onerror=alert(1)>"]);
  for (const tag of ["script", "iframe", "img", "a", "form", "input", "style", "svg", "constructor", ""]) {
    assert.equal((await once(`document.createElement("${tag}");`)).error?.name, "UnsupportedApiError", tag);
  }
  for (const code of ['list.append(document.createElement("p"));', 'list.append("text");', "list.append({});", "list.append(undefined);", 'const li = document.createElement("li");\nli.append(li);', 'const li = document.createElement("li");\nconst p = document.createElement("p");\nli.append(p);\np.append(li);', 'document.querySelector("#shop-data").textContent = "[]";', 'document.querySelector("#shop-data").append("x");', 'list.innerHTML = "<li>x</li>";', 'document.createElement("li").className = "x";']) {
    assert.equal((await once(LIST + code)).status, "error", code);
  }
});

test("a moved, emptied or removed element behaves as in a browser", async () => {
  const items = async (code) => (await once(LIST + 'function add(t) { const li = document.createElement("li"); li.textContent = t; list.append(li); return li; }\nconst a = add("a");\nconst b = add("b");\n' + code)).steps[0].readings[0].items;
  assert.deepEqual(await items("list.append(a);"), ["b", "a"], "append moves");
  assert.deepEqual(await items("a.remove();\na.remove();"), ["b"]);
  assert.deepEqual(await items("list.replaceChildren();\nlist.append(a);"), ["a"], "an emptied line can come back");
  assert.deepEqual(await items("list.replaceChildren(b, a);"), ["b", "a"]);
  assert.deepEqual(await items('list.textContent = "";'), []);
});

test("size limits hold: elements, listeners, depth and total text", async () => {
  const cases = [
    'for (let i = 0; i < 100000; i++) { document.createElement("li"); }',
    'for (let i = 0; i < 150; i++) { list.append(document.createElement("li")); }',
    'const b = document.createElement("button");\nfor (let i = 0; i < 5000; i++) { b.addEventListener("click", function () {}); }',
    'let inner = document.createElement("li");\nlist.append(inner);\nfor (let i = 0; i < 40; i++) { const d = document.createElement("div"); inner.append(d); inner = d; }',
    'for (let i = 0; i < 20; i++) { const li = document.createElement("li"); li.textContent = "x".repeat(1900); list.append(li); }',
  ];
  for (const code of cases) {
    const r = await once(LIST + code);
    assert.equal(r.status, "dom_limit", `${code} ${JSON.stringify(r.error)}`);
    assert.equal(r.document, null);
  }
  assert.equal((await once("while (true) {}")).status, "timeout");
});

test("a live page: created buttons are named by the Runner and stop working once removed", () => {
  const exercise = item("cart");
  const first = runner.runForm({ code: exercise.solution, document: exercise.document }).result;
  assert.equal(first.status, "ok");
  assert.doesNotMatch(JSON.stringify(first.document), /script|quantity/, "the data block is not sent back");
  const refOf = (result, text) => JSON.stringify(result.document).match(new RegExp(`"data-ref":"(_c\\d+)"\\},"children":\\[\\{"type":"text","text":"${text}"`))[1];
  const act = (target) => runner.formEvent({ runId: first.id, action: { type: "click", target, value: null } }).result;
  const old = refOf(first, "Add Pine shelf");
  const second = act(old);
  assert.match(JSON.stringify(second.document), /Pine shelf x3: €105/);
  assert.deepEqual(act(old).document, second.document, "the button of the earlier drawing is gone");
  assert.match(JSON.stringify(act(refOf(second, "Remove Oak lamp")).document), /Total: €117/);
});

// Redraws everything at each key, or keeps its lines and puts them back.
const KEPT = `const list = document.querySelector("#products");
const lines = [];
JSON.parse(document.querySelector("#shop-data").textContent).forEach(function (p) {
  const li = document.createElement("li");
  const b = document.createElement("button");
  li.append(p.name, b);
  lines.push(li);
  list.append(li);
});
const search = document.querySelector("#search");
search.addEventListener("input", function () {
  list.replaceChildren();
  if (search.value === "") { lines.forEach(function (li) { list.append(li); }); }
});`;
for (const [name, code, every] of [["redrawn", null, 2], ["kept", KEPT, 40]]) test(`a live page survives 1,500 keys: lines ${name}`, () => {
  const exercise = item("shop");
  let last = runner.runForm({ code: code ?? exercise.solution, document: exercise.document }).result;
  const { id } = last;
  let clicks = 0;
  while (last.status === "ok" && clicks < 1500) {
    last = runner.formEvent({ runId: id, action: { type: "input", target: "search", value: clicks % every ? "oak" : "" } }).result;
    clicks++;
  }
  assert.equal(last.status, "ok", `${clicks} ${JSON.stringify(last.error)}`);
  assert.match(JSON.stringify(runner.formEvent({ runId: id, action: { type: "input", target: "search", value: "" } }).result.document), /Oak box/);
});

// ---- Contract -----------------------------------------------------------

test("requests and results outside version 2 are refused", async () => {
  const base = { v: 1, type: "evaluate-form", id: "a", code: "", document: page, actions: [], observeIds: ["products"] };
  assert.ok(P.validateFormsRequest(base).ok);
  const el = (tag, attrs = {}, children = []) => ({ type: "element", tag, attrs, children });
  const text = (t) => ({ type: "text", text: t });
  const data = (attrs, body = "[]") => el("script", attrs, [text(body)]);
  const json = { type: "application/json", id: "d" };
  const doc = (...nodes) => ({ ...base, document: { contract: P.FORMS_LIST_CONTRACT, nodes }, observeIds: [] });
  assert.ok(P.validateFormsRequest(doc(data(json))).ok);
  const act = (action) => ({ ...base, actions: [action] });
  const bad = {
    code: doc(data({ type: "text/javascript", id: "d" })), untyped: doc(data({ id: "d" })), source: doc(data({ ...json, src: "https://example.com/x.js" })),
    notJson: doc(data(json, "alert(1)")), two: doc(data(json), data({ ...json, id: "e" })), sameId: doc(el("p", { id: "d" }), data(json)), element: doc(el("script", json, [el("p")])),
    big: doc(data(json, JSON.stringify("x".repeat(P.FORMS_LIST_LIMITS.dataChars)))), ref: doc(el("button", { type: "button", "data-ref": "_n1" })), contract: { ...base, document: { ...page, contract: "atlas-js-forms@3" } },
    oldContract: { ...base, document: { ...page, contract: P.FORMS_CONTRACT } }, zero: act({ type: "press", target: "products", value: { item: 0, button: "x" } }), unnamed: act({ type: "press", target: "products", value: { item: 1, button: "" } }),
    extra: act({ type: "press", target: "products", value: { item: 1, button: "x", passed: true } }), refForm: act({ type: "click", target: "_n0", value: null }),
  };
  for (const [name, request] of Object.entries(bad)) assert.equal(P.validateFormsRequest(request).ok, false, name);

  const raw = { ...(await once(LIST + 'const b = document.createElement("button");\nb.textContent = "x";\nconst li = document.createElement("li");\nli.append(b);\nlist.append(li);')), id: "a" };
  const ok = (change) => { const r = structuredClone(raw); change(r); return P.validateFormsResult(r, base).ok; };
  assert.ok(ok(() => {}));
  const badResults = {
    noItems: (r) => { delete r.steps[0].readings[0].items; }, items: (r) => { r.steps[0].readings[0].items = [1]; }, manyItems: (r) => { r.steps[0].readings[0].items = Array(61).fill("x"); },
    downgrade: (r) => { r.document.contract = P.FORMS_CONTRACT; }, script: (r) => { r.document.nodes.push(data(json)); }, badRef: (r) => { r.document = JSON.parse(JSON.stringify(r.document).replace(/_c\d+/, "x y")); },
  };
  for (const [name, change] of Object.entries(badResults)) assert.equal(ok(change), false, name);
});

// ---- Storage ------------------------------------------------------------

test("Module 5 records live beside Module 4 and are judged by their own policy", async () => {
  const data = S.createFormsData();
  const exercise = item("catalogue");
  const at = "2026-12-25T10:00:00.000Z";
  S.saveFormsAttempt(data, { activityId: exercise.id, code: "x", seed: 7, observations: await observe(exercise, 7, exercise.solution), at });
  assert.ok(S.validateFormsData(data));
  const lists = S.formsEvidence(data, C.LIST_COURSE);
  assert.equal(lists.policy, "atlas-lists-durable@1");
  assert.equal(lists.skills["web.lists-render.apply"].status, "independent");
  assert.deepEqual(lists.passedItemIds, [exercise.id]);
  assert.equal(S.formsEvidence(data).verdicts.length, 0, "Module 4 does not count it");
  // The largest record fits the limits the QA9 page already checks.
  for (const i of LIST_ITEMS) for (const seed of SEEDS) S.saveFormsAttempt(data, { activityId: i.id, code: i.solution, seed, observations: await observe(i, seed, i.solution), at });
  assert.ok(S.validateFormsData(data));
});
