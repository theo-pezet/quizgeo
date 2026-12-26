// The Harbor & Pine path points at real exercises and only reports saved facts.
import assert from "node:assert/strict";
import test from "node:test";
import { atlasWorkItem } from "./atlas/content.mjs";
import { getFormsItem } from "./atlas/forms-curriculum.mjs";
import { lessonById } from "./content/index.mjs";
import { JOURNEY, MONDAY_CASE, OPENDAY_CASE, ADVERT_CASE, SEARCH_CASE, journeySteps } from "./journey.mjs";
import { PRACTICE_TEMPLATES } from "./python/content/harbor-pine.mjs";

const empty = { atlas: null, atlasLoaded: true, atlasError: null, python: null, pythonLoaded: true, pythonError: null };
const states = (data, missions = [], options) => Object.fromEntries(journeySteps({ ...empty, ...data }, missions, options).map((s) => [s.id, s.state]));

test("every step exists in its lab, and another company is named", () => {
  assert.equal(new Set(JOURNEY.map((s) => s.id)).size, JOURNEY.length);
  for (const s of JOURNEY) {
    const target = { atlas: (id) => atlasWorkItem(id) ?? getFormsItem(id), python: (id) => PRACTICE_TEMPLATES[id], finance: (id) => lessonById[id] }[s.lab](s.id);
    assert.ok(target, s.id);
    if (s.company) assert.ok(JSON.stringify(target).includes(s.company), s.company);
  }
});

test("nothing saved: every step is new, and nothing is guessed while reading", () => {
  assert.deepEqual([...new Set(Object.values(states({})))], ["new"]);
  const reading = states({ atlasLoaded: false, pythonError: "broken" });
  assert.equal(reading["atlas.company-page"], "loading");
  assert.equal(reading["harbor-pine-orders"], "error");
  assert.equal(reading["mission.qbr"], "new");
});

test("statuses follow the saved facts", () => {
  const atlas = {
    htmlDrafts: [{ id: "atlas.storefront-collection" }],
    htmlAttempts: [{ activityId: "atlas.company-page", passed: true }, { activityId: "atlas.company-page", passed: false }],
    jsModules: [{ items: [{ id: "atlas.forms-list-shop", draftAt: "2026-12-24", passed: false }, { id: "atlas.forms-checkout", passed: true }] }],
  };
  const python = { projects: { "my report": { template: "harbor-pine-orders" }, other: { template: null } } };
  const got = states({ atlas, python }, [{ id: "mission.qbr", status: "1/4 steps solved" }, { id: "mission.quarter", status: "Not started" }]);
  assert.deepEqual(got, {
    "atlas.company-page": "passed", "atlas.storefront-collection": "started", "atlas.forms-list-shop": "started", "atlas.forms-checkout": "passed",
    "atlas.forms-quality-import": "new", "harbor-pine-orders": "started", "mission.qbr": "started", "mission.quarter": "new",
  });
  assert.equal(journeySteps({ ...empty, python }, []).find((s) => s.lab === "python").action, "py-pjopen-my report");
});

test("without ATLAS, its steps are not offered", () => {
  assert.deepEqual(Object.keys(states({}, [], { atlas: false })), ["harbor-pine-orders", "mission.qbr", "mission.quarter"]);
});

test("a finished mission is passed: solved, and its text written", () => {
  const mission = (more) => [{ id: "mission.qbr", status: "4/4 steps solved", solved: true, finished: false, ...more }];
  assert.equal(states({}, mission())["mission.qbr"], "started", "the recommendation is still to write");
  assert.equal(states({}, mission({ finished: true }))["mission.qbr"], "passed");
});

test("the search case: each step exists, and its status follows the labs", () => {
  for (const s of SEARCH_CASE) assert.ok({ atlas: getFormsItem, python: (id) => PRACTICE_TEMPLATES[id], finance: (id) => lessonById[id] }[s.lab](s.id), s.id);
  const go = (data, missions, options) => journeySteps({ ...empty, ...data }, missions, { steps: SEARCH_CASE, ...options }).map((s) => [s.key, s.state, s.action]);
  assert.deepEqual(go({}, []), [
    ["seo-hand", "new", "l-lesson-mission.seo"], ["seo-all", "new", "py-pjshow-harbor-pine-search"],
    ["seo-page", "new", "atlas-forms-open-atlas.forms-page-search"], ["seo-advice", "new", "l-item-mission.seo|recommend"], ["seo-proof", "new", "l-lesson-mission.proof"], ["seo-move", "new", "py-pjshow-harbor-pine-move"],
  ]);
  const atlas = { jsModules: [{ items: [{ id: "atlas.forms-page-search", passed: true }] }] };
  const python = { projects: { mine: { template: "harbor-pine-search" } } };
  const mission = [{ id: "mission.seo", status: "4/4 steps solved", solved: true, finished: true, written: true }];
  assert.deepEqual(go({ atlas, python }, mission).map(([, state]) => state), ["passed", "started", "passed", "passed", "new", "new"]);
  assert.equal(go({}, [], { atlas: false }).length, 5);
});

test("the Monday case: by hand, the message, then the program", () => {
  const go = (data, missions) => journeySteps({ ...empty, ...data }, missions, { steps: MONDAY_CASE }).map((s) => [s.key, s.state, s.action]);
  assert.deepEqual(go({}, []), [["monday-hand", "new", "l-lesson-mission.monday"], ["monday-advice", "new", "l-item-mission.monday|recommend"], ["monday-all", "new", "py-pjshow-harbor-pine-monday"]]);
  const solved = [{ id: "mission.monday", status: "4/4 steps solved", solved: true, finished: false, written: false }];
  assert.deepEqual(go({ python: { projects: { mine: { template: "harbor-pine-monday" } } } }, solved).map(([, state]) => state), ["passed", "new", "started"]);
});

test("the open day: the card, the links, the figures, then the answer", () => {
  const go = (data, missions, options) => journeySteps({ ...empty, ...data }, missions, { steps: OPENDAY_CASE, ADVERT_CASE, ...options }).map((s) => [s.key, s.state, s.action]);
  assert.deepEqual(go({}, []), [["openday-page", "new", "atlas-forms-open-atlas.forms-page-share"], ["openday-links", "new", "atlas-forms-open-atlas.forms-measure-links"], ["openday-count", "new", "l-lesson-mission.openday"], ["openday-advice", "new", "l-item-mission.openday|recommend"]]);
  assert.equal(go({}, [], { atlas: false }).length, 2);
});

test("the advert: the page, a fair trial, the searches, then the answer", () => {
  for (const s of ADVERT_CASE) assert.ok({ atlas: getFormsItem, python: (id) => PRACTICE_TEMPLATES[id], finance: (id) => lessonById[id] }[s.lab](s.id), s.id);
  const go = (options) => journeySteps(empty, [], { steps: ADVERT_CASE, ...options }).map((s) => [s.key, s.state, s.action]);
  assert.deepEqual(go(), [["advert-page", "new", "atlas-forms-open-atlas.forms-page-landing"], ["advert-trial", "new", "atlas-forms-open-atlas.forms-measure-split"], ["advert-count", "new", "l-lesson-mission.advert"], ["advert-answer", "new", "l-item-mission.advert|recommend"], ["advert-words", "new", "py-pjshow-harbor-pine-adverts"]]);
  assert.equal(go({ atlas: false }).length, 3);
});

test("a Python project counts once the learner has finished it", () => {
  const t = PRACTICE_TEMPLATES["harbor-pine-orders"];
  const project = (change) => ({ template: t.id, files: Object.fromEntries(Object.entries(t.files).map(([p, content]) => [p, { head: "h", revisions: [{ id: "h", content: change(p) ?? content }] }])) });
  const python = { projects: { first: project(() => null), mine: project((p) => t.modelFiles[p] ?? (p === "RECOMMENDATION.md" ? "Raise the limit." : null)) }, reviews: {} };
  const step = () => journeySteps({ ...empty, python }, []).find((s) => s.id === t.id);
  assert.equal(step().state, "started", "nothing ticked yet");
  python.reviews.mine = { checked: t.grid.map((_, i) => i) };
  assert.deepEqual([step().state, step().action], ["passed", "py-pjopen-mine"]);
});
