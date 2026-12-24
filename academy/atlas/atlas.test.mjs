import test from "node:test";
import assert from "node:assert/strict";
import { ATLAS_LIMITS } from "./limits.mjs";
import { parseHtml, sanitizeHtml, removedTotal, documentLang, elements } from "./html.mjs";
import { parseCss, sanitizeCss, cssRemovedTotal, validateSelectorList, validateCssValue } from "./css.mjs";
import { renderPreviewDocument, PREVIEW_CSP } from "./render.mjs";
import { ATLAS_ACTIVITIES, ATLAS_CONTENT_VERSION, ATLAS_PROJECT, ATLAS_PROJECTS, ATLAS_WORK_ITEMS, ATLAS_SKILLS, ATLAS_MODULE_0, ATLAS_MODULE_1, ATLAS_MODULES, atlasWorkItem } from "./content.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";
import {
  ATLAS_STATE_SCHEMA,
  ATLAS_STATE_VERSION,
  ATLAS_BACKUP_FORMAT,
  ATLAS_BACKUP_VERSION,
  ATLAS_GLOBAL_V2_PROPOSAL,
  ATLAS_EVIDENCE_POLICY,
  createAtlasState,
  createAtlasAttempt,
  createAtlasHelpEvent,
  validateAtlasState,
  exportAtlasBackup,
  parseAtlasBackup,
  previewAtlasMerge,
  mergeAtlasBackup,
  evaluationRef,
  evidenceId,
  classifyAttempt,
  outcomeLabel,
  getReferential,
  creditedSkills,
} from "./contract.mjs";
import { FORMAT as GLOBAL_BACKUP_FORMAT, VERSION as GLOBAL_BACKUP_VERSION } from "../global-backup.mjs";

const NOW = "2026-12-18T12:00:00.000Z";

test("ATLAS content: two modules, 12 progressive activities, two projects, valid ids and skills", () => {
  assert.equal(ATLAS_CONTENT_VERSION, 2);
  assert.equal(ATLAS_MODULES.length, 2);
  assert.equal(ATLAS_ACTIVITIES.length, 12);
  assert.equal(ATLAS_PROJECT.kind, "project");
  assert.equal(ATLAS_PROJECTS.length, 2);
  assert.equal(ATLAS_PROJECTS[1].kind, "project");
  assert.equal(ATLAS_WORK_ITEMS.length, 14);
  assert.equal(ATLAS_MODULE_0.activityIds.length, 6);
  assert.equal(ATLAS_MODULE_1.activityIds.length, 6);
  assert.deepEqual(ATLAS_MODULES.map((m) => m.id), [ATLAS_MODULE_0.id, ATLAS_MODULE_1.id]);
  const ids = new Set();
  for (const item of ATLAS_WORK_ITEMS) {
    assert.match(item.id, /^atlas\.[a-z0-9-]+$/);
    assert.ok(!ids.has(item.id), "duplicate id " + item.id);
    ids.add(item.id);
    assert.ok(ATLAS_MODULES.some((m) => m.id === item.moduleId), "known module " + item.moduleId);
    assert.equal(item.version, 1);
    assert.ok(item.title && item.summary && item.brief);
    assert.ok(Array.isArray(item.tasks) && item.tasks.length >= 3);
    assert.equal(item.hints.length, 3);
    assert.ok(item.starterHtml && item.starterCss !== undefined);
    assert.ok(item.solutionHtml && item.solutionCss !== undefined);
    if (item.moduleId === ATLAS_MODULE_1.id) {
      assert.ok(item.explanation && item.explanation.length >= 40, item.id + " explanation");
      assert.ok(item.guidedExample && item.guidedExample.title && item.guidedExample.note && item.guidedExample.html && item.guidedExample.css, item.id + " guided example");
    }
    const skills = item.skills ?? [item.skill];
    for (const skill of skills) assert.ok(Object.hasOwn(ATLAS_SKILLS, skill), "unknown skill " + skill);
  }
  for (const module of ATLAS_MODULES) {
    const own = ATLAS_WORK_ITEMS.filter((item) => item.moduleId === module.id);
    assert.equal(own.length, 7);
    assert.ok(module.activityIds.every((id) => own.some((item) => item.id === id && item.kind === "activity")));
    assert.ok(own.some((item) => item.id === module.projectId && item.kind === "project"));
  }
  const module0Skills = ATLAS_ACTIVITIES.filter((a) => a.moduleId === ATLAS_MODULE_0.id).map((a) => a.skill);
  const module1Skills = ATLAS_ACTIVITIES.filter((a) => a.moduleId === ATLAS_MODULE_1.id).map((a) => a.skill);
  assert.equal(new Set(module0Skills).size, 6);
  assert.equal(new Set(module1Skills).size, 6);
  const htmlCssSkills = Object.keys(ATLAS_SKILLS).filter((skill) => !skill.startsWith("web.js-"));
  assert.equal(htmlCssSkills.length, 12);
  assert.deepEqual([...new Set([...module0Skills, ...module1Skills])].sort(), htmlCssSkills.sort());
  assert.equal(Object.keys(ATLAS_SKILLS).filter((skill) => skill.startsWith("web.js-")).length, 12, "six Module 2 + six Module 3 durable JavaScript skills");
  assert.deepEqual([...ATLAS_PROJECT.skills].sort(), [...module0Skills].sort());
  assert.deepEqual([...ATLAS_PROJECTS[1].skills].sort(), htmlCssSkills.sort());
});

test("deterministic evaluation: every starter fails, every solution passes, results are stable", () => {
  for (const item of ATLAS_WORK_ITEMS) {
    const starter = evaluateAtlasWork(item, { html: item.starterHtml, css: item.starterCss });
    assert.equal(starter.ok, false, item.id + " starter must fail");
    assert.ok(starter.passed < starter.total, item.id);
    assert.equal(starter.checks.find((c) => c.id === "safe-content")?.ok, true, item.id + " starter should be safe/supported");
    const solution = evaluateAtlasWork(item, { html: item.solutionHtml, css: item.solutionCss });
    assert.equal(solution.ok, true, `${item.id} solution: ${JSON.stringify(solution.checks.filter((c) => !c.ok), null, 2)}`);
    assert.equal(solution.passed, solution.total);
    assert.equal(solution.checks.find((c) => c.id === "safe-content")?.ok, true);
    assert.ok(solution.total >= (item.kind === "project" ? 13 : 4), `${item.id} checks count ${solution.total}`);
    const again = evaluateAtlasWork(item, { html: item.solutionHtml, css: item.solutionCss });
    assert.deepEqual(again.checks, solution.checks);
  }
  const byId = Object.fromEntries(ATLAS_WORK_ITEMS.map((item) => [item.id, item]));
  assert.equal(evaluateAtlasWork("atlas.html-headings", { html: byId["atlas.html-headings"].solutionHtml, css: "" }).ok, true);
  assert.throws(() => evaluateAtlasWork("atlas.missing", { html: "", css: "" }), /Unknown ATLAS work item/);
});

test("HTML parser is deterministic, reads document structure and sanitizes allowlisted markup only", () => {
  const source = `<!doctype html><html lang="en"><head><title>Page title</title><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><h1 id="title" class="hero big">Harbor &amp; Pine</h1><section id="about" aria-label="About us"><p>Hello <strong>world</strong></p></section></body></html>`;
  const parsed = parseHtml(source);
  assert.equal(parsed.doctype, "html");
  assert.equal(documentLang(parsed), "en");
  assert.equal(elements(parsed.root, "h1").length, 1);
  assert.equal(elements(parsed.root, "meta").length, 2);
  const safe = sanitizeHtml(source);
  assert.equal(removedTotal(safe.removed), 0);
  assert.equal(safe.lang, "en");
  assert.match(safe.html, /<h1 id="title" class="hero big">Harbor &amp; Pine<\/h1>/);
  assert.match(safe.html, /<section id="about" aria-label="About us">/);
  assert.doesNotMatch(safe.html, /<title|<meta|<head|<html/);
});

test("HTML sanitizer removes scripts, events, unsafe URLs, forms, embeds, images, SVG and styles", () => {
  const payload = `<!doctype html><html lang="en"><head><title>Evil</title><link rel="stylesheet" href="https://evil.invalid/a.css"><meta http-equiv="refresh" content="0;url=https://evil.invalid"></head><body onload="window.__x=1">
    <script>window.__script=1</script><script>var h='<h1>not real</h1>';</script>
    <style>body{background:url(https://evil.invalid/bg.png)}</style>
    <img src="https://evil.invalid/a.png" onerror="window.__x=1" alt="x">
    <svg onload="window.__x=1"><circle r="4"/></svg>
    <iframe src="https://evil.invalid/frame"></iframe>
    <object data="https://evil.invalid/x"></object><embed src="https://evil.invalid/y">
    <form action="https://evil.invalid/post"><input name="q"><button formaction="https://evil.invalid">Go</button><textarea>secret</textarea></form>
    <a href="https://evil.invalid/" onclick="window.__x=1">External</a>
    <a href="javascript:alert(1)">JS</a>
    <a href="data:text/html,<script>1</script>">Data</a>
    <a href="#safe" title="Keep" style="background:url(https://evil.invalid)">Internal</a>
    <section id="safe" class="card hero" aria-label="Summary" role="region" data-track="x" onmouseover="x">Visible <strong>text</strong></section>
    <img src="data:image/svg+xml,<svg onload=alert(1)>">
  </body></html>`;
  const safe = sanitizeHtml(payload);
  const out = safe.html;
  for (const forbidden of ["<script", "window.__script", "not real", "<style", "evil.invalid", "onload", "onerror", "onclick", "onmouseover", "<svg", "<iframe", "<object", "<embed", "<form", "<input", "<button", "<textarea", "<img", "javascript:", "data:", "style=", "data-track"]) {
    assert.ok(!out.includes(forbidden), "sanitized output must not include " + forbidden + ": " + out);
  }
  assert.match(out, /<a>External<\/a>/);
  assert.match(out, /<a>JS<\/a>/);
  assert.match(out, /<a>Data<\/a>/);
  assert.match(out, /<a href="#safe" title="Keep">Internal<\/a>/);
  assert.match(out, /<section id="safe" class="card hero" aria-label="Summary" role="region">Visible <strong>text<\/strong><\/section>/);
  assert.ok(safe.removed.eventAttributes >= 3);
  assert.ok(safe.removed.styleAttributes >= 1);
  assert.ok(safe.removed.unsafeUrls >= 3);
  assert.ok(safe.removed.tags.script >= 2);
  assert.ok(safe.removed.tags.svg >= 1);
  assert.ok(safe.removed.tags.iframe >= 1);
  assert.ok(safe.removed.tags.form >= 1);
  assert.ok(safe.removed.tags.img >= 2);
  // No raw tag/attribute text can escape through text or attribute serialization.
  const escaped = sanitizeHtml(`<p title="&quot; onmouseover=&quot;x">a &lt; b &amp;&amp; c &gt; d</p>`);
  assert.match(escaped.html, /^<p title="&quot; onmouseover=&quot;x">a &lt; b &amp;&amp; c &gt; d<\/p>$/);
});

test("HTML sanitizer drops dangerous raw-text subtrees even with tricky closing text and malformed markup", () => {
  for (const payload of [
    `<script>var x = "</div><img src=x onerror=alert(1)>"</script><p>ok</p>`,
    `<SCRIPT>window.x=1</SCRIPT><p>ok</p>`,
    `<svg><script>alert(1)</script><circle onload=alert(1) /></svg><p>ok</p>`,
    `<p>ok</p><iframe srcdoc="<script>alert(1)</script>"></iframe>`,
  ]) {
    const safe = sanitizeHtml(payload);
    assert.ok(!/script|onerror|onload|srcdoc|<img/i.test(safe.html), safe.html);
    assert.match(safe.html, /<p>ok<\/p>/);
  }
});

test("CSS parser and sanitizer keep only validated selectors/properties and block dangerous constructs", () => {
  const css = `/* comment */ @import url("https://evil.invalid/x.css");
@font-face { font-family: Evil; src: url("https://evil.invalid/f.woff2"); }
@media (prefers-color-scheme: dark) { body { color: red; } }
body { color: #20282b; background: url("https://evil.invalid/bg.png"); font-family: "Segoe UI", system-ui, sans-serif; margin: 0; }
.x { background-image: url(data:image/svg+xml,<svg/>); width: expression(alert(1)); behavior: url(x); color: red; }
a { color: rgb(1, 2, 3); padding: 12px 24px; text-decoration: none; }
p::before { content: "x"; }
a[href] { color: red; }
body { --x: #fff; }
.card { border: 1px solid #d6dde0; box-sizing: border-box; margins: 10px; }
`;
  const parsed = parseCss(css);
  const safe = sanitizeCss(parsed);
  assert.ok(!safe.includes("url("), safe);
  assert.ok(!safe.includes("@import") && !safe.includes("@font-face") && !safe.includes("@media"), safe);
  assert.ok(!safe.includes("expression") && !safe.includes("behavior") && !safe.includes("background-image"), safe);
  assert.ok(!safe.includes("p::before") && !safe.includes("a[href]") && !safe.includes("--x") && !safe.includes("margins"), safe);
  assert.match(safe, /body \{ color: #20282b; font-family: "Segoe UI", system-ui, sans-serif; margin: 0; \}/);
  assert.match(safe, /a \{ color: rgb\(1, 2, 3\); padding: 12px 24px; text-decoration: none; \}/);
  assert.match(safe, /\.card \{ border: 1px solid #d6dde0; box-sizing: border-box; \}/);
  assert.ok(parsed.removed.atRules.import >= 1 && parsed.removed.atRules["font-face"] >= 1 && parsed.removed.atRules.media >= 1);
  assert.ok(cssRemovedTotal(parsed.removed) > 0);
  assert.equal(validateSelectorList("body[onload]"), null);
  assert.equal(validateSelectorList("@media"), null);
  assert.equal(validateSelectorList("a::before"), null);
  assert.equal(validateCssValue("color", "url(https://evil.invalid)"), null);
  assert.equal(validateCssValue("color", "expression(1)"), null);
  assert.equal(validateCssValue("color", "javascript:alert(1)"), null);
  assert.equal(validateCssValue("background-color", "#246b59"), "#246b59");
});

test("resource limits apply to large or deeply repeated input without throwing", () => {
  const longHtml = "<p>" + "a".repeat(ATLAS_LIMITS.htmlChars + 50) + "</p>";
  const safe = sanitizeHtml(longHtml);
  assert.ok(safe.limitsExceeded.includes("htmlChars"));
  const manyNodes = "<div>".repeat(ATLAS_LIMITS.htmlNodes + 10) + "</div>".repeat(ATLAS_LIMITS.htmlNodes + 10);
  const nodes = sanitizeHtml(manyNodes);
  assert.ok(nodes.limitsExceeded.includes("htmlNodes"));
  const longCss = "body { color: red; }\n".repeat(ATLAS_LIMITS.cssRules + 20);
  const css = parseCss(longCss);
  assert.ok(css.limitsExceeded.includes("cssRules"));
  assert.ok(css.rules.length <= ATLAS_LIMITS.cssRules);
  const tooLongCss = ".x { color: red; }\n" + "/*" + "a".repeat(ATLAS_LIMITS.cssChars + 20) + "*/";
  assert.ok(parseCss(tooLongCss).limitsExceeded.includes("cssChars"));
  const huge = evaluateAtlasWork("atlas.html-document", { html: longHtml, css: longCss });
  assert.equal(huge.ok, false);
  assert.ok(huge.diagnostics.some((d) => d.code === "limits"));
});

test("safe preview document carries a strict CSP, sanitized body and no learner script", () => {
  const doc = renderPreviewDocument({
    html: `<html lang="fr"><body><script>window.__x=1</script><h1 onclick="x">Bonjour</h1><a href="https://evil.invalid">x</a></body></html>`,
    css: `body { color: #20282b; } h1 { font-size: 2rem; } @import url(https://evil.invalid/x.css);`,
  });
  assert.equal(PREVIEW_CSP, `default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src 'none'; font-src 'none'; media-src 'none'; object-src 'none'; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'`);
  assert.match(doc.srcdoc, /^<!doctype html>/);
  assert.match(doc.srcdoc, /Content-Security-Policy/);
  assert.match(doc.srcdoc, /script-src 'none'/);
  assert.match(doc.srcdoc, /<html lang="fr">/);
  assert.ok(!doc.srcdoc.includes("window.__x"));
  assert.ok(!doc.srcdoc.includes("onclick"));
  assert.ok(!doc.srcdoc.includes("evil.invalid"));
  assert.ok(!doc.srcdoc.includes("@import"));
  assert.match(doc.srcdoc, /<h1>Bonjour<\/h1>/);
});

test("evidence policy distinguishes independent success from help and keeps evaluation references", () => {
  assert.equal(ATLAS_EVIDENCE_POLICY.id, "atlas@1");
  assert.equal(evaluationRef("atlas.html-document", 1), "atlas:atlas.html-document@1");
  assert.equal(evidenceId("atlas.html-document", 1, "abc"), "atlas:atlas.html-document@1:abc");
  assert.equal(classifyAttempt({ passed: true, helpEventIds: [] }), "independent");
  assert.equal(classifyAttempt({ passed: true, helpEventIds: ["h1"] }), "with-help");
  assert.equal(classifyAttempt({ passed: false, helpEventIds: ["h1"] }), "not-yet");
  assert.equal(outcomeLabel("independent"), "Solved on your own");
  assert.equal(outcomeLabel("with-help"), "Solved with guidance");
  assert.equal(outcomeLabel("nope"), "Not yet complete");
  const ref = getReferential("atlas.html-document", 1);
  const fullChecks = ref.checks.map((id) => ({ id, ok: true }));
  assert.ok(fullChecks.length >= 8);
  const independent = createAtlasAttempt({ id: "a1", activityId: "atlas.html-document", passed: true, checks: fullChecks, helpEventIds: [], at: NOW });
  assert.equal(independent.outcome, "independent");
  assert.equal(independent.evaluationRef, "atlas:atlas.html-document@1");
  const helped = createAtlasAttempt({ id: "a2", activityId: "atlas.html-document", passed: true, checks: fullChecks, helpEventIds: ["h1"], at: NOW });
  assert.equal(helped.outcome, "with-help");
});

test("ATLAS native schema: validation, round-trip, additive idempotent merge and conflicts kept current", () => {
  assert.equal(ATLAS_STATE_SCHEMA, "skilltrail.atlas");
  assert.equal(ATLAS_STATE_VERSION, 2);
  assert.equal(ATLAS_BACKUP_FORMAT, "skilltrail.atlas.backup");
  assert.equal(ATLAS_BACKUP_VERSION, 2);
  assert.equal(GLOBAL_BACKUP_FORMAT, "skilltrail.academy.global-backup");
  assert.equal(GLOBAL_BACKUP_VERSION, 1);
  assert.equal(ATLAS_GLOBAL_V2_PROPOSAL.version, 2);
  assert.deepEqual([...ATLAS_GLOBAL_V2_PROPOSAL.v1Sections], ["finance", "python", "preferences"]);

  const state = createAtlasState();
  const ref = getReferential("atlas.html-document", 1);
  const fullChecks = ref.checks.map((id) => ({ id, ok: true }));
  const help = createAtlasHelpEvent({ id: "h1", activityId: "atlas.html-document", version: 1, index: 1, at: NOW });
  const attempt = createAtlasAttempt({ id: "a1", activityId: "atlas.html-document", version: 1, passed: true, checks: fullChecks, helpEventIds: ["h1"], at: NOW });
  state.helpEvents.push(help);
  state.attempts.push(attempt);
  state.drafts["atlas.html-document"] = { html: "<h1>x</h1>", css: "", updatedAt: NOW };
  assert.equal(validateAtlasState(state), true);
  const backup = exportAtlasBackup(state, NOW);
  assert.equal(backup.format, ATLAS_BACKUP_FORMAT);
  assert.equal(backup.version, 2);
  assert.ok(backup.data.javascript && backup.data.javascript.schema === "skilltrail.atlas.javascript");
  assert.deepEqual(parseAtlasBackup(backup), backup);

  const empty = createAtlasState();
  const first = mergeAtlasBackup(empty, backup);
  assert.equal(first.report.totals.added, 3);
  assert.equal(first.state.attempts.length, 1);
  const second = mergeAtlasBackup(first.state, backup);
  assert.equal(second.report.totals.added, 0);
  assert.equal(second.report.totals.duplicates, 3);
  assert.deepEqual(second.state, first.state);

  const changed = createAtlasState();
  const failedChecks = fullChecks.map((c, index) => (index === 0 ? { ...c, ok: false } : c));
  const otherAttempt = createAtlasAttempt({ id: "a1", activityId: "atlas.html-document", version: 1, passed: false, checks: failedChecks, helpEventIds: [], at: NOW });
  changed.attempts.push(otherAttempt);
  changed.drafts["atlas.html-document"] = { html: "<p>changed</p>", css: "", updatedAt: NOW };
  const preview = previewAtlasMerge(changed, backup);
  assert.equal(preview.attempts.conflicts, 1);
  assert.equal(preview.drafts.conflicts, 1);
  assert.equal(preview.helpEvents.added, 1);
  const merged = mergeAtlasBackup(changed, backup);
  assert.equal(merged.state.attempts[0].passed, false, "conflict keeps current attempt");
  assert.equal(merged.state.drafts["atlas.html-document"].html, "<p>changed</p>", "draft conflict keeps current");
  assert.equal(merged.state.helpEvents.length, 1);
  assert.deepEqual(creditedSkills(state), {
    "web.html-structure.apply": { independent: false, withHelp: true, attempts: 1 },
  });
  assert.throws(() => validateAtlasState({ ...state, version: 3 }), /unsupported version/);
  assert.throws(() => validateAtlasState({ ...state, attempts: [attempt, attempt] }), /duplicate attempt id/);
  assert.throws(() => validateAtlasState({ ...state, attempts: [{ ...attempt, outcome: "independent" }] }), /contradicts/);
  assert.throws(() => validateAtlasState({ ...state, drafts: { x: { html: "a", css: "", updatedAt: "bad" } } }), /draft date/);
  assert.throws(() => parseAtlasBackup({ ...backup, version: 3 }), /unsupported version/);
  assert.throws(() => parseAtlasBackup({ ...backup, data: { ...state, schema: "other" } }), /schema/);
});

test("content lookup and module descriptor helpers are coherent", () => {
  assert.equal(atlasWorkItem("atlas.company-page").kind, "project");
  assert.equal(atlasWorkItem("atlas.storefront-collection").kind, "project");
  assert.equal(atlasWorkItem("missing"), null);
  assert.ok(ATLAS_MODULE_0.activityIds.every((id) => ATLAS_ACTIVITIES.some((a) => a.id === id)));
  assert.ok(ATLAS_MODULE_1.activityIds.every((id) => ATLAS_ACTIVITIES.some((a) => a.id === id)));
});
