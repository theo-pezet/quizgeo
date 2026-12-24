// ATLAS JS ISOLATION POC 01 — dependency/vendor provenance and static safety checks.
// Run from the repository root: node --test prototypes/atlas-js-isolation-poc/tests/vendor.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const POC = path.resolve(HERE, "..");
const VENDOR = path.join(POC, "runner", "vendor", "quickjs");
const manifest = JSON.parse(readFileSync(path.join(VENDOR, "manifest.json"), "utf8"));

function sha256(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

test("POC vendor: pinned quickjs-emscripten 0.32.0 release-sync packages, integrity and licenses", () => {
  assert.equal(manifest.schema, "atlas.js-isolation.poc.vendor-manifest@1");
  assert.match(manifest.variant, /@jitl\/quickjs-wasmfile-release-sync@0\.32\.0/);
  const pkgs = new Map(manifest.packages.map((pkg) => [pkg.name, pkg]));
  for (const name of ["quickjs-emscripten-core", "@jitl/quickjs-wasmfile-release-sync", "@jitl/quickjs-ffi-types"]) {
    const pkg = pkgs.get(name);
    assert.ok(pkg, "missing package " + name);
    assert.equal(pkg.version, "0.32.0", name);
    assert.equal(pkg.license, "MIT", name);
    assert.match(pkg.integrity, /^sha512-[A-Za-z0-9+/]+=*$/, name + " integrity");
    assert.match(pkg.resolved, /^https:\/\/registry\.npmjs\.org\//, name + " registry");
  }
  const licenses = manifest.files.filter((file) => file.kind === "license");
  assert.equal(licenses.length, 3);
  for (const file of licenses) {
    const full = path.join(VENDOR, file.name);
    assert.ok(existsSync(full), file.name);
    const text = readFileSync(full, "utf8");
    assert.match(text, /MIT License/, file.name);
    assert.match(text, /(Jake Teton-Landis|Fabrice Bellard|Charlie Gordon)/, file.name);
  }
  assert.equal(manifest.files.length, 13);
});

test("POC vendor: byte sizes, SHA-256 hashes and test-only import rewrite are exact", () => {
  let total = 0;
  const actualNames = new Set(readdirSync(VENDOR).filter((name) => name !== "manifest.json"));
  assert.equal(actualNames.size, manifest.files.length);
  for (const file of manifest.files) {
    const full = path.join(VENDOR, file.name);
    assert.ok(existsSync(full), file.name);
    assert.ok(actualNames.has(file.name), file.name);
    assert.equal(statSync(full).size, file.sizeBytes, file.name + " size");
    assert.equal(sha256(full), file.vendoredSha256, file.name + " sha256");
    total += file.sizeBytes;
    if (file.patched) {
      const text = readFileSync(full, "utf8");
      for (const transformation of file.transformations) {
        assert.ok(text.includes(transformation.to), `${file.name} should contain rewritten import ${transformation.to}`);
        assert.ok(!text.includes(transformation.from), `${file.name} should not keep bare import ${transformation.from}`);
      }
    }
  }
  assert.equal(total, manifest.totalVendoredBytes);
  assert.equal(total, 581152);
  const wasm = manifest.files.find((file) => file.name === "emscripten-module.wasm");
  assert.ok(wasm);
  assert.equal(wasm.kind, "wasm");
  assert.equal(wasm.sizeBytes, 503134);
  const core = readFileSync(path.join(VENDOR, "quickjs-core.mjs"), "utf8");
  assert.ok(!/from\s*["']@jitl\//.test(core));
  const variant = readFileSync(path.join(VENDOR, "quickjs-release-sync.mjs"), "utf8");
  assert.ok(variant.includes('./emscripten-module.browser.mjs'));
  assert.ok(!variant.includes('import("@jitl/'));
  assert.ok(!manifest.omitted.some((item) => item.includes("LICENSE")));
});

const RUNTIME_FILES = [
  "host/host.css",
  "host/host.js",
  "host/index.html",
  "runner/csp-probe-worker.js",
  "runner/forms-dom.mjs",
  "runner/forms-guest.mjs",
  "runner/forms-runtime.mjs",
  "runner/guest-bootstrap.mjs",
  "runner/index.html",
  "runner/runner.js",
  "runner/virtual-dom.mjs",
  "runner/worker.js",
  "shared/forms-protocol.mjs",
  "shared/js-subset.mjs",
  "shared/protocol.mjs",
];

test("POC runtime code uses no host eval()/new Function() or external CDN URLs", () => {
  const runtimeFiles = [
    ...walk(path.join(POC, "host")),
    ...walk(path.join(POC, "runner")).filter((file) => !file.includes(`${path.sep}vendor${path.sep}`)),
    ...walk(path.join(POC, "shared")),
  ].filter((file) => /\.(?:m?js|html|css)$/.test(file));
  // 10 original runtime files + shared/js-subset.mjs (trusted synchronous
  // subset lexer/parser/scope validator, ATLAS JS EVALUATION 01).
  // + 4 files of atlas-js-forms@1 (ATLAS Module 4). The inventory is nominative:
  // an added, removed or renamed runtime file must be declared here to be scanned.
  assert.deepEqual(runtimeFiles.map((file) => path.relative(POC, file).split(path.sep).join("/")).sort(), RUNTIME_FILES);
  for (const file of runtimeFiles) {
    const rel = path.relative(POC, file).split(path.sep).join("/");
    const text = readFileSync(file, "utf8");
    assert.ok(!/\beval\s*\(/.test(text), `${rel} must not call eval()`);
    assert.ok(!/new\s+Function\s*\(/.test(text), `${rel} must not call new Function()`);
    assert.ok(!/https?:\/\//.test(text), `${rel} must not reference an external URL or CDN`);
  }
  const worker = readFileSync(path.join(POC, "runner", "worker.js"), "utf8");
  assert.ok(worker.includes("context.evalCode("), "QuickJS C API evalCode is the isolated interpreter entry point");
  assert.ok(worker.includes("newQuickJSWASMModuleFromVariant(RELEASE_SYNC)"));
  assert.ok(worker.includes("setInterruptHandler"));
  assert.ok(worker.includes("setMemoryLimit"));
  assert.ok(worker.includes("setMaxStackSize"));
  const host = readFileSync(path.join(POC, "host", "host.js"), "utf8");
  assert.ok(!/innerHTML\s*=/.test(host), "host must render via textContent/safe srcdoc, not innerHTML assignment");
});

test("POC server CSP strings never allow general unsafe-eval or external frames/connections", () => {
  const serve = readFileSync(path.join(POC, "serve.py"), "utf8");
  assert.ok(serve.includes("'wasm-unsafe-eval'"));
  assert.ok(!serve.includes("'unsafe-eval'"));
  assert.ok(serve.includes("frame-ancestors {host_origin}"));
  assert.ok(serve.includes("frame-ancestors 'none'"));
  assert.ok(serve.includes('"127.0.0.1"'));
  assert.ok(serve.includes("http://127.0.0.1:"));
  assert.ok(serve.includes("http://localhost:"));
  assert.ok(!serve.includes("0.0.0.0"));
  assert.ok(!serve.includes("'unsafe-eval'"));
});
