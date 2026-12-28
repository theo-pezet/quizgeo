import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { staticModules, withPreloads } from "./preload.mjs";

test("index.html preloads exactly the modules the page needs", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.equal(html, withPreloads(html), "run node academy/tools/preload.mjs");
  const files = staticModules();
  // The compact catalogs and the shell are enough for the first page; the
  // laboratory UI/content and global backup are loaded with import() on demand.
  for (const file of ["academy.mjs", "python/content/catalog.mjs", "atlas/catalog.mjs", "atlas/web-note-titles.mjs", "atlas/summary.mjs", "python/summary.mjs"]) {
    assert.ok(files.includes(file), file);
  }
  for (const file of ["python/ui.mjs", "python/content/index.mjs", "python/content/module7.mjs", "python/reference-catalog.mjs", "atlas/ui.mjs", "atlas/js-lessons.mjs", "atlas/forms-curriculum.mjs", "atlas/reference.mjs", "atlas/web-notes-catalog.mjs", "atlas/contract.mjs", "global-backup.mjs"]) {
    assert.ok(!files.includes(file), `${file} must be loaded only when needed`);
  }
  // Loaded only when a Python exercise opens.
  assert.ok(!files.some((file) => file.includes("codemirror")));
});

// QA13 LOAD ON DEMAND: the first page used to ask for every lab and lesson
// (~2.2 MB gzip, 303 files). Keeping the budget below half of that is deliberate:
// raise this number on purpose if a new shell dependency is really needed.
test("the first page stays under half of the previous compressed bytes", () => {
  const bytes = staticModules().reduce((sum, file) => sum + gzipSync(readFileSync(new URL("../" + file, import.meta.url))).length, 0);
  assert.ok(bytes < 1_100_000, `${bytes} bytes`);
});
