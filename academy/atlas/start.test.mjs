// ATLAS Module 0A: the first page, written in HTML and a little CSS.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import * as C from "./forms-curriculum.mjs";
import { readPage } from "./page-engine.mjs";
import { START_ITEMS, START_SKILLS } from "./start-curriculum.mjs";

const item = (name) => START_ITEMS.find((i) => i.id === `atlas.forms-start-${name}`);
const grade = (i, code) => C.gradeForms(i, 0, C.observeRules(i, code));
const failed = (g) => g.checks.filter((c) => !c.passed).map((c) => c.id);

test("every exercise is well formed, its solution passes and its starter does not", () => {
  const covered = new Set();
  for (const i of START_ITEMS) {
    assert.deepEqual(Object.keys(i.skillChecks).sort(), [...i.skills].sort());
    for (const [skill, checks] of Object.entries(i.skillChecks)) covered.add(skill), assert.ok(checks.length && checks.every((c) => i.checks[c]), i.id);
    assert.deepEqual(i.rules.map((r) => r.check), Object.keys(i.checks), i.id);
    assert.equal(i.hints.length, 3);
    assert.equal(C.courseOf(i).module, "0A");
    assert.deepEqual(failed(grade(i, i.solution)), [], i.id);
    assert.ok(failed(grade(i, i.starter)).length, i.id);
    assert.ok(failed(grade(i, "")).length, i.id);
    assert.deepEqual(readPage(i.example).problems, [], i.id);
    // Nothing that has not been shown yet, and no complete document.
    assert.doesNotMatch(i.solution + i.example, /<(?!\/?(?:h1|h2|p|ul|li|a|style)\b|!--)/, i.id);
  }
  assert.deepEqual([...covered].sort(), Object.keys(START_SKILLS).sort());
});

test("the tags to repair are announced one at a time, with their line", () => {
  let code = item("repair").starter;
  for (const [expected, from, to] of [[/line 3 is not closed/, "Lamps<h1>", "Lamps</h1>"], [/<\/h1> on line 3 closes nothing/, "us</h1>", "us</h2>"], [/<p> on line 2 is/, "boats.\n", "boats.</p>\n"], [/<paragraph> is not part/, /paragraph>/g, "p>"]]) {
    assert.match(grade(item("repair"), code).results[0].actual, expected);
    code = code.replace(from, to);
  }
  assert.deepEqual(failed(grade(item("repair"), code)), []);
});

// [exercise, mistake, text of the solution, replacement, check that fails, words of the explanation]
const MUTANTS = [
  ["title", "the old title", "Harbor Lamps", "My first page", "title-right", "It should say “Harbor Lamps”"],
  ["title", "the title twice", "</h1>\n", "</h1>\n<h1>Harbor Lamps</h1>\n", "title-right", "one main title"],
  ["title", "a title instead of a paragraph", /p>/g, "h2>", "words-under", "is in <h2>. Put it in <p>"],
  ["title", "words without a tag", /<\/?p>/g, "", "words-under", "There is no <p>"],
  ["title", "no slash", "</p>", "<p>", "clean", "is never closed"],
  ["title", "no full stop", "boats.", "boats", "words-under", "full stop"],
  ["title", "the paragraph first", /(<h1>.*\n)(<p>.*\n)/, "$2$1", "words-under", "above the title"],
  ["repair", "a sentence deleted", "<p>Dock Road 4, by the harbor.</p>\n", "", "all-there", "Dock Road 4"],
  ["repair", "the second title as a main title", /h2>/g, "h1>", "all-there", "one main title"],
  ["list", "one line for three lamps", /<li>[^]*<\/li>/, "<li>Pier lamp, Anchor lamp, Lighthouse lamp</li>", "lamps-listed", "its own <li>"],
  ["list", "numbers", /ul>/g, "ol>", "lamps-listed", "write <ul>"],
  ["list", "paragraphs in the list", /li>/g, "p>", "clean", "cannot be directly inside <ul>"],
  ["list", "the title inside the list", "<h2>Our lamps</h2>\n<ul>", "<ul>\n<h2>Our lamps</h2>", "clean", "cannot be directly inside <ul>"],
  ["list", "a lamp forgotten", "  <li>Anchor lamp</li>\n", "", "lamps-listed", "Anchor lamp"],
  ["list", "main titles for the parts", /h2>/g, "h1>", "two-parts", "one main title"],
  ["list", "the address in the list", "<p>Dock Road 4</p>", "", "address-there", "Dock Road 4"],
  ["link", "the # in the id", 'id="address"', 'id="#address"', "place-named", "only for the link"],
  ["link", "no # in the link", 'href="#address"', 'href="address"', "link-works", "no # in front"],
  ["link", "another name", 'id="address"', 'id="find-us"', "place-named", "should be “address”"],
  ["link", "the id on the paragraph", '<h2 id="address">Find us</h2>\n<p>', '<h2>Find us</h2>\n<p id="address">', "place-named", "Put it on the title"],
  ["link", "click here", "Find the shop", "Click here", "link-works", "Say where it goes"],
  ["link", "an empty link", "Find the shop", "", "link-works", "nobody can see it"],
  ["link", "at the bottom", /( *<p><a[^]*?<\/p>\n)([^]*)/, "$2$1", "link-works", "Put it before the lamps"],
  ["colours", "the dot in the HTML", 'class="offer"', 'class=".offer"', "offer-seen", "only in the CSS"],
  ["colours", "no dot in the CSS", ".offer {", "offer {", "offer-seen", "Nothing sets the background"],
  ["colours", "an id", 'class="offer"', 'id="offer"', "offer-seen", "an id, not a class"],
  ["colours", "every paragraph", ".offer {", "p {", "others-same", "not for every p"],
  ["colours", "the class on both", "<p>Dock", '<p class="offer">Dock', "others-same", "address changed too"],
  ["colours", "the background of the titles", "color: teal", "background-color: teal", "titles-teal", "Nothing sets the colour"],
  ["colours", "another colour", "color: teal", "color: green", "titles-teal", "should be teal"],
  ["colours", "no room", " padding: 12px;", "", "offer-seen", "touch the edge"],
  ["colours", "colour spelled the British way", "h2 { color", "h2 { colour", "clean", "CSS:"],
  ["page", "a link to nowhere", 'id="steps"', 'id="step"', "jumps", 'nothing in the page has id="steps"'],
  ["page", "only a link to another site", 'href="#steps"', 'href="https://www.example.org/"', "jumps", "Add one that goes to a part of this page"],
  ["page", "an empty part", /<p>Cut[^]*$/, "", "parts", "nothing under “The steps”"],
  ["page", "two lines", "  <li>One onion</li>\n", "", "listed", "2 lines"],
  ["page", "a short beginning", /A warm soup[^<]*<a[^]*?<\/a>/, "Good soup", "opening", "2 words"],
  ["page", "a colour that cannot be read", "teal", "ivory", "coloured", "darker"],
  ["page", "a colour on the list only", "h1, h2 {", "li {", "coloured", "does not change the colour of a title"],
];
test("plausible mistakes fail the check that targets them, with a useful sentence", () => {
  for (const [name, label, from, to, check, words] of MUTANTS) {
    const i = item(name), code = i.solution.replace(from, to);
    assert.notEqual(code, i.solution, `${name}: ${label}`);
    const result = grade(i, code).results.find((r) => r.check === check);
    assert.equal(result.passed, false, `${name}: ${label}`);
    assert.ok(result.actual.includes(words), `${name}: ${label}: ${result.actual}`);
  }
});

const OTHERS = [
  ["title", "<H1> Harbor Lamps </H1><P>We make lamps from old boats.</P>"],
  ["title", "<main><h1>Harbor Lamps</h1><p>We make <strong>lamps</strong> from old boats.</p><p>Open every day.</p></main>"],
  ["list", "<h1>Harbor Lamps</h1><section><h2>Our lamps</h2><ul><li>Lighthouse lamp</li><li>pier lamp</li><li>Anchor lamp</li></ul></section><section><h2>Find us</h2><p>Dock Road 4.</p></section>"],
  ["link", '<h1>Harbor Lamps</h1><a href="#address">Our address</a><h2>Our lamps</h2><h2 id=\'address\'>Find us</h2><p>Dock Road 4</p>'],
  ["colours", '<style>h2 { color: #008080 } p.offer { background: #E6F2F0; padding: 12px 12px }</style><h1>Harbor Lamps</h1><h2>This week</h2><p class="big offer">Two lamps for the price of one.</p><h2>Find us</h2><p>Dock Road 4</p>'],
  ["page", item("page").solution + '<p>More on <a href="https://www.example.org/soup">another site</a>, or <a href="mailto:soup@example.org">by mail</a>.</p>'],
  ["page", '<style>h1 { color: rgb(120, 20, 20); }</style><h1>Chess club</h1><p>We meet in the library on Mondays.</p><h2 id="rules">Rules</h2><ol><li>Be kind</li><li>Be quiet</li><li>Have fun</li></ol><h2>More</h2><p><a href="#rules">Read the rules</a></p>'],
];
test("other right answers pass", () => {
  for (const [name, code] of OTHERS) assert.deepEqual(failed(grade(item(name), code)), [], `${name}: ${JSON.stringify(grade(item(name), code).results.filter((r) => !r.passed).map((r) => r.actual))}`);
});

test("the way through the modules: 0A first for a beginner, never for someone further on", () => {
  const module = (number, passed = false, draftAt = null) => ({ number, items: [{ passed, draftAt }, { passed: false }] });
  const order = (...modules) => C.modulesToFollow(modules).map((m) => m.number);
  assert.deepEqual(order(module(0), module(1), module("0A"), module("1C"), module(2)), ["0A", 0, 1, "1C", 2]);
  assert.deepEqual(order(module(0, true), module(1), module("0A"), module("1C"), module(2)), [0, 1, "1C", 2], "someone in Module 0 goes on");
  assert.deepEqual(order(module(0), module("0A"), module("1C"), module(2, true)), [0, 2]);
  assert.deepEqual(order(module(0, true), module("0A", false, "2026-12-25T09:00:00Z")), ["0A", 0], "opened by choice: it stays");
});

// Frozen once published: any difference needs a new version, not a new value here.
const FINGERPRINTS = {
  "atlas.forms-start-title@1": "00a3f4bf032d3e8d00088b93ee2479d9",
  "atlas.forms-start-repair@1": "eae07c1405a390ac4f1d7efad128a986",
  "atlas.forms-start-list@1": "0994739d29eb89a1ddd44691639aa7a6",
  "atlas.forms-start-link@1": "3549fea2fbf4dc7b8ddc48f1cd3c9782",
  "atlas.forms-start-colours@1": "0d87b3227b35acc31fdcc2c78dfe5480",
  "atlas.forms-start-page@1": "605271f50ded83eb0d90b5776f29c2da",
};
test("published exercises are frozen: v1 fingerprints", () => {
  const facts = (i) => { const { solution, solutionNote, hints, concept, example, rules, ...frozen } = i; return { ...frozen, plan: C.buildFormsPlan(i, 0) }; };
  assert.deepEqual(Object.fromEntries(START_ITEMS.map((i) => [`${i.id}@${i.version}`, createHash("sha256").update(JSON.stringify(facts(i))).digest("hex").slice(0, 32)])), FINGERPRINTS);
});
