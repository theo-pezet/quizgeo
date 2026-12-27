// A finger that stays on the space bar must not freeze the page. Each reader
// gets a text made to be slow, and must answer at once. Four of them took more
// than six seconds before.
import test from "node:test";
import assert from "node:assert/strict";
import { parseCss } from "./atlas/css.mjs";
import { jsLogicSlip } from "./atlas/js-logic-slips.mjs";
import { themed } from "./atlas/page-themes.mjs";
import { failureHtml } from "./python/check-help.mjs";
import { logicSlip } from "./python/logic-slips.mjs";

const tabs = "\t".repeat(4000);
const quick = (name, run) => { const from = performance.now(); const out = run(); assert.ok(performance.now() - from < 1000, `${name}: ${Math.round(performance.now() - from)} ms`); return out; };

test("a very long line of spaces does not freeze the readers", () => {
  quick("css, no brace", () => parseCss(`a${tabs}-:${tabs}`));
  quick("css, a rule", () => parseCss(`h2 a${tabs}b${tabs}c { color: red; }`));
  quick("css, a media", () => parseCss(`@media (min-width:${tabs}${tabs}: { p { color: red; } }`));
  quick("css, a name", () => themed(`p { color: var(--a,${tabs}${tabs} }`, "dark"));
  quick("python, a loop", () => logicSlip(`out = []\nfor ${tabs}x${tabs}y:\n    n = x\nout.append(n)\n`));
  quick("javascript, a loop", () => jsLogicSlip(`for (let i = 0; ${"$".repeat(3000)}<e.length${tabs}<1.length; i++) { x(); }`));
});

test("a long message of a check is read at once, and still well", () => {
  const plain = (text) => text.replace(/</g, "&lt;");
  quick("a check", () => failureHtml(plain, `This must be true: a == b\n${"note is: it is: fine\n".repeat(26)}end`, "", "test_a"));
  const html = failureHtml(plain, "This must be true: a == b\na is: 1 is: 2\nb is: 3\nFirst difference: 1, not 3", "", "test_a");
  assert.match(html, /<code>a<\/code> is <code>1 is: 2<\/code>/);
  assert.match(html, /First difference: <code>1, not 3/);
});
