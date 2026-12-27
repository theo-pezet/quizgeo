// CSS that a beginner writes from good sense. Each line stays refused, the
// advice says what to write, and that is accepted by the same parser.
import assert from "node:assert/strict";
import test from "node:test";
import { parseCss } from "./css.mjs";
import { cssNameSlip, cssPropertySlip, cssSelectorSlip, cssValueSlip } from "./css-slips.mjs";

const said = (css) => parseCss(css).errors.map((e) => e.message).join("\n");
const LINES = [
  // [written, the advice, written as it says]
  ["text-align: middle", "text-align: center;", "text-align: center"],
  ["align-items: top", "align-items: flex-start;", "align-items: flex-start"],
  ["justify-content: middle", "justify-content: center;", "justify-content: center"],
  ["justify-content: left", "justify-content: flex-start;", "justify-content: flex-start"],
  ["flex-direction: vertical", "flex-direction: column;", "flex-direction: column"],
  ["display: center", "display: flex; and justify-content: center;", "display: flex; justify-content: center"],
  ["display: hidden", "display: none;", "display: none"],
  ["margin: center", "margin: 0 auto;", "margin: 0 auto"],
  ["font-style: bold", "font-weight: bold;", "font-weight: bold"],
  ["font-weight: strong", "font-weight: bold;", "font-weight: bold"],
  ["font-weight: 700px", "no unit", "font-weight: 700"],
  ["text-transform: upper", "text-transform: uppercase;", "text-transform: uppercase"],
  ["text-decoration: no", "text-decoration: none;", "text-decoration: none"],
  ["padding: 10px, 20px", "padding: 10px 20px;", "padding: 10px 20px"],
  ["border: 1px, solid, red", "border: 1px solid red;", "border: 1px solid red"],
  ["grid-template-columns: 1fr, 1fr", "grid-template-columns: 1fr 1fr;", "grid-template-columns: 1fr 1fr"],
  ["padding: -10px", "use a margin", "margin: -10px"],
  ["padding: 1px 2px 3px 4px 5px", "four values at most", "padding: 1px 2px 3px 4px"],
  ["padding-top: 10px 20px", "for one side", "padding-top: 10px"],
  ["font-size: 1,5rem", "1.5rem, not 1,5rem", "font-size: 1.5rem"],
  ["width: 50 %", "50%, not 50 %", "width: 50%"],
  ["font-size: 16 pixels", "the unit is px", "font-size: 16px"],
  ['color: "red"', "without quotes", "color: red"],
  ["color:: red", "one : is enough", "color: red"],
  ["background-color: light blue", "lightblue", "background-color: lightblue"],
  ["color: rouge", "Names are in English", "color: #246b59"],
  ["color: rgb(255, 0)", "three numbers", "color: rgb(36, 107, 89)"],
  ["font-color: red", "called color", "color: red"],
  ["text-size: 1rem", "called font-size", "font-size: 1rem"],
  ["rounded: 8px", "called border-radius", "border-radius: 8px"],
  ["z-index: 1", "valid CSS, but not part", ""],
  ["padding_top: 1rem", "padding-top", "padding-top: 1rem"],
  ["// note\n color: red", "between /* and */", "/* note */ color: red"],
];
for (const [line, words, right] of LINES)
  test(line.replace("\n", " "), () => {
    assert.ok(said(`p { ${line}; }`).includes(words), said(`p { ${line}; }`));
    assert.equal(said(`p { ${right}; }`), "");
  });

const RULES = [
  [". card { color: red }", "No space after the .", ".card { color: red }"],
  ["<p> { color: red }", "without < and >: p", "p { color: red }"],
  ["h1, p, { color: red }", "One comma too many", "h1, p { color: red }"],
  ["#1a { color: red }", "starts with a letter", "#a1 { color: red }"],
  ["a : hover { color: red }", "a:hover", "a:hover { color: red }"],
  ["// note\np { color: red }", "between /* and */", "/* note */\np { color: red }"],
  ["p { color: red; };", "Remove the ; after", "p { color: red; }"],
  ["@media min-width: 48rem { p { color: red } }", "in parentheses", "@media (min-width: 48rem) { p { color: red } }"],
  ["@media (min-width: 48) { p { color: red } }", "needs its unit", "@media (min-width: 48rem) { p { color: red } }"],
  ["@media (width > 600px) { p { color: red } }", "min-width for “at least”", "@media (min-width: 600px) { p { color: red } }"],
  ["@media screen and (min-width: 48rem) { p { color: red } }", "without “screen and”", "@media (min-width: 48rem) { p { color: red } }"],
];
for (const [css, words, right] of RULES)
  test(css.replace("\n", " "), () => {
    assert.ok(said(css).includes(words), said(css));
    assert.equal(said(right), "");
  });

test("silent when nothing is certain, even on the names of objects", () => {
  for (const [prop, value] of [["width", "blorp"], ["constructor", "red"], ["font-size", "toString"], ["text-align", "constructor"]]) assert.equal(cssValueSlip(prop, value), null);
  assert.equal(cssPropertySlip("constructor", () => true), null);
  assert.equal(cssNameSlip("constructor"), null);
  assert.equal(cssSelectorSlip("p + p"), null);
});
