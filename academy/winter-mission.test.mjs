// Good orders, empty account. Every expected answer and every figure of the
// texts, found again from the facts a learner reads.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-winter.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";
import { searchAcademy, searchEntry } from "./search.mjs";

const made = (id) => STEPS[`mission.winter.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));
const says = (id, facts) => { for (const fact of facts) assert.ok(made(id).context.includes(fact), `${id}: ${fact}`); };

// One list of movements for the three months, and an account that follows it.
const usual = [["Oct", 18000 - 21000], ["Nov", 20000 - 24000], ["Dec", 34000 - 25000]];
const hotel = [["Nov", -300 * 22]], late = [["Nov", 6000], ["Dec", -300 * 22]];
const adverts = (sold) => [["Nov", -6000], ["Nov", -240 * 30], ["Dec", sold * 75], ["Dec", -sold * 10]];
const end = (month, ...lists) => 12000 + lists.flat().filter(([m]) => ["Oct", "Nov", "Dec"].indexOf(m) <= ["Oct", "Nov", "Dec"].indexOf(month)).reduce((sum, [, x]) => sum + x, 0);

test("the end of the year as usual, and its lowest point", () => {
  const { choice, ...rest } = expected("usual");
  assert.deepEqual(made("usual").table.rows, [["October", "€18,000", "€21,000"], ["November", "€20,000", "€24,000"], ["December", "€34,000", "€25,000"]]);
  says("usual", ["€12,000"]);
  assert.deepEqual(rest, { october: end("Oct", usual), november: end("Nov", usual), december: end("Dec", usual) });
  assert.ok(rest.november < Math.min(rest.october, rest.december));
  assert.match(choice, /lowest/);
});

test("the hotel: what it earns, and when it pays", () => {
  says("hotel", ["300 lamps", "€40", "€22", "10 December", "60 days"]);
  const { choice, ...rest } = expected("hotel");
  assert.deepEqual(rest, { earn: 300 * 40 - 300 * 22, november: end("Nov", usual, hotel), december: end("Dec", usual, hotel) });
  assert.equal(new Date(Date.UTC(2026, 11, 10 + 60)).toISOString().slice(5, 10), "02-08");
  assert.match(choice, /February/);
});

test("the adverts earn money and dig the hole", () => {
  says("adverts", ["€6,000", "240 more lamps", "€75", "€30", "€10"]);
  const { choice, ...rest } = expected("adverts");
  assert.deepEqual(rest, { earn: 240 * 75 - 240 * 30 - 240 * 10 - 6000, need: 6000 + 240 * 30, november: end("Nov", usual, hotel, adverts(240)), december: end("Dec", usual, hotel, adverts(240)) });
  assert.ok(rest.earn > 0 && rest.november < 0 && rest.december > 0);
  assert.match(choice, /together/);
});

test("the help, the loan, and the bad case", () => {
  says("help", ["50%", "€12,000", "€6,600", "9%", "€2,000"]);
  const { choice, ...rest } = expected("help"), november = end("Nov", usual, late, adverts(240)), borrow = 2000 - november, interest = Math.round((borrow * 0.09 * 100) / 12) / 100;
  assert.deepEqual(rest, { november, borrow, interest, half: end("Dec", usual, late, adverts(120)) - interest });
  assert.ok(rest.half > 2000, "the answer says that it holds");
  assert.match(choice, /small loan/);
});

test("the model answer decides first, uses the right figures, and stays short", () => {
  const { modelAnswer, limit } = MISSIONS[0].recommendation, advice = modelAnswer.join(" ");
  assert.ok(advice.startsWith("Yes to both, if"));
  for (const figure of ["−€14,800", "€5,400", "€2,400", "€6,000", "€6,600", "€4,200", "€31.50", "€7,968.50"]) assert.ok(advice.includes(figure), figure);
  assert.ok(advice.split(/\s+/).length <= limit, String(advice.split(/\s+/).length));
  for (const [id, make] of Object.entries(STEPS)) assert.doesNotMatch(JSON.stringify(make()), /undefined|NaN|\.00\b/, id);
});

test("it is a normal Finance mission, found by the words people use", () => {
  const m = lessonById["mission.winter"];
  assert.ok(CHAPTERS.find((c) => c.id === "budgeting").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
  const entry = searchEntry({ kind: "mission", title: m.title, subtitle: m.summary, keywords: m.keywords, category: "Mission" });
  for (const typed of ["cash flow", "payment terms", "trésorerie", "bank loan"]) assert.equal(searchAcademy([entry], typed).results.length, 1, typed);
});
