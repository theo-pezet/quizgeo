import test from "node:test";
import assert from "node:assert/strict";
import { codeStuckText, dailyPick, lessonItems, missesInARow, missingBasis, nextAfter, nextFinanceStep, paceOffers, solved, toRework } from "./next-step.mjs";
import { attemptLabel } from "./evidence.mjs";
import { CHAPTERS, itemOf, lessonById } from "./content/index.mjs";

const did = (lessonId, itemId, ...results) => ({ id: `${lessonId}|${itemId}`, lessonId, itemId, skills: results.map((_, i) => `s${i}`), results: Object.fromEntries(results.map((r, i) => [`s${i}`, r])), startedAt: "2026-12-25T10:00:00.000Z" });
const next = (attempts) => nextFinanceStep(attempts, attempts.at(-1), { chapters: CHAPTERS, lessonById });

test("the next step is the first one not passed after the current one", () => {
  assert.equal(nextAfter(["a", "b", "c", "d"], new Set(["b"]), "a"), "c");
  assert.equal(nextAfter(["a", "b"], new Set(["b"]), "b"), null, "nothing left after it: never sent back");
  assert.equal(nextAfter(["a", "b"], new Set(), "unknown"), null);
});

test("Finance: the next exercise of the lesson, then its checks, then the next lesson", () => {
  const lessons = CHAPTERS.flatMap((c) => c.lessons);
  const markup = lessonById["fin.markup"], after = lessonById[lessons[lessons.indexOf("fin.markup") + 1]];
  const attempts = [did("fin.markup", markup.exercises[0].id, "correct")];
  assert.deepEqual(next(attempts), { title: markup.exercises[1].title, action: `l-item-fin.markup|${markup.exercises[1].id}` });
  for (const x of markup.exercises.slice(1)) attempts.push(did("fin.markup", x.id, "correct", "correct"));
  assert.deepEqual(next(attempts), { title: "Quick check", action: "l-item-fin.markup|check" });
  attempts.push(did("fin.markup", "check", "correct"));
  assert.deepEqual(next(attempts), { title: after.title, action: "l-lesson-" + after.id });
  // An early attempt named the question. An exercise and a question may share an id.
  assert.equal(next([...attempts.slice(0, -1), did("fin.markup", "check-" + markup.checks[0].id, "correct")]).title, after.title);
  assert.equal(next([did("fin.revenue", "units-price", "correct"), did("fin.revenue", "net-revenue", "correct"), did("fin.revenue", "vat", "correct")]).title, "Quick check");
  // A mission stays in its own steps.
  const steps = lessonById["mission.qbr"].exercises;
  assert.equal(next([did("mission.qbr", steps[0].id, "correct")]).title, steps[1].title);
  assert.equal(next([did("mission.qbr", steps.at(-1).id, "correct")]), null);
  assert.equal(next([{ mode: "pro", results: {} }]), null);
});

test("every step it can name opens a real item", () => {
  for (const id of CHAPTERS.flatMap((c) => c.lessons)) for (const item of lessonItems(lessonById[id])) assert.ok(itemOf(id, item), `${id}|${item}`);
});

test("half a success is not called solved", () => {
  const state = { helpEvents: [] };
  assert.equal(solved(did("fin.markup", "x", "correct", "incorrect")), false);
  assert.equal(attemptLabel(state, did("fin.markup", "x", "correct", "correct")), "Solved on your own");
  assert.equal(attemptLabel(state, did("fin.markup", "x", "correct", "incorrect")), "Partly solved on your own");
  assert.equal(solved({}), false);
});

test("the formula of the day changes every day and goes round all of them", () => {
  const items = ["a", "b", "c"];
  const on = (day, hour) => dailyPick(items, new Date(2026, 11, day, hour));
  assert.equal(on(25, 0), on(25, 23));
  assert.deepEqual([on(25, 9), on(26, 9), on(27, 9)].sort(), items);
  assert.equal(dailyPick([], new Date()), null);
});

test("repeated misses: counted in a row, and the first unsolved basis is named", () => {
  const ok = (x) => x;
  assert.deepEqual([[], [true], [false, true], [true, false, false], [false, false, false]].map((l) => missesInARow(l, ok)), [0, 0, 0, 2, 3]);
  const markup = lessonById["fin.markup"];
  assert.equal(missingBasis(markup, [], lessonById).id, markup.prerequisites[0]);
  assert.equal(missingBasis(markup, [did(markup.prerequisites[0], "x", "correct")], lessonById), null);
  assert.equal(missingBasis(lessonById["acq.blended"], [], lessonById).id, "acq.cac");
  assert.equal(missingBasis(lessonById["acq.blended"], [{ mode: "train", results: { cac: "correct" } }], lessonById), null, "the CAC workspace counts");
  assert.equal(codeStuckText(2, 3), "");
  assert.match(codeStuckText(3, 1), /next hint/);
  assert.match(codeStuckText(5, 0), /All hints are open/);
});

test("pace: the next lesson, the first unfinished practice, the first unfinished mission", () => {
  const all = { chapters: CHAPTERS, lessonById };
  assert.deepEqual(paceOffers([], all), [null, null, null]);
  const [first, second] = CHAPTERS[0].lessons;
  const one = lessonById[first].exercises;
  const [light, training, deep] = paceOffers([did(first, one[0].id, "correct")], all);
  assert.equal(light.action, `l-lesson-${second}`);
  assert.equal(training.action, `l-item-${first}|${one[1].id}`);
  assert.equal(lessonById[deep.action.slice(9)].kind, "mission");
  const everything = Object.values(lessonById).flatMap((l) => (l.exercises ?? []).map((x) => did(l.id, x.id, "correct")));
  assert.equal(paceOffers(everything, all)[0].action, "l-lesson-acq.cac");
  everything.push({ mode: "train", results: { cac: "partial" } }); // the CAC workspace
  assert.deepEqual(paceOffers(everything, all), [null, null, null]);
});

test("Deep work: the mission the learner is ready for, or has started", () => {
  const all = { chapters: CHAPTERS, lessonById };
  const deep = (...lessons) => paceOffers(lessons.map((id) => did(id, lessonById[id].exercises[0].id, "correct")), all)[2].action;
  const missions = CHAPTERS.flatMap((c) => c.missions ?? []);
  const used = new Set(missions.flatMap((id) => lessonById[id].prerequisites));
  assert.equal(deep(CHAPTERS[0].lessons.find((id) => !used.has(id))), `l-lesson-${missions[0]}`, "nothing prepared: the order of the programme");
  for (const id of missions) assert.equal(deep(...lessonById[id].prerequisites), `l-lesson-${id}`, id);
  assert.equal(deep(...lessonById["mission.drafts"].prerequisites, "mission.quiet"), "l-lesson-mission.quiet", "a started mission first");
});

test("to work on again: only the exercises whose latest result is not complete, the newest first", () => {
  const r = (key, day, ok) => ({ key, at: `2026-12-${day}T10:00:00.000Z`, ok });
  const list = [r("a", "03", false), r("a", "01", true), r("b", "04", true), r("b", "02", false), r("c", "05", false)];
  assert.deepEqual(toRework(list).map((x) => x.key), ["c", "a"]);
  assert.deepEqual(toRework([]), []);
});
