// The groups of a long chapter: every lesson once, and never a lesson before
// the one it builds on.
import test from "node:test";
import assert from "node:assert/strict";
import { CHAPTERS } from "./content/program.mjs";
import { LESSONS, lessonById } from "./content/index.mjs";
import { GROUPS, groupsOf, nextHere } from "./content/groups.mjs";

test("the groups hold each lesson of the chapter once, in the order of the programme", () => {
  for (const id of Object.keys(GROUPS)) assert.ok(CHAPTERS.some((c) => c.id === id), id);
  for (const c of CHAPTERS) {
    const groups = groupsOf(c), all = groups.flatMap(([, ids]) => ids);
    assert.deepEqual([...all].sort(), [...c.lessons].sort(), c.id);
    if (c.lessons.length > 9) assert.ok(groups.length > 1, `${c.id} is long: it needs groups`);
    for (const [title, ids] of groups) {
      assert.deepEqual(ids, c.lessons.filter((x) => ids.includes(x)), `${c.id}, ${title}`);
      if (GROUPS[c.id]) assert.ok(title.length > 5 && title.length < 50 && ids.length > 1, title);
    }
    all.forEach((id, i) => {
      for (const p of lessonById[id].prerequisites) if (all.includes(p)) assert.ok(all.indexOf(p) < i, `${id} is shown before ${p}`);
    });
  }
});

test("the next lesson is the first one without an answer, once something was done", () => {
  const c = CHAPTERS.find((x) => x.id === "acquisition"), order = groupsOf(c).flatMap(([, ids]) => ids);
  assert.equal(nextHere(c, () => false), null);
  assert.equal(nextHere(c, (id) => id === order[0]), order[1]);
  assert.equal(nextHere(c, (id) => id === order[5]), order[0]);
  assert.equal(nextHere(c, () => true), null);
});

test("the list of lessons keeps each chapter in one piece: the library shows one title for each", () => {
  const seen = LESSONS.filter((l) => l.formula).map((l) => l.chapter).filter((c, n, all) => c !== all[n - 1]);
  assert.deepEqual(seen, [...new Set(seen)]);
});
