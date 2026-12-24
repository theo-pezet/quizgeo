// ATLAS foundation content: Module 0 (HTML and CSS foundations) and the first
// Module 1 slice (CSS layout and responsive design), each with progressive
// activities and a professional mini-project, plus the six durable-credit
// JavaScript skills registered by Module 2 and the six durable Module 3 DOM
// skills. Deterministic checks live in checks.mjs / js-curriculum.mjs /
// js-dom-curriculum.mjs and never grade visual taste or open-ended
// recommendations.

import { ATLAS_JS_CURRICULUM_SKILLS } from "./js-curriculum-content.mjs";
import { ATLAS_JS_DOM_SKILLS } from "./js-dom-curriculum.mjs";

export const ATLAS_CONTENT_VERSION = 2;

export const ATLAS_SKILLS = Object.freeze({
  "web.html-structure.apply": "Structure a complete HTML document (doctype, lang, head metadata, body)",
  "web.html-headings.apply": "Use a single h1 and a heading hierarchy without skipped levels",
  "web.html-sections-links.apply": "Organise landmarks, sections, lists and descriptive fragment links",
  "web.html-accessibility.apply": "Apply elementary accessibility: lang, main landmark, skip link, labelled navigation and descriptive links",
  "web.css-selectors.apply": "Target elements and classes with CSS selectors and apply visual properties",
  "web.css-box-model.apply": "Apply the CSS box model: box-sizing, padding, border and margin spacing",
  "web.flexbox-layout.apply": "Arrange items in one-dimensional flex rows or columns with direction, wrapping and flexible growth",
  "web.flex-alignment.apply": "Align and distribute flex or grid items with justify-content, align-items, align-content and self-alignment",
  "web.grid-layout.apply": "Build two-dimensional CSS Grid layouts with explicit tracks and gaps",
  "web.relative-sizing.apply": "Size fluid containers with percentages, rem units, min/max bounds and viewport-relative heights",
  "web.media-queries.apply": "Write supported min-width and max-width media queries that adapt CSS declarations by viewport",
  "web.mobile-first-layout.apply": "Structure mobile-first layouts: base styles for small screens, wider overrides in min-width media queries",
  ...ATLAS_JS_CURRICULUM_SKILLS,
  ...ATLAS_JS_DOM_SKILLS,
});

export const ATLAS_MODULE_0 = Object.freeze({
  id: "module0-foundations",
  number: 0,
  title: "Module 0 · HTML and CSS foundations",
  summary: "Build and inspect a small accessible page: document structure, semantics, links, accessibility, selectors and the box model.",
  activityIds: Object.freeze([
    "atlas.html-document",
    "atlas.html-headings",
    "atlas.html-sections-links",
    "atlas.html-accessibility",
    "atlas.css-selectors",
    "atlas.css-box-model",
  ]),
  projectId: "atlas.company-page",
});

export const ATLAS_MODULE_1 = Object.freeze({
  id: "module1-layout-responsive",
  number: 1,
  title: "Module 1 · CSS layout and responsive design",
  summary: "Build flexible layouts with Flexbox, CSS Grid, relative sizing and mobile-first media queries.",
  activityIds: Object.freeze([
    "atlas.layout-flex-row",
    "atlas.layout-align-distribute",
    "atlas.layout-grid-cards",
    "atlas.layout-fluid-panel",
    "atlas.layout-media-query",
    "atlas.layout-mobile-first",
  ]),
  projectId: "atlas.storefront-collection",
});

const ATLAS_MODULE_0_ACTIVITIES = [
  {
    id: "atlas.html-document",
    moduleId: "module0-foundations",
    title: "Structure of an HTML document",
    kind: "activity",
    version: 1,
    skill: "web.html-structure.apply",
    summary: "Complete the skeleton every browser expects: doctype, language, head metadata and body.",
    brief:
      "A browser needs a clear document skeleton before it can read your content correctly. Complete the starter page so it declares its language, character encoding, mobile viewport and title.",
    tasks: [
      "Start the document with <!doctype html>.",
      "Give the <html> element a valid lang attribute such as lang=\"en\".",
      "Inside <head>, include <meta charset=\"utf-8\"> and a viewport meta tag with width=device-width.",
      "Keep a non-empty <title> in <head> and visible content in <body>.",
    ],
    starterHtml: `<!doctype html>
<html>
  <head>
    <title>Harbor &amp; Pine</title>
  </head>
  <body>
    <h1>Harbor &amp; Pine</h1>
    <p>Outdoor furniture made from reused wood.</p>
  </body>
</html>
`,
    starterCss: "",
    hints: [
      "The <html> element takes a language attribute: <html lang=\"en\">.",
      "Inside <head>, add <meta charset=\"utf-8\"> and <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">.",
      "The doctype is the first line: <!doctype html>. Then check that <head> has a title and <body> has visible content.",
    ],
    solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine</title>
  </head>
  <body>
    <h1>Harbor &amp; Pine</h1>
    <p>Outdoor furniture made from reused wood.</p>
  </body>
</html>
`,
    solutionCss: "",
  },
  {
    id: "atlas.html-headings",
    moduleId: "module0-foundations",
    title: "Headings and semantic hierarchy",
    kind: "activity",
    version: 1,
    skill: "web.html-headings.apply",
    summary: "Repair a heading outline: one h1, then h2 and h3 without skipping levels.",
    brief:
      "Headings are the outline of the page, read by browsers, search engines and assistive technology. Repair the starter outline so it has one main h1 and a logical hierarchy.",
    tasks: [
      "Use exactly one <h1> for the page title, as the first heading.",
      "Use <h2> for main sections and <h3> for subsections; never skip a level.",
      "Keep at least three headings and make every heading non-empty.",
    ],
    starterHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Our story</title>
  </head>
  <body>
    <h2>Harbor &amp; Pine</h2>
    <h1>Who we are</h1>
    <h2>Our values</h2>
    <h4>Quality first</h4>
  </body>
</html>
`,
    starterCss: "",
    hints: [
      "Start the outline with a single <h1>Harbor &amp; Pine</h1>, then move the introductory sentence into a paragraph.",
      "After the h1, use <h2> for the main sections such as Our values and Our workshop.",
      "Replace <h4>Quality first</h4> with <h3>Quality first</h3> so no level is skipped after the h2.",
    ],
    solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Our story</title>
  </head>
  <body>
    <h1>Harbor &amp; Pine</h1>
    <p>Who we are.</p>
    <h2>Our values</h2>
    <h3>Quality first</h3>
    <p>We repair and reuse wood instead of replacing it.</p>
    <h2>Our workshop</h2>
    <p>Every piece is finished by hand in our fictional workshop.</p>
  </body>
</html>
`,
    solutionCss: "",
  },
  {
    id: "atlas.html-sections-links",
    moduleId: "module0-foundations",
    title: "Sections, lists and links",
    kind: "activity",
    version: 1,
    skill: "web.html-sections-links.apply",
    summary: "Add landmarks, a second content section, a service list and useful navigation links.",
    brief:
      "A professional page groups content into readable sections and lets visitors move between them. Extend the starter page with navigation, a services section, a list and descriptive internal links.",
    tasks: [
      "Keep the <header>, <main> and <footer> landmarks, and add a <nav>.",
      "Inside <main>, have at least two <section> elements, each with a heading.",
      "In the services section, add a <ul> with at least three non-empty <li> items.",
      "In <nav>, add at least two links to #about and #services with descriptive text; both targets must exist by id.",
    ],
    starterHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine</title>
  </head>
  <body>
    <header>
      <h1>Harbor &amp; Pine</h1>
    </header>
    <main>
      <section id="about">
        <h2>About us</h2>
        <p>We build outdoor furniture in reused wood.</p>
      </section>
    </main>
    <footer>
      <p>Fictional company for practice.</p>
    </footer>
  </body>
</html>
`,
    starterCss: "",
    hints: [
      "Add <nav aria-label=\"Main navigation\"> after the header, with links such as <a href=\"#about\">About us</a> and <a href=\"#services\">Our services</a>.",
      "Add <section id=\"services\"><h2>Our services</h2>...</section> inside <main>, after the about section.",
      "Inside the services section, use <ul><li>...</li><li>...</li><li>...</li></ul> with three concrete services.",
    ],
    solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine</title>
  </head>
  <body>
    <header>
      <h1>Harbor &amp; Pine</h1>
    </header>
    <nav aria-label="Main navigation">
      <a href="#about">About us</a>
      <a href="#services">Our services</a>
    </nav>
    <main>
      <section id="about">
        <h2>About us</h2>
        <p>We build outdoor furniture in reused wood.</p>
      </section>
      <section id="services">
        <h2>Our services</h2>
        <ul>
          <li>Custom tables</li>
          <li>Garden benches</li>
          <li>Furniture repairs</li>
        </ul>
      </section>
    </main>
    <footer>
      <p>Fictional company for practice.</p>
    </footer>
  </body>
</html>
`,
    solutionCss: "",
  },
  {
    id: "atlas.html-accessibility",
    moduleId: "module0-foundations",
    title: "Elementary accessibility",
    kind: "activity",
    version: 1,
    skill: "web.html-accessibility.apply",
    summary: "Add a language, a main target, a skip link, a labelled navigation and descriptive link text.",
    brief:
      "Small markup choices make a page usable with a keyboard and a screen reader. Improve the starter page without changing its content.",
    tasks: [
      "Give <html> a valid lang attribute.",
      "Give <main> the id \"main\" and keep exactly one non-empty <h1>.",
      "Give every <nav> a non-empty aria-label.",
      "Make the first link in <body> a skip link with href=\"#main\" and text containing \"Skip\".",
      "Replace vague link text such as \"Click here\"; every link needs descriptive text and an existing fragment target.",
    ],
    starterHtml: `<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine</title>
  </head>
  <body>
    <header>
      <h1>Harbor &amp; Pine</h1>
    </header>
    <nav>
      <a href="#main">Click here</a>
      <a href="#services">Our services</a>
    </nav>
    <main>
      <section id="services">
        <h2>Services</h2>
        <p>We repair and build outdoor furniture.</p>
      </section>
    </main>
    <footer>
      <p>Fictional company for practice.</p>
    </footer>
  </body>
</html>
`,
    starterCss: "",
    hints: [
      "Set <html lang=\"en\"> and add id=\"main\" to the <main> element.",
      "Add aria-label=\"Main navigation\" to <nav>, and put <a href=\"#main\">Skip to main content</a> as the first link in <body>.",
      "Replace the vague link with a descriptive target such as <a href=\"#services\">Our services</a> and ensure each fragment target section exists.",
    ],
    solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine</title>
  </head>
  <body>
    <a href="#main">Skip to main content</a>
    <header>
      <h1>Harbor &amp; Pine</h1>
    </header>
    <nav aria-label="Main navigation">
      <a href="#services">Our services</a>
      <a href="#contact">Contact</a>
    </nav>
    <main id="main">
      <section id="services">
        <h2>Services</h2>
        <p>We repair and build outdoor furniture.</p>
      </section>
      <section id="contact">
        <h2>Contact</h2>
        <p>Send a message to plan a fictional workshop visit.</p>
      </section>
    </main>
    <footer>
      <p>Fictional company for practice.</p>
    </footer>
  </body>
</html>
`,
    solutionCss: "",
  },
  {
    id: "atlas.css-selectors",
    moduleId: "module0-foundations",
    title: "CSS selectors and visual properties",
    kind: "activity",
    version: 1,
    skill: "web.css-selectors.apply",
    summary: "Write rules for body, .site-header, h1 and a to control typography, colours and emphasis.",
    brief:
      "CSS rules connect a selector to declarations. Complete the stylesheet with one clear rule for body, .site-header, h1 and a.",
    tasks: [
      "In body, set both font-family and color.",
      "In .site-header, set both background-color and color.",
      "In h1, set font-size with a valid length such as 2rem.",
      "In a, set color.",
    ],
    starterHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine</title>
  </head>
  <body>
    <header class="site-header">
      <h1>Harbor &amp; Pine</h1>
      <nav aria-label="Main navigation">
        <a href="#services">Our services</a>
      </nav>
    </header>
    <main class="content">
      <section class="card" id="services">
        <h2>Our services</h2>
        <p>We repair and build outdoor furniture from reused wood.</p>
      </section>
    </main>
  </body>
</html>
`,
    starterCss: `body {
  font-family: system-ui, sans-serif;
}

.site-header {
  background-color: #246b59;
}
`,
    hints: [
      "Add a color declaration to the body rule, for example color: #20282b;.",
      "In .site-header add color: #ffffff; and give h1 a font-size such as font-size: 2rem;.",
      "Add an a rule after the others, for example a { color: #246b59; } (or a light colour if it stays on the dark header).",
    ],
    solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine</title>
  </head>
  <body>
    <header class="site-header">
      <h1>Harbor &amp; Pine</h1>
      <nav aria-label="Main navigation">
        <a href="#services">Our services</a>
      </nav>
    </header>
    <main class="content">
      <section class="card" id="services">
        <h2>Our services</h2>
        <p>We repair and build outdoor furniture from reused wood.</p>
      </section>
    </main>
  </body>
</html>
`,
    solutionCss: `body {
  font-family: system-ui, sans-serif;
  color: #20282b;
}

.site-header {
  background-color: #246b59;
  color: #ffffff;
}

h1 {
  font-size: 2rem;
}

a {
  color: #246b59;
}
`,
  },
  {
    id: "atlas.css-box-model",
    moduleId: "module0-foundations",
    title: "CSS box model and spacing",
    kind: "activity",
    version: 1,
    skill: "web.css-box-model.apply",
    summary: "Control every box with border-box sizing, padding, a border and margin spacing.",
    brief:
      "Every element is a box. Make the card predictable and readable by applying the box model rules to the existing class names.",
    tasks: [
      "Use * { box-sizing: border-box; }.",
      "Give .card padding of at least 16px.",
      "Give .card a visible border with a width and a style such as 1px solid #d6dde0.",
      "Give .card margin spacing of at least 16px (for example margin: 24px auto;).",
    ],
    starterHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine</title>
  </head>
  <body>
    <main class="page">
      <section class="card">
        <h2>Plan your visit</h2>
        <p>Visit our fictional workshop in Harbor Town.</p>
      </section>
    </main>
  </body>
</html>
`,
    starterCss: `body {
  font-family: system-ui, sans-serif;
  color: #20282b;
  background-color: #f7f8fa;
}

.page {
  padding: 16px;
}

.card {
  background-color: #ffffff;
}
`,
    hints: [
      "Add * { box-sizing: border-box; } at the top of the stylesheet.",
      "Inside .card add padding: 24px;.",
      "Inside .card add a border such as border: 1px solid #d6dde0; and spacing such as margin: 24px auto;.",
    ],
    solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine</title>
  </head>
  <body>
    <main class="page">
      <section class="card">
        <h2>Plan your visit</h2>
        <p>Visit our fictional workshop in Harbor Town.</p>
      </section>
    </main>
  </body>
</html>
`,
    solutionCss: `* {
  box-sizing: border-box;
}

body {
  font-family: system-ui, sans-serif;
  color: #20282b;
  background-color: #f7f8fa;
}

.page {
  padding: 16px;
}

.card {
  background-color: #ffffff;
  padding: 24px;
  border: 1px solid #d6dde0;
  margin: 24px auto;
}
`,
  },
];

export const ATLAS_PROJECT = {
  id: "atlas.company-page",
  moduleId: "module0-foundations",
  title: "Professional mini-project: company presentation page",
  kind: "project",
  version: 1,
  skills: [
    "web.html-structure.apply",
    "web.html-headings.apply",
    "web.html-sections-links.apply",
    "web.html-accessibility.apply",
    "web.css-selectors.apply",
    "web.css-box-model.apply",
  ],
  summary: "Build the presentation page of a fictional company with semantic sections, accessible navigation and a controlled box-model layout.",
  brief:
    "Harbor & Pine is a fictional outdoor furniture workshop. Turn the starter skeleton into a complete company presentation page: document metadata, accessible navigation, About us, Our services and Contact sections, a service list, and a stylesheet that applies typography, colours and box-model spacing. The company and its figures are fictional; no design beauty is scored.",
  tasks: [
    "Complete the document skeleton: doctype, <html lang=\"en\">, charset, viewport and a non-empty title.",
    "Use header, nav, main and footer landmarks; add a skip link to #main, a labelled nav and exactly one h1 with h2 sections without skipped heading levels.",
    "Inside <main id=\"main\">, include sections with ids about, services and contact, each with a heading; the services section needs a list of at least three services.",
    "In <nav>, include at least three descriptive links to #about, #services and #contact whose target ids exist.",
    "In CSS: body typography and colour; .site-header background and colour; * { box-sizing: border-box; }; .content with max-width and padding of at least 16px; section rules with padding of at least 16px and a border.",
  ],
  starterHtml: `<!doctype html>
<html>
  <head>
    <title>Harbor &amp; Pine</title>
  </head>
  <body>
    <header class="site-header">
      <h1>Harbor &amp; Pine</h1>
    </header>
    <main class="content">
      <section id="about">
        <h2>About us</h2>
        <p>We build durable outdoor furniture from reused wood.</p>
      </section>
    </main>
    <footer class="site-footer">
      <p>Harbor &amp; Pine · Fictional company for practice.</p>
    </footer>
  </body>
</html>
`,
  starterCss: `body {
  font-family: system-ui, sans-serif;
  color: #20282b;
  background-color: #f7f8fa;
}
`,
  hints: [
    "Start with the document skeleton and landmarks: add lang=\"en\", charset, viewport, <a href=\"#main\">Skip to main content</a>, <nav aria-label=\"Main navigation\"> and <main id=\"main\">.",
    "Add sections #about, #services and #contact inside main. Each needs an h2; the services section needs a <ul> with three services, and the nav links should target those section ids.",
    "For the stylesheet, set * { box-sizing: border-box; }, style body and .site-header, then give .content max-width and padding and give section a border and padding.",
  ],
  solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine | Outdoor furniture</title>
  </head>
  <body>
    <a href="#main">Skip to main content</a>
    <header class="site-header">
      <h1>Harbor &amp; Pine</h1>
      <nav aria-label="Main navigation">
        <a href="#about">About us</a>
        <a href="#services">Our services</a>
        <a href="#contact">Contact</a>
      </nav>
    </header>
    <main id="main" class="content">
      <section id="about">
        <h2>About us</h2>
        <p>We build durable outdoor furniture from reused wood.</p>
      </section>
      <section id="services">
        <h2>Our services</h2>
        <ul>
          <li>Custom tables</li>
          <li>Garden benches</li>
          <li>Furniture repairs</li>
        </ul>
      </section>
      <section id="contact">
        <h2>Contact</h2>
        <p>Email us to plan a fictional workshop visit.</p>
      </section>
    </main>
    <footer class="site-footer">
      <p>Harbor &amp; Pine · Fictional company for practice.</p>
    </footer>
  </body>
</html>
`,
  solutionCss: `* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  color: #20282b;
  background-color: #f7f8fa;
  line-height: 1.5;
}

.site-header {
  background-color: #246b59;
  color: #ffffff;
  padding: 24px;
}

.site-header a {
  color: #ffffff;
}

.content {
  max-width: 60rem;
  margin: 0 auto;
  padding: 24px;
}

section {
  background-color: #ffffff;
  border: 1px solid #d6dde0;
  padding: 24px;
  margin-bottom: 24px;
}

h1 {
  font-size: 2rem;
}
`,
};

const ATLAS_MODULE_1_ACTIVITIES = [
  {
    id: "atlas.layout-flex-row",
    moduleId: "module1-layout-responsive",
    title: "Flexbox rows and flexible items",
    kind: "activity",
    version: 1,
    skill: "web.flexbox-layout.apply",
    summary: "Arrange a brand and navigation in one horizontal flex row, space items with gap, and let the navigation grow.",
    explanation:
      "Flexbox lays out direct children along one axis. display: flex turns an element into a flex container; flex-direction: row arranges its children horizontally; gap separates them without margins; flex-grow: 1 lets a flex item take the remaining space.",
    guidedExample: {
      title: "Brand and navigation in one row",
      html: `<header class="bar">\n  <span class="brand">Harbor &amp; Pine</span>\n  <nav class="nav" aria-label="Main navigation">\n    <a href="#collection">Collection</a>\n    <a href="#contact">Contact</a>\n  </nav>\n</header>`,
      css: `.bar { display: flex; flex-direction: row; gap: 1rem; }\n.nav { display: flex; flex-direction: row; gap: 1rem; flex-grow: 1; }`,
      note: "Both containers become horizontal flex rows. gap spaces the children, and flex-grow lets the navigation fill the free space left by the brand.",
    },
    brief:
      "Complete the header so the brand and navigation sit in one horizontal flex row. Make both the bar and navigation horizontal flex containers with gap, and let the navigation grow to fill the remaining space.",
    tasks: [
      "Set .bar to display: flex, flex-direction: row and a gap of at least 0.5rem.",
      "Set .nav to display: flex, flex-direction: row, a positive gap and flex-grow: 1.",
      "Keep the document structure and links valid; use longhand flex properties only (float, position and unsupported shorthands are outside this subset).",
    ],
    starterHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine layout</title>
  </head>
  <body>
    <header class="bar">
      <span class="brand">Harbor &amp; Pine</span>
      <nav class="nav" aria-label="Main navigation">
        <a href="#collection">Collection</a>
        <a href="#contact">Contact</a>
      </nav>
    </header>
    <main id="main">
      <section id="collection"><h1>Autumn collection</h1><p>Reused wood furniture for small spaces.</p></section>
      <section id="contact"><h2>Visit the workshop</h2><p>Open by appointment.</p></section>
    </main>
  </body>
</html>
`,
    starterCss: `body { font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; }
.bar { display: block; }
.nav { display: block; }
`,
    hints: [
      "Turn .bar into a flex container with display: flex; then set flex-direction: row and gap: 1rem.",
      "The navigation is a flex container too: .nav { display: flex; flex-direction: row; gap: 0.75rem; }.",
      "Add flex-grow: 1 to .nav so it fills the remaining horizontal space; keep the root document and meta tags intact.",
    ],
    solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine layout</title>
  </head>
  <body>
    <header class="bar">
      <span class="brand">Harbor &amp; Pine</span>
      <nav class="nav" aria-label="Main navigation">
        <a href="#collection">Collection</a>
        <a href="#contact">Contact</a>
      </nav>
    </header>
    <main id="main">
      <section id="collection"><h1>Autumn collection</h1><p>Reused wood furniture for small spaces.</p></section>
      <section id="contact"><h2>Visit the workshop</h2><p>Open by appointment.</p></section>
    </main>
  </body>
</html>
`,
    solutionCss: `body { font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; }
.bar { display: flex; flex-direction: row; gap: 1rem; padding: 1rem; background-color: #ffffff; border: 1px solid #d6dde0; }
.nav { display: flex; flex-direction: row; gap: 1rem; flex-grow: 1; }
`,
  },
  {
    id: "atlas.layout-align-distribute",
    moduleId: "module1-layout-responsive",
    title: "Flex alignment and distribution",
    kind: "activity",
    version: 1,
    skill: "web.flex-alignment.apply",
    summary: "Use justify-content, align-items, flex-wrap, gap and align-self to distribute and align flex items.",
    explanation:
      "In a flex row, justify-content controls space along the main axis while align-items controls the cross axis. flex-wrap allows children to wrap when space is tight, gap separates them, and align-self lets one child override the container's cross-axis alignment.",
    guidedExample: {
      title: "Toolbar with opposite ends and a badge override",
      html: `<div class="toolbar">\n  <h2>Collection planner</h2>\n  <span class="badge">Autumn 2026</span>\n</div>`,
      css: `.toolbar { display: flex; flex-direction: row; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; }\n.badge { align-self: flex-start; }`,
      note: "justify-content: space-between pushes the heading and badge apart, align-items: center centres them vertically, flex-wrap allows wrapping, and align-self: flex-start overrides the badge alignment.",
    },
    brief:
      "Turn the toolbar into a wrapping flex row that distributes its heading and badge to opposite ends, centres them on the cross axis, spaces them with gap, and lets the badge override the cross-axis alignment.",
    tasks: [
      "Make .toolbar a flex row with flex-wrap: wrap, justify-content: space-between and align-items: center.",
      "Set a gap of at least 0.5rem on .toolbar.",
      "Give .badge an explicit align-self override such as flex-start; keep the document safe and supported.",
    ],
    starterHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine planner</title>
  </head>
  <body>
    <div class="toolbar">
      <h2>Collection planner</h2>
      <span class="badge">Autumn 2026</span>
    </div>
    <p>Plan a small seasonal display without hiding any content.</p>
  </body>
</html>
`,
    starterCss: `body { font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; }
.toolbar { display: block; }
.badge { display: inline-block; }
`,
    hints: [
      "Start with .toolbar { display: flex; flex-direction: row; flex-wrap: wrap; }.",
      "Add justify-content: space-between, align-items: center and gap: 0.75rem to .toolbar.",
      "Set .badge { align-self: flex-start; } to override the cross-axis alignment for that item only.",
    ],
    solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine planner</title>
  </head>
  <body>
    <div class="toolbar">
      <h2>Collection planner</h2>
      <span class="badge">Autumn 2026</span>
    </div>
    <p>Plan a small seasonal display without hiding any content.</p>
  </body>
</html>
`,
    solutionCss: `body { font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; }
.toolbar { display: flex; flex-direction: row; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; padding: 1rem; background-color: #ffffff; border: 1px solid #d6dde0; }
.badge { align-self: flex-start; color: #246b59; }
`,
  },
  {
    id: "atlas.layout-grid-cards",
    moduleId: "module1-layout-responsive",
    title: "CSS Grid product cards",
    kind: "activity",
    version: 1,
    skill: "web.grid-layout.apply",
    summary: "Arrange three cards in a two-dimensional CSS Grid with explicit columns, gap and aligned rows.",
    explanation:
      "CSS Grid arranges children in rows and columns at the same time. display: grid creates the grid container, grid-template-columns defines the column tracks, gap separates tracks, and align-items controls how items align within their row.",
    guidedExample: {
      title: "Three equal card columns",
      html: `<div class="cards">\n  <article class="mini-card">Chair</article>\n  <article class="mini-card">Table</article>\n  <article class="mini-card">Bench</article>\n</div>`,
      css: `.cards { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1rem; align-items: stretch; }`,
      note: "Three 1fr tracks share the available width equally; gap spaces the columns and rows; stretch gives cards in the same row equal height. repeat() and minmax() are outside this safe subset.",
    },
    brief:
      "Arrange the three product cards in a three-column CSS Grid. Use explicit column tracks, a positive gap and stretch alignment so cards share row height.",
    tasks: [
      "Make .cards a grid container with display: grid.",
      "Define exactly three positive column tracks in grid-template-columns that fit the 375px mobile and 900px desktop reference previews (for example 1fr 1fr 1fr; fixed tracks are accepted when they fit; repeat() is not supported).",
      "Set a gap of at least 0.5rem and align-items: stretch on .cards.",
    ],
    starterHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine cards</title>
  </head>
  <body>
    <h1>Featured pieces</h1>
    <div class="cards">
      <article class="mini-card"><h2>Ash chair</h2><p>Reused ash frame.</p></article>
      <article class="mini-card"><h2>Cedar table</h2><p>Compact side table.</p></article>
      <article class="mini-card"><h2>Reclaimed bench</h2><p>Three-seat entryway bench.</p></article>
    </div>
  </body>
</html>
`,
    starterCss: `body { font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; }
.cards { display: block; }
.mini-card { display: block; padding: 1rem; background-color: #ffffff; border: 1px solid #d6dde0; }
`,
    hints: [
      "Set .cards { display: grid; } to create a grid formatting context.",
      "Add grid-template-columns: 1fr 1fr 1fr; three explicit tracks create three equal columns.",
      "Add gap: 1rem and align-items: stretch to .cards; keep the card padding and border.",
    ],
    solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine cards</title>
  </head>
  <body>
    <h1>Featured pieces</h1>
    <div class="cards">
      <article class="mini-card"><h2>Ash chair</h2><p>Reused ash frame.</p></article>
      <article class="mini-card"><h2>Cedar table</h2><p>Compact side table.</p></article>
      <article class="mini-card"><h2>Reclaimed bench</h2><p>Three-seat entryway bench.</p></article>
    </div>
  </body>
</html>
`,
    solutionCss: `* { box-sizing: border-box; }
body { margin: 0; padding: 1rem; font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; }
.cards { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1rem; align-items: stretch; }
.mini-card { padding: 1rem; background-color: #ffffff; border: 1px solid #d6dde0; }
`,
  },
  {
    id: "atlas.layout-fluid-panel",
    moduleId: "module1-layout-responsive",
    title: "Fluid containers and relative dimensions",
    kind: "activity",
    version: 1,
    skill: "web.relative-sizing.apply",
    summary: "Combine percentages, rem max-width, viewport-relative min-height and border-box sizing in a fluid panel.",
    explanation:
      "Responsive layouts often combine width: 100% with a max-width in rem so a container fills small screens but stays readable on wide monitors. A min-height in vh follows the viewport height, and box-sizing: border-box keeps padding inside the declared dimensions.",
    guidedExample: {
      title: "A centred container with a fluid hero panel",
      html: `<main class="page">\n  <section class="hero-panel">\n    <h1>Autumn collection</h1>\n    <p>Furniture for compact rooms.</p>\n  </section>\n</main>`,
      css: `* { box-sizing: border-box; }\n.page { width: 100%; max-width: 64rem; margin: 0 auto; padding: 1rem; }\n.hero-panel { width: 100%; min-height: 40vh; padding: 1.5rem; }`,
      note: "The page fills its parent with width: 100% but stops growing at 64rem; the hero follows the container width and reserves at least 40% of the viewport height.",
    },
    brief:
      "Make the page container fluid and readable on every width, and give the hero panel a fluid width with a viewport-relative minimum height. Use border-box sizing throughout.",
    tasks: [
      "Add universal * { box-sizing: border-box; } and keep it effective on body, .page and .hero-panel.",
      "Give .page width: 100% and a max-width in rem between 30rem and 90rem (for example 64rem).",
      "Give .hero-panel width: 100% and a min-height in vh between 20vh and 100vh (for example 40vh).",
    ],
    starterHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine fluid panel</title>
  </head>
  <body>
    <main class="page">
      <section class="hero-panel">
        <h1>Autumn collection</h1>
        <p>Furniture for compact rooms, built from reused wood.</p>
      </section>
    </main>
  </body>
</html>
`,
    starterCss: `body { margin: 0; font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; }
.page { width: 100%; padding: 1rem; }
.hero-panel { padding: 1rem; background-color: #ffffff; border: 1px solid #d6dde0; }
`,
    hints: [
      "Start with * { box-sizing: border-box; } so padding does not push the panel wider than 100%.",
      "Set .page { width: 100%; max-width: 64rem; margin: 0 auto; padding: 1rem; }.",
      "Give .hero-panel width: 100% and min-height: 40vh; the vh unit tracks the viewport height.",
    ],
    solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine fluid panel</title>
  </head>
  <body>
    <main class="page">
      <section class="hero-panel">
        <h1>Autumn collection</h1>
        <p>Furniture for compact rooms, built from reused wood.</p>
      </section>
    </main>
  </body>
</html>
`,
    solutionCss: `* { box-sizing: border-box; }
html, body { margin: 0; }
body { font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; line-height: 1.5; }
.page { width: 100%; max-width: 64rem; margin: 0 auto; padding: 1rem; }
.hero-panel { width: 100%; min-height: 40vh; padding: 1.5rem; background-color: #ffffff; border: 1px solid #d6dde0; }
`,
  },
  {
    id: "atlas.layout-media-query",
    moduleId: "module1-layout-responsive",
    title: "Media queries for a wider layout",
    kind: "activity",
    version: 1,
    skill: "web.media-queries.apply",
    summary: "Start with a stacked mobile layout, then use a supported @media (min-width) block to create a row with a fixed sidebar.",
    explanation:
      "A media query applies CSS only when a viewport condition matches. This safe subset accepts one width feature per block: @media (min-width: 48rem) or @media (max-width: 48rem) with a px, rem or em length. Mobile-first styles define the small-screen layout first, then a min-width block layers wider changes. Nested media blocks, other features and and/or lists are refused.",
    guidedExample: {
      title: "Stacked on mobile, sidebar and content side by side on wide screens",
      html: `<div class="layout">\n  <aside class="sidebar">Filters</aside>\n  <section class="content">Featured pieces</section>\n</div>`,
      css: `.layout { display: flex; flex-direction: column; gap: 1rem; }\n.sidebar, .content { width: 100%; }\n@media (min-width: 48rem) {\n  .layout { flex-direction: row; align-items: flex-start; gap: 1.5rem; }\n  .sidebar { width: 16rem; }\n}`,
      note: "The base rules stack both panels on small screens. At 48rem and wider, the media block switches the row direction and gives the sidebar a fixed rem width.",
    },
    brief:
      "Build a mobile-first two-panel layout. On small screens both panels stack vertically and fill the width; from a 48rem min-width breakpoint, the layout becomes a spaced row and the sidebar gets a fixed relative width.",
    tasks: [
      "Base styles: .layout is a flex column with a gap; .sidebar and .content have width: 100%.",
      "Add one supported @media (min-width: 48rem) block active at the 900px desktop reference (the mobile preview is 375px); its breakpoint must be from 40rem up to 900px and no other media condition is allowed.",
      "Inside the media block, make .layout a spaced row aligned to flex-start and set .sidebar width between 10rem and 25rem (for example 16rem).",
    ],
    starterHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine media layout</title>
  </head>
  <body>
    <main id="main">
      <h1>Autumn collection</h1>
      <div class="layout">
        <aside class="sidebar"><h2>Filters</h2><p>Small rooms, reused wood.</p></aside>
        <section class="content"><h2>Featured pieces</h2><p>Chairs, tables and benches.</p></section>
      </div>
    </main>
  </body>
</html>
`,
    starterCss: `body { margin: 0; font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; }
.layout { display: flex; flex-direction: row; gap: 1rem; padding: 1rem; }
.sidebar, .content { width: 100%; padding: 1rem; background-color: #ffffff; border: 1px solid #d6dde0; }
`,
    hints: [
      "Start with the small-screen layout: .layout { display: flex; flex-direction: column; gap: 1rem; } and width: 100% for both panels.",
      "Add @media (min-width: 48rem) { ... } after the base rules; the parser accepts a single min-width or max-width condition with px, rem or em.",
      "Inside the media block set .layout { flex-direction: row; align-items: flex-start; gap: 1.5rem; } and .sidebar { width: 16rem; }.",
    ],
    solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine media layout</title>
  </head>
  <body>
    <main id="main">
      <h1>Autumn collection</h1>
      <div class="layout">
        <aside class="sidebar"><h2>Filters</h2><p>Small rooms, reused wood.</p></aside>
        <section class="content"><h2>Featured pieces</h2><p>Chairs, tables and benches.</p></section>
      </div>
    </main>
  </body>
</html>
`,
    solutionCss: `* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; line-height: 1.5; }
.layout { display: flex; flex-direction: column; gap: 1rem; padding: 1rem; }
.sidebar, .content { width: 100%; padding: 1rem; background-color: #ffffff; border: 1px solid #d6dde0; }
@media (min-width: 48rem) {
  .layout { flex-direction: row; align-items: flex-start; gap: 1.5rem; }
  .sidebar { width: 16rem; }
}
`,
  },
  {
    id: "atlas.layout-mobile-first",
    moduleId: "module1-layout-responsive",
    title: "Mobile-first responsive page layout",
    kind: "activity",
    version: 1,
    skill: "web.mobile-first-layout.apply",
    summary: "Write mobile base styles first, then upgrade header, navigation and a product grid at a min-width breakpoint.",
    explanation:
      "Mobile-first means the base CSS targets small screens: stacks, single columns and full-width elements. Wider layouts are layered afterwards with @media (min-width: ...). In this activity the base header and navigation are columns and the content grid has one column; a single min-width block turns the header and navigation into rows and the grid into three columns.",
    guidedExample: {
      title: "Small-screen base, wide-screen upgrade",
      html: `<header class="site-head">\n  <h1>Harbor &amp; Pine</h1>\n  <nav class="site-nav" aria-label="Main navigation"><a href="#main">Collection</a></nav>\n</header>\n<main id="main" class="page-grid">\n  <section class="panel">Chairs</section>\n  <section class="panel">Tables</section>\n  <section class="panel">Benches</section>\n</main>`,
      css: `.site-head, .site-nav { display: flex; flex-direction: column; gap: 0.5rem; }\n.page-grid { display: grid; grid-template-columns: 1fr; gap: 1rem; }\n@media (min-width: 48rem) {\n  .site-head { flex-direction: row; justify-content: space-between; align-items: center; }\n  .site-nav { flex-direction: row; }\n  .page-grid { grid-template-columns: 1fr 1fr 1fr; gap: 1.5rem; }\n}`,
      note: "The base CSS is complete for a narrow screen. The min-width block only adds the wider row and three-column changes; no max-width desktop-first override is needed.",
    },
    brief:
      "Build a mobile-first responsive page for the Harbor & Pine shell. Base styles must stack the header and navigation and use one content column; one supported @media (min-width: 48rem) block upgrades the header and navigation to rows and the content grid to three columns.",
    tasks: [
      "Base (outside any media query): .site-head and .site-nav are flex columns; .page-grid is a grid with one column track and gap.",
      "Add one supported @media (min-width: 48rem) block active at the 900px desktop reference (mobile reference 375px); do not use max-width desktop-first rules.",
      "Inside the media block: .site-head becomes a row with space-between and centered items, .site-nav becomes a row, and .page-grid has three columns and a gap.",
    ],
    starterHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine mobile first</title>
  </head>
  <body>
    <div class="shell">
      <header class="site-head">
        <h1>Harbor &amp; Pine</h1>
        <nav class="site-nav" aria-label="Main navigation">
          <a href="#collection">Collection</a>
          <a href="#products">Featured pieces</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>
      <main id="main" class="page-grid">
        <section id="collection" class="panel"><h2>Autumn collection</h2><p>Furniture for compact rooms.</p></section>
        <section id="products" class="panel"><h2>Featured pieces</h2><p>Chairs, tables and benches.</p></section>
        <section id="contact" class="panel"><h2>Visit us</h2><p>Open by appointment.</p></section>
      </main>
    </div>
  </body>
</html>
`,
    starterCss: `body { margin: 0; font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; }
.shell { width: 100%; max-width: 72rem; margin: 0 auto; padding: 1rem; }
.site-head { display: flex; flex-direction: row; justify-content: space-between; align-items: center; }
.site-nav { display: flex; flex-direction: row; gap: 1rem; }
.page-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1.5rem; }
.panel { padding: 1rem; background-color: #ffffff; border: 1px solid #d6dde0; }
`,
    hints: [
      "Write the mobile base first: .site-head and .site-nav { display: flex; flex-direction: column; }, and .page-grid { display: grid; grid-template-columns: 1fr; }.",
      "Move the row layouts and three-column grid inside @media (min-width: 48rem); delete any max-width desktop-first approach.",
      "Inside the media block use .site-head { flex-direction: row; justify-content: space-between; align-items: center; }, .site-nav { flex-direction: row; gap: 1rem; } and .page-grid { grid-template-columns: 1fr 1fr 1fr; gap: 1.5rem; }.",
    ],
    solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine mobile first</title>
  </head>
  <body>
    <div class="shell">
      <header class="site-head">
        <h1>Harbor &amp; Pine</h1>
        <nav class="site-nav" aria-label="Main navigation">
          <a href="#collection">Collection</a>
          <a href="#products">Featured pieces</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>
      <main id="main" class="page-grid">
        <section id="collection" class="panel"><h2>Autumn collection</h2><p>Furniture for compact rooms.</p></section>
        <section id="products" class="panel"><h2>Featured pieces</h2><p>Chairs, tables and benches.</p></section>
        <section id="contact" class="panel"><h2>Visit us</h2><p>Open by appointment.</p></section>
      </main>
    </div>
  </body>
</html>
`,
    solutionCss: `* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; line-height: 1.5; }
.shell { width: 100%; max-width: 72rem; margin: 0 auto; padding: 1rem; }
.site-head { display: flex; flex-direction: column; align-items: flex-start; gap: 0.75rem; }
.site-nav { display: flex; flex-direction: column; align-items: flex-start; gap: 0.5rem; }
.page-grid { display: grid; grid-template-columns: 1fr; gap: 1rem; }
.panel { padding: 1rem; background-color: #ffffff; border: 1px solid #d6dde0; }
@media (min-width: 48rem) {
  .site-head { flex-direction: row; justify-content: space-between; align-items: center; }
  .site-nav { flex-direction: row; gap: 1rem; }
  .page-grid { grid-template-columns: 1fr 1fr 1fr; gap: 1.5rem; }
}
`,
  },
];

export const ATLAS_PROJECT_1 = {
  id: "atlas.storefront-collection",
  moduleId: "module1-layout-responsive",
  title: "Professional mini-project: responsive collection page",
  kind: "project",
  version: 1,
  skills: [
    "web.html-structure.apply",
    "web.html-headings.apply",
    "web.html-sections-links.apply",
    "web.html-accessibility.apply",
    "web.css-selectors.apply",
    "web.css-box-model.apply",
    "web.flexbox-layout.apply",
    "web.flex-alignment.apply",
    "web.grid-layout.apply",
    "web.relative-sizing.apply",
    "web.media-queries.apply",
    "web.mobile-first-layout.apply",
  ],
  summary: "Build the responsive collection page of a fictional e-commerce workshop: accessible navigation, three product cards and a mobile-first header and grid.",
  explanation:
    "A responsive collection page combines semantic HTML and accessible navigation with layout primitives. Start with mobile base rules, use Flexbox and gap for navigation, use CSS Grid for product cards, cap the reading width with a relative max-width, and layer the desktop layout with a min-width media query.",
  guidedExample: {
    title: "One mobile-first breakpoint upgrades navigation and cards",
    html: `<header class="site-header"><div class="header-inner"><h1>Harbor &amp; Pine</h1><nav class="site-nav"><a href="#products">Products</a></nav></div></header>\n<main id="main" class="page"><div class="product-grid"><article class="product-card">Chair</article></div></main>`,
    css: `.header-inner { display: flex; flex-direction: column; gap: 0.75rem; width: 100%; max-width: 70rem; margin: 0 auto; }\n.page { width: 100%; max-width: 70rem; margin: 0 auto; padding: 1rem; }\n.product-grid { display: grid; grid-template-columns: 1fr; gap: 1rem; }\n@media (min-width: 48rem) {\n  .header-inner { flex-direction: row; justify-content: space-between; align-items: center; }\n  .product-grid { grid-template-columns: 1fr 1fr 1fr; gap: 1.5rem; }\n}`,
    note: "The mobile base stacks the header and shows one product column. The single min-width block switches to a spaced row header and three equal product columns without JavaScript.",
  },
  brief:
    "Build the product collection page of Harbor & Pine, a fictional outdoor furniture workshop. Keep the semantic and accessible structure from Module 0, then style a wrapping navigation, a centred responsive header and page container, and a product grid that is one column on mobile and three columns on wider screens with one mobile-first media query.",
  tasks: [
    "Include a skip link, header with the brand and labelled navigation, one main#main, sections for collection, products and contact, three product cards and a footer.",
    "Use .site-header colours and readable links, .site-nav as a wrapping flex container, and .header-inner as a flex column on mobile and a spaced, centred row on wide screens.",
    "Use fluid .header-inner and .page containers with width: 100% and a relative max-width between 40rem and 90rem; give .page padding of at least 16px.",
    "Make .product-grid one column at the 375px mobile reference and three columns at the 900px desktop reference using @media (min-width: 48rem) (breakpoint up to 900px), with positive track sizes that fit the viewport, gap and visible card padding/borders; use box-sizing: border-box throughout.",
    "Use mobile-first base rules followed by min-width media queries; do not use max-width desktop-first rules, zero-sized or overflowing fixed grid tracks, JavaScript, external assets or unsupported CSS functions. Static checks cover only the 375px and 900px reference points, not every intermediate width.",
  ],
  starterHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine — Autumn collection</title>
  </head>
  <body>
    <a href="#main">Skip to main content</a>
    <header class="site-header">
      <div class="header-inner">
        <h1>Harbor &amp; Pine</h1>
        <nav class="site-nav" aria-label="Main navigation">
          <a href="#collection">Autumn collection</a>
          <a href="#products">Featured pieces</a>
          <a href="#contact">Visit the workshop</a>
        </nav>
      </div>
    </header>
    <main id="main" class="page">
      <section id="collection">
        <h2>Autumn collection</h2>
        <p>Reused wood furniture for calm, compact living spaces.</p>
      </section>
      <section id="products">
        <h2>Featured pieces</h2>
        <div class="product-grid">
          <article class="product-card">
            <h3>Ash lounge chair</h3>
            <p class="price">€420</p>
            <p>Low profile, repaired joints and a natural oil finish.</p>
          </article>
          <article class="product-card">
            <h3>Cedar side table</h3>
            <p class="price">€180</p>
            <p>Compact table built from reclaimed workshop offcuts.</p>
          </article>
          <article class="product-card">
            <h3>Reclaimed bench</h3>
            <p class="price">€560</p>
            <p>A three-seat entryway bench with a hand-finished frame.</p>
          </article>
        </div>
      </section>
      <section id="contact">
        <h2>Visit the workshop</h2>
        <p>Open by appointment in the fictional Harbor Town.</p>
      </section>
    </main>
    <footer><p>Harbor &amp; Pine — fictional outdoor furniture workshop.</p></footer>
  </body>
</html>
`,
  starterCss: `* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; line-height: 1.5; }
.site-header { background-color: #246b59; color: #ffffff; padding: 1rem; }
.site-header a { color: #ffffff; }
.header-inner { width: 100%; max-width: 70rem; margin: 0 auto; display: block; }
.site-nav { display: block; }
.page { width: 100%; max-width: 70rem; margin: 0 auto; padding: 1rem; }
.product-grid { display: block; }
.product-card { background-color: #ffffff; border: 1px solid #d6dde0; padding: 1rem; }
`,
  hints: [
    "Mobile base first: .header-inner and .site-nav are flex columns with gap; .product-grid is a grid with one 1fr column.",
    "Add @media (min-width: 48rem) after the base rules and move the wider layouts there: .header-inner becomes a row with justify-content: space-between and align-items: center, .site-nav becomes a row, and .product-grid gets 1fr 1fr 1fr.",
    "Keep .header-inner and .page at width: 100% with max-width: 70rem, give .page padding: 1rem, and keep .site-nav flex-wrap: wrap so links never get trapped off-screen.",
  ],
  solutionHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine — Autumn collection</title>
  </head>
  <body>
    <a href="#main">Skip to main content</a>
    <header class="site-header">
      <div class="header-inner">
        <h1>Harbor &amp; Pine</h1>
        <nav class="site-nav" aria-label="Main navigation">
          <a href="#collection">Autumn collection</a>
          <a href="#products">Featured pieces</a>
          <a href="#contact">Visit the workshop</a>
        </nav>
      </div>
    </header>
    <main id="main" class="page">
      <section id="collection">
        <h2>Autumn collection</h2>
        <p>Reused wood furniture for calm, compact living spaces.</p>
      </section>
      <section id="products">
        <h2>Featured pieces</h2>
        <div class="product-grid">
          <article class="product-card">
            <h3>Ash lounge chair</h3>
            <p class="price">€420</p>
            <p>Low profile, repaired joints and a natural oil finish.</p>
          </article>
          <article class="product-card">
            <h3>Cedar side table</h3>
            <p class="price">€180</p>
            <p>Compact table built from reclaimed workshop offcuts.</p>
          </article>
          <article class="product-card">
            <h3>Reclaimed bench</h3>
            <p class="price">€560</p>
            <p>A three-seat entryway bench with a hand-finished frame.</p>
          </article>
        </div>
      </section>
      <section id="contact">
        <h2>Visit the workshop</h2>
        <p>Open by appointment in the fictional Harbor Town.</p>
      </section>
    </main>
    <footer><p>Harbor &amp; Pine — fictional outdoor furniture workshop.</p></footer>
  </body>
</html>
`,
  solutionCss: `* { box-sizing: border-box; }
html, body { margin: 0; }
body { font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; line-height: 1.5; }
.site-header { background-color: #246b59; color: #ffffff; padding: 1rem; }
.site-header a { color: #ffffff; }
.header-inner { width: 100%; max-width: 70rem; margin: 0 auto; display: flex; flex-direction: column; align-items: flex-start; gap: 0.75rem; }
.site-nav { display: flex; flex-direction: column; flex-wrap: wrap; align-items: flex-start; gap: 0.5rem; }
.page { width: 100%; max-width: 70rem; margin: 0 auto; padding: 1rem; }
.product-grid { display: grid; grid-template-columns: 1fr; gap: 1rem; align-items: stretch; }
.product-card { background-color: #ffffff; border: 1px solid #d6dde0; padding: 1rem; }
@media (min-width: 48rem) {
  .header-inner { flex-direction: row; justify-content: space-between; align-items: center; }
  .site-nav { flex-direction: row; align-items: center; gap: 1rem; }
  .product-grid { grid-template-columns: 1fr 1fr 1fr; gap: 1.5rem; }
}
`,
};

export const ATLAS_ACTIVITIES = Object.freeze([...ATLAS_MODULE_0_ACTIVITIES, ...ATLAS_MODULE_1_ACTIVITIES]);
export const ATLAS_WORK_ITEMS = Object.freeze([...ATLAS_MODULE_0_ACTIVITIES, ATLAS_PROJECT, ...ATLAS_MODULE_1_ACTIVITIES, ATLAS_PROJECT_1]);
export const ATLAS_MODULES = Object.freeze([ATLAS_MODULE_0, ATLAS_MODULE_1]);
export const ATLAS_PROJECTS = Object.freeze([ATLAS_PROJECT, ATLAS_PROJECT_1]);

export const ATLAS_ROADMAP = Object.freeze([
  { id: "html-semantics-accessibility", title: "HTML semantics and accessibility", status: "prototype" },
  { id: "css-box-typography", title: "CSS, box model and typography", status: "prototype" },
  { id: "flexbox-grid-responsive", title: "Flexbox, Grid and responsive design", status: "prototype" },
  { id: "javascript-fundamentals", title: "JavaScript fundamentals (variables, types, operators, conditions, functions, arrays/objects, debugging)", status: "prototype" },
  { id: "javascript-dom", title: "DOM manipulation and browser events", status: "prototype" },
  { id: "interactive-web-apps", title: "Interactive web applications", status: "planned" },
  { id: "forms-validation", title: "Forms and validation", status: "planned" },
  { id: "performance-security-quality", title: "Performance, security and quality", status: "planned" },
  { id: "professional-projects", title: "Professional projects", status: "ongoing" },
]);

export function atlasWorkItem(id) {
  return ATLAS_WORK_ITEMS.find((item) => item.id === id) ?? null;
}

export function atlasSkillIdsForWork(item) {
  if (!item) return [];
  return [...(item.skills ?? (item.skill ? [item.skill] : []))];
}
