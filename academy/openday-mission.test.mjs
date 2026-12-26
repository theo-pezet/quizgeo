// The open day. Every expected answer and every figure of the texts, found again
// here from the facts a learner reads, not from the code of the mission.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-openday.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";
import { getFormsItem } from "./atlas/forms-curriculum.mjs";

const cents = (x) => Number(x.toFixed(2));
const made = (id) => STEPS[`mission.openday.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));
const table = (id) => made(id).table.rows.map((r) => r.slice(1).map((x) => Number(x.replace(/[€,]/g, ""))));
const booked = 140, came = 91;

test("three places, and the rate of all of them", () => {
  const rows = table("channels"), e = expected("channels"), sum = (i) => rows.reduce((s, r) => s + r[i], 0);
  assert.deepEqual([e.news, e.group, e.cafe], rows.map(([v, b]) => cents((b / v) * 100)));
  assert.equal(sum(1), booked);
  assert.equal(e.all, cents((booked / sum(0)) * 100));
  assert.match(e.choice, /café convinces best, and the newsletter fills/);
});

test("more visitors, and a smaller share", () => {
  const [last, now] = table("came"), e = expected("came");
  assert.deepEqual(now, [booked, came]);
  assert.deepEqual([e.growth, e.last, e.share, e.points], [cents((31 / 60) * 100), 75, 65, -10]);
  assert.equal(last[1] / last[0], 0.75);
  assert.match(e.choice, /^More people came, and a smaller part/);
  assert.match(made("came").steps.join(" "), /fell by 13\.33%/);
});

test("one average for the day", () => {
  const [am, pm] = table("spent"), e = expected("spent");
  assert.equal(am[0] + pm[0], came);
  assert.equal(e.total, am[0] * am[1] + pm[0] * pm[1]);
  assert.equal(e.each, e.total / came);
  assert.match(made("spent").fields.at(-1).label, /€10\.50/);
});

test("what the day leaves", () => {
  const text = made("again").context, e = expected("again");
  for (const fact of ["€300", "40% of the sales", "spends €9 on"]) assert.ok(text.includes(fact), fact);
  assert.equal(e.left, cents(819 * 0.4));
  assert.equal(e.result, cents(819 * 0.4 - 300));
  assert.equal(e.need, Math.ceil(300 / (9 * 0.4)));
  assert.ok(60 < e.need && e.need < came, "last year would have lost money, and this year does not");
  assert.equal(e.missing, 0.75 * booked - came);
  assert.match(e.choice, /^Once more/);
  const m = MISSIONS[0].recommendation, advice = m.modelAnswer.join(" ");
  for (const figure of ["91 people", "52% more", "140 bookings", "65%", "75%", "10 points", "49 places", "€9,", "€27.60", "84 visitors", "14 more", "50 visits"]) assert.ok(advice.includes(figure), figure);
  assert.ok(advice.split(/\s+/).length <= m.limit, String(advice.split(/\s+/).length));
});

test("it is a normal Finance mission, on the day that the page announces", () => {
  const m = lessonById["mission.openday"];
  assert.ok(CHAPTERS.find((c) => c.id === "math").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(id.startsWith("math.") && skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
  assert.ok(m.brief[0].includes("13 June") && getFormsItem("atlas.forms-page-share").solution.includes("Saturday 13 June"));
});
