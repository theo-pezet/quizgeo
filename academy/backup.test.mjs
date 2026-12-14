import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exportBundle, parseBackup, previewImport, applyImport } from "./backup.mjs";
import { load, openStore, begin, submit, note, key, legacyKeys, quarantinePrefix } from "./progress.mjs";

const V2 = readFileSync(new URL("./tests/fixtures/v2-abb5743.json", import.meta.url), "utf8");
const V1 = readFileSync(new URL("./tests/fixtures/v1-892fef2.json", import.meta.url), "utf8");
function memory(entries = {}) {
  const map = new Map(Object.entries(entries));
  return {
    map,
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
  };
}
function session() {
  const storage = memory({ [legacyKeys[0]]: V2 });
  const store = openStore(storage, true, () => {});
  begin(store.state, "train");
  submit(store.state, "train", { paidMediaCAC: "1" });
  note(store.state, "finance-v1-9", "Wait for retention data.");
  store.save();
  return { storage, store };
}
const count = (s) => s.attempts.length + s.helpEvents.length + s.notes.length;

test("export, wipe, import gives back the same records", () => {
  const { store } = session();
  const file = JSON.stringify(exportBundle(store.raw(), store.state));
  const blank = load({}).state;
  const parsed = parseBackup(file);
  assert.deepEqual(parsed.unreadable, []);
  assert.equal(previewImport(blank, parsed.records).added, count(store.state));
  assert.equal(count(blank), 0, "preview changes nothing");
  applyImport(blank, parsed.records);
  for (const k of ["attempts", "helpEvents", "notes"])
    assert.deepEqual(
      blank[k].map((r) => r.id).sort(),
      store.state[k].map((r) => r.id).sort(),
    );
});

test("importing twice adds nothing the second time", () => {
  const { store } = session();
  const file = JSON.stringify(exportBundle(store.raw(), store.state));
  const target = load({}).state;
  applyImport(target, parseBackup(file).records);
  const second = applyImport(target, parseBackup(file).records);
  assert.equal(second.added, 0);
  assert.deepEqual(second.conflicts, []);
});

test("same id with different content is a conflict, current version kept", () => {
  const { store } = session();
  const bundle = exportBundle(store.raw(), store.state);
  const target = structuredClone(store.state);
  const attempt = target.attempts.at(-1);
  const theirs = structuredClone(bundle.state);
  theirs.attempts.at(-1).answers.paidMediaCAC = "999";
  const report = applyImport(target, parseBackup(JSON.stringify({ ...bundle, raw: {}, state: theirs })).records);
  assert.deepEqual(report.conflicts, [{ kind: "attempts", id: attempt.id }]);
  assert.equal(target.attempts.at(-1).answers.paidMediaCAC, "1");
});

test("older exports (plain v2 and v1 saves) can be imported", () => {
  const target = load({}).state;
  assert.ok(applyImport(target, parseBackup(V2).records).added > 0);
  assert.equal(applyImport(target, parseBackup(V2).records).added, 0);
  assert.ok(parseBackup(V1).records.attempts.length === 2);
  assert.throws(() => parseBackup("{}"), /not a Skilltrail/);
  assert.throws(() => parseBackup("nope"), /not valid JSON/);
});

test("only Academy keys are exported; unreadable data travels byte for byte", () => {
  const raw = { [key]: "{broken", [legacyKeys[1]]: V1, "other.app": "secret", [quarantinePrefix + "x.v3"]: "{" };
  const bundle = exportBundle(raw, null);
  assert.deepEqual(Object.keys(bundle.raw).sort(), [key, legacyKeys[1], quarantinePrefix + "x.v3"].sort());
  assert.equal(bundle.raw[key], "{broken");
  const parsed = parseBackup(JSON.stringify(bundle));
  assert.deepEqual(parsed.unreadable.sort(), [key, quarantinePrefix + "x.v3"].sort());
  assert.equal(parsed.records.attempts.length, 2);
});

test("set aside an unreadable v3 save: copied, verified, then replaced", () => {
  const storage = memory({ [key]: "{broken", [legacyKeys[1]]: V1 });
  const store = openStore(storage, true, () => {});
  assert.deepEqual(store.unreadable(), [key]);
  assert.ok(store.setAside());
  const copies = [...storage.map.keys()].filter((k) => k.startsWith(quarantinePrefix));
  assert.equal(copies.length, 1);
  assert.equal(storage.map.get(copies[0]), "{broken");
  const next = openStore(storage, true, () => {});
  assert.deepEqual(next.unreadable(), []);
  assert.equal(next.state.attempts.length, 2, "v1 history recovered");
  assert.ok(next.save());
});

test("set aside an unreadable legacy save: legacy key untouched, skipped while unchanged", () => {
  const storage = memory({ [legacyKeys[0]]: "{nope" });
  const store = openStore(storage, true, () => {});
  assert.deepEqual(store.unreadable(), [legacyKeys[0]]);
  assert.ok(store.setAside());
  assert.equal(storage.map.get(legacyKeys[0]), "{nope");
  assert.deepEqual(openStore(storage, true, () => {}).unreadable(), []);
  storage.map.set(legacyKeys[0], "{changed");
  assert.deepEqual(openStore(storage, true, () => {}).unreadable(), [legacyKeys[0]]);
});

test("set aside needs the lock and an unreadable save", () => {
  const storage = memory({ [key]: "{" });
  assert.equal(openStore(storage, false, () => {}).setAside(), false);
  assert.equal(openStore(memory(), true, () => {}).setAside(), false);
  assert.equal(storage.map.get(key), "{");
});
