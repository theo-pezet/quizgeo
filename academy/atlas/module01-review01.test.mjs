// ATLAS MODULE 01 REVIEW 01 — permanent regressions for AT-M1-001 (grid
// track false positives) and AT-M1-002 (static viewport/preview mismatch).
// Pure deterministic tests: no learner data, no browser storage.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { atlasWorkItem } from "./content.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";
import { parseCss } from "./css.mjs";
import { sanitizeHtml, elements } from "./html.mjs";
import { ATLAS_STATIC_VIEWPORTS, createStyleEngine } from "./checks.mjs";
import { atlasEvidence, createAtlasAttempt, createAtlasState, creditedSkills } from "./contract.mjs";

const T0 = "2026-12-19T10:00:00.000Z";
const DESKTOP_TRACKS = "grid-template-columns: 1fr 1fr 1fr";

function official(id) {
  const work = atlasWorkItem(id);
  return { html: work.solutionHtml, css: work.solutionCss };
}

function replaceDesktopTracks(id, tracks) {
  const base = official(id);
  const css = base.css.replace(DESKTOP_TRACKS, `grid-template-columns: ${tracks};`);
  assert.notEqual(css, base.css, `${id}: desktop grid declaration not found`);
  return { html: base.html, css };
}

function creditsFromResult(work, input, attemptId = "review01-attempt") {
  const result = evaluateAtlasWork(work.id, input);
  const checks = result.checks.map((check) => ({ id: check.id, ok: check.ok }));
  const state = createAtlasState();
  state.attempts.push(
    createAtlasAttempt({
      id: attemptId,
      activityId: work.id,
      version: work.version,
      passed: checks.every((check) => check.ok),
      checks,
      helpEventIds: [],
      at: T0,
    }),
  );
  return { result, credits: creditedSkills(state), evidence: atlasEvidence(state) };
}

function gridColumnsAt(input, widths) {
  const safe = sanitizeHtml(input.html);
  const parsed = parseCss(input.css);
  const grid = elements(safe.parsed.root).find((el) => {
    const classes = String(el.attrs?.class ?? "").split(/\s+/).filter(Boolean);
    return classes.includes("product-grid");
  });
  assert.ok(grid, "product-grid element should exist");
  const values = {};
  for (const width of widths) {
    values[width] = createStyleEngine(safe.parsed, parsed, { viewportWidth: width }).value(grid, "grid-template-columns");
  }
  return values;
}

test("REVIEW01 AT-M1-002 viewport source: static reference widths match preview CSS classes at 375 and 900", () => {
  assert.deepEqual({ ...ATLAS_STATIC_VIEWPORTS }, { mobile: 375, desktop: 900 });
  const css = readFileSync(new URL("../academy.css", import.meta.url), "utf8");
  const classWidth = (name) => {
    const block = new RegExp(`\\.${name}\\s*\\{([^}]*)\\}`, "m").exec(css)?.[1] ?? "";
    const match = /(?:^|[;\s])width:\s*(\d+)px\s*;/.exec(block);
    return match ? Number(match[1]) : null;
  };
  assert.equal(classWidth("atlas-preview-mobile"), ATLAS_STATIC_VIEWPORTS.mobile);
  assert.equal(classWidth("atlas-preview-desktop"), ATLAS_STATIC_VIEWPORTS.desktop);
});

test("REVIEW01 AT-M1-001 storefront grid: zero-size and overflowing fixed desktop tracks fail, legitimate fixed/flexible alternatives still pass", () => {
  const work = atlasWorkItem("atlas.storefront-collection");
  const base = official(work.id);
  const officialResult = evaluateAtlasWork(work.id, base);
  assert.equal(officialResult.ok, true, "official project solution must stay 20/20");
  assert.equal(officialResult.passed, officialResult.total);

  for (const [label, tracks] of [
    ["zero", "0px 0px 0px"],
    ["huge", "1000px 1000px 1000px"],
  ]) {
    const input = replaceDesktopTracks(work.id, tracks);
    const { result, credits, evidence } = creditsFromResult(work, input);
    assert.equal(result.ok, false, `${label} tracks must fail the project`);
    assert.ok(result.passed < result.total, `${label} tracks must lose at least one check`);
    const failing = result.checks.filter((check) => !check.ok).map((check) => check.id);
    assert.ok(failing.includes("storefront-grid"), `${label}: storefront-grid must fail (${failing.join(",")})`);
    assert.ok(failing.includes("storefront-mobile-first"), `${label}: storefront-mobile-first must fail (${failing.join(",")})`);
    assert.equal(result.checks.find((check) => check.id === "safe-content")?.ok, true, `${label}: CSS stays safe/supported; the pedagogical check refuses it`);
    assert.ok(!("web.grid-layout.apply" in credits), `${label}: Grid skill must not be credited`);
    assert.ok(!("web.mobile-first-layout.apply" in credits), `${label}: responsive mobile-first skill must not be credited`);
    assert.ok("web.html-structure.apply" in credits, `${label}: unrelated demonstrated skills keep partial credit`);
    assert.equal(evidence.skills["web.grid-layout.apply"].status, "not-yet", `${label}: Grid evidence is not-yet`);
    assert.equal(evidence.skills["web.mobile-first-layout.apply"].status, "not-yet", `${label}: mobile-first evidence is not-yet`);
  }

  // Fixed and percentage tracks that genuinely fit the desktop reference width remain valid CSS alternatives.
  for (const tracks of ["200px 1fr 200px", "200px 200px 200px", "10rem 1fr 10rem", "30% 1fr 30%"]) {
    const { result } = creditsFromResult(work, replaceDesktopTracks(work.id, tracks));
    assert.equal(result.ok, true, `valid alternative tracks should pass: ${tracks}`);
  }

  // The same zero/overflowing rules are refused by the dedicated Grid and mobile-first activities too.
  for (const id of ["atlas.layout-grid-cards", "atlas.layout-mobile-first"]) {
    assert.equal(evaluateAtlasWork(id, official(id)).ok, true, `${id} official solution`);
    for (const tracks of ["0px 0px 0px", "1000px 1000px 1000px"]) {
      const { result } = creditsFromResult(atlasWorkItem(id), replaceDesktopTracks(id, tracks));
      assert.equal(result.ok, false, `${id}: ${tracks} must fail`);
      assert.equal(result.checks.find((check) => check.id === "safe-content")?.ok, true, `${id}: ${tracks} stays safe/supported CSS`);
    }
  }
  assert.equal(evaluateAtlasWork("atlas.layout-grid-cards", replaceDesktopTracks("atlas.layout-grid-cards", "80px 80px 80px")).ok, true, "grid-cards accepts fitting fixed tracks");
  assert.equal(evaluateAtlasWork("atlas.layout-mobile-first", replaceDesktopTracks("atlas.layout-mobile-first", "10rem 1fr 10rem")).ok, true, "mobile-first accepts fitting fixed+flexible tracks");
});

test("REVIEW01 AT-M1-002 storefront breakpoints: 64rem and 850px/1100px overrides fail at the 900px desktop reference while staying distinct at 1280px", () => {
  const work = atlasWorkItem("atlas.storefront-collection");
  const base = official(work.id);
  const baseline = gridColumnsAt(base, [375, 900, 1280]);
  assert.deepEqual(baseline, { 375: "1fr", 900: "1fr 1fr 1fr", 1280: "1fr 1fr 1fr" });

  const css64 = base.css.replaceAll("48rem", "64rem");
  assert.notEqual(css64, base.css);
  const input64 = { html: base.html, css: css64 };
  assert.deepEqual(gridColumnsAt(input64, [375, 900, 1280]), { 375: "1fr", 900: "1fr", 1280: "1fr 1fr 1fr" });
  const review64 = creditsFromResult(work, input64);
  assert.equal(review64.result.ok, false, "64rem breakpoint must fail at the 900px desktop reference");
  const failing64 = review64.result.checks.filter((check) => !check.ok).map((check) => check.id);
  for (const checkId of ["storefront-nav-alignment", "storefront-grid", "storefront-media-query", "storefront-mobile-first"]) {
    assert.ok(failing64.includes(checkId), `64rem: ${checkId} should fail (${failing64.join(",")})`);
  }
  for (const skill of ["web.flex-alignment.apply", "web.grid-layout.apply", "web.media-queries.apply", "web.mobile-first-layout.apply"]) {
    assert.ok(!(skill in review64.credits), `64rem: ${skill} must not be credited`);
  }
  assert.ok("web.flexbox-layout.apply" in review64.credits && "web.relative-sizing.apply" in review64.credits, "unrelated checks keep partial credit");

  // 850px override forces one column at 900px; a later 1100px override restores three columns only at 1280px.
  const originalMedia = "@media (min-width: 48rem) {\n  .header-inner { flex-direction: row; justify-content: space-between; align-items: center; }\n  .site-nav { flex-direction: row; align-items: center; gap: 1rem; }\n  .product-grid { grid-template-columns: 1fr 1fr 1fr; gap: 1.5rem; }\n}";
  assert.ok(base.css.includes(originalMedia), "official storefront media block expected");
  const stackedCss = base.css.replace(
    originalMedia,
    `${originalMedia}\n@media (min-width: 850px) { .product-grid { grid-template-columns: 1fr; } }\n@media (min-width: 1100px) { .product-grid { grid-template-columns: 1fr 1fr 1fr; } }`,
  );
  const inputStacked = { html: base.html, css: stackedCss };
  assert.deepEqual(gridColumnsAt(inputStacked, [375, 900, 1280]), { 375: "1fr", 900: "1fr", 1280: "1fr 1fr 1fr" });
  const reviewStacked = creditsFromResult(work, inputStacked);
  assert.equal(reviewStacked.result.ok, false, "850px one-column override must fail at 900px");
  const failingStacked = reviewStacked.result.checks.filter((check) => !check.ok).map((check) => check.id);
  assert.ok(failingStacked.includes("storefront-grid") && failingStacked.includes("storefront-mobile-first"), failingStacked.join(","));
  assert.ok(!("web.grid-layout.apply" in reviewStacked.credits), "850px/1100px: Grid skill must not be credited");
  assert.ok(!("web.mobile-first-layout.apply" in reviewStacked.credits), "850px/1100px: mobile-first skill must not be credited");
  assert.ok(reviewStacked.credits["web.flexbox-layout.apply"] && reviewStacked.credits["web.relative-sizing.apply"], "other demonstrated skills remain credited");

  // The dedicated responsive activities also reject a breakpoint above the 900px desktop reference.
  for (const id of ["atlas.layout-media-query", "atlas.layout-mobile-first"]) {
    const baseActivity = official(id);
    const css = baseActivity.css.replaceAll("48rem", "64rem");
    assert.notEqual(css, baseActivity.css);
    const result = evaluateAtlasWork(id, { html: baseActivity.html, css });
    assert.equal(result.ok, false, `${id}: 64rem must fail at desktop 900px`);
  }
});
