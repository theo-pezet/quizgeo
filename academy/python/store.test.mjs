import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { attemptsWithin, openPythonStore, status, exportBackup, mergeBackup, KEY, LIMITS } from "./store.mjs";
import { REFERENTIALS } from "./referentials.mjs";
import { pythonEvidence } from "./evidence.mjs";
import { explain } from "./errors.mjs";
import { zip, crc32 } from "./zip.mjs";

function memory(initial = {}) {
  const m = new Map(Object.entries(initial));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
}
let clock = Date.parse("2026-12-15T10:00:00Z");
const now = () => new Date((clock += 1000)).toISOString();

test("autosave merges recent edits; runs and resets are kept; history is capped; head kept", () => {
  const mem = memory();
  const s = openPythonStore(mem, { now });
  s.save("py0.ctr", "a");
  s.save("py0.ctr", "ab");
  assert.equal(s.revisions("py0.ctr").length, 1, "recent autosaves merge");
  s.save("py0.ctr", "ab", "run");
  s.save("py0.ctr", "starter", "reset");
  assert.equal(s.revisions("py0.ctr").length, 3);
  assert.equal(s.code("py0.ctr"), "starter");
  for (let i = 0; i < 60; i++) s.save("py0.ctr", "v" + i, "run");
  assert.equal(s.revisions("py0.ctr").length, LIMITS.revisionsPerExercise);
  assert.equal(s.code("py0.ctr"), "v59");
  // Persisted under its own key only.
  assert.deepEqual([...mem.map.keys()], [KEY]);
  assert.equal(openPythonStore(mem).code("py0.ctr"), "v59");
});

test("never overwrites an unreadable save; read-only tab; another tab's change pauses saving; quota errors reported", () => {
  const bad = memory({ [KEY]: "{not json" });
  const s = openPythonStore(bad);
  assert.equal(s.readOnly(), true);
  assert.equal(s.save("py0.ctr", "x"), false);
  assert.equal(bad.map.get(KEY), "{not json");
  const ro = openPythonStore(memory(), { writable: false });
  assert.equal(ro.save("py0.ctr", "x"), false);
  assert.match(ro.problem(), /Another tab/);
  const mem = memory();
  const a = openPythonStore(mem);
  a.save("py0.ctr", "mine", "run");
  mem.setItem(KEY, mem.getItem(KEY).replace("mine", "theirs")); // another tab
  assert.equal(a.save("py0.ctr", "mine2", "run"), false);
  assert.match(a.problem(), /another tab/);
  const full = { getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } };
  const f = openPythonStore(full);
  assert.equal(f.save("py0.ctr", "x"), false);
  assert.match(f.problem(), /refused to save/);
  assert.equal(f.code("py0.ctr"), "x", "the code stays in memory");
  assert.equal(openPythonStore(memory()).save("py0.ctr", "x".repeat(LIMITS.codeChars + 1)), false);
});

test("status: only test runs count; hints and the solution are shown", () => {
  const s = openPythonStore(memory(), { now });
  assert.equal(status(s, "e").level, "new");
  s.attempt("e", 1, 5, [{ name: "a", ok: false }]);
  assert.equal(status(s, "e").label, "Not passed yet");
  s.attempt("e", 1, 6, [{ name: "a", ok: true }]);
  assert.equal(status(s, "e").level, "independent");
  const h = openPythonStore(memory(), { now });
  h.help("e", "hint-1");
  h.help("e", "hint-1"); // the same hint twice is one exposure
  h.attempt("e", 1, 1, [{ name: "a", ok: true }]);
  assert.equal(status(h, "e").label, "Passed with 1 hint");
  const sol = openPythonStore(memory(), { now });
  sol.help("e", "solution");
  sol.attempt("e", 1, 1, [{ name: "a", ok: true }]);
  assert.equal(status(sol, "e").level, "after-solution");
  sol.attempt("e", 1, 2, [{ name: "a", ok: true }]);
  assert.match(status(sol, "e").label, /then again on new data/);
});

test("backup: export, validated import, duplicates, conflicts kept in history", () => {
  const a = openPythonStore(memory(), { now });
  a.save("py0.ctr", "v1", "run");
  a.attempt("py0.ctr", 1, 3, [{ name: "t", ok: true }]);
  const text = JSON.stringify(exportBackup(a));
  const b = openPythonStore(memory(), { now });
  let r = mergeBackup(b, text);
  assert.equal(r.revisions, 1);
  assert.equal(b.code("py0.ctr"), "v1");
  r = mergeBackup(b, text);
  assert.equal(r.duplicates, 2);
  b.save("py0.ctr", "mine", "run");
  a.save("py0.ctr", "theirs", "run");
  r = mergeBackup(b, JSON.stringify(exportBackup(a)));
  assert.equal(b.code("py0.ctr"), "mine", "ours stays the head");
  assert.ok(b.revisions("py0.ctr").some((x) => x.code === "theirs"), "theirs is in the history");
  assert.equal(r.conflicts[0].kind, "head");
  for (const bad of ["nope", JSON.stringify({ format: "x" }), JSON.stringify({ format: "skilltrail.python.backup", version: 1, data: { schema: "skilltrail.python", version: 1, exercises: { "py0.ctr": { revisions: [], head: "x" } }, attempts: [], help: [] } })])
    assert.throws(() => mergeBackup(b, bad));
  assert.equal(b.code("py0.ctr"), "mine", "a rejected import changes nothing");
});

test("error explanations point at the learner's line", () => {
  const x = explain('Traceback (most recent call last):\n  File "main.py", line 4, in <module>\n    1/0\nZeroDivisionError: division by zero\n');
  assert.equal(x.type, "ZeroDivisionError");
  assert.equal(x.line, 4);
  assert.match(x.fix, /Guard/);
  assert.match(explain("TypeError: can only concatenate str (not \"int\") to str").fix, /Text and numbers/);
  assert.match(explain("ValueError: invalid literal for int() with base 10: '12.5'").fix, /float/);
  assert.equal(explain("all good"), null);
});

test("zip export opens with a standard unzip tool", () => {
  const z = zip([["utm_cleaner.py", "print('é')\n"], ["data/urls.csv", "url\nhttps://a.example/?utm_source=x\n"]]);
  assert.equal(crc32(new TextEncoder().encode("abc")), 0x352441c2);
  const dir = mkdtempSync(join(tmpdir(), "zip-"));
  writeFileSync(join(dir, "p.zip"), z);
  // JSON keeps stdout ASCII regardless of the console code page and line endings:
  // the archive's bytes are still decoded strictly as UTF-8 and checked by testzip().
  const script = "import json,sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nprint(json.dumps({'bad': z.testzip(), 'text': z.read('utm_cleaner.py').decode('utf-8')}))";
  const report = JSON.parse(execFileSync("python3", ["-c", script, join(dir, "p.zip")], { encoding: "utf8" }));
  assert.equal(report.bad, null);
  assert.equal(report.text, "print('é')\n");
  assert.throws(() => zip([["../evil", "x"]]));
});

test("tranche 3 review: attempts are consistent, bounded, and ok is never trusted alone", async () => {
  const { validate } = await import("./store.mjs");
  const base = { schema: "skilltrail.python", version: 1, exercises: {}, attempts: [], help: [] };
  const att = (o) => ({ id: "a1", exerciseId: "py0.ctr", version: 1, at: "2026-12-15T10:00:00Z", seed: 1, passed: 1, total: 1, ok: true, ...o });
  assert.doesNotThrow(() => validate({ ...base, attempts: [att({})] }));
  assert.doesNotThrow(() => validate({ ...base, attempts: [att({ evaluationRef: "py0.ctr@1" })] }));
  for (const bad of [{ passed: 0, total: 0, ok: true }, { passed: 1, total: 3, ok: true }, { passed: 3, total: 3, ok: false }, { version: 0 }, { version: 1001 }, { seed: -5 }, { seed: 2 ** 31 + 1 }, { total: 51, passed: 51 }, { passedTests: ["test_a", "test_a"] }, { passedTests: ["test_a", "test_b"] }, { mode: "magic" }, { evaluationRef: "py0.ctr@2" }, { evaluationRef: "bad ref" }, { evaluationRef: null }, { version: 2, evaluationRef: "py0.ctr@1" }])
    assert.throws(() => validate({ ...base, attempts: [att(bad)] }), JSON.stringify(bad));
  // A record id is unique across collections.
  assert.throws(() => validate({ ...base, attempts: [att({ id: "X" })], help: [{ id: "X", exerciseId: "py0.ctr", type: "hint-1", at: "2026-12-15T09:00:00Z" }] }));
  // The attempt helper records a reference only when explicitly given a matching one.
  const s = openPythonStore(memory(), { now });
  assert.equal("evaluationRef" in s.attempt("py0.ctr", 1, 1, [{ name: "test_ctr_value", ok: true }]), false);
  assert.equal(s.attempt("py0.ctr", 1, 2, [{ name: "test_ctr_value", ok: true }], "tests", null, "py0.ctr@1").evaluationRef, "py0.ctr@1");
  assert.throws(() => s.attempt("py0.ctr", 1, 3, [{ name: "test_ctr_value", ok: true }], "tests", null, "py0.ctr@2"), /bad evaluation reference/);
});

test("tranche 3 review: merging works on a copy, enforces caps, skips cross-collection ids, updates autosaves", () => {
  const a = openPythonStore(memory(), { now });
  const b = openPythonStore(memory(), { now });
  for (let i = 0; i < 30; i++) a.save("py0.ctr", "a" + i, "run");
  for (let i = 0; i < 30; i++) b.save("py0.ctr", "b" + i, "run");
  const r = mergeBackup(b, JSON.stringify(exportBackup(a)));
  assert.equal(b.revisions("py0.ctr").length, LIMITS.revisionsPerExercise);
  assert.ok(r.dropped > 0);
  // Cross-collection id: skipped and reported, current data untouched.
  const c = openPythonStore(memory(), { now });
  c.attempt("py0.ctr", 1, 1, [{ name: "test_a", ok: true }]);
  const id = c.data.attempts[0].id;
  const foreign = { format: "skilltrail.python.backup", version: 1, data: { schema: "skilltrail.python", version: 1, exercises: {}, attempts: [], help: [{ id, exerciseId: "py0.ctr", type: "hint-1", at: "2026-12-15T09:00:00Z" }] } };
  const r2 = mergeBackup(c, JSON.stringify(foreign));
  assert.equal(c.data.help.length, 0);
  assert.equal(r2.conflicts[0].kind, "id used elsewhere");
  // An invalid file changes nothing, even after partial work.
  const before = JSON.stringify(c.data);
  assert.throws(() => mergeBackup(c, JSON.stringify({ ...foreign, data: { ...foreign.data, attempts: [{ id: "z" }] } })));
  assert.equal(JSON.stringify(c.data), before);
  // An autosave that kept changing under the same id: the later state wins, no conflict.
  const p = openPythonStore(memory(), { now });
  p.save("py0.ctr", "v1");
  const first = JSON.stringify(exportBackup(p));
  p.save("py0.ctr", "v1 edited");
  const q = openPythonStore(memory(), { now });
  mergeBackup(q, first);
  const r3 = mergeBackup(q, JSON.stringify(exportBackup(p)));
  assert.deepEqual(r3.conflicts, []);
  assert.equal(r3.updated, 1);
  assert.equal(q.code("py0.ctr"), "v1 edited");
});

test("a large workspace exported from here can be imported again", () => {
  const a = openPythonStore(memory(), { now });
  const code = "x = 1  # note\n".repeat(7000);
  for (const id of ["py0.ctr", "py0.budget-reste"]) for (let i = 0; i < LIMITS.revisionsPerExercise; i++) assert.notEqual(a.save(id, code + i, "run"), false);
  const file = JSON.stringify(exportBackup(a), null, 1);
  assert.ok(file.length > LIMITS.importBytes, String(file.length));
  const b = openPythonStore(memory(), { now });
  const r = mergeBackup(b, file);
  assert.equal(r.revisions, 2 * LIMITS.revisionsPerExercise);
  assert.equal(b.code("py0.ctr"), a.code("py0.ctr"));
});

test("help opened before the device clock was put back still counts", () => {
  let day = "2026-12-20";
  const s = openPythonStore(memory(), { now: () => `${day}T10:00:00.000Z` });
  s.help("py0.ctr", "solution");
  day = "2026-12-17"; // the clock was three days ahead
  s.attempt("py0.ctr", 1, 1, [{ name: "test_ctr_value", ok: true }]);
  s.attempt("py0.margin", 1, 1, [{ name: "test_x", ok: true }]);
  assert.equal(status(s, "py0.ctr").level, "after-solution");
  assert.deepEqual(s.data.attempts.map((a) => a.at.slice(0, 10)), ["2026-12-20", "2026-12-17"], "only the exercise that had help is concerned");
});

test("too many attempts: the oldest go, but a skill once shown stays in the Passport", () => {
  const at = (i) => new Date(Date.UTC(2026, 0, 1) + i * 60_000).toISOString();
  const one = (i, exerciseId, ok, passedTests) => ({ id: `t-${i}`, exerciseId, version: 1, at: at(i), seed: 1, mode: "tests", passed: passedTests.length, total: 1, ok, passedTests, failed: ok ? [] : ["test_ctr_value"] });
  // One success long ago, help opened later, then thousands of other checks.
  const data = { exercises: {}, help: [{ id: "h", exerciseId: "py0.ctr", type: "solution", at: at(10) }] };
  data.attempts = [one(0, "py0.ctr", false, []), one(1, "py0.ctr", true, ["test_ctr_value"])];
  for (let i = 20; i < LIMITS.attempts + 500; i++) data.attempts.push(one(i, "py0.ctr", i % 2 === 0, i % 2 ? [] : ["test_ctr_value"]));
  const kept = attemptsWithin(data, LIMITS.attempts);
  assert.equal(kept.length, LIMITS.attempts);
  assert.equal(kept[0].id, "t-1", "the failed check before it is gone");
  assert.equal(kept.at(-1).id, data.attempts.at(-1).id);
  const levels = (attempts) => Object.entries(pythonEvidence({ ...data, attempts }, {})).filter(([, e]) => e.status !== "none").map(([k, e]) => [k, e.status, e.firstSuccess.attemptId]);
  assert.deepEqual(levels(kept), levels(data.attempts));
  assert.equal(levels(kept)[0][1], "independent");
  assert.equal(attemptsWithin(data, data.attempts.length), data.attempts, "nothing changes under the limit");
});

test("practising more on an exercise never takes back what was shown without help", () => {
  let t = Date.UTC(2026, 0, 1);
  const s = openPythonStore(memory(), { now: () => new Date((t += 1000)).toISOString() });
  s.save("py0.ctr", "first try", "run");
  s.help("py0.ctr", "hint-1");
  t += 8 * 86_400_000;
  s.save("py0.ctr", "starter", "reset");
  s.save("py0.ctr", "on my own", "run");
  s.attempt("py0.ctr", 1, 1, [{ name: "test_ctr_value", ok: true }]);
  const status = () => pythonEvidence(s.data, {})["python.arithmetic-operators.write"].status;
  assert.equal(status(), "independent");
  for (let i = 0; i < 60; i++) s.save("py0.ctr", "again " + i, "run");
  assert.equal(s.revisions("py0.ctr").length, LIMITS.revisionsPerExercise);
  assert.equal(status(), "independent");
  for (let i = 0; i < 60; i++) s.save("py0.ctr", "reset " + i, "reset");
  assert.equal(s.revisions("py0.ctr").length, LIMITS.revisionsPerExercise, "the limit holds even with resets only");
});

test("whatever the learner does, a Python skill never goes back down", () => {
  const RANK = ["none", "with-help", "independent", "retained"];
  const exercises = Object.entries(REFERENTIALS).slice(0, 12).map(([key, tests]) => ({ id: key.split("@")[0], version: Number(key.split("@")[1]), tests: Object.keys(tests) }));
  for (let seed = 1; seed <= 12; seed++) {
    let r = seed * 7919, t = Date.UTC(2026, 0, 1);
    const pick = (n) => (r = (r * 48271) % 2147483647) % n;
    const s = openPythonStore(memory(), { now: () => new Date((t += 1000)).toISOString() });
    let best = {};
    for (let i = 0; i < 700; i++) {
      const x = exercises[pick(3) + (seed % 4) * 3];
      const what = pick(20);
      if (what < 11) s.save(x.id, `code ${i}`, ["run", "autosave", "test"][pick(3)]);
      else if (what === 11) s.save(x.id, "starter", "reset");
      else if (what === 12 && pick(6) === 0) s.help(x.id, ["hint-1", "hint-2", "solution"][pick(3)]);
      else if (what === 13) t += pick(9) * 86_400_000;
      else if (what > 13) s.attempt(x.id, x.version, 1, x.tests.map((name) => ({ name, ok: pick(4) > 0 })));
      if (i % 20) continue;
      const now = pythonEvidence(s.data, {});
      for (const [skill, e] of Object.entries(now)) {
        const rank = RANK.indexOf(e.status);
        assert.ok(rank >= (best[skill] ?? 0), `${skill}: ${RANK[best[skill]]} → ${e.status} (seed ${seed}, step ${i})`);
        best[skill] = rank;
      }
    }
  }
});

test("the same code run again and again never pushes the earlier versions out", () => {
  let t = Date.parse("2027-01-01T10:00:00.000Z");
  const s = openPythonStore(memory(), { now: () => new Date((t += 300_000)).toISOString() });
  s.save("py0.ctr", "first = 1\n", "run");
  s.save("py0.ctr", "second = 2\n", "autosave");
  s.save("py0.ctr", "second = 2\n", "run");
  const kept = structuredClone(s.revisions("py0.ctr"));
  for (let i = 0; i < 60; i++) assert.equal(s.save("py0.ctr", "second = 2\n", i % 2 ? "test" : "run"), true);
  assert.deepEqual(kept.map((r) => [r.kind, r.code]), [["run", "first = 1\n"], ["autosave", "second = 2\n"], ["run", "second = 2\n"]]);
  assert.deepEqual(s.revisions("py0.ctr"), kept, "a version already kept is never rewritten");
  assert.equal(s.code("py0.ctr"), "second = 2\n");
  // A reset is a fact of its own, and code that came back is a new version.
  s.save("py0.ctr", "first = 1\n", "reset");
  s.save("py0.ctr", "first = 1\n", "run");
  assert.deepEqual(s.revisions("py0.ctr").slice(-2).map((r) => r.kind), ["reset", "run"]);

  s.startProject("demo", "main.py", { "main.py": "print(1)\n", "data/big.csv": "a\n" });
  const csv = "1,2\n".repeat(10_000);
  for (let i = 0; i < 60; i++) assert.deepEqual(s.saveProjectFile("demo", "data/big.csv", csv, i % 2 ? "test" : "run"), { ok: true });
  const f = s.project("demo").files["data/big.csv"];
  assert.deepEqual(f.revisions.map((r) => r.kind), ["start", "run"]);
  assert.equal(f.head, f.revisions[1].id);
  assert.equal(s.project("demo").updatedAt, new Date(t).toISOString(), "the project still says when it was last used");
});
