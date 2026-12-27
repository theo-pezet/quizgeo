// Deterministic evaluation of an ATLAS Module 0 work item. Pure function of
// the submitted HTML/CSS text and the work item definition: no DOM, no
// storage, no network, safe to run in Node and in the browser.

import { ATLAS_RENDER_TAGS, elements, sanitizeHtml, removedTotal } from "./html.mjs";
import { parseCss, sanitizeCss, cssRemovedTotal } from "./css.mjs";
import { checksForWork, createStyleEngine, ATLAS_STATIC_VIEWPORTS } from "./checks.mjs";
import { atlasWorkItem } from "./content.mjs";
import { cssNoEffect } from "./css-no-effect.mjs";
import { sourceNotes } from "./page-engine.mjs";

function describeRemoved(removed) {
  const parts = [];
  for (const [tag, count] of Object.entries(removed.tags ?? {})) parts.push(`<${tag}> x${count}`);
  for (const [attr, count] of Object.entries(removed.attributes ?? {})) parts.push(`${attr} attribute x${count}`);
  if (removed.eventAttributes) parts.push(`event attributes x${removed.eventAttributes}`);
  if (removed.styleAttributes) parts.push(`inline style attributes x${removed.styleAttributes}`);
  if (removed.unsafeUrls) parts.push(`links outside the page x${removed.unsafeUrls}`);
  if (removed.limits) parts.push(`items over the size limit x${removed.limits}`);
  return parts;
}

function describeCssRemoved(removed) {
  const parts = [];
  for (const [name, count] of Object.entries(removed.atRules ?? {})) parts.push(`@${name} x${count}`);
  if (removed.selectors) parts.push(`unsupported selectors x${removed.selectors}`);
  if (removed.unknownProperties) parts.push(`unsupported properties x${removed.unknownProperties}`);
  if (removed.unsafeValues) parts.push(`unsafe or invalid values x${removed.unsafeValues}`);
  if (removed.malformed) parts.push(`malformed CSS pieces x${removed.malformed}`);
  if (removed.limits) parts.push(`CSS items over the size limit x${removed.limits}`);
  return parts;
}

// The same page, read by css-no-effect.mjs.
function sheetOf(parsed, css) {
  const engines = new Map();
  const at = (width) => engines.get(width) ?? engines.set(width, createStyleEngine(parsed, css, { viewportWidth: width })).get(width);
  const tags = elements(parsed.root).filter((el) => !["head", "title", "meta"].includes(el.tag));
  return {
    rules: css.rules, tags,
    parent: (el) => at(900).parentMap.get(el) ?? null,
    hits: (selector) => tags.filter((el) => at(900).matchesSelector(el, selector.replace(/:(?:hover|focus)/g, ""))),
    value: (el, prop, width) => at(width).value(el, prop),
    from: (el, prop, width) => { const e = at(width).entries(el)[prop]; return e && [css.rules[Math.floor(e.order / 1000)]]; },
  };
}
const startSheet = (work) => (typeof work.starterHtml === "string" ? sheetOf(sanitizeHtml(work.starterHtml).parsed, parseCss(work.starterCss ?? "")) : null);

export function evaluateAtlasWork(workOrId, { html = "", css = "" } = {}) {
  const work = typeof workOrId === "string" ? atlasWorkItem(workOrId) : workOrId;
  if (!work) throw Error("Unknown ATLAS work item.");
  const safe = sanitizeHtml(typeof html === "string" ? html : "");
  const parsedCss = parseCss(typeof css === "string" ? css : "");
  const limitsExceeded = [...new Set([...(safe.limitsExceeded ?? []), ...(parsedCss.limitsExceeded ?? [])])];
  const htmlRemoved = removedTotal(safe.removed);
  const cssRemoved = cssRemovedTotal(parsedCss.removed);
  const diagnostics = [];
  if (limitsExceeded.length) {
    diagnostics.push({ code: "limits", message: "The code is longer than this exercise accepts, and the end was ignored: " + limitsExceeded.join(", ") + "." });
  }
  if (htmlRemoved) {
    const parts = describeRemoved(safe.removed);
    diagnostics.push({
      code: "html-removed",
      message: "Unsupported or unsafe HTML was removed from the page: " + (parts.join(", ") || "unsupported content") + ". These exercises use text, structure tags, classes, ids and links to a place in the page such as #contact. Images, forms, scripts, style attributes and links to other sites are valid elsewhere, but not part of this course.",
    });
  }
  // The line and the cause, for a tag that is not closed or not a tag.
  for (const message of sourceNotes(html, ATLAS_RENDER_TAGS)) diagnostics.push({ code: "html-note", message });
  if (cssRemoved || parsedCss.errors.length) {
    const parts = describeCssRemoved(parsedCss.removed);
    diagnostics.push({
      code: "css-removed",
      message: "Some CSS was ignored" + (parts.length ? ": " + parts.join(", ") : "") + ". What to write instead:",
    });
  }
  for (const err of parsedCss.errors.slice(0, 4)) {
    if (diagnostics.some((d) => d.message.includes(err.message))) continue;
    diagnostics.push({ code: err.code, message: err.message });
  }
  const engineCache = new Map();
  const engineAt = (viewportWidth) => {
    if (!engineCache.has(viewportWidth)) {
      engineCache.set(viewportWidth, createStyleEngine(safe.parsed, parsedCss, { viewportWidth }));
    }
    return engineCache.get(viewportWidth);
  };
  const engines = [engineAt(ATLAS_STATIC_VIEWPORTS.mobile), engineAt(ATLAS_STATIC_VIEWPORTS.desktop)];
  const engine = engineAt(ATLAS_STATIC_VIEWPORTS.desktop);
  const context = { parsed: safe.parsed, css: parsedCss, html: safe.html, lang: safe.lang, engine, engineAt, engines, viewports: ATLAS_STATIC_VIEWPORTS };
  const checks = checksForWork(work.id).map((definition) => {
    const outcome = definition.test(context);
    const ok = outcome === true;
    return {
      id: definition.id,
      label: definition.label,
      ok,
      message: ok ? "Pass" : typeof outcome === "string" ? outcome : "This check did not pass yet.",
    };
  });
  const safeOk = limitsExceeded.length === 0 && htmlRemoved === 0 && cssRemoved === 0 && parsedCss.errors.length === 0;
  checks.push({
    id: "safe-content",
    label: "Safe, supported HTML and CSS",
    ok: safeOk,
    message: safeOk ? "Pass" : "Part of your code was left out. The notes under this list say what, and what to write instead.",
  });
  const passed = checks.filter((c) => c.ok).length;
  // Right CSS that changes nothing: told when a check fails and nothing else explains it.
  if (safeOk && passed < checks.length && !diagnostics.length)
    for (const message of cssNoEffect(sheetOf(safe.parsed, parsedCss), startSheet(work))) diagnostics.push({ code: "css-note", message });
  return {
    ok: passed === checks.length,
    passed,
    total: checks.length,
    checks,
    diagnostics,
    safeCss: sanitizeCss(parsedCss),
    limitsExceeded,
  };
}
