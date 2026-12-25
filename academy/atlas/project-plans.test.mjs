// Each plan is tried in its own order: after a step, the checks it names pass
// although the rest of the project is not written yet.
import assert from "node:assert/strict";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import { PROJECT_PLANS } from "./project-plans.mjs";

const runner = await createNodeFormsRunner();
async function passed(item, seed, code) {
  if (C.isRuleItem(item)) return C.gradeForms(item, seed, C.observeRules(item, code)).checks.filter((c) => c.passed).map((c) => c.id);
  const observations = [];
  for (const scenario of C.buildFormsPlan(item, seed)) {
    const { result } = await runner.evaluateForm({ code: C.withHarness(code, scenario.append), document: scenario.document ?? item.document, actions: scenario.actions, observeIds: scenario.observeIds });
    assert.notEqual(result.status, "out_of_scope", result.validation?.message);
    observations.push(C.observeFormsResult(scenario, result));
  }
  return C.gradeForms(item, seed, observations).checks.filter((c) => c.passed).map((c) => c.id);
}

// What the solution loses when a step is not done: [step, text, replacement].
const cut = (from, to, by = "") => [from, to, by];
const MISSING = {
  "atlas.forms-checkout": [
    [4, "if (nameOk && emailOk && addressOk) {", "if (false) {"],
    [3, 'nameField.addEventListener("input", function () {\n  clearError(nameField, nameError);\n});\nemail.addEventListener("input", function () {\n  clearError(email, emailError);\n});\naddress.addEventListener("input", function () {\n  clearError(address, addressError);\n});\n', ""],
    [3, "  if (address.disabled) {\n    clearError(address, addressError);\n  }\n", ""],
    [2, cut('form.addEventListener("submit"', "\nupdate();\n")], [2, '  address.disabled = delivery.value === "pickup";\n', ""],
  ],
  "atlas.forms-list-shop": [
    [5, "button.disabled = (item ? item.quantity : 0) >= product.stock;", ""],
    [4, "removeFromCart(item);", ""], [4, "  cart = [];\n  show();\n", ""],
    [3, "      addToCart(product);\n".trim(), ""],
    [2, cut("  const wanted =", "}\n\nfunction showProducts", "  return products;\n")],
  ],
  "atlas.forms-quality-import": [
    [4, "if (known[id] === undefined) {", "if (true) {"],
    [3, "if (!hasRightFormat(line)) {", "if (false) {"], [3, "} else if (productOf(line.id) === null) {", "} else if (false) {"],
    [2, "  importLines(lines);\n", ""],
  ],
  "atlas.forms-server-order": [
    [4, "key: key,", "key: newKey(),"],
    [3, 'send.addEventListener("click", order);\n', ""],
    [2, 'message.textContent = "The shop did not answer.";\n      retry.disabled = false;\n', ""],
  ],
  "atlas.forms-measure-report": [
    [4, 'needed.addEventListener("input", update);\n', ""], [4, "minimum < 1 || minimum % 1 !== 0", "false"],
    [3, cut("  if (Math.abs(gap) < 2)", "}\n\nfunction update", '  return "";\n')],
    [2, 'if (a.people < minimum || b.people < minimum) {\n    return "Too', 'if (false) {\n    return "Too'],
  ],
  "atlas.forms-case-delivery": [
    [4, 'text === "" || leave < 0 || leave > 100', "false"],
    [3, "if (best === today) {", "if (false) {"],
    [2, 'advice.textContent = "Choose', 'const unused = "Choose'],
  ],
  "atlas.forms-access-basket": [
    [5, cut("function closeDialog()", "deliveryButton.addEventListener")],
    [4, cut("  if (basket.length === 0) {\n    title.focus();", "}\n\nfor (const product")],
    [3, "  drawBasket();\n  news.textContent = product.name", "  news.textContent = product.name"], [3, /\ndrawBasket\(\);\n$/, "\n"],
    [2, cut("for (const product of products) {", "deliveryButton.addEventListener")],
  ],
  "atlas.forms-page-product": [
    [5, "    #product { grid-template-columns: 1fr 1fr; }\n", ""],
    [4, "  button:hover { background: #124239; }\n", ""], [4, "  :focus-visible { outline: 3px solid #b45309; outline-offset: 2px; }\n", ""],
    [3, cut("        <fieldset>", "      </form>")],
    [2, cut("        <table>", "      </div>\n      <h2>Order")],
  ],
  "atlas.forms-git-week": [
    [3, "git merge winter\n", ""], [3, cut("git restore --source", "\ngit pull")],
    [2, cut("git switch -c winter", "git switch main")],
    [5, "git push\n", ""], [4, cut("git pull\n", "")],
  ],
  "atlas.forms-start-page": [
    [4, "  h1, h2 { color: teal; }\n", ""], [3, ' <a href="#steps">Go to the steps</a>', ""],
    [2, cut("<h2>What you need</h2>", "")],
  ],
  "atlas.forms-first-receipt": [
    [3, "  return total + delivery(total);\n", ""],
    [2, '  return quantity + " x " + name + ": €" + price * quantity;\n', ""],
  ],
  "atlas.forms-steps-evening": [
    [3, cut("function biggestOrder", "", "function biggestOrder(orders) {\n  return null;\n}\n")],
    [2, "      names.push(order.customer);\n", ""],
  ],
};
function programAfter(item, step) {
  let code = item.solution;
  for (const [needs, from, to] of MISSING[item.id]) {
    if (needs <= step) continue;
    const before = code;
    if (Array.isArray(from)) {
      const [start, end, by] = from, a = code.indexOf(start), b = end ? code.indexOf(end, a) : code.length;
      assert.ok(a >= 0 && b > a, `${item.id}: ${start}`);
      code = code.slice(0, a) + by + code.slice(b);
    } else code = code.replace(from, to);
    assert.notEqual(code, before, `${item.id}: ${from}`);
  }
  return code;
}

test("each plan covers its project, and names every check once", () => {
  for (const [id, plan] of Object.entries(PROJECT_PLANS)) {
    const item = C.getFormsItem(id);
    assert.equal(item.kind, "project", id);
    assert.deepEqual(plan.flatMap((step) => step.checks).sort(), Object.keys(item.checks).filter((c) => !C.isPageItem(item) || c !== "clean").sort(), id);
    assert.ok(plan.length >= 3 && plan.length <= 5 && plan.every((step) => step.text.length < 200), id);
  }
  // The project of Module 11 is a list of complaints: its brief is the plan.
  assert.deepEqual(C.FORMS_ALL_ITEMS.filter((i) => i.kind === "project" && !PROJECT_PLANS[i.id]).map((i) => i.id), ["atlas.forms-debug-monday"]);
});

test("after each step its checks pass, and the last step is needed", async () => {
  for (const [id, plan] of Object.entries(PROJECT_PLANS)) for (const seed of [0, 1, 7919]) {
    const item = C.getFormsItem(id);
    for (let step = 1; step <= plan.length; step++) {
      const got = await passed(item, seed, programAfter(item, step));
      for (const check of plan.slice(0, step).flatMap((s) => s.checks)) assert.ok(got.includes(check), `${id} step ${step}: ${check} (passed: ${got})`);
      for (const later of plan.slice(step)) assert.ok(!later.checks.length || later.checks.some((c) => !got.includes(c)), `${id}: "${later.text.slice(0, 30)}" already done after step ${step}`);
    }
  }
});
