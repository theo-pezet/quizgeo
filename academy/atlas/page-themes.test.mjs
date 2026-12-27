// Named colours and the night version: what is rewritten, what is refused, and
// that nothing reaches the preview without the filter of the course.
import assert from "node:assert/strict";
import test from "node:test";
import { getFormsItem, FORMS_ALL_ITEMS } from "./forms-curriculum.mjs";
import { pagePreview, readPage, readThemes } from "./page-engine.mjs";
import { THEME_LIMITS, themed } from "./page-themes.mjs";

const page = (css) => `<style>${css}</style><p class="a">Hello</p>`;
const color = (css, scheme = "light") => { const p = readPage(page(css), { scheme }); return p.style(p.all("p")[0]).color; };
const problem = (css) => readThemes(page(css)).problems[0] ?? "";

test("a name becomes its value, wherever it is written", () => {
  assert.equal(color(":root { --x: #123456; } p { color: var(--x); }"), "#123456");
  assert.equal(color("p { color: var(--x); } :root { --x: #123456 }"), "#123456");
  assert.equal(color(":root { --y: #123456; --x: var(--y); } p { color: var( --x ); }"), "#123456");
  assert.equal(color("p { color: var(--none, #123456); }"), "#123456");
  assert.equal(color("p { color: var(--none, rgb(1, 2, 3)); }"), "rgb(1, 2, 3)");
  assert.equal(color(":root { --r: 1; } p { color: rgb(var(--r), 2, 3); }"), "rgb(1, 2, 3)");
  assert.equal(color(":root { --x: #111111; --x: #222222; } p { color: var(--x); }"), "#222222", "the last one wins");
  assert.equal(color("html { --Ab: #123456; } p { color: var(--Ab); }"), "#123456");
  const wide = readPage(page(":root { --x: 9px; } @media (min-width: 600px) { p { padding: var(--x); } }"), { scheme: "light" });
  assert.deepEqual([320, 900].map((w) => wide.style(wide.all("p")[0], [], w).padding), [undefined, "9px"]);
});

test("the night changes the names, in the order of the page", () => {
  const css = ":root { --x: #111111; } @media (prefers-color-scheme: dark) { :root { --x: #eeeeee; } } p { color: var(--x); }";
  assert.deepEqual([color(css), color(css, "dark")], ["#111111", "#eeeeee"]);
  const before = "@media (prefers-color-scheme:dark) { :root { --x: #eeeeee; } } :root { --x: #111111; } p { color: var(--x); }";
  assert.deepEqual([color(before), color(before, "dark")], ["#111111", "#111111"]);
  const rule = "p { color: #111111; } @media (prefers-color-scheme: dark) { p { color: #eeeeee; } }";
  assert.deepEqual([color(rule), color(rule, "dark")], ["#111111", "#eeeeee"]);
});

test("each mistake is said in words", () => {
  for (const [css, words] of [
    [":root { --brand: #111111; } p { color: var(--brnad); }", /--brnad is used.*Did you mean --brand\?/],
    [":root { --brand: #111111; } p { color: var(brand); }", /two dashes. Write var\(--brand\)/],
    ["p { --x: #111111; color: var(--x); }", /all the names are in :root/],
    [":root { —brand: #111111; }", /dashes of --brand have become one long dash/],
    [":root { --brand: #111111; } p { color: var(–brand); }", /one long dash/],
    [":root { --1: #111111; }", /is not a name/],
    [":root { --x: ; }", /needs a simple value/],
    [":root { --a: var(--b); --b: var(--a); } p { color: var(--a); }", /round in a circle/],
    [":root { --x: #111111; } p { color: var(--x; }", /var\( is not closed/],
    ["@media (min-width: 600px) { :root { --x: #111111; } }", /width of the screen/],
    [":root { color-scheme: day night; }", /color-scheme: day night is not known/],
    ["@media (prefers-color-scheme: dark) { @media (prefers-color-scheme: dark) { p { color: red; } } }", /inside another/],
    ["@media (prefers-color-scheme: night) { p { color: red; } }", /@media condition was ignored/],
    [":root { --x: #111111;", /closing } is missing/],
    [":root { --x: 12; } p { color: var(--x); }", /color: 12.*refused/],
  ]) assert.match(problem(css), words, css);
});

test("nothing that was refused before can come in through a name", () => {
  const hostile = [
    ":root { --x: url(https://example.org/a.png); } p { background: var(--x); }", ":root { --x: expression(alert(1)); } p { color: var(--x); }", "p { color: var(--x, url(//example.org)); }",
    ":root { --x: red } </style><script>alert(1)</script>; } p { color: var(--x); }", ":root { --x: \"</style><b>\"; } p { color: var(--x); }", ":root { --x: \\75rl(a); } p { background: var(--x); }",
    ":root { --a: ur; --b: l(https://example.org); } p { background: var(--a)var(--b); }", ":root { --x: @import 'https://example.org'; } p { color: var(--x); }", ":root { --p: position; } p { var(--p): fixed; }",
    ":root { --s: fixed; } p { position: var(--s); }", ":root { --x: 1px; } p { behavior: var(--x); -moz-binding: var(--x); }", "@import url(https://example.org/x.css); :root { --x: red; }",
  ];
  for (const css of hostile) for (const scheme of ["light", "dark"]) {
    const styles = /<style>([\s\S]*?)<\/style>/.exec(pagePreview(page(css), { scheme }))[1], own = styles.split("text-decoration: underline; }").at(-1);
    assert.doesNotMatch(own, /url|example|expression|script|import|position|behavior|binding|var\(|--|\\/i, css);
    assert.notDeepEqual(readThemes(page(css)).problems, [], css);
  }
});

test("the size stays under control", () => {
  const many = `:root { ${Array.from({ length: 60 }, (_, i) => `--n${i}: #111111;`).join(" ")} }`;
  assert.equal(themed(many, "light").names.size, THEME_LIMITS.names);
  assert.match(themed(many, "light").problems[0], /more than 40/);
  const bomb = `:root { --a0: 1px; ${Array.from({ length: 30 }, (_, i) => `--a${i + 1}: ${`var(--a${i}) `.repeat(9)};`).join(" ")} } p { padding: var(--a30); }`;
  const start = performance.now(), out = themed(bomb, "light");
  assert.ok(performance.now() - start < 500 && out.css.length < 2000 && out.problems.length > 0, `${performance.now() - start} ms, ${out.css.length}`);
  // Names too long at every level: without memory of the failures, 11 times more work at each one.
  const wide = `:root { --z: ${"1".repeat(100)}; ${[..."abcdefg"].map((x, i) => `--${x}: ${`var(--${"bcdefgh"[i]})`.repeat(11)}${"var(--z)".repeat(3)};`).join(" ")} --h: #fff; } p { color: var(--a); }`;
  const from = performance.now();
  for (let i = 0; i < 20; i++) assert.ok(themed(wide, "dark").problems.length > 0);
  assert.ok(performance.now() - from < 500, `${performance.now() - from} ms`);
});

test("the other exercises do not change: names and the night stay refused there", () => {
  const css = ":root { --x: red; } p { color: var(--x); } @media (prefers-color-scheme: dark) { p { color: red; } }";
  assert.equal(readPage(page(css)).problems.length >= 3, true);
  assert.equal(readPage(page(css)).theme, null);
  assert.deepEqual(FORMS_ALL_ITEMS.filter((i) => i.themes).map((i) => i.id), ["atlas.forms-page-names", "atlas.forms-page-night"]);
  for (const i of FORMS_ALL_ITEMS.filter((x) => x.language === "html" && !x.themes)) assert.equal(pagePreview(i.solution), pagePreview(i.solution, { scheme: null }));
  assert.ok(getFormsItem("atlas.forms-page-night").themes);
});
