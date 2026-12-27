import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { staticModules, withPreloads } from "./preload.mjs";

test("index.html preloads exactly the modules the page needs", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.equal(html, withPreloads(html), "run node academy/tools/preload.mjs");
  const files = staticModules();
  assert.ok(files.includes("atlas/js-lessons.mjs") && files.includes("python/content/module7.mjs"));
  // Loaded only when a Python exercise opens.
  assert.ok(!files.some((file) => file.includes("codemirror")));
});

// Every lesson arrives with the first page (D-069, D-322). A new lab must not make
// the first visit much longer without anybody noticing: raise this number on purpose.
test("the first page stays under 2.4 MB once compressed", () => {
  const bytes = staticModules().reduce((sum, file) => sum + gzipSync(readFileSync(new URL("../" + file, import.meta.url))).length, 0);
  assert.ok(bytes < 2_400_000, `${bytes} bytes`);
});
