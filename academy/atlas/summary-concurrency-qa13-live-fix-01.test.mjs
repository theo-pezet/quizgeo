// QA13.1-LIVE-001: confirm by inspection that the ATLAS lightweight summary
// has no equivalent close/reset race during the handover to its full runtime.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const summary = readFileSync(new URL("./summary.mjs", import.meta.url), "utf8");
const academy = readFileSync(new URL("../academy.mjs", import.meta.url), "utf8");

test("QA13.1-LIVE-001: ATLAS summary is never closed or reset while its runtime loads", () => {
  const start = academy.indexOf("function loadAtlasRuntime()");
  const end = academy.indexOf("function ensureGlobalBackup()", start);
  assert.ok(start >= 0 && end > start);
  const loader = academy.slice(start, end);
  assert.doesNotMatch(loader, /atlasSummary\.(close|reset)\s*\(/);
  assert.doesNotMatch(summary, /function\s+close\s*\(/);
  assert.match(summary, /export function createAtlasSummary/);
  // Its document read keeps the resolved promise; there is no teardown that
  // can turn an in-flight read into an empty fallback document.
  assert.match(summary, /async function todaySummary\(\)\s*\{\s*const loaded = await prepare\(\);/);
});
