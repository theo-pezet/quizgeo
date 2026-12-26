// The bigger basket. Every expected answer and every figure of the texts, found
// again here from the facts a learner reads, not from the code of the mission.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-basket.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";

const cents = (x) => Number(x.toFixed(2));
const made = (id) => STEPS[`mission.basket.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));
const table = (id) => made(id).table.rows.map((r) => r.slice(1).map((x) => Number(x.replace(/[€,]/g, ""))));

test("one order makes most of the rise", () => {
  const [october, november] = table("order"), { before, shown, after, choice } = expected("order");
  assert.ok(made("order").context.includes("€3,600"));
  assert.equal(before, october[1] / october[0]);
  assert.equal(shown, cents(november[1] / november[0]));
  assert.equal(after, (november[1] - 3600) / (november[0] - 1));
  assert.match(choice, /^One order/);
});

test("the interval of the change, found again by drawing many months", () => {
  const { one, low, high, choice } = expected("chance"), text = made("chance").context;
  for (const fact of ["€50 to €52", "400 orders", "deviation is €30"]) assert.ok(text.includes(fact), fact);
  assert.equal(one, 30 / Math.sqrt(400));
  assert.deepEqual([low, high], [cents(2 - 1.96 * Math.hypot(1.5, 1.5)), cents(2 + 1.96 * Math.hypot(1.5, 1.5))]);
  // Two months with no change at all: a gap of €2 or more happens often.
  let seed = 7, wide = 0;
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const normal = () => Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next());
  const month = () => { let s = 0; for (let i = 0; i < 400; i++) s += 50 + 30 * normal(); return s / 400; };
  for (let i = 0; i < 1000; i++) if (Math.abs(month() - month()) >= 2) wide++;
  assert.ok(wide > 280 && wide < 420, String(wide));
  assert.match(choice, /chance/);
});

test("per order and per visitor do not say the same thing", () => {
  const [block, plain] = table("visitor"), e = expected("visitor");
  assert.deepEqual([e.orderBlock, e.orderPlain], [block[2] / block[1], plain[2] / plain[1]]);
  assert.deepEqual([e.visitBlock, e.visitPlain], [cents(block[2] / block[0]), cents(plain[2] / plain[0])]);
  assert.ok(e.orderBlock > e.orderPlain && e.visitBlock < e.visitPlain);
  // 88 and 108 orders out of 5,000: under two standard errors, so not proved.
  assert.ok((108 - 88) / Math.sqrt(108 + 88) < 1.96);
  // The standard deviation given in step 4 agrees with these figures.
  const p = 98 / 5000, revenue = 10680 / 196;
  assert.ok(Math.abs(Math.sqrt(p * (30 ** 2 + revenue ** 2) - (p * revenue) ** 2) - 8) < 1);
  assert.match(e.choice, /^Nothing shows/);
});

test("what this shop can prove", () => {
  const text = made("worth").context, { need, group, wait, choice } = expected("worth");
  for (const fact of ["€600", "6 months", "10,000 visitors", "40% of the revenue", "deviation is €8"]) assert.ok(text.includes(fact), fact);
  assert.equal(need, 600 / 6 / 10 / 0.4);
  assert.equal(group, Math.ceil((2 * (1.96 * 8) ** 2) / 0.025 ** 2));
  assert.equal(wait, Math.ceil((group * 2) / 10000));
  assert.match(choice, /^Do not pay/);
  const advice = MISSIONS[0].recommendation.modelAnswer.join(" ");
  for (const figure of ["€600", "€11", "€3,600", "€50 to €52", "€1.06", "€1.08", "2.5 cents", "13 years"]) assert.ok(advice.includes(figure), figure);
  assert.ok(advice.split(/\s+/).length <= MISSIONS[0].recommendation.limit);
});

test("it is a normal Finance mission", () => {
  const m = lessonById["mission.basket"];
  assert.ok(CHAPTERS.find((c) => c.id === "statistics").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
});
