// ATLAS Module 7: a simulated server answers when the page says so.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import * as P from "./forms-protocol.mjs";
import * as S from "./forms-storage.mjs";
import { SERVER_ITEMS, SERVER_SKILLS } from "./server-curriculum.mjs";

const runner = await createNodeFormsRunner();
const item = (name) => C.getFormsItem("atlas.forms-server-" + name);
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
  "atlas.forms-server-latest@1": "f206c9f9b45566c0eecd2530ab6fcc30",
  "atlas.forms-server-once@1": "7b4e80a481eac05de2de9341edb502f9",
  // The project moved from rank 5 to 6 (D-169); with the old rank it is still 30a3369ac23fc2f1….
  "atlas.forms-server-order@1": "479c2ef49af1cb12f83a4897317e8292",
  "atlas.forms-server-remember@1": "61616673a604c906fe7aeb76eee0ba27",
  "atlas.forms-server-retry@1": "2fe1812e59591119ace7839aaede1830",
  "atlas.forms-server-states@1": "658ad80996b0f02ccb87cabcb4b737ff",
};
function fingerprint(exercise) {
  const { solution, solutionNote, hints, concept, example, ...frozen } = exercise;
  const facts = { ...frozen, model: undefined, scenarios: undefined, harness: undefined, plans: SEEDS.map((seed) => C.buildFormsPlan(exercise, seed)) };
  return createHash("sha256").update(JSON.stringify(facts, (_, v) => (v === undefined ? null : v))).digest("hex").slice(0, 32);
}
test("published exercises are frozen: v1 fingerprints", () => {
  assert.deepEqual(Object.fromEntries(SERVER_ITEMS.map((i) => [`${i.id}@${i.version}`, fingerprint(i)])), FINGERPRINTS);
});

test("every exercise is well formed, and every skill can be proven", () => {
  const covered = new Set();
  assert.equal(new Set(C.FORMS_ALL_ITEMS.map((i) => i.id)).size, C.FORMS_ALL_ITEMS.length);
  for (const i of SERVER_ITEMS) {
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
  assert.deepEqual([...covered].sort(), Object.keys(SERVER_SKILLS).sort());
});

test("every solution passes, every starter earns nothing", async () => {
  for (const i of SERVER_ITEMS) for (const seed of SEEDS) {
    assert.deepEqual(failed(await grade(i, seed, i.solution)), [], `${i.id} seed ${seed}`);
    for (const code of [i.starter, ""]) {
      const g = await grade(i, seed, code);
      if (g || code) assert.deepEqual(failed(g), Object.keys(i.checks), `${i.id} seed ${seed}`);
    }
  }
});

// [exercise, mistake, text in the solution, replacement, checks that must fail]
const MUTANTS = [
  ["states", "never says it waits", 'message.textContent = "Loading…";', "", ["waiting"]],
  ["states", "an empty shop looks broken", "data.length === 0", "false", ["nothing-or-failure"]],
  ["states", "ignores the status", "status !== 200", "data === undefined", ["nothing-or-failure"]],
  ["states", "only knows 500", "status !== 200", "status === 500", ["nothing-or-failure"]],
  ["states", "asks twice", 'message.textContent = "Loading…";', 'message.textContent = "Loading…";\naskServer("/products", function () {});', ["waiting", "products-shown"]],
  ["retry", "button left open while waiting", "  retry.disabled = true;\n", "", ["one-at-a-time"]],
  ["retry", "never stops", "attempts < 3", "true", ["gives-up"]],
  ["retry", "stops too early", "attempts < 3", "attempts < 2", ["retry-works"]],
  ["retry", "one attempt too many", "attempts < 3", "attempts < 4", ["gives-up"]],
  ["retry", "no word while trying again", '  message.textContent = "Loading…";\n  retry', "  retry", ["retry-works"]],
  ["once", "a new key each time", "key: key,", "key: newKey(),", ["no-double"]],
  ["once", "one key for ever", "      key = newKey();\n", "", ["next-order"]],
  ["once", "a new key after a failure", "    send.disabled = false;\n", "    send.disabled = false;\n    key = newKey();\n", ["no-double", "next-order"]],
  ["once", "button left open", "  send.disabled = true;\n", "", ["clear-page"]],
  ["once", "quantity free after a failure", "    send.disabled = false;\n", "    send.disabled = false;\n    quantity.disabled = false;\n", ["clear-page", "no-double"]],
  ["once", "always says confirmed", "status === 200", "true", ["clear-page", "no-double"]],
  ["latest", "shows whatever arrives", "mine !== last", "false", ["late-answers", "empty-field"]],
  ["latest", "forgets the empty field", "  last = last + 1;\n  const mine = last;\n  results.replaceChildren();\n  if (text === \"\") {\n    message.textContent = \"Type a product name.\";\n    return;\n  }\n", "  results.replaceChildren();\n  if (text === \"\") {\n    message.textContent = \"Type a product name.\";\n    return;\n  }\n  last = last + 1;\n  const mine = last;\n", ["empty-field"]],
  ["latest", "asks for nothing", 'if (text === "")', "if (false)", ["empty-field"]],
  ["latest", "keeps the old results", "  results.replaceChildren();\n", "", ["search-works", "empty-field"]],
  ["latest", "keeps the spaces", "search.value.trim()", "search.value", ["search-works", "empty-field"]],
  ["latest", "only the first answer counts", "mine !== last", "mine !== 1", ["late-answers"]],
  ["remember", "shows whatever arrives", "    show();\n  });", '    message.textContent = name + ": €" + data.price;\n  });', ["late-answers"]],
  ["remember", "saves under the current choice", "prices[name] = data.price", "prices[country.value] = data.price", ["late-answers", "asked-once"]],
  ["remember", "asks every time", "|| asked[name]", "", ["asked-once"]],
  ["remember", "marks it as asked too late", "  asked[name] = true;\n  askServer(\"/delivery/\" + name, function (status, data) {\n", "  askServer(\"/delivery/\" + name, function (status, data) {\n    asked[name] = true;\n", ["asked-once"]],
  ["remember", "asks for no country", 'name === "" || asked', "asked", ["price-shown", "late-answers"]],
  ["remember", "never says it waits", '"Checking…"', '""', ["price-shown", "late-answers"]],
  ["remember", "throws the late answer away", "    prices[name] = data.price;", "    if (name === country.value) { prices[name] = data.price; }", ["asked-once"]],
  ["remember", "forgets to write after the answer", "    show();\n  });", "  });", ["price-shown"]],
  ["order", "retry stays closed", "      retry.disabled = false;\n", "", ["load-again"]],
  ["order", "retry stays open", "  retry.disabled = true;\n", "", ["load-again"]],
  ["order", "21 is allowed", "count <= 20", "count <= 21", ["quantity-rule"]],
  ["order", "half a lamp", " && count % 1 === 0", "", ["quantity-rule"]],
  ["order", "opens before the product", "  if (price === null) {\n    return;\n  }\n", "", ["quantity-rule"]],
  ["order", "a new key each time", "key: key,", "key: newKey(),", ["one-parcel"]],
  ["order", "sends twice", '  message.textContent = "Sending…";\n  send.disabled = true;', '  message.textContent = "Sending…";', ["ordering"]],
  ["order", "blocked after a failure", "    send.disabled = false;\n", "", ["ordering", "one-parcel"]],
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

test("other correct ways of writing the code pass", async () => {
  const alternatives = [
    ["states", `const say = function (text) { document.getElementById("status").textContent = text; };
askServer("/products", function (status, data) {
  if (status === 200 && data.length > 0) {
    say("Products: " + data.length);
    data.forEach(function (p) {
      const li = document.createElement("li");
      li.append(p.name, ": €", p.price);
      document.getElementById("products").appendChild(li);
    });
  } else { say(status === 200 ? "No product for now." : "The shop is not available. Try again later."); }
});
say("Loading…");`],
    // Compares the text of the field instead of counting the questions.
    ["latest", `const field = document.querySelector("#search");
const say = function (text) { document.querySelector("#status").textContent = text; };
const show = function (names) { document.querySelector("#results").replaceChildren(); names.forEach(function (n) { const li = document.createElement("li"); li.textContent = n; document.querySelector("#results").append(li); }); };
let turn = {};
field.addEventListener("input", function () {
  const mine = {};
  turn = mine;
  show([]);
  const text = field.value.trim();
  if (!text) { say("Type a product name."); return; }
  say("Searching…");
  askServer("/search?q=" + text, function (status, names) { if (turn === mine) { show(names); say("Results: " + names.length); } });
});`],
    // One object: null means "asked, not known yet".
    ["remember", `const field = document.getElementById("country");
const known = {};
const show = () => {
  const price = known[field.value];
  document.getElementById("status").textContent = !field.value ? "Choose a country." : price === null ? "Checking…" : field.value + ": €" + price;
};
field.addEventListener("change", () => {
  const name = field.value;
  if (name && known[name] === undefined) {
    known[name] = null;
    askServer("/delivery/" + name, (status, data) => { known[name] = data.price; show(); });
  }
  show();
});`],
    // The learner makes their own keys.
    ["once", `const q = document.querySelector("#quantity"), b = document.querySelector("#send"), s = document.querySelector("#status");
let number = 1;
b.addEventListener("click", function () {
  q.disabled = b.disabled = true;
  s.textContent = "Sending…";
  sendOrder({ key: "mine-" + number, quantity: q.value }, function (status) {
    const done = status === 200;
    b.disabled = false;
    q.disabled = !done;
    number = done ? number + 1 : number;
    s.textContent = done ? "Order confirmed." : "No confirmation. Send it again: it will count once.";
  });
});`],
  ];
  for (const [name, code] of alternatives) for (const seed of SEEDS) assert.deepEqual(failed(await grade(item(name), seed, code)), [], name);
});

test("the shop's code fits, says nothing of the expected page, and keeps line numbers", async () => {
  for (const i of SERVER_ITEMS) for (const seed of SEEDS) for (const s of C.buildFormsPlan(i, seed)) {
    assert.ok(s.append.length <= 2000, `${i.id} ${s.append.length}`);
    assert.doesNotMatch(s.append, /#status|#total|Loading|disabled|expected|solution/);
  }
  const code = 'askServer("/products", function () {\n  document.querySelector("#nothing").value = "";\n});';
  const states = item("states");
  const broken = (await runner.evaluateForm({ code: C.withHarness(code, states.harness(states.given)), document: states.document, actions: [{ type: "click", target: "arrives", value: null }], observeIds: [] })).result;
  assert.equal(broken.error.line, 2);
});
