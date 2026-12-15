// curriculum/python.json (Forge lot A): every id it names must exist in the
// mobile content as it is now. The mobile files are read, never written.
// Card slices are re-derived here independently of the Python inventory
// tool, the same way the app does (src/content/generate.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const json = (p) => JSON.parse(read(p));
const map = json("curriculum/python.json");
const inventory = json("curriculum/inventory/mobile-python.json");

function mobilePython() {
  const deck = json("src/data/deck.json").cards;
  const manual = json("src/data/cards.manual.json");
  const extra = json("src/data/units.extra.json").units;
  const ordered = [...deck, ...(manual.cards ?? manual), ...extra.flatMap((u) => u.cards)];
  const units = {};
  for (const line of read("src/content/units.ts").split("\n")) {
    const m = line.match(/\{ id: '([^']+)', subjectId: 'python',.*cards: (.*) \},?$/);
    if (!m) continue;
    const ids = [];
    for (const [, topic, a, b] of m[2].matchAll(/slice\('([^']+)', (\d+), (\d+)\)/g))
      ids.push(...ordered.filter((c) => c.subject === "python" && c.topic === topic).slice(+a, +b).map((c) => c.id));
    if (m[2].startsWith("[")) ids.push(...[...m[2].matchAll(/'(python-[^']+)'/g)].map((x) => x[1]));
    units[m[1]] = new Set(ids);
  }
  for (const u of extra) if (u.unit.subjectId === "python") units[u.unit.id] = new Set(u.unit.cardIds);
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

test("python map: every mobile Python unit is mapped; the inventory snapshot is current", () => {
  const units = mobilePython();
  const linked = new Set(map.links.filter((l) => l.from.startsWith("mobile:")).map((l) => l.from.slice(7)));
  assert.deepEqual([...Object.keys(units)].filter((u) => !linked.has(u)), []);
  assert.deepEqual(inventory.units.map((u) => u.id).sort(), Object.keys(units).sort(), "regenerate curriculum/inventory/mobile-python.json");
  for (const u of inventory.units) assert.deepEqual(u.cards.map((c) => c.id).sort(), [...units[u.id]].sort(), "cards of " + u.id);
  // A unit split across several concepts must name its cards, and together
  // the links of such a unit cover every card it has.
  const whole = new Set(map.links.filter((l) => l.from.startsWith("mobile:") && !l.cards).map((l) => l.from.slice(7)));
  for (const [u, cards] of Object.entries(units)) {
    if (whole.has(u)) continue;
    const used = new Set(map.links.filter((l) => l.from === "mobile:" + u).flatMap((l) => l.cards));
    assert.deepEqual([...cards].filter((c) => !used.has(c)), [], "unmapped cards in " + u);
  }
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
  // A project is "available" in the map exactly when Academy has its steps.
  const built = new Set(file.activities.map((a) => a.project).filter(Boolean));
  for (const p of map.projects) assert.equal(p.status === "available", built.has(p.id), p.id);
});
