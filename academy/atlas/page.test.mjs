// ATLAS Module 1B: pictures, tables and forms, written in HTML and CSS.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import * as C from "./forms-curriculum.mjs";
import * as S from "./forms-storage.mjs";
import { PAGE_ITEMS, PAGE_SKILLS } from "./page-curriculum.mjs";
import { PAGE_PREVIEW_CSP, contrast, pagePreview, readPage, readThemes, solidColor } from "./page-engine.mjs";
import { SHOP_PICTURES } from "./page-pictures.mjs";
import { parseCss } from "./css.mjs";
import { PREVIEW_CSP } from "./render.mjs";

const item = (name) => PAGE_ITEMS.find((i) => i.id === `atlas.forms-page-${name}`);
const grade = (exercise, code) => C.gradeForms(exercise, 0, C.observeRules(exercise, code));
const failed = (g) => g.checks.filter((c) => !c.passed).map((c) => c.id);
const wrong = (exercise, code, check) => grade(exercise, code).results.find((r) => r.check === check).actual;

test("every exercise is well formed, and every skill can be proven", () => {
  const covered = new Set();
  for (const i of PAGE_ITEMS) {
    assert.deepEqual(Object.keys(i.skillChecks).sort(), [...i.skills].sort());
    for (const [skill, checks] of Object.entries(i.skillChecks)) {
      covered.add(skill);
      assert.ok(checks.length && checks.every((c) => i.checks[c]), `${i.id} ${skill}`);
    }
    assert.deepEqual(i.rules.map((r) => r.check), Object.keys(i.checks), i.id);
    assert.equal(i.hints.length, 3);
    for (const text of [i.starter, i.solution, i.example]) assert.ok(text.length < 6000);
    assert.equal(C.courseOf(i).module, "1B");
  }
  assert.deepEqual([...covered].sort(), Object.keys(PAGE_SKILLS).sort());
  assert.equal(new Set(C.FORMS_ALL_ITEMS.map((i) => i.id)).size, C.FORMS_ALL_ITEMS.length);
  assert.ok(C.FORMS_ALL_ITEMS.length <= S.FORMS_STORAGE_LIMITS.works, "every exercise can hold work at the same time");
});

test("each solution passes; each starter fails what it asks, and is clean code", () => {
  for (const i of PAGE_ITEMS) {
    const solved = grade(i, i.solution);
    assert.deepEqual(failed(solved), [], i.id);
    assert.ok(Object.values(solved.skills).every(Boolean));
    const kept = /repair|search|guide|share|data|landing|quote/.test(i.id) ? ["clean", "nothing-lost"] : i.themes ? ["clean", "readable", "day-kept"] : ["clean"];
    assert.deepEqual(failed(grade(i, i.starter)), Object.keys(i.checks).filter((c) => !kept.includes(c)), i.id);
    assert.notDeepEqual(failed(grade(i, "")), [], i.id);
  }
});

test("examples are correct pages, apart from their pictures", () => {
  for (const i of PAGE_ITEMS) {
    if (i.id.endsWith("repair")) continue;
    assert.deepEqual((i.themes ? readThemes : readPage)(i.example).problems.filter((p) => !p.startsWith("There is no picture called")), [], i.id);
  }
});

// [exercise, mistake, text of the solution, replacement, checks that must fail, words of the explanation]
const MUTANTS = [
  ["names", "a colour left in a rule", ".note { color: var(--quiet); }", ".note { color: #6a5d55; }", ["only-names"], "still has its own colour: #6a5d55"],
  ["names", "the red named as it is", "--brand: #1b6257", "--brand: #8a2f1d", ["one-green", "no-red"], "No name has the value #1b6257"],
  ["names", "the red that was almost the same", "a { color: var(--brand); }", "a { color: #8a2f1e; }", ["only-names", "one-green", "no-red"], "still has its own colour"],
  ["names", "a name with a colour in it", /--brand\b(?!-)/g, "--green", ["named"], "say what it is for"],
  ["names", "a name for nothing", "    --page: #faf6ee;", "    --page: #faf6ee;\n    --line: #dddddd;", ["named"], "no rule uses it"],
  ["names", "the green named twice", "--brand-strong: #124239", "--brand-strong: #1B6257", ["one-green"], "Keep one"],
  ["names", "a spelling mistake", "a { color: var(--brand); }", "a { color: var(--brnad); }", ["one-green", "clean"], "is #0000ee, and not the new green"],
  ["names", "one dash", "a { color: var(--brand); }", "a { color: var(-brand); }", ["one-green", "clean"], "not the new green"],
  ["names", "a pale quiet text", "--quiet: #6a5d55", "--quiet: #b5a79d", ["readable"], "the small note is #b5a79d"],
  ["night", "the night before the day", /(  :root \{[\s\S]*?\n  \}\n)(  @media[\s\S]*?\n  \}\n)/, "$2$1", ["night-block", "dark-page", "night-words"], "after the :root of the day"],
  ["night", "the heading forgotten", ".card h2 { color: var(--text); }", ".card h2 { color: #2b2320; }", ["night-words"], "the heading of the card is #2b2320"],
  ["night", "white words on a light button", "--on-brand: #10201d", "--on-brand: #ffffff", ["night-words"], "the button is #ffffff"],
  ["night", "the green of the day", "--brand: #7cc8b9", "--brand: #1b6257", ["night-words"], "the name of the shop"],
  ["night", "the day upside down", "--surface: #2a2421", "--surface: #000000", ["dark-page"], "a little lighter"],
  ["night", "the same dark everywhere", "--surface: #2a2421", "--surface: #1a1614", ["dark-page"], "nobody sees where it begins"],
  ["night", "a grey that shines", "--page: #1a1614", "--page: #777777", ["dark-page", "night-words"], "still lights the room"],
  ["night", "dark for everybody", "@media (prefers-color-scheme: dark)", "@media (prefers-color-scheme: light)", ["night-block", "dark-page", "night-words", "day-kept"], "every name has the same value"],
  ["night", "a rule copied in the night", "      --on-brand: #10201d;\n    }", "      --on-brand: #10201d;\n    }\n    .note { color: #c3b6ab; }", ["night-block"], "holds rules of the page too"],
  ["night", "one version only", "color-scheme: light dark", "color-scheme: dark", ["browser-told"], "one version only"],
  ["night", "the browser is not told", "    color-scheme: light dark;\n", "", ["browser-told"], "stays white"],
  ["pictures", "no alt on a product", ' alt="A green lamp on a wooden table"', "", ["words-useful"], "has no alt attribute"],
  ["pictures", "empty alt on a product", 'alt="A green lamp on a wooden table"', 'alt=""', ["words-useful"], "skip this picture"],
  ["pictures", "the name of the file", "A green lamp on a wooden table", "lamp.svg", ["words-useful"], "name of the file"],
  ["pictures", "picture of", "A green lamp on a wooden table", "Picture of a lamp on a table", ["words-useful"], "already says that it is an image"],
  ["pictures", "the title again", "A green lamp on a wooden table", "Pier lamp", ["words-useful"], "too short"],
  ["pictures", "the same words twice", "A pine shelf with three books and a plant", "A green lamp on a wooden table", ["words-useful"], "same alt"],
  ["pictures", "decoration without alt", '<img src="wave.svg" alt=""', '<img src="wave.svg"', ["decoration-silent"], "no alt attribute"],
  ["pictures", "decoration that speaks", '<img src="wave.svg" alt=""', '<img src="wave.svg" alt="A blue wave"', ["decoration-silent"], "for nothing"],
  ["pictures", "one height missing", ' width="1200" height="600"', ' width="1200"', ["place-kept"], "no height"],
  ["pictures", "width and height the wrong way round", 'width="1200" height="600"', 'width="600" height="1200"', ["place-kept"], "shape is not the same"],
  ["pictures", "px in the attribute", 'width="1200"', 'width="1200px"', ["place-kept", "clean"], "without px"],
  ["pictures", "a file that does not exist", "lamp.svg", "lamp.png", ["in-place", "words-useful", "place-kept", "clean"], "There is no picture called"],
  ["pictures", "two pictures exchanged", /lamp\.svg|shelf\.svg/g, (m) => (m === "lamp.svg" ? "shelf.svg" : "lamp.svg"), ["in-place"], "is not in the article"],
  ["fit", "a width for a big screen", "max-width: 100%", "max-width: 1200px", ["never-wider"], "wider than the page"],
  ["fit", "no height: auto", "img { max-width: 100%; height: auto; }", "img { max-width: 100%; }", ["keeps-shape", "same-frame"], "squashed"],
  ["fit", "a fixed height", "img { max-width: 100%; height: auto; }", "img { max-width: 100%; height: 300px; }", ["keeps-shape", "same-frame"], "squashed"],
  ["fit", "no object-fit", " object-fit: cover;", "", ["same-frame"], "object-fit"],
  ["fit", "contain leaves bands", "object-fit: cover", "object-fit: contain", ["same-frame"], "empty bands"],
  ["fit", "not a square", "1 / 1", "4 / 3", ["same-frame"], "A square is 1 / 1"],
  ["fit", "no caption", /\n    <figcaption>.*<\/figcaption>/, "", ["caption"], "no <figcaption>"],
  ["fit", "the caption repeats the alt", "Our workshop, by the old harbor", "A long bench with tools on the wall", ["caption"], "twice"],
  ["table", "a wrong price", "€15.00", "€16.00", ["values-right"], "It should say"],
  ["table", "two columns exchanged", '<th scope="col">Standard</th><th scope="col">Express</th>', '<th scope="col">Express</th><th scope="col">Standard</th>', ["values-right"], "first row"],
  ["table", "headings in td", '<th scope="col">Standard</th>', "<td>Standard</td>", ["headings-named"], "<th>"],
  ["table", "no scope", '<th scope="row">Norway</th>', "<th>Norway</th>", ["headings-named"], 'scope="row"'],
  ["table", "no caption", "      <caption>Price of delivery by country</caption>\n", "", ["table-title"], "no <caption>"],
  ["table", "numbers on the left", "  td { text-align: right; }\n", "", ["numbers-right"], "not on the right"],
  ["table", "overflow on the table", ".slide {", "table {", ["table-slides"], "where it does nothing"],
  ["table", "a title in a paragraph inside the table", "<caption>Price of delivery by country</caption>", "<p>Price of delivery by country</p>", ["table-title", "clean"], "cannot be directly inside <table>"],
  ["fields", "the label points elsewhere", 'for="email"', 'for="mail"', ["labels-linked"], "does not exist"],
  ["fields", "a placeholder as a label", '<label for="phone">Phone (optional)</label>', "", ["labels-linked", "required-right"], "no label"],
  ["fields", "email as text", ' type="email"', "", ["right-keyboard"], 'not "email"'],
  ["fields", "the postcode as a number", 'id="postcode"', 'id="postcode" type="number"', ["right-keyboard"], "start with 0"],
  ["fields", "no name", ' name="email"', "", ["filled-in"], "not sent"],
  ["fields", "autocomplete by hand", "postal-code", "postcode", ["filled-in"], "postal-code"],
  ["fields", "phone required", 'type="tel"', 'type="tel" required', ["required-right"], "it is optional"],
  ["fields", "nothing says optional", " (optional)", "", ["required-right"], "optional"],
  ["fields", "a button that does nothing", "<button>", '<button type="button">', ["can-send"], "does not send"],
  ["choices", "two names", 'name="delivery" value="pickup"', 'name="pickup" value="pickup"', ["one-choice"], "both can be chosen"],
  ["choices", "no value", ' value="pickup"', "", ["one-choice"], 'value="pickup"'],
  ["choices", "nothing chosen", " checked", "", ["one-choice"], "only one chosen"],
  ["choices", "no question", "      <legend>Delivery</legend>\n", "", ["group-named"], "<legend>"],
  ["choices", "France by accident", '      <option value="">Choose a country</option>\n', "", ["country-list"], "forget to choose"],
  ["choices", "the empty choice can be sent", '<select id="country" name="country" required>', '<select id="country" name="country">', ["country-list"], "not required"],
  ["choices", "help not connected", ' aria-describedby="note-help"', "", ["note-helped"], "Nothing connects"],
  ["choices", "no limit", ' maxlength="200"', "", ["note-helped"], "200 characters"],
  ["choices", "words without label", '<label for="home">At home</label>', "At home", ["labels-linked"], "does not name it"],
  ["states", "pale words", "#1b6257", "#8fc1b9", ["readable"], "contrast"],
  ["states", "pale under the mouse", "#124239", "#a9d3cc", ["readable"], "under the mouse"],
  ["states", "nothing under the mouse", "  button:hover { background: #124239; }\n", "", ["reacts-hover"], "looks the same"],
  ["states", "outline removed", "outline: 3px solid #b45309; outline-offset: 2px;", "outline: none;", ["focus-seen"], "removed"],
  ["states", "outline too thin", "3px solid", "1px solid", ["focus-seen"], "thinner"],
  ["states", "outline too pale", "3px solid #b45309", "3px solid #eeeeee", ["focus-seen"], "colour of the page"],
  ["states", "disabled before hover", /(  button:hover .*\n)(  button:disabled .*\n)/, "$2$1", ["sold-out-clear"], "order of :hover and :disabled"],
  ["states", "sold out like the others", /  button:disabled .*\n/, "", ["sold-out-clear"], "exactly like"],
  ["states", "small buttons", "min-height: 44px; ", "", ["big-enough"], "44px"],
  ["repair", "a new page loses the price", "€38, made", "Made", ["nothing-lost"], "€38"],
  ["repair", "the outline only on the button", ":focus-visible {", "button:focus-visible {", ["keyboard-seen"], "#email"],
  ["letter-repair", "no name", ' name="email"', "", ["address-sent"], "without the address"],
  ["letter-repair", "a button that sends nothing", "<button>", '<button type="button">', ["address-sent"], "does not send"],
  ["letter-repair", "a field for any words", 'type="email"', 'type="text"', ["right-keyboard"], "without @"],
  ["letter-repair", "only a placeholder", '<label for="email">Your email</label>\n    <input id="email"', '<input id="email" placeholder="Your email"', ["field-named"], "disappears at the first letter"],
  ["letter-repair", "a label for nobody", 'for="email"', 'for="mail"', ["field-named"], "points to #mail"],
  ["letter-repair", "still pale", "#5b6770", "#8a949c", ["words-read"], "contrast"],
  ["letter-repair", "a fixed height", "height: auto;", "height: 300px;", ["shape-kept"], "squashed"],
  ["letter-repair", "dashes in the list", "<li>new lamps", "<li>- new lamps", ["list-heard"], "draws its own dots"],
  ["letter-repair", "a line outside the list", "    <li>small prices for our readers</li>\n  </ul>", "  </ul>\n  <p>small prices for our readers</p>", ["list-heard"], "is not in an <li>"],
  ["letter-repair", "the small words are gone", '    <p class="small">One letter a month. You can stop at any time.</p>\n', "", ["nothing-lost"], "no longer in the page"],
  ["share", "name instead of property", '<meta property="og:title"', '<meta name="og:title"', ["card-title"], "property="],
  ["share", "two titles", '  <meta property="og:url"', '  <meta property="og:title" content="Open day">\n  <meta property="og:url"', ["card-title"], "Keep one"],
  ["share", "a title too long", "Come and see how a lamp is made: open day, 13 June", "Come and see how a lamp is made in our workshop: open day on Saturday 13 June", ["card-title"], "cut it"],
  ["share", "a sentence without a fact", / content="Our workshop.*?"/, ' content="Our workshop opens its doors to everyone who loves lamps and wood."', ["card-text"], "gives no fact"],
  ["share", "a relative picture", "https://harbor-and-pine.example/share/open-day.jpg", "/share/open-day.jpg", ["card-picture"], "whole address"],
  ["share", "http", "https://harbor-and-pine.example/share", "http://harbor-and-pine.example/share", ["card-picture"], "http://"],
  ["share", "an svg", "share/open-day.jpg", "workshop.svg", ["card-picture"], "do not show .svg"],
  ["share", "no words for the picture", / *<meta property="og:image:alt".*\n/, "", ["card-picture"], "do not see the picture"],
  ["share", "the campaign in the address", 'example/open-day"', 'example/open-day?utm_source=group"', ["card-address"], "address alone"],
  ["share", "another date", "Saturday 13 June, from 10 am to 4 pm. The visit", "Saturday 20 June, from 10 am to 4 pm. The visit", ["card-true"], "20"],
  ["share", "the best workshop", "Our workshop opens", "The best workshop opens", ["card-true"], "can prove"],
  ["share", "the page changes", "at 8 Harbor Street", "in the harbor", ["nothing-lost"], "8 Harbor Street"],
  ["share", "the search title changes", "<title>Open day at the workshop, 13 June |", "<title>Come and see |", ["nothing-lost"], "search result"],
  ["data", "a comma lost", '"name": "Pier lamp",', '"name": "Pier lamp"', ["data-read", "price-true", "stock-true", "picture-found", "nothing-invented"], "missing at the end of line 4"],
  ["data", "single quotes", '"name": "Pier lamp"', "'name': 'Pier lamp'", ["data-read", "price-true", "stock-true", "picture-found", "nothing-invented"], "single quotes"],
  ["data", "curly quotes", '"name": "Pier lamp"', "“name”: “Pier lamp”", ["data-read", "price-true", "stock-true", "picture-found", "nothing-invented"], "curly"],
  ["data", "one comma too many", 'schema.org/InStock"', 'schema.org/InStock",', ["data-read"], "just before }"],
  ["data", "an ordinary script", ' type="application/ld+json"', "", ["data-read", "price-true", "stock-true", "picture-found", "nothing-invented", "clean"], "There is no"],
  ["data", "the old price", "24.00", "32.00", ["price-true"], "the page says €24"],
  ["data", "a French comma", "24.00", "24,00", ["price-true"], "a point"],
  ["data", "the sign", '"EUR"', '"€"', ["price-true"], "EUR"],
  ["data", "small letters", "InStock", "instock", ["stock-true"], "two capitals"],
  ["data", "a false picture", "share/pier-lamp.jpg", "share/lamp.jpg", ["picture-found"], "no picture at"],
  ["data", "one kind review", '"offers": {', '"review": { "@type": "Review", "reviewBody": "Great" },\n    "offers": {', ["nothing-invented"], "contain a review"],
  ["data", "another product", '"name": "Pier lamp"', '"name": "Blue bowl"', ["data-read"], "Blue bowl"],
  ["data", "the page follows the data", "<strong>€24</strong>", "<strong>€32</strong>", ["nothing-lost"], "€24"],
  ["guide", "the title of the shelves stays", "How to oil a wooden table, step by step |", "Pine wall shelves, 60 and 100 cm |", ["title-says", "promise-kept"], "how to oil a wooden table"],
  ["guide", "oil again and again", "How to oil a wooden table, step by step", "Oil table, table oil, wood oil", ["title-says"], "looks like spam"],
  ["guide", "the shop first", "How to oil a wooden table, step by step | Harbor &amp; Pine", "Harbor &amp; Pine | How to oil a wooden table", ["title-says"], "Start with what the guide teaches"],
  ["guide", "ten minutes stay", "the 12 hours to wait", "10 minutes of work", ["promise-kept"], "The result says 10"],
  ["guide", "a description without a fact", / content="Oil.*?"/, ' content="Oil a wooden table yourself with our friendly guide, written for people who love old wood."', ["description-helps"], "how much to buy"],
  ["guide", "a part in bold", '<h2 id="steps">Step by step</h2>', '<p id="steps"><strong>Step by step</strong></p>', ["outline"], "is not a heading"],
  ["guide", "the shop is a subject too", "    <h1>How", "    <h1>Harbor &amp; Pine</h1>\n    <h1>How", ["outline"], "2 <h1>"],
  ["guide", "go here", "the steps to oil the table", "here", ["links-speak"], "does not say where it goes"],
  ["guide", "the danger is lost", / *<p>Then dry the cloth.*\n/, "", ["nothing-lost"], "danger"],
  ["search", "the shop first", "Pine wall shelves, 60 and 100 cm | Harbor &amp; Pine", "Harbor &amp; Pine | Pine wall shelves", ["title-says"], "the end is cut first"],
  ["search", "no shop", " | Harbor &amp; Pine", "", ["title-says"], "does not name the shop"],
  ["search", "only the name", "Pine wall shelves, 60 and 100 cm | Harbor &amp; Pine", "Shelves | Harbor &amp; Pine", ["title-says"], "does not see these words"],
  ["search", "a long title", "60 and 100 cm |", "60 and 100 cm wide, delivered everywhere in Europe |", ["title-says"], "characters"],
  ["search", "the word again and again", "Pine wall shelves, 60 and 100 cm", "Pine shelf, pine shelves, wall shelf", ["title-says"], "looks like spam"],
  ["search", "two titles", "<title>", "<title>Pine shelves</title>\n  <title>", ["title-says"], "2 <title>"],
  ["search", "no description", /  <meta name="description".*\n/, "", ["description-helps", "promise-kept"], "There is no <meta"],
  ["search", "a short description", / content="Solid.*?"/, ' content="Pine wall shelves from €35."', ["description-helps"], "room for about 160"],
  ["search", "a long description", "Delivered in three days in France.", "Delivered in three days in France, and in five days in the rest of Europe, free from €50 of products.", ["description-helps"], "the end is cut"],
  ["search", "words without a fact", / content="Solid.*?"/, ' content="Wall shelves in solid pine, made with care by people who love wood and old harbors."', ["description-helps"], "gives no fact"],
  ["search", "another price", 'from €35. Two', 'from €29. Two', ["promise-kept"], "never gives this figure"],
  ["search", "the best", "Solid pine wall shelves", "The best pine wall shelves", ["promise-kept"], "can prove"],
  ["search", "Welcome stays", "<h1>Pine wall shelves</h1>", "<h1>Welcome to Harbor &amp; Pine shelves</h1>", ["outline"], "does not read the subject"],
  ["search", "two h1", '<h2>Which size?</h2>', '<h1>Which size?</h1>', ["outline"], "2 <h1>"],
  ["search", "a level is skipped", '<h2 id="delivery">Delivery</h2>', '<h3 id="delivery">Delivery</h3>', ["outline"], "use <h2>"],
  ["search", "a heading in bold", "<h2>Which size?</h2>", "<p><strong>Which size?</strong></p>", ["outline"], "is not a heading"],
  ["search", "click here", "how to hang a shelf", "Click here", ["links-speak"], "does not say where it goes"],
  ["search", "read more", "delivery times and prices", "Read more…", ["links-speak"], "put the subject in the link"],
  ["search", "a link removed", '<a href="#delivery">delivery times and prices</a>', "see below", ["links-speak"], "No link goes to #delivery"],
  ["search", "a price lost", "100 cm wide: €52. ", "", ["promise-kept", "nothing-lost"], "is not in the page"],
  ["quote", "a vague heading", "Lamps for your office: your quote in one working day", "Light for modern spaces: your quote in one working day", ["promise-first"], "lamps for an office"],
  ["quote", "nobody says when", " in one working day", " quickly", ["promise-first"], "when the quote arrives"],
  ["quote", "no quote in the first lines", ": your quote in one working day</h1>", " in one working day</h1>", ["promise-first"], "promised a quote"],
  ["quote", "the price is lost", / *<p>From 10 lamps.*\n/, "", ["offer-clear"], "no price"],
  ["quote", "from how many?", "From 10 lamps, the", "The", ["offer-clear"], "From how many"],
  ["quote", "the proof is lost", / *<p>In 2025.*\n/, "", ["proof-real"], "nothing proves"],
  ["quote", "a boast stays", "In 2025, we", "Trusted by hundreds of companies. In 2025, we", ["proof-real"], "Everybody can write that"],
  ["quote", "the best lamps", "In 2025, we", "The best lamps! In 2025, we", ["proof-real"], "Everybody can write that"],
  ["quote", "the newsletter stays", "    <h2>Good", '    <form action="/letter" method="post"><label for="n">News</label><input id="n" name="n" type="email"></form>\n    <h2>Good', ["one-way"], "2 forms"],
  ["quote", "a small menu", "  <main>", '  <nav><a href="#email">Quote</a></nav>\n  <main>', ["one-way"], "menu"],
  ["quote", "the phone too", "      <button>", '      <label for="phone">Phone</label>\n      <input id="phone" name="phone" type="tel">\n      <button>', ["asks-little"], "“Phone”"],
  ["quote", "any text for the number", 'type="number" min="10" ', "", ["asks-little"], "a few"],
  ["quote", "from one lamp", ' min="10"', "", ["asks-little"], "starts at 10"],
  ["quote", "the project is required", 'rows="3"', 'rows="3" required', ["asks-little"], "#message is required"],
  ["quote", "the number can stay empty", 'min="10" required', 'min="10"', ["asks-little"], "#lamps is not required"],
  ["quote", "a label left alone", "      <button>", '      <label for="job">Job</label>\n      <button>', ["asks-little"], "has lost its field"],
  ["quote", "Submit", "Get my quote", "Submit", ["button-speaks"], "after the click"],
  ["quote", "no guarantee", "Each lamp is guaranteed for five years.", "Thank you.", ["nothing-lost"], "guaranteed"],
  ["landing", "Welcome stays", "Pier lamp: 15% off until 30 June</h1>", "Welcome!</h1>\n    <p>Pier lamp: 15% off until 30 June</p>", ["promise-first"], "The advert spoke of the Pier lamp"],
  ["landing", "the date is lost", " until 30 June", "", ["promise-first"], "until 30 June"],
  ["landing", "the discount far away", "Pier lamp: 15% off until 30 June</h1>", "Pier lamp</h1>\n    <p>Green.</p>\n    <p>Small.</p>\n    <p>15% off until 30 June.</p>", ["promise-first"], "15% off"],
  ["landing", "only the new price", " instead of €24", "", ["price-clear"], "nobody sees what they win"],
  ["landing", "the old price alone", "<strong>€20.40</strong> instead of €24", "€24", ["price-clear"], "€20.40"],
  ["landing", "the delivery under the form", " Delivered in three days in France.</p>", "</p>", ["doubts-answered"], "three days"],
  ["landing", "the return is lost", / *<p>Not the right one.*\n/, "", ["doubts-answered"], "sent back"],
  ["landing", "a small menu", "  <main>", '  <nav><a href="#conditions">Conditions</a></nav>\n  <main>', ["one-way"], "menu"],
  ["landing", "links without a menu", "<h2>Good to know</h2>", '<h2>Good to know</h2>\n    <p><a href="#shelves">See our shelves</a></p>', ["one-way"], "2 links"],
  ["landing", "the phone too", "      <button>", '      <label for="phone">Phone</label>\n      <input id="phone" name="phone" type="tel">\n      <button>', ["asks-little"], "“Phone”"],
  ["landing", "a label left alone", "      <button>", '      <label for="phone">Phone</label>\n      <button>', ["asks-little"], "has lost its field"],
  ["landing", "no label", '      <label for="email">Your email</label>\n', "", ["asks-little"], "no label"],
  ["landing", "Submit", "Keep a lamp for me at €20.40", "Submit", ["button-speaks"], "What happens after the click"],
  ["landing", "Send the form", "Keep a lamp for me at €20.40", "Send the form", ["button-speaks"], "What happens after the click"],
  ["landing", "a second button", "    </form>", "    </form>\n    <button type=\"button\">Ask a question</button>", ["button-speaks"], "2 buttons"],
  ["landing", "almost gone", "€24. Delivered", "€24. Almost sold out! Delivered", ["only-true"], "140 lamps"],
  ["landing", "false hurry", "€24. Delivered", "€24. Last lamps! Delivered", ["only-true"], "140 lamps"],
  ["landing", "the best lamp", "Not the right one?", "The best lamp of the year!", ["only-true"], "“best”"],
  ["landing", "no picture", / *<img .*\n/, "", ["nothing-lost"], "lamp.svg"],
  ["landing", "nobody says when to pay", ", and you pay when the lamp leaves the workshop", "", ["nothing-lost"], "when people pay"],
  ["product", "one column everywhere", "    #product { grid-template-columns: 1fr 1fr; }\n", "", ["two-layouts"], "has 1 column"],
  ["product", "two columns on a phone", "#product { display: grid; gap: 24px; }", "#product { display: grid; gap: 24px; grid-template-columns: 1fr 1fr; }", ["two-layouts"], "On a phone"],
  ["product", "the table outside #sizes", '<div id="sizes">', '<div id="other">', ["sizes-right"], "#sizes"],
];
test("plausible mistakes fail the check that targets them, with a useful sentence", () => {
  for (const [name, label, from, to, checks, words] of MUTANTS) {
    const exercise = item(name), code = exercise.solution.replace(from, to);
    assert.notEqual(code, exercise.solution, `${name}: ${label} no longer matches the solution`);
    assert.deepEqual(failed(grade(exercise, code)), Object.keys(exercise.checks).filter((c) => checks.includes(c)), `${name}: ${label}`);
    assert.ok(checks.some((c) => wrong(exercise, code, c).includes(words)), `${name}: ${label}: ${checks.map((c) => wrong(exercise, code, c))}`);
  }
});

// Other right ways, in the words people bring from elsewhere.
const change = (name, ...pairs) => pairs.reduce((code, [from, to]) => { const next = code.replace(from, to); assert.notEqual(next, code, `${name}: ${from}`); return next; }, item(name).solution);
const OTHERS = [
  ["pictures", change("pictures", [/<img src="lamp.svg" alt="(.*?)" width="600" height="450">/, '<figure><img height="450" width="600" alt="$1" src="lamp.svg" loading="lazy" /><figcaption>€24</figcaption></figure>'])],
  ["pictures", `<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Harbor &amp; Pine</title></head>\n<body>\n${item("pictures").solution}</body>\n</html>`],
  ["pictures", change("pictures", [/width="600" height="450"/g, 'width="300" height="225"'])],
  ["fit", change("fit", ["img { max-width: 100%; height: auto; }", "main img { width: 100%; height: auto; }"], [".thumb { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; }", ".row > .thumb { aspect-ratio: 1; object-fit: cover; }"])],
  ["fit", change("fit", [".thumb { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; }", ".thumb { width: 90px; height: 90px; object-fit: cover; }"])],
  ["table", change("table", ["td { text-align: right; }", "tbody td:last-child, tbody td { text-align: end; }"], [/<\/?t(head|body)>\n/g, ""], ["overflow-x: auto", "overflow: auto"])],
  ["table", change("table", ["td { text-align: right; }", "table { text-align: right; }"])],
  ["fields", change("fields", ['<label for="name">Name</label>\n    <input id="name" name="name" autocomplete="name" required>', '<label>Name <input id="name" name="name" type="text" autocomplete="name" required=""></label>'], ["<button>", '<button type="submit">'])],
  ["choices", change("choices", ["<option>France</option>", '<option value="FR">France</option>'], ['<input type="radio" id="home" name="delivery" value="home" checked> <label for="home">At home</label>', '<label><input type="radio" name="delivery" value="home" checked> At home</label>'])],
  ["states", change("states", ["button { min-height", "#add, #sold { min-height"], ["button:hover {", "#add:hover {"], ["#1b6257", "teal"], ["#124239", "rgb(0, 60, 60)"], ["button:disabled {", "#sold:disabled {"], ["button:focus-visible, a:focus-visible", ":focus"])],
  ["states", change("states", ["button:hover", "button:hover, button:focus"], ["2px; }", "2px; background: #ffffff; color: #000000; }"])],
  ["repair", change("repair", ["  :focus-visible { outline: 3px solid #b45309; }\n", "  :focus-visible { outline: 3px solid #b45309; }\n  form input:focus, form button:focus { outline: 2px dashed navy; }\n"])],
  ["letter-repair", change("letter-repair", ['<label for="email">Your email</label>\n    <input id="email" name="email"', '<label>Your email <input id="email" name="address" placeholder="ada@example.com"'], ["autocomplete=\"email\" required>", "autocomplete=\"email\" required></label>"], ["#5b6770", "#555555"], ["width: 100%; height: auto;", "max-width: 100%; height: auto;"], ["<ul>", "<ol>"], ["</ul>", "</ol>"])],
  ["search", change("search", ["Two screws are enough to hang them.", "One person can hang them."])],
  ["share", change("share", ["Come and see how a lamp is made: open day, 13 June", "Open Saturday at Harbor &amp; Pine: visit the workshop"], [/ content="Our workshop.*?"/, ' content="Free visit of 45 minutes, between 10:00 and 4 pm, at 8 Harbor Street."'], ['example/open-day"', 'example/open-day/"'])],
  ["data", change("data", ['"24.00"', "24"], ["https://schema.org/InStock", "http://schema.org/InStock"], [/"image": (".*?")/, '"image": [$1]'])],
  ["data", change("data", [/  \{\n    "@context": "https:\/\/schema.org",\n    "@type": "Product"/, '  {\n    "@context": "https://schema.org",\n    "brand": { "@type": "Brand", "name": "Harbor & Pine" },\n    "@type": ["Product"]'])],
  ["guide", change("guide", ["One bottle of 100 ml is enough.", "Then 2 times a year."])],
  ["guide", change("guide", ["How to oil a wooden table, step by step |", "Oiling a table at home: the guide –"], [/ content="Oil.*?"/, ' content="Your table is dry and grey? Oil it every six months. You need one bottle at €9, a cloth, and a night to let it dry."'], ["<h1>How to oil a wooden table</h1>", "<h1>Oiling your wooden table</h1>"], ["when to oil it again", "how to keep it beautiful"])],
  ["search", change("search", ["Pine wall shelves, 60 and 100 cm | Harbor &amp; Pine", "Wall Shelves in Solid Pine – Harbor and Pine"], [/ content="Solid.*?"/, ' content="Wall shelves in solid pine wood: 60 cm (€35) or 100 cm (€52). Free delivery from €50, 3 days in France."'], ["<h1>Pine wall shelves</h1>", "<h1>Wall shelves in solid pine</h1>"])],
  ["search", change("search", [/<!doctype html>\n<html lang="en">\n<head>\n/, '<html lang="en">'], ["</head>\n<body>\n", ""], ["</body>\n", ""], ["  <main>", "<main>"])],
  ["search", change("search", [/<title>(.*)<\/title>\n(.*)\n/, "$2\n<title>$1</title>\n"], ["See <a", "<strong>New?</strong> <a"], ["how to hang a shelf", "Learn more about hanging a shelf"])],
  ["quote", change("quote", ["Lamps for your office: your quote in one working day</h1>", "Office lamps, from ten pieces</h1>\n    <h2>You receive a quote within 1 working day</h2>"], ["From 10 lamps, the Pier lamp costs <strong>€21</strong> instead of €24, without VAT.", "€21 each."], ["In 2025, we made the lamps of 38 offices. The library", "The library"], ["Get my quote", "Send me a price"], [/ *<label for="message">.*\n.*\n/, ""])],
  ["landing", change("landing", ["Pier lamp: 15% off until 30 June</h1>", "Your Pier lamp</h1>\n    <h2>Until June 30: 15 % off</h2>"], ["<strong>€20.40</strong> instead of €24. Delivered in three days in France.", "€24, now €20.40, at your door in 3 days."], ["30 days to send it back", "thirty days to change your mind"], ["Keep a lamp for me at €20.40", "Get my lamp"])],
  ["landing", change("landing", [/: <a href="#conditions">.*?<\/a>/, ""], ['<label for="email">Your email</label>\n      <input id="email" name="email" type="email" autocomplete="email" required>', '<label>Email <input id="email" name="mail" type="email" required></label>'])],
  ["product", change("product", ["#product { display: grid; gap: 24px; }", "#product { display: flex; flex-direction: column; gap: 24px; }"], ["#product { grid-template-columns: 1fr 1fr; }", "#product { flex-direction: row; }"])],
];
test("other right ways pass", () => {
  for (const [name, code] of OTHERS) assert.deepEqual(grade(item(name), code).results.filter((r) => !r.passed).map((r) => [r.check, r.actual]), [], name + "\n" + code.slice(0, 300));
});

test("a tag that is not closed is named with its line", () => {
  const first = (code) => readPage(code).problems[0] ?? "";
  assert.match(first("<main>\n  <p>One\n</main>"), /<p> on line 2 is not closed\. Write <\/p> before <\/main>/);
  assert.match(first("<style>\n  p { color: red; }\n</style>\n<main>\n  <p>One</p>"), /<main> on line 4 is never closed/);
  assert.match(first("<p>One</p></div>"), /<\/div> on line 1 closes nothing/);
  assert.match(first('<img src="lamp.svg" alt="A lamp>\n<p>Two</p>'), /does not end|quote is probably missing/);
  assert.match(first('<img src="lamp.svg" alt="x"></img>'), /no closing tag/);
  assert.match(first("<style>p { color: red; }\n<p>One</p>"), /Write <\/style>/);
  assert.match(first("<p>One<ul><li>Two</li></ul></p>"), /<ul> cannot be inside <p>/);
  assert.match(first("<table><td>1</td></table>"), /<td> must be directly inside <tr>/);
  assert.match(first("<select>France</select>"), /directly inside <select>/);
  assert.match(first('<p id="a">1</p><p id="a">2</p>'), /Two elements have id="a"/);
  assert.match(first("<style>p { colour: red; }</style><p>One</p>"), /CSS: "colour" was ignored/);
  assert.match(first('<p style="color:red">One</p>'), /write a rule in the <style> block/);
  for (const good of ["<p>1 &lt; 2 & 3</p>", "<p title='it is \"fine\"'>One</p>", "<br><hr/>", "", "just words", "<!-- <p> --><p>One</p>", "<ul>\n<li>One</li>\n</ul>"]) assert.equal(first(good), "", good);
});

test("nothing a learner writes reaches the preview as code, an address or a file", () => {
  const attacks = [
    "<script>alert(1)</script>", '<img src="x" onerror="alert(1)">', '<img src="https://example.com/a.png" alt="a b c">', '<img src="data:image/svg+xml,<svg onload=alert(1)>" alt="">', '<img src="//example.com/a" srcset="https://example.com/b 2x">',
    '<a href="javascript:alert(1)">x</a>', '<a href="https://example.com">x</a>', '<form action="https://example.com" method="post"><button formaction="https://example.com">x</button></form>', '<input type="image" src="https://example.com/x">', '<input type="file">',
    '<iframe src="https://example.com"></iframe>', '<object data="https://example.com"></object>', '<svg><use href="https://example.com#a"/></svg>', '<link rel="stylesheet" href="https://example.com/a.css">', '<meta http-equiv="refresh" content="0;url=https://example.com">', '<base href="https://example.com/">',
    "<style>@import url(https://example.com/a.css); p { background: url(https://example.com/a.png); }</style>", '<style>p[title="</style><script>alert(1)</script>"] { color: red; }</style>', "<style>p { color: red; } </style ><script>alert(1)</script>", '<style>input[value="a"] { background-image: url(https://example.com/a) }</style>',
    '<video src="https://example.com/a.mp4" poster="https://example.com/a"></video>', '<p style="background:url(https://example.com)">x</p>', '<div id="x" onclick=alert(1)>x</div>', '"><script>alert(1)</script>', '<p title="&quot;><script>alert(1)</script>">x</p>', "<title></title><script>alert(1)</script>", "<textarea></textarea><script>alert(1)</script>",
    '<script type="application/ld+json">{"@type":"Product","offers":{"price":"<img src=x onerror=alert(1)>","availability":"</script><script>alert(1)</script>"}}</script>', '<script type="application/ld+json" src="https://example.com/a.js">{}</script>', "<sty<script type='application/ld+json'></script>le>p{}</style><script>alert(1)</script>",
    '<meta property="og:image" content="https://example.com/a.png"><meta property="og:title" content="<script>alert(1)</script>"><meta property="og:url" content="javascript:alert(1)">',
    "<td background=https://example.com/a>x</td>", "<html onload=alert(1)><body onload=alert(1) background=https://example.com>x</body></html>", "<template><script>alert(1)</script></template>", "<math><mtext><script>alert(1)</script></mtext></math>",
  ];
  for (const attack of attacks) {
    const html = pagePreview(attack, { address: "shop › lamps", share: { picture: "none", shows: "lamp.svg" }, offer: true }), own = html.slice(html.indexOf("<title>Your page</title>"));
    assert.doesNotMatch(own, /<script|<iframe|<svg|<link|<base|<object|<video|<meta/i, attack);
    assert.doesNotMatch(own, /\son[a-z]+=|https?:|javascript:|url\(|@import|srcset|formaction|action=/i, attack);
    for (const [, uri] of own.matchAll(/ src="([^"]*)"/g)) assert.ok(Object.values(SHOP_PICTURES).some((p) => p.uri === uri), attack);
    assert.equal(html.match(/<\/style>/g).length, 1, attack);
  }
  const shown = pagePreview('<img src="lamp.svg" alt="A &quot;good&quot; lamp"><a href="#one">1</a>');
  assert.match(shown, /src="data:image\/svg\+xml,%3Csvg/);
  assert.match(shown, /alt="A &quot;good&quot; lamp"/);
  assert.match(shown, /href="about:srcdoc#one"/);
});

test("the older preview and the older CSS subset have not moved", () => {
  assert.equal(PAGE_PREVIEW_CSP, PREVIEW_CSP.replace("img-src 'none'", "img-src data:"));
  const css = parseCss("a:focus-visible { outline: 2px solid red; } img { object-fit: cover; } p { background: red; }");
  assert.deepEqual(css.rules, []);
  assert.equal(css.errors.length, 4 - 1);
});

test("the pictures are plain drawings", () => {
  for (const [name, p] of Object.entries(SHOP_PICTURES)) {
    // Without this, a wrong height leaves empty bands, and the lessons say “squashed”.
    assert.match(decodeURIComponent(p.uri), /preserveAspectRatio="none"/, name);
    const svg = decodeURIComponent(p.uri.slice("data:image/svg+xml,".length));
    assert.match(svg, new RegExp(`^<svg xmlns="http://www.w3.org/2000/svg" width="${p.width}" height="${p.height}"`), name);
    assert.doesNotMatch(svg.replace("http://www.w3.org/2000/svg", ""), /script|href|http|foreignObject|\son|style|url/i, name);
  }
});

test("a rule for body gives its colours to the page, and not to the fields", () => {
  const states = item("states"), add = (code, css) => code.replace("</style>", `  ${css}\n</style>`);
  // The blue link becomes hard to read on a dark page.
  const dark = add(states.solution, "body { background: #111111; color: #ffffff; }");
  assert.match(wrong(states, dark, failed(grade(states, dark))[0]), /#0b5cad on #111111/);
  // An outline is seen against the page.
  assert.ok(failed(grade(states, add(states.solution, "body { background: #1a1a1a; } a { color: #ffffff; } a:hover { color: #dddddd; }\n  button:focus-visible, a:focus-visible { outline: 3px solid #111111; }"))).length);
  assert.deepEqual(failed(grade(states, add(states.solution, "body { background: #1a1a1a; } a { color: #ffffff; } a:hover { color: #dddddd; }\n  button:focus-visible, a:focus-visible { outline: 3px solid #ffd27a; }"))), []);
  const page = readPage("<style>body { color: teal; } h2 { color: inherit; } .own { color: inherit; }</style><title>Shop</title><h2>One</h2><input><input class=\"own\">");
  const [plain, own] = page.all("input");
  assert.deepEqual(page.problems, []);
  assert.deepEqual([page.inherited(page.all("h2")[0], "color"), page.inherited(plain, "color"), page.inherited(own, "color")], ["teal", "#000000", "teal"]);
  assert.equal(page.parent(page.all("h2")[0]), null);
});

test("every change that can be seen under the mouse counts", () => {
  const states = item("states"), hover = (css) => states.solution.replace("button:hover { background: #124239; }", `button:hover { ${css} }`).replace("cursor: not-allowed; }", "cursor: not-allowed; font-weight: normal; border: 0; }");
  assert.deepEqual(failed(grade(states, hover("font-weight: bold;"))), []);
  assert.ok(failed(grade(states, hover("cursor: pointer;"))).length);
});

test("contrast is the WCAG formula", () => {
  assert.equal(contrast(solidColor("#fff"), solidColor("black")), 21);
  assert.ok(Math.abs(contrast(solidColor("#767676"), solidColor("white")) - 4.54) < 0.01);
  assert.deepEqual(solidColor("rgb(0, 128, 128)"), [0, 128, 128]);
  assert.deepEqual(solidColor("hsl(180, 100%, 25%)").map(Math.round), [0, 128, 128]);
  assert.equal(solidColor("rgba(0,0,0,0.5)"), null);
});

test("an attempt stores what was wrong, and its verdict is always computed again", () => {
  const data = S.createFormsData(), i = item("pictures");
  const save = (code, minute) => S.saveFormsAttempt(data, { activityId: i.id, code, seed: 5, observations: C.observeRules(i, code), at: new Date(Date.UTC(2026, 11, 25, 9, minute)).toISOString() });
  save(i.starter, 0);
  save(i.solution, 1);
  assert.ok(S.validateFormsData(JSON.parse(JSON.stringify(data))));
  const evidence = S.formsEvidence(data, C.PAGE_COURSE);
  assert.deepEqual(evidence.verdicts.map((v) => v.outcome), ["not-yet", "independent"]);
  assert.equal(evidence.skills["web.page-pictures.apply"].status, "independent");
  // Facts for another number of rules, or of another shape, prove nothing.
  for (const observations of [data.attempts[1].observations.slice(1), data.attempts[1].observations.map(() => ({ steps: [[null, true]] })), data.attempts[1].observations.map(() => ({ steps: [[null, null]] }))])
    assert.equal(S.formsVerdict(data, { ...data.attempts[1], observations }).passed, false);
});

test("strange code never throws, and is read quickly", () => {
  const long = "<div>".repeat(2000) + "<style>" + "a ".repeat(3000);
  const odd = ["<", "<<<", "</", "<style", "<style>", "</style>", "<a b='", "\u0000", "<img src=lamp.svg alt=>", "&#0;", "<p>" + "x".repeat(11000), long.slice(0, 12000), "<style>" + "p:nth-child(".repeat(900) + "</style>", '<style>[a="' + "b ".repeat(5000) + '"] { color: red; }</style>', "<table>".repeat(1500), '="'.repeat(6000), "<a " + "x=\"' ".repeat(2000)];
  const start = performance.now();
  for (const code of odd) for (const i of PAGE_ITEMS) { grade(i, code); pagePreview(code); }
  assert.ok(performance.now() - start < 8000, String(performance.now() - start));
});

// Frozen once published: any difference needs a new version, not a new value here.
const FINGERPRINTS = {
  "atlas.forms-page-choices@1": "b7f735c65e2d10b9f7cfa26d55db6f2b",
  "atlas.forms-page-data@1": "69c93cf5e83848ae124079dcfc32de09",
  "atlas.forms-page-fields@1": "f6d80a6aeecf6ee4b46fe774a204a31b",
  "atlas.forms-page-fit@1": "3796fcf1abe3559f23efc6281033c081",
  "atlas.forms-page-guide@1": "3b07d62ffb66514f0c98ebdde51f9977",
  "atlas.forms-page-landing@1": "7e57b839ed22d679dc00879ac568e0d6",
  "atlas.forms-page-letter-repair@1": "ba8f42a4735f452cf720afa1bba36bb1",
  "atlas.forms-page-names@1": "f17ff7714ad36af40dedc7a2a44b553f",
  "atlas.forms-page-night@1": "e6cf93ef77762960c7bb879e0ce58d1e",
  "atlas.forms-page-pictures@1": "4a1fce074c09cb0d3b81ae6519d8165f",
  "atlas.forms-page-product@1": "9171bb4917f8f52fdd363a7a038968c9",
  "atlas.forms-page-quote@1": "abc8e1b3249eabcc1e238f9e287d27c6",
  "atlas.forms-page-repair@1": "1f09ec7f5cb9565c3a96c5648612fea7",
  "atlas.forms-page-search@1": "7194dc426e0750dafbd246dc4fcb71d5",
  "atlas.forms-page-share@1": "0145db6daa7c7e98ae15fd7a027a9e73",
  "atlas.forms-page-states@1": "304834fb7810d48fb1d81e339af4509f",
  "atlas.forms-page-table@1": "e50dff7945439c3ea8765327907be988",
};
test("published exercises are frozen: v1 fingerprints", () => {
  const facts = (i) => { const { solution, solutionNote, hints, concept, example, rules, ...frozen } = i; return { ...frozen, plan: C.buildFormsPlan(i, 0) }; };
  assert.deepEqual(Object.fromEntries(PAGE_ITEMS.map((i) => [`${i.id}@${i.version}`, createHash("sha256").update(JSON.stringify(facts(i))).digest("hex").slice(0, 32)])), FINGERPRINTS);
});

test("a shared link and a product: what the imitation shows", () => {
  const card = (code) => pagePreview(code, { share: item("share").share }).split("<body>")[1].split("<main>")[0];
  assert.match(card(item("share").starter), /No picture[\s\S]*harbor-and-pine\.example[\s\S]*<strong>Harbor &amp; Pine<\/strong>[\s\S]*14 June/);
  const good = card(item("share").solution);
  assert.ok(good.includes(SHOP_PICTURES["workshop.svg"].uri) && good.includes('alt="A carpenter') && !good.includes("No picture"));
  const result = (code) => pagePreview(code, { address: "x", offer: true }).split("<main>")[0];
  assert.match(result(item("data").starter), /nothing can be read/);
  assert.match(result(item("data").starter.replace('OutOfStock",', 'OutOfStock"')), /★ 4\.9 \(312 reviews\) · € €32 · Out Of Stock/);
  assert.match(result(item("data").solution), /<strong>EUR 24\.00 · In Stock/);
  // The data never reach the page itself, and other exercises show neither.
  assert.doesNotMatch(pagePreview(item("data").solution).split("<body>")[1], /schema|24\.00|imitation/);
  assert.match(readPage("<script>[1]</script>").problems[0], /application\/ld\+json/);
  assert.match(readPage("<script>alert(1)</script>").problems[0], /<script> is not part/);
});

test("the address of another site is read, and never given to the preview", () => {
  for (const href of ["https://www.example.org/soup?a=1#top", "https://example.org", "mailto:ada@example.org", "tel:+33 1 23 45 67 89"]) {
    const code = `<p><a href="${href}">Elsewhere</a></p>`;
    assert.deepEqual(readPage(code).problems, [], href);
    assert.match(pagePreview(code), /<a data-outside>Elsewhere<\/a>/);
    assert.doesNotMatch(pagePreview(code).replace(/<meta[^>]*>/g, ""), /example\.org|mailto|tel:|https/i, href);
  }
  for (const href of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "//example.org", "file:///etc", "https://", "https://example", "https:example.org", "blob:https://example.org/1", "https://example.org/a b", " javascript:1"]) assert.equal(readPage(`<p><a href="${href}">x</a></p>`).problems.length, 1, href);
  assert.match(readPage('<p><a href="http://example.org">x</a></p>').problems[0], /https:\/\//);
});

test("the result above the page: an imitation, always as text", () => {
  const address = item("search").address, own = (code) => pagePreview(code, { address }).split("<body>")[1];
  assert.ok(address);
  const start = own(item("search").starter);
  assert.match(start, /an imitation.*harbor-and-pine\.example › shelves.*>Harbor &amp; Pine<.*Welcome to our website!/s);
  assert.match(own("<title>" + "word ".repeat(30) + "</title><h1>One</h1>"), />(word ){12}…<.*No description/);
  assert.match(own("<h1>One</h1>"), />harbor-and-pine\.example › shelves<\/span>/);
  for (const attack of ['<title><script>alert(1)</script><img src=x onerror=alert(1)></title>', '<meta name="description" content="</span><script>alert(1)</script>">', '<title>&lt;/span&gt;&lt;img src=x&gt;</title>']) {
    assert.doesNotMatch(own(attack), /<script|<img/i, attack);
  }
  assert.doesNotMatch(pagePreview(item("pictures").solution), /an imitation/, "only the exercise about search shows it");
});
