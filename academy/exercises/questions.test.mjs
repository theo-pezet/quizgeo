// “From a question to a number”: the learner must choose, so the page must never
// name the measure before the correction, and each usual slip must be explained.
import test from "node:test";
import assert from "node:assert/strict";
import { SITUATIONS, askedOnce, threeQuestions, whichMeasure } from "./questions.mjs";
import { round2 } from "./kit.mjs";

const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);

test("every question is asked, and the report always tells a possible story", () => {
  const asked = new Set();
  for (const seed of SEEDS) for (const make of [whichMeasure, askedOnce, threeQuestions]) {
    const { raw: m } = make(seed);
    for (const name of m.asks ?? [m.ask]) asked.add(name);
    for (const [key, value] of Object.entries(m)) if (typeof value === "number") assert.ok(Number.isInteger(value) && value > 0, `${key} ${value}`);
    assert.ok(m.fromAds < m.newcomers && m.newcomers < m.orders && m.orders < m.visits && m.returned < m.past);
    assert.ok(m.claimed < m.revenue && m.goods + m.parcels < m.revenue && m.revenue !== m.lastYear);
  }
  assert.deepEqual([...asked].sort(), Object.keys(SITUATIONS).sort());
});

test("the measure is not named before the correction, except in the list to choose from", () => {
  const names = /\bCAC\b|ROAS|\bMER\b|[Cc]ontribution|[Mm]argin|[Bb]reak-even|[Cc]onversion|[Rr]etention|[Rr]unway|[Pp]ayback/;
  for (const seed of SEEDS) for (const make of [whichMeasure, askedOnce, threeQuestions]) {
    const ex = make(seed);
    assert.doesNotMatch([ex.context, ex.question, ...ex.fields.map((f) => f.label), ex.hints[0], ...ex.table.rows.map(([label]) => label)].join(" "), names, ex.id);
  }
});

test("the lines needed are in the short report", () => {
  for (const seed of SEEDS) {
    const { raw: m, table } = whichMeasure(seed), shown = table.rows.map(([, value]) => value.replace(/[€,]/g, ""));
    assert.equal(table.rows.length, 5);
    const used = SITUATIONS[m.ask].line(m).join(" ").match(/[\d,]+(\.\d+)?/g).map((n) => n.replace(/,/g, ""));
    assert.ok(used.filter((n) => shown.includes(n)).length >= 2, `${m.ask}: ${used} in ${shown}`);
  }
});

test("each usual slip is explained, and the right answer never is", () => {
  const seen = new Set();
  for (const seed of SEEDS) {
    const ex = askedOnce(seed), s = SITUATIONS[ex.raw.ask], [field] = ex.fields;
    assert.equal(ex.diagnose("value", field.expected), null);
    s.slips(ex.raw).forEach(([wrong, message], i) => {
      assert.ok(message.length < 170 && /[.?]$/.test(message), message);
      const typed = field.decimals ? round2(wrong) : Math.round(wrong);
      if (Math.abs(typed - field.expected) < 0.011) return;
      assert.ok(ex.diagnose("value", typed), `${ex.raw.ask} ${i}`);
      if (ex.diagnose("value", typed) === message) seen.add(ex.raw.ask + i);
    });
  }
  for (const [name, s] of Object.entries(SITUATIONS)) s.slips(askedOnce(1).raw).forEach((_, i) => assert.ok(seen.has(name + i), `${name} ${i} is never shown`));
  const three = threeQuestions(4);
  for (const f of three.fields) assert.equal(three.diagnose(f.key, f.expected), null);
});
