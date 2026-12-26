// Did the work pay? Every expected answer and every figure of the texts, found
// again here from the facts a learner reads, not from the code of the mission.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-proof.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";

const cents = (x) => Number(x.toFixed(2));
const made = (id) => STEPS[`mission.proof.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));
const rows = made("rise").table.rows.map((r) => r.slice(1).map(Number));
const [lamp, shelves, others] = rows;

test("the rise: the two pages together, and the pages nobody touched", () => {
  const { both, others: rest, choice } = expected("rise");
  assert.equal(both, cents((190 + 675) / (120 + 90) * 100 - 100));
  assert.equal(rest, cents((others[1] / others[0]) * 100 - 100));
  assert.match(choice, /without the work/);
  assert.deepEqual(made("due").table, made("rise").table);
  // “Multiplied by four”: true, and not enough.
  assert.equal(Math.round((lamp[1] + shelves[1]) / (lamp[0] + shelves[0])), 4);
});

test("page by page: one success, one page that only followed the season", () => {
  const season = others[1] / others[0], { lampAlone, lamp: one, shelves: two, choice } = expected("due");
  assert.deepEqual([lampAlone, one, two], [lamp[0] * season, lamp[1] - lamp[0] * season, shelves[1] - shelves[0] * season]);
  assert.ok(one / lampAlone < 0.06 && two > 500);
  assert.match(choice, /^No clear effect/);
});

test("in euros, without the clicks of the ads, in an ordinary month", () => {
  const text = made("worth").context;
  for (const fact of ["540 clicks", "€0.20 a click", "400 paid clicks", "420 in November", "multiplied by 1.5", "1.5 orders", "€18.60"]) assert.ok(text.includes(fact), fact);
  const moved = 400 * 1.5 - 420, fresh = 540 - moved, november = cents(fresh * 0.015 * 18.6 + moved * 0.2);
  assert.deepEqual(expected("worth"), { moved, fresh, november, usual: cents(november / 1.5) });
});

test("what comes next, without the money already spent", () => {
  const text = made("next").context, { shelves: keep, lamp: stop, again, choice } = expected("next");
  for (const fact of ["€90.96", "€1.26", "€20 a month", "€400", "€45.22", "€1,700"]) assert.ok(text.includes(fact), fact);
  assert.equal(cents((10 / 1.5) * 0.02 * 9.42), 1.26);
  assert.equal(cents(6000 * 0.04 * 0.02 * 9.42), 45.22);
  assert.equal(1300 + 10 * 40, 1700);
  assert.deepEqual([keep, stop], [cents(90.96 - 20), cents(1.26 - 20)]);
  let bank = -400, months = 0;
  while (bank < 0) { bank += 45.22 - 20; months++; }
  assert.equal(again, months);
  assert.match(choice, /^Not at all/);
  const advice = MISSIONS[0].recommendation.modelAnswer.join(" ");
  for (const figure of ["50%", "540 clicks", "only 10", "180 of these", "€90.96", "€20", "€1.26", "€400", "16 months", "€1,700"]) assert.ok(advice.includes(figure), figure);
  assert.ok(advice.split(/\s+/).length <= MISSIONS[0].recommendation.limit);
});

test("it is a normal Finance mission", () => {
  const m = lessonById["mission.proof"];
  assert.ok(CHAPTERS.find((c) => c.id === "acquisition").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
});
