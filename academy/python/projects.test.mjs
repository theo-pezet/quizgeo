// Multi-file projects: path rules, transactional changes, deleted files kept,
// and the bounded ZIP import (zip bombs, traversal, collisions, links).
import test from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { checkPath, newProject, runFiles, PROJECT_LIMITS } from "./projects.mjs";
import { openPythonStore, exportBackup, mergeBackup } from "./store.mjs";
import { unzipProject, UNZIP_LIMITS } from "./unzip.mjs";
import { zip, crc32 } from "./zip.mjs";

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

test("paths: relative, simple, typed; no traversal, no hidden files, no library shadowing", () => {
  for (const ok of ["main.py", "src/cleaner.py", "data/campaigns.csv", "tests/test_kpis.py", "README.md", "out/report.json", "data/site/home.html"]) assert.equal(checkPath(ok), null, ok);
  for (const bad of ["", "/etc/passwd.py", "../x.py", "a/../b.py", "a\\b.py", ".env.py", "a/b/c/d.py", "x.sh", "x.PY", "my file.py", "pandas.py", "csv.py", "src/", "a".repeat(130) + ".py"])
    assert.notEqual(checkPath(bad), null, bad);
});

test("store: projects change on a copy, refused changes leave nothing; deleted files are kept and restorable", () => {
  const s = openPythonStore(memory(), {});
  assert.throws(() => s.startProject("../x", "main.py", { "main.py": "" }));
  s.startProject("demo", "main.py", { "main.py": "print(1)\n", "README.md": "# Demo\n" });
  assert.equal(s.saveProjectFile("demo", "cleaner.py", "def f(): pass\n", "run").ok, true);
  const before = JSON.stringify(s.project("demo"));
  assert.match(s.saveProjectFile("demo", "Cleaner.py", "x").why, /capitals/);
  assert.match(s.saveProjectFile("demo", "../evil.py", "x").why, /“\.” and “\.\.”/);
  assert.match(s.saveProjectFile("demo", "big.py", "x".repeat(PROJECT_LIMITS.fileChars + 1)).why, /too large/);
  assert.equal(JSON.stringify(s.project("demo")), before, "nothing half-done");
  assert.match(s.deleteProjectFile("demo", "main.py").why, /entry point/);
  assert.match(s.setProjectEntry("demo", "README.md").why, /\.py/);
  assert.equal(s.deleteProjectFile("demo", "cleaner.py").ok, true);
  assert.equal(s.project("demo").files["cleaner.py"], undefined);
  assert.equal(s.project("demo").deleted[0].path, "cleaner.py");
  assert.equal(s.restoreProjectFile("demo", 0).ok, true);
  assert.equal(s.project("demo").files["cleaner.py"].revisions.at(-1).content, "def f(): pass\n");
  // Restoring an older version adds a revision: history only grows.
  s.saveProjectFile("demo", "main.py", "print(2)\n", "run");
  const first = s.project("demo").files["main.py"].revisions[0];
  assert.equal(s.restoreProjectRevision("demo", "main.py", first.id).ok, true);
  const f = s.project("demo").files["main.py"];
  assert.deepEqual(f.revisions.map((r) => r.kind), ["start", "run", "restore"]);
  // Backups carry projects; a merge never overwrites.
  const t = openPythonStore(memory(), {});
  t.startProject("demo", "main.py", { "main.py": "mine\n" });
  const r = mergeBackup(t, JSON.stringify(exportBackup(s)));
  assert.equal(t.project("demo").files["main.py"].revisions.length, 4);
  assert.ok(r.revisions > 0);
});

// A small ZIP builder for hostile archives (method 0 or 8, any name/mode).
function rawZip(entries) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let off = 0;
  for (const e of entries) {
    const n = enc.encode(e.name);
    const plain = typeof e.data === "string" ? enc.encode(e.data) : e.data;
    const data = e.method === 8 ? deflateRawSync(plain) : plain;
    const usize = e.claim ?? plain.length;
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(e.flags ?? 0, 6); h.writeUInt16LE(e.method ?? 0, 8);
    h.writeUInt32LE(crc32(plain), 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(usize, 22); h.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(e.mode ? 0x0314 : 20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(e.flags ?? 0, 8); c.writeUInt16LE(e.method ?? 0, 10);
    c.writeUInt32LE(crc32(plain), 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(usize, 24); c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(((e.mode ?? 0) << 16) >>> 0, 38); c.writeUInt32LE(off, 42);
    parts.push(h, n, data);
    central.push(c, n);
    off += 30 + n.length + data.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return new Uint8Array(Buffer.concat([...parts, cd, end]));
}

test("zip import: our own export round-trips; compressed archives from other tools are read", async () => {
  const ours = zip([["campaign_report/main.py", "print(1)\n"], ["campaign_report/data/c.csv", "a,b\n1,2\n"], ["campaign_report/README.md", "# R\n"]]);
  const r = await unzipProject(ours);
  assert.equal(r.root, "campaign_report");
  assert.deepEqual(Object.keys(r.files).sort(), ["README.md", "data/c.csv", "main.py"]);
  const other = rawZip([{ name: "proj/", data: "" }, { name: "proj/main.py", data: "x = 1\n".repeat(500), method: 8 }, { name: "__MACOSX/proj/._main.py", data: "junk" }, { name: "proj/.DS_Store", data: "junk" }]);
  const o = await unzipProject(other);
  assert.equal(o.files["main.py"], "x = 1\n".repeat(500));
  assert.equal(o.skipped.length, 3);
});

test("every project the workspace accepts can be exported and imported again", async () => {
  const at = "2027-01-01T10:00:00.000Z";
  const manifest = (entry) => ["my_report/skilltrail-project.json", JSON.stringify({ format: "skilltrail.python.project", version: 2, project: "my-report", entry })];
  const pack = (p, entry = p.entry) => zip([...runFiles(p).map((f) => ["my_report/" + f.path, f.text]), manifest(entry)]);
  // Names: two dots in a row, and the longest path allowed.
  const long = `${"a".repeat(57)}/${"b".repeat(57)}.md`;
  const named = newProject("my-report", "main.py", { "main.py": "print(1)\n", "data/week..1.csv": "a\n", [long]: "x\n" }, at);
  assert.deepEqual(Object.keys((await unzipProject(pack(named))).files).sort(), Object.keys(named.files).sort());
  // As many files as a project may hold: the description in our export is not one of them.
  const full = newProject("my-report", "main.py", Object.fromEntries([["main.py", "print(1)\n"], ...Array.from({ length: PROJECT_LIMITS.files - 1 }, (_, i) => [`part_${i}.py`, "x = 1\n"])]), at);
  assert.equal(Object.keys((await unzipProject(pack(full))).files).length, PROJECT_LIMITS.files);
  // The file to run is the one that was chosen; a wrong one is ignored.
  const chosen = newProject("my-report", "report.py", { "main.py": "x = 1\n", "report.py": "print(1)\n", "test_a.py": "" }, at);
  const back = await unzipProject(pack(chosen));
  assert.equal(back.entry, "report.py");
  assert.equal(back.files["skilltrail-project.json"], undefined);
  for (const wrong of ["../x.py", "test_a.py", "absent.py", "__proto__", 3]) assert.equal((await unzipProject(pack(chosen, wrong))).entry, null);
});

test("zip import refuses: traversal, absolute paths, links, collisions, bombs, lies about sizes, encryption, non-text", async () => {
  const no = async (entries, re) => assert.rejects(unzipProject(rawZip(entries)), re);
  await no([{ name: "../evil.py", data: "x" }], /outside the project/);
  await no([{ name: "/etc/x.py", data: "x" }], /outside the project/);
  await no([{ name: "a\\..\\x.py", data: "x" }], /outside the project/);
  await no([{ name: "C:/x.py", data: "x" }], /outside the project/);
  await no([{ name: "link.py", data: "/etc/passwd", mode: 0o120777 }], /link or a special file/);
  await no([{ name: "main.py", data: "a" }, { name: "MAIN.py", data: "b" }], /two files/);
  await no([{ name: "run.sh", data: "x" }], /allowed types/);
  await no([{ name: "main.py", data: "x", flags: 1 }], /Encrypted/);
  await no([{ name: "main.py", data: new Uint8Array([0xff, 0xfe, 0x00]) }], /UTF-8/);
  // A bomb: 30 MB of zeros, honestly declared → refused before inflating.
  const zeros = new Uint8Array(30_000_000);
  await no([{ name: "data/big.csv", data: zeros, method: 8 }], /too large/);
  // The same bomb declaring a small size: inflation stops at the cap.
  await no([{ name: "data/big.csv", data: zeros, method: 8, claim: 1000 }], /too large once unpacked/);
  // Too many files.
  await no(Array.from({ length: UNZIP_LIMITS.files + 1 }, (_, i) => ({ name: `f${i}.py`, data: "" })), /At most/);
  await assert.rejects(unzipProject(new Uint8Array(100)), /not a \.zip/);
});

test("CodeMirror bundle: pinned, reproducible, MIT notices kept, no eval", async () => {
  const { readFileSync } = await import("node:fs");
  const { createHash } = await import("node:crypto");
  const dir = new URL("../vendor/codemirror/", import.meta.url);
  const bundle = readFileSync(new URL("codemirror.bundle.mjs", dir));
  assert.equal(createHash("sha256").update(bundle).digest("hex"), "fd51bb3f8a4daa235229b5019035fe4b6d71815e7520098a5d20b1c0f6f2e040", "rebuild with the pinned inputs (README.md), then update this hash");
  const text = bundle.toString("utf8");
  assert.ok(!/\beval\(|new Function\(/.test(text), "no eval: the bundle runs under Academy's CSP");
  const lock = JSON.parse(readFileSync(new URL("package-lock.json", dir), "utf8"));
  const licences = readFileSync(new URL("LICENSES.txt", dir), "utf8");
  for (const name of ["@codemirror/view", "@codemirror/state", "@codemirror/lang-python", "@lezer/python", "style-mod", "w3c-keyname", "crelt"]) {
    assert.equal(lock.packages[`node_modules/${name}`].license, "MIT", name);
    assert.ok(licences.includes(`==== ${name} `), name + " notice kept");
  }
});

test("a project worked on at home comes back: what pytest, Git and the editors leave is set aside", async () => {
  const left = ["proj/.pytest_cache/README.md", "proj/.pytest_cache/v/cache/nodeids", "proj/.pytest_cache/CACHEDIR.TAG", "proj/.vscode/settings.json", "proj/.idea/workspace.xml", "proj/.git/config", "proj/.gitignore", "proj/.venv/pyvenv.cfg"];
  const r = await unzipProject(rawZip([{ name: "proj/main.py", data: "x = 1\n" }, ...left.map((name) => ({ name, data: "x" }))]));
  assert.deepEqual(Object.keys(r.files), ["main.py"]);
  assert.equal(r.skipped.length, left.length);
  // Any other hidden file is still refused, with its name.
  await assert.rejects(unzipProject(rawZip([{ name: "main.py", data: "x = 1\n" }, { name: ".env", data: "KEY=1" }])), /\.env/);
});

test("a table saved by a spreadsheet in the old encoding is refused with what to do", async () => {
  const old = new Uint8Array([0xc9, 0x74, 0xe9, 0x3b, 0x31, 0x0a]); // “Été;1” as Excel's plain “CSV” writes it
  await assert.rejects(unzipProject(rawZip([{ name: "main.py", data: "x = 1\n" }, { name: "sales.csv", data: old }])), /“sales\.csv” is not UTF-8 text.*CSV UTF-8/);
  await assert.rejects(unzipProject(rawZip([{ name: "main.py", data: old }])), /“main\.py” is not UTF-8 text\.$/);
});

test("an archive made heavy by an environment folder says which folder to leave out", async () => {
  await assert.rejects(unzipProject(new ArrayBuffer(UNZIP_LIMITS.archiveBytes + 1)), /6 MB.*\.venv/);
  const many = Array.from({ length: UNZIP_LIMITS.entries }, (_, i) => ({ name: `proj/.venv/a${i}.py`, data: "x" }));
  await assert.rejects(unzipProject(rawZip([{ name: "proj/main.py", data: "x = 1\n" }, ...many])), /Too many entries.*\.venv/);
});
