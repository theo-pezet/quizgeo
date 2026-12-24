import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { staticModules, withPreloads } from "./preload.mjs";

test("index.html preloads exactly the modules the page needs", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.equal(html, withPreloads(html), "run node academy/tools/preload.mjs");
  const files = staticModules();
  assert.ok(files.includes("atlas/js-lessons.mjs") && files.includes("python/content/module7.mjs"));
  // Loaded only when a Python exercise opens.
  assert.ok(!files.some((file) => file.includes("codemirror")));
});
