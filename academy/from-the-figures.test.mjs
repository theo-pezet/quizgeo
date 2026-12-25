// A wrong answer made with the figures of the question: say which calculation
// it was, only when the figures leave no doubt.
import assert from "node:assert/strict";
import test from "node:test";
import { LESSONS, exerciseFor, itemOf } from "./content/index.mjs";
import { fromTheFigures, fromTheSteps } from "./typical-mistakes.mjs";
import { beginItem, load, submitItem } from "./progress.mjs";

const refs = LESSONS.flatMap((l) => (l.exercises ?? []).map((x) => itemOf(l.id, x.id).ref));
const casesOf = (ref, from, to) => Array.from({ length: to - from }, (_, i) => exerciseFor({ ...ref, seed: from + i }));
const say = (id, seed, key, answer) => {
  const ref = refs.find((r) => r.id === id), ex = exerciseFor({ ...ref, seed });
  return fromTheFigures(ex.data, casesOf(ref, 1, 9), ex.fields.find((f) => f.key === key), answer(ex.raw));
};

test("a subtraction, an addition, a figure copied, an upside-down division", () => {
  assert.match(say("math.share", 30, "share", (r) => r.total - r.part), /^You calculated \S+ − \S+\. Here, divide: \S+ ÷ \S+\.$/);
  assert.match(say("math.share", 30, "share", (r) => r.total + r.part), /Here, divide/);
  assert.match(say("math.share", 30, "share", (r) => r.part), /^This is a figure of the question: “Orders from returning customers”/);
  assert.match(say("math.per-unit", 30, "perUnit", (r) => Math.round((r.clicks / r.spend) * 100) / 100), /It is the other way round/);
});

test("the calculation named is the right one in cases never looked at", () => {
  const number = (text) => Number(text.replaceAll(",", "").replace(/[%×]/, "")) / 1;
  let named = 0;
  for (const ref of refs) {
    const others = casesOf(ref, 1, 9);
    if (others[0].sheet) continue;
    for (const ex of casesOf(ref, 100, 125)) for (const f of ex.fields) {
      if (f.type === "choice") continue;
      const v = ex.data.map((d) => Number(/[\d,]+(?:\.\d+)?/.exec(d.value)?.[0].replaceAll(",", ""))).filter(Boolean);
      if (v.length > 8) continue;
      for (const a of v) for (const b of v) for (const x of [a + b, a - b, a * b, a / b]) {
        const typed = Number(x.toFixed(f.decimals));
        const text = fromTheFigures(ex.data, others, f, typed);
        const m = /(?:divide|multiply|add|take away|round): (\S+) ([+−×÷]) (\S+?)( × 100)?\.$/.exec(text ?? "");
        if (!m) continue;
        named++;
        const [p, q] = [number(m[1]), number(m[3])], oneShare = m[1].endsWith("%") !== m[3].endsWith("%");
        let value = { "+": p + q, "−": p - q, "×": p * q, "÷": p / q }[m[2]] * (m[4] ? 100 : 1);
        if (oneShare && m[2] === "×") value /= 100;
        if (oneShare && m[2] === "÷") value *= m[3].endsWith("%") ? 100 : 0.01;
        assert.ok(Math.abs(value - f.expected) <= 0.5 * 10 ** -f.decimals + 1e-6, `${ref.id}.${f.key}: ${text} gives ${value}, not ${f.expected}`);
      }
    }
  }
  assert.ok(named > 1000, String(named));
});

test("silence when it could be chance, and never on the right answer", () => {
  const field = { key: "a", unit: "", expected: 0.4, decimals: 2 };
  const data = [{ label: "Part", value: "96" }, { label: "All", value: "240" }];
  const same = { data, fields: [field] };
  assert.equal(fromTheFigures(data, [], field, 144), null, "without other cases, nothing is known");
  assert.equal(fromTheFigures(data, Array(8).fill(same), field, 0.4), null);
  assert.equal(fromTheFigures(data, Array(8).fill(same), field, 7), null);
  assert.equal(fromTheFigures(data, Array(8).fill(same), field, 512), null);
  assert.equal(fromTheFigures(undefined, Array(8).fill(same), field, 512), null);
  // The same places give another calculation elsewhere: it was chance here.
  assert.equal(fromTheFigures(data, Array(8).fill({ data, fields: [{ ...field, expected: 0.9 }] }), field, 144), null);
});

test("the learner reads it after a real answer", () => {
  const s = load({}).state;
  const lesson = LESSONS.find((l) => (l.exercises ?? []).some((x) => itemOf(l.id, x.id).ref.id === "math.share"));
  const item = lesson.exercises.find((x) => itemOf(lesson.id, x.id).ref.id === "math.share");
  beginItem(s, lesson.id, item.id, { seed: 30 });
  const [slot, open] = Object.entries(s.pending)[0];
  const [total, part] = open.snapshot.data.map((d) => Number(d.value.replaceAll(",", "")));
  const { items } = submitItem(s, slot, { share: String(total - part) });
  assert.match(items[0].message, /^You calculated .* Here, divide: /);
});

test("a result on the way is recognised; an operand or the answer is not", () => {
  const field = { key: "orders", unit: "", expected: 50, decimals: 0 };
  const steps = ["Clicks: 200,000 × 1% = 2,000", "Orders: 2,000 × 2.5% = 50", "Check: 0.5 = 12 × 3"];
  assert.equal(fromTheSteps(steps, field, 2000), "This figure is on the way, but the question asks for another one: “Clicks: 200,000 × 1% = 2,000”");
  for (const x of [50, 12, 200000, 7, 999]) assert.equal(fromTheSteps(steps, field, x), null, String(x));
  assert.equal(fromTheSteps(undefined, field, 2000), null);
  assert.match(fromTheSteps(["Difference: €10 − €25 = −€15"], field, -15), /on the way/);
});

test("no message from the steps on a right answer, whatever the exercise", () => {
  for (const ref of refs) for (const ex of casesOf(ref, 1, 6)) for (const f of ex.fields) if (f.type !== "choice" && typeof f.expected === "number") assert.equal(fromTheSteps(ex.steps, f, f.expected), null, ref.id);
});
