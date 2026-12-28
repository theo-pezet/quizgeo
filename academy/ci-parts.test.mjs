// The browser tests are cut into parts that run side by side. A file left out of
// every part would look green without ever running.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const workflow = readFileSync(new URL("../.github/workflows/academy-tests.yml", import.meta.url), "utf8");
const files = readdirSync(new URL("./tests/browser/", import.meta.url)).filter((f) => /^test_.*\.py$/.test(f));
const parts = [...workflow.matchAll(/- part: (.+)\n\s+browsers: (.+)\n\s+tests: (.+)\n/g)].map(([, name, browsers, tests]) => ({ name, browsers: browsers.split(","), tests: tests.split(" ") }));
// The shell's patterns: * is any text, [a-z] one letter among these, [!t] any but t.
const pattern = (glob) => new RegExp("^" + glob.replace(/\./g, "\\.").replace(/\*/g, ".*").replaceAll("[!", "[^") + "$");
const FOLDER = "academy/tests/browser";
function filesOf({ tests }) {
  const without = tests.filter((x) => x.startsWith("--ignore-glob=")).map((x) => pattern(x.slice(14)));
  const wanted = tests.filter((x) => !x.startsWith("--"));
  return files.filter((f) => wanted.some((x) => x === FOLDER || pattern(x).test(`${FOLDER}/${f}`)) && !without.some((x) => x.test(`${FOLDER}/${f}`)));
}

test("every browser test file runs in exactly one part, for each browser", () => {
  assert.ok(files.length > 100 && parts.length > 10);
  const runs = (browser, f) => parts.filter((p) => p.browsers.includes(browser) && filesOf(p).includes(f)).map((p) => p.name);
  for (const f of files) assert.equal(runs("chromium", f).length, 1, `${f}: ${runs("chromium", f)}`);
  for (const f of files) assert.equal(runs("webkit", f).length, 1, `${f}, webkit: ${runs("webkit", f)}`);
  // What keeps the learner's code away from the application: every engine.
  for (const browser of ["chromium", "firefox", "webkit"]) assert.equal(parts.filter((p) => p.browsers.includes(browser) && p.tests.includes("prototypes/atlas-js-isolation-poc/tests")).length, 1, browser);
  for (const f of files.filter((x) => x.startsWith("test_atlas") || x === "test_python.py")) assert.equal(runs("firefox", f).length, 1, `${f}, firefox: ${runs("firefox", f)}`);
});

test("no browser test is deselected from a CI part", () => {
  // QA12 INDEPENDENT FINAL FIX 01: the WebKit part used to deselect the lot 4
  // slow-store / read-only / storage-error test and only run test_loading_state.py.
  // Every test of every file now runs in each engine it is assigned to.
  assert.equal(workflow.includes("--deselect"), false, "a browser test is deselected in the CI workflow");
});

// These tests skip in the parts above for want of pandas, NumPy or matplotlib.
// Two of them named the scientific workflow, which did not run them.
test("a test that leaves the work to the scientific workflow is run there, in each engine", () => {
  const scientific = readFileSync(new URL("../.github/workflows/python-scientific-stack.yml", import.meta.url), "utf8");
  const commands = [...scientific.matchAll(/run: python3 -m pytest (.+)/g)].map((m) => m[1]);
  assert.equal(commands.length, 2);
  assert.match(scientific, /browser: \[firefox, webkit\]/);
  let seen = 0;
  for (const f of files) {
    const text = readFileSync(new URL(`./tests/browser/${f}`, import.meta.url), "utf8");
    for (const part of text.split(/^(?=def test_|@pytest\.mark|\w+ = )/m)) {
      if (!part.includes("the scientific workflow runs")) continue;
      seen++;
      const name = part.match(/^def (test_\w+)/)?.[1];
      for (const run of commands) assert.ok(run.split(" ").some((x) => x.endsWith(f) || (name && x.endsWith(`${f}::${name}`))), `${f} ${name}`);
    }
  }
  assert.equal(seen, 4);
});
