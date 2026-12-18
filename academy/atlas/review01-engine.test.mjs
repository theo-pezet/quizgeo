// ATLAS REVIEW 01 — reliability of the pedagogical engine: official and
// alternative valid solutions, plausible wrong answers, invalid values,
// selector/element correspondence, cascade contradictions and bypass attempts.
import test from "node:test";
import assert from "node:assert/strict";
import { atlasWorkItem, ATLAS_WORK_ITEMS } from "./content.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";
import { renderPreviewDocument } from "./render.mjs";
import { sanitizeHtml } from "./html.mjs";
import { parseCss, sanitizeCss } from "./css.mjs";
import { isAtlasPreviewEnabled } from "./activation.mjs";

function fullDoc(bodyHtml, { lang = "en", title = "Harbor &amp; Pine", head = "" } = {}) {
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title>${head}
  </head>
  <body>${bodyHtml}</body>
</html>`;
}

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

test("REVIEW01 engine: official solutions and diverse valid alternatives pass on all work items", () => {
  const alternatives = {
    "atlas.html-document": [
      {
        html: `<!DOCTYPE HTML>
<HTML LANG="en">
<HEAD>
  <META CHARSET="UTF-8">
  <META NAME="viewport" CONTENT="width=device-width, initial-scale=1">
  <!-- comments are allowed between elements -->
  <TITLE>Harbor &amp; Pine</TITLE>
</HEAD>
<BODY>
  <MAIN><H1>Harbor &amp; Pine</H1><P>Reused wood furniture.</P></MAIN>
</BODY>
</HTML>`,
        css: "",
      },
      {
        html: `<!doctype html><html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta charset="UTF-8"><title>Atelier</title></head><body><article><h2>Présentation</h2><p>Texte.</p></article></body></html>`,
        css: "",
      },
    ],
    "atlas.html-headings": [
      { html: fullDoc("<h1>Harbor &amp; Pine</h1><p>Intro</p><h2>Values</h2><h3>Quality</h3><h2>Workshop</h2><h3>Tools</h3><h4>Hand tools</h4><p>Text</p>"), css: "" },
      { html: fullDoc("<h1>Harbor &amp; Pine</h1><h2>One</h2><h2>Two</h2><h2>Three</h2>"), css: "" },
    ],
    "atlas.html-sections-links": [
      {
        html: fullDoc(`<header><h1>Harbor &amp; Pine</h1></header>
<nav aria-label="Main navigation"><a href="#services">See services</a><a href="#about">Read about us</a></nav>
<main>
  <section id="services"><h3>Services</h3><ol><li>Tables</li><li>Benches</li><li>Repairs</li></ol></section>
  <section id="about"><h2>About</h2><p>Story.</p></section>
</main>
<footer><p>Fictional.</p></footer>`),
        css: "",
      },
    ],
    "atlas.html-accessibility": [
      {
        html: fullDoc(`<a href="#main">Skip navigation</a>
<header><h1>Harbor &amp; Pine</h1></header>
<nav aria-label="Primary"><a href="#contact">Contact the workshop</a></nav>
<main id="main"><section id="contact"><h2>Contact</h2><p>Text.</p></section></main>`),
        css: "",
      },
    ],
    "atlas.css-selectors": [
      {
        html: official("atlas.css-selectors").html,
        css: `html body { font-family: "Times New Roman", serif; color: navy; }
header.site-header { background-color: rgb(36, 107, 89); color: white; }
header h1 { font-size: 32px; }
nav a { color: hsl(0, 0%, 100%); }`,
      },
      {
        html: official("atlas.css-selectors").html,
        css: `body { font-family: Georgia, serif; color: #20282b; }
.site-header { background-color: #246b59; color: #ffffff; }
h1 { font-size: 2.5rem; }
a { color: #246b59; }`,
      },
    ],
    "atlas.css-box-model": [
      {
        html: official("atlas.css-box-model").html,
        css: `* { box-sizing: border-box; }
body { font-family: Georgia, serif; color: #20282b; background-color: #f7f8fa; }
.page { padding: 16px; }
.card {
  background-color: #ffffff;
  padding-top: 1rem; padding-right: 2rem; padding-bottom: 1rem; padding-left: 2rem;
  border-width: 2px; border-style: dashed; border-color: navy;
  margin-top: 1.5rem; margin-right: auto; margin-bottom: 1.5rem; margin-left: auto;
}`,
      },
      {
        html: official("atlas.css-box-model").html,
        css: official("atlas.css-box-model").css,
      },
    ],
    "atlas.company-page": [
      {
        html: fullDoc(`<a href="#main">Skip to content</a>
<header class="site-header"><h1>Harbor &amp; Pine</h1><nav aria-label="Sections"><a href="#services">Our services</a><a href="#about">About us</a><a href="#contact">Contact</a></nav></header>
<main id="main" class="content">
  <section id="services"><h2>Services</h2><ol><li>Tables</li><li>Benches</li><li>Repairs</li></ol></section>
  <section id="about"><h2>About</h2><p>Story.</p></section>
  <section id="contact"><h2>Contact</h2><p>Message us.</p></section>
</main>
<footer><p>Fictional company.</p></footer>`),
        css: `* { box-sizing: border-box; }
html body { font-family: "Helvetica Neue", Arial, sans-serif; color: #1f2a2e; background-color: #f5f7f8; }
header.site-header { background-color: rgb(36, 107, 89); color: #ffffff; padding: 1.5rem; }
header.site-header a { color: #ffffff; }
main.content { max-width: 72rem; margin: 0 auto; padding: 1rem 2rem; }
main section { border: 2px dashed #99a3a8; padding: 1rem; }`,
      },
    ],
  };
  for (const work of ATLAS_WORK_ITEMS) {
    expectPass(work.id, official(work.id), work.id + " official solution");
    for (const [index, alt] of (alternatives[work.id] ?? []).entries()) expectPass(work.id, alt, `${work.id} alternative ${index + 1}`);
  }
});

test("REVIEW01 engine: plausible wrong answers and invalid CSS values are refused across all work items", () => {
  const docOk = official("atlas.html-document");
  // Activity 1: document skeleton/body/head placement.
  expectFail("atlas.html-document", { html: docOk.html.replace(/<meta name="viewport"[^>]*>\s*/, ""), css: "" }, "missing viewport", "viewport");
  expectFail("atlas.html-document", { html: `<!doctype html><html lang="en"><head><title>x</title></head><body><meta charset="utf-8"></body></html>`, css: "" }, "charset only in body", "charset");
  expectFail("atlas.html-document", { html: `<html lang="en"><head><title>x</title><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body><p>x</p></body></html><!doctype html>`, css: "" }, "late doctype", "document-structure");
  expectFail("atlas.html-document", { html: fullDoc("   <!-- no content -->   "), css: "" }, "empty body", "body-content");
  expectFail("atlas.html-document", { html: `<!doctype html><html lang="en"><head><title>x</title><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body><p>x</p></body><body><p>y</p></body></html>`, css: "" }, "two bodies", "document-structure");
  expectFail("atlas.html-document", { html: `<p>outside</p>` + official("atlas.html-document").html, css: "" }, "content outside html", "document-structure");
  expectFail("atlas.html-document", { html: fullDoc("<p>body</p>", { head: '<script>window.__x=1</script>' }), css: "" }, "script in head", "safe-content");

  // Activity 2: headings outline.
  expectFail("atlas.html-headings", { html: fullDoc("<h1>A</h1><h1>B</h1><h2>C</h2>"), css: "" }, "two h1s", "single-h1");
  expectFail("atlas.html-headings", { html: fullDoc("<h2>First</h2><h1>Then</h1><h2>End</h2>"), css: "" }, "h2 before h1", "first-heading-h1");
  expectFail("atlas.html-headings", { html: fullDoc("<h1>A</h1><h3>Skipped</h3><h2>B</h2>"), css: "" }, "skipped heading level", "heading-hierarchy");
  expectFail("atlas.html-headings", { html: fullDoc("<h1>A</h1><h2> </h2><h2>C</h2>"), css: "" }, "empty heading", "heading-hierarchy");
  expectFail("atlas.html-headings", { html: official("atlas.html-headings").html.replace(/<body>[\s\S]*<\/body>/, "<body><h1>Outside headings in head?</h1></body>").replace("</head>", "<h2>Hidden in head</h2></head>"), css: "" }, "headings in head only", "safe-content");

  // Activity 3: sections/list/links.
  expectFail("atlas.html-sections-links", { html: official("atlas.html-sections-links").html.replace(/<nav[\s\S]*?<\/nav>/, ""), css: "" }, "missing nav", "landmarks");
  expectFail("atlas.html-sections-links", { html: official("atlas.html-sections-links").html.replace('href="#services"', 'href="#missing"'), css: "" }, "broken link target", "nav-links");
  expectFail("atlas.html-sections-links", { html: official("atlas.html-sections-links").html.replace(">Our services<", ">Click here<"), css: "" }, "generic link text", "nav-links");
  expectFail("atlas.html-sections-links", { html: official("atlas.html-sections-links").html.replace(/<li>Furniture repairs<\/li>/, ""), css: "" }, "only two list items", "services-list");
  expectFail("atlas.html-sections-links", { html: official("atlas.html-sections-links").html.replace("<h2>About us</h2>", ""), css: "" }, "section without heading", "main-sections");

  // Activity 4: accessibility.
  expectFail("atlas.html-accessibility", { html: official("atlas.html-accessibility").html.replace(' id="main"', ""), css: "" }, "main without id", "main-and-h1");
  expectFail("atlas.html-accessibility", { html: official("atlas.html-accessibility").html.replace(' aria-label="Main navigation"', ""), css: "" }, "unlabelled nav", "nav-label");
  expectFail("atlas.html-accessibility", { html: official("atlas.html-accessibility").html.replace(/<a href="#main">Skip to main content<\/a>\s*/, ""), css: "" }, "missing skip link", "skip-link");
  expectFail("atlas.html-accessibility", { html: official("atlas.html-accessibility").html.replace('href="#contact"', 'href="#nowhere"'), css: "" }, "broken accessibility link", "descriptive-links");
  expectFail("atlas.html-accessibility", { html: official("atlas.html-accessibility").html.replace(' lang="en"', ""), css: "" }, "missing lang", "lang");

  // Activity 5: CSS values, selector/element matching and contradictory overrides.
  expectFail("atlas.css-selectors", {
    html: official("atlas.css-selectors").html,
    css: official("atlas.css-selectors").css.replaceAll("#20282b", "not-a-real-colour").replace("system-ui, sans-serif", "20px"),
  }, "invalid CSS values");
  expectFail("atlas.css-selectors", { html: official("atlas.css-selectors").html.replace('class="site-header"', 'class="hero"'), css: official("atlas.css-selectors").css }, "selector does not match any element", "header-colours");
  expectFail("atlas.css-selectors", { html: official("atlas.css-selectors").html, css: official("atlas.css-selectors").css.replace(".site-header {", "header .site-header {") }, "selector does not match the header itself", "header-colours");
  expectFail("atlas.css-selectors", { html: official("atlas.css-selectors").html, css: official("atlas.css-selectors").css + "\na { color: transparent; }\n" }, "transparent link colour override", "link-colour");
  expectFail("atlas.css-selectors", { html: official("atlas.css-selectors").html, css: official("atlas.css-selectors").css.replace("font-size: 2rem;", "font-size: 0px;") }, "zero h1 font size", "h1-size");
  expectFail("atlas.css-selectors", { html: official("atlas.css-selectors").html, css: official("atlas.css-selectors").css.replace("font-family: system-ui, sans-serif;", "") }, "missing font-family", "body-typography");
  expectFail("atlas.css-selectors", { html: official("atlas.css-selectors").html, css: official("atlas.css-selectors").css + "\n.site-header { color: not-a-real-colour; }\n" }, "later invalid colour override");

  // Activity 6: box model, cascade overrides and hiding.
  const box = official("atlas.css-box-model");
  expectFail("atlas.css-box-model", { html: box.html, css: box.css.replace(/\* \{[\s\S]*?\}\s*/, "") }, "missing universal box-sizing", "box-sizing");
  expectFail("atlas.css-box-model", { html: box.html, css: box.css + "\n.card { box-sizing: content-box; }\n" }, "content-box override", "box-sizing");
  expectFail("atlas.css-box-model", { html: box.html, css: box.css.replace("border: 1px solid #d6dde0;", "border: 0px solid #d6dde0;") }, "zero-width border", "card-border");
  expectFail("atlas.css-box-model", { html: box.html, css: box.css.replace("border: 1px solid #d6dde0;", "border: 1px;") }, "border without style", "card-border");
  expectFail("atlas.css-box-model", { html: box.html, css: box.css.replace("border: 1px solid #d6dde0;", "border: 1px solid transparent;") }, "transparent border", "card-border");
  expectFail("atlas.css-box-model", { html: box.html, css: box.css.replace("padding: 24px;", "padding: 8px;") }, "too small padding", "card-padding");
  expectFail("atlas.css-box-model", { html: box.html, css: box.css + "\nmain .card { padding: 0; }\n" }, "higher-specificity padding override", "card-padding");
  // Descendant selector specificity counts every compound, not just the last one.
  expectFail("atlas.css-box-model", { html: box.html, css: "main .card { padding: 0; }\n" + box.css }, "earlier high-specificity padding override", "card-padding");
  expectFail("atlas.css-box-model", { html: box.html, css: box.css.replace("margin: 24px auto;", "margin: 0 auto;") }, "no margin spacing", "card-margin");
  expectFail("atlas.css-box-model", { html: box.html, css: box.css + "\nbody { display: none; }\n" }, "body hidden with display none", "css-contradictions");
  expectFail("atlas.css-box-model", { html: box.html, css: box.css + "\n.card { display: none; }\n" }, "card hidden with display none", "css-contradictions");

  // Project: plausible incomplete or contradictory variants.
  const proj = official("atlas.company-page");
  expectFail("atlas.company-page", { html: proj.html.replace(/<section id="contact">[\s\S]*?<\/section>/, ""), css: proj.css }, "missing contact section", "sections");
  expectFail("atlas.company-page", { html: proj.html.replace(/<a href="#contact">Contact<\/a>/, "").replace('href="#contact">Contact<', ""), css: proj.css }, "missing navigation link");
  expectFail("atlas.company-page", { html: proj.html.replace(/<li>Furniture repairs<\/li>/, ""), css: proj.css }, "services list too short", "services-list");
  expectFail("atlas.company-page", { html: proj.html.replace('<a href="#main">Skip to main content</a>', ""), css: proj.css }, "skip link not first", "accessibility");
  expectFail("atlas.company-page", { html: proj.html, css: proj.css + "\nbody { display: none; }\n" }, "project body hidden", "css-contradictions");
  expectFail("atlas.company-page", { html: proj.html, css: proj.css + "\n.content { padding: 0; }\n" }, "content padding override", "css-content-layout");
  expectFail("atlas.company-page", { html: proj.html.replace('class="site-header"', 'class="hero"'), css: proj.css }, "site-header class missing", "css-header");
  expectFail("atlas.company-page", { html: proj.html, css: proj.css.replace("#20282b", "not-a-real-colour").replace("system-ui, sans-serif", "24px") }, "project invalid CSS values");
  expectFail("atlas.company-page", { html: fullDoc("<p>only text</p>"), css: proj.css }, "project empty sections fails", "sections");
});

test("REVIEW01 engine: malformed HTML/CSS and bypass attempts remain safe and cannot smuggle hidden success", () => {
  // Malformed markup / raw text cannot smuggle script or break sanitizer.
  const malformed = [
    `<script>window.__x=1</script><p>ok</p>`,
    `<script>var x = "</p><h1>hacked</h1>";</script><p>ok</p>`,
    `<style>body{background:url(https://evil.invalid)}</style><p>ok</p>`,
    `<p>unclosed <strong>text`,
    `<div title="unterminated><script>window.__x=1</script>`,
    `<!-- unterminated comment <script>window.__x=1</script>`,
  ];
  for (const source of malformed) {
    const safe = sanitizeHtml(source);
    assert.ok(!/window\.__x|evil\.invalid|<script/i.test(safe.html), safe.html);
    assert.ok(!safe.html.includes("<script"));
  }
  // Ambiguous CSS sequences: comments, at-rules, escapes, strings, malformed braces.
  const css = `/* } body { background: url(https://evil.invalid) } */
@import "https://evil.invalid/x.css";
body { color: re\\64; background: url("https://evil.invalid/bg.png"); }
.x { width: calc(100% - 1px); color: rgb(999, 0, 0); }
} a { color: red; }
.card { border: 1px solid #d6dde0; padding: 24px; box-sizing: border-box; }`;
  const parsed = parseCss(css);
  const safeCss = sanitizeCss(parsed);
  assert.ok(!/url\(|@import|calc\(|rgb\(999|re\\64/i.test(safeCss), safeCss);
  assert.match(safeCss, /\.card \{ border: 1px solid #d6dde0; padding: 24px; box-sizing: border-box; \}/);
  assert.ok(parsed.errors.length >= 2);
  // Bypass: CSS hiding or overriding expected values is caught; script in head is reported.
  const headScript = official("atlas.html-document").html.replace("</head>", "<script>window.__x=1</script></head>");
  const res = evaluateAtlasWork("atlas.html-document", { html: headScript, css: "body { display:none; }" });
  assert.equal(res.ok, false);
  assert.equal(res.checks.find((c) => c.id === "safe-content").ok, false);
  assert.ok(res.diagnostics.some((d) => /script/i.test(d.message)));
  assert.ok(!renderPreviewDocument({ html: headScript, css: "body{display:none}" }).srcdoc.includes("window.__x"));
  // Text outside html and head/body siblings are rejected/reported rather than rendered.
  const outside = sanitizeHtml(`<!doctype html><html lang="en"><head><title>x</title></head><script>window.__x=1</script><body><p>ok</p></body></html>`);
  assert.ok(!outside.html.includes("window.__x"));
  assert.ok(outside.removed.tags.script >= 1);
});

test("REVIEW01 security: forbidden head/body/root elements are reported and malformed documents stay inert", () => {
  const officialDoc = official("atlas.html-document");
  const forbiddenHead = [
    ["link", '<link rel="stylesheet" href="https://evil.invalid/x.css">'],
    ["base", '<base href="https://evil.invalid/">'],
    ["style", "<style>body{background:url(https://evil.invalid)}</style>"],
    ["iframe", '<iframe src="https://evil.invalid/frame"></iframe>'],
    ["svg", '<svg onload="window.__x=1"></svg>'],
    ["meta-refresh", '<meta http-equiv="refresh" content="0;url=https://evil.invalid">'],
  ];
  for (const [label, snippet] of forbiddenHead) {
    const html = officialDoc.html.replace("</head>", snippet + "</head>");
    const result = evaluateAtlasWork("atlas.html-document", { html, css: "" });
    assert.equal(result.ok, false, label + " in head must fail");
    assert.equal(result.checks.find((c) => c.id === "safe-content").ok, false, label + " safe-content");
    assert.ok(result.diagnostics.some((d) => /removed|script|unsafe/i.test(d.message + " " + d.code)), label + " diagnostic: " + JSON.stringify(result.diagnostics));
    const preview = renderPreviewDocument({ html, css: "" });
    assert.ok(!/evil\.invalid|window\.__x|<link|<base|background:\s*url|http-equiv="refresh"|<iframe|<svg/i.test(preview.srcdoc), label + " preview: " + preview.srcdoc);
  }
  // Hidden second <head> or a <head> nested inside <body>: scripts must still be
  // reported even though sanitizeNode never renders head subtrees.
  const nestedHead = officialDoc.html.replace("<body>", '<body><head><script>window.__x=1</script></head>');
  const duplicateHead = officialDoc.html.replace("</head>", '</head><head><script>window.__x=1</script></head>');
  for (const [label, html] of [["nested head in body", nestedHead], ["duplicate head", duplicateHead]]) {
    const result = evaluateAtlasWork("atlas.html-document", { html, css: "" });
    assert.equal(result.ok, false, label);
    assert.equal(result.checks.find((c) => c.id === "safe-content").ok, false, label + " safe-content");
    assert.ok(result.diagnostics.some((d) => /<script>|script/i.test(d.message)), label + " diagnostic: " + JSON.stringify(result.diagnostics));
    const preview = renderPreviewDocument({ html, css: "" });
    assert.ok(!preview.srcdoc.includes("window.__x"), label + " preview");
    assert.ok(!preview.srcdoc.includes("<script"), label + " preview script");
  }
  for (const html of [
    fullDoc("<p>ok</p>", { head: "<script>window.__x=1</script>" }),
    `<!doctype html><html lang="en"><head onload="window.__x=1"><title>x</title><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body><p>ok</p></body></html>`,
    `<!doctype html><html lang="en"><head><title>x</title><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body><p onclick="window.__x=1">ok</p><a href="javascript:alert(1)">x</a><a href="data:text/html,<script>1</script>">y</a><img src="https://evil.invalid/x" onerror="window.__x=1"></body></html>`,
  ]) {
    const result = evaluateAtlasWork("atlas.html-document", { html, css: "" });
    assert.equal(result.ok, false);
    assert.equal(result.checks.find((c) => c.id === "safe-content").ok, false);
    const preview = renderPreviewDocument({ html, css: "" });
    assert.ok(!/window\.__x|javascript:|data:text|evil\.invalid|<script|<img/i.test(preview.srcdoc));
  }
  const malformed = [
    "<!doctype html><html lang=\"en\"><head><title>x</title><body><p>broken",
    "<!doctype html><html lang=\"en\"><head><title><script>window.__x=1</script></title></head><body><p>ok</p></body></html>",
    "<!doctype html><html lang=\"en\"><head><title>x</title></head><body><div title=\"unclosed><script>window.__x=1</script></body></html>",
    "<!doctype html><html lang=\"en\"><head><title>x</title></head><body><!-- unclosed <script>window.__x=1</script>",
    "<!doctype html><html lang=\"en\"><head><title>x</title></head><body><h1>ok</h1><div><p>unclosed",
  ];
  for (const html of malformed) {
    let result;
    assert.doesNotThrow(() => {
      result = evaluateAtlasWork("atlas.html-document", { html, css: "" });
    });
    assert.equal(result.ok, false);
    const preview = renderPreviewDocument({ html, css: "" });
    assert.ok(!preview.srcdoc.includes("window.__x"));
    assert.ok(!preview.srcdoc.includes("<script"));
  }
  // Escaped markup stays inert text: it is re-escaped on output, never parsed as a tag.
  const escapedText = "<!doctype html><html lang=\"en\"><head><title>x</title></head><body><p>&lt;script&gt;window.__x=1&lt;/script&gt;</p></body></html>";
  assert.equal(sanitizeHtml(escapedText).html, "<p>&lt;script&gt;window.__x=1&lt;/script&gt;</p>");
  assert.ok(!renderPreviewDocument({ html: escapedText, css: "" }).srcdoc.includes("<script"));
});

test("REVIEW01 limits: oversized HTML/CSS and limit bypass attempts are bounded and fail safely", () => {
  const tooManyAttrs = `<div ` + Array.from({ length: 24 }, (_, i) => `data-${i}="v"`).join(" ") + `>text</div>`;
  let safe = sanitizeHtml(fullDoc(tooManyAttrs));
  assert.ok(safe.limitsExceeded.includes("attributesPerTag"));
  let result = evaluateAtlasWork("atlas.html-document", { html: fullDoc(tooManyAttrs), css: "" });
  assert.equal(result.ok, false);
  assert.ok(result.diagnostics.some((d) => d.code === "limits"));

  const longAttr = `<div title="${"a".repeat(250)}">text</div>`;
  safe = sanitizeHtml(fullDoc(longAttr));
  assert.ok(safe.limitsExceeded.includes("attributeChars"));
  assert.equal(evaluateAtlasWork("atlas.html-document", { html: fullDoc(longAttr), css: "" }).ok, false);

  const manyClasses = `<div class="${Array.from({ length: 12 }, (_, i) => `c${i}`).join(" ")}">text</div>`;
  safe = sanitizeHtml(fullDoc(manyClasses));
  assert.ok(safe.removed.attributes.class >= 1);
  assert.equal(evaluateAtlasWork("atlas.html-document", { html: fullDoc(manyClasses), css: "" }).ok, false);

  const tooManyNodes = fullDoc("<div>".repeat(450) + "x" + "</div>".repeat(450));
  safe = sanitizeHtml(tooManyNodes);
  assert.ok(safe.limitsExceeded.includes("htmlNodes"));
  result = evaluateAtlasWork("atlas.html-document", { html: tooManyNodes, css: "" });
  assert.equal(result.ok, false);

  const hugeHtml = official("atlas.html-document").html + "<p>" + "x".repeat(21000) + "</p><script>window.__x=1</script>";
  safe = sanitizeHtml(hugeHtml);
  assert.ok(safe.limitsExceeded.includes("htmlChars"));
  assert.ok(!safe.html.includes("window.__x"));
  assert.equal(evaluateAtlasWork("atlas.html-document", { html: hugeHtml, css: "" }).ok, false);

  const tooManyDecls = `.card { ${Array.from({ length: 25 }, (_, i) => `padding-${["top", "right", "bottom", "left"][i % 4]}: ${16 + i}px`).join("; ")}; }`;
  let parsed = parseCss(tooManyDecls);
  assert.ok(parsed.limitsExceeded.includes("cssDeclarationsPerRule"));
  assert.ok(!sanitizeCss(parsed).includes("undefined"));

  const tooManyRules = Array.from({ length: 130 }, (_, i) => `.c${i} { color: red; }`).join("\n");
  parsed = parseCss(tooManyRules);
  assert.ok(parsed.limitsExceeded.includes("cssRules"));
  assert.ok(parsed.rules.length <= 100);

  const longValue = `body { color: ${"r".repeat(230)}; }`;
  parsed = parseCss(longValue);
  assert.equal(sanitizeCss(parsed), "");

  const longSelector = `.${"a".repeat(230)} { color: red; }`;
  parsed = parseCss(longSelector);
  assert.equal(sanitizeCss(parsed), "");

  const hugeCss = ".x { color: red; }\n" + "/*" + "a".repeat(21000) + "*/";
  parsed = parseCss(hugeCss);
  assert.ok(parsed.limitsExceeded.includes("cssChars"));
  assert.ok(sanitizeCss(parsed).length <= 20000, "oversized CSS is truncated to the prototype bound");
  const hugeCssResult = evaluateAtlasWork("atlas.css-box-model", { html: official("atlas.css-box-model").html, css: hugeCss });
  assert.equal(hugeCssResult.ok, false);
  assert.ok(hugeCssResult.diagnostics.some((d) => d.code === "limits" && /cssChars/.test(d.message)));

  result = evaluateAtlasWork("atlas.css-box-model", { html: official("atlas.css-box-model").html, css: tooManyRules });
  assert.equal(result.ok, false);
  assert.ok(result.diagnostics.some((d) => d.code === "limits"));
});

test("REVIEW01 activation: ATLAS is disabled by default and on hosted origins; enabled only by explicit local opt-in", () => {
  assert.equal(isAtlasPreviewEnabled({ protocol: "http:", hostname: "127.0.0.1", search: "" }), false);
  assert.equal(isAtlasPreviewEnabled({ protocol: "http:", hostname: "localhost", search: "?atlas=0" }), false);
  assert.equal(isAtlasPreviewEnabled({ protocol: "http:", hostname: "127.0.0.1", search: "?atlas=1" }), true);
  assert.equal(isAtlasPreviewEnabled({ protocol: "https:", hostname: "localhost", search: "?atlas=1" }), true);
  assert.equal(isAtlasPreviewEnabled({ protocol: "https:", hostname: "skilltrail-qa.theo-pezet.fr", search: "?atlas=1" }), false);
  assert.equal(isAtlasPreviewEnabled({ protocol: "https:", hostname: "academy.example.org", search: "?atlas=1" }), false);
  assert.equal(isAtlasPreviewEnabled({ protocol: "file:", hostname: "", search: "?atlas=1" }), false);
  assert.equal(isAtlasPreviewEnabled({ protocol: "http:", hostname: "127.0.0.1.evil.invalid", search: "?atlas=1" }), false);
  assert.equal(isAtlasPreviewEnabled(null), false);
});
