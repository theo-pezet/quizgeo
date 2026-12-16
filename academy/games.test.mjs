import test from "node:test";
import assert from "node:assert/strict";
import * as G from "./games.mjs";
import * as Q from "./sim/quarter.mjs";
import { initial, validate, merge, load, key } from "./progress.mjs";
import { parseBackup, exportBundle, applyImport } from "./backup.mjs";

const at = "2026-12-15T10:00:00.000Z";
const b = (s, so, a) => ({ Search: s, Social: so, Affiliates: a });
const M = "mission.quarter";
function game(seed = 7) {
  const s = initial();
  const g = G.startGame(s, M, { id: "g1", seed, at });
  return { s, g };
}

test("start is idempotent: one open game at a time", () => {
  const { s, g } = game();
  assert.equal(G.startGame(s, M, { id: "g2", seed: 9, at }), g);
  assert.equal(s.games.length, 1);
  assert.throws(() => G.startGame(initial(), M, { id: "x", seed: 0, at }));
});

test("a month is recorded once: double validation simulates one month", () => {
  const { s, g } = game();
  const r1 = G.playMonth(s, g.id, 1, b(18000, 20000, 6000), "Keep.", at);
  const r2 = G.playMonth(s, g.id, 1, b(40000, 30000, 0), "Second click", at);
  assert.equal(r1.played, true);
  assert.equal(r2.played, false);
  assert.equal(g.months.length, 1);
  assert.deepEqual(g.months[0].budgets, b(18000, 20000, 6000));
  assert.throws(() => G.playMonth(s, g.id, 3, b(0, 0, 0), "", at), /order/);
  // An impossible budget records nothing.
  assert.throws(() => G.playMonth(s, g.id, 2, b(50000, 0, 0), "", at));
  assert.equal(g.months.length, 1);
});

test("refresh: a saved game reloads and replays to the same figures", () => {
  const { s, g } = game(12);
  G.playMonth(s, g.id, 1, b(18000, 20000, 6000), "a", at);
  G.playMonth(s, g.id, 2, b(25000, 15000, 8000), "b", at);
  const raw = { [key]: JSON.stringify(s) };
  const back = load(raw).state;
  assert.deepEqual(G.replayGame(back.games[0]), G.replayGame(g));
  assert.deepEqual(G.replayGame(g), Q.replay(12, [{ budgets: b(18000, 20000, 6000) }, { budgets: b(25000, 15000, 8000) }]));
});

test("validation rejects tampered games and keeps unknown model versions", () => {
  const { s, g } = game();
  G.playMonth(s, g.id, 1, b(18000, 20000, 6000), "a", at);
  const bad = (f) => {
    const c = structuredClone(s);
    f(c.games[0], c);
    assert.throws(() => validate(c));
  };
  bad((x) => (x.months[0].budgets.Search = 1e9));
  bad((x) => (x.months[0].month = 2));
  bad((x) => (x.seed = -1));
  bad((x) => (x.months[0].justification = "x".repeat(5000)));
  bad((x, c) => c.games.push(structuredClone(x)));
  bad((x) => (x.debrief = { ratings: { luck: 4 }, analysis: "" }));
  const future = structuredClone(s);
  future.games[0].model.version = 99;
  future.games[0].months[0].budgets = { TV: 5 };
  assert.doesNotThrow(() => validate(future));
  assert.equal(G.replayGame(future.games[0]), null);
  assert.throws(() => G.playMonth(future, "g1", 2, b(0, 0, 0), "", at), /another version/);
  // Older saves have no `games` at all.
  const old = initial();
  delete old.games;
  assert.doesNotThrow(() => validate(old));
});

test("closing needs a full quarter and never changes decisions", () => {
  const { s, g } = game();
  assert.throws(() => G.closeGame(s, g.id, {}, "", at), /finish/);
  for (const m of [1, 2, 3]) G.playMonth(s, g.id, m, b(18000, 20000, 6000), "", at);
  G.closeGame(s, g.id, { calculations: 3, risk: 2, luck: 4, analysis: 9 }, "Luck helped in month 2.", at);
  assert.deepEqual(g.debrief.ratings, { calculations: 3, risk: 2 });
  assert.equal(G.playMonth(s, g.id, 4, b(0, 0, 0), "", at).played, false);
  assert.equal(G.openGame(s, M), null);
  assert.notEqual(G.startGame(s, M, { id: "g2", seed: 8, at }).id, g.id);
});

test("import: new, duplicate, extension and divergent copies", () => {
  const { s: ours, g } = game(5);
  G.playMonth(ours, g.id, 1, b(18000, 20000, 6000), "a", at);
  const further = structuredClone(ours);
  G.playMonth(further, "g1", 2, b(10000, 10000, 10000), "b", at);
  const diverged = structuredClone(ours);
  G.playMonth(diverged, "g1", 2, b(0, 0, 0), "other", at);

  let target = structuredClone(ours);
  let r = merge(target, { games: structuredClone(ours.games) });
  assert.equal(r.duplicates, 1);
  r = merge(target, { games: structuredClone(further.games) });
  assert.equal(r.extended, 1);
  assert.equal(target.games[0].months.length, 2);
  r = merge(target, { games: structuredClone(ours.games) }); // older copy: ours is ahead
  assert.equal(r.duplicates, 1);
  assert.equal(target.games[0].months.length, 2);
  r = merge(target, { games: structuredClone(diverged.games) });
  assert.equal(r.conflicts.length, 1);
  assert.deepEqual(target.games[0].months[1].budgets, b(10000, 10000, 10000));
  r = merge(initial(), { games: structuredClone(ours.games) });
  assert.equal(r.added, 1);
});

test("backups carry games both ways", () => {
  const { s, g } = game(3);
  G.playMonth(s, g.id, 1, b(18000, 20000, 6000), "a", at);
  const text = JSON.stringify(exportBundle({ [key]: JSON.stringify(s) }, s, at));
  const parsed = parseBackup(text);
  assert.equal(parsed.records.games.length, 1);
  const fresh = initial();
  applyImport(fresh, parsed.records);
  assert.deepEqual(G.replayGame(fresh.games[0]), G.replayGame(g));
  // A backup whose game was tampered with is unreadable, not imported.
  const bad = structuredClone(s);
  bad.games[0].months[0].budgets.Search = -5;
  const p2 = parseBackup(JSON.stringify(exportBundle({}, bad, at)));
  assert.deepEqual(p2.unreadable, ["state"]);
});

test("import: same decisions, different debriefs — a conflict with its reason; ours kept", () => {
  const { s: a, g } = game(6);
  for (const m of [1, 2, 3]) G.playMonth(a, g.id, m, b(18000, 20000, 6000), "", at);
  const other = structuredClone(a);
  G.closeGame(a, "g1", { risk: 3 }, "Ours.", at);
  G.closeGame(other, "g1", { risk: 1 }, "Theirs.", "2026-12-16T10:00:00.000Z");
  const r = merge(a, { games: structuredClone(other.games) });
  assert.deepEqual(r.conflicts, [{ kind: "games", id: "g1", reason: "debrief differs" }]);
  assert.equal(a.games[0].debrief.analysis, "Ours.");
  // Our game still open with the same three months: the closed copy is taken.
  const { s: c, g: g2 } = game(6);
  for (const m of [1, 2, 3]) G.playMonth(c, g2.id, m, b(18000, 20000, 6000), "", at);
  assert.equal(merge(c, { games: structuredClone(other.games) }).extended, 1);
  assert.equal(c.games[0].debrief.analysis, "Theirs.");
});
