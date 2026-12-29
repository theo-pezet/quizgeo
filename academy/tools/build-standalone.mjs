// Builds one self-contained HTML file of the Academy, to open by double
// click (file://) or to send by email. No dependency, no network.
//
//   node academy/tools/build-standalone.mjs [output.html]
//
// How: every ES module is embedded as text. At start-up a small loader turns
// each module into a Blob URL, leaves first, rewriting relative imports to
// the Blob URLs of their dependencies, then imports academy.mjs. Modules keep
// their exact code and scope (unlike concatenation, which broke on aliased
// imports in Codex's offline.mjs).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = process.argv[2] ?? join(root, "dist", "skilltrail-academy.html");
const IMPORT = /(\bfrom\s*|\bimport\s*|\bimportLazy\(\s*)"(\.{1,2}\/[^"]+\.mjs)"/g;

const sources = {},
  deps = {};
(function visit(key) {
  if (key in sources) return;
  const code = readFileSync(join(root, key), "utf8");
  deps[key] = [];
  sources[key] = code.replace(IMPORT, (_, kw, spec) => {
    const dep = normalize(join(dirname(key), spec)).replaceAll("\\", "/");
    if (relative(root, join(root, dep)).startsWith("..")) throw Error("Import outside academy/: " + dep);
    deps[key].push(dep);
    return `${kw}"@@${dep}@@"`;
  });
  deps[key].forEach(visit);
})("academy.mjs");

const order = [],
  seen = new Set();
(function topo(k) {
  if (seen.has(k)) return;
  seen.add(k);
  deps[k].forEach(topo);
  order.push(k);
})("academy.mjs");

const json = (v) => JSON.stringify(v).replace(/<\//g, "<\\/").replace(/<!--/g, "<\\!--");
const loader = `<script>
(() => {
  const SOURCES = ${json(sources)};
  const ORDER = ${json(order)};
  const urls = {};
  for (const key of ORDER) {
    const code = SOURCES[key].replace(/@@([^@]+)@@/g, (_, dep) => urls[dep]);
    urls[key] = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
  }
  import(urls["academy.mjs"]).catch((e) => {
    document.getElementById("warning").textContent = "This browser could not start the Academy from a single file: " + e.message;
  });
})();
</script>`;

const html = readFileSync(join(root, "index.html"), "utf8")
  .replace('<link rel="stylesheet" href="academy.css" />', () => "<style>" + readFileSync(join(root, "academy.css"), "utf8") + "</style>")
  .replace('<script type="module" src="academy.mjs"></script>', () => loader);
if (!html.includes("SOURCES") || html.includes('href="academy.css"')) throw Error("index.html changed: update the build");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`${out}: ${order.length} modules, ${(html.length / 1024).toFixed(0)} KB`);
