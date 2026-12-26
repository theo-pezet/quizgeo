import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, exerciseById } from "./content/index.mjs";
import { BRIEFS } from "./content/briefs.mjs";
import { codeParts, codeText } from "../code-text.mjs";
import { instructionsHtml } from "./project-brief.mjs";

// What must never change when a text is laid out again: names of code,
// numbers, constants, and words written in capitals.
// The numbers of a list are not facts of the exercise.
const plain = (text) => text.replace(/^(\*\*)?\d\. /gm, "$1").replace(/(^|[.:] )\d\. (?=[A-Z])/gm, "$1");
const facts = (text) => new Set((plain(text).replace(/(\d),(?=\d{3})/g, "$1").match(/[A-Za-z0-9_]+(?:\.\d+)?/g) ?? []).filter((w) => /[\d_]/.test(w) || /[a-z][A-Z]/.test(w) || /^[A-Z]{2,}$/.test(w) || ["None", "True", "False"].includes(w)));
const quoted = (text) => new Set(text.match(/"[^"]*"/g) ?? []);

test("a laid-out brief loses no name, no number and no special value, and adds none", () => {
  const wrong = {};
  for (const [id, brief] of Object.entries(BRIEFS)) {
    const ex = exerciseById[id];
    assert.ok(ex, id);
    const before = ex.instructions.join("\n"), after = brief.replaceAll("`", "");
    const lost = [...facts(before)].filter((w) => !facts(after).has(w)), added = [...facts(after)].filter((w) => !facts(before).has(w));
    const messages = [...quoted(before)].filter((q) => !after.includes(q));
    if (lost.length + added.length + messages.length) wrong[id] = { lost, added, messages };
  }
  assert.deepEqual(wrong, {});
});

test("a brief has no wall of text left", () => {
  const words = (html) => html.replace(/<[^>]+>/g, " ").trim().split(/\s+/).length;
  for (const e of EXERCISES) {
    const parts = BRIEFS[e.id] ? instructionsHtml(BRIEFS[e.id]).match(/<(p|li)>.*?<\/\1>/gs) : e.instructions.filter((x) => !/Traceback/.test(x));
    const longest = Math.max(...parts.map(words));
    assert.ok(longest <= (BRIEFS[e.id] ? 50 : 62), `${e.id}: a block of ${longest} words`);
  }
});

test("code inside a sentence is shown as code, and words stay words", () => {
  const code = (text) => codeParts(text).filter(([c]) => c).map(([, t]) => t);
  assert.deepEqual(code('Write roas(revenue, spend). Then sort: df.groupby("channel")["cpa"].mean().'), ["roas(revenue, spend)", 'df.groupby("channel")["cpa"].mean()']);
  assert.deepEqual(code("sorted(found, key=lambda t: (-s[t], t))[:k] keeps extra_days, not the page(s) (see step 2)."), ["sorted(found, key=lambda t: (-s[t], t))[:k]", "extra_days"]);
  assert.deepEqual(code("Go to https://shop.example/a_b or write to ann_lee@shop.example. e.g. (one) and/or [two]"), []);
  assert.deepEqual(code('A bracket left open( stays text, "like (this"'), []);
  assert.deepEqual(code("Disable #pay unless terms.checked is true. Use <a href=\"#top\">, not <b>, if 2 < 3 and 4 > 1."), ["#pay", "terms.checked", '<a href="#top">', "<b>"]);
  assert.deepEqual(code("From py3.pd-load, on macOS or an iPhone: 6 ×QUANTITY."), []);
  assert.equal(codeText('5 < max(a, "<i>") & <b>'), "5 &lt; <code>max(a, &quot;&lt;i&gt;&quot;)</code> &amp; <code>&lt;b&gt;</code>");
  // Nothing is lost, in any text of the course.
  for (const e of EXERCISES) for (const t of [...e.instructions, ...e.hints, ...e.docs.map((d) => d[1]), e.takeaway]) assert.equal(codeParts(t).map(([, x]) => x).join(""), t, e.id);
});

test("a line of code in a sentence is one piece, not halves", () => {
  const code = (text) => codeParts(text).filter(([c]) => c).map(([, t]) => t);
  for (const [text, ...pieces] of [
    ["Write const total = price * quantity; under it.", "const total = price * quantity;"],
    ["For numbers: function (a, b) { return a.price - b.price; }. A negative answer puts a first.", "function (a, b) { return a.price - b.price; }"],
    ["Then if (count > 0) { … } else { … } decides.", "if (count > 0) { … } else { … }"],
    ["<p> is a paragraph: <p>Open every day.</p>. The closing tag is </p>.", "<p>", "<p>Open every day.</p>", "</p>"],
    ["It is a mistake: <h2>Hello</h1>.", "<h2>", "</h1>"],
    ["button:hover is for the mouse, :disabled for a button that sleeps.", "button:hover", ":disabled"],
    ["Add padding: 12px; to h2 { color: teal; }.", "padding: 12px;", "h2 { color: teal; }"],
    ["Then total = total + order, once per order.", "total = total + order"],
    ['A line like { name: "Oak lamp", price: 24 } has two values.', '{ name: "Oak lamp", price: 24 }'],
    ["cpa(spend, conversions) raises when spend < 0; add up spend, then divide: spend / conversions.", "cpa(spend, conversions)", "spend < 0", "spend / conversions"],
    ["day += timedelta(days=1) goes on, and roas >= 4 stops.", "day += timedelta(days=1)", "roas >= 4"],
  ]) assert.deepEqual(code(text), pieces, text);
  // A formula in words, a list of choices or a comparison of numbers stays a sentence.
  for (const text of ["ROAS = revenue ÷ spend, and cost = total cents − the sum.", "tp = true positives", "Go from page 1 - 2 to 3 + 4.", "The colour is blue: a word, not code.", "= does not mean “is equal to”.", "return the lamp; thank you.", "2 < 3 and 4 > 1"]) assert.deepEqual(code(text), [], text);
});
