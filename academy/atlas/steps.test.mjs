// ATLAS Module 2B: lists and objects, step by step.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import * as P from "./forms-protocol.mjs";
import * as S from "./forms-storage.mjs";
import { STEPS_ITEMS, STEPS_SKILLS } from "./steps-curriculum.mjs";

const runner = await createNodeFormsRunner();
const item = (name) => C.getFormsItem("atlas.forms-steps-" + name);
const SEEDS = [0, 1, 7919, 123456789, 0xffffffff];

async function grade(exercise, seed, code) {
  const observations = [];
  for (const scenario of C.buildFormsPlan(exercise, seed)) {
    const answer = await runner.evaluateForm({ code: C.withHarness(code, scenario.append), document: scenario.document ?? exercise.document, actions: scenario.actions, observeIds: scenario.observeIds });
    assert.equal(answer.type, "result", answer.reason);
    assert.notEqual(answer.result.status, "out_of_scope", answer.result.validation?.message);
    observations.push(C.observeFormsResult(scenario, answer.result));
  }
  return C.gradeForms(exercise, seed, observations);
}
const failed = (g) => g.checks.filter((c) => !c.passed).map((c) => c.id);

// Frozen once published: any difference needs a new version, not a new value here.
const FINGERPRINTS = {
  "atlas.forms-steps-build@1": "82ef49db3129d9175224fb57f6ad8d3e",
  "atlas.forms-steps-days@1": "c013cdc52503eaf623436d0049ab84cf",
  // Was eaa05ece8ebdc8a475f86d55f9244141: only its rank changed, 7 to 9 (D-167).
  "atlas.forms-steps-evening@1": "5698922b0ba1251892f62afa6e00a258",
  "atlas.forms-steps-find@1": "1cd68d37b33891b9e42ed2fff7fad42b",
  "atlas.forms-steps-functions@1": "82ad29707a89c4e8a66fccb54b8f67ce",
  "atlas.forms-steps-loop@1": "dcb06089546394201502445c02e32c93",
  "atlas.forms-steps-object@1": "40b936cabe9876071ed3553497801cec",
  "atlas.forms-steps-parcels@1": "4309e4637cd13c7b8d29a64412aa7e2a",
  "atlas.forms-steps-place@1": "cdc6a276afb6a2383a637056f475932e",
};
function fingerprint(exercise) {
  const { solution, solutionNote, hints, concept, example, ...frozen } = exercise;
  const facts = { ...frozen, model: undefined, scenarios: undefined, harness: undefined, plans: SEEDS.map((seed) => C.buildFormsPlan(exercise, seed)) };
  return createHash("sha256").update(JSON.stringify(facts, (_, v) => (v === undefined ? null : v))).digest("hex").slice(0, 32);
}
test("published exercises are frozen: v1 fingerprints", () => {
  assert.deepEqual(Object.fromEntries(STEPS_ITEMS.map((i) => [`${i.id}@${i.version}`, fingerprint(i)])), FINGERPRINTS);
});

test("every exercise is well formed, and every skill can be proven", () => {
  const covered = new Set();
  assert.equal(new Set(C.FORMS_ALL_ITEMS.map((i) => i.id)).size, C.FORMS_ALL_ITEMS.length);
  for (const i of STEPS_ITEMS) {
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
        assert.ok(s.see.length <= S.FORMS_STORAGE_LIMITS.seeKeys && s.observeIds.length <= P.FORMS_LIMITS.observeIds, s.id);
        assert.ok(s.expected.flat().every((v) => typeof v !== "string" || v.length < P.FORMS_LIMITS.valueChars), s.id);
        assert.ok(s.expected.some((step, n) => !s.untouched[n] || step.some((v, k) => v !== undefined && v !== s.untouched[n][k])), `${s.id} is not already satisfied by the untouched page`);
      }
    }
  }
  assert.deepEqual([...covered].sort(), Object.keys(STEPS_SKILLS).sort());
});

test("every solution passes, every starter earns nothing", async () => {
  for (const i of STEPS_ITEMS) for (const seed of SEEDS) {
    assert.deepEqual(failed(await grade(i, seed, i.solution)), [], `${i.id} seed ${seed}`);
    assert.deepEqual(failed(await grade(i, seed, i.starter)), Object.keys(i.checks), `${i.id} seed ${seed}`);
  }
});

// [exercise, mistake, text in the solution, replacement, checks that must fail]
const MUTANTS = [
  ["place", "starts at one", "return names[0];", "return names[1];", ["first-name"]],
  ["place", "one place too far", "names.length - 1", "names.length", ["last-name"]],
  ["place", "always the third", "names.length - 1", "2", ["last-name"]],
  ["place", "forgets the empty queue", /names\.length === 0/g, "false", ["nobody"]],
  ["object", "forgets the euro", '": €"', '": "', ["label"]],
  ["object", "another name for the price", "product.price", "product.prise", ["label"]],
  ["object", "goes below zero", "product.stock > 0", "true", ["never-below"]],
  ["object", "stops at one", "product.stock > 0", "product.stock > 1", ["never-below"]],
  ["object", "changes a copy of the number", "product.stock = product.stock - 1;", "let stock = product.stock; stock = stock - 1;", ["one-less", "never-below"]],
  ["loop", "less than two", "<= 2", "< 2", ["two-is-low"]],
  ["loop", "three is low too", "<= 2", "<= 3", ["two-is-low"]],
  ["loop", "return inside the loop", "      count = count + 1;\n    }", "      count = count + 1;\n    }\n    return count;", ["low-counted"]],
  ["loop", "adds the stock", "count = count + 1;", "count = count + product.stock;", ["two-is-low"]],
  ["loop", "keeps the last price", "product.price > highest", "true", ["highest"]],
  ["loop", "starts from the first product", "let highest = 0;", "let highest = products[0].price;", ["no-products"]],
  ["find", "gives up at the first one", "      return product;\n    }", "      return product;\n    } else {\n      return null;\n    }", ["others-found"]],
  ["find", "gives the price only", "return product;", "return product.price;", ["first-found", "others-found"]],
  ["find", "always the first", "return product;", "return products[0];", ["others-found"]],
  ["find", "part of a name", "product.name === name", "product.name.includes(name)", ["missing"]],
  ["find", "one equals sign", "product.name === name", "(product.name = name)", ["missing"]],
  ["find", "gives the first when nothing is found", "return null;", "return products[0];", ["missing"]],
  ["build", "strictly below the budget", "<= budget", "< budget", ["exact-budget"]],
  ["build", "forgets the stock", " && product.stock > 0", "", ["out-of-stock"]],
  ["build", "either condition", "&&", "||", ["right-ones", "out-of-stock", "nothing-fits"]],
  ["build", "gives the names", "presents.push(product);", "presents.push(product.name);", ["right-ones"]],
  ["build", "adds to the shop's list", "const presents = [];", "const presents = products;", ["nothing-fits"]],
  ["build", "return inside the loop", "      presents.push(product);\n    }", "      presents.push(product);\n    }\n    return presents;", ["right-ones"]],
  ["functions", "forgets the inner return", "return product.stock > 0;", "product.stock > 0;", ["kept", "lines", "all-or-none"]],
  ["functions", "forgets the text's return", 'return product.name + ", €"', 'product.name + ", €"', ["lines", "all-or-none"]],
  ["functions", "keeps what is gone", "> 0", "=== 0", ["kept", "lines"]],
  ["functions", "more than one piece", "> 0", "> 1", ["all-or-none"]],
  ["days", "adds instead of comparing", "visits[last] - visits[last - 1]", "visits[last] + visits[last - 1]", ["since-yesterday"]],
  ["days", "yesterday minus today", "visits[last] - visits[last - 1]", "visits[last - 1] - visits[last]", ["since-yesterday"]],
  ["days", "compares with the first day", "visits[last - 1]", "visits[0]", ["since-yesterday"]],
  ["days", "counts days from zero", "return visits[day - 1];", "return visits[day];", ["one-day"]],
  ["days", "takes 0 for a missing day", "return visits[day - 1];", 'return visits[day - 1] || "Unknown day";', ["one-day"]],
  ["days", "forgets days that do not exist", "day < 1 || day > visits.length", "false", ["missing-days"]],
  ["days", "forgets the first day", "day < 1 ||", "day <= 1 ||", ["one-day"]],
  ["days", "accepts day 0", "day < 1 || ", "", ["missing-days"]],
  ["days", "one day is enough", "visits.length < 2", "visits.length < 1", ["missing-days"]],
  ["days", "needs three days", "visits.length < 2", "visits.length < 3", ["missing-days"]],
  ["parcels", "its own limit", "parcel.days > limit", "parcel.days > 5", ["the-limit"]],
  ["parcels", "the limit is slow too", "parcel.days > limit", "parcel.days >= limit", ["the-limit"]],
  ["parcels", "forgets the inner return", "return parcel.days > limit;", "parcel.days > limit;", ["slow-labels", "the-limit"]],
  ["parcels", "counts every item", "if (test(item)) {", "if (test) {", ["any-question"]],
  ["parcels", "always asks the same question", "if (test(item)) {", "if (item.sent) {", ["any-question"]],
  ["parcels", "stops at the first", "      count = count + 1;", "      return 1;", ["any-question"]],
  ["evening", "forgets the quantity", "line.price * line.quantity", "line.price", ["earned", "biggest"]],
  ["evening", "adds every order", "if (order.paid)", "if (true)", ["earned"]],
  ["evening", "lists those who paid", "!order.paid", "order.paid", ["reminders"]],
  ["evening", "gives the orders, not the names", "names.push(order.customer)", "names.push(order)", ["reminders"]],
  ["evening", "the last of two equals", "> orderTotal(biggest)", ">= orderTotal(biggest)", ["equal-orders"]],
  ["evening", "always the first order", "biggest === null || orderTotal(order) > orderTotal(biggest)", "biggest === null", ["biggest"]],
  ["evening", "starts from the first order", "let biggest = null;", "let biggest = orders[0].customer ? orders[0] : null;", ["quiet-day"]],
];
test("plausible wrong programs fail the check that targets their mistake", async () => {
  for (const [name, label, from, to, expected] of MUTANTS) {
    const exercise = item(name);
    assert.ok(from instanceof RegExp || exercise.solution.includes(from), `${name}: ${label} no longer matches the solution`);
    for (const seed of SEEDS) {
      const got = failed(await grade(exercise, seed, exercise.solution.replace(from, to)));
      for (const check of expected) assert.ok(got.includes(check), `${name}: ${label} should fail ${check} (seed ${seed}), failed ${got}`);
    }
  }
});

test("the shop's code fits, and an exercise never needs the DOM", () => {
  for (const i of STEPS_ITEMS) {
    assert.doesNotMatch(i.solution + i.starter + i.example + i.hints.join(), /document|querySelector|=>|`/, i.id);
    for (const seed of SEEDS) for (const s of C.buildFormsPlan(i, seed)) assert.ok(s.append.length <= 3000, `${i.id} ${s.append.length}`);
  }
});

test("Modules 1B and 2B come after Modules 1 and 2, and no other number moves", () => {
  assert.deepEqual(C.inModuleOrder([1, 2, 3, "2B", 4, 11, "1B"].map((number) => ({ number }))).map((m) => m.number), [1, "1B", 2, "2B", 3, 4, 11]);
  assert.deepEqual(C.FORMS_COURSES.map((c) => c.module), ["0A", "1B", "1C", "2B", 4, 5, 6, 7, 8, 9, 10, 11, 12]);
});

// Other right ways, in the words people bring from elsewhere.
const OTHERS = {
  place: ['function firstInLine(names) { return names.length > 0 ? names[0] : "Nobody"; }\nfunction lastInLine(names) { let last = "Nobody"; for (const name of names) { last = name; } return last; }',
    'const firstInLine = (names) => names[0] || "Nobody";\nconst lastInLine = (names) => names.slice(-1)[0] || "Nobody";'],
  object: ['function productLabel(p) { return `${p.name}: €${p.price}`; }\nfunction sellOne(p) { if (p.stock === 0) { return; } p.stock--; }',
    'function productLabel(p) { return p["name"] + ": €" + p["price"]; }\nfunction sellOne(p) { p.stock = Math.max(0, p.stock - 1); }'],
  loop: ['function countLow(products) { return products.filter((p) => p.stock <= 2).length; }\nfunction highestPrice(products) { return Math.max(0, ...products.map((p) => p.price)); }',
    'function countLow(products) { let n = 0; for (let i = 0; i < products.length; i++) { if (products[i].stock < 3) n++; } return n; }\nfunction highestPrice(products) { if (products.length === 0) { return 0; } let best = products[0].price; products.forEach(function (p) { if (p.price > best) { best = p.price; } }); return best; }'],
  find: ["function findProduct(products, name) { return products.find((p) => p.name === name) || null; }",
    "function findProduct(products, name) { let found = null; for (const p of products) { if (p.name === name) { found = p; } } return found; }",
    "function findProduct(products, name) { return products.filter(function (p) { return p.name === name; })[0]; }"],
  build: ["function presentsFor(products, budget) { return products.filter((p) => p.price <= budget && p.stock > 0); }",
    "function presentsFor(products, budget) { let list = []; for (const p of products) { if (p.stock === 0) { continue; } if (p.price > budget) { continue; } list = [...list, p]; } return list; }"],
  functions: ["const available = (products) => products.filter((p) => p.stock);\nconst newsletterLines = (products) => products.map((p) => `${p.name}, €${p.price}`);",
    'function available(products) { const kept = []; for (const p of products) { if (p.stock > 0) { kept.push(p); } } return kept; }\nfunction newsletterLines(products) { const texts = []; for (const p of products) { texts.push(p.name + ", €" + p.price); } return texts; }'],
  days: ['function change(v) { return v.length > 1 ? v.at(-1) - v.at(-2) : "Not enough days"; }\nfunction visitsOn(v, day) { const n = v[day - 1]; return n === undefined ? "Unknown day" : n; }',
    'function change(visits) { const two = visits.slice(-2); if (two.length !== 2) { return "Not enough days"; } return two[1] - two[0]; }\nfunction visitsOn(visits, day) { let place = 1; for (const n of visits) { if (place === day) { return n; } place++; } return "Unknown day"; }'],
  parcels: ["const slowLabels = (parcels, limit) => parcels.filter((p) => p.days > limit).map((p) => `${p.customer}, ${p.city} (${p.days} days)`);\nconst countIf = (list, test) => list.filter(test).length;",
    'function slowLabels(parcels, limit) { const texts = []; for (const p of parcels) { if (p.days > limit) { texts.push(p.customer + ", " + p.city + " (" + p.days + " days)"); } } return texts; }\nfunction countIf(list, test) { let n = 0; list.forEach(function (item) { if (test(item)) { n++; } }); return n; }'],
  evening: ["const orderTotal = (o) => o.lines.reduce((sum, l) => sum + l.price * l.quantity, 0);\nconst earned = (orders) => orders.filter((o) => o.paid).reduce((sum, o) => sum + orderTotal(o), 0);\nconst notPaid = (orders) => orders.filter((o) => !o.paid).map((o) => o.customer);\nfunction biggestOrder(orders) { let best = null; let amount = -1; for (const o of orders) { const total = orderTotal(o); if (total > amount) { amount = total; best = o; } } return best; }"],
};
test("other right ways pass", async () => {
  for (const [name, codes] of Object.entries(OTHERS)) for (const [n, code] of codes.entries()) for (const seed of SEEDS) {
    assert.deepEqual(failed(await grade(item(name), seed, code)), [], `${name} ${n + 1} seed ${seed}`);
  }
});
