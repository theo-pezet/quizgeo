// curriculum/python.json: Academy's map of the mobile Python content.
//
// Policy (Forge tranche 3, lot C — curriculum/README.md): Academy's tests read
// the COMMITTED snapshot of the mobile content, never the live mobile files,
// so a mobile commit can never break Academy's build. What changed in mobile
// since the snapshot is reported by academy/tools/curriculum-drift.mjs
// (CI step "Curriculum drift", non-blocking). Refreshing the snapshot is an
// Academy change: from then on, broken references fail these tests.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { classify } from "./tools/curriculum-drift.mjs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const json = (p) => JSON.parse(read(p));
const map = json("curriculum/python.json");
const inventory = json("curriculum/inventory/mobile-python.json");
const aliases = json("curriculum/mobile-aliases.json");

// Units and their cards, as recorded in the snapshot (aliases followed).
function mobilePython() {
  const units = Object.fromEntries(inventory.units.map((u) => [u.id, new Set(u.cards.map((c) => c.id))]));
  for (const [old, now] of Object.entries(aliases.units ?? {})) if (units[now]) units[old] = units[now];
  return units;
}

test("python map: ids are well formed and unique; links resolve", () => {
  const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  const concepts = new Set();
  for (const c of map.concepts) {
    assert.match(c.id, kebab);
    assert.ok(!concepts.has(c.id), "duplicate " + c.id);
    concepts.add(c.id);
    assert.ok(c.decision && c.decision.reason.length >= 10, "decision for " + c.id);
    for (const s of c.skills ?? []) assert.match(s, /^python\.[a-z0-9-]+\.(recall|apply|interpret|decide)$/);
  }
  const projects = new Set(map.projects.map((p) => p.id));
  const units = mobilePython();
  for (const l of map.links) {
    assert.ok(l.reviewedBy, "every link names its reviewer");
    assert.ok(l.to.startsWith("concept:") && concepts.has(l.to.slice(8)), "target " + l.to);
    const [kind, ref] = [l.from.slice(0, l.from.indexOf(":")), l.from.slice(l.from.indexOf(":") + 1)];
    if (kind === "mobile") {
      assert.equal(l.type, "teaches");
      assert.ok(units[ref], "mobile unit " + ref);
      for (const card of l.cards ?? []) assert.ok(units[ref].has(card), `card ${card} belongs to ${ref}`);
    } else {
      assert.equal(kind, "project");
      assert.equal(l.type, "applies");
      assert.ok(projects.has(ref), "project " + ref);
    }
  }
});

test("python map: every unit of the snapshot is mapped, and split units name all their cards", () => {
  const units = mobilePython();
  const linked = new Set(map.links.filter((l) => l.from.startsWith("mobile:")).map((l) => l.from.slice(7)));
  assert.deepEqual(inventory.units.map((u) => u.id).filter((u) => !linked.has(u)), [], "map the new units (or record a decision)");
  const whole = new Set(map.links.filter((l) => l.from.startsWith("mobile:") && !l.cards).map((l) => l.from.slice(7)));
  for (const u of inventory.units) {
    if (whole.has(u.id)) continue;
    const used = new Set(map.links.filter((l) => l.from === "mobile:" + u.id).flatMap((l) => l.cards));
    assert.deepEqual(u.cards.map((c) => c.id).filter((c) => !used.has(c)), [], "unmapped cards in " + u.id);
  }
});

test("drift: sorted into broken / aliased / new / reworded, from simulated mobile changes", () => {
  const live = structuredClone(inventory);
  const acts = json("curriculum/python-activities.json");
  // 1. A question reworded: nothing to do.
  live.units.find((u) => u.id === "py-5").cards[0].hash = "changed";
  // 2. A new unit.
  live.units.push({ id: "py-new-1", title: "Something new", hash: "x", cards: [{ id: "python-new-card", term: "New", hash: "y" }], exercises: [{ key: "py-new-1:x:1" }] });
  // 3. A unit renamed, with an alias: followed.
  live.units.find((u) => u.id === "py-13").id = "py-files";
  // 4. A card removed that a link names: broken.
  const regex = live.units.find((u) => u.id === "py-regex-1");
  regex.cards = regex.cards.filter((c) => c.term !== "pathlib.Path");
  const r = classify(inventory, live, map, acts, { units: { "py-13": "py-files" }, cards: {} });
  assert.deepEqual(r.reworded.map((x) => x.kind + ":" + x.id).filter((x) => x.startsWith("card")), ["card:" + inventory.units.find((u) => u.id === "py-5").cards[0].id]);
  assert.ok(r.new.some((n) => n.id === "py-new-1") && r.new.some((n) => n.id === "python-new-card"));
  assert.ok(r.aliased.some((a) => a.id === "py-13" && a.to === "py-files"));
  assert.deepEqual(r.broken.map((b) => b.id), [inventory.units.find((u) => u.id === "py-regex-1").cards.find((c) => c.term === "pathlib.Path").id]);
  assert.deepEqual(r.exercises.added, ["py-new-1:x:1"]);
  // Without the alias, the renamed unit is broken — and names who uses it.
  const r2 = classify(inventory, live, map, acts);
  assert.ok(r2.broken.find((b) => b.id === "py-13").users.some((u) => u.startsWith("python:py")));
});

test("drift today: the live mobile content has no broken reference (report only — see curriculum-drift.mjs)", async () => {
  const { liveInventory } = await import("./tools/mobile-inventory.mjs");
  const r = classify(inventory, liveInventory(), map, json("curriculum/python-activities.json"), aliases);
  // Mobile may move ahead of Academy: new and reworded content never fails
  // here. Broken references fail only when CURRICULUM_STRICT=1 (used when
  // refreshing the snapshot).
  if (process.env.CURRICULUM_STRICT === "1") assert.deepEqual(r.broken, []);
  else if (r.broken.length) console.log(`curriculum drift: ${r.broken.length} broken mobile reference(s) — run node academy/tools/curriculum-drift.mjs`);
});

test("python map: every concept is either taught on mobile or an explicit Academy extension; every project applies ≥ 5 concepts", () => {
  for (const c of map.concepts) {
    const taught = map.links.some((l) => l.type === "teaches" && l.to === "concept:" + c.id);
    assert.ok(taught || c.decision.status === "academy-extension", c.id);
    if (c.decision.status === "academy-extension") assert.ok(!taught, c.id + " is taught on mobile: not an extension");
  }
  for (const p of map.projects) assert.ok(map.links.filter((l) => l.from === "project:" + p.id).length >= 5, p.id);
});

test("python activities: the generated list is current, and every concept it practises exists", async () => {
  const { activities } = await import("./tools/python-activities.mjs");
  const file = json("curriculum/python-activities.json");
  assert.deepEqual(file, JSON.parse(JSON.stringify(activities())), "run: node academy/tools/python-activities.mjs");
  const concepts = new Set(map.concepts.map((c) => c.id));
  for (const l of file.links) assert.ok(concepts.has(l.to.slice(8)), l.to);
  // A project is "available" in the map when Academy has its exercise steps
  // (Project 1) or an implemented multi-file template registered in
  // academy/python/content/projects.mjs (Projects 2-7).
  const built = new Set([...file.activities.map((a) => a.project).filter(Boolean), ...(file.availableProjects ?? [])]);
  for (const p of map.projects) assert.equal(p.status === "available", built.has(p.id), p.id);
});
