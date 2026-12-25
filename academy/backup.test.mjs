import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exportBundle, parseBackup, previewImport, applyImport, restoreSession } from "./backup.mjs";
import { load, openStore, begin, submit, note, help, helpOf, scenario, key, legacyKeys, quarantinePrefix, prefKeys } from "./progress.mjs";
import { attemptLevel } from "./evidence.mjs";
import { metricSkill } from "./skills.mjs";
import { calculate, round2 } from "./finance-engine.mjs";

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

// ---------- Final Bedrock review ----------

test("merge only by default; full restore brings back case numbers and the open exercise", () => {
  const { store } = session();
  store.state.seeds.train = 100007;
  const p = begin(store.state, "train");
  help(store.state, "hint", [metricSkill.paidMediaCAC], "CAC hint 1");
  const raw = { ...store.raw(), [prefKeys[0]]: "dark" };
  const file = JSON.stringify(exportBundle(raw, store.state));
  const parsed = parseBackup(file);
  assert.equal(parsed.prefs[prefKeys[0]], "dark");
  const target = load({}).state;
  applyImport(target, parsed.records);
  assert.deepEqual(target.seeds, { pro: 1, train: 100001 }, "merge alone keeps the session");
  const r = restoreSession(target, parsed.session);
  assert.ok(r.restored.includes("train"));
  assert.equal(target.seeds.train, 100007);
  // Resume the exercise: same attempt id, its hint still counts.
  const answer = String(round2(calculate(scenario(target, "train")).paidMediaCAC));
  const { attempt } = submit(target, "train", { paidMediaCAC: answer });
  assert.equal(attempt.id, p.id);
  assert.equal(attemptLevel(attempt, target.helpEvents, metricSkill.paidMediaCAC), 2);
});

test("restore never replaces an exercise open here", () => {
  const { store } = session();
  begin(store.state, "train");
  const parsed = parseBackup(JSON.stringify(exportBundle(store.raw(), store.state)));
  const target = load({}).state;
  const mine = begin(target, "train");
  const r = restoreSession(target, parsed.session);
  assert.deepEqual(r.kept, ["train"]);
  assert.equal(target.pending.train.id, mine.id);
});

test("backups say they are not certificates", () => {
  assert.match(exportBundle({}, null).notice, /Not a certificate/);
});

// Storage that fails at a chosen step, to test setAside() under faults.
function faulty(entries, failOn) {
  const m = memory(entries);
  let writes = 0;
  const realGet = m.getItem;
  return Object.assign(m, {
    setItem(k, v) {
      writes++;
      if (failOn === "copy" && k.startsWith(quarantinePrefix)) throw Error("quota");
      if (failOn === "final" && k === key) throw Error("quota");
      if (failOn === "corrupt-copy" && k.startsWith(quarantinePrefix)) return m.map.set(k, v.slice(1));
      m.map.set(k, v);
    },
    getItem: realGet,
  });
}

test("set aside under storage faults: original or verified copy always survives", () => {
  for (const failOn of ["copy", "corrupt-copy", "final"]) {
    const storage = faulty({ [key]: "{broken" }, failOn);
    const store = openStore(storage, true, () => {});
    assert.equal(store.setAside(), false, failOn);
    const copies = [...storage.map].filter(([k]) => k.startsWith(quarantinePrefix));
    const verified = copies.some(([, v]) => v === "{broken");
    assert.ok(storage.map.get(key) === "{broken" || verified, failOn);
    if (failOn !== "final") assert.equal(storage.map.get(key), "{broken", failOn + ": original untouched");
    else assert.ok(verified, "final write failed after a verified copy");
  }
});

test("Summit: restoring while an exercise stays open never moves case numbers back", () => {
  const s = load({}).state;
  s.seeds.train = 100005;
  const open = begin(s, "train");
  const r = restoreSession(s, { seeds: { pro: 7, train: 100003 }, pending: { train: { ...open, id: "other" } } });
  assert.deepEqual(r.kept, ["train"]);
  assert.equal(s.pending.train.id, open.id);
  assert.equal(s.seeds.train, 100005, "not back to 100003");
  assert.equal(s.seeds.pro, 7, "forward is fine");
  const t = load({}).state;
  t.seeds.train = 100010;
  restoreSession(t, { seeds: { pro: 1, train: 100003 }, pending: {} });
  assert.equal(t.seeds.train, 100010);
});

test("Summit phase 2: restore brings lesson item seeds forward and keeps open items", async () => {
  const { beginItem, nextItem, slotOf } = await import("./progress.mjs");
  const s = load({}).state;
  const markup = slotOf("fin.markup", "markup");
  beginItem(s, "fin.markup", "markup");
  nextItem(s, markup);
  nextItem(s, markup); // case 3 next
  const share = beginItem(s, "math.ratios", "share");
  const parsed = parseBackup(JSON.stringify(exportBundle({}, s)));
  assert.equal(parsed.session.exerciseSeeds[markup], 3);
  // Restore into a browser where the learner already opened another share case.
  const t = load({}).state;
  const mine = beginItem(t, "math.ratios", "share");
  t.exerciseSeeds = { [slotOf("math.ratios", "share")]: 5 };
  const r = restoreSession(t, parsed.session);
  assert.deepEqual(r.kept, [slotOf("math.ratios", "share")]);
  assert.equal(t.pending[slotOf("math.ratios", "share")].id, mine.id);
  assert.equal(t.exerciseSeeds[markup], 3, "brought forward from the backup");
  assert.equal(t.exerciseSeeds[slotOf("math.ratios", "share")], 5, "never back");
  assert.ok(share.id !== mine.id);
  // A restored open item can be answered on its frozen figures.
  const u = load({}).state;
  restoreSession(u, parsed.session);
  const p = u.pending[slotOf("math.ratios", "share")];
  const { submitItem } = await import("./progress.mjs");
  const res = submitItem(u, slotOf("math.ratios", "share"), { share: String(p.snapshot.fields[0].expected) });
  assert.equal(res.items[0].status, "correct");
});

test("a full browser storage can be exported and imported again, in both backup formats", async () => {
  const { MAX_IMPORT_BYTES } = await import("./backup.mjs");
  const { MAX_FINANCE_SECTION_CHARS } = await import("./global-backup.mjs");
  const { store } = session();
  const model = store.state.attempts.at(-1);
  // Browsers keep about 5 million characters per site.
  while (JSON.stringify(store.state).length < 4_900_000)
    for (let i = 0; i < 100; i++) store.state.attempts.push({ ...structuredClone(model), id: `long-${store.state.attempts.length}` });
  assert.ok(store.save());
  const text = store.raw()[key];
  const bundle = exportBundle(store.raw(), store.state);
  assert.equal(Object.hasOwn(bundle.raw, key), false, "written once");
  assert.ok(JSON.stringify(bundle).length <= MAX_FINANCE_SECTION_CHARS);
  // Files of earlier versions held the save twice, with indentation.
  const before = JSON.stringify({ ...bundle, raw: { ...bundle.raw, [key]: text } }, null, 2);
  for (const file of [JSON.stringify(bundle, null, 1), before]) {
    assert.ok(file.length <= MAX_IMPORT_BYTES, String(file.length));
    assert.equal(parseBackup(file).records.attempts.length, store.state.attempts.length);
  }
});

test("a save that differs from the open session is exported next to it", () => {
  const { store } = session();
  const saved = store.raw()[key];
  note(store.state, "finance-v1-9", "Not saved yet.");
  const bundle = exportBundle(store.raw(), store.state);
  assert.equal(bundle.raw[key], saved);
});
