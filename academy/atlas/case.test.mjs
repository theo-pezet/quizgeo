// ATLAS Module 9: the calculator of the delivery case.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import * as P from "./forms-protocol.mjs";
import * as S from "./forms-storage.mjs";
import { CASE_ITEMS, CASE_SKILLS } from "./case-curriculum.mjs";

const runner = await createNodeFormsRunner();
const [tool, carrier] = CASE_ITEMS;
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
const FINGERPRINTS = { "atlas.forms-case-delivery@1": "aa66faf97b94b543b064ffe109bd857e", "atlas.forms-case-carrier@1": "a594ba78ee06e0649a00d082d790bf2b" };
function fingerprint(exercise) {
  const { solution, solutionNote, hints, concept, example, ...frozen } = exercise;
  const facts = { ...frozen, model: undefined, scenarios: undefined, harness: undefined, plans: SEEDS.map((seed) => C.buildFormsPlan(exercise, seed)) };
  return createHash("sha256").update(JSON.stringify(facts, (_, v) => (v === undefined ? null : v))).digest("hex").slice(0, 32);
}
test("published exercises are frozen: v1 fingerprints", () => {
  assert.deepEqual(Object.fromEntries(CASE_ITEMS.map((i) => [`${i.id}@${i.version}`, fingerprint(i)])), FINGERPRINTS);
});

test("every exercise is well formed, and every skill can be proven", () => {
  const covered = new Set();
  assert.equal(new Set(C.FORMS_ALL_ITEMS.map((i) => i.id)).size, C.FORMS_ALL_ITEMS.length);
  for (const i of CASE_ITEMS) {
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
  assert.deepEqual([...covered].sort(), Object.keys(CASE_SKILLS).sort());
});

test("every solution passes, every starter earns nothing", async () => {
  for (const i of CASE_ITEMS) for (const seed of SEEDS) {
    assert.deepEqual(failed(await grade(i, seed, i.solution)), [], `${i.id} seed ${seed}`);
    for (const code of [i.starter, ""]) {
      const g = await grade(i, seed, code);
      if (g || code) assert.deepEqual(failed(g), Object.keys(i.checks), `${i.id} seed ${seed}`);
    }
  }
});

// [mistake, text in the solution, replacement, checks that must fail]
const MUTANTS = [
  ["forgets the departures", "row.result - (row.new_result * leave) / 100", "row.result", ["best-limit", "keep-today", "live-field", "wrong-value"]],
  ["removes a share of the whole result", "row.new_result * leave", "row.result * leave", ["best-limit"]],
  ["treats the percentage as a share", "* leave) / 100", "* leave)", ["lines-right", "best-limit"]],
  ["shows the decimals", "estimate(row, leave).toFixed(0)", "estimate(row, leave).toFixed(2)", ["lines-right"]],
  ["cuts instead of rounding", "estimate(row, leave).toFixed(0)", "Math.floor(estimate(row, leave))", ["lines-right"]],
  ["keeps the old lines", '  list.textContent = "";\n', "", ["live-field", "best-limit"]],
  ["compares with the first row", "best === today", "best === data.limits[0]", ["keep-today"]],
  ["starts from the first row and never keeps today", "  if (best === today) {", "  if (false) {", ["keep-today"]],
  ["always advises the highest limit", "estimate(row, leave) > estimate(best, leave)", "row.limit > best.limit", ["best-limit", "keep-today"]],
  ["gives the result instead of the gain", "estimate(best, leave) - estimate(today, leave)", "estimate(best, leave)", ["best-limit"]],
  ["forgets the departures in the gain", "estimate(best, leave) - estimate(today, leave)", "best.result - today.result", ["best-limit"]],
  ["compares rounded amounts", "if (estimate(row, leave) > estimate(best, leave))", "if (Math.round(estimate(row, leave)) >= Math.round(estimate(best, leave)))", ["live-field"]],
  ["never updates", 'leaveField.addEventListener("input", show);', "", ["live-field", "best-limit", "wrong-value"]],
  ["accepts an empty field", 'text === "" || ', "", ["wrong-value"]],
  ["accepts more than 100", " || leave > 100", "", ["wrong-value"]],
  ["accepts less than 0", " || leave < 0", "", ["wrong-value"]],
  ["empties the lines before the check", "  const text = leaveField.value;", '  list.textContent = "";\n  const text = leaveField.value;', ["wrong-value"]],
  ["refuses 100", "leave > 100", "leave >= 100", ["live-field", "wrong-value"]],
];
const CARRIER_MUTANTS = [
  ["forgets the price of the month", "return carrier.month + carrier.parcel * parcels", "return carrier.parcel * parcels", ["costs-right", "best-carrier", "keep-carrier", "wrong-guess"]],
  ["leaves today's carrier for the same cost", "< cost(choice, parcels)", "<= cost(choice, parcels)", ["keep-carrier"]],
  ["always names a change", "if (choice === today)", "if (false)", ["keep-carrier"]],
  ["looks at the field in the doubt", 'best(parcels / 2).name', 'best(parcels).name', ["wrong-guess"]],
  ["doubles the wrong way", "best(parcels * 2)", "best(parcels + 2)", ["wrong-guess"]],
  ["gives the cost instead of the saving", "cost(today, parcels) - cost(choice, parcels)", "cost(choice, parcels)", ["best-carrier"]],
  ["never updates", 'parcelsField.addEventListener("input", show);', "", ["costs-right", "best-carrier", "keep-carrier", "wrong-guess", "field-followed"]],
  ["accepts an empty field", 'text === "" || ', "", ["field-followed"]],
  ["accepts less than 0", "parcels < 0 || ", "", ["field-followed"]],
  ["accepts half a parcel", " || parcels % 1 !== 0", "", ["field-followed"]],
  ["refuses 0", "parcels < 0", "parcels <= 0", ["field-followed"]],
  ["leaves the old doubt", '    doubt.textContent = "";\n', "", ["field-followed"]],
  ["keeps the old lines", '  list.textContent = "";\n', "", ["costs-right", "field-followed"]],
];
test("plausible wrong programs fail the check that targets their mistake", async () => {
  for (const [exercise, mutants] of [[tool, MUTANTS], [carrier, CARRIER_MUTANTS]]) for (const [label, from, to, expected] of mutants) {
    assert.ok(exercise.solution.includes(from), `${label} no longer matches the solution`);
    for (const seed of SEEDS) {
      const got = failed(await grade(exercise, seed, exercise.solution.replace(from, to)));
      for (const check of expected) assert.ok(got.includes(check), `${label}, seed ${seed}: ${check} should fail, got ${got}`);
    }
  }
});

test("no draw depends on the last decimal, and other shops stay possible", () => {
  const read = (append) => new Function(`${append}; return readLimits();`)();
  for (let seed = 0; seed < 400; seed += 1) {
    const plan = C.buildFormsPlan(tool, seed);
    for (const scenario of plan) {
      assert.ok(scenario.append.length <= 2000);
      const file = read(scenario.append), limits = file.limits.map((row) => row.limit);
      assert.ok(limits.includes(file.today) && new Set(limits).size === limits.length);
      assert.notEqual(scenario.generated, limits.includes(200) && limits.includes(75) && file.limits.length === 5, scenario.label);
      for (const leave of [0, ...scenario.actions.map((a) => a.value)].filter((v) => v !== "" && v >= 0 && v <= 100).map(Number)) {
        for (const row of file.limits) {
          const x = row.result - (row.new_result * leave) / 100;
          assert.ok(x > 0 && Math.abs((x % 1) - 0.5) > 0.004, `${seed} ${scenario.label} ${x}`);
        }
      }
    }
  }
});

test("the brief of the carriers never leaves two answers possible", () => {
  for (let seed = 0; seed < 400; seed += 1) for (const scenario of C.buildFormsPlan(carrier, seed)) {
    const file = new Function(`${scenario.append}; return readCarriers();`)();
    for (const text of ["60", ...scenario.actions.map((a) => a.value)].slice(scenario.generated ? 1 : 0)) {
      const n = Number(text);
      if (text === "" || n < 0 || n % 1) continue;
      for (const x of [n / 2, n, n * 2]) {
        const costs = file.carriers.map((one) => one.month + one.parcel * x), low = Math.min(...costs);
        const names = file.carriers.filter((one, i) => costs[i] === low).map((one) => one.name);
        assert.ok(names.length === 1 || names.includes(file.today), `${seed} ${scenario.label} ${x}: ${names}`);
      }
    }
  }
});
