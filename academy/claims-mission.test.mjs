// Who made the sale? Every expected answer and every figure of the texts, found
// again here from the facts a learner reads, not from the code of the mission.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-claims.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";

const num = (x) => Number(String(x).replace(/[€,]/g, ""));
const made = (id) => STEPS[`mission.claims.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));
// One line for each order of March, as the company has them.
const orders = made("sum").table.rows.flatMap(([way, n]) => Array.from({ length: num(n) }, () => (way.startsWith("None") ? [] : way.split(", then "))));

test("the claims of each tool, counted order by order", () => {
  const { claimed, touched, over, choice } = expected("sum"), text = made("sum").context;
  const claim = (c) => orders.filter((o) => o.includes(c)).length;
  assert.equal(orders.length, 3000);
  assert.deepEqual([claim("Social"), claim("Search"), claim("E-mail")], [1400, 1300, 900]);
  for (const fact of ["3,000 orders", "1,400", "1,300", "900"]) assert.ok(text.includes(fact), fact);
  assert.equal(claimed, orders.reduce((s, o) => s + o.length, 0));
  assert.equal(touched, orders.filter((o) => o.length).length);
  assert.equal(over, orders.reduce((s, o) => s + Math.max(0, o.length - 1), 0));
  assert.match(choice, /every order it met/);
});

test("two rules on the same orders", () => {
  assert.deepEqual(made("rules").table, made("sum").table);
  const last = (c) => orders.filter((o) => o[o.length - 1] === c).length;
  const shared = (c) => Math.round(orders.reduce((s, o) => s + (o.includes(c) ? 1 / o.length : 0), 0));
  const { choice, ...e } = expected("rules");
  assert.deepEqual(e, { lastSocial: last("Social"), sharedSocial: shared("Social"), lastSearch: last("Search"), sharedSearch: shared("Search") });
  assert.ok(e.lastSearch > e.sharedSearch && e.sharedSocial > e.lastSocial, "each team proposes the rule that suits it");
  assert.match(choice, /^Neither/);
});

test("the test, its chance, and the money", () => {
  const rows = made("off").table.rows.map((r) => r.slice(1).map(num)), off = expected("off"), e = expected("decide"), shown = made("decide").table.rows.map((r) => r.slice(1).map(num));
  assert.ok(made("off").context.includes("4,500 orders in 3 months"));
  const month = rows.map(([on, without]) => ((on - without) / 3) * 2);
  assert.deepEqual([off.social, off.search], month);
  rows.forEach(([on, without], i) => {
    const m = 1.96 * Math.sqrt(on + without);
    assert.deepEqual(shown[i], [Math.max(0, Math.round(((on - without - m) / 3) * 2)), month[i], Math.round(((on - without + m) / 3) * 2)]);
  });
  const text = made("decide").context;
  for (const fact of ["€45", "€14,400", "€12,000", "361 and 599", "0 and 243"]) assert.ok(text.includes(fact), fact);
  assert.deepEqual([e.social, e.search, e.best, e.worst], [480 * 45 - 14400, 120 * 45 - 12000, 243 * 45 - 12000, 361 * 45 - 14400]);
  assert.ok(e.worst > 0 && e.best < 0, "chance does not change the decision");
  const advice = MISSIONS[0].recommendation.modelAnswer.join(" ");
  for (const figure of ["3,000 orders", "3,600", "480 extra", "1,400", "€7,200", "120", "1,300", "€6,600"]) assert.ok(advice.includes(figure), figure);
  assert.ok(advice.split(/\s+/).length <= MISSIONS[0].recommendation.limit);
});

test("it is a normal Finance mission", () => {
  const m = lessonById["mission.claims"];
  assert.ok(CHAPTERS.find((c) => c.id === "advanced").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
});
