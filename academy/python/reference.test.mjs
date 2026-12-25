// The Python tab of the Library: what it holds and what a search finds.
import test from "node:test";
import assert from "node:assert/strict";
import { MODULES } from "./content/index.mjs";
import { findReference, pythonReference } from "./reference.mjs";

const all = pythonReference(MODULES);
const first = (q) => findReference(all, q)[0];

test("every module is there, and nothing is said twice", () => {
  assert.deepEqual([...new Set(all.map((e) => e.module))], MODULES.map((m) => m.title));
  assert.equal(new Set(all.map((e) => e.title + e.text)).size, all.length);
  assert.ok(all.length > 400);
  // The tables of the SQL shop come back in 14 activities: they are not Python.
  assert.ok(!all.some((e) => e.title === "The tables"));
});

test("a search finds a word, a sign or a question", () => {
  assert.match(first("sorted").title, /^sorted/);
  assert.match(first("//").title, /\/\//);
  assert.match(first("LEFT JOIN").title, /LEFT JOIN/i);
  assert.match(first("groupby").title, /groupby/);
  assert.ok(findReference(all, "remainder").length > 0);
  assert.deepEqual(findReference(all, "xyzxyz"), []);
  assert.equal(findReference(all, "  ").length, all.length);
  // A title that holds the word comes before a text that does.
  const titles = findReference(all, "text").map((e) => e.title.toLowerCase().includes("text"));
  assert.equal(titles.lastIndexOf(true), titles.filter(Boolean).length - 1);
});
