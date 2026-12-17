// Reads the mobile app's Python content (read-only) the way the app composes
// it, and builds the inventory snapshot used by curriculum/. Replaces the
// Python tool of Forge tranche 1 (same output, plus content hashes used to
// tell "the wording changed" from "an id disappeared").
//
//   node academy/tools/mobile-inventory.mjs            # rewrite the snapshot
//   (curriculum-drift.mjs uses liveInventory() to compare without writing)

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const ROOT = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), "utf8");
const json = (p) => JSON.parse(read(p));
const hash = (x) => createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 12);
export const SNAPSHOT = "curriculum/inventory/mobile-python.json";

export function liveInventory() {
  const unitsTs = read("src/content/units.ts");
  const worldsTs = read("src/content/worlds.ts");
  const deck = json("src/data/deck.json").cards;
  const manualCards = json("src/data/cards.manual.json");
  const extra = json("src/data/units.extra.json").units;
  const manualEx = json("src/data/exercises.manual.json").exercises;
  const codeEx = json("src/data/code.extra.json").exercises;
  // Same order as the app's localizedCards(): deck, manual cards, extra units' cards.
  const ordered = [...deck, ...(manualCards.cards ?? manualCards), ...extra.flatMap((u) => u.cards)];
  const cardById = new Map(ordered.map((c) => [c.id, c]));
  const units = new Map();
  for (const line of unitsTs.split("\n")) {
    const m = line.match(/\{ id: '([^']+)', subjectId: 'python', title: '((?:[^'\\]|\\.)*)', description: '((?:[^'\\]|\\.)*)', cards: (.*) \},?$/);
    if (!m) continue;
    const ids = [];
    for (const [, topic, a, b] of m[4].matchAll(/slice\('([^']+)', (\d+), (\d+)\)/g)) ids.push(...ordered.filter((c) => c.subject === "python" && c.topic === topic).slice(+a, +b).map((c) => c.id));
    if (m[4].startsWith("[")) ids.push(...[...m[4].matchAll(/'(python-[^']+)'/g)].map((x) => x[1]));
    units.set(m[1], { id: m[1], title: m[2].replace(/\\'/g, "'"), description: m[3].replace(/\\'/g, "'"), cardIds: ids, source: "src/content/units.ts" });
  }
  for (const u of extra.filter((u) => u.unit.subjectId === "python"))
    units.set(u.unit.id, { id: u.unit.id, title: u.unit.title, description: u.unit.description, cardIds: u.unit.cardIds, source: "src/data/units.extra.json", topic: u.unit.topic });
  const worlds = [...worldsTs.matchAll(/w\('python', (\d+), '[^']*', '[^']*', '([^']+)', '([^']+)', \[([^\]]*)\]/g)].map(([, n, title, tagline, body]) => ({ world: +n, title, tagline, units: [...body.matchAll(/'([^']+)'/g)].map((x) => x[1]) }));
  for (const u of extra.filter((u) => u.unit.subjectId === "python")) {
    const w = worlds.find((w) => w.world === Number(u.unit.world.split("-w")[1]));
    if (w && !w.units.includes(u.unit.id)) w.units.push(u.unit.id);
  }
  const exercises = [...manualEx, ...codeEx, ...extra.flatMap((u) => u.exercises.map((e) => ({ ...e, unitId: u.unit.id })))].filter((e) => units.has(e.unitId));
  const order = [...worlds.flatMap((w) => w.units), ...[...units.keys()].filter((u) => !worlds.some((w) => w.units.includes(u)))];
  const out = order.filter((id) => units.has(id)).map((id) => {
    const u = units.get(id);
    const ex = exercises.filter((e) => e.unitId === id);
    return {
      id,
      world: worlds.find((w) => w.units.includes(id))?.world ?? null,
      title: u.title,
      description: u.description,
      source: u.source,
      hash: hash([u.title, u.description]),
      cards: u.cardIds.filter((c) => cardById.has(c)).map((c) => {
        const card = cardById.get(c);
        return { id: c, term: card.term, topic: card.topic, level: card.level ?? null, hash: hash([card.term, card.definition, card.example, card.alts ?? []]) };
      }),
      missingCards: u.cardIds.filter((c) => !cardById.has(c)),
      exercises: ex.map((e) => ({ key: e.key, kind: e.kind, priority: !!e.priority, readsCode: !!(e.code || e.lines || e.tokens), hasOutput: !!e.output, hash: hash(e) })),
    };
  });
  const kinds = {};
  for (const u of out) for (const e of u.exercises) kinds[e.kind] = (kinds[e.kind] ?? 0) + 1;
  return {
    generatedBy: "academy/tools/mobile-inventory.mjs",
    readOnlyFrom: ["src/content/units.ts", "src/content/worlds.ts", "src/data/deck.json", "src/data/cards.manual.json", "src/data/units.extra.json", "src/data/exercises.manual.json", "src/data/code.extra.json"],
    worlds,
    units: out,
    totals: { units: out.length, cards: out.reduce((t, u) => t + u.cards.length, 0), exercises: out.reduce((t, u) => t + u.exercises.length, 0), exercisesReadingCode: out.reduce((t, u) => t + u.exercises.filter((e) => e.readsCode).length, 0), kinds },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL(SNAPSHOT, ROOT), JSON.stringify(liveInventory(), null, 1) + "\n");
  console.log(SNAPSHOT + " written");
}
