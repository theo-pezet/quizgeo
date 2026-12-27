// ATLAS Module 11: methods of debugging, from a complaint to its cause.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import * as P from "./forms-protocol.mjs";
import * as S from "./forms-storage.mjs";
import { DEBUG_ITEMS, DEBUG_SKILLS } from "./debug-curriculum.mjs";

const runner = await createNodeFormsRunner();
const item = (name) => C.getFormsItem("atlas.forms-debug-" + name);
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
  "atlas.forms-debug-cases@1": "78a88e3bd5503ae21e9e24a648c32887",
  "atlas.forms-debug-guilty@1": "2ba01acf7111259620371518631a2deb",
  "atlas.forms-debug-members@1": "a47ed2ecdae2d543d5eab5ecfb5d140a",
  // Was 61e584365a4884975c6f685974d49251: only its rank changed, 6 to 9 (D-166).
  "atlas.forms-debug-monday@1": "d13ae145f8fc3c3fc22cb80f70923236",
  "atlas.forms-debug-payments@1": "ac07f5278ac120e409f2eee7927cac34",
  "atlas.forms-debug-shared@1": "38f6f870824117c49a02ecf73ed6a9ca",
  "atlas.forms-debug-stock@1": "a7c678cd31005412996c11d652279800",
  "atlas.forms-debug-trace@1": "efff7ba395b4d482e612d260b9b5c3e4",
  "atlas.forms-debug-twice@1": "10395e9d1746f4f5f82f2680fbcddc02",
  "atlas.forms-debug-version@1": "b326483c12159c1fbc200b2ca8d059ef",
};
function fingerprint(exercise) {
  const { solution, solutionNote, hints, concept, example, ...frozen } = exercise;
  const facts = { ...frozen, model: undefined, scenarios: undefined, harness: undefined, plans: SEEDS.map((seed) => C.buildFormsPlan(exercise, seed)) };
  return createHash("sha256").update(JSON.stringify(facts, (_, v) => (v === undefined ? null : v))).digest("hex").slice(0, 32);
}
test("published exercises are frozen: v1 fingerprints", () => {
  assert.deepEqual(Object.fromEntries(DEBUG_ITEMS.map((i) => [`${i.id}@${i.version}`, fingerprint(i)])), FINGERPRINTS);
});

test("every exercise is well formed, and every skill can be proven", () => {
  const covered = new Set();
  assert.equal(new Set(C.FORMS_ALL_ITEMS.map((i) => i.id)).size, C.FORMS_ALL_ITEMS.length);
  for (const i of DEBUG_ITEMS) {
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
  assert.deepEqual([...covered].sort(), Object.keys(DEBUG_SKILLS).sort());
});

test("every solution passes, every starter earns nothing", async () => {
  for (const i of DEBUG_ITEMS) for (const seed of SEEDS) {
    assert.deepEqual(failed(await grade(i, seed, i.solution)), [], `${i.id} seed ${seed}`);
    for (const code of [i.starter, ""]) {
      const g = await grade(i, seed, code);
      if (g || code) assert.deepEqual(failed(g), Object.keys(i.checks), `${i.id} seed ${seed}`);
    }
  }
});


// [exercise, mistake, text in the solution, replacement, checks that must fail]
const MUTANTS = [
  ["guilty", "tries the orders one by one", "const middle = Math.floor(suspects.length / 2);", "const middle = 1;", ["few-tries"]],
  ["guilty", "keeps the wrong half", "suspects.slice(middle) : firstHalf", "firstHalf : suspects.slice(middle)", ["guilty-found", "few-tries"]],
  ["guilty", "forgets the case where all is well", "if (works(orders)) {", "if (orders.length === 0) {", ["nothing-guilty"]],
  ["guilty", "accuses the first order", "return suspects[0];", "return list[0];", ["guilty-found", "few-tries"]],
  ["guilty", "stops with two suspects", "suspects.length > 1", "suspects.length > 2", ["guilty-found"]],
  ["trace", "compares with its own total", "before = line.stock;", "before = expected;", ["later-lines"]],
  ["trace", "describes the last mistake", "if (kinds.length === 0) {\n      message", "if (true) {\n      message", ["common-cause"]],
  ["trace", "counts lines from zero", "let number = 0;", "let number = -1;", ["first-mistake"]],
  ["trace", "forgets that returns come back", 'line.kind === "sale" ?', 'line.kind !== "delivery" ?', ["first-mistake", "clean-journal"]],
  ["trace", "gives the first kind as the cause", "kinds.length === 1", "kinds.length > 0", ["common-cause"]],
  ["trace", "says nothing about a good day", 'let message = "No mistake.";', 'let message = "";', ["clean-journal"]],
  ["shared", "sorts the shop's own list", "const shown = products.slice();", "const shown = products;", ["order-back", "separate-choices"]],
  ["shared", "lowers the price for ever", "const price = offer ? product.price * 0.9 : product.price;", "if (offer) { product.price = product.price * 0.9; }\n    const price = product.price;", ["offer-once", "separate-choices"]],
  ["shared", "normal prices also change the order", "  offer = false;", "  offer = false;\n  cheapestFirst = false;", ["separate-choices"]],
  ["shared", "a new order removes the offer", "  cheapestFirst = true;", "  cheapestFirst = true;\n  offer = false;", ["separate-choices"]],
  ["shared", "the offer changes the order", "  offer = true;", "  offer = true;\n  cheapestFirst = false;", ["separate-choices"]],
  ["twice", "attaches one button at each drawing", "function draw() {", 'function draw() {\n  document.querySelector("#more").addEventListener("click", function () { change(1); });', ["one-step"]],
  ["twice", "sends twice after a change", "function change(step) {", 'function change(step) {\n  document.querySelector("#send").addEventListener("click", function () { send(); });', ["one-order"]],
  ["twice", "the total stays", "quantity * price;", "price;", ["total-follows"]],
  ["twice", "goes further than ten", "next <= 10", "next <= 11", ["one-step"]],
  ["twice", "keeps the quantity after the order", '" ordered";\n  orders.append(line);\n  quantity = 1;', '" ordered";\n  orders.append(line);', ["one-order"]],
  ["cases", "cleans the field only", "clean(customer.email) === clean", "customer.email === clean", ["same-address"]],
  ["cases", "cleans the file only", "=== clean(email.value)", "=== email.value", ["same-address"]],
  ["cases", "forgets the spaces", "text.trim().toLowerCase()", "text.toLowerCase()", ["same-address"]],
  ["cases", "accepts a part of the address", "clean(customer.email) === clean(email.value)", "clean(customer.email).indexOf(clean(email.value)) !== -1", ["nobody-else"]],
  ["cases", "hides the customers without orders", "clean(customer.email) ===", "customer.orders !== null && clean(customer.email) ===", ["never-ordered"]],
  ["cases", "keeps the old answer", '  answer.textContent = "No customer with this address.";\n', "", ["nobody-else"]],
  ["cases", "one orders", 'count === 1 ? " order" : " orders"', 'count === 1 ? " orders" : " orders"', ["same-address"]],
  ["version", "tries the versions one by one", "const middle = Math.floor((right + wrong) / 2);", "const middle = right + 1;", ["few-versions"]],
  ["version", "gives the last right version", 'Version " + wrong', 'Version " + right', ["version-found", "few-versions"]],
  ["version", "does not try the newest version", "if (priceIsRight(last)) {", "if (last === 0) {", ["nothing-broken"]],
  ["version", "starts at version 1", "let right = 0;", "let right = 1;", ["version-found"]],
  ["version", "moves the wrong limit", "      right = middle;\n    } else {\n      wrong = middle;", "      wrong = middle;\n    } else {\n      right = middle;", ["version-found", "few-versions"]],
  ["payments", "is happy with what the wrong ones share", "if (isWrong !== hasValue) {", "if (isWrong && !hasValue) {", ["true-cause", "no-single-cause"]],
  ["payments", "looks only at the right payments", "if (isWrong !== hasValue) {", "if (!isWrong && hasValue) {", ["no-single-cause"]],
  ["payments", "describes the last wrong payment", "example === null && payment", "payment", ["first-wrong"]],
  ["payments", "always accuses the delivery", "} else if (explains(example.delivery)) {", "} else if (true) {", ["no-single-cause"]],
  ["payments", "forgets the country", "if (explains(example.country)) {", "if (false) {", ["true-cause"]],
  ["payments", "only sees payments that are too small", "payment.received !== payment.price) {\n    example", "payment.received < payment.price) {\n    example", ["first-wrong"]],
  ["members", "still tests the points", "if (member.number === number.value) {", "if (member.number === number.value && member.points) {", ["new-members"]],
  ["members", "keeps the old card", '  card.textContent = "No member with this number.";\n', "", ["new-members"]],
  ["members", "keeps the old member", "function showCard() {\n  current = null;", "function showCard() {", ["one-visit"]],
  ["members", "attaches the button at each card", "function showCard() {", 'function showCard() {\n  document.querySelector("#visit").addEventListener("click", function () { addVisit(); });', ["one-visit"]],
  ["members", "takes 5 more at each click", "  cut = 5;", "  cut = cut + 5;", ["real-prices"]],
  ["monday", "replaces the quantity", "known.quantity + wanted", "wanted", ["quantities-add-up"]],
  ["monday", "pays delivery at exactly 50", "sum >= 50", "sum > 50", ["delivery-limit"]],
  ["monday", "delivery after the code", "const cost = sum === 0 || sum >= 50", "const cost = sum === 0 || sum * share >= 50", ["delivery-limit"]],
  ["monday", "uses the code again", "share = 0.9;", "share = share * 0.9;", ["code-once"]],
  ["monday", "code off delivery too", "(sum * share + cost)", "((sum + cost) * share)", ["code-once"]],
  ["monday", "removes the following lines", "basket.indexOf(item), 1)", "basket.indexOf(item))", ["one-line-removed"]],
  ["monday", "removes the first line", "basket.indexOf(item), 1)", "0, 1)", ["one-line-removed"]],
  ["monday", "delivery for an empty basket", "sum === 0 || ", "", ["empty-basket"]],
  ["monday", "an empty basket can be ordered", "  send.disabled = basket.length === 0;\n", "", ["empty-basket"]],
  ["stock", "sorts the texts", "stock: Number(row.stock)", "stock: row.stock", ["sum-right"]],
  ["stock", "adds texts, sorts numbers", "all + product.stock", "all + String(product.stock)", ["sum-right"]],
  ["stock", "the most first", "a.stock - b.stock", "b.stock - a.stock", ["fewest-first"]],
  ["stock", "zero means nothing", "most = Number(limit.value);", "most = Number(limit.value) || most;", ["zero-counts"]],
  ["stock", "fewer, and not as many", "product.stock <= most", "product.stock < most", ["zero-counts"]],
  ["stock", "orders the first of the list", '"Ordered: " + product.name', '"Ordered: " + shown[0].name', ["right-product"]],
  ["stock", "adds up the whole room", "sum.textContent", "all = products.reduce(function (n, p) { return n + p.stock; }, 1);\n  sum.textContent", ["sum-right"]],
  ["stock", "the message stays", '"Nothing to order." : ""', '"Nothing to order." : message.textContent', ["message-leaves"]],
];
test("plausible wrong programs fail the check that targets their mistake", async () => {
  for (const [name, label, from, to, expected] of MUTANTS) {
    const exercise = item(name);
    assert.ok(exercise.solution.includes(from), `${name}: ${label} no longer matches the solution`);
    for (const seed of SEEDS) {
      const got = failed(await grade(exercise, seed, exercise.solution.replace(from, to)));
      assert.ok(got.length, `${name}: ${label} passes (seed ${seed})`);
      for (const check of expected) assert.ok(got.includes(check), `${name}: ${label} should fail ${check} (seed ${seed}), failed ${got}`);
    }
  }
});

test("the shop's code fits and says nothing of the expected page", () => {
  for (const i of DEBUG_ITEMS) for (const seed of SEEDS) for (const s of C.buildFormsPlan(i, seed)) {
    assert.ok(s.append.length <= 3000, `${i.id} ${s.append.length}`);
    assert.doesNotMatch(s.append, /#answer|stops the export|expected|solution|No customer|Delivery/);
    if (i.id.endsWith("guilty")) for (const [, number] of (s.expected[0][1] ?? "").matchAll(/Order (\d+)/g)) assert.equal(s.append.split(number).length - 1, 1, "the guilty order is only one of the numbers");
  }
});

test("one repair passes its own check, and leaves the others to find", async () => {
  const exercise = item("monday");
  const repairs = [
    ["quantities-add-up", "known.quantity = wanted", "known.quantity = known.quantity + wanted"],
    ["delivery-limit", "sum > 50", "sum >= 50"],
    ["code-once", "share = share * 0.9", "share = 0.9"],
    ["one-line-removed", "basket.indexOf(item))", "basket.indexOf(item), 1)"],
    ["empty-basket", "const cost = sum > 50 ? 0 : 5;", "send.disabled = sum === 0;\n  const cost = sum === 0 || sum > 50 ? 0 : 5;"],
  ];
  for (const [check, from, to] of repairs) for (const seed of SEEDS) {
    assert.ok(exercise.starter.includes(from), check);
    assert.deepEqual(failed(await grade(exercise, seed, exercise.starter.replace(from, to))), Object.keys(exercise.checks).filter((c) => c !== check), `${check} seed ${seed}`);
  }
});

test("the stock room: one repair for two complaints, and one for each other", async () => {
  const exercise = item("stock");
  const repairs = [
    [["fewest-first", "sum-right"], "const products = stockRoom();", "const products = stockRoom().map(function (p) { return { name: p.name, stock: Number(p.stock) }; });"],
    [["zero-counts"], "if (typed) {", "if (true) {"],
    [["right-product"], "products[position].name", "product.name"],
    [["message-leaves"], "  if (shown.length === 0) {", '  message.textContent = "";\n  if (shown.length === 0) {'],
  ];
  for (const [checks, from, to] of repairs) for (const seed of SEEDS) {
    assert.ok(exercise.starter.includes(from), from);
    assert.deepEqual(failed(await grade(exercise, seed, exercise.starter.replace(from, to))), Object.keys(exercise.checks).filter((c) => !checks.includes(c)), `${checks} seed ${seed}`);
  }
});

test("three complaints: each repair passes its own check only", async () => {
  const exercise = item("members");
  const repairs = [
    ["new-members", " && member.points) {", ") {"],
    ["one-visit", '  document.querySelector("#visit").addEventListener("click", function () { addVisit(); });\n}', '}\ndocument.querySelector("#visit").addEventListener("click", addVisit);'],
    ["real-prices", "    product.price = product.price - 5;\n  }", "  }\n  products = readProducts().map(function (p) { return { name: p.name, price: p.price - 5 }; });"],
  ];
  for (const [check, from, to] of repairs) for (const seed of SEEDS) {
    assert.ok(exercise.starter.includes(from), check);
    assert.deepEqual(failed(await grade(exercise, seed, exercise.starter.replace(from, to))), Object.keys(exercise.checks).filter((c) => c !== check), `${check} seed ${seed}`);
  }
});

test("payments: one cause at most, and the weeks say what their name promises", () => {
  for (let seed = 0; seed < 300; seed += 1) {
    const plan = C.buildFormsPlan(item("payments"), seed);
    for (const s of plan) {
      const cause = s.expected[0][2] ?? s.expected[0][1];
      if (s.check === "true-cause") assert.match(cause, /^Look at: /, `seed ${seed} ${s.label}`);
      if (s.check === "no-single-cause") assert.equal(cause, "No single cause.", `seed ${seed} ${s.label}`);
      if (s.check === "all-right") assert.equal(cause, "Nothing to repair.");
    }
  }
});

test("every skill of the module has at least two activities", () => {
  for (const skill of Object.keys(DEBUG_SKILLS)) assert.ok(DEBUG_ITEMS.filter((i) => i.skills.includes(skill)).length > 1, skill);
});

test("the journals hold the mistakes they announce", () => {
  for (let seed = 0; seed < 300; seed += 1) {
    const [, , another, later, one, two, good] = C.buildFormsPlan(item("trace"), seed).map((s) => s.expected[0]);
    for (const [first] of [another, later, one, two].map((e) => e.slice(1))) assert.match(first, /^Line \d/, `seed ${seed}`);
    assert.match(one[2], /^All mistakes: /);
    assert.equal(two[2], "Several kinds of mistakes.");
    assert.equal(good[1], "No mistake.");
  }
});
