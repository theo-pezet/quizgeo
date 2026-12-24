// ATLAS MODULE 01 — CSS layout & responsive design. Synthetic deterministic
// checks plus real preview-document guarantees; no learner data, no browser
// storage. Browser tests separately verify actual computed layout at viewports.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ATLAS_CONTENT_VERSION,
  ATLAS_MODULE_1,
  ATLAS_MODULES,
  ATLAS_PROJECTS,
  ATLAS_SKILLS,
  ATLAS_WORK_ITEMS,
  atlasWorkItem,
} from "./content.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";
import {
  cssRemovedTotal,
  isAllowedProperty,
  parseCss,
  sanitizeCss,
  validateCssValue,
} from "./css.mjs";
import { ATLAS_STATIC_VIEWPORTS, checksForWork, createStyleEngine } from "./checks.mjs";
import { elements, sanitizeHtml } from "./html.mjs";
import { renderPreviewDocument, PREVIEW_CSP } from "./render.mjs";
import {
  ATLAS_EVALUATION_REFERENTIALS,
  atlasEvidence,
  createAtlasAttempt,
  createAtlasState,
  creditedSkills,
  getReferential,
} from "./contract.mjs";

const T0 = "2026-12-19T10:00:00.000Z";
const MODULE1_IDS = [
  "atlas.layout-flex-row",
  "atlas.layout-align-distribute",
  "atlas.layout-grid-cards",
  "atlas.layout-fluid-panel",
  "atlas.layout-media-query",
  "atlas.layout-mobile-first",
];
const MODULE1_SKILLS = [
  "web.flexbox-layout.apply",
  "web.flex-alignment.apply",
  "web.grid-layout.apply",
  "web.relative-sizing.apply",
  "web.media-queries.apply",
  "web.mobile-first-layout.apply",
];

function expectPass(id, { html, css }, label) {
  const result = evaluateAtlasWork(id, { html, css });
  assert.equal(result.ok, true, `${label} should pass: ${JSON.stringify(result.checks.filter((c) => !c.ok), null, 2)} ${JSON.stringify(result.diagnostics)}`);
  assert.equal(result.passed, result.total);
  assert.equal(result.checks.find((c) => c.id === "safe-content")?.ok, true, label);
  return result;
}

function expectFail(id, { html, css }, label, checkId = null) {
  const result = evaluateAtlasWork(id, { html, css });
  assert.equal(result.ok, false, label + " should fail");
  if (checkId) {
    const check = result.checks.find((c) => c.id === checkId);
    assert.ok(check, `${label}: missing check ${checkId}`);
    assert.equal(check.ok, false, `${label}: expected ${checkId} to fail`);
  }
  return result;
}

function official(id) {
  const work = atlasWorkItem(id);
  return { html: work.solutionHtml, css: work.solutionCss };
}

test("MODULE01 curriculum: six new activities + responsive project, explanations, guided examples, append-only referentials and skills", () => {
  assert.equal(ATLAS_CONTENT_VERSION, 2);
  assert.deepEqual(ATLAS_MODULES.map((m) => m.id), ["module0-foundations", "module1-layout-responsive"]);
  assert.deepEqual([...ATLAS_MODULE_1.activityIds], MODULE1_IDS);
  assert.equal(ATLAS_MODULE_1.projectId, "atlas.storefront-collection");
  const module1Items = ATLAS_WORK_ITEMS.filter((item) => item.moduleId === ATLAS_MODULE_1.id);
  assert.equal(module1Items.length, 7);
  assert.equal(module1Items.filter((item) => item.kind === "activity").length, 6);
  assert.equal(module1Items.filter((item) => item.kind === "project").length, 1);
  for (const item of module1Items) {
    assert.equal(item.version, 1, item.id);
    assert.ok(item.explanation && item.explanation.length >= 40, item.id + " explanation");
    assert.ok(item.guidedExample?.title && item.guidedExample?.html && item.guidedExample?.css && item.guidedExample?.note, item.id + " guided example");
    assert.ok(item.summary && item.brief, item.id);
    assert.ok(Array.isArray(item.tasks) && item.tasks.length >= 3, item.id);
    assert.equal(item.hints.length, 3, item.id);
    assert.ok(item.starterHtml.includes("<!doctype html>"), item.id + " starter document");
    assert.ok(item.solutionHtml.includes("<!doctype html>"), item.id + " solution document");
    const ref = getReferential(item.id, item.version);
    assert.ok(ref, item.id + " referential");
    assert.equal(ref.policy, "atlas@1");
    assert.deepEqual([...ref.checks], [...checksForWork(item.id).map((c) => c.id), "safe-content"], item.id);
    assert.ok(ref.checks.length >= 7);
    for (const skill of item.skills ?? [item.skill]) assert.ok(Object.hasOwn(ATLAS_SKILLS, skill), "unknown skill " + skill);
  }
  for (const skill of MODULE1_SKILLS) assert.ok(Object.hasOwn(ATLAS_SKILLS, skill), "missing Module 1 skill " + skill);
  assert.deepEqual(Object.keys(ATLAS_SKILLS).filter((skill) => MODULE1_SKILLS.includes(skill)).sort(), [...MODULE1_SKILLS].sort());
  const project = ATLAS_PROJECTS.find((p) => p.id === "atlas.storefront-collection");
  assert.ok(project);
  assert.deepEqual([...project.skills].sort(), Object.keys(ATLAS_SKILLS).filter((skill) => !skill.startsWith("web.js-")).sort(), "Module 1 project reuses Module 0 and applies all Module 1 skills");
  // Historical Module 0 referential is untouched; its 16 published checks and 6 skills remain.
  const m0 = getReferential("atlas.company-page", 1);
  assert.equal(m0.checks.length, 16);
  assert.equal(m0.skills.length, 6);
  assert.equal(Object.keys(ATLAS_EVALUATION_REFERENTIALS).length, ATLAS_WORK_ITEMS.length);

  const map = JSON.parse(readFileSync(new URL("../../curriculum/atlas.json", import.meta.url), "utf8"));
  const concept = map.concepts.find((c) => c.id === "flexbox-grid-responsive");
  assert.ok(concept);
  assert.deepEqual([...concept.skills].sort(), [...MODULE1_SKILLS].sort());
  assert.ok(!concept.decision || concept.decision.status !== "practice-planned");
  assert.ok(map.projects.some((p) => p.id === "atlas-storefront-collection" && p.status === "available"));
  const applied = map.links.filter((l) => l.from === "project:atlas-storefront-collection" && l.type === "applies").map((l) => l.to);
  assert.deepEqual(new Set(applied), new Set([
    "concept:html-structure",
    "concept:html-headings",
    "concept:html-sections-links",
    "concept:html-accessibility",
    "concept:css-selectors",
    "concept:css-box-model",
    "concept:flexbox-grid-responsive",
  ]));
});

test("MODULE01 CSS subset: safe media queries and layout properties parse/sanitize; unsupported syntax is explicitly refused", () => {
  assert.equal(isAllowedProperty("grid-template-columns"), true);
  assert.equal(isAllowedProperty("align-self"), true);
  assert.equal(isAllowedProperty("flex-basis"), true);
  assert.equal(isAllowedProperty("flex"), false, "flex shorthand stays unsupported/refused");
  assert.equal(isAllowedProperty("position"), false);
  assert.equal(validateCssValue("grid-template-columns", "1fr 1fr 1fr"), "1fr 1fr 1fr");
  assert.equal(validateCssValue("grid-template-columns", "repeat(3, 1fr)"), null);
  assert.equal(validateCssValue("grid-template-columns", "1fr 1fr 1fr 1fr 1fr 1fr 1fr"), null);
  assert.equal(validateCssValue("flex-basis", "12rem"), "12rem");
  assert.equal(validateCssValue("align-self", "flex-start"), "flex-start");
  assert.equal(validateCssValue("justify-content", "stretch"), null);
  assert.equal(validateCssValue("width", "calc(100% - 1rem)"), null);

  const css = `body { color: #20282b; }\n.layout { display: flex; flex-direction: column; gap: 1rem; }\n@media (min-width: 48rem) {\n  .layout { flex-direction: row; align-items: flex-start; gap: 1.5rem; }\n  .card { grid-template-columns: 1fr 1fr 1fr; }\n}`;
  const parsed = parseCss(css);
  assert.deepEqual(parsed.errors, []);
  assert.equal(cssRemovedTotal(parsed.removed), 0);
  assert.equal(parsed.rules.length, 4);
  assert.equal(parsed.rules[0].media, undefined);
  assert.deepEqual(
    parsed.rules.filter((r) => r.media).map((r) => ({ feature: r.media.feature, value: r.media.value, px: r.media.px })),
    [
      { feature: "min-width", value: "48rem", px: 768 },
      { feature: "min-width", value: "48rem", px: 768 },
    ],
  );
  const safeCss = sanitizeCss(parsed);
  assert.match(safeCss, /@media \(min-width: 48rem\) \{ \.layout \{ flex-direction: row; align-items: flex-start; gap: 1\.5rem; \} \.card \{ grid-template-columns: 1fr 1fr 1fr; \} \}/);
  assert.ok(!safeCss.includes("@import") && !safeCss.includes("url("));

  const mobile = createStyleEngine(sanitizeHtml(`<body><div class="layout"><p>One</p></div></body>`).parsed, parsed, { viewportWidth: ATLAS_STATIC_VIEWPORTS.mobile });
  const desktop = createStyleEngine(sanitizeHtml(`<body><div class="layout"><p>One</p></div></body>`).parsed, parsed, { viewportWidth: ATLAS_STATIC_VIEWPORTS.desktop });
  const layout = elements(sanitizeHtml(`<body><div class="layout"><p>One</p></div></body>`).parsed.root).find((el) => (el.attrs?.class ?? "").split(/\s+/).includes("layout"));
  assert.equal(mobile.value(layout, "flex-direction"), "column");
  assert.equal(desktop.value(layout, "flex-direction"), "row");
  assert.equal(mobile.value(layout, "align-items"), null);

  // Unsupported media forms, nested media, at-rules and functions never reach safe CSS.
  const refusedMedia = [
    "@media screen and (min-width: 48rem) { body { color: red; } }",
    "@media (prefers-color-scheme: dark) { body { color: red; } }",
    "@media (min-width: 48rem) and (max-width: 80rem) { body { color: red; } }",
    "@media (min-width: 50%) { body { color: red; } }",
    "@media (min-width: 48rem) { @media (max-width: 60rem) { body { color: red; } } }",
  ];
  for (const source of refusedMedia) {
    const bad = parseCss(source);
    assert.ok(cssRemovedTotal(bad.removed) > 0, source);
    assert.ok(bad.errors.some((e) => e.code === "css-at-rule"), source);
    const out = sanitizeCss(bad);
    assert.ok(!out.includes("@media") && !out.includes("prefers-color-scheme") && !out.includes("red"), source + " -> " + out);
  }
  const badValues = `body { color: #20282b; }\n.x { width: calc(100% - 1rem); grid-template-columns: repeat(3, 1fr); display: block; }\n@media (orientation: landscape) { body { display: none; } }\n`;
  const badParsed = parseCss(badValues);
  const badOut = sanitizeCss(badParsed);
  assert.ok(cssRemovedTotal(badParsed.removed) > 0);
  assert.ok(!/calc\(|repeat\(|@media|orientation|display:\s*none/.test(badOut), badOut);
});

test("MODULE01 evaluation: every starter fails safely, every official solution passes, alternatives and partial/error cases are deterministic", () => {
  for (const id of MODULE1_IDS) {
    const work = atlasWorkItem(id);
    const starter = evaluateAtlasWork(id, { html: work.starterHtml, css: work.starterCss });
    assert.equal(starter.ok, false, id + " starter must fail");
    assert.equal(starter.checks.find((c) => c.id === "safe-content")?.ok, true, id + " starter safe");
    const solution = evaluateAtlasWork(id, { html: work.solutionHtml, css: work.solutionCss });
    assert.equal(solution.ok, true, `${id} solution: ${JSON.stringify(solution.checks.filter((c) => !c.ok))}`);
    assert.equal(solution.passed, solution.total);
    assert.equal(solution.checks.find((c) => c.id === "safe-content")?.ok, true, id + " solution safe");
    const again = evaluateAtlasWork(id, { html: work.solutionHtml, css: work.solutionCss });
    assert.deepEqual(again.checks, solution.checks, id + " deterministic");
  }
  const project = atlasWorkItem("atlas.storefront-collection");
  assert.equal(evaluateAtlasWork("atlas.storefront-collection", { html: project.starterHtml, css: project.starterCss }).ok, false);
  expectPass("atlas.storefront-collection", official("atlas.storefront-collection"), "Module 1 project official solution");

  const alternatives = {
    "atlas.layout-flex-row": official("atlas.layout-flex-row").css
      .replace("gap: 1rem;", "gap: 0.75rem;")
      .replace("flex-grow: 1;", "flex-grow: 2;"),
    "atlas.layout-align-distribute": official("atlas.layout-align-distribute").css.replace("align-self: flex-start;", "align-self: flex-end;"),
    "atlas.layout-grid-cards": official("atlas.layout-grid-cards").css
      .replace("grid-template-columns: 1fr 1fr 1fr;", "grid-template-columns: 1fr 2fr 1fr;")
      .replace("gap: 1rem;", "gap: 1.5rem;"),
    "atlas.layout-fluid-panel": official("atlas.layout-fluid-panel").css
      .replace("max-width: 64rem;", "max-width: 72rem;")
      .replace("min-height: 40vh;", "min-height: 60vh;"),
    "atlas.layout-media-query": official("atlas.layout-media-query").css
      .replaceAll("48rem", "50rem")
      .replace("width: 16rem;", "width: 18rem;"),
    "atlas.layout-mobile-first": official("atlas.layout-mobile-first").css
      .replaceAll("48rem", "50rem")
      .replace("gap: 1.5rem;", "gap: 1.25rem;"),
    "atlas.storefront-collection": official("atlas.storefront-collection").css
      .replaceAll("48rem", "50rem")
      .replaceAll("70rem", "72rem")
      .replace("gap: 1.5rem;", "gap: 1.25rem;"),
  };
  for (const [id, css] of Object.entries(alternatives)) {
    const base = official(id);
    expectPass(id, { html: base.html, css }, id + " valid alternative");
  }

  const doc = "atlas.layout-flex-row";
  const base = official(doc);
  expectFail(doc, { html: base.html, css: base.css.replace("display: flex; flex-direction: row; gap: 1rem; padding", "display: block; flex-direction: row; gap: 1rem; padding") }, "bar not flex", "flex-bar-display");
  expectFail(doc, { html: base.html, css: base.css.replace(".nav { display: flex; flex-direction: row; gap: 1rem; flex-grow: 1; }", ".nav { display: flex; flex-direction: column; gap: 1rem; flex-grow: 0; }") }, "nav wrong axis/grow", "flex-nav-row");
  expectFail("atlas.layout-align-distribute", { html: official("atlas.layout-align-distribute").html, css: official("atlas.layout-align-distribute").css.replace("justify-content: space-between;", "justify-content: flex-start;") }, "toolbar not distributed", "align-justify");
  expectFail("atlas.layout-grid-cards", { html: official("atlas.layout-grid-cards").html, css: official("atlas.layout-grid-cards").css.replace("grid-template-columns: 1fr 1fr 1fr;", "grid-template-columns: 1fr 1fr;") }, "two grid columns", "grid-columns-three");
  const repeatResult = expectFail("atlas.layout-grid-cards", { html: official("atlas.layout-grid-cards").html, css: official("atlas.layout-grid-cards").css.replace("grid-template-columns: 1fr 1fr 1fr;", "grid-template-columns: repeat(3, 1fr);") }, "repeat() unsupported", "grid-columns-three");
  assert.equal(repeatResult.checks.find((c) => c.id === "safe-content")?.ok, false);
  expectFail("atlas.layout-fluid-panel", { html: official("atlas.layout-fluid-panel").html, css: official("atlas.layout-fluid-panel").css.replace("width: 100%; max-width: 64rem;", "width: 1200px; max-width: 10rem;") }, "fixed width and tiny cap", "sizing-page-fluid");
  expectFail("atlas.layout-fluid-panel", { html: official("atlas.layout-fluid-panel").html, css: official("atlas.layout-fluid-panel").css.replace("min-height: 40vh;", "min-height: 10vh;") }, "tiny vh", "sizing-viewport-height");
  const desktopFirstMedia = official("atlas.layout-media-query");
  const desktopFirstCss = desktopFirstMedia.css
    .replace(".layout { display: flex; flex-direction: column; gap: 1rem; padding: 1rem; }", ".layout { display: flex; flex-direction: row; gap: 1rem; padding: 1rem; }")
    .replace("@media (min-width: 48rem) {\n  .layout { flex-direction: row; align-items: flex-start; gap: 1.5rem; }\n  .sidebar { width: 16rem; }\n}", "@media (max-width: 48rem) {\n  .layout { flex-direction: column; }\n  .sidebar { width: 100%; }\n}");
  expectFail("atlas.layout-media-query", { html: desktopFirstMedia.html, css: desktopFirstCss }, "desktop-first media", "media-query-min-width");
  expectFail("atlas.layout-media-query", { html: desktopFirstMedia.html, css: desktopFirstMedia.css.replace("@media (min-width: 48rem)", "@media screen and (min-width: 48rem)") }, "unsupported media condition", "safe-content");
  expectFail("atlas.layout-mobile-first", { html: official("atlas.layout-mobile-first").html, css: official("atlas.layout-mobile-first").css.replaceAll("48rem", "48rem").replace("(min-width: 48rem)", "(max-width: 48rem)") }, "max-width desktop-first rejected", "mobile-first-min-width");
});

test("MODULE01 security/preview: sandbox/CSP unchanged, supported media survives sanitization, unsupported content never reaches srcdoc", () => {
  assert.equal(PREVIEW_CSP, "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src 'none'; font-src 'none'; media-src 'none'; object-src 'none'; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'");
  const work = atlasWorkItem("atlas.storefront-collection");
  const safe = renderPreviewDocument({ html: work.solutionHtml, css: work.solutionCss });
  assert.match(safe.srcdoc, /<meta http-equiv="Content-Security-Policy" content="[^"]*script-src 'none'/);
  assert.match(safe.srcdoc, /@media \(min-width: 48rem\) \{/);
  assert.match(safe.srcdoc, /<main id="main" class="page">/);
  assert.ok(!safe.srcdoc.includes("<script"));
  assert.ok(!safe.srcdoc.includes("@import"));

  const maliciousHtml = work.solutionHtml.replace("</body>", '<script>window.__atlasXss=1</script><img src="https://evil.invalid/a.png" onerror="window.__atlasXss=1"></body>');
  const maliciousCss = work.solutionCss + '\n@import url("https://evil.invalid/x.css");\n.product-card { background-image: url("https://evil.invalid/bg.png"); }\n@media (prefers-color-scheme: dark) { body { display: none; } }\n.x { width: calc(100% - 2rem); }\n';
  const bad = evaluateAtlasWork("atlas.storefront-collection", { html: maliciousHtml, css: maliciousCss });
  assert.equal(bad.ok, false);
  assert.equal(bad.checks.find((c) => c.id === "safe-content")?.ok, false);
  assert.ok(bad.diagnostics.some((d) => d.code === "html-removed"));
  assert.ok(bad.diagnostics.some((d) => d.code === "css-removed"));
  const preview = renderPreviewDocument({ html: maliciousHtml, css: maliciousCss });
  assert.ok(!/window\.__atlasXss|evil\.invalid|@import|calc\(|prefers-color-scheme|background-image/i.test(preview.srcdoc), preview.srcdoc);
  // A hidden media-query rule still trips the static contradiction gate.
  const hidden = official("atlas.layout-media-query");
  const hiddenCss = hidden.css + "\n@media (min-width: 48rem) { .content { display: none; } }\n";
  const hiddenRes = evaluateAtlasWork("atlas.layout-media-query", { html: hidden.html, css: hiddenCss });
  assert.equal(hiddenRes.checks.find((c) => c.id === "css-contradictions")?.ok, false);
});

test("MODULE01 passport integrity: Module 1 project partial attempts credit only mapped skills and failed gates credit none", () => {
  const work = atlasWorkItem("atlas.storefront-collection");
  const ref = getReferential(work.id, work.version);
  const makeAttempt = (id, fail = []) => {
    const bad = new Set(fail);
    const checks = ref.checks.map((checkId) => ({ id: checkId, ok: !bad.has(checkId) }));
    return createAtlasAttempt({ id, activityId: work.id, version: work.version, passed: checks.every((c) => c.ok), checks, helpEventIds: [], at: T0 });
  };
  const partialState = createAtlasState();
  partialState.attempts.push(makeAttempt("p-partial", ["product-card-box"]));
  const partialCredits = creditedSkills(partialState);
  assert.equal(Object.keys(partialCredits).length, 11, "only css-box-model is missing when one of its checks fails");
  assert.ok(!("web.css-box-model.apply" in partialCredits));
  assert.ok("web.grid-layout.apply" in partialCredits && "web.media-queries.apply" in partialCredits && "web.mobile-first-layout.apply" in partialCredits);
  const partialEvidence = atlasEvidence(partialState);
  assert.equal(partialEvidence.skills["web.css-box-model.apply"].status, "not-yet");
  assert.equal(partialEvidence.skills["web.grid-layout.apply"].status, "independent");
  assert.equal(partialEvidence.retention.assessed, false);

  const gatedState = createAtlasState();
  gatedState.attempts.push(makeAttempt("p-gated", ["safe-content"]));
  assert.deepEqual(creditedSkills(gatedState), {}, "a failed gate credits no skill");
  assert.equal(atlasEvidence(gatedState).totals.skillsCredited, 0);
});
