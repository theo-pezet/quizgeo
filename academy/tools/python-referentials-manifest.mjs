// Checks or appends the append-only manifest of frozen Python referentials.
//
//   node academy/tools/python-referentials-manifest.mjs           # verify
//   node academy/tools/python-referentials-manifest.mjs --write   # add new keys only
//
// Existing hashes are never rewritten. A changed or missing existing entry is
// an error; `--write` only registers new keys (for a new exercise or version).
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { canonical } from "../ids.mjs";
import { REFERENTIALS } from "../python/referentials.mjs";

const FILE = new URL("../python/referentials.manifest.json", import.meta.url);
const digest = (tests) => createHash("sha256").update(canonical(tests)).digest("hex");

export function manifestFrom(refs) {
  return {
    format: "skilltrail.python.referentials-manifest",
    version: 1,
    entries: Object.fromEntries(Object.keys(refs).sort().map((key) => [key, digest(refs[key])])),
  };
}

export function checkManifest(refs, manifest) {
  const errors = [];
  if (!manifest || manifest.format !== "skilltrail.python.referentials-manifest" || manifest.version !== 1 || !manifest.entries || typeof manifest.entries !== "object" || Array.isArray(manifest.entries)) return ["invalid referentials manifest format"];
  for (const [key, expected] of Object.entries(manifest.entries)) {
    if (!Object.hasOwn(refs, key)) errors.push(`missing historical referential: ${key}`);
    else if (digest(refs[key]) !== expected) errors.push(`changed historical referential: ${key}`);
  }
  for (const key of Object.keys(refs)) {
    if (!Object.hasOwn(manifest.entries, key)) errors.push(`unregistered referential: ${key}`);
  }
  return errors;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  let manifest = null;
  try {
    manifest = JSON.parse(readFileSync(FILE, "utf8"));
  } catch {}
  if (!manifest) {
    if (!process.argv.includes("--write")) {
      console.error("referentials manifest missing; run with --write to create it");
      process.exit(1);
    }
    manifest = manifestFrom(REFERENTIALS);
    writeFileSync(FILE, JSON.stringify(manifest, null, 2) + "\n");
    console.log(`referentials manifest created: ${Object.keys(manifest.entries).length} entries`);
  } else {
    if (!manifest || manifest.format !== "skilltrail.python.referentials-manifest" || manifest.version !== 1 || !manifest.entries || typeof manifest.entries !== "object" || Array.isArray(manifest.entries)) {
      console.error("invalid referentials manifest format");
      process.exit(1);
    }
    const errors = [];
    for (const [key, expected] of Object.entries(manifest.entries)) {
      if (!Object.hasOwn(REFERENTIALS, key)) errors.push(`missing historical referential: ${key}`);
      else if (digest(REFERENTIALS[key]) !== expected) errors.push(`changed historical referential: ${key}`);
    }
    if (errors.length) {
      console.error(errors.join("\n"));
      process.exit(1);
    }
    const added = [];
    const entries = { ...manifest.entries };
    for (const key of Object.keys(REFERENTIALS)) {
      if (Object.hasOwn(entries, key)) continue;
      if (!process.argv.includes("--write")) errors.push(`unregistered referential: ${key}`);
      else {
        entries[key] = digest(REFERENTIALS[key]);
        added.push(key);
      }
    }
    if (errors.length) {
      console.error(errors.join("\n"));
      process.exit(1);
    }
    if (added.length) {
      manifest = { ...manifest, entries: Object.fromEntries(Object.keys(entries).sort().map((key) => [key, entries[key]])) };
      writeFileSync(FILE, JSON.stringify(manifest, null, 2) + "\n");
      console.log(`referentials manifest updated (+${added.length}): ${added.join(", ")}`);
    } else console.log(`referentials manifest OK (${Object.keys(manifest.entries).length} entries)`);
  }
}
