// ATLAS Module 6 — Quality, security and speed (atlas-quality-curriculum@1).
//
// Same engine, storage and freezing rules as Modules 4 and 5, and the same
// version 2 page contract: the Runner needs nothing new.
//
// New here: an exercise may come with shop code (`harness`), added AFTER the
// learner's code so that line numbers stay right. It provides functions or uses
// the ones the learner wrote. It holds no expected value: those stay in Academy.
import { FORMS_LIST_CONTRACT } from "./forms-protocol.mjs";
import { button, click, el, enter, field, line, type } from "./forms-page.mjs";

export const QUALITY_POLICY = "atlas-quality-durable@1";
export const QUALITY_SKILLS = Object.freeze({
  "web.quality-tests.apply": "Write checks that accept good code and catch mistakes",
  "web.security-input.apply": "Refuse data that is broken, incomplete or absurd",
  "web.quality-storage.apply": "Keep data in the browser, and go on when it is damaged or refused",
  "web.security-links.apply": "Decide safely whether a link can be opened",
  "web.security-text.apply": "Put the words of a customer in HTML without letting them become code",
  "web.security-privacy.apply": "Share only the personal data that is needed",
  "web.performance-work.apply": "Avoid repeating slow work",
});

const page = (title, ...content) => ({ contract: FORMS_LIST_CONTRACT, nodes: [el("main", {}, el("h1", {}, title), ...content)] });
const list = (id, label) => el("ul", { id, "aria-label": label });
const show = (w, id, lines) => { w[`${id}.items`] = lines.join(" | "); };
const js = (value) => JSON.stringify(value);
const shuffle = (r, items) => items.map((item) => [r.int(0, 1e6), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item);

// ---- 1. Checks that catch mistakes --------------------------------------

// Published versions of the shop's function. `good` never leaves Academy.
const VERSIONS = {
  plain: { good: true, code: "if (total === 0) { return 0; } return total >= 50 ? 0 : 5;" },
  other: { good: true, code: "let price = 5; if (total >= 50 || total === 0) { price = 0; } return price;" },
  always: { good: false, code: "return 5;" },
  free: { good: false, code: "return 0;" },
  reversed: { good: false, code: "if (total === 0) { return 0; } return total >= 50 ? 5 : 0;" },
  over: { good: false, code: "if (total === 0) { return 0; } return total > 50 ? 0 : 5;" },
  early: { good: false, code: "if (total === 0) { return 0; } return total >= 49 ? 0 : 5;" },
  empty: { good: false, code: "return total >= 50 ? 0 : 5;" },
  large: { good: false, code: "if (total === 0 || (total >= 50 && total < 100)) { return 0; } return 5;" },
};

const checks = {
  id: "atlas.forms-quality-checks",
  kind: "activity",
  title: "Write checks that catch mistakes",
  summary: "Decide, with code, whether a function can be trusted.",
  skills: ["web.quality-tests.apply"],
  document: page("Which version can we publish?", list("report", "Versions")),
  given: ["plain", "always", "over"],
  harness: (names) => `var shopVersions = [${names.map((n) => `function (total) { ${VERSIONS[n].code} }`).join(", ")}];
for (let shopI = 0; shopI < shopVersions.length; shopI = shopI + 1) {
  const shopLine = document.createElement("li");
  shopLine.textContent = "Version " + (shopI + 1) + ": " + (check(shopVersions[shopI]) === true ? "accepted" : "refused");
  document.querySelector("#report").append(shopLine);
}`,
  concept: [
    "A check calls a function with a value whose answer you already know, and compares. If one answer is wrong, the function cannot be trusted.",
    "One value is not enough. Mistakes hide at the limits: if something changes at 50, test 49, 50 and 51. Test the empty case too, and a very large value.",
    "A function can be given to another function. Here your check receives the version to test under the name deliveryPrice, and you call it like any other function.",
  ],
  example: 'function check(isAdult) {\n  if (isAdult(17) !== false) {\n    return false;\n  }\n  return isAdult(18) === true && isAdult(90) === true;\n}',
  brief: "Three colleagues each wrote a function that gives the delivery price of an order. Before one goes online, write the check that says which versions are right.",
  tasks: [
    "The rule: an order under €50 pays €5 for delivery. From €50, delivery is free (0). An empty order (€0) pays nothing (0). Amounts are whole numbers, however large.",
    "Write function check(deliveryPrice). It returns true when the version follows the whole rule, and false otherwise.",
    "The page shows the answer for each version: accepted or refused. The tests use other versions, right and wrong, some wrong for one kind of amount only.",
  ],
  starter: "function check(deliveryPrice) {\n  // Call deliveryPrice with amounts you know the answer to.\n  return true;\n}\n",
  solution: "function check(deliveryPrice) {\n  const cases = [[0, 0], [1, 5], [49, 5], [50, 0], [51, 0], [100, 0], [5000, 0]];\n  for (const one of cases) {\n    if (deliveryPrice(one[0]) !== one[1]) {\n      return false;\n    }\n  }\n  return true;\n}\n",
  solutionNote: "The cases are a small table: an amount, then the right price. Both sides of the limit are there (49 and 50), as well as the empty order and large ones. Adding a case later takes one line.",
  hints: [
    "Begin with one amount: if (deliveryPrice(20) !== 5) { return false; }",
    "Which amounts are just before and just after a change of price? There are two such places: 0 and 50.",
    "Some versions are right up to 99. Add a few larger amounts.",
  ],
  checks: { "plain-mistakes": "Right versions are accepted, plain mistakes refused", "limits": "Mistakes at the limit are caught", "special-cases": "Mistakes on empty and large orders are caught" },
  skillChecks: { "web.quality-tests.apply": ["plain-mistakes", "limits", "special-cases"] },
  model: { load(w, names) { show(w, "report", names.map((n, i) => `Version ${i + 1}: ${VERSIONS[n].good ? "accepted" : "refused"}`)); }, on() {} },
  scenarios(r) {
    const see = ["report.items"];
    return [
      { check: "plain-mistakes", label: "Two right versions, two wrong ones", see, given: ["plain", "other", "always", "free"] },
      { check: "plain-mistakes", label: "Other versions", generated: true, see, given: shuffle(r, ["plain", "other", "always", "free", "reversed"]) },
      { check: "limits", label: "Wrong just before or at €50", see, given: ["over", "plain", "early"] },
      { check: "special-cases", label: "Wrong for an empty order", see, given: ["empty", "other"] },
      { check: "special-cases", label: "Wrong for large orders", see, given: ["plain", "large"] },
      { check: "special-cases", label: "All kinds of versions", generated: true, see, given: shuffle(r, Object.keys(VERSIONS)) },
    ].map((s) => ({ ...s, actions: [] }));
  },
};

// ---- 2. Data from outside -----------------------------------------------

const whole = (n, max) => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= max;
const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
const received = (text) => `function receivedText() { return ${js(text)}; }`;
const goodLine = (o) => Boolean(o) && typeof o === "object" && typeof o.name === "string" && o.name.trim() !== "" && whole(o.quantity, 20);

const input = {
  id: "atlas.forms-quality-input",
  kind: "activity",
  title: "Never trust data from outside",
  summary: "Read a file from a partner without letting bad lines in.",
  skills: ["web.security-input.apply"],
  document: page("Orders from a partner", line("message", "Nothing read yet.", { role: "status" }), list("orders", "Accepted orders")),
  given: js([{ name: "Oak lamp", quantity: 2 }, { name: "", quantity: 1 }, { name: "Pine shelf", quantity: -3 }]),
  harness: received,
  concept: [
    "Data that comes from a file, a form or another company can be cut, wrong or written to cause harm. Check it once, at the entrance, before any other code uses it.",
    "JSON.parse stops the program when the text is not valid JSON. With try { ... } catch (error) { ... } you decide what happens instead.",
    'Valid JSON can still hold anything. typeof value === "string" checks the kind of value. Beware: typeof null is "object", so test value !== null before you read value.name. It is also "object" for an array: only Array.isArray(value) recognises one.',
  ],
  example: 'let settings = null;\ntry {\n  settings = JSON.parse(text);\n} catch (error) {\n  console.log("Not valid JSON");\n}\n\nfunction isAge(value) {\n  return typeof value === "number" && value % 1 === 0 && value >= 0 && value <= 130;\n}',
  brief: "A partner sends its orders as text. One line out of ten is wrong. Accept the good lines, count the others, and survive a broken file.",
  tasks: [
    "receivedText() gives the text of the file. It should be a JSON array of orders like { \"name\": \"Oak lamp\", \"quantity\": 2 }.",
    "If the text is not valid JSON, or is not an array, write in #message: This file cannot be read. and show no order.",
    "A line is accepted when it is an object, its name is a text that is not empty (or only spaces), and its quantity is a whole number (not a text) from 1 to 20.",
    "Show each accepted order in #orders: NAME xQUANTITY, in the order of the file.",
    "Then write in #message: 2 accepted, 1 refused",
  ],
  starter: 'const message = document.querySelector("#message");\nconst list = document.querySelector("#orders");\nconst text = receivedText();\n\nfunction isOrder(value) {\n  // Return true only for an order that can be accepted.\n  return true;\n}\n',
  solution: 'const message = document.querySelector("#message");\nconst list = document.querySelector("#orders");\nconst text = receivedText();\n\nfunction isOrder(value) {\n  if (typeof value !== "object" || value === null) {\n    return false;\n  }\n  const nameOk = typeof value.name === "string" && value.name.trim() !== "";\n  const quantity = value.quantity;\n  const quantityOk = typeof quantity === "number" && quantity % 1 === 0 && quantity >= 1 && quantity <= 20;\n  return nameOk && quantityOk;\n}\n\nfunction readOrders() {\n  try {\n    const data = JSON.parse(text);\n    return Array.isArray(data) ? data : null;\n  } catch (error) {\n    return null;\n  }\n}\n\nconst orders = readOrders();\nif (orders === null) {\n  message.textContent = "This file cannot be read.";\n} else {\n  let accepted = 0;\n  for (const order of orders) {\n    if (isOrder(order)) {\n      const line = document.createElement("li");\n      line.textContent = order.name + " x" + order.quantity;\n      list.append(line);\n      accepted = accepted + 1;\n    }\n  }\n  message.textContent = accepted + " accepted, " + (orders.length - accepted) + " refused";\n}\n',
  solutionNote: "isOrder says what is allowed, and everything else is refused. The opposite, a list of known problems, always forgets one. The try block holds only what can fail: reading the text.",
  hints: [
    "Put JSON.parse(text) inside try, and write the error message in catch.",
    "In isOrder, first refuse what is not an object: typeof value !== \"object\" || value === null.",
    'The text "3" is not the number 3. Check typeof value.quantity === "number" before comparing.',
  ],
  checks: { "good-lines": "Good lines are shown and counted", "bad-lines": "Bad lines are refused, good ones kept", "broken-file": "A broken file is explained" },
  skillChecks: { "web.security-input.apply": ["good-lines", "bad-lines", "broken-file"] },
  model: {
    load(w, text) {
      const data = parse(text);
      if (!Array.isArray(data)) { w.message = "This file cannot be read."; return; }
      const good = data.filter(goodLine);
      show(w, "orders", good.map((o) => `${o.name} x${o.quantity}`));
      w.message = `${good.length} accepted, ${data.length - good.length} refused`;
    },
    on() {},
  },
  scenarios(r) {
    const see = ["message", "orders.items"];
    const orders = r.products(4).map(({ name }) => ({ name, quantity: r.int(1, 20) }));
    const bad = r.pick([{ quantity: 2 }, { name: 7, quantity: 2 }, { name: "Oak lamp" }, { name: "Oak lamp", quantity: 0 }, "Oak lamp", 12, true]);
    const at = r.int(0, 3);
    const file = (label, check, data, generated = false) => ({ check, label, generated, see, actions: [], given: typeof data === "string" ? data : js(data) });
    return [
      file("Three good orders", "good-lines", [{ name: "Oak lamp", quantity: 1 }, { name: "Pine shelf", quantity: 20 }, { name: "Oak box", quantity: 3 }]),
      file("Another file", "good-lines", orders, true),
      file("Names that are missing or empty", "bad-lines", [{ name: "", quantity: 1 }, { name: "   ", quantity: 1 }, { quantity: 1 }, { name: "Oak box", quantity: 2 }, { name: null, quantity: 1 }]),
      file("Quantities that make no sense", "bad-lines", [{ name: "Oak lamp", quantity: 0 }, { name: "Oak lamp", quantity: 21 }, { name: "Oak lamp", quantity: 1.5 }, { name: "Oak lamp", quantity: "3" }, { name: "Oak lamp", quantity: -2 }, { name: "Oak lamp", quantity: 20 }]),
      file("Lines that are not orders", "bad-lines", [null, "Oak lamp", 4, { name: "Pine shelf", quantity: 1 }, []]),
      file("One bad line in another file", "bad-lines", [...orders.slice(0, at), bad, ...orders.slice(at)], true),
      file("A file cut in the middle", "broken-file", '[{"name": "Oak lamp", "quan'),
      file("Valid JSON, but not a list", "broken-file", '{"name": "Oak lamp", "quantity": 1}'),
      file("An empty text", "broken-file", ""),
    ];
  },
};

// ---- 3. Links -----------------------------------------------------------

const HOST = "harborpine.example";
const opens = (address) => {
  const text = address.toLowerCase();
  if (!text.startsWith("https://")) return false;
  const host = text.slice(8).split(/[/?#]/)[0];
  return /^[a-z0-9.-]+$/.test(host) && (host === HOST || host.endsWith("." + HOST));
};

const links = {
  id: "atlas.forms-quality-links",
  kind: "activity",
  title: "Which links are safe to open?",
  summary: "Allow the shop's own addresses, and nothing that only looks like them.",
  skills: ["web.security-links.apply"],
  document: page("Links left by customers", list("links", "Links")),
  given: ["https://harborpine.example/lamps", "http://harborpine.example/lamps", "https://harborpine.example.evil.example/login"],
  harness: (addresses) => `var shopLinks = ${js(addresses)};
for (const shopLink of shopLinks) {
  const shopLine = document.createElement("li");
  shopLine.textContent = (canOpen(shopLink) === true ? "Open " : "Blocked ") + shopLink;
  document.querySelector("#links").append(shopLine);
}`,
  concept: [
    "In https://shop.example/lamps?page=2, the host is shop.example: what stands between https:// and the first /, ? or #. Only the host says where you will arrive.",
    "The host is read from its end. shop.example.evil.example belongs to evil.example. Finding the right name somewhere in the address proves nothing.",
    "An address can carry other traps: javascript: runs code, http:// can be read on the way, and what stands before an @ is a user name, not a site. Write what is allowed and refuse the rest.",
  ],
  example: 'function fileEnding(name) {\n  const dot = name.lastIndexOf(".");\n  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();\n}\n\nconst allowed = ["png", "jpg"];\nconsole.log(allowed.indexOf(fileEnding("photo.PNG")) !== -1);',
  brief: "Customers leave links in their messages. The shop opens only its own pages. Some links are traps.",
  tasks: [
    `Write function canOpen(address). It returns true only when the address starts with https:// and its host is ${HOST} or ends with .${HOST} (like help.${HOST}).`,
    "The host stops at the first /, ? or #, or at the end of the address. It may hold only letters, digits, dots and hyphens.",
    "Capital letters make no difference.",
  ],
  starter: `function canOpen(address) {\n  // This finds the name anywhere in the address. Is that enough?\n  return address.indexOf("${HOST}") !== -1;\n}\n`,
  solution: `const shop = "${HOST}";\nconst allowed = "abcdefghijklmnopqrstuvwxyz0123456789.-";\n\nfunction hostOf(text) {\n  let host = "";\n  for (const letter of text.slice(8)) {\n    if (letter === "/" || letter === "?" || letter === "#") {\n      return host;\n    }\n    host = host + letter;\n  }\n  return host;\n}\n\nfunction canOpen(address) {\n  const text = address.toLowerCase();\n  if (text.indexOf("https://") !== 0) {\n    return false;\n  }\n  const host = hostOf(text);\n  for (const letter of host) {\n    if (allowed.indexOf(letter) === -1) {\n      return false;\n    }\n  }\n  return host === shop || host.slice(-(shop.length + 1)) === "." + shop;\n}\n`,
  solutionNote: "The dot in \".\" + shop matters: without it, evilharborpine.example would pass. The list of allowed letters stops the @ and the backslash, which browsers read in surprising ways. In a real project, use the browser's own URL object to find the host, then compare it in the same way.",
  hints: [
    'Refuse first: if (text.indexOf("https://") !== 0) { return false; }',
    "Cut out the host letter by letter, and stop at /, ? or #. Log it for each link before you compare.",
    'Two answers are right: host === shop, or the end of the host is "." + shop. host.slice(-n) gives the last n letters.',
  ],
  checks: { "own-pages": "The shop's pages open", "look-alikes": "Look-alike hosts are blocked", "traps": "Other kinds of traps are blocked" },
  skillChecks: { "web.security-links.apply": ["own-pages", "look-alikes", "traps"] },
  model: { load(w, addresses) { show(w, "links", addresses.map((a) => `${opens(a) ? "Open" : "Blocked"} ${a}`)); }, on() {} },
  scenarios(r) {
    const see = ["links.items"];
    const word = r.pick(["lamps", "tables", "orders", "news"]);
    const sub = r.pick(["help", "my", "blog", "shop-2"]);
    const evil = r.pick(["evil", "free-gifts", "login-now"]);
    return [
      { check: "own-pages", label: "Pages of the shop, and one other site", see, given: [`https://${HOST}`, `https://${HOST}/lamps?page=2`, `https://help.${HOST}#top`, "https://pine.example/"] },
      { check: "own-pages", label: "Capital letters", see, given: ["HTTPS://HarborPine.Example/Lamps", "https://OTHER.example/"] },
      { check: "own-pages", label: "Other pages", generated: true, see, given: [`https://${sub}.${HOST}/${word}`, `https://${HOST}?q=${word}`, `https://${evil}.example/${word}`] },
      { check: "look-alikes", label: "The right name in the wrong place", see, given: [`https://${HOST}.evil.example/`, `https://evil${HOST}/`, `https://evil.example/${HOST}`, `https://${HOST}/ok`] },
      { check: "look-alikes", label: "The right name after ? or #", see, given: [`https://evil.example?.${HOST}`, `https://evil.example#.${HOST}`, `https://a.b.${HOST}/`] },
      { check: "look-alikes", label: "Other look-alikes", generated: true, see, given: [`https://${sub}.${HOST}.${evil}.example/${word}`, `https://${evil}-${HOST}/`, `https://${sub}.${HOST}/`] },
      { check: "traps", label: "Not https", see, given: [`javascript:alert("https://${HOST}")`, `http://${HOST}/`, `ftp://${HOST}/`, `https://${HOST}/${word}`] },
      { check: "traps", label: "A user name or a backslash", see, given: [`https://${HOST}@evil.example/`, `https://evil.example\\.${HOST}`, `https://${HOST}/@help`] },
    ].map((s) => ({ ...s, actions: [] }));
  },
};

// ---- 4. Privacy ---------------------------------------------------------

const maskEmail = (email) => `${email[0]}***${email.slice(email.indexOf("@"))}`;

const privacy = {
  id: "atlas.forms-quality-privacy",
  kind: "activity",
  title: "Share only what is needed",
  summary: "Prepare a customer's file for the support team without their private data.",
  skills: ["web.security-privacy.apply"],
  document: page("File for the support team", list("file", "Shared data"), line("original", "…")),
  given: [{ name: "Ada", city: "Bergen", email: "ada@example.com", card: "4000 1234 5678 9010" }],
  harness: (customers) => `var shopCustomers = ${js(customers)};
var shopBefore = JSON.stringify(shopCustomers);
for (const shopCustomer of shopCustomers) {
  const shopShared = forSupport(shopCustomer);
  const shopLine = document.createElement("li");
  shopLine.textContent = Object.keys(shopShared).sort().map(function (key) { return key + "=" + shopShared[key]; }).join(", ");
  document.querySelector("#file").append(shopLine);
}
document.querySelector("#original").textContent = JSON.stringify(shopCustomers) === shopBefore ? "Original files: unchanged" : "Original files: damaged";`,
  concept: [
    "The best protection for personal data is not to send it. Ask what the other person needs for their work, and share only that.",
    "Build a new object with the fields you allow. If you copy everything and delete the secret fields, the next secret field that someone adds will leak.",
    "An object given to a function is not a copy. Changing customer.email inside the function also changes the shop's own file.",
  ],
  example: 'function forPrinter(order) {\n  return { number: order.number, lines: order.lines.length };\n}\n\nconst order = { number: 12, lines: ["lamp"], phone: "555 0100" };\nconsole.log(forPrinter(order));',
  brief: "The support team needs to recognise a customer, not to know everything about them. Prepare what they may see. All customers are fictional.",
  tasks: [
    "Write function forSupport(customer). It returns a new object with exactly three fields: name, city and email.",
    "name and city are copied. email keeps its first letter, then ***, then the part from the @: ada@example.com becomes a***@example.com",
    "Nothing else is shared, even fields you have never seen. The customer's own file does not change.",
  ],
  starter: "function forSupport(customer) {\n  customer.card = \"\";\n  return customer;\n}\n",
  solution: 'function forSupport(customer) {\n  const at = customer.email.indexOf("@");\n  return {\n    name: customer.name,\n    city: customer.city,\n    email: customer.email.slice(0, 1) + "***" + customer.email.slice(at)\n  };\n}\n',
  solutionNote: "The new object holds only what is written in it. A password, a birthday or any field added next year stays in the shop. And since customer is only read, the original file is safe.",
  hints: [
    "Return a new object: return { name: customer.name, city: customer.city, email: ... };",
    'customer.email.indexOf("@") gives the position of the @. slice(position) gives the text from there to the end.',
    "Remove the line that changes customer: the shop still needs the card number in its own file.",
  ],
  checks: { "right-fields": "The support team gets the three fields", "nothing-more": "No other field leaks", "file-kept": "The original file does not change" },
  skillChecks: { "web.security-privacy.apply": ["right-fields", "nothing-more", "file-kept"] },
  model: {
    load(w, customers) {
      show(w, "file", customers.map((c) => `city=${c.city}, email=${maskEmail(c.email)}, name=${c.name}`));
      w.original = "Original files: unchanged";
    },
    on() {},
  },
  scenarios(r) {
    const people = r.people(3).map((p) => ({ ...p, city: r.pick(["Bergen", "Porto", "Nantes"]), card: `4000 ${r.int(1000, 9999)} ${r.int(1000, 9999)}` }));
    const secret = r.pick(["password", "birthday", "phone", "notes"]);
    const see = ["file.items"];
    return [
      { check: "right-fields", label: "One customer", see, given: [{ name: "Ada", city: "Bergen", email: "ada@example.com", card: "4000 1234 5678 9010" }] },
      { check: "right-fields", label: "Other customers", generated: true, see, given: people },
      { check: "nothing-more", label: "Files with a password and an address", see, given: [{ name: "Noor", city: "Porto", email: "n@example.com", password: "blue-lamp-7", address: "4 Quay Road" }] },
      { check: "nothing-more", label: "A field nobody expected", generated: true, see, given: people.map((p) => ({ ...p, [secret]: String(r.int(1000, 9999)) })) },
      { check: "file-kept", label: "The shop's files afterwards", see: ["original", "file.items"], given: people },
    ].map((s) => ({ ...s, actions: [] }));
  },
};

// ---- 5. Slow work -------------------------------------------------------

export const SHOP_PRODUCTS = { L1: ["Oak lamp", 24], S2: ["Pine shelf", 35], T3: ["Harbor table", 120], B4: ["Oak box", 12], D5: ["Desk light", 18] };
const slowShop = (stock) => `var shopLoads;
function loadProduct(id) {
  const stock = ${js(Object.fromEntries(Object.entries(stock).map(([id, [name, price]]) => [id, { name, price }])))};
  shopLoads = (shopLoads || 0) + 1;
  return Object.keys(stock).indexOf(id) === -1 ? null : stock[id];
}`;
const countLoads = 'document.querySelector("#loads").textContent = "Slow loads: " + (shopLoads || 0);';

const speed = {
  id: "atlas.forms-quality-speed",
  kind: "activity",
  title: "Do the slow work only once",
  summary: "Remember what was already loaded instead of asking again.",
  skills: ["web.performance-work.apply"],
  document: page("Orders of the day", list("orders", "Orders"), line("loads", "…")),
  given: [{ id: "L1", quantity: 2 }, { id: "S2", quantity: 1 }, { id: "L1", quantity: 3 }],
  harness: (orders) => `${slowShop(SHOP_PRODUCTS)}\nfunction ordersOfTheDay() { return ${js(orders)}; }\n${countLoads}`,
  concept: [
    "Fast code is mostly code that avoids useless work. Reading a value in memory takes almost no time. Asking a server takes a thousand times longer, and customers wait.",
    "Count before you improve. Here the page shows the number of slow loads. Without a measure, you cannot know whether a change helped.",
    "To avoid asking twice, keep each answer in an object, under its id. Look there first: if (known[id] === undefined) { known[id] = load(id); }. Programmers call this a cache.",
  ],
  example: 'const known = {};\n\nfunction capitalOf(country) {\n  if (known[country] === undefined) {\n    known[country] = askServer(country);\n  }\n  return known[country];\n}',
  brief: "The page of the day's orders is slow: it loads the same product again for every order. Make each product load only once.",
  tasks: [
    "ordersOfTheDay() gives an array of orders like { id: \"L1\", quantity: 2 }. loadProduct(id) gives the product, like { name: \"Oak lamp\", price: 24 }, but it is slow.",
    "Show each order in #orders, in the same order: NAME xQUANTITY",
    "Call loadProduct only once for each different id, and only for the ids that are needed. The page writes the number of loads in #loads.",
  ],
  starter: 'const list = document.querySelector("#orders");\n\nfor (const order of ordersOfTheDay()) {\n  const line = document.createElement("li");\n  line.textContent = loadProduct(order.id).name + " x" + loadProduct(order.id).quantity;\n  list.append(line);\n}\n',
  solution: 'const list = document.querySelector("#orders");\nconst known = {};\n\nfunction productOf(id) {\n  if (known[id] === undefined) {\n    known[id] = loadProduct(id);\n  }\n  return known[id];\n}\n\nfor (const order of ordersOfTheDay()) {\n  const line = document.createElement("li");\n  line.textContent = productOf(order.id).name + " x" + order.quantity;\n  list.append(line);\n}\n',
  solutionNote: "The rest of the code calls productOf and does not know that a cache exists. If the shop's data could change during the day, the cache would also need a rule to forget old answers.",
  hints: [
    "First repair the text: the quantity belongs to the order, not to the product.",
    "Create const known = {}; before the loop. It will hold one product per id.",
    "Write a function productOf(id) that looks in known first and calls loadProduct only when nothing is there.",
  ],
  checks: { "orders-shown": "Every order is shown", "one-load": "Each product is loaded only once" },
  skillChecks: { "web.performance-work.apply": ["orders-shown", "one-load"] },
  model: {
    load(w, orders) {
      show(w, "orders", orders.map((o) => `${SHOP_PRODUCTS[o.id][0]} x${o.quantity}`));
      w.loads = `Slow loads: ${new Set(orders.map((o) => o.id)).size}`;
    },
    on() {},
  },
  scenarios(r) {
    const ids = shuffle(r, Object.keys(SHOP_PRODUCTS)).slice(0, r.int(2, 4));
    const orders = shuffle(r, [...ids, ...ids, ids[0]]).map((id) => ({ id, quantity: r.int(1, 9) }));
    return [
      { check: "orders-shown", label: "Three orders", see: ["orders.items"], given: [{ id: "L1", quantity: 2 }, { id: "S2", quantity: 1 }, { id: "L1", quantity: 3 }] },
      { check: "orders-shown", label: "Other orders", generated: true, see: ["orders.items"], given: orders },
      { check: "one-load", label: "Six orders of two products", see: ["loads", "orders.items"], given: ["B4", "T3", "B4", "B4", "T3", "B4"].map((id, i) => ({ id, quantity: i + 1 })) },
      { check: "one-load", label: "Another busy day", generated: true, see: ["loads", "orders.items"], given: orders },
    ].map((s) => ({ ...s, actions: [] }));
  },
};

// ---- 6. Checks for a function that reads a list ---------------------------

const CHEAPEST = {
  plain: { good: true, code: "if (prices.length === 0) { return null; } let low = prices[0]; for (const price of prices) { if (price < low) { low = price; } } return low;" },
  copy: { good: true, code: "const copy = prices.slice(); copy.sort(function (a, b) { return a - b; }); return copy.length === 0 ? null : copy[0];" },
  first: { good: false, code: "return prices.length === 0 ? null : prices[0];" },
  highest: { good: false, code: "if (prices.length === 0) { return null; } let best = prices[0]; for (const price of prices) { if (price > best) { best = price; } } return best;" },
  zero: { good: false, code: "if (prices.length === 0) { return null; } let low = 0; for (const price of prices) { if (price < low) { low = price; } } return low;" },
  hundred: { good: false, code: "if (prices.length === 0) { return null; } let low = 100; for (const price of prices) { if (price < low) { low = price; } } return low;" },
  text: { good: false, code: "const texts = prices.map(function (price) { return String(price); }); let low = null; for (const one of texts) { if (low === null || one < low) { low = one; } } return low === null ? null : Number(low);" },
  short: { good: false, code: "if (prices.length === 0) { return null; } let low = prices[0]; for (let i = 0; i < prices.length - 1; i = i + 1) { if (prices[i] < low) { low = prices[i]; } } return low;" },
  nothing: { good: false, code: "let low = prices.length === 0 ? 0 : prices[0]; for (const price of prices) { if (price < low) { low = price; } } return low;" },
  sorts: { good: false, code: "prices.sort(function (a, b) { return a - b; }); return prices.length === 0 ? null : prices[0];" },
};

const lists = {
  id: "atlas.forms-quality-lists",
  kind: "activity",
  title: "The answer is right, the list is damaged",
  summary: "Check a function that reads a list: its answer, and what it does to your data.",
  skills: ["web.quality-tests.apply"],
  document: page("Who finds the lowest price?", list("report", "Versions")),
  given: ["plain", "first", "sorts"],
  harness: (names) => `var shopVersions = [${names.map((n) => `function (prices) { ${CHEAPEST[n].code} }`).join(", ")}];
for (let shopI = 0; shopI < shopVersions.length; shopI = shopI + 1) {
  const shopLine = document.createElement("li");
  shopLine.textContent = "Version " + (shopI + 1) + ": " + (check(shopVersions[shopI]) === true ? "accepted" : "refused");
  document.querySelector("#report").append(shopLine);
}`,
  concept: [
    "For a function that reads a list, the special cases are other ones: an empty list, a list with one value, the answer at the first place, at the last place, and in the middle.",
    "Choose values that show mistakes. With 5, 7 and 9, comparing numbers or comparing texts gives the same order. With 9 and 10 it does not: as a text, 10 comes before 9.",
    "A function can give the right answer and still do damage. sort, push and splice change the list they work on, and the rest of the program uses that list too.",
    "So look at two things: the answer, and the list after the call. JSON.stringify(list) gives a text that is easy to compare before and after.",
  ],
  example: 'function check(countOf) {\n  const list = ["a", "b"];\n  const before = JSON.stringify(list);\n  if (countOf(list) !== 2 || countOf([]) !== 0) {\n    return false;\n  }\n  return JSON.stringify(list) === before;\n}',
  brief: "The shop shows “From €9” above each family of products. Several colleagues wrote the function that finds the lowest price. One version mixed up the prices of the whole page. Write the check that lets only good versions pass.",
  tasks: [
    "The rule: the function receives a list of prices, all whole numbers above 0, in any order and of any size. It gives back the lowest one. For an empty list it gives back null.",
    "It must leave the list as it was: same prices, same order.",
    "Write function check(cheapest). It returns true when the version follows the whole rule, and false otherwise.",
    "The tests use other versions. Some are wrong only for certain lists.",
  ],
  starter: "function check(cheapest) {\n  // One list is not enough.\n  return cheapest([9, 12, 30]) === 9;\n}\n",
  solution: 'function check(cheapest) {\n  const cases = [[[12, 9, 30], 9], [[5, 8], 5], [[40, 31, 22], 22], [[10, 9], 9], [[250, 180, 900], 180], [[7], 7], [[], null]];\n  for (const one of cases) {\n    const prices = one[0];\n    const before = JSON.stringify(prices);\n    if (cheapest(prices) !== one[1]) {\n      return false;\n    }\n    if (JSON.stringify(prices) !== before) {\n      return false;\n    }\n  }\n  return true;\n}\n',
  solutionNote: "Each line of the table has a reason: the lowest price in the middle, first, last, then 9 and 10 for a comparison of texts, prices above 100, a single price, and no price at all. The list is compared before and after each call.",
  hints: [
    "Make a table of cases: a list, then the right answer. Put the lowest price in the middle, then first, then last.",
    "Which list shows a version that starts from 100, and never finds anything lower? Which one shows a version that compares texts?",
    "Before each call, keep JSON.stringify(prices). After it, compare. With [5, 8], already in order, sorting changes nothing: use a list that is not in order.",
  ],
  checks: { "plain-mistakes": "Right versions are accepted, plain mistakes refused", "special-lists": "Mistakes on certain lists are caught", "list-kept": "A version that changes the list is refused" },
  skillChecks: { "web.quality-tests.apply": ["plain-mistakes", "special-lists", "list-kept"] },
  model: { load(w, names) { show(w, "report", names.map((n, i) => `Version ${i + 1}: ${CHEAPEST[n].good ? "accepted" : "refused"}`)); }, on() {} },
  scenarios(r) {
    const see = ["report.items"];
    return [
      { check: "plain-mistakes", label: "Two right versions, two wrong ones", see, given: ["plain", "copy", "first", "highest"] },
      { check: "plain-mistakes", label: "Other versions", generated: true, see, given: shuffle(r, ["plain", "copy", "first", "highest", "zero"]) },
      { check: "special-lists", label: "Wrong for an empty list", see, given: ["nothing", "plain"] },
      { check: "special-lists", label: "Wrong when all the prices are high", see, given: ["copy", "hundred"] },
      { check: "special-lists", label: "Wrong for some orders of the prices", see, given: ["short", "text", "copy"] },
      { check: "list-kept", label: "Right answer, damaged list", see, given: ["plain", "sorts", "copy"] },
      { check: "list-kept", label: "All kinds of versions", generated: true, see, given: shuffle(r, Object.keys(CHEAPEST)) },
    ].map((s) => ({ ...s, actions: [] }));
  },
};

// ---- 7. Back to the page before signing in ---------------------------------

const PLACE = /^\/(?!\/)[a-z0-9\-_/?=&.#]*$/i;
const backTo = (next) => (typeof next === "string" && PLACE.test(next) ? next : "/");

const back = {
  id: "atlas.forms-quality-back",
  kind: "activity",
  title: "Where do you go after signing in?",
  summary: "Send the customer back to the page they came from, and never to another site.",
  skills: ["web.security-links.apply"],
  document: page("After signing in", list("jumps", "Next pages")),
  given: ["/basket", "https://evil.example/login", null],
  harness: (asked) => `var shopAsked = ${js(asked)};
for (const shopNext of shopAsked) {
  const shopLine = document.createElement("li");
  shopLine.textContent = "Go to " + pageAfter(shopNext);
  document.querySelector("#jumps").append(shopLine);
}`,
  concept: [
    "A customer opens their basket, must sign in, then comes back to the basket. The page to come back to often travels in the address: /sign-in?next=/basket.",
    "Anyone can write this address. In a false message, next=https://evil.example sends the customer from your real page to a copy that asks for the password again. They trust it, because they started on your site.",
    "An address that starts with one / stays on your site. Beware: // followed by a name leaves it, and browsers read a backslash as a /. They also remove tabs and line breaks inside an address.",
    "So say what is allowed, and send everything else to the home page. Do not try to repair a strange address: a repaired trap can still be a trap.",
  ],
  example: 'const allowed = "abcdefghijklmnopqrstuvwxyz-";\n\nfunction isPlainName(text) {\n  if (typeof text !== "string" || text === "") {\n    return false;\n  }\n  for (const letter of text.toLowerCase()) {\n    if (allowed.indexOf(letter) === -1) {\n      return false;\n    }\n  }\n  return true;\n}\n\nconsole.log(isPlainName("oak-lamp"), isPlainName("oak lamp")); // true false',
  brief: "After signing in, the shop sends customers to the page written in their link. Someone used it to send them to a false site. Write the function that chooses the page.",
  tasks: [
    "Write function pageAfter(next). It returns next when it is a page of the shop, and \"/\" (the home page) in all other cases.",
    "A page of the shop is a text that starts with one /, not two. After it, only letters, digits and these signs are allowed: / - _ ? = & . #",
    "next can be missing: it is then null. It can also be empty.",
    "Give next back as it is, with its capital letters.",
  ],
  starter: 'function pageAfter(next) {\n  // This refuses one trap. How many are left?\n  if (next === "https://evil.example/login") {\n    return "";\n  }\n  return next;\n}\n',
  solution: 'const allowed = "abcdefghijklmnopqrstuvwxyz0123456789/-_?=&.#";\n\nfunction pageAfter(next) {\n  if (typeof next !== "string") {\n    return "/";\n  }\n  if (next.slice(0, 1) !== "/" || next.slice(0, 2) === "//") {\n    return "/";\n  }\n  for (const letter of next.toLowerCase()) {\n    if (allowed.indexOf(letter) === -1) {\n      return "/";\n    }\n  }\n  return next;\n}\n',
  solutionNote: "Three questions, from the simplest to the finest: is it a text, does it stay on the site, is every sign allowed? The list of signs stops the backslash, the tab and all the ones nobody thought of. A real shop does the same check on its server.",
  hints: [
    'Start with what is not a text: if (typeof next !== "string") { return "/"; }',
    'next.slice(0, 1) gives the first letter and next.slice(0, 2) the first two. "/basket" is right, "//evil.example" is not.',
    "Then go through the letters of next.toLowerCase(), and return \"/\" at the first one that is not in your list of allowed signs.",
  ],
  checks: { "own-pages": "The shop's pages are given back", "other-sites": "Other sites are refused", "strange-text": "Strange or missing pages lead home" },
  skillChecks: { "web.security-links.apply": ["own-pages", "other-sites", "strange-text"] },
  model: { load(w, asked) { show(w, "jumps", asked.map((next) => `Go to ${backTo(next)}`)); }, on() {} },
  scenarios(r) {
    const see = ["jumps.items"];
    const word = r.pick(["basket", "orders", "wishes", "news"]), Name = r.pick(["Oak-Lamp", "Pine_Shelf", "Harbor-Table"]);
    const evil = r.pick(["evil", "free-gifts", "login-now"]);
    return [
      { check: "own-pages", label: "Pages of the shop, and one other site", see, given: ["/basket", "/orders?id=12&view=all", "/Lamps/Oak-Lamp.html#price", "/", "https://evil.example/"] },
      { check: "own-pages", label: "Other pages", generated: true, see, given: [`/${word}`, `/${word}/${Name}`, `/${word}?page=${r.int(2, 9)}#top`, `https://${evil}.example/${word}`] },
      { check: "other-sites", label: "Complete addresses", see, given: ["https://evil.example/basket", "http://evil.example", "javascript:alert(1)", "/basket"] },
      { check: "other-sites", label: "Two signs instead of one", see, given: ["//evil.example/basket", "/\\evil.example", "\\\\evil.example", "/orders"] },
      { check: "other-sites", label: "Other traps", generated: true, see, given: [`//${evil}.example/${word}`, `/\\${evil}.example`, `/${word}`] },
      { check: "strange-text", label: "Missing, empty, or without the first /", see, given: [null, "", "basket", " /basket", "/basket"] },
      { check: "strange-text", label: "A tab or a space inside", see, given: ["/\t/evil.example", "/basket now", "/<b>", "/news"] },
    ].map((s) => ({ ...s, actions: [] }));
  },
};

// ---- Project ------------------------------------------------------------

const validImport = (o) => Boolean(o) && typeof o === "object" && typeof o.id === "string" && Object.hasOwn(SHOP_PRODUCTS, o.id) && whole(o.quantity, 20);

const project = {
  id: "atlas.forms-quality-import",
  kind: "project",
  title: "Harbor & Pine import desk",
  summary: "Read a partner's file safely, quickly, and explain what happened.",
  skills: ["web.security-input.apply", "web.performance-work.apply", "web.security-privacy.apply"],
  document: page("Import desk", line("message", "Nothing read yet.", { role: "status" }), list("orders", "Accepted orders"), list("refused", "Refused lines"), line("total", "…"), line("loads", "…")),
  given: js([{ id: "L1", quantity: 2, email: "ada@example.com" }, { id: "X9", quantity: 1, email: "leo@example.com" }, { id: "L1", quantity: 0, email: "mina@example.com" }]),
  harness: (text) => `${slowShop(SHOP_PRODUCTS)}\n${received(text)}\n${countLoads}`,
  concept: [
    "This project joins the module: data from outside, slow work and private data. Decide first what a good line is, then write the page.",
    "Fictional partner, fictional customers: nothing is sent.",
  ],
  example: "// A plan that works:\n// 1. read the text, or explain that it cannot be read\n// 2. sort the lines: accepted or refused, with a reason\n// 3. load each product once, then add up the total\n// 4. hide the private part of the emails",
  brief: "Build the page that imports the orders of a partner. You choose how to organise the code.",
  tasks: [
    "receivedText() gives the file: a JSON array of lines like { \"id\": \"L1\", \"quantity\": 2, \"email\": \"ada@example.com\" }. If it is not valid JSON or not an array, write in #message: This file cannot be read. and nothing in the lists; #total says Total: €0",
    "Refuse a line that is not an object, or whose id is not a text, or whose quantity is not a whole number from 1 to 20. Refuse also an id that the shop does not know: loadProduct(id) then gives null.",
    "#orders shows the accepted lines: NAME xQUANTITY for EMAIL, with only the first letter of the email before the @: Oak lamp x2 for a***@example.com. The email of a line with a correct id and quantity is always correct.",
    "#refused shows Line N: wrong format, or Line N: unknown product. Lines are counted from 1.",
    "#message says: 1 accepted, 2 refused. #total says: Total: €48 (accepted lines only, price × quantity).",
    "Call loadProduct once at most for each different id, unknown ids included, and never for a line in the wrong format.",
  ],
  starter: 'const message = document.querySelector("#message");\nconst orders = document.querySelector("#orders");\nconst refused = document.querySelector("#refused");\nconst total = document.querySelector("#total");\n\n// receivedText() gives the file. loadProduct(id) gives a product or null.\n',
  solution: 'const message = document.querySelector("#message");\nconst orders = document.querySelector("#orders");\nconst refused = document.querySelector("#refused");\nconst total = document.querySelector("#total");\nconst known = {};\n\nfunction productOf(id) {\n  if (known[id] === undefined) {\n    known[id] = loadProduct(id);\n  }\n  return known[id];\n}\n\nfunction readLines() {\n  try {\n    const data = JSON.parse(receivedText());\n    return Array.isArray(data) ? data : null;\n  } catch (error) {\n    return null;\n  }\n}\n\nfunction hasRightFormat(line) {\n  if (typeof line !== "object" || line === null || typeof line.id !== "string") {\n    return false;\n  }\n  const quantity = line.quantity;\n  return typeof quantity === "number" && quantity % 1 === 0 && quantity >= 1 && quantity <= 20;\n}\n\nfunction hideEmail(email) {\n  return email.slice(0, 1) + "***" + email.slice(email.indexOf("@"));\n}\n\nfunction addLine(list, text) {\n  const item = document.createElement("li");\n  item.textContent = text;\n  list.append(item);\n}\n\nfunction importLines(lines) {\n  let accepted = 0;\n  let sum = 0;\n  for (let i = 0; i < lines.length; i = i + 1) {\n    const line = lines[i];\n    if (!hasRightFormat(line)) {\n      addLine(refused, "Line " + (i + 1) + ": wrong format");\n    } else if (productOf(line.id) === null) {\n      addLine(refused, "Line " + (i + 1) + ": unknown product");\n    } else {\n      const product = productOf(line.id);\n      addLine(orders, product.name + " x" + line.quantity + " for " + hideEmail(line.email));\n      accepted = accepted + 1;\n      sum = sum + product.price * line.quantity;\n    }\n  }\n  message.textContent = accepted + " accepted, " + (lines.length - accepted) + " refused";\n  total.textContent = "Total: €" + sum;\n}\n\nconst lines = readLines();\nif (lines === null) {\n  message.textContent = "This file cannot be read.";\n  total.textContent = "Total: €0";\n} else {\n  importLines(lines);\n}\n',
  solutionNote: "Each function answers one question: can the file be read, is the format right, is the product known. The cache stores null for unknown products, so even a wrong id is asked for only once.",
  hints: [
    "Reuse your work: isOrder from activity 2, the hidden email from activity 4, the cache from activity 5.",
    "Test the format before you call loadProduct. A line in the wrong format must cost nothing.",
    "An unknown product gives null, not undefined. With known[id] === undefined, null counts as already asked.",
  ],
  checks: { "accepted": "Good lines are imported with the right total", "refused": "Bad lines are refused with the right reason", "broken-file": "A broken file is explained", "private": "Emails stay private", "fast": "No product is loaded twice or for nothing" },
  skillChecks: { "web.security-input.apply": ["accepted", "refused", "broken-file"], "web.performance-work.apply": ["accepted", "fast"], "web.security-privacy.apply": ["private"] },
  model: {
    load(w, text) {
      const data = parse(text);
      const lines = Array.isArray(data) ? data : [];
      const formatOk = (o) => Boolean(o) && typeof o === "object" && typeof o.id === "string" && whole(o.quantity, 20);
      const good = lines.filter(validImport);
      show(w, "orders", good.map((o) => `${SHOP_PRODUCTS[o.id][0]} x${o.quantity} for ${maskEmail(o.email)}`));
      show(w, "refused", lines.flatMap((o, i) => (validImport(o) ? [] : [`Line ${i + 1}: ${formatOk(o) ? "unknown product" : "wrong format"}`])));
      w.message = Array.isArray(data) ? `${good.length} accepted, ${lines.length - good.length} refused` : "This file cannot be read.";
      w.total = `Total: €${good.reduce((n, o) => n + SHOP_PRODUCTS[o.id][1] * o.quantity, 0)}`;
      w.loads = `Slow loads: ${new Set(lines.filter(formatOk).map((o) => o.id)).size}`;
    },
    on() {},
  },
  scenarios(r) {
    const people = r.people(4);
    const ids = shuffle(r, Object.keys(SHOP_PRODUCTS));
    const good = people.map((p, i) => ({ id: ids[i % 3], quantity: r.int(1, 20), email: p.email }));
    const mixed = shuffle(r, [...good, { id: "Z" + r.int(1, 9), quantity: 2, email: "x@example.com" }, { id: ids[0], quantity: r.pick([0, 21, 2.5, "4"]), email: "y@example.com" }, r.pick([null, 7, "L1", []])]);
    const file = (check, label, see, data, generated = false) => ({ check, label, see, generated, actions: [], given: typeof data === "string" ? data : js(data) });
    const all = ["message", "orders.items", "refused.items", "total"];
    return [
      file("accepted", "Two good lines", ["message", "orders.items", "total"], [{ id: "L1", quantity: 2, email: "ada@example.com" }, { id: "T3", quantity: 1, email: "leo@example.com" }]),
      file("accepted", "Another file", ["message", "orders.items", "total"], good, true),
      file("refused", "One line of each kind", all, [{ id: "X9", quantity: 1, email: "a@example.com" }, { id: "L1", quantity: 0, email: "b@example.com" }, null, { id: 4, quantity: 1, email: "c@example.com" }, { id: "S2", quantity: 20, email: "d@example.com" }]),
      file("refused", "A mixed file", all, mixed, true),
      file("refused", "Only bad lines", all, [{ quantity: 1 }, { id: "L1", quantity: "2", email: "e@example.com" }]),
      file("broken-file", "A file cut in the middle", all, '[{"id": "L1", "quantity": 2'),
      file("broken-file", "Valid JSON, but not a list", all, '{"id": "L1"}'),
      file("private", "Long and short emails", ["orders.items"], [{ id: "B4", quantity: 1, email: "a@example.com" }, { id: "B4", quantity: 2, email: "noor.lund@example.com" }]),
      file("fast", "The same lamp three times", ["loads", "total"], [1, 2, 3].map((quantity) => ({ id: "L1", quantity, email: "ada@example.com" }))),
      file("fast", "An unknown product, twice, and a wrong format", ["loads", "total", "refused.items"], [{ id: "X9", quantity: 1, email: "a@example.com" }, { id: "X9", quantity: 2, email: "b@example.com" }, { id: "S2", quantity: 0, email: "c@example.com" }, { id: "B4", quantity: 1, email: "d@example.com" }]),
      file("fast", "A mixed file", ["loads", "total"], mixed, true),
    ];
  },
};

// ---- 9. Text that becomes code --------------------------------------------

const readAsText = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const reviews = {
  id: "atlas.forms-quality-reviews",
  kind: "activity",
  title: "A review that wants to be code",
  summary: "Put the words of a customer in an email of the shop, and make sure that they stay words.",
  skills: ["web.security-text.apply"],
  document: page("HTML of the newsletter", list("lines", "Lines of HTML")),
  given: [{ name: "Ada", text: "I <3 this lamp" }, { name: 'Tom "the oak" Reed', text: "Warm & solid" }, { name: "Max", text: "<script>stealOrders()</script>" }],
  harness: (reviews) => `var shopReviews = ${js(reviews)};
for (const shopReview of shopReviews) {
  const shopLine = document.createElement("li");
  shopLine.textContent = reviewHtml(shopReview);
  document.querySelector("#lines").append(shopLine);
}`,
  concept: [
    "In a page, textContent shows words as words, whatever they are. But an email, or a page made by a server, is often one long string of HTML, where you add the words of a customer yourself.",
    "Then a review such as <script>…</script> is no longer a review. On a web page, the browser of each reader runs it, as if the shop had written it: it can read the page, or place an order. This attack is called cross-site scripting, or XSS. Most email programs block scripts, but a false link or a false form still gets through.",
    "HTML has another way to write its special signs. &lt; shows < and never opens a tag. &gt; shows >, &quot; shows \", and &amp; shows &. This is called escaping.",
    "Escape when you put the words in the HTML, and not when you save them. In the data, a customer called O'Neil & Co keeps their name.",
  ],
  example: 'function cell(text) {\n  return "<td>" + text.replaceAll("<", "&lt;") + "</td>";\n}\n\nconsole.log(cell("size < 40 cm")); // <td>size &lt; 40 cm</td>',
  brief: "The newsletter shows the reviews of the month. The shop puts them in the HTML of the email, just as customers wrote them. One of them is not a review.",
  tasks: [
    'Write function reviewHtml(review). For { name: "Ada", text: "Good lamp" }, it returns <p title="Ada">Good lamp</p>',
    "In the name and in the text, write & as &amp;, < as &lt;, > as &gt; and \" as &quot;. The rest does not change.",
    "Each sign is changed once. A customer who writes &lt; must see &lt; in the email, and not <.",
  ],
  starter: 'function reviewHtml(review) {\n  // The words of the customer go straight into the HTML.\n  return "<p title=\\"" + review.name + "\\">" + review.text + "</p>";\n}\n',
  solution: 'function escapeText(text) {\n  return text\n    .replaceAll("&", "&amp;")\n    .replaceAll("<", "&lt;")\n    .replaceAll(">", "&gt;")\n    .replaceAll("\\"", "&quot;");\n}\n\nfunction reviewHtml(review) {\n  return "<p title=\\"" + escapeText(review.name) + "\\">" + escapeText(review.text) + "</p>";\n}\n',
  solutionNote: "The & comes first. If it comes last, the & of &lt; is changed again, and the reader sees &lt; in the email. The quote matters in the title: without it, a name can close the attribute and add its own. An apostrophe can stay, because the title is between double quotes. In a real project, the tools that build pages do this for you: look for the one place where someone turned it off.",
  hints: [
    "Write a small function that receives a text and gives back the same text with its four signs changed. Use it twice: for the name and for the text.",
    'text.replaceAll("<", "&lt;") changes every <. replace, without All, changes only the first one when you give it a text.',
    'Do you see &amp;lt; in a line? The & was changed after the others. Start with replaceAll("&", "&amp;").',
  ],
  checks: { "no-tag": "Words never open a tag", "name-closed": "A name cannot leave its title", "once": "Each sign is changed once" },
  skillChecks: { "web.security-text.apply": ["no-tag", "name-closed", "once"] },
  model: { load(w, all) { show(w, "lines", all.map((o) => `<p title="${readAsText(o.name)}">${readAsText(o.text)}</p>`)); }, on() {} },
  scenarios(r) {
    const see = ["lines.items"];
    const name = r.pick(["Noor", "Iris", "Paul", "Lena"]), word = r.pick(["lamp", "shelf", "table", "box"]), tag = r.pick(["b", "h1", "marquee", "style"]), n = r.int(2, 9);
    return [
      { check: "no-tag", label: "A normal review, and one with a script", see, given: [{ name: "Ada", text: "Good lamp" }, { name: "Max", text: "<script>stealOrders()</script>" }] },
      { check: "no-tag", label: "A picture that runs code", see, given: [{ name: "Max", text: "Nice <img src=x onerror=run()> lamp" }, { name: "Ada", text: "Under 40 cm? It says < 40, not > 40" }] },
      { check: "no-tag", label: "Another tag", generated: true, see, given: [{ name, text: `<${tag}>${n} stars</${tag}> for this ${word}` }, { name: "Tom", text: `My ${word} arrived` }] },
      { check: "name-closed", label: "Quotes in a name", see, given: [{ name: 'Tom "the oak" Reed', text: 'He says "solid"' }, { name: '" onclick="run()', text: "Hello" }] },
      { check: "name-closed", label: "A tag in a name", see, given: [{ name: '"><script>run()</script>', text: "Hello" }, { name: "Zoë O'Neil", text: "It's warm" }] },
      { check: "name-closed", label: "Another name", generated: true, see, given: [{ name: `${name} "${word}" <${tag}>`, text: `${n} stars` }] },
      { check: "once", label: "The sign &", see, given: [{ name: "Reed & Sons", text: "Warm & solid & cheap" }] },
      { check: "once", label: "A customer who knows HTML", see, given: [{ name: "Ada", text: "Write &lt; to show <" }, { name: "&quot;", text: "&amp; is &" }] },
      { check: "once", label: "Another customer", generated: true, see, given: [{ name: `${name} & ${n}`, text: `<${n} cm & >${n - 1} cm: &${tag};` }] },
    ].map((s) => ({ ...s, actions: [] }));
  },
};

// ---- 10. A basket that stays ------------------------------------------------

const counts = (b) => `Lamps: ${b.lamp}, boxes: ${b.box}`;
const amount = (n) => (typeof n === "number" && Number.isInteger(n) && n >= 0 ? n : 0);

const basket = {
  id: "atlas.forms-quality-basket",
  kind: "activity",
  title: "The basket that forgets everything",
  summary: "Keep the basket in the browser, and survive a damaged or full memory.",
  skills: ["web.quality-storage.apply"],
  document: page("Your basket", line("status", "…", { role: "status" }), button("addLamp", "Add a lamp", { type: "button" }), button("addBox", "Add a box", { type: "button" }), el("section", {}, el("h2", {}, "What the browser keeps"), line("kept", "–"))),
  given: { text: js({ lamp: 2, box: 1 }), full: false },
  // The Runner has no localStorage: the shop gives an object with the same two functions.
  harness: ({ text, full }) => `var shopText;
function openStore() {
  if (shopText === undefined) { shopText = ${js(text)}; }
  return {
    getItem: function (key) { return key === "basket" ? shopText : null; },
    setItem: function (key, value) {
      if (${js(full)}) { throw "The memory of the browser is full"; }
      if (key === "basket") { shopText = String(value); shopShow(); }
    }
  };
}
function shopShow() {
  let shopKept = "nothing that can be read";
  try {
    const shopBasket = shopText === null ? { lamp: 0, box: 0 } : JSON.parse(shopText);
    shopKept = "Lamps: " + shopBasket.lamp + ", boxes: " + shopBasket.box;
  } catch (error) {}
  document.querySelector("#kept").textContent = shopKept;
}
openStore();
shopShow();`,
  concept: [
    "A variable lives as long as the page. The visitor reloads, or comes back tomorrow, and the basket is empty. The browser can keep small texts for a site: this is called localStorage.",
    'It has two main functions. localStorage.setItem("basket", text) saves a text under a name, and localStorage.getItem("basket") gives it back, or null if there is nothing. It keeps texts only: use JSON.stringify to save an object, and JSON.parse to read it.',
    "What you read can be damaged: an old version of the site wrote it differently, or the visitor changed it. Check it like any data from outside.",
    "Saving can fail too, for example when the memory is full. The basket must still work, and the visitor should know.",
    "Never keep a password or a card number there: every script of the page can read it.",
  ],
  example: 'const store = openStore(); // on a real page: localStorage\n\nstore.setItem("settings", JSON.stringify({ dark: true }));\n\nconst text = store.getItem("settings");\nconst settings = text === null ? { dark: false } : JSON.parse(text);\nconsole.log(settings.dark); // true',
  brief: "Customers complain: “I closed the page, and my basket was empty.” Keep it. Here, openStore() gives you an object that works like localStorage.",
  tasks: [
    'When the page opens, read "basket" in the store. The text looks like {"lamp":2,"box":1}. Write in #status: Lamps: 2, boxes: 1',
    "On a first visit, getItem gives null: the basket starts with 0 and 0. Do the same if the text cannot be read, or does not hold an object.",
    "Look at each quantity. If it is not a whole number, 0 or more, it counts as 0. The other one stays.",
    'Each button adds one, writes #status again, and saves the whole basket in "basket", as JSON.',
    "If setItem stops with an error, the basket goes on. Add (not saved) at the end: Lamps: 3, boxes: 1 (not saved)",
  ],
  starter: 'const store = openStore();\nconst message = document.querySelector("#status");\nconst basket = { lamp: 0, box: 0 };\n\nfunction show() {\n  // Write the two quantities in #status.\n}\n\ndocument.querySelector("#addLamp").addEventListener("click", function () {\n  basket.lamp = basket.lamp + 1;\n  show();\n});\n',
  solution: 'const store = openStore();\nconst message = document.querySelector("#status");\n\nfunction quantity(value) {\n  return typeof value === "number" && value % 1 === 0 && value >= 0 ? value : 0;\n}\n\nfunction readBasket() {\n  let data = null;\n  try {\n    data = JSON.parse(store.getItem("basket"));\n  } catch (error) {\n    data = null;\n  }\n  if (typeof data !== "object" || data === null) {\n    return { lamp: 0, box: 0 };\n  }\n  return { lamp: quantity(data.lamp), box: quantity(data.box) };\n}\n\nconst basket = readBasket();\n\nfunction show(end) {\n  message.textContent = "Lamps: " + basket.lamp + ", boxes: " + basket.box + end;\n}\n\nfunction add(name) {\n  basket[name] = basket[name] + 1;\n  try {\n    store.setItem("basket", JSON.stringify(basket));\n    show("");\n  } catch (error) {\n    show(" (not saved)");\n  }\n}\n\ndocument.querySelector("#addLamp").addEventListener("click", function () {\n  add("lamp");\n});\ndocument.querySelector("#addBox").addEventListener("click", function () {\n  add("box");\n});\nshow("");\n',
  solutionNote: "One function reads and repairs, and the rest of the page can trust the basket. JSON.parse(null) gives null, so a first visit needs no special line. On your own site, write localStorage in the place of store. If two tabs are open, each one has its own basket in its variables, and the last one to save wins: real shops keep the basket on the server too.",
  hints: [
    'JSON.parse(store.getItem("basket")) inside try. In catch, start with an empty basket.',
    "JSON.parse can give null, a number or a text without any error. Look at typeof data, and at null, before you read data.lamp.",
    "Put setItem in its own try, inside the function of the buttons. The basket has already changed: only the end of the sentence is different.",
  ],
  checks: { "comes-back": "The basket comes back", "each-change": "Each change is saved", "damaged": "Damaged data does not stop the page", "refused": "The basket works without the memory" },
  skillChecks: { "web.quality-storage.apply": ["comes-back", "each-change", "damaged", "refused"] },
  model: {
    load(w, { text, full }) {
      const data = parse(text) ?? {};
      Object.assign(w, { full, basket: { lamp: amount(data.lamp), box: amount(data.box) } });
      w.status = counts(w.basket);
      w.kept = text === null ? counts({ lamp: 0, box: 0 }) : counts(data);
    },
    on({ target }, w) {
      w.basket = { ...w.basket, [target === "addLamp" ? "lamp" : "box"]: w.basket[target === "addLamp" ? "lamp" : "box"] + 1 };
      w.status = counts(w.basket) + (w.full ? " (not saved)" : "");
      if (!w.full) w.kept = counts(w.basket);
    },
  },
  scenarios(r) {
    const lamp = click("addLamp"), box = click("addBox");
    const both = ["status", "kept"], a = r.int(2, 9), b = r.int(2, 9);
    const open = (check, label, text, actions = [], more = {}) => ({ check, label, see: ["status"], actions, given: { text: typeof text === "string" || text === null ? text : js(text), full: false }, ...more });
    return [
      open("comes-back", "Two lamps and a box", { lamp: 2, box: 1 }),
      open("comes-back", "Another basket", { lamp: a, box: b }, [], { generated: true }),
      open("comes-back", "A first visit", null),
      open("each-change", "Three clicks", { lamp: 2, box: 1 }, [lamp, box, box], { see: both }),
      open("each-change", "From an empty basket", null, [box, lamp], { see: both }),
      open("each-change", "More clicks", { lamp: a, box: b }, [lamp, lamp, box], { generated: true, see: both }),
      open("damaged", "A text cut in the middle", '{"lamp":2,"bo', [lamp]),
      open("damaged", "Valid JSON, but not a basket", "null", [box]),
      open("damaged", "A number and an empty text", r.pick(["7", '""', "true"]), [lamp], { generated: true }),
      open("damaged", "One quantity is a text", { lamp: "2", box: a }, [lamp, box], { generated: true }),
      open("damaged", "Less than zero, and a half", { lamp: -1, box: 1.5 }, [lamp, box]),
      open("damaged", "An old basket without boxes", { lamp: 3 }, [box]),
      open("refused", "The memory is full", { lamp: 2, box: 1 }, [lamp, box], { see: both, given: { text: js({ lamp: 2, box: 1 }), full: true } }),
      open("refused", "Full, from another basket", null, [box, box, lamp], { generated: true, given: { text: js({ lamp: a, box: b }), full: true } }),
    ];
  },
};

// ---- 11. A draft that comes back --------------------------------------------

const keptDraft = (d) => (d ? `“${d.text}”, day ${d.day}` : "nothing");
const keptText = (text) => {
  if (text === null) return "nothing";
  try { const d = JSON.parse(text); return `“${d.text}”, day ${d.day}`; } catch { return "something that cannot be read"; }
};
const goodDraft = (d, now) => d !== null && typeof d === "object" && typeof d.text === "string" && d.text.trim() !== "" && typeof d.day === "number" && now - d.day <= 7;

const draft = {
  id: "atlas.forms-quality-draft",
  kind: "activity",
  title: "The review that was lost at the last word",
  summary: "Keep what a visitor is writing, bring it back, and clean up after it is sent.",
  skills: ["web.quality-storage.apply"],
  document: page("Your review of the oak lamp", el("form", { id: "form", novalidate: "" }, field("Your review", "review", { type: "text" }), button("send", "Send")), line("status", "", { role: "status" }), el("section", {}, el("h2", {}, "What the browser keeps"), line("kept", "–"))),
  given: { text: js({ text: "The light is warm, but", day: 18 }), now: 20 },
  harness: ({ text, now }) => `var shopText;
function today() { return ${js(now)}; }
function openStore() {
  if (shopText === undefined) { shopText = ${js(text)}; }
  return {
    getItem: function (key) { return key === "draft" ? shopText : null; },
    setItem: function (key, value) { if (key === "draft") { shopText = String(value); shopShow(); } },
    removeItem: function (key) { if (key === "draft") { shopText = null; shopShow(); } }
  };
}
function shopShow() {
  let shopKept = "nothing";
  if (shopText !== null) {
    shopKept = "something that cannot be read";
    try {
      const shopDraft = JSON.parse(shopText);
      shopKept = "“" + shopDraft.text + "”, day " + shopDraft.day;
    } catch (error) {}
  }
  document.querySelector("#kept").textContent = shopKept;
}
openStore();
shopShow();`,
  concept: [
    "Somebody writes for five minutes on a phone. A call comes, the browser closes the page, and the text is gone. Many people will not start again. A draft kept in the browser avoids this.",
    "Save at each change, with the input event: there is no safe moment to wait for. removeItem(name) takes a text away from the store.",
    "Keep the day with the text. A draft of last year surprises people, and on a shared computer it shows them the words of somebody else.",
    "Clean up: when the text is sent, or when the field is empty again, the draft must go. If not, the review that was already sent comes back at the next visit.",
  ],
  example: 'const store = openStore(); // on a real page: localStorage\nconst note = document.querySelector("#note");\n\nnote.addEventListener("input", function () {\n  store.setItem("note", JSON.stringify({ text: note.value, day: today() }));\n});\n\nstore.removeItem("note"); // the note is no longer needed',
  brief: "Half-written reviews disappear when the page closes. Keep the draft. openStore() gives an object that works like localStorage, and today() gives the number of the day.",
  tasks: [
    'Each time #review changes, save {"text": …, "day": …} under the name "draft", as JSON: the text of the field, and today(). If the field is empty or holds only spaces, remove the draft instead.',
    "When the page opens, put the text of the draft back in #review, and write in #status: Your draft is back.",
    "Leave the field empty and write nothing if there is no draft, if it cannot be read, or if it is more than 7 days old. The text must be a text, and the day a number.",
    "When the form is sent, keep the page open. With an empty text, write in #status: Write your review first. Otherwise write: Thank you for your review. Then empty the field and remove the draft.",
  ],
  starter: 'const store = openStore();\nconst review = document.querySelector("#review");\nconst message = document.querySelector("#status");\n\ndocument.querySelector("#form").addEventListener("submit", function (event) {\n  event.preventDefault();\n  // Check the text, say thank you, clean up.\n});\n',
  solution: 'const store = openStore();\nconst review = document.querySelector("#review");\nconst message = document.querySelector("#status");\n\nfunction readDraft() {\n  let draft = null;\n  try {\n    draft = JSON.parse(store.getItem("draft"));\n  } catch (error) {\n    return "";\n  }\n  if (typeof draft !== "object" || draft === null) {\n    return "";\n  }\n  if (typeof draft.text !== "string" || typeof draft.day !== "number") {\n    return "";\n  }\n  return today() - draft.day <= 7 ? draft.text : "";\n}\n\nconst text = readDraft();\nif (text.trim() !== "") {\n  review.value = text;\n  message.textContent = "Your draft is back";\n}\n\nreview.addEventListener("input", function () {\n  if (review.value.trim() === "") {\n    store.removeItem("draft");\n  } else {\n    store.setItem("draft", JSON.stringify({ text: review.value, day: today() }));\n  }\n});\n\ndocument.querySelector("#form").addEventListener("submit", function (event) {\n  event.preventDefault();\n  if (review.value.trim() === "") {\n    message.textContent = "Write your review first";\n    return;\n  }\n  message.textContent = "Thank you for your review";\n  review.value = "";\n  store.removeItem("draft");\n});\n',
  solutionNote: "Changing review.value in the code does not fire an input event: the draft must be removed on its own line. On a real page, remove it only when the server has answered that it received the review.",
  hints: [
    'review.addEventListener("input", …) runs at each letter. Save review.value and today() in one object, with JSON.stringify.',
    "Write a function that reads the draft and gives a text, or \"\" when something is wrong: no draft, not an object, no text, no day, too old.",
    "A draft written on day 13 is still good on day 20: today() - draft.day <= 7. After sending: the message, an empty field, store.removeItem.",
  ],
  checks: { "kept": "The draft is saved at each change", "back": "A good draft comes back", "refused": "An old or damaged draft stays away", "cleaned": "Nothing is left after sending" },
  skillChecks: { "web.quality-storage.apply": ["kept", "back", "refused", "cleaned"] },
  model: {
    load(w, { text, now }) {
      const d = parse(text);
      Object.assign(w, { now, draft: d });
      w.kept = keptText(text);
      if (goodDraft(d, now)) { w["review.value"] = d.text; w.status = "Your draft is back"; }
    },
    on(event, w) {
      const now = w["review.value"];
      if (event.type === "edit") w.draft = now.trim() ? { text: now, day: w.now } : null;
      if (event.type === "submit") {
        w.status = now.trim() ? "Thank you for your review" : "Write your review first";
        if (now.trim()) { w["review.value"] = ""; w.draft = null; }
      }
      w.kept = keptDraft(w.draft);
    },
  },
  scenarios(r) {
    const now = r.int(30, 300), words = r.pick(["Solid, and easy to clean", "A little too tall for my desk", "My cat loves the box"]);
    const at = (check, label, text, day, actions = [], more = {}) => ({ check, label, see: ["review.value", "status", "kept"], actions, given: { text: text === null || typeof text === "string" ? text : js(text), now: day }, ...more });
    return [
      at("kept", "A first text", null, 20, [type("review", "Very"), type("review", "Very good lamp")]),
      at("kept", "The draft goes on, two days later", { text: "The light is warm, but", day: 18 }, 20, [type("review", "The light is warm, but weak")]),
      at("kept", "The text is taken away", { text: "Bad", day: 19 }, 20, [type("review", "  ")]),
      at("kept", "Another text", null, now, [type("review", words)], { generated: true }),
      at("back", "A draft of two days ago", { text: "The light is warm, but", day: 18 }, 20),
      at("back", "Exactly 7 days", { text: "I bought it for", day: 13 }, 20),
      at("back", "Another draft", { text: words, day: now - r.int(0, 6) }, now, [], { generated: true }),
      at("refused", "8 days, then a new text", { text: "I bought it for", day: 12 }, 20, [type("review", "New")]),
      at("refused", "A text cut in the middle", '{"text":"The li', 20, [type("review", "New")]),
      at("refused", "Not a draft", r.pick(["null", "12", '"hello"']), 20, [type("review", words)], { generated: true }),
      at("refused", "The text is a number", { text: 12, day: 19 }, 20, [type("review", "New")]),
      at("refused", "The day is written as a text", { text: "Hello", day: "19" }, 20, [type("review", "New")]),
      at("cleaned", "Sent", null, 20, [type("review", "Very good lamp"), enter("form")]),
      at("cleaned", "A draft that came back, and is sent", { text: words, day: now - 1 }, now, [enter("form")], { generated: true }),
      at("cleaned", "Sent twice", null, 20, [type("review", "Good"), enter("form"), enter("form")]),
    ];
  },
};

// ---- 12. An address given by a customer -------------------------------------

const siteLink = ({ name, address }) => {
  const clean = address.trim(), start = clean.toLowerCase();
  return start.startsWith("https://") || start.startsWith("http://") ? `<a href="${readAsText(clean)}" rel="ugc">${readAsText(name)}</a>` : `<span>${readAsText(name)}</span>`;
};

const site = {
  id: "atlas.forms-quality-site",
  kind: "activity",
  title: "A link that is not an address",
  summary: "Let customers give the address of their site, and refuse the ones that run code.",
  skills: ["web.security-text.apply"],
  document: page("HTML of the page “They work with us”", list("lines", "Lines of HTML")),
  given: [{ name: "Reed & Sons", address: "https://reed.example/oak?wood=oak&size=2" }, { name: "Max", address: "javascript:stealOrders()" }, { name: "Ada", address: "" }],
  harness: (customers) => `var shopCustomers = ${js(customers)};
for (const shopCustomer of shopCustomers) {
  const shopLine = document.createElement("li");
  shopLine.textContent = linkHtml(shopCustomer);
  document.querySelector("#lines").append(shopLine);
}`,
  concept: [
    "You know how to escape the words of a customer: &lt; in the place of <. In a link, this is not enough. The address javascript:stealOrders() has no sign to escape, and it still runs code when somebody clicks.",
    "Do not write a list of the bad starts: there is javascript:, there is data:, and the browser also reads JavaScript: with a capital. A list of the forbidden is never finished. Write the list of what you accept: https:// and http://.",
    "Then escape the address as well. It sits between two quotes, and a quote inside it would close the attribute. An & in an address is normal, and becomes &amp;. The browser reads it as &.",
    "rel=\"ugc\" tells search engines that a visitor wrote this link (user-generated content), and that the shop does not recommend the site.",
  ],
  example: 'function isMail(address) {\n  return address.trim().toLowerCase().startsWith("mailto:");\n}\n\nconsole.log(isMail(" MailTo:ada@example.com")); // true\nconsole.log(isMail("javascript:run()//mailto:")); // false',
  brief: "The shop shows the professionals who work with its lamps. Each of them gives a name and the address of a site. The page is made of HTML text, and everybody can sign up.",
  tasks: [
    'Write function linkHtml(customer). For { name: "Ada", address: "https://ada.example" }, it returns <a href="https://ada.example" rel="ugc">Ada</a>',
    "Take away the spaces around the address. Accept only the addresses that start with https:// or http://, in small letters or capitals. Do not change the letters of the address: /Oak and /oak can be two pages.",
    "For any other address, or an empty one, return only the name: <span>Ada</span>",
    'In the name and in the address, write & as &amp;, < as &lt;, > as &gt; and " as &quot;.',
  ],
  starter: 'function linkHtml(customer) {\n  // Any address becomes a link, and nothing is escaped.\n  return "<a href=\\"" + customer.address + "\\">" + customer.name + "</a>";\n}\n',
  solution: 'function escapeText(text) {\n  return text\n    .replaceAll("&", "&amp;")\n    .replaceAll("<", "&lt;")\n    .replaceAll(">", "&gt;")\n    .replaceAll("\\"", "&quot;");\n}\n\nfunction linkHtml(customer) {\n  const name = escapeText(customer.name);\n  const address = customer.address.trim();\n  const start = address.toLowerCase();\n  if (start.startsWith("https://") || start.startsWith("http://")) {\n    return "<a href=\\"" + escapeText(address) + "\\" rel=\\"ugc\\">" + name + "</a>";\n  }\n  return "<span>" + name + "</span>";\n}\n',
  solutionNote: "The start is read in small letters, but the address that goes into the page keeps its own letters. This rule stops code, and not lies: an https:// address can still lead to a false shop. The same rule is needed when you write link.href = address in JavaScript: textContent does not protect a link.",
  hints: [
    "Two questions for each customer: is this address accepted? Then, how do I write it? Answer the first with startsWith, on the address without spaces and in small letters.",
    "includes is not enough: javascript:run(\"https://\") also holds https://. The address must start with it.",
    "Keep two values: one in small letters, to check the start, and one that did not change, to write in href. Escape the name in both answers.",
  ],
  checks: { "links": "Good addresses become links", "no-code": "Any other address stays without a link", "closed": "Nothing leaves its place" },
  skillChecks: { "web.security-text.apply": ["links", "no-code", "closed"] },
  model: { load(w, all) { show(w, "lines", all.map(siteLink)); }, on() {} },
  scenarios(r) {
    const see = ["lines.items"], n = r.int(2, 9);
    const name = r.pick(["Noor", "Iris", "Paul", "Lena"]), start = r.pick(["data:text/html,", "JavaScript:", "vbscript:", "file:///"]), wood = r.pick(["Oak", "Pine", "Ash"]);
    return [
      { check: "links", label: "Two good addresses", see, given: [{ name: "Ada", address: "https://ada.example" }, { name: "Tom", address: "http://tom.example/work" }] },
      { check: "links", label: "Spaces, capitals, and a long address", see, given: [{ name: "Zoë", address: "  HTTPS://Zoe.example/Oak  " }, { name: "Reed", address: "https://reed.example/oak?wood=oak&size=2" }] },
      { check: "links", label: "Another address", generated: true, see, given: [{ name, address: ` Http://${name.toLowerCase()}.example/${wood}?page=${n}&all=1` }] },
      { check: "no-code", label: "Code in the place of an address", see, given: [{ name: "Max", address: "javascript:stealOrders()" }, { name: "Max", address: " JavaScript:run()" }] },
      { check: "no-code", label: "https:// in the middle", see, given: [{ name: "Max", address: "javascript:run('https://ada.example')" }, { name: "Max", address: "data:text/html,http://ada.example" }] },
      { check: "no-code", label: "Nothing, or not a whole address", see, given: [{ name: "Ada", address: "" }, { name: "Tom", address: "tom.example" }, { name: "Lin", address: "https:lin.example" }] },
      { check: "no-code", label: "Another start", generated: true, see, given: [{ name, address: `${start}${n}` }] },
      { check: "closed", label: "Quotes in an address", see, given: [{ name: "Max", address: 'https://max.example" onclick="run()' }, { name: "Max", address: 'https://max.example/"><script>run()</script>' }] },
      { check: "closed", label: "A tag in a name, with and without a link", see, given: [{ name: "<b>Max</b>", address: "https://max.example" }, { name: "<script>run()</script>", address: "" }] },
      { check: "closed", label: "Another name", generated: true, see, given: [{ name: `${name} & "${wood}" <${n}>`, address: "" }, { name: `${wood} & ${name}`, address: `https://a.example/?a=${n}&lt;=1` }] },
    ].map((s) => ({ ...s, actions: [] }));
  },
};

// The address, in the folder of the site, that a link of a page asks for.
function siteFile(page, link) {
  const path = link.split("#")[0], parts = path.startsWith("/") ? [] : page.split("/").slice(0, -1);
  for (const name of path.split("/")) if (name === "..") parts.pop(); else if (name) parts.push(name);
  return parts.concat(path.endsWith("/") ? ["index.html"] : []).join("/");
}
function siteProblem(files, page, link) {
  if (/^(https?:\/\/|#)/.test(link)) return "";
  if (/^file:|\\/.test(link)) return "only on your computer";
  const file = siteFile(page, link);
  return files.includes(file) ? "" : files.some((f) => f.toLowerCase() === file.toLowerCase()) ? "capital letters" : "not there";
}
const SITE_FILES = ["index.html", "style.css", "contact.html", "lamps/index.html", "lamps/pier.html", "lamps/pier.jpg", "images/workshop.jpg"];

const online = {
  id: "atlas.forms-quality-online",
  kind: "activity",
  title: "It worked on my computer",
  summary: "Check all the links of a site before you put it online.",
  skills: ["web.quality-tests.apply"],
  document: page("Before the site goes online", list("links", "Links of the site")),
  given: { files: SITE_FILES, links: [{ page: "index.html", link: "style.css" }, { page: "lamps/pier.html", link: "style.css" }, { page: "lamps/pier.html", link: "Pier.JPG" }, { page: "index.html", link: "C:\\Users\\Noor\\workshop.jpg" }] },
  harness: (site) => `var shopSite = ${js(site)};
for (const shopLink of shopSite.links) {
  const shopLine = document.createElement("li");
  shopLine.textContent = shopLink.page + " > " + shopLink.link + ": " + (problem(shopSite.files, shopLink.page, shopLink.link) || "fine");
  document.querySelector("#links").append(shopLine);
}`,
  concept: [
    "Here, one page holds everything. A real site is a folder: index.html, the page that opens first, then other pages, pictures, style.css and script.js. In <head>, <link rel=\"stylesheet\" href=\"style.css\"> brings the CSS, and <script src=\"script.js\" defer></script> the JavaScript.",
    "To put the site online, you copy this folder to a machine that is always on. This service is called hosting. Some are free for a small site, such as GitHub Pages. The page that was perfect at home then loses a picture, or all its colours. There are three usual reasons.",
    "Capital letters. For most of these machines, pier.jpg and Pier.JPG are two files. For Windows and most Macs, they are one. Write every name in small letters, without spaces.",
    "An address of your own disk, such as C:\\Users\\Noor\\pier.jpg or file:///Users/noor/pier.jpg. You have this file, and nobody else does.",
    "The wrong folder. An address starts from the folder of the page: in lamps/pier.html, pier.jpg means lamps/pier.jpg. Each .. goes up one folder. An address that starts with / starts from the top of the site, and one that ends with / opens the index.html of this folder.",
  ],
  example: 'const parts = "lamps/old/quay.html".split("/");\nparts.pop();\nconsole.log(parts.join("/")); // lamps/old\nparts.pop();\nparts.push("pier.html");\nconsole.log(parts.join("/")); // lamps/pier.html\nconsole.log("a/b/".endsWith("/")); // true',
  brief: "The site of Harbor & Pine goes online tonight. The last time, half of the pictures were missing for a week, and nobody at the shop saw it: on their computers, everything was there. Write the check that reads each link before the site leaves.",
  tasks: [
    'Write function problem(files, page, link). files holds the addresses of all the files, from the top of the site, such as "lamps/pier.jpg". page is the page that holds the link.',
    'Return "" for a link to another site (https:// or http://), for a link in the same page (it starts with #), and when the file is there.',
    'Return "only on your computer" when the link starts with file: or holds a \\.',
    "Otherwise, find the file that the link asks for: from the folder of the page, or from the top if it starts with /. Each .. goes up one folder. What follows # is not part of the name. An address that ends with / means its index.html.",
    'If the file exists with other capital letters only, return "capital letters". If it does not exist, return "not there".',
  ],
  starter: 'function problem(files, page, link) {\n  // This only works for a page at the top of the site.\n  if (files.includes(link)) {\n    return "";\n  }\n  return "not there";\n}\n',
  solution: 'function fileOf(page, link) {\n  const path = link.split("#")[0];\n  let parts = page.split("/");\n  parts.pop();\n  if (path.startsWith("/")) {\n    parts = [];\n  }\n  for (const name of path.split("/")) {\n    if (name === "..") {\n      parts.pop();\n    } else if (name !== "") {\n      parts.push(name);\n    }\n  }\n  if (path.endsWith("/")) {\n    parts.push("index.html");\n  }\n  return parts.join("/");\n}\n\nfunction problem(files, page, link) {\n  if (link.startsWith("https://") || link.startsWith("http://") || link.startsWith("#")) {\n    return "";\n  }\n  if (link.startsWith("file:") || link.includes("\\\\")) {\n    return "only on your computer";\n  }\n  const wanted = fileOf(page, link);\n  if (files.includes(wanted)) {\n    return "";\n  }\n  for (const file of files) {\n    if (file.toLowerCase() === wanted.toLowerCase()) {\n      return "capital letters";\n    }\n  }\n  return "not there";\n}\n',
  solutionNote: "fileOf only finds the address, and problem only judges it: each one is easy to check alone. With some free services, your site lives in a folder of a larger one, as in name.github.io/shop/. There, an address that starts with / leaves your site: prefer the addresses that start from the page. After the copy, open the site on a phone, without the wifi of the shop.",
  hints: [
    "Two questions: which file does this link ask for? Is it in the list? Write a function for the first one, and look at its answer with console.log.",
    "Cut the page at each / and remove the last part: what remains is its folder. Then take the parts of the link one by one: .. removes a part with pop(), and another name is added with push().",
    "For the capitals, look first for the exact name. Only then compare the two texts in small letters, for each file.",
  ],
  checks: { "fine": "Good links are left alone", "missing": "A file that is not there is told", "letters": "Capital letters are told apart", "computer": "An address of your own disk is told" },
  skillChecks: { "web.quality-tests.apply": ["fine", "missing", "letters", "computer"] },
  model: { load(w, site) { show(w, "links", site.links.map(({ page: from, link }) => `${from} > ${link}: ${siteProblem(site.files, from, link) || "fine"}`)); }, on() {} },
  scenarios(r) {
    const see = ["links.items"], folder = r.pick(["desks", "chairs", "boxes"]), name = r.pick(["tide", "quay", "reef"]), n = r.int(2, 9);
    const files = [...SITE_FILES, `${folder}/index.html`, `${folder}/${name}.html`, `${folder}/photos/${name}-${n}.png`];
    const site = (list, all = SITE_FILES) => ({ files: all, links: list.map(([from, link]) => ({ page: from, link })) });
    return [
      { check: "fine", label: "From a page at the top", see, given: site([["index.html", "style.css"], ["index.html", "lamps/pier.html"], ["contact.html", "images/workshop.jpg"]]) },
      { check: "fine", label: "From a page in a folder", see, given: site([["lamps/pier.html", "pier.jpg"], ["lamps/pier.html", "../style.css"], ["lamps/pier.html", "../images/workshop.jpg"], ["lamps/pier.html", "/contact.html"]]) },
      { check: "fine", label: "Folders, places in a page, and other sites", see, given: site([["index.html", "lamps/"], ["lamps/pier.html", "../"], ["lamps/pier.html", "/"], ["index.html", "#prices"], ["contact.html", "lamps/pier.html#sizes"], ["index.html", "https://reed.example/oak.html"], ["index.html", "http://tom.example/"]]) },
      { check: "fine", label: "Another folder", generated: true, see, given: site([[`${folder}/${name}.html`, `photos/${name}-${n}.png`], [`${folder}/${name}.html`, "../lamps/pier.jpg"], [`${folder}/${name}.html`, "../lamps/#new"]], files) },
      { check: "missing", label: "The right name, in the wrong folder", see, given: site([["lamps/pier.html", "style.css"], ["index.html", "pier.jpg"], ["index.html", "/lamps/style.css"]]) },
      { check: "missing", label: "A folder without index.html, and a file never copied", see, given: site([["index.html", "images/"], ["index.html", "script.js"], ["lamps/pier.html", "../lamps/quay.html"]]) },
      { check: "missing", label: "Another folder", generated: true, see, given: site([[`${folder}/${name}.html`, `${name}-${n}.png`], [`${folder}/${name}.html`, `../photos/${name}-${n}.png`], ["index.html", `${folder}/photos/`]], files) },
      { check: "letters", label: "Capitals in the link, or in the file", see, given: site([["lamps/pier.html", "Pier.JPG"], ["index.html", "Lamps/pier.html"], ["index.html", "images/oak.jpg"], ["index.html", "style.css"]], [...SITE_FILES, "images/Oak.jpg"]) },
      { check: "letters", label: "Two files that differ by a capital", see, given: site([["index.html", "Oak.jpg"], ["index.html", "oak.jpg"], ["index.html", "OAK.jpg"]], ["index.html", "oak.jpg", "Oak.jpg"]) },
      { check: "letters", label: "Another folder", generated: true, see, given: site([[`${folder}/${name}.html`, `Photos/${name}-${n}.PNG`], [`${folder}/${name}.html`, `photos/${name}-${n}.png`]], files) },
      { check: "computer", label: "Three disks", see, given: site([["index.html", "C:\\Users\\Noor\\workshop.jpg"], ["index.html", "file:///Users/noor/style.css"], ["lamps/pier.html", "..\\style.css"]]) },
      { check: "computer", label: "Another disk", generated: true, see, given: site([[`${folder}/${name}.html`, `file:///home/${name}/${n}.png`], ["index.html", `D:\\${folder}\\${name}.html`]], files) },
    ].map((s) => ({ ...s, actions: [] }));
  },
};

export const QUALITY_ITEMS = Object.freeze([checks, input, links, privacy, speed, lists, back, project, reviews, basket, draft, site, online].map((item, index) => Object.freeze({ ...item, version: 1, number: index + 1, module: 6 })));
