// Saved simulation games ("Run a quarter", Summit phase 5).
//
// Only decisions are stored, never results: a game is replayed from its
// seed and decisions with the simulator version it was played with, so a
// saved game always shows the figures the learner saw. Stored in the v3
// save under `games` (absent in older saves = no game; no migration).
//
// Rules (tested in games.test.mjs):
//  - append-only: months are recorded in order, never changed;
//  - idempotent: recording a month that is already recorded does nothing
//    (a double click or a re-sent form never simulates two months);
//  - a game played with a simulator version this build does not know is
//    kept as is, shown read-only, and never replayed with another model;
//  - import merges by id: a copy that extends ours (same game, more
//    months) is taken; one that diverges is a conflict and ours wins.

import { canonical } from "./ids.mjs";
import * as Q from "./sim/quarter.mjs";

export const GAME_MISSIONS = { "mission.quarter": { sim: Q, model: { id: Q.QUARTER_SIM_ID, version: Q.QUARTER_SIM_VERSION } } };
export const JUSTIFICATION_LIMIT = 4000;
export const RATINGS = ["calculations", "risk", "justification", "analysis"];

const isRecord = (x) => x && typeof x === "object" && !Array.isArray(x);
const isDate = (t) => typeof t === "string" && Number.isFinite(Date.parse(t));
const fail = (what) => {
  throw Error("Invalid " + what);
};

// The simulator a game needs, or null if this build does not have it.
export function simOf(game) {
  const g = GAME_MISSIONS[game.mission];
  return g && g.model.id === game.model?.id && g.model.version === game.model?.version ? g.sim : null;
}
export const decisionsOf = (game) => game.months.map((m) => ({ budgets: m.budgets }));
export function replayGame(game, opts) {
  const sim = simOf(game);
  return sim ? sim.replay(game.seed, decisionsOf(game), opts) : null;
}

export function checkGames(list) {
  if (list === undefined) return;
  if (!Array.isArray(list)) fail("games");
  const ids = new Set();
  for (const g of list) {
    if (
      !isRecord(g) ||
      typeof g.id !== "string" ||
      ids.has(g.id) ||
      typeof g.mission !== "string" ||
      !isRecord(g.model) ||
      typeof g.model.id !== "string" ||
      !Number.isInteger(g.model.version) ||
      !Number.isInteger(g.seed) ||
      g.seed < 1 ||
      !isDate(g.startedAt) ||
      !Array.isArray(g.months) ||
      !(g.closedAt === null || isDate(g.closedAt)) ||
      !(g.debrief === null || isRecord(g.debrief))
    )
      fail("game");
    ids.add(g.id);
    g.months.forEach((m, i) => {
      if (!isRecord(m) || m.month !== i + 1 || !isRecord(m.budgets) || typeof m.justification !== "string" || m.justification.length > JUSTIFICATION_LIMIT || !isDate(m.at))
        fail("game month");
    });
    if (g.debrief) {
      const d = g.debrief;
      if (!isRecord(d.ratings) || !Object.entries(d.ratings).every(([k, v]) => RATINGS.includes(k) && Number.isInteger(v) && v >= 1 && v <= 4) || typeof d.analysis !== "string" || d.analysis.length > JUSTIFICATION_LIMIT)
        fail("game debrief");
    }
    // A known model must replay the stored decisions without error
    // (budgets valid, months within the quarter).
    if (simOf(g))
      try {
        replayGame(g);
      } catch {
        fail("game decisions");
      }
  }
}

export const gamesOf = (s, mission) => (s.games ?? []).filter((g) => g.mission === mission);
export const openGame = (s, mission) => gamesOf(s, mission).filter((g) => !g.closedAt).at(-1) ?? null;

// Starts a game, or returns the open one (never two open games at once
// from this device).
export function startGame(s, mission, { id, seed, at }) {
  const open = openGame(s, mission);
  if (open) return open;
  const g = GAME_MISSIONS[mission];
  if (!g) throw Error("Unknown mission " + mission);
  g.sim.world(seed); // validates the seed
  const game = { id, mission, model: { ...g.model }, seed, startedAt: at, months: [], closedAt: null, debrief: null };
  (s.games ??= []).push(game);
  return game;
}

// Records month `month` (1-based). Returns { played: true, state } when
// recorded, { played: false } when that month was already recorded (no
// change), throws on an invalid decision or a month out of order.
export function playMonth(s, gameId, month, budgets, justification, at) {
  const game = (s.games ?? []).find((g) => g.id === gameId);
  if (!game) throw Error("Unknown game");
  if (game.closedAt) return { played: false };
  if (month <= game.months.length) return { played: false };
  if (month !== game.months.length + 1) throw RangeError("months are played in order");
  const sim = simOf(game);
  if (!sim) throw Error("This game was played with another version of the simulator: it can be read, not continued.");
  if (typeof justification !== "string" || justification.length > JUSTIFICATION_LIMIT) throw RangeError("justification too long");
  const before = replayGame(game);
  const after = sim.step(before, { budgets }, game.seed); // throws if invalid
  game.months.push({ month, budgets: { ...budgets }, justification, at });
  return { played: true, state: after };
}

// Saves the end-of-quarter self-assessment and analysis (may be edited;
// the decisions never change). The quarter must be complete.
export function closeGame(s, gameId, ratings, analysis, at) {
  const game = (s.games ?? []).find((g) => g.id === gameId);
  if (!game) throw Error("Unknown game");
  const sim = simOf(game);
  if (sim && game.months.length < sim.MONTHS) throw RangeError("finish the quarter first");
  const clean = {};
  for (const [k, v] of Object.entries(ratings ?? {})) if (RATINGS.includes(k) && Number.isInteger(v) && v >= 1 && v <= 4) clean[k] = v;
  if (typeof analysis !== "string" || analysis.length > JUSTIFICATION_LIMIT) throw RangeError("analysis too long");
  game.debrief = { ratings: clean, analysis };
  game.closedAt ??= at;
  return game;
}

const prefix = (a, b) => a.months.length <= b.months.length && a.months.every((m, i) => canonical(m) === canonical(b.months[i]));
const sameGame = (a, b) => a.mission === b.mission && a.seed === b.seed && a.startedAt === b.startedAt && canonical(a.model) === canonical(b.model);

// Merge for imports. Report counts: added, duplicates, extended, conflicts.
export function mergeGames(s, incoming, report) {
  for (const r of incoming ?? []) {
    const list = (s.games ??= []);
    const i = list.findIndex((g) => g.id === r.id);
    const existing = list[i];
    if (!existing) {
      list.push(structuredClone(r));
      report.added++;
    } else if (canonical(existing) === canonical(r)) report.duplicates++;
    else if (sameGame(existing, r) && !existing.closedAt && prefix(existing, r)) {
      list[i] = structuredClone(r);
      report.extended = (report.extended ?? 0) + 1;
    } else if (sameGame(existing, r) && prefix(r, existing) && (r.months.length < existing.months.length || !r.closedAt))
      // The incoming copy is an earlier state of our game (fewer months, or
      // the same months not yet debriefed): nothing to add. A closed copy
      // with the same months but another debrief is NOT a duplicate (below).
      report.duplicates++;
    else
      report.conflicts.push({
        kind: "games",
        id: r.id,
        // Same decisions, different self-assessment or analysis: ours is kept
        // (the other stays in the backup file).
        reason: sameGame(existing, r) && canonical(existing.months) === canonical(r.months) ? "debrief differs" : "decisions differ",
      });
  }
}
