// Do AI assistants recommend us? Every expected answer and every figure of the
// texts, found again here from the facts a learner reads.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-answers.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";

const cents = (x) => Number(x.toFixed(2));
const made = (id) => STEPS[`mission.answers.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));
const table = (id) => made(id).table.rows.map((r) => r.slice(1).map((x) => Number(x.replace(/[€,]/g, ""))));

test("the questions of the agency make its result", () => {
  const rows = made("asked").table.rows, e = expected("asked");
  const share = (list) => (list.reduce((s, r) => s + Number(r[2]), 0) / list.reduce((s, r) => s + Number(r[1]), 0)) * 100;
  assert.equal(e.all, share(rows));
  assert.equal(e.real, share(rows.filter(([q]) => !q.includes("Harbor & Pine"))));
  assert.ok(e.all > 50 && made("asked").context.includes("more than half"));
  assert.match(e.choice, /names the shop almost always names it too/);
});

test("the gap between two months, found again by drawing many months", () => {
  const [may, june] = table("chance"), e = expected("chance"), a = may[1] / may[0], b = june[1] / june[0];
  const error = Math.sqrt((a * (1 - a)) / may[0] + (b * (1 - b)) / june[0]);
  assert.deepEqual([e.rise, e.low, e.high], [3, cents((b - a - 1.96 * error) * 100), cents((b - a + 1.96 * error) * 100)]);
  // With the error of the hint, the same two decimals are found.
  const shown = Number(/difference is ([\d.]+) points/.exec(made("chance").hints[2])[1]);
  assert.deepEqual([cents(3 - 1.96 * shown), cents(3 + 1.96 * shown)], [e.low, e.high]);
  let seed = 11, wide = 0;
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const month = () => { let n = 0; for (let i = 0; i < 200; i++) n += next() < 0.085; return n; };
  for (let i = 0; i < 2000; i++) if (Math.abs(month() - month()) >= 6) wide++;
  assert.ok(wide > 400 && wide < 800, String(wide)); // a gap this large, about 3 times in 10, with no change at all
  assert.match(e.choice, /^Chance alone/);
});

test("what the visits bring", () => {
  const [assistant, search] = table("brings"), e = expected("brings");
  assert.ok(made("brings").context.includes("leaves €22"));
  assert.deepEqual([e.assistant, e.search, e.month], [cents((assistant[1] * 22) / assistant[0]), cents((search[1] * 22) / search[0]), assistant[1] * 22]);
  assert.ok(made("brings").steps.join(" ").includes("€" + cents((2 * 22) / assistant[0])));
  assert.match(e.choice, /three orders are too few/);
});

test("what the price asks for", () => {
  const text = made("price").context, e = expected("price"), [[visits, orders]] = table("brings");
  for (const fact of ["€400 a month", "leaves €22", "2.5% of the visits"]) assert.ok(text.includes(fact), fact);
  assert.equal(e.orders, Math.ceil(400 / 22));
  assert.equal(e.visits, Math.round(e.orders / (orders / visits)));
  assert.equal(e.times, cents((visits + e.visits) / visits));
  assert.match(e.choice, /^No: improve/);
  const m = MISSIONS[0].recommendation, advice = m.modelAnswer.join(" ");
  for (const figure of ["5% of the answers", "7% to 10%", "120 visits", "3 orders", "€66", "€400", "19 more orders", "seven times"]) assert.ok(advice.includes(figure), figure);
  assert.ok(advice.split(/\s+/).length <= m.limit);
});

test("it is a normal Finance mission", () => {
  const m = lessonById["mission.answers"];
  assert.ok(CHAPTERS.find((c) => c.id === "statistics").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).some((i) => i.lessonId !== m.id), id);
  }
});
