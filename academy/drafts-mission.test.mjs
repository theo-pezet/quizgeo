// Can the assistant write our product pages? Every expected answer and every
// figure of the texts, found again from the facts a learner reads.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, STEPS } from "./content/mission-drafts.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";

const cents = (x) => Number(x.toFixed(2));
const made = (id) => STEPS[`mission.drafts.${id}@1`]();
const expected = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.type === "choice" ? f.options[f.expected] : f.expected]));

test("one draft: each statement is confirmed, contradicted or unknown", () => {
  const sheet = made("read").context, said = Object.fromEntries(made("read").table.rows);
  const verdict = { 1: ["same", "solid oak"], 2: ["same", "42 cm"], 3: ["against", "bulb not included"], 4: ["against", "guarantee of 2 years"], 5: ["same", "3 to 5 days"], 6: ["unknown", "customers"], 7: ["unknown", "il"] };
  assert.deepEqual(Object.keys(said), Object.keys(verdict));
  const found = { same: 0, against: 0, unknown: 0 };
  for (const [n, [kind, words]] of Object.entries(verdict)) {
    found[kind]++;
    if (kind === "same") assert.ok(said[n].includes(words) && sheet.includes(words), said[n]);
    if (kind === "against") assert.ok(!said[n].includes(words) && sheet.includes(words), said[n]);
    if (kind === "unknown") assert.ok(!/customer|\boil/i.test(sheet.split("Nothing else")[0]), said[n]);
  }
  const { choice, ...counts } = expected("read");
  assert.deepEqual(counts, found);
  assert.match(choice, /^Remove it/);
});

test("the trial: shares of 40, then the same share of 200", () => {
  const [ready, small, wrong] = made("trial").table.rows.map((r) => Number(r[1]));
  assert.equal(ready + small + wrong, 40);
  const { choice, ...rest } = expected("trial");
  assert.deepEqual(rest, { ready: (100 * ready) / 40, wrong: (100 * wrong) / 40, pages: (200 * wrong) / 40 });
  assert.match(choice, /^Around 30/);
  // “3 or 10 instead of 6”: two standard errors around the trial, rounded inwards.
  const spread = 2 * Math.sqrt(40 * 0.15 * 0.85);
  assert.ok(6 - spread < 3 && 6 + spread > 10);
});

test("the price of a finished text", () => {
  const text = made("cost").context;
  for (const fact of ["€0.10", "6 minutes", "4 more", "10 more", "€30", "8 drafts", "and 6 a false", "€12", "€300"]) assert.ok(text.includes(fact), fact);
  const minutes = 40 * 6 + 8 * 4 + 6 * 10, each = cents(minutes / 60 * 30 / 40 + 0.1);
  let pages = 0, bank = -300;
  while (bank < 0) { pages++; bank += 12 - each; }
  assert.deepEqual(expected("cost"), { minutes, each, saved: cents(200 * 12 - 200 * each - 300), from: pages });
});

test("without any reading: returns, and what they leave out", () => {
  const text = made("skip").context;
  for (const fact of ["€4.15", "30 of the 200", "4 orders", "20%", "€9"]) assert.ok(text.includes(fact), fact);
  const returns = 30 * 4 * 0.2, lost = returns * 9;
  let months = 0;
  while (months * lost < 200 * 4.15) months++;
  const { choice, ...rest } = expected("skip");
  assert.deepEqual(rest, { returns, lost, months });
  assert.match(choice, /^The promises/);
});

test("the model answer uses the right figures, and stays short", () => {
  const { modelAnswer, limit } = MISSIONS[0].recommendation, advice = modelAnswer.join(" ");
  for (const figure of ["40 drafts", "26 were ready", "6 said something false", "around 30", "€4.25", "€12", "€1,250", "€216"]) assert.ok(advice.includes(figure), figure);
  assert.ok(advice.split(/\s+/).length <= limit);
  for (const [id, make] of Object.entries(STEPS)) assert.doesNotMatch(JSON.stringify(make()), /undefined|NaN|\.00\b/, id);
});

test("it is a normal Finance mission", () => {
  const m = lessonById["mission.drafts"];
  assert.ok(CHAPTERS.find((c) => c.id === "business").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
});

test("someone who looks for AI texts finds the mission", async () => {
  const { searchAcademy, searchEntry } = await import("./search.mjs");
  const m = MISSIONS[0], entry = searchEntry({ kind: "mission", title: m.title, subtitle: m.summary, keywords: m.keywords, category: "Mission" });
  for (const typed of ["AI", "chatbot", "ChatGPT", "copywriter", "product description", "fact check", "hallucination"]) assert.equal(searchAcademy([entry], typed).results.length, 1, typed);
});
