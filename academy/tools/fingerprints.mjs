// Records a fingerprint of every generator's output (seeds 1–20). The test
// "published generators never change silently" compares against it.
// Run only to ADD new generators: existing entries must never be edited.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { GENERATORS } from "../content/index.mjs";
import { canonical, hash } from "../ids.mjs";

const file = new URL("../tests/fixtures/generator-fingerprints.json", import.meta.url);
const published = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
let added = 0;
for (const [key, make] of Object.entries(GENERATORS)) {
  if (key in published) continue;
  const out = [];
  for (let seed = 1; seed <= 20; seed++) {
    const { diagnose, ...rest } = make(seed);
    out.push(rest);
  }
  published[key] = hash(canonical(out));
  added++;
}
writeFileSync(file, JSON.stringify(published, null, 1) + "\n");
console.log(`${added} generator(s) added, ${Object.keys(published).length} published`);
