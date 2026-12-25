import test from "node:test";
import assert from "node:assert/strict";
import * as P from "./progress.mjs";
import { LESSONS, itemOf } from "./content/index.mjs";

const items = LESSONS.flatMap((l) => [...(l.exercises ?? []), ...(l.checks ?? [])].map((x) => [l.id, x.id])).filter(([l, i]) => itemOf(l, i));

function answered(count) {
  const s = P.initial();
  for (let n = 0; s.attempts.length < count; n++) {
    const [lesson, item] = items[n % items.length];
    const slot = P.slotOf(lesson, item);
    const p = P.beginItem(s, lesson, item, { seed: n + 1 });
    P.submitItem(s, slot, Object.fromEntries(p.snapshot.fields.map((f) => [f.key, f.type === "choice" ? "0" : "1"])));
    delete s.pending[slot];
  }
  return s;
}
const memory = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } };
};

test("an old attempt loses only a text its generator gives back exactly", () => {
  const s = answered(items.length);
  let thinned = 0;
  for (const a of s.attempts) {
    const t = P.thinAttempt(a);
    if (t === a) continue;
    thinned++;
    const again = P.beginItem(P.initial(), a.lessonId, a.itemId, { seed: a.generator.seed }).snapshot;
    assert.deepEqual(again, a.snapshot);
    assert.deepEqual({ ...t, snapshot: a.snapshot, snapshotSource: a.snapshotSource }, a);
    assert.equal(P.thinAttempt(t), t);
  }
  assert.ok(thinned > s.attempts.length * 0.95, `${thinned} of ${s.attempts.length}`);
});

test("when the browser is out of room, all old texts go before giving up", () => {
  const full = answered(400);
  const storage = memory();
  const { setItem } = storage;
  let room = JSON.stringify(full).length * 0.6;
  storage.setItem = (k, v) => {
    if (v.length > room) throw Error("QuotaExceededError");
    setItem(k, v);
  };
  const warnings = [];
  const store = P.openStore(storage, true, (m) => warnings.push(m));
  Object.assign(store.state, full);
  assert.ok(store.save(), "saved after making room");
  assert.deepEqual([warnings, store.blocked()], [[], false]);
  assert.equal(JSON.parse(storage.getItem(P.key)).attempts.length, 400);
  room = 1000;
  const before = storage.getItem(P.key);
  assert.equal(store.save(), false, "still too big: refused");
  assert.equal(storage.getItem(P.key), before, "and the saved work is untouched");
  assert.equal(warnings.length, 1);
});

test("a text that differs, or a generator unknown here, is kept", () => {
  const [a] = answered(1).attempts;
  const edited = { ...a, snapshot: { ...a.snapshot, question: "Another wording" } };
  assert.equal(P.thinAttempt(edited), edited);
  const foreign = { ...a, generator: { id: "unknown", version: 9, seed: 1 } };
  assert.equal(P.thinAttempt(foreign), foreign);
});

test("saving keeps the recent texts and leaves the evidence untouched", () => {
  const storage = memory();
  const store = P.openStore(storage, true, assert.fail);
  const s = answered(180);
  const before = structuredClone(s.attempts);
  Object.assign(store.state, s);
  const full = JSON.stringify(store.state).length;
  assert.ok(store.save());
  const saved = JSON.parse(storage.getItem(P.key));
  assert.ok(storage.getItem(P.key).length < full * 0.7);
  assert.ok(saved.attempts.slice(-P.FULL_ATTEMPTS).every((a) => a.snapshot));
  saved.attempts.forEach((a, i) => assert.deepEqual({ ...a, snapshot: null, snapshotSource: null }, { ...before[i], snapshot: null, snapshotSource: null }));
  assert.doesNotThrow(() => P.validate(saved));
});

test("a backup made before or after is the same work, not a conflict", () => {
  const full = answered(3);
  const thin = structuredClone(full);
  thin.attempts = thin.attempts.map(P.thinAttempt);
  for (const [into, from] of [[thin, full], [full, thin]]) {
    const report = P.merge(structuredClone(into), structuredClone(from));
    assert.equal(report.conflicts.length, 0);
    assert.equal(report.added, 0);
  }
  const changed = structuredClone(full);
  changed.attempts[0].answers = { value: "999" };
  assert.equal(P.merge(structuredClone(thin), changed).conflicts.length, 1);
});
