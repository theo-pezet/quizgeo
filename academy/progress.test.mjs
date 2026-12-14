import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  load,
  key,
  legacyKeys,
  openStore,
  begin,
  help,
  helpOf,
  score,
  submit,
  nextCase,
  note,
  recommendation,
  recommendations,
  merge,
  fromLegacy,
  compute,
  validate,
  NOTES_PER_CASE,
  TEXT_LIMIT,
} from "./progress.mjs";
import { metricSkill } from "./skills.mjs";
import { generateCase, calculate, round2 } from "./finance-engine.mjs";
import { scenario, caseFor } from "./progress.mjs";

// Correct answers for the case open (or next) in a mode, whatever generator.
const cac = (s) => String(round2(calculate(scenario(s, "train")).paidMediaCAC));
const five = (s) => Object.fromEntries(Object.entries(calculate(scenario(s, "pro"))).map(([k, v]) => [k, String(round2(v))]));
import { attemptLevel } from "./evidence.mjs";

// The v1/v2 meaning of "assisted": any help recorded for the attempt.
const kindOf = (s, a) => (helpOf(s, a.id).length ? "assisted" : "independent");

const fixture = (name) =>
  readFileSync(new URL(`./tests/fixtures/${name}`, import.meta.url), "utf8");
const V1 = fixture("v1-892fef2.json");
const V2 = fixture("v2-abb5743.json");
const raw = (v3 = null, v2 = null, v1 = null) => ({
  [key]: v3,
  [legacyKeys[0]]: v2,
  [legacyKeys[1]]: v1,
});
const fresh = () => load(raw()).state;
const CAC = metricSkill.paidMediaCAC;
const MARGIN = metricSkill.grossMarginRate;
function memory(entries = {}) {
  const map = new Map(Object.entries(entries));
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
  };
}

test("invalid input, first answer, duplicate submit, retry after reload", () => {
  const s = fresh();
  begin(s, "train");
  assert.equal(submit(s, "train", { paidMediaCAC: "1e2" }), null);
  const r = submit(s, "train", { paidMediaCAC: cac(s).replace(".", ",") });
  assert.equal(score(r.attempt), 1);
  assert.equal(attemptLevel(r.attempt, s.helpEvents, CAC), 4);
  assert.equal(submit(s, "train", {}), null);
  const again = load(raw(JSON.stringify(s))).state;
  const p = begin(again, "train");
  assert.deepEqual(helpOf(again, p.id).map((e) => e.type), ["retry"]);
});

test("attempts have unique ids and keep the figures shown", () => {
  const s = fresh();
  const ids = new Set();
  for (let i = 0; i < 50; i++) {
    begin(s, "train");
    const { attempt } = submit(s, "train", { paidMediaCAC: "1" });
    ids.add(attempt.id);
    assert.deepEqual(attempt.generator, { id: "finance", version: 2, seed: s.seeds.train });
    const shown = caseFor(attempt.generator);
    assert.equal(attempt.snapshot.adSpend, shown.adSpend);
    assert.equal(attempt.snapshotSource, "shown");
    nextCase(s, "train");
  }
  assert.equal(ids.size, 50);
});

test("help is scoped to the skills it concerns", () => {
  const s = fresh();
  const train = begin(s, "train");
  const pro = begin(s, "pro");
  assert.deepEqual(help(s, "definition", [MARGIN], "Gross Margin Rate"), ["pro"]);
  assert.equal(helpOf(s, train.id).length, 0);
  assert.deepEqual(helpOf(s, pro.id)[0].skills, [MARGIN]);
  assert.deepEqual(help(s, "definition", [CAC], "Paid-media CAC").sort(), ["pro", "train"]);
  help(s, "definition", [CAC], "Paid-media CAC");
  assert.equal(helpOf(s, train.id).length, 1, "same help recorded once");
  assert.ok(helpOf(s, train.id).every((e) => e.id && e.attemptId === train.id));
  const reloaded = load(raw(JSON.stringify(s))).state;
  const { attempt } = submit(reloaded, "train", { paidMediaCAC: cac(reloaded) });
  assert.equal(attemptLevel(attempt, reloaded.helpEvents, CAC), 3, "with reference");
});

test("a Training correction only touches the CAC skill of an open Deep work case", () => {
  const s = fresh();
  begin(s, "train");
  const pro = begin(s, "pro");
  submit(s, "train", { paidMediaCAC: cac(s) });
  const events = helpOf(s, pro.id);
  assert.equal(events.length, 1);
  assert.equal(events[0].type, "worked-example");
  assert.deepEqual(events[0].skills, [CAC]);
  assert.match(events[0].sourceCaseId, /^finance-v2-\w+-100001$/);
});

test("Deep work requires five valid values and records each skill", () => {
  const s = fresh();
  begin(s, "pro");
  const { grossProfitLessAds, ...four } = five(s);
  assert.equal(submit(s, "pro", four), null);
  const { attempt } = submit(s, "pro", five(s));
  assert.equal(score(attempt), 5);
  assert.equal(attempt.skills.length, 5);
  assert.equal(kindOf(s, attempt), "independent");
  assert.throws(() =>
    validate({ ...s, pending: { train: { id: "x", caseId: "y", hint: 4, generator: null } } }),
  );
});

test("v1 save migrates with seed 0, deterministic ids and its verdicts", () => {
  const a = load(raw(null, null, V1)).state;
  const b = load(raw(null, null, V1)).state;
  assert.equal(a.attempts.length, 2);
  assert.deepEqual(a.attempts.map((x) => x.id), b.attempts.map((x) => x.id));
  assert.ok(a.attempts.every((x) => x.id.startsWith("legacy-")));
  assert.equal(a.seeds.pro, 0);
  assert.deepEqual(a.attempts.map((x) => kindOf(a, x)), ["independent", "assisted"]);
  assert.equal(a.attempts[0].snapshot.revenue, generateCase(0).revenue);
  assert.equal(a.attempts[0].snapshotSource, "regenerated");
  assert.equal(score(a.attempts[0]), 2);
  assert.equal(recommendation(a, "finance-v1-0"), "Pause the campaign.");
});

test("v2 save from abb5743 migrates without loss", () => {
  const old = JSON.parse(V2);
  const { state: s } = load(raw(null, V2));
  assert.equal(s.attempts.length, old.attempts.length);
  old.attempts.forEach((o, i) => {
    const n = s.attempts[i];
    assert.equal(n.caseId, o.caseId);
    assert.equal(n.at, o.at);
    assert.equal(score(n), o.score);
    assert.equal(kindOf(s, n), o.kind);
    assert.deepEqual(n.legacy.help, o.help ?? []);
  });
  assert.deepEqual(s.seeds, { pro: old.seed, train: old.trainingSeed });
  assert.equal(s.pending.train.hint, 1);
  assert.deepEqual(helpOf(s, s.pending.train.id).map((e) => e.label), ["CAC hint 1"]);
  // The old code had leaked a CAC hint into Deep work; it stays, scoped to CAC.
  const proHelp = helpOf(s, s.pending.pro.id);
  assert.deepEqual(proHelp.find((e) => e.label === "Gross Margin Rate").skills, [MARGIN]);
  assert.deepEqual(recommendations(s), old.recommendations);
  const hinted = s.attempts.find((a) => a.legacy.help.includes("CAC hint 2"));
  assert.deepEqual(
    helpOf(s, hinted.id).map((e) => e.type),
    ["hint", "definition"],
  );
});

test("migration is idempotent and old keys are never written", () => {
  const storage = memory({ [legacyKeys[0]]: V2, [legacyKeys[1]]: V1 });
  const first = openStore(storage, true, () => {});
  const count = first.state.attempts.length;
  assert.ok(first.save());
  const second = openStore(storage, true, () => {});
  assert.equal(second.state.attempts.length, count);
  assert.equal(second.state.helpEvents.length, first.state.helpEvents.length);
  assert.equal(second.state.notes.length, first.state.notes.length);
  assert.equal(storage.map.get(legacyKeys[0]), V2);
  assert.equal(storage.map.get(legacyKeys[1]), V1);
  assert.equal(JSON.parse(storage.map.get(key)).version, 3);
  // v1 history also present inside v2 is recognised, not duplicated.
  const v1Only = load(raw(null, null, V1)).state.attempts.length;
  assert.equal(count, JSON.parse(V2).attempts.length + v1Only);
});

test("an old tab writing v2 after migration is merged on next start", () => {
  const storage = memory({ [legacyKeys[0]]: V2 });
  const store = openStore(storage, true, () => {});
  store.save();
  const v2 = JSON.parse(V2);
  v2.attempts.push({ ...v2.attempts[0], at: "2026-12-14T12:00:00.000Z" });
  storage.map.set(legacyKeys[0], JSON.stringify(v2));
  assert.ok(!store.save(), "this tab must stop writing");
  const next = openStore(storage, true, () => {});
  assert.equal(next.state.attempts.length, store.state.attempts.length + 1);
});

test("merge reports conflicts and never replaces a record", () => {
  const s = fresh();
  begin(s, "train");
  const { attempt } = submit(s, "train", { paidMediaCAC: cac(s) });
  const copy = structuredClone(s);
  assert.deepEqual(merge(s, copy), { added: 0, duplicates: s.attempts.length + s.helpEvents.length + s.notes.length, conflicts: [] });
  const changed = { attempts: [{ ...attempt, results: { [CAC]: "incorrect" } }] };
  const report = merge(s, changed);
  assert.deepEqual(report.conflicts, [{ kind: "attempts", id: attempt.id }]);
  assert.equal(s.attempts[0].results[CAC], "correct");
  assert.equal(fromLegacy(JSON.parse(V1), 1).attempts.length, 2);
});

test("competing writes are refused", () => {
  const storage = memory({ [legacyKeys[1]]: V1 });
  const a = openStore(storage, true, () => {}),
    b = openStore(storage, true, () => {});
  assert.ok(a.save());
  let warning = "";
  const c = openStore(storage, false, (m) => (warning = m));
  assert.ok(!b.save());
  assert.ok(!c.save());
  assert.match(warning, /Another tab/);
});

test("corrupt, blocked and full storage", () => {
  for (const getItem of [
    (k) => (k === key ? "{" : null),
    (k) => (k === legacyKeys[1] ? '{"version":1}' : null),
    () => {
      throw Error();
    },
    () => null,
  ]) {
    let warning = "";
    const store = openStore(
      {
        getItem,
        setItem() {
          throw Error();
        },
      },
      true,
      (m) => (warning = m),
    );
    assert.ok(!store.save());
    assert.match(warning, /disabled/);
  }
});

test("recommendations: validated, versioned, capped", () => {
  const s = fresh();
  assert.equal(note(s, "finance-v1-1", 42), false);
  assert.ok(note(s, "finance-v1-1", "a"));
  assert.equal(note(s, "finance-v1-1", "a"), false, "unchanged text is not a new version");
  for (let i = 0; i < NOTES_PER_CASE + 5; i++) note(s, "finance-v1-1", "v" + i);
  assert.equal(s.notes.filter((n) => n.caseId === "finance-v1-1").length, NOTES_PER_CASE);
  assert.equal(recommendation(s, "finance-v1-1"), "v" + (NOTES_PER_CASE + 4));
  note(s, "finance-v1-2", "x".repeat(TEXT_LIMIT + 10));
  assert.equal(recommendation(s, "finance-v1-2").length, TEXT_LIMIT);
  assert.throws(() => validate({ ...s, notes: [{ id: "n", caseId: "c", at: null, text: 5 }] }));
});

test("case limit and seeds", () => {
  const s = fresh();
  s.seeds.train = 4294967295;
  assert.equal(nextCase(s, "train"), false);
  assert.throws(() => validate({ ...s, seeds: { pro: -1, train: 1 } }));
});

test("calculator", () => {
  assert.equal(compute("2,5", "×", "4"), 10);
  assert.equal(compute("1", "÷", "0"), null);
});

test("answers with units are understood, grouping separators are not", async () => {
  const { normalizeAnswer, parseNumber } = await import("./progress.mjs");
  assert.equal(normalizeAnswer(" 72% "), "72");
  assert.equal(normalizeAnswer("€30.15"), "30.15");
  assert.equal(normalizeAnswer("1.6 ×"), "1.6");
  assert.equal(normalizeAnswer("1,6x"), "1,6");
  assert.equal(parseNumber("1,000"), 1, "a comma is a decimal separator");
  assert.equal(parseNumber("1 000"), null);
  const s = fresh();
  begin(s, "train");
  assert.equal(score(submit(s, "train", { paidMediaCAC: "€" + cac(s) }).attempt), 1);
});

test("calculator results can be chained without rounding", () => {
  const exact = compute("18000", "÷", "597");
  assert.ok(Math.abs(exact - 30.150753768844) < 1e-9);
  assert.equal(compute(String(+exact.toPrecision(12)), "×", "597").toFixed(6), "18000.000000");
  assert.equal(compute("1e3", "+", "1"), null);
});

// ---------- Final Bedrock review (ChatGPT, 14 Dec 2026) ----------

test("R1 the same old attempt in v1 and v2 merges without conflict", () => {
  const v2 = JSON.parse(V2);
  const v1 = { version: 1, seed: v2.seed, attempts: v2.attempts.filter((a) => !a.mode), recommendations: {} };
  const { state: s, reports } = load(raw(null, V2, JSON.stringify(v1)));
  assert.deepEqual(reports.flatMap((r) => r.conflicts), []);
  assert.equal(s.attempts.length, v2.attempts.length);
});

test("R2 real migration conflicts are reported by the store, saved version kept", () => {
  const first = load(raw(null, V2)).state;
  first.attempts[0].results[metricSkill.roas] = "incorrect"; // saved copy differs
  const storage = memory({ [key]: JSON.stringify(first), [legacyKeys[0]]: V2 });
  const store = openStore(storage, true, () => {});
  assert.deepEqual(store.conflicts(), [{ kind: "attempts", id: first.attempts[0].id }]);
  assert.equal(store.state.attempts[0].results[metricSkill.roas], "incorrect");
});

test("R3 validation: dates, duplicate ids, skills vs results, help vs case, open generator", () => {
  const s = fresh();
  begin(s, "train");
  help(s, "definition", [CAC], "Paid-media CAC");
  submit(s, "train", { paidMediaCAC: cac(s) });
  begin(s, "train");
  help(s, "hint", [CAC], "CAC hint 1");
  const broken = [
    (x) => (x.attempts[0].at = "yesterday"),
    (x) => x.attempts.push(structuredClone(x.attempts[0])),
    (x) => (x.attempts[0].skills = [metricSkill.roas]),
    (x) => (x.attempts[0].results[metricSkill.roas] = "correct"),
    (x) => (x.helpEvents.find((e) => e.attemptId === x.attempts[0].id).caseId = "finance-v1-9"),
    (x) => (x.helpEvents[0].at = "never"),
    (x) => (x.pending.train.generator = { id: "finance", version: 99, seed: 1 }),
    (x) => x.notes.push({ id: "n", caseId: "c", at: "soon", text: "" }),
  ];
  assert.doesNotThrow(() => validate(structuredClone(s)));
  for (const breakIt of broken) {
    const copy = structuredClone(s);
    breakIt(copy);
    assert.throws(() => validate(copy), breakIt.toString());
  }
});

test("R3 merge refuses help attached to an attempt of another case", () => {
  const s = fresh();
  begin(s, "train");
  const { attempt } = submit(s, "train", { paidMediaCAC: cac(s) });
  const odd = { id: "e1", attemptId: attempt.id, caseId: "finance-v1-7", type: "solution", skills: [CAC], label: "x", at: attempt.at };
  const report = merge(s, { helpEvents: [odd] });
  assert.equal(report.conflicts[0].reason, "case mismatch");
  assert.ok(!s.helpEvents.some((e) => e.id === "e1"));
});

test("R3 unknown skills are preserved but never credited", async () => {
  const { skillEvidence } = await import("./evidence.mjs");
  const s = fresh();
  begin(s, "train");
  const { attempt } = submit(s, "train", { paidMediaCAC: cac(s) });
  const future = { ...structuredClone(attempt), id: "future-1", skills: ["finance.unknown.apply"], results: { "finance.unknown.apply": "correct" } };
  merge(s, { attempts: [future] });
  assert.doesNotThrow(() => validate(structuredClone(s)));
  assert.ok(s.attempts.some((a) => a.id === "future-1"));
  assert.equal(skillEvidence(s, CAC).attempts, 1);
});

test("R4 units must match the metric", async () => {
  const { readAnswer } = await import("./progress.mjs");
  assert.deepEqual(readAnswer("30,15 €", "paidMediaCAC"), { text: "30,15" });
  assert.deepEqual(readAnswer("EUR 30.15", "paidMediaCAC"), { text: "30.15" });
  assert.deepEqual(readAnswer("72 %", "grossMarginRate"), { text: "72" });
  assert.deepEqual(readAnswer("1.62x", "roas"), { text: "1.62" });
  assert.deepEqual(readAnswer("26560", "grossProfitLessAds"), { text: "26560" });
  assert.match(readAnswer("30.15%", "paidMediaCAC").error, /percentage.*euros/);
  assert.match(readAnswer("72 €", "grossMarginRate").error, /euros.*percentage/);
  assert.match(readAnswer("€1.6x", "roas").error, /one unit/);
  const s = fresh();
  begin(s, "train");
  assert.equal(submit(s, "train", { paidMediaCAC: cac(s) + "%" }), null);
  assert.equal(score(submit(s, "train", { paidMediaCAC: cac(s) + " €" }).attempt), 1);
});

test("R5 help seen with no exercise open is kept as a dated exposure", () => {
  const s = fresh();
  assert.deepEqual(help(s, "worked-example", [CAC], "worked lesson"), []);
  help(s, "worked-example", [CAC], "worked lesson");
  const exposures = s.helpEvents.filter((e) => e.attemptId === null);
  assert.equal(exposures.length, 1, "deduplicated within the window");
  assert.equal(exposures[0].caseId, null);
  assert.doesNotThrow(() => validate(structuredClone(s)));
});
