// ATLAS Module 8: measure visitors, with their agreement, and compare two versions.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import * as P from "./forms-protocol.mjs";
import * as S from "./forms-storage.mjs";
import { MEASURE_ITEMS, MEASURE_SKILLS } from "./measure-curriculum.mjs";

const runner = await createNodeFormsRunner();
const item = (name) => C.getFormsItem("atlas.forms-measure-" + name);
const SEEDS = [0, 1, 7919, 123456789, 0xffffffff];

// null when the program could not run at all: the function to write is missing.
async function grade(exercise, seed, code) {
  const observations = [];
  for (const scenario of C.buildFormsPlan(exercise, seed)) {
    const answer = await runner.evaluateForm({ code: C.withHarness(code, scenario.append), document: scenario.document ?? exercise.document, actions: scenario.actions, observeIds: scenario.observeIds });
    assert.equal(answer.type, "result", answer.reason);
    if (answer.result.status === "out_of_scope") {
      assert.match(answer.result.validation.message, /^Global identifier "(campaignLink|sourceReport)"/);
      return null;
    }
    observations.push(C.observeFormsResult(scenario, answer.result));
  }
  return C.gradeForms(exercise, seed, observations);
}
const failed = (g) => g.checks.filter((c) => !c.passed).map((c) => c.id);

// Frozen once published: any difference needs a new version, not a new value here.
const FINGERPRINTS = {
  "atlas.forms-measure-consent@1": "d8a43330db9fee91af0023aa57e39f63",
  "atlas.forms-measure-events@1": "fe75fb2f0594c84d9c0088a28c1f27a3",
  // Funnel, split and report moved two ranks (D-169); with their old rank they are still efdddbaa…, e193cf5c… and 83ad02b3….
  "atlas.forms-measure-form@1": "a7b33741fe0bc13a6f754b614e5c3f9c",
  "atlas.forms-measure-funnel@1": "d52a0c507553ddd478b8b7292cf9d570",
  "atlas.forms-measure-links@1": "8a39390f57424a55419dcd949d93e181",
  "atlas.forms-measure-purposes@1": "838cf999368d99f24dc5344af47ce5f7",
  "atlas.forms-measure-report@1": "c49056e02317493ba8f586eb131aef0f",
  "atlas.forms-measure-sources@1": "faeac8e3d58595b9a40379af83c1176f",
  "atlas.forms-measure-split@1": "4aa3b06604a20eb46181a1908b2953bb",
};
function fingerprint(exercise) {
  const { solution, solutionNote, hints, concept, example, ...frozen } = exercise;
  const facts = { ...frozen, model: undefined, scenarios: undefined, harness: undefined, plans: SEEDS.map((seed) => C.buildFormsPlan(exercise, seed)) };
  return createHash("sha256").update(JSON.stringify(facts, (_, v) => (v === undefined ? null : v))).digest("hex").slice(0, 32);
}
test("published exercises are frozen: v1 fingerprints", () => {
  assert.deepEqual(Object.fromEntries(MEASURE_ITEMS.map((i) => [`${i.id}@${i.version}`, fingerprint(i)])), FINGERPRINTS);
});

test("every exercise is well formed, and every skill can be proven", () => {
  const covered = new Set();
  assert.equal(new Set(C.FORMS_ALL_ITEMS.map((i) => i.id)).size, C.FORMS_ALL_ITEMS.length);
  for (const i of MEASURE_ITEMS) {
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
  assert.deepEqual([...covered].sort(), Object.keys(MEASURE_SKILLS).sort());
});

test("every solution passes, every starter earns nothing", async () => {
  for (const i of MEASURE_ITEMS) for (const seed of SEEDS) {
    assert.deepEqual(failed(await grade(i, seed, i.solution)), [], `${i.id} seed ${seed}`);
    for (const code of [i.starter, ""]) {
      const g = await grade(i, seed, code);
      if (g || code) assert.deepEqual(failed(g), Object.keys(i.checks), `${i.id} seed ${seed}`);
    }
  }
});

// [exercise, mistake, text in the solution, replacement, checks that must fail]
const MUTANTS = [
  ["events", "never says that the page opened", 'record("page_opened", {});', "", ["opened-once"]],
  ["events", "says it opened at each addition", '  record("added"', '  record("page_opened", {});\n  record("added"', ["adds-recorded"]],
  ["events", "quantity as text", "quantity: count", "quantity: quantity.value", ["adds-recorded", "order-size"]],
  ["events", "records the basket instead of the addition", "quantity: count", "quantity: basket", ["adds-recorded", "order-size"]],
  ["events", "counts refused additions", "  if (count < 1", '  record("added", { quantity: count });\n  if (count < 1', ["refusals-ignored"]],
  ["events", "counts refused orders", "  if (basket === 0) {", '  if (basket === 0) {\n    record("ordered", { quantity: 0 });', ["refusals-ignored"]],
  ["events", "empties the basket too early", '  record("ordered", { quantity: basket });\n  basket = 0;', '  basket = 0;\n  record("ordered", { quantity: basket });', ["order-size"]],
  ["consent", "records before the choice", 'choice === "yes"', 'choice !== "no"', ["waits-for-choice"]],
  ["consent", "loses what came before", "    waiting.push(name);", "", ["accept-sends"]],
  ["consent", "sends the old events twice", '    record(name, {});\n  }\n  waiting = [];', "    record(name, {});\n  }", ["accept-sends"]],
  ["consent", "remembers during a refusal", 'choice === "none"', 'choice !== "yes"', ["mind-changed"]],
  ["consent", "keeps the old events after a refusal", `  message.textContent = "Nothing is measured.";\n  waiting = [];`, `  message.textContent = "Nothing is measured.";`, ["mind-changed"]],
  ["consent", "a refusal is final", 'choice = "yes";', 'choice = choice === "no" ? "no" : "yes";', ["mind-changed"]],
  ["consent", "a refusal after a yes is ignored", 'choice = "no";', 'choice = choice === "yes" ? "yes" : "no";', ["mind-changed"]],
  ["consent", "does not ask", 'message.textContent = "May we measure your visit?";', "", ["waits-for-choice"]],
  ["form", "starts at each letter", "    started = true;\n", "", ["started-once"]],
  ["form", "only listens to the first field", 'email.addEventListener("input", start);\n', "", ["started-once"]],
  ["form", "starts when the page opens", "let started = false;", 'let started = true;\nrecord("form_started", {});', ["refusals-named"]],
  ["form", "records what was typed", '{ field: "email" }', "{ field: email.value }", ["refusals-named"]],
  ["form", "one name for both fields", '{ field: "email" }', '{ field: "person" }', ["refusals-named"]],
  ["form", "adds the email to the event", 'record("form_sent", {});', 'record("form_sent", { email: email.value });', ["sent-counted"]],
  ["form", "counts clicks as sent", 'join.addEventListener("click", function () {\n', 'join.addEventListener("click", function () {\n  record("form_sent", {});\n', ["refusals-named", "sent-counted"]],
  ["purposes", "reads the boxes when measuring", "  if (mayCount) {\n    record", "  if (statistics.checked) {\n    record", ["nothing-by-default"]],
  ["purposes", "yes by default", "let mayCount = false;", "let mayCount = true;", ["nothing-by-default"]],
  ["purposes", "one yes for everything", "mayAdvertise = adverts.checked;", "mayAdvertise = statistics.checked;", ["each-use"]],
  ["purposes", "loses the second use", '  }\n  if (mayAdvertise) {\n    record', '  } else if (mayAdvertise) {\n    record', ["each-use"]],
  ["purposes", "leaves the boxes ticked", "  statistics.checked = false;\n  adverts.checked = false;\n", "", ["refuse-all"]],
  ["purposes", "refusal only on the screen", "  mayCount = false;\n  mayAdvertise = false;\n  say();", '  message.textContent = "Everything is refused.";', ["refuse-all"]],
  ["purposes", "does not ask", 'message.textContent = "Choose what we may do.";', "", ["nothing-by-default"]],
  ["funnel", "counts events, not people", " && people.indexOf(event.visitor) === -1", "", ["people-once"]],
  ["funnel", "order rate from all visitors", "rate(ordered, added)", "rate(ordered, seen)", ["people-once", "rates-right"]],
  ["funnel", "cuts instead of rounding", "Math.round(", "Math.floor(", ["rates-right"]],
  ["funnel", "divides by zero", "before === 0 ? 0 : ", "", ["nobody"]],
  ["funnel", "wrong step when equal", "orderedRate < addedRate", "orderedRate <= addedRate", ["advice-right", "nobody"]],
  ["funnel", "always the same advice", "orderedRate < addedRate", "false", ["advice-right"]],
  ["funnel", "advice for an empty shop", "seen === 0", "false", ["nobody"]],
  ["split", "versions swapped", '? "A" : "B"', '? "B" : "A"', ["same-version", "seen-once", "ordered-once"]],
  ["split", "one version, then the other", "return visitor % 2 === 0", "return seen.length % 2 === 0", ["same-version"]],
  ["split", "counts visits", "seen.indexOf(visitor) === -1", "true", ["seen-once"]],
  ["split", "counts clicks", "ordered.indexOf(current) !== -1", "false", ["ordered-once"]],
  ["split", "forgets who ordered", "  current = visitor;\n", "  current = visitor;\n  ordered.pop();\n", ["ordered-once"]],
  ["split", "a click without a visitor", "current === null || ", "", ["ordered-once"]],
  ["sources", "capitals stay", ".toLowerCase()", "", ["one-line"]],
  ["sources", "_ stays", '.replaceAll("_", "-")', "", ["one-line"]],
  ["sources", "only the first +", '.replaceAll("+", "-")', '.replace("+", "-")', ["one-line"]],
  ["sources", "%20 stays", '.replaceAll("%20", "-")', "", ["one-line"]],
  ["sources", "reads after the #", 'address.split("#")[0]', "address", ["right-value"]],
  ["sources", "a name that looks like it", 'part.startsWith("utm_source=")', 'part.includes("utm_source=")', ["right-value"]],
  ["sources", "without the =", 'part.startsWith("utm_source=")', 'part.startsWith("utm_source")', ["right-value"]],
  ["sources", "an empty name", ' || "unknown"', "", ["unknown-shown"]],
  ["sources", "hides the unknown", "    const source = sourceOf(visit.address);\n", '    const source = sourceOf(visit.address);\n    if (source === "unknown") {\n      continue;\n    }\n', ["unknown-shown"]],
  ["sources", "each visit is an order", "visit.paid > 0", "visit.paid >= 0", ["figures"]],
  ["sources", "the smallest first", "b.sales - a.sales", "a.sales - b.sales", ["figures"]],
  ["sources", "equal sales in any order", " || a.visits - b.visits", "", ["figures"]],
  ["sources", "the most visits first", "a.visits - b.visits", "b.visits - a.visits", ["figures"]],
  ["links", "capitals stay", ".trim().toLowerCase()", ".trim()", ["one-name"]],
  ["links", "spaces at the ends stay", "text.trim()", "text", ["one-name"]],
  ["links", "_ stays", ' || letter === "_"', "", ["one-name"]],
  ["links", "two hyphens for two spaces", 'name.slice(-1) === "-"', "false", ["one-name"]],
  ["links", "always ?", 'before.indexOf("?") === -1 ? "?" : "&"', '"?"', ["address-kept"]],
  ["links", "always &", 'before.indexOf("?") === -1 ? "?" : "&"', '"&"', ["one-name", "address-kept", "no-person"]],
  ["links", "after the #", 'const hash = address.indexOf("#");', "const hash = -1;", ["address-kept"]],
  ["links", "loses what follows the #", " + after;", ";", ["address-kept"]],
  ["links", "a ? after the # counts", 'before.indexOf("?")', 'address.indexOf("?")', ["address-kept"]],
  ["links", "accepts any name", "!names.every(isAllowed)", "false", ["no-person"]],
  ["links", "looks at one name only", "!names.every(isAllowed)", "!isAllowed(names[2])", ["no-person"]],
  ["links", "accepts an empty name", 'return name !== "";', "return true;", ["no-person"]],
  ["links", "refuses only the @", "allowed.indexOf(letter) === -1", 'letter === "@"', ["no-person"]],
  ["links", "removes the strange signs", "  const names = [clean(source), clean(medium), clean(campaign)];", '  const names = [source, medium, campaign].map((n) => clean(n).split("").filter((l) => allowed.indexOf(l) !== -1).join(""));', ["no-person"]],
  ["links", "another order", '"utm_source=" + names[0] + "&utm_medium=" + names[1]', '"utm_medium=" + names[1] + "&utm_source=" + names[0]', ["one-name"]],
  ["report", "counts the staff", "visit.staff || ", "", ["clean-count"]],
  ["report", "counts rows", "people.indexOf(visit.visitor) === -1", "true", ["clean-count"]],
  ["report", "counts orders, not buyers", " && buyers.indexOf(visit.visitor) === -1", "", ["clean-count"]],
  ["report", "believes the first row only", "    if (visit.ordered && buyers", "    if (visit.ordered && people[people.length - 1] === visit.visitor && visits[visits.indexOf(visit) - 1] !== undefined && visits[visits.indexOf(visit) - 1].visitor !== visit.visitor && buyers", ["clean-count"]],
  ["report", "divides by zero", "people.length === 0 ? 0 : ", "", ["clean-count"]],
  ["report", "looks at version A only", " || b.people < minimum", "", ["too-early"]],
  ["report", "looks at version B only", "a.people < minimum || ", "", ["too-early"]],
  ["report", "adds both versions", "a.people < minimum || b.people < minimum", "a.people + b.people < minimum", ["too-early"]],
  ["report", "one visitor too many", "a.people < minimum", "a.people <= minimum", ["decision-right", "needed-field"]],
  ["report", "any difference is enough", "Math.abs(gap) < 2", "gap === 0", ["too-close"]],
  ["report", "a lower B is never clear", "Math.abs(gap) < 2", "gap < 2", ["decision-right"]],
  ["report", "difference with its sign", "Math.abs(gap).toFixed(1) + \" points lower", "gap.toFixed(1) + \" points lower", ["decision-right"]],
  ["report", "never updates", 'needed.addEventListener("input", update);', "", ["needed-field"]],
  ["report", "accepts any number", "minimum < 1 || minimum % 1 !== 0", "false", ["needed-field"]],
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
    ["form", `const field = (id) => document.getElementById(id);
let count = 0;
const once = () => { count += 1; if (count === 1) { record("form_started", {}); } };
["person", "email"].forEach((id) => field(id).addEventListener("input", once));
const refuse = (id, text) => { field("status").textContent = text; record("form_refused", { field: id }); };
field("join").addEventListener("click", () => {
  if (field("person").value.trim().length === 0) { refuse("person", "Enter your first name."); }
  else if (field("email").value.indexOf("@") < 0) { refuse("email", "This email has no @."); }
  else { field("status").textContent = "Welcome!"; record("form_sent", {}); field("join").disabled = true; }
});`],
    ["purposes", `const names = ["statistics", "adverts"];
let accepted = [];
const box = (name) => document.getElementById(name);
const say = (text) => { document.getElementById("status").textContent = text; };
const save = () => { accepted = names.filter((n) => box(n).checked); say(accepted.length > 0 ? "Saved: " + accepted.join(" and ") : "Everything is refused."); };
say("Choose what we may do.");
document.getElementById("save").addEventListener("click", save);
document.getElementById("none").addEventListener("click", () => { names.forEach((n) => { box(n).checked = false; }); save(); });
document.getElementById("look").addEventListener("click", () => { for (const purpose of accepted) { record("looked", { purpose }); } });`],
    // Cut into words instead of reading letters.
    ["sources", `const sourceReport = (visits) => {
  const names = [], rows = [];
  visits.forEach((v) => {
    const values = (v.address.split("#")[0].split("?")[1] || "").split("&").map((p) => p.split("="));
    const mine = values.filter((p) => p[0] === "utm_source" && p[1]);
    const name = mine.length ? mine[0][1].split("%20").join("-").split("+").join("-").split("_").join("-").toLowerCase() : "unknown";
    if (names.indexOf(name) === -1) { names.push(name); rows.push({ source: name, visits: 0, orders: 0, sales: 0 }); }
    const row = rows[names.indexOf(name)];
    row.visits += 1;
    row.orders += v.paid ? 1 : 0;
    row.sales += v.paid;
  });
  rows.sort((a, b) => (a.sales === b.sales ? a.visits - b.visits : b.sales - a.sales));
  return rows;
};`],
    ["links", `const words = (t) => t.toLowerCase().split("_").join(" ").split(" ").filter((w) => w !== "").join("-");
const bad = (t) => t === "" || t.split("").some((c) => !((c >= "a" && c <= "z") || (c >= "0" && c <= "9") || c === "-"));
const campaignLink = (address, source, medium, campaign) => {
  const names = [source, medium, campaign].map(words);
  if (names.some(bad)) { return ""; }
  const parts = address.split("#"), start = parts[0];
  const query = ["source", "medium", "campaign"].map((k, i) => \`utm_\${k}=\${names[i]}\`).join("&");
  return start + (start.includes("?") ? "&" : "?") + query + (parts.length > 1 ? "#" + parts.slice(1).join("#") : "");
};`],
    // Details in another variable, record before the message.
    ["consent", `const say = function (text) { document.getElementById("status").textContent = text; };
let allowed = null, kept = [];
const measure = function (name) { if (allowed) { record(name); } else if (allowed === null) { kept = kept.concat(name); } };
[["look", "looked"], ["order", "ordered"]].forEach(function (pair) { document.getElementById(pair[0]).addEventListener("click", function () { measure(pair[1]); }); });
const choose = function (answer) { return function () { allowed = answer; if (answer) { kept.forEach(function (n) { record(n); }); } kept = []; say(answer ? "Thank you. Your visit is measured." : "Nothing is measured."); }; };
document.getElementById("accept").addEventListener("click", choose(true));
document.getElementById("refuse").addEventListener("click", choose(false));
say("May we measure your visit?");`],
    // An object as a set, one pass over the events.
    ["funnel", `const known = {}, n = { seen: 0, added: 0, ordered: 0 };
readEvents().forEach(function (e) { const k = e.step + "/" + e.visitor; if (!known[k]) { known[k] = true; n[e.step] += 1; } });
const pc = function (x, y) { return y ? Math.round(x * 100 / y) : 0; };
const a = pc(n.added, n.seen), o = pc(n.ordered, n.added);
["Seen: " + n.seen, "Added: " + n.added + " (" + a + "%)", "Ordered: " + n.ordered + " (" + o + "%)"].forEach(function (t) { const li = document.createElement("li"); li.textContent = t; document.querySelector("#steps").append(li); });
document.querySelector("#status").textContent = !n.seen ? "No visitor yet." : "Look first at: " + (o < a ? "Ordered" : "Added");`],
    ["split", `const done = {};
let who = null;
const v = function () { return ["A", "B"][who % 2]; };
const first = function (name) { if (!done[name + who]) { done[name + who] = true; record(name, { version: v() }); } };
onVisitor(function (n) { who = n; document.querySelector("#order").textContent = { A: "Order now", B: "Get my lamp" }[v()]; first("seen"); });
document.querySelector("#order").addEventListener("click", function () { if (who !== null) { first("ordered"); } });`],
  ];
  for (const [name, code] of alternatives) for (const seed of SEEDS) assert.deepEqual(failed(await grade(item(name), seed, code)), [], name);
});

test("the shop's code fits and says nothing of the expected page", () => {
  for (const i of MEASURE_ITEMS) for (const seed of SEEDS) for (const s of C.buildFormsPlan(i, seed)) {
    assert.ok(s.append.length <= 2000, `${i.id} ${s.append.length}`);
    assert.doesNotMatch(s.append, /#status|#steps|#results|#decision|Look first|Choose version|expected|solution/);
  }
});
