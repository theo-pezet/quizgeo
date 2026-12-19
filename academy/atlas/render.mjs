// Safe preview document for ATLAS. The learner's HTML and CSS are parsed and
// re-serialized by the allowlist sanitizers, then wrapped in a document whose
// own CSP forbids scripts, network, images, fonts and forms. The iframe that
// displays it is additionally sandboxed with an empty sandbox attribute.
import { sanitizeHtml, escapeAttr } from "./html.mjs";
import { parseCss, sanitizeCss } from "./css.mjs";

export const PREVIEW_CSP =
  "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src 'none'; font-src 'none'; media-src 'none'; object-src 'none'; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";

const BASE_PREVIEW_CSS = `html, body { margin: 0; }
body { padding: 16px; color: #20282b; background: #ffffff; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; line-height: 1.5; }`;

export function renderPreviewDocument({ html = "", css = "" } = {}) {
  const safeHtml = sanitizeHtml(html);
  const parsedCss = parseCss(css);
  const safeCss = sanitizeCss(parsedCss);
  const lang = safeHtml.lang ?? "en";
  // Shared wrapper representation: the preview renders the same allowlisted
  // html/body attributes (class, id, title, dir, role, aria-*, ...) that the
  // sanitizer accepted and the deterministic checks evaluated. Unsafe or
  // unsupported wrapper attributes were rejected and counted by sanitizeHtml.
  const htmlAttrText =
    ` lang="${escapeAttr(lang)}"` +
    (safeHtml.htmlAttrs ?? [])
      .filter(([name]) => name !== "lang")
      .map(([name, value]) => ` ${name}="${escapeAttr(value)}"`)
      .join("");
  const bodyAttrText = (safeHtml.bodyAttrs ?? [])
    .map(([name, value]) => ` ${name}="${escapeAttr(value)}"`)
    .join("");
  const srcdoc = `<!doctype html>
<html${htmlAttrText}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${escapeAttr(PREVIEW_CSP)}">
<title>ATLAS preview</title>
<style>${BASE_PREVIEW_CSS}
${safeCss}</style>
</head>
<body${bodyAttrText}>${safeHtml.html}</body>
</html>`;
  return { srcdoc, safeHtml, parsedCss, safeCss };
}
