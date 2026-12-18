// ATLAS foundation content: Module 0 (HTML and CSS foundations), six
// progressive activities and one professional mini-project. The content is
// data only; deterministic checks live in checks.mjs and never grade visual
// taste or open-ended recommendations.

export const ATLAS_CONTENT_VERSION = 1;

export const ATLAS_SKILLS = Object.freeze({
  "web.html-structure.apply": "Structure a complete HTML document (doctype, lang, head metadata, body)",
  "web.html-headings.apply": "Use a single h1 and a heading hierarchy without skipped levels",
  "web.html-sections-links.apply": "Organise landmarks, sections, lists and descriptive fragment links",
  "web.html-accessibility.apply": "Apply elementary accessibility: lang, main landmark, skip link, labelled navigation and descriptive links",
  "web.css-selectors.apply": "Target elements and classes with CSS selectors and apply visual properties",
  "web.css-box-model.apply": "Apply the CSS box model: box-sizing, padding, border and margin spacing",
});

export const ATLAS_MODULE_0 = Object.freeze({
  id: "module0-foundations",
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

export const ATLAS_ACTIVITIES = [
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

export const ATLAS_WORK_ITEMS = Object.freeze([...ATLAS_ACTIVITIES, ATLAS_PROJECT]);
export const ATLAS_MODULES = Object.freeze([ATLAS_MODULE_0]);

export const ATLAS_ROADMAP = Object.freeze([
  { id: "html-semantics-accessibility", title: "HTML semantics and accessibility", status: "prototype" },
  { id: "css-box-typography", title: "CSS, box model and typography", status: "prototype" },
  { id: "flexbox-grid-responsive", title: "Flexbox, Grid and responsive design", status: "planned" },
  { id: "javascript-dom", title: "JavaScript and DOM manipulation", status: "planned" },
  { id: "forms-validation", title: "Forms and validation", status: "planned" },
  { id: "interactive-web-apps", title: "Interactive web applications", status: "planned" },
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
