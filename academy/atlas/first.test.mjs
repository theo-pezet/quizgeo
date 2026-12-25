// ATLAS Module 1C: JavaScript, the first lines.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import * as P from "./forms-protocol.mjs";
import * as S from "./forms-storage.mjs";
import { FIRST_ITEMS, FIRST_SKILLS } from "./first-curriculum.mjs";

const runner = await createNodeFormsRunner();
const item = (name) => C.getFormsItem("atlas.forms-first-" + name);
const SEEDS = [0, 1, 7919, 123456789, 0xffffffff];

async function grade(exercise, seed, code) {
  const observations = [];
  for (const scenario of C.buildFormsPlan(exercise, seed)) {
    const answer = await runner.evaluateForm({ code: C.withHarness(code, scenario.append), document: scenario.document ?? exercise.document, actions: scenario.actions, observeIds: scenario.observeIds });
    assert.equal(answer.type, "result", answer.reason);
    // A program that cannot be read is not run at all: every check fails.
    if (answer.result.status === "out_of_scope") return { checks: Object.keys(exercise.checks).map((id) => ({ id, passed: false })), message: answer.result.validation?.message };
    observations.push(C.observeFormsResult(scenario, answer.result));
  }
  return C.gradeForms(exercise, seed, observations);
}
const failed = (g) => g.checks.filter((c) => !c.passed).map((c) => c.id);

// Frozen once published: any difference needs a new version, not a new value here.
const FINGERPRINTS = {
  "atlas.forms-first-change@1": "c474e01b07d0c730a62e928cae943d34",
  "atlas.forms-first-choice@1": "f1ee856a384236dce413bed414d602be",
  "atlas.forms-first-function@1": "da3621dbd600cbfffd3bfedb0aaaa4df",
  "atlas.forms-first-receipt@1": "18130ea6dc64d8c9aaa3acb8ac01f3ea",
  "atlas.forms-first-repair@1": "32d1aea1f13153817e8631720dd0a4c4",
  "atlas.forms-first-sentence@1": "79610a82431f76409751341e74398dd1",
  "atlas.forms-first-total@1": "659b4133efff20262614d00a6006d4a8",
  "atlas.forms-first-values@1": "48de347eba4dfb79aedcbd2b42b7f7e4",
};
function fingerprint(exercise) {
  const { solution, solutionNote, hints, concept, example, ...frozen } = exercise;
  const facts = { ...frozen, model: undefined, scenarios: undefined, harness: undefined, plans: SEEDS.map((seed) => C.buildFormsPlan(exercise, seed)) };
  return createHash("sha256").update(JSON.stringify(facts, (_, v) => (v === undefined ? null : v))).digest("hex").slice(0, 32);
}
test("published exercises are frozen: v1 fingerprints", () => {
  assert.deepEqual(Object.fromEntries(FIRST_ITEMS.map((i) => [`${i.id}@${i.version}`, fingerprint(i)])), FINGERPRINTS);
});

test("every exercise is well formed, and every skill can be proven", () => {
  const covered = new Set();
  assert.equal(new Set(C.FORMS_ALL_ITEMS.map((i) => i.id)).size, C.FORMS_ALL_ITEMS.length);
  for (const i of FIRST_ITEMS) {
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
      assert.ok(plan.length <= S.FORMS_STORAGE_LIMITS.scenarios);
      for (const s of plan) {
        assert.ok(s.see.length <= S.FORMS_STORAGE_LIMITS.seeKeys && s.observeIds.length <= P.FORMS_LIMITS.observeIds, s.id);
        assert.ok(s.expected.flat().every((v) => typeof v !== "string" || v.length < P.FORMS_LIMITS.valueChars), s.id);
        assert.ok(s.expected.some((step, n) => !s.untouched[n] || step.some((v, k) => v !== undefined && v !== s.untouched[n][k])), `${s.id} is not already satisfied by the untouched page`);
      }
    }
  }
  assert.deepEqual([...covered].sort(), Object.keys(FIRST_SKILLS).sort());
});

test("every solution passes, every starter earns nothing", async () => {
  for (const i of FIRST_ITEMS) for (const seed of SEEDS) {
    assert.deepEqual(failed(await grade(i, seed, i.solution)), [], `${i.id} seed ${seed}`);
    assert.deepEqual(failed(await grade(i, seed, i.starter)), Object.keys(i.checks), `${i.id} seed ${seed}`);
  }
});

// [exercise, mistake, text in the solution, replacement, checks that must fail]
const MUTANTS = [
  ["values", "and instead of &", "Harbor & Pine", "Harbor and Pine", ["name"]],
  ["values", "a number between quotes", "= 12", '= "12"', ["a-number"]],
  ["values", "another number", "= 12", "= 21", ["lamps", "a-number"]],
  ["total", "adds instead of multiplying", "price * quantity", "price + quantity", ["total", "with-delivery"]],
  ["total", "forgets the delivery", "total + delivery", "total", ["with-delivery"]],
  ["total", "delivery for each lamp", "total + delivery", "(price + delivery) * quantity", ["with-delivery"]],
  ["change", "calculates and keeps nothing", "stock = stock - 5;", "stock - 5;", ["stock"]],
  ["change", "puts the number sold", "stock = stock - 3;", "stock = 3;", ["stock"]],
  ["change", "forgets one count", "sold = sold + 3;", "", ["sold"]],
  ["change", "const cannot change", "let stock", "const stock", ["stock", "sold"]],
  ["change", "let written twice", "stock = stock - 5;", "let stock = stock - 5;", ["stock", "sold"]],
  ["sentence", "keeps the quotes", 'product + ": €"', '"product: €"', ["label"]],
  ["sentence", "forgets the space", '": €"', '":€"', ["label"]],
  ["sentence", "joins the price twice", "price * 2", "price + price", ["offer"]],
  ["sentence", "one lamp only", "price * 2", "price", ["offer"]],
  ["repair", "the name stays wrong", "= product +", "= prodcut +", ["label", "price-kept"]],
  ["repair", "the quote is still missing", 'lamp";', "lamp;", ["label", "price-kept"]],
  ["repair", "price became a text", "= 24;", '= "€24";', ["label", "price-kept"]],
  ["function", "shows instead of giving back", "return total + 5;", "console.log(total + 5);", ["gives-back", "every-total"]],
  ["function", "only the first customer", "return total + 5;", "return 29;", ["every-total"]],
  ["function", "gives the delivery only", "return total + 5;", "return 5;", ["gives-back", "every-total"]],
  ["function", "forgets return", "return total + 5;", "total + 5;", ["gives-back", "every-total"]],
  ["choice", "50 must pay", ">= 50", "> 50", ["limit"]],
  ["choice", "the wrong way round", ">= 50", "< 50", ["small", "free", "limit"]],
  ["choice", "49 is free", ">= 50", ">= 49", ["limit"]],
  ["choice", "always the same", "total >= 50", "true", ["small", "limit"]],
  ["receipt", "price before quantity", 'quantity + " x " + name', 'name + " x " + quantity', ["line"]],
  ["receipt", "price of one", 'price * quantity;\n}\n\nfunction delivery', "price;\n}\n\nfunction delivery", ["line"]],
  ["receipt", "50 must pay", ">= 50", "> 50", ["delivery", "to-pay"]],
  ["receipt", "delivery on the price of one", "delivery(total);", "delivery(price);", ["to-pay"]],
  ["receipt", "forgets the delivery", "total + delivery(total)", "total", ["to-pay"]],
];
test("plausible wrong programs fail the check that targets their mistake", async () => {
  for (const [name, label, from, to, expected] of MUTANTS) {
    const exercise = item(name);
    assert.ok(exercise.solution.includes(from), `${name}: ${label} no longer matches the solution`);
    for (const seed of SEEDS) {
      const got = failed(await grade(exercise, seed, exercise.solution.replace(from, to)));
      for (const check of expected) assert.ok(got.includes(check), `${name}: ${label} should fail ${check} (seed ${seed}), failed ${got}`);
    }
  }
});

test("no DOM, no arrow function, no template: only what the lessons have shown", () => {
  for (const i of FIRST_ITEMS) assert.doesNotMatch(i.solution + i.starter + i.example + i.hints.join(), /document|querySelector|=>|`|\bfor \(|\[/, i.id);
});

test("the lessons' examples run and show what their comments say", async () => {
  for (const i of FIRST_ITEMS) {
    const shown = [];
    new Function("console", i.example)({ log: (...v) => shown.push(v.join(" ")) });
    const said = i.example.split("\n").filter((l) => /^console\.log/.test(l)).map((l) => l.split("//")[1].trim());
    assert.deepEqual(shown, said, i.id);
  }
});

test("Module 1C comes just before Module 2, and no other number moves", () => {
  assert.deepEqual(C.inModuleOrder([1, 2, 3, "2B", "1C", 4, 11, "1B"].map((number) => ({ number }))).map((m) => m.number), [1, "1B", "1C", 2, "2B", 3, 4, 11]);
});

// Other right ways, in the words people bring from elsewhere.
const OTHERS = {
  values: ["let shopName = 'Harbor & Pine'\nlet lamps = 12", 'var shopName = "Harbor & Pine";\nvar lamps = 10 + 2;'],
  total: ["const total = 24 * 3;\nconst withDelivery = 24 * 3 + 5;"],
  change: ["let stock = 20;\nlet sold = 0;\nstock -= 5;\nsold += 5;\nstock -= 3;\nsold += 3;", "let sold = 5 + 3;\nlet stock = 20 - sold;"],
  sentence: ['const product = "Oak lamp";\nconst price = 24;\nconst label = `${product}: €${price}`;\nconst offer = "Two for €" + (price + price);'],
  repair: ["const product = 'Oak lamp';\nconst price = 24;\nconst label = product + ': €' + price;"],
  function: ["function withDelivery(total) { const result = total + 5; return result; }", "const withDelivery = (total) => total + 5;"],
  choice: ["function delivery(total) { if (total < 50) { return 5; } return 0; }", "function delivery(total) { return total >= 50 ? 0 : 5; }", "function delivery(total) { let cost = 5; if (total > 49) { cost = 0; } return cost; }"],
  receipt: ["const delivery = (total) => (total < 50 ? 5 : 0);\nconst receiptLine = (name, price, quantity) => `${quantity} x ${name}: €${price * quantity}`;\nconst toPay = (price, quantity) => price * quantity + delivery(price * quantity);"],
};
test("other right ways pass", async () => {
  for (const [name, codes] of Object.entries(OTHERS)) for (const [n, code] of codes.entries()) for (const seed of SEEDS) {
    assert.deepEqual(failed(await grade(item(name), seed, code)), [], `${name} ${n + 1} seed ${seed}`);
  }
});
