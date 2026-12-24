import assert from "node:assert/strict";
import test from "node:test";
import { ATLAS_MODULE_0, ATLAS_WORK_ITEMS, atlasWorkItem } from "./content.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";
import { FOUNDATION_LESSONS } from "./foundations-lessons.mjs";

test("every HTML and CSS exercise has a lesson, from the exercise or from here", () => {
  assert.deepEqual(Object.keys(FOUNDATION_LESSONS), [...ATLAS_MODULE_0.activityIds, ATLAS_MODULE_0.projectId]);
  for (const item of ATLAS_WORK_ITEMS) assert.ok(Boolean(item.explanation) !== Boolean(FOUNDATION_LESSONS[item.id]), item.id);
});

test("an example is readable code about another page, and does not solve the exercise", () => {
  for (const [id, { text, example }] of Object.entries(FOUNDATION_LESSONS)) {
    assert.ok(text.length >= 2 && text.every((t) => t.length <= 420), id);
    assert.ok(example.title && example.note && example.html);
    if (id !== ATLAS_MODULE_0.projectId) assert.doesNotMatch(example.html + example.css, /Harbor|Pine/);
    for (const line of (example.html + "\n" + example.css).split("\n")) assert.ok(line.length <= 60, line);
    const item = atlasWorkItem(id);
    for (const html of [example.html, item.starterHtml]) for (const css of [example.css, item.starterCss]) {
      assert.equal(evaluateAtlasWork(id, { html, css }).ok, false, id);
    }
  }
});
