// Global search: a question finds the lesson that answers it, first.
import assert from "node:assert/strict";
import test from "node:test";
import { SYNONYMS, searchAcademy, searchEntry, searchNormalize } from "./search.mjs";

const make = (list) => list.map(([kind, title, subtitle = "", keywords = "", lesson = ""], i) => searchEntry({ kind, title, subtitle, keywords, category: "", lesson }, i));
const ENTRIES = make([
  ["python", "Check a row before using it", "List everything wrong with an import"],
  ["atlas-js", "The first save", "Start a repository", "git module 12"],
  ["note", "re.fullmatch", "Returns a match only if the whole string matches"],
  ["python", "How a model writes", "Build a tiny language model"],
  ["lesson", "Reading data and charts", "Read values from a chart"],
  ["atlas-js", "A title and a paragraph", "Write your first two elements"],
  ["atlas-js", "A picture, and its words", "Add the pictures of the shop"],
  ["lesson", "Break-even point", "How many orders pay the fixed costs"],
  ["python", "API keys", "Read a token from the environment"],
  ["python", "Is B better, or lucky?", "Judge an A/B test by mixing the two groups"],
  ["python", "Write tests that catch bugs", "Write your own tests"],
  ["note", "list.sort() vs sorted()", "sort() reorders the list itself"],
  ["lesson", "Marginal returns"],
  ["lesson", "Gross margin rate"],
  ["python", "Sort the campaigns", "Put a list in order"],
  ["lesson", "Revenue", "What customers paid", "", "A refund goes out of the revenue. A solution is never here."],
]);
const titles = (query) => searchAcademy(ENTRIES, query).results.map((e) => e.title);

test("a word is found from its beginning, not in the middle of others", () => {
  assert.deepEqual(titles("git"), ["The first save"], "not “losing it”");
  assert.equal(titles("api")[0], "API keys");
  assert.ok(!titles("api").includes("A picture, and its words"), "not “a pi…”");
  assert.equal(titles("graph")[0], "Reading data and charts", "not “paragraph”");
  assert.deepEqual(titles("margin"), ["Gross margin rate", "Marginal returns"]);
  assert.deepEqual(titles("fullm"), ["re.fullmatch"]);
  assert.deepEqual(titles("aragraph"), ["A title and a paragraph"], "nothing better: the middle of a word is accepted");
});

test("spaces, hyphens, accents and capitals do not matter", () => {
  for (const query of ["break even", "break-even", "breakeven", "BREAK EVEN", "brèak even", "break e"]) assert.equal(titles(query)[0], "Break-even point", query);
  for (const query of ["ab test", "a/b test", "A/B tests"]) assert.equal(titles(query)[0], "Is B better, or lucky?", query);
  assert.ok(!titles("a/b test").includes("Write tests that catch bugs"));
});

test("other names find the same content, and the page says so", () => {
  assert.equal(searchAcademy(ENTRIES, "chatgpt").also, "language model");
  assert.deepEqual(titles("ChatGPT"), ["How a model writes"]);
  assert.deepEqual(titles("chatbot"), ["How a model writes"]);
  assert.equal(titles("image")[0], "A picture, and its words");
  assert.equal(titles("password")[0], "API keys");
  assert.equal(searchAcademy(ENTRIES, "revenue").also, null);
  for (const query of ["chiffre d'affaires", "Chiffre d’affaires", "ventes"]) assert.equal(titles(query)[0], "Revenue", query);
  assert.equal(titles("trésorerie").length, 0, "nothing invented when the other name is absent too");
  for (const [typed, found] of Object.entries(SYNONYMS)) assert.ok(typed === searchNormalize(typed) && searchNormalize(found) && typed !== found, typed);
});

test("a word with two subjects leads to both, and the last one added hides nothing", () => {
  const entries = ["Ask before you measure: the agreement of the visitor", "A customer asks to be forgotten"].map((title, i) => searchEntry({ kind: "atlas", title }, i));
  const { results, also } = searchAcademy(entries, "GDPR");
  assert.equal(results.length, 2);
  assert.equal(also, "agreement”, “a customer asks to be forgotten");
});

test("a question in words works, exercises before explanations", () => {
  assert.equal(titles("how to sort a list")[0], "Sort the campaigns");
  assert.ok(titles("sort").indexOf("Sort the campaigns") < titles("sort").indexOf("list.sort() vs sorted()"));
  assert.equal(titles("list.sort() vs sorted()")[0], "list.sort() vs sorted()");
});

test("the text of a lesson is the last chance, and nothing is invented", () => {
  assert.deepEqual(titles("refund"), ["Revenue"]);
  for (const query of ["", "   ", "?!", "zzzz-not-published-404", "constructor", "__proto__", "(.*)+$", "a".repeat(400)]) assert.deepEqual(titles(query), [], query.slice(0, 20));
});

test("a long question on a large index stays quick", () => {
  const many = Array.from({ length: 3000 }, (_, i) => searchEntry({ kind: "note", title: `Note ${i}`, subtitle: "a a a a a a a a b ".repeat(20), lesson: "a a a a b ".repeat(60) }, i));
  const start = performance.now();
  for (const query of ["a a a a a a a a a a a a c", "aaaaaaaaaaaaaaaaaaaaaaaac", "note 2999"]) searchAcademy(many, query);
  assert.ok(performance.now() - start < 3000, String(performance.now() - start));
});
