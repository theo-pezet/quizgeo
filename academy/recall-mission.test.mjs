// The lamp that gets too hot. Every expected answer and every figure of the
// texts, found again from the facts a learner reads.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-recall.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";
import { searchAcademy, searchEntry } from "./search.mjs";

const made = (id) => STEPS[`mission.recall.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));
const table = (id, from) => made(id).table.rows.map((r) => r.slice(from).map(Number));
const says = (id, facts) => { for (const fact of facts) assert.ok(made(id).context.includes(fact), `${id}: ${fact}`); };

test("the signal: who writes, what the test finds", () => {
  const [a, b] = table("signal", 1), { choice, ...rest } = expected("signal");
  assert.deepEqual(rest, { wrote: (100 * b[1]) / b[0], rate: (100 * b[3]) / b[2], hot: (b[0] * b[3]) / b[2] });
  assert.deepEqual([a[0] + b[0], a[3]], [1200, 0]);
  // “One lamp in 13, one time in 25”, and what batch B would show in 40 lamps.
  assert.equal(Math.round(1 / (12 / 13) ** a[2]), 25);
  assert.match(choice, /rare, if there is one/);
});

test("waiting ten days, in lamps and in euros", () => {
  says("wait", ["in 10 days", "8 Quay lamps a day", "€18", "€45", "€6", "15%"]);
  const { choice, ...rest } = expected("wait");
  assert.deepEqual(rest, { sold: 10 * 8, hot: (80 * 15) / 100, gain: 80 * 18, back: 80 * (45 + 6) });
  assert.match(choice, /not undo a burn/);
});

test("who answered, and what is still in the houses", () => {
  const rows = table("reach", 2), sold = rows.reduce((n, r) => n + r[0], 0), answers = rows.reduce((n, r) => n + r[1], 0), { choice, ...rest } = expected("reach");
  assert.equal(sold, 500);
  assert.deepEqual(rest, { all: (100 * answers) / sold, town: 9.09, out: sold - answers, hot: (sold - answers) * 0.15 });
  assert.equal(Math.round((10000 * rows[1][1]) / rows[1][0]) / 100, 9.09);
  assert.match(choice, /buyers in town/);
});

test("the cost: now, with the same choices, at the most", () => {
  says("cost", ["€51", "€14", "240 answers", "90 want", "150 the new base"]);
  const { choice, ...rest } = expected("cost"), now = 90 * 51 + 150 * 14;
  assert.equal(90 + 150, table("reach", 2).reduce((n, r) => n + r[1], 0));
  assert.deepEqual(rest, { now, like: (now / 240) * 500, most: 500 * 51 });
  assert.match(choice, /still dangerous/);
});

test("the model answer warns first, uses the right figures, and stays short", () => {
  const { modelAnswer, limit } = MISSIONS[0].recommendation, advice = modelAnswer.join(" ");
  for (const figure of ["500 buyers", "6 lamps of 40", "10 days", "€1,440", "about 12 more", "€45", "tested only 40"]) assert.ok(advice.includes(figure), figure);
  assert.ok(advice.split(/\s+/).length <= limit, String(advice.split(/\s+/).length));
  assert.ok(advice.indexOf("unplug") < advice.indexOf("You choose"));
  for (const [id, make] of Object.entries(STEPS)) assert.doesNotMatch(JSON.stringify(make()), /undefined|NaN|\.00\b/, id);
});

test("it is a normal Finance mission, found by the words people use", () => {
  const m = lessonById["mission.recall"];
  assert.ok(CHAPTERS.find((c) => c.id === "executive").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
  const entry = searchEntry({ kind: "mission", title: m.title, subtitle: m.summary, keywords: m.keywords, category: "Mission" });
  for (const typed of ["crisis", "recall", "product safety", "rappel de produit"]) assert.equal(searchAcademy([entry], typed).results.length, 1, typed);
});
