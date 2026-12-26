// The words of the job: each one is taught where it says, and no abbreviation of
// the lessons is left without a definition.
import assert from "node:assert/strict";
import test from "node:test";
import { LESSONS, lessonById } from "./content/index.mjs";
import { TRADE_WORDS, findTradeWords, wordsHere } from "./trade-words.mjs";

const words = TRADE_WORDS.flatMap((x) => x.words);
const textOf = (lesson) => JSON.stringify({ ...lesson, id: "", prerequisites: [] });
// Not words to define: functions of a spreadsheet, other tools, countries, notations.
const APART = "SUM AVERAGE ROUND REF SUMIF COUNTIF SUMIFS XLOOKUP VLOOKUP FALSE TRUE IFERROR COUNTA COUNT VALUE TRIM LOWER LEFT RIGHT MID LEN FIND EDATE EOMONTH WEEKDAY DAY MONTH MIN MAX IF VAR STDEV INC CSV JOIN SQL ATLAS NOT II IP AI TV FR EUR SD SE CI EV".split(" ");

test("each word leads to a lesson that speaks of it", () => {
  assert.equal(new Set(words.map((w) => w.word)).size, words.length);
  for (const w of words) {
    const lesson = lessonById[w.lesson];
    assert.ok(lesson, w.word);
    // No lesson is about ROI alone, and “Experimental design” says experiment: A/B test.
    if (w.word === "ROI" || w.word === "A/B test") continue;
    const text = textOf(lesson).toLowerCase();
    assert.ok([w.word, w.long].some((name) => name && text.includes(name.toLowerCase())), `${w.word}: ${w.lesson}`);
    assert.ok(w.fr && /[.?]$/.test(w.text) && w.text.length < 260, w.word);
  }
});

test("every abbreviation of the lessons is defined", () => {
  const met = new Set(LESSONS.flatMap((l) => textOf(l).match(/\b[A-Z][A-Z]{1,6}\b/g) ?? []));
  const known = new Set([...words.map((w) => w.word), ...APART]);
  assert.deepEqual([...met].filter((x) => !known.has(x)), []);
});

test("a word is found by its letters, its long name or its French name", () => {
  const first = (query) => findTradeWords(query)[0]?.words[0]?.word;
  for (const [query, word] of [["cac", "CAC"], ["lifetime", "LTV"], ["panier moyen", "AOV"], ["écart-type", "Standard deviation"], ["ecart type", "Standard deviation"], ["cout par clic", "CPC"], ["seuil de rentabilite", "Break-even"], ["chiffre d'affaires", "Net revenue"]])
    assert.equal(first(query), word, query);
  assert.deepEqual(findTradeWords("zzz"), []);
  assert.equal(findTradeWords("").flatMap((x) => x.words).length, words.length);
});

test("a lesson announces the words that another one teaches, never its own nor those of a model answer", () => {
  const here = (id) => wordsHere(lessonById[id]).map((w) => w.word);
  assert.ok(here("acq.first-order").includes("LTV") && here("fin.contribution").includes("COGS"));
  assert.ok(!here("acq.cac").includes("CAC") && !here("stat.sample").includes("Variance"));
  for (const l of LESSONS) {
    const found = wordsHere(l);
    assert.ok(found.length <= 10, l.id);
    if (l.kind !== "mission") continue;
    const seen = JSON.stringify([l.summary, l.brief, l.dossier, l.recommendation.prompt]).toLowerCase();
    for (const w of found) assert.ok(seen.includes(w.word.toLowerCase()), `${l.id}: ${w.word}`);
  }
});
