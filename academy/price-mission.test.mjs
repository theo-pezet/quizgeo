// Should the lamp cost more? Every expected answer and every figure of the
// texts, found again here from the facts a learner reads.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-price.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";

const made = (id) => STEPS[`mission.price.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));
const left = (price, wood, lamps) => lamps * (price - 24 - wood);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} and ${b}`);
const firstLamps = (enough) => { let n = 0; while (!enough(n)) n++; return n; };

test("the facts are in the text", () => {
  for (const fact of ["€40", "€24", "€3", "500 lamps"]) assert.ok(made("wood").context.includes(fact), fact);
  for (const id of ["lose", "month"]) assert.ok(made(id).context.includes("€44") && made(id).context.includes("€27"), id);
  assert.deepEqual(made("trial").table.rows.map((r) => r.slice(1)), [["€44", "250", "207"], ["€40", "300", "276"]]);
});

test("what the wood takes, and how many customers can be lost", () => {
  const w = expected("wood"), l = expected("lose");
  assert.deepEqual([w.now, w.later, w.month], [left(40, 0, 1), left(40, 3, 1), left(40, 0, 500) - left(40, 3, 500)]);
  assert.equal(w.same, firstLamps((n) => left(40, 3, n) >= left(40, 0, 500)));
  assert.equal(l.raised, left(44, 3, 1));
  assert.equal(l.floor, firstLamps((n) => left(44, 3, n) >= left(40, 3, 500)));
  near(l.lose, ((500 - l.floor) / 500) * 100);
  assert.match(l.choice, /with both prices$/);
});

test("the trial, without the season, and the doubt around it", () => {
  const t = expected("trial");
  near(t.south, (276 / 300) * 100 - 100);
  near(t.alone, (250 * 276) / 300);
  near(t.effect, (207 / t.alone) * 100 - 100);
  // Counts move by about their square root. Drawn again many times, 95% of the results hold “0% or 30%”.
  let seed = 5;
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const draw = (n) => n + Math.sqrt(n) * Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next());
  const all = Array.from({ length: 4000 }, () => (draw(207) / draw(250) / (draw(276) / draw(300)) - 1) * 100).sort((a, b) => a - b);
  const low = all[100], high = all[3900];
  assert.ok(low < -27 && low > -33 && high > 10 && high < 20, `${low} ${high}`);
  assert.match(t.choice, /0% or 30%/);
});

test("the month in euros, and the advice", () => {
  const m = expected("month"), other = left(40, 3, 500);
  near(m.left, left(44, 3, 450));
  near(m.gain, left(44, 3, 450) - other);
  near(m.revenue, 450 * 44 - 500 * 40);
  near(m.twice, left(44, 3, 400) - other);
  assert.match(m.choice, /^Raise the price, and go back .* under 383 lamps$/);
  const r = MISSIONS[0].recommendation, advice = r.modelAnswer.join(" ");
  for (const figure of ["€6,500", "383 lamps", "23%", "17%", "8%", "about 10%", "€7,650", "€1,150", "€200"]) assert.ok(advice.includes(figure), figure);
  assert.ok(advice.split(/\s+/).length <= r.limit);
});

test("it is a normal Finance mission", () => {
  const m = lessonById["mission.price"];
  assert.ok(CHAPTERS.find((c) => c.id === "executive").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).some((i) => i.lessonId !== m.id), id);
  }
});
