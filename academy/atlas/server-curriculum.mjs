// ATLAS Module 7 — Talk to a server (atlas-server-curriculum@1).
//
// Same engine, page contract, storage and freezing rules as Module 6. The server
// is simulated by shop code added after the learner's code: nothing leaves the
// page, and an answer arrives only when someone presses a button. Tests can
// therefore choose the order and the failures, with the same result every time.
// The shop code holds the server's data, never what the page should show.
import { FORMS_LIST_CONTRACT } from "./forms-protocol.mjs";
import { button, choice, click, el, field, line, pick, type } from "./forms-page.mjs";

export const SERVER_POLICY = "atlas-server-durable@1";
export const SERVER_SKILLS = Object.freeze({
  "web.server-states.apply": "Show waiting, success, nothing and failure",
  "web.server-retry.apply": "Try again after a failure, without insisting",
  "web.server-once.apply": "Send an order again without sending it twice",
  "web.server-latest.apply": "Ignore answers that arrive too late",
});

const page = (title, ...content) => ({ contract: FORMS_LIST_CONTRACT, nodes: [el("main", {}, el("h1", {}, title), ...content)] });
const list = (id, label) => el("ul", { id, "aria-label": label });
const plain = (id, text, attrs = {}) => button(id, text, { type: "button", ...attrs });
const status = (id) => line(id, "…", { role: "status" });
const server = (...buttons) => el("section", {}, el("h2", {}, "Simulated server"), line("asked", "Requests sent: 0"), ...buttons);
const arrives = plain("arrives", "An answer arrives");
const js = (value) => JSON.stringify(value);

// ---- The simulated server -----------------------------------------------

const QUEUE = `var shopWaiting;
var shopCount;
function shopReceive(request) {
  shopWaiting = shopWaiting || [];
  shopCount = (shopCount || 0) + 1;
  request.number = shopCount;
  shopWaiting.push(request);
  document.querySelector("#asked").textContent = "Requests sent: " + shopCount;
}
document.querySelector("#arrives").addEventListener("click", function () {
  const shopNext = (shopWaiting || []).shift();
  if (shopNext) { shopNext.reply(); }
});`;
// Replies in the order of the questions; the last one is repeated.
const ASK = (replies) => `var shopReplies = ${js(replies)};
var shopAsked;
function askServer(path, answer) {
  const shopTurn = shopAsked || 0;
  shopAsked = shopTurn + 1;
  shopReceive({ reply: function () {
    const shopReply = shopReplies[Math.min(shopTurn, shopReplies.length - 1)];
    answer(shopReply.status, shopReply.status === 200 ? JSON.parse(JSON.stringify(shopReply.data)) : null);
  } });
}`;
// "lost": the shop received the order but its answer never came back.
const SEND = (outcomes) => `var shopOutcomes = ${js(outcomes)};
var shopSent;
var shopKeys;
var shopLastKey;
function newKey() { shopLastKey = (shopLastKey || 0) + 1; return "K" + shopLastKey; }
function sendOrder(order, answer) {
  const shopTurn = shopSent || 0;
  shopSent = shopTurn + 1;
  const shopCopy = { key: order.key, quantity: order.quantity };
  shopReceive({ reply: function () {
    const shopOutcome = shopOutcomes[Math.min(shopTurn, shopOutcomes.length - 1)];
    shopKeys = shopKeys || [];
    if (shopOutcome !== "refused" && shopKeys.indexOf(shopCopy.key) === -1) {
      shopKeys.push(shopCopy.key);
      const shopLine = document.createElement("li");
      shopLine.textContent = "x" + shopCopy.quantity;
      document.querySelector("#received").append(shopLine);
    }
    answer(shopOutcome === "ok" ? 200 : shopOutcome === "lost" ? 0 : 500);
  } });
}`;

const ok = (data) => ({ status: 200, data });
const no = (code = 500) => ({ status: code });
const LAMP = { name: "Oak lamp", price: 24 };
const SHELF = { name: "Pine shelf", price: 35 };
const priceLines = (products) => products.map((p) => `${p.name}: €${p.price}`).join(" | ");
const some = (r, count) => r.products(count).map(({ name, price }) => ({ name, price }));
const asked = (w) => { w.count = (w.count ?? 0) + 1; w.asked = `Requests sent: ${w.count}`; };
const answer = click("arrives");

// ---- 1. Four states -----------------------------------------------------

const states = {
  id: "atlas.forms-server-states",
  kind: "activity",
  title: "Say what is happening",
  summary: "Show the page while it waits, then handle every kind of answer.",
  skills: ["web.server-states.apply"],
  document: page("Our products", status("status"), list("products", "Products"), server(arrives)),
  given: [ok([LAMP, SHELF])],
  harness: (replies) => `${QUEUE}\n${ASK(replies)}`,
  concept: [
    "A page often asks another computer, a server, for its data. The answer takes time: a tenth of a second, or ten. Your program does not stop to wait. You give it a function, and that function runs when the answer arrives.",
    "The code written after askServer(...) runs before the answer. So anything that needs the data must be inside the function.",
    "Four things can happen, and the visitor must be able to tell them apart: we are waiting, here is the data, there is nothing to show, it failed. A number called the status says how it went: 200 means success; 404 and 500 are failures.",
    "Here the server is simulated, inside your page. Its answer waits until you press “An answer arrives”, so you can look at the page before and after.",
  ],
  example: 'message.textContent = "Loading…";\n\naskServer("/weather", function (status, data) {\n  if (status === 200) {\n    message.textContent = data.city + ": " + data.degrees + "°";\n  } else {\n    message.textContent = "No weather today.";\n  }\n});',
  brief: "The shop's product page is empty while it loads, and stays empty when the server fails. Visitors think the shop has nothing to sell. Say what is happening.",
  tasks: [
    'Call askServer("/products", …) once. It gives your function a status and data. With status 200, data is an array of products like { name: "Oak lamp", price: 24 }. Otherwise data is null.',
    "As soon as the page opens, write in #status: “Loading…”",
    "When products arrive, show each one in #products: NAME: €PRICE. Write in #status: “Products: 2”",
    "If the array is empty, write in #status: “No product for now.”",
    "For any other status, write in #status: “The shop is not available. Try again later.”",
  ],
  starter: 'const message = document.querySelector("#status");\nconst list = document.querySelector("#products");\n\naskServer("/products", function (status, data) {\n  // This runs later, when the answer arrives.\n});\n',
  solution: 'const message = document.querySelector("#status");\nconst list = document.querySelector("#products");\n\nmessage.textContent = "Loading…";\n\naskServer("/products", function (status, data) {\n  if (status !== 200) {\n    message.textContent = "The shop is not available. Try again later.";\n    return;\n  }\n  if (data.length === 0) {\n    message.textContent = "No product for now.";\n    return;\n  }\n  for (const product of data) {\n    const line = document.createElement("li");\n    line.textContent = product.name + ": €" + product.price;\n    list.append(line);\n  }\n  message.textContent = "Products: " + data.length;\n});\n',
  solutionNote: "The failure and the empty shop leave first, so the end of the function only deals with real products. In a real page, fetch does the work of askServer: fetch(\"/products\").then(function (answer) { … }). The four states stay the same.",
  hints: [
    'Write "Loading…" before or just after askServer, not inside the function.',
    "Inside the function, start with the failure: if (status !== 200) { …; return; }",
    "An empty array has a length of 0. Test it before the loop.",
  ],
  checks: { waiting: "The page says that it is waiting", "products-shown": "The products are shown when they arrive", "nothing-or-failure": "An empty shop and a failure are explained" },
  skillChecks: { "web.server-states.apply": ["waiting", "products-shown", "nothing-or-failure"] },
  model: {
    load(w, replies) { w.replies = [...replies]; w.status = "Loading…"; asked(w); },
    on({ target }, w) {
      const reply = target === "arrives" ? w.replies.shift() : null;
      if (!reply) return;
      const data = reply.status === 200 ? reply.data : null;
      w["products.items"] = data ? priceLines(data) : "";
      w.status = !data ? "The shop is not available. Try again later." : data.length ? `Products: ${data.length}` : "No product for now.";
    },
  },
  scenarios(r) {
    const see = ["status", "products.items", "asked"];
    const make = (check, label, reply, generated = false) => ({ check, label, see, generated, given: [reply], actions: [answer] });
    return [
      { ...make("waiting", "Before any answer", ok([LAMP])), actions: [] },
      make("products-shown", "Two products", ok([LAMP, SHELF])),
      make("products-shown", "Another shop", ok(some(r, r.int(3, 5))), true),
      make("nothing-or-failure", "An empty shop", ok([])),
      make("nothing-or-failure", "The server fails (500)", no()),
      make("nothing-or-failure", "Another failure", no(r.pick([404, 403, 503])), true),
    ];
  },
};

// ---- 2. Try again -------------------------------------------------------

const TRIES = 3;
const loadModel = {
  ask(w) { w.waiting = true; w.status = "Loading…"; w["retry.disabled"] = true; asked(w); },
};
const retry = {
  id: "atlas.forms-server-retry",
  kind: "activity",
  title: "Try again, but not forever",
  summary: "Give visitors a way out when the server does not answer.",
  skills: ["web.server-retry.apply"],
  document: page("Our products", status("status"), list("products", "Products"), plain("retry", "Try again", { disabled: "" }), server(arrives)),
  given: [no(503), ok([LAMP, SHELF])],
  harness: (replies) => `${QUEUE}\n${ASK(replies)}`,
  concept: [
    "Many failures last a few seconds. A “Try again” button repairs them without reloading the page and losing everything else.",
    "To ask twice, the question must be in a function: load(). Call it once at the start, and again from the button.",
    "Asking without end is worse than failing. When a server is in trouble, thousands of pages that insist keep it down. Count the attempts, then say what else the visitor can do.",
  ],
  example: "let calls = 0;\n\nfunction call() {\n  calls = calls + 1;\n  askServer(\"/doctor\", function (status) {\n    if (status !== 200 && calls === 2) {\n      message.textContent = \"Please come in person.\";\n    }\n  });\n}",
  brief: "The server of the shop is sometimes busy. Let visitors try again, up to three requests in all.",
  tasks: [
    'Ask for "/products" when the page opens. While waiting, #status says “Loading…” and the #retry button is disabled.',
    "If the status is not 200, write in #status: “The shop did not answer.” and enable #retry.",
    "A click on #retry asks again. While waiting, the button is disabled again, so nobody can send two requests at once.",
    "After the third failure, write in #status: “The shop is closed. Please call us.” and leave #retry disabled.",
    "When products arrive, show each one in #products (NAME: €PRICE), write “Products: 2” in #status and leave #retry disabled.",
  ],
  starter: 'const message = document.querySelector("#status");\nconst list = document.querySelector("#products");\nconst retry = document.querySelector("#retry");\n\nfunction load() {\n  // Ask the server here.\n}\n',
  solution: 'const message = document.querySelector("#status");\nconst list = document.querySelector("#products");\nconst retry = document.querySelector("#retry");\nlet attempts = 0;\n\nfunction load() {\n  attempts = attempts + 1;\n  message.textContent = "Loading…";\n  retry.disabled = true;\n  askServer("/products", show);\n}\n\nfunction show(status, data) {\n  if (status !== 200) {\n    if (attempts < 3) {\n      message.textContent = "The shop did not answer.";\n      retry.disabled = false;\n    } else {\n      message.textContent = "The shop is closed. Please call us.";\n    }\n    return;\n  }\n  for (const product of data) {\n    const line = document.createElement("li");\n    line.textContent = product.name + ": €" + product.price;\n    list.append(line);\n  }\n  message.textContent = "Products: " + data.length;\n}\n\nretry.addEventListener("click", load);\nload();\n',
  solutionNote: "load disables the button before asking, and only a failure enables it again. There is one place where the button opens, so it cannot stay open by mistake.",
  hints: [
    "Do three things at the start of load: count the attempt, write “Loading…”, disable the button.",
    'The button and the first load use the same function: retry.addEventListener("click", load); then load();',
    "In case of failure, compare the number of attempts with 3 before you enable the button.",
  ],
  checks: { "retry-works": "A second attempt can succeed", "one-at-a-time": "Only one request at a time", "gives-up": "The page stops after three failures" },
  skillChecks: { "web.server-retry.apply": ["retry-works", "one-at-a-time", "gives-up"] },
  model: {
    load(w, replies) { w.replies = [...replies]; loadModel.ask(w); },
    on({ target }, w) {
      if (target === "retry") return loadModel.ask(w);
      if (!w.waiting) return;
      w.waiting = false;
      const reply = w.replies[Math.min(w.count, w.replies.length) - 1];
      if (reply.status === 200) { w["products.items"] = priceLines(reply.data); w.status = `Products: ${reply.data.length}`; }
      else if (w.count < TRIES) { w.status = "The shop did not answer."; w["retry.disabled"] = false; }
      else w.status = "The shop is closed. Please call us.";
    },
  },
  scenarios(r) {
    const again = click("retry");
    const see = ["status", "products.items", "retry.disabled", "asked"];
    const failure = () => no(r.pick([500, 503, 404]));
    return [
      { check: "retry-works", label: "One failure, then the products", given: [no(503), ok([LAMP, SHELF])], actions: [answer, again, answer] },
      { check: "retry-works", label: "Success at the last attempt", generated: true, given: [failure(), failure(), ok(some(r, 3))], actions: [answer, again, answer, again, answer] },
      { check: "one-at-a-time", label: "Impatient clicks", given: [no(), ok([SHELF])], actions: [again, answer, again, again, again, answer, again] },
      { check: "gives-up", label: "Three failures", given: [no()], actions: [answer, again, answer, again, answer, again] },
    ].map((s) => ({ see, ...s }));
  },
};

// ---- 3. Once and only once ----------------------------------------------

const once = {
  id: "atlas.forms-server-once",
  kind: "activity",
  title: "Order once, even if you ask twice",
  summary: "When no answer comes back, let the customer send again safely.",
  skills: ["web.server-once.apply"],
  document: page("Order a lamp", field("Quantity", "quantity", { type: "number", value: "1" }), plain("send", "Send my order"), status("status"), el("h2", {}, "What the shop received"), list("received", "Orders received"), server(arrives)),
  given: ["lost", "ok"],
  harness: (outcomes) => `${QUEUE}\n${SEND(outcomes)}`,
  concept: [
    "No answer does not mean no order. The message may have been lost on the way there, or on the way back. In the second case, the shop has the order and the customer does not know it.",
    "The customer will press the button again. To avoid two parcels, give each order a key: a name that no other order has. Send the same order again with the same key, and the shop recognises it.",
    "A new order needs a new key. With the old one, the shop would think that it already has it.",
  ],
  example: 'let key = newKey();\n\nfunction pay() {\n  // The same key, as long as this payment is not confirmed.\n  sendPayment({ key: key, amount: 20 }, function (status) {\n    if (status === 200) {\n      key = newKey();\n    }\n  });\n}',
  brief: "Some customers receive two lamps because they pressed the button twice. Others get none, and are never told. Repair the order page.",
  tasks: [
    "sendOrder({ key: …, quantity: … }, …) sends an order, and gives your function a status. newKey() gives a key that was never used. The quantity is a number; the tests type correct quantities only.",
    "While waiting, #status says “Sending…” and both #quantity and #send are disabled.",
    "If the status is not 200, write: “No confirmation. Send it again: it will count once.” Enable #send, but keep #quantity disabled. The next click sends the same order.",
    "With status 200, write: “Order confirmed.” Enable #quantity and #send: the customer can place another order.",
    "The shop shows what it received. Each order must appear once, and only once.",
  ],
  starter: 'const quantity = document.querySelector("#quantity");\nconst send = document.querySelector("#send");\nconst message = document.querySelector("#status");\n\nsend.addEventListener("click", function () {\n  sendOrder({ key: newKey(), quantity: Number(quantity.value) }, function (status) {\n    // What does the customer need to know?\n  });\n});\n',
  solution: 'const quantity = document.querySelector("#quantity");\nconst send = document.querySelector("#send");\nconst message = document.querySelector("#status");\nlet key = newKey();\n\nsend.addEventListener("click", function () {\n  message.textContent = "Sending…";\n  quantity.disabled = true;\n  send.disabled = true;\n  sendOrder({ key: key, quantity: Number(quantity.value) }, function (status) {\n    send.disabled = false;\n    if (status === 200) {\n      message.textContent = "Order confirmed.";\n      quantity.disabled = false;\n      key = newKey();\n    } else {\n      message.textContent = "No confirmation. Send it again: it will count once.";\n    }\n  });\n});\n',
  solutionNote: "The key lives outside the click, and changes in one place only: after a confirmation. Disabling the button stops impatient clicks; the key protects against lost answers. A real shop needs both, and the server must check the key too.",
  hints: [
    "Create the key once, outside the click: let key = newKey();",
    "When does an order end? Only when the status is 200. That is the moment to take a new key.",
    "Keep #quantity disabled after a failure: the same key with another quantity would be a different order.",
  ],
  checks: { "clear-page": "The page says where the order is", "no-double": "An order sent again counts once", "next-order": "The next order is a new one" },
  skillChecks: { "web.server-once.apply": ["clear-page", "no-double", "next-order"] },
  model: {
    load(w, outcomes) { w.outcomes = outcomes; w.parcels = []; },
    on({ type: kind, target }, w) {
      if (kind === "click" && target === "send") {
        asked(w);
        w.waiting = true; w.status = "Sending…"; w["quantity.disabled"] = w["send.disabled"] = true;
      } else if (target === "arrives" && w.waiting) {
        w.waiting = false;
        const outcome = w.outcomes[Math.min(w.count, w.outcomes.length) - 1];
        if (outcome !== "refused" && !w.known) { w.parcels.push(`x${Number(w["quantity.value"])}`); w.known = true; }
        w["received.items"] = w.parcels.join(" | ");
        w["send.disabled"] = false;
        w.status = outcome === "ok" ? "Order confirmed." : "No confirmation. Send it again: it will count once.";
        if (outcome === "ok") { w["quantity.disabled"] = false; w.known = false; }
      }
    },
  },
  scenarios(r) {
    const send = click("send");
    const see = ["status", "received.items", "quantity.disabled", "send.disabled", "asked"];
    const n = r.int(2, 9);
    return [
      { check: "clear-page", label: "A simple order", given: ["ok"], actions: [type("quantity", "2"), send, answer] },
      { check: "clear-page", label: "Refused, then accepted", given: ["refused", "ok"], actions: [send, send, answer, send, answer] },
      { check: "no-double", label: "The answer was lost", given: ["lost", "ok"], actions: [type("quantity", "3"), send, answer, send, answer] },
      { check: "no-double", label: "Bad line", generated: true, given: [r.pick(["lost", "refused"]), "lost", "ok"], actions: [type("quantity", String(n)), send, answer, send, answer, send, answer] },
      { check: "next-order", label: "Two orders of one lamp", given: ["ok"], actions: [send, answer, send, answer] },
      { check: "next-order", label: "A lost answer, then another order", generated: true, given: ["lost", "ok"], actions: [type("quantity", String(n)), send, answer, send, answer, type("quantity", String(n + 1)), send, answer] },
    ].map((s) => ({ see, ...s }));
  },
};

// ---- 4. Late answers ----------------------------------------------------

const SEARCHABLE = ["Oak lamp", "Desk lamp", "Oak box", "Pine shelf", "Harbor table"];
const latest = {
  id: "atlas.forms-server-latest",
  kind: "activity",
  title: "Ignore answers that come too late",
  summary: "Search as the visitor types, and never show the wrong results.",
  skills: ["web.server-latest.apply"],
  document: page("Search the shop", field("Product name", "search", { type: "text" }), status("status"), list("results", "Results"), server(plain("arrives", "The oldest answer arrives"), plain("overtakes", "The newest answer arrives"))),
  given: SEARCHABLE,
  harness: (names) => `${QUEUE}
document.querySelector("#overtakes").addEventListener("click", function () {
  const shopNext = (shopWaiting || []).pop();
  if (shopNext) { shopNext.reply(); }
});
function askServer(path, answer) {
  shopReceive({ reply: function () {
    if (path.indexOf("/search?q=") !== 0) { answer(404, null); return; }
    const shopWord = path.slice(10).toLowerCase();
    answer(200, ${js(names)}.filter(function (name) { return name.toLowerCase().indexOf(shopWord) !== -1; }));
  } });
}`,
  concept: [
    "Answers do not always arrive in the order of the questions. A visitor types “oak”, then “lamp”. If the answer for “oak” takes longer, it arrives last and replaces the right results.",
    "The page then shows lamps in the field and boxes in the list. Nobody sees an error, so this mistake is hard to find.",
    "Give each question a number, and remember the last one given. When an answer arrives, compare: if its number is not the last, do nothing.",
  ],
  example: "let last = 0;\n\nfunction ask(city) {\n  last = last + 1;\n  const mine = last;\n  askServer(\"/weather?city=\" + city, function (status, data) {\n    if (mine === last) {\n      show(data);\n    }\n  });\n}",
  brief: "The shop's search sometimes shows the results of a word that is no longer in the field. Write a search that visitors can trust.",
  tasks: [
    'Each time #search changes, take its text without the spaces around it, and call askServer("/search?q=" + text, …). The status is always 200, and data is an array of names. The tests type letters only.',
    "While waiting, #results is empty and #status says “Searching…”",
    "When the answer for the last text arrives, show each name in #results and write in #status: “Results: 2” (or “Results: 0”). Ignore every other answer.",
    "If the text is empty, ask nothing: empty #results, write “Type a product name.” in #status, and ignore answers still on their way.",
  ],
  starter: 'const search = document.querySelector("#search");\nconst message = document.querySelector("#status");\nconst results = document.querySelector("#results");\n\nsearch.addEventListener("input", function () {\n  askServer("/search?q=" + search.value, function (status, data) {\n    // Is this still the answer we are waiting for?\n  });\n});\n',
  solution: 'const search = document.querySelector("#search");\nconst message = document.querySelector("#status");\nconst results = document.querySelector("#results");\nlet last = 0;\n\nsearch.addEventListener("input", function () {\n  const text = search.value.trim();\n  last = last + 1;\n  const mine = last;\n  results.replaceChildren();\n  if (text === "") {\n    message.textContent = "Type a product name.";\n    return;\n  }\n  message.textContent = "Searching…";\n  askServer("/search?q=" + text, function (status, names) {\n    if (mine !== last) {\n      return;\n    }\n    for (const name of names) {\n      const line = document.createElement("li");\n      line.textContent = name;\n      results.append(line);\n    }\n    message.textContent = "Results: " + names.length;\n  });\n});\n',
  solutionNote: "The number grows even when the field becomes empty: that is what makes older answers too late. In a real page, write encodeURIComponent(text), because visitors also type spaces and signs such as &.",
  hints: [
    "let last = 0; stays outside the function. const mine = last; is inside, so each question keeps its own number.",
    "The first line inside the answer's function decides: if (mine !== last) { return; }",
    "Add 1 to last before you test for an empty text. Otherwise an old answer can fill the empty page.",
  ],
  checks: { "search-works": "A search shows its results", "late-answers": "Late answers are ignored", "empty-field": "An empty field stays empty" },
  skillChecks: { "web.server-latest.apply": ["search-works", "late-answers", "empty-field"] },
  model: {
    load(w, names) { w.names = names; w.waiting = []; w.last = 0; },
    on({ type: kind, target }, w) {
      if (kind === "edit") {
        const text = w["search.value"].trim();
        w.last += 1;
        w["results.items"] = "";
        w.status = text ? "Searching…" : "Type a product name.";
        if (text) { asked(w); w.waiting = [...w.waiting, { text, mine: w.last }]; }
        return;
      }
      const at = target === "overtakes" ? w.waiting.length - 1 : 0;
      const one = w.waiting[at];
      w.waiting = w.waiting.filter((_, i) => i !== at);
      if (!one || one.mine !== w.last) return;
      const found = w.names.filter((name) => name.toLowerCase().includes(one.text.toLowerCase()));
      w["results.items"] = found.join(" | ");
      w.status = `Results: ${found.length}`;
    },
  },
  scenarios(r) {
    const write = (text) => type("search", text);
    const newest = click("overtakes");
    const see = ["status", "results.items", "asked"];
    const names = r.products(4).map((p) => p.name);
    const [a, b] = names.map((name) => name.split(" ")[1]);
    return [
      { check: "search-works", label: "One word", given: SEARCHABLE, actions: [write("lamp"), answer] },
      { check: "search-works", label: "Spaces around, then a word that nobody sells", given: SEARCHABLE, actions: [write("  oak "), answer, write("sofa"), answer] },
      { check: "late-answers", label: "The first answer arrives last", given: SEARCHABLE, actions: [write("oak"), write("lamp"), newest, answer] },
      { check: "late-answers", label: "The first answer arrives first", given: SEARCHABLE, actions: [write("oak"), write("shelf"), answer, answer] },
      { check: "late-answers", label: "Three searches, another shop", generated: true, given: names, actions: [write(a), write(b), write(a), newest, newest, newest] },
      { check: "empty-field", label: "The field is emptied before the answer", given: SEARCHABLE, actions: [write("oak"), write(""), answer] },
      { check: "empty-field", label: "Only spaces", given: SEARCHABLE, actions: [write("box"), answer, write("   ")] },
    ].map((s) => ({ see, ...s }));
  },
};

// ---- 5. Ask once -------------------------------------------------------

const COUNTRIES = ["France", "Norway", "Portugal"];
const PRICES = { France: 6, Norway: 14, Portugal: 9 };
const remember = {
  id: "atlas.forms-server-remember",
  kind: "activity",
  title: "Ask once, remember the answer",
  summary: "Keep each answer, and always show the one for the current choice.",
  skills: ["web.server-latest.apply"],
  document: page("Delivery price", choice("Country", "country", [["", "Choose"], ...COUNTRIES.map((c) => [c, c])]), status("status"), server(plain("arrives", "The oldest answer arrives"), plain("overtakes", "The newest answer arrives"))),
  given: PRICES,
  harness: (prices) => `${QUEUE}
document.querySelector("#overtakes").addEventListener("click", function () {
  const shopNext = (shopWaiting || []).pop();
  if (shopNext) { shopNext.reply(); }
});
function askServer(path, answer) {
  shopReceive({ reply: function () {
    const shopPrice = ${js(prices)}[path.replace("/delivery/", "")];
    if (shopPrice === undefined) { answer(404, null); return; }
    answer(200, { price: shopPrice });
  } });
}`,
  concept: [
    "In the last activity, a late answer was thrown away. That is right for a search. But a delivery price stays true: if the visitor comes back to Norway, why ask again?",
    "Keep every answer in an object, with the country as its key. A saved answer is shown at once, and the server works less.",
    "Then never show “the answer that just arrived”. Write one function that looks at the current choice and at what you know, and call it after each change and after each answer. A late answer can no longer show the wrong price: it only fills the object.",
    "Some answers must not be kept for long. A price can change tomorrow and a stock can change in a minute.",
  ],
  example: 'const known = {};\n\nfunction show() {\n  const city = field.value;\n  if (known[city] === undefined) {\n    message.textContent = "Not known yet";\n  } else {\n    message.textContent = known[city] + "°";\n  }\n}',
  brief: "Visitors compare countries and go back and forth. The page asks the server each time, and sometimes shows the price of another country. Fix both.",
  tasks: [
    'When a country is chosen for the first time, call askServer("/delivery/" + country, …). The status is always 200, and data looks like { price: 14 }.',
    "While its price is not known, write in #status: “Checking…”. Once it is known: “Norway: €14”",
    "#status always speaks about the country chosen now. The answer for another country changes nothing on the page, but keep it.",
    "Ask for each country only once, even if the visitor comes back before its answer has arrived.",
    "If the visitor chooses the first line (its value is empty), ask nothing and write “Choose a country.”",
  ],
  starter: 'const country = document.querySelector("#country");\nconst message = document.querySelector("#status");\n\ncountry.addEventListener("change", function () {\n  askServer("/delivery/" + country.value, function (status, data) {\n    // Which country is chosen now?\n  });\n});\n',
  solution: 'const country = document.querySelector("#country");\nconst message = document.querySelector("#status");\nconst prices = {};\nconst asked = {};\n\nfunction show() {\n  const name = country.value;\n  if (name === "") {\n    message.textContent = "Choose a country.";\n  } else if (prices[name] === undefined) {\n    message.textContent = "Checking…";\n  } else {\n    message.textContent = name + ": €" + prices[name];\n  }\n}\n\ncountry.addEventListener("change", function () {\n  const name = country.value;\n  show();\n  if (name === "" || asked[name]) {\n    return;\n  }\n  asked[name] = true;\n  askServer("/delivery/" + name, function (status, data) {\n    prices[name] = data.price;\n    show();\n  });\n});\n',
  solutionNote: "Two objects, two questions: did we ask, and do we know? The constant name belongs to one question, so the price is saved under the right country even when the choice has changed. If the server could fail, you would also set asked[name] back to false, so that the visitor can try again.",
  hints: [
    "const name = country.value; inside the change function: the answer's function will still remember this name.",
    "In the answer's function, first save: prices[name] = data.price; Then call the function that writes in #status. It reads country.value again.",
    "Mark the country as asked before calling askServer, not when the answer arrives.",
  ],
  checks: { "price-shown": "The price of the chosen country is shown", "late-answers": "A late answer never changes the wrong price", "asked-once": "Each country is asked only once" },
  skillChecks: { "web.server-latest.apply": ["price-shown", "late-answers", "asked-once"] },
  model: {
    load(w, prices) { Object.assign(w, { prices, known: [], sent: [], waiting: [] }); },
    on({ target }, w) {
      if (target === "arrives" || target === "overtakes") {
        const at = target === "overtakes" ? w.waiting.length - 1 : 0;
        if (w.waiting[at]) w.known = [...w.known, w.waiting[at]];
        w.waiting = w.waiting.filter((_, i) => i !== at);
        if (!w.sent.length) return;
      }
      const name = w["country.value"];
      if (name && !w.sent.includes(name)) { asked(w); w.sent = [...w.sent, name]; w.waiting = [...w.waiting, name]; }
      w.status = !name ? "Choose a country." : w.known.includes(name) ? `${name}: €${w.prices[name]}` : "Checking…";
    },
  },
  scenarios(r) {
    const choose = (name) => pick("country", name);
    const newest = click("overtakes");
    const see = ["status", "asked"];
    const others = Object.fromEntries(COUNTRIES.map((name, i) => [name, 5 + i * 10 + r.int(0, 9)]));
    const first = r.int(0, 2);
    const [a, b, c] = [0, 1, 2].map((i) => COUNTRIES[(first + i) % 3]);
    return [
      { check: "price-shown", label: "One country", given: PRICES, actions: [choose("Norway"), answer] },
      { check: "price-shown", label: "Two countries, then none", given: PRICES, actions: [choose("France"), answer, choose("Portugal"), answer, choose("")] },
      { check: "late-answers", label: "The first answer arrives last", given: PRICES, actions: [choose("Norway"), choose("France"), newest, answer] },
      { check: "late-answers", label: "No country when the answer arrives", given: PRICES, actions: [choose("Portugal"), choose(""), answer] },
      { check: "late-answers", label: "Three countries, other prices", generated: true, given: others, actions: [choose(a), choose(b), choose(c), newest, answer, answer] },
      { check: "asked-once", label: "Back to a known country", given: PRICES, actions: [choose("Norway"), answer, choose("France"), answer, choose("Norway"), choose("France")] },
      { check: "asked-once", label: "Back before the answer", given: PRICES, actions: [choose("Norway"), choose("France"), choose("Norway"), answer, answer, choose("France")] },
      { check: "asked-once", label: "Back and forth, other prices", generated: true, given: others, actions: [choose(a), choose(b), newest, choose(a), answer, choose(b), choose(c), answer, choose(a)] },
    ].map((s) => ({ see, ...s }));
  },
};

// ---- Project ------------------------------------------------------------

const goodQuantity = (text) => /^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= 20;
const orderModel = {
  refresh(w) {
    const n = w["quantity.value"];
    const good = Boolean(w.sold) && goodQuantity(n);
    if (w.sold) w.total = good ? `Total: €${w.sold.price * Number(n)}` : "Total: –";
    w["send.disabled"] = !good || w.done || w.waiting === "order";
  },
  ask(w) { loadModel.ask(w); w.waiting = "product"; w.asks = (w.asks ?? 0) + 1; },
};
const project = {
  id: "atlas.forms-server-order",
  kind: "project",
  title: "Harbor & Pine product page",
  summary: "Load a product, survive failures, and take one safe order.",
  skills: ["web.server-states.apply", "web.server-retry.apply", "web.server-once.apply"],
  document: page(
    "Order online",
    line("product", "…"), plain("retry", "Try again", { disabled: "" }),
    field("Quantity", "quantity", { type: "number", value: "1" }), line("total", "…"), plain("send", "Send my order", { disabled: "" }),
    status("status"), el("h2", {}, "What the shop received"), list("received", "Orders received"), server(arrives),
  ),
  given: { replies: [no(503), ok(LAMP)], outcomes: ["lost", "ok"] },
  harness: ({ replies, outcomes }) => `${QUEUE}\n${ASK(replies)}\n${SEND(outcomes)}`,
  concept: [
    "This project joins the module: waiting, failing, trying again, and sending once. Before you write, list the states of the page: loading, load failed, ready, sending, not confirmed, confirmed.",
    "The shop is fictional and its server is simulated: no order leaves this page.",
  ],
  example: "// For each state, decide three things:\n// 1. what #status says\n// 2. which buttons are enabled\n// 3. whether the quantity can change",
  brief: "Build the page that sells one product. The server can fail while loading and while ordering, and the customer must always know what to do.",
  tasks: [
    'Ask askServer("/product", …) when the page opens. #status says “Loading…” A status of 200 gives a product like { name: "Oak lamp", price: 24 }.',
    "When it arrives: #product says “Oak lamp: €24” and #status says “Ready to order.”",
    "For another status, #status says “The shop did not answer.” and #retry is enabled. A click on #retry asks again; #retry is disabled while waiting and once the product is there. Here, the number of attempts has no limit.",
    "Once the product is there, #total follows the quantity: “Total: €48”. The quantity must be a whole number from 1 to 20; otherwise #total says “Total: –”",
    "#send is enabled only when the product is there and the quantity is right.",
    "A click on #send calls sendOrder({ key: …, quantity: … }, …). While waiting, #status says “Sending…” and #send and #quantity are disabled.",
    "If the status is not 200: “No confirmation. Send it again: it will count once.” Enable #send, keep #quantity disabled, and use the same key next time. If it is 200: “Order confirmed. Thank you!” and both stay disabled.",
  ],
  starter: 'const product = document.querySelector("#product");\nconst retry = document.querySelector("#retry");\nconst quantity = document.querySelector("#quantity");\nconst total = document.querySelector("#total");\nconst send = document.querySelector("#send");\nconst message = document.querySelector("#status");\n\n// askServer(path, answer), sendOrder(order, answer) and newKey() are ready to use.\n',
  solution: 'const product = document.querySelector("#product");\nconst retry = document.querySelector("#retry");\nconst quantity = document.querySelector("#quantity");\nconst total = document.querySelector("#total");\nconst send = document.querySelector("#send");\nconst message = document.querySelector("#status");\nconst key = newKey();\nlet price = null;\n\nfunction load() {\n  message.textContent = "Loading…";\n  retry.disabled = true;\n  askServer("/product", function (status, data) {\n    if (status !== 200) {\n      message.textContent = "The shop did not answer.";\n      retry.disabled = false;\n      return;\n    }\n    price = data.price;\n    product.textContent = data.name + ": €" + data.price;\n    message.textContent = "Ready to order.";\n    update();\n  });\n}\n\nfunction update() {\n  if (price === null) {\n    return;\n  }\n  const count = Number(quantity.value);\n  const good = count >= 1 && count <= 20 && count % 1 === 0;\n  total.textContent = good ? "Total: €" + price * count : "Total: –";\n  send.disabled = !good;\n}\n\nfunction order() {\n  message.textContent = "Sending…";\n  send.disabled = true;\n  quantity.disabled = true;\n  sendOrder({ key: key, quantity: Number(quantity.value) }, function (status) {\n    if (status === 200) {\n      message.textContent = "Order confirmed. Thank you!";\n      return;\n    }\n    message.textContent = "No confirmation. Send it again: it will count once.";\n    send.disabled = false;\n  });\n}\n\nretry.addEventListener("click", load);\nquantity.addEventListener("input", update);\nsend.addEventListener("click", order);\nload();\n',
  solutionNote: "Three functions, one per moment: load, update, order. The page takes one order, so a single key is enough. update refuses to work before the price is known, so typing early cannot open the button.",
  hints: [
    "Write load first, with its failure and #retry. Press “An answer arrives” in your page to see each state.",
    "Keep the price in a variable that starts at null. update can then see that the product is not there yet.",
    "After a failed order, enable #send only. Nothing else should move until the order is confirmed.",
  ],
  checks: { loading: "Loading and arrival are clear", "load-again": "A failed load can be repaired", "quantity-rule": "The total and the button follow the quantity", ordering: "The customer always knows where the order is", "one-parcel": "Sending again never makes two orders" },
  skillChecks: { "web.server-states.apply": ["loading", "quantity-rule", "ordering"], "web.server-retry.apply": ["load-again"], "web.server-once.apply": ["ordering", "one-parcel"] },
  model: {
    load(w, { replies, outcomes }) { Object.assign(w, { replies, outcomes, sends: 0, known: false }); orderModel.ask(w); },
    on({ type: kind, target }, w) {
      if (kind === "edit") return orderModel.refresh(w);
      if (target === "retry") return orderModel.ask(w);
      if (target === "send") {
        asked(w);
        w.sends += 1; w.waiting = "order"; w.status = "Sending…"; w["quantity.disabled"] = true;
        return orderModel.refresh(w);
      }
      const waiting = w.waiting;
      w.waiting = null;
      if (waiting === "product") {
        const reply = w.replies[Math.min(w.asks, w.replies.length) - 1];
        if (reply.status !== 200) { w.status = "The shop did not answer."; w["retry.disabled"] = false; return; }
        w.sold = reply.data;
        w.product = `${reply.data.name}: €${reply.data.price}`;
        w.status = "Ready to order.";
        orderModel.refresh(w);
      } else if (waiting === "order") {
        const outcome = w.outcomes[Math.min(w.sends, w.outcomes.length) - 1];
        if (outcome !== "refused" && !w.known) { w["received.items"] = `x${Number(w["quantity.value"])}`; w.known = true; }
        w.done = outcome === "ok";
        w.status = w.done ? "Order confirmed. Thank you!" : "No confirmation. Send it again: it will count once.";
        orderModel.refresh(w);
      }
    },
  },
  scenarios(r) {
    const again = click("retry"), send = click("send");
    const write = (n) => type("quantity", String(n));
    const [one] = some(r, 1);
    const n = r.int(2, 20);
    const good = { replies: [ok(LAMP)], outcomes: ["ok"] };
    const page1 = ["status", "product", "retry.disabled", "send.disabled", "asked"];
    const page2 = ["total", "send.disabled"];
    const page3 = ["status", "received.items", "quantity.disabled", "send.disabled", "asked"];
    return [
      { check: "loading", label: "The product arrives", see: page1, given: good, actions: [answer] },
      { check: "loading", label: "Another product", generated: true, see: [...page1, "total"], given: { ...good, replies: [ok(one)] }, actions: [answer] },
      { check: "load-again", label: "Four failures, then the product", see: page1, given: { ...good, replies: [no(), no(503), no(404), no(), ok(LAMP)] }, actions: [answer, again, again, answer, again, answer, again, answer, again, answer] },
      { check: "quantity-rule", label: "Limits of the quantity", see: page2, given: good, actions: [answer, write(20), write(21), write(2), write(0), write(1.5), write(3), write("")] },
      { check: "quantity-rule", label: "Typed before the product arrives", generated: true, see: page2, given: { ...good, replies: [ok(one)] }, actions: [write(n), answer, write(n - 1)] },
      { check: "ordering", label: "A simple order", see: page3, given: good, actions: [answer, write(2), send, send, answer, send] },
      { check: "ordering", label: "Refused, then accepted", see: page3, given: { ...good, outcomes: ["refused", "ok"] }, actions: [answer, send, answer, send, answer] },
      { check: "one-parcel", label: "Two answers are lost", see: page3, given: { ...good, outcomes: ["lost", "lost", "ok"] }, actions: [answer, write(4), send, answer, send, answer, send, answer] },
      { check: "one-parcel", label: "A bad day", generated: true, see: [...page3, "total"], given: { replies: [no(), ok(one)], outcomes: [r.pick(["lost", "refused"]), "lost", "ok"] }, actions: [answer, again, answer, write(n), send, answer, send, answer, send, answer] },
    ];
  },
};
export const SERVER_ITEMS = Object.freeze([states, retry, once, latest, remember, project].map((item, index) => Object.freeze({ ...item, version: 1, number: index + 1, module: 7 })));
