// Mobile ↔ Academy drift report (Forge tranche 3, lot C).
//
// The mobile app and Academy evolve independently. Academy's own tests read
// the COMMITTED snapshot (curriculum/inventory/mobile-python.json), so a
// mobile commit never breaks Academy's build. This tool compares the live
// mobile files with that snapshot and with the map, and sorts what changed:
//
//   broken      an id the map or an Academy activity relies on no longer
//               exists in mobile (and no alias says where it went)
//   new         a unit or card that mobile added: to map (no decision yet)
//   reworded    same id, different wording (a corrected question, a better
//               explanation): nothing to do in Academy
//   exercises   mobile exercises added or removed (keys): informational
//
//   node academy/tools/curriculum-drift.mjs            # report, exit 0
//   node academy/tools/curriculum-drift.mjs --strict   # exit 1 if broken
//   --github  also prints GitHub annotations (::warning / ::notice)

import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { liveInventory, SNAPSHOT } from "./mobile-inventory.mjs";

const ROOT = new URL("../../", import.meta.url);
const json = (p) => JSON.parse(readFileSync(new URL(p, ROOT), "utf8"));

// Renamed mobile ids: { units: { old: new }, cards: { old: new } }. An alias
// keeps old links (and the evidence of activities that cite them) valid.
export function loadAliases() {
  try {
    return json("curriculum/mobile-aliases.json");
  } catch {
    return { units: {}, cards: {} };
  }
}

export function classify(snapshot, live, map, activities, aliases = { units: {}, cards: {} }) {
  const index = (inv) => ({ units: new Map(inv.units.map((u) => [u.id, u])), cards: new Map(inv.units.flatMap((u) => u.cards.map((c) => [c.id, { ...c, unit: u.id }]))), exercises: new Set(inv.units.flatMap((u) => u.exercises.map((e) => e.key))) });
  const S = index(snapshot);
  const L = index(live);
  const resolveUnit = (id) => (L.units.has(id) ? id : aliases.units?.[id] && L.units.has(aliases.units[id]) ? aliases.units[id] : null);
  const resolveCard = (id) => (L.cards.has(id) ? id : aliases.cards?.[id] && L.cards.has(aliases.cards[id]) ? aliases.cards[id] : null);
  const report = { broken: [], aliased: [], new: [], reworded: [], exercises: { added: [], removed: [] } };
  // References made by the map and by Academy activities.
  const refs = [];
  for (const l of map.links.filter((l) => l.from.startsWith("mobile:"))) {
    refs.push({ kind: "unit", id: l.from.slice(7), by: `map link → ${l.to}` });
    for (const c of l.cards ?? []) refs.push({ kind: "card", id: c, by: `map link ${l.from} → ${l.to}` });
  }
  for (const a of activities.activities) for (const u of a.mobile) refs.push({ kind: "unit", id: u, by: a.id });
  const seen = new Set();
  for (const r of refs) {
    const key = r.kind + ":" + r.id;
    const target = r.kind === "unit" ? resolveUnit(r.id) : resolveCard(r.id);
    if (!target) {
      if (!seen.has(key)) report.broken.push({ ...r, users: [] });
      report.broken.find((b) => b.kind === r.kind && b.id === r.id).users.push(r.by);
    } else if (target !== r.id && !seen.has(key)) report.aliased.push({ ...r, to: target });
    seen.add(key);
  }
  for (const [id, u] of L.units) if (!S.units.has(id) && !Object.values(aliases.units ?? {}).includes(id)) report.new.push({ kind: "unit", id, title: u.title });
  for (const [id, c] of L.cards) if (!S.cards.has(id) && !Object.values(aliases.cards ?? {}).includes(id)) report.new.push({ kind: "card", id, unit: c.unit, term: c.term });
  for (const [id, u] of L.units) if (S.units.has(id) && S.units.get(id).hash && S.units.get(id).hash !== u.hash) report.reworded.push({ kind: "unit", id });
  for (const [id, c] of L.cards) if (S.cards.has(id) && S.cards.get(id).hash && S.cards.get(id).hash !== c.hash) report.reworded.push({ kind: "card", id });
  for (const k of L.exercises) if (!S.exercises.has(k)) report.exercises.added.push(k);
  for (const k of S.exercises) if (!L.exercises.has(k)) report.exercises.removed.push(k);
  return report;
}

export function format(r) {
  const lines = ["# Mobile ↔ Academy drift (Python)", ""];
  lines.push(`Broken references: ${r.broken.length} · aliased: ${r.aliased.length} · new to map: ${r.new.length} · reworded: ${r.reworded.length} · mobile exercises +${r.exercises.added.length} / −${r.exercises.removed.length}`, "");
  if (r.broken.length) lines.push("## Broken (fix in curriculum/: alias, remap or retire the link)", ...r.broken.map((b) => `- ${b.kind} ${b.id} — used by ${b.users.join(", ")}`), "");
  if (r.aliased.length) lines.push("## Followed through an alias", ...r.aliased.map((a) => `- ${a.kind} ${a.id} → ${a.to}`), "");
  if (r.new.length) lines.push("## New in mobile, to map (no decision yet)", ...r.new.map((n) => `- ${n.kind} ${n.id}${n.title ? " · " + n.title : ""}${n.term ? " · " + n.term : ""}`), "");
  if (r.reworded.length) lines.push("## Reworded in mobile (nothing to do unless the notion itself changed)", ...r.reworded.map((n) => `- ${n.kind} ${n.id}`), "");
  if (!r.broken.length && !r.new.length && !r.reworded.length && !r.exercises.added.length && !r.exercises.removed.length) lines.push("No drift: the snapshot matches the mobile content.");
  return lines.join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = classify(json(SNAPSHOT), liveInventory(), json("curriculum/python.json"), json("curriculum/python-activities.json"), loadAliases());
  console.log(format(r));
  if (process.argv.includes("--github")) {
    for (const b of r.broken) console.log(`::warning title=Curriculum: broken mobile reference::${b.kind} ${b.id} is gone from mobile (used by ${b.users.slice(0, 3).join(", ")}). Academy keeps working; fix curriculum/ when refreshing the snapshot.`);
    if (r.new.length) console.log(`::notice title=Curriculum: new mobile content::${r.new.length} new unit(s)/card(s) to map — see the drift report.`);
    if (r.reworded.length) console.log(`::notice title=Curriculum: reworded mobile content::${r.reworded.length} item(s) reworded — usually nothing to do in Academy.`);
  }
  if (process.argv.includes("--strict") && r.broken.length) process.exit(1);
}
