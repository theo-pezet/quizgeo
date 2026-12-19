// ATLAS FOUNDATION FINAL GATE 01 — permanent regressions for evaluator/preview
// coherence: declaration order and cascade, inherited invisible text,
// fully transparent colours, shared wrapper attributes and bounded selector
// cache. B1-B4 must fail before their fixes on candidate 6fc47362.
import test from "node:test";
import assert from "node:assert/strict";
import { atlasWorkItem } from "./content.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";
import { renderPreviewDocument } from "./render.mjs";
import { parseCss, sanitizeCss } from "./css.mjs";
import { sanitizeHtml } from "./html.mjs";
import { ATLAS_SELECTOR_CACHE_LIMIT, selectorCacheSize } from "./checks.mjs";

function official(id) {
  const work = atlasWorkItem(id);
  return { html: work.solutionHtml, css: work.solutionCss };
}

function expectPass(id, { html, css }, label) {
  const result = evaluateAtlasWork(id, { html, css });
  assert.equal(result.ok, true, `${label} should pass: ${JSON.stringify(result.checks.filter((c) => !c.ok), null, 2)} ${JSON.stringify(result.diagnostics)}`);
  assert.equal(result.passed, result.total);
  assert.equal(result.checks.find((c) => c.id === "safe-content")?.ok, true, label + " safe-content");
  return result;
}

function expectFail(id, { html, css }, label, checkId = null) {
  const result = evaluateAtlasWork(id, { html, css });
  assert.equal(result.ok, false, `${label} should fail (got ${result.passed}/${result.total})`);
  if (checkId) {
    const check = result.checks.find((c) => c.id === checkId);
    assert.ok(check, `${label}: missing check ${checkId}`);
    assert.equal(check.ok, false, `${label}: expected check ${checkId} to fail`);
  }
  return result;
}

test("FINAL-GATE01 B1: declaration order inside one rule, repeated properties and shorthand/longhand cascade", () => {
  const box = official("atlas.css-box-model");
  const replaced = (decl, css = box.css) => css.replace("padding: 24px;", decl);
  // The exact reported bypass: padding-top 40px is cancelled by the later padding: 0.
  const cancelled = { html: box.html, css: replaced("padding-top: 40px;\n  padding: 0;") };
  expectFail("atlas.css-box-model", cancelled, "padding-top 40px then padding 0", "card-padding");
  // Repeated property: the last declaration wins; genuine alternatives still pass.
  expectFail("atlas.css-box-model", { html: box.html, css: replaced("padding: 24px;\n  padding: 4px;") }, "repeated padding 24 then 4", "card-padding");
  expectPass("atlas.css-box-model", { html: box.html, css: replaced("padding: 4px;\n  padding: 24px;") }, "repeated padding 4 then 24");
  expectPass("atlas.css-box-model", { html: box.html, css: replaced("padding: 0;\n  padding-top: 40px;") }, "padding 0 then padding-top 40px (one side effective)");
  // Border shorthand / longhand order matters in both directions.
  const borderReplaced = (decl) => box.css.replace("border: 1px solid #d6dde0;", decl);
  expectFail("atlas.css-box-model", { html: box.html, css: borderReplaced("border: 2px solid #333333;\n  border-width: 0;") }, "border then border-width 0", "card-border");
  expectPass("atlas.css-box-model", { html: box.html, css: borderReplaced("border-width: 0;\n  border: 2px solid #333333;") }, "border-width 0 then border shorthand");
  expectFail("atlas.css-box-model", { html: box.html, css: borderReplaced("border: 2px solid #333333;\n  border-style: none;") }, "border then border-style none", "card-border");
  expectPass("atlas.css-box-model", { html: box.html, css: borderReplaced("border-style: none;\n  border: 2px solid #333333;") }, "border-style none then border shorthand");
  // Side shorthands participate in the same cascade: clearing every side hides the border,
  // while a later full border shorthand restores all sides and side overrides keep it visible.
  expectFail("atlas.css-box-model", { html: box.html, css: borderReplaced("border: 2px solid #333333;\n  border-top: 0;\n  border-right: 0;\n  border-bottom: 0;\n  border-left: 0;") }, "all four side shorthands clear border", "card-border");
  expectFail("atlas.css-box-model", { html: box.html, css: borderReplaced("border: 2px solid #333333;\n  border-top: 0;") }, "one side cleared fails full visible border", "card-border");
  expectPass("atlas.css-box-model", { html: box.html, css: borderReplaced("border-top: 0;\n  border: 2px solid #333333;") }, "border-top 0 then border shorthand");
  expectPass("atlas.css-box-model", { html: box.html, css: borderReplaced("border: 2px solid #333333;\n  border-top: 4px solid #444444;") }, "side override keeps border visible");
  expectPass("atlas.css-box-model", { html: box.html, css: borderReplaced("border: 2px solid;") }, "border shorthand omitting colour uses currentColor");
  expectPass("atlas.css-box-model", { html: box.html, css: borderReplaced("border: dashed #333333;") }, "border shorthand with default medium width");
  // Serializer keeps the effective source order and drops stale repeated values.
  const parsed = parseCss(".card { padding-top: 40px; padding: 0; padding-top: 4px; }");
  const safe = sanitizeCss(parsed);
  assert.equal(safe, ".card { padding: 0; padding-top: 4px; }");
  assert.ok(safe.indexOf("padding: 0") < safe.indexOf("padding-top: 4px"));
  assert.ok(!safe.includes("40px"), "overridden repeated declaration must not be serialized");
});

test("FINAL-GATE01 B2: inherited zero font-size cannot silently hide expected text", () => {
  const box = official("atlas.css-box-model");
  const blocked = expectFail("atlas.css-box-model", { html: box.html, css: box.css + "\nbody { font-size: 0; }\n" }, "body font-size 0 hides inherited text", "css-contradictions");
  assert.ok(blocked.checks.find((c) => c.id === "css-contradictions").message.length > 0);
  // Also caught on an HTML-focused work item with no CSS checks of its own.
  const doc = official("atlas.html-document");
  expectFail("atlas.html-document", { html: doc.html, css: "body { font-size: 0; }\n" }, "HTML work item with inherited zero font-size", "css-contradictions");
  // Zero with any supported unit or percentage still resolves to zero.
  for (const zero of ["0px", "0rem", "0em", "0%", "0vh", "0.0px"]) {
    expectFail("atlas.css-box-model", { html: box.html, css: box.css + `\n.card { font-size: ${zero}; }\n` }, "font-size " + zero, "css-contradictions");
  }
  // Legitimate alternatives: positive font sizes pass; overriding the inherited zero on every text branch also passes.
  expectPass("atlas.css-box-model", { html: box.html, css: box.css + "\nbody { font-size: 16px; }\n" }, "body font-size 16px");
  expectPass("atlas.css-box-model", { html: box.html, css: box.css + "\nbody { font-size: 1rem; }\n" }, "body font-size 1rem");
  expectPass("atlas.css-box-model", { html: box.html, css: box.css + "\nbody { font-size: 0; }\n.card * { font-size: 1rem; }\n" }, "inherited zero overridden on card text");
});

test("FINAL-GATE01 B3: all supported fully transparent colour representations are refused for visible colour/border", () => {
  const box = official("atlas.css-box-model");
  const sel = official("atlas.css-selectors");
  const transparents = [
    "transparent",
    "rgba(0,0,0,0)",
    "rgba(0, 0, 0, 0.0)",
    "rgba(0,0,0,0%)",
    "rgb(0,0,0,0)",
    "rgb(0,0,0,0%)",
    "hsla(0,0%,0%,0)",
    "hsla(0, 0%, 0%, 0.0)",
    "hsla(0,0%,0%,0%)",
    "#0000",
    "#fff0",
    "#00000000",
    "#ffffff00",
  ];
  for (const color of transparents) {
    expectFail(
      "atlas.css-box-model",
      { html: box.html, css: box.css.replace("border: 1px solid #d6dde0;", `border: 2px solid ${color};`) },
      `transparent border ${color}`,
      "card-border",
    );
    expectFail(
      "atlas.css-selectors",
      { html: sel.html, css: sel.css + `\na { color: ${color}; }\n` },
      `transparent link colour ${color}`,
      "link-colour",
    );
  }
  // Transparent header background and inherited transparent text are also contradictions.
  expectFail(
    "atlas.css-selectors",
    { html: sel.html, css: sel.css + "\n.site-header { background-color: rgba(0,0,0,0); }\n" },
    "transparent header background",
    "header-colours",
  );
  expectFail(
    "atlas.css-box-model",
    { html: box.html, css: box.css + "\nbody { color: rgba(0,0,0,0); }\n" },
    "inherited transparent body text",
    "css-contradictions",
  );
  // Legitimate visible colours, including alpha > 0, named/hex/rgb/hsl, still pass.
  for (const color of ["black", "#000", "#000000", "rgba(0,0,0,1)", "rgba(0,0,0,0.2)", "rgb(0,0,0,80%)", "hsla(0,0%,0%,50%)", "#00000080", "#0008"]) {
    expectPass(
      "atlas.css-box-model",
      { html: box.html, css: box.css.replace("border: 1px solid #d6dde0;", `border: 2px solid ${color};`) },
      `visible border ${color}`,
    );
  }
  for (const color of ["navy", "#246b59", "rgb(36,107,89)", "rgba(36,107,89,0.8)", "hsl(168, 49%, 28%)", "hsla(168,49%,28%,50%)"]) {
    expectPass(
      "atlas.css-selectors",
      { html: sel.html, css: sel.css.replace("a {\n  color: #246b59;\n}", `a {\n  color: ${color};\n}`) },
      `visible link colour ${color}`,
    );
  }
});

test("FINAL-GATE01 B4: evaluated wrapper attributes are preserved safely in the rendered preview", () => {
  const sel = official("atlas.css-selectors");
  // Reported case: body class participates in the selector and must exist in the preview.
  const b4html = sel.html.replace("<body>", '<body class="design">');
  const b4css = sel.css.replace("body {", "body.design {");
  expectPass("atlas.css-selectors", { html: b4html, css: b4css }, "body.design alternative");
  const preview = renderPreviewDocument({ html: b4html, css: b4css });
  assert.match(preview.srcdoc, /<body class="design">/);
  assert.match(preview.safeCss, /body\.design \{/);

  // Multiple classes + id, and html wrapper attributes, are shared the same way.
  const multiHtml = sel.html.replace("<body>", '<body class="design wide" id="page">');
  const multiCss = sel.css.replace("body {", "body.design#page {");
  expectPass("atlas.css-selectors", { html: multiHtml, css: multiCss }, "body.design#page alternative");
  assert.match(renderPreviewDocument({ html: multiHtml, css: multiCss }).srcdoc, /<body class="design wide" id="page">/);

  const htmlAttr = sel.html.replace('<html lang="en">', '<html lang="en" class="root">');
  const htmlAttrCss = sel.css.replace("body {", "html.root body {");
  expectPass("atlas.css-selectors", { html: htmlAttr, css: htmlAttrCss }, "html.root body alternative");
  assert.match(renderPreviewDocument({ html: htmlAttr, css: htmlAttrCss }).srcdoc, /<html lang="en" class="root">/);

  // Unsafe/unsupported wrapper attributes are reported and never serialized; safe attributes are escaped.
  const unsafeHtml = sel.html.replace("<body>", '<body class="design" style="background:red" onclick="window.__atlasXss=1" data-track="x">');
  const unsafe = expectFail("atlas.css-selectors", { html: unsafeHtml, css: b4css }, "unsafe body attributes", "safe-content");
  assert.ok(unsafe.diagnostics.some((d) => /style|event|data-track/i.test(d.message)));
  const unsafePreview = renderPreviewDocument({ html: unsafeHtml, css: b4css });
  assert.match(unsafePreview.srcdoc, /<body class="design">/);
  assert.ok(!/style=|onclick|data-track|window\.__atlasXss/.test(unsafePreview.srcdoc));

  const escaped = renderPreviewDocument({ html: sel.html.replace("<body>", `<body title='a "b" & <c>'>`), css: sel.css });
  assert.ok(escaped.srcdoc.includes('title="a &quot;b&quot; &amp; &lt;c&gt;"'), escaped.srcdoc);
  assert.ok(!escaped.srcdoc.includes("<c>"));

  // Invalid class token on body is dropped and reported, never silently kept for one side only.
  const invalidClass = sel.html.replace("<body>", '<body class="bad!token">');
  const invalidResult = evaluateAtlasWork("atlas.css-selectors", { html: invalidClass, css: sel.css });
  assert.equal(invalidResult.ok, false);
  assert.equal(invalidResult.checks.find((c) => c.id === "safe-content").ok, false);
  assert.match(renderPreviewDocument({ html: invalidClass, css: sel.css }).srcdoc, /<body>/);
  // sanitizeHtml exposes the same safe wrapper attributes used by renderPreviewDocument.
  const safe = sanitizeHtml(b4html);
  assert.deepEqual(safe.bodyAttrs, [["class", "design"]]);
});

test("FINAL-GATE01 resource bound: repeated evaluations with unique selectors keep the selector cache bounded", () => {
  const box = official("atlas.css-box-model");
  assert.ok(Number.isInteger(ATLAS_SELECTOR_CACHE_LIMIT) && ATLAS_SELECTOR_CACHE_LIMIT > 0 && ATLAS_SELECTOR_CACHE_LIMIT <= 1024);
  const baseline = evaluateAtlasWork("atlas.css-box-model", box);
  assert.equal(baseline.ok, true);
  for (let i = 0; i < ATLAS_SELECTOR_CACHE_LIMIT + 80; i++) {
    const result = evaluateAtlasWork("atlas.css-box-model", {
      html: box.html,
      css: box.css + `\n.cache-probe-${i} { color: #123456; }\n`,
    });
    assert.equal(result.ok, true, "evaluation " + i);
  }
  assert.ok(selectorCacheSize() <= ATLAS_SELECTOR_CACHE_LIMIT, `selector cache size ${selectorCacheSize()} must stay <= ${ATLAS_SELECTOR_CACHE_LIMIT}`);
  const again = evaluateAtlasWork("atlas.css-box-model", box);
  assert.deepEqual(again.checks, baseline.checks);
});
