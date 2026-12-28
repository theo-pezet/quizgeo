// QA13 LOAD ON DEMAND: the lightweight shell catalogs must stay exact copies
// of the published content they represent, never a new source of content.
import assert from "node:assert/strict";
import test from "node:test";
import { PY_MODULE_CATALOG, PY_EXERCISE_CATALOG, PY_PARTS_CATALOG, PY_AFTER_FIRST_LINES } from "../python/content/catalog.mjs";
import { PY_REFERENCE_CATALOG } from "../python/reference-catalog.mjs";
import { pythonReference } from "../python/reference.mjs";
import { MODULES, PARTS, exerciseById } from "../python/content/index.mjs";
import { FIRST_LINES } from "../python/content/first-lines.mjs";
import { ATLAS_MODULE_CATALOG, ATLAS_WORK_ITEM_CATALOG, ATLAS_SKILL_CATALOG, ATLAS_JS_MODULE_CATALOG, ATLAS_FORMS_COURSE_CATALOG } from "./catalog.mjs";
import { ATLAS_MODULES, ATLAS_WORK_ITEMS, ATLAS_SKILLS } from "./content.mjs";
import { ATLAS_JS_MODULE2_WORK_ITEMS } from "./js-curriculum-content.mjs";
import { ATLAS_JS_DOM_WORK_ITEMS } from "./js-dom-curriculum.mjs";
import { FORMS_COURSES } from "./forms-curriculum.mjs";
import { WEB_REFERENCE_CATALOG } from "./web-notes-catalog.mjs";
import { WEB_NOTE_TITLES } from "./web-note-titles.mjs";
import { webReference } from "./reference.mjs";
import { ATLAS_STATE_SCHEMA as CATALOG_SCHEMA, ATLAS_STATE_VERSION as CATALOG_VERSION } from "./version.mjs";
import { ATLAS_STATE_SCHEMA, ATLAS_STATE_VERSION } from "./contract.mjs";

test("Python catalog metadata and reference explanations match the published content", () => {
  assert.deepEqual(PY_MODULE_CATALOG.map((m) => m.id), MODULES.map((m) => m.id));
  for (const [i, m] of MODULES.entries()) {
    const c = PY_MODULE_CATALOG[i];
    assert.deepEqual([c.title, c.summary, c.recap], [m.title, m.summary, m.recap]);
    assert.deepEqual(c.exercises.map((e) => [e.id, e.title, e.kind, e.goal]), m.exercises.map((e) => [e.id, e.title, e.kind, e.goal]));
  }
  assert.deepEqual(PY_PARTS_CATALOG, PARTS.map((p) => ({ title: p.title, from: p.from })));
  const firstIds = new Set(FIRST_LINES.map((e) => e.id));
  const after = MODULES[0].exercises.find((e) => !firstIds.has(e.id));
  assert.deepEqual(PY_AFTER_FIRST_LINES, { id: after.id, title: after.title });
  assert.deepEqual(PY_EXERCISE_CATALOG, Object.fromEntries(MODULES.flatMap((m) => m.exercises.map((e) => [e.id, { id: e.id, title: e.title }]))));
  assert.equal(Object.keys(PY_EXERCISE_CATALOG).length, Object.keys(exerciseById).length);
  assert.deepEqual(PY_REFERENCE_CATALOG, pythonReference(MODULES));
});

test("ATLAS catalogs match the published modules, work items, skills and JS curricula", () => {
  assert.deepEqual(ATLAS_MODULE_CATALOG, ATLAS_MODULES.map((m) => ({ id: m.id, number: m.number, title: m.title, summary: m.summary, activityIds: m.activityIds })));
  assert.deepEqual(ATLAS_WORK_ITEM_CATALOG, ATLAS_WORK_ITEMS.map((w) => ({ id: w.id, moduleId: w.moduleId, title: w.title, version: w.version, kind: w.kind, summary: w.summary })));
  assert.deepEqual(ATLAS_SKILL_CATALOG, ATLAS_SKILLS);
  const strip = (t) => t.replace(/^Mini-project [--] /, "");
  const expected = [
    { id: "module2", number: 2, title: "JavaScript fundamentals", summary: "Values, decisions, functions, lists and debugging. Ends with the calculation engine of a Harbor & Pine order.", items: ATLAS_JS_MODULE2_WORK_ITEMS.map((i) => ({ id: i.id, title: strip(i.title), evaluationRef: i.evaluationRef, version: i.version, action: "atlas-js-open-activity:" + i.id })) },
    { id: "module3", number: 3, title: "The page and its events", summary: "Find elements, change text and styles, react to clicks. Ends with the Harbor & Pine shopping cart.", items: ATLAS_JS_DOM_WORK_ITEMS.map((i) => ({ id: i.id, title: strip(i.title), evaluationRef: i.evaluationRef, version: i.version, action: "atlas-lesson-open-" + i.id })) },
  ];
  assert.deepEqual(ATLAS_JS_MODULE_CATALOG.map(({ items, ...meta }) => meta), expected.map(({ items, ...meta }) => meta));
  assert.deepEqual(ATLAS_JS_MODULE_CATALOG.map((m) => m.items), expected.map((m) => m.items));
  assert.deepEqual(ATLAS_FORMS_COURSE_CATALOG, FORMS_COURSES.map((course) => ({ module: course.module, title: course.title, items: course.items.map((item) => ({ id: item.id, title: item.title })) })));
});

test("the on-demand Web library notes and compact title map match webReference()", () => {
  const web = webReference();
  assert.deepEqual(WEB_REFERENCE_CATALOG, web);
  const map = {};
  for (const m of web) for (const n of m.notes) map[n.action.replace(/^atlas-(?:forms-|lesson-)?open-/, "")] = { action: n.action, title: n.title };
  assert.deepEqual(WEB_NOTE_TITLES, map);
});

test("the small shell schema constants match the full ATLAS contract", () => {
  assert.equal(CATALOG_SCHEMA, ATLAS_STATE_SCHEMA);
  assert.equal(CATALOG_VERSION, ATLAS_STATE_VERSION);
});
