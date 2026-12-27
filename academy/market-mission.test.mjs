// The marketplace wants all our products. Every expected answer and every figure
// of the texts, found again from the facts a learner reads.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-market.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";
import { searchAcademy, searchEntry } from "./search.mjs";

const made = (id) => STEPS[`mission.market.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));
const table = (id) => made(id).table.rows.map((r) => r.slice(1).map((x) => Number(x.replace(/[€,]/g, ""))));
const says = (id, facts) => { for (const fact of facts) assert.ok(made(id).context.includes(fact), `${id}: ${fact}`); };

test("one sale: price, commission, cost", () => {
  says("sale", ["15% of the price", "two months"]);
  const [lamp, shelf, box] = table("sale").map(([price, cost]) => price * 0.85 - cost), { choice, ...rest } = expected("sale");
  assert.deepEqual(rest, { lamp, shelf, box });
  assert.equal(table("sale").reduce((n, r) => n + r[2], 0), 400);
  assert.ok(lamp / box > 8.5 && lamp / box < 9);
  assert.match(choice, /small boxes/);
});

test("the trial: three products, one subscription", () => {
  says("trial", ["€55 a month", "during 2 months"]);
  assert.deepEqual(table("trial").map((r) => r[1]), Object.values(expected("sale")).slice(0, 3));
  const [lamp, shelf, box] = table("trial").map(([sold, left, ads]) => sold * left - ads), { choice, ...rest } = expected("trial");
  assert.deepEqual(rest, { lamp, shelf, box, total: lamp + shelf + box - 110 });
  assert.equal(900 / 240, 3.75);
  assert.match(choice, /more in adverts than it leaves/);
});

test("the season, then the sales that changed place", () => {
  says("moved", ["from 800 to 760"]);
  assert.match(made("moved").question, /brought €2,500/);
  const [lamp, shelf, box] = table("moved").map(([before, during, own]) => { const gone = (before * 760) / 800 - during; return { gone, lost: gone * own }; });
  const { choice, ...rest } = expected("moved"), lost = lamp.lost + shelf.lost;
  assert.deepEqual([box.gone, rest], [0, { lamps: lamp.gone, shelves: shelf.gone, lost, added: 2500 - lost }]);
  assert.match(choice, /season did alone/);
  assert.match(made("moved").steps.at(-1), /can be luck/);
});

test("the other plan, and the commission where the lamp adds nothing", () => {
  says("plan", ["€570", "€1,260", "€110", "30 days"]);
  const { choice, ...rest } = expected("plan"), t = expected("trial"), lamp = t.lamp - 20 * 36, shelf = t.shelf - 10 * 24;
  assert.deepEqual([lamp, shelf], [570, 1260]);
  assert.deepEqual([rest.two, rest.year], [lamp + shelf - 110, 12 * (lamp + shelf - 110) / 2]);
  // At this commission, sixty lamps bring exactly what our own site lost.
  assert.ok(Math.abs(60 * (90 * (1 - rest.limit / 100) - 50) - 300 - 720) < 0.5);
  assert.match(choice, /second orders/);
});

test("the model answer uses the right figures, and stays short", () => {
  const { modelAnswer, limit } = MISSIONS[0].recommendation, advice = modelAnswer.join(" ");
  for (const figure of ["400 sales", "240 of them", "€3.75", "lost €180", "€2,500", "20 lamps and 10 shelves", "€960", "€1,540", "€1,720", "€10,320", "Above 25%"]) assert.ok(advice.includes(figure), figure);
  assert.ok(advice.split(/\s+/).length <= limit);
  for (const [id, make] of Object.entries(STEPS)) assert.doesNotMatch(JSON.stringify(make()), /undefined|NaN|\.00\b/, id);
});

test("it is a normal Finance mission, found by the words people use", () => {
  const m = lessonById["mission.market"];
  assert.ok(CHAPTERS.find((c) => c.id === "acquisition").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
  const entry = searchEntry({ kind: "mission", title: m.title, subtitle: m.summary, keywords: m.keywords, category: "Mission" });
  for (const typed of ["amazon", "marketplace", "commission", "cannibalization"]) assert.equal(searchAcademy([entry], typed).results.length, 1, typed);
});
