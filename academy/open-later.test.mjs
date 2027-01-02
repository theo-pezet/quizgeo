import test from "node:test";
import assert from "node:assert/strict";
import * as P from "./progress.mjs";
import { exportBundle, parseBackup, restoreSession } from "./backup.mjs";

const key = P.storageKeys[0];
const memory = (text) => {
  const m = new Map([[key, text]]);
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } };
};
// A state with one exercise known here and one written by a newer version.
function newer() {
  const s = P.initial();
  const lesson = "mission.delivery";
  P.beginItem(s, lesson, "today");
  const p = structuredClone(P.beginItem(s, lesson, "limit"));
  s.pending[P.slotOf(lesson, "limit")] = { ...p, generator: { ...p.generator, version: 99 } };
  return { s, known: P.slotOf(lesson, "today"), later: P.slotOf(lesson, "limit") };
}
const open = (text) => {
  const warnings = [];
  const storage = memory(text);
  return { storage, warnings, store: P.openStore(storage, true, (w) => warnings.push(w)) };
};

test("an exercise opened in a newer version waits instead of blocking the save", () => {
  const { s, known, later } = newer();
  const { storage, warnings, store } = open(JSON.stringify(s));
  assert.deepEqual(warnings, []);
  assert.deepEqual(Object.keys(store.state.pending), [known]);
  assert.deepEqual(store.state.openLater, { [later]: s.pending[later] });
  assert.ok(store.save());
  // A second visit changes nothing.
  assert.deepEqual(open(storage.getItem(key)).store.state, store.state);
});

test("it opens again, unchanged, in the version that knows it", () => {
  const { s, later } = newer();
  const waiting = { ...s.pending[later], generator: { ...s.pending[later].generator, version: 1 } };
  delete s.pending[later];
  s.openLater = { [later]: waiting };
  const { state } = open(JSON.stringify(s)).store;
  assert.deepEqual(state.pending[later], waiting);
  assert.equal(state.openLater, undefined);
});

test("an exercise opened here in the meantime wins", () => {
  const { s, known } = newer();
  const mine = s.pending[known];
  s.openLater = { [known]: { ...structuredClone(mine), id: "older" } };
  assert.deepEqual(open(JSON.stringify(s)).store.state.pending[known], mine);
});

test("a damaged open exercise is still refused, and a damaged waiting one never opens", () => {
  const { s, known, later } = newer();
  const broken = structuredClone(s);
  broken.pending[known].hint = 9;
  const { storage, store } = open(JSON.stringify(broken));
  assert.ok(store.blocked());
  assert.equal(storage.getItem(key), JSON.stringify(broken));
  const waiting = structuredClone(s);
  delete waiting.pending[later];
  waiting.openLater = { [later]: { ...s.pending[known], hint: 9 }, other: 5 };
  const again = open(JSON.stringify(waiting)).store;
  assert.equal(again.blocked(), false);
  assert.equal(again.state.pending[later], undefined);
  assert.deepEqual(again.state.openLater, waiting.openLater);
});

test("a backup of a newer version is readable, and what waits travels with it", () => {
  const { s, known, later } = newer();
  const parsed = parseBackup(JSON.stringify(exportBundle({ [key]: JSON.stringify(s) }, s)));
  assert.deepEqual(parsed.unreadable, []);
  const target = P.initial();
  restoreSession(target, parsed.session);
  assert.deepEqual(Object.keys(target.pending), [known]);
  assert.deepEqual(target.openLater, { [later]: s.pending[later] });
});

test("an open exercise filed under another mode is refused: every lesson would stop on it", () => {
  const s = P.load({}).state;
  P.begin(s, "pro");
  assert.doesNotThrow(() => P.validate(s));
  s.pending.pro.mode = "other";
  assert.throws(() => P.validate(s), /pending attempt/);
  delete s.pending.pro.mode; // older saves do not name it
  assert.doesNotThrow(() => P.validate(s));
});
