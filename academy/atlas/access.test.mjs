// ATLAS Module 10: keyboard, focus and announcements, and the page contract
// atlas-js-forms-access@1 that makes them testable.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import * as P from "./forms-protocol.mjs";
import * as S from "./forms-storage.mjs";
import { ACCESS_ITEMS, ACCESS_SKILLS } from "./access-curriculum.mjs";

const runner = await createNodeFormsRunner();
const SEEDS = [0, 1, 7919, 123456789, 0xffffffff];
const item = (name) => ACCESS_ITEMS.find((i) => i.id === `atlas.forms-access-${name}`);

async function observe(exercise, seed, code) {
  const observations = [];
  for (const scenario of C.buildFormsPlan(exercise, seed)) {
    const answer = await runner.evaluateForm({ code, document: scenario.document ?? exercise.document, actions: scenario.actions, observeIds: scenario.observeIds });
    assert.equal(answer.type, "result", answer.reason);
    assert.notEqual(answer.result.status, "out_of_scope", answer.result.validation?.message);
    observations.push(C.observeFormsResult(scenario, answer.result));
  }
  return observations;
}
const grade = async (exercise, seed, code) => C.gradeForms(exercise, seed, await observe(exercise, seed, code));
const failed = (g) => g.checks.filter((c) => !c.passed).map((c) => c.id);

// Frozen once published: any difference needs a new version, not a new value here.
const FINGERPRINTS = {
  // Basket, dialog and repair moved one rank (D-169); with their old rank they are still e40e2a04…, 08d171b1… and 874d6e12….
  "atlas.forms-access-basket@1": "9cc9f7043671db6371215d2b416d6870",
  "atlas.forms-access-dialog@1": "7ba8699542c44015d609d001aeb932a8",
  "atlas.forms-access-menu@1": "306f2bdbc781f7c072317765d86ac2be",
  "atlas.forms-access-repair@1": "00d20afafea5bbd1f6fbee9bd35c8acd",
  "atlas.forms-access-questions@1": "bdfccc0d23145bfca6dcbb058ad62bd8",
  "atlas.forms-access-removal@1": "7b0a02a0198a347d4e44a157b2308579",
  "atlas.forms-access-results@1": "2bad0c652e8bf26dc4bac9f31c3750d5",
  "atlas.forms-access-saved@1": "ecc0ad8b78273435ad7eec89a0dea742",
  "atlas.forms-access-tabs@1": "6bab97e96588f14a59e6ff19154412ef",
};
function fingerprint(exercise) {
  const { solution, solutionNote, hints, concept, example, ...frozen } = exercise;
  const facts = { ...frozen, model: undefined, scenarios: undefined, plans: SEEDS.map((seed) => C.buildFormsPlan(exercise, seed)) };
  return createHash("sha256").update(JSON.stringify(facts, (_, v) => (v === undefined ? null : v))).digest("hex").slice(0, 32);
}
test("published exercises are frozen: v1 fingerprints", () => {
  assert.deepEqual(Object.fromEntries(ACCESS_ITEMS.map((i) => [`${i.id}@${i.version}`, fingerprint(i)])), FINGERPRINTS);
});

test("every exercise is well formed, and every skill can be proven", () => {
  const covered = new Set();
  for (const i of ACCESS_ITEMS) {
    assert.ok(P.validateFormsDocument(i.document), i.id);
    assert.equal(i.document.contract, P.FORMS_ACCESS_CONTRACT);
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
        assert.ok(s.actions.every((a) => P.validateFormsAction(a, true, true)), s.id);
        assert.ok(s.see.length <= S.FORMS_STORAGE_LIMITS.seeKeys && s.observeIds.length <= P.FORMS_LIMITS.observeIds, s.id);
        assert.ok(s.expected.flat().every((v) => typeof v !== "string" || v.length < P.FORMS_LIMITS.valueChars), s.id);
        assert.ok(s.expected.some((step, n) => !s.untouched[n] || step.some((v, k) => v !== undefined && v !== s.untouched[n][k])), `${s.id} is not already satisfied by the untouched page`);
      }
    }
  }
  assert.deepEqual([...covered].sort(), Object.keys(ACCESS_SKILLS).sort());
});

test("every solution passes, every starter earns nothing, and the records can be stored", async () => {
  const data = S.createFormsData();
  for (const i of ACCESS_ITEMS) for (const seed of SEEDS) {
    const observations = await observe(i, seed, i.solution);
    assert.deepEqual(failed(C.gradeForms(i, seed, observations)), [], `${i.id} seed ${seed}`);
    S.saveFormsAttempt(data, { activityId: i.id, code: i.solution, seed, observations, at: "2026-12-25T10:00:00.000Z" });
    for (const code of [i.starter, ""]) {
      const g = await grade(i, seed, code);
      if (g || code) assert.deepEqual(failed(g), Object.keys(i.checks), `${i.id} seed ${seed}`);
    }
  }
  assert.ok(S.validateFormsData(data));
  assert.equal(S.formsEvidence(data, C.ACCESS_COURSE).passedItemIds.length, ACCESS_ITEMS.length);
});

// [exercise, mistake, text in the solution, replacement, checks that must fail]
const FOCUS = "buttons[Math.min(index, names.length - 1)].focus();";
const MUTANTS = [
  ["questions", "says nothing", '  item.button.setAttribute("aria-expanded", String(open));\n', "", ["state-said"]],
  ["questions", "says the opposite", "String(open)", "String(!open)", ["state-said"]],
  ["questions", "leaves the others open", "      setOpen(other, false);\n", "", ["one-open"]],
  ["questions", "reads the state too late", "    const open = item.answer.hidden;\n    for (const other of items) {\n      setOpen(other, false);\n    }\n", "    for (const other of items) {\n      setOpen(other, false);\n    }\n    const open = item.answer.hidden;\n", ["closes"]],
  ["questions", "updates only the clicked button", "      setOpen(other, false);\n", "      other.answer.hidden = true;\n", ["state-said"]],
  ["results", "speaks when the page opens", "draw();\n$", 'draw();\nfound.textContent = products.length + " products";\n', ["count-said"]],
  ["results", "says nothing", '    found.textContent = count + " products";\n', "", ["count-said"]],
  ["results", "forgets the singular", "count === 1", "false", ["count-said"]],
  ["results", "forgets zero", "count === 0", "false", ["count-said"]],
  ["results", "changes the name of the button", "  onlyStock = !onlyStock;\n", '  onlyStock = !onlyStock;\n  stock.textContent = onlyStock ? "Show all" : "In stock only";\n', ["state-said"]],
  ["results", "moves the focus to nowhere", "  onlyStock = !onlyStock;\n", "  onlyStock = !onlyStock;\n  stock.disabled = true;\n  stock.disabled = false;\n", ["count-said"]],
  ["results", "never switches back", "onlyStock = !onlyStock", "onlyStock = true", ["list-right", "state-said"]],
  ["removal", "loses the focus", FOCUS, "", ["focus-next", "focus-last"]],
  ["removal", "forgets the last line", "Math.min(index, names.length - 1)", "Math.min(index, names.length)", ["focus-last"]],
  ["removal", "always goes to the first line", FOCUS, "buttons[0].focus();", ["focus-last"]],
  ["removal", "always goes to the last line", FOCUS, "buttons[buttons.length - 1].focus();", ["focus-next"]],
  ["removal", "goes to the title each time", FOCUS, "title.focus();", ["focus-next", "focus-last"]],
  ["removal", "forgets the empty basket", "    title.focus();\n", "", ["focus-empty"]],
  ["removal", "gives every button the same name", '    button.setAttribute("aria-label", "Remove " + name);\n', "", ["names-clear"]],
  ["removal", "moves the focus before the page is drawn", "  draw();\n  news", "  if (buttons[index + 1]) { buttons[index + 1].focus(); }\n  draw();\n  return;\n  news", ["focus-next", "line-removed"]],
  ["tabs", "ignores the keys", 'event.key === "ArrowRight"', "false", ["arrows"]],
  ["tabs", "does not move the focus", "    tabs[next].focus();\n", "", ["arrows", "home-end"]],
  ["tabs", "stops at the end", "(selected + 1) % tabs.length", "Math.min(selected + 1, 2)", ["turns"]],
  ["tabs", "breaks at the start", "(selected - 1 + tabs.length) % tabs.length", "Math.max(selected - 1, 0)", ["turns"]],
  ["tabs", "leaves three stops", '    tab.setAttribute("tabindex", on ? "0" : "-1");\n', "", ["one-stop"]],
  ["tabs", "forgets the panels", "    panels[i].hidden = !on;\n", "", ["opens-first", "click-selects"]],
  ["tabs", "opens nothing", "select(0);\n", "", ["opens-first"]],
  ["tabs", "forgets Home", 'event.key === "Home"', "false", ["home-end"]],
  ["tabs", "counts Enter as an arrow on the click", "    select(i);\n", "    select((i + 1) % 3);\n", ["click-selects"]],
  ["menu", "gives the focus before showing", "  choices.hidden = false;\n  sort.setAttribute(\"aria-expanded\", \"true\");\n  move(0);", "  move(0);\n  choices.hidden = false;\n  sort.setAttribute(\"aria-expanded\", \"true\");", ["opens"]],
  ["menu", "does not say that it is open", '  sort.setAttribute("aria-expanded", "true");\n', "", ["opens", "arrows"]],
  ["menu", "opens with a click only", 'sort.addEventListener("keydown"', 'sort.addEventListener("input"', ["opens", "escape-closes"]],
  ["menu", "opens with any key", 'function (event) {\n  if (event.key === "ArrowDown") {\n    openMenu', "function (event) {\n  if (true) {\n    openMenu", ["opens"]],
  ["menu", "chooses while moving", "  lines[at].focus();\n", '  lines[at].focus();\n  sort.textContent = "Sort: " + lines[at].textContent;\n', ["opens", "arrows", "ends"]],
  ["menu", "stops at the last line", "(at + 1) % lines.length", "Math.min(at + 1, 3)", ["ends"]],
  ["menu", "breaks above the first line", "(at - 1 + lines.length) % lines.length", "Math.max(at - 1, 0)", ["ends"]],
  ["menu", "forgets End", 'event.key === "End"', "false", ["ends"]],
  ["menu", "Escape does nothing", 'event.key === "Escape"', "false", ["escape-closes"]],
  ["menu", "Escape chooses", '"Escape") {\n    closeMenu();', '"Escape") {\n    sort.textContent = "Sort: " + lines[at].textContent;\n    closeMenu();', ["escape-closes"]],
  ["menu", "loses the focus on closing", "  sort.focus();\n", "", ["escape-closes", "chooses"]],
  ["menu", "opens where it was left", "  move(0);\n}", "  move(at);\n}", ["escape-closes"]],
  ["menu", "stays open after a choice", "    closeMenu();\n  });\n}", "  });\n}", ["chooses"]],
  ["menu", "a second click does not close it", "  if (choices.hidden) {", "  if (true) {", ["chooses"]],
  ["dialog", "leaves the focus behind", "  keep.focus();\n", "", ["opens-safe"]],
  ["dialog", "puts the focus on the dangerous button", "  keep.focus();\n", "  yes.focus();\n", ["opens-safe"]],
  ["dialog", "asks for the focus before it shows the dialog", "  dialog.hidden = false;\n  keep.focus();\n", "  keep.focus();\n  dialog.hidden = false;\n", ["opens-safe"]],
  ["dialog", "loses the focus on closing", "  empty.focus();\n", "", ["keep-closes", "escape-closes"]],
  ["dialog", "ignores Escape", 'event.key === "Escape"', "false", ["escape-closes"]],
  ["dialog", "closes with any key", 'event.key === "Escape"', 'event.key !== "Escape"', ["escape-closes"]],
  ["dialog", "keeps the dialog open", "  basket.replaceChildren();\n  dialog.hidden = true;\n", "  basket.replaceChildren();\n", ["empties"]],
  ["dialog", "sends the focus to a disabled button", "  title.focus();\n", "  empty.focus();\n", ["empties"]],
  ["repair", "still disables the chosen colour", "    colour.button.setAttribute(", "    colour.button.disabled = colour === chosen;\n    colour.button.setAttribute(", ["focus-kept"]],
  ["repair", "says nothing before the first choice", "mark(null);\n", "", ["choice-said"]],
  ["repair", "does not announce the price", '  news.textContent = chosen.name + ": €" + chosen.price;\n', "", ["price-said"]],
  ["repair", "forgets the state of the guide", '  guideButton.setAttribute("aria-expanded", String(open));\n', "", ["guide-state", "guide-leaves"]],
  ["repair", "loses the focus with the guide", "  guideButton.focus();\n", "", ["guide-leaves"]],
  ["repair", "ignores Escape", 'event.key === "Escape"', "false", ["guide-leaves"]],
  ["repair", "breaks the class", 'colour.button.classList.toggle("chosen", colour === chosen);', "", ["choice-said"]],
  ["saved", "leaves the signs without a name", '    button.setAttribute("aria-label", "Remove " + product.name);\n', "", ["names-clear", "focus-next"]],
  ["saved", "gives every sign the same name", '"Remove " + product.name', '"Remove"', ["names-clear", "focus-next"]],
  ["saved", "replaces the sign by the name", '    button.textContent = "×";\n', '    button.textContent = "Remove " + product.name;\n', ["focus-next"]],
  ["saved", "loses the focus", "    buttons[Math.min(index, buttons.length - 1)].focus();\n", "", ["focus-next"]],
  ["saved", "always goes to the first line", "Math.min(index, buttons.length - 1)", "0", ["focus-next"]],
  ["saved", "forgets the last line", "    buttons[Math.min(index, buttons.length - 1)].focus();", "    if (buttons[index]) { buttons[index].focus(); }", ["focus-next"]],
  ["saved", "counts the hidden products", "  if (buttons.length === 0) {\n    title.focus();\n  } else {", "  if (products.length === 0) {\n    title.focus();\n  } else if (buttons.length > 0) {", ["focus-empty"]],
  ["saved", "forgets the empty list", "    title.focus();\n", "", ["focus-empty"]],
  ["saved", "does not say the state", '  filter.setAttribute("aria-pressed", String(onlyStock));\n', "", ["filter-said"]],
  ["saved", "still changes the name", "  draw();\n  news.textContent = countText();", '  filter.textContent = onlyStock ? "Show all" : "In stock only";\n  draw();\n  news.textContent = countText();', ["filter-said"]],
  ["saved", "says nothing after the filter", "  draw();\n  news.textContent = countText();", "  draw();", ["change-said"]],
  ["saved", "does not say what left", 'product.name + " removed. " + countText()', "countText()", ["change-said"]],
  ["saved", "speaks when the page opens", "  count.textContent = countText();", "  count.textContent = countText();\n  news.textContent = countText();", ["change-said"]],
  ["basket", "draws the products again", "  drawBasket();\n  news.textContent = product.name", "  drawBasket();\n  list.replaceChildren();\n  drawProducts();\n  news.textContent = product.name", ["add-said"]],
  ["basket", "adds a second line", "  if (line) {", "  if (false) {", ["basket-right"]],
  ["basket", "forgets the quantity in the total", "line.product.price * line.quantity", "line.product.price", ["basket-right"]],
  ["basket", "keeps the empty button", "  empty.hidden = basket.length === 0;\n", "  empty.hidden = false;\n", ["basket-right"]],
  ["basket", "loses the focus after Remove", "removeButtons[Math.min(index, basket.length - 1)].focus();", "", ["remove-focus"]],
  ["basket", "gives short names", '  button.setAttribute("aria-label", text + " " + name);\n', "", ["names-clear", "add-said"]],
  ["basket", "ignores Escape", 'event.key === "Escape"', "false", ["dialog-works"]],
  ["basket", "sends the focus to a hidden button", '  news.textContent = "Basket emptied.";\n  title.focus();\n', '  news.textContent = "Basket emptied.";\n  empty.focus();\n', ["dialog-works"]],
  ["basket", "forgets the delivery state", '  deliveryButton.setAttribute("aria-expanded", String(!delivery.hidden));\n', "", ["delivery-state"]],
];
// The project's products are drawn once by a loop: the first mutant needs a function.
const prepared = (code) => (code.includes("drawProducts();") ? code.replace("for (const product of products) {\n  const item", "function drawProducts() { for (const product of products) {\n  const item").replace("  list.append(item);\n}\n", "  list.append(item);\n} }\ndrawProducts();\n") : code);
test("plausible wrong programs fail the check that targets their mistake", async () => {
  for (const [name, label, from, to, expected] of MUTANTS) {
    const { solution } = item(name), end = from.endsWith("$");
    const text = end ? from.slice(0, -1) : from;
    assert.ok(end ? solution.endsWith(text) : solution.includes(text), `${name}, ${label}: no longer matches the solution`);
    const code = prepared(end ? solution.slice(0, -text.length) + to : solution.replace(text, () => to));
    for (const seed of SEEDS.slice(0, 3)) {
      const got = failed(await grade(item(name), seed, code));
      for (const check of expected) assert.ok(got.includes(check), `${name}, ${label}, seed ${seed}: ${check} should fail, got ${got}`);
    }
  }
});

test("the menu can be written another way", async () => {
  const code = `const get = (id) => document.getElementById(id);
const ids = ["cheap", "dear", "name", "recent"];
const show = (on) => { get("choices").hidden = !on; get("sort").setAttribute("aria-expanded", on ? "true" : "false"); get(on ? "cheap" : "sort").focus(); };
get("sort").addEventListener("click", () => show(get("choices").hidden));
get("sort").addEventListener("keydown", (event) => { if (event.key === "ArrowDown") { show(true); } });
get("choices").addEventListener("keydown", (event) => {
  const here = ids.indexOf(document.activeElement.id);
  const next = { ArrowDown: here === 3 ? 0 : here + 1, ArrowUp: here === 0 ? 3 : here - 1, Home: 0, End: 3 }[event.key];
  if (event.key === "Escape") { show(false); } else if (next !== undefined) { get(ids[next]).focus(); }
});
ids.forEach((id) => get(id).addEventListener("click", (event) => { get("sort").textContent = "Sort: " + event.target.textContent; show(false); }));`;
  for (const seed of SEEDS) assert.deepEqual(failed(await grade(item("menu"), seed, code)), [], `seed ${seed}`);
});

// ---- The page contract ---------------------------------------------------

const el = (tag, attrs = {}, ...children) => ({ type: "element", tag, attrs, children: children.map((c) => (typeof c === "string" ? { type: "text", text: c } : c)) });
const page = (contract, ...nodes) => ({ contract, nodes: [el("main", {}, ...nodes)] });
const button = (id, attrs = {}) => el("button", { id, type: "button", ...attrs }, id);
const key = (value) => ({ type: "key", target: null, value });
const click = (target) => ({ type: "click", target, value: null });
const run = async (code, { contract = P.FORMS_ACCESS_CONTRACT, nodes = [el("h2", { id: "title" }, "T"), button("a"), el("div", { id: "box" }, button("b")), button("c")], actions = [], observeIds = ["title", "a", "box", "b", "c"] } = {}) =>
  runner.evaluateForm({ code, document: page(contract, ...nodes), actions, observeIds });
const logs = (r) => r.result.console.map((line) => line.args.map((a) => a.value).join(" "));
const focusAt = (step) => step.readings.find((r) => r.focused)?.id ?? null;

test("focus: hidden, disabled and removed elements lose it and cannot take it", async () => {
  const box = 'const box = document.querySelector("#box");\nconst b = document.querySelector("#b");\nconst a = document.querySelector("#a");\n';
  for (const change of ["box.hidden = true;", "b.hidden = true;", "b.disabled = true;", "box.remove();"]) {
    const r = await run(`${box}a.addEventListener("click", () => { b.focus(); console.log(document.activeElement === b); ${change} console.log(document.activeElement === null); b.focus(); console.log(document.activeElement === null); });`, { actions: [click("a")] });
    assert.deepEqual(logs(r), ["true", "true", "true"], change);
    assert.equal(focusAt(r.result.steps[1]), null, change);
  }
  const title = await run('const t = document.querySelector("#title");\nt.focus();\nconsole.log(document.activeElement === null);\nt.setAttribute("tabindex", "-1");\nt.focus();\nconsole.log(document.activeElement.id);');
  assert.deepEqual(logs(title), ["true", "title"]);
  const hidden = await run(`${box}box.hidden = true;\nb.addEventListener("click", () => console.log("clicked"));`, { actions: [click("b"), key("Tab"), key("Tab"), key("Tab")] });
  assert.deepEqual(logs(hidden), [], "nobody can click a hidden button");
  assert.deepEqual(hidden.result.steps.map(focusAt), [null, null, "a", "c", null], "Tab jumps over it, and leaves the page at the end");
  assert.equal(hidden.result.steps[0].readings.find((r) => r.id === "b").hidden, true, "hidden by its parent");
});

test("keys: they go where the focus is, then to the parents, and Tab is never given to the code", async () => {
  const code = 'for (const id of ["a", "b", "c", "box"]) { document.querySelector("#" + id).addEventListener("keydown", (event) => { console.log(id, event.key, event.target.id); }); }';
  const r = await run(code, { actions: [key("Escape"), key("Tab"), key("Tab"), key("ArrowLeft"), key("Shift+Tab"), key("Home")] });
  assert.deepEqual(logs(r), ["b ArrowLeft b", "box ArrowLeft b", "a Home a"]);
  assert.deepEqual(r.result.steps.map(focusAt), [null, null, "a", "b", "b", "a", "a"]);
  const back = await run("console.log(1);", { actions: [key("Shift+Tab"), key("Shift+Tab")] });
  assert.deepEqual(back.result.steps.map(focusAt), [null, "c", "b"]);
  const roving = await run('document.querySelector("#a").setAttribute("tabindex", "-1");\ndocument.querySelector("#c").setAttribute("tabindex", "-1");\ndocument.querySelector("#a").focus();', { actions: [key("Tab"), key("Tab")] });
  assert.deepEqual(roving.result.steps.map(focusAt), ["a", "b", null], "Tab leaves from the place of the focus");
});

test("refused in plain words: wrong states, wrong places and what is not available", async () => {
  const cases = [
    ['document.querySelector("#box").setAttribute("aria-expanded", "true");', /belongs on the button/],
    ['document.querySelector("#a").setAttribute("aria-expanded", "open");', /must be "true" or "false"/],
    ['document.querySelector("#a").setAttribute("tabindex", "3");', /would change the order/],
    ['document.querySelector("#a").setAttribute("hidden", "");', /hidden property/],
    ['document.querySelector("#a").setAttribute("onclick", "x");', /attributes available here/],
    ['document.querySelector("#a").setAttribute("style", "color:red");', /attributes available here/],
    ['document.querySelector("#a").tabIndex = 0;', /setAttribute\('tabindex'/],
    ['document.querySelector("#a").ariaExpanded = "true";', /setAttribute\('aria-expanded'/],
    ['document.querySelector("main").hidden = true;', /cannot be hidden/],
    ['document.querySelector("#a").addEventListener("keyup", () => {});', /or keydown/],
    ['document.addEventListener("keydown", () => {});', /goes up to its parents/],
    ['document.querySelector("#box").showModal();', /dialog.hidden = false/],
  ];
  for (const [code, message] of cases) {
    const r = await run(code);
    assert.equal(r.result.status, "error", code);
    assert.match(r.result.error.message, message, code);
  }
});

test("older pages are untouched: no keys, no hidden, same readings", async () => {
  for (const contract of [P.FORMS_CONTRACT, P.FORMS_LIST_CONTRACT]) {
    const old = (code, actions = []) => run(code, { contract, actions });
    assert.match((await old('document.querySelector("#a").addEventListener("keydown", () => {});')).result.error.message, /Use input, change, submit or click\./);
    assert.equal((await old('document.querySelector("#a").setAttribute("aria-expanded", "true");')).result.status, "error");
    const plain = await old('const a = document.querySelector("#a");\na.focus();\nconsole.log(typeof document.activeElement);');
    assert.deepEqual(logs(plain), ["undefined"]);
    // Until D-295, hidden was undefined there without a word.
    assert.match((await old('document.querySelector("#a").hidden = true;')).result.error.message, /^hidden is not available/);
    assert.ok(P.FORMS_ACCESS_KEYS.every((name) => !(name in plain.result.steps[0].readings[0])));
    assert.equal((await old("", [key("Escape")])).type, "rejected");
    assert.equal(P.validateFormsDocument(page(contract, el("div", { hidden: "" }))), null);
    assert.equal(P.validateFormsDocument(page(contract, button("a", { "aria-pressed": "true" }))), null);
  }
});

test("requests and results outside the access contract are refused", async () => {
  const good = (...nodes) => P.validateFormsDocument(page(P.FORMS_ACCESS_CONTRACT, ...nodes));
  assert.ok(good(button("a", { role: "tab", "aria-selected": "true", "aria-controls": "p", tabindex: "-1" }), el("div", { id: "p", role: "tabpanel", hidden: "", "aria-labelledby": "a" })));
  for (const [name, node] of Object.entries({
    modal: el("div", { "aria-modal": "true" }), order: button("a", { tabindex: "2" }), mixed: button("a", { "aria-pressed": "mixed" }), place: el("div", { "aria-expanded": "true" }),
    role: el("div", { role: "application" }), menu: el("div", { role: "menu" }), hiddenValue: el("div", { hidden: "until-found" }), handler: button("a", { onkeydown: "x" }), live: el("p", { "aria-hidden": "true" }),
  })) assert.equal(good(node), null, name);
  for (const action of [{ type: "key", target: null, value: "a" }, { type: "key", target: null, value: "Enter" }, { type: "key", target: "a", value: "Escape" }, { type: "key", target: null, value: null }, { type: "key", target: null, value: "Escape", trusted: true }])
    assert.equal(P.validateFormsAction(action, true, true), null, JSON.stringify(action));
  assert.equal(P.validateFormsAction({ type: "focus", target: "_n1", value: null }, true), null, "created buttons are focused by name only here");

  const document = page(P.FORMS_ACCESS_CONTRACT, button("a"));
  const base = { v: 1, id: "a", type: "evaluate-form", code: "x", document, actions: [], observeIds: ["a", "gone"] };
  assert.ok(P.validateFormsRequest(base).ok);
  const raw = { ...(await run('document.querySelector("#a").focus();', { nodes: [button("a")], observeIds: ["a", "gone"] })).result, id: "a" };
  const ok = (change) => { const r = structuredClone(raw); change(r.steps[0].readings, r); return P.validateFormsResult(r, base).ok; };
  assert.ok(ok(() => {}));
  for (const [name, change] of Object.entries({
    missing: ([a]) => { delete a.within; }, extra: ([a]) => { a.passed = true; }, hidden: ([a]) => { a.hidden = null; }, pressed: ([a]) => { a.pressed = true; }, tabindex: ([a]) => { a.tabindex = "5"; },
    label: ([a]) => { a.label = "x".repeat(5000); }, ghost: ([, gone]) => { gone.hidden = false; }, focus: (_, r) => { r.focus = "<b>"; }, downgrade: (_, r) => { r.document.contract = P.FORMS_LIST_CONTRACT; },
  })) assert.equal(ok(change), false, name);
});

test("the learner's code cannot reach the bridge through the new names", async () => {
  const r = await run('console.log(typeof __atlas_forms_active, typeof globalThis);\nconst a = document.querySelector("#a");\na.addEventListener("keydown", (event) => { console.log(Object.keys(event).includes("key")); event.key = "x"; });\na.focus();', { actions: [key("Escape")] });
  if (r.result.status === "out_of_scope") {
    const inner = await run('const a = document.querySelector("#a");\na.addEventListener("keydown", (event) => { event.key = "x"; });\na.focus();', { actions: [key("Escape")] });
    assert.equal(inner.result.status, "error", "an event is frozen");
  } else assert.equal(logs(r)[0].split(" ")[0], "undefined");
  // A handler that never ends is stopped like any other.
  const loop = await run('const a = document.querySelector("#a");\na.addEventListener("keydown", () => { while (true) {} });\na.focus();', { actions: [key("Escape")] });
  assert.equal(loop.result.status, "timeout");
  const again = await run('const a = document.querySelector("#a");\na.addEventListener("click", () => { a.click(); });', { actions: [click("a")] });
  assert.notEqual(again.result.status, "ok");
});

// Emptying a container with textContent removes its buttons, as replaceChildren
// does: the focus goes with them, and the button that left hears no key.
test("the focus is lost when its element leaves the page, however it leaves", async () => {
  const el = (tag, attrs, ...children) => ({ type: "element", tag, attrs, children });
  const words = (text) => ({ type: "text", text });
  const document = { contract: P.FORMS_ACCESS_CONTRACT, nodes: [el("main", {}, el("p", { id: "said" }, words("-")), el("div", { id: "panel" }, el("button", { id: "close", type: "button" }, words("Close"))))] };
  for (const leave of ['panel.textContent = "";', "panel.replaceChildren();", "close.remove();"]) {
    const code = `const panel = document.querySelector("#panel"), close = document.querySelector("#close"), said = document.querySelector("#said");
close.addEventListener("keydown", (event) => { said.textContent = event.key; });
close.addEventListener("click", () => { ${leave} if (document.activeElement === null) panel.append("nowhere"); });`;
    const { result } = await runner.evaluateForm({ code, document, actions: [{ type: "click", target: "close", value: null }, { type: "key", target: null, value: "Escape" }], observeIds: ["said", "panel"] });
    assert.equal(result.status, "ok", `${leave} ${JSON.stringify(result.error)}`);
    assert.deepEqual(result.steps.at(-1).readings.map((r) => r.text), ["-", "nowhere"], leave);
    assert.equal(result.focus, null, leave);
  }
});

test("a tick box behaves as in a browser: focus first, and a refused click puts it back", async () => {
  const document = { contract: P.FORMS_ACCESS_CONTRACT, nodes: [{ type: "element", tag: "main", attrs: {}, children: [{ type: "element", tag: "input", attrs: { id: "gift", type: "checkbox", "aria-label": "Gift" }, children: [] }] }] };
  const play = async (line) => (await runner.evaluateForm({
    code: `const gift = document.querySelector("#gift");\ngift.addEventListener("click", (event) => { console.log("click " + (document.activeElement === gift) + " " + gift.checked); ${line} });\ngift.addEventListener("input", () => { console.log("input"); });\ngift.addEventListener("change", () => { console.log("change"); });`,
    document, actions: [{ type: "change", target: "gift", value: true }], observeIds: ["gift"],
  })).result;
  const story = (r) => [r.console.map((l) => l.args[0].value).join(), r.steps.at(-1).readings[0].checked];
  assert.deepEqual(story(await play("")), ["click true true,input,change", true]);
  assert.deepEqual(story(await play("event.preventDefault();")), ["click true true", false]);
  assert.deepEqual(story(await play("gift.remove();")), ["click true true", null]);
});

test("the same function given twice to a button runs once, as in a browser", async () => {
  const document = { contract: P.FORMS_ACCESS_CONTRACT, nodes: [{ type: "element", tag: "main", attrs: {}, children: [{ type: "element", tag: "button", attrs: { id: "add", type: "button" }, children: [{ type: "text", text: "Add" }] }] }] };
  const code = `const add = document.querySelector("#add"), main = document.querySelector("main");
function say(event) { console.log(event.type + " " + (event.currentTarget === main)); }
function once() { console.log("once"); }
add.addEventListener("click", say);
add.addEventListener("click", say);
add.addEventListener("click", once, { once: true });
add.addEventListener("click", once);
add.addEventListener("keydown", say);
main.addEventListener("click", say);`;
  const click = { type: "click", target: "add", value: null };
  const { result } = await runner.evaluateForm({ code, document, actions: [click, click, { type: "key", target: null, value: "Escape" }], observeIds: [] });
  assert.equal(result.status, "ok", JSON.stringify(result.error));
  assert.deepEqual(result.console.map((l) => l.args[0].value), ["click false", "once", "click true", "click false", "click true", "keydown false"]);
});
