// One word that a browser does not know, in one module, and nothing opens. The
// Academy stays readable by Safari 15.4 (March 2022): iPhones that cannot go
// past iOS 15 are still in use.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const folder = new URL("./", import.meta.url);
const NOT_SHIPPED = /^(node_modules|pyodide|tests|tools|deploy|dist)$/;
const files = (dir = "") =>
  readdirSync(new URL(dir || ".", folder), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (NOT_SHIPPED.test(e.name) ? [] : files(`${dir}${e.name}/`)) : /\.m?js$/.test(e.name) && !/\.test\.mjs$/.test(e.name) ? [dir + e.name] : []);
// name -> [how it is written, the first Safari that reads it]
const TOO_NEW = {
  "a look behind in a pattern, (?<!…) or (?<=…)": [/\(\?<[=!](?!…)/, "16.4"],
  "toSorted, toReversed, toSpliced, with(index)": [/\.(?:toSorted|toReversed|toSpliced)\(|\.with\([\w-]+, /, "16"],
  "groupBy, withResolvers, fromAsync, canParse": [/\b(?:Object|Map)\.groupBy\(|\bPromise\.(?:withResolvers|try)\(|\bArray\.fromAsync\(|\bURL\.canParse\(/, "17"],
  "a pattern with the v flag": [/\/[a-z]*v[a-z]*\.(?:test|exec)\(/, "17"],
  "a static block in a class": [/\bstatic \{/, "16.4"],
  "import … with { type }": [/\bimport\b[^;\n]*\bwith \{/, "17.2"],
};

test("every shipped module can be read by Safari 15.4", () => {
  const all = files();
  assert.ok(all.length > 250, `${all.length} files`);
  const found = [];
  for (const file of all) {
    // What learners read and write in an exercise is data, not our code.
    if (/(?:^|\/)(?:python\/content|content\/(?!mission-|.*-lessons))/.test(file) && !/index\.mjs$/.test(file)) continue;
    readFileSync(new URL(file, folder), "utf8").split("\n").forEach((line, i) => {
      if (/^\s*(?:\/\/|\*)/.test(line)) return;
      for (const [name, [how, safari]] of Object.entries(TOO_NEW)) if (how.test(line)) found.push(`${file}:${i + 1} ${name} (Safari ${safari})`);
    });
  }
  assert.deepEqual(found, []);
});
