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
  "skilltrail-python-runner-314.0.8-v4": "85bf6c34b3ff1447648fe310b1f09d76", // QA12 candidate before the QA12 INDEPENDENT FINAL FIX 01 lifecycle fix; never hosted
  "skilltrail-python-runner-314.0.8-v5": "3529bdf1bd7a1a2dbe26c58c9ca40b10", // QA12 INDEPENDENT FINAL FIX 01: runner lifecycle recovery
  "skilltrail-python-runner-314.0.8-v6": "c04a63133b04ccc3d369de184c5f4895", // starting Python or pandas is not the learner's time
  "skilltrail-python-runner-314.0.8-v7": "02f7fb61eea9f80dac8266e5cc77b1ba", // the main file of Python lost on the way is said at once
};

test("a cached runner file that changes takes a new cache name", () => {
  const sw = read("sw.js"), name = sw.match(/^const CACHE = "([^"]+)";$/m)[1];
  const files = JSON.parse(sw.match(/^const CORE = (\[.*\]);$/m)[1]).filter((p) => p !== "./" && !p.startsWith("pyodide/"));
  assert.deepEqual(files, ["runner.mjs", "worker.mjs", "harness.py"]);
  for (const p of ["index.html", ...files]) assert.match(read(p), /end of file( -->)?\n$/, `${p}: sw.js does not store a file without this last line`);
  const now = createHash("sha256").update(["index.html", ...files].map(read).join("\0")).digest("hex").slice(0, 32);
  assert.equal(now, KNOWN[name], `The runner changed. If ${name} is already online, give a new name in sw.js and add a line here.`);
});
