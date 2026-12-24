// Lists every module academy.mjs needs in index.html, so the browser asks for
// them together instead of discovering them import by import.
// Run `node academy/tools/preload.mjs` after adding or removing a module.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path/posix";
import { fileURLToPath } from "node:url";

const root = new URL("..", import.meta.url);
const START = "    <!-- modules: node academy/tools/preload.mjs -->\n";
const END = "    <!-- /modules -->\n";

export function staticModules(entry = "academy.mjs") {
  const found = new Set([entry]);
  for (const file of found) {
    const source = readFileSync(new URL(file, root), "utf8");
    for (const match of source.matchAll(/^(?:import|export)\b[^;]*?\bfrom\s+"(\.[^"]+)"|^import\s+"(\.[^"]+)"/gm)) found.add(join(dirname(file), match[1] ?? match[2]));
  }
  return [...found];
}
export function withPreloads(html) {
  const from = html.indexOf(START) + START.length;
  const to = html.indexOf(END);
  if (from < START.length || to < from) throw Error("index.html has no module list.");
  return html.slice(0, from) + staticModules().map((file) => `    <link rel="modulepreload" href="${file}" />\n`).join("") + html.slice(to);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const page = new URL("index.html", root);
  writeFileSync(page, withPreloads(readFileSync(page, "utf8")));
}
