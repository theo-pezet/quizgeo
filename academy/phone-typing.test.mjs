// Phones and documents change signs while one types: straight quotes become
// curly, -- becomes a long dash, ... one single character. Each lab says so.
import assert from "node:assert/strict";
import test from "node:test";
import { validateSynchronousSource } from "../prototypes/atlas-js-isolation-poc/shared/js-subset.mjs";
import { jsHelp } from "./atlas/js-help.mjs";
import { readPage } from "./atlas/page-engine.mjs";
import { explain } from "./python/errors.mjs";

const problems = (code) => readPage(code).problems.join("\n");

test("HTML: curly quotes around a value are named once, and nothing else is blamed", () => {
  for (const code of ["<p class=“offer”>x</p>", "<p id=\"a\" class=“big offer”>x</p>", "<img src=\"lamp\" alt=“Oak lamp, lit”>", "<a href=‘#order’>x</a>", "<label for = “name”>x</label>", "<input required type=“email”>"]) {
    const found = readPage(code).problems;
    assert.equal(found.length, 1, code + found);
    assert.match(found[0], /are curly\. HTML needs straight ones/, code);
  }
  assert.match(problems("<style>p { font-family: “Georgia”; }</style><p>x</p>"), /these quotes are curly; CSS needs straight ones/);
});

test("HTML: curly quotes in a sentence are ordinary writing", () => {
  for (const code of ["<p>He said “yes”, then class=“offer”.</p>", "<p class=\"offer\">“Best cup” 2026</p>"]) assert.equal(problems(code), "", code);
  assert.doesNotMatch(problems("<img src=\"lamp\" alt=\"“Best lamp” of the year\">"), /curly/);
});

test("HTML: a long page without curly quotes is read quickly", () => {
  const start = Date.now();
  readPage("<p " + "a ".repeat(4000) + "<p " + "a=b ".repeat(4000));
  assert.ok(Date.now() - start < 1000);
});

test("JavaScript: dashes, dots and signs", () => {
  const says = (code) => jsHelp(code, { ...validateSynchronousSource(code, { syntax: 2 }), line: 1 });
  assert.match(says("let n = 3; n = n — 1;"), /dash is too long/);
  assert.match(says("let n = 3; n—;"), /-- to take away 1/);
  assert.match(says("const a = […b];"), /three dots/);
  assert.match(says("const ok = 3 ≥ 2;"), /does not know this sign/);
  assert.match(says("const a = “Hi”;"), /quotes are curly/);
});

test("Python: the messages of the real interpreter get their explanation", () => {
  const says = (line, message) => explain(`  File "main.py", line 1\n    ${line}\n    ^\nSyntaxError: ${message}\n`).fix;
  assert.match(says("a ≥ 1", "invalid character '≥' (U+2265)"), /!=, <= or >=/);
  assert.match(says("print(…)", "invalid character '…' (U+2026)"), /looks like three dots/);
  assert.match(says("a =\u00a01", "invalid non-printable character U+00A0"), /special space/);
});

test("SQL inside Python: the messages of SQLite get their explanation", () => {
  const says = (message) => explain(`Traceback (most recent call last):\n  File "main.py", line 3, in <module>\n    db.execute(query)\nsqlite3.OperationalError: ${message}\n`).fix;
  for (const message of ["no such column: ‘Web’", "no such column: “Web”", "near \"shop’\": syntax error"]) assert.match(says(message), /quotes around this text are curly/, message);
  assert.match(says("near \"≥\": syntax error"), /Write >=/);
  assert.match(says("near \"—\": syntax error"), /dash is too long/);
  assert.match(says("near \"select\u00a0\": syntax error"), /special space/);
  assert.match(says("no such column: Web"), /No column is named Web/);
});
