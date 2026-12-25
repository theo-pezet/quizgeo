// Putting back an earlier version of a Python exercise, and the passport.
import test from "node:test";
import assert from "node:assert/strict";
import { openPythonStore, validate } from "./store.mjs";
import { pythonEvidence } from "./evidence.mjs";
import { exerciseById } from "./content/index.mjs";
import { REFERENTIALS, referenceKey } from "./referentials.mjs";

const EX = "py0.ctr", VERSION = exerciseById[EX].version, KEY = referenceKey(EX, VERSION);
const RESULTS = Object.keys(REFERENTIALS[KEY]).map((name) => ({ name, ok: true }));
const DAY = 86_400_000;

function workspace() {
  let time = Date.parse("2026-01-01T09:00:00Z");
  const kv = new Map();
  const store = openPythonStore({ getItem: (k) => kv.get(k) ?? null, setItem: (k, v) => kv.set(k, v) }, { now: () => new Date((time += 1000)).toISOString() });
  return {
    store,
    wait: (days) => (time += days * DAY),
    pass: () => store.attempt(EX, VERSION, 1, RESULTS, "tests", null, KEY),
    version: (code) => store.revisions(EX).find((r) => r.code === code).id,
    kinds: () => store.revisions(EX).map((r) => r.kind),
    proofs: () => pythonEvidence(store.data)[REFERENTIALS[KEY][RESULTS[0].name]].proofs.map((p) => p.level),
  };
}

test("an earlier version comes back on top and nothing is erased", () => {
  const { store, version } = workspace();
  store.save(EX, "one", "run");
  store.save(EX, "two", "run");
  assert.equal(store.putBack(EX, version("one")), true);
  assert.equal(store.code(EX), "one");
  assert.deepEqual(store.revisions(EX).map((r) => r.code), ["one", "two", "one"]);
  assert.equal(store.putBack(EX, "unknown"), false);
  assert.doesNotThrow(() => validate(structuredClone(store.data)));
});

test("old code put back after a fresh start is not new work", () => {
  const w = workspace();
  w.store.help(EX, "hint-1");
  w.store.save(EX, "with a hint", "test");
  w.pass();
  assert.deepEqual(w.proofs(), ["hints"]);
  w.wait(8);
  w.store.save(EX, "starter", "reset");
  w.store.putBack(EX, w.version("with a hint"));
  w.pass();
  assert.deepEqual(w.proofs(), ["hints"], "the same code passes again: no proof without help");
  assert.ok(!w.kinds().includes("reset"), "the fresh start is undone");
});

test("a fresh start that was passed keeps its own proof", () => {
  const w = workspace();
  w.store.help(EX, "hint-1");
  w.store.save(EX, "with a hint", "test");
  w.pass();
  w.wait(8);
  w.store.save(EX, "starter", "reset");
  w.store.save(EX, "alone", "test");
  w.pass();
  assert.deepEqual(w.proofs(), ["hints", "independent"]);
  w.store.putBack(EX, w.version("with a hint"));
  w.pass();
  assert.deepEqual(w.proofs(), ["hints", "independent"], "no more, no less");
});

test("several fresh starts without a success are all undone", () => {
  const w = workspace();
  w.store.save(EX, "first", "test");
  for (let i = 0; i < 3; i++) w.store.save(EX, "starter", "reset"), w.store.save(EX, "try " + i, "run");
  w.store.putBack(EX, w.version("try 0"));
  assert.equal(w.kinds().filter((k) => k === "reset").length, 1, "the start of “try 0” stays");
  w.store.putBack(EX, w.version("first"));
  assert.ok(!w.kinds().includes("reset"));
});
