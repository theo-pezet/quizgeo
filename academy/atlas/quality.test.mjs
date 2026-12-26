// ATLAS Module 6: exercises with shop code added after the learner's code.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import * as P from "./forms-protocol.mjs";
import * as S from "./forms-storage.mjs";
import { QUALITY_ITEMS, QUALITY_SKILLS } from "./quality-curriculum.mjs";

const runner = await createNodeFormsRunner();
const item = (name) => C.getFormsItem("atlas.forms-quality-" + name);
const SEEDS = [0, 1, 7919, 123456789, 0xffffffff];

// null when the program could not run at all: a needed function is missing.
async function grade(exercise, seed, code) {
  const observations = [];
  for (const scenario of C.buildFormsPlan(exercise, seed)) {
    const answer = await runner.evaluateForm({ code: C.withHarness(code, scenario.append), document: scenario.document ?? exercise.document, actions: scenario.actions, observeIds: scenario.observeIds });
    assert.equal(answer.type, "result", answer.reason);
    if (answer.result.status === "out_of_scope") {
      assert.match(answer.result.validation.message, /^Global identifier "(check|canOpen|forSupport|linkHtml|pageAfter|problem|reviewHtml)"/);
      return null;
    }
    observations.push(C.observeFormsResult(scenario, answer.result));
  }
  return C.gradeForms(exercise, seed, observations);
}
const failed = (g) => g.checks.filter((c) => !c.passed).map((c) => c.id);

// Frozen once published: any difference needs a new version, not a new value here.
const FINGERPRINTS = {
  "atlas.forms-quality-back@1": "bea6ae360dabdf413d7a98a05b31ea36",
  "atlas.forms-quality-basket@1": "098e291b10525ab75208604f09cb1105",
  "atlas.forms-quality-checks@1": "27ff31608a8f50324a38aa93ef53ceb9",
  // Was 5581639523bf7207a6d1b73bccd0abdc: only its rank changed, 6 to 8 (D-167).
  "atlas.forms-quality-draft@1": "cec64a8c7e43453ebe846ee2c92ec911",
  "atlas.forms-quality-import@1": "6f1add7d4bb99e9a2537d46dff9fc302",
  "atlas.forms-quality-input@1": "3c76e6f81d589dca469f2378a98199d0",
  "atlas.forms-quality-links@1": "1925f4d88d906ba98f9763584b2f4e33",
  "atlas.forms-quality-lists@1": "c123f02b3464741525242601340f0f9b",
  "atlas.forms-quality-online@1": "7b13799cf4a695ac856dc95fa37007d5",
  "atlas.forms-quality-privacy@1": "9be5aab8bccd983da960008d5cdd60e0",
  "atlas.forms-quality-reviews@1": "dc59f734f48de0fd45f674cb41f2777c",
  "atlas.forms-quality-site@1": "0d4ace80e92a19187e923e7b69945a0d",
  "atlas.forms-quality-speed@1": "b579263239a68059e600a362ccaef283",
};
function fingerprint(exercise) {
  const { solution, solutionNote, hints, concept, example, ...frozen } = exercise;
  const facts = { ...frozen, model: undefined, scenarios: undefined, harness: undefined, plans: SEEDS.map((seed) => C.buildFormsPlan(exercise, seed)) };
  return createHash("sha256").update(JSON.stringify(facts, (_, v) => (v === undefined ? null : v))).digest("hex").slice(0, 32);
}
test("published exercises are frozen: v1 fingerprints", () => {
  assert.deepEqual(Object.fromEntries(QUALITY_ITEMS.map((i) => [`${i.id}@${i.version}`, fingerprint(i)])), FINGERPRINTS);
});

test("every exercise is well formed, and every skill can be proven", () => {
  const covered = new Set();
  assert.equal(new Set(C.FORMS_ALL_ITEMS.map((i) => i.id)).size, C.FORMS_ALL_ITEMS.length);
  for (const i of QUALITY_ITEMS) {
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
  assert.deepEqual([...covered].sort(), Object.keys(QUALITY_SKILLS).sort());
});

test("every solution passes, every starter earns nothing", async () => {
  for (const i of QUALITY_ITEMS) for (const seed of SEEDS) {
    assert.deepEqual(failed(await grade(i, seed, i.solution)), [], `${i.id} seed ${seed}`);
    for (const code of [i.starter, ""]) {
      const g = await grade(i, seed, code);
      if (g || code) assert.deepEqual(failed(g), Object.keys(i.checks), `${i.id} seed ${seed}`);
    }
  }
});

// [exercise, mistake, text in the solution, replacement, checks that must fail]
const MUTANTS = [
  ["checks", "refuses everything", "  return true;\n}", "  return false;\n}", ["plain-mistakes", "limits", "special-cases"]],
  ["checks", "one amount only", "[[0, 0], [1, 5], [49, 5], [50, 0], [51, 0], [100, 0], [5000, 0]]", "[[20, 5]]", ["plain-mistakes", "limits", "special-cases"]],
  ["checks", "forgets 50", "[50, 0], ", "", ["limits"]],
  ["checks", "forgets 49", "[49, 5], ", "", ["limits"]],
  ["checks", "forgets the empty order", "[0, 0], ", "", ["special-cases"]],
  ["checks", "forgets large orders", ", [100, 0], [5000, 0]", "", ["special-cases"]],
  ["checks", "wrong rule", "[1, 5]", "[1, 0]", ["plain-mistakes"]],
  ["input", "null breaks the page", " || value === null", "", ["bad-lines"]],
  ["input", "a name of spaces", 'value.name.trim() !== ""', 'value.name !== ""', ["bad-lines"]],
  ["input", "a quantity as text", 'typeof quantity === "number" && ', "", ["bad-lines"]],
  ["input", "half a lamp", "quantity % 1 === 0 && ", "", ["bad-lines"]],
  ["input", "no upper limit", " && quantity <= 20", "", ["bad-lines"]],
  ["input", "20 refused", "quantity <= 20", "quantity < 20", ["good-lines", "bad-lines"]],
  ["input", "an object is not a list", "Array.isArray(data) ? data : null", "data", ["broken-file"]],
  ["input", "stops at the first bad line", "    if (isOrder(order)) {", "    if (!isOrder(order)) {\n      break;\n    } else {", ["bad-lines"]],
  ["links", "name anywhere", 'host === shop || host.slice(-(shop.length + 1)) === "." + shop', "host.indexOf(shop) !== -1", ["look-alikes"]],
  ["links", "no dot before the name", 'host.slice(-(shop.length + 1)) === "." + shop', "host.slice(-shop.length) === shop", ["look-alikes"]],
  ["links", "forgets ?", ' || letter === "?"', "", ["own-pages"]],
  ["links", "forgets #", ' || letter === "#"', "", ["own-pages"]],
  ["links", "any letter in the host", "allowed.indexOf(letter) === -1", "false", ["traps"]],
  ["links", "minds capital letters", "address.toLowerCase()", "address", ["own-pages"]],
  ["links", "any address with //", 'if (text.indexOf("https://") !== 0) {\n    return false;\n  }\n  const host = hostOf(text);', 'const host = hostOf("https://" + text.split("//")[1]);', ["traps"]],
  ["links", "no other host of the shop", 'host === shop || host.slice(-(shop.length + 1)) === "." + shop', "host === shop", ["own-pages"]],
  ["privacy", "shares the card", "    city: customer.city,", "    city: customer.city,\n    card: customer.card,", ["right-fields"]],
  ["privacy", "full email", 'customer.email.slice(0, 1) + "***" + customer.email.slice(at)', "customer.email", ["right-fields"]],
  ["privacy", "changes the shop's file", '  const at = customer.email.indexOf("@");', '  const at = customer.email.indexOf("@");\n  customer.card = "";', ["file-kept"]],
  ["speed", "no memory", "known[id] === undefined", "true", ["one-load"]],
  ["speed", "loads the whole shop", "const known = {};", 'const known = {};\nfor (const id of ["L1", "S2", "T3", "B4", "D5"]) {\n  known[id] = loadProduct(id);\n}', ["one-load"]],
  ["speed", "each product shown once", "for (const order of ordersOfTheDay()) {", "for (const order of ordersOfTheDay()) {\n  if (known[order.id] !== undefined) {\n    continue;\n  }", ["orders-shown", "one-load"]],
  ["lists", "one list only", "[[12, 9, 30], 9], [[5, 8], 5], [[40, 31, 22], 22], [[10, 9], 9], [[250, 180, 900], 180], [[7], 7], [[], null]", "[[12, 9, 30], 9]", ["special-lists"]],
  ["lists", "forgets the empty list", ", [[], null]", "", ["special-lists"]],
  ["lists", "forgets high prices", ", [[250, 180, 900], 180]", "", ["special-lists"]],
  ["lists", "never looks at the list", "JSON.stringify(prices) !== before", "false", ["list-kept"]],
  ["lists", "looks at the list too late", "const before = JSON.stringify(prices);\n    if (cheapest(prices) !== one[1]) {", "const answer = cheapest(prices);\n    const before = JSON.stringify(prices);\n    if (answer !== one[1]) {", ["list-kept"]],
  ["lists", "refuses everything", "  return true;\n}", "  return false;\n}", ["plain-mistakes", "special-lists", "list-kept"]],
  ["back", "forgets the two signs", ' || next.slice(0, 2) === "//"', "", ["other-sites"]],
  ["back", "accepts any sign", "allowed.indexOf(letter) === -1", "false", ["other-sites", "strange-text"]],
  ["back", "accepts what does not start with /", 'next.slice(0, 1) !== "/" || ', "", ["strange-text"]],
  ["back", "forgets a missing page", 'typeof next !== "string"', "false", ["strange-text"]],
  ["back", "gives small letters", "  return next;\n}", "  return next.toLowerCase();\n}", ["own-pages"]],
  ["back", "forgets capital letters", "of next.toLowerCase()", "of next", ["own-pages"]],
  ["back", "repairs instead of refusing", "  if (next.slice(0, 1)", '  next = next.trim();\n  if (next.slice(0, 1)', ["strange-text"]],
  ["reviews", "forgets the name", "escapeText(review.name)", "review.name", ["name-closed", "once"]],
  ["reviews", "forgets the text", "escapeText(review.text)", "review.text", ["no-tag", "once"]],
  ["reviews", "& at the end", '    .replaceAll("&", "&amp;")\n    .replaceAll("<", "&lt;")\n    .replaceAll(">", "&gt;")\n    .replaceAll("\\"", "&quot;");', '    .replaceAll("<", "&lt;")\n    .replaceAll(">", "&gt;")\n    .replaceAll("\\"", "&quot;")\n    .replaceAll("&", "&amp;");', ["no-tag", "name-closed", "once"]],
  ["reviews", "forgets &", '    .replaceAll("&", "&amp;")\n', "", ["once"]],
  ["reviews", "forgets the quote", '\n    .replaceAll("\\"", "&quot;")', "", ["name-closed"]],
  ["reviews", "only the first <", 'replaceAll("<"', 'replace("<"', ["no-tag"]],
  ["reviews", "forgets >", '\n    .replaceAll(">", "&gt;")', "", ["no-tag", "name-closed"]],
  ["reviews", "removes script only", 'text\n    .replaceAll("&", "&amp;")', 'text.replaceAll("script", "")\n    .replaceAll("&", "&amp;")', ["no-tag"]],
  ["online", "forgets the folder of the page", "  parts.pop();\n  if", "  parts = [];\n  if", ["fine", "missing"]],
  ["online", "keeps the name of the page", "  parts.pop();\n  if", "  if", ["fine"]],
  ["online", "the top of the site is not known", 'path.startsWith("/")', "false", ["fine"]],
  ["online", ".. is a name", 'name === ".."', "false", ["fine"]],
  ["online", "a folder is not a page", 'path.endsWith("/")', "false", ["fine"]],
  ["online", "keeps what follows the #", 'link.split("#")[0]', "link", ["fine"]],
  ["online", "other sites are files", 'link.startsWith("https://") || link.startsWith("http://") || ', "", ["fine"]],
  ["online", "capitals make no difference", "files.includes(wanted)", "files.some((file) => file.toLowerCase() === wanted.toLowerCase())", ["letters"]],
  ["online", "says not there for a capital", 'return "capital letters"', 'return "not there"', ["letters"]],
  ["online", "only the capitals of the link", "file.toLowerCase() === wanted", "file === wanted", ["letters"]],
  ["online", "only file:", ' || link.includes("\\\\")', "", ["computer"]],
  ["online", "only the other bar", 'link.startsWith("file:") || ', "", ["computer"]],
  ["online", "everything is fine", 'return "not there"', 'return ""', ["missing"]],
  ["site", "every address is a link", 'start.startsWith("https://") || start.startsWith("http://")', "true", ["no-code"]],
  ["site", "a list of the forbidden", 'start.startsWith("https://") || start.startsWith("http://")', '!start.startsWith("javascript:")', ["no-code"]],
  ["site", "https:// anywhere", 'start.startsWith("https://")', 'start.includes("https://")', ["no-code"]],
  ["site", "http refused", ' || start.startsWith("http://")', "", ["links"]],
  ["site", "only http", 'start.startsWith("https://") || start.startsWith("http://")', 'start.startsWith("http")', ["no-code"]],
  ["site", "small letters only", "const start = address.toLowerCase()", "const start = address", ["links"]],
  ["site", "the address in small letters", "escapeText(address)", "escapeText(start)", ["links"]],
  ["site", "keeps the spaces", "customer.address.trim()", "customer.address", ["links"]],
  ["site", "the address is not escaped", "escapeText(address)", "address", ["links", "closed"]],
  ["site", "the name is not escaped", "escapeText(customer.name)", "customer.name", ["closed"]],
  ["site", "forgets the quote", '\n    .replaceAll("\\"", "&quot;")', "", ["closed"]],
  ["draft", "never saves", '    store.setItem("draft", JSON.stringify({ text: review.value, day: today() }));\n', "", ["kept"]],
  ["draft", "forgets the day", "text: review.value, day: today()", "text: review.value, day: 0", ["kept", "refused"]],
  ["draft", "keeps an empty draft", '    store.removeItem("draft");\n  } else', '    store.setItem("draft", JSON.stringify({ text: "", day: today() }));\n  } else', ["kept"]],
  ["draft", "no message", '  message.textContent = "Your draft is back";\n', "", ["back"]],
  ["draft", "under 7 days only", "today() - draft.day <= 7", "today() - draft.day < 7", ["back"]],
  ["draft", "one day too many", "today() - draft.day <= 7", "today() - draft.day <= 8", ["refused"]],
  ["draft", "any day", ' || typeof draft.day !== "number"', "", ["refused"]],
  ["draft", "any text", 'typeof draft.text !== "string" || ', "", ["refused"]],
  ["draft", "the draft stays after sending", '  review.value = "";\n  store.removeItem("draft");\n', '  review.value = "";\n', ["cleaned"]],
  ["draft", "the field stays full", '  review.value = "";\n', "", ["cleaned"]],
  ["basket", "never saves", '    store.setItem("basket", JSON.stringify(basket));\n', "", ["each-change", "refused"]],
  ["basket", "saves the object itself", "JSON.stringify(basket)", "basket", ["each-change"]],
  ["basket", "saves one quantity", "JSON.stringify(basket)", "JSON.stringify({ lamp: basket.lamp })", ["each-change"]],
  ["basket", "another name", 'store.setItem("basket"', 'store.setItem("Basket"', ["each-change"]],
  ["basket", "null breaks the page", ' || data === null', "", ["comes-back", "each-change", "damaged"]],
  ["basket", "takes a text for a number", 'typeof value === "number" && ', "", ["damaged"]],
  ["basket", "half a box", "value % 1 === 0 && ", "", ["damaged"]],
  ["basket", "less than zero", " && value >= 0", "", ["damaged"]],
  ["basket", "one bad quantity empties all", "return { lamp: quantity(data.lamp), box: quantity(data.box) };", "return quantity(data.lamp) === data.lamp && quantity(data.box) === data.box ? data : { lamp: 0, box: 0 };", ["damaged"]],
  ["basket", "a full memory cancels the click", 'show(" (not saved)");', 'basket[name] = basket[name] - 1;\n    show(" (not saved)");', ["refused"]],
  ["basket", "says nothing", 'show(" (not saved)");', 'show("");', ["refused"]],
  ["import", "asks again for unknown ids", "known[id] === undefined", "!known[id]", ["fast"]],
  ["import", "loads before the format", "    const line = lines[i];", "    const line = lines[i];\n    if (line && line.id) {\n      productOf(line.id);\n    }", ["fast"]],
  ["import", "lines counted from 0", 'addLine(refused, "Line " + (i + 1) + ": wrong format")', 'addLine(refused, "Line " + i + ": wrong format")', ["refused"]],
  ["import", "unit price only", "product.price * line.quantity", "product.price", ["accepted"]],
  ["import", "full emails", "hideEmail(line.email)", "line.email", ["accepted", "private"]],
  ["import", "crash on a broken file", "return Array.isArray(data) ? data : null;", "return data;", ["broken-file"]],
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

test("a field nobody expected must not leak: copying then deleting fails", async () => {
  const copy = 'function forSupport(customer) {\n  const shared = JSON.parse(JSON.stringify(customer));\n  shared.card = undefined;\n  shared.email = customer.email.slice(0, 1) + "***" + customer.email.slice(customer.email.indexOf("@"));\n  return JSON.parse(JSON.stringify(shared));\n}';
  for (const seed of SEEDS) assert.deepEqual(failed(await grade(item("privacy"), seed, copy)), ["nothing-more"]);
});

test("other correct ways of writing the code pass", async () => {
  const alternatives = [
    ["checks", "const check = function (price) { return price(0) === 0 && price(1) === 5 && price(49) === 5 && price(50) === 0 && price(500) === 0; };"],
    ["lists", `function check(cheapest) {
  for (const prices of [[3, 1, 2], [1, 2, 3], [3, 2, 1], [9, 10], [10, 9, 100], [500], [700, 600], []]) {
    const copy = prices.slice();
    let low = null;
    for (const p of copy) { if (low === null || p < low) { low = p; } }
    if (cheapest(prices) !== low) { return false; }
    if (prices.join() !== copy.join()) { return false; }
  }
  return true;
}`],
    ["back", `const signs = "/-_?=&.#";
const isPlain = (c) => (c >= "a" && c <= "z") || (c >= "A" && c <= "Z") || (c >= "0" && c <= "9") || signs.includes(c);
const pageAfter = (next) => next !== null && next[0] === "/" && next[1] !== "/" && next.split("").every(isPlain) ? next : "/";`],
    ["links", `function canOpen(address) {
  const parts = address.toLowerCase().split("/");
  if (parts[0] !== "https:" || parts[1] !== "") { return false; }
  const host = parts[2].split("?")[0].split("#")[0];
  const names = host.split(".");
  if (host.indexOf("@") !== -1 || host.indexOf("\\\\") !== -1) { return false; }
  return names.slice(-2).join(".") === "harborpine.example";
}`],
    ["reviews", `const signs = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
function safe(text) {
  let out = "";
  for (const letter of text) { out += signs[letter] || letter; }
  return out;
}
const reviewHtml = (r) => '<p title="' + safe(r.name) + '">' + safe(r.text) + "</p>";`],
    ["reviews", `const safe = (text) => text.split("&").join("&amp;").split("<").join("&lt;").split(">").join("&gt;").split('"').join("&quot;");
function reviewHtml(review) {
  return \`<p title="\${safe(review.name)}">\${safe(review.text)}</p>\`;
}`],
    ["online", `function problem(files, page, link) {
  if (["https://", "http://", "#"].some((start) => link.startsWith(start))) return "";
  if (link.includes("\\\\") || link.slice(0, 5) === "file:") return "only on your computer";
  let path = link.slice(0, 1) === "/" ? link.slice(1) : page.slice(0, page.lastIndexOf("/") + 1) + link;
  if (path.includes("#")) path = path.slice(0, path.indexOf("#"));
  if (path === "" || path.endsWith("/")) path = path + "index.html";
  const steps = [];
  path.split("/").forEach((step) => { if (step === "..") steps.pop(); else steps.push(step); });
  const found = files.find((file) => file.toLowerCase() === steps.join("/").toLowerCase());
  return files.includes(steps.join("/")) ? "" : found ? "capital letters" : "not there";
}`],
    ["site", `const safe = (text) => text.split("&").join("&amp;").split("<").join("&lt;").split(">").join("&gt;").split('"').join("&quot;");
function linkHtml(person) {
  const link = person.address.trim();
  const good = ["http://", "https://"].some((begin) => link.slice(0, begin.length).toLowerCase() === begin);
  return good ? '<a href="' + safe(link) + '" rel="ugc">' + safe(person.name) + "</a>" : "<span>" + safe(person.name) + "</span>";
}`],
    ["draft", `const store = openStore(), field = document.querySelector("#review"), say = (words) => { document.querySelector("#status").textContent = words; };
let old = null;
try { old = JSON.parse(store.getItem("draft")); } catch (e) { old = null; }
const good = old && typeof old.text === "string" && Number.isInteger(old.day) && old.day + 7 >= today();
if (good) { field.value = old.text; say("Your draft is back"); }
field.addEventListener("input", (event) => {
  store.removeItem("draft");
  if (event.target.value.trim()) { store.setItem("draft", JSON.stringify({ day: today(), text: event.target.value })); }
});
document.querySelector("#form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (field.value.trim().length === 0) { return say("Write your review first"); }
  field.value = "";
  store.removeItem("draft");
  say("Thank you for your review");
});`],
    ["basket", `const store = openStore();
let basket = { lamp: 0, box: 0 };
try { basket = Object.assign(basket, JSON.parse(store.getItem("basket"))); } catch (e) { basket = { lamp: 0, box: 0 }; }
for (const name of ["lamp", "box"]) { if (!Number.isInteger(basket[name]) || basket[name] < 0) { basket[name] = 0; } }
function save(mustSay) {
  let end = "";
  try { store.setItem("basket", JSON.stringify({ box: basket.box, lamp: basket.lamp })); } catch (e) { end = mustSay ? " (not saved)" : ""; }
  document.getElementById("status").textContent = \`Lamps: \${basket.lamp}, boxes: \${basket.box}\` + end;
}
document.getElementById("addLamp").addEventListener("click", () => { basket.lamp++; save(true); });
document.getElementById("addBox").addEventListener("click", () => { basket.box++; save(true); });
save(false);`],
    ["speed", `const orders = ordersOfTheDay();
const products = {};
orders.forEach(function (order) { products[order.id] = products[order.id] || loadProduct(order.id); });
document.getElementById("orders").replaceChildren();
orders.map(function (order) {
  const li = document.createElement("li");
  li.append(products[order.id].name, " x", order.quantity);
  document.getElementById("orders").appendChild(li);
  return li;
});`],
  ];
  for (const [name, code] of alternatives) for (const seed of SEEDS) assert.deepEqual(failed(await grade(item(name), seed, code)), [], name);
});

test("the shop's code gives no expected value and keeps the learner's line numbers", async () => {
  const code = item("checks").starter;
  const joined = C.withHarness(code, item("checks").harness(item("checks").given));
  assert.ok(joined.startsWith(code));
  assert.equal(C.withHarness(code, undefined), code);
  // The learner's page must not say which versions are right.
  assert.doesNotMatch(joined, /good|expected|solution/);
  const broken = (await runner.evaluateForm({ code: C.withHarness("function check() {\n  return document.querySelector(\"#nothing\").value;\n}", item("checks").harness(["plain"])), document: item("checks").document, actions: [], observeIds: [] })).result;
  assert.equal(broken.error.line, 2);
});

test("a review escaped with regular expressions: refused, with the method that works", async () => {
  const { jsHelp } = await import("./js-help.mjs");
  const code = 'function reviewHtml(r) {\n  return r.text.replace(/</g, "&lt;");\n}', exercise = item("reviews"), [scenario] = C.buildFormsPlan(exercise, 1);
  const { result } = await runner.evaluateForm({ code: C.withHarness(code, scenario.append), document: exercise.document, actions: [], observeIds: scenario.observeIds });
  assert.match(jsHelp(code, result.validation), /text\.replaceAll\("a", "b"\)/);
});
