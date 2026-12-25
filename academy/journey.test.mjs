// The Harbor & Pine path points at real exercises and only reports saved facts.
import assert from "node:assert/strict";
import test from "node:test";
import { atlasWorkItem } from "./atlas/content.mjs";
import { getFormsItem } from "./atlas/forms-curriculum.mjs";
import { lessonById } from "./content/index.mjs";
import { JOURNEY, journeySteps } from "./journey.mjs";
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
