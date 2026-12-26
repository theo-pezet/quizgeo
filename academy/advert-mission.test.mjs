// Should we pay for these clicks? Every expected answer and every figure of the
// texts, found again here from the facts a learner reads.
import test from "node:test";
import assert from "node:assert/strict";
import { getFormsItem } from "./atlas/forms-curriculum.mjs";
import { MISSIONS, STEPS } from "./content/mission-advert.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";

const made = (id) => STEPS[`mission.advert.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} and ${b}`);
const lamp = 20.4 - 9.4, number = (t) => Number(t.replace(/[€,]/g, ""));

test("the first week, and the two pages", () => {
  const a = expected("first"), b = expected("page");
  for (const fact of ["€20.40", "€9.40", "2,000 clicks", "€0.25", "6 lamps"]) assert.ok(made("first").context.includes(fact), fact);
  near(a.leaves, lamp); near(a.each, 500 / 6); near(a.result, 6 * lamp - 500);
  assert.match(a.choice, /one lamp sold/);
  assert.deepEqual(made("page").table.rows.map((r) => r.slice(1)), [["1,000", "3"], ["1,000", "20"]]);
  near(b.rate, 2); near(b.worth, lamp * 0.02); near(b.result, 20 * lamp - 250);
  assert.match(b.choice, /sells more, .* cost too much/);
});

test("“12 or 30” and “almost never” are true", () => {
  // The exact chances of a count of rare events (Poisson).
  const at = (mean, k) => { let p = Math.exp(-mean); for (let i = 1; i <= k; i++) p *= mean / i; return p; };
  const under = (mean, k) => Array.from({ length: k + 1 }, (_, i) => at(mean, i)).reduce((a, b) => a + b, 0);
  assert.ok(under(20, 11) < 0.05 && under(20, 11) > 0.01 && 1 - under(20, 29) < 0.05 && 1 - under(20, 29) > 0.01);
  assert.ok(under(11.5, 3) < 0.01, "the same rate on both sides would give 3 or fewer less than once in 100");
});

test("the searches and the pause, from the tables", () => {
  const rows = made("words").table.rows.map((r) => r.slice(1).map(number)), w = expected("words"), n = expected("name");
  assert.deepEqual([rows.reduce((s, r) => s + r[0], 0), rows.reduce((s, r) => s + r[1], 0)], [2000, 500]);
  [w.name, w.wood, w.cheap].forEach((found, i) => near(found, rows[i][2] * lamp - rows[i][1]));
  assert.match(w.choice, /^Stop “cheap lamp”/);
  assert.ok(STEPS["mission.advert.words@1"]().steps.some((t) => t.includes("the week leaves €6")));
  const [on, off] = made("name").table.rows.map((r) => number(r[1]) + number(r[2]));
  assert.equal(n.added, on - off);
  near(n.real, (on - off) * lamp - 30); near(n.max, (27 * lamp) / 900);
  assert.match(n.choice, /adds little/);
});

test("the advice uses the figures of the steps", () => {
  const r = MISSIONS[0].recommendation, advice = r.modelAnswer.join(" ");
  for (const figure of ["€500", "€200", "€27", "€0.33", "18 lamps", "3 lamps", "€30", "€14.60", "€11"]) assert.ok(advice.includes(figure), figure);
  assert.ok(advice.split(/\s+/).length <= r.limit, String(advice.split(/\s+/).length));
  // The same advert as in ATLAS: a learner who comes from there finds the same shop.
  const page = getFormsItem("atlas.forms-page-landing");
  for (const same of ["2,000 people", "€24", "€20.40", "15%"]) assert.ok(page.brief.includes(same), same);
});

test("it is a normal Finance mission", () => {
  const m = lessonById["mission.advert"];
  assert.ok(CHAPTERS.find((c) => c.id === "acquisition").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).some((i) => i.lessonId !== m.id), id);
  }
});
