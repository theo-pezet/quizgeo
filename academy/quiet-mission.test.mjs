// Should we win back quiet customers? Every expected answer and every figure of
// the texts, found again from the facts a learner reads.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-quiet.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";
import { searchAcademy, searchEntry } from "./search.mjs";

const cents = (x) => Number(x.toFixed(2));
const made = (id) => STEPS[`mission.quiet.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));
const says = (id, facts) => { for (const fact of facts) assert.ok(made(id).context.includes(fact), `${id}: ${fact}`); };

test("who is quiet, and who comes back alone", () => {
  says("who", ["200 people", "72 of them", "100 people", "80 do it"]);
  const { choice, ...rest } = expected("who");
  assert.deepEqual(rest, { back: 36, quiet: 200 - 72, later: 72 * 100 / 80 - 72 });
  assert.match(choice, /not ordered again yet/);
});

test("the test: two equal groups, and the customers the letter really brought", () => {
  const [letter, nothing] = made("test").table.rows.map((r) => r.slice(1).map(Number));
  assert.equal(letter[0], nothing[0]);
  says("test", ["800 of them", "€12", "48 customers are back"]);
  const { choice, ...rest } = expected("test");
  assert.deepEqual(rest, { letter: 100 * letter[1] / letter[0], nothing: 100 * nothing[1] / nothing[0], extra: letter[1] - nothing[1] });
  assert.match(choice, /differ only by the letter/);
  // The letter is more than luck (two groups of 400), the simple e-mail not surely.
  const z = (a, b) => (a - b) / 400 / Math.sqrt(((a + b) / 800) * (1 - (a + b) / 800) * (2 / 400));
  assert.ok(z(48, 28) > 1.96 && z(40, 28) < 1.96);
  assert.match(made("better").steps.at(-1), /can be luck/);
});

test("in euros, the campaign loses money, and the three parts add up", () => {
  says("money", ["€24", "€12", "€0.80", "400 were sent", "48 customers", "the second 28"]);
  const letter = cents(48 * (24 - 12) - 400 * 0.8), nothing = 28 * 24, { choice, ...rest } = expected("money");
  assert.deepEqual(rest, { letter, nothing, change: letter - nothing });
  assert.equal(20 * 12 - 320 - 28 * 12, rest.change);
  assert.ok(28 * 12 > 320, "the vouchers of the others are the largest cost");
  assert.match(choice, /28 who were coming anyway/);
});

test("two e-mails", () => {
  says("better", ["€0.02", "40 people", "€12", "all the 48", "€24", "€672"]);
  const plain = cents(40 * 24 - 400 * 0.02), voucher = cents(48 * 12 - 400 * 0.02), { choice, ...rest } = expected("better");
  let need = 0;
  while (cents(need * 12 - 8) < plain) need++;
  assert.deepEqual(rest, { plain, voucher, need });
  assert.ok(voucher < 672 && plain > 672);
  assert.match(choice, /buy later/);
});

test("the model answer uses the right figures, and stays short", () => {
  const { modelAnswer, limit } = MISSIONS[0].recommendation, advice = modelAnswer.join(" ");
  for (const figure of ["48 out of 400", "against 28", "So 20 came", "€256", "€672", "€952", "€280 more", "2,400", "€1,400", "12 more customers"]) assert.ok(advice.includes(figure), figure);
  assert.equal((952 - 672) / 400 * (2400 - 400), 1400);
  assert.ok(advice.split(/\s+/).length <= limit);
  for (const [id, make] of Object.entries(STEPS)) assert.doesNotMatch(JSON.stringify(make()), /undefined|NaN|\.00\b/, id);
});

test("it is a normal Finance mission, found by the words people use", () => {
  const m = lessonById["mission.quiet"];
  assert.ok(CHAPTERS.find((c) => c.id === "customer").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
  const entry = searchEntry({ kind: "mission", title: m.title, subtitle: m.summary, keywords: m.keywords, category: "Mission" });
  for (const typed of ["win back", "loyalty", "coupon", "newsletter", "discount"]) assert.equal(searchAcademy([entry], typed).results.length, 1, typed);
});
