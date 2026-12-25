// SENTIER V2 INTEGRATION 01 — Lot 1 identity: frozen tokens, local OFL fonts,
// legacy-variable aliases, `.dark` / data-theme coherence and preview isolation.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = new URL("./", import.meta.url);
const read = (name) => readFileSync(fileURLToPath(new URL(name, dir)), "utf8");
const css = read("academy.css");
const index = read("index.html");
const themeInit = read("theme-init.js");
const app = read("academy.mjs");

const SHARED = {
  "--font-head": '"Nunito", ui-rounded, system-ui, sans-serif',
  "--font-body": '"Nunito Sans", system-ui, -apple-system, "Segoe UI", sans-serif',
  "--font-mono": '"JetBrains Mono", ui-monospace, Consolas, monospace',
  "--space-1": "4px", "--space-2": "8px", "--space-3": "12px", "--space-4": "16px", "--space-5": "24px", "--space-6": "32px", "--space-7": "48px",
  "--radius-s": "8px", "--radius-m": "12px", "--radius-l": "16px", "--radius-xl": "20px", "--radius-pill": "999px",
  "--lift": "3px",
  "--text-xs": "12px", "--text-s": "13px", "--text-m": "15px", "--text-l": "18px", "--text-xl": "24px", "--text-2xl": "30px",
  "--code-size": "14px", "--sidebar-w": "236px", "--topbar-h": "58px", "--proto-h": "34px",
  "--lab-finance": "#B45309", "--lab-python": "#2563EB", "--lab-atlas": "#0F766E", "--motion": "160ms",
};
const LIGHT = {
  "--bg": "#FBF8F2", "--surface": "#FFFFFF", "--surface-2": "#F4EEE3", "--surface-3": "#EDE5D6",
  "--line": "#E7DECF", "--line-strong": "#D5CCBB", "--ink": "#1F1B2E", "--ink-2": "#5E5A70",
  "--brand": "#E8562B", "--brand-soft": "#FCE9DF", "--brand-ink": "#8A2F12",
  "--action": "#B3401A", "--action-ink": "#FFFFFF", "--action-edge": "#8A2F12",
  "--success": "#1F7A4D", "--success-soft": "#DFF3E8", "--danger": "#B4233A", "--danger-soft": "#FBE3E7",
  "--warning": "#8A5A00", "--warning-soft": "#FFF3C4", "--info": "#2E2A6B", "--info-soft": "#E8E6F7",
  "--gold": "#F2B705", "--focus": "#2E2A6B",
  "--code-bg": "#FFFDF9", "--c-key": "#7A2E9E", "--c-str": "#1F7A4D", "--c-num": "#B3401A", "--c-com": "#6F6A7E", "--c-fn": "#2E2A6B",
};
const DARK = {
  "--bg": "#16141C", "--surface": "#1F1C27", "--surface-2": "#29253A", "--surface-3": "#312C45",
  "--line": "#383349", "--line-strong": "#4A4460", "--ink": "#F3EFE8", "--ink-2": "#ABA5B8",
  "--brand": "#FF7A45", "--brand-soft": "#3A2419", "--brand-ink": "#FFB08C",
  "--action": "#FF7A45", "--action-ink": "#1A1410", "--action-edge": "#C4552A",
  "--success": "#4ED69A", "--success-soft": "#14382A", "--danger": "#FF7A8C", "--danger-soft": "#47202A",
  "--warning": "#FFC933", "--warning-soft": "#3E3410", "--info": "#ADA6FF", "--info-soft": "#2A2750",
  "--gold": "#FFC933", "--focus": "#ADA6FF",
  "--code-bg": "#1A1822", "--c-key": "#D6A6FF", "--c-str": "#7EE2B0", "--c-num": "#FFB08C", "--c-com": "#8F89A3", "--c-fn": "#ADA6FF",
};

function block(selector) {
  const start = css.indexOf(selector + " {");
  assert.ok(start >= 0, `CSS block missing: ${selector}`);
  const open = css.indexOf("{", start);
  const close = css.indexOf("}", open);
  return css.slice(open + 1, close);
}
function props(text) {
  const out = {};
  for (const m of text.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) out["--" + m[1]] = m[2].trim();
  return out;
}
function lum(hex) {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test("Sentier V2 tokens are copied verbatim and legacy variables remain aliases", () => {
  const shared = props(block(":root"));
  for (const [name, value] of Object.entries(SHARED)) assert.equal(shared[name], value, name);
  const light = props(block(':root, [data-theme="light"]'));
  const dark = props(block('[data-theme="dark"], .dark'));
  for (const [name, value] of Object.entries(LIGHT)) assert.equal(light[name], value, "light " + name);
  for (const [name, value] of Object.entries(DARK)) assert.equal(dark[name], value, "dark " + name);
  for (const [legacy, target] of [
    ["--paper", "var(--surface)"],
    ["--muted", "var(--ink-2)"],
    ["--accent", "var(--action)"],
    ["--soft", "var(--surface-2)"],
    ["--side", "var(--surface-2)"],
  ]) {
    assert.equal(light[legacy], target, "light alias " + legacy);
    assert.equal(dark[legacy], target, "dark alias " + legacy);
  }
  // The historical green palette and its hard-coded dark overrides are gone.
  for (const old of ["#246b59", "#87c5ad", "#195443", "#dfe6e3", "#214e41", "#2c3936", "#a5d4c2", "#dce7e1"]) {
    assert.ok(!css.toLowerCase().includes(old), "old palette colour still present: " + old);
  }
});

test("text sizes are the tokens in rem: same size by default, larger when the browser asks", () => {
  const shared = props(block(":root"));
  for (const step of ["xs", "s", "m", "l", "xl", "2xl"]) {
    assert.match(shared[`--size-${step}`], /rem$/);
    assert.equal(parseFloat(shared[`--size-${step}`]) * 16, parseFloat(shared[`--text-${step}`]), step);
  }
  const fixed = css.match(/(?<![\w-])font(-size)?\s*:[^;}]*\dpx/g) ?? [];
  assert.deepEqual(fixed, [], "a font size in px ignores the browser's text size");
  assert.ok(!css.includes("var(--text-"), "rules use --size-*");
});

test("legacy .dark and Sentier data-theme drive the same frozen dark palette", () => {
  assert.match(css, /\[data-theme="dark"\],\s*\.dark\s*\{/);
  assert.match(app, /document\.body\.classList\.toggle\("dark", dark\)/);
  assert.match(app, /document\.documentElement\.setAttribute\("data-theme", dark \? "dark" : "light"\)/);
  // One saved preference key, unchanged format, no migration or new preference.
  assert.match(app, /const THEME_KEY = "skilltrail\.academy\.prefs\.theme"/);
  assert.match(themeInit, /localStorage\.getItem\("skilltrail\.academy\.prefs\.theme"\)/);
  assert.ok(!/setItem|removeItem/.test(themeInit), "theme bootstrap must not write or migrate preferences");
  for (const v of ['"dark"', '"light"']) assert.ok(themeInit.includes(v));
  assert.ok(!/matchMedia\("\(prefers-color-scheme/.test(app) || app.includes("prefers-color-scheme: dark"), "system fallback preserved");
});

test("theme bootstrap runs as a local same-origin script before the stylesheet", () => {
  const initAt = index.indexOf('<script src="theme-init.js"></script>');
  const cssAt = index.indexOf('<link rel="stylesheet" href="academy.css" />');
  assert.ok(initAt > 0 && cssAt > initAt, "theme-init.js must load before academy.css");
  assert.ok(!/https?:\/\//.test(themeInit), "no remote request in bootstrap");
});

test("fonts are self-hosted woff2 files with verified SIL OFL 1.1 licences", () => {
  const fonts = fileURLToPath(new URL("fonts/", dir));
  const names = readdirSync(fonts).sort();
  const woff2 = names.filter((n) => n.endsWith(".woff2"));
  assert.equal(woff2.length, 6);
  for (const name of woff2) {
    const buf = readFileSync(fonts + name);
    assert.equal(buf.subarray(0, 4).toString("latin1"), "wOF2", name);
    assert.ok(buf.length > 8000 && buf.length < 80000, `${name} size ${buf.length}`);
    assert.ok(statSync(fonts + name).isFile());
  }
  for (const [name, copyright] of [
    ["Nunito-OFL.txt", "The Nunito Project Authors"],
    ["NunitoSans-OFL.txt", "The Nunito Sans Project Authors"],
    ["JetBrainsMono-OFL.txt", "The JetBrains Mono Project Authors"],
  ]) {
    const license = read("fonts/" + name);
    assert.ok(license.startsWith("Copyright"), name);
    assert.ok(license.includes(copyright), name);
    assert.ok(license.includes("SIL OPEN FONT LICENSE Version 1.1"), name);
  }
  assert.ok(!/fonts\.(googleapis|gstatic)\.com|cdn\.|@import\s+url/i.test(css), "no CDN or remote font import");
  assert.equal((css.match(/@font-face\s*\{/g) || []).length, 6, "six local @font-face declarations");
  for (const family of ["Nunito", "Nunito Sans", "JetBrains Mono"]) assert.ok(css.includes(`font-family: "${family}"`), family);
  for (const file of ["nunito-latin-var.woff2", "nunito-sans-latin-var.woff2", "jetbrains-mono-latin-var.woff2"]) assert.ok(css.includes(`fonts/${file}`), file);
});

test("syntax token contrasts on --code-bg reach WCAG AA in both themes", () => {
  for (const [name, palette] of [["light", LIGHT], ["dark", DARK]]) {
    for (const token of ["--c-key", "--c-str", "--c-num", "--c-com", "--c-fn"]) {
      const r = contrast(palette[token], palette["--code-bg"]);
      assert.ok(r >= 4.5, `${name} ${token} contrast ${r.toFixed(2)}`);
    }
    // Both the pinned CodeMirror generated classes and the tok-* classes are themed.
    assert.match(css, /\.cm-host \.ͼb\s*\{\s*color: var\(--c-key\)/, name);
    assert.match(css, /\.cm-host \.ͼe,\s*\.cm-host \.ͼf\s*\{\s*color: var\(--c-str\)/, name);
    assert.match(css, /\.cm-host \.ͼm\s*\{\s*color: var\(--c-com\)/, name);
    assert.match(css, /\.cm-host \.tok-keyword[\s\S]*?var\(--c-key\)/, name);
    assert.match(css, /\.cm-host \.tok-comment[\s\S]*?var\(--c-com\)/, name);
    const bundle = read("vendor/codemirror/codemirror.bundle.mjs");
    for (const color of ['"#708"', '"#a11"', '"#940"', '"#e40"']) assert.ok(bundle.includes(color), "pinned bundle default highlight style changed: " + color);
  }
});

test("ATLAS preview keeps its own white document and never inherits Academy theme tokens", () => {
  const previewBlock = block(".atlas-preview");
  assert.match(previewBlock, /background:\s*#ffffff/);
  const render = read("atlas/render.mjs");
  assert.match(render, /body \{ padding: 16px; color: #20282b; background: #ffffff; font-family: system-ui/);
  assert.ok(!/Nunito|JetBrains|data-theme|skilltrail\.academy\.prefs/.test(render), "preview renderer embeds no Academy theme");
});
