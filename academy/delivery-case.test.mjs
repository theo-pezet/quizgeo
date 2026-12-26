// The delivery case: one question followed in Finance, Python and ATLAS. The
// figures are calculated again here, without the Python model.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getFormsItem } from "./atlas/forms-curriculum.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { ORDERS, STEPS } from "./content/mission-delivery.mjs";
import { DELIVERY_CASE, journeySteps } from "./journey.mjs";
import { DELIVERY_ROWS, DELIVERY_TODAY, HARBOR_DELIVERY_TEMPLATE as T } from "./python/content/harbor-delivery.mjs";
import { PRACTICE_TEMPLATES } from "./python/content/harbor-pine.mjs";
import { checkPath } from "./python/projects.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";

const read = (name) => readFileSync(new URL("./python/datasets/harbor-pine/" + name, import.meta.url), "utf8");
const catalogue = JSON.parse(read("catalogue.json"));
const cents = (x) => Math.round(x * 100) / 100;

// Amounts in cents, so that nothing depends on decimal arithmetic.
function orders() {
  const seen = new Set(), baskets = new Map();
  for (const text of read("orders.csv").trim().split("\n").slice(1)) {
    const [order, , product, quantity] = text.split(",");
    if (!/^[1-9]\d*$/.test(quantity) || !catalogue[product] || seen.has(text)) continue;
    seen.add(text);
    baskets.set(order, [...(baskets.get(order) ?? []), [catalogue[product], Number(quantity)]]);
  }
  return [...baskets.values()];
}
function bring(lines, limit) {
  const total = (key) => lines.reduce((sum, [p, q]) => sum + p[key] * q, 0) * 100;
  const pays = total("price") < limit * 100;
  const paid = total("price") + (pays ? 500 : 0);
  return { pays, result: paid - total("cost") - Math.max(...lines.map(([p]) => p.shipping)) * 100 - paid / 50 };
}
const ALL = orders();
const at = (limit) => {
  const now = ALL.map((o) => bring(o, limit)), fresh = now.filter((r, i) => r.pays && !bring(ALL[i], DELIVERY_TODAY).pays);
  const sum = (list) => cents(list.reduce((n, r) => n + r.result, 0) / 100);
  return { limit, paying: now.filter((r) => r.pays).length, losing: now.filter((r) => r.result < 0).length, result: sum(now), new_orders: fresh.length, new_result: sum(fresh) };
};

test("the five limits are recomputed from the orders of the shop", () => {
  assert.equal(ALL.length, 120);
  assert.deepEqual(DELIVERY_ROWS.map((row) => row.limit).map(at), DELIVERY_ROWS.map((row) => ({ ...row })));
  const fresh = ALL.filter((o) => bring(o, 130).pays && !bring(o, 50).pays);
  assert.equal(fresh.filter((o) => o.length === 1 && o[0][0].name === "Harbor table" && o[0][1] === 1).length, 30);
  for (const limit of [50, 130, 200]) assert.ok(ALL.filter((o) => bring(o, limit).result < 0).every((o) => o.length === 1 && o[0][0].name === "Harbor table"));
});

test("Finance: the expected answers, by another way", () => {
  const field = (step, key) => STEPS[`mission.delivery.${step}@1`]().fields.find((f) => f.key === key);
  const chosen = (step) => { const f = field(step, "choice"); return f.options[f.expected]; };
  const basket = { lamp: [["L1", 1]], shelves: [["S2", 2]], table: [["T3", 1]], mixed: [["T3", 1], ["L1", 2]] };
  const lines = (k) => basket[k].map(([p, q]) => [catalogue[p], q]);
  for (const [k, o] of Object.entries(ORDERS)) {
    assert.equal(o.products, basket[k].reduce((n, [p, q]) => n + catalogue[p].price * q, 0), k);
    assert.equal(field("today", k).expected, cents(bring(lines(k), 50).result / 100), k);
  }
  assert.deepEqual(["lamp", "shelves", "table", "mixed"].map((k) => field("today", k).expected), [9.42, 18.6, -5.4, 19.64]);
  assert.deepEqual(["shelves", "table"].map((k) => field("limit", k).expected), [23.5, -0.5]);
  assert.deepEqual(Object.keys(basket).filter((k) => bring(lines(k), 50).result === bring(lines(k), 130).result), ["lamp", "mixed"]);
  assert.match(chosen("limit"), /lamp, and the table with 2 lamps/);
  assert.deepEqual([field("leave", "today").expected, field("leave", "stay").expected], [186, 8]);
  assert.ok(7 * 23.5 < 186 && 8 * 23.5 > 186);
  assert.match(chosen("leave"), /€54 more/);
  assert.deepEqual([field("compare", "m130").expected, field("compare", "m200").expected], [1032.69, 1017.94]);
  assert.equal(chosen("compare"), "€130");
});

test("the advice rests on the figures", () => {
  const row = (limit) => at(limit), est = (limit, leave) => row(limit).result - (row(limit).new_result * leave) / 100;
  const best = (leave) => [30, 50, 75, 130, 200].reduce((a, b) => (est(b, leave) > est(a, leave) ? b : a));
  assert.deepEqual([0, 10, 19, 21, 40, 75, 78].map(best), [200, 200, 200, 130, 130, 130, 130]);
  assert.deepEqual([80, 90, 100].map(best), [50, 50, 50]);
  const mission = lessonById["mission.delivery"], text = mission.recommendation.modelAnswer.join(" ") + T.model.join(" ");
  for (const figure of ["€1,134.84", "€933.94", "€200.90", "€1,032.69", "€1,149.54", "€14.70", "€5.40", "€0.50"]) assert.ok(text.includes(figure), figure);
  assert.equal(cents(row(130).result - row(50).result), 200.9);
  assert.equal(cents(row(200).result - row(130).result), 14.7);
  assert.equal(cents(row(75).result - row(50).result), 44.1);
  assert.ok(mission.recommendation.alternatives.some((a) => a.includes("€44.10")));
});

test("the mission is a normal Finance mission", () => {
  const m = lessonById["mission.delivery"];
  assert.ok(CHAPTERS.find((c) => c.id === "business").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
  assert.ok(m.recommendation.criteria.length === 8 && m.recommendation.alternatives.length === 3);
});

test("the same facts travel from one lab to the next", () => {
  assert.equal(PRACTICE_TEMPLATES[T.id], T);
  for (const p of [...Object.keys(T.files), ...Object.keys(T.dataFiles), ...Object.keys(T.modelFiles)]) assert.equal(checkPath(p), null, p);
  assert.equal(T.files["shop/limits.py"].match(/raise NotImplementedError/g).length, 3);
  // Finance to Python: the four results calculated by hand are the first test.
  assert.match(T.files["tests/test_limits.py"], /\[9\.42, 18\.60, -5\.40, 19\.64\]/);
  // Python to ATLAS: the page receives the content of outputs/limits.json.
  assert.deepEqual(getFormsItem("atlas.forms-case-delivery").given, { today: DELIVERY_TODAY, limits: DELIVERY_ROWS });
  assert.ok(T.files["config.py"].includes(`LIMITS = [${DELIVERY_ROWS.map((r) => r.limit).join(", ")}]`));
  // Nothing in the exercise files gives the results away.
  for (const [path, text] of Object.entries(T.files)) for (const row of DELIVERY_ROWS) assert.ok(!text.includes(String(row.result)), path);
});

test("the path says where each step is, from saved facts only", () => {
  const empty = { atlas: null, atlasLoaded: true, atlasError: null, python: null, pythonLoaded: true, pythonError: null };
  const go = (data, missions, options) => journeySteps({ ...empty, ...data }, missions, { steps: DELIVERY_CASE, ...options }).map((s) => [s.key, s.state, s.action]);
  assert.deepEqual(go({}, []), [
    ["case-hand", "new", "l-lesson-mission.delivery"], ["case-all", "new", "py-pjshow-harbor-pine-delivery"],
    ["case-page", "new", "atlas-forms-open-atlas.forms-case-delivery"], ["case-advice", "new", "l-item-mission.delivery|recommend"],
  ]);
  const python = { projects: { delivery: { template: "harbor-pine-delivery" }, old: { template: "harbor-pine-orders" } } };
  const atlas = { jsModules: [{ items: [{ id: "atlas.forms-case-delivery", passed: true }] }] };
  assert.deepEqual(go({ python, atlas }, [{ id: "mission.delivery", status: "2/4 steps solved · recommendation written", written: true }]).map((s) => s[1]), ["started", "started", "passed", "passed"]);
  assert.equal(go({}, [{ id: "mission.delivery", status: "4/4 steps solved · recommendation to write", solved: true }])[0][1], "passed", "the advice is its own step");
  assert.equal(go({ python }, [])[1][2], "py-pjopen-delivery");
  assert.deepEqual(go({}, [], { atlas: false }).map((s) => s[0]), ["case-hand", "case-all", "case-advice"]);
});
