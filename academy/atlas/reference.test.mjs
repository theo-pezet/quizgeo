// The Web tab of the Library: every exercise has its lesson there.
import test from "node:test";
import assert from "node:assert/strict";
import { webReference } from "./reference.mjs";
import { findReference } from "../python/reference.mjs";
import { ATLAS_WORK_ITEMS } from "./content.mjs";
import { ATLAS_JS_MODULE2_WORK_ITEMS } from "./js-curriculum-content.mjs";
import { ATLAS_JS_DOM_WORK_ITEMS } from "./js-dom-curriculum.mjs";
import { FORMS_COURSES } from "./forms-curriculum.mjs";

const modules = webReference();
const notes = modules.flatMap((m) => m.notes);

test("every web exercise is there, in the order of the path, with words and an example", () => {
  const items = [...ATLAS_WORK_ITEMS, ...ATLAS_JS_MODULE2_WORK_ITEMS, ...ATLAS_JS_DOM_WORK_ITEMS, ...FORMS_COURSES.flatMap((c) => c.items)];
  assert.deepEqual(notes.map((n) => n.title).sort(), items.map((i) => i.title).sort());
  assert.deepEqual(modules.map((m) => m.title.match(/^Module (\w+)/)[1]), ["0A", "0", "1", "1B", "1C", "2", "2B", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]);
  for (const n of notes) {
    assert.ok(n.paragraphs.length && n.paragraphs.every((p) => p.length > 20), n.title);
    assert.ok(n.code.length && n.code.every((c) => typeof c === "string"), n.title);
  }
});

test("a search finds the lesson that explains a word", () => {
  for (const word of ["preventDefault", "flex-wrap", "querySelector", "addEventListener", "aria-expanded", "@media"])
    assert.ok(findReference(notes, word).length > 0, word);
});
