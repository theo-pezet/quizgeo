// The SEO plan: every expected answer and every figure of the texts, found
// again here from the facts a learner reads, not from the code of the mission.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-seo.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";

const number = (text) => Number(String(text).replace("−", "-").replace(/[€,%]/g, ""));
const cents = (x) => Number(x.toFixed(2));
const made = (id) => STEPS[`mission.seo.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));

test("the report: totals, never the average of the rates", () => {
  const rows = made("report").table.rows.map(([words, shown, , clicks]) => ({ words, shown: number(shown), clicks: number(clicks) }));
  const rate = (lines) => cents((100 * lines.reduce((n, r) => n + r.clicks, 0)) / lines.reduce((n, r) => n + r.shown, 0));
  const { all, without, choice } = expected("report");
  assert.deepEqual([all, without], [rate(rows), rate(rows.filter((r) => r.words !== "harbor and pine"))]);
  assert.ok(rows.at(-1).clicks > rows.slice(0, -1).reduce((n, r) => n + r.clicks, 0) * 3);
  assert.match(choice, /already know the shop/);
});

test("from clicks to euros, with the table as it is shown", () => {
  const rows = made("orders").table.rows.map(([page, shown, now, then, buy, order]) => ({ page, shown: number(shown), now: number(now), then: Number(then.split("%")[0]), buy: number(buy), order: number(order) }));
  const worth = rows.map((r) => cents(((r.shown * (r.then - r.now)) / 100) * (r.buy / 100) * r.order));
  const answers = expected("orders");
  assert.deepEqual([answers.lamp, answers.shelves, answers.table], worth);
  assert.deepEqual(worth, [90.43, 125.55, -28.51]);
  assert.ok(worth[2] < 0 && rows[2].shown === Math.max(...rows.map((r) => r.shown)));
  assert.match(answers.choice, /^The table/);
});

test("the ads already bring a part of the clicks", () => {
  assert.deepEqual(expected("ads"), { fresh: 450 - 180, orders: cents(270 * 0.015 * 18.6), saved: 180 * 0.2, total: cents(75.33 + 36) });
});

test("month by month, the plan is paid back in month 14", () => {
  let bank = -1300;
  const at = {};
  for (let month = 1; month <= 18; month++) {
    bank += (month <= 3 ? 0 : month <= 6 ? 0.5 : 1) * 201.76 - 40;
    at[month] = cents(bank);
  }
  const first = Object.keys(at).map(Number).find((m) => at[m] >= 0);
  assert.deepEqual(expected("payback"), { year: at[12], later: at[18], month: first });
  assert.ok(at[13] < 0 && at[14] > 0);
  // The advice: position 5 for the lamp, and ads instead of the work.
  const lower = cents((6000 * 0.04 * 0.02 * 9.42).toFixed(2) * 1 + 111.33), text = MISSIONS[0].recommendation.modelAnswer.join(" ");
  assert.ok(text.includes(`€${cents(13.5 * lower - 1300 - 720)}`), String(cents(13.5 * lower - 2020)));
  for (const figure of ["€201.76", "−€266.80", "month 14", "€703.76", "€5.40", "€28.51"]) assert.ok(text.includes(figure), figure);
  assert.ok(MISSIONS[0].recommendation.alternatives[1].includes(`€${cents(0.2 / 0.015)}`));
  assert.ok(text.split(/\s+/).length <= MISSIONS[0].recommendation.limit);
});

test("it is a normal Finance mission", () => {
  const m = lessonById["mission.seo"];
  assert.ok(CHAPTERS.find((c) => c.id === "acquisition").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
});
