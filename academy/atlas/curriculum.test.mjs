// ATLAS curriculum map and mobile snapshot checks. Academy reads the committed
// snapshot curriculum/inventory/mobile-web.json (generated read-only from the
// mobile files by academy/tools/mobile-web-inventory.mjs), never the live
// mobile content, so mobile commits cannot break the Academy build.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ATLAS_SKILLS, ATLAS_WORK_ITEMS } from "./content.mjs";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const json = (p) => JSON.parse(read(p));
const map = json("curriculum/atlas.json");
const snapshot = json("curriculum/inventory/mobile-web.json");
const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const units = new Map(snapshot.units.map((u) => [u.id, new Set((u.cards ?? []).map((c) => c.id))]));

test("ATLAS map: schema shape, unique concept ids and known mobile/project targets", () => {
  assert.equal(map.version, 0);
  assert.equal(map.domain, "web");
  const concepts = new Map();
  for (const c of map.concepts) {
    assert.match(c.id, kebab);
    assert.ok(!concepts.has(c.id), "duplicate concept " + c.id);
    concepts.set(c.id, c);
    assert.ok(c.labels?.en && c.labels.en.length >= 3);
    for (const s of c.skills ?? []) assert.match(s, /^web\.[a-z0-9-]+\.(recall|apply|interpret|decide)$/);
    if (c.decision) {
      assert.ok(["theory-only", "practice-planned", "academy-extension"].includes(c.decision.status));
      assert.ok(c.decision.reason.length >= 10 && c.decision.by && /^\d{4}-\d{2}-\d{2}$/.test(c.decision.date));
    }
  }
  const projects = new Map(map.projects.map((p) => [p.id, p]));
  assert.equal(projects.get("atlas-company-page")?.status, "available");
  for (const l of map.links) {
    assert.ok(l.reviewedBy && l.reviewedBy.length > 0, "every link names its reviewer");
    assert.ok(l.to.startsWith("concept:") && concepts.has(l.to.slice(8)), "target " + l.to);
    if (l.from.startsWith("mobile:")) {
      const unitId = l.from.slice(7);
      assert.equal(l.type, "teaches");
      assert.ok(units.has(unitId), "mobile unit missing from snapshot: " + unitId);
      for (const card of l.cards ?? []) assert.ok(units.get(unitId).has(card), `card ${card} does not belong to ${unitId}`);
    } else if (l.from.startsWith("project:")) {
      assert.equal(l.type, "applies");
      assert.ok(projects.has(l.from.slice(8)), "project " + l.from);
    } else {
      assert.fail("unknown link source " + l.from);
    }
  }
});

test("ATLAS map: every concept is taught on mobile or explicitly an Academy extension, and projects apply concrete concepts", () => {
  for (const c of map.concepts) {
    const taught = map.links.some((l) => l.type === "teaches" && l.to === "concept:" + c.id);
    assert.ok(taught || c.decision?.status === "academy-extension", "unmapped concept " + c.id);
    if (c.decision?.status === "academy-extension") assert.ok(!taught, c.id + " is taught on mobile");
  }
  const applies = map.links.filter((l) => l.from === "project:atlas-company-page" && l.type === "applies");
  assert.ok(applies.length >= 5, "project should apply at least 5 concepts");
  assert.deepEqual(new Set(applies.map((l) => l.to)), new Set([
    "concept:html-structure",
    "concept:html-headings",
    "concept:html-sections-links",
    "concept:html-accessibility",
    "concept:css-selectors",
    "concept:css-box-model",
  ]));
});

test("ATLAS Module 0 and Module 1 skills are all mapped to concepts and projects in curriculum/atlas.json", () => {
  const mappedSkills = new Set(map.concepts.flatMap((c) => c.skills ?? []));
  for (const skill of Object.keys(ATLAS_SKILLS)) assert.ok(mappedSkills.has(skill), "skill missing from map: " + skill);
  for (const item of ATLAS_WORK_ITEMS) {
    const skills = item.skills ?? [item.skill];
    for (const skill of skills) assert.ok(mappedSkills.has(skill), `${item.id} skill not mapped: ${skill}`);
  }
  assert.ok(map.links.some((l) => l.from === "project:atlas-company-page" && l.type === "applies"));
  assert.equal(map.projects.find((p) => p.id === "atlas-storefront-collection")?.status, "available");
  const responsive = map.links.filter((l) => l.from === "project:atlas-storefront-collection" && l.type === "applies").map((l) => l.to);
  assert.ok(responsive.includes("concept:flexbox-grid-responsive"));
  for (const conceptId of ["html-structure", "html-headings", "html-sections-links", "html-accessibility", "css-selectors", "css-box-model"]) {
    assert.ok(responsive.includes("concept:" + conceptId), "responsive project reuses " + conceptId);
  }
});

test("mobile web snapshot is read-only, bounded and exposes real ids for HTML, CSS, JavaScript and security", () => {
  assert.equal(snapshot.generatedBy, "academy/tools/mobile-web-inventory.mjs");
  assert.ok(snapshot.readOnlyFrom.includes("src/content/units.ts"));
  assert.ok(snapshot.readOnlyFrom.includes("src/data/units.extra.json"));
  assert.deepEqual(snapshot.subjects, ["html", "css", "js", "secu"]);
  assert.ok(snapshot.units.length >= 30);
  assert.ok(snapshot.totals.cards > 200);
  for (const u of snapshot.units) {
    assert.ok(u.id && u.subjectId && u.title);
    assert.ok(snapshot.subjects.includes(u.subjectId));
    for (const card of u.cards ?? []) {
      assert.ok(card.id && card.term);
      assert.ok((u.cardIds ?? []).includes(card.id));
    }
  }
  const ids = new Set(snapshot.units.map((u) => u.id));
  for (const expected of ["html-start-1", "html-start-2", "html-start-3", "web-html-2", "web-html-3", "web-html-4", "css-start-1", "css-start-4", "web-css-2", "js-start-1", "web-js-2", "web-js-5", "sec-5"]) {
    assert.ok(ids.has(expected), "expected mobile unit missing: " + expected);
  }
});
