// Pages with rules drawn at random, and what each corrector reads in them.
// Printed as JSON for test_atlas_page_styles.py, which asks a real browser the
// same question. Not shipped.
import { createStyleEngine } from "../atlas/checks.mjs";
import { ATLAS_WORK_ITEMS } from "../atlas/content.mjs";
import { elements } from "../atlas/html.mjs";
import { PAGE_ITEMS } from "../atlas/page-curriculum.mjs";
import { BASE, paint, readPage, solidColor } from "../atlas/page-engine.mjs";
import { renderPreviewDocument } from "../atlas/render.mjs";
import { START_ITEMS } from "../atlas/start-curriculum.mjs";

let seed = 9;
const pick = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return Math.floor((seed / 4294967296) * n); }; // imul: a plain product loses its last bits and soon repeats itself
const some = (list) => list[pick(list.length)];
const sheet = (selectors, declarations, media) => Array.from({ length: 1 + pick(7) }, () => {
  const rule = `${some(selectors)} { ${Array.from({ length: 1 + pick(4) }, () => some(declarations)).join("; ")}; }`;
  return pick(5) ? rule : `@media ${some(media)} { ${rule} }`;
}).join("\n");
const BOTH = ["*", "p", "a", "div", "h1", "h2", "main p", "main > *", "section > h2", "body p", "body", "body > *", "div p, h2", "html"];
const PLAIN = ["color: red", "background-color: #eee", "background-color: transparent", "font-size: 1.2em", "font-weight: bold", "width: 100%", "max-width: 20rem", "text-align: right"];
const DOCUMENT = new Set(["html", "head", "title", "meta"]);
const out = { widths: [375, 900], modules01: [], pages: [] };

const BOXES = ["border: 2px solid red", "border-color: blue", "border-width: 4px 2px", "border-style: dashed", "border-top: 1px dashed green", "border: none", "padding: 4px 8px", "padding-left: 20px", "margin: 0 auto", "margin-top: 12px", "margin: -4px", "display: flex", "display: grid", "gap: 8px", "color: currentColor"];
for (const item of ATLAS_WORK_ITEMS) for (let k = 0; k < 8; k++) {
  const { id } = item, solution = item.solution ?? { html: item.solutionHtml, css: item.solutionCss };
  const extra = k ? sheet([...BOTH, "header", "li", "nav a", "ul li", "header > h1, header h1", "body > main > section"], [...PLAIN, ...BOXES], ["(max-width: 600px)", "(min-width: 600px)", "(min-width: 48rem)"]) : "";
  const { srcdoc, safeHtml, parsedCss } = renderPreviewDocument({ html: solution.html, css: k % 2 ? `${solution.css ?? ""}\n${extra}` : `${extra}\n${solution.css ?? ""}` });
  const all = elements(safeHtml.parsed.root).filter((e) => !DOCUMENT.has(e.tag));
  out.modules01.push({ id, html: srcdoc, tags: all.map((e) => e.tag), read: out.widths.map((viewportWidth) => {
    const engine = createStyleEngine(safeHtml.parsed, parsedCss, { viewportWidth });
    // From the weakest declaration to the strongest, as the browser applies them.
    return all.map((e) => Object.entries(engine.entries(e)).sort(([, a], [, b]) => { for (const key of Object.keys(a.spec)) if (a.spec[key] !== b.spec[key]) return a.spec[key] - b.spec[key]; return a.order - b.order; }).map(([name, { value }]) => [name, value]));
  }) });
}

// With named colours, each page is read for the day and for the night.
for (const { id, solution, themes } of [...START_ITEMS, ...PAGE_ITEMS]) for (const scheme of themes ? ["light", "dark"] : [null]) for (let k = 0; k < 10; k++) {
  const extra = k ? sheet([...BOTH, "button", "input", "label", "td", "th", "p:first-child", "li:last-child", "tr:nth-child(even)", "tr:nth-child(odd) td", "[id]", "a[href]", "input:required", "button:disabled", "*:first-child"], [...PLAIN, "background: hsl(200, 50%, 40%)", "color: #246", "min-height: 44px", "opacity: 0.5"], ["(max-width: 600px)"]) : "";
  const code = `<style>\n${extra}\n</style>\n${solution}`, page = readPage(code, { scheme });
  if (page.problems.length) throw Error(`${id}: ${page.problems[0]}\n${extra}`);
  const all = page.nodes.flatMap((n) => elements(n)).filter((e) => !DOCUMENT.has(e.tag));
  out.pages.push({ id, scheme: scheme ?? "light", html: `<!doctype html><style>${BASE}</style>${code.replace(/src="[^"]*"/g, "")}`, tags: all.map((e) => e.tag), read: out.widths.map((width) => all.map((e) => {
    const { color, background } = paint(page, e, [], width);
    return { own: Object.entries(page.style(e, [], width)).filter(([name]) => !/^(border|outline|padding|margin|color|background)/.test(name)), color: solidColor(color), background: solidColor(background) };
  })) });
}
console.log(JSON.stringify(out));
