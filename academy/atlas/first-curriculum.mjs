// ATLAS Module 1C — JavaScript: the first lines (atlas-first-curriculum@1).
//
// For someone who has never written code. Module 2 begins with a complete
// function, three parameters and an exact text; here each of these ideas comes
// alone. The learner gives values to names, then writes very small functions;
// the shop's code reads them and writes the page. Same engine, page contract,
// storage and freezing rules as Module 2B.
import { FORMS_LIST_CONTRACT } from "./forms-protocol.mjs";
import { el, line } from "./forms-page.mjs";

export const FIRST_POLICY = "atlas-first-durable@1";
export const FIRST_SKILLS = Object.freeze({
  "web.first-values.apply": "Keep a value under a name, calculate with it and change it",
  "web.first-text.apply": "Build a sentence from texts and values",
  "web.first-function.apply": "Write a small function that gives a result back",
  "web.first-choice.apply": "Choose between two results with if and else",
});

const page = (title, ...content) => ({ contract: FORMS_LIST_CONTRACT, nodes: [el("main", {}, el("h1", {}, title), ...content)] });
const js = (value) => JSON.stringify(value);
const WRITE = 'function shopWrite(id, text) { document.querySelector("#" + id).textContent = String(text); }\n';
const file = (check, label, given, see, generated = false) => ({ check, label, given, see, generated, actions: [] });

// ---- 1. A value and its name ----------------------------------------------

const values = {
  id: "atlas.forms-first-values",
  kind: "activity",
  title: "Give a value a name",
  summary: "Keep a text and a number, and see them in a page.",
  skills: ["web.first-values.apply"],
  document: page("Our shop", line("name", "…"), line("lamps", "…"), line("later", "…")),
  given: { delivery: 10 },
  harness: ({ delivery }) => `${WRITE}shopWrite("name", shopName);
shopWrite("lamps", "Lamps: " + lamps);
shopWrite("later", "After a delivery of ${delivery}: " + (lamps + ${delivery}));`,
  concept: [
    "You have never written code? Start here. A program is a list of instructions. The computer does them for you, from top to bottom.",
    "const price = 24; keeps the number 24 under the name price. const means that this name will not change.",
    'A text goes between quotes: const colour = "green"; A number has no quotes.',
    "Each instruction ends with a semicolon.",
  ],
  example: 'const colour = "green";\nconst price = 24;\n\nconsole.log(colour);      // green\nconsole.log(price);       // 24\nconsole.log(price + 1);   // 25',
  brief: "The page of the shop is ready, but it needs two values from you. Change them, then press Run page to see the result.",
  tasks: ["shopName is the text Harbor & Pine.", "lamps is the number 12, without quotes: the shop adds the next delivery to it."],
  starter: 'const shopName = "My shop";\nconst lamps = 0;\n',
  solution: 'const shopName = "Harbor & Pine";\nconst lamps = 12;\n',
  solutionNote: 'The quotes are not part of the text: they say where it starts and where it ends. With quotes, "12" would be a text, and "12" + 10 gives 1210.',
  hints: ["Change only what is on the right of each = sign.", "Keep the quotes around the name of the shop. Do not put any around 12.", 'const shopName = "Harbor & Pine"; and const lamps = 12;'],
  checks: { "name": "The name of the shop is right", "lamps": "There are 12 lamps", "a-number": "lamps is a number: a delivery can be added to it" },
  skillChecks: { "web.first-values.apply": ["name", "lamps", "a-number"] },
  model: {
    load(w, { delivery }) {
      w.name = "Harbor & Pine";
      w.lamps = "Lamps: 12";
      w.later = `After a delivery of ${delivery}: ${12 + delivery}`;
    },
    on() {},
  },
  scenarios: (r) => [
    file("name", "The page opens", { delivery: 10 }, ["name"]),
    file("lamps", "The page opens", { delivery: 10 }, ["lamps"]),
    file("a-number", "Ten more lamps arrive", { delivery: 10 }, ["later"]),
    file("a-number", "Another delivery", { delivery: r.int(2, 9) }, ["later"], true),
  ],
};

// ---- 2. Calculate -----------------------------------------------------------

const total = {
  id: "atlas.forms-first-total",
  kind: "activity",
  title: "Let the page calculate",
  summary: "Calculate a total from a price and a quantity.",
  skills: ["web.first-values.apply"],
  document: page("One order", line("total", "…"), line("pay", "…")),
  given: {},
  harness: () => `${WRITE}shopWrite("total", "Three lamps: €" + total);
shopWrite("pay", "With delivery: €" + withDelivery);`,
  concept: [
    "JavaScript calculates: + adds, - takes away, * multiplies, / divides.",
    "Use the names in the calculation: const total = price * quantity; If the price changes, the total follows, as in a spreadsheet.",
    "A line can use a name only if the name is created above it.",
  ],
  example: "const hours = 6;\nconst perHour = 15;\nconst bonus = 20;\n\nconst pay = hours * perHour;\nconst withBonus = pay + bonus;\n\nconsole.log(pay);         // 90\nconsole.log(withBonus);   // 110",
  brief: "A customer orders 3 lamps at €24. Delivery costs €5. Replace the two zeros with calculations.",
  tasks: ["total is the price multiplied by the quantity.", "withDelivery is the total plus the delivery."],
  starter: "const price = 24;\nconst quantity = 3;\nconst delivery = 5;\n\nconst total = 0;\nconst withDelivery = 0;\n",
  solution: "const price = 24;\nconst quantity = 3;\nconst delivery = 5;\n\nconst total = price * quantity;\nconst withDelivery = total + delivery;\n",
  solutionNote: "withDelivery uses total, so the multiplication is written only once. Typing 72 would work today, and be wrong the day the price changes.",
  hints: ["Which sign multiplies? Use the names price and quantity.", "The second line can use total, because total is created just above.", "const total = price * quantity; and const withDelivery = total + delivery;"],
  checks: { "total": "The total of the lamps is right", "with-delivery": "The delivery is added once" },
  skillChecks: { "web.first-values.apply": ["total", "with-delivery"] },
  model: {
    load(w) {
      w.total = "Three lamps: €72";
      w.pay = "With delivery: €77";
    },
    on() {},
  },
  scenarios: () => [file("total", "The page opens", {}, ["total"]), file("with-delivery", "The page opens", {}, ["pay"])],
};

// ---- 3. A value that changes --------------------------------------------------

const change = {
  id: "atlas.forms-first-change",
  kind: "activity",
  title: "A value that changes",
  summary: "Update the stock after each sale.",
  skills: ["web.first-values.apply"],
  document: page("Tonight", line("stock", "…"), line("sold", "…")),
  given: {},
  harness: () => `${WRITE}shopWrite("stock", "Lamps left: " + stock);
shopWrite("sold", "Lamps sold today: " + sold);`,
  concept: [
    "let creates a name whose value can change. With const, JavaScript refuses the change.",
    "stock = stock - 1; means: take the old value, remove 1, and keep the result under the same name. The = sign does not say “is equal to”. It says “becomes”.",
    "Write let only once, when you create the name. After that, use the name alone.",
    "// starts a comment. JavaScript does not read it: it is a note for people.",
  ],
  example: "let points = 10;\n\npoints = points + 5;\nconsole.log(points);   // 15\n\npoints = points - 2;\nconsole.log(points);   // 13",
  brief: "This morning there were 20 lamps. Two customers came today. After each one, write two lines: one changes the stock, the other counts what is sold.",
  tasks: ["The first customer buys 5 lamps: stock goes down by 5, sold goes up by 5.", "The second customer buys 3 lamps: the same two lines, with 3."],
  starter: "let stock = 20;\nlet sold = 0;\n\n// The first customer buys 5 lamps.\n\n// The second customer buys 3 lamps.\n",
  solution: "let stock = 20;\nlet sold = 0;\n\n// The first customer buys 5 lamps.\nstock = stock - 5;\nsold = sold + 5;\n\n// The second customer buys 3 lamps.\nstock = stock - 3;\nsold = sold + 3;\n",
  solutionNote: "The stock is 20, then 15, then 12. Each line starts from the value that the line before has left.",
  hints: ["The first line you need is in the lesson, with another number.", "stock - 5; alone calculates and keeps nothing. Start with stock = …", "stock = stock - 5; then sold = sold + 5; and the same two lines with 3."],
  checks: { "stock": "12 lamps are left", "sold": "8 lamps are sold" },
  skillChecks: { "web.first-values.apply": ["stock", "sold"] },
  model: {
    load(w) {
      w.stock = "Lamps left: 12";
      w.sold = "Lamps sold today: 8";
    },
    on() {},
  },
  scenarios: () => [file("stock", "In the evening", {}, ["stock"]), file("sold", "In the evening", {}, ["sold"])],
};

// ---- 4. A sentence --------------------------------------------------------------

const sentence = {
  id: "atlas.forms-first-sentence",
  kind: "activity",
  title: "A sentence with values inside",
  summary: "Join texts and values to write a label.",
  skills: ["web.first-text.apply"],
  document: page("In the window", line("label", "…"), line("offer", "…")),
  given: {},
  harness: () => `${WRITE}shopWrite("label", label);\nshopWrite("offer", offer);`,
  concept: [
    'Between two numbers, + adds. As soon as there is a text, + joins: "Oak" + " " + "lamp" gives Oak lamp.',
    'Think of the spaces: they go inside the quotes. "Only " + 3 gives Only 3.',
    'Careful: with a text on the left, numbers are joined one after the other. "Total: " + 2 + 3 gives Total: 23. Use another sign, such as *, or parentheses: "Total: " + (2 + 3) gives Total: 5.',
  ],
  example: 'const city = "Bergen";\nconst degrees = 7;\n\nconst weather = city + ": " + degrees + " degrees";\nconsole.log(weather);   // Bergen: 7 degrees\nconsole.log("Tomorrow: " + (degrees + 2));   // Tomorrow: 9',
  brief: "The shop writes two labels for its window. The texts must come from product and price, so that they stay right when the price changes.",
  tasks: ["label reads: Oak lamp: €24", "offer gives the price of two lamps, with a calculation: Two for €48"],
  starter: 'const product = "Oak lamp";\nconst price = 24;\n\nconst label = "product: price";\nconst offer = "Two for";\n',
  solution: 'const product = "Oak lamp";\nconst price = 24;\n\nconst label = product + ": €" + price;\nconst offer = "Two for €" + price * 2;\n',
  solutionNote: "* is calculated before +, so price * 2 is ready when the text is joined. With price + price, you would read Two for €2424.",
  hints: ["Without quotes, product is the variable. With quotes, it is only a word.", 'Put the pieces together: product, then ": €", then price.', 'const label = product + ": €" + price; and const offer = "Two for €" + price * 2;'],
  checks: { "label": "The label has the product and its price", "offer": "The offer gives the price of two" },
  skillChecks: { "web.first-text.apply": ["label", "offer"] },
  model: {
    load(w) {
      w.label = "Oak lamp: €24";
      w.offer = "Two for €48";
    },
    on() {},
  },
  scenarios: () => [file("label", "The page opens", {}, ["label"]), file("offer", "The page opens", {}, ["offer"])],
};

// ---- 5. The first errors --------------------------------------------------------

const repair = {
  id: "atlas.forms-first-repair",
  kind: "activity",
  title: "Your first error messages",
  summary: "Read a message, repair the line, and find the next mistake.",
  skills: ["web.first-values.apply", "web.first-text.apply"],
  document: page("In the window", line("label", "…"), line("double", "…")),
  given: {},
  harness: () => `${WRITE}shopWrite("label", label);\nshopWrite("double", "Two: €" + price * 2);`,
  concept: [
    "Everybody who writes code gets errors, every day. Nothing is broken: the message says where JavaScript stopped.",
    "One mistake can hide another. JavaScript first reads the whole program: a missing quote stops it there. Only then does it run the lines, one by one.",
    "A name must be written in exactly the same way everywhere. Price and price are two different names.",
  ],
  example: 'const colour = "green";\n\n// Wrong: the name is colour.\n// console.log(color);\n\n// Wrong: a quote is missing.\n// console.log("green);\n\nconsole.log(colour);   // green',
  brief: "Somebody typed this program too fast. There are two mistakes. Press Run page, read the message, repair one line, and run again.",
  tasks: ["The page shows Oak lamp: €24, then Two: €48.", "Repair the lines. Do not write them again in another way."],
  starter: 'const product = "Oak lamp;\nconst price = 24;\nconst label = prodcut + ": €" + price;\n',
  solution: 'const product = "Oak lamp";\nconst price = 24;\nconst label = product + ": €" + price;\n',
  solutionNote: "The missing quote came first, because it stops the reading. The wrong name appeared only after that, when line 3 was run.",
  hints: ["Look at line 1: where does the text end?", "Then compare the name used in line 3 with the name created in line 1, letter by letter.", 'Line 1 ends with lamp"; and line 3 starts with const label = product'],
  checks: { "label": "The label is shown", "price-kept": "The price is still the number 24" },
  skillChecks: { "web.first-values.apply": ["price-kept"], "web.first-text.apply": ["label"] },
  model: {
    load(w) {
      w.label = "Oak lamp: €24";
      w.double = "Two: €48";
    },
    on() {},
  },
  scenarios: () => [file("label", "The page opens", {}, ["label"]), file("price-kept", "The price of two lamps", {}, ["double"])],
};

// ---- 6. The first function -------------------------------------------------------

const AMOUNTS = [24, 72];
const makeFunction = {
  id: "atlas.forms-first-function",
  kind: "activity",
  title: "Your first function",
  summary: "Give a name to a calculation, and let the shop use it.",
  skills: ["web.first-function.apply"],
  document: page("Two customers", line("first", "…"), line("second", "…")),
  given: { amounts: AMOUNTS },
  harness: ({ amounts: [a, b] }) => `${WRITE}shopWrite("first", "€${a} with delivery: €" + withDelivery(${a}));
shopWrite("second", "€${b} with delivery: €" + withDelivery(${b}));`,
  concept: [
    "A function is a small machine with a name. It receives a value, works with it, and gives a result back.",
    "function double(number) { return number * 2; } creates the machine. The name between the parentheses, number, is the value it will receive. The lines between { and } are its work.",
    "return gives the result back. Then double(4) is worth 8, and double(10) is worth 20.",
    "console.log only shows a value. It gives nothing back: the shop could not use it.",
  ],
  example: "function double(number) {\n  return number * 2;\n}\n\nconsole.log(double(4));        // 8\nconsole.log(double(10) + 1);   // 21",
  brief: "Delivery costs €5. Every customer has a different total, so a single calculation is not enough. The shop calls your function once for each customer.",
  tasks: ["withDelivery(total) gives back the total plus 5."],
  starter: "function withDelivery(total) {\n  // Give back the total plus 5.\n}\n",
  solution: "function withDelivery(total) {\n  return total + 5;\n}\n",
  solutionNote: "total is not a number yet when you write the function. It gets its value when the shop calls it: 24 the first time, 72 the second time.",
  hints: ["Write one line between { and }. It starts with return.", "Use the name total, not a number: it changes for each customer.", "return total + 5;"],
  checks: { "gives-back": "The function gives a result back", "every-total": "It works for every total" },
  skillChecks: { "web.first-function.apply": ["gives-back", "every-total"] },
  model: {
    load(w, { amounts: [a, b] }) {
      w.first = `€${a} with delivery: €${a + 5}`;
      w.second = `€${b} with delivery: €${b + 5}`;
    },
    on() {},
  },
  scenarios(r) {
    return [
      file("gives-back", "€24, then €72", { amounts: AMOUNTS }, ["first"]),
      file("every-total", "€24, then €72", { amounts: AMOUNTS }, ["first", "second"]),
      file("every-total", "Other customers", { amounts: [r.int(6, 40), r.int(41, 90)] }, ["first", "second"], true),
    ];
  },
};

// ---- 7. One result or the other ---------------------------------------------------

const deliveryOf = (amount) => (amount >= 50 ? 0 : 5);
const choice = {
  id: "atlas.forms-first-choice",
  kind: "activity",
  title: "One result or the other",
  summary: "Free delivery from €50: choose with if and else.",
  skills: ["web.first-choice.apply", "web.first-function.apply"],
  document: page("How much is delivery?", line("first", "…"), line("second", "…")),
  given: { amounts: AMOUNTS },
  harness: ({ amounts: [a, b] }) => `${WRITE}shopWrite("first", "Order of €${a}: delivery €" + delivery(${a}));
shopWrite("second", "Order of €${b}: delivery €" + delivery(${b}));`,
  concept: [
    "if (…) { … } does its lines only when what is between the parentheses is true. else { … } does the others when it is not.",
    "< means smaller than, > means greater than. <= and >= also accept the number itself: age >= 18 is true for 18.",
    "In a function, each side can have its own return.",
  ],
  example: 'function ticket(age) {\n  if (age >= 18) {\n    return "Adult";\n  } else {\n    return "Child";\n  }\n}\n\nconsole.log(ticket(30));   // Adult\nconsole.log(ticket(18));   // Adult\nconsole.log(ticket(9));    // Child',
  brief: "At Harbor & Pine, delivery costs €5. From €50, it is free.",
  tasks: ["delivery(total) gives back 5 when the total is under 50.", "It gives back 0 when the total is 50 or more."],
  starter: "function delivery(total) {\n  // If the total is 50 or more, give back 0. Else, give back 5.\n}\n",
  solution: "function delivery(total) {\n  if (total >= 50) {\n    return 0;\n  } else {\n    return 5;\n  }\n}\n",
  solutionNote: "“From €50” includes 50, so the sign is >=. With >, a customer who pays exactly €50 would pay for delivery. Always try the number at the limit.",
  hints: ["Look at ticket in the example: the shape is the same.", "What is between the parentheses is total >= 50.", "if (total >= 50) { return 0; } else { return 5; }"],
  checks: { "small": "Under €50, delivery costs €5", "free": "Above €50, it is free", "limit": "Exactly €50 is free, €49 is not" },
  skillChecks: { "web.first-choice.apply": ["small", "free", "limit"], "web.first-function.apply": ["small", "free"] },
  model: {
    load(w, { amounts: [a, b] }) {
      w.first = `Order of €${a}: delivery €${deliveryOf(a)}`;
      w.second = `Order of €${b}: delivery €${deliveryOf(b)}`;
    },
    on() {},
  },
  scenarios(r) {
    return [
      file("small", "Two small orders", { amounts: [24, 12] }, ["first", "second"]),
      file("small", "Other small orders", { amounts: [r.int(1, 25), r.int(26, 45)] }, ["first", "second"], true),
      file("free", "Two big orders", { amounts: [72, 120] }, ["first", "second"]),
      file("free", "Other big orders", { amounts: [r.int(55, 90), r.int(91, 300)] }, ["first", "second"], true),
      file("limit", "€50, then €49", { amounts: [50, 49] }, ["first", "second"]),
    ];
  },
};

// ---- 8. Project ---------------------------------------------------------------------

const RECEIPT = { name: "Oak lamp", price: 24, quantity: 3 };
const receipt = {
  id: "atlas.forms-first-receipt",
  kind: "project",
  title: "Harbor & Pine, a small receipt",
  summary: "Three small functions that work together to write a receipt.",
  skills: ["web.first-text.apply", "web.first-function.apply", "web.first-choice.apply"],
  document: page("Your receipt", line("line", "…"), line("delivery", "…"), line("pay", "…")),
  given: RECEIPT,
  harness: ({ name, price, quantity }) => `${WRITE}shopWrite("line", receiptLine(${js(name)}, ${price}, ${quantity}));
shopWrite("delivery", "Delivery: €" + delivery(${price * quantity}));
shopWrite("pay", "To pay: €" + toPay(${price}, ${quantity}));`,
  concept: [
    "A function can receive several values, with commas between them: function area(width, height) { … }. When you call it, the order is the same: area(3, 2).",
    "A function can call another one. Each does one thing, and you can check them one by one.",
    "Inside a function, const total = … keeps a result that you need twice. This name exists only inside the function.",
  ],
  example: "function area(width, height) {\n  return width * height;\n}\n\nfunction paintPrice(width, height) {\n  const surface = area(width, height);\n  return surface * 4 + 10;\n}\n\nconsole.log(area(3, 2));         // 6\nconsole.log(paintPrice(3, 2));   // 34",
  brief: "Everything you have learned, in one page. Write the three functions that make the receipt of a customer.",
  tasks: [
    "receiptLine(name, price, quantity) gives back the quantity, the name and the total, like this: 3 x Oak lamp: €72",
    "delivery(total) gives back 5, or 0 from €50, as before.",
    "toPay(price, quantity) gives back the total of the products plus the delivery. Use your function delivery.",
  ],
  starter: "function receiptLine(name, price, quantity) {\n  // 3 x Oak lamp: €72\n}\n\nfunction delivery(total) {\n  // 5, or 0 from 50.\n}\n\nfunction toPay(price, quantity) {\n  // The products, plus the delivery.\n}\n",
  solution: 'function receiptLine(name, price, quantity) {\n  return quantity + " x " + name + ": €" + price * quantity;\n}\n\nfunction delivery(total) {\n  if (total >= 50) {\n    return 0;\n  } else {\n    return 5;\n  }\n}\n\nfunction toPay(price, quantity) {\n  const total = price * quantity;\n  return total + delivery(total);\n}\n',
  solutionNote: "toPay needs the total twice: to add it, and to choose the delivery. const keeps it. The rule of the €50 is written in one place only.",
  hints: ["Write delivery first: you did it in the last activity.", 'receiptLine is a sentence: quantity + " x " + name + ": €" + price * quantity.', "In toPay: const total = price * quantity; then return total + delivery(total);"],
  checks: { "line": "The line of the receipt is right", "delivery": "The delivery follows the €50 rule", "to-pay": "The amount to pay is right, with or without delivery" },
  skillChecks: { "web.first-text.apply": ["line"], "web.first-choice.apply": ["delivery", "to-pay"], "web.first-function.apply": ["line", "delivery", "to-pay"] },
  model: {
    load(w, { name, price, quantity }) {
      const sum = price * quantity;
      w.line = `${quantity} x ${name}: €${sum}`;
      w.delivery = `Delivery: €${deliveryOf(sum)}`;
      w.pay = `To pay: €${sum + deliveryOf(sum)}`;
    },
    on() {},
  },
  scenarios(r) {
    const [{ name }, { name: other }] = r.products(2);
    const small = { name, price: r.int(3, 9), quantity: r.int(2, 5) };
    const big = { name: other, price: r.int(26, 40), quantity: r.int(2, 6) };
    return [
      file("line", "Three oak lamps", RECEIPT, ["line"]),
      file("line", "Another product", small, ["line"], true),
      file("delivery", "€72: free", RECEIPT, ["delivery"]),
      file("delivery", "A small order", small, ["delivery"], true),
      file("delivery", "Exactly €50", { name: "Cork board", price: 25, quantity: 2 }, ["delivery"]),
      file("to-pay", "Three oak lamps", RECEIPT, ["pay"]),
      file("to-pay", "A small order", small, ["pay"], true),
      file("to-pay", "A big order", big, ["pay"], true),
      file("to-pay", "Exactly €50", { name: "Cork board", price: 25, quantity: 2 }, ["pay"]),
    ];
  },
};

export const FIRST_ITEMS = Object.freeze([values, total, change, sentence, repair, makeFunction, choice, receipt].map((item, index) => Object.freeze({ ...item, version: 1, number: index + 1, module: "1C" })));
