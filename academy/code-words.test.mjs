// The words of code: each one leads to an activity that exists and speaks of it.
import assert from "node:assert/strict";
import test from "node:test";
import { CODE_WORDS } from "./code-words.mjs";
import { TRADE_WORDS, findTradeWords } from "./trade-words.mjs";
import { exerciseById } from "./python/content/index.mjs";
import { webReference } from "./atlas/reference.mjs";

const words = CODE_WORDS.flatMap((x) => x.words);
const web = new Map(webReference().flatMap((m) => m.notes).map((n) => [n.action.replace(/^atlas-(?:forms-|lesson-)?open-/, ""), n]));

test("each word leads to an activity that speaks of it", () => {
  const names = [...TRADE_WORDS.flatMap((x) => x.words), ...words].map((w) => w.word.toLowerCase());
  assert.equal(new Set(names).size, names.length);
  // Words that the activity shows without naming them, or names in another way.
  const shown = { String: "quote", Boolean: "if ", Parameter: "it receives a value", "Regular expression": "re.search", HTML: "tags", Refactoring: "in one place", URL: "address", "HTTP status": "404", Encoding: "utf-8", Cache: "remember", Overfitting: "never saw", Hallucination: "invent" };
  const silent = [];
  for (const w of words) {
    const note = exerciseById[w.activity] ?? web.get(w.activity);
    assert.ok(note, `${w.word}: ${w.activity}`);
    assert.ok(w.fr && /[.?]$/.test(w.text) && w.text.length < 200, w.word);
    const text = JSON.stringify(note).toLowerCase();
    if (![w.word, w.long, shown[w.word]].some((x) => x && text.includes(x.toLowerCase()))) silent.push(`${w.word}: ${w.activity}`);
  }
  assert.deepEqual(silent, []);
});

test("found by the French name too", () => {
  const first = (query) => findTradeWords(query, [...TRADE_WORDS, ...CODE_WORDS])[0]?.words[0]?.word;
  for (const [query, word] of [["balise", "Tag"], ["boucle", "Loop"], ["jointure", "Join"], ["depot", "Repository"], ["jeton", "Token"]]) assert.equal(first(query), word, query);
});
