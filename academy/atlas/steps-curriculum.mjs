// ATLAS Module 2B — Lists and objects, step by step
// (atlas-steps-curriculum@1).
//
// Module 2 meets arrays, objects and loops in one activity; every later module
// works with them. Here each idea gets its own small exercise, and no DOM
// knowledge is needed: the learner writes functions, and the shop's code calls
// them and writes what they give back in the page. Same engine, page contract,
// storage and freezing rules as Module 5.
import { FORMS_LIST_CONTRACT } from "./forms-protocol.mjs";
import { el, line } from "./forms-page.mjs";

export const STEPS_POLICY = "atlas-steps-durable@1";
export const STEPS_SKILLS = Object.freeze({
  "web.steps-place.apply": "Take an item from a list by its place",
  "web.steps-object.apply": "Read and change the values of an object",
  "web.steps-loop.apply": "Go through a list to count or to find the highest value",
  "web.steps-find.apply": "Find one item in a list, or say that it is not there",
  "web.steps-build.apply": "Build a new list without changing the first one",
  "web.steps-functions.apply": "Give a function to filter and map",
});

const page = (title, ...content) => ({ contract: FORMS_LIST_CONTRACT, nodes: [el("main", {}, el("h1", {}, title), ...content)] });
const list = (id, label) => el("ul", { id, "aria-label": label });
const js = (value) => JSON.stringify(value);
const show = (w, id, lines) => { w[`${id}.items`] = lines.join(" | "); };
// Writes one text in the page. The names of the shop start with "shop".
const WRITE = 'function shopWrite(id, text) { document.querySelector("#" + id).textContent = String(text); }\n';
const LINES = 'function shopLines(id, texts) { for (const text of texts) { const line = document.createElement("li"); line.textContent = String(text); document.querySelector("#" + id).append(line); } }\n';

const SHELF = [
  { name: "Oak lamp", price: 24, stock: 5 },
  { name: "Oak box", price: 12, stock: 0 },
  { name: "Pine shelf", price: 38, stock: 2 },
  { name: "Paper lantern", price: 9, stock: 3 },
];
const shelf = (r, count, least = 0) => r.products(count).map(({ name, price }) => ({ name, price, stock: r.int(least, 6) }));

// ---- 1. One item by its place ---------------------------------------------

const place = {
  id: "atlas.forms-steps-place",
  kind: "activity",
  title: "Who is first, who is last?",
  summary: "Take one name from a list by its place, even when the list is empty.",
  skills: ["web.steps-place.apply"],
  document: page("The queue this morning", line("first", "…"), line("last", "…")),
  given: { names: ["Mina", "Omar", "Ines"] },
  harness: ({ names }) => `${WRITE}const shopQueue = ${js(names)};
shopWrite("first", "First: " + firstInLine(shopQueue));
shopWrite("last", "Last: " + lastInLine(shopQueue));`,
  concept: [
    "A list keeps several values in order, between square brackets. In JavaScript, a list is called an array.",
    "Each value has a place, and places start at 0. So list[0] is the first value and list[1] is the second.",
    "list.length is the number of values. With three values, the places are 0, 1 and 2: the last place is always list.length - 1.",
    "Asking for a place that does not exist is not an error. You get undefined, which means “nothing here”. An empty list, written [], has a length of 0.",
  ],
  example: 'const colours = ["green", "blue", "red", "grey"];\n\nconsole.log(colours[0]);                    // green\nconsole.log(colours.length);                // 4\nconsole.log(colours[colours.length - 1]);   // grey\nconsole.log(colours[9]);                    // undefined',
  brief: "Before the shop opens, customers wait in a queue. Write two functions: one gives the first name, the other gives the last. The shop's code calls them and writes the names in the page.",
  tasks: [
    "firstInLine(names) gives back the first name of the list.",
    "lastInLine(names) gives back the last name. The queue is not always the same length.",
    "If the list is empty, both functions give back the text Nobody.",
  ],
  starter: "function firstInLine(names) {\n  // Give back the first name, with return.\n}\n\nfunction lastInLine(names) {\n  // Give back the last name.\n}\n",
  solution: 'function firstInLine(names) {\n  if (names.length === 0) {\n    return "Nobody";\n  }\n  return names[0];\n}\n\nfunction lastInLine(names) {\n  if (names.length === 0) {\n    return "Nobody";\n  }\n  return names[names.length - 1];\n}\n',
  solutionNote: "The empty list is treated first. After that, there is at least one name, so both places exist. With only one name, 0 and length - 1 are the same place: this person is first and last.",
  hints: [
    "return names[0]; gives back the first name. Press Run page: the page shows what your function gives.",
    "The last place is one less than the number of names: names[names.length - 1].",
    'Start both functions with if (names.length === 0) { return "Nobody"; }.',
  ],
  checks: { "first-name": "The first name is right", "last-name": "The last name is right for every length", "nobody": "An empty queue gives Nobody" },
  skillChecks: { "web.steps-place.apply": ["first-name", "last-name", "nobody"] },
  model: {
    load(w, { names }) {
      w.first = `First: ${names[0] ?? "Nobody"}`;
      w.last = `Last: ${names.at(-1) ?? "Nobody"}`;
    },
    on() {},
  },
  scenarios(r) {
    const queue = (count) => r.people(count).map((p) => p.name);
    const file = (check, label, names, see, generated = false) => ({ check, label, given: { names }, see, generated, actions: [] });
    return [
      file("first-name", "Three customers", ["Mina", "Omar", "Ines"], ["first"]),
      file("first-name", "Another morning", queue(r.int(2, 6)), ["first"], true),
      file("last-name", "Three customers", ["Mina", "Omar", "Ines"], ["last"]),
      file("last-name", "Only one customer", ["Rosa"], ["first", "last"]),
      file("last-name", "A longer queue", queue(r.int(4, 8)), ["last"], true),
      file("nobody", "Nobody is waiting", [], ["first", "last"]),
    ];
  },
};

// ---- 2. One object ----------------------------------------------------------

const object = {
  id: "atlas.forms-steps-object",
  kind: "activity",
  title: "One product, several values",
  summary: "Read the values of a product and change its stock.",
  skills: ["web.steps-object.apply"],
  document: page("One product", line("label", "…"), line("stock", "…")),
  given: { product: { name: "Oak lamp", price: 24, stock: 5 }, sales: 2 },
  harness: ({ product, sales }) => `${WRITE}const shopProduct = ${js(product)};
shopWrite("label", productLabel(shopProduct));
for (let shopSale = 0; shopSale < ${sales}; shopSale = shopSale + 1) { sellOne(shopProduct); }
shopWrite("stock", "After ${sales} ${sales === 1 ? "sale" : "sales"}: " + shopProduct.stock + " in stock");`,
  concept: [
    "An object keeps values that belong together, between curly brackets. Each value has a name: { name: \"Oak lamp\", price: 24 }. These named values are called properties.",
    "Write a dot to read one: product.price is 24. The name after the dot must be exactly the same. product.prise is not an error: it gives undefined.",
    "The same dot changes a value: product.price = 20; puts 20 in place of 24. const does not prevent this. It only says that product will always be this object.",
    "When you give an object to a function, the function works on the same object, not on a copy. If it changes the price, the price has changed for everyone.",
  ],
  example: 'const book = { title: "Paper boats", pages: 96, read: 10 };\n\nfunction readMore(item, count) {\n  item.read = item.read + count;\n}\n\nconsole.log(book.title + ", " + book.pages + " pages");   // Paper boats, 96 pages\nreadMore(book, 5);\nconsole.log(book.read);                                    // 15',
  brief: "A product has a name, a price and a stock. Write a function that describes it, and a function that sells one piece.",
  tasks: [
    "productLabel(product) gives back its name and its price, like this: Oak lamp: €24.",
    "sellOne(product) takes one away from product.stock. It gives nothing back: it changes the product.",
    "If the stock is already 0, sellOne changes nothing.",
  ],
  starter: 'function productLabel(product) {\n  return "";\n}\n\nfunction sellOne(product) {\n  // Change product.stock.\n}\n',
  solution: 'function productLabel(product) {\n  return product.name + ": €" + product.price;\n}\n\nfunction sellOne(product) {\n  if (product.stock > 0) {\n    product.stock = product.stock - 1;\n  }\n}\n',
  solutionNote: "The first function only reads, and gives a text back with return. The second changes the object, so the shop sees the new stock without any return.",
  hints: [
    'Put the pieces together with +: product.name + ": €" + product.price.',
    "product.stock = product.stock - 1; reads the stock, takes one away and puts the result back.",
    "Write the change inside if (product.stock > 0) { … }.",
  ],
  checks: { "label": "The label has the name and the price", "one-less": "Each sale takes one piece away", "never-below": "The stock never goes below 0" },
  skillChecks: { "web.steps-object.apply": ["label", "one-less", "never-below"] },
  model: {
    load(w, { product, sales }) {
      w.label = `${product.name}: €${product.price}`;
      w.stock = `After ${sales} ${sales === 1 ? "sale" : "sales"}: ${Math.max(0, product.stock - sales)} in stock`;
    },
    on() {},
  },
  scenarios(r) {
    const [a, b, c] = shelf(r, 3, 3);
    const file = (check, label, product, sales, see, generated = false) => ({ check, label, given: { product, sales }, see, generated, actions: [] });
    return [
      file("label", "The oak lamp", SHELF[0], 2, ["label"]),
      file("label", "Another product", a, 1, ["label"], true),
      file("one-less", "Two sales", SHELF[0], 2, ["stock"]),
      file("one-less", "One sale", b, 1, ["stock"], true),
      file("never-below", "One piece left, three sales", { name: "Oak box", price: 12, stock: 1 }, 3, ["stock"]),
      file("never-below", "More sales than pieces", c, c.stock + r.int(1, 3), ["stock"], true),
    ];
  },
};

// ---- 3. Every item, with a condition -----------------------------------------

const loop = {
  id: "atlas.forms-steps-loop",
  kind: "activity",
  title: "Look at every product",
  summary: "Count the products that are almost gone, and find the highest price.",
  skills: ["web.steps-loop.apply"],
  document: page("The shelves tonight", line("low", "…"), line("highest", "…")),
  given: { products: SHELF },
  harness: ({ products }) => `${WRITE}const shopProducts = ${js(products)};
shopWrite("low", "To order again: " + countLow(shopProducts));
shopWrite("highest", "Highest price: €" + highestPrice(shopProducts));`,
  concept: [
    "A list can hold objects: a shop is a list of products. The loop for (const product of products) { … } does the same work for each one. Each time, product is the next object.",
    "What you need after the loop must be created before it, with let. Inside, it changes. After, you give it back.",
    "To count, start at 0 and add 1 only when a condition is true: put an if inside the loop.",
    "To find the highest value, keep the best one seen so far. When a value is higher, it becomes the best. At the end, you have looked at all of them.",
    "Be careful with the place of return. A return inside the loop stops everything at the first item. Here it goes after the last } of the loop.",
  ],
  example: 'const days = [{ name: "Mon", visits: 40 }, { name: "Tue", visits: 95 }, { name: "Wed", visits: 60 }];\n\nlet busy = 0;\nlet fewest = days[0].visits;\nfor (const day of days) {\n  if (day.visits > 50) {\n    busy = busy + 1;\n  }\n  if (day.visits < fewest) {\n    fewest = day.visits;\n  }\n}\nconsole.log(busy, fewest);   // 2 40',
  brief: "In the evening, the shop looks at its shelves. How many products must be ordered again? What is the highest price in the shop?",
  tasks: [
    "countLow(products) gives back how many products have a stock of 2 or less.",
    "highestPrice(products) gives back the highest price.",
    "Without any product, both functions give back 0.",
  ],
  starter: "function countLow(products) {\n  let count = 0;\n  for (const product of products) {\n    // Add 1 only when the stock is 2 or less.\n  }\n}\n\nfunction highestPrice(products) {\n  // Keep the highest price seen so far.\n}\n",
  solution: "function countLow(products) {\n  let count = 0;\n  for (const product of products) {\n    if (product.stock <= 2) {\n      count = count + 1;\n    }\n  }\n  return count;\n}\n\nfunction highestPrice(products) {\n  let highest = 0;\n  for (const product of products) {\n    if (product.price > highest) {\n      highest = product.price;\n    }\n  }\n  return highest;\n}\n",
  solutionNote: "Both functions have the same shape: a start value, a loop, a condition, a return. With an empty list, the loop does nothing and the start value comes back, which is why both start at 0.",
  hints: [
    "In countLow, write if (product.stock <= 2) { count = count + 1; } inside the loop, and return count; after it.",
    "In highestPrice, start with let highest = 0; before the loop.",
    "Inside the loop: if (product.price > highest) { highest = product.price; }. After the loop: return highest;.",
  ],
  checks: { "low-counted": "The products to order again are counted", "two-is-low": "A stock of exactly 2 counts, 3 does not", "highest": "The highest price is found wherever it is", "no-products": "An empty shop gives 0 and 0" },
  skillChecks: { "web.steps-loop.apply": ["low-counted", "two-is-low", "highest", "no-products"] },
  model: {
    load(w, { products }) {
      w.low = `To order again: ${products.filter((p) => p.stock <= 2).length}`;
      w.highest = `Highest price: €${Math.max(0, ...products.map((p) => p.price))}`;
    },
    on() {},
  },
  scenarios(r) {
    const some = shelf(r, r.int(4, 7));
    const [cheap, middle, dear] = shelf(r, 3).sort((a, b) => a.price - b.price);
    const file = (check, label, products, see, generated = false) => ({ check, label, given: { products }, see, generated, actions: [] });
    return [
      file("low-counted", "The four products", SHELF, ["low"]),
      file("low-counted", "Another evening", some, ["low"], true),
      file("two-is-low", "Stocks of 2, 3 and 2", [2, 3, 2].map((stock, i) => ({ ...SHELF[i], stock })), ["low"]),
      file("highest", "The four products", SHELF, ["highest"]),
      file("highest", "The highest is in the middle", [cheap, dear, middle], ["highest"], true),
      file("highest", "The highest is first", [dear, cheap, middle], ["highest"], true),
      file("no-products", "An empty shop", [], ["low", "highest"]),
    ];
  },
};

// ---- 4. Find one ----------------------------------------------------------------

const find = {
  id: "atlas.forms-steps-find",
  kind: "activity",
  title: "Find one product",
  summary: "Look for a product by its name, and say so when it is not there.",
  skills: ["web.steps-find.apply"],
  document: page("Two questions at the counter", line("first", "…"), line("second", "…")),
  given: { products: SHELF, names: ["Pine shelf", "Oak box"] },
  harness: ({ products, names }) => `${WRITE}const shopProducts = ${js(products)};
function shopAnswer(id, name) {
  const found = findProduct(shopProducts, name);
  shopWrite(id, found ? name + " costs €" + found.price : "We do not sell: " + name);
}
shopAnswer("first", ${js(names[0])});
shopAnswer("second", ${js(names[1])});`,
  concept: [
    "To find one item, look at each of them and stop when you have it. In a function, return stops the loop and the function at once, so return product; inside the if is enough.",
    "When the loop ends without a return, the item is not in the list. Only then can you say that it is missing. That answer goes after the loop, never in an else inside it: an else would give up at the first item that is different.",
    "For “there is none”, programs often give back null. The code that called your function can then check it before reading a price.",
    "Compare with three equals signs: a === b asks whether two values are the same. One equals sign puts a value into a variable.",
  ],
  example: 'const rooms = [{ number: 4, free: false }, { number: 7, free: true }, { number: 9, free: true }];\n\nfunction firstFree(list) {\n  for (const room of list) {\n    if (room.free === true) {\n      return room;\n    }\n  }\n  return null;\n}\n\nconst room = firstFree(rooms);\nconsole.log(room.number);     // 7\nconsole.log(firstFree([]));   // null',
  brief: "At the counter, customers ask the price of a product. Write the function that finds the product. The shop's code reads its price and answers.",
  tasks: [
    "findProduct(products, name) gives back the product that has exactly this name. Give the whole object, not only its price.",
    "If no product has this name, it gives back null.",
    "The function works for every product of the list, not only for the first.",
  ],
  starter: "function findProduct(products, name) {\n  for (const product of products) {\n    if (product.name === name) {\n      // This is the one. Give it back.\n    }\n  }\n}\n",
  solution: "function findProduct(products, name) {\n  for (const product of products) {\n    if (product.name === name) {\n      return product;\n    }\n  }\n  return null;\n}\n",
  solutionNote: "return product; ends the function as soon as the name is found. The last line runs only if no name was the same. Real programs also use products.find(…), which does this loop for you.",
  hints: [
    "Inside the if, write return product;.",
    "return null; goes after the closing } of the loop. Inside the loop, it would stop at the first product.",
    "Run the example in your head with the third product: the loop must reach it, so nothing may stop it before.",
  ],
  checks: { "first-found": "The first product is found", "others-found": "The other products are found too", "missing": "A product that is not sold is announced" },
  skillChecks: { "web.steps-find.apply": ["first-found", "others-found", "missing"] },
  model: {
    load(w, { products, names }) {
      const answer = (name) => { const found = products.find((p) => p.name === name); return found ? `${name} costs €${found.price}` : `We do not sell: ${name}`; };
      w.first = answer(names[0]);
      w.second = answer(names[1]);
    },
    on() {},
  },
  scenarios(r) {
    const some = shelf(r, r.int(4, 7)), names = some.map((p) => p.name);
    const file = (check, label, products, asked, see = ["first", "second"], generated = false) => ({ check, label, given: { products, names: asked }, see, generated, actions: [] });
    return [
      file("first-found", "The oak lamp", SHELF, ["Oak lamp", "Pine shelf"], ["first"]),
      file("first-found", "The first of another shop", some, [names[0], names[1]], ["first"], true),
      file("others-found", "The third and the second", SHELF, ["Pine shelf", "Oak box"]),
      file("others-found", "The last and another one", some, [names.at(-1), names[r.int(1, names.length - 2)]], ["first", "second"], true),
      // The second question has an answer, so a function that always gives null fails.
      file("missing", "A garden chair, then the lantern", SHELF, ["Garden chair", "Paper lantern"]),
      file("missing", "Oak, which is only a part of a name", SHELF, ["Oak", "Oak box"]),
    ];
  },
};

// ---- 5. Build a new list -----------------------------------------------------------

const build = {
  id: "atlas.forms-steps-build",
  kind: "activity",
  title: "Make a new list",
  summary: "Choose the products a customer can buy, without touching the shop's list.",
  skills: ["web.steps-build.apply"],
  document: page("A present for less than…", line("count", "…"), list("presents", "Presents"), line("shop", "…")),
  given: { products: SHELF, budget: 24 },
  harness: ({ products, budget }) => `${WRITE}${LINES}const shopProducts = ${js(products)};
const shopPresents = presentsFor(shopProducts, ${budget});
shopWrite("count", "Presents up to €${budget}: " + shopPresents.length);
shopLines("presents", shopPresents.map(function (item) { return item.name; }));
shopWrite("shop", "In the shop: " + shopProducts.map(function (item) { return item.name; }).join(", "));`,
  concept: [
    "A loop can also fill a new list. Create it empty before the loop: const chosen = [];. Then chosen.push(item); adds an item at its end.",
    "push changes the list, so const is fine: chosen is always the same list, with more inside.",
    "Two conditions can be required together with &&, which means “and”: day.open && day.visits > 50 is true only if both parts are true.",
    "Do not remove items from the list you received. Someone else uses it too: here, the shop itself. Build your own list and give it back.",
  ],
  example: 'const days = [{ name: "Mon", visits: 40 }, { name: "Tue", visits: 95 }, { name: "Wed", visits: 60 }];\n\nfunction busyDays(list, limit) {\n  const busy = [];\n  for (const day of list) {\n    if (day.visits > limit) {\n      busy.push(day);\n    }\n  }\n  return busy;\n}\n\nconsole.log(busyDays(days, 50).length);    // 2\nconsole.log(busyDays(days, 500).length);   // 0, an empty list\nconsole.log(days.length);                  // 3, nothing was removed',
  brief: "A customer looks for a present and has a budget. Give back the products that they can buy today. The shop's code writes the list.",
  tasks: [
    "presentsFor(products, budget) gives back a new list with the products whose price is not above the budget. A price equal to the budget is fine.",
    "Leave out the products whose stock is 0. Keep the others in the same order.",
    "If nothing fits, give back an empty list.",
    "The list of the shop stays as it was.",
  ],
  starter: "function presentsFor(products, budget) {\n  const presents = [];\n  // Look at each product. Add the right ones with presents.push(product).\n  return products;\n}\n",
  solution: "function presentsFor(products, budget) {\n  const presents = [];\n  for (const product of products) {\n    if (product.price <= budget && product.stock > 0) {\n      presents.push(product);\n    }\n  }\n  return presents;\n}\n",
  solutionNote: "The new list starts empty, so “nothing fits” needs no special case. The products inside are the shop's own objects, but the shop's list was never changed: no item was added to it or removed from it.",
  hints: [
    "Start with the loop: for (const product of products) { … }.",
    "Inside, write if (product.price <= budget && product.stock > 0) { presents.push(product); }.",
    "At the end, give back your list: return presents; and not return products;.",
  ],
  checks: { "right-ones": "The right products are chosen, in order", "exact-budget": "A price equal to the budget is accepted", "out-of-stock": "Products without stock are left out", "nothing-fits": "Nothing fits: the list is empty and the shop is unchanged" },
  skillChecks: { "web.steps-build.apply": ["right-ones", "exact-budget", "out-of-stock", "nothing-fits"] },
  model: {
    load(w, { products, budget }) {
      const fits = products.filter((p) => p.price <= budget && p.stock > 0).map((p) => p.name);
      w.count = `Presents up to €${budget}: ${fits.length}`;
      show(w, "presents", fits);
      w.shop = `In the shop: ${products.map((p) => p.name).join(", ")}`;
    },
    on() {},
  },
  scenarios(r) {
    const see = ["count", "presents.items", "shop"];
    const some = shelf(r, r.int(5, 7), 1), prices = some.map((p) => p.price).sort((a, b) => a - b);
    const gone = some.map((p) => (p.price === prices[1] ? { ...p, stock: 0 } : p));
    const file = (check, label, products, budget, generated = false) => ({ check, label, given: { products, budget }, see, generated, actions: [] });
    return [
      file("right-ones", "Up to €30", SHELF, 30),
      file("right-ones", "Another shop", some, prices[2] + (prices[3] - prices[2] > 1 ? 1 : 0), true),
      file("exact-budget", "Exactly the price of the lamp", SHELF, 24),
      file("exact-budget", "Exactly one of the prices", some, prices[r.int(1, 3)], true),
      file("out-of-stock", "The box is gone", SHELF, 12),
      file("out-of-stock", "A cheap product is gone", gone, prices[2], true),
      file("nothing-fits", "A budget of €5", SHELF, 5),
    ];
  },
};

// ---- 6. filter and map ----------------------------------------------------------------

const functions = {
  id: "atlas.forms-steps-functions",
  kind: "activity",
  title: "The same loops, shorter",
  summary: "Meet filter and map: you give a function, and they do the loop.",
  skills: ["web.steps-functions.apply"],
  document: page("For the newsletter", list("titles", "Lines of the newsletter"), line("text", "…")),
  given: { products: SHELF },
  harness: ({ products }) => `${WRITE}${LINES}const shopProducts = ${js(products)};
const shopReady = available(shopProducts);
shopLines("titles", newsletterLines(shopReady));
shopWrite("text", "Products: " + shopReady.length + " of " + shopProducts.length);`,
  concept: [
    "Choosing items and changing each item are so common that lists can do these loops for you. You only write the small part that changes, as a function.",
    "list.filter(function (item) { return … ; }) gives a new list. Your function is called once for each item. The item stays if your function gives back true.",
    "list.map(function (item) { return … ; }) also gives a new list, with as many items. Each item is replaced by what your function gives back.",
    "You do not call the function yourself: you give it, and filter calls it. If you forget return inside it, filter keeps nothing and map gives a list full of undefined.",
    "Nothing is wrong with a loop and push. You will read filter and map in almost every program, so it is worth knowing both.",
  ],
  example: 'const days = [{ name: "Mon", visits: 40 }, { name: "Tue", visits: 95 }, { name: "Wed", visits: 60 }];\n\nconst busy = days.filter(function (day) {\n  return day.visits > 50;\n});\nconst texts = busy.map(function (day) {\n  return day.name + " (" + day.visits + ")";\n});\n\nconsole.log(texts.length);        // 2\nconsole.log(texts.join(", "));    // Tue (95), Wed (60)',
  brief: "The newsletter presents the products that customers can buy. Prepare the list, then one line of text for each product.",
  tasks: [
    "available(products) gives back a new list with the products whose stock is above 0.",
    "newsletterLines(products) gives back a list of texts, one for each product it receives: Oak lamp, €24.",
    "Use filter and map if you can. The tests also accept loops.",
  ],
  starter: "function available(products) {\n  return products.filter(function (product) {\n    // Give back true to keep this product.\n  });\n}\n\nfunction newsletterLines(products) {\n  return [];\n}\n",
  solution: 'function available(products) {\n  return products.filter(function (product) {\n    return product.stock > 0;\n  });\n}\n\nfunction newsletterLines(products) {\n  return products.map(function (product) {\n    return product.name + ", €" + product.price;\n  });\n}\n',
  solutionNote: "product.stock > 0 is already true or false, so it can be given back without an if. There are two returns in each function: the inner one answers for one product, the outer one gives back the finished list.",
  hints: [
    "In available, the inner function needs one line: return product.stock > 0;.",
    "newsletterLines has the same shape, with map in place of filter.",
    'Inside map, give back the text: return product.name + ", €" + product.price;.',
  ],
  checks: { "kept": "Only the products in stock are kept", "lines": "Each product has its line of text", "all-or-none": "A full shop and an empty one both work" },
  skillChecks: { "web.steps-functions.apply": ["kept", "lines", "all-or-none"] },
  model: {
    load(w, { products }) {
      const ready = products.filter((p) => p.stock > 0);
      show(w, "titles", ready.map((p) => `${p.name}, €${p.price}`));
      w.text = `Products: ${ready.length} of ${products.length}`;
    },
    on() {},
  },
  scenarios(r) {
    // The first product is always gone in the generated shop.
    const some = shelf(r, r.int(4, 7), 1).map((p, i) => (i === 0 ? { ...p, stock: 0 } : p));
    const full = SHELF.map((p) => ({ ...p, stock: 1 }));
    const file = (check, label, products, see, generated = false) => ({ check, label, given: { products }, see, generated, actions: [] });
    return [
      file("kept", "The oak box is gone", SHELF, ["text"]),
      file("kept", "Another shop", some, ["text"], true),
      file("lines", "Three lines", SHELF, ["titles.items"]),
      file("lines", "Another shop", some, ["titles.items"], true),
      file("all-or-none", "One piece of everything", full, ["titles.items", "text"]),
      file("all-or-none", "Everything is gone", SHELF.map((p) => ({ ...p, stock: 0 })).concat({ name: "Cork board", price: 15, stock: 1 }), ["titles.items", "text"]),
    ];
  },
};

// ---- 7. Places again: one day and the day before ------------------------------

const VISITS = [80, 95, 60, 75];

const days = {
  id: "atlas.forms-steps-days",
  kind: "activity",
  title: "Better than yesterday?",
  summary: "Compare the last two numbers of a list, and find the number of one day.",
  skills: ["web.steps-place.apply"],
  document: page("Visits to the shop", line("change", "…"), line("day", "…")),
  given: { visits: VISITS, day: 2 },
  harness: ({ visits, day }) => `${WRITE}const shopVisits = ${js(visits)};
shopWrite("change", "Since yesterday: " + change(shopVisits));
shopWrite("day", "Day ${day}: " + visitsOn(shopVisits, ${day}));`,
  concept: [
    "The place of a value can be calculated. If list.length - 1 is the last place, list.length - 2 is the one just before.",
    "People count days from 1, and lists count places from 0. So day 1 stands at place 0, and day 5 at place 4: the place is always one less than the day.",
    "Before you use a place, ask whether it exists. The smallest place is 0 and the largest is list.length - 1.",
    "Zero is a real value. A day with 0 visits is known: it is not a missing day.",
  ],
  example: 'const heights = [120, 124, 131];\nconst last = heights.length - 1;\n\nconsole.log(heights[last] - heights[last - 1]);   // 7\n\nconst birthday = 2;                 // the second one\nconsole.log(heights[birthday - 1]); // 124',
  brief: "Every evening, the shop adds the number of visits of the day to a list. The owner wants two answers: how much changed since yesterday, and how many visits there were on a given day.",
  tasks: [
    "change(visits) gives back the last number minus the one before. After [80, 95, 60, 75] it is 15. After a quieter day it is below zero: -35.",
    "With fewer than two days in the list, change gives back the text Not enough days.",
    "visitsOn(visits, day) gives back the visits of one day. The first day is day 1.",
    "If this day is not in the list, visitsOn gives back the text Unknown day.",
  ],
  starter: "function change(visits) {\n  // The last number, minus the one before.\n}\n\nfunction visitsOn(visits, day) {\n  return visits[day];\n}\n",
  solution: 'function change(visits) {\n  if (visits.length < 2) {\n    return "Not enough days";\n  }\n  const last = visits.length - 1;\n  return visits[last] - visits[last - 1];\n}\n\nfunction visitsOn(visits, day) {\n  if (day < 1 || day > visits.length) {\n    return "Unknown day";\n  }\n  return visits[day - 1];\n}\n',
  solutionNote: "In visitsOn, the limits are written in days, as people say them: from 1 to visits.length. Only then is the day changed into a place, with day - 1.",
  hints: [
    "Write const last = visits.length - 1; then use visits[last] and visits[last - 1].",
    "visits[day] gives the day after the one you want. Which place does day 1 have?",
    'Before you read the list: if (day < 1 || day > visits.length) { return "Unknown day"; }. In change, look at visits.length in the same way.',
  ],
  checks: { "since-yesterday": "The change since yesterday is right", "one-day": "The visits of a day are right, even 0", "missing-days": "Missing days are explained" },
  skillChecks: { "web.steps-place.apply": ["since-yesterday", "one-day", "missing-days"] },
  model: {
    load(w, { visits, day }) {
      w.change = `Since yesterday: ${visits.length < 2 ? "Not enough days" : visits.at(-1) - visits.at(-2)}`;
      w.day = `Day ${day}: ${visits[day - 1] ?? "Unknown day"}`;
    },
    on() {},
  },
  scenarios(r) {
    const some = Array.from({ length: r.int(3, 9) }, (_, i) => 100 + 11 * i + r.int(0, 10));
    const down = [...some].reverse();
    const file = (check, label, visits, day, see, generated = false) => ({ check, label, given: { visits, day }, see, generated, actions: [] });
    return [
      file("since-yesterday", "Four days", VISITS, 2, ["change"]),
      file("since-yesterday", "A quieter day", [80, 95, 60], 1, ["change"]),
      file("since-yesterday", "Other days", down, 1, ["change"], true),
      file("one-day", "The second day", VISITS, 2, ["day"]),
      file("one-day", "The very first day", VISITS, 1, ["day"]),
      file("one-day", "The shop was closed on day 3", [40, 52, 0, 61], 3, ["day"]),
      file("one-day", "The last day of another list", some, some.length, ["day"], true),
      file("missing-days", "One day only", [80], 2, ["change", "day"]),
      file("missing-days", "No list yet, and day 0", [], 0, ["change", "day"]),
      file("missing-days", "Two days are enough", [30, 42], 3, ["change", "day"]),
    ];
  },
};

// ---- 8. A function that receives a function -------------------------------------

const PARCELS = [
  { customer: "Mina", city: "Bergen", days: 2, sent: true },
  { customer: "Omar", city: "Lisbon", days: 6, sent: true },
  { customer: "Ines", city: "Bergen", days: 9, sent: false },
  { customer: "Rosa", city: "Osaka", days: 4, sent: true },
];

const parcels = {
  id: "atlas.forms-steps-parcels",
  kind: "activity",
  title: "Ask any question to a list",
  summary: "Use filter and map with a limit you receive, then write a function that receives a function.",
  skills: ["web.steps-functions.apply"],
  document: page("Parcels on their way", list("labels", "Labels of the slow parcels"), line("sent", "…"), line("city", "…")),
  given: { parcels: PARCELS, limit: 5 },
  harness: ({ parcels: all, limit }) => `${WRITE}${LINES}const shopParcels = ${js(all)};
shopLines("labels", slowLabels(shopParcels, ${limit}));
shopWrite("sent", "Sent: " + countIf(shopParcels, function (parcel) { return parcel.sent; }));
shopWrite("city", "To ${all[0].city}: " + countIf(shopParcels, function (parcel) { return parcel.city === ${js(all[0].city)}; }));`,
  concept: [
    "filter and map can follow each other: filter keeps some items, and map turns each of the kept ones into a text. The order matters, because after map the objects are gone.",
    "The function you give can use the values around it. If your function receives limit, the inner function can write item.days > limit.",
    "You can write your own function that receives a function. Its parameter is then the name of a function, and you call it with brackets: test(item).",
    "This is what filter does inside: it calls your function once for each item, and looks at the answer.",
  ],
  example: 'function sumOf(list, valueOf) {\n  let sum = 0;\n  for (const item of list) {\n    sum = sum + valueOf(item);\n  }\n  return sum;\n}\n\nconst boxes = [{ weight: 2, width: 30 }, { weight: 5, width: 20 }];\n\nconsole.log(sumOf(boxes, function (box) { return box.weight; })); // 7\nconsole.log(sumOf(boxes, function (box) { return box.width; }));  // 50',
  brief: "The shop follows its parcels. It wants the labels of the slow ones, and it asks a new question every day: how many are sent? How many go to Bergen? One function must answer them all.",
  tasks: [
    "slowLabels(parcels, limit) gives back a list of texts for the parcels that take more than limit days: Omar, Lisbon (6 days).",
    "countIf(list, test) gives back the number of items for which test(item) gives back true. test is a function: the shop writes it, you only call it.",
    "countIf must work for any list and any question. Without an item, it gives back 0.",
  ],
  starter: "function slowLabels(parcels, limit) {\n  return [];\n}\n\nfunction countIf(list, test) {\n  // Call test(item) for each item of the list.\n}\n",
  solution: 'function slowLabels(parcels, limit) {\n  const slow = parcels.filter(function (parcel) {\n    return parcel.days > limit;\n  });\n  return slow.map(function (parcel) {\n    return parcel.customer + ", " + parcel.city + " (" + parcel.days + " days)";\n  });\n}\n\nfunction countIf(list, test) {\n  let count = 0;\n  for (const item of list) {\n    if (test(item)) {\n      count = count + 1;\n    }\n  }\n  return count;\n}\n',
  solutionNote: "countIf knows nothing about parcels. It goes through a list and asks, and the question comes from outside. A shorter way is return list.filter(test).length; here test is given to filter without brackets, because filter will call it.",
  hints: [
    "In slowLabels, keep the slow parcels first: parcels.filter(function (parcel) { return parcel.days > limit; }). Then use map on the result.",
    "In countIf, start a count at 0 and go through the list, as you did to count the products that run low.",
    "For each item: if (test(item)) { count = count + 1; }. Do not write parcel.sent in countIf: the shop asks other questions.",
  ],
  checks: { "slow-labels": "The slow parcels have their label", "the-limit": "The limit is the one received", "any-question": "Every question gets its number" },
  skillChecks: { "web.steps-functions.apply": ["slow-labels", "the-limit", "any-question"] },
  model: {
    load(w, { parcels: all, limit }) {
      show(w, "labels", all.filter((p) => p.days > limit).map((p) => `${p.customer}, ${p.city} (${p.days} days)`));
      w.sent = `Sent: ${all.filter((p) => p.sent).length}`;
      w.city = `To ${all[0].city}: ${all.filter((p) => p.city === all[0].city).length}`;
    },
    on() {},
  },
  scenarios(r) {
    const cities = ["Bergen", "Lisbon", "Osaka"];
    const limit = r.int(3, 5);
    // The first three: one at the limit, one above, one below.
    const some = r.people(r.int(4, 6)).map(({ name }, i) => ({ customer: name.split(" ")[0], city: r.pick(cities), days: [limit, limit + r.int(1, 4), limit - 1][i] ?? r.int(1, 12), sent: i === 0 || (i !== 1 && r.pick([true, false])) }));
    const file = (check, label, all, max, see, generated = false) => ({ check, label, given: { parcels: all, limit: max }, see, generated, actions: [] });
    return [
      file("slow-labels", "More than five days", PARCELS, 5, ["labels.items"]),
      file("slow-labels", "Other parcels", some, limit, ["labels.items"], true),
      file("the-limit", "More than four days: Rosa's parcel is not slow", PARCELS, 4, ["labels.items"]),
      file("the-limit", "More than eight days", PARCELS, 8, ["labels.items"]),
      file("any-question", "Sent, and to Bergen", PARCELS, 5, ["sent", "city"]),
      file("any-question", "Nothing is sent", PARCELS.map((p) => ({ ...p, sent: false })), 5, ["sent", "city"]),
      file("any-question", "Other parcels", some, limit, ["sent", "city"], true),
    ];
  },
};

// ---- 9. Project: the end of the day ----------------------------------------------------

const totalOf = (order) => order.lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
const sold = (name, price, quantity) => ({ name, price, quantity });
const DAY = [
  { customer: "Mina", paid: true, lines: [sold("Oak lamp", 24, 2), sold("Oak box", 12, 1)] },
  { customer: "Omar", paid: false, lines: [sold("Pine shelf", 38, 1)] },
  { customer: "Ines", paid: true, lines: [sold("Paper lantern", 9, 3), sold("Pine shelf", 38, 2)] },
];

const evening = {
  id: "atlas.forms-steps-evening",
  kind: "project",
  title: "Harbor & Pine, end of the day",
  summary: "Close the day: what was earned, who still has to pay, and the biggest order.",
  skills: ["web.steps-loop.apply", "web.steps-find.apply", "web.steps-build.apply", "web.steps-object.apply"],
  document: page("End of the day", line("earned", "…"), line("biggest", "…"), line("waiting", "…"), list("reminders", "People who have not paid yet")),
  given: { orders: DAY },
  harness: ({ orders }) => `${WRITE}${LINES}const shopOrders = ${js(orders)};
shopWrite("earned", "Earned: €" + earned(shopOrders));
const shopBiggest = biggestOrder(shopOrders);
shopWrite("biggest", shopBiggest ? "Biggest order: " + shopBiggest.customer + ", €" + orderTotal(shopBiggest) : "No orders today");
const shopNames = notPaid(shopOrders);
shopWrite("waiting", "Not paid yet: " + shopNames.length);
shopLines("reminders", shopNames);`,
  concept: [
    "Real data is often a list of objects that hold lists themselves. Here, an order has its own list: order.lines. Go one level at a time.",
    "Write one function for one order first: orderTotal(order). The other functions can then call it for each order, and none of them has to know what a line looks like.",
    "To keep the biggest order and not only its amount, start with null. Take the order if you have none yet, or if its total is higher than the total of the one you keep: with || , which means “or”, the second part is read only when the first is false.",
  ],
  example: 'const classes = [\n  { teacher: "Yuki", marks: [12, 15] },\n  { teacher: "Paul", marks: [18, 9, 14] },\n];\n\nfunction sumOf(group) {\n  let sum = 0;\n  for (const mark of group.marks) {\n    sum = sum + mark;\n  }\n  return sum;\n}\n\nfor (const group of classes) {\n  console.log(group.teacher, sumOf(group));   // Yuki 27, then Paul 41\n}',
  brief: "The shop closes. Its owner wants to know what came in today, who has not paid yet and which order was the biggest. Write the four functions.",
  tasks: [
    "An order looks like this: { customer: \"Mina\", paid: true, lines: [{ name: \"Oak lamp\", price: 24, quantity: 2 }, … ] }.",
    "orderTotal(order) gives back the amount of one order: price × quantity, for each line, added together.",
    "earned(orders) gives back the total of the orders that are paid. The others do not count.",
    "notPaid(orders) gives back the list of the names of the customers who have not paid, in the order of the day.",
    "biggestOrder(orders) gives back the order with the highest total, paid or not. If two are equal, keep the first. Without any order, give back null.",
  ],
  starter: "function orderTotal(order) {\n  // Go through order.lines.\n  return 0;\n}\n\nfunction earned(orders) {\n  // Add the total of each order that is paid.\n}\n\nfunction notPaid(orders) {\n  // Build a new list of names.\n  return [];\n}\n\nfunction biggestOrder(orders) {\n  // Keep the best order seen so far.\n  return null;\n}\n",
  solution: "function orderTotal(order) {\n  let total = 0;\n  for (const line of order.lines) {\n    total = total + line.price * line.quantity;\n  }\n  return total;\n}\n\nfunction earned(orders) {\n  let sum = 0;\n  for (const order of orders) {\n    if (order.paid) {\n      sum = sum + orderTotal(order);\n    }\n  }\n  return sum;\n}\n\nfunction notPaid(orders) {\n  const names = [];\n  for (const order of orders) {\n    if (!order.paid) {\n      names.push(order.customer);\n    }\n  }\n  return names;\n}\n\nfunction biggestOrder(orders) {\n  let biggest = null;\n  for (const order of orders) {\n    if (biggest === null || orderTotal(order) > orderTotal(biggest)) {\n      biggest = order;\n    }\n  }\n  return biggest;\n}\n",
  solutionNote: "orderTotal is written once and used in three places. If the shop adds a discount one day, only this function changes. With > and not >=, an equal order does not take the place of the first one.",
  hints: [
    "Begin with orderTotal and press Run page. In the page, Mina's order is €60 and Ines's is €103.",
    "earned is a sum with an if (order.paid). notPaid is a new list with if (!order.paid): the ! means “not”.",
    "In biggestOrder: let biggest = null; then, for each order, if (biggest === null || orderTotal(order) > orderTotal(biggest)) { biggest = order; }.",
  ],
  checks: { "earned": "Only paid orders are added", "reminders": "The people who have not paid are listed", "biggest": "The biggest order is found, paid or not", "equal-orders": "Between two equal orders, the first is kept", "quiet-day": "A day without orders works" },
  skillChecks: {
    "web.steps-object.apply": ["earned", "biggest"],
    "web.steps-loop.apply": ["earned", "quiet-day"],
    "web.steps-find.apply": ["biggest", "equal-orders", "quiet-day"],
    "web.steps-build.apply": ["reminders"],
  },
  model: {
    load(w, { orders }) {
      w.earned = `Earned: €${orders.filter((o) => o.paid).reduce((sum, o) => sum + totalOf(o), 0)}`;
      const best = orders.reduce((kept, o) => (kept === null || totalOf(o) > totalOf(kept) ? o : kept), null);
      w.biggest = best ? `Biggest order: ${best.customer}, €${totalOf(best)}` : "No orders today";
      const names = orders.filter((o) => !o.paid).map((o) => o.customer);
      w.waiting = `Not paid yet: ${names.length}`;
      show(w, "reminders", names);
    },
    on() {},
  },
  scenarios(r) {
    const people = r.people(5).map((p) => p.name);
    // At least one order of each kind, whatever the seed.
    const day = people.map((customer, i) => ({ customer, paid: i === 1 ? false : i === 2 ? true : r.int(0, 1) === 1, lines: r.products(r.int(1, 3)).map(({ name, price }) => sold(name, price, r.int(1, 4))) }));
    const equal = [
      { customer: "Paul", paid: true, lines: [sold("Oak box", 12, 1)] },
      { customer: "Sana", paid: true, lines: [sold("Oak lamp", 24, 2)] },
      { customer: "Hugo", paid: false, lines: [sold("Oak box", 12, 4)] },
    ];
    const file = (check, label, orders, see, generated = false) => ({ check, label, given: { orders }, see, generated, actions: [] });
    return [
      file("earned", "Three orders, two are paid", DAY, ["earned"]),
      file("earned", "Another day", day, ["earned"], true),
      file("reminders", "Only Omar", DAY, ["waiting", "reminders.items"]),
      file("reminders", "Another day", day, ["waiting", "reminders.items"], true),
      file("biggest", "The last order is the biggest", DAY, ["biggest"]),
      file("biggest", "Another day", day, ["biggest"], true),
      file("equal-orders", "Sana and Hugo both reach €48", equal, ["biggest"]),
      file("quiet-day", "Nobody came", [], ["earned", "biggest", "waiting"]),
    ];
  },
};

export const STEPS_ITEMS = Object.freeze([place, object, loop, find, build, functions, days, parcels, evening].map((item, index) => Object.freeze({ ...item, version: 1, number: index + 1, module: "2B" })));
