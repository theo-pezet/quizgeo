// The best month ever. Every expected answer and every figure of the texts,
// found again from the facts a learner reads.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-record.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";
import { searchAcademy, searchEntry } from "./search.mjs";

const made = (id) => STEPS[`mission.record.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));
const table = (id) => made(id).table.rows.map((r) => r.slice(1).map((x) => Number(x.replace(/[€,]/g, ""))));
const says = (id, facts) => { for (const fact of facts) assert.ok(JSON.stringify(made(id)).includes(fact), `${id}: ${fact}`); };
const cents = (x) => Math.round(x * 100) / 100;

test("the orders: more revenue, less money", () => {
  says("sales", ["15% off", "cost €56"]);
  const [[n1, p1], [n2, p2]] = table("sales"), { choice, ...rest } = expected("sales");
  assert.equal(p2, p1 * 0.85);
  assert.deepEqual(rest, { growth: cents(((n2 * p2) / (n1 * p1)) * 100 - 100), october: n1 * p1 - n1 * 56, november: n2 * p2 - n2 * 56 });
  assert.equal((p1 - 56) / (p2 - 56), 2);
  assert.match(choice, /divided by two/);
});

test("the returns: the first week speaks for the month", () => {
  says("returns", ["4 December", "30 days", "10% of the orders", "€14"]);
  const weeks = table("returns"), sent = weeks.reduce((n, w) => n + w[0], 0), now = weeks.reduce((n, w) => n + w[1], 0), { choice, ...rest } = expected("returns");
  assert.equal(sent, 900);
  const all = (sent * weeks[0][1]) / weeks[0][0];
  assert.deepEqual(rest, { today: cents((now * 100) / sent), back: all, october: 500 * 24 - 50 * (24 + 14), november: sent * 12 - all * (12 + 14) });
  // Each younger week has a smaller share: this is the trap of the step.
  weeks.slice(1).forEach((w, i) => assert.ok(w[1] / w[0] < weeks[i][1] / weeks[i][0]));
  assert.match(choice, /only just arrived/);
});

test("the adverts: orders counted twice, and a month below zero", () => {
  says("adverts", ["€3,000 in October", "€6,000 in November", "1,040 orders", "The till has 900", "€10,100", "€5,652"]);
  const { choice, ...rest } = expected("adverts");
  assert.deepEqual(rest, { extra: table("adverts").reduce((n, r) => n + r[0], 0) - 900, october: 10100 - 3000, november: 5652 - 6000 });
  assert.match(choice, /several reports/);
});

test("December: how many orders to do as well as a normal month", () => {
  says("december", ["€10,100 for 500 orders", "€5,652 for 900 orders", "€7,100", "70 orders", "has 125"]);
  const { choice, needed, ...rest } = expected("december");
  assert.deepEqual(rest, { october: 10100 / 500, november: 5652 / 900 });
  assert.ok(needed * 6.28 - 6000 >= 7100 && (needed - 1) * 6.28 - 6000 < 7100);
  assert.ok(needed > 2 * 900);
  assert.match(choice, /normal price/);
});

test("the model answer decides first, uses the right figures, and stays short", () => {
  const { modelAnswer, limit } = MISSIONS[0].recommendation, advice = modelAnswer.join(" ");
  for (const figure of ["53% more", "900 parcels", "€7,100", "−€348", "€12 and not €24", "22% of the orders", "2,086 orders"]) assert.ok(advice.includes(figure), figure);
  assert.ok(!advice.includes("1,040"));
  assert.ok(advice.split(/\s+/).length <= limit, String(advice.split(/\s+/).length));
  assert.match(modelAnswer[0], /not to repeat/);
  for (const [id, make] of Object.entries(STEPS)) assert.doesNotMatch(JSON.stringify(make()), /undefined|NaN|\.00\b/, id);
});

test("it is a normal Finance mission, found by the words people use", () => {
  const m = lessonById["mission.record"];
  assert.ok(CHAPTERS.find((c) => c.id === "customer").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
  const entry = searchEntry({ kind: "mission", title: m.title, subtitle: m.summary, keywords: m.keywords, category: "Mission" });
  for (const typed of ["black friday", "soldes", "peak season"]) assert.equal(searchAcademy([entry], typed).results.length, 1, typed);
});
