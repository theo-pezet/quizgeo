// Short lessons shown beside the activities of Module 0, which were published
// without one. They are reading only: the exercises, their checks and their
// versions do not change. Every example is about another page and solves nothing.
const lesson = (text, title, html, css, note) => Object.freeze({ text: Object.freeze(text), example: Object.freeze({ title, html, css, note }) });

export const FOUNDATION_LESSONS = Object.freeze({
  "atlas.html-document": lesson(
    [
      "A web page is a text file. HTML marks what each part of the text is. <p>Hello</p> is an element: an opening tag, the content, and a closing tag with a slash.",
      "An element can contain other elements. The whole page is inside <html>, which holds two parts: <head> describes the page, and <body> is what the visitor sees.",
      'An opening tag can carry more information, called attributes: a name, an equals sign, and a value between quotes. In <html lang="fr">, the attribute lang says that the text is in French. Some elements, such as <meta>, have attributes but no content and no closing tag.',
      'Two <meta> elements are in almost every page. <meta charset="utf-8"> tells the browser how letters are stored; without it, é or € may show as strange signs. <meta name="viewport" content="width=device-width"> asks a phone to use its real width; without it, the page looks tiny.',
    ],
    "The page of a library",
    '<html lang="fr">\n  <head>\n    <title>Bibliothèque du port</title>\n  </head>\n  <body>\n    <p>Ouverte tous les jours.</p>\n  </body>\n</html>',
    "",
    "The title appears on the browser tab, not in the page. The spaces at the start of the lines change nothing for the browser: they show us what is inside what.",
  ),
  "atlas.html-headings": lesson(
    [
      "Headings give the plan of the page. <h1> is the subject of the whole page, <h2> starts a main part, <h3> starts a part inside an <h2>.",
      "The number is a level, not a size. If a heading looks too big, CSS changes its size; the level stays.",
      "People who use a screen reader often jump from heading to heading. A missing level makes them think that they missed something.",
    ],
    "The page of a cinema",
    "<h1>Cinema Lumen</h1>\n<h2>Tonight</h2>\n<h3>Main room</h3>\n<h3>Small room</h3>\n<h2>Prices</h2>",
    "",
    "Read it like a table of contents: two parts, and the first one has two rooms.",
  ),
  "atlas.html-sections-links": lesson(
    [
      "Some elements say what an area is for: <header> at the top, <nav> for the menu, <main> for the content, <footer> at the bottom. Inside <main>, each <section> covers one subject and starts with a heading.",
      "A list is a <ul> that contains one <li> for each item.",
      'A link is <a href="…">text</a>. To go to a place in the same page, give that place an id, then write # and the id: href="#prices" goes to the element that has id="prices".',
    ],
    "A menu that leads to a part of the page",
    '<nav aria-label="Main navigation">\n  <a href="#prices">See our prices</a>\n</nav>\n<section id="prices">\n  <h2>Prices</h2>\n  <ul>\n    <li>Adult: €9</li>\n    <li>Child: €5</li>\n  </ul>\n</section>',
    "",
    "The id must be the same in both places, and used only once in the page.",
  ),
  "atlas.html-accessibility": lesson(
    [
      "Some visitors do not see the screen: a screen reader reads the page aloud. Others use only the keyboard. Good HTML works for them without extra tools.",
      "A screen reader can read the links alone, without the text around them. “Click here” then means nothing; “See our prices” does.",
      "A skip link is the first link of the page. It lets keyboard users go straight to the content instead of crossing the menu each time. aria-label gives a name to an area that has no visible title.",
    ],
    "The start of a page that everyone can use",
    '<body>\n  <a href="#content">Skip to the timetable</a>\n  <nav aria-label="Lines">\n    <a href="#line-2">Line 2 to the beach</a>\n  </nav>\n  <main id="content">\n    <h1>Bus timetable</h1>\n    <h2 id="line-2">Line 2</h2>\n  </main>\n</body>',
    "",
    "Try it on a page you know: put the mouse away and press Tab.",
  ),
  "atlas.css-selectors": lesson(
    [
      "HTML says what things are; CSS says how they look. A CSS rule starts with a selector, which chooses the elements. Then, between braces, each line is a property, a colon, a value and a semicolon.",
      'p chooses every <p>. A dot chooses a class: .price chooses the elements that have class="price". You choose the names of classes, and several elements can share one.',
      "Colours are often written with # and six characters, such as #1f3a5f. The unit rem follows the text size chosen by the visitor: 2rem is twice the normal size.",
    ],
    "Two rules for a menu card",
    '<p class="price">Soup: €6</p>\n<p>Served with bread.</p>',
    "p {\n  font-size: 1rem;\n}\n\n.price {\n  color: #7a1f1f;\n  font-weight: bold;\n}",
    "Both lines follow the first rule. Only the first one follows the second rule.",
  ),
  "atlas.css-box-model": lesson(
    [
      "Every element is a box. From the inside to the outside: the content, the padding (space inside the border), the border, then the margin (space around the box).",
      "By default, padding and border are added to the width you ask for, so a box of 300px can take 340px. With box-sizing: border-box, the width includes them. The selector * applies the rule to every element.",
      "margin: 24px auto means 24px above and below, and equal space on the left and right. If the box has a width, that puts it in the middle.",
    ],
    "A ticket",
    '<p class="ticket">Room 2, seat 14</p>',
    ".ticket {\n  width: 200px;\n  padding: 10px;\n  border: 2px dashed #7a1f1f;\n}",
    "Without border-box, this ticket takes 224px: 200 + 10 + 10 + 2 + 2.",
  ),
  "atlas.company-page": lesson(
    [
      "This project brings together the six activities of the module. Work in small steps: the skeleton first, then the areas and the headings, then the links, and the CSS at the end.",
      "Press Check my work often. The list of results is your plan: repair one line, check again.",
    ],
    "A plan before the code",
    "<!-- 1. head: language, charset, viewport, title -->\n<!-- 2. skip link, header, nav, main, footer -->\n<!-- 3. three sections with their headings -->\n<!-- 4. the links of the menu -->\n<!-- 5. the CSS, one rule at a time -->",
    "",
    "Text between <!-- and --> is a comment: the browser ignores it.",
  ),
});
