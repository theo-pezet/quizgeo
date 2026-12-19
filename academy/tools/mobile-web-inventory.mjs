// Read-only inventory of the mobile HTML, CSS and JavaScript content
// (subjects html, css, js). Academy tests read the committed snapshot
// curriculum/inventory/mobile-web.json, never the live mobile files, so a
// mobile commit cannot break Academy. Refresh this snapshot explicitly when
// Academy is ready to review new mobile web content.
//
//   node academy/tools/mobile-web-inventory.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const ROOT = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), "utf8");
const json = (p) => JSON.parse(read(p));
export const SNAPSHOT = "curriculum/inventory/mobile-web.json";
const SUBJECTS = ["html", "css", "js", "secu"];

export function liveWebInventory() {
  const unitsTs = read("src/content/units.ts");
  const deck = json("src/data/deck.json").cards;
  const manualCards = json("src/data/cards.manual.json");
  const extra = json("src/data/units.extra.json").units;
  const ordered = [...deck, ...(manualCards.cards ?? manualCards), ...extra.flatMap((u) => u.cards)];
  const cardById = new Map(ordered.map((c) => [c.id, c]));
  const units = [];
  const seen = new Set();

  function cardRows(ids) {
    return ids
      .filter((id) => cardById.has(id))
      .map((id) => {
        const card = cardById.get(id);
        return { id, term: card.term, subject: card.subject, topic: card.topic };
      });
  }

  for (const line of unitsTs.replace(/\r\n/g, "\n").split("\n")) {
    const m = line.match(/\{ id: '([^']+)', subjectId: '(html|css|js|secu)', title: '((?:[^'\\]|\\.)*)', description: '((?:[^'\\]|\\.)*)', cards: (.*) \},?$/);
    if (!m) continue;
    const [, id, subjectId, title, description, expression] = m;
    const ids = [];
    for (const [, topic, a, b] of expression.matchAll(/slice\('([^']+)', (\d+), (\d+)\)/g)) {
      ids.push(...ordered.filter((c) => c.subject === subjectId && c.topic === topic).slice(+a, +b).map((c) => c.id));
    }
    if (expression.trim().startsWith("[")) {
      for (const item of expression.matchAll(/'([^']+)'/g)) ids.push(item[1]);
    }
    seen.add(id);
    units.push({
      id,
      subjectId,
      title: title.replace(/\\'/g, "'"),
      description: description.replace(/\\'/g, "'"),
      source: "src/content/units.ts",
      cards: cardRows(ids),
      cardIds: ids,
    });
  }
  for (const u of extra) {
    if (!SUBJECTS.includes(u.unit.subjectId) || seen.has(u.unit.id)) continue;
    seen.add(u.unit.id);
    const ids = [...u.unit.cardIds];
    units.push({
      id: u.unit.id,
      subjectId: u.unit.subjectId,
      title: u.unit.title,
      description: u.unit.description,
      source: "src/data/units.extra.json",
      cards: cardRows(ids),
      cardIds: ids,
    });
  }
  return {
    generatedBy: "academy/tools/mobile-web-inventory.mjs",
    readOnlyFrom: ["src/content/units.ts", "src/content/worlds.ts", "src/data/deck.json", "src/data/cards.manual.json", "src/data/units.extra.json"],
    subjects: SUBJECTS,
    totals: {
      units: units.length,
      cards: units.reduce((n, u) => n + u.cards.length, 0),
      perSubject: Object.fromEntries(SUBJECTS.map((s) => [s, units.filter((u) => u.subjectId === s).length])),
    },
    units,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL(SNAPSHOT, ROOT), JSON.stringify(liveWebInventory(), null, 1) + "\n");
  console.log(SNAPSHOT + " written");
}
