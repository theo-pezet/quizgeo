// ATLAS Module 0A — Your first page (atlas-start-curriculum@1).
//
// Module 0 begins with a complete document: doctype, language, meta elements.
// This module comes before, for someone who has never written HTML: a title
// and a paragraph, tags that are not closed, a list, a link, a colour, and a
// small page of their own. Same reader, rules and workspace as Module 1B.
import { outsideLink, solidColor } from "./page-engine.mjs";

export const START_POLICY = "atlas-start-durable@1";
export const START_SKILLS = Object.freeze({
  "web.start-tags.apply": "Write HTML tags, and close them",
  "web.start-parts.apply": "Give a page a title, parts and a list",
  "web.start-links.apply": "Link to a part of the page",
  "web.start-colours.apply": "Change how one kind of element looks, with CSS",
});

const CLEAN = "Every tag is closed, and every word of the code is known";
const clean = { check: "clean", label: "Reading the code", wants: "no mistake in the tags, the attributes and the CSS", read: (page) => page.problems[0] ?? "" };
const say = (v) => `“${v}”`;
const flat = (v) => v.replace(/[’`]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
const same = (a, b) => flat(a) === flat(b);
const first = (list, read) => { for (const value of list) { const problem = read(value); if (problem) return problem; } return ""; };
const words = (v) => v.trim().split(/\s+/).filter(Boolean).length;
const TITLES = ["h1", "h2", "h3"];

// Every element, from the top of the page to the bottom.
const inOrder = (page) => { const out = []; const visit = (nodes) => { for (const n of nodes) if (n.type === "element") out.push(n), visit(n.children); }; visit(page.nodes); return out; };
const after = (page, a, b) => { const all = inOrder(page); return all.indexOf(a) > all.indexOf(b); };

function mainTitle(page, wanted = null) {
  const all = page.all("h1");
  if (!all.length) return "There is no <h1> in the page.";
  if (all.length > 1) return `There are ${all.length} <h1>. A page has one main title.`;
  const shown = page.text(all[0]);
  if (!shown.trim()) return "The <h1> is empty.";
  return wanted && !same(shown, wanted) ? `The title says ${say(shown)}. It should say ${say(wanted)}.` : "";
}
function says(page, tag, wanted) {
  const all = page.all(tag);
  if (all.some((el) => same(page.text(el), wanted))) return "";
  const elsewhere = inOrder(page).find((el) => el.tag !== tag && same(page.text(el), wanted));
  if (elsewhere) return `${say(wanted)} is in <${elsewhere.tag}>. Put it in <${tag}>.`;
  const stop = wanted.endsWith(".") ? "" : ".";
  if (!all.length) return `There is no <${tag}> that says ${say(wanted)}${stop}`;
  return `No <${tag}> says ${say(wanted)}${stop} The last one says ${say(page.text(all.at(-1)))}`;
}
function linkProblem(page, link) {
  const href = link.attrs.href?.trim();
  if (!href) return "The link has no href, so a click does nothing.";
  if (href[0] !== "#") return `href="${href.slice(0, 40)}" has no # in front. For a part of this page, write href="#…".`;
  if (!page.byId(href.slice(1))) return `The link goes to ${href}, but nothing in the page has id="${href.slice(1, 41)}".`;
  const shown = page.text(link);
  if (!shown.trim()) return "The link has no words between <a> and </a>, so nobody can see it.";
  return /^(click|tap|press)?\s*(here|link|this)$/i.test(shown.trim()) ? `The link says ${say(shown)}. Say where it goes.` : "";
}
const hex = (value) => solidColor(value)?.map(Math.round).join() ?? null;
function colourProblem(page, el, prop, wanted, name) {
  const value = page.style(el)[prop] ?? (prop === "background-color" ? null : page.inherited(el, prop));
  if (!value) return `Nothing sets the ${prop === "color" ? "colour" : "background"} of ${name}.`;
  return hex(value) === hex(wanted) ? "" : `${name[0].toUpperCase() + name.slice(1)} has ${prop}: ${value}. It should be ${wanted}.`;
}

// ---- A title and a paragraph -------------------------------------------------

const title = {
  id: "atlas.forms-start-title", kind: "activity",
  title: "A title and a paragraph",
  summary: "Write your first two elements, and see them in the page.",
  skills: ["web.start-tags.apply"],
  concept: [
    "A web page is a text. Tags say what each part of the text is. <h1> opens the main title, and </h1> closes it. What is between the two is what the visitor reads.",
    "<p> is a paragraph: <p>Open every day.</p>. The closing tag has a slash: </p>.",
    "The tags are for the browser. The visitor never sees them, only what they do: the title is large, and the paragraph starts on its own line.",
  ],
  example: "<h1>Corner Bakery</h1>\n<p>Fresh bread every morning.</p>",
  brief: "The shop Harbor Lamps opens its first page. The title is there, but it is not the right one, and there is nothing under it. Change the code, then press Update page.",
  tasks: ["The main title says: Harbor Lamps", "Under it, a paragraph says: We make lamps from old boats."],
  starter: "<h1>My first page</h1>\n",
  solution: "<h1>Harbor Lamps</h1>\n<p>We make lamps from old boats.</p>\n",
  solutionNote: "Two elements, each with its opening tag, its words and its closing tag. Every page is built from pieces like these.",
  hints: ["Keep <h1> and </h1>. Change only the words between them.", "A paragraph starts with <p> and ends with </p>. Write it on the line below.", "The second line is: <p>We make lamps from old boats.</p>"],
  checks: { "title-right": "The title is the name of the shop", "words-under": "A paragraph says what the shop makes", clean: CLEAN },
  skillChecks: { "web.start-tags.apply": ["title-right", "words-under", "clean"] },
  rules: [
    { check: "title-right", label: "Reading the title", wants: "one <h1> that says Harbor Lamps", read: (page) => mainTitle(page, "Harbor Lamps") },
    { check: "words-under", label: "Reading under the title", wants: "a <p> after the title, with the sentence", read: (page) => {
      const problem = says(page, "p", "We make lamps from old boats.");
      if (problem) return page.all("p").some((p) => same(page.text(p), "We make lamps from old boats")) ? "The full stop at the end is missing." : problem;
      const p = page.all("p").find((el) => same(page.text(el), "We make lamps from old boats.")), h1 = page.all("h1")[0];
      return h1 && !after(page, p, h1) ? "The paragraph is above the title. Move it under." : "";
    } },
    clean,
  ],
};

// ---- Tags to repair ------------------------------------------------------------

const REPAIR = [["h1", "Harbor Lamps"], ["p", "We make lamps from old boats."], ["h2", "Find us"], ["p", "Dock Road 4, by the harbor."], ["p", "Open from Tuesday to Sunday."]];
const repair = {
  id: "atlas.forms-start-repair", kind: "activity",
  title: "Four tags to repair",
  summary: "Read what the tests say, find the line, and repair one tag at a time.",
  skills: ["web.start-tags.apply"],
  concept: [
    "A browser never complains. When a tag is wrong, it guesses, and shows something: a title that never ends, or words that are missing. You have to look at the page, then at the code.",
    "Three mistakes come back all the time. The slash is forgotten: <p>Hello<p>. The closing tag is another one: <h2>Hello</h1>. The sign > or < is missing: <p Hello</p>.",
    "The tests give the first problem and its line. Repair this one, run the tests again, and read the next one. Sometimes one repair is enough for two messages.",
  ],
  example: "<!-- Wrong: the slash is missing, the title never ends -->\n<!-- <h2>Our bread<h2> -->\n\n<h2>Our bread</h2>",
  brief: "Somebody typed this page too fast. Look at your page: one sentence is as large as the title, and the last one is missing. The words in the code are right, four tags are not.",
  tasks: ["Repair the tags. Do not change the words.", "At the end: one main title, one smaller title (h2), and three paragraphs."],
  starter: "<h1>Harbor Lamps<h1>\n<p>We make lamps from old boats.\n<h2>Find us</h1>\n<p>Dock Road 4, by the harbor.</p>\n<paragraph>Open from Tuesday to Sunday.</paragraph>\n",
  solution: "<h1>Harbor Lamps</h1>\n<p>We make lamps from old boats.</p>\n<h2>Find us</h2>\n<p>Dock Road 4, by the harbor.</p>\n<p>Open from Tuesday to Sunday.</p>\n",
  solutionNote: "One sentence was as large as the title because the title never ended. One missing slash can change everything below it.",
  hints: ["Read the lines one by one. For each one: does the closing tag have a slash, and the same name as the opening tag?", "Line 1 has no slash at the end. Line 2 has no closing tag at all. Line 3 closes another tag.", "The tag of a paragraph is <p>. <paragraph> does not exist."],
  checks: { clean: CLEAN, "all-there": "Each sentence has the right tag" },
  skillChecks: { "web.start-tags.apply": ["clean", "all-there"] },
  rules: [
    clean,
    { check: "all-there", label: "Reading the page from top to bottom", wants: "h1, p, h2, p, p, with the same words", read: (page) => page.problems.length ? "Some tags are still wrong. Repair them first." : mainTitle(page, "Harbor Lamps") || first(REPAIR, ([tag, text]) => says(page, tag, text)) || first(["h1", "h2", "p"], (tag) => { const wanted = REPAIR.filter(([t]) => t === tag).length, n = page.all(tag).length; return n === wanted ? "" : `There are ${n} <${tag}>, and ${wanted} are expected.`; }) },
  ],
};

// ---- Parts and a list ------------------------------------------------------------

const LAMPS = ["Pier lamp", "Anchor lamp", "Lighthouse lamp"];
const listed = (page, list) => list.children.filter((c) => c.tag === "li").map((li) => page.text(li));
const parts = {
  id: "atlas.forms-start-list", kind: "activity",
  title: "Parts, and a list",
  summary: "Cut a long text into parts, and turn names into a list.",
  skills: ["web.start-parts.apply"],
  concept: [
    "Nobody reads a wall of text. <h2> gives a title to each part of the page. <h1> stays the title of the whole page: there is only one.",
    "A list has two kinds of tags, one inside the other. <ul> is the list, and each <li> is one line of it. The browser draws the dots.",
    "When an element is inside another one, we push it to the right with two spaces. The browser does not need them. You do, to see what is inside what.",
  ],
  example: "<h2>Our bread</h2>\n<ul>\n  <li>White loaf</li>\n  <li>Rye bread</li>\n</ul>",
  brief: "The page says everything in one sentence. Cut it: a part for the lamps, with a list, and a part for the address.",
  tasks: ["Write a title of part (h2) that says: Our lamps", "Under it, a list with three lines: Pier lamp, Anchor lamp, Lighthouse lamp", "Then a second h2 that says: Find us, and a paragraph that says: Dock Road 4"],
  starter: "<h1>Harbor Lamps</h1>\n<p>Our lamps are Pier lamp, Anchor lamp and Lighthouse lamp. Find us at Dock Road 4.</p>\n",
  solution: "<h1>Harbor Lamps</h1>\n\n<h2>Our lamps</h2>\n<ul>\n  <li>Pier lamp</li>\n  <li>Anchor lamp</li>\n  <li>Lighthouse lamp</li>\n</ul>\n\n<h2>Find us</h2>\n<p>Dock Road 4</p>\n",
  solutionNote: "The list says that these three things go together. A screen reader announces “list, 3 items” before it reads them.",
  hints: ["You can remove the long paragraph: its words go to three places.", "The list: <ul> on one line, then three <li>…</li>, then </ul>.", "Each lamp has its own <li>: <li>Pier lamp</li>. The title “Our lamps” is outside the list, above it."],
  checks: { "two-parts": "The page has two parts, each with its title", "lamps-listed": "The lamps are in a list", "address-there": "The address is in the second part", clean: CLEAN },
  skillChecks: { "web.start-parts.apply": ["two-parts", "lamps-listed", "address-there"] },
  rules: [
    { check: "two-parts", label: "Reading only the titles", wants: "Harbor Lamps, then Our lamps, then Find us", read: (page) => {
      const problem = mainTitle(page, "Harbor Lamps") || says(page, "h2", "Our lamps") || says(page, "h2", "Find us");
      if (problem) return problem;
      const shown = page.all("h2").map((h) => flat(page.text(h)));
      return shown.indexOf("our lamps") < shown.indexOf("find us") ? "" : "“Find us” comes before “Our lamps”. Put the lamps first.";
    } },
    { check: "lamps-listed", label: "Counting the lines of the list", wants: "one <ul> with three <li>", read: (page) => {
      const list = page.all("ul")[0];
      if (!list) return page.all("ol").length ? "<ol> numbers its lines, for steps in an order. Here the order does not matter: write <ul>." : "There is no <ul> in the page.";
      const lines = listed(page, list);
      if (!lines.length) return "The list is empty: it has no <li>.";
      const lost = LAMPS.find((name) => !lines.some((line) => same(line, name)));
      if (lost) return lines.some((line) => LAMPS.filter((name) => flat(line).includes(flat(name))).length > 1) ? "One <li> holds several lamps. Give each lamp its own <li>." : `No line of the list says ${say(lost)}.`;
      if (lines.length !== LAMPS.length) return `The list has ${lines.length} lines. Three are expected.`;
      const heading = page.all("h2").find((h) => same(page.text(h), "Our lamps"));
      return heading && !after(page, list, heading) ? "The list is above its title “Our lamps”." : "";
    } },
    { check: "address-there", label: "Looking for the address", wants: "a paragraph under Find us", read: (page) => {
      const p = page.all("p").find((el) => /^dock road 4\.?$/.test(flat(page.text(el))));
      if (!p) return "No <p> says only “Dock Road 4”.";
      const heading = page.all("h2").find((h) => same(page.text(h), "Find us"));
      return !heading ? "There is no part “Find us” yet." : after(page, p, heading) ? "" : "The address is above “Find us”. Move it under.";
    } },
    clean,
  ],
};

// ---- A link that jumps -------------------------------------------------------------

const link = {
  id: "atlas.forms-start-link", kind: "activity",
  title: "A link that jumps",
  summary: "Give a name to a part of the page, and send the visitor there.",
  skills: ["web.start-links.apply"],
  concept: [
    "An opening tag can carry more information, called an attribute: a name, the sign =, and a value between quotes. In <h2 id=\"bread\">, the attribute id gives the name “bread” to this title. An id is used once in a page, and has no spaces.",
    "<a> is a link. href says where it goes. To go to another place in the same page, write # and the id: <a href=\"#bread\">Our bread</a>.",
    "Write words that say where the link goes. People often jump from link to link, and “click here” tells them nothing.",
  ],
  example: "<h1>Corner Bakery</h1>\n<p><a href=\"#bread\">See our bread</a></p>\n\n<h2 id=\"bread\">Our bread</h2>\n<p>White loaf, rye bread.</p>",
  brief: "Most visitors only want the address, and it is at the bottom of the page. Put a link under the title that brings them there.",
  tasks: ["Give the title “Find us” the id: address", "In the empty paragraph under the main title, write a link that goes to it. Its words say where it goes."],
  starter: "<h1>Harbor Lamps</h1>\n<p></p>\n\n<h2>Our lamps</h2>\n<ul>\n  <li>Pier lamp</li>\n  <li>Anchor lamp</li>\n  <li>Lighthouse lamp</li>\n</ul>\n\n<h2>Find us</h2>\n<p>Dock Road 4</p>\n",
  solution: "<h1>Harbor Lamps</h1>\n<p><a href=\"#address\">Find the shop</a></p>\n\n<h2>Our lamps</h2>\n<ul>\n  <li>Pier lamp</li>\n  <li>Anchor lamp</li>\n  <li>Lighthouse lamp</li>\n</ul>\n\n<h2 id=\"address\">Find us</h2>\n<p>Dock Road 4</p>\n",
  solutionNote: "The # is only in the link, never in the id. A link to another site is written the same way, with a whole address: href=\"https://…\".",
  hints: ["The attribute goes inside the opening tag, after a space: <h2 id=\"…\">.", "The link has an opening tag with href, some words, and </a>.", "Under the title: <p><a href=\"#address\">Find the shop</a></p>"],
  checks: { "place-named": "The part “Find us” has its name", "link-works": "A link under the title goes there", clean: CLEAN },
  skillChecks: { "web.start-links.apply": ["place-named", "link-works"] },
  rules: [
    { check: "place-named", label: "Looking for the name of the place", wants: 'id="address" on the title Find us', read: (page) => {
      const heading = page.all("h2").find((h) => same(page.text(h), "Find us"));
      if (!heading) return "There is no <h2> that says “Find us”.";
      const own = heading.attrs.id?.trim();
      if (own === "address") return "";
      if (own?.startsWith("#")) return "The id starts with #. The # is only for the link: write id=\"address\".";
      const other = page.byId("address");
      return own ? `The id of “Find us” is ${say(own.slice(0, 40))}. It should be “address”.` : other ? `id="address" is on <${other.tag}>. Put it on the title “Find us”.` : "The title “Find us” has no id.";
    } },
    { check: "link-works", label: "Clicking on the link", wants: "a link to #address, above the lamps", read: (page) => {
      const all = page.all("a");
      if (!all.length) return "There is no link in the page.";
      const good = all.find((a) => a.attrs.href?.trim() === "#address");
      if (!good) return linkProblem(page, all[0]) || `The link goes to ${all[0].attrs.href}. It should go to #address.`;
      const lamps = page.all("h2")[0];
      return linkProblem(page, good) || (lamps && after(page, good, lamps) ? "The link is not under the main title. Put it before the lamps." : "");
    } },
    clean,
  ],
};

// ---- A first colour -------------------------------------------------------------------

const TEAL = "teal", PALE = "#e6f2f0";
const colour = {
  id: "atlas.forms-start-colours", kind: "activity",
  title: "Your first colours",
  summary: "Write two CSS rules: one for every title, one for a single paragraph.",
  skills: ["web.start-colours.apply"],
  concept: [
    "HTML says what things are. CSS says how they look. Here, it goes between <style> and </style>, at the top of the page.",
    "A rule says who, then what: h2 { color: green; }. h2 is the selector: all the h2 of the page. Between the braces, a property, a colon, a value, and a semicolon at the end.",
    "To choose only some elements, give them a class: <p class=\"note\">. In the CSS, a class starts with a dot: .note { background-color: gold; }. The dot is only in the CSS, not in the HTML.",
    "color is the colour of the letters. background-color is the colour behind them. padding leaves some room between the words and the edge.",
  ],
  example: "<style>\n  h1 { color: darkgreen; }\n  .today { background-color: lightyellow; padding: 8px; }\n</style>\n\n<h1>Corner Bakery</h1>\n<p class=\"today\">Today: apple bread.</p>\n<p>Open until 7 pm.</p>",
  brief: "The page is black and white. The shop wants its titles in teal, and its offer on a pale background, so that people see it.",
  tasks: ["Both h2 are written in teal.", "The paragraph of the offer has the class: offer", "The class offer has the background colour #e6f2f0 and a padding of 12px. The other paragraph does not change."],
  starter: "<style>\n\n</style>\n\n<h1>Harbor Lamps</h1>\n<h2>This week</h2>\n<p>Two lamps for the price of one.</p>\n<h2>Find us</h2>\n<p>Dock Road 4</p>\n",
  solution: "<style>\n  h2 { color: teal; }\n  .offer { background-color: #e6f2f0; padding: 12px; }\n</style>\n\n<h1>Harbor Lamps</h1>\n<h2>This week</h2>\n<p class=\"offer\">Two lamps for the price of one.</p>\n<h2>Find us</h2>\n<p>Dock Road 4</p>\n",
  solutionNote: "One rule changed two titles. If the shop adds ten more parts tomorrow, their titles are teal too, and you write nothing.",
  hints: ["Write the first rule between <style> and </style>: h2 { … }", "The class goes in the opening tag of the paragraph: <p class=\"offer\">. In the CSS, write .offer with a dot.", "Inside the rule: background-color: #e6f2f0; padding: 12px;"],
  checks: { "titles-teal": "Both titles are teal", "offer-seen": "The offer has its background and some room", "others-same": "The other paragraph did not change", clean: CLEAN },
  skillChecks: { "web.start-colours.apply": ["titles-teal", "offer-seen", "others-same"] },
  rules: [
    { check: "titles-teal", label: "Looking at the two titles", wants: "color: teal on each h2", read: (page) => {
      const all = page.all("h2");
      return all.length < 2 ? "The page must keep its two h2." : first(all, (h) => colourProblem(page, h, "color", TEAL, `the title ${say(page.text(h))}`));
    } },
    { check: "offer-seen", label: "Looking at the offer", wants: "class offer, background #e6f2f0, padding 12px", read: (page) => {
      const p = page.all("p").find((el) => /two lamps/i.test(page.text(el)));
      if (!p) return "The paragraph of the offer is missing.";
      const names = (p.attrs.class ?? "").split(/\s+/).filter(Boolean);
      if (names.some((n) => n.startsWith("."))) return 'The dot is only in the CSS. In the HTML, write class="offer".';
      if (!names.includes("offer")) return page.byId("offer") === p ? 'The offer has an id, not a class. Write class="offer".' : 'The offer does not have class="offer".';
      const s = page.style(p);
      return colourProblem(page, p, "background-color", PALE, "the offer") || (["12px", "12px 12px", "0.75rem"].includes(s.padding) || (["top", "right", "bottom", "left"].every((side) => s[`padding-${side}`] === "12px")) ? "" : s.padding ? `The padding of the offer is ${s.padding}. It should be 12px.` : "The offer has no padding: its words touch the edge.");
    } },
    { check: "others-same", label: "Looking at the address", wants: "no background and no padding on the other paragraph", read: (page) => {
      const p = page.all("p").find((el) => /dock road/i.test(page.text(el)));
      if (!p) return "The paragraph “Dock Road 4” is missing.";
      const s = page.style(p);
      return s["background-color"] || s.padding ? "The address changed too. Write the rule for .offer, not for every p." : "";
    } },
    clean,
  ],
};

// ---- A page of your own ---------------------------------------------------------------------

const own = {
  id: "atlas.forms-start-page", kind: "project",
  title: "A page of your own",
  summary: "Choose a subject and build a small complete page, from an empty file.",
  skills: Object.keys(START_SKILLS),
  concept: [
    "You know enough for a real page: a title, paragraphs, parts, a list, a link and some colour. Here, the words are yours: your street, a dish you like, a club, a trip.",
    "Start small. Write the title, update the page, look. Then add one piece and look again. If something breaks, it is in the last lines you wrote.",
    "Do not write your address, your phone number or the names of other people. Invent them.",
  ],
  example: "<style>\n  h1 { color: darkgreen; }\n</style>\n\n<h1>My balcony garden</h1>\n<p>Three metres long, and full of tomatoes. <a href=\"#tools\">See the tools</a></p>\n\n<h2>What grows</h2>\n<ul>\n  <li>Tomatoes</li>\n  <li>Mint</li>\n</ul>\n\n<h2 id=\"tools\">My tools</h2>\n<p>A small shovel and an old bucket.</p>",
  brief: "Write a small page about something that you like. You choose the words. The tests only look at how it is built.",
  tasks: ["One main title (h1), and under it a paragraph of at least five words.", "At least two parts, each with its title (h2) and something under it.", "A list with at least three lines.", "A link that goes to one of the parts.", "One rule of CSS that gives a colour to your titles."],
  starter: "<style>\n\n</style>\n\n<!-- Your page starts here -->\n",
  solution: "<style>\n  h1, h2 { color: teal; }\n</style>\n\n<h1>Lentil soup</h1>\n<p>A warm soup for four people, ready in forty minutes. <a href=\"#steps\">Go to the steps</a></p>\n\n<h2>What you need</h2>\n<ul>\n  <li>A glass of red lentils</li>\n  <li>Two carrots</li>\n  <li>One onion</li>\n</ul>\n\n<h2 id=\"steps\">The steps</h2>\n<p>Cut the vegetables, add the lentils and cover with water.</p>\n<p>Wait thirty minutes, then add salt.</p>\n",
  solutionNote: "Your page is different, and that is the point. The next module adds what every page needs before it goes online: its language, its title in the browser tab, and its size on a phone.",
  hints: ["Write under the comment, one task after the other, and update the page each time.", "The titles and the list are like in “Parts, and a list”. The link is like in “A link that jumps”: an id on an h2, then href with a #.", "For the colour, between <style> and </style>: h1 { color: teal; }. Any colour is fine, if it can be read."],
  checks: { opening: "A title, and a paragraph that says more", parts: "At least two parts, and none is empty", listed: "A list with three lines or more", jumps: "A link goes to a part of the page", coloured: "Your titles have a colour", clean: CLEAN },
  skillChecks: { "web.start-tags.apply": ["opening", "clean"], "web.start-parts.apply": ["parts", "listed"], "web.start-links.apply": ["jumps"], "web.start-colours.apply": ["coloured"] },
  rules: [
    { check: "opening", label: "Reading the top of the page", wants: "one h1, then a paragraph of five words or more", read: (page) => {
      const problem = mainTitle(page);
      if (problem) return problem;
      const h1 = page.all("h1")[0], stop = page.all("h2")[0];
      const intro = page.all("p").filter((p) => after(page, p, h1) && !(stop && after(page, p, stop)));
      if (!intro.length) return "There is no paragraph between the main title and the first part.";
      const most = Math.max(...intro.map((p) => words(page.text(p))));
      return most >= 5 ? "" : `The first paragraph has ${most} word${most === 1 ? "" : "s"}. Write at least five.`;
    } },
    { check: "parts", label: "Reading each part", wants: "two h2 or more, with something under each", read: (page) => {
      const all = page.all("h2");
      if (all.length < 2) return `The page has ${all.length} part${all.length === 1 ? "" : "s"} with an h2. Write at least two.`;
      const order = inOrder(page).filter((el) => TITLES.includes(el.tag) || ["p", "li", "img", "td"].includes(el.tag));
      return first(all, (h) => { const name = page.text(h); if (!name.trim()) return "One h2 is empty."; const next = order[order.indexOf(h) + 1]; return !next || ["h1", "h2"].includes(next.tag) || (next.tag !== "img" && !page.text(next).trim()) ? `There is nothing under ${say(name)}.` : ""; });
    } },
    { check: "listed", label: "Counting the lines of the list", wants: "a ul or an ol with three li or more", read: (page) => {
      const lists = [...page.all("ul"), ...page.all("ol")];
      if (!lists.length) return "There is no list in the page.";
      const most = Math.max(...lists.map((list) => listed(page, list).filter((line) => line.trim()).length));
      return most >= 3 ? "" : `The list has ${most} line${most === 1 ? "" : "s"} with words. Write at least three.`;
    } },
    { check: "jumps", label: "Clicking on the link", wants: "a link to an id of the page", read: (page) => {
      const all = page.all("a");
      if (!all.length) return "There is no link in the page.";
      // A link to another site is welcome; it does not replace the one that jumps.
      const inside = all.filter((a) => !outsideLink(a.attrs.href ?? ""));
      return first(inside, (a) => linkProblem(page, a)) || (inside.length ? "" : 'Your links go to other places. Add one that goes to a part of this page: href="#…".');
    } },
    { check: "coloured", label: "Looking at the titles", wants: "a colour on the h1 or on the h2", read: (page) => {
      const all = [...page.all("h1"), ...page.all("h2")];
      if (!all.length) return "There is no title yet.";
      const coloured = all.filter((h) => page.style(h).color);
      if (!coloured.length) return page.css.rules.length ? "Your CSS does not change the colour of a title. Write color in a rule for h1 or h2." : "There is no CSS rule yet.";
      return first(coloured, (h) => { const rgb = solidColor(page.style(h).color); return rgb && Math.min(...rgb) > 200 ? `The title ${say(page.text(h))} is ${page.style(h).color} on a white page. Choose a darker colour.` : ""; });
    } },
    clean,
  ],
};

export const START_ITEMS = Object.freeze([title, repair, parts, link, colour, own].map((item, index) => Object.freeze({ ...item, language: "html", version: 1, number: index + 1 })));
