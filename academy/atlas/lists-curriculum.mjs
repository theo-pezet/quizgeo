// ATLAS Module 5 — Lists and data (atlas-lists-curriculum@1).
//
// Same rules as Module 4 (forms-curriculum.mjs): a page, a reference model kept
// on the Academy side, frozen once published. Pages use the version 2 contract:
// a JSON data block, and elements created by the learner's code.
//
// Ids start with "atlas.forms-" on purpose. The storage section accepts them
// since QA9, so an older page keeps these records instead of refusing them.
import { FORMS_LIST_CONTRACT } from "./forms-protocol.mjs";
import { button, checkbox, choice, click, el, field, line, pick, status, type } from "./forms-page.mjs";

export const LIST_POLICY = "atlas-lists-durable@1";
export const LIST_SKILLS = Object.freeze({
  "web.lists-render.apply": "Build a page section from a list of data",
  "web.lists-filter.apply": "Search and filter a list while the user types",
  "web.lists-transform.apply": "Sort and select data without damaging the original",
  "web.lists-actions.apply": "Give every line working buttons",
  "web.lists-debug.apply": "Find and fix the bugs of a list page",
});

// ---- Page and data ------------------------------------------------------

const DATA_ID = "shop-data";
const shop = (title, data, ...content) => ({
  contract: FORMS_LIST_CONTRACT,
  nodes: [el("main", {}, el("h1", {}, title), ...content), el("script", { type: "application/json", id: DATA_ID }, JSON.stringify(data))],
});
const list = (id, label) => el("ul", { id, "aria-label": label });
const plain = (id, text) => button(id, text, { type: "button" });

const CATALOGUE = [
  { name: "Oak lamp", price: 24, category: "lighting", stock: 3 },
  { name: "Pine shelf", price: 35, category: "storage", stock: 2 },
  { name: "Desk light", price: 18, category: "lighting", stock: 0 },
  { name: "Harbor table", price: 120, category: "tables", stock: 1 },
  { name: "Oak box", price: 12, category: "storage", stock: 5 },
];
const CATEGORIES = [["all", "All"], ["lighting", "Lighting"], ["storage", "Storage"], ["tables", "Tables"]];
const FILTERS = CATEGORIES.slice(1).map(([id]) => id);

// ---- Rules shared by the reference models -------------------------------

const priced = (p) => `${p.name}: €${p.price}`;
const show = (w, id, lines) => { w[`${id}.items`] = lines.join(" | "); };
const load = (w) => JSON.parse(w[DATA_ID]);
const press = (target, item, name) => ({ type: "press", target, value: { item, button: name } });
const READ = `const products = JSON.parse(document.querySelector("#${DATA_ID}").textContent);\n`;

const catalogue = {
  id: "atlas.forms-list-catalogue",
  kind: "activity",
  title: "Build a list from data",
  summary: "Turn the shop's products into lines on the page.",
  skills: ["web.lists-render.apply"],
  document: shop("Harbor & Pine catalogue", CATALOGUE, line("count", "…"), list("products", "Products")),
  concept: [
    "A shop does not write its page again for each new product. It keeps a list of data, and code builds one line per product.",
    "Here the data is in the page, as JSON text. JSON.parse turns this text into an array of objects. The tests replace the data with other products, so never write a product name in your code.",
    'Building a line takes three steps: document.createElement("li") makes the element, textContent fills it, and list.append(line) puts it in the page. Without append, nothing is visible.',
  ],
  example: 'const cities = JSON.parse(document.querySelector("#cities-data").textContent);\nconst list = document.querySelector("#cities");\n\nfor (const city of cities) {\n  const line = document.createElement("li");\n  line.textContent = city.name + " (" + city.country + ")";\n  list.append(line);\n}',
  brief: "The catalogue page of Harbor & Pine is empty. Fill it from the shop's data.",
  tasks: [
    "Add one li to #products for each product, in the order of the data, with the text NAME: €PRICE. Example: Oak lamp: €24",
    "Write the number of products in #count: 5 products. With only one, write: 1 product",
    "If there is no product, write in #count: No products yet.",
  ],
  starter: `${READ}const list = document.querySelector("#products");\nconst count = document.querySelector("#count");\n\n// Each product is an object: product.name and product.price.\n`,
  solution: `${READ}const list = document.querySelector("#products");\nconst count = document.querySelector("#count");\n\nfor (const product of products) {\n  const line = document.createElement("li");\n  line.textContent = product.name + ": €" + product.price;\n  list.append(line);\n}\n\nif (products.length === 0) {\n  count.textContent = "No products yet.";\n} else if (products.length === 1) {\n  count.textContent = "1 product";\n} else {\n  count.textContent = products.length + " products";\n}\n`,
  solutionNote: "The loop works for five products, for one and for none. textContent shows a name exactly as it is written, even if it contains < or &, so a product name can never become HTML.",
  hints: [
    "Start with for (const product of products) { ... } and log product.name to see that the loop works.",
    'Inside the loop: const line = document.createElement("li"); then line.textContent = ...; then list.append(line);',
    "The count has three cases: products.length === 0, products.length === 1, and all the others.",
  ],
  checks: { "every-product": "Every product has its line", "count-right": "The count is right, even for one or none" },
  skillChecks: { "web.lists-render.apply": ["every-product", "count-right"] },
  model: {
    load(w) {
      const products = load(w);
      show(w, "products", products.map(priced));
      w.count = products.length === 0 ? "No products yet." : products.length === 1 ? "1 product" : `${products.length} products`;
    },
    on() {},
  },
  scenarios(r) {
    const see = ["products.items"];
    return [
      { check: "every-product", label: "The shop's five products", see, actions: [] },
      { check: "every-product", label: "Other products", generated: true, see, data: r.products(r.int(3, 6)), actions: [] },
      { check: "every-product", label: "A name with special characters", see, data: [{ name: "Shelf <large> & deep", price: 41 }, { name: "Oak lamp", price: 24 }], actions: [] },
      { check: "count-right", label: "Several products", generated: true, see: ["count"], data: r.products(r.int(2, 8)), actions: [] },
      { check: "count-right", label: "Only one product", see: ["count"], data: [{ name: "Oak lamp", price: 24 }], actions: [] },
      { check: "count-right", label: "No product", see: ["count", "products.items"], data: [], actions: [] },
    ];
  },
};

const matching = (products, w) => products.filter((p) => p.name.toLowerCase().includes(w["search.value"].trim().toLowerCase()) && (w["category.value"] === undefined || w["category.value"] === "all" || p.category === w["category.value"]));

const search = {
  id: "atlas.forms-list-search",
  kind: "activity",
  title: "Search while the customer types",
  summary: "Redraw the list so that it always matches the search and the category.",
  skills: ["web.lists-filter.apply"],
  document: shop("Find a product", CATALOGUE, field("Search by name", "search", { type: "text" }), choice("Category", "category", CATEGORIES), line("count", "…", { role: "status" }), list("products", "Products")),
  concept: [
    "Never repair the list line by line. Write one show() function that empties the list and draws it again from the data. Call it once at the start and after every change.",
    "list.replaceChildren() empties the list. If you forget it, the old lines stay above the new ones.",
    'array.filter(function (item) { return ...; }) gives a new array with the items for which the answer is true. The original array keeps everything, so clearing the search brings all products back.',
    '"Oak lamp".indexOf("oak") is -1, because O and o are different characters. Compare both texts in lower case with toLowerCase().',
  ],
  example: 'function show() {\n  const wanted = town.value.toLowerCase();\n  const found = people.filter(function (person) {\n    return person.town.toLowerCase().indexOf(wanted) !== -1;\n  });\n  list.replaceChildren();\n  for (const person of found) {\n    const line = document.createElement("li");\n    line.textContent = person.name;\n    list.append(line);\n  }\n}\n\ntown.addEventListener("input", show);\nshow();',
  brief: "Customers want to find a product quickly. The list must follow the search field and the category at every moment.",
  tasks: [
    "Show in #products only the products that match, in the order of the data, with the text NAME: €PRICE",
    "A product matches when its name contains the search text and its category is the chosen one. Ignore capital letters and the spaces around the search text. All accepts every category.",
    "Write in #count: 2 of 5 products (matching, then total). If nothing matches, write: No product matches.",
    "All of this is correct when the page opens and after every change.",
  ],
  starter: `${READ}const search = document.querySelector("#search");\nconst category = document.querySelector("#category");\nconst count = document.querySelector("#count");\nconst list = document.querySelector("#products");\n\nfunction show() {\n  // 1. Choose the matching products. 2. Empty the list. 3. Draw it again.\n}\n\nshow();\n`,
  solution: `${READ}const search = document.querySelector("#search");\nconst category = document.querySelector("#category");\nconst count = document.querySelector("#count");\nconst list = document.querySelector("#products");\n\nfunction show() {\n  const wanted = search.value.trim().toLowerCase();\n  const found = products.filter(function (product) {\n    const nameOk = product.name.toLowerCase().indexOf(wanted) !== -1;\n    const categoryOk = category.value === "all" || product.category === category.value;\n    return nameOk && categoryOk;\n  });\n  list.replaceChildren();\n  for (const product of found) {\n    const line = document.createElement("li");\n    line.textContent = product.name + ": €" + product.price;\n    list.append(line);\n  }\n  count.textContent = found.length === 0 ? "No product matches." : found.length + " of " + products.length + " products";\n}\n\nsearch.addEventListener("input", show);\ncategory.addEventListener("change", show);\nshow();\n`,
  solutionNote: "Both filters are read each time from the page, then applied to the full products array. That is why changing one never forgets the other, and why erasing the search needs no extra code.",
  hints: [
    "First make show() draw all the products, then call it when the page opens. Add the filter after that.",
    "An empty search is contained in every name: text.indexOf(\"\") is 0. No special case is needed.",
    'Both conditions together: return nameOk && (category.value === "all" || product.category === category.value);',
  ],
  checks: { "opens-full": "The page opens with all products", "search-works": "The search finds the right products", "filters-combine": "Search and category work together", "nothing-found": "An empty result is explained, then forgotten" },
  skillChecks: { "web.lists-filter.apply": ["opens-full", "search-works", "filters-combine", "nothing-found"] },
  model: {
    load(w) { this.on({}, w); },
    on(_event, w) {
      const products = load(w);
      const found = matching(products, w);
      show(w, "products", found.map(priced));
      w.count = found.length ? `${found.length} of ${products.length} products` : "No product matches.";
    },
  },
  scenarios(r) {
    const see = ["products.items", "count"];
    const data = r.products(6);
    const one = r.pick(data);
    const word = one.name.split(" ")[1];
    return [
      { check: "opens-full", label: "Open the page", see, actions: [] },
      { check: "opens-full", label: "Open the page with other products", generated: true, see, data, actions: [] },
      { check: "search-works", label: "Type oak, then erase it", see, actions: [type("search", "o"), type("search", "oak"), type("search", "")] },
      { check: "search-works", label: "Capital letters and spaces", see, actions: [type("search", "LIGHT"), type("search", "  shelf ")] },
      { check: "search-works", label: "Another search", generated: true, see, data, actions: [type("search", word), type("search", one.name.slice(0, 4).toUpperCase())] },
      { check: "filters-combine", label: "Oak products, then only storage", see, actions: [type("search", "oak"), pick("category", "storage"), pick("category", "all")] },
      { check: "filters-combine", label: "A category, then a search", generated: true, see, data, actions: [pick("category", one.category), type("search", word), pick("category", r.pick(FILTERS)), type("search", "")] },
      { check: "nothing-found", label: "A search without result", see, actions: [type("search", "sofa"), type("search", "")] },
    ];
  },
};

const ORDERS = [["shop", "As in the shop"], ["cheap", "Cheapest first"], ["expensive", "Most expensive first"], ["name", "By name"]];
const sorted = (products, order) => (order === "shop" ? products : [...products].sort((a, b) => (order === "cheap" ? a.price - b.price : order === "expensive" ? b.price - a.price : a.name < b.name ? -1 : a.name > b.name ? 1 : 0)));

const sorting = {
  id: "atlas.forms-list-sorting",
  kind: "activity",
  title: "Sort without losing the original order",
  summary: "Order the products by price or name, and still find the shop's own order.",
  skills: ["web.lists-transform.apply"],
  document: shop("Choose an order", CATALOGUE, choice("Order", "order", ORDERS), checkbox("Only products in stock", "available"), line("cheapest", "…"), list("products", "Products")),
  concept: [
    "array.sort changes the array itself. After products.sort(...), the shop's order is lost for good. Work on a copy: products.slice() gives a new array with the same items.",
    "sort needs to know which of two items comes first. For numbers: function (a, b) { return a.price - b.price; }. A negative answer puts a first. Without this function, sort compares texts, and 120 comes before 18. The answer is a number: a.price > b.price gives true or false, and Chrome then leaves the list as it was.",
    'Texts cannot be subtracted. Compare them: if (a.name < b.name) { return -1; } and return 1 in the other case.',
  ],
  example: 'const byAge = people.slice().sort(function (a, b) {\n  return a.age - b.age;\n});\n\nconsole.log(byAge[0].name + " is the youngest");\nconsole.log(people[0].name + " is still first in the original list");',
  brief: "Customers want to compare prices, then come back to the order chosen by the shop.",
  tasks: [
    "Show the products in #products with the text NAME: €PRICE, in the order chosen in #order: shop (order of the data), cheap, expensive or name.",
    "When #available is ticked, show only the products whose stock is more than 0.",
    "Write in #cheapest the cheapest product shown: Cheapest: NAME, €PRICE. If no product is shown, write: Nothing in stock.",
    "All of this is correct when the page opens and after every change, including when the customer comes back to the shop's order.",
  ],
  starter: `${READ}const order = document.querySelector("#order");\nconst available = document.querySelector("#available");\nconst cheapest = document.querySelector("#cheapest");\nconst list = document.querySelector("#products");\n\nfunction byPrice(a, b) {\n  // Negative when a comes first.\n  return 0;\n}\n\nfunction show() {\n  // Copy, select, sort, then draw.\n}\n\nshow();\n`,
  solution: `${READ}const order = document.querySelector("#order");\nconst available = document.querySelector("#available");\nconst cheapest = document.querySelector("#cheapest");\nconst list = document.querySelector("#products");\n\nfunction byPrice(a, b) {\n  return a.price - b.price;\n}\nfunction byPriceDown(a, b) {\n  return b.price - a.price;\n}\nfunction byName(a, b) {\n  return a.name < b.name ? -1 : 1;\n}\n\nfunction show() {\n  const shown = products.filter(function (product) {\n    return !available.checked || product.stock > 0;\n  });\n  const best = shown.slice().sort(byPrice)[0];\n  if (order.value === "cheap") {\n    shown.sort(byPrice);\n  } else if (order.value === "expensive") {\n    shown.sort(byPriceDown);\n  } else if (order.value === "name") {\n    shown.sort(byName);\n  }\n  list.replaceChildren();\n  for (const product of shown) {\n    const line = document.createElement("li");\n    line.textContent = product.name + ": €" + product.price;\n    list.append(line);\n  }\n  cheapest.textContent = best ? "Cheapest: " + best.name + ", €" + best.price : "Nothing in stock.";\n}\n\norder.addEventListener("change", show);\navailable.addEventListener("change", show);\nshow();\n`,
  solutionNote: "filter already gives a new array, so sorting it leaves products untouched. The cheapest product is found on one more copy, because the customer may have asked for another order.",
  hints: [
    "Begin with the shop's order and the checkbox. products.filter(...) gives a new array that you may sort safely.",
    "For the prices: shown.sort(function (a, b) { return a.price - b.price; }). For the most expensive first, swap a and b.",
    "For #cheapest, sort another copy by price and take its first item: shown.slice().sort(byPrice)[0]. With an empty array, this is undefined.",
  ],
  checks: { "orders-right": "Each order is right", "shop-order-kept": "The shop's order comes back", "stock-only": "Only products in stock when asked", "cheapest-right": "The cheapest product shown is named" },
  skillChecks: { "web.lists-transform.apply": ["orders-right", "shop-order-kept", "stock-only", "cheapest-right"] },
  model: {
    load(w) { this.on({}, w); },
    on(_event, w) {
      const shown = sorted(load(w).filter((p) => !w["available.checked"] || p.stock > 0), w["order.value"]);
      const [best] = sorted(shown, "cheap");
      show(w, "products", shown.map(priced));
      w.cheapest = best ? `Cheapest: ${best.name}, €${best.price}` : "Nothing in stock.";
    },
  },
  scenarios(r) {
    const see = ["products.items"];
    const data = r.products(5);
    data[r.int(0, 4)].stock = 0;
    const [first, second] = r.pick([["cheap", "expensive"], ["name", "cheap"], ["expensive", "name"]]);
    return [
      { check: "orders-right", label: "Cheapest, then most expensive first", see, actions: [pick("order", "cheap"), pick("order", "expensive")] },
      { check: "orders-right", label: "By name", see, actions: [pick("order", "name")] },
      { check: "orders-right", label: "Other products", generated: true, see, data, actions: [pick("order", first), pick("order", second)] },
      { check: "shop-order-kept", label: "Back to the shop's order", see, actions: [pick("order", "cheap"), pick("order", "shop"), pick("order", "name"), pick("order", "shop")] },
      { check: "stock-only", label: "Tick, sort, then untick", see, actions: [pick("available", true), pick("order", "cheap"), pick("available", false)] },
      { check: "stock-only", label: "Other products in stock", generated: true, see, data, actions: [pick("order", first), pick("available", true)] },
      { check: "cheapest-right", label: "The cheapest one, whatever the order", see: ["cheapest"], actions: [pick("order", "expensive"), pick("available", true)] },
      { check: "cheapest-right", label: "The cheapest one is out of stock", see: ["cheapest"], data: [{ name: "Oak lamp", price: 24, stock: 2 }, { name: "Tin cup", price: 6, stock: 0 }, { name: "Pine shelf", price: 35, stock: 1 }], actions: [pick("available", true), pick("available", false)] },
      { check: "cheapest-right", label: "Nothing in stock at all", see: ["cheapest", "products.items"], data: [{ name: "Oak lamp", price: 24, stock: 0 }], actions: [pick("available", true)] },
    ];
  },
};

const CART = [{ name: "Oak lamp", price: 24, quantity: 1 }, { name: "Pine shelf", price: 35, quantity: 2 }, { name: "Oak box", price: 12, quantity: 1 }];
const cartLine = (c) => `${c.name} x${c.quantity}: €${c.price * c.quantity}`;
const sum = (cart) => cart.reduce((n, c) => n + c.price * c.quantity, 0);

const cart = {
  id: "atlas.forms-list-cart",
  kind: "activity",
  title: "Buttons on every line",
  summary: "Add one, remove one, and keep the total right.",
  skills: ["web.lists-actions.apply"],
  document: shop("Your cart", CART, list("cart", "Cart"), line("total", "…", { role: "status" })),
  concept: [
    "Each line gets its own buttons, created in the loop. The function given to addEventListener remembers the item of its own turn of the loop, so each button knows its product.",
    "A click changes the data first: item.quantity = item.quantity + 1. Then show() draws the page again from the data. Never read a quantity back from the text of the page.",
    "Some customers listen to the page. Four buttons that all say Remove are impossible to tell apart, so write the product name in the button.",
  ],
  example: 'for (const guest of guests) {\n  const line = document.createElement("li");\n  line.textContent = guest.name;\n  const call = document.createElement("button");\n  call.textContent = "Call " + guest.name;\n  call.addEventListener("click", function () {\n    guest.calls = guest.calls + 1;\n    show();\n  });\n  line.append(call);\n  list.append(line);\n}',
  brief: "The cart shows nothing yet. Customers must see what they buy and be able to change it.",
  tasks: [
    "Show one li per item in #cart with the text NAME xQUANTITY: €AMOUNT, where the amount is price × quantity. Example: Pine shelf x2: €70",
    "Each line has two buttons after its text: Add NAME and Remove NAME. Example: Add Pine shelf",
    "Add puts one more in the cart. Remove takes one away. When none is left, the line disappears.",
    "Write in #total: Total: €AMOUNT. When the cart is empty, write: Your cart is empty.",
  ],
  starter: `let items = JSON.parse(document.querySelector("#${DATA_ID}").textContent);\nconst list = document.querySelector("#cart");\nconst total = document.querySelector("#total");\n\nfunction show() {\n  // Empty the list, then draw each item with its two buttons.\n}\n\nshow();\n`,
  solution: `let items = JSON.parse(document.querySelector("#${DATA_ID}").textContent);\nconst list = document.querySelector("#cart");\nconst total = document.querySelector("#total");\n\nfunction addButton(line, text, action) {\n  const button = document.createElement("button");\n  button.textContent = text;\n  button.addEventListener("click", function () {\n    action();\n    show();\n  });\n  line.append(button);\n}\n\nfunction show() {\n  let sum = 0;\n  list.replaceChildren();\n  for (const item of items) {\n    const amount = item.price * item.quantity;\n    sum = sum + amount;\n    const line = document.createElement("li");\n    line.textContent = item.name + " x" + item.quantity + ": €" + amount;\n    addButton(line, "Add " + item.name, function () {\n      item.quantity = item.quantity + 1;\n    });\n    addButton(line, "Remove " + item.name, function () {\n      item.quantity = item.quantity - 1;\n      items = items.filter(function (other) {\n        return other.quantity > 0;\n      });\n    });\n    list.append(line);\n  }\n  total.textContent = items.length === 0 ? "Your cart is empty." : "Total: €" + sum;\n}\n\nshow();\n`,
  solutionNote: "Every click does the same two things: change the data, then draw everything again. addButton keeps this rule in one place, so the total can never be forgotten.",
  hints: [
    "Draw the lines and the total first, without buttons. Set line.textContent before you append a button: setting it later would erase the button.",
    'Create the button in the loop, then: button.addEventListener("click", function () { item.quantity = item.quantity + 1; show(); });',
    "To make a line disappear, keep only the items that remain: items = items.filter(function (other) { return other.quantity > 0; });",
  ],
  checks: { "cart-shown": "The cart and its total are shown", "add-works": "Add works on the right line", "remove-works": "Remove works, down to the last one", "empty-cart": "An empty cart is explained" },
  skillChecks: { "web.lists-actions.apply": ["cart-shown", "add-works", "remove-works", "empty-cart"] },
  model: {
    load(w) { w.data = load(w); this.refresh(w); },
    refresh(w) {
      show(w, "cart", w.data.map(cartLine));
      w.total = w.data.length ? `Total: €${sum(w.data)}` : "Your cart is empty.";
    },
    on(event, w) {
      if (event.type !== "press") return;
      const change = event.button.startsWith("Add ") ? 1 : -1;
      w.data = w.data.map((c, i) => (i === event.item - 1 ? { ...c, quantity: c.quantity + change } : c)).filter((c) => c.quantity > 0);
      this.refresh(w);
    },
  },
  scenarios(r) {
    const see = ["cart.items", "total"];
    const data = r.products(4).map(({ name, price }) => ({ name, price, quantity: r.int(1, 3) }));
    const n = r.int(1, 4);
    const { name, quantity } = data[n - 1];
    return [
      { check: "cart-shown", label: "Open the page", see, actions: [] },
      { check: "cart-shown", label: "Another cart", generated: true, see, data, actions: [] },
      { check: "add-works", label: "Add a shelf, then two boxes", see, actions: [press("cart", 2, "Add Pine shelf"), press("cart", 3, "Add Oak box"), press("cart", 3, "Add Oak box")] },
      { check: "add-works", label: "Another line", generated: true, see, data, actions: [press("cart", n, `Add ${name}`), press("cart", n, `Add ${name}`)] },
      { check: "remove-works", label: "Remove one shelf, then the lamp", see, actions: [press("cart", 2, "Remove Pine shelf"), press("cart", 1, "Remove Oak lamp"), press("cart", 1, "Add Pine shelf")] },
      { check: "remove-works", label: "Remove a whole line", generated: true, see, data, actions: Array.from({ length: quantity }, () => press("cart", n, `Remove ${name}`)) },
      { check: "empty-cart", label: "Remove the only item", see, data: [{ name: "Oak lamp", price: 24, quantity: 1 }], actions: [press("cart", 1, "Remove Oak lamp")] },
      { check: "empty-cart", label: "Open an empty cart", see, data: [], actions: [] },
    ];
  },
};

const STOCK = [{ name: "Oak lamp", stock: 3 }, { name: "Pine shelf", stock: 1 }, { name: "Harbor table", stock: 2 }];

const repair = {
  id: "atlas.forms-list-repair",
  kind: "activity",
  title: "Repair the reservation page",
  summary: "Four bugs, one page: find them with the error message and the console.",
  skills: ["web.lists-debug.apply"],
  document: shop("Reserve in the workshop", STOCK, list("stock", "Stock"), status("message", "Nothing reserved.")),
  concept: [
    "Repair one bug at a time, and run the page after each change. Start with the one that stops the program: its message gives the line.",
    "An array of three items has the positions 0, 1 and 2. Position 3 is undefined, and undefined.name is an error.",
    "A variable written with var exists once for the whole function. Functions created in a loop then all share it, and they see its last value. With let or const, each turn of the loop has its own.",
  ],
  example: 'const colours = ["red", "green"];\nfor (let i = 0; i < colours.length; i = i + 1) {\n  console.log(i, colours[i]);\n}',
  brief: "A colleague wrote this page in a hurry. It shows nothing. Find what is wrong and repair it; do not start again from an empty page.",
  tasks: [
    "#stock shows one line per product: NAME: 3 left. When nothing is left: NAME: sold out",
    "A product that is not sold out has one button: Reserve NAME. A sold-out product has no button.",
    "A click takes one from the stock of that product only, redraws the list without repeating it, and writes in #message: Reserved: NAME",
  ],
  starter: `const products = JSON.parse(document.querySelector("#${DATA_ID}").textContent);\nconst list = document.querySelector("#stock");\nconst message = document.querySelector("#message");\n\nfunction show() {\n  for (var i = 0; i <= products.length; i = i + 1) {\n    var product = products[i];\n    const line = document.createElement("li");\n    line.textContent = product.name + ": " + product.stock + " left";\n    if (product.stock > 0) {\n      const button = document.createElement("button");\n      button.textContent = "Reserve " + product.name;\n      button.addEventListener("click", function () {\n        product.stock = product.stock - 1;\n        message.textContent = "Reserved: " + product.name;\n        show();\n      });\n      line.append(button);\n    }\n    list.append(line);\n  }\n}\n\nshow();\n`,
  solution: `const products = JSON.parse(document.querySelector("#${DATA_ID}").textContent);\nconst list = document.querySelector("#stock");\nconst message = document.querySelector("#message");\n\nfunction show() {\n  list.replaceChildren();\n  for (let i = 0; i < products.length; i = i + 1) {\n    const product = products[i];\n    const line = document.createElement("li");\n    line.textContent = product.name + (product.stock > 0 ? ": " + product.stock + " left" : ": sold out");\n    if (product.stock > 0) {\n      const button = document.createElement("button");\n      button.textContent = "Reserve " + product.name;\n      button.addEventListener("click", function () {\n        product.stock = product.stock - 1;\n        message.textContent = "Reserved: " + product.name;\n        show();\n      });\n      line.append(button);\n    }\n    list.append(line);\n  }\n}\n\nshow();\n`,
  solutionNote: "The four bugs: the loop went one position too far, var made every button share the last product, the list was never emptied before drawing, and the text “sold out” was missing.",
  hints: [
    "Run the page and read the error: which product does the program ask for when i is 3?",
    "Click the first button and read #message. If it names another product, look at how the variable product is declared.",
    "After a click the old lines are still there. What must show() do before it draws?",
  ],
  checks: { "opens-right": "The page opens with every product", "right-product": "Each button reserves its own product", "no-repeat": "The list is redrawn, not repeated", "sold-out": "A sold-out product says so and has no button" },
  skillChecks: { "web.lists-debug.apply": ["opens-right", "right-product", "no-repeat", "sold-out"] },
  model: {
    load(w) { w.data = load(w); this.refresh(w); },
    refresh(w) { show(w, "stock", w.data.map((p) => `${p.name}: ${p.stock > 0 ? `${p.stock} left` : "sold out"}`)); },
    on(event, w) {
      const product = w.data[event.item - 1];
      if (event.type !== "press" || !product || product.stock < 1) return;
      w.data = w.data.map((p) => (p === product ? { ...p, stock: p.stock - 1 } : p));
      w.message = `Reserved: ${product.name}`;
      this.refresh(w);
    },
  },
  scenarios(r) {
    const see = ["stock.items"];
    const data = r.products(4).map(({ name }) => ({ name, stock: r.int(2, 5) }));
    const n = r.int(1, 3); // never the last one: the shared variable would hide the bug
    const name = data[n - 1].name;
    return [
      { check: "opens-right", label: "Open the page", see, actions: [] },
      { check: "opens-right", label: "Other products", generated: true, see, data, actions: [] },
      { check: "right-product", label: "Reserve the first product", see: ["message"], actions: [press("stock", 1, "Reserve Oak lamp"), press("stock", 3, "Reserve Harbor table")] },
      { check: "right-product", label: "Another product", generated: true, see: ["message", "stock.items"], data, actions: [press("stock", n, `Reserve ${name}`)] },
      { check: "no-repeat", label: "Reserve twice", see, actions: [press("stock", 3, "Reserve Harbor table"), press("stock", 1, "Reserve Oak lamp")] },
      { check: "sold-out", label: "Reserve the last shelf", see: ["stock.items", "message"], actions: [press("stock", 2, "Reserve Pine shelf"), press("stock", 1, "Reserve Oak lamp"), press("stock", 2, "Reserve Pine shelf")] },
    ];
  },
};

const project = {
  id: "atlas.forms-list-shop",
  kind: "project",
  title: "Harbor & Pine shop",
  summary: "A complete shop page: catalogue, search, order, cart and limited stock.",
  skills: ["web.lists-render.apply", "web.lists-filter.apply", "web.lists-transform.apply", "web.lists-actions.apply"],
  document: shop("Harbor & Pine shop", CATALOGUE,
    field("Search by name", "search", { type: "text" }), choice("Order", "order", ORDERS.slice(0, 3)), line("count", "…", { role: "status" }), list("products", "Products"),
    el("h2", {}, "Your cart"), list("cart", "Cart"), line("total", "…", { role: "status" }), plain("empty", "Empty the cart")),
  concept: [
    "This project joins everything. Keep one array for the products and one for the cart, and let show() draw the whole page from them.",
    "Fictional shop: nothing is sold or sent.",
  ],
  example: "// A plan that works:\n// 1. draw the products with search and order\n// 2. add a button to each product, and draw the cart\n// 3. stock limit, Remove, then Empty the cart",
  brief: "Build the shop page of Harbor & Pine. You choose how to organise the code.",
  tasks: [
    "#products shows the products whose name contains the text of #search (ignore capital letters and the spaces around the text), in the order chosen in #order (shop, cheap or expensive). Text: NAME: €PRICE",
    "#count says 5 products, 1 product, or No product matches.",
    "Each product has a button Add NAME, which puts one in the cart. Disable it when the cart already holds all the stock of this product, or when its stock is 0.",
    "#cart shows one line per product, in the order they were first added: NAME xQUANTITY: €AMOUNT. Each line has a button Remove NAME, which takes one away. At zero the line disappears.",
    "#total says Total: €AMOUNT, or Your cart is empty. The button #empty empties the cart, and is disabled when the cart is empty.",
    "Searching or sorting never changes the cart.",
  ],
  starter: `${READ}let cart = [];\n\n// One function draws the whole page from products and cart.\nfunction show() {\n}\n\nshow();\n`,
  solution: `${READ}const search = document.querySelector("#search");\nconst order = document.querySelector("#order");\nconst count = document.querySelector("#count");\nconst list = document.querySelector("#products");\nconst cartList = document.querySelector("#cart");\nconst total = document.querySelector("#total");\nconst empty = document.querySelector("#empty");\nlet cart = [];\n\nfunction inCart(product) {\n  return cart.find(function (item) {\n    return item.product === product;\n  });\n}\n\nfunction addToCart(product) {\n  const item = inCart(product);\n  if (item) {\n    item.quantity = item.quantity + 1;\n  } else {\n    cart.push({ product: product, quantity: 1 });\n  }\n}\n\nfunction removeFromCart(item) {\n  item.quantity = item.quantity - 1;\n  cart = cart.filter(function (other) {\n    return other.quantity > 0;\n  });\n}\n\nfunction addLine(target, text, buttonText, action) {\n  const line = document.createElement("li");\n  const button = document.createElement("button");\n  line.textContent = text;\n  button.textContent = buttonText;\n  button.addEventListener("click", function () {\n    action();\n    show();\n  });\n  line.append(button);\n  target.append(line);\n  return button;\n}\n\nfunction chosenProducts() {\n  const wanted = search.value.trim().toLowerCase();\n  const found = products.filter(function (product) {\n    return product.name.toLowerCase().indexOf(wanted) !== -1;\n  });\n  if (order.value === "cheap") {\n    found.sort(function (a, b) { return a.price - b.price; });\n  }\n  if (order.value === "expensive") {\n    found.sort(function (a, b) { return b.price - a.price; });\n  }\n  return found;\n}\n\nfunction showProducts() {\n  const found = chosenProducts();\n  list.replaceChildren();\n  for (const product of found) {\n    const item = inCart(product);\n    const button = addLine(list, product.name + ": €" + product.price, "Add " + product.name, function () {\n      addToCart(product);\n    });\n    button.disabled = (item ? item.quantity : 0) >= product.stock;\n  }\n  if (found.length === 0) {\n    count.textContent = "No product matches.";\n  } else {\n    count.textContent = found.length === 1 ? "1 product" : found.length + " products";\n  }\n}\n\nfunction showCart() {\n  let sum = 0;\n  cartList.replaceChildren();\n  for (const item of cart) {\n    const amount = item.product.price * item.quantity;\n    sum = sum + amount;\n    addLine(cartList, item.product.name + " x" + item.quantity + ": €" + amount, "Remove " + item.product.name, function () {\n      removeFromCart(item);\n    });\n  }\n  total.textContent = cart.length === 0 ? "Your cart is empty." : "Total: €" + sum;\n  empty.disabled = cart.length === 0;\n}\n\nfunction show() {\n  showProducts();\n  showCart();\n}\n\nsearch.addEventListener("input", show);\norder.addEventListener("change", show);\nempty.addEventListener("click", function () {\n  cart = [];\n  show();\n});\nshow();\n`,
  solutionNote: "The page is always drawn from two arrays. Small functions each have one job, and every change ends with show(). The cart keeps the product itself, so a sort or a search cannot mix up the lines.",
  hints: [
    "Reuse your work: the search of activity 2, the orders of activity 3, the buttons of activity 4. Run tests after each step.",
    "For the cart, keep objects like { product: product, quantity: 1 }. cart.find(function (item) { return item.product === product; }) tells you whether the product is already there.",
    "The stock limit is one line when you draw the button: button.disabled = quantityInCart >= product.stock;",
  ],
  checks: {
    "catalogue": "The catalogue is complete", "find": "Search and order work together", "cart-lines": "Products reach the cart",
    "stock-limit": "Nobody can take more than the stock", "remove": "Lines can be reduced and the cart emptied", "separate": "Searching never changes the cart",
  },
  skillChecks: {
    "web.lists-render.apply": ["catalogue", "cart-lines"],
    "web.lists-filter.apply": ["find", "separate"],
    "web.lists-transform.apply": ["find"],
    "web.lists-actions.apply": ["cart-lines", "stock-limit", "remove"],
  },
  model: {
    load(w) { w.cartData = []; this.refresh(w); },
    shown: (w) => sorted(matching(load(w), { "search.value": w["search.value"] }), w["order.value"]),
    refresh(w) {
      const found = this.shown(w);
      show(w, "products", found.map(priced));
      w.count = found.length ? `${found.length} product${found.length === 1 ? "" : "s"}` : "No product matches.";
      show(w, "cart", w.cartData.map(cartLine));
      w.total = w.cartData.length ? `Total: €${sum(w.cartData)}` : "Your cart is empty.";
      w["empty.disabled"] = !w.cartData.length;
    },
    on(event, w) {
      if (event.type === "click" && event.target === "empty") w.cartData = [];
      if (event.type === "press" && event.target === "products") {
        const product = this.shown(w)[event.item - 1];
        const mine = w.cartData.find((c) => c.name === product.name);
        if ((mine?.quantity ?? 0) < product.stock) w.cartData = mine ? w.cartData.map((c) => (c === mine ? { ...c, quantity: c.quantity + 1 } : c)) : [...w.cartData, { name: product.name, price: product.price, quantity: 1 }];
      }
      if (event.type === "press" && event.target === "cart") w.cartData = w.cartData.map((c, i) => (i === event.item - 1 ? { ...c, quantity: c.quantity - 1 } : c)).filter((c) => c.quantity > 0);
      this.refresh(w);
    },
  },
  scenarios(r) {
    const see = ["cart.items", "total"];
    const data = r.products(5);
    const n = r.int(1, 5);
    const m = (n % 5) + 1;
    const add = (i) => press("products", i, `Add ${data[i - 1].name}`);
    const word = data[n - 1].name.split(" ")[1];
    return [
      { check: "catalogue", label: "Open the page", see: ["products.items", "count", "total", "empty.disabled"], actions: [] },
      { check: "catalogue", label: "Other products", generated: true, see: ["products.items", "count"], data, actions: [] },
      { check: "find", label: "Search, then sort", see: ["products.items", "count"], actions: [type("search", " OAK "), pick("order", "cheap"), type("search", ""), pick("order", "expensive"), pick("order", "shop")] },
      { check: "find", label: "One result, then none", see: ["products.items", "count"], actions: [type("search", "table"), type("search", "sofa")] },
      { check: "find", label: "Another search", generated: true, see: ["products.items", "count"], data, actions: [pick("order", r.pick(["cheap", "expensive"])), type("search", word)] },
      { check: "cart-lines", label: "A box, then two lamps", see: [...see, "empty.disabled"], actions: [press("products", 5, "Add Oak box"), press("products", 1, "Add Oak lamp"), press("products", 1, "Add Oak lamp")] },
      { check: "cart-lines", label: "Two other products", generated: true, see, data, actions: [add(n), add(m)] },
      { check: "stock-limit", label: "One table left, two clicks", see, actions: [press("products", 4, "Add Harbor table"), press("products", 4, "Add Harbor table"), press("products", 3, "Add Desk light")] },
      { check: "stock-limit", label: "Take it, put it back, take it again", see, actions: [press("products", 4, "Add Harbor table"), press("cart", 1, "Remove Harbor table"), press("products", 4, "Add Harbor table")] },
      { check: "stock-limit", label: "Another product, one click too many", generated: true, see, data, actions: Array.from({ length: data[n - 1].stock + 1 }, () => add(n)) },
      { check: "remove", label: "Reduce a line, then remove it", see, actions: [press("products", 1, "Add Oak lamp"), press("products", 1, "Add Oak lamp"), press("products", 2, "Add Pine shelf"), press("cart", 1, "Remove Oak lamp"), press("cart", 1, "Remove Oak lamp")] },
      { check: "remove", label: "Empty the cart, then start again", see: [...see, "empty.disabled"], actions: [press("products", 1, "Add Oak lamp"), press("products", 5, "Add Oak box"), click("empty"), press("products", 2, "Add Pine shelf")] },
      { check: "separate", label: "Add from a search, then change it", see: [...see, "products.items"], actions: [type("search", "box"), press("products", 1, "Add Oak box"), type("search", "sofa"), type("search", ""), pick("order", "expensive"), press("products", 1, "Add Harbor table")] },
    ];
  },
};

// ---- 7. A second page to repair ------------------------------------------

// The prices are texts, as in many files that come out of a spreadsheet.
const RESTOCK = [{ name: "Oak lamp", price: "24" }, { name: "Harbor table", price: "120" }, { name: "Pine shelf", price: "35" }, { name: "Oak box", price: "9" }, { name: "Desk light", price: "18" }];
const RESTOCK_ORDERS = [["received", "As received"], ["cheap", "Cheapest first"]];
const RESTOCK_START = `${READ}const search = document.querySelector("#search");
const order = document.querySelector("#order");
const list = document.querySelector("#products");
const total = document.querySelector("#total");
`;
const restock = {
  id: "atlas.forms-list-restock",
  kind: "activity",
  title: "Repair the restock page",
  summary: "No error message this time: the page runs, and its answers are wrong.",
  skills: ["web.lists-debug.apply"],
  document: shop("Products to buy again", RESTOCK, field("Search by name", "search", { type: "text" }), choice("Order", "order", RESTOCK_ORDERS), list("products", "Products"), line("total", "…", { role: "status" })),
  concept: [
    "The worst bugs say nothing. The program goes to the end, and a number or a line is wrong. Nobody sees it until somebody compares with what they know.",
    "To find one, take a small case and work out the right answer yourself, before you look at the page. Then use console.log to see where the program leaves your answer. Look at the type too: in the console, a text and a number are not the same thing.",
    "Data from a spreadsheet or a form often holds numbers written as texts. With texts, \"24\" + \"35\" gives \"2435\", and \"120\" comes before \"9\", as in a dictionary. Number(\"24\") gives the number.",
    "The number of a line on the screen is its place in what is shown. After a search or a sort, it is not its place in the whole array.",
    "sort() changes the array it works on, and gives the same one back. To keep the first order, sort a copy: items.slice().sort(…).",
  ],
  example: 'const sizes = [{ width: "80" }, { width: "120" }];\nconsole.log(sizes[0].width + sizes[1].width);\nconsole.log(Number(sizes[0].width) + Number(sizes[1].width));\nconsole.log(sizes.indexOf(sizes[1]));',
  brief: "The workshop uses this page to decide what to buy again. Ana sent four remarks. There is no error in the console. Reproduce each one, then repair the code.",
  tasks: [
    "“The total says €02412035918. It should be €206.” #total shows Total: € and the sum of all the products that are left, whatever the search says.",
    "“Cheapest first puts the table at €120 at the top.” The products go from the smallest price to the largest.",
    "“When I choose As received again, nothing goes back.” The first order must come back.",
    "“I searched for oak, I removed the box, and the table disappeared.” Each button Remove NAME removes its own product, also after a search or a sort.",
    "Keep what works: the search, and the lines like Oak lamp: €24",
  ],
  starter: `${RESTOCK_START}
function shown() {
  const wanted = search.value.trim().toLowerCase();
  if (order.value === "cheap") {
    products.sort(function (a, b) {
      return a.price < b.price ? -1 : 1;
    });
  }
  return products.filter(function (product) {
    return product.name.toLowerCase().indexOf(wanted) !== -1;
  });
}

function show() {
  list.replaceChildren();
  shown().forEach(function (product, index) {
    const line = document.createElement("li");
    const button = document.createElement("button");
    line.textContent = product.name + ": €" + product.price;
    button.textContent = "Remove " + product.name;
    button.addEventListener("click", function () {
      products.splice(index, 1);
      show();
    });
    line.append(button);
    list.append(line);
  });
  let sum = 0;
  for (const product of products) {
    sum = sum + product.price;
  }
  total.textContent = "Total: €" + sum;
}

search.addEventListener("input", show);
order.addEventListener("change", show);
show();
`,
  solution: `${RESTOCK_START}
function shown() {
  const wanted = search.value.trim().toLowerCase();
  const found = products.filter(function (product) {
    return product.name.toLowerCase().indexOf(wanted) !== -1;
  });
  if (order.value === "cheap") {
    found.sort(function (a, b) {
      return Number(a.price) - Number(b.price);
    });
  }
  return found;
}

function show() {
  list.replaceChildren();
  shown().forEach(function (product) {
    const line = document.createElement("li");
    const button = document.createElement("button");
    line.textContent = product.name + ": €" + product.price;
    button.textContent = "Remove " + product.name;
    button.addEventListener("click", function () {
      products.splice(products.indexOf(product), 1);
      show();
    });
    line.append(button);
    list.append(line);
  });
  let sum = 0;
  for (const product of products) {
    sum = sum + Number(product.price);
  }
  total.textContent = "Total: €" + sum;
}

search.addEventListener("input", show);
order.addEventListener("change", show);
show();
`,
  solutionNote: "Two causes, four remarks. The prices are texts: this explains the total and the order. The code also confuses what is shown with the whole array: this explains the lost order and the wrong product. filter() already gives a new array, so sorting found does not touch products. Another way is to turn all the prices into numbers once, just after JSON.parse.",
  hints: [
    "Write console.log(products[0]) and look at the price: is it 24, or \"24\"? Two remarks come from this.",
    "sort() changes the array it receives. Which array does shown() sort? Filter first, then sort the result.",
    "In the button, index is the place among the lines shown. products.indexOf(product) gives the place in the whole array.",
  ],
  checks: { "total-right": "The total is a sum of numbers", "cheap-first": "The cheapest product comes first", "order-back": "The first order comes back", "right-removed": "Each button removes its own product" },
  skillChecks: { "web.lists-debug.apply": ["total-right", "cheap-first", "order-back", "right-removed"] },
  model: {
    load(w) { w.data = load(w); this.refresh(w); },
    refresh(w) {
      const wanted = (w["search.value"] ?? "").trim().toLowerCase();
      const found = w.data.filter((p) => p.name.toLowerCase().includes(wanted));
      if (w["order.value"] === "cheap") found.sort((a, b) => a.price - b.price);
      w.found = found;
      show(w, "products", found.map(priced));
      w.total = `Total: €${w.data.reduce((n, p) => n + Number(p.price), 0)}`;
    },
    on(event, w) {
      if (event.type === "press") w.data = w.data.filter((p) => p !== w.found[event.item - 1]);
      this.refresh(w);
    },
  },
  scenarios(r) {
    const see = ["products.items"], cheap = pick("order", "cheap"), back = pick("order", "received");
    const names = r.products(5).map((p) => p.name);
    // Always one price of one digit, one of two and one of three: as texts, their order is wrong.
    const prices = [r.int(20, 60), r.int(110, 190), r.int(5, 9), r.int(61, 99), r.int(200, 290)];
    const data = names.map((name, i) => ({ name, price: String(prices[i]) }));
    const last = data[3].name;
    return [
      { check: "total-right", label: "Open the page", see: ["total"], actions: [] },
      { check: "total-right", label: "Other products, one removed", generated: true, see: ["total"], data, actions: [press("products", 1, `Remove ${names[0]}`)] },
      { check: "cheap-first", label: "Cheapest first", see, actions: [cheap] },
      { check: "cheap-first", label: "Other products", generated: true, see, data, actions: [cheap] },
      { check: "order-back", label: "Cheapest first, then as received", see, actions: [cheap, back] },
      { check: "order-back", label: "Other products", generated: true, see, data, actions: [cheap, back] },
      { check: "right-removed", label: "Search for oak, remove the box, empty the search", see, actions: [type("search", "oak"), press("products", 2, "Remove Oak box"), type("search", "")] },
      { check: "right-removed", label: "Other products", generated: true, see, data, actions: [type("search", last), press("products", 1, `Remove ${last}`), type("search", "")] },
      { check: "right-removed", label: "Remove the cheapest one, twice", see, actions: [cheap, press("products", 1, "Remove Oak box"), press("products", 1, "Remove Desk light")] },
    ];
  },
};

export const LIST_ITEMS = Object.freeze([catalogue, search, sorting, cart, repair, project, restock].map((item, index) => Object.freeze({ ...item, version: 1, number: index + 1, module: 5 })));
