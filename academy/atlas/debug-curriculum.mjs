// ATLAS Module 11 — Debugging: from the complaint to the cause
// (atlas-debug-curriculum@1).
//
// Modules 2, 4 and 5 each repair a page whose bugs are visible. Here the learner
// starts from what a customer says, and learns methods: cut the problem in two,
// compare step by step, look for a common cause, repair without breaking the
// rest. Same engine, page contract, storage and freezing rules as Module 5.
import { FORMS_LIST_CONTRACT } from "./forms-protocol.mjs";
import { click, el, field, line, pick, status, type } from "./forms-page.mjs";

export const DEBUG_POLICY = "atlas-debug-durable@1";
export const DEBUG_SKILLS = Object.freeze({
  "web.debug-isolate.apply": "Find the one item that causes a failure, in few tries",
  "web.debug-trace.apply": "Find the first wrong step and its common cause",
  "web.debug-shared.apply": "Repair data that changes by accident",
  "web.debug-events.apply": "Repair actions that happen more than once",
  "web.debug-cases.apply": "Repair a bug that only some customers see",
  "web.debug-repair.apply": "Repair a program from complaints without breaking its rules",
});

const page = (title, ...content) => ({ contract: FORMS_LIST_CONTRACT, nodes: [el("main", {}, el("h1", {}, title), ...content)] });
const list = (id, label) => el("ul", { id, "aria-label": label });
const plain = (id, text) => el("button", { id, type: "button" }, text);
const show = (w, id, lines) => { w[`${id}.items`] = lines.join(" | "); };
const press = (target, item, name) => ({ type: "press", target, value: { item, button: name } });
const js = (value) => JSON.stringify(value);

// ---- 1. Cut the problem in two -------------------------------------------

// The old export fails for one order. Its rule is a calculation that says
// nothing to a reader, so trying is the only way to know.
const oldCode = (order) => (order * 7919) % 1009;
const range = (from, count) => Array.from({ length: count }, (_, i) => from + i);
const mostTries = (count) => (count < 2 ? 2 : 2 * Math.ceil(Math.log2(count)) + 2);

const guilty = {
  id: "atlas.forms-debug-guilty",
  kind: "activity",
  title: "Find the one that breaks everything",
  summary: "One order out of a hundred stops the export. Find it without trying them all.",
  skills: ["web.debug-isolate.apply"],
  document: page("Export of the night", line("answer", "Nothing found yet.", { role: "status" }), line("tries", "…")),
  given: { orders: range(1001, 100), guilty: 1078 },
  harness: ({ orders, guilty: one }) => `var shopTries;
function nightOrders() { return ${js(orders)}; }
function exportOrders(list) {
  shopTries = (shopTries || 0) + 1;
  for (const order of list) {
    if ((order * 7919) % 1009 === ${one === null ? -1 : oldCode(one)}) { throw Error("Export stopped"); }
  }
  return list.length;
}
document.querySelector("#tries").textContent = (shopTries || 0) > ${mostTries(orders.length)} ? "Too many tries" : "Few enough tries";`,
  concept: [
    "“It does not work” is not yet a problem you can solve. First make it fail again yourself. Then make it smaller: the smallest list that still fails tells you where to look.",
    "Trying items one by one is slow. Cut the list in two and try the first half. If it fails, the problem is there. If it works, the problem is in the other half. Each try removes half of the list: 100, 50, 25, 13, 7, 4, 2, 1.",
    "The same method finds which change broke a program, which line of a file is wrong or which setting causes a problem. Programmers call it bisection.",
  ],
  example: 'function works(list) {\n  try {\n    printLabels(list);\n    return true;\n  } catch (error) {\n    return false;\n  }\n}\n\nconst firstHalf = labels.slice(0, 4);\nconst secondHalf = labels.slice(4);\nconsole.log(works(firstHalf), works(secondHalf));',
  brief: "Every night, the shop exports its orders. Since yesterday the export stops with one message: Export stopped. One order is the cause, and nobody understands the old export code. Find the order.",
  tasks: [
    "nightOrders() gives the numbers of the orders. exportOrders(list) exports a list. It stops with an error if the guilty order is in the list. Never more than one order is guilty.",
    "Write in #answer: Order 1078 stops the export.",
    "If the whole list can be exported, write: The export works.",
    "Each export takes a minute, so use few tries: at most 16 for 100 orders. The page counts them in #tries.",
  ],
  starter: 'const answer = document.querySelector("#answer");\nconst orders = nightOrders();\n\nfunction works(list) {\n  // Export the list. Return true if it worked and false if it stopped.\n}\n\nconsole.log("Orders to check:", orders.length);\n',
  solution: 'const answer = document.querySelector("#answer");\nconst orders = nightOrders();\n\nfunction works(list) {\n  try {\n    exportOrders(list);\n    return true;\n  } catch (error) {\n    return false;\n  }\n}\n\nfunction findGuilty(list) {\n  let suspects = list;\n  while (suspects.length > 1) {\n    const middle = Math.floor(suspects.length / 2);\n    const firstHalf = suspects.slice(0, middle);\n    suspects = works(firstHalf) ? suspects.slice(middle) : firstHalf;\n  }\n  return suspects[0];\n}\n\nif (works(orders)) {\n  answer.textContent = "The export works.";\n} else {\n  answer.textContent = "Order " + findGuilty(orders) + " stops the export.";\n}\n',
  solutionNote: "The whole list is tried first: without a failure, there is nothing to look for. Then eight tries are enough for 100 orders, and twenty would be enough for a million. When the first half works, there is no need to try the second one: the problem has to be there.",
  hints: [
    "Write works(list) first, with try and catch. Check it with console.log(works(orders), works([])).",
    "Keep a variable suspects with the orders that can still be guilty. While it holds more than one, try its first half: suspects.slice(0, middle).",
    "If the first half works, the guilty order is in suspects.slice(middle). If it stops, it is in the first half. Never try the second half: you already know.",
  ],
  checks: { "guilty-found": "The guilty order is found", "few-tries": "It is found in few tries", "nothing-guilty": "A list that works is not accused" },
  skillChecks: { "web.debug-isolate.apply": ["guilty-found", "few-tries", "nothing-guilty"] },
  model: {
    load(w, { guilty: one }) {
      w.answer = one === null ? "The export works." : `Order ${one} stops the export.`;
      w.tries = "Few enough tries";
    },
    on() {},
  },
  scenarios(r) {
    const night = (count, at) => { const from = r.int(1000, 8000), orders = range(from, count); return { orders, guilty: at === null ? null : orders[at] }; };
    const file = (check, label, given, see = ["answer"], generated = false) => ({ check, label, given, see, generated, actions: [] });
    return [
      file("guilty-found", "Order 1078, among 100", { orders: range(1001, 100), guilty: 1078 }),
      file("guilty-found", "The first and only order", { orders: [2040], guilty: 2040 }),
      file("guilty-found", "The last of three", { orders: [310, 311, 312], guilty: 312 }),
      file("guilty-found", "Another night", night(r.int(20, 90), r.int(0, 19)), ["answer"], true),
      file("few-tries", "The last of 100 orders", { orders: range(1001, 100), guilty: 1100 }, ["answer", "tries"]),
      file("few-tries", "A long night", night(r.int(200, 300), r.int(120, 199)), ["answer", "tries"], true),
      file("nothing-guilty", "Fifty good orders", { orders: range(500, 50), guilty: null }, ["answer", "tries"]),
      file("nothing-guilty", "A night without orders", { orders: [], guilty: null }),
    ];
  },
};

// ---- 2. The first wrong step ----------------------------------------------

const KINDS = ["sale", "return", "delivery"];
const effect = ({ kind, quantity }) => (kind === "sale" ? -quantity : quantity);
// Writes the stock like the shop does. wrong() gives the change of a line with a
// bug, and null for the others.
function journal(start, moves, wrong) {
  let stock = start;
  return { start, lines: moves.map(([kind, quantity], i) => {
    stock += wrong(kind, i) ?? effect({ kind, quantity });
    return { kind, quantity, stock };
  }) };
}
const mistakes = ({ start, lines }) => lines
  .map((entry, i) => ({ ...entry, number: i + 1, expected: (i ? lines[i - 1].stock : start) + effect(entry) }))
  .filter((entry) => entry.stock !== entry.expected);

const trace = {
  id: "atlas.forms-debug-trace",
  kind: "activity",
  title: "Where does it start to go wrong?",
  summary: "The stock is wrong at the end of the day. Find the first wrong line and what the mistakes share.",
  skills: ["web.debug-trace.apply"],
  document: page("Stock of the oak lamps", line("first", "…", { role: "status" }), line("cause", "…")),
  given: journal(20, [["sale", 3], ["delivery", 10], ["return", 2], ["sale", 1], ["return", 1]], (kind, i) => (kind === "return" ? (i === 2 ? -2 : -1) : null)),
  harness: (given) => `function stockJournal() { return ${js(given)}; }`,
  concept: [
    "A wrong total at the end says that something happened, not where. Follow the calculation from the beginning, and compare each step with what it should be. The first difference is the interesting one.",
    "After the first mistake, every later total is wrong too, even when the code that wrote it is right. So compare each line with the line just before it, as it was written, not with your own total since the morning.",
    "Then ask what the wrong lines have in common. One cause often explains them all. If only the returns are wrong, look at the code of the returns and nowhere else.",
  ],
  example: 'const steps = [10, 12, 14, 15, 17];\n\n// Each step should add 2.\nfor (let i = 1; i < steps.length; i = i + 1) {\n  if (steps[i] !== steps[i - 1] + 2) {\n    console.log("Step " + i + ": " + steps[i]);\n  }\n}\n// Step 3: 15\n// 17 is right: 15 + 2.',
  brief: "In the evening, the computer says 23 oak lamps and the shelf holds 29. The computer keeps a journal of the day. Write the page that shows where it went wrong.",
  tasks: [
    "stockJournal() gives { start: 20, lines: [{ kind: \"sale\", quantity: 3, stock: 17 }, … ] }. start is the stock in the morning. stock is the number written after each line.",
    "A sale takes its quantity away. A return or a delivery adds it. A line is a mistake when its stock is not the stock written just before, plus or minus its quantity.",
    "In #first, describe the first mistake, with its line number starting at 1: Line 3 (return): 25 written, 29 expected.",
    "In #cause: if all the mistakes are of the same kind, write All mistakes: return. If not, write Several kinds of mistakes.",
    "Without a mistake, write No mistake. in #first and Nothing to repair. in #cause.",
  ],
  starter: 'const first = document.querySelector("#first");\nconst cause = document.querySelector("#cause");\nconst journal = stockJournal();\n\nlet before = journal.start;\nfor (const line of journal.lines) {\n  // What should the stock be after this line?\n  console.log(before, line.kind, line.quantity, line.stock);\n}\n',
  solution: 'const first = document.querySelector("#first");\nconst cause = document.querySelector("#cause");\nconst journal = stockJournal();\n\nconst kinds = [];\nlet message = "No mistake.";\nlet before = journal.start;\nlet number = 0;\n\nfor (const line of journal.lines) {\n  number = number + 1;\n  const expected = line.kind === "sale" ? before - line.quantity : before + line.quantity;\n  if (line.stock !== expected) {\n    if (kinds.length === 0) {\n      message = "Line " + number + " (" + line.kind + "): " + line.stock + " written, " + expected + " expected.";\n    }\n    if (kinds.indexOf(line.kind) === -1) {\n      kinds.push(line.kind);\n    }\n  }\n  before = line.stock;\n}\n\nfirst.textContent = message;\nif (kinds.length === 0) {\n  cause.textContent = "Nothing to repair.";\n} else if (kinds.length === 1) {\n  cause.textContent = "All mistakes: " + kinds[0];\n} else {\n  cause.textContent = "Several kinds of mistakes.";\n}\n',
  solutionNote: "before = line.stock is the important line: it starts again from what was written. With before = expected, one mistake would make all the following lines look wrong, and the common cause would disappear.",
  hints: [
    "Calculate expected for each line and log it next to line.stock. In the example of the page, which lines are different?",
    "At the end of each turn, prepare the next one: before = line.stock;",
    "Keep the kinds of the wrong lines in an array, each kind only once. Its length gives the text of #cause.",
  ],
  checks: { "first-mistake": "The first mistake is described", "later-lines": "Right lines after a mistake are not accused", "common-cause": "The common cause is found", "clean-journal": "A right journal is not accused" },
  skillChecks: { "web.debug-trace.apply": ["first-mistake", "later-lines", "common-cause", "clean-journal"] },
  model: {
    load(w, given) {
      const wrong = mistakes(given), kinds = new Set(wrong.map((entry) => entry.kind));
      w.first = wrong.length ? `Line ${wrong[0].number} (${wrong[0].kind}): ${wrong[0].stock} written, ${wrong[0].expected} expected.` : "No mistake.";
      w.cause = !wrong.length ? "Nothing to repair." : kinds.size === 1 ? `All mistakes: ${wrong[0].kind}` : "Several kinds of mistakes.";
    },
    on() {},
  },
  scenarios(r) {
    const moves = (count) => Array.from({ length: count }, (_, i) => [KINDS[i % 3], r.int(1, 6)]).map((move) => [r.int(0, 1e6), move]).sort((a, b) => a[0] - b[0]).map(([, move]) => move);
    const kind = r.pick(KINDS), some = moves(9), day = r.int(40, 90);
    const off = (n) => (k, i) => (i === n ? effect({ kind: k, quantity: some[i][1] }) + 1 : null);
    const at = r.int(2, 5);
    const other = some.findIndex(([k], i) => i > at && k !== some[at][0]);
    const both = ["first", "cause"];
    const file = (check, label, given, see = both, generated = false) => ({ check, label, given, see, generated, actions: [] });
    return [
      file("first-mistake", "The journal of the page", this.given, ["first"]),
      file("first-mistake", "The very first line", journal(5, [["delivery", 4], ["sale", 2]], (_, i) => (i === 0 ? 5 : null)), ["first"]),
      file("first-mistake", "Another day", journal(day, some, off(at)), ["first"], true),
      file("later-lines", "One mistake, then right lines", journal(12, [["sale", 2], ["return", 1], ["sale", 4], ["delivery", 6]], (_, i) => (i === 1 ? 2 : null))),
      file("common-cause", "One kind is always wrong", journal(day, some, (k, i) => (k === kind ? -effect({ kind: k, quantity: some[i][1] }) : null)), both, true),
      file("common-cause", "Two kinds are wrong", journal(day, some, (k, i) => (i === at || i === other ? effect({ kind: k, quantity: some[i][1] }) + 1 : null)), both, true),
      file("clean-journal", "A day without a mistake", journal(day, some, () => null), both, true),
      file("clean-journal", "A day without a sale", { start: 7, lines: [] }),
    ];
  },
};

// ---- 3. Shared data --------------------------------------------------------

const PRICES = [{ name: "Oak lamp", price: 24 }, { name: "Oak box", price: 12 }, { name: "Harbor table", price: 120 }, { name: "Pine shelf", price: 35 }];

const shared = {
  id: "atlas.forms-debug-shared",
  kind: "activity",
  title: "The data that changes by itself",
  summary: "The prices go down at every click and the shop's order is lost. Find out who changes the data.",
  skills: ["web.debug-shared.apply"],
  document: page("Price list", plain("shop", "Shop order"), plain("cheap", "Cheapest first"), plain("offer", "Show 10% off"), plain("normal", "Normal prices"), list("prices", "Prices")),
  given: PRICES,
  harness: (products) => `function readProducts() { return ${js(products)}; }`,
  concept: [
    "const copy = products; does not copy anything. It gives a second name to the same array. A change made with one name is visible with the other.",
    "Some methods change the array itself: sort, push, splice, reverse. Others give a new one and leave the first alone: slice, filter, map, concat. products.slice() is a simple way to copy an array before you sort it.",
    "slice copies the array, not the objects inside. Both arrays still hold the same products, so changing product.price changes it everywhere. Give a new object instead, or calculate the value when you show it.",
    "To find who changes the data, show it before and after each step: console.log(JSON.stringify(products)).",
  ],
  example: 'const visits = [30, 10, 20];\nconst same = visits;\nconst copy = visits.slice();\n\nsame.sort(function (a, b) { return a - b; });\nconsole.log(visits.join(" ")); // 10 20 30: changed\nconsole.log(copy.join(" "));   // 30 10 20: safe',
  brief: "The shop's owner writes: “I click Cheapest first, then Shop order, and my order does not come back. And each click on Show 10% off lowers the prices a little more. I am losing money.”",
  tasks: [
    "Shop order shows the products in the order of the shop, always the same one. Cheapest first shows them from the lowest price to the highest.",
    "Show 10% off shows each price with 10% off, even after several clicks. Normal prices shows the real prices again.",
    "The two choices are separate: changing the order keeps the offer, and changing the offer keeps the order.",
    "Each line is NAME: €PRICE, with two decimals, as now: Oak lamp: €24.00",
  ],
  starter: 'const list = document.querySelector("#prices");\nlet products = readProducts();\nconst shopOrder = products;\n\nfunction draw() {\n  list.replaceChildren();\n  for (const product of products) {\n    const line = document.createElement("li");\n    line.textContent = product.name + ": €" + product.price.toFixed(2);\n    list.append(line);\n  }\n}\n\nfunction onClick(id, action) {\n  document.querySelector(id).addEventListener("click", function () {\n    action();\n    draw();\n  });\n}\n\nonClick("#cheap", function () {\n  products.sort(function (a, b) { return a.price - b.price; });\n});\nonClick("#shop", function () {\n  products = shopOrder;\n});\nonClick("#offer", function () {\n  for (const product of products) {\n    product.price = product.price * 0.9;\n  }\n});\nonClick("#normal", function () {\n  products = shopOrder;\n});\n\ndraw();\n',
  solution: 'const list = document.querySelector("#prices");\nconst products = readProducts();\nlet cheapestFirst = false;\nlet offer = false;\n\nfunction draw() {\n  const shown = products.slice();\n  if (cheapestFirst) {\n    shown.sort(function (a, b) { return a.price - b.price; });\n  }\n  list.replaceChildren();\n  for (const product of shown) {\n    const price = offer ? product.price * 0.9 : product.price;\n    const line = document.createElement("li");\n    line.textContent = product.name + ": €" + price.toFixed(2);\n    list.append(line);\n  }\n}\n\nfunction onClick(id, action) {\n  document.querySelector(id).addEventListener("click", function () {\n    action();\n    draw();\n  });\n}\n\nonClick("#cheap", function () {\n  cheapestFirst = true;\n});\nonClick("#shop", function () {\n  cheapestFirst = false;\n});\nonClick("#offer", function () {\n  offer = true;\n});\nonClick("#normal", function () {\n  offer = false;\n});\n\ndraw();\n',
  solutionNote: "The shop's data never changes any more. The page remembers only two choices, cheapestFirst and offer, and calculates what to show from them. No click can damage the prices, whatever the order of the clicks.",
  hints: [
    "Click Cheapest first, then log shopOrder. Was it a copy, or another name for the same array?",
    "Which line changes the price of a product for ever? Calculate the price in draw() instead.",
    "Keep two variables: let cheapestFirst = false; and let offer = false; The buttons change only these, and draw() starts each time from products.slice().",
  ],
  checks: { "order-back": "The shop's order comes back", "offer-once": "The offer is applied only once, then removed", "separate-choices": "Order and offer do not disturb each other" },
  skillChecks: { "web.debug-shared.apply": ["order-back", "offer-once", "separate-choices"] },
  model: {
    load(w, products) { w.data = products; w.cheap = false; w.off = false; this.refresh(w); },
    refresh(w) {
      const rows = w.cheap ? [...w.data].sort((a, b) => a.price - b.price) : w.data;
      show(w, "prices", rows.map((p) => `${p.name}: €${(w.off ? p.price * 0.9 : p.price).toFixed(2)}`));
    },
    on({ target }, w) {
      if (target === "cheap" || target === "shop") w.cheap = target === "cheap";
      if (target === "offer" || target === "normal") w.off = target === "offer";
      this.refresh(w);
    },
  },
  scenarios(r) {
    const see = ["prices.items"];
    const products = r.products(4).map(({ name, price }) => ({ name, price }));
    // A list already sorted would make a lost order invisible.
    const other = products[0].price < products[1].price ? [products[1], products[0], ...products.slice(2)] : products;
    const clicks = (check, label, ids, given = PRICES) => ({ check, label, given, see, generated: given === other, actions: ids.map(click) });
    return [
      clicks("order-back", "Cheapest first, then the shop's order", ["cheap", "shop"]),
      clicks("order-back", "Another shop, twice", ["cheap", "shop", "cheap", "shop"], other),
      clicks("offer-once", "Three clicks on the offer", ["offer", "offer", "offer"]),
      clicks("offer-once", "The offer, then normal prices", ["offer", "normal", "offer", "normal"], other),
      clicks("separate-choices", "Offer, cheapest first, then normal prices", ["offer", "cheap", "normal", "shop"]),
      clicks("separate-choices", "All the buttons in another shop", ["cheap", "offer", "shop", "cheap", "normal", "shop"], other),
    ];
  },
};

// ---- 4. Actions that happen twice -------------------------------------------

const ORDER_MAX = 10;

const twice = {
  id: "atlas.forms-debug-twice",
  kind: "activity",
  title: "One click, two orders",
  summary: "A customer clicks once and orders twice. Find out how many functions answer the click.",
  skills: ["web.debug-events.apply"],
  document: page("Oak lamp", line("quantity", "…"), plain("less", "One less"), plain("more", "One more"), line("total", "…", { role: "status" }), plain("send", "Order"), list("orders", "Orders sent")),
  given: 24,
  harness: (price) => `function lampPrice() { return ${price}; }`,
  concept: [
    "addEventListener adds one more function. It does not replace the one before. If you call it again for the same button, one click runs both functions, then three, then four.",
    "This often happens when addEventListener stands inside a function that draws the page, because that function runs many times. Attach the buttons once, outside, and let the drawing function only draw.",
    "A value calculated once does not follow. const total = quantity * price; keeps the first result for ever, even when quantity changes. Calculate it again each time you draw.",
    "To see it, log a word at the start of the function and click once. If the word appears twice, the function was attached twice.",
  ],
  example: 'const bell = document.querySelector("#bell");\n\nfunction draw() {\n  // Wrong: one more function at each drawing.\n  bell.addEventListener("click", ring);\n}\n\n// Right: once, when the page opens.\nbell.addEventListener("click", ring);',
  brief: "Three messages this morning. “The button goes from 2 to 4.” “The total never changes.” “I clicked Order once and received two parcels.” All three come from the same page.",
  tasks: [
    "The page opens with Quantity: 1. One click on One more adds exactly 1, up to 10. One click on One less takes exactly 1 away, down to 1.",
    "Total always follows the quantity: Total: €48 for two lamps at €24. lampPrice() gives the price of one lamp.",
    "One click on Order adds one line in #orders, with the quantity: 2 lamps ordered, or 1 lamp ordered. Then the quantity goes back to 1.",
  ],
  starter: 'const quantityLine = document.querySelector("#quantity");\nconst totalLine = document.querySelector("#total");\nconst orders = document.querySelector("#orders");\nconst price = lampPrice();\nlet quantity = 1;\nconst total = quantity * price;\n\nfunction change(step) {\n  const next = quantity + step;\n  if (next >= 1 && next <= 10) {\n    quantity = next;\n  }\n  draw();\n}\n\nfunction send() {\n  const line = document.createElement("li");\n  line.textContent = quantity + (quantity === 1 ? " lamp" : " lamps") + " ordered";\n  orders.append(line);\n  quantity = 1;\n  draw();\n}\n\nfunction draw() {\n  quantityLine.textContent = "Quantity: " + quantity;\n  totalLine.textContent = "Total: €" + total;\n  document.querySelector("#more").addEventListener("click", function () { change(1); });\n  document.querySelector("#less").addEventListener("click", function () { change(-1); });\n  document.querySelector("#send").addEventListener("click", function () { send(); });\n}\n\ndraw();\n',
  solution: 'const quantityLine = document.querySelector("#quantity");\nconst totalLine = document.querySelector("#total");\nconst orders = document.querySelector("#orders");\nconst price = lampPrice();\nlet quantity = 1;\n\nfunction change(step) {\n  const next = quantity + step;\n  if (next >= 1 && next <= 10) {\n    quantity = next;\n  }\n  draw();\n}\n\nfunction send() {\n  const line = document.createElement("li");\n  line.textContent = quantity + (quantity === 1 ? " lamp" : " lamps") + " ordered";\n  orders.append(line);\n  quantity = 1;\n  draw();\n}\n\nfunction draw() {\n  quantityLine.textContent = "Quantity: " + quantity;\n  totalLine.textContent = "Total: €" + quantity * price;\n}\n\ndocument.querySelector("#more").addEventListener("click", function () { change(1); });\ndocument.querySelector("#less").addEventListener("click", function () { change(-1); });\ndocument.querySelector("#send").addEventListener("click", function () { send(); });\n\ndraw();\n',
  solutionNote: "Three complaints, two causes. The buttons are now attached once, after the functions, and draw() only draws. The total is calculated at each drawing. change() and send() were right: they were simply called too often.",
  hints: [
    "Add console.log(\"change\"); in change(), then click One more three times. How many words appear at each click?",
    "Which function runs after every click? Everything in it is done again each time, addEventListener included.",
    "Move the three addEventListener lines out of draw(), to the end of the program. Then look at the line const total = …: when does it run?",
  ],
  checks: { "one-step": "One click changes the quantity by one", "total-follows": "The total follows the quantity", "one-order": "One click sends one order" },
  skillChecks: { "web.debug-events.apply": ["one-step", "total-follows", "one-order"] },
  model: {
    load(w, price) { w.price = price; w.n = 1; w.sent = []; this.refresh(w); },
    refresh(w) { w.quantity = `Quantity: ${w.n}`; w.total = `Total: €${w.n * w.price}`; show(w, "orders", w.sent); },
    on({ target }, w) {
      if (target === "more") w.n = Math.min(ORDER_MAX, w.n + 1);
      if (target === "less") w.n = Math.max(1, w.n - 1);
      if (target === "send") { w.sent = [...w.sent, `${w.n} ${w.n === 1 ? "lamp" : "lamps"} ordered`]; w.n = 1; }
      this.refresh(w);
    },
  },
  scenarios(r) {
    const price = r.int(11, 60), up = r.int(2, 4), down = r.int(1, up - 1);
    const all = (...steps) => steps.flatMap(([id, times]) => Array.from({ length: times }, () => click(id)));
    return [
      { check: "one-step", label: "More, more, more, less", see: ["quantity"], given: 24, actions: all(["more", 3], ["less", 1]) },
      { check: "one-step", label: "Up to 10, and not further", see: ["quantity"], given: 24, actions: all(["more", 10], ["less", 1]) },
      { check: "one-step", label: "Other clicks", generated: true, see: ["quantity"], given: price, actions: all(["less", 1], ["more", up], ["less", down], ["more", 1]) },
      { check: "total-follows", label: "Three lamps, then two", see: ["quantity", "total"], given: 24, actions: all(["more", 2], ["less", 1]) },
      { check: "total-follows", label: "Another price", generated: true, see: ["quantity", "total"], given: price, actions: all(["more", up], ["less", down]) },
      { check: "one-order", label: "Order two lamps, then one", see: ["orders.items", "quantity"], given: 24, actions: all(["more", 1], ["send", 1], ["send", 1]) },
      { check: "one-order", label: "Several orders", generated: true, see: ["orders.items", "quantity"], given: price, actions: all(["more", up], ["send", 1], ["more", down], ["send", 1]) },
    ];
  },
};

// ---- 5. Only some customers -------------------------------------------------

const PEOPLE = [
  { name: "Ada Lund", email: "ada@example.com", orders: [42, 18, 60] },
  { name: "Noor Haddad", email: "Noor@Example.com", orders: [35] },
  { name: "Emil Berg", email: "emil@example.com", orders: null },
];
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

const cases = {
  id: "atlas.forms-debug-cases",
  kind: "activity",
  title: "It works for me",
  summary: "The search works for the developer and fails for some customers. Find what is different about them.",
  skills: ["web.debug-cases.apply"],
  document: page("Find my orders", field("Your email", "email", { type: "text" }), plain("find", "Find"), line("answer", "", { role: "status" })),
  given: PEOPLE,
  harness: (people) => `function readCustomers() { return ${js(people)}; }`,
  concept: [
    "“It works for me” means: it works with my data. When only some people see a bug, look for what is different about them: a capital letter, a space, an empty list, a missing value, a very long name.",
    "Repair the cause, not the example. If you add a line for one customer, the next one will write to you. Ask which rule was forgotten.",
    "A repair can break what worked. After each change, try again the cases that were right before. If you accept a text that is only part of an address, one customer can see the orders of another one.",
    "An answer from the previous search is a wrong answer. Each search must always write something.",
  ],
  example: 'const typed = "  Oak Lamp ";\nconsole.log(typed === "oak lamp"); // false\nconsole.log(typed.trim().toLowerCase() === "oak lamp"); // true\n\nconst tags = null;\nconsole.log(tags === null ? 0 : tags.length); // 0',
  brief: "The page works very well for Ada, who tests it. Noor's address is refused. Emil has not ordered yet, and his search does nothing. A visitor who typed a wrong address still saw Ada's answer.",
  tasks: [
    "readCustomers() gives the customers. Some have never ordered: their orders are null or an empty list.",
    "Capital letters, and spaces before or after, make no difference, in the field as in the shop's file. Apart from that, the whole address must be the same.",
    "Find writes in #answer: Ada Lund: 3 orders. For one order: Noor Haddad: 1 order. For none: Emil Berg: 0 orders.",
    "For an address that is not in the file, or an empty field, write: No customer with this address.",
  ],
  starter: 'const email = document.querySelector("#email");\nconst answer = document.querySelector("#answer");\n\ndocument.querySelector("#find").addEventListener("click", function () {\n  for (const customer of readCustomers()) {\n    if (customer.email === email.value) {\n      answer.textContent = customer.name + ": " + customer.orders.length + " orders";\n    }\n  }\n});\n',
  solution: 'const email = document.querySelector("#email");\nconst answer = document.querySelector("#answer");\n\nfunction clean(text) {\n  return text.trim().toLowerCase();\n}\n\nfunction describe(customer) {\n  const count = customer.orders === null ? 0 : customer.orders.length;\n  return customer.name + ": " + count + (count === 1 ? " order" : " orders");\n}\n\ndocument.querySelector("#find").addEventListener("click", function () {\n  answer.textContent = "No customer with this address.";\n  for (const customer of readCustomers()) {\n    if (clean(customer.email) === clean(email.value)) {\n      answer.textContent = describe(customer);\n    }\n  }\n});\n',
  solutionNote: "clean() is used on both sides: the capital letters can be in the field or in the file. The answer for an unknown address is written first, then replaced if a customer is found, so an old answer can never stay on the page.",
  hints: [
    "Type Emil's address and look at the error: orders is null, and null has no length.",
    "Log email.value and customer.email for Noor. What is different? Repair both sides in the same way.",
    "Write No customer with this address. before the loop. The loop replaces it when it finds someone.",
  ],
  checks: { "same-address": "Capitals and spaces make no difference", "never-ordered": "Customers without orders get an answer", "nobody-else": "A wrong address never shows someone else" },
  skillChecks: { "web.debug-cases.apply": ["same-address", "never-ordered", "nobody-else"] },
  model: {
    load(w, people) { w.people = people; },
    on({ target }, w) {
      if (target !== "find") return;
      const who = w.people.find((p) => same(p.email, w["email.value"])), n = who?.orders?.length ?? 0;
      w.answer = who ? `${who.name}: ${n} ${n === 1 ? "order" : "orders"}` : "No customer with this address.";
    },
  },
  scenarios(r) {
    const see = ["answer"];
    const find = (...texts) => texts.flatMap((text) => [type("email", text), click("find")]);
    const [a, b, c] = r.people(3);
    const shout = (text) => r.pick([text.toUpperCase(), text[0].toUpperCase() + text.slice(1), `  ${text}`, `${text} `]);
    const people = [{ ...a, email: ` ${a.email.toUpperCase()}`, orders: [r.int(10, 90)] }, { ...b, orders: r.pick([null, []]) }, { ...c, orders: Array.from({ length: r.int(2, 5) }, () => r.int(10, 90)) }];
    return [
      { check: "same-address", label: "Noor, then Ada in capitals", see, given: PEOPLE, actions: find("noor@example.com", "ADA@EXAMPLE.COM", " Ada@example.com  ") },
      { check: "same-address", label: "Other customers", generated: true, see, given: people, actions: find(a.email, shout(c.email), c.email) },
      { check: "never-ordered", label: "Emil, who never ordered", see, given: PEOPLE, actions: find("emil@example.com", "noor@example.com") },
      { check: "never-ordered", label: "Another file", generated: true, see, given: [people[1], { ...c, orders: [] }, people[0]], actions: find(b.email, c.email, a.email) },
      { check: "nobody-else", label: "A wrong address after a right one", see, given: PEOPLE, actions: find("ada@example.com", "ida@example.com", "ada@example.com", "") },
      { check: "nobody-else", label: "Addresses that look alike", see, given: [{ name: "Nada Rossi", email: "nada@example.com", orders: [12, 9] }, { name: "Ada Lund", email: "ada@example.com", orders: [42, 15, 20] }], actions: find("ada@example.com", "nada@example.com", "ada@example.co", "example.com") },
      { check: "nobody-else", label: "Parts of an address", generated: true, see, given: people, actions: find(c.email, c.email.slice(1), c.email.slice(0, -1)) },
    ];
  },
};

// ---- 6. Project --------------------------------------------------------------

const CODE = "WELCOME";
const SHELF = [["Oak lamp", 24], ["Oak box", 12], ["Pine shelf", 35]];
const FREE_FROM = 50;

const monday = {
  id: "atlas.forms-debug-monday",
  kind: "project",
  title: "The Monday list",
  summary: "Four complaints, a page that runs without any error, and one bug that nobody has reported.",
  skills: ["web.debug-repair.apply"],
  document: page("Your basket",
    el("div", { class: "field" }, el("label", { for: "product" }, "Product"), el("select", { id: "product" }, ...SHELF.map(([name]) => el("option", { value: name }, name)))),
    field("Quantity", "quantity", { type: "number", value: "1", min: "1" }), plain("add", "Add"),
    field("Code", "code", { type: "text" }), plain("apply", "Use the code"),
    list("basket", "Basket"), line("delivery", "…"), line("total", "…", { role: "status" }), plain("send", "Order")),
  given: { shelf: SHELF },
  harness: ({ shelf }) => `function priceOf(name) { return ${js(Object.fromEntries(shelf))}[name]; }`,
  concept: [
    "A real list of complaints mixes everything: the same bug told twice, two bugs told as one, and what nobody noticed. Read it, then read the rules of the page. The rules say what is right, not the complaints.",
    "For each complaint: make it happen, find the line, change one thing, try again. Then try everything that worked before. Two changes at the same time, and you no longer know which one helped.",
    "When all the complaints are repaired, continue. Check each rule of the page with its limits: an empty basket, exactly €50, the same product twice. The bug that nobody reported is often there.",
  ],
  example: "// A list that helps:\n// 1. What the customer did, exactly\n// 2. What the page showed\n// 3. What the rule says\n// 4. The line responsible\n// 5. What I tried after the repair",
  brief: "Monday, 9:00. Four messages wait. “I added 2 lamps, then 3 more. My basket says 3.” “My basket is exactly €50 and I must pay delivery.” “I clicked twice on Use the code and paid almost nothing.” “I removed the boxes and the shelf left with them.” The page never shows an error. The customers are right about four rules. One more is broken, and nobody wrote about it.",
  tasks: [
    "Add puts the quantity of the chosen product in the basket, one line per product: Oak lamp x2: €48, followed by the button Remove Oak lamp. If the product is already there, its line gets the two quantities together.",
    "Remove takes away that line and no other.",
    "Delivery costs €5 when the products cost less than €50, before the code. From €50, it is free. An empty basket pays no delivery. The line is Delivery: €5 or Delivery: €0.",
    "The code WELCOME takes 10% off the products, once, however many times it is used. The total is Total: €48.20, with two decimals, delivery included.",
    "The button Order can be used only when the basket holds something.",
  ],
  starter: 'const product = document.querySelector("#product");\nconst quantity = document.querySelector("#quantity");\nconst code = document.querySelector("#code");\nconst list = document.querySelector("#basket");\nconst delivery = document.querySelector("#delivery");\nconst total = document.querySelector("#total");\nconst send = document.querySelector("#send");\nconst basket = [];\nlet share = 1;\n\nfunction draw() {\n  let sum = 0;\n  list.replaceChildren();\n  for (const item of basket) {\n    const amount = item.quantity * priceOf(item.name);\n    sum = sum + amount;\n    const line = document.createElement("li");\n    line.textContent = item.name + " x" + item.quantity + ": €" + amount;\n    const remove = document.createElement("button");\n    remove.textContent = "Remove " + item.name;\n    remove.addEventListener("click", function () {\n      basket.splice(basket.indexOf(item));\n      draw();\n    });\n    line.append(remove);\n    list.append(line);\n  }\n  const cost = sum > 50 ? 0 : 5;\n  delivery.textContent = "Delivery: €" + cost;\n  total.textContent = "Total: €" + (sum * share + cost).toFixed(2);\n}\n\ndocument.querySelector("#add").addEventListener("click", function () {\n  const wanted = Number(quantity.value);\n  const known = basket.find(function (item) { return item.name === product.value; });\n  if (known) {\n    known.quantity = wanted;\n  } else {\n    basket.push({ name: product.value, quantity: wanted });\n  }\n  draw();\n});\n\ndocument.querySelector("#apply").addEventListener("click", function () {\n  if (code.value === "WELCOME") {\n    share = share * 0.9;\n  }\n  draw();\n});\n\ndraw();\n',
  solution: 'const product = document.querySelector("#product");\nconst quantity = document.querySelector("#quantity");\nconst code = document.querySelector("#code");\nconst list = document.querySelector("#basket");\nconst delivery = document.querySelector("#delivery");\nconst total = document.querySelector("#total");\nconst send = document.querySelector("#send");\nconst basket = [];\nlet share = 1;\n\nfunction draw() {\n  let sum = 0;\n  list.replaceChildren();\n  for (const item of basket) {\n    const amount = item.quantity * priceOf(item.name);\n    sum = sum + amount;\n    const line = document.createElement("li");\n    line.textContent = item.name + " x" + item.quantity + ": €" + amount;\n    const remove = document.createElement("button");\n    remove.textContent = "Remove " + item.name;\n    remove.addEventListener("click", function () {\n      basket.splice(basket.indexOf(item), 1);\n      draw();\n    });\n    line.append(remove);\n    list.append(line);\n  }\n  const cost = sum === 0 || sum >= 50 ? 0 : 5;\n  delivery.textContent = "Delivery: €" + cost;\n  total.textContent = "Total: €" + (sum * share + cost).toFixed(2);\n  send.disabled = basket.length === 0;\n}\n\ndocument.querySelector("#add").addEventListener("click", function () {\n  const wanted = Number(quantity.value);\n  const known = basket.find(function (item) { return item.name === product.value; });\n  if (known) {\n    known.quantity = known.quantity + wanted;\n  } else {\n    basket.push({ name: product.value, quantity: wanted });\n  }\n  draw();\n});\n\ndocument.querySelector("#apply").addEventListener("click", function () {\n  if (code.value === "WELCOME") {\n    share = 0.9;\n  }\n  draw();\n});\n\ndraw();\n',
  solutionNote: "Five small changes in a program of sixty lines. splice(position) without a second number removes everything until the end. The bug that nobody reported is the empty basket: it paid €5 of delivery and could be ordered. Nobody complains about it, but the shop would receive empty orders.",
  hints: [
    "Take the complaints in order. For the first one, look at what happens to known.quantity when the product is already in the basket.",
    "basket.splice(2) removes everything from position 2 to the end. basket.splice(2, 1) removes one item.",
    "Exactly €50: compare > with >=. The code used twice: share is multiplied again each time. Give it its value instead.",
    "For the bug that nobody reported, open the page and touch nothing. Compare each line with the rules.",
  ],
  checks: { "quantities-add-up": "The same product added twice", "delivery-limit": "Delivery at exactly €50", "code-once": "The code counts once", "one-line-removed": "One line removed, the others kept", "empty-basket": "The bug that nobody reported" },
  skillChecks: { "web.debug-repair.apply": ["quantities-add-up", "delivery-limit", "code-once", "one-line-removed", "empty-basket"] },
  model: {
    load(w, { shelf, empty }) { w.quiet = !empty; w.price = Object.fromEntries(shelf); w.lines = []; w.off = false; this.refresh(w); },
    refresh(w) {
      const sum = w.lines.reduce((n, [name, count]) => n + count * w.price[name], 0), cost = sum && sum < FREE_FROM ? 5 : 0;
      show(w, "basket", w.lines.map(([name, count]) => `${name} x${count}: €${count * w.price[name]}`));
      w.delivery = `Delivery: €${cost}`;
      w.total = `Total: €${((w.off ? sum * 0.9 : sum) + cost).toFixed(2)}`;
      w["send.disabled"] = !w.lines.length;
      // The bug that nobody reported must not spoil the other checks: they say
      // nothing about an empty basket, so that each repair passes its own check.
      if (w.quiet && !w.lines.length) w.delivery = w.total = undefined;
    },
    on(event, w) {
      if (event.type === "press") w.lines = w.lines.filter((_, i) => i !== event.item - 1);
      else if (event.target === "add") {
        const name = w["product.value"], count = Number(w["quantity.value"]), known = w.lines.find((l) => l[0] === name);
        if (known) known[1] += count; else w.lines.push([name, count]);
      } else if (event.target === "apply") w.off ||= w["code.value"] === CODE;
      else return;
      this.refresh(w);
    },
  },
  scenarios(r) {
    const see = ["basket.items", "delivery", "total"], rows = ["basket.items"];
    const add = (name, count) => [pick("product", name), type("quantity", String(count)), click("add")];
    const names = SHELF.map(([name]) => name), [first, second] = r.pick([[0, 1], [1, 2], [2, 0]]).map((i) => names[i]);
    const shelf = SHELF.map(([name]) => [name, r.int(8, 40)]);
    const half = SHELF.map(([name]) => [name, 25]);
    // Exactly €50 belongs to another check.
    const n = r.int(1, 3), few = n * shelf[names.indexOf(first)][1] === FREE_FROM ? n + 1 : n;
    const remove = (item, name) => press("basket", item, `Remove ${name}`);
    return [
      { check: "quantities-add-up", label: "Two lamps, then three more", see: rows, given: { shelf: SHELF }, actions: [...add("Oak lamp", 2), ...add("Oak lamp", 3)] },
      { check: "quantities-add-up", label: "Another product, three times", generated: true, see: rows, given: { shelf }, actions: [...add(first, r.int(1, 4)), ...add(second, 1), ...add(first, r.int(1, 4))] },
      { check: "delivery-limit", label: "Two products at €25", see, given: { shelf: half }, actions: [...add("Oak box", 1), ...add("Oak lamp", 1)] },
      { check: "delivery-limit", label: "The code, then €49, €50, €51", see: ["delivery", "total"], given: { shelf: [["Oak lamp", 49], ["Oak box", 1], ["Pine shelf", 1]] }, actions: [type("code", CODE), click("apply"), ...add("Oak lamp", 1), ...add("Oak box", 1), ...add("Pine shelf", 1)] },
      { check: "code-once", label: "The code, three times", see: ["total"], given: { shelf: SHELF }, actions: [...add("Oak lamp", 2), type("code", CODE), click("apply"), click("apply"), click("apply")] },
      { check: "code-once", label: "A wrong code, then the right one", generated: true, see: ["total"], given: { shelf }, actions: [...add(first, few), type("code", "HELLO"), click("apply"), type("code", CODE), click("apply"), click("apply")] },
      { check: "one-line-removed", label: "Remove the first line, then the second", see: rows, given: { shelf: SHELF }, actions: [click("add"), pick("product", "Oak box"), click("add"), pick("product", "Pine shelf"), click("add"), remove(2, "Oak box"), remove(1, "Oak lamp")] },
      { check: "one-line-removed", label: "Another shop", generated: true, see: rows, given: { shelf }, actions: [...add(first, 2), ...add(second, 1), remove(1, first), ...add(first, 1)] },
      { check: "empty-basket", label: "Open the page and touch nothing", see: [...see, "send.disabled"], given: { shelf: SHELF, empty: true }, actions: [] },
      { check: "empty-basket", label: "Add one lamp, then remove it", see: [...see, "send.disabled"], given: { shelf: SHELF, empty: true }, actions: [...add("Oak lamp", 1), remove(1, "Oak lamp")] },
    ];
  },
};

export const DEBUG_ITEMS = Object.freeze([guilty, trace, shared, twice, cases, monday].map((item, index) => Object.freeze({ ...item, version: 1, number: index + 1, module: 11 })));
