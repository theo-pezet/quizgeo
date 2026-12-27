// “Download my page”: what the learner built, as the files of a real page that
// opens in any browser without Academy. Pure functions, only text in, text out:
// nothing of the learner's code is run or changed here.
import { STYLE } from "./forms-preview.mjs";
import { formsPageSource } from "./forms-curriculum.mjs";
import { formsHasKeys } from "./forms-protocol.mjs";
import { ATLAS_JS_DOM_CSS, ATLAS_JS_DOM_HTML } from "./js-dom-curriculum.mjs";
import { SHOP_PICTURES } from "./page-pictures.mjs";
import { BASE } from "./page-engine.mjs";

const plain = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const page = (title, body, script = "") => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${plain(title)}</title>
${LINK}
</head>
<body>
${body.trim()}
${script}</body>
</html>
`;
const LOOK = "/* The plain look that Academy gives to every page. :where( ) lets each of your own rules win. */\n";
const PLAIN = BASE.replace(/\n:where\(a\[data-outside\]\).*$/m, ""); // a mark of the preview
const YOURS = "\n\n/* Your CSS. */\n";
const picture = (name) => decodeURIComponent(SHOP_PICTURES[name].uri.slice(SHOP_PICTURES[name].uri.indexOf(",") + 1));

function readme(title, at, yours, given) {
  return `${title}

A page made in Skilltrail Academy (ATLAS), as it was on ${at.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.

Open index.html in a browser. Nothing else is needed, and nothing is sent.

You wrote: ${yours}
Given by the exercise: ${given}

The shop, its products and its customers are invented. If you show this page
to someone, say which part you wrote.
`;
}

const look = (keys) => STYLE.trim().replace(":host {", "body { margin: 0;").replace(".page {", "main {").replace(/^\.access :focus.*$/m, (rule) => (keys ? rule.replace(".access ", "") : "")).trimEnd() + "\n";
const LINK = '<link rel="stylesheet" href="style.css">';
const SCRIPT = '<script src="script.js"></script>\n';

// An exercise with JavaScript: the page is given, the code is the learner's. The
// shop's code follows in the same file, as in Academy, because the learner's code
// may call it from its first line.
function scriptFiles(item, code) {
  const shop = item.harness?.(item.given);
  return {
    files: [
      ["index.html", page(item.title, formsPageSource(item.document), SCRIPT)],
      ["style.css", LOOK + look(formsHasKeys(item.document.contract))],
      ["script.js", code.trimEnd() + "\n" + (shop ? `\n// ---- The shop's code: given by the exercise, not written by you ----\n${shop.trimEnd()}\n` : "")],
    ],
    yours: `script.js${shop ? ", down to the line “The shop's code”" : ""}.`,
    given: `index.html, style.css${shop ? " and the end of script.js. There is no real server: the shop's code plays its part" : ""}.`,
  };
}

// Module 3: one page for every activity.
function lessonFiles(code) {
  const html = ATLAS_JS_DOM_HTML.replace("  </head>", `    ${LINK}\n  </head>`).replace("  </body>", `    ${SCRIPT}  </body>`);
  return { files: [["index.html", html], ["style.css", ATLAS_JS_DOM_CSS.trim() + "\n"], ["script.js", code.trimEnd() + "\n"]], yours: "script.js.", given: "index.html and style.css." };
}

// The learner wrote the page itself: a <style> at the top, then the body.
function pageFiles(item, code) {
  const [, css, body] = /^\s*<style[^>]*>([\s\S]*?)<\/style>([\s\S]*)$/i.exec(code) ?? [null, "", code];
  const pictures = Object.keys(SHOP_PICTURES).filter((name) => code.includes(name));
  if (/<\/head\s*>/i.test(code)) { // a whole document: it already has its first lines
    const all = documentFiles(item, { html: code, css: "" });
    return { ...all, files: [...all.files, ...pictures.map((name) => [name, picture(name)])], yours: "the page in index.html." };
  }
  return {
    files: [["index.html", page(item.title, body)], ["style.css", LOOK + PLAIN + YOURS + css.trim() + "\n"], ...pictures.map((name) => [name, picture(name)])],
    yours: "the page in index.html, and your part of style.css.",
    given: `the first lines of index.html and of style.css${pictures.length ? ", and the pictures" : ""}.`,
  };
}

// Modules 0 and 1: a whole document and its CSS, in two editors.
function documentFiles(item, { html, css }) {
  const linked = /<\/head\s*>/i.test(html) ? html.replace(/([ \t]*)(<\/head\s*>)/i, (_, pad, end) => `${pad && pad + "  "}${LINK}\n${pad}${end}`) : null;
  return {
    files: [["index.html", linked ?? page(item.title, html)], ["style.css", LOOK + PLAIN + YOURS + css.trim() + "\n"]],
    yours: "index.html, and your part of style.css.",
    given: `the first lines of style.css, and ${linked ? "the line of index.html that loads it" : "the first lines of index.html"}.`,
  };
}

// Module 2 has functions and no page, Git has commands.
const inModule3 = (item) => item.id.startsWith("atlas.js-dom-");
export const canTakeAway = (item) => item.language !== "git" && (inModule3(item) || !item.id.startsWith("atlas.js-"));
export const takeAwayHtml = '<div class="actions"><button class="btn small" type="button" data-action="atlas-take-page">Download this page (.zip)</button></div><p class="tiny muted">The files of a real page, with your code as it is now. Open index.html in a browser: it works without Academy.</p>';
export function takeAway(item, code, at = new Date()) {
  const { files, yours, given } = typeof code === "object" ? documentFiles(item, code) : inModule3(item) ? lessonFiles(code) : item.document ? scriptFiles(item, code) : pageFiles(item, code);
  const name = item.id.replace(/^atlas\.(forms-)?/, "");
  return { name: `${name}.zip`, files: [...files, ["README.txt", readme(item.title, at, yours, given)]].map(([file, text]) => [`${name}/${file}`, text]) };
}
