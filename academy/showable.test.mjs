// An open exercise whose saved figures are damaged opens again, with the same case.
import test from "node:test";
import assert from "node:assert/strict";
import { GENERATORS, LESSONS } from "./content/index.mjs";
import { beginItem, help, helpOf, initial, openedItem, showable, slotOf, submitItem } from "./progress.mjs";

const all = LESSONS.flatMap((l) => (l.exercises ?? []).map((e) => [l.id, e.id]));

test("what the page makes is always showable, before and after saving", () => {
  for (const [lesson, item] of all) for (const seed of [1, 7]) {
    const p = beginItem(initial(), lesson, item, { seed });
    assert.ok(showable(p.snapshot), `${lesson}/${item}`);
    assert.ok(showable(JSON.parse(JSON.stringify(p.snapshot))), `${lesson}/${item}, saved`);
  }
  assert.ok(Object.keys(GENERATORS).length > 0);
});

test("damaged figures are made again: same case, same help, and the answer counts", () => {
  const spoil = [(x) => { x.context = []; }, (x) => { x.question = null; }, (x) => { delete x.data; }, (x) => { x.table = {}; }, (x) => { x.chart = "x"; }, (x) => { x.fields = []; }, (x) => { x.fields[0] = null; }, (x) => { x.fields[0].label = { a: 1 }; }, (x) => { delete x.fields[0].key; }, (x) => { x.fields.at(-1).options = null; }, (x) => { x.fields.at(-1).options = []; }];
  for (const [i, harm] of spoil.entries()) {
    const s = initial(), slot = slotOf("mission.winter", "hotel"), p = beginItem(s, "mission.winter", "hotel", { seed: 3 }), good = structuredClone(p);
    help(s, "hint", p.skills, "hint 1");
    harm(p.snapshot);
    assert.equal(showable(p.snapshot), false, `spoil ${i}`);
    assert.deepEqual(openedItem(s, slot), good, `spoil ${i}`);
    assert.equal(helpOf(s, p.id).length, 1);
    const { attempt } = submitItem(s, slot, Object.fromEntries(good.snapshot.fields.map((f) => [f.key, String(f.expected)])));
    assert.ok(Object.values(attempt.results).every((r) => r === "correct"));
  }
  const [lesson, item] = all.find(([l, e]) => beginItem(initial(), l, e).snapshot.sheet);
  for (const harm of [(x) => { x.sheet = true; }, (x) => { delete x.sheet; }, (x) => { x.sheet.variants = -1; }, (x) => { x.sheet.variants[0] = null; }, (x) => { x.sheet.cells = []; }, (x) => { x.fields[0].key = "a"; }]) {
    const s = initial(), p = beginItem(s, lesson, item), good = structuredClone(p.snapshot);
    harm(p.snapshot);
    assert.deepEqual(openedItem(s, slotOf(lesson, item)).snapshot, good);
  }
});

test("good figures are never replaced, even when they are older than the page", () => {
  const s = initial(), p = beginItem(s, "bud.cash", LESSONS.find((l) => l.id === "bud.cash").exercises[0].id);
  p.snapshot.context = "The text that was shown on the day.";
  assert.equal(openedItem(s, slotOf(p.lessonId, p.itemId)).snapshot.context, "The text that was shown on the day.");
});

test("a damaged chart is made again", () => {
  for (const [lesson, item, ...harms] of [
    ["math.data", "chart", (c) => { c.values = null; }, (c) => { c.values[1] = "x"; }, (c) => { c.labels = {}; }, (c) => { c.type = "pie"; }, (c) => { c.title = []; }],
    ["cust.ltv-cac", "payback", (c) => { c.series = []; }, (c) => { c.series[0].values = {}; }, (c) => { c.series[0] = null; }, (c) => { c.reference = true; }, (c) => { delete c.type; }],
  ]) for (const [i, harm] of [(c, x) => { x.chart = { a: 1 }; }, ...harms].entries()) {
    const s = initial(), p = beginItem(s, lesson, item), good = structuredClone(p.snapshot);
    harm(p.snapshot.chart, p.snapshot);
    assert.deepEqual(openedItem(s, slotOf(lesson, item)).snapshot, good, `${lesson} ${i}`);
  }
});
