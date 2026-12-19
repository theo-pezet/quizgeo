// ATLAS FOUNDATION REVIEW 01 — regression tests for the defects reproduced
// from candidate 7295d48. The first test block must fail before the fixes.
import test from "node:test";
import assert from "node:assert/strict";
import { atlasWorkItem, ATLAS_WORK_ITEMS } from "./content.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";
import { renderPreviewDocument } from "./render.mjs";
import { createAtlasAttempt, createAtlasHelpEvent, createAtlasState, exportAtlasBackup, mergeAtlasBackup, previewAtlasMerge, validateAtlasState, classifyAttempt } from "./contract.mjs";

const docWithoutBody = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine</title>
  </head>
</html>
`;

test("REVIEW01 P0-1: atlas.html-document must reject a document without a body (was 7/7)", () => {
  const work = atlasWorkItem("atlas.html-document");
  const result = evaluateAtlasWork(work, { html: docWithoutBody, css: "" });
  assert.equal(result.ok, false, "a document without a body must not pass: " + JSON.stringify(result.checks));
  assert.ok(result.checks.some((c) => !c.ok && /body/i.test(c.label + " " + c.message)), JSON.stringify(result.checks));
  const preview = renderPreviewDocument({ html: docWithoutBody, css: "" });
  assert.equal(preview.safeHtml.html.trim(), "");
});

test("REVIEW01 P0-2: invalid CSS colour and font-family values must not pass (was 5/5)", () => {
  const work = atlasWorkItem("atlas.css-selectors");
  const badCss = work.solutionCss
    .replace(/#20282b/g, "not-a-real-colour")
    .replace(/#246b59/g, "not-a-real-colour")
    .replace(/#ffffff/g, "not-a-real-colour")
    .replace("font-family: system-ui, sans-serif;", "font-family: 20px;");
  const result = evaluateAtlasWork(work, { html: work.solutionHtml, css: badCss });
  assert.equal(result.ok, false, "invalid CSS values must not pass: " + JSON.stringify(result.checks));
  assert.ok(result.checks.some((c) => !c.ok), JSON.stringify(result.checks));
  assert.ok(result.diagnostics.length > 0 || result.checks.some((c) => /font-family|color|colour|value|unsafe/i.test(c.message)), JSON.stringify(result));
});

test("REVIEW01 P0-3: a contradictory display:none rule must not pass (was 5/5)", () => {
  const work = atlasWorkItem("atlas.css-box-model");
  const hidingCss = work.solutionCss + "\nbody { display: none; }\n";
  const result = evaluateAtlasWork(work, { html: work.solutionHtml, css: hidingCss });
  assert.equal(result.ok, false, "a contradictory display:none rule must not pass: " + JSON.stringify(result.checks));
  assert.ok(result.checks.some((c) => !c.ok), JSON.stringify(result.checks));
});

test("REVIEW01 P0-4: a script in head must be reported, not silently ignored (was 7/7)", () => {
  const work = atlasWorkItem("atlas.html-document");
  const htmlWithHeadScript = work.solutionHtml.replace("</head>", "    <script>window.__atlasHeadScript = 1;</script>\n  </head>");
  const result = evaluateAtlasWork(work, { html: htmlWithHeadScript, css: "" });
  assert.equal(result.ok, false, "a script in head must make the work fail: " + JSON.stringify(result.checks));
  assert.ok(result.diagnostics.some((d) => /script/i.test(d.message)), JSON.stringify(result.diagnostics));
  const security = result.checks.find((c) => c.id === "safe-content");
  assert.ok(security && security.ok === false, JSON.stringify(result.checks));
  assert.ok(!renderPreviewDocument({ html: htmlWithHeadScript, css: "" }).srcdoc.includes("__atlasHeadScript"));
});

test("REVIEW01 P1-B: evidence contract rejects unknown activity, invalid date, empty checks and incoherent facts", () => {
  assert.throws(
    () =>
      createAtlasAttempt({
        id: "fake",
        activityId: "unknown",
        version: 999,
        passed: true,
        checks: [],
        at: "2026-99-99Tnonsense",
      }),
    /unknown|invalid|date|version|check/i,
  );
  const state = createAtlasState();
  state.attempts.push({
    id: "forged",
    activityId: "atlas.html-document",
    version: 1,
    evaluationRef: "atlas:atlas.html-document@1",
    at: "2026-12-18T12:00:00.000Z",
    passed: true,
    checks: [],
    helpEventIds: [],
    outcome: "independent",
  });
  assert.throws(() => validateAtlasState(state), /check/i);
});
