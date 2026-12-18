// Deterministic ATLAS checks for Module 0. They inspect the parsed HTML tree
// and validated CSS declarations only: structure, semantics, accessibility
// basics and box-model properties. No check scores design beauty or subjective
// recommendation quality.

import { cleanText, documentLang, elements } from "./html.mjs";
import { declarationsFor, hasSelector } from "./css.mjs";

const GENERIC_LINK_TEXT = new Set(["here", "click here", "link", "read more", "more", "this", "this link"]);
const HEADING_TAGS = ["h1", "h2", "h3", "h4", "h5", "h6"];

function attr(node, name) {
  return typeof node?.attrs?.[name] === "string" ? node.attrs[name] : "";
}

function bodyRoot(parsed) {
  return elements(parsed.root, "body")[0] ?? parsed.root;
}

function headingsInOrder(parsed) {
  const found = [];
  const visit = (node) => {
    if (!node) return;
    if (node.type === "element" && /^h[1-6]$/.test(node.tag)) found.push(node);
    for (const child of node.children ?? []) visit(child);
  };
  visit(parsed.root);
  return found;
}

function headingLevel(node) {
  return Number(node.tag.slice(1));
}

function idsIn(parsed) {
  const ids = new Set();
  for (const el of elements(parsed.root)) {
    const id = attr(el, "id");
    if (id) ids.add(id);
  }
  return ids;
}

function linkProblems(links, ids) {
  const problems = [];
  for (const a of links) {
    const href = attr(a, "href");
    const text = cleanText(a);
    if (!href.startsWith("#") || !ids.has(href.slice(1))) problems.push("a link has no existing fragment target (" + (href || "missing href") + ")");
    else if (text.length < 3 || GENERIC_LINK_TEXT.has(text.toLowerCase())) problems.push("a link needs descriptive text instead of " + JSON.stringify(text || "(empty)"));
  }
  return problems;
}

function metaTags(parsed) {
  return elements(parsed.root, "meta");
}

function hasCharset(parsed) {
  return metaTags(parsed).some((m) => attr(m, "charset").trim().toLowerCase() === "utf-8");
}

function hasViewport(parsed) {
  return metaTags(parsed).some((m) => attr(m, "name").toLowerCase() === "viewport" && /width\s*=\s*device-width/i.test(attr(m, "content")));
}

function hasNonEmptyTitle(parsed) {
  return elements(parsed.root, "title").some((t) => cleanText(t).length > 0);
}

export function lengthPx(token) {
  const match = /^(-?(?:\d+|\d*\.\d+))(px|rem|em)$/i.exec(String(token ?? "").trim());
  if (!match) return null;
  const n = Number(match[1]);
  if (!Number.isFinite(n)) return null;
  const unit = match[2].toLowerCase();
  return unit === "px" ? n : n * 16;
}

export function spacingLengths(value) {
  return String(value ?? "")
    .trim()
    .split(/\s+/)
    .map(lengthPx)
    .filter((n) => n !== null);
}

export function hasSpacingAtLeast(value, min = 16) {
  return spacingLengths(value).some((n) => n >= min);
}

export function hasPositiveLength(value) {
  return spacingLengths(value).some((n) => n > 0);
}

export function isVisibleColor(value) {
  const lower = String(value ?? "").trim().toLowerCase();
  return Boolean(lower) && lower !== "transparent";
}

export function isBorder(value) {
  return /^(?:\d+|\d*\.\d+)(?:px|rem|em)\s+(?:solid|dashed|dotted|double)(?:\s+|$)/i.test(String(value ?? "").trim());
}

function hasDecls(css, selector, requirements) {
  if (!hasSelector(css, selector)) return false;
  const decls = declarationsFor(css, selector);
  return requirements(decls);
}

const headingChecks = {
  id: "heading-hierarchy",
  label: "Heading hierarchy",
  test: ({ parsed }) => {
    const headings = headingsInOrder(parsed);
    if (!headings.length) return "Add headings to the page.";
    if (!headings.every((h) => cleanText(h).length > 0)) return "Every heading needs visible text.";
    const levels = headings.map(headingLevel);
    if (levels[0] !== 1) return "The first heading must be an h1.";
    for (let i = 1; i < levels.length; i++) {
      if (levels[i] > levels[i - 1] + 1) return `The outline skips from h${levels[i - 1]} to h${levels[i]}; do not skip heading levels.`;
    }
    return true;
  },
};

const checksByWork = {
  "atlas.html-document": [
    {
      id: "doctype",
      label: "HTML5 doctype",
      test: ({ parsed }) => (parsed.doctype === "html" ? true : "Start the document with <!doctype html>."),
    },
    {
      id: "html-lang",
      label: "Document language",
      test: ({ parsed }) => (documentLang(parsed) ? true : 'Add a valid lang attribute to <html>, for example lang="en".'),
    },
    {
      id: "title",
      label: "Non-empty title",
      test: ({ parsed }) => (hasNonEmptyTitle(parsed) ? true : "Add a non-empty <title> inside <head>."),
    },
    {
      id: "charset",
      label: "UTF-8 charset",
      test: ({ parsed }) => (hasCharset(parsed) ? true : 'Add <meta charset="utf-8"> inside <head>.'),
    },
    {
      id: "viewport",
      label: "Mobile viewport",
      test: ({ parsed }) => (hasViewport(parsed) ? true : 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> inside <head>.'),
    },
    {
      id: "body-content",
      label: "Visible body content",
      test: ({ parsed }) => (cleanText(bodyRoot(parsed)).length > 0 ? true : "Add visible content inside <body>."),
    },
  ],
  "atlas.html-headings": [
    {
      id: "single-h1",
      label: "Exactly one h1",
      test: ({ parsed }) => {
        const h1s = elements(parsed.root, "h1");
        if (h1s.length !== 1) return `Use exactly one <h1>; found ${h1s.length}.`;
        if (cleanText(h1s[0]).length === 0) return "The <h1> needs visible text.";
        return true;
      },
    },
    {
      id: "three-headings",
      label: "At least three headings",
      test: ({ parsed }) => (headingsInOrder(parsed).length >= 3 ? true : "Use at least three headings to structure the page."),
    },
    {
      id: "first-heading-h1",
      label: "First heading is h1",
      test: ({ parsed }) => {
        const headings = headingsInOrder(parsed);
        if (!headings.length) return "Add a page heading.";
        return headingLevel(headings[0]) === 1 ? true : "The first heading on the page must be the <h1>.";
      },
    },
    headingChecks,
  ],
  "atlas.html-sections-links": [
    {
      id: "landmarks",
      label: "Header, nav, main and footer landmarks",
      test: ({ parsed }) => {
        const missing = ["header", "nav", "main", "footer"].filter((tag) => elements(parsed.root, tag).length === 0);
        return missing.length ? `Add these landmarks: ${missing.map((t) => `<${t}>`).join(", ")}.` : true;
      },
    },
    {
      id: "main-sections",
      label: "At least two main sections",
      test: ({ parsed }) => {
        const main = elements(parsed.root, "main")[0];
        if (!main) return "Add a <main> landmark.";
        const sections = elements(main, "section");
        if (sections.length < 2) return "Inside <main>, add at least two <section> elements.";
        const missingHeading = sections.some((s) => !["h2", "h3", "h4", "h5", "h6"].some((tag) => elements(s, tag).some((h) => cleanText(h).length > 0)));
        return missingHeading ? "Each <section> needs a non-empty heading." : true;
      },
    },
    {
      id: "services-list",
      label: "List of at least three items",
      test: ({ parsed }) => {
        const main = elements(parsed.root, "main")[0];
        if (!main) return "Add a <main> landmark with a list inside.";
        const lists = elements(main, "ul").concat(elements(main, "ol"));
        const ok = lists.some((list) => {
          const items = (list.children ?? []).filter((node) => node.type === "element" && node.tag === "li");
          return items.length >= 3 && items.every((li) => cleanText(li).length > 0);
        });
        return ok ? true : "Add a <ul> or <ol> inside <main> with at least three non-empty <li> items.";
      },
    },
    {
      id: "nav-links",
      label: "Descriptive internal navigation links",
      test: ({ parsed }) => {
        const nav = elements(parsed.root, "nav")[0];
        if (!nav) return "Add a <nav> with links to the page sections.";
        const links = elements(nav, "a");
        if (links.length < 2) return "Add at least two links inside <nav>.";
        const ids = idsIn(parsed);
        const problems = linkProblems(links, ids);
        if (problems.length) return problems[0] + ".";
        const targets = new Set(links.map((a) => attr(a, "href").slice(1)));
        if (!targets.has("about") || !targets.has("services")) return "Link to both #about and #services from <nav>.";
        return true;
      },
    },
  ],
  "atlas.html-accessibility": [
    {
      id: "lang",
      label: "Valid document language",
      test: ({ parsed }) => (documentLang(parsed) ? true : 'Add a valid lang attribute to <html>, for example lang="en".'),
    },
    {
      id: "main-and-h1",
      label: "Main landmark with id main and one h1",
      test: ({ parsed }) => {
        const mains = elements(parsed.root, "main");
        if (mains.length !== 1 || attr(mains[0], "id") !== "main") return 'Use one <main> element with id="main".';
        const h1s = elements(parsed.root, "h1");
        if (h1s.length !== 1 || cleanText(h1s[0]).length === 0) return "Keep exactly one non-empty <h1>.";
        return true;
      },
    },
    {
      id: "nav-label",
      label: "Labelled navigation",
      test: ({ parsed }) => {
        const navs = elements(parsed.root, "nav");
        if (!navs.length) return "Add a <nav> landmark.";
        return navs.every((nav) => attr(nav, "aria-label").trim().length > 0) ? true : 'Give each <nav> a non-empty aria-label, for example aria-label="Main navigation".';
      },
    },
    {
      id: "skip-link",
      label: "Skip link to main content",
      test: ({ parsed }) => {
        const links = elements(bodyRoot(parsed), "a");
        if (!links.length) return "Add a skip link as the first link in <body>.";
        const first = links[0];
        const href = attr(first, "href");
        const text = cleanText(first);
        return href === "#main" && /skip/i.test(text) ? true : 'Make the first link a skip link: <a href="#main">Skip to main content</a>.';
      },
    },
    {
      id: "descriptive-links",
      label: "Descriptive links with existing targets",
      test: ({ parsed }) => {
        const links = elements(bodyRoot(parsed), "a");
        const problems = linkProblems(links, idsIn(parsed));
        return problems.length ? problems[0] + "." : true;
      },
    },
  ],
  "atlas.css-selectors": [
    {
      id: "body-typography",
      label: "Body font-family and color",
      test: ({ css }) => {
        if (!hasSelector(css, "body")) return "Add a body rule.";
        const decls = declarationsFor(css, "body");
        if (!decls["font-family"]) return "Set font-family in the body rule.";
        if (!isVisibleColor(decls.color)) return "Set a visible color in the body rule.";
        return true;
      },
    },
    {
      id: "header-colours",
      label: ".site-header background-color and color",
      test: ({ css }) => hasDecls(css, ".site-header", (d) => isVisibleColor(d["background-color"]) && isVisibleColor(d.color))
        ? true
        : "In .site-header, set both background-color and color.",
    },
    {
      id: "h1-size",
      label: "h1 font-size",
      test: ({ css }) => {
        if (!hasSelector(css, "h1")) return "Add an h1 rule.";
        const decls = declarationsFor(css, "h1");
        return hasPositiveLength(decls["font-size"]) ? true : "Set a positive font-size (for example 2rem) in the h1 rule.";
      },
    },
    {
      id: "link-colour",
      label: "a color",
      test: ({ css }) => hasDecls(css, "a", (d) => isVisibleColor(d.color)) ? true : "Add an a rule with a visible color.",
    },
  ],
  "atlas.css-box-model": [
    {
      id: "box-sizing",
      label: "Universal border-box sizing",
      test: ({ css }) => hasDecls(css, "*", (d) => d["box-sizing"] === "border-box")
        ? true
        : "Add * { box-sizing: border-box; }.",
    },
    {
      id: "card-padding",
      label: ".card padding of at least 16px",
      test: ({ css }) => hasDecls(css, ".card", (d) => hasSpacingAtLeast(d.padding, 16))
        ? true
        : "Give .card padding of at least 16px, for example padding: 24px;.",
    },
    {
      id: "card-border",
      label: ".card visible border",
      test: ({ css }) => hasDecls(css, ".card", (d) => isBorder(d.border) || (isBorder(d["border-width"]) && Boolean(d["border-style"])))
        ? true
        : "Give .card a border such as border: 1px solid #d6dde0;.",
    },
    {
      id: "card-margin",
      label: ".card margin spacing of at least 16px",
      test: ({ css }) => hasDecls(css, ".card", (d) => hasSpacingAtLeast(d.margin, 16))
        ? true
        : "Give .card margin spacing of at least 16px, for example margin: 24px auto;.",
    },
  ],
  "atlas.company-page": [
    {
      id: "doctype-lang",
      label: "HTML5 doctype and document language",
      test: ({ parsed }) => (parsed.doctype === "html" && documentLang(parsed) ? true : 'Start with <!doctype html> and give <html> a valid lang attribute such as lang="en".'),
    },
    {
      id: "head-meta",
      label: "Title, charset and mobile viewport",
      test: ({ parsed }) => {
        if (!hasNonEmptyTitle(parsed)) return "Add a non-empty <title> in <head>.";
        if (!hasCharset(parsed)) return 'Add <meta charset="utf-8">.';
        if (!hasViewport(parsed)) return 'Add a viewport meta tag with width=device-width.';
        return true;
      },
    },
    {
      id: "landmarks",
      label: "Header, nav, main and footer landmarks",
      test: ({ parsed }) => {
        const missing = ["header", "nav", "main", "footer"].filter((tag) => elements(parsed.root, tag).length === 0);
        if (missing.length) return `Add these landmarks: ${missing.map((t) => `<${t}>`).join(", ")}.`;
        if (elements(parsed.root, "main").length !== 1) return "Use exactly one <main> landmark.";
        return true;
      },
    },
    {
      id: "heading-hierarchy",
      label: "One h1 and no skipped heading levels",
      test: ({ parsed }) => {
        const h1s = elements(parsed.root, "h1");
        if (h1s.length !== 1 || cleanText(h1s[0]).length === 0) return "Use exactly one non-empty <h1>.";
        const headings = headingsInOrder(parsed);
        if (!headings.length || headingLevel(headings[0]) !== 1) return "The first heading must be the h1.";
        if (!headings.every((h) => cleanText(h).length > 0)) return "Every heading needs visible text.";
        for (let i = 1; i < headings.length; i++) {
          if (headingLevel(headings[i]) > headingLevel(headings[i - 1]) + 1) return `The outline skips from h${headingLevel(headings[i - 1])} to h${headingLevel(headings[i])}.`;
        }
        if (headings.filter((h) => h.tag === "h2").length < 2) return "Use at least two <h2> section headings.";
        return true;
      },
    },
    {
      id: "sections",
      label: "About, services and contact sections",
      test: ({ parsed }) => {
        const main = elements(parsed.root, "main")[0];
        if (!main) return "Add a <main> landmark.";
        for (const id of ["about", "services", "contact"]) {
          const section = elements(main, "section").find((s) => attr(s, "id") === id);
          if (!section) return `Add <section id="${id}"> inside <main>.`;
          if (!["h2", "h3", "h4", "h5", "h6"].some((tag) => elements(section, tag).some((h) => cleanText(h).length > 0))) return `The ${id} section needs a non-empty heading.`;
        }
        return true;
      },
    },
    {
      id: "services-list",
      label: "Service list with at least three items",
      test: ({ parsed }) => {
        const main = elements(parsed.root, "main")[0];
        const section = main ? elements(main, "section").find((s) => attr(s, "id") === "services") : null;
        if (!section) return "Add the services section.";
        const lists = elements(section, "ul").concat(elements(section, "ol"));
        const ok = lists.some((list) => {
          const items = (list.children ?? []).filter((n) => n.type === "element" && n.tag === "li");
          return items.length >= 3 && items.every((li) => cleanText(li).length > 0);
        });
        return ok ? true : "In #services, add a <ul> or <ol> with at least three non-empty <li> items.";
      },
    },
    {
      id: "nav-links",
      label: "Descriptive navigation to all sections",
      test: ({ parsed }) => {
        const nav = elements(parsed.root, "nav")[0];
        if (!nav) return "Add a <nav> landmark.";
        const links = elements(nav, "a");
        if (links.length < 3) return "Add at least three links in <nav>.";
        const problems = linkProblems(links, idsIn(parsed));
        if (problems.length) return problems[0] + ".";
        const targets = new Set(links.map((a) => attr(a, "href").slice(1)));
        for (const id of ["about", "services", "contact"]) if (!targets.has(id)) return `Add a navigation link to #${id}.`;
        return true;
      },
    },
    {
      id: "accessibility",
      label: "Skip link, labelled nav and main target",
      test: ({ parsed }) => {
        const mains = elements(parsed.root, "main");
        if (mains.length !== 1 || attr(mains[0], "id") !== "main") return 'Give the single <main> element id="main".';
        const navs = elements(parsed.root, "nav");
        if (!navs.length || !navs.every((nav) => attr(nav, "aria-label").trim().length > 0)) return 'Give every <nav> a non-empty aria-label, for example aria-label="Main navigation".';
        const links = elements(bodyRoot(parsed), "a");
        if (!links.length) return "Add a skip link as the first link in <body>.";
        const first = links[0];
        if (attr(first, "href") !== "#main" || !/skip/i.test(cleanText(first))) return 'Make the first link a skip link: <a href="#main">Skip to main content</a>.';
        const problems = linkProblems(links, idsIn(parsed));
        return problems.length ? problems[0] + "." : true;
      },
    },
    {
      id: "css-typography",
      label: "CSS body typography and colour",
      test: ({ css }) => {
        if (!hasSelector(css, "body")) return "Add a body rule.";
        const decls = declarationsFor(css, "body");
        if (!decls["font-family"]) return "Set font-family in the body rule.";
        if (!isVisibleColor(decls.color)) return "Set a visible color in the body rule.";
        return true;
      },
    },
    {
      id: "css-header",
      label: "CSS site header colours",
      test: ({ css }) => hasDecls(css, ".site-header", (d) => isVisibleColor(d["background-color"]) && isVisibleColor(d.color))
        ? true
        : "In .site-header, set both background-color and color.",
    },
    {
      id: "css-box-sizing",
      label: "CSS universal border-box sizing",
      test: ({ css }) => hasDecls(css, "*", (d) => d["box-sizing"] === "border-box")
        ? true
        : "Add * { box-sizing: border-box; }.",
    },
    {
      id: "css-content-layout",
      label: "CSS .content max-width and padding",
      test: ({ css }) => hasDecls(css, ".content", (d) => hasPositiveLength(d["max-width"]) && hasSpacingAtLeast(d.padding, 16))
        ? true
        : "In .content, set a positive max-width and padding of at least 16px.",
    },
    {
      id: "css-section-spacing",
      label: "CSS section border and padding",
      test: ({ css }) => hasDecls(css, "section", (d) => isBorder(d.border) && hasSpacingAtLeast(d.padding, 16))
        ? true
        : "In the section rule, set a border and padding of at least 16px.",
    },
  ],
};

export function checksForWork(workId) {
  return checksByWork[workId] ?? [];
}

export function headingOrder(parsed) {
  return headingsInOrder(parsed).map((h) => ({ tag: h.tag, text: cleanText(h) }));
}
