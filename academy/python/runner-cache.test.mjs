// The runner's service worker answers from its cache, under a versioned name.
// A cached file that changes without a new name never reaches the browsers that
// already have the old copy: harness.py changed on 25 December under the name of QA9.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (p) => readFileSync(new URL(`../python-runner/${p}`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
// One line for each name. A published line never changes: take a new name.
const KNOWN = {
  "skilltrail-python-runner-314.0.8-v4": "876157c313b243362e26289ca4e86514", // not published yet: this line may still change
};

test("a cached runner file that changes takes a new cache name", () => {
  const sw = read("sw.js"), name = sw.match(/^const CACHE = "([^"]+)";$/m)[1];
  const files = JSON.parse(sw.match(/^const CORE = (\[.*\]);$/m)[1]).filter((p) => p !== "./" && !p.startsWith("pyodide/"));
  assert.deepEqual(files, ["runner.mjs", "worker.mjs", "harness.py"]);
  const now = createHash("sha256").update(["index.html", ...files].map(read).join("\0")).digest("hex").slice(0, 32);
  assert.equal(now, KNOWN[name], `The runner changed. If ${name} is already online, give a new name in sw.js and add a line here.`);
});
