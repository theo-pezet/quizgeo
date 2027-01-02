// Months of practice: the Python history alone passes the limit of a global
// backup. The file then leaves the oldest versions of the code on the device.
import test from "node:test";
import assert from "node:assert/strict";
import { exportBundle } from "./backup.mjs";
import { load } from "./progress.mjs";
import { createAtlasState, exportAtlasBackup } from "./atlas/contract.mjs";
import { buildGlobalBackup, parseGlobalBackup, serializeGlobalBackup, pythonWithinLimit } from "./global-backup.mjs";

const AT = "2026-12-17T10:00:00.000Z";
const day = (n) => new Date(Date.parse("2026-06-01T10:00:00.000Z") + n * 86_400_000).toISOString();

// 300 exercises, one a day for half of them at a time; 20 versions each.
function native({ spread = 0.5, size = 900, count = 300 } = {}) {
  const exercises = {}, attempts = [];
  for (let e = 0; e < count; e++) {
    const id = `py0.long-${e}`;
    const revisions = Array.from({ length: 20 }, (_, i) => ({ id: `r-${e}-${i}`, at: new Date(Date.parse(day(e * spread)) + i * 60_000).toISOString(), kind: i === 0 ? "start" : i === 3 ? "reset" : "run", code: `# ${e} ${i} ` + "x".repeat(size) }));
    exercises[id] = { head: `r-${e}-${e % 2 ? 19 : 6}`, revisions };
    attempts.push({ id: `a-${e}`, exerciseId: id, version: 1, at: revisions[19].at, seed: 1, mode: "tests", passed: 1, total: 1, ok: true, passedTests: ["test_a"], failed: [] });
  }
  return { format: "skilltrail.python.backup", version: 2, notice: "Python practice data from this browser. Not a certificate and not tamper-proof.", exportedAt: AT, data: { schema: "skilltrail.python", version: 2, exercises, attempts, help: [], projects: {} } };
}
const parts = () => ({ finance: exportBundle({}, load({}), AT), atlas: exportAtlasBackup(createAtlasState(), AT), preferences: {}, exportedAt: AT });

test("half a year of practice still fits in a global backup, and nothing leaves the device", () => {
  const full = native(), before = JSON.stringify(full);
  assert.throws(() => buildGlobalBackup({ version: 2, python: full, ...parts() }), /Python section too large/);
  const { python, setAside } = pythonWithinLimit(full, 2);
  assert.equal(JSON.stringify(full), before);
  const back = JSON.parse(parseGlobalBackup(serializeGlobalBackup(buildGlobalBackup({ version: 2, python, ...parts() }))).python.text).data;
  let kept = 0;
  for (const [id, e] of Object.entries(full.data.exercises)) {
    const now = back.exercises[id].revisions.map((r) => r.id);
    kept += now.length;
    for (const r of e.revisions) if (r.id === e.head || r.kind !== "run" || e.revisions.indexOf(r) >= 15 || r.at > day(149.5 - 30)) assert.ok(now.includes(r.id), `${id} ${r.id}`);
    assert.equal(back.exercises[id].head, e.head);
  }
  assert.equal(setAside, 6000 - kept);
  assert.ok(setAside > 0 && setAside < 2500, String(setAside)); // no more than needed
  assert.equal(back.attempts.length, 300);
});

test("a history that fits is not touched; recent work is never shortened", () => {
  const small = native({ count: 20 });
  assert.deepEqual(pythonWithinLimit(small, 2), { python: small, setAside: 0 });
  const recent = native({ spread: 0.05 });
  assert.deepEqual(pythonWithinLimit(recent, 2), { python: recent, setAside: 0 });
});

test("the older versions of project files follow the same rule", () => {
  const full = native({ count: 1 });
  const revisions = Array.from({ length: 30 }, (_, i) => ({ id: `f-${i}`, at: day(i * 5), kind: i ? "save" : "start", content: "y".repeat(190_000) }));
  full.data.projects = { demo: { id: "demo", title: "Demo", entry: "main.py", files: { "main.py": { type: "py", head: "f-29", revisions } }, createdAt: day(0), updatedAt: day(145) } };
  const { python, setAside } = pythonWithinLimit(full, 1);
  const left = python.data.projects.demo.files["main.py"].revisions.map((r) => r.id);
  assert.ok(JSON.stringify(python).length <= 5_000_000);
  assert.ok(setAside > 0 && left.includes("f-0") && left.includes("f-29"));
});

test("so do the older versions of a file deleted from a project", () => {
  const full = native({ count: 1 });
  const revisions = (name) => Array.from({ length: 30 }, (_, i) => ({ id: `${name}-${i}`, at: day(i * 5), kind: i ? "run" : "start", content: "y".repeat(name === "old" ? 190_000 : 10) }));
  const file = (name) => ({ type: "python", head: `${name}-29`, revisions: revisions(name) });
  full.data.projects = { demo: { id: "demo", title: "Demo", entry: "main.py", files: { "main.py": file("main") }, deleted: [{ path: "old.py", at: day(146), file: file("old") }], createdAt: day(0), updatedAt: day(146) } };
  const { python, setAside } = pythonWithinLimit(full, 2);
  const left = python.data.projects.demo.deleted[0].file.revisions.map((r) => r.id);
  assert.ok(JSON.stringify(python).length <= 5_000_000);
  assert.ok(setAside > 0 && left.includes("old-0") && left.includes("old-29"));
  parseGlobalBackup(serializeGlobalBackup(buildGlobalBackup({ version: 2, python, ...parts() })));
});
