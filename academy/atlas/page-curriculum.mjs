// ATLAS Module 1B — Pictures, tables and forms (atlas-page-curriculum@1).
//
// Modules 0 and 1 write text, links and layout. A shop also needs pictures,
// a price table and a form. Here the learner writes HTML and CSS, not
// JavaScript: page-engine.mjs reads the page, and each check says what is wrong
// in one sentence, or nothing. That sentence is the fact an attempt stores.
// Same workspace, storage, help and freezing rules as the other modules.
import { RESULT_LENGTH, contrast, offerOf, paint, productData, shared, sharedText, solidColor } from "./page-engine.mjs";
import { splitCssValueTokens } from "./css.mjs";

export const PAGE_POLICY = "atlas-page-durable@1";
export const PAGE_SKILLS = Object.freeze({
  "web.page-pictures.apply": "Show a picture and give the words that replace it",
  "web.page-fit.apply": "Make pictures fit every screen without changing their shape",
  "web.page-tables.apply": "Build a table that can be read cell by cell",
  "web.page-fields.apply": "Give each field a label and the right type",
  "web.page-groups.apply": "Offer choices: radio buttons, lists and help text",
  "web.page-states.apply": "Show what can be clicked, and where the keyboard is",
  "web.page-search.apply": "Write the title, the description and the headings that a search result shows",
  "web.page-share.apply": "Write what other sites show of a page: a shared link, the price and the stock",
  "web.page-landing.apply": "Make a page that keeps the promise of an advert",
  "web.page-themes.apply": "Name the colours of a page, and give it a night version",
  "web.page-repair.apply": "Find the cause of a customer's complaint in HTML and CSS",
});

const CLEAN = "Every tag is closed, and every word of the code is known";
const WIDTHS = [320, 900];
const say = (v) => `“${v}”`;
const first = (list, read) => { for (const value of list) { const problem = read(value); if (problem) return problem; } return ""; };
const px = (v) => { const m = /^(-?[\d.]+)(px|rem|em)?$/.exec(v ?? ""); return m ? Number(m[1]) * (m[2] === "rem" || m[2] === "em" ? 16 : 1) : v === "thin" ? 1 : v === "medium" ? 3 : v === "thick" ? 5 : null; };
const same = (a, b) => a.replace(/\s+/g, " ").trim().toLowerCase() === b.replace(/\s+/g, " ").trim().toLowerCase();
const clean = { check: "clean", label: "Reading the code", wants: "no mistake in the tags, the attributes and the CSS", read: (page) => page.problems[0] ?? "" };

// ---- Pictures --------------------------------------------------------------

const picture = (page, src, within) => page.all("img", within).find((img) => img.attrs.src?.trim() === src) ?? null;

function altProblem(page, img, others = []) {
  const { src, alt } = img.attrs;
  if (alt === undefined) return `${src} has no alt attribute. A screen reader then reads the name of the file.`;
  const words = alt.trim();
  if (!words) return `The alt of ${src} is empty. That says “skip this picture”, but this one shows something useful.`;
  if (/\.(svg|png|jpe?g|webp)\b/i.test(words) || same(words, src.replace(/\.\w+$/, ""))) return `The alt of ${src} is ${say(words)}. That is the name of the file: say what the picture shows.`;
  if (/^(an? |the )?(image|picture|photo|drawing|icon)\b/i.test(words)) return `The alt of ${src} starts with ${say(words.split(/\s+/).slice(0, 2).join(" "))}. A screen reader already says that it is an image: start with what it shows.`;
  if (words.split(/\s+/).length < 3) return `The alt of ${src} is ${say(words)}. That is too short to replace the picture: say what a person sees.`;
  if (words.length > 150) return `The alt of ${src} has ${words.length} characters. Keep one short sentence, and write the rest in the page.`;
  const title = ["h1", "h2", "h3"].flatMap((tag) => page.all(tag)).find((h) => same(page.text(h), words));
  if (title) return `The alt of ${src} repeats the title ${say(words)}. Say what the picture adds.`;
  const twin = others.find((o) => o !== img && o.attrs.alt && same(o.attrs.alt, words));
  return twin ? `${src} and ${twin.attrs.src} have the same alt. Two different pictures need different words.` : "";
}

function sizeProblem(img, width, height) {
  const { src } = img.attrs;
  if (img.attrs.width === undefined || img.attrs.height === undefined) return `${src} has no ${img.attrs.width === undefined ? "width" : "height"} attribute. The text below jumps when the picture arrives.`;
  const [w, h] = [Number(img.attrs.width), Number(img.attrs.height)];
  if (!(w > 0 && h > 0)) return `The width and the height of ${src} must be whole numbers, without px.`;
  return Math.abs(w / h - width / height) < 0.02 ? "" : `${src} says ${w} by ${h}. The file is ${width} by ${height}: the shape is not the same.`;
}

// A percentage follows the box. A small fixed width is fine too.
function widthProblem(page, img, name = img.attrs.src) {
  return first(WIDTHS, (width) => {
    const s = page.style(img, [], width);
    const fits = (v) => v !== undefined && (/^[\d.]+%$/.test(v) ? parseFloat(v) <= 100 && parseFloat(v) > 0 : px(v) !== null && px(v) <= 280);
    if (fits(s["max-width"]) || fits(s.width)) return "";
    return s.width || (s["max-width"] && s["max-width"] !== "none") ? `${name} has ${s["max-width"] ? `max-width: ${s["max-width"]}` : `width: ${s.width}`}. On a phone it is wider than the page.` : `Nothing limits the width of ${name}. On a phone it is wider than the page.`;
  });
}
function shapeProblem(page, img, name = img.attrs.src) {
  return first(WIDTHS, (width) => {
    const s = page.style(img, [], width);
    if (s["object-fit"] === "cover" || s["object-fit"] === "contain") return "";
    if (s.height && s.height !== "auto") return `${name} has height: ${s.height}. When its width changes, the picture is squashed.`;
    return img.attrs.height !== undefined && s.height !== "auto" ? `The height attribute of ${name} still counts when CSS makes it narrower, so the picture is squashed. Write height: auto.` : "";
  });
}

const PRODUCTS = [["lamp", "lamp.svg", 600, 450], ["shelf", "shelf.svg", 600, 450], ["workshop", "workshop.svg", 1200, 600]];
const pictures = {
  id: "atlas.forms-page-pictures", kind: "activity",
  title: "A picture, and its words",
  summary: "Add the pictures of the shop, and write what they show for people who cannot see them.",
  skills: ["web.page-pictures.apply"],
  concept: [
    "<img> shows a picture. It has no closing tag. src is the name of the file.",
    "alt is the text that replaces the picture. A screen reader reads it aloud, and the browser shows it when the file does not arrive. Write what a person needs to know: “A green lamp on a wooden table”, not “lamp” and not “picture of a lamp”.",
    "Some pictures are only there to look nice. Give them an empty alt, written alt=\"\". A screen reader then skips them. Without any alt, it reads the name of the file, which helps nobody.",
    "width and height are the size of the file in pixels, without px. The browser uses them to keep the right place before the picture arrives. Without them, the text jumps while the customer is reading.",
  ],
  example: '<h2>Harbor mug</h2>\n<img src="mug.svg" alt="A white mug with a blue anchor" width="400" height="400">\n\n<!-- A line under the title, only there to look nice -->\n<img src="line.svg" alt="" width="400" height="10">',
  brief: "The page of the shop has its text, but no picture. Each comment gives the name and the size of a file. Look at the pictures of the shop, below, before you write their words.",
  tasks: [
    "Put lamp.svg in the article “Pier lamp”, shelf.svg in “Pine shelf” and workshop.svg in “Where we work”.",
    "Give each of these three pictures an alt that says what it shows, in at least three words.",
    "Put wave.svg under the main title. It is decoration: a screen reader must skip it.",
    "Give each picture the width and the height of its file.",
  ],
  starter: `<style>
  img { max-width: 100%; height: auto; }
</style>

<main>
  <h1>Harbor &amp; Pine</h1>
  <!-- wave.svg, 600 by 40, only there to look nice -->

  <article id="lamp">
    <h2>Pier lamp</h2>
    <!-- lamp.svg, 600 by 450 -->
    <p>A reading light for a small table.</p>
  </article>

  <article id="shelf">
    <h2>Pine shelf</h2>
    <!-- shelf.svg, 600 by 450 -->
    <p>One metre of books, or of plants.</p>
  </article>

  <article id="workshop">
    <h2>Where we work</h2>
    <!-- workshop.svg, 1200 by 600 -->
    <p>We build everything by the old harbor.</p>
  </article>
</main>
`,
  solution: `<style>
  img { max-width: 100%; height: auto; }
</style>

<main>
  <h1>Harbor &amp; Pine</h1>
  <img src="wave.svg" alt="" width="600" height="40">

  <article id="lamp">
    <h2>Pier lamp</h2>
    <img src="lamp.svg" alt="A green lamp on a wooden table" width="600" height="450">
    <p>A reading light for a small table.</p>
  </article>

  <article id="shelf">
    <h2>Pine shelf</h2>
    <img src="shelf.svg" alt="A pine shelf with three books and a plant" width="600" height="450">
    <p>One metre of books, or of plants.</p>
  </article>

  <article id="workshop">
    <h2>Where we work</h2>
    <img src="workshop.svg" alt="A long wooden bench, with tools on the wall" width="1200" height="600">
    <p>We build everything by the old harbor.</p>
  </article>
</main>
`,
  solutionNote: "Your words can be different. The checks cannot see whether an alt is true: read it without the picture, and ask yourself what is missing.",
  hints: [
    "The order of the attributes does not matter: <img src=\"…\" alt=\"…\" width=\"…\" height=\"…\">. There is no </img>.",
    "For wave.svg, write alt=\"\" with nothing between the quotes. Leaving alt out is not the same thing.",
    "Start each alt with what you see: “A green lamp…”. The numbers in the comments are the width, then the height.",
  ],
  checks: {
    "in-place": "Each picture is in its place",
    "words-useful": "Each useful picture has words that replace it",
    "decoration-silent": "A screen reader skips the decoration",
    "place-kept": "The text does not jump when the pictures arrive",
    clean: CLEAN,
  },
  skillChecks: { "web.page-pictures.apply": ["in-place", "words-useful", "decoration-silent", "place-kept"] },
  rules: [
    { check: "in-place", label: "Looking for the four files", wants: "three pictures in their articles, and wave.svg outside them", read: (page) => first(PRODUCTS, ([id, src]) => {
      const box = page.byId(id);
      return !box ? `The article with id="${id}" is missing.` : picture(page, src, box) ? "" : `${src} is not in the article ${say(page.text(page.all("h2", box)[0]))}.`;
    }) || (picture(page, "wave.svg") ? (page.inside(picture(page, "wave.svg"), "article") ? "wave.svg is inside an article. It belongs under the main title." : "") : "wave.svg is not in the page.") },
    { check: "words-useful", label: "Listening to the lamp, the shelf and the workshop", wants: "words that say what each picture shows", read: (page) => {
      const found = PRODUCTS.map(([, src]) => picture(page, src));
      return found.includes(null) ? `${PRODUCTS[found.indexOf(null)][1]} is not in the page yet.` : first(found, (img) => altProblem(page, img, found));
    } },
    { check: "decoration-silent", label: "Listening to the wave", wants: 'wave.svg has alt=""', read: (page) => {
      const img = picture(page, "wave.svg");
      if (!img) return "wave.svg is not in the page yet.";
      if (img.attrs.alt === undefined) return "wave.svg has no alt attribute, so a screen reader reads the name of the file.";
      return img.attrs.alt.trim() ? `The alt of wave.svg is ${say(img.attrs.alt)}. Every screen reader user has to listen to it for nothing.` : "";
    } },
    { check: "place-kept", label: "Loading the page slowly", wants: "the width and the height of each file", read: (page) => first([...PRODUCTS, ["", "wave.svg", 600, 40]], ([, src, w, h]) => { const img = picture(page, src); return img ? sizeProblem(img, w, h) : `${src} is not in the page yet.`; }) },
    clean,
  ],
};

// ---- Pictures that fit -----------------------------------------------------

const thumbs = (page) => page.all("img").filter((img) => (img.attrs.class ?? "").split(/\s+/).includes("thumb"));
const fit = {
  id: "atlas.forms-page-fit", kind: "activity",
  title: "Pictures that fit",
  summary: "Keep a wide picture inside a phone, and give three different pictures the same frame.",
  skills: ["web.page-fit.apply"],
  concept: [
    "A picture is drawn at its own size. A file of 1200 pixels is three times wider than a phone, and the whole page then slides sideways.",
    "max-width: 100% means: never wider than the box around you. A small picture stays small, and a wide one shrinks. Add height: auto, or the height attribute keeps the old height and the picture is squashed.",
    "Sometimes different pictures must have the same frame, as in a row of products. aspect-ratio: 1 / 1 makes a square frame. object-fit: cover fills it: the picture keeps its shape, and what is too long is cut off.",
    "<figure> keeps a picture and its caption together. The caption goes in <figcaption>. It is for everybody; alt is for those who do not see the picture. They should not say the same thing.",
  ],
  example: '<style>\n  .photo { max-width: 100%; height: auto; }\n  .face { width: 100%; height: auto; aspect-ratio: 3 / 4; object-fit: cover; }\n</style>\n\n<figure>\n  <img class="photo" src="team.svg" alt="Four people around a table" width="900" height="600">\n  <figcaption>The team on opening day</figcaption>\n</figure>',
  brief: "On a phone, this page slides sideways, and the three products have three different heights. Press “Phone width” above your page to see it. The HTML is right, except the last picture, which has no caption.",
  tasks: [
    "No picture is wider than its box, on a phone or on a computer.",
    "The picture of the workshop keeps its shape.",
    "The three pictures with the class “thumb” fill the same square frame, and none is squashed.",
    "Put the picture of the workshop in a figure, with a caption.",
  ],
  starter: `<style>
  .row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }

  /* Your rules for the pictures */

</style>

<main>
  <h1>New this week</h1>
  <div class="row">
    <img class="thumb" src="lamp.svg" alt="A green lamp on a table" width="600" height="450">
    <img class="thumb" src="stool.svg" alt="A tall stool with four legs" width="400" height="600">
    <img class="thumb" src="shelf.svg" alt="A pine shelf with books" width="600" height="450">
  </div>

  <h2>Where we work</h2>
  <img src="workshop.svg" alt="A long bench with tools on the wall" width="1200" height="600">
</main>
`,
  solution: `<style>
  .row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }

  img { max-width: 100%; height: auto; }
  .thumb { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; }
  figure { margin: 0; }
</style>

<main>
  <h1>New this week</h1>
  <div class="row">
    <img class="thumb" src="lamp.svg" alt="A green lamp on a table" width="600" height="450">
    <img class="thumb" src="stool.svg" alt="A tall stool with four legs" width="400" height="600">
    <img class="thumb" src="shelf.svg" alt="A pine shelf with books" width="600" height="450">
  </div>

  <h2>Where we work</h2>
  <figure>
    <img src="workshop.svg" alt="A long bench with tools on the wall" width="1200" height="600">
    <figcaption>Our workshop, by the old harbor</figcaption>
  </figure>
</main>
`,
  solutionNote: "The first rule is for every picture, so the next one that you add will fit too. .thumb comes after it and adds only what is special. A figure has a wide margin of its own: figure { margin: 0; } removes it.",
  hints: [
    "Start with one rule for every picture: img { max-width: …; height: …; }. Look at the page at phone width after it.",
    "A frame needs three things: a width of 100%, a shape (aspect-ratio) and a way to fill it (object-fit). Put them on .thumb.",
    "If a thumb is still tall, its height attribute wins over aspect-ratio. height: auto gives the decision back to CSS. For the caption: <figure>, the img, <figcaption>…</figcaption>, </figure>.",
  ],
  checks: {
    "never-wider": "No picture is wider than its box",
    "keeps-shape": "The workshop keeps its shape",
    "same-frame": "The three products fill the same square frame",
    caption: "The workshop has its caption",
    clean: CLEAN,
  },
  skillChecks: { "web.page-fit.apply": ["never-wider", "keeps-shape", "same-frame", "caption"] },
  rules: [
    { check: "never-wider", label: "Opening the page on a phone and on a computer", wants: "every picture stays inside its box", read: (page) => (page.all("img").length < 4 ? "One of the four pictures is missing." : first(page.all("img"), (img) => widthProblem(page, img))) },
    { check: "keeps-shape", label: "Making the window narrower", wants: "the height follows the width", read: (page) => { const img = picture(page, "workshop.svg"); return img ? shapeProblem(page, img) : "workshop.svg is missing."; } },
    { check: "same-frame", label: "Comparing the three products", wants: "three square frames, filled, with nothing squashed", read: (page) => (thumbs(page).length !== 3 ? "The three pictures need the class “thumb”." : first(thumbs(page), (img) => first(WIDTHS, (width) => {
      const s = page.style(img, [], width), { src } = img.attrs;
      if (!["cover", "contain"].includes(s["object-fit"])) return `${src} has no object-fit that keeps its shape, so a square frame squashes it.`;
      if (s["object-fit"] === "contain") return `${src} has object-fit: contain. It keeps its shape, but leaves empty bands: the frame is not filled.`;
      const fixed = px(s.height);
      if (fixed && fixed === px(s.width)) return "";
      if (s.width !== "100%") return `${src} does not take the whole width of its place. Write width: 100%.`;
      const [a, b = 1] = (s["aspect-ratio"] ?? "0").split("/").map(Number);
      if (!a || a !== b) return s["aspect-ratio"] ? `${src} has aspect-ratio: ${s["aspect-ratio"]}. A square is 1 / 1.` : `Nothing gives ${src} a square frame.`;
      return s.height === "auto" ? "" : `The height of ${src} is not auto, so its aspect-ratio is ignored.`;
    }))) },
    { check: "caption", label: "Reading under the workshop", wants: "a figure with the picture and a caption", read: (page) => {
      const img = picture(page, "workshop.svg"), box = img && page.inside(img, "figure");
      if (!img) return "workshop.svg is missing.";
      if (!box) return "workshop.svg is not inside a <figure>.";
      const caption = page.all("figcaption", box)[0];
      if (!page.text(caption)) return caption ? "The <figcaption> is empty." : "The <figure> has no <figcaption>.";
      return same(page.text(caption), img.attrs.alt ?? "") ? "The caption and the alt say the same thing. A screen reader reads it twice." : "";
    } },
    clean,
  ],
};

// ---- Tables ------------------------------------------------------------------

const rowsOf = (page, table) => page.all("tr", table).map((tr) => ({ tr, cells: tr.children.filter((c) => c.tag === "th" || c.tag === "td") }));
const PRICES = [["France", "€4.90", "€12.00"], ["Portugal", "€6.50", "€15.00"], ["Norway", "€9.00", "€21.00"]];
const COLUMNS = ["Country", "Standard", "Express"];
const theTable = (page) => page.all("table")[0] ?? null;

const valuesProblem = (columns, lines) => (page) => {
  const table = theTable(page);
  if (!table) return "There is no table yet.";
  const [head, ...rows] = rowsOf(page, table);
  const words = (row) => row?.cells.map((c) => page.text(c)) ?? [];
  if (!same(words(head).join("|"), columns.join("|"))) return `The first row says ${say(words(head).join(", "))}. It should say ${say(columns.join(", "))}.`;
  if (rows.length !== lines.length) return `The table has ${rows.length} row${rows.length === 1 ? "" : "s"} below the headings, not ${lines.length}.`;
  return first(lines, (line, i) => { const got = words(rows[lines.indexOf(line)]); return same(got.join("|"), line.join("|")) ? "" : `One row says ${say(got.join(", "))}. It should say ${say(line.join(", "))}.`; });
};
const headingsProblem = (page) => {
  const table = theTable(page);
  if (!table) return "There is no table yet.";
  const [head, ...rows] = rowsOf(page, table);
  if (!head) return "The table has no row.";
  return first(head.cells, (c) => (c.tag !== "th" ? `${say(page.text(c))} is in a <td>. The name of a column goes in a <th>.` : c.attrs.scope === "col" ? "" : `The heading ${say(page.text(c))} needs scope="col".`)) ||
    first(rows, ({ cells: [c] }) => (!c ? "A row is empty." : c.tag !== "th" ? `${say(page.text(c))} is in a <td>. It is the name of its row: use a <th>.` : c.attrs.scope === "row" ? "" : `${say(page.text(c))} needs scope="row".`)) ||
    first(rows.flatMap((r) => r.cells.slice(1)), (c) => (c.tag === "td" ? "" : `${say(page.text(c))} is a value, not a heading: use a <td>.`));
};
const captionProblem = (page) => { const table = theTable(page); if (!table) return "There is no table yet."; const c = page.all("caption", table)[0]; return !c ? "The table has no <caption>." : page.text(c) ? "" : "The <caption> is empty."; };
const alignedProblem = (page) => { const table = theTable(page); if (!table) return "There is no table yet."; const cells = page.all("td", table); return cells.length ? first(cells, (c) => (["right", "end"].includes(page.inherited(c, "text-align")) ? "" : `${say(page.text(c))} is not on the right of its column.`)) : "The table has no value yet."; };
const slideProblem = (page) => {
  const table = theTable(page);
  if (!table) return "There is no table yet.";
  for (let up = page.parent(table); up; up = page.parent(up)) if (["auto", "scroll"].includes(page.style(up, [], 320)["overflow-x"])) return "";
  return ["auto", "scroll"].includes(page.style(table, [], 320)["overflow-x"]) ? "overflow-x is on the table itself, where it does nothing. Put it on a <div> around the table." : "Nothing around the table can slide, so a narrow screen makes the whole page slide.";
};

const tables = {
  id: "atlas.forms-page-table", kind: "activity",
  title: "The price table",
  summary: "Turn three sentences into a table that a screen reader can explain cell by cell.",
  skills: ["web.page-tables.apply"],
  concept: [
    "A table is for facts with two directions, such as a price for each country and each way of sending. It is not for placing blocks side by side: Module 1 did that with grid.",
    "<table> holds rows, <tr>. Each row holds cells: <th> for a heading, <td> for a value. <thead> holds the row of headings and <tbody> the others. <caption>, first inside the table, is its title.",
    "scope says which cells a heading names: scope=\"col\" for its column, scope=\"row\" for its row. A screen reader can then say “Norway, Express, €21.00”. Without headings, it only says “€21.00”.",
    "People compare numbers from right to left, so align them on the right. And a table cannot always shrink: put it in a <div> with overflow-x: auto. On a phone, the table slides and the page stays still.",
  ],
  example: '<style>\n  .slide { overflow-x: auto; }\n  td { text-align: right; }\n</style>\n\n<div class="slide">\n  <table>\n    <caption>Opening hours</caption>\n    <thead>\n      <tr><th scope="col">Day</th><th scope="col">Opens</th></tr>\n    </thead>\n    <tbody>\n      <tr><th scope="row">Monday</th><td>9:00</td></tr>\n    </tbody>\n  </table>\n</div>',
  brief: "Customers keep asking the price of delivery, although the page says it. Three sentences are hard to compare. Make one table with a row for each country.",
  tasks: [
    "Replace the three sentences by a table with the columns Country, Standard and Express, and a row for each country, in the same order.",
    "Give the table a caption.",
    "Use heading cells for the names of the columns and of the countries, with the right scope.",
    "Align the prices on the right.",
    "On a phone, the table can slide without the page.",
  ],
  starter: `<style>
  table { border-collapse: collapse; }
  th, td { padding: 8px 12px; border-bottom: 1px solid #c9d1d8; }

</style>

<main>
  <h1>Delivery</h1>
  <p>France: standard €4.90, express €12.00.</p>
  <p>Portugal: standard €6.50, express €15.00.</p>
  <p>Norway: standard €9.00, express €21.00.</p>
</main>
`,
  solution: `<style>
  table { border-collapse: collapse; }
  th, td { padding: 8px 12px; border-bottom: 1px solid #c9d1d8; }
  td { text-align: right; }
  .slide { overflow-x: auto; }
</style>

<main>
  <h1>Delivery</h1>
  <div class="slide">
    <table>
      <caption>Price of delivery by country</caption>
      <thead>
        <tr><th scope="col">Country</th><th scope="col">Standard</th><th scope="col">Express</th></tr>
      </thead>
      <tbody>
        <tr><th scope="row">France</th><td>€4.90</td><td>€12.00</td></tr>
        <tr><th scope="row">Portugal</th><td>€6.50</td><td>€15.00</td></tr>
        <tr><th scope="row">Norway</th><td>€9.00</td><td>€21.00</td></tr>
      </tbody>
    </table>
  </div>
</main>
`,
  solutionNote: "Only the values are in <td>, so one short rule aligns all the prices. The names of the countries are headings too: they name their row.",
  hints: [
    "Write the row of headings first: <tr>, three <th scope=\"col\">, </tr>. Then copy one row for each country.",
    "In a row, the country is a <th scope=\"row\"> and the two prices are <td>. Write the prices with the € sign, as in the sentences.",
    "For the phone: <div class=\"slide\"> around the table, and .slide { overflow-x: auto; } in the style. For the prices: td { text-align: right; }.",
  ],
  checks: {
    "values-right": "The table gives the right prices",
    "table-title": "The table has a title of its own",
    "headings-named": "Each price can be read with its country and its column",
    "numbers-right": "The prices are aligned on the right",
    "table-slides": "On a phone, the table slides and the page does not",
    clean: CLEAN,
  },
  skillChecks: { "web.page-tables.apply": ["values-right", "table-title", "headings-named", "numbers-right", "table-slides"] },
  rules: [
    { check: "values-right", label: "Comparing with the three sentences", wants: "three columns, and the prices of the three countries", read: valuesProblem(COLUMNS, PRICES) },
    { check: "table-title", label: "Reading the caption", wants: "a caption with some words", read: captionProblem },
    { check: "headings-named", label: "Listening to the table", wants: "headings in <th> with their scope, values in <td>", read: headingsProblem },
    { check: "numbers-right", label: "Comparing the prices", wants: "every price on the right", read: alignedProblem },
    { check: "table-slides", label: "Opening the page on a phone", wants: "a box around the table with overflow-x: auto", read: slideProblem },
    clean,
  ],
};

// ---- Fields -------------------------------------------------------------------

function labelOf(page, field) {
  const id = field.attrs.id?.trim();
  const label = (id && page.all("label").find((l) => l.attrs.for?.trim() === id)) || page.inside(field, "label");
  if (!label) return "";
  const own = (node) => (node === field || node.tag === "select" || node.tag === "textarea" ? "" : node.type === "text" ? node.text : node.children.map(own).join(""));
  return own(label).replace(/\s+/g, " ").trim();
}
const nameField = (field) => (field.attrs.id ? `#${field.attrs.id}` : field.attrs.value ? `the field with value="${field.attrs.value}"` : `a field <${field.tag}>`);
function labelProblem(page, field) {
  if (labelOf(page, field)) return "";
  const loose = page.all("label").find((l) => l.attrs.for && !page.byId(l.attrs.for.trim()));
  return `${nameField(field)} has no label${loose ? `, and the label ${say(page.text(loose))} points to #${loose.attrs.for.trim()}, which does not exist` : ". Text next to a field does not name it"}.`;
}
const FIELDS = [["name", "text", "name"], ["email", "email", "email"], ["phone", "tel", "tel"], ["postcode", "text", "postal-code"]];
const fieldsOf = (read) => (page) => first(FIELDS, (spec) => { const field = page.byId(spec[0]); return field?.tag === "input" ? read(page, field, spec) : `The input with id="${spec[0]}" is missing.`; });
function sendProblem(page) {
  const form = page.all("form")[0];
  if (!form) return "There is no <form>.";
  const send = page.all("button", form).find((b) => !b.attrs.type || same(b.attrs.type, "submit"));
  if (!send) return page.all("button", form).length ? 'The button has type="button", so it does not send the form.' : page.all("button").length ? "The button is outside the form, so it sends nothing." : "The form has no button.";
  return page.text(send) ? "" : "The button has no words.";
}

const fields = {
  id: "atlas.forms-page-fields", kind: "activity",
  title: "Fields that people can fill in",
  summary: "Name each field, call the right keyboard, and let the phone fill in what it already knows.",
  skills: ["web.page-fields.apply"],
  concept: [
    "A form is a <form> with fields and a button. Each field needs a <label>. The label and the field meet through an id: <label for=\"city\"> names <input id=\"city\">. Then a tap on the word opens the field, and a screen reader says the word.",
    "placeholder is not a label: it disappears as soon as the customer types. Use it for an example, or not at all.",
    "type tells the phone which keyboard to show: email has an @, tel has big digits. The browser also refuses an email without @. A postcode is not a number: some have letters, and some start with 0.",
    "name is the name under which the answer is sent; a field without it is not sent. autocomplete says what the field is about, so that the browser can fill it in: name, email, tel, postal-code. required refuses an empty field.",
  ],
  example: '<form>\n  <label for="city">City</label>\n  <input id="city" name="city" autocomplete="address-level2" required>\n\n  <label for="site">Your website (optional)</label>\n  <input id="site" name="site" type="url" autocomplete="url">\n\n  <button>Save</button>\n</form>',
  brief: "Half of the customers leave at this form. The words are next to the fields, but nothing connects them, and a phone shows the same keyboard everywhere. The ids are already right: keep them.",
  tasks: [
    "Give each field its own label. The label of the phone number says that it is optional.",
    "Give email and phone the type that calls the right keyboard.",
    "Give each field the name that is equal to its id, and the right autocomplete: name, email, tel and postal-code.",
    "Every field is required, except the phone number.",
    "Add a button that sends the form.",
  ],
  starter: `<style>
  form { display: grid; gap: 6px; max-width: 360px; }
  input { min-height: 44px; padding: 8px; }
  button { min-height: 44px; margin-top: 12px; }
</style>

<main>
  <h1>Your details</h1>
  <form>
    Name
    <input id="name">

    <input id="email" placeholder="Email">

    Phone
    <input id="phone">

    Postcode
    <input id="postcode">

  </form>
</main>
`,
  solution: `<style>
  form { display: grid; gap: 6px; max-width: 360px; }
  input { min-height: 44px; padding: 8px; }
  button { min-height: 44px; margin-top: 12px; }
</style>

<main>
  <h1>Your details</h1>
  <form>
    <label for="name">Name</label>
    <input id="name" name="name" autocomplete="name" required>

    <label for="email">Email</label>
    <input id="email" name="email" type="email" autocomplete="email" required>

    <label for="phone">Phone (optional)</label>
    <input id="phone" name="phone" type="tel" autocomplete="tel">

    <label for="postcode">Postcode</label>
    <input id="postcode" name="postcode" autocomplete="postal-code" required>

    <button>Continue</button>
  </form>
</main>
`,
  solutionNote: "In a form, a <button> without type sends the form. An <input> without type is a text field, which is right for a name and for a postcode. A label can also be written around its field.",
  hints: [
    "Start with one field: <label for=\"name\">Name</label>, then the input with id=\"name\". Tap on the word in your page: the field must open.",
    "In your page, the email has only a placeholder. Write a real label, and type=\"email\" on the input. For the phone, the type is tel.",
    "One complete field: <input id=\"postcode\" name=\"postcode\" autocomplete=\"postal-code\" required>. required has no value. The button goes before </form>.",
  ],
  checks: {
    "labels-linked": "A tap on the word opens its field",
    "right-keyboard": "A phone shows the right keyboard",
    "filled-in": "The browser can fill in the form, and each answer has a name",
    "required-right": "Only the phone number can stay empty, and the label says it",
    "can-send": "A button sends the form",
    clean: CLEAN,
  },
  skillChecks: { "web.page-fields.apply": ["labels-linked", "right-keyboard", "filled-in", "required-right", "can-send"] },
  rules: [
    { check: "labels-linked", label: "Tapping on each word", wants: "a label for each field", read: fieldsOf((page, field) => labelProblem(page, field)) },
    { check: "right-keyboard", label: "Opening each field on a phone", wants: "type email and tel, and plain text for the two others", read: fieldsOf((page, field, [id, type]) => { const got = (field.attrs.type ?? "text").trim().toLowerCase(); return got === type ? "" : got === "number" ? `#${id} has type="number". ${id === "postcode" ? "A postcode can start with 0 or have letters" : "It is not a quantity"}.` : `#${id} has type="${got}", not "${type}".`; }) },
    { check: "filled-in", label: "Filling in the form in one tap", wants: "the right name and autocomplete on each field", read: fieldsOf((page, field, [id, , auto]) => (field.attrs.name?.trim() !== id ? (field.attrs.name ? `#${id} has name="${field.attrs.name}", not "${id}".` : `#${id} has no name, so its answer is not sent.`) : field.attrs.autocomplete?.trim().toLowerCase() === auto ? "" : field.attrs.autocomplete ? `#${id} has autocomplete="${field.attrs.autocomplete}", not "${auto}".` : `#${id} has no autocomplete.`)) },
    { check: "required-right", label: "Leaving each field empty", wants: "three required fields, and an optional phone number", read: fieldsOf((page, field, [id]) => {
      const required = field.attrs.required !== undefined;
      if (id !== "phone") return required ? "" : `#${id} is not required.`;
      return required ? "#phone is required, but it is optional." : /optional/i.test(labelOf(page, field)) ? "" : "The label of #phone does not say “optional”.";
    }) },
    { check: "can-send", label: "Sending the form", wants: "a button inside the form, with words", read: sendProblem },
    clean,
  ],
};

// ---- Choices ------------------------------------------------------------------

const radiosOf = (page) => page.all("input").filter((i) => same(i.attrs.type ?? "", "radio"));
const oneChoiceProblem = (page, name, values, chosen) => {
  const radios = radiosOf(page);
  if (radios.length !== values.length) return `There ${radios.length === 1 ? "is 1 radio button" : `are ${radios.length} radio buttons`}, not ${values.length}.`;
  return first(radios, (r) => (r.attrs.name?.trim() === name ? "" : r.attrs.name ? `One radio button has name="${r.attrs.name}", not "${name}". With different names, both can be chosen.` : "One radio button has no name. Without the same name, both can be chosen.")) ||
    first(values, (v) => (radios.some((r) => r.attrs.value?.trim() === v) ? "" : `No radio button has value="${v}".`)) ||
    (chosen === null ? "" : radios.filter((r) => r.attrs.checked !== undefined).map((r) => r.attrs.value?.trim()).join() === chosen ? "" : `When the page opens, ${say(chosen)} is not the only one chosen.`);
};
const groupProblem = (page) => {
  const radios = radiosOf(page);
  if (!radios.length) return "There is no radio button yet.";
  const box = page.inside(radios[0], "fieldset");
  if (!box || radios.some((r) => page.inside(r, "fieldset") !== box)) return "The radio buttons are not together in one <fieldset>.";
  const legend = box.children.find((c) => c.type === "element");
  return legend?.tag === "legend" ? (page.text(legend) ? "" : "The <legend> is empty.") : "The <fieldset> does not start with a <legend>. A screen reader does not say what the choice is about.";
};
function listProblem(page, id, choices) {
  const list = page.byId(id);
  if (list?.tag !== "select") return `There is no <select> with id="${id}".`;
  const options = page.all("option", list).map((o) => ({ words: page.text(o), value: (o.attrs.value ?? page.text(o)).trim() }));
  if (!options[0] || options[0].value !== "") return "The first option does not have value=\"\", so a customer can forget to choose and send the first country.";
  if (!options[0].words) return "The first option is empty. Write words such as “Choose a country”.";
  if (!same(options.slice(1).map((o) => o.words).join("|"), choices.join("|"))) return `The list offers ${say(options.slice(1).map((o) => o.words).join(", "))}, not ${say(choices.join(", "))}.`;
  if (new Set(options.map((o) => o.value)).size !== options.length || options.slice(1).some((o) => !o.value)) return "Two options have the same value, or one has none.";
  return list.attrs.required === undefined ? `#${id} is not required, so the empty choice can be sent.` : list.attrs.name ? "" : `#${id} has no name, so the answer is not sent.`;
}

const groups = {
  id: "atlas.forms-page-choices", kind: "activity",
  title: "One choice, or several",
  summary: "Offer a choice between two ways of delivery, a list of countries and a note with its help text.",
  skills: ["web.page-groups.apply"],
  concept: [
    "A checkbox is yes or no. Radio buttons are one choice among several. What makes them a group is not their place in the page: it is the same name. With different names, all of them can be chosen.",
    "value is what is sent when a button is chosen. Without it, the shop receives “on” and does not know which one. checked chooses one when the page opens.",
    "Each radio button has its own label, but the question also needs words. Put the group in a <fieldset>, and the question in a <legend>, first inside it. A screen reader then says “Delivery, At home”.",
    "<select> is a list of <option>. Give the first one value=\"\" and words such as “Choose a country”: with required, the customer has to choose. For a help text, write its id in the aria-describedby of the field: the screen reader reads it after the label.",
  ],
  example: '<fieldset>\n  <legend>Size</legend>\n  <input type="radio" id="small" name="size" value="small" checked>\n  <label for="small">Small</label>\n  <input type="radio" id="large" name="size" value="large">\n  <label for="large">Large</label>\n</fieldset>\n\n<label for="message">Text on the card</label>\n<input id="message" name="message" maxlength="40" aria-describedby="message-help">\n<p id="message-help">40 letters at most.</p>',
  brief: "The delivery step was written in a hurry. A customer can choose both ways at the same time, the country is a free text, and nobody hears the limit of the note.",
  tasks: [
    "The two radio buttons are one choice, called delivery, with the values home and pickup. Home is chosen when the page opens.",
    "Put them in a group with the title “Delivery”.",
    "Replace the field #country by a list: first “Choose a country”, which cannot be sent, then France, Portugal and Norway. Keep the id and a name.",
    "The note accepts 200 characters at most, and its help text is connected to it.",
    "Every field has its label.",
  ],
  starter: `<style>
  form { display: grid; gap: 8px; max-width: 360px; }
  select, textarea, button { min-height: 44px; }
</style>

<main>
  <h1>Delivery</h1>
  <form>
    <p>Delivery</p>
    <div><input type="radio" id="home" name="home"> At home</div>
    <div><input type="radio" id="pickup" name="pickup"> At the shop</div>

    <label for="country">Country</label>
    <input id="country" name="country">

    <label for="note">Note for the driver</label>
    <textarea id="note" name="note"></textarea>
    <p id="note-help">200 characters at most.</p>

    <button>Continue</button>
  </form>
</main>
`,
  solution: `<style>
  form { display: grid; gap: 8px; max-width: 360px; }
  select, textarea, button { min-height: 44px; }
</style>

<main>
  <h1>Delivery</h1>
  <form>
    <fieldset>
      <legend>Delivery</legend>
      <div><input type="radio" id="home" name="delivery" value="home" checked> <label for="home">At home</label></div>
      <div><input type="radio" id="pickup" name="delivery" value="pickup"> <label for="pickup">At the shop</label></div>
    </fieldset>

    <label for="country">Country</label>
    <select id="country" name="country" required>
      <option value="">Choose a country</option>
      <option>France</option>
      <option>Portugal</option>
      <option>Norway</option>
    </select>

    <label for="note">Note for the driver</label>
    <textarea id="note" name="note" maxlength="200" aria-describedby="note-help"></textarea>
    <p id="note-help">200 characters at most.</p>

    <button>Continue</button>
  </form>
</main>
`,
  solutionNote: "An <option> without value sends its own words. Two radio buttons need two ids, because a label points to one field, but the same name.",
  hints: [
    "Try your page: choose “At home”, then “At the shop”. If both stay chosen, look at their name.",
    "A <fieldset> replaces the <p>, goes around the two radio buttons, and starts with <legend>Delivery</legend>. The words next to each button go in a label.",
    "The list: <select id=\"country\" name=\"country\" required>, then <option value=\"\">Choose a country</option>, then one option for each country. For the note: maxlength=\"200\" and aria-describedby=\"note-help\".",
  ],
  checks: {
    "one-choice": "Only one way of delivery can be chosen, and the shop knows which",
    "group-named": "The question of the two buttons is heard",
    "country-list": "The customer has to choose a country",
    "note-helped": "The limit of the note is kept and heard",
    "labels-linked": "Every field has its label",
    clean: CLEAN,
  },
  skillChecks: { "web.page-groups.apply": ["one-choice", "group-named", "country-list", "note-helped", "labels-linked"] },
  rules: [
    { check: "one-choice", label: "Choosing both ways", wants: "two radio buttons named delivery, with their values, and home chosen", read: (page) => oneChoiceProblem(page, "delivery", ["home", "pickup"], "home") },
    { check: "group-named", label: "Listening to the choice", wants: "a fieldset that starts with a legend", read: (page) => groupProblem(page) },
    { check: "country-list", label: "Sending without a country", wants: "a required list that starts with an empty choice", read: (page) => listProblem(page, "country", ["France", "Portugal", "Norway"]) },
    { check: "note-helped", label: "Writing a long note", wants: "a limit of 200, and the help text connected", read: (page) => {
      const note = page.byId("note"), help = page.byId("note-help");
      if (note?.tag !== "textarea") return 'The <textarea> with id="note" is missing.';
      if (note.attrs.maxlength?.trim() !== "200") return note.attrs.maxlength ? `The note stops at ${note.attrs.maxlength} characters, not 200.` : "Nothing stops the note at 200 characters.";
      if (!page.text(help)) return "The help text #note-help is missing.";
      return (note.attrs["aria-describedby"] ?? "").split(/\s+/).includes("note-help") ? "" : "Nothing connects the help text to the note.";
    } },
    { check: "labels-linked", label: "Tapping on each word", wants: "a label for each field", read: (page) => first([...page.all("input"), ...page.all("select"), ...page.all("textarea")], (f) => labelProblem(page, f)) },
    clean,
  ],
};

// ---- States --------------------------------------------------------------------

const FOCUS = ["focus", "focus-visible"];
function contrastProblem(page, el, states, when) {
  const p = paint(page, el, states);
  const [a, b] = [solidColor(p.color), solidColor(p.background)];
  if (!a || !b) return `The colour ${a ? p.background : p.color} cannot be measured here. Write it as #rrggbb.`;
  const ratio = contrast(a, b);
  return ratio >= 4.5 ? "" : `${say(page.text(el))}${when}: ${p.color} on ${p.background} has a contrast of ${(Math.floor(ratio * 10) / 10).toFixed(1)}. It needs 4.5.`;
}
// What the eye can see: the colours, and every other rule except the shape of the mouse.
const look = (page, el, states) => {
  const { color, background } = paint(page, el, states);
  const others = Object.entries(page.style(el, states)).filter(([p]) => !["color", "background-color", "cursor", "outline-offset"].includes(p));
  return JSON.stringify([color, background, others.sort()]);
};
function focusProblem(page, el) {
  const s = page.style(el, FOCUS);
  if (s["outline-style"] && s["outline-style"] !== "none" && (px(s["outline-width"] ?? "medium") ?? 0) >= 2) {
    const [ring, behind] = [solidColor(s["outline-color"] === "currentcolor" || !s["outline-color"] ? paint(page, el, FOCUS).color : s["outline-color"]), solidColor(paint(page, page.parent(el) ?? el).background)];
    return ring && behind && contrast(ring, behind) < 3 ? `The outline of ${say(page.text(el))} is almost the colour of the page. It needs a contrast of 3.` : "";
  }
  return s["outline-style"] === "none" ? `Nothing shows that the keyboard is on ${say(page.text(el))}: its outline is removed.` : s["outline-style"] ? `The outline of ${say(page.text(el))} is thinner than 2 pixels.` : `No rule shows the keyboard on ${say(page.text(el))}. Give it an outline of 2 pixels or more.`;
}
const buy = (page) => page.byId("add"), sold = (page) => page.byId("sold"), more = (page) => page.byId("more");
const three = (read) => (page) => (buy(page)?.tag === "button" && sold(page)?.attrs.disabled !== undefined && more(page)?.tag === "a" ? read(page) : "Keep the two buttons and the link of the page, with their ids.");

const states = {
  id: "atlas.forms-page-states", kind: "activity",
  title: "Hover, focus, sold out",
  summary: "Show what can be clicked, where the keyboard is, and what does not work today.",
  skills: ["web.page-states.apply"],
  concept: [
    "A rule can wait for a moment. button:hover is for the button under the mouse. A phone has no mouse, so hover may help but must never be the only sign.",
    "People who use the keyboard move with the Tab key. The browser draws an outline around the element that has the focus. If you remove it, they are lost. Draw a better one with :focus-visible: outline: 3px solid, and outline-offset for a little air.",
    ":disabled is for a button that does not work. It must look different, and it must not react to the mouse. A :hover rule also applies to a disabled button, so write the :disabled rule after it, with its own background.",
    "Text must stand out from its background: a contrast of at least 4.5 to 1. White on black has 21. Count again under the mouse, where the colours change. And a finger needs about 44 pixels of height.",
  ],
  example: '<style>\n  .tab { min-height: 44px; color: #ffffff; background: #1d3f72; }\n  .tab:hover { background: #122a4f; }\n  .tab:focus-visible { outline: 3px solid #b45309; outline-offset: 2px; }\n  .tab:disabled { color: #4a4a4a; background: #dddddd; cursor: not-allowed; }\n</style>\n\n<button class="tab">Open</button>',
  brief: "A designer found that the blue frame around the buttons “looked ugly” and removed it. Since then, nobody can use the shop with a keyboard. The words are also too pale, and the sold-out button looks alive. Change only the CSS. Press Tab in your page to try it.",
  tasks: [
    "The words of the first button have a contrast of 4.5 or more, also under the mouse.",
    "The first button and the link change under the mouse.",
    "With the keyboard, both show an outline of 2 pixels or more that is easy to see.",
    "The sold-out button looks different from the first, and does not change under the mouse.",
    "Both buttons are at least 44 pixels high.",
  ],
  starter: `<style>
  button { padding: 6px 16px; border: 0; border-radius: 6px; color: #ffffff; background: #8fc1b9; }
  button:hover { background: #a9d3cc; }
  button:focus, a:focus { outline: none; }
  a { color: #0b5cad; }
</style>

<main>
  <h1>Pier lamp</h1>
  <p>€24. In the shop since Monday.</p>
  <button id="add">Add to basket</button>
  <button id="sold" disabled>Large, sold out</button>
  <p><a id="more" href="#delivery">Price of delivery</a></p>
  <h2 id="delivery">Delivery</h2>
  <p>€4.90 in France.</p>
</main>
`,
  solution: `<style>
  button { min-height: 44px; padding: 6px 16px; border: 0; border-radius: 6px; color: #ffffff; background: #1b6257; }
  button:hover { background: #124239; }
  button:disabled { color: #4a4f54; background: #dde1e4; cursor: not-allowed; }
  a { color: #0b5cad; }
  a:hover { color: #073d73; text-decoration: none; }
  button:focus-visible, a:focus-visible { outline: 3px solid #b45309; outline-offset: 2px; }
</style>

<main>
  <h1>Pier lamp</h1>
  <p>€24. In the shop since Monday.</p>
  <button id="add">Add to basket</button>
  <button id="sold" disabled>Large, sold out</button>
  <p><a id="more" href="#delivery">Price of delivery</a></p>
  <h2 id="delivery">Delivery</h2>
  <p>€4.90 in France.</p>
</main>
`,
  solutionNote: "button:hover and button:disabled weigh the same, so the last one wins: that is why :disabled comes after. The rule outline: none had to go, or to be replaced by a better outline.",
  hints: [
    "Start with the words: a darker background on button, such as #1b6257, and an even darker one on button:hover.",
    "Remove the rule that says outline: none. Then write one rule for button:focus-visible and a:focus-visible, with outline: 3px solid and a strong colour.",
    "After button:hover, write button:disabled { … } with another color and another background. Give button min-height: 44px, and write a rule for a:hover.",
  ],
  checks: {
    readable: "The words of the button can be read, also under the mouse",
    "reacts-hover": "The button and the link react to the mouse",
    "focus-seen": "With the keyboard, you see where you are",
    "sold-out-clear": "The sold-out button looks sold out, and stays still",
    "big-enough": "Both buttons are big enough for a finger",
    clean: CLEAN,
  },
  skillChecks: { "web.page-states.apply": ["readable", "reacts-hover", "focus-seen", "sold-out-clear", "big-enough"] },
  rules: [
    { check: "readable", label: "Measuring the contrast", wants: "4.5 or more, with and without the mouse", read: three((page) => contrastProblem(page, buy(page), [], "") || contrastProblem(page, buy(page), ["hover"], " under the mouse") || contrastProblem(page, more(page), [], "") || contrastProblem(page, more(page), ["hover"], " under the mouse")) },
    { check: "reacts-hover", label: "Moving the mouse over each", wants: "a visible change on the button and on the link", read: three((page) => first([buy(page), more(page)], (el) => (look(page, el, []) === look(page, el, ["hover"]) ? `${say(page.text(el))} looks the same under the mouse.` : ""))) },
    { check: "focus-seen", label: "Pressing Tab", wants: "a clear outline of 2 pixels or more on both", read: three((page) => focusProblem(page, buy(page)) || focusProblem(page, more(page))) },
    { check: "sold-out-clear", label: "Moving the mouse over the sold-out button", wants: "another look than the first button, and no change", read: three((page) => {
      if (look(page, sold(page), []) === look(page, buy(page), [])) return "The sold-out button looks exactly like the other one.";
      return look(page, sold(page), []) === look(page, sold(page), ["hover"]) ? "" : "The sold-out button changes under the mouse, as if it worked. Look at the order of :hover and :disabled.";
    }) },
    { check: "big-enough", label: "Pressing with a finger", wants: "min-height of 44px or more", read: three((page) => first([buy(page), sold(page)], (el) => { const s = page.style(el); const h = Math.max(px(s["min-height"]) ?? 0, px(s.height) ?? 0); return h >= 44 ? "" : `${say(page.text(el))} is ${h ? `${h} pixels high at least` : "as high as its text"}. Give it min-height: 44px.`; })) },
    clean,
  ],
};

// ---- Repair ---------------------------------------------------------------------

const KEPT = ["Pine shelf", "€38", "Sizes", "Your order", "Send my order"];
const repair = {
  id: "atlas.forms-page-repair", kind: "activity",
  title: "Six complaints, six causes",
  summary: "Read what customers say about a page, and repair the HTML and the CSS behind it.",
  skills: ["web.page-repair.apply"],
  concept: [
    "A customer describes what happens, never the cause. “The page moves sideways” can be a picture, a table or a wide box. Do the same thing as the customer first, and look.",
    "Then ask which part of the code decides this. What a screen reader says comes from alt, label, th, legend. What a tap does comes from for and id. What the eye sees comes from the CSS.",
    "Repair the smallest thing that explains the complaint, then try again. A page rewritten from zero loses what was right.",
    "Some complaints have the same cause, and one line can hide two. After each repair, check the others again.",
  ],
  example: 'Complaint: “I tap on the word City and nothing happens.”\n\n<label for="town">City</label>\n<input id="city" name="city">\n\nCause: the label points to #town, and the field is #city.\nRepair: for="city". The rest of the page does not change.',
  brief: "The page of the Pine shelf is online, and six messages arrived. Find the cause of each one. The code looks right at first, as real mistakes do.",
  tasks: [
    "“On my phone, the whole page moves sideways.”",
    "“My screen reader says: shelf dot svg. What do you sell?”",
    "“In your table I hear forty-five, sixty… of what?”",
    "“I tap on the word Email and nothing happens.”",
    "“I could choose Oak and Pine at the same time, and I received both.”",
    "“I use the keyboard. In the form, I never know where I am.”",
    "Do not lose anything: the titles, the price, the sizes and the form stay.",
  ],
  starter: `<style>
  .photo { width: 600px; max-width: none; height: auto; }
  table { border-collapse: collapse; }
  th, td { padding: 8px 12px; border-bottom: 1px solid #c9d1d8; }
  form { display: grid; gap: 8px; max-width: 360px; }
  input, button { min-height: 44px; }
  :focus-visible { outline: 3px solid #b45309; }
  form input:focus, form button:focus { outline: 0; }
</style>

<main>
  <h1>Pine shelf</h1>
  <img class="photo" src="shelf.svg" alt="shelf.svg" width="600" height="450">
  <p>€38, made by the old harbor.</p>

  <table>
    <caption>Sizes</caption>
    <tr><td>Model</td><td>Height (cm)</td><td>Width (cm)</td></tr>
    <tr><td>Small</td><td>45</td><td>60</td></tr>
    <tr><td>Large</td><td>90</td><td>100</td></tr>
  </table>

  <h2>Your order</h2>
  <form>
    <label for="mail">Email</label>
    <input id="email" name="email" type="email" autocomplete="email" required>

    <fieldset>
      <legend>Wood</legend>
      <input type="radio" id="oak" name="oak" value="oak" checked> <label for="oak">Oak</label>
      <input type="radio" id="pine" name="pine" value="pine"> <label for="pine">Pine</label>
    </fieldset>

    <button>Send my order</button>
  </form>
</main>
`,
  solution: `<style>
  .photo { max-width: 100%; height: auto; }
  table { border-collapse: collapse; }
  th, td { padding: 8px 12px; border-bottom: 1px solid #c9d1d8; }
  form { display: grid; gap: 8px; max-width: 360px; }
  input, button { min-height: 44px; }
  :focus-visible { outline: 3px solid #b45309; }
</style>

<main>
  <h1>Pine shelf</h1>
  <img class="photo" src="shelf.svg" alt="A pine shelf with three books and a plant" width="600" height="450">
  <p>€38, made by the old harbor.</p>

  <table>
    <caption>Sizes</caption>
    <tr><th scope="col">Model</th><th scope="col">Height (cm)</th><th scope="col">Width (cm)</th></tr>
    <tr><th scope="row">Small</th><td>45</td><td>60</td></tr>
    <tr><th scope="row">Large</th><td>90</td><td>100</td></tr>
  </table>

  <h2>Your order</h2>
  <form>
    <label for="email">Email</label>
    <input id="email" name="email" type="email" autocomplete="email" required>

    <fieldset>
      <legend>Wood</legend>
      <input type="radio" id="oak" name="wood" value="oak" checked> <label for="oak">Oak</label>
      <input type="radio" id="pine" name="wood" value="pine"> <label for="pine">Pine</label>
    </fieldset>

    <button>Send my order</button>
  </form>
</main>
`,
  solutionNote: "The outline was there, but a more precise rule removed it inside the form: form input:focus weighs more than :focus-visible. To find such a rule, look for every line that speaks of the same property.",
  hints: [
    "Sideways: which element has a fixed width larger than a phone? Screen reader: which attribute replaces a picture?",
    "The table has only <td>. Which cells are names of columns or rows? For the email, compare the for of the label with the id of the field.",
    "Two radio buttons are one choice when they have the same name. For the keyboard, one rule draws an outline, and another one, further down, removes it in the form.",
  ],
  checks: {
    "stays-still": "The page does not move sideways",
    "picture-heard": "The picture is heard with useful words",
    "table-heard": "Each number is heard with its size and its model",
    "email-opens": "A tap on Email opens the field",
    "one-wood": "Only one wood can be chosen",
    "keyboard-seen": "In the form, the keyboard is seen",
    "nothing-lost": "The rest of the page is still there",
    clean: CLEAN,
  },
  skillChecks: { "web.page-repair.apply": ["stays-still", "picture-heard", "table-heard", "email-opens", "one-wood", "keyboard-seen", "nothing-lost"] },
  rules: [
    { check: "stays-still", label: "Opening the page on a phone", wants: "a picture that stays inside the page and keeps its shape", read: (page) => { const img = picture(page, "shelf.svg"); return img ? widthProblem(page, img) || shapeProblem(page, img) : "shelf.svg is missing."; } },
    { check: "picture-heard", label: "Listening to the picture", wants: "words that say what the picture shows", read: (page) => { const img = picture(page, "shelf.svg"); return img ? altProblem(page, img) : "shelf.svg is missing."; } },
    { check: "table-heard", label: "Listening to the table", wants: "headings in <th> with their scope, values in <td>", read: headingsProblem },
    { check: "email-opens", label: "Tapping on the word Email", wants: "a label connected to #email", read: (page) => { const field = page.byId("email"); return field?.tag === "input" ? labelProblem(page, field) : 'The input with id="email" is missing.'; } },
    { check: "one-wood", label: "Choosing Oak, then Pine", wants: "two radio buttons with the same name", read: (page) => {
      const radios = radiosOf(page), names = new Set(radios.map((r) => r.attrs.name?.trim() ?? ""));
      if (radios.length !== 2) return `There are ${radios.length} radio buttons, not 2.`;
      if (names.has("")) return "A radio button has no name, so its answer is not sent.";
      if (names.size > 1) return `The names are ${[...names].map(say).join(" and ")}. With different names, both can be chosen.`;
      return radios.map((r) => r.attrs.value?.trim()).sort().join() === "oak,pine" ? "" : "The values oak and pine are no longer sent.";
    } },
    { check: "keyboard-seen", label: "Pressing Tab in the form", wants: "a clear outline on each field and on the button", read: (page) => first([...page.all("input"), ...page.all("button")], (el) => { const problem = focusProblem(page, el); return problem && `${nameField(el).replace("a field <button>", "The button")}: ${/removed/.test(problem) ? "its outline is removed" : "no clear outline shows the keyboard"}.`; }) },
    { check: "nothing-lost", label: "Comparing with the page before", wants: "the same titles, price, sizes and form", read: (page) => {
      const all = page.nodes.map((n) => page.text(n)).join(" ");
      const lost = KEPT.find((words) => !all.includes(words));
      if (lost) return `${say(lost)} is no longer in the page.`;
      return valuesProblem(["Model", "Height (cm)", "Width (cm)"], [["Small", "45", "60"], ["Large", "90", "100"]])(page) || groupProblem(page) || sendProblem(page);
    } },
    clean,
  ],
};

// ---- What a search result shows ----------------------------------------------

const SHELVES = /\bshel(?:f|ves)\b/i, PINE = /\bpine\b/i, SHOP_NAME = /harbor\s*(?:&|and)\s*pine/i;
const VAGUE = /^(?:click|tap|press)?\s*(?:here|this|link|this link|this page|more|read more|see more|learn more|know more|find out more|details)?[\s.…!→>]*$/i;
const BOAST = /\b(?:best|cheapest|number one|amazing|incredible)\b|(?:#|\bn(?:o|°|º)\.? ?)1\b/i;
const described = (page) => page.head.metas.filter((m) => m.name?.trim().toLowerCase() === "description");
const describedText = (page) => described(page)[0]?.content?.replace(/\s+/g, " ").trim() ?? "";
const pageText = (page) => page.nodes.filter((n) => n.tag !== "title").map(page.text).join(" ");
// “Three days” and “3 days” are the same promise.
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const figuresOf = (words) => words.toLowerCase().replace(new RegExp(`\\b(?:${WORDS.join("|")})\\b`, "g"), (w) => WORDS.indexOf(w)).replace(/(\d),(?=\d{3}\b)/g, "$1").match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];

// What one page is about, for the rules below. The words are the ones people search.
const SHELF_PAGE = {
  main: SHELVES, second: PINE, searched: "pine wall shelves", often: "“shelf” or “shelves”", subject: "the shelves",
  offer: "what the page sells", offers: "what this page sells", help: "a size, a price, the delivery", facts: "a size, a price or the delivery", missing: "Say a size, a price or the time of delivery: that is what people compare.",
  fact: /\bdeliver/i, parts: ["Which size?", "Delivery", "How to hang it"], links: ["#hang", "#delivery"],
};
const GUIDE_PAGE = {
  main: /\boil(?:s|ed|ing)?\b/i, second: /\btables?\b/i, searched: "how to oil a wooden table", often: "“oil”", subject: "the oil",
  offer: "what the guide teaches", offers: "what this guide teaches", help: "the time it takes, what to buy, how often", facts: "the time it takes, what to buy or how often", missing: "Say how long it takes, how much to buy or how often: that is what people want to know first.",
  fact: /(?!)/, parts: ["What you need", "Step by step", "Look after the table"], links: ["#steps", "#care"],
  also: [2], // every 6 months, so 2 times a year
};
const resultTitleProblem = (topic) => (page) => {
  const { titles } = page.head;
  if (!titles.length) return "The page has no <title>. Write one inside <head>.";
  if (titles.length > 1) return `The page has ${titles.length} <title>. A page has one.`;
  const [title] = titles, shop = title.search(SHOP_NAME), rest = title.replace(SHOP_NAME, "");
  if (!title) return "The <title> is empty.";
  if (!topic.main.test(rest) || !topic.second.test(rest)) return `The title is ${say(title)}. Someone who searches “${topic.searched}” does not see these words in it.`;
  const again = rest.match(new RegExp(topic.main.source, "gi")) ?? [];
  if (again.length > 2) return `The title says ${topic.often} ${again.length} times. Repeating a word looks like spam: once is enough.`;
  if (shop < 0) return "The title does not name the shop. People choose a result they can recognise: add Harbor & Pine at the end.";
  if (shop < title.search(topic.main)) return `The title starts with the name of the shop. Start with ${topic.offer}: the end is cut first.`;
  return title.length > RESULT_LENGTH.title ? `The title has ${title.length} characters. After about ${RESULT_LENGTH.title}, the end is cut.` : "";
};
const descriptionProblem = (topic) => (page) => {
  const all = described(page), words = describedText(page);
  if (!all.length) return 'There is no <meta name="description" content="…"> in the page.';
  if (all.length > 1) return `The page has ${all.length} descriptions. Keep one.`;
  if (!words) return "The description has no content.";
  if (!topic.main.test(words)) return `The description is ${say(words.slice(0, 80))}. It does not say ${topic.offers}.`;
  if (same(words, page.head.titles[0] ?? "")) return `The description repeats the title. Add what helps to choose: ${topic.help}.`;
  if (words.length < 70) return `The description has ${words.length} characters. There is room for about ${RESULT_LENGTH.description}: add what helps to choose, such as ${topic.facts}.`;
  if (words.length > RESULT_LENGTH.description) return `The description has ${words.length} characters. After about ${RESULT_LENGTH.description}, the end is cut.`;
  return figuresOf(words).length || topic.fact.test(words) ? "" : `The description gives no fact. ${topic.missing}`;
};
const promiseProblem = (topic) => (page) => {
  const words = `${page.head.titles[0] ?? ""} ${describedText(page)}`;
  if (!topic.main.test(describedText(page))) return `The description does not speak of ${topic.subject} yet, so there is no promise to compare.`;
  const boast = BOAST.exec(words);
  if (boast) return `${say(boast[0])} is not a fact that the page can prove. Say what is true and useful.`;
  const known = figuresOf(pageText(page));
  // “One bottle” and “a bottle” say the same: only the figure 1 is a promise.
  const strange = figuresOf(words.replace(/\bone\b/gi, "a")).find((n) => !known.includes(n) && !topic.also?.includes(n));
  return strange === undefined ? "" : `The result says ${strange}, and the page never gives this figure. People leave when a promise is not kept.`;
};
const HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"];
const outlineProblem = (topic) => (page) => {
  const ones = page.all("h1");
  if (ones.length !== 1) return ones.length ? `The page has ${ones.length} <h1>. Keep one: the subject of the page.` : "The page has no <h1>.";
  const h1 = page.text(ones[0]);
  if (!topic.main.test(h1) || !topic.second.test(h1.replace(SHOP_NAME, ""))) return `The <h1> says ${say(h1)}. Someone who arrives here does not read the subject of the page.`;
  for (const part of topic.parts) {
    const node = HEADINGS.flatMap((tag) => page.all(tag)).find((h) => same(page.text(h), part));
    if (!node) return `“${part}” is not a heading any more. Keep the words of the three parts.`;
    if (node.tag !== "h2") return `“${part}” is in <${node.tag}>. It is a part of the page, just under the <h1>: use <h2>. The size of the letters is for the CSS.`;
  }
  return "";
};
const linkProblem = (topic) => (page) => {
  for (const target of topic.links) if (!page.all("a").some((a) => a.attrs.href?.trim() === target)) return `No link goes to ${target} any more.`;
  return first(page.all("a"), (a) => (!page.text(a) ? "A link has no words: nobody can see it or hear it." : VAGUE.test(page.text(a)) ? `A link says ${say(page.text(a))}. Read alone, it does not say where it goes: put the subject in the link.` : ""));
};

const search = {
  id: "atlas.forms-page-search", kind: "activity",
  title: "The page in a list of results",
  summary: "Write the title and the description that people see before they open the page, then an outline that keeps the promise.",
  skills: ["web.page-search.apply"],
  address: "harbor-and-pine.example › shelves",
  concept: [
    "In a list of results, people see your page before they open it: a title, an address and one or two lines. The title comes from <title>. The lines often come from <meta name=\"description\" content=\"…\">. Both are written in <head>, and the page itself does not show them.",
    "Start the title with what the page offers, in the words people search, and finish with the name of the shop. After about 60 characters the end is cut, and after about 160 for the description. Each page of a site needs its own.",
    "The description does not move a page up. It helps a person choose: a size, a price, a delivery time. Write only what the page says. A search engine may also take other words of the page.",
    "Then the page must keep the promise. One <h1> says its subject. An <h2> starts each part. The words of a link say where it goes: “click here” says nothing to a person, to a screen reader or to a search engine.",
    "Nobody can buy or promise a place with these tags. They help the page to be understood and chosen.",
  ],
  example: '<head>\n  <title>Oak desk lamp with a green shade | Harbor &amp; Pine</title>\n  <meta name="description" content="A small oak lamp for reading, 38 cm high. €24, delivered in three days.">\n</head>\n<body>\n  <h1>Oak desk lamp</h1>\n  <h2>Size and light</h2>\n  <p>38 cm high. €24, delivered in three days.</p>\n  <p>See <a href="#bulbs">which bulbs fit the lamp</a>.</p>\n  <h2 id="bulbs">Bulbs</h2>\n  <p>Any small bulb.</p>\n</body>',
  brief: "9,000 people a month see the page of the pine wall shelves in a list of results, and 90 open it. Its title is the name of the shop. The top of the preview imitates the result: change it, then repair the page itself.",
  tasks: [
    "Title: what the page sells first, with the words “pine” and “shelves”, then Harbor & Pine. 60 characters at most.",
    "Description: 70 to 160 characters, with at least one fact that helps to choose.",
    "Promise only what the page says: every figure of the result is in the page, and no “best”.",
    "One h1 with the subject of the page, and an h2 for each of the three parts.",
    "Two links say “click here” and “more”: give them words that say where they go.",
  ],
  starter: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Harbor &amp; Pine</title>
  <meta name="description" content="Welcome to our website!">
</head>
<body>
  <main>
    <h1>Welcome!</h1>
    <p>Wall shelves in solid pine, made by the old harbor.</p>
    <p>To know how to hang them, <a href="#hang">click here</a>.</p>

    <h4>Which size?</h4>
    <p>60 cm wide: €35. 100 cm wide: €52. Both are 20 cm deep.</p>
    <p>We deliver everywhere in Europe: <a href="#delivery">more</a>.</p>

    <h4 id="delivery">Delivery</h4>
    <p>Three days in France, five days in the rest of Europe. Free from €50.</p>

    <h4 id="hang">How to hang it</h4>
    <p>Two screws are enough for 15 kg of books.</p>
  </main>
</body>
</html>
`,
  solution: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Pine wall shelves, 60 and 100 cm | Harbor &amp; Pine</title>
  <meta name="description" content="Solid pine wall shelves, 60 or 100 cm wide, from €35. Two screws are enough to hang them. Delivered in three days in France.">
</head>
<body>
  <main>
    <h1>Pine wall shelves</h1>
    <p>Wall shelves in solid pine, made by the old harbor.</p>
    <p>See <a href="#hang">how to hang a shelf</a>.</p>

    <h2>Which size?</h2>
    <p>60 cm wide: €35. 100 cm wide: €52. Both are 20 cm deep.</p>
    <p>We deliver everywhere in Europe: <a href="#delivery">delivery times and prices</a>.</p>

    <h2 id="delivery">Delivery</h2>
    <p>Three days in France, five days in the rest of Europe. Free from €50.</p>

    <h2 id="hang">How to hang it</h2>
    <p>Two screws are enough for 15 kg of books.</p>
  </main>
</body>
</html>
`,
  solutionNote: "Other words are right too. Read your result as a customer would, next to three other shops: which one would you open? In a real shop, compare the clicks before and after the change, for a few weeks.",
  hints: [
    "Only the text between <title> and </title>, and the content of the description, are in the result. Everything else is in <body>.",
    "For the title, write the words of the search first, one useful detail, then | Harbor &amp; Pine. For the description, look for the facts in the page: sizes, prices, days, screws.",
    "<title>Pine wall shelves, … | Harbor &amp; Pine</title>. Then replace Welcome! with the subject, and h4 with h2 in the opening and in the closing tag. “click here” becomes “how to hang a shelf”.",
  ],
  checks: {
    "title-says": "The title says what the page sells, then names the shop",
    "description-helps": "The description helps to choose",
    "promise-kept": "The result promises only what the page says",
    outline: "One subject, and three parts under it",
    "links-speak": "Each link says where it goes",
    "nothing-lost": "The sizes, the prices and the delivery are still there",
    clean: CLEAN,
  },
  skillChecks: { "web.page-search.apply": ["title-says", "description-helps", "promise-kept", "outline", "links-speak"] },
  rules: [
    { check: "title-says", label: "Reading the title in the list", wants: "pine shelves first, then Harbor & Pine, in 60 characters at most", read: resultTitleProblem(SHELF_PAGE) },
    { check: "description-helps", label: "Reading the lines under it", wants: "what the page sells and a fact, in 70 to 160 characters", read: descriptionProblem(SHELF_PAGE) },
    { check: "promise-kept", label: "Comparing the result with the page", wants: "the same figures, and nothing that cannot be proven", read: promiseProblem(SHELF_PAGE) },
    { check: "outline", label: "Reading only the headings", wants: "one <h1> with the subject, then three <h2>", read: outlineProblem(SHELF_PAGE) },
    { check: "links-speak", label: "Reading only the links", wants: "words that say where each link goes", read: linkProblem(SHELF_PAGE) },
    { check: "nothing-lost", label: "Looking for the facts of the page", wants: "both sizes and prices, and both delivery times", read: (page) => {
      const known = figuresOf(pageText(page));
      const lost = [["60 cm", 60], ["€35", 35], ["100 cm", 100], ["€52", 52], ["Three days", 3], ["five days", 5], ["€50", 50], ["15 kg", 15]].find(([, n]) => !known.includes(n));
      return lost ? `${say(lost[0])} is not in the page any more.` : page.head.lang ? "" : 'The language of the page is lost. Write <html lang="en">.';
    } },
    clean,
  ],
};

// ---- Project ----------------------------------------------------------------------

const SIZES = [["Small", "30 cm", "€24"], ["Large", "45 cm", "€38"]];
const tracks = (page, el, width) => {
  const s = page.style(el, [], width);
  if (s.display === "grid") return splitCssValueTokens(s["grid-template-columns"] ?? "").filter((t) => t !== "none").length || 1;
  if (s.display === "flex") return /column/.test(s["flex-direction"] ?? "row") ? 1 : el.children.filter((c) => c.type === "element").length;
  return 1;
};
const project = {
  id: "atlas.forms-page-product", kind: "project",
  title: "Project: the page of the Pier lamp",
  summary: "Build a complete product page: a picture, its sizes, an order form, and two layouts.",
  skills: ["web.page-pictures.apply", "web.page-fit.apply", "web.page-tables.apply", "web.page-fields.apply", "web.page-groups.apply", "web.page-states.apply"],
  concept: [
    "You know every part of this page. What is new is to put them together, and to keep each one right while you add the next.",
    "Write the HTML first, from top to bottom, and read it as a text: a picture, a table, a form. Add the CSS afterwards. A page that is clear without CSS is clear for a screen reader too.",
    "Start with the phone, in one column. Then add the second column in @media (min-width: 48rem), as in Module 1.",
  ],
  example: '<style>\n  .two { display: grid; gap: 24px; }\n  @media (min-width: 48rem) {\n    .two { grid-template-columns: 1fr 1fr; }\n  }\n</style>\n\n<div class="two">\n  <section>…</section>\n  <section>…</section>\n</div>',
  brief: "The Pier lamp gets its own page, and you write all of it. The three ids in the page are the only thing decided for you.",
  tasks: [
    "In #photo, show lamp.svg (600 by 450) with useful words. It fits every screen, keeps its shape, and the text does not jump.",
    "In #sizes, write a table with a caption and the columns Size, Height and Price: Small, 30 cm, €24, then Large, 45 cm, €38. Name the rows and the columns.",
    "In #order, write a form: one choice of size (name size, values small and large) in a group with its question; a required email with the right type, name and autocomplete; a list #country of countries that starts with “Choose a country”, then France and Portugal; and a button that sends.",
    "The words of the button have a contrast of 4.5, it changes under the mouse, it is at least 44 pixels high, and every field and the button show the keyboard.",
    "#product has one column on a phone, and two columns from 48rem.",
  ],
  starter: `<style>

</style>

<main>
  <h1>Pier lamp</h1>
  <div id="product">
    <section id="photo">
    </section>
    <section>
      <h2>Sizes</h2>
      <div id="sizes">
      </div>
      <h2>Order</h2>
      <form id="order">
      </form>
    </section>
  </div>
</main>
`,
  solution: `<style>
  img { max-width: 100%; height: auto; }
  #product { display: grid; gap: 24px; }
  #sizes { overflow-x: auto; }
  table { border-collapse: collapse; }
  th, td { padding: 8px 12px; border-bottom: 1px solid #c9d1d8; }
  td { text-align: right; }
  form { display: grid; gap: 8px; max-width: 360px; }
  input, select, button { min-height: 44px; }
  button { border: 0; border-radius: 6px; color: #ffffff; background: #1b6257; }
  button:hover { background: #124239; }
  :focus-visible { outline: 3px solid #b45309; outline-offset: 2px; }
  @media (min-width: 48rem) {
    #product { grid-template-columns: 1fr 1fr; }
  }
</style>

<main>
  <h1>Pier lamp</h1>
  <div id="product">
    <section id="photo">
      <img src="lamp.svg" alt="A green lamp on a wooden table" width="600" height="450">
    </section>
    <section>
      <h2>Sizes</h2>
      <div id="sizes">
        <table>
          <caption>Height and price of each size</caption>
          <thead>
            <tr><th scope="col">Size</th><th scope="col">Height</th><th scope="col">Price</th></tr>
          </thead>
          <tbody>
            <tr><th scope="row">Small</th><td>30 cm</td><td>€24</td></tr>
            <tr><th scope="row">Large</th><td>45 cm</td><td>€38</td></tr>
          </tbody>
        </table>
      </div>
      <h2>Order</h2>
      <form id="order">
        <fieldset>
          <legend>Which size?</legend>
          <input type="radio" id="small" name="size" value="small" checked> <label for="small">Small</label>
          <input type="radio" id="large" name="size" value="large"> <label for="large">Large</label>
        </fieldset>
        <label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="email" required>
        <label for="country">Country</label>
        <select id="country" name="country" required>
          <option value="">Choose a country</option>
          <option>France</option>
          <option>Portugal</option>
        </select>
        <button>Order the lamp</button>
      </form>
    </section>
  </div>
</main>
`,
  solutionNote: "One rule, :focus-visible, shows the keyboard everywhere, also on what you add later. The CSS starts with the phone: only one line changes for a wide screen.",
  hints: [
    "Go part by part, and run the tests after each one. The picture and its two CSS properties come from “Pictures that fit”.",
    "For the table, use “The price table” again with other words. For the form, take the radio buttons and the list from “One choice, or several”, and the email from “Fields that people can fill in”.",
    "#product { display: grid; } gives one column. In @media (min-width: 48rem) { … }, add grid-template-columns: 1fr 1fr. For the keyboard, :focus-visible { outline: 3px solid #b45309; } is enough for the whole page.",
  ],
  checks: {
    "photo-right": "The picture is heard, and keeps its place",
    "photo-fits": "The picture fits every screen",
    "sizes-right": "The table can be read cell by cell",
    "size-choice": "One size can be chosen, and the question is heard",
    "order-sent": "The email and the country are asked well, and the form can be sent",
    "button-clear": "The button is clear, with the mouse and with the keyboard",
    "two-layouts": "One column on a phone, two on a wide screen",
    clean: CLEAN,
  },
  skillChecks: {
    "web.page-pictures.apply": ["photo-right"], "web.page-fit.apply": ["photo-fits"], "web.page-tables.apply": ["sizes-right"],
    "web.page-fields.apply": ["order-sent"], "web.page-groups.apply": ["size-choice", "order-sent"], "web.page-states.apply": ["button-clear"],
  },
  rules: [
    { check: "photo-right", label: "Listening to the picture", wants: "lamp.svg in #photo, with useful words and its size", read: (page) => { const box = page.byId("photo"), img = box && picture(page, "lamp.svg", box); return img ? altProblem(page, img) || sizeProblem(img, 600, 450) : "lamp.svg is not in #photo yet."; } },
    { check: "photo-fits", label: "Making the window narrower", wants: "a picture that stays inside its box and keeps its shape", read: (page) => { const img = picture(page, "lamp.svg"); return img ? widthProblem(page, img) || shapeProblem(page, img) : "lamp.svg is not in the page yet."; } },
    { check: "sizes-right", label: "Listening to the table", wants: "a caption, the right values, and headings with their scope", read: (page) => (page.byId("sizes") && page.all("table", page.byId("sizes")).length ? valuesProblem(["Size", "Height", "Price"], SIZES)(page) || captionProblem(page) || headingsProblem(page) : "There is no table in #sizes yet.") },
    { check: "size-choice", label: "Choosing Small, then Large", wants: "one choice of two, in a group with its question", read: (page) => oneChoiceProblem(page, "size", ["small", "large"], null) || groupProblem(page) || first(radiosOf(page), (r) => labelProblem(page, r)) },
    { check: "order-sent", label: "Filling in the form", wants: "a required email, a required country, and a button that sends", read: (page) => {
      const email = page.all("input").find((i) => same(i.attrs.type ?? "", "email"));
      if (!email) return "There is no field with type=\"email\".";
      if (email.attrs.required === undefined) return "The email is not required.";
      if (!email.attrs.name) return "The email has no name, so it is not sent.";
      if (!same(email.attrs.autocomplete ?? "", "email")) return "The email has no autocomplete=\"email\".";
      const list = page.byId("country");
      return labelProblem(page, email) || listProblem(page, "country", ["France", "Portugal"]) || labelProblem(page, list) || sendProblem(page);
    } },
    { check: "button-clear", label: "Using the mouse, a finger and the Tab key", wants: "contrast, a change under the mouse, 44 pixels and a clear outline", read: (page) => {
      const button = page.all("button")[0];
      if (!button) return "There is no button yet.";
      const s = page.style(button);
      return contrastProblem(page, button, [], "") || contrastProblem(page, button, ["hover"], " under the mouse") ||
        (look(page, button, []) === look(page, button, ["hover"]) ? "The button looks the same under the mouse." : "") ||
        (Math.max(px(s["min-height"]) ?? 0, px(s.height) ?? 0) >= 44 ? "" : "The button is not 44 pixels high.") ||
        first([button, ...page.all("input"), ...page.all("select")], (el) => (focusProblem(page, el) ? `No clear outline shows the keyboard on ${el === button ? "the button" : nameField(el)}.` : ""));
    } },
    { check: "two-layouts", label: "Turning from a phone to a computer", wants: "#product in one column at 375 pixels, and in two at 900", read: (page) => {
      const box = page.byId("product");
      if (!box) return "#product is missing.";
      const [phone, wide] = [375, 900].map((w) => tracks(page, box, w));
      return phone !== 1 ? `On a phone, #product has ${phone} columns.` : wide === 2 ? "" : `On a wide screen, #product has ${wide} column${wide === 1 ? "" : "s"}, not 2.`;
    } },
    clean,
  ],
};

// ---- A second page to repair ----------------------------------------------------

const LETTER = ["News from the workshop", "new lamps and shelves", "a visit to the workshop", "small prices for our readers", "One letter a month. You can stop at any time.", "Sign up"];
const letterField = (read) => (page) => { const field = page.byId("email"); return field?.tag === "input" ? read(page, field) : 'The input with id="email" is missing.'; };
const letter = {
  id: "atlas.forms-page-letter-repair", kind: "activity",
  title: "Nobody receives the letter",
  summary: "Six new messages about one small page, and one mistake that loses every address.",
  skills: ["web.page-repair.apply"],
  concept: [
    "A small page can lose all its customers. A form that looks right, and that sends without an error, can still send nothing useful.",
    "What a form sends is a list of names with their values. A field without a name is not in the list: the person sees “thank you”, and the shop receives an empty message. Before a page goes online, fill in the form yourself, and check what arrives.",
    "The words of a placeholder disappear at the first letter. They can give an example, but they do not replace a label.",
    "The type of a field changes the keyboard of a phone: email brings the @, tel brings the figures. It also checks the answer before it is sent.",
    "Lines that start with a dash look like a list. A screen reader says “list, three items” only when the code says so, with <ul> and <li>.",
  ],
  example: 'Complaint: “I wrote my phone number, and nobody called.”\n\n<label for="phone">Phone</label>\n<input id="phone" type="tel">\n\nCause: the field has no name, so the number is never sent.\nRepair: name="phone". The rest of the page does not change.',
  brief: "Harbor & Pine wants to write to its customers once a month. The page has been online for three weeks: 400 people pressed Sign up, and the shop has no address at all. Six messages arrived.",
  tasks: [
    "“I signed up three weeks ago, and I have received nothing.”",
    "“On my phone, the keyboard has no @.”",
    "“I started to write, and I forgot what the field was for.”",
    "“I cannot read the grey words outside, in the sun.”",
    "“On my phone, the workshop looks stretched, very tall and thin.”",
    "“My screen reader says one long sentence with dashes. Is it a list?”",
    "Do not lose anything: the title, the three lines, the small words and the button stay.",
  ],
  starter: `<style>
  main { color: #1f2a30; background: #ffffff; }
  .photo { width: 100%; height: 450px; }
  .small { color: #a3adb5; }
  form { display: grid; gap: 8px; max-width: 360px; }
  input, button { min-height: 44px; }
  button { border: 0; border-radius: 6px; color: #ffffff; background: #1b6257; }
  :focus-visible { outline: 3px solid #b45309; outline-offset: 2px; }
</style>

<main>
  <h1>News from the workshop</h1>
  <img class="photo" src="workshop.svg" alt="A long bench with tools on the wall" width="1200" height="600">
  <p>In each letter:<br>
  - new lamps and shelves<br>
  - a visit to the workshop<br>
  - small prices for our readers</p>

  <form>
    <input id="email" type="text" placeholder="Your email" autocomplete="email" required>
    <p class="small">One letter a month. You can stop at any time.</p>
    <button>Sign up</button>
  </form>
</main>
`,
  solution: `<style>
  main { color: #1f2a30; background: #ffffff; }
  .photo { width: 100%; height: auto; }
  .small { color: #5b6770; }
  form { display: grid; gap: 8px; max-width: 360px; }
  input, button { min-height: 44px; }
  button { border: 0; border-radius: 6px; color: #ffffff; background: #1b6257; }
  :focus-visible { outline: 3px solid #b45309; outline-offset: 2px; }
</style>

<main>
  <h1>News from the workshop</h1>
  <img class="photo" src="workshop.svg" alt="A long bench with tools on the wall" width="1200" height="600">
  <p>In each letter:</p>
  <ul>
    <li>new lamps and shelves</li>
    <li>a visit to the workshop</li>
    <li>small prices for our readers</li>
  </ul>

  <form>
    <label for="email">Your email</label>
    <input id="email" name="email" type="email" autocomplete="email" required>
    <p class="small">One letter a month. You can stop at any time.</p>
    <button>Sign up</button>
  </form>
</main>
`,
  solutionNote: "The mistake that costs the most is the one that nobody sees on the screen: the missing name. The 400 addresses are lost, and the shop can only ask again. The other five are small, and each one makes some people leave.",
  hints: [
    "Three messages are about the same line: the <input>. Compare it with the fields you wrote in “Fields that people can fill in”.",
    "The input needs a name, type=\"email\", and a <label> with its for. For the picture, look at its height in the CSS.",
    "For the grey words, choose a darker colour until the contrast is 4.5. For the three lines, write a <ul> with three <li>, without the dashes.",
  ],
  checks: {
    "address-sent": "The address is really sent",
    "right-keyboard": "The phone shows the right keyboard",
    "field-named": "The field keeps its name while people write",
    "words-read": "The small words can be read",
    "shape-kept": "The picture keeps its shape",
    "list-heard": "The three lines are heard as a list",
    "nothing-lost": "The rest of the page is still there",
    clean: CLEAN,
  },
  skillChecks: { "web.page-repair.apply": ["address-sent", "right-keyboard", "field-named", "words-read", "shape-kept", "list-heard", "nothing-lost"] },
  rules: [
    { check: "address-sent", label: "Filling in the form, then reading what arrives", wants: "a field with a name, and a button that sends", read: letterField((page, field) => (field.attrs.name?.trim() ? sendProblem(page) : "#email has no name. The form is sent without the address.")) },
    { check: "right-keyboard", label: "Tapping in the field on a phone", wants: 'type="email"', read: letterField((page, field) => (same(field.attrs.type ?? "text", "email") ? "" : `#email has type="${field.attrs.type ?? "text"}". The phone shows a keyboard without @, and any words are accepted.`)) },
    { check: "field-named", label: "Writing the first letters", wants: "a label connected to #email, which stays on the screen", read: letterField((page, field) => { const problem = labelProblem(page, field); return problem && field.attrs.placeholder ? `${problem} The placeholder disappears at the first letter.` : problem; }) },
    { check: "words-read", label: "Reading the page in the sun", wants: "a contrast of 4.5 for all the words", read: (page) => first(["p", "li", "label", "h1"].flatMap((tag) => page.all(tag)).filter((el) => page.text(el)), (el) => contrastProblem(page, el, [], "")) },
    { check: "shape-kept", label: "Making the window narrower", wants: "a picture that fits, and keeps its shape", read: (page) => { const img = picture(page, "workshop.svg"); return img ? widthProblem(page, img) || shapeProblem(page, img) : "workshop.svg is missing."; } },
    { check: "list-heard", label: "Listening to the three lines", wants: "a list with three items", read: (page) => {
      const lists = [...page.all("ul"), ...page.all("ol")];
      if (!lists.length) return "The three lines are one paragraph. There is no <ul> in the page.";
      const items = lists.flatMap((l) => page.all("li", l)).map(page.text), missing = LETTER.slice(1, 4).find((words) => !items.some((t) => t.includes(words)));
      if (missing) return `${say(missing)} is not in an <li>.`;
      const dash = items.find((t) => /^[-–—•*]/.test(t));
      return dash ? `${say(dash)} starts with a sign. The list draws its own dots: remove it.` : items.length === 3 ? "" : `The list has ${items.length} items, not 3.`;
    } },
    { check: "nothing-lost", label: "Comparing with the page before", wants: "the same title, lines, small words and button", read: (page) => {
      const all = page.nodes.map((n) => page.text(n)).join(" ").replace(/\s+/g, " "), missing = LETTER.find((words) => !all.includes(words));
      return missing ? `${say(missing)} is no longer in the page.` : picture(page, "workshop.svg") ? "" : "workshop.svg is no longer in the page.";
    } },
    clean,
  ],
};

// ---- A second result to repair -------------------------------------------------

const guide = {
  id: "atlas.forms-page-guide", kind: "activity",
  title: "A good guide that nobody opens",
  summary: "Repair the title, the description and the outline of an article, whose title was copied from another page.",
  skills: ["web.page-search.apply"],
  address: "harbor-and-pine.example › guides",
  concept: [
    "A person who searches “how to oil a wooden table” wants an answer, not a product. A page can be good and stay closed, because its result answers another question.",
    "New pages are often made from a copy of an old one. The text changes, and the title in <head> stays. Two pages then have the same title, and one of them speaks of something else. Read the <head> of every new page.",
    "For a guide, the facts that help to choose are not the same as for a product: how long it takes, what to buy, how often to do it again. Give a true part of the answer in the description. The rest is a reason to open the page.",
    "Words in <strong> look like a title, and they are not one. A screen reader jumps from heading to heading with one key, and a search engine reads the outline: both need <h1> and <h2>.",
    "An article has one subject, so one <h1>. The name of the shop is on every page: it does not say what this one is about.",
  ],
  example: '<head>\n  <title>How to clean a brass lamp at home | Harbor &amp; Pine</title>\n  <meta name="description" content="Clean a brass lamp with lemon and salt: what to prepare, 5 minutes of work, and what never to use.">\n</head>\n<body>\n  <h1>How to clean a brass lamp</h1>\n  <h2 id="prepare">Before you start</h2>\n  <p>You need 5 minutes, half a lemon and fine salt.</p>\n  <p>Read <a href="#prepare">what to prepare</a>.</p>\n</body>',
  brief: "Ana wrote a guide on how to oil a wooden table. 4,000 people a month see it in their results, and 12 open it. She made the page from a copy of the shelves. Her text is right: repair what surrounds it.",
  tasks: [
    "Title: what the guide teaches first, with the words “oil” and “table”, then Harbor & Pine. 60 characters at most.",
    "Description: 70 to 160 characters, with at least one fact from the guide.",
    "Promise only what the guide says: every figure of the result is in the page, and no “best”.",
    "One h1 with the subject of the guide, and an h2 for each of the three parts. Keep the ids: the links need them.",
    "Two links say “here” and “this”: give them words that say where they go.",
  ],
  starter: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Pine wall shelves, 60 and 100 cm | Harbor &amp; Pine</title>
  <meta name="description" content="The best way to oil your table, in 10 minutes!">
</head>
<body>
  <main>
    <h1>Harbor &amp; Pine</h1>
    <h1>Our guides, number 12</h1>
    <p>Oil protects a wooden table from water and stains. In a hurry? Go <a href="#steps">here</a>. Already done? Read <a href="#care">this</a>.</p>

    <p><strong>What you need</strong></p>
    <p>A bottle of 100 ml of oil for wood (€9), fine sandpaper (number 180) and a cotton cloth.</p>

    <p id="steps"><strong>Step by step</strong></p>
    <p>Sand along the lines of the wood, then remove the dust. Spread a little oil with the cloth, wait 30 minutes, and wipe what is left. Let the table dry for 12 hours.</p>
    <p>Then dry the cloth flat, outside. A cloth full of oil can catch fire on its own.</p>

    <p id="care"><strong>Look after the table</strong></p>
    <p>Do it again every 6 months, or when water no longer stays in drops.</p>
  </main>
</body>
</html>
`,
  solution: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>How to oil a wooden table, step by step | Harbor &amp; Pine</title>
  <meta name="description" content="Oil a wooden table yourself: what to buy, how to spread it, and the 12 hours to wait. One bottle of 100 ml is enough.">
</head>
<body>
  <main>
    <h1>How to oil a wooden table</h1>
    <p>Oil protects a wooden table from water and stains. In a hurry? Go to <a href="#steps">the steps to oil the table</a>. Already done? Read <a href="#care">when to oil it again</a>.</p>

    <h2>What you need</h2>
    <p>A bottle of 100 ml of oil for wood (€9), fine sandpaper (number 180) and a cotton cloth.</p>

    <h2 id="steps">Step by step</h2>
    <p>Sand along the lines of the wood, then remove the dust. Spread a little oil with the cloth, wait 30 minutes, and wipe what is left. Let the table dry for 12 hours.</p>
    <p>Then dry the cloth flat, outside. A cloth full of oil can catch fire on its own.</p>

    <h2 id="care">Look after the table</h2>
    <p>Do it again every 6 months, or when water no longer stays in drops.</p>
  </main>
</body>
</html>
`,
  solutionNote: "The old description promised 10 minutes, and the table needs 12 hours to dry. A person who believed it closes the page, and remembers the shop. The name of the shop left the <h1>: it is in the title, in the address, and usually at the top of every page.",
  hints: [
    "Read the result at the top of the preview, and ask: is this the page that I am looking at? The title comes from <title>, in <head>.",
    "The facts are in the text: 100 ml, €9, 30 minutes, 12 hours, 6 months. Choose one or two for the description, and remove 10 minutes.",
    "Two <h1> become one, with the subject. <p id=\"steps\"><strong>Step by step</strong></p> becomes <h2 id=\"steps\">Step by step</h2>, and the two others in the same way.",
  ],
  checks: {
    "title-says": "The title says what the guide teaches, then names the shop",
    "description-helps": "The description gives a useful fact",
    "promise-kept": "The result promises only what the guide says",
    outline: "One subject, and three parts under it",
    "links-speak": "Each link says where it goes",
    "nothing-lost": "The advice is still complete",
    clean: CLEAN,
  },
  skillChecks: { "web.page-search.apply": ["title-says", "description-helps", "promise-kept", "outline", "links-speak"] },
  rules: [
    { check: "title-says", label: "Reading the title in the list", wants: "how to oil a table first, then Harbor & Pine, in 60 characters at most", read: resultTitleProblem(GUIDE_PAGE) },
    { check: "description-helps", label: "Reading the lines under it", wants: "what the guide teaches and a fact, in 70 to 160 characters", read: descriptionProblem(GUIDE_PAGE) },
    { check: "promise-kept", label: "Comparing the result with the guide", wants: "the same figures, and nothing that cannot be proven", read: promiseProblem(GUIDE_PAGE) },
    { check: "outline", label: "Reading only the headings", wants: "one <h1> with the subject, then three <h2>", read: outlineProblem(GUIDE_PAGE) },
    { check: "links-speak", label: "Reading only the links", wants: "words that say where each link goes", read: linkProblem(GUIDE_PAGE) },
    { check: "nothing-lost", label: "Looking for the advice of the guide", wants: "the shopping list, the times and the danger of the cloth", read: (page) => {
      const words = pageText(page), known = figuresOf(words);
      const lost = [["100 ml", 100], ["€9", 9], ["number 180", 180], ["30 minutes", 30], ["12 hours", 12], ["6 months", 6]].find(([, n]) => !known.includes(n));
      if (lost) return `${say(lost[0])} is not in the page any more.`;
      if (!/\bfire\b/i.test(words)) return "The danger of the cloth full of oil is not in the page any more.";
      return page.head.lang ? "" : 'The language of the page is lost. Write <html lang="en">.';
    } },
    clean,
  ],
};

// ---- What a shared link shows ------------------------------------------------

const SITE = "https://harbor-and-pine.example";
const OPEN_DAY = { address: SITE + "/open-day", picture: SITE + "/share/open-day.jpg", also: [4, 0] }; // 4 pm, 10:00
const DAY = /\bopen(?:ing)? (?:day|saturday)|\bworkshop\b/i;
const tagOf = (page, name, wants) => {
  const all = shared(page, name);
  if (!all.length) return `There is no <meta property="og:${name}" content="…">. ${wants}`;
  if (all.length > 1) return `The page has ${all.length} og:${name}. Keep one.`;
  if (all[0].property?.trim().toLowerCase() !== "og:" + name) return `og:${name} is written with name="…". These tags use another word: property="og:${name}". Some sites read both, and others see nothing.`;
  return sharedText(page, name) ? "" : `og:${name} has no content.`;
};
const share = {
  id: "atlas.forms-page-share", kind: "activity",
  title: "The link that shows no picture",
  summary: "Write what people see when the page is shared in a message or on a social network: a title, a picture, a sentence.",
  skills: ["web.page-share.apply"],
  share: { picture: OPEN_DAY.picture, shows: "workshop.svg" },
  concept: [
    "When someone sends a link in a message or on a social network, the other people see a small card: a picture, a title, a sentence. The network does not invent this card. It reads tags in <head> whose names start with og: (for Open Graph).",
    'Each tag is a <meta> with property, and not name: <meta property="og:title" content="…">. The four useful ones are og:title, og:description, og:image and og:url. Without them, the network takes what it finds, or shows only the address.',
    "og:image needs a whole address, with https://. The network opens the picture from its own computers: “lamp.jpg” alone means nothing there. Use a .jpg or a .png file: many networks do not show .svg drawings. A usual size is 1200 by 630.",
    "og:image:alt gives the words of this picture, for people who do not see it. og:url gives the one address of the page, without the ?… that a campaign adds at the end: all the shares then count for the same page.",
    "The title of the card can be warmer than the <title> of the search result: people see it among the messages of their friends. It still says what the page is about, and it promises only what the page says.",
    "A network keeps the card for some time. After a change, the old one may stay for days: each large network has a page where you can ask it to read yours again.",
  ],
  example: `<head>
  <title>Soup recipes for the winter | Blue Kitchen</title>
  <meta property="og:title" content="Five soups for a cold evening">
  <meta property="og:description" content="Ready in 30 minutes, with vegetables you already have.">
  <meta property="og:image" content="https://blue-kitchen.example/share/soups.jpg">
  <meta property="og:image:alt" content="Five bowls of soup on a wooden table">
  <meta property="og:url" content="https://blue-kitchen.example/soups">
</head>
<body>
  <h1>Winter soups</h1>
  <p>Five recipes, ready in 30 minutes.</p>
</body>`,
  brief: "The shop opens its workshop on 13 June. A customer shares the page with a group of 12,000 people, and the card shows the name of the shop, no picture, and the date of last year. The top of the preview imitates this card: repair it.",
  tasks: [
    "og:title: what happens, in 60 characters at most. The name of the shop alone says nothing.",
    "og:description: 40 to 200 characters, with a fact that makes people come. This tag has the wrong attribute.",
    `og:image: the photo that the shop made for this is at ${OPEN_DAY.picture}. Add og:image:alt with its words: the workbench, with the tools on the wall.`,
    `og:url: this page is at ${OPEN_DAY.address}, and the tag gives the home page.`,
    "Every figure of the card is in the page. Do not change the page itself.",
  ],
  starter: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Open day at the workshop, 13 June | Harbor &amp; Pine</title>
  <meta name="description" content="See how we make our lamps and shelves on Saturday 13 June, from 10 am to 4 pm. Free, 40 places in each group.">
  <meta property="og:title" content="Harbor &amp; Pine">
  <meta name="og:description" content="Come to our workshop on 14 June. There are 25 places!">
  <meta property="og:image" content="workshop.svg">
  <meta property="og:url" content="${SITE}/">
</head>
<body>
  <main>
    <h1>Open day at the workshop</h1>
    <p>On Saturday 13 June, come and see how a lamp is made.</p>
    <h2>When and where</h2>
    <p>From 10 am to 4 pm, at 8 Harbor Street. It is free.</p>
    <h2>Book a place</h2>
    <p>A visit takes 45 minutes, with 40 people at most in each group.</p>
  </main>
</body>
</html>
`,
  solution: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Open day at the workshop, 13 June | Harbor &amp; Pine</title>
  <meta name="description" content="See how we make our lamps and shelves on Saturday 13 June, from 10 am to 4 pm. Free, 40 places in each group.">
  <meta property="og:title" content="Come and see how a lamp is made: open day, 13 June">
  <meta property="og:description" content="Our workshop opens its doors on Saturday 13 June, from 10 am to 4 pm. The visit is free and takes 45 minutes.">
  <meta property="og:image" content="${OPEN_DAY.picture}">
  <meta property="og:image:alt" content="A carpenter's workbench, with tools on the wall">
  <meta property="og:url" content="${OPEN_DAY.address}">
</head>
<body>
  <main>
    <h1>Open day at the workshop</h1>
    <p>On Saturday 13 June, come and see how a lamp is made.</p>
    <h2>When and where</h2>
    <p>From 10 am to 4 pm, at 8 Harbor Street. It is free.</p>
    <h2>Book a place</h2>
    <p>A visit takes 45 minutes, with 40 people at most in each group.</p>
  </main>
</body>
</html>
`,
  solutionNote: "Other words are right too. Before you publish a page, send its link to yourself in the message app that your customers use: it takes one minute, and you see the real card. Some networks also read tags of their own, such as twitter:card. They usually use the og: tags for the rest.",
  hints: [
    "Only the five og: tags in <head> make the card. The page below is right: leave it.",
    "Compare each tag with the page: the date, the number of places, the address. Then look at the first word of each tag: one of them has name and not property.",
    `<meta property="og:image" content="${OPEN_DAY.picture}">, then a new line <meta property="og:image:alt" content="…"> with what the photo shows.`,
  ],
  checks: {
    "card-title": "The title of the card says what happens",
    "card-text": "The sentence gives a reason to open the link",
    "card-picture": "The picture has a whole address, and its words",
    "card-address": "The card leads to this page",
    "card-true": "The card promises only what the page says",
    "nothing-lost": "The page and its search result have not changed",
    clean: CLEAN,
  },
  skillChecks: { "web.page-share.apply": ["card-title", "card-text", "card-picture", "card-address", "card-true"] },
  rules: [
    { check: "card-title", label: "Reading the title of the card", wants: "the open day, in 60 characters at most", read: (page) => {
      const problem = tagOf(page, "title", "The card then has no title of its own."), title = sharedText(page, "title");
      if (problem) return problem;
      if (!DAY.test(title.replace(SHOP_NAME, ""))) return `The card says ${say(title)}. A person who does not know the shop cannot guess that there is an open day at the workshop.`;
      return title.length > 60 ? `The title of the card has ${title.length} characters. After about 60, many networks cut it.` : "";
    } },
    { check: "card-text", label: "Reading the sentence under it", wants: "a fact, in 40 to 200 characters", read: (page) => {
      const problem = tagOf(page, "description", "Add a sentence with a date, a time or a price."), words = sharedText(page, "description");
      if (problem) return problem;
      if (same(words, sharedText(page, "title"))) return "The sentence repeats the title of the card. Add the date, the time, or that the visit is free.";
      if (words.length < 40) return `The sentence has ${words.length} characters. There is room for a date, a time, or that the visit is free.`;
      if (words.length > 200) return `The sentence has ${words.length} characters. After about 200, it is cut.`;
      return figuresOf(words).length || /\bfree\b/i.test(words) ? "" : "The sentence gives no fact. Say the date, the time, or that the visit is free.";
    } },
    { check: "card-picture", label: "Opening the picture from another computer", wants: "the photo for sharing, with its words", read: (page) => {
      const problem = tagOf(page, "image", "The card shows no picture."), at = sharedText(page, "image");
      if (problem) return problem;
      if (/^http:/i.test(at)) return "The address of the picture starts with http://. Write https://: many networks refuse the other one.";
      if (!/^https:\/\//i.test(at)) return `og:image is ${say(at)}. The network does not know on which site this file is: write the whole address, with https://.`;
      if (at !== OPEN_DAY.picture) return /\.svg$/i.test(at) ? "Many networks do not show .svg drawings. Use the .jpg photo that the shop made." : `There is no picture at ${say(at)}. Copy the address from the list of things to do.`;
      const wordsProblem = tagOf(page, "image:alt", "People who do not see the picture get no words."), words = sharedText(page, "image:alt");
      if (wordsProblem) return wordsProblem;
      if (/\.(svg|png|jpe?g|webp)\b/i.test(words)) return "og:image:alt gives the name of the file. Say what the photo shows.";
      return words.split(/\s+/).length < 3 ? `og:image:alt is ${say(words)}. That is too short to replace the photo.` : "";
    } },
    { check: "card-address", label: "Opening the link of the card", wants: OPEN_DAY.address, read: (page) => {
      const problem = tagOf(page, "url", "The shares of this page are then counted apart."), at = sharedText(page, "url");
      if (problem) return problem;
      if (at.replace(/\/$/, "") === OPEN_DAY.address) return "";
      if (at.replace(/\/$/, "") === SITE) return "og:url gives the home page. Some networks then open it, and people look for the open day.";
      return at.startsWith(OPEN_DAY.address + "?") || at.startsWith(OPEN_DAY.address + "#") ? "Give the address alone, without what follows ? or #. Each campaign would make another page of it." : `og:url is ${say(at)}. This page is at ${OPEN_DAY.address}.`;
    } },
    { check: "card-true", label: "Comparing the card with the page", wants: "the same date and the same figures", read: (page) => {
      const words = `${sharedText(page, "title")} ${sharedText(page, "description")}`;
      if (!sharedText(page, "description")) return "The card has no sentence yet, so there is nothing to compare.";
      const boast = BOAST.exec(words);
      if (boast) return `${say(boast[0])} is not a fact that the page can prove. Say what is true and useful.`;
      const known = figuresOf(pageText(page)), strange = figuresOf(words.replace(/\bone\b/gi, "a")).find((n) => !known.includes(n) && !OPEN_DAY.also.includes(n));
      return strange === undefined ? "" : `The card says ${strange}, and the page never gives this figure. Is it the card of last year?`;
    } },
    { check: "nothing-lost", label: "Looking for the rest", wants: "the page, its title and its description as before", read: (page) => {
      const words = pageText(page), lost = ["Saturday 13 June", "From 10 am to 4 pm", "8 Harbor Street", "It is free", "45 minutes", "40 people"].find((part) => !words.includes(part));
      if (lost) return `${say(lost)} is not in the page any more.`;
      if (!/open day at the workshop/i.test(page.head.titles[0] ?? "")) return "The <title> has changed. It is for the search result: leave it.";
      return /13 June/.test(describedText(page)) ? "" : 'The <meta name="description"> has changed. It is for the search result: leave it.';
    } },
    clean,
  ],
};

// ---- What a search engine reads about a product ---------------------------------

const LAMP_PICTURE = SITE + "/share/pier-lamp.jpg";
const lampData = (page) => {
  const { problem, product } = productData(page);
  if (product) return { product, problem: "" };
  return { product: null, problem: problem || 'No product in the data. Keep "@type": "Product".' };
};
const lampPage = (data) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Pier lamp in oak with a green shade | Harbor &amp; Pine</title>
  <meta name="description" content="A small oak lamp with a green shade, for reading. €24, in stock, delivered in three days in France.">
  <script type="application/ld+json">
${data}
  </script>
</head>
<body>
  <main>
    <h1>Pier lamp</h1>
    <p>A small oak lamp with a green shade, for reading.</p>
    <p><strong>€24</strong>, in stock. Delivered in three days in France.</p>
    <h2>What customers say</h2>
    <p>No review yet. You can write the first one.</p>
  </main>
</body>
</html>
`;
const product = {
  id: "atlas.forms-page-data", kind: "activity",
  title: "The price that nobody changed",
  summary: "Repair the data that a search engine reads about a product: the price, the stock, and reviews that do not exist.",
  skills: ["web.page-share.apply"],
  address: "harbor-and-pine.example › lamps › pier-lamp",
  offer: true,
  concept: [
    "Some results show a price and “In stock” under the title. The search engine does not guess them. It reads a small block of data in the page, written for machines: visitors never see it.",
    'The block is <script type="application/ld+json"> … </script>. It holds no program: with this type, the browser runs nothing. The words come from schema.org, a list shared by the search engines.',
    'It is written in JSON: "name": "value", with double quotes, a comma between two lines, and no comma after the last one. One comma too many, and nothing is read at all.',
    'For a product: "@type": "Product", its "name", its "image" with a whole address, and "offers". In the offer, "price" is a number without its sign, with a point: 24.00. The money goes in "priceCurrency": EUR for the euro. "availability" is an address: https://schema.org/InStock or https://schema.org/OutOfStock.',
    "The data must say the same as the page. This is the usual fault: someone changes the price in the page, and forgets the data. The engine shows the old price, then may stop showing anything, as it does not trust the page any more.",
    "Never write a rating that the page does not show. Invented reviews are against the rules of the search engines, and in many countries against the law. No data can promise that the price will be shown: the engine decides.",
  ],
  example: `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Blue bowl",
  "image": "https://blue-kitchen.example/photos/blue-bowl.jpg",
  "offers": {
    "@type": "Offer",
    "price": "12.50",
    "priceCurrency": "EUR",
    "availability": "https://schema.org/OutOfStock"
  }
}
</script>
<h1>Blue bowl</h1>
<p>€12.50. Sold out until May.</p>`,
  brief: "The Pier lamp costs €24 and it is in stock. For months, people have read €32 and “Out of stock” in the results, next to 312 reviews that nobody wrote. The page is right: the data in <head> are old, and were copied from another shop. Since yesterday, a machine cannot even read them. The top of the preview imitates the result: repair the data.",
  tasks: [
    "Make the block readable: JSON refuses one of its commas.",
    "Price: the one of the page, as a number, with its money in three letters.",
    "Stock: what the page says today.",
    `Picture: the photo of the lamp is at ${LAMP_PICTURE}.`,
    "Remove what the page cannot show. Do not change the page itself.",
  ],
  starter: lampPage(`  {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "Pier lamp",
    "image": "lamp.svg",
    "offers": {
      "@type": "Offer",
      "price": "€32",
      "priceCurrency": "€",
      "availability": "https://schema.org/OutOfStock",
    },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": "4.9",
      "reviewCount": "312"
    }
  }`),
  solution: lampPage(`  {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "Pier lamp",
    "image": "${LAMP_PICTURE}",
    "offers": {
      "@type": "Offer",
      "price": "24.00",
      "priceCurrency": "EUR",
      "availability": "https://schema.org/InStock"
    }
  }`),
  solutionNote: "In a real shop, nobody writes this block by hand for each product: the program of the shop writes the page and the data from the same price. When you find an old price in the results, look for the place where it is written twice. The large search engines have a free page that tests such a block: use it before you publish.",
  hints: [
    "Read the data line by line, next to the page. Everything between <script …> and </script> is for machines, and the page below is right.",
    'Look at the comma after "OutOfStock": the brace comes just after it. "price" wants only a number, and "priceCurrency" wants EUR.',
    'Remove the whole "aggregateRating" part, with its braces. Then the brace that closes "offers" is the last thing before the end: it keeps no comma.',
  ],
  checks: {
    "data-read": "A machine can read the block",
    "price-true": "The price is the one of the page",
    "stock-true": "The stock is the one of the page",
    "picture-found": "The picture can be opened from another site",
    "nothing-invented": "Nothing is invented",
    "nothing-lost": "The page has not changed",
    clean: CLEAN,
  },
  skillChecks: { "web.page-share.apply": ["data-read", "price-true", "stock-true", "picture-found", "nothing-invented"] },
  rules: [
    { check: "data-read", label: "Reading the block as a machine", wants: "correct JSON that describes a product", read: (page) => {
      const { problem, product: found } = productData(page);
      if (problem) return problem;
      if (page.data.length > 1) return `The page has ${page.data.length} blocks of data. Keep one here: two prices for one lamp cannot both be right.`;
      if (!found) return 'No product in the data. Keep "@type": "Product".';
      if (!/^https?:\/\/schema\.org\/?$/.test(String(found["@context"] ?? ""))) return '"@context" must be "https://schema.org": it says in which list the words are.';
      return /\bpier lamp\b/i.test(String(found.name ?? "")) ? "" : `The product is called ${say(String(found.name ?? ""))}. The page sells the Pier lamp.`;
    } },
    { check: "price-true", label: "Comparing the two prices", wants: "24 and EUR", read: (page) => {
      const { problem, product: found } = lampData(page), offer = offerOf(found);
      if (problem) return problem;
      if (!offer) return 'The product has no "offers": the price goes there.';
      const price = offer.price, money = offer.priceCurrency;
      if (price === undefined) return '"price" is not in the offer.';
      if (typeof price !== "number" && !/^\d+(?:\.\d+)?$/.test(String(price).trim())) return /,/.test(String(price)) ? `The price is ${say(String(price))}. Write a point and not a comma: 24.00.` : `The price is ${say(String(price))}. Write the number alone: the money goes in "priceCurrency".`;
      if (Number(price) !== 24) return `The data say ${price}, and the page says €24.`;
      return money === "EUR" ? "" : `"priceCurrency" is ${say(String(money ?? ""))}. Write the three letters of the euro: EUR.`;
    } },
    { check: "stock-true", label: "Comparing the stock", wants: "in stock, as in the page", read: (page) => {
      const { problem, product: found } = lampData(page), offer = offerOf(found);
      if (problem) return problem;
      const stock = String(offer?.availability ?? "").trim();
      if (!stock) return 'The offer has no "availability".';
      if (/^(?:https?:\/\/schema\.org\/)?InStock$/.test(stock)) return "";
      return /OutOfStock|SoldOut/i.test(stock) ? "The data say “out of stock”, and the page says “in stock”. People do not open the result." : `${say(stock)} is not a word of the list. For a product in stock, write https://schema.org/InStock, with its two capitals.`;
    } },
    { check: "picture-found", label: "Opening the picture from another site", wants: LAMP_PICTURE, read: (page) => {
      const { problem, product: found } = lampData(page);
      if (problem) return problem;
      const [at] = [found.image].flat().map((x) => String(x?.url ?? x ?? "").trim());
      if (!at) return 'The product has no "image".';
      if (!/^https:\/\//i.test(at)) return `The picture is ${say(at)}. Another site does not know where this file is: write its whole address, with https://.`;
      return at === LAMP_PICTURE ? "" : `There is no picture at ${say(at)}. Copy the address from the list of things to do.`;
    } },
    { check: "nothing-invented", label: "Looking for these reviews in the page", wants: "no rating, as the page has no review", read: (page) => {
      const { problem, product: found } = lampData(page);
      if (problem) return problem;
      const rating = found.aggregateRating;
      if (rating) return `The data announce ${String(rating.reviewCount ?? rating.ratingCount ?? "some").slice(0, 20)} reviews, and the page says “No review yet”. Remove "aggregateRating".`;
      return found.review ? 'The data contain a review, and the page shows none. Remove "review".' : "";
    } },
    { check: "nothing-lost", label: "Looking at the page", wants: "the page as before", read: (page) => {
      const words = pageText(page), lost = ["Pier lamp", "€24", "in stock", "three days in France", "No review yet"].find((part) => !words.includes(part));
      if (lost) return `${say(lost)} is not in the page any more. The page was right: change only the data.`;
      return /\bPier lamp\b/.test(page.head.titles[0] ?? "") && /€24/.test(describedText(page)) ? "" : "The title or the description has changed. They were right: change only the data.";
    } },
    clean,
  ],
};

// ---- The page where an advert arrives -------------------------------------------

const BLOCKS = new Set(["h1", "h2", "h3", "h4", "h5", "h6", "p", "li", "figcaption", "td", "th", "button", "label"]);
// The words of the page in order, without its menu, until the form.
function wordsBefore(page, stop) {
  const out = [];
  let done = false;
  const visit = (node) => {
    if (done || node === stop) { done = true; return; }
    if (node.type !== "element" || node.tag === "nav") return;
    if (BLOCKS.has(node.tag)) { const words = page.text(node); if (words) out.push({ tag: node.tag, words }); return; }
    node.children.forEach(visit);
  };
  page.nodes.forEach(visit);
  return out;
}
const formOf = (page) => page.all("form")[0] ?? null;
const readFirst = (page) => wordsBefore(page, formOf(page)).map((b) => b.words).join(" ");
const PRESSURE = /\bhurry\b|\blast (?:chance|lamps?|pieces?|one)\b|\b(?:almost|nearly) (?:sold out|gone)\b|\bselling fast\b|\bonly \w+ (?:left|lamps?|pieces?)\b|\b\w+ people (?:are looking|bought)\b/i;
const EMPTY_BUTTON = /^(?:please )?(?:submit|send|ok|okay|go|yes|next|continue|validate|confirm|click|press|start|done)?(?: (?:here|now|form|the form|me|it|this))?[\s.!→>]*$/i;
const landing = {
  id: "atlas.forms-page-landing", kind: "activity",
  title: "The page where the advert arrives",
  summary: "Repair the page that people see after a click on an advert: the promise first, one thing to do, one field.",
  skills: ["web.page-landing.apply"],
  concept: [
    "A person clicks on an advert because of a promise. The next page is called a landing page. In a few seconds, they look for the same words: the same product, the same price, the same date. When they read “Welcome”, they think that they are in the wrong place, and the shop has paid for the click.",
    "So the first heading says what the advert says. Then come the facts that help to decide: the real price, the delivery, what happens if it is not the right one. All that before the button, as many people do not scroll.",
    "Such a page has one thing to do. Each link of a menu is a way out. The menu is useful on the other pages of the shop, and not here.",
    "Ask only what you need now. Each field makes some people leave. A birthday is not needed to keep a lamp, and it is personal: in many countries, the law also says to ask only for what is useful.",
    "The button says what happens: “Keep a lamp for me”, and not “Submit”. And say only what is true. “Only 2 left!”, when 140 are on the shelf, brings one order and loses a customer.",
  ],
  example: '<main>\n  <h1>Blue bowl: two for €20 this week</h1>\n  <p>Usually €12.50 each. Made by hand, delivered in four days.</p>\n  <form action="/bowls" method="post">\n    <label for="mail">Your email</label>\n    <input id="mail" name="email" type="email" autocomplete="email" required>\n    <button>Keep two bowls for me</button>\n  </form>\n</main>',
  brief: "The advert says: “Pier lamp, 15% off until 30 June. Delivered in three days.” In a week, 2,000 people click, and 6 keep a lamp. Everything they look for is on the page, under the form. The usual price is €24, so the lamp costs €20.40 until then. There are 140 of them in the workshop.",
  tasks: [
    "First heading: the Pier lamp. The 15% and the date come in it, or just after it.",
    "Before the form: the new price next to the old one, the time of delivery, and the 30 days to send the lamp back.",
    "Remove the menu. One link can stay, for the conditions.",
    "The form asks for the email, and nothing else.",
    "The button says what happens, and nothing on the page is false.",
  ],
  starter: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Pier lamp | Harbor &amp; Pine</title>
  <style>
    img { max-width: 100%; height: auto; }
    label, input { display: block; }
    input, button { min-height: 44px; margin-bottom: 12px; }
  </style>
</head>
<body>
  <nav>
    <a href="#lamps">All our lamps</a>
    <a href="#shelves">Shelves</a>
    <a href="#story">Our story</a>
    <a href="#jobs">Work with us</a>
  </nav>
  <main>
    <h1>Welcome to Harbor &amp; Pine!</h1>
    <p id="story">We have worked with wood since 1987, in a small street by the old harbor. We love lamps, and we hope that you will love them too.</p>
    <img src="lamp.svg" alt="A green lamp on a wooden table" width="600" height="450">
    <p>The Pier lamp costs €24. Hurry, only 2 left!</p>

    <form action="/keep" method="post">
      <label for="name">Name</label>
      <input id="name" name="name" autocomplete="name" required>
      <label for="birthday">Birthday</label>
      <input id="birthday" name="birthday" type="date" required>
      <label for="phone">Phone</label>
      <input id="phone" name="phone" type="tel" autocomplete="tel" required>
      <label for="email">Your email</label>
      <input id="email" name="email" type="email" autocomplete="email" required>
      <button>Submit</button>
    </form>

    <h2>Good to know</h2>
    <p>15% off the Pier lamp until 30 June: €20.40. Delivered in three days in France.</p>
    <p id="conditions">You have 30 days to send it back, and we pay the post. We write to you to ask for your address, and you pay when the lamp leaves the workshop.</p>
    <p>Read <a href="#conditions">how to send a lamp back</a>.</p>
  </main>
</body>
</html>
`,
  solution: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Pier lamp | Harbor &amp; Pine</title>
  <style>
    img { max-width: 100%; height: auto; }
    label, input { display: block; }
    input, button { min-height: 44px; margin-bottom: 12px; }
  </style>
</head>
<body>
  <main>
    <h1>Pier lamp: 15% off until 30 June</h1>
    <p><strong>€20.40</strong> instead of €24. Delivered in three days in France.</p>
    <p>Not the right one? You have 30 days to send it back: <a href="#conditions">read the conditions</a>.</p>
    <img src="lamp.svg" alt="A green lamp on a wooden table" width="600" height="450">

    <form action="/keep" method="post">
      <label for="email">Your email</label>
      <input id="email" name="email" type="email" autocomplete="email" required>
      <button>Keep a lamp for me at €20.40</button>
    </form>

    <h2>Good to know</h2>
    <p id="conditions">We pay the post when a lamp comes back. We write to you to ask for your address, and you pay when the lamp leaves the workshop.</p>
    <p>Harbor &amp; Pine has worked with wood since 1987, in a small street by the old harbor.</p>
  </main>
</body>
</html>
`,
  solutionNote: "Nothing new was written, apart from the button: the facts moved up, and the rest moved down or left. To know if it works, compare the two pages with the same advert, during the same days: “Two versions, fairly” in Module 8 shows how. Look at the lamps kept for 100 clicks, and not at the time spent on the page.",
  hints: [
    "Read the advert, then the first lines of the page. Which words are missing? They are all under the form.",
    "Move the two sentences of “Good to know” above the <form>, with €20.40 next to €24. Then remove the whole <nav>.",
    "In the form, keep the label, the field #email and the button. The words of the button can start with “Keep a lamp for me”.",
  ],
  checks: {
    "promise-first": "The first words are the ones of the advert",
    "price-clear": "The price is clear before the form",
    "doubts-answered": "The delivery and the return come before the form",
    "one-way": "There is one thing to do on this page",
    "asks-little": "The form asks only for the email",
    "button-speaks": "The button says what happens",
    "only-true": "Nothing pushes people with false words",
    "nothing-lost": "The lamp and the conditions are still there",
    clean: CLEAN,
  },
  skillChecks: { "web.page-landing.apply": ["promise-first", "price-clear", "doubts-answered", "one-way", "asks-little", "button-speaks", "only-true"] },
  rules: [
    { check: "promise-first", label: "Arriving from the advert", wants: "the Pier lamp, 15% and 30 June, in the heading or just after it", read: (page) => {
      const ones = page.all("h1");
      if (ones.length !== 1) return ones.length ? `The page has ${ones.length} <h1>. Keep one: the promise of the advert.` : "The page has no <h1>.";
      const h1 = page.text(ones[0]);
      if (!/\bpier lamp\b/i.test(h1)) return `The first heading says ${say(h1)}. The advert spoke of the Pier lamp.`;
      const all = wordsBefore(page, formOf(page)), at = all.findIndex((b) => b.tag === "h1");
      if (at < 0) return "The heading comes after the form. Put it at the top.";
      const near = all.slice(at, at + 3).map((b) => b.words).join(" ");
      if (!/\b15\s?%/.test(near)) return "The advert promised 15% off. The first lines do not say it.";
      return /\b30(?:th)?(?: of)? june\b|\bjune 30(?:th)?\b/i.test(near) ? "" : "The advert said “until 30 June”. The first lines do not give the date.";
    } },
    { check: "price-clear", label: "Looking for the price before the form", wants: "€20.40, and the usual €24", read: (page) => {
      const words = readFirst(page), known = figuresOf(words);
      if (!known.includes(20.4)) return known.includes(24) ? "Before the form, people read €24 only. With 15% off, the lamp costs €20.40." : "There is no price before the form.";
      return known.includes(24) ? "" : "€20.40 is there. Without the usual price next to it, €24, nobody sees what they win.";
    } },
    { check: "doubts-answered", label: "Reading what comes before the form", wants: "three days for the delivery, and 30 days to send it back", read: (page) => {
      const words = readFirst(page);
      if (!/\b(?:three|3) (?:working )?days\b/i.test(words)) return "The time of delivery is not given before the form: three days.";
      return /\b(?:30|thirty)[ -]days?\b/i.test(words) ? "" : "Before the form, nothing says that the lamp can be sent back during 30 days.";
    } },
    { check: "one-way", label: "Counting the ways out", wants: "no menu, and one link at most", read: (page) => {
      const links = page.all("a").length;
      if (page.all("nav").length) return `The menu is still there. Each of its links is a way out, after a click that the shop has paid.`;
      return links > 1 ? `The page has ${links} links. Keep one at most, for the conditions.` : "";
    } },
    { check: "asks-little", label: "Filling in the form", wants: "one field: #email, with its label", read: (page) => {
      const form = formOf(page);
      if (!form) return "There is no <form>.";
      const all = ["input", "select", "textarea"].flatMap((tag) => page.all(tag, form)), extra = all.find((f) => f.attrs.id?.trim() !== "email");
      if (extra) return `The form asks for ${labelOf(page, extra) ? say(labelOf(page, extra)) : nameField(extra)}. Is it needed to keep a lamp? Remove the field and its label.`;
      if (!all.length) return "The form has no field: how can the shop answer?";
      const [email] = all;
      if (!same(email.attrs.type ?? "text", "email")) return 'The field has lost type="email".';
      if (!email.attrs.name?.trim()) return "#email has no name. The form is sent without the address.";
      if (email.attrs.required === undefined) return "#email is no longer required: the form can be sent empty.";
      const loose = page.all("label").find((l) => l.attrs.for && !page.byId(l.attrs.for.trim()));
      return labelProblem(page, email) || (loose ? `The label ${say(page.text(loose))} has lost its field. Remove it too.` : "");
    } },
    { check: "button-speaks", label: "Reading only the button", wants: "one button that sends, with what happens after", read: (page) => {
      const problem = sendProblem(page), all = page.all("button");
      if (problem) return problem;
      if (all.length > 1) return `The page has ${all.length} buttons. Keep one: one page, one thing to do.`;
      const words = page.text(all[0]);
      return EMPTY_BUTTON.test(words) || words.split(/\s+/).length < 2 ? `The button says ${say(words)}. What happens after the click? Say it with the words of the customer.` : "";
    } },
    { check: "only-true", label: "Checking the words that push", wants: "only what the shop can prove", read: (page) => {
      const words = pageText(page), push = PRESSURE.exec(words) ?? BOAST.exec(words);
      return push ? `The page says ${say(push[0])}. There are 140 lamps, and the only true limit is 30 June.` : "";
    } },
    { check: "nothing-lost", label: "Comparing with the page before", wants: "the picture, the name of the shop and the conditions", read: (page) => {
      const img = picture(page, "lamp.svg"), words = `${page.head.titles.join(" ")} ${pageText(page)}`;
      if (!img) return "lamp.svg is no longer in the page.";
      if (!img.attrs.alt?.trim()) return "The picture has lost its alt.";
      if (!SHOP_NAME.test(words)) return "Nothing says which shop this is any more.";
      return /\b(?:you|customers?|people) (?:only )?pay\b|\bpay(?:ment)? (?:only )?(?:when|after|once)\b/i.test(words) ? "" : "The page no longer says when people pay.";
    } },
    clean,
  ],
};

// ---- A page for companies: the same promise, and a proof --------------------

const CLAIM = /\b(?:hundreds|thousands|dozens) of\b|\btrusted by\b|\bleaders?\b|\bleading\b|\bhappy (?:customers|companies|clients)\b|\bworld[- ]class\b|\binnovative\b/i;
const quote = {
  id: "atlas.forms-page-quote", kind: "activity",
  title: "The page that asks for a quote",
  summary: "Repair the page for companies: what they get, a proof that can be checked, two questions, one button.",
  skills: ["web.page-landing.apply"],
  concept: [
    "A company rarely buys forty lamps in one click. It asks for a quote: a price for its own case. Someone then compares three shops, and shows one page to a manager. This page must be understood without you.",
    "Say what they get, in the words of the message that brought them. “Innovative solutions for modern spaces” could be a page about chairs, software or paint. “Lamps for your office” can only be one thing.",
    "Replace each boast by a fact. “Trusted by hundreds of happy companies” says nothing: everybody writes it. “38 offices in 2025” can be checked, and one customer with a name is worth more than ten logos. Ask this customer before you write its name.",
    "For each question of the form, ask: can we answer without it? For a price, you need the number of lamps and an address to write to. The job of the person, the budget and the phone can wait for the first answer.",
    "Two buttons share the attention. The newsletter has its place on another page.",
  ],
  example: '<main>\n  <h1>Bowls for your restaurant, from 20 pieces</h1>\n  <p>€9 each instead of €12.50. In 2025, we made the bowls of 14 restaurants.</p>\n  <form action="/bowls" method="post">\n    <label for="mail">Your email</label>\n    <input id="mail" name="email" type="email" required>\n    <label for="bowls">How many bowls?</label>\n    <input id="bowls" name="bowls" type="number" min="20" required>\n    <button>Get my price</button>\n  </form>\n</main>',
  brief: "Harbor & Pine writes to companies: “Lamps for your office, from 10 pieces. Your quote in one working day.” 300 people open the page, and 2 ask for a quote. The facts that the shop can prove are at the bottom of the page.",
  tasks: [
    "First heading: lamps for an office. The quote in one working day comes in it, or just after it.",
    "Before the form: from 10 lamps, €21 each.",
    "Remove the boasts. In their place, before the form, give one proof: the 38 offices of 2025, or the library in Lyon with its 60 lamps.",
    "One form, with two required fields: #email, and #lamps, a number that starts at 10. #message can stay, but it is not required.",
    "Remove the menu and the newsletter. One button is left, and it says what happens.",
  ],
  starter: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>For companies | Harbor &amp; Pine</title>
  <style>
    img { max-width: 100%; height: auto; }
    label, input, textarea { display: block; }
    input, textarea, button { min-height: 44px; margin-bottom: 12px; }
  </style>
</head>
<body>
  <nav>
    <a href="#lamps">All our lamps</a>
    <a href="#story">Our story</a>
    <a href="#jobs">Work with us</a>
  </nav>
  <main>
    <h1>Innovative solutions for modern spaces</h1>
    <p>Trusted by hundreds of happy companies, Harbor &amp; Pine is a leader in its field.</p>
    <img src="lamp.svg" alt="A green lamp on a wooden table" width="600" height="450">

    <form action="/quote" method="post">
      <label for="name">Name</label>
      <input id="name" name="name" autocomplete="name" required>
      <label for="job">Job</label>
      <input id="job" name="job" required>
      <label for="email">Your email</label>
      <input id="email" name="email" type="email" autocomplete="email" required>
      <label for="phone">Phone</label>
      <input id="phone" name="phone" type="tel" autocomplete="tel" required>
      <label for="budget">Budget</label>
      <input id="budget" name="budget" required>
      <label for="lamps">How many lamps?</label>
      <input id="lamps" name="lamps">
      <label for="message">Your project</label>
      <textarea id="message" name="message" rows="6" required></textarea>
      <button>Submit</button>
    </form>

    <form action="/letter" method="post">
      <label for="letter">Receive our newsletter</label>
      <input id="letter" name="letter" type="email">
      <button>Subscribe</button>
    </form>

    <h2>Good to know</h2>
    <p>From 10 lamps, the Pier lamp costs €21 instead of €24, without VAT. You receive your quote in one working day.</p>
    <p>In 2025, we made the lamps of 38 offices. The library in Lyon chose 60 of them, delivered in 12 days.</p>
    <p>Each lamp is guaranteed for five years.</p>
  </main>
</body>
</html>
`,
  solution: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lamps for offices | Harbor &amp; Pine</title>
  <style>
    img { max-width: 100%; height: auto; }
    label, input, textarea { display: block; }
    input, textarea, button { min-height: 44px; margin-bottom: 12px; }
  </style>
</head>
<body>
  <main>
    <h1>Lamps for your office: your quote in one working day</h1>
    <p>From 10 lamps, the Pier lamp costs <strong>€21</strong> instead of €24, without VAT.</p>
    <p>In 2025, we made the lamps of 38 offices. The library in Lyon chose 60 of them, delivered in 12 days.</p>
    <img src="lamp.svg" alt="A green lamp on a wooden table" width="600" height="450">

    <form action="/quote" method="post">
      <label for="email">Your email</label>
      <input id="email" name="email" type="email" autocomplete="email" required>
      <label for="lamps">How many lamps?</label>
      <input id="lamps" name="lamps" type="number" min="10" required>
      <label for="message">Your project, if you want to tell us more</label>
      <textarea id="message" name="message" rows="3"></textarea>
      <button>Get my quote</button>
    </form>

    <h2>Good to know</h2>
    <p>Each lamp is guaranteed for five years.</p>
  </main>
</body>
</html>
`,
  solutionNote: "Again, the facts were already written: they only had to change place. The other questions are not lost. The first answer of the shop can ask for the city and the date, once the person knows that somebody is there. If too many requests are not serious, add one question, and count the quotes that become orders, not only the requests.",
  hints: [
    "Read the message that brings people here, then the first heading. Then look for figures on the page: they are all under the forms.",
    "Move the first two lines of “Good to know” above the form, in the place of “Trusted by…”. Remove the <nav> and the whole second <form>.",
    "In the form, keep #email, #lamps and #message with their labels. #lamps takes type=\"number\", min=\"10\" and required, and #message loses required.",
  ],
  checks: {
    "promise-first": "The first words are the ones of the message",
    "offer-clear": "The offer is clear before the form",
    "proof-real": "A fact takes the place of the boasts",
    "one-way": "There is one thing to do on this page",
    "asks-little": "The form asks only what a price needs",
    "button-speaks": "The button says what happens",
    "nothing-lost": "The lamp, the shop and the guarantee are still there",
    clean: CLEAN,
  },
  skillChecks: { "web.page-landing.apply": ["promise-first", "offer-clear", "proof-real", "one-way", "asks-little", "button-speaks"] },
  rules: [
    { check: "promise-first", label: "Arriving from the message", wants: "lamps for an office, and a quote in one working day, in the heading or just after it", read: (page) => {
      const ones = page.all("h1");
      if (ones.length !== 1) return ones.length ? `The page has ${ones.length} <h1>. Keep one: the promise of the message.` : "The page has no <h1>.";
      const h1 = page.text(ones[0]);
      if (!/\blamps?\b/i.test(h1) || !/\boffices?\b/i.test(h1)) return `The first heading says ${say(h1)}. The message spoke of lamps for an office.`;
      const all = wordsBefore(page, formOf(page)), at = all.findIndex((b) => b.tag === "h1");
      if (at < 0) return "The heading comes after the form. Put it at the top.";
      const near = all.slice(at, at + 3).map((b) => b.words).join(" ");
      if (!/\bquotes?\b/i.test(near)) return "The message promised a quote. The first lines do not speak of it.";
      return /\b(?:one|1|a) working day\b/i.test(near) ? "" : "The message said “in one working day”. The first lines do not say when the quote arrives.";
    } },
    { check: "offer-clear", label: "Looking for the offer before the form", wants: "from 10 lamps, €21 each", read: (page) => {
      const known = figuresOf(readFirst(page));
      if (!known.includes(21)) return known.includes(24) ? "Before the form, people read €24 only. From 10 lamps, it is €21." : "There is no price before the form: €21 for one lamp.";
      return known.includes(10) ? "" : "€21 is there. From how many lamps? Without “from 10”, somebody will ask this price for one.";
    } },
    { check: "proof-real", label: "Looking for something that can be checked", wants: "a fact with its figure before the form, and no boast", read: (page) => {
      const words = pageText(page), boast = CLAIM.exec(words) ?? BOAST.exec(words);
      if (boast) return `The page says ${say(boast[0])}. Everybody can write that. Give a fact in its place.`;
      const before = readFirst(page), known = figuresOf(before);
      return (known.includes(38) && /\boffices?\b/i.test(before)) || (known.includes(60) && /\blibrary\b/i.test(before)) ? "" : "Before the form, nothing proves that the shop has already done this: 38 offices in 2025, or the 60 lamps of the library in Lyon.";
    } },
    { check: "one-way", label: "Counting the ways out", wants: "one form, no menu, and one link at most", read: (page) => {
      if (page.all("nav").length) return "The menu is still there. Each of its links leads away from the quote.";
      if (page.all("form").length > 1) return `The page has ${page.all("form").length} forms. Keep the quote. The newsletter has its place on another page.`;
      const links = page.all("a").length;
      return links > 1 ? `The page has ${links} links. Keep one at most.` : "";
    } },
    { check: "asks-little", label: "Filling in the form", wants: "#email and #lamps, required, and #message if you want", read: (page) => {
      const form = formOf(page);
      if (!form) return "There is no <form>.";
      const all = ["input", "select", "textarea"].flatMap((tag) => page.all(tag, form)), of = (id) => all.find((f) => f.attrs.id?.trim() === id);
      const extra = all.find((f) => !["email", "lamps", "message"].includes(f.attrs.id?.trim()));
      if (extra) return `The form asks for ${labelOf(page, extra) ? say(labelOf(page, extra)) : nameField(extra)}. Can the shop give a price without it? Then remove the field and its label.`;
      const email = of("email"), lamps = of("lamps"), message = of("message");
      if (!email) return "The form has no #email: where does the quote go?";
      if (!lamps) return "The form has no #lamps: the price depends on their number.";
      if (!same(email.attrs.type ?? "text", "email")) return 'The field #email has lost type="email".';
      if (!same(lamps.attrs.type ?? "text", "number")) return '#lamps takes any text, such as “a few”. Give it type="number".';
      if (Number(lamps.attrs.min) !== 10 || !lamps.attrs.min?.trim()) return 'The offer starts at 10 lamps, and #lamps does not say it. Add min="10".';
      const nameless = all.find((f) => !f.attrs.name?.trim());
      if (nameless) return `#${nameless.attrs.id.trim()} has no name. The form is sent without it.`;
      if (email.attrs.required === undefined || lamps.attrs.required === undefined) return `#${email.attrs.required === undefined ? "email" : "lamps"} is not required: the shop cannot make a price without it.`;
      if (message?.attrs.required !== undefined) return "#message is required. A person who has only a number in mind stops here. Remove required.";
      const loose = page.all("label").find((l) => l.attrs.for && !page.byId(l.attrs.for.trim()));
      return first(all, (f) => labelProblem(page, f)) || (loose ? `The label ${say(page.text(loose))} has lost its field. Remove it too.` : "");
    } },
    { check: "button-speaks", label: "Reading only the button", wants: "one button that sends, with what happens after", read: (page) => {
      const problem = sendProblem(page), all = page.all("button");
      if (problem) return problem;
      if (all.length > 1) return `The page has ${all.length} buttons. Keep one: one page, one thing to do.`;
      const words = page.text(all[0]);
      return EMPTY_BUTTON.test(words) || words.split(/\s+/).length < 2 ? `The button says ${say(words)}. What does the person receive after the click? Say it.` : "";
    } },
    { check: "nothing-lost", label: "Comparing with the page before", wants: "the picture, the name of the shop and the guarantee", read: (page) => {
      const img = picture(page, "lamp.svg"), words = `${page.head.titles.join(" ")} ${pageText(page)}`;
      if (!img) return "lamp.svg is no longer in the page.";
      if (!img.attrs.alt?.trim()) return "The picture has lost its alt.";
      if (!SHOP_NAME.test(words)) return "Nothing says which shop this is any more.";
      return /\bguarante/i.test(words) && figuresOf(words).includes(5) ? "" : "The page no longer says that a lamp is guaranteed for five years.";
    } },
    clean,
  ],
};

// ---- Named colours, day and night -------------------------------------------------

const THEME_PAGE = `<header>
  <p class="shop">Harbor &amp; Pine</p>
</header>
<main>
  <h1>Pier lamp</h1>
  <section class="card">
    <h2>Read without tired eyes</h2>
    <p>A warm light, on a foot of pine. €24, delivered in three days.</p>
    <p class="note">Made in Lorient. Guaranteed for five years.</p>
    <p><a href="#letter">Tell me when it is back</a></p>
  </section>
  <form id="letter" action="/letter" method="post">
    <label for="email">Your email</label>
    <input id="email" name="email" type="email" autocomplete="email" required>
    <button>Write to me</button>
  </form>
</main>
`;
// What people read, and the place of each: [the words of the message, how to find it].
const READ = [
  ["the name of the shop", (page) => page.all("p").find((p) => p.attrs.class === "shop")],
  ["the first heading", (page) => page.all("h1")[0]],
  ["the heading of the card", (page) => page.all("h2")[0]],
  ["the text of the card", (page) => page.all("p", page.all("section")[0] ?? undefined)[0]],
  ["the small note", (page) => page.all("p").find((p) => p.attrs.class === "note")],
  ["the link", (page) => page.all("a")[0]],
  ["the label", (page) => page.all("label")[0]],
  ["the field", (page) => page.byId("email")],
  ["the button", (page) => page.all("button")[0]],
];
const whole = (read) => (page) => (READ.every(([, find]) => find(page)) && page.all("section").length === 1 ? read(page) : "Keep the HTML of the page as it was: only the CSS changes here.");
const paints = (page) => READ.map(([name, find]) => ({ name, ...paint(page, find(page)) }));
function unreadable(page, when) {
  return first(paints(page), ({ name, color, background }) => {
    const [a, b] = [solidColor(color), solidColor(background)];
    if (!a || !b) return `The colour ${a ? background : color} cannot be measured here. Write it as #rrggbb.`;
    const ratio = contrast(a, b);
    return ratio >= 4.5 ? "" : `${when}, ${name} is ${color} on ${background}: a contrast of ${(Math.floor(ratio * 10) / 10).toFixed(1)}. It needs 4.5.`;
  });
}
const lightness = (color) => { const c = solidColor(color); return c ? contrast(c, [0, 0, 0]) : null; }; // 1 for black, 21 for white
const COLORED = /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\(|\b(?:black|white|gr[ae]y|silver|red|orange|gold|yellow|green|blue|navy|purple|pink|brown|beige|ivory|teal|maroon|olive|crimson|tomato|coral|salmon|khaki|linen|snow|dark\w+|light\w+)\b/i;
const written = (page) => page.theme.direct.find(({ prop, value }) => /color|background|border|outline/.test(prop) && COLORED.test(value));

const names = {
  id: "atlas.forms-page-names", kind: "activity", themes: true,
  title: "One colour, written in six places",
  summary: "Give names to the colours of a page, then change the colour of the shop in one place.",
  skills: ["web.page-themes.apply"],
  concept: [
    "A shop has a few colours: one for the page, one for the text, one for what can be clicked. In the CSS, each of them is written many times. The day it changes, somebody forgets one, and the page has two greens.",
    "CSS can give a name to a value. The names start with two dashes, and they are written once, in :root, which is the whole page: :root { --brand: #1b6257; }. Everywhere else, write var(--brand) in the place of the colour.",
    "Choose a name that says what the colour is for, not what it looks like. --brand stays true when the shop becomes blue. --green does not.",
    "People also call them CSS variables or custom properties. In a company, the list of these names is often called the design tokens, and designers and developers share it.",
  ],
  example: '<style>\n  :root { --page: #ffffff; --price: #8a2f1d; }\n  body { background: var(--page); }\n  .price { color: var(--price); }\n  .sale { border: 2px solid var(--price); }\n</style>',
  brief: "Harbor & Pine has a new colour: the red #8a2f1d becomes the green #1b6257. A colleague has started to replace it by hand. They changed two places, forgot others, and in one place the red was not exactly the same. Give names to the colours, so that this never happens again.",
  tasks: [
    "In :root, name the colours of the page. Choose the names yourself.",
    "No other rule contains a colour: each one uses var( … ).",
    "The new green #1b6257 is written once. The name of the shop, the link, the border of the card and the button all use it.",
    "No red is left, and all the words can still be read.",
  ],
  starter: `<style>
  body { color: #2b2320; background: #faf6ee; }
  .shop { color: #1b6257; font-weight: 700; }
  h1 { color: #2b2320; }
  .card { padding: 16px; color: #2b2320; background: #ffffff; border: 2px solid #8a2f1d; border-radius: 8px; }
  .note { color: #6a5d55; }
  a { color: #8a2f1e; }
  label { display: block; margin-top: 16px; color: #2b2320; }
  input { min-height: 44px; color: #2b2320; background: #ffffff; border: 1px solid #6a5d55; }
  button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 8px; color: #ffffff; background: #1b6257; }
  button:hover { background: #8a2f1d; }
  button:focus-visible, a:focus-visible, input:focus-visible { outline: 3px solid #8a2f1d; outline-offset: 2px; }
</style>

${THEME_PAGE}`,
  solution: `<style>
  :root {
    --page: #faf6ee;
    --surface: #ffffff;
    --text: #2b2320;
    --quiet: #6a5d55;
    --brand: #1b6257;
    --brand-strong: #124239;
    --on-brand: #ffffff;
  }

  body { color: var(--text); background: var(--page); }
  .shop { color: var(--brand); font-weight: 700; }
  h1 { color: var(--text); }
  .card { padding: 16px; color: var(--text); background: var(--surface); border: 2px solid var(--brand); border-radius: 8px; }
  .note { color: var(--quiet); }
  a { color: var(--brand); }
  label { display: block; margin-top: 16px; color: var(--text); }
  input { min-height: 44px; color: var(--text); background: var(--surface); border: 1px solid var(--quiet); }
  button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 8px; color: var(--on-brand); background: var(--brand); }
  button:hover { background: var(--brand-strong); }
  button:focus-visible, a:focus-visible, input:focus-visible { outline: 3px solid var(--brand); outline-offset: 2px; }
</style>

${THEME_PAGE}`,
  solutionNote: "The white of the card and the white of the words on the button are two names, although the colour is the same today: they have two different jobs. This will help at night. A darker green for the mouse is a choice; the same green for the button and the mouse would hide the change.",
  hints: [
    "Start with an empty :root { } at the top of the CSS. For each colour that you meet, ask what it is for: the page, a surface, the text, a quiet text, the shop.",
    "Write --brand: #1b6257; in :root. Then replace by var(--brand) the red of the border, of the link and of the outline, and the green of .shop and of button.",
    "Look for every # left below :root. button:hover needs a darker green with its own name, for example --brand-strong: #124239.",
  ],
  checks: {
    named: "The colours have names, in :root",
    "only-names": "Every other rule uses the names",
    "one-green": "The new green is written once, and used everywhere",
    "no-red": "The old red has gone",
    readable: "All the words can be read",
    clean: CLEAN,
  },
  skillChecks: { "web.page-themes.apply": ["named", "only-names", "one-green", "no-red"] },
  rules: [
    { check: "named", label: "Reading :root", wants: "three names or more, all used", read: whole((page) => {
      const all = [...page.theme.names.keys()], colours = all.filter((name) => COLORED.test(page.theme.names.get(name).value));
      if (!all.length) return "There is no name yet. Write :root { --brand: #1b6257; } at the top of the CSS.";
      if (colours.length < 3) return `:root names ${colours.length} colour${colours.length === 1 ? "" : "s"}. The page has more: its background, its text, its quiet text…`;
      const idle = all.find((name) => !page.theme.used.has(name));
      if (idle) return `${idle} has a colour, and no rule uses it.`;
      const looks = colours.find((name) => /red|green|blue|white|black|brown|gr[ae]y/i.test(name));
      return looks ? `${looks} says what the colour looks like. The day it changes, the name is false: say what it is for.` : "";
    }) },
    { check: "only-names", label: "Looking for a colour outside :root", wants: "var( … ) in every rule", read: whole((page) => {
      const left = written(page);
      return left ? `In “${left.selector}”, ${left.prop} still has its own colour: ${left.value}.` : page.theme.names.size ? "" : "No colour has a name yet.";
    }) },
    { check: "one-green", label: "Counting #1b6257", wants: "once in :root, for the shop, the link, the border and the button", read: whole((page) => {
      const is = (value) => { const c = solidColor(value); return Boolean(c) && c.map(Math.round).join() === "27,98,87"; };
      const green = [...page.theme.names].filter(([, { value }]) => is(value)).map(([name]) => name);
      if (green.length !== 1) return green.length ? `${green.length} names have the value #1b6257: ${green.join(", ")}. Keep one for the colour of the shop.` : "No name has the value #1b6257.";
      const card = page.style(page.all("section")[0]), border = card["border-color"] ?? card.border ?? "";
      if (!is(paints(page)[0].color)) return "The name of the shop is not in the new green.";
      if (!is(paints(page)[5].color)) return `The link is ${paints(page)[5].color}, and not the new green.`;
      if (!splitCssValueTokens(border).some(is)) return "The border of the card is not in the new green.";
      return is(paints(page)[8].background) ? "" : "The button is not in the new green.";
    }) },
    { check: "no-red", label: "Looking for the old red", wants: "no #8a2f1d, and nothing that looks like it", read: whole((page) => {
      const red = (value) => { const c = solidColor(value); return Boolean(c) && c[0] > 90 && c[0] > 2 * c[1] && c[0] > 2 * c[2]; };
      const old = [...page.theme.names].find(([, { value }]) => red(value));
      if (old) return `${old[0]} is still the old red: ${old[1].value}.`;
      const left = page.theme.direct.find(({ value }) => splitCssValueTokens(value).some(red));
      return left ? `“${left.selector}” still has the old red: ${left.value}.` : "";
    }) },
    { check: "readable", label: "Measuring the contrasts", wants: "4.5 or more everywhere", read: whole((page) => unreadable(page, "On this page")) },
    clean,
  ],
};

const night = {
  id: "atlas.forms-page-night", kind: "activity", themes: true,
  title: "The shop at night",
  summary: "Give the page a night version: other values for the same names, and nothing forgotten.",
  skills: ["web.page-themes.apply"],
  concept: [
    "Many people set their phone to a dark theme, for the evening or all day long. This is often called dark mode. The browser tells the page, and the page may answer: @media (prefers-color-scheme: dark) { … } holds the rules for them.",
    "With named colours, the night is short to write. In this block, give other values to the same names, in :root again. No other rule changes. Write it after the day: when two rules are equal, the last one wins.",
    "The night is not the day upside down. A very dark grey tires the eyes less than pure black, and a surface in front is a little lighter than the page. The colour of the shop must often be lighter, or nobody can read it on a dark background. Then the words on the button may need to be dark.",
    "color-scheme: light dark, in :root, tells the browser that your page knows both. It then draws its own parts for the night too: the scroll bar, the lists, the fields that have no colour.",
  ],
  example: '<style>\n  :root { color-scheme: light dark; --page: #ffffff; --price: #8a2f1d; }\n  @media (prefers-color-scheme: dark) {\n    :root { --page: #1a1614; --price: #f0a48f; }\n  }\n  body { background: var(--page); }\n  .price { color: var(--price); }\n</style>',
  brief: "A customer writes: “I look at your lamps in bed, at eleven in the evening, and your page lights the whole room.” The colours already have names. Add the night. Press Night above the page to see it: your own phone does not need to change.",
  tasks: [
    "In @media (prefers-color-scheme: dark), give new values to the names in :root. Copy no other rule.",
    "At night, the page is dark, and the card is a little lighter than the page.",
    "By day and by night, all the words have a contrast of 4.5 or more.",
    "By day, the page looks as it did before.",
    "Tell the browser that the page knows both: color-scheme: light dark.",
  ],
  starter: `<style>
  :root {
    --page: #faf6ee;
    --surface: #ffffff;
    --text: #2b2320;
    --quiet: #6a5d55;
    --brand: #1b6257;
    --on-brand: #ffffff;
  }

  body { color: var(--text); background: var(--page); }
  .shop { color: var(--brand); font-weight: 700; }
  .card { padding: 16px; background: var(--surface); border-radius: 8px; }
  .card h2 { color: #2b2320; }
  .note { color: var(--quiet); }
  a { color: var(--brand); }
  label { display: block; margin-top: 16px; }
  input { min-height: 44px; color: var(--text); background: var(--surface); border: 1px solid var(--quiet); }
  button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 8px; color: var(--on-brand); background: var(--brand); }
  button:focus-visible, a:focus-visible, input:focus-visible { outline: 3px solid var(--brand); outline-offset: 2px; }
</style>

${THEME_PAGE}`,
  solution: `<style>
  :root {
    color-scheme: light dark;
    --page: #faf6ee;
    --surface: #ffffff;
    --text: #2b2320;
    --quiet: #6a5d55;
    --brand: #1b6257;
    --on-brand: #ffffff;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --page: #1a1614;
      --surface: #2a2421;
      --text: #f3ede6;
      --quiet: #c3b6ab;
      --brand: #7cc8b9;
      --on-brand: #10201d;
    }
  }

  body { color: var(--text); background: var(--page); }
  .shop { color: var(--brand); font-weight: 700; }
  .card { padding: 16px; background: var(--surface); border-radius: 8px; }
  .card h2 { color: var(--text); }
  .note { color: var(--quiet); }
  a { color: var(--brand); }
  label { display: block; margin-top: 16px; }
  input { min-height: 44px; color: var(--text); background: var(--surface); border: 1px solid var(--quiet); }
  button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 8px; color: var(--on-brand); background: var(--brand); }
  button:focus-visible, a:focus-visible, input:focus-visible { outline: 3px solid var(--brand); outline-offset: 2px; }
</style>

${THEME_PAGE}`,
  solutionNote: "The heading of the card had its own dark colour, written by hand. By day nobody sees it. At night it disappears: this is the usual bug of a dark theme. And the light green of the night needs dark words on the button. This is why --on-brand is a name of its own.",
  hints: [
    "After the :root of the day, write @media (prefers-color-scheme: dark) { :root { … } } with the same six names inside. Begin with --page: #1a1614 and --text: #f3ede6.",
    "The green #1b6257 is too dark for a dark page. Try #7cc8b9. Then white words on the button can no longer be read: give a dark value to --on-brand.",
    "One heading stays dark at night. Look for a colour that is still written by hand in a rule, and use a name instead. For the browser, add color-scheme: light dark; in the first :root.",
  ],
  checks: {
    "night-block": "The night gives other values to the names",
    "dark-page": "At night, the page does not light the room",
    "night-words": "At night, all the words can be read",
    "day-kept": "The day has not changed",
    "browser-told": "The browser knows that the page has both",
    clean: CLEAN,
  },
  skillChecks: { "web.page-themes.apply": ["night-block", "dark-page", "night-words", "day-kept"] },
  rules: [
    { check: "night-block", label: "Reading the block of the night", wants: "names in :root, and no rule copied", read: whole((page) => {
      const day = page.theme.names, dark = page.night.theme.names, changed = [...dark].filter(([name, { value, at }]) => at === "dark" && day.get(name)?.value !== value);
      if (page.night.css.rules.length !== page.css.rules.length) return "The block of the night holds rules of the page too. Only :root and the names are needed there.";
      if (changed.length) return "";
      return "By night, every name has the same value as by day. Is there a @media (prefers-color-scheme: dark) block, and does it come after the :root of the day?";
    }) },
    { check: "dark-page", label: "Opening the page at night", wants: "a dark page, and a card a little lighter", read: whole((page) => {
      const n = page.night, back = paint(n, n.all("h1")[0]).background, card = paint(n, n.all("h2")[0]).background, [a, b] = [lightness(back), lightness(card)];
      if (a === null || b === null) return "The background cannot be measured here. Write it as #rrggbb.";
      if (a > 2) return `At night, the page is ${back}. This still lights the room.`;
      if (b > 4) return `At night, the card is ${card}. It shines in the middle of the page.`;
      return b > a ? "" : b === a ? "At night, the card has the colour of the page: nobody sees where it begins." : "At night, the card is darker than the page. What is in front is a little lighter.";
    }) },
    { check: "night-words", label: "Measuring the contrasts at night", wants: "4.5 or more everywhere", read: whole((page) => (lightness(paint(page.night, page.night.all("h1")[0]).background) > 2 ? "The page is not dark yet: the words of the night cannot be measured." : unreadable(page.night, "At night"))) },
    { check: "day-kept", label: "Opening the page by day", wants: "the same colours as before", read: whole((page) => {
      const before = { "the first heading": ["#2b2320", "#faf6ee"], "the heading of the card": ["#2b2320", "#ffffff"], "the small note": ["#6a5d55", "#ffffff"], "the link": ["#1b6257", "#ffffff"], "the field": ["#2b2320", "#ffffff"], "the button": ["#ffffff", "#1b6257"] };
      return first(paints(page), ({ name, color, background }) => {
        const [c, b] = before[name] ?? [color, background], eq = (x, y) => solidColor(x)?.map(Math.round).join() === solidColor(y)?.map(Math.round).join();
        return eq(color, c) && eq(background, b) ? "" : `By day, ${name} was ${c} on ${b}. Now it is ${color} on ${background}.`;
      });
    }) },
    { check: "browser-told", label: "Reading color-scheme", wants: "color-scheme: light dark in :root", read: whole((page) => (/light/.test(page.theme.colorScheme) && /dark/.test(page.theme.colorScheme) && !/only/.test(page.theme.colorScheme) ? "" : page.theme.colorScheme ? `color-scheme: ${page.theme.colorScheme} speaks of one version only. The page has two.` : "Nothing tells the browser that this page knows the night. Its scroll bar stays white.")) },
    clean,
  ],
};

export const PAGE_ITEMS = Object.freeze([pictures, fit, tables, fields, groups, states, repair, project, search, letter, guide, share, product, landing, quote, names, night].map((item, index) => Object.freeze({ ...item, language: "html", version: 1, number: index + 1 })));

