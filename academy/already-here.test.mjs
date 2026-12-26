// What the planned labs announce must exist, under this very name.
import test from "node:test";
import assert from "node:assert/strict";
import { ALREADY_HERE, alreadyHere } from "./already-here.mjs";
import { CHAPTERS, lessonById } from "./content/index.mjs";
import { getFormsItem } from "./atlas/forms-curriculum.mjs";
import { MODULES, exerciseById } from "./python/content/index.mjs";
import { PLANNED_LABS } from "./labs.mjs";

const titleOf = (action) => {
  const after = (start) => (action.startsWith(start) ? action.slice(start.length) : null);
  if (after("l-lesson-")) return lessonById[after("l-lesson-")]?.title;
  if (after("l-chapter-")) return CHAPTERS.find((c) => c.id === after("l-chapter-"))?.title;
  if (after("atlas-forms-open-")) return getFormsItem(after("atlas-forms-open-"))?.title;
  if (after("py-open-")) return exerciseById[after("py-open-")]?.title;
  if (after("learn-module-python-")) return MODULES[Number(after("learn-module-python-"))]?.title;
};

test("each link leads to work of this name, once", () => {
  const all = Object.values(ALREADY_HERE).flat();
  for (const x of all) assert.equal(titleOf(x.action), x.title, x.action);
  assert.equal(new Set(all.map((x) => x.action)).size, all.length);
});

test("each planned lab says what exists, and ATLAS stays out of a copy without it", () => {
  for (const lab of PLANNED_LABS) if (lab.id !== "web-development") {
    assert.ok(alreadyHere(lab.id, { atlas: true }).length >= 3, lab.id);
    assert.ok(alreadyHere(lab.id).length >= 2 && alreadyHere(lab.id).every((x) => x.lab !== "ATLAS"), lab.id);
  }
  assert.deepEqual(Object.keys(ALREADY_HERE).filter((id) => !PLANNED_LABS.some((lab) => lab.id === id)), []);
  assert.deepEqual(alreadyHere("web-development"), []);
});
