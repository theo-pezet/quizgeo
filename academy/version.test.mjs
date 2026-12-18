// UX-003 version identification: valid metadata is parsed and displayed with
// full SHAs in the title; local/invalid/missing states never invent a SHA;
// no field outside the public build metadata reaches the DOM.
import test from "node:test";
import assert from "node:assert/strict";
import {
  VERSION_SCHEMA,
  VERSION_FORMAT,
  LOCAL_VERSION_LABEL,
  INVALID_VERSION_LABEL,
  parseVersion,
  formatVersion,
  loadVersion,
  showVersion,
} from "./version.mjs";

const SOURCE = "8c3be697dfac7302d194e922322eafa7b5129949";
const PRODUCT = "011d770ee7ea62d0e789ff08e8c7466b6960a7c4";
const VALID = {
  schema: VERSION_SCHEMA,
  version: VERSION_FORMAT,
  release: "qa5",
  source: SOURCE,
  product: PRODUCT,
  pyodide: "314.0.8",
  packages: ["numpy", "pandas", "matplotlib", "scipy", "tzdata"],
};

test("parseVersion accepts only complete public build metadata", () => {
  const parsed = parseVersion(VALID);
  assert.deepEqual(parsed, VALID);
  assert.equal(Object.isFrozen(parsed), true);
  assert.equal(Object.isFrozen(parsed.packages), true);
  for (const bad of [
    null,
    [],
    {},
    { ...VALID, schema: "other" },
    { ...VALID, version: 2 },
    { ...VALID, release: "local" },
    { ...VALID, release: "QA5!" },
    { ...VALID, source: "abc" },
    { ...VALID, source: "g".repeat(40) },
    { ...VALID, product: "abc" },
    { ...VALID, pyodide: "" },
    { ...VALID, packages: "numpy" },
    { ...VALID, packages: ["name with space"] },
    { ...VALID, packages: new Array(21).fill("a") },
  ]) {
    assert.equal(parseVersion(bad), null, JSON.stringify(bad));
  }
});

test("formatVersion shows short SHAs in the text and the full SHAs in the title", () => {
  const info = formatVersion(VALID);
  assert.equal(info.state, "packaged");
  assert.equal(info.text, "QA5 · source 8c3be697 · produit 011d770e");
  assert.match(info.title, new RegExp("Version QA5 — source " + SOURCE + " — produit " + PRODUCT));
  assert.match(info.title, /Pyodide 314\.0\.8/);
  assert.match(info.title, /packages: numpy, pandas, matplotlib, scipy, tzdata/);
  assert.equal(formatVersion(null).text, LOCAL_VERSION_LABEL);
  assert.equal(formatVersion(VALID, "invalid").text, "QA5 · source 8c3be697 · produit 011d770e");
  assert.equal(formatVersion({ ...VALID, source: "short" }).text, LOCAL_VERSION_LABEL);
  assert.equal(formatVersion(null, "invalid").text, INVALID_VERSION_LABEL);
  // Extra fields (even if a future file contained something private) are never displayed.
  const infoExtra = formatVersion({ ...VALID, secret: "do-not-display", token: "nope" });
  assert.ok(!infoExtra.text.includes("do-not-display") && !infoExtra.title.includes("nope"));
});

test("loadVersion distinguishes packaged, local, missing and invalid metadata without throwing", async () => {
  const fetchMap = (responses) => async (url) => {
    assert.ok(String(url).endsWith("/version.json"), String(url));
    const r = responses.shift();
    if (r instanceof Error) throw r;
    return r;
  };
  const jsonResponse = (data) => ({ ok: true, json: async () => data });
  let loaded = await loadVersion({ fetchImpl: fetchMap([jsonResponse(VALID)]), base: "https://example.test/academy.mjs" });
  assert.equal(loaded.state, "packaged");
  assert.equal(loaded.meta.product, PRODUCT);
  loaded = await loadVersion({ fetchImpl: fetchMap([{ ok: false, status: 404 }]), base: "https://example.test/academy.mjs" });
  assert.deepEqual(loaded, { state: "local", meta: null });
  loaded = await loadVersion({ fetchImpl: fetchMap([jsonResponse({ schema: VERSION_SCHEMA, version: 1, release: "local" })]), base: "https://example.test/academy.mjs" });
  assert.deepEqual(loaded, { state: "local", meta: null });
  loaded = await loadVersion({ fetchImpl: fetchMap([new TypeError("network blocked")]), base: "https://example.test/academy.mjs" });
  assert.deepEqual(loaded, { state: "local", meta: null });
  loaded = await loadVersion({ fetchImpl: fetchMap([jsonResponse({ ...VALID, source: "forged" })]), base: "https://example.test/academy.mjs" });
  assert.deepEqual(loaded, { state: "invalid", meta: null });
  loaded = await loadVersion({ fetchImpl: fetchMap([{ ok: true, json: async () => { throw new SyntaxError("bad json"); } }]), base: "https://example.test/academy.mjs" });
  assert.deepEqual(loaded, { state: "invalid", meta: null });
  // A base URL that cannot resolve version.json (standalone blob/file) falls back locally.
  loaded = await loadVersion({ fetchImpl: fetchMap([]), base: "blob:not-a-base" });
  assert.deepEqual(loaded, { state: "local", meta: null });
});

test("showVersion writes only text, title and state to the footer element", () => {
  const el = { textContent: "", title: "", dataset: {} };
  showVersion(el, { state: "packaged", meta: VALID });
  assert.equal(el.textContent, "QA5 · source 8c3be697 · produit 011d770e");
  assert.match(el.title, new RegExp(PRODUCT));
  assert.equal(el.dataset.versionState, "packaged");
  showVersion(el, { state: "local", meta: null });
  assert.equal(el.textContent, LOCAL_VERSION_LABEL);
  assert.equal(el.dataset.versionState, "local");
  assert.doesNotMatch(el.title, /8c3be697|011d770e/);
  showVersion(el, { state: "invalid", meta: null });
  assert.equal(el.textContent, INVALID_VERSION_LABEL);
  assert.equal(el.dataset.versionState, "invalid");
  assert.doesNotThrow(() => showVersion(null, { state: "local", meta: null }));
});
