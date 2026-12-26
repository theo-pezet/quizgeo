// ATLAS Module 10 — A shop everyone can use (atlas-access-curriculum@1).
//
// Keyboard and screen reader users: what is open, what changed, where the focus
// is. Same engine, storage and freezing rules as Modules 5 to 9. Pages use the
// access contract (forms-protocol.mjs): hidden, tabindex, button states, keys.
//
// In the models, `_focus` is where the focus is. A “.focused” or “.within”
// value is compared only when the model sets it in that step.
import { FORMS_ACCESS_CONTRACT } from "./forms-protocol.mjs";
import { button, click, el, line, status } from "./forms-page.mjs";

export const ACCESS_POLICY = "atlas-access-durable@1";
export const ACCESS_SKILLS = Object.freeze({
  "web.access-disclosure.apply": "Show and hide content, and say which it is",
  "web.access-announce.apply": "Say what changed without moving the user",
  "web.access-focus.apply": "Keep keyboard users in the right place",
  "web.access-keys.apply": "Build a control that works with the arrow keys",
  "web.access-dialog.apply": "Open and close a dialog with the keyboard",
  "web.access-audit.apply": "Find and fix what stops keyboard and screen reader users",
});

const DATA_ID = "shop-data";
const page = (title, data, ...content) => ({
  contract: FORMS_ACCESS_CONTRACT,
  nodes: [el("main", {}, el("h1", {}, title), ...content), ...(data ? [el("script", { type: "application/json", id: DATA_ID }, JSON.stringify(data))] : [])],
});
const plain = (id, text, attrs = {}) => button(id, text, { type: "button", ...attrs });
const key = (value) => ({ type: "key", target: null, value });
const press = (target, item, name) => ({ type: "press", target, value: { item, button: name } });
const load = (w) => JSON.parse(w[DATA_ID]);
const focusOn = (w, id) => { w._focus = id; w[`${id}.focused`] = true; };
const priced = (p) => `${p.name}: €${p.price}`;
const READ = `const products = JSON.parse(document.querySelector("#${DATA_ID}").textContent);\n`;
const PRODUCTS = [
  { name: "Oak lamp", price: 24, stock: 3 },
  { name: "Pine shelf", price: 35, stock: 0 },
  { name: "Harbor table", price: 120, stock: 1 },
  { name: "Oak box", price: 12, stock: 5 },
];

// ---- 1. Questions that open and close -----------------------------------

const QUESTIONS = [
  ["q1", "a1", "Which bulb do I need?", "An E27 bulb of 40 watts or less."],
  ["q2", "a2", "Can I use the lamp outside?", "No. Rain damages the wood and the wire."],
  ["q3", "a3", "How long is the wire?", "Two metres, with a switch in the middle."],
];
const questions = {
  id: "atlas.forms-access-questions",
  kind: "activity",
  title: "Questions that open and close",
  summary: "Show an answer when its question is clicked, and say that it is open.",
  skills: ["web.access-disclosure.apply"],
  document: page("Questions about our lamps", null, ...QUESTIONS.flatMap(([q, a, ask, answer]) => [
    el("h2", {}, plain(q, ask, { "aria-expanded": "false", "aria-controls": a })),
    el("p", { id: a, hidden: "" }, answer),
  ])),
  concept: [
    "Some customers use the keyboard only, because they cannot use a mouse. Others cannot see the page: a screen reader reads it aloud. Good code works for them too, and it is often simple code.",
    "A question that opens an answer must be a button. With a button, Tab reaches it, and Enter or Space clicks it, without any work from you.",
    "Somebody who sees the page notices that the answer appears. The screen reader needs aria-expanded on the button: it then says “Which bulb do I need?, button, collapsed” or “expanded”.",
    "panel.hidden = true hides an element from everybody: the eyes, the keyboard and the screen reader. A class that only makes it invisible can leave its buttons reachable with Tab.",
  ],
  example: 'const more = document.querySelector("#more");\nconst text = document.querySelector("#text");\n\nmore.addEventListener("click", () => {\n  text.hidden = !text.hidden;\n  more.setAttribute("aria-expanded", String(!text.hidden));\n});',
  brief: "The lamp page of Harbor & Pine has three questions. The answers are in the page, but hidden. Make the questions work for everyone.",
  tasks: [
    "A click on a question shows its answer: set hidden to false on the paragraph.",
    "A second click on the same question hides the answer again.",
    "Opening a question closes the other ones: only one answer is open at a time.",
    "Always keep aria-expanded right on the three buttons: “true” when the answer is open, “false” when it is hidden.",
  ],
  starter: 'const items = [\n  { button: document.querySelector("#q1"), answer: document.querySelector("#a1") },\n  { button: document.querySelector("#q2"), answer: document.querySelector("#a2") },\n  { button: document.querySelector("#q3"), answer: document.querySelector("#a3") }\n];\n\n// Add a click listener to each button.\n',
  solution: 'const items = [\n  { button: document.querySelector("#q1"), answer: document.querySelector("#a1") },\n  { button: document.querySelector("#q2"), answer: document.querySelector("#a2") },\n  { button: document.querySelector("#q3"), answer: document.querySelector("#a3") }\n];\n\nfunction setOpen(item, open) {\n  item.answer.hidden = !open;\n  item.button.setAttribute("aria-expanded", String(open));\n}\n\nfor (const item of items) {\n  item.button.addEventListener("click", function () {\n    const open = item.answer.hidden;\n    for (const other of items) {\n      setOpen(other, false);\n    }\n    setOpen(item, open);\n  });\n}\n',
  solutionNote: "setOpen changes the answer and the button together, so they can never disagree. The new state is read before all the answers are closed: read after, it would always be “hidden” and a second click could not close anything.",
  hints: [
    "Write a function setOpen(item, open) that changes both item.answer.hidden and the aria-expanded of item.button.",
    'hidden is true or false, but an attribute is always a text: item.button.setAttribute("aria-expanded", String(open)).',
    "In the listener, keep the new state first: const open = item.answer.hidden. Then close the three items, and call setOpen(item, open).",
  ],
  checks: { opens: "A click shows the right answer", closes: "A second click hides it again", "one-open": "Only one answer is open at a time", "state-said": "Each button says whether its answer is open" },
  skillChecks: { "web.access-disclosure.apply": ["opens", "closes", "one-open", "state-said"] },
  model: {
    on({ target }, w) {
      const open = w[`${target.replace("q", "a")}.hidden`];
      for (const [q, a] of QUESTIONS) {
        w[`${a}.hidden`] = !(open && q === target);
        w[`${q}.expanded`] = open && q === target;
      }
    },
  },
  scenarios(r) {
    const answers = ["a1.hidden", "a2.hidden", "a3.hidden"], states = ["q1.expanded", "q2.expanded", "q3.expanded"];
    const any = (n) => Array.from({ length: n }, () => click(r.pick(["q1", "q2", "q3"])));
    return [
      { check: "opens", label: "The first question", see: answers, actions: [click("q1")] },
      { check: "opens", label: "The last question", see: answers, actions: [click("q3")] },
      { check: "closes", label: "The same question twice, then again", see: answers, actions: [click("q2"), click("q2"), click("q2")] },
      { check: "one-open", label: "One question after the other", see: answers, actions: [click("q1"), click("q3"), click("q2")] },
      { check: "one-open", label: "A visitor who clicks everywhere", generated: true, see: answers, actions: [click("q1"), click("q2"), ...any(6)] },
      { check: "state-said", label: "Open, close, open another", see: states, actions: [click("q1"), click("q1"), click("q2"), click("q3")] },
      { check: "state-said", label: "Another visitor", generated: true, see: states, actions: [click("q3"), ...any(6)] },
    ];
  },
};

// ---- 2. Say what changed ------------------------------------------------

const found = (n) => (n === 0 ? "No product in stock." : n === 1 ? "1 product" : `${n} products`);
const results = {
  id: "atlas.forms-access-results",
  kind: "activity",
  title: "Say what changed",
  summary: "Filter a list with a button that is on or off, and say the result aloud.",
  skills: ["web.access-announce.apply"],
  document: page("Harbor & Pine products", PRODUCTS, plain("stock", "In stock only", { "aria-pressed": "false" }), status("found", ""), el("ul", { id: "products", "aria-label": "Products" })),
  concept: [
    "When a list changes, a person who sees the page notices it. A person who listens to it hears nothing, because the screen reader reads only the place where the user is.",
    'An element with role="status" solves this: each time its text changes, the screen reader says it, and the user stays where they are. Do not move the focus to the message. This would take the user away from the button.',
    "A button that switches something on and off keeps the same name, and aria-pressed says its state: “In stock only, button, pressed”. If you also change the name to “Show all”, the user hears “Show all, pressed”, which means nothing.",
    "Say only what is useful. When the page opens, nothing has changed yet, so the status stays empty.",
  ],
  example: 'const sound = document.querySelector("#sound");\nconst message = document.querySelector("#message");\nlet on = false;\n\nsound.addEventListener("click", () => {\n  on = !on;\n  sound.setAttribute("aria-pressed", String(on));\n  message.textContent = on ? "Sound is on" : "Sound is off";\n});',
  brief: "Customers want to hide the products that are sold out. Build the list and its filter, and make sure that nobody misses the result.",
  tasks: [
    "When the page opens, write one li in #products for each product, like “Oak lamp: €24”. Leave #found empty.",
    "Each click on #stock switches the filter on or off. When it is on, show only the products with a stock above 0.",
    "Keep aria-pressed right on #stock: “true” when the filter is on, “false” when it is off. Do not change the text of the button.",
    "After each click, write the number of products shown in #found: “3 products”, “1 product”, or “No product in stock.”",
  ],
  starter: `${READ}const stock = document.querySelector("#stock");\nconst found = document.querySelector("#found");\nconst list = document.querySelector("#products");\nlet onlyStock = false;\n\n// Each product is an object: product.name, product.price and product.stock.\n`,
  solution: `${READ}const stock = document.querySelector("#stock");\nconst found = document.querySelector("#found");\nconst list = document.querySelector("#products");\nlet onlyStock = false;\n\nfunction draw() {\n  const shown = products.filter((product) => !onlyStock || product.stock > 0);\n  list.replaceChildren();\n  for (const product of shown) {\n    const line = document.createElement("li");\n    line.textContent = product.name + ": €" + product.price;\n    list.append(line);\n  }\n  return shown.length;\n}\n\nstock.addEventListener("click", function () {\n  onlyStock = !onlyStock;\n  stock.setAttribute("aria-pressed", String(onlyStock));\n  const count = draw();\n  if (count === 0) {\n    found.textContent = "No product in stock.";\n  } else if (count === 1) {\n    found.textContent = "1 product";\n  } else {\n    found.textContent = count + " products";\n  }\n});\n\ndraw();\n`,
  solutionNote: "draw() only draws, and the click handler speaks. This is why the page stays silent when it opens. The variable onlyStock is the single place that knows the state: the list, the button and the message all follow it.",
  hints: [
    "Write draw() first: it empties the list and adds one li per product. Call it once at the end of your code.",
    "In the click handler, switch the variable: onlyStock = !onlyStock. Then update the button, the list and the message.",
    "The message belongs in the click handler, not in draw(): when the page opens, nothing has changed.",
  ],
  checks: { "list-right": "The list follows the filter", "state-said": "The button says whether the filter is on", "count-said": "The result is announced after each click, and only then" },
  skillChecks: { "web.access-announce.apply": ["list-right", "state-said", "count-said"] },
  model: {
    load(w) { this.show(w, false); },
    show(w, on) {
      w._on = on;
      const shown = load(w).filter((p) => !on || p.stock > 0);
      w["products.items"] = shown.map(priced).join(" | ");
      return shown.length;
    },
    on(_, w) {
      w.found = found(this.show(w, !w._on));
      w["stock.pressed"] = w._on;
      w["stock.focused"] = true;
    },
  },
  scenarios(r) {
    const twice = [click("stock"), click("stock")];
    const shop = r.products(r.int(4, 6)).map((p, i) => ({ name: p.name, price: p.price, stock: i < 2 ? i : r.pick([0, 2, 7]) }));
    const one = r.products(3).map((p, i) => ({ name: p.name, price: p.price, stock: i === 1 ? 4 : 0 }));
    const none = r.products(3).map((p) => ({ name: p.name, price: p.price, stock: 0 }));
    return [
      { check: "list-right", label: "The products of Harbor & Pine", see: ["products.items"], actions: twice },
      { check: "list-right", label: "Another shop", generated: true, see: ["products.items"], data: shop, actions: [...twice, click("stock")] },
      { check: "state-said", label: "On, off, on", see: ["stock.pressed", "stock"], actions: [...twice, click("stock")] },
      { check: "count-said", label: "Silent, then one message per click", see: ["found", "products.items", "stock.focused"], actions: twice },
      { check: "count-said", label: "Only one product in stock", generated: true, see: ["found"], data: one, actions: twice },
      { check: "count-said", label: "Everything is sold out", generated: true, see: ["found"], data: none, actions: twice },
    ];
  },
};

// ---- 3. After a line disappears -----------------------------------------

const drawBasket = (w, names) => { w._names = names; w["basket.items"] = names.join(" | "); };
// Where the focus goes once line `at` has left: the line that takes its place,
// else the new last one, else the title.
const focusAfter = (w, names, at) => {
  w["basket.within"] = names.length ? `Remove ${names[Math.min(at, names.length - 1)]}` : null;
  if (!names.length) focusOn(w, "title");
};
const removal = {
  id: "atlas.forms-access-removal",
  kind: "activity",
  title: "After a line disappears",
  summary: "Remove a line without losing the keyboard user.",
  skills: ["web.access-focus.apply"],
  document: page("Harbor & Pine", ["Oak lamp", "Pine shelf", "Oak box"], el("h2", { id: "title", tabindex: "-1" }, "Your basket"), el("ul", { id: "basket", "aria-label": "Basket" }), status("news", ""), plain("pay", "Pay")),
  concept: [
    "The focus is the place where the keyboard acts. It is on one element at a time: the browser draws a line around it, and the screen reader reads it.",
    "When this element disappears, the focus is lost. The next Tab can start again from the top of the page: a person who removes three lines then has to cross the whole menu three times.",
    "So when your code removes the element that has the focus, choose where it goes next: element.focus(). The best place is where the user can continue what they were doing.",
    'Ten buttons called “Remove” all sound the same. aria-label gives each one a full name: button.setAttribute("aria-label", "Remove Oak lamp").',
    'A title is not a control, so it cannot normally take the focus. tabindex="-1" allows your code to put it there, without adding a stop for the Tab key.',
  ],
  example: '// Close a message, then send the user back to the search field.\nconst message = document.querySelector("#message");\nconst close = document.querySelector("#close");\nconst search = document.querySelector("#search");\n\nclose.addEventListener("click", () => {\n  message.remove();\n  search.focus();\n});',
  brief: "In the basket of Harbor & Pine, a click on “Remove” sends keyboard users back to the top of the page. Write the basket so that they can continue.",
  tasks: [
    "For each name in the data, add an li to #basket: the name, then a button with the text “Remove” and the aria-label “Remove NAME”. Example: “Remove Oak lamp”",
    "A click removes the line and writes “NAME removed.” in #news.",
    "Then put the focus on the Remove button of the line that takes its place. If the last line was removed, use the new last line.",
    "If the basket is now empty, put the focus on #title.",
  ],
  starter: `const names = JSON.parse(document.querySelector("#${DATA_ID}").textContent);\nconst title = document.querySelector("#title");\nconst basket = document.querySelector("#basket");\nconst news = document.querySelector("#news");\n\n// names is an array of texts. Build one line per name.\n`,
  solution: `const names = JSON.parse(document.querySelector("#${DATA_ID}").textContent);\nconst title = document.querySelector("#title");\nconst basket = document.querySelector("#basket");\nconst news = document.querySelector("#news");\nlet buttons = [];\n\nfunction draw() {\n  basket.replaceChildren();\n  buttons = [];\n  names.forEach(function (name, index) {\n    const line = document.createElement("li");\n    const button = document.createElement("button");\n    button.textContent = "Remove";\n    button.setAttribute("aria-label", "Remove " + name);\n    button.addEventListener("click", function () {\n      remove(index);\n    });\n    line.append(name + " ", button);\n    basket.append(line);\n    buttons.push(button);\n  });\n}\n\nfunction remove(index) {\n  const name = names[index];\n  names.splice(index, 1);\n  draw();\n  news.textContent = name + " removed.";\n  if (names.length === 0) {\n    title.focus();\n  } else {\n    buttons[Math.min(index, names.length - 1)].focus();\n  }\n}\n\ndraw();\n`,
  solutionNote: "The array buttons follows the lines, so the code knows which button to use. After the removal, the next line has the same index. Math.min handles the last line: there is nothing after it, so the focus goes one line up.",
  hints: [
    "Build the lines in a function draw(), and keep the buttons in an array in the same order: buttons.push(button).",
    "After you remove line number index, the next line has the same number. So buttons[index].focus() is right, except for the last line.",
    "Three cases: no line left (title.focus()), the last line was removed (the new last button), and all the others (the same index).",
  ],
  checks: { "names-clear": "Each button has a full name", "line-removed": "The line leaves, and the page says it", "focus-next": "The focus goes to the next line", "focus-last": "After the last line, the focus goes one line up", "focus-empty": "In an empty basket, the focus goes to the title" },
  skillChecks: { "web.access-focus.apply": ["names-clear", "line-removed", "focus-next", "focus-last", "focus-empty"] },
  model: {
    load(w) { drawBasket(w, load(w)); },
    on(event, w) {
      if (event.type === "key") { // Tab, from the top of the page
        w._stop = (w._stop ?? -1) + 1;
        w["basket.within"] = w._stop < w._names.length ? `Remove ${w._names[w._stop]}` : null;
        return;
      }
      const at = event.item - 1, name = w._names[at], rest = w._names.filter((_, i) => i !== at);
      drawBasket(w, rest);
      w.news = `${name} removed.`;
      focusAfter(w, rest, at);
    },
  },
  scenarios(r) {
    const names = (n) => r.products(n).map((p) => p.name);
    const many = names(5), at = r.int(2, 3), tab = key("Tab");
    return [
      { check: "names-clear", label: "Tab through the basket", see: ["basket.within", "basket.items"], actions: [tab, tab, tab] },
      { check: "names-clear", label: "Another basket", generated: true, see: ["basket.within"], data: names(4), actions: [tab, tab, tab, tab] },
      { check: "line-removed", label: "Remove the second line, then the first", see: ["basket.items", "news"], actions: [press("basket", 2, "Remove"), press("basket", 1, "Remove")] },
      { check: "line-removed", label: "Another basket", generated: true, see: ["basket.items", "news"], data: many, actions: [press("basket", at, "Remove"), press("basket", 1, "Remove"), press("basket", 3, "Remove")] },
      { check: "focus-next", label: "Remove the first line", see: ["basket.within"], actions: [press("basket", 1, "Remove"), press("basket", 1, "Remove")] },
      { check: "focus-next", label: "Remove a line in the middle", generated: true, see: ["basket.within"], data: many, actions: [press("basket", at, "Remove"), press("basket", at, "Remove")] },
      { check: "focus-last", label: "Remove the last line, twice", see: ["basket.within"], actions: [press("basket", 3, "Remove"), press("basket", 2, "Remove")] },
      { check: "focus-empty", label: "Remove the only line", generated: true, see: ["title.focused", "basket.items", "news"], data: names(1), actions: [press("basket", 1, "Remove")] },
      { check: "focus-empty", label: "Remove everything", see: ["title.focused", "basket.items"], actions: [press("basket", 2, "Remove"), press("basket", 1, "Remove"), press("basket", 1, "Remove")] },
    ];
  },
};

// ---- 4. Tabs and arrow keys ---------------------------------------------

const TABS = [
  ["tabAbout", "about", "About", "A lamp in solid oak, made in our workshop."],
  ["tabSize", "size", "Size", "Height 42 cm, width 18 cm."],
  ["tabCare", "care", "Care", "Clean it with a dry cloth."],
];
const tabs = {
  id: "atlas.forms-access-tabs",
  kind: "activity",
  title: "Tabs and arrow keys",
  summary: "Build three tabs that work with the mouse, with Tab and with the arrows.",
  skills: ["web.access-keys.apply"],
  document: page("Oak lamp", null,
    el("div", { id: "tabs", role: "tablist", "aria-label": "Product details" }, ...TABS.map(([id, panel, name]) => plain(id, name, { role: "tab", "aria-selected": "false", "aria-controls": panel }))),
    ...TABS.map(([id, panel, , text]) => el("div", { id: panel, role: "tabpanel", "aria-labelledby": id, hidden: "" }, el("p", {}, text))),
    plain("add", "Add to basket")),
  concept: [
    "Some controls are one object with several parts: tabs, menus, a calendar. Keyboard users expect one stop with Tab for the whole object, then the arrow keys to move inside it.",
    'This needs a “moving tabindex”. The selected tab has tabindex="0": Tab stops on it. The other ones have tabindex="-1": Tab jumps over them, but your code can still give them the focus.',
    'A keydown event tells you which key was pressed: event.key is "ArrowRight", "ArrowLeft", "Home" or "End". The event goes up to the parents, so one listener on the row of tabs is enough.',
    "Enter and Space already click a button. Do not add them to your keydown code, or each press would count twice.",
  ],
  example: 'const stars = document.querySelector("#stars");\nlet score = 3;\n\nstars.addEventListener("keydown", (event) => {\n  if (event.key === "ArrowRight" && score < 5) {\n    score = score + 1;\n  }\n  if (event.key === "ArrowLeft" && score > 1) {\n    score = score - 1;\n  }\n  console.log(score);\n});',
  brief: "The page of the oak lamp has three tabs that do nothing. Make them work like the tabs of any well-made program.",
  tasks: [
    'Selecting a tab does three things: aria-selected is “true” on this tab and “false” on the others; tabindex is “0” on this tab and “-1” on the others; only its panel is visible (use hidden).',
    "When the page opens, the first tab is selected. Do not move the focus.",
    "A click on a tab selects it.",
    "In the row of tabs, ArrowRight selects the next tab and puts the focus on it. ArrowLeft does the same with the previous tab.",
    "After the last tab, ArrowRight goes to the first one. Before the first tab, ArrowLeft goes to the last one.",
    "Home selects the first tab and End the last one, with the focus.",
  ],
  starter: 'const row = document.querySelector("#tabs");\nconst tabs = [\n  document.querySelector("#tabAbout"),\n  document.querySelector("#tabSize"),\n  document.querySelector("#tabCare")\n];\nconst panels = [\n  document.querySelector("#about"),\n  document.querySelector("#size"),\n  document.querySelector("#care")\n];\nlet selected = 0;\n\n// Write select(index) first.\n',
  solution: 'const row = document.querySelector("#tabs");\nconst tabs = [\n  document.querySelector("#tabAbout"),\n  document.querySelector("#tabSize"),\n  document.querySelector("#tabCare")\n];\nconst panels = [\n  document.querySelector("#about"),\n  document.querySelector("#size"),\n  document.querySelector("#care")\n];\nlet selected = 0;\n\nfunction select(index) {\n  selected = index;\n  tabs.forEach(function (tab, i) {\n    const on = i === index;\n    tab.setAttribute("aria-selected", String(on));\n    tab.setAttribute("tabindex", on ? "0" : "-1");\n    panels[i].hidden = !on;\n  });\n}\n\ntabs.forEach(function (tab, i) {\n  tab.addEventListener("click", function () {\n    select(i);\n  });\n});\n\nrow.addEventListener("keydown", function (event) {\n  let next = null;\n  if (event.key === "ArrowRight") {\n    next = (selected + 1) % tabs.length;\n  } else if (event.key === "ArrowLeft") {\n    next = (selected - 1 + tabs.length) % tabs.length;\n  } else if (event.key === "Home") {\n    next = 0;\n  } else if (event.key === "End") {\n    next = tabs.length - 1;\n  }\n  if (next !== null) {\n    select(next);\n    tabs[next].focus();\n  }\n});\n\nselect(0);\n',
  solutionNote: "select() never moves the focus: the click has already moved it, and the page must not take it when it opens. The remainder % makes the row a circle. For the left arrow, tabs.length is added first, because −1 % 3 is −1 in JavaScript.",
  hints: [
    "Write select(index) with one loop over the tabs. In the loop, const on = i === index decides the three changes. Then call select(0).",
    'Listen on the row: row.addEventListener("keydown", (event) => { ... }). Find the number of the next tab first, then call select(next) and tabs[next].focus().',
    "To turn around: (selected + 1) % tabs.length for the right, (selected - 1 + tabs.length) % tabs.length for the left.",
  ],
  checks: { "opens-first": "The first tab is selected when the page opens", "click-selects": "A click selects a tab", arrows: "The arrows select the next and the previous tab", turns: "The arrows turn around at both ends", "home-end": "Home and End work", "one-stop": "Tab stops once in the row of tabs" },
  skillChecks: { "web.access-keys.apply": ["opens-first", "click-selects", "arrows", "turns", "home-end", "one-stop"] },
  model: {
    load(w) { this.select(w, 0); },
    select(w, at) {
      w._at = at;
      TABS.forEach(([id, panel], i) => {
        w[`${id}.selected`] = i === at;
        w[`${id}.tabindex`] = i === at ? "0" : "-1";
        w[`${panel}.hidden`] = i !== at;
      });
    },
    on(event, w) {
      const ids = TABS.map(([id]) => id), last = ids.length - 1;
      if (event.type === "click") {
        this.select(w, ids.indexOf(event.target));
        w._focus = event.target;
        return;
      }
      if (event.key === "Tab") return focusOn(w, w._focus ? "add" : ids[w._at]);
      if (event.key === "Shift+Tab") return focusOn(w, ids[w._at]);
      if (!ids.includes(w._focus)) return;
      const next = { ArrowRight: (w._at + 1) % ids.length, ArrowLeft: (w._at + last) % ids.length, Home: 0, End: last }[event.key];
      this.select(w, next);
      focusOn(w, ids[next]);
    },
  },
  scenarios(r) {
    const ids = TABS.map(([id]) => id), chosen = ids.map((id) => `${id}.selected`), panels = TABS.map(([, panel]) => `${panel}.hidden`), focus = ids.map((id) => `${id}.focused`);
    const all = [...chosen, ...panels, ...focus], keys = (...names) => names.map(key);
    const walk = Array.from({ length: 6 }, () => r.pick(["ArrowRight", "ArrowRight", "ArrowLeft", "Home", "End"]));
    return [
      { check: "opens-first", label: "Nothing is touched", see: [...chosen, ...panels], actions: [] },
      { check: "click-selects", label: "Every tab, one after the other", see: [...chosen, ...panels], actions: [click("tabCare"), click("tabSize"), click("tabAbout")] },
      { check: "click-selects", label: "Other clicks", generated: true, see: [...chosen, ...panels], actions: [click("tabSize"), ...Array.from({ length: 5 }, () => click(r.pick(ids)))] },
      { check: "arrows", label: "Right, right, left", see: all, actions: keys("Tab", "ArrowRight", "ArrowRight", "ArrowLeft") },
      { check: "arrows", label: "A click, then the arrows", see: all, actions: [click("tabSize"), ...keys("ArrowRight", "ArrowLeft", "ArrowLeft")] },
      { check: "turns", label: "Left from the first tab, right from the last", see: all, actions: keys("Tab", "ArrowLeft", "ArrowRight") },
      { check: "home-end", label: "End, Home", see: all, actions: keys("Tab", "End", "Home") },
      { check: "home-end", label: "A walk through the tabs", generated: true, see: all, actions: [...keys("Tab", "End"), ...keys(...walk)] },
      { check: "one-stop", label: "Tab in, Tab out, and back", see: [...ids.map((id) => `${id}.tabindex`), ...focus, "add.focused"], actions: keys("Tab", "ArrowRight", "Tab", "Shift+Tab") },
    ];
  },
};

// ---- 5. A menu ----------------------------------------------------------

const ORDERS = [["cheap", "Cheapest first"], ["dear", "Dearest first"], ["name", "Name, A to Z"], ["recent", "Newest first"]];
const menu = {
  id: "atlas.forms-access-menu",
  kind: "activity",
  title: "A menu under a button",
  summary: "Open a menu, move in it with the arrows, and choose only when asked.",
  skills: ["web.access-keys.apply"],
  document: page("All our products", null,
    plain("sort", "Sort: default", { "aria-expanded": "false", "aria-controls": "choices" }),
    el("div", { id: "choices", hidden: "" }, ...ORDERS.map(([id, name]) => plain(id, name, { tabindex: "-1" }))),
    plain("add", "Add the oak lamp")),
  concept: [
    "With tabs, moving is choosing: the arrow shows the next panel at once. In a menu, moving is only looking. The person goes through the lines, and chooses with Enter or Space.",
    "The keyboard follows a simple path. The focus enters the menu when it opens, the arrows move it inside, and it comes back to the button when the menu closes. At each moment, the person knows where they are.",
    "Two elements listen here. The button hears the arrow that opens the menu. The box around the lines hears the keys pressed inside it.",
    "Escape means “I change nothing”. Closing with Escape must never apply a choice.",
  ],
  example: 'const lines = [first, second, third];\nlet at = 0;\n\nfunction move(index) {\n  at = index;\n  lines[at].focus();\n}\n\n// Moving and choosing are two different functions.\nfunction choose(index) {\n  message.textContent = "You chose " + lines[index].textContent;\n}',
  brief: "The shop's new “Sort” menu opens for nobody. Make it work with the mouse and with the keyboard. The list of products comes later.",
  tasks: [
    "A click on #sort opens the menu: show #choices, set aria-expanded to “true” on #sort, and put the focus on the first line.",
    "ArrowDown on #sort opens it in the same way.",
    "In the menu, ArrowDown goes to the next line and ArrowUp to the previous one. After the last line comes the first, and the other way round. Home goes to the first line, End to the last.",
    "Moving changes nothing else: #sort keeps its text.",
    "A click on a line writes its text in #sort, for example “Sort: Cheapest first”, and closes the menu.",
    "Escape in the menu closes it without choosing.",
    "Closing always does three things: hide #choices, set aria-expanded to “false”, and put the focus back on #sort. A click on #sort while the menu is open closes it too.",
  ],
  starter: 'const sort = document.querySelector("#sort");\nconst choices = document.querySelector("#choices");\nconst lines = [\n  document.querySelector("#cheap"),\n  document.querySelector("#dear"),\n  document.querySelector("#name"),\n  document.querySelector("#recent")\n];\nlet at = 0;\n\n// Write openMenu(), closeMenu() and move(index) first.\n',
  solution: 'const sort = document.querySelector("#sort");\nconst choices = document.querySelector("#choices");\nconst lines = [\n  document.querySelector("#cheap"),\n  document.querySelector("#dear"),\n  document.querySelector("#name"),\n  document.querySelector("#recent")\n];\nlet at = 0;\n\nfunction move(index) {\n  at = index;\n  lines[at].focus();\n}\n\nfunction openMenu() {\n  choices.hidden = false;\n  sort.setAttribute("aria-expanded", "true");\n  move(0);\n}\n\nfunction closeMenu() {\n  choices.hidden = true;\n  sort.setAttribute("aria-expanded", "false");\n  sort.focus();\n}\n\nsort.addEventListener("click", function () {\n  if (choices.hidden) {\n    openMenu();\n  } else {\n    closeMenu();\n  }\n});\n\nsort.addEventListener("keydown", function (event) {\n  if (event.key === "ArrowDown") {\n    openMenu();\n  }\n});\n\nchoices.addEventListener("keydown", function (event) {\n  if (event.key === "ArrowDown") {\n    move((at + 1) % lines.length);\n  } else if (event.key === "ArrowUp") {\n    move((at - 1 + lines.length) % lines.length);\n  } else if (event.key === "Home") {\n    move(0);\n  } else if (event.key === "End") {\n    move(lines.length - 1);\n  } else if (event.key === "Escape") {\n    closeMenu();\n  }\n});\n\nfor (const line of lines) {\n  line.addEventListener("click", function () {\n    sort.textContent = "Sort: " + line.textContent;\n    closeMenu();\n  });\n}\n',
  solutionNote: "There is no code for Enter or Space: on a button, they already click. The lines have tabindex=\"-1\" in the page, so Tab leaves the menu instead of going through every line. In a real page, you would also close the menu when the focus leaves it.",
  hints: [
    "In openMenu, show #choices before you give the focus: a hidden line cannot take it.",
    "Keep the number of the current line in at. move(index) changes it and gives the focus, and does nothing else.",
    "Use closeMenu() in three places: the click on #sort when the menu is open, Escape, and the click on a line.",
  ],
  checks: { opens: "The menu opens with the focus on its first line", arrows: "The arrows move without choosing", ends: "The arrows turn around, Home and End work", "escape-closes": "Escape closes the menu and changes nothing", chooses: "A line is chosen, and the menu closes" },
  skillChecks: { "web.access-keys.apply": ["opens", "arrows", "ends", "escape-closes", "chooses"] },
  model: {
    load() {},
    open(w, on) {
      w["choices.hidden"] = !on;
      w["sort.expanded"] = on;
      w._at = 0;
      focusOn(w, on ? ORDERS[0][0] : "sort");
    },
    on({ target, key: pressed }, w) {
      const ids = ORDERS.map(([id]) => id), last = ids.length - 1;
      if (target === "sort") return this.open(w, w["choices.hidden"]);
      if (target) { w.sort = `Sort: ${ORDERS[ids.indexOf(target)][1]}`; return this.open(w, false); }
      if (pressed === "Tab") return focusOn(w, "sort");
      if (w._focus === "sort") { if (pressed === "ArrowDown") this.open(w, true); return; }
      if (pressed === "Escape") return this.open(w, false);
      const next = { ArrowDown: (w._at + 1) % ids.length, ArrowUp: (w._at + last) % ids.length, Home: 0, End: last }[pressed];
      w._at = next;
      focusOn(w, ids[next]);
    },
  },
  scenarios(r) {
    const ids = ORDERS.map(([id]) => id), keys = (...names) => names.map(key);
    const see = ["choices.hidden", "sort.expanded", "sort", "sort.focused", ...ids.map((id) => `${id}.focused`)];
    const down = (count) => Array(count).fill("ArrowDown");
    const walk = Array.from({ length: 5 }, () => r.pick(["ArrowDown", "ArrowDown", "ArrowUp", "Home", "End"]));
    const line = r.pick(ids), other = r.pick(ids);
    return [
      { check: "opens", label: "With a click", actions: [click("sort")] },
      { check: "opens", label: "With the keyboard", actions: keys("Tab", "ArrowDown") },
      { check: "opens", label: "Another key leaves it closed", actions: keys("Tab", "Home") },
      { check: "arrows", label: "Down, down, up", actions: [click("sort"), ...keys("ArrowDown", "ArrowDown", "ArrowUp")] },
      { check: "ends", label: "Up from the first line, down from the last", actions: [click("sort"), ...keys("ArrowUp", "ArrowDown")] },
      { check: "ends", label: "End, Home, and a walk", generated: true, actions: [click("sort"), ...keys("End", "Home", ...walk)] },
      { check: "escape-closes", label: "Look, then leave", actions: [click("sort"), ...keys("ArrowDown", "Escape")] },
      { check: "escape-closes", label: "Open again after Escape", generated: true, actions: [...keys("Tab", "ArrowDown", ...down(r.int(1, 3)), "Escape", "ArrowDown", "ArrowDown")] },
      { check: "chooses", label: "The second line", actions: [click("sort"), click("dear")] },
      { check: "chooses", label: "Two choices, then a second click on the button", generated: true, actions: [click("sort"), click(line), click("sort"), click(other), click("sort"), click("sort")] },
    ].map((s) => ({ see, ...s }));
  },
};

// ---- 6. Ask before you delete -------------------------------------------

const dialogNodes = (ask) => el("div", { id: "confirm", role: "dialog", "aria-labelledby": "question", hidden: "" }, el("p", { id: "question" }, ask), plain("keep", "Keep my basket"), plain("yes", "Empty it"));
const dialog = {
  id: "atlas.forms-access-dialog",
  kind: "activity",
  title: "Ask before you delete",
  summary: "Open a question, accept Escape, and give the user their place back.",
  skills: ["web.access-dialog.apply"],
  document: page("Harbor & Pine", null,
    el("h2", { id: "title", tabindex: "-1" }, "Your basket"),
    el("ul", { id: "basket", "aria-label": "Basket" }, ...["Oak lamp", "Pine shelf", "Oak box"].map((name) => el("li", {}, name))),
    plain("empty", "Empty my basket"), dialogNodes("Empty your basket? You cannot undo this."), status("news", "")),
  concept: [
    "A dialog asks a question and waits. Four rules make it work for everyone: the focus goes inside when it opens, Escape closes it, closing gives the focus back to the button that opened it, and a hidden dialog is really hidden.",
    "Without the first rule, a screen reader user clicks and hears nothing. Without the third one, the focus is lost: hiding the element that has the focus is the same as removing it.",
    "Put the first focus on the safe choice. Someone who presses Enter too fast then keeps their basket.",
    "Listen for Escape on the dialog itself: a key press goes up from the button that has the focus to its parents.",
    "In a real page, look at the <dialog> element and its showModal() method: the browser then does most of this work, and also blocks the page behind. The rules stay the same.",
  ],
  example: '// A menu that Escape closes.\nconst open = document.querySelector("#open");\nconst menu = document.querySelector("#menu");\n\nmenu.addEventListener("keydown", (event) => {\n  if (event.key === "Escape") {\n    menu.hidden = true;\n    open.focus();\n  }\n});',
  brief: "A click on “Empty my basket” deletes everything at once, and customers complain. The page already contains a question, still hidden. Make it work.",
  tasks: [
    "A click on #empty shows #confirm and puts the focus on #keep, the safe choice.",
    "A click on #keep hides #confirm, puts the focus back on #empty, and changes nothing else.",
    "Escape in the dialog does exactly the same thing as #keep.",
    "A click on #yes empties #basket, hides #confirm, disables #empty, writes “Your basket is empty.” in #news and puts the focus on #title.",
  ],
  starter: 'const title = document.querySelector("#title");\nconst basket = document.querySelector("#basket");\nconst empty = document.querySelector("#empty");\nconst dialog = document.querySelector("#confirm");\nconst keep = document.querySelector("#keep");\nconst yes = document.querySelector("#yes");\nconst news = document.querySelector("#news");\n\n// Start with the click on empty.\n',
  solution: 'const title = document.querySelector("#title");\nconst basket = document.querySelector("#basket");\nconst empty = document.querySelector("#empty");\nconst dialog = document.querySelector("#confirm");\nconst keep = document.querySelector("#keep");\nconst yes = document.querySelector("#yes");\nconst news = document.querySelector("#news");\n\nfunction close() {\n  dialog.hidden = true;\n  empty.focus();\n}\n\nempty.addEventListener("click", function () {\n  dialog.hidden = false;\n  keep.focus();\n});\n\nkeep.addEventListener("click", close);\n\ndialog.addEventListener("keydown", function (event) {\n  if (event.key === "Escape") {\n    close();\n  }\n});\n\nyes.addEventListener("click", function () {\n  basket.replaceChildren();\n  dialog.hidden = true;\n  empty.disabled = true;\n  news.textContent = "Your basket is empty.";\n  title.focus();\n});\n',
  solutionNote: "In the first listener, the order matters: a hidden element cannot take the focus, so the dialog is shown first. After #yes, the focus cannot go back to #empty: this button is disabled and has nothing left to do. The title is the best place to continue.",
  hints: [
    "Show the dialog before you call keep.focus(): an element that is hidden cannot take the focus.",
    'Write a function close() that hides the dialog and calls empty.focus(). Use it for the click on #keep and for event.key === "Escape".',
    "After #yes, #empty is disabled, so it cannot take the focus. Use title.focus().",
  ],
  checks: { "opens-safe": "The dialog opens with the focus on the safe choice", "keep-closes": "“Keep my basket” closes it and gives the focus back", "escape-closes": "Escape does the same", empties: "“Empty it” empties the basket and moves the focus to the title" },
  skillChecks: { "web.access-dialog.apply": ["opens-safe", "keep-closes", "escape-closes", "empties"] },
  model: {
    load(w) { w["basket.items"] = "Oak lamp | Pine shelf | Oak box"; },
    on({ target, key: pressed }, w) {
      if (target === "empty") {
        w["confirm.hidden"] = false;
        focusOn(w, "keep");
      } else if (target === "keep" || (pressed === "Escape" && !w["confirm.hidden"])) {
        w["confirm.hidden"] = true;
        focusOn(w, "empty");
      } else if (target === "yes") {
        Object.assign(w, { "confirm.hidden": true, "basket.items": "", "empty.disabled": true, news: "Your basket is empty." });
        focusOn(w, "title");
      } else if (pressed === "Tab" && w._focus === "keep") focusOn(w, "yes");
    },
  },
  scenarios(r) {
    const page = ["confirm.hidden", "basket.items", "empty.disabled", "news"], focus = ["keep.focused", "empty.focused", "title.focused", "yes.focused"], see = [...page, ...focus];
    const leave = () => r.pick([click("keep"), key("Escape")]);
    return [
      { check: "opens-safe", label: "Open the question", see: ["confirm.hidden", "keep.focused", "basket.items"], actions: [click("empty")] },
      { check: "keep-closes", label: "Open, keep, open again", see, actions: [click("empty"), click("keep"), click("empty")] },
      { check: "escape-closes", label: "Open, Escape", see, actions: [click("empty"), key("Escape")] },
      { check: "escape-closes", label: "Escape from the second button", see, actions: [click("empty"), key("Tab"), key("Escape")] },
      { check: "empties", label: "Open, empty", see, actions: [click("empty"), click("yes")] },
      { check: "empties", label: "Someone who changes their mind", generated: true, see, actions: [click("empty"), leave(), click("empty"), leave(), click("empty"), click("yes")] },
    ];
  },
};

// ---- 7. Repair ----------------------------------------------------------

const COLOURS = [["natural", "Natural", 49], ["black", "Black", 55], ["blue", "Blue", 59]];
const repair = {
  id: "atlas.forms-access-repair",
  kind: "activity",
  title: "Repair the colour choice",
  summary: "The page looks perfect. Four customers cannot use it.",
  skills: ["web.access-audit.apply"],
  document: page("Harbor chair", null,
    el("div", { role: "group", "aria-label": "Colour" }, ...COLOURS.map(([id, name]) => plain(id, name))),
    line("price", "Choose a colour."), status("news", ""),
    plain("guideButton", "Size guide", { "aria-expanded": "false", "aria-controls": "guide" }),
    el("div", { id: "guide", hidden: "" }, el("p", {}, "The seat is 46 cm high. It fits a table of 72 to 76 cm."), plain("close", "Close the guide"))),
  concept: [
    "Code that works with a mouse can be impossible to use without one. You do not see this kind of bug on the screen, so test the page as these customers do: put the mouse away, press Tab, and look where the focus is after each action.",
    "Three questions find most of the problems. Where is the focus now? How does someone who cannot see know what is chosen or open? What do they hear when something changes?",
    "A colour or a border shows a state to the eyes only. A button needs aria-pressed for a choice, and aria-expanded for something that opens.",
  ],
  example: '// Two ways to show the same choice.\nbutton.classList.add("chosen");              // only for the eyes\nbutton.setAttribute("aria-pressed", "true"); // for the screen reader too',
  brief: "Harbor & Pine received four messages about this page. The code runs without any error. Read the messages, reproduce each problem in the page with the keyboard, then repair the code.",
  tasks: [
    "“When I choose a colour with the keyboard, I lose my place.” The focus must stay on the colour that was chosen. A colour already chosen can be clicked again: nothing changes.",
    "“I cannot see the border. Which colour is chosen?” Each colour needs aria-pressed: “true” for the chosen one, “false” for the others, also when the page opens.",
    "“I do not know if the price changed.” After each choice, write the colour and the price in #news too, like “Blue: €59”.",
    "“I opened the size guide and I could not get out.” Escape in the guide must close it, like its button. In both cases the focus goes back to #guideButton, and aria-expanded is always right.",
    "Keep what already works: #price, the class chosen, and the guide that opens and closes.",
  ],
  starter: 'const colours = [\n  { button: document.querySelector("#natural"), name: "Natural", price: 49 },\n  { button: document.querySelector("#black"), name: "Black", price: 55 },\n  { button: document.querySelector("#blue"), name: "Blue", price: 59 }\n];\nconst price = document.querySelector("#price");\nconst news = document.querySelector("#news");\nconst guideButton = document.querySelector("#guideButton");\nconst guide = document.querySelector("#guide");\nconst close = document.querySelector("#close");\n\nfunction choose(chosen) {\n  for (const colour of colours) {\n    colour.button.classList.toggle("chosen", colour === chosen);\n    colour.button.disabled = colour === chosen;\n  }\n  price.textContent = chosen.name + ": €" + chosen.price;\n}\n\nfor (const colour of colours) {\n  colour.button.addEventListener("click", function () {\n    choose(colour);\n  });\n}\n\nguideButton.addEventListener("click", function () {\n  guide.hidden = !guide.hidden;\n});\n\nclose.addEventListener("click", function () {\n  guide.hidden = true;\n});\n',
  solution: 'const colours = [\n  { button: document.querySelector("#natural"), name: "Natural", price: 49 },\n  { button: document.querySelector("#black"), name: "Black", price: 55 },\n  { button: document.querySelector("#blue"), name: "Blue", price: 59 }\n];\nconst price = document.querySelector("#price");\nconst news = document.querySelector("#news");\nconst guideButton = document.querySelector("#guideButton");\nconst guide = document.querySelector("#guide");\nconst close = document.querySelector("#close");\n\nfunction mark(chosen) {\n  for (const colour of colours) {\n    colour.button.classList.toggle("chosen", colour === chosen);\n    colour.button.setAttribute("aria-pressed", String(colour === chosen));\n  }\n}\n\nfunction choose(chosen) {\n  mark(chosen);\n  price.textContent = chosen.name + ": €" + chosen.price;\n  news.textContent = chosen.name + ": €" + chosen.price;\n}\n\nfor (const colour of colours) {\n  colour.button.addEventListener("click", function () {\n    choose(colour);\n  });\n}\n\nfunction showGuide(open) {\n  guide.hidden = !open;\n  guideButton.setAttribute("aria-expanded", String(open));\n}\n\nfunction leaveGuide() {\n  showGuide(false);\n  guideButton.focus();\n}\n\nguideButton.addEventListener("click", function () {\n  showGuide(guide.hidden);\n});\n\nclose.addEventListener("click", leaveGuide);\n\nguide.addEventListener("keydown", function (event) {\n  if (event.key === "Escape") {\n    leaveGuide();\n  }\n});\n\nmark(null);\n',
  solutionNote: "The first bug is one line: disabled = true on the button that has just been clicked. A disabled button cannot keep the focus, so the browser drops it. mark(null) gives the three buttons aria-pressed=“false” when the page opens: without it, the screen reader does not say that they are choices.",
  hints: [
    "Problem 1: which line of choose() makes a button unable to keep the focus? Remove it. aria-pressed will say what it wanted to say.",
    "Problem 2 also exists before the first click. Put the loop in a function mark(chosen), and call mark(null) at the end of your code.",
    "Problem 4: write one function that hides the guide, updates aria-expanded and calls guideButton.focus(). Use it for the button and for Escape.",
  ],
  checks: { "focus-kept": "The focus stays on the chosen colour", "choice-said": "Each colour says whether it is chosen", "price-said": "The new price is announced", "guide-state": "The size guide says whether it is open", "guide-leaves": "Escape and the button close the guide and give the focus back" },
  skillChecks: { "web.access-audit.apply": ["focus-kept", "choice-said", "price-said", "guide-state", "guide-leaves"] },
  model: {
    load(w) { this.mark(w, null); },
    mark(w, chosen) { for (const [id] of COLOURS) { w[`${id}.pressed`] = id === chosen; w[`${id}.class.chosen`] = id === chosen; } },
    guide(w, open) { w["guide.hidden"] = !open; w["guideButton.expanded"] = open; },
    on({ target, key: pressed }, w) {
      const colour = COLOURS.find(([id]) => id === target);
      if (colour) {
        this.mark(w, target);
        w.price = w.news = `${colour[1]}: €${colour[2]}`;
        focusOn(w, target);
      } else if (target === "guideButton") {
        this.guide(w, w["guide.hidden"]);
        w._focus = target;
      } else if (pressed === "Tab" && w._focus === "guideButton") focusOn(w, "close");
      else if (target === "close" || pressed === "Escape") {
        this.guide(w, false);
        focusOn(w, "guideButton");
      }
    },
  },
  scenarios(r) {
    const ids = COLOURS.map(([id]) => id), focus = ids.map((id) => `${id}.focused`), some = (n) => Array.from({ length: n }, () => click(r.pick(ids)));
    const seen = [...ids.map((id) => `${id}.pressed`), ...ids.map((id) => `${id}.class.chosen`)];
    return [
      { check: "focus-kept", label: "Blue, then black, then black again", see: [...focus, "price"], actions: [click("blue"), click("black"), click("black")] },
      { check: "focus-kept", label: "Another customer", generated: true, see: [...focus, "price"], actions: some(5) },
      { check: "choice-said", label: "The page opens, then two choices", see: seen, actions: [click("natural"), click("blue")] },
      { check: "choice-said", label: "Another customer", generated: true, see: seen, actions: some(5) },
      { check: "price-said", label: "Every colour", see: ["news", "price"], actions: [click("natural"), click("black"), click("blue")] },
      { check: "guide-state", label: "Open, close, open", see: ["guide.hidden", "guideButton.expanded"], actions: [click("guideButton"), click("guideButton"), click("guideButton"), click("close")] },
      { check: "guide-leaves", label: "Close with the button", see: ["guide.hidden", "guideButton.expanded", "guideButton.focused"], actions: [click("guideButton"), click("close")] },
      { check: "guide-leaves", label: "Close with Escape", see: ["guide.hidden", "guideButton.expanded", "guideButton.focused", "close.focused"], actions: [click("guideButton"), key("Tab"), key("Escape")] },
    ];
  },
};

// ---- 7. Project ---------------------------------------------------------

const EMPTY = "Your basket is empty.";
const project = {
  id: "atlas.forms-access-basket",
  kind: "project",
  title: "Harbor & Pine, without a mouse",
  summary: "A complete shop page that works with the keyboard and with a screen reader.",
  skills: ["web.access-disclosure.apply", "web.access-announce.apply", "web.access-focus.apply", "web.access-dialog.apply"],
  document: page("Harbor & Pine", PRODUCTS.map(({ name, price }) => ({ name, price })),
    plain("deliveryButton", "Delivery", { "aria-expanded": "false", "aria-controls": "delivery" }), el("p", { id: "delivery", hidden: "" }, "Free from €130. Otherwise €7."),
    el("h2", {}, "Products"), el("ul", { id: "products", "aria-label": "Products" }),
    el("h2", { id: "title", tabindex: "-1" }, "Your basket"), el("ul", { id: "basket", "aria-label": "Basket" }), line("total", "…"),
    plain("empty", "Empty my basket", { hidden: "" }), dialogNodes("Empty your basket? You cannot undo this."), status("news", "")),
  concept: [
    "This page puts together what you have practised: content that opens, messages, names of buttons, the focus after a line leaves, and a dialog.",
    "The rule that is easiest to forget is about what you do not touch. Adding a product must not draw the list of products again: the button that was clicked would be replaced by a new one, and the focus would be lost.",
    "Before you run the tests, use your page without the mouse. If you do not know where you are after an action, your customer will not know either.",
  ],
  example: "// A plan that works:\n// 1. draw the products once\n// 2. drawBasket(): lines, total, and the empty button\n// 3. add a product: change the data, drawBasket(), then the message\n// 4. remove a line: the same, then the focus\n// 5. the dialog, with one function to close it\n// 6. the delivery button",
  brief: "Harbor & Pine wants a page that every customer can use. Build the products, the basket, the dialog and the messages.",
  tasks: [
    "For each product, add an li to #products: “Oak lamp: €24”, then a button with the text “Add” and the aria-label “Add Oak lamp”.",
    "A click on Add puts the product in the basket, writes “Oak lamp added.” in #news, and leaves the focus on the button. The basket has one line per product, in the order they were first added: “Oak lamp × 2”, then a button with the text “Remove” and the aria-label “Remove Oak lamp”.",
    "#total shows “Total: €48”, or “Your basket is empty.” The button #empty is hidden when the basket is empty.",
    "Remove takes the whole line out and writes “Oak lamp removed.” in #news. The focus goes to the Remove button that takes its place, else to the new last one, else to #title.",
    "#empty shows #confirm with the focus on #keep. #keep or Escape hides it, with the focus back on #empty. #yes empties the basket, hides the dialog, writes “Basket emptied.” in #news and puts the focus on #title.",
    "#deliveryButton shows and hides #delivery, with the right aria-expanded.",
  ],
  starter: `${READ}const list = document.querySelector("#products");\nconst title = document.querySelector("#title");\nconst basketList = document.querySelector("#basket");\nconst total = document.querySelector("#total");\nconst empty = document.querySelector("#empty");\nconst dialog = document.querySelector("#confirm");\nconst keep = document.querySelector("#keep");\nconst yes = document.querySelector("#yes");\nconst news = document.querySelector("#news");\nconst deliveryButton = document.querySelector("#deliveryButton");\nconst delivery = document.querySelector("#delivery");\nlet basket = []; // { product: product, quantity: 1 }\n\n// Your page starts here.\n`,
  solution: `${READ}const list = document.querySelector("#products");\nconst title = document.querySelector("#title");\nconst basketList = document.querySelector("#basket");\nconst total = document.querySelector("#total");\nconst empty = document.querySelector("#empty");\nconst dialog = document.querySelector("#confirm");\nconst keep = document.querySelector("#keep");\nconst yes = document.querySelector("#yes");\nconst news = document.querySelector("#news");\nconst deliveryButton = document.querySelector("#deliveryButton");\nconst delivery = document.querySelector("#delivery");\nlet basket = []; // { product: product, quantity: 1 }\nlet removeButtons = [];\n\nfunction makeButton(text, name, action) {\n  const button = document.createElement("button");\n  button.textContent = text;\n  button.setAttribute("aria-label", text + " " + name);\n  button.addEventListener("click", action);\n  return button;\n}\n\nfunction drawBasket() {\n  basketList.replaceChildren();\n  removeButtons = [];\n  let sum = 0;\n  basket.forEach(function (line, index) {\n    const item = document.createElement("li");\n    const button = makeButton("Remove", line.product.name, function () {\n      remove(index);\n    });\n    item.append(line.product.name + " × " + line.quantity + " ", button);\n    basketList.append(item);\n    removeButtons.push(button);\n    sum = sum + line.product.price * line.quantity;\n  });\n  total.textContent = basket.length === 0 ? "Your basket is empty." : "Total: €" + sum;\n  empty.hidden = basket.length === 0;\n}\n\nfunction add(product) {\n  const line = basket.find((one) => one.product === product);\n  if (line) {\n    line.quantity = line.quantity + 1;\n  } else {\n    basket.push({ product: product, quantity: 1 });\n  }\n  drawBasket();\n  news.textContent = product.name + " added.";\n}\n\nfunction remove(index) {\n  const name = basket[index].product.name;\n  basket.splice(index, 1);\n  drawBasket();\n  news.textContent = name + " removed.";\n  if (basket.length === 0) {\n    title.focus();\n  } else {\n    removeButtons[Math.min(index, basket.length - 1)].focus();\n  }\n}\n\nfor (const product of products) {\n  const item = document.createElement("li");\n  item.append(product.name + ": €" + product.price + " ", makeButton("Add", product.name, function () {\n    add(product);\n  }));\n  list.append(item);\n}\n\nfunction closeDialog() {\n  dialog.hidden = true;\n  empty.focus();\n}\n\nempty.addEventListener("click", function () {\n  dialog.hidden = false;\n  keep.focus();\n});\nkeep.addEventListener("click", closeDialog);\ndialog.addEventListener("keydown", function (event) {\n  if (event.key === "Escape") {\n    closeDialog();\n  }\n});\nyes.addEventListener("click", function () {\n  basket = [];\n  dialog.hidden = true;\n  drawBasket();\n  news.textContent = "Basket emptied.";\n  title.focus();\n});\n\ndeliveryButton.addEventListener("click", function () {\n  delivery.hidden = !delivery.hidden;\n  deliveryButton.setAttribute("aria-expanded", String(!delivery.hidden));\n});\n\ndrawBasket();\n`,
  solutionNote: "The products are drawn once, outside any function that runs again, so the Add buttons keep the focus. drawBasket() never moves the focus: only the action knows where the user should go. makeButton() gives every button its full name, so none can be forgotten.",
  hints: [
    "Draw the products once, with a loop that is not in a function. Only the basket is drawn again.",
    "Keep the Remove buttons in an array when you draw the basket. After a removal, buttons[Math.min(index, basket.length - 1)] is the right one, unless the basket is empty.",
    "When the basket becomes empty, #empty is hidden, so it cannot take the focus. Use title.focus().",
  ],
  checks: { "delivery-state": "The delivery text opens, closes and says it", "add-said": "Adding announces the product and keeps the focus", "basket-right": "Lines, quantities and total are right", "names-clear": "Each button has a full name", "remove-focus": "After Remove, the focus is in the right place", "dialog-works": "The dialog opens, closes and empties the basket" },
  skillChecks: { "web.access-disclosure.apply": ["delivery-state"], "web.access-announce.apply": ["add-said", "basket-right"], "web.access-focus.apply": ["names-clear", "remove-focus"], "web.access-dialog.apply": ["dialog-works"] },
  model: {
    load(w) {
      w._shop = load(w);
      w["products.items"] = w._shop.map(priced).join(" | ");
      this.draw(w, []);
    },
    draw(w, lines) {
      w._lines = lines;
      w["basket.items"] = lines.map((l) => `${l.name} × ${l.quantity}`).join(" | ");
      w.total = lines.length ? `Total: €${lines.reduce((sum, l) => sum + l.price * l.quantity, 0)}` : EMPTY;
      w["empty.hidden"] = !lines.length;
    },
    on({ type, target, key: pressed, item }, w) {
      const lines = w._lines, focus = (id) => { w["basket.within"] = w["products.within"] = null; focusOn(w, id); };
      if (type === "press" && target === "products") {
        const product = w._shop[item - 1], known = lines.some((l) => l.name === product.name);
        this.draw(w, known ? lines.map((l) => (l.name === product.name ? { ...l, quantity: l.quantity + 1 } : l)) : [...lines, { ...product, quantity: 1 }]);
        w.news = `${product.name} added.`;
        w["products.within"] = `Add ${product.name}`;
        w["basket.within"] = null;
      } else if (type === "press") {
        const rest = lines.filter((_, i) => i !== item - 1);
        w.news = `${lines[item - 1].name} removed.`;
        this.draw(w, rest);
        w["products.within"] = null;
        focusAfter(w, rest.map((l) => l.name), item - 1);
      } else if (target === "deliveryButton") {
        w["delivery.hidden"] = !w["delivery.hidden"];
        w["deliveryButton.expanded"] = !w["delivery.hidden"];
      } else if (target === "empty") {
        w["confirm.hidden"] = false;
        focus("keep");
      } else if (target === "keep" || pressed === "Escape") {
        w["confirm.hidden"] = true;
        focus("empty");
      } else if (target === "yes") {
        this.draw(w, []);
        w["confirm.hidden"] = true;
        w.news = "Basket emptied.";
        focus("title");
      } else if (pressed === "Tab") { // the delivery button, then the products
        w._stop = (w._stop ?? -1) + 1;
        w["products.within"] = w._stop ? `Add ${w._shop[w._stop - 1].name}` : null;
      }
    },
  },
  scenarios(r) {
    const add = (item) => press("products", item, "Add"), remove = (item) => press("basket", item, "Remove");
    const shop = (n) => r.products(n).map(({ name, price }) => ({ name, price }));
    const other = shop(5), first = r.int(1, 4), tab = key("Tab");
    const all = ["basket.items", "total", "empty.hidden", "news"], places = ["basket.within", "title.focused"];
    const box = ["confirm.hidden", "keep.focused", "empty.focused", "title.focused", "basket.items", "news"];
    return [
      { check: "delivery-state", label: "Open, close, open", see: ["delivery.hidden", "deliveryButton.expanded"], actions: [click("deliveryButton"), click("deliveryButton"), click("deliveryButton")] },
      { check: "add-said", label: "Add two products", see: ["news", "products.within"], actions: [add(1), add(3)] },
      { check: "add-said", label: "Another shop", generated: true, see: ["news", "products.within"], data: other, actions: [add(first), add(first), add(5)] },
      { check: "basket-right", label: "The basket of Harbor & Pine", see: ["products.items", ...all], actions: [add(3), add(1), add(3), remove(1)] },
      { check: "basket-right", label: "Another shop", generated: true, see: ["products.items", ...all], data: other, actions: [add(5), add(first), add(5), add(5), remove(2), remove(1)] },
      { check: "names-clear", label: "Tab through the products", generated: true, see: ["products.within"], data: shop(3), actions: [tab, tab, tab, tab] },
      { check: "remove-focus", label: "Remove the first line, the last one, then the only one", see: places, actions: [add(1), add(2), add(3), remove(1), remove(2), remove(1)] },
      { check: "remove-focus", label: "Another shop", generated: true, see: places, data: other, actions: [add(1), add(2), add(3), add(4), remove(r.int(1, 3)), remove(r.int(1, 3)), remove(2), remove(1)] },
      { check: "dialog-works", label: "Escape, then keep, then empty", see: box, actions: [add(1), click("empty"), key("Escape"), click("empty"), click("keep"), click("empty"), click("yes")] },
      { check: "dialog-works", label: "Empty, then start again", generated: true, see: [...box, "total"], data: other, actions: [add(first), click("empty"), click("yes"), add(5)] },
    ];
  },
};

// ---- 9. A second page to repair -----------------------------------------

const shownText = (n) => (n === 0 ? "No product shown." : `${n} product${n === 1 ? "" : "s"} shown.`);
const SAVED_START = `${READ}const title = document.querySelector("#title");
const filter = document.querySelector("#filter");
const list = document.querySelector("#saved");
const count = document.querySelector("#count");
const news = document.querySelector("#news");
let onlyStock = false;

function shown() {
  return products.filter((product) => !onlyStock || product.stock > 0);
}

function countText() {
  const n = shown().length;
  if (n === 0) {
    return "No product shown.";
  }
  return n === 1 ? "1 product shown." : n + " products shown.";
}
`;
const saved = {
  id: "atlas.forms-access-saved",
  kind: "activity",
  title: "Repair the saved products",
  summary: "A second page to check without a mouse: small signs, a filter, and lines that leave.",
  skills: ["web.access-audit.apply"],
  document: page("Harbor & Pine", PRODUCTS,
    el("h2", { id: "title", tabindex: "-1" }, "Your saved products"), plain("filter", "In stock only", { "aria-pressed": "false" }),
    line("count", "…"), el("ul", { id: "saved", "aria-label": "Saved products" }), status("news", "")),
  concept: [
    "To check a page, use it once without the mouse, from the first Tab to the last. For each button, ask four questions. What is its name? What is its state? Where am I after the click? What do I hear?",
    "A sign is a drawing. “×” means “remove” for people who see it at the end of a line. A screen reader says something like “times, button”, and says it once for each line. aria-label gives the button a real name, and the sign stays on the screen.",
    "A button that is on or off keeps one name. If the words change from “In stock only” to “Show all”, nobody knows whether they describe what is true now or what a click will do.",
    "Some tools read a page and list its problems. They find a button without a name. They do not find a focus that is lost after a click, or a change that nobody hears: only a person who uses the page finds these.",
  ],
  example: '// The same button, for the eyes only, then for everyone.\nstar.textContent = "☆";\n\nstar.textContent = "☆";\nstar.setAttribute("aria-label", "Save Oak lamp");\nstar.setAttribute("aria-pressed", "false");',
  brief: "Customers keep products in a list on the site of Harbor & Pine. The page works with a mouse, and four customers wrote to the shop. Reproduce each problem with the keyboard, then repair the code.",
  tasks: [
    "“I hear “times, button” four times. Which product is it?” Keep the × on the screen, and name each button “Remove Oak lamp”, with its own product.",
    "“When I remove a product, I start again from the top of the page.” The focus goes to the × that takes its place, or to the new last one. When the list is empty, it goes to #title.",
    "“In stock only becomes Show all. Is it on or off?” Keep the text “In stock only”, and keep aria-pressed right.",
    "“I click, and I hear nothing.” After a click on the filter, write “3 products shown.” in #news. After ×, write “Oak lamp removed. 2 products shown.” When the page opens, #news stays empty.",
    "Keep what works: #count, the lines like “Oak lamp: €24”, and the filter that hides the products sold out.",
  ],
  starter: `${SAVED_START}
function draw() {
  list.replaceChildren();
  shown().forEach((product) => {
    const line = document.createElement("li");
    const button = document.createElement("button");
    button.textContent = "×";
    button.addEventListener("click", () => {
      remove(product);
    });
    line.append(product.name + ": €" + product.price + " ", button);
    list.append(line);
  });
  count.textContent = countText();
}

function remove(product) {
  products.splice(products.indexOf(product), 1);
  draw();
}

filter.addEventListener("click", () => {
  onlyStock = !onlyStock;
  filter.textContent = onlyStock ? "Show all" : "In stock only";
  draw();
});

draw();
`,
  solution: `${SAVED_START}let buttons = [];

function draw() {
  list.replaceChildren();
  buttons = [];
  shown().forEach((product, index) => {
    const line = document.createElement("li");
    const button = document.createElement("button");
    button.textContent = "×";
    button.setAttribute("aria-label", "Remove " + product.name);
    button.addEventListener("click", () => {
      remove(product, index);
    });
    line.append(product.name + ": €" + product.price + " ", button);
    list.append(line);
    buttons.push(button);
  });
  count.textContent = countText();
}

function remove(product, index) {
  products.splice(products.indexOf(product), 1);
  draw();
  news.textContent = product.name + " removed. " + countText();
  if (buttons.length === 0) {
    title.focus();
  } else {
    buttons[Math.min(index, buttons.length - 1)].focus();
  }
}

filter.addEventListener("click", () => {
  onlyStock = !onlyStock;
  filter.setAttribute("aria-pressed", String(onlyStock));
  draw();
  news.textContent = countText();
});

draw();
`,
  solutionNote: "The page looks exactly the same as before: all the repairs are for people who use it another way. The array buttons follows the lines on the screen, not the products: with the filter on, the two are different. In your own work, note each problem as what the customer cannot do, then look for the line of code.",
  hints: [
    "Problem 1 is one line in draw(): button.setAttribute(\"aria-label\", …). The text of the button does not change.",
    "Problem 2: draw() makes new buttons, so the clicked one no longer exists. Keep the new ones in an array, and give remove() the number of the line. buttons[Math.min(index, buttons.length - 1)] is the right one, unless the array is empty.",
    "Problems 3 and 4: in the filter, replace the line that changes the text by setAttribute(\"aria-pressed\", String(onlyStock)). Then write countText() in #news, after draw(). Do not write #news inside draw(): it also runs when the page opens.",
  ],
  checks: { "names-clear": "Each × says which product it removes", "focus-next": "After ×, the focus goes to the line that takes its place", "focus-empty": "In an empty list, the focus goes to the title", "filter-said": "The filter keeps its name and says whether it is on", "change-said": "Each change is announced, and only then" },
  skillChecks: { "web.access-audit.apply": ["names-clear", "focus-next", "focus-empty", "filter-said", "change-said"] },
  model: {
    load(w) { w._all = load(w); w._on = false; this.show(w); },
    show(w) {
      w._shown = w._all.filter((p) => !w._on || p.stock > 0);
      w["saved.items"] = w._shown.map(priced).join(" | ");
      w.count = shownText(w._shown.length);
    },
    on(event, w) {
      if (event.type === "key") { // Tab, from the top of the page: the filter, then the lines
        w._stop = (w._stop ?? -1) + 1;
        const product = w._stop ? w._shown[w._stop - 1] : null;
        w["saved.within"] = product ? `Remove ${product.name}` : null;
      } else if (event.target === "filter") {
        w._on = !w._on;
        w["filter.pressed"] = w._on;
        this.show(w);
        w.news = w.count;
        w["filter.focused"] = true;
        w["saved.within"] = null;
      } else {
        const product = w._shown[event.item - 1];
        w._all = w._all.filter((p) => p !== product);
        this.show(w);
        w.news = `${product.name} removed. ${w.count}`;
        w["saved.within"] = w._shown.length ? `Remove ${w._shown[Math.min(event.item, w._shown.length) - 1].name}` : null;
        w["filter.focused"] = false;
        if (!w._shown.length) focusOn(w, "title");
      }
    },
  },
  scenarios(r) {
    const remove = (n) => press("saved", n, "×"), filter = click("filter"), tab = key("Tab");
    const shop = (n, inStock) => r.products(n).map(({ name, price }, i) => ({ name, price, stock: inStock.includes(i) ? r.int(1, 9) : 0 }));
    const five = shop(5, [0, 2, 3, 4]), at = r.int(2, 3);
    return [
      { check: "names-clear", label: "Tab through the list", see: ["saved.within", "saved.items"], actions: [tab, tab, tab, tab] },
      { check: "names-clear", label: "Another list, with the filter on", generated: true, see: ["saved.within"], data: five, actions: [filter, remove(2), remove(1)] },
      { check: "focus-next", label: "Remove the first line, then the last one", see: ["saved.within", "saved.items"], actions: [remove(1), remove(3)] },
      { check: "focus-next", label: "Remove a line in the middle, with the filter on", generated: true, see: ["saved.within", "saved.items"], data: five, actions: [filter, remove(at), remove(at)] },
      { check: "focus-empty", label: "Remove the only product", generated: true, see: ["title.focused", "saved.items"], data: shop(1, [0]), actions: [remove(1)] },
      { check: "focus-empty", label: "Remove the only product in stock", generated: true, see: ["title.focused", "saved.items", "count"], data: shop(3, [1]), actions: [filter, remove(1)] },
      { check: "filter-said", label: "On, off, on", see: ["filter.pressed", "filter", "saved.items"], actions: [filter, filter, filter] },
      { check: "change-said", label: "The filter, then ×", see: ["news", "count"], actions: [filter, remove(2), filter] },
      { check: "change-said", label: "Another list", generated: true, see: ["news", "count"], data: shop(4, [1]), actions: [remove(1), filter, remove(1), filter] },
    ];
  },
};

export const ACCESS_ITEMS = Object.freeze([questions, results, removal, tabs, menu, dialog, repair, project, saved].map((item, index) => Object.freeze({ ...item, version: 1, number: index + 1, module: 10 })));
