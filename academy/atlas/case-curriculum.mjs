// ATLAS Module 9 — Case: the delivery question (atlas-case-curriculum@1).
//
// Step 3 of the delivery case: the page receives what the Python project writes
// in outputs/limits.json, and lets the shop's owner test a supposition. Same
// engine, page contract, storage and freezing rules as Modules 7 and 8.
import { DELIVERY_ROWS, DELIVERY_TODAY } from "../python/content/harbor-delivery.mjs";
import { FORMS_LIST_CONTRACT } from "./forms-protocol.mjs";
import { el, field, line, type } from "./forms-page.mjs";

export const CASE_POLICY = "atlas-case-durable@1";
export const CASE_SKILLS = Object.freeze({
  "web.decision-tool.apply": "Turn figures into a page that helps someone decide",
});

const js = (value) => JSON.stringify(value);
const REAL = { today: DELIVERY_TODAY, limits: DELIVERY_ROWS };
const estimate = (row, leave) => row.result - (row.new_result * leave) / 100;

const tool = {
  id: "atlas.forms-case-delivery",
  kind: "project",
  title: "The delivery calculator",
  summary: "The owner enters a supposition, the page compares every limit and says which one is best.",
  skills: ["web.decision-tool.apply"],
  document: { contract: FORMS_LIST_CONTRACT, nodes: [el("main", {},
    el("h1", {}, "From which amount should delivery be free?"),
    field("Customers who leave if they must pay (%)", "leave", { type: "number", value: "0", min: "0", max: "100" }),
    el("ul", { id: "limits", "aria-label": "Result of each limit" }),
    line("advice", "…", { role: "status" }))] },
  given: REAL,
  harness: (file) => `function readLimits() {\n  return ${js(file)};\n}`,
  concept: [
    "In this case, Python has calculated the 120 orders of Harbor & Pine for several limits. A table of results does not answer the owner's question, because nobody knows how many customers will leave. So give the owner a page where this number can change.",
    "A useful tool shows three things: the supposition you can change, the result of each choice, and what to do. The advice compares with today: “€201 more than today” helps more than “€1135”.",
    "Calculate with the exact amounts and round only the text you show. If you round first, two choices can look equal when they are not.",
    "“Keep today's limit” must be a possible answer. A tool that always recommends a change is not a tool, it is an advertisement.",
  ],
  example: "// A plan that works:\n// 1. estimate(row, leave): one number\n// 2. show(): read the field, refuse a wrong value, draw the lines\n// 3. in the same loop, remember the best row\n// 4. compare the best row with today's row, then write the advice\n// 5. run show() when the page opens and each time the field changes",
  brief: "The owner of Harbor & Pine does not read tables of figures. Build the page that answers: which limit should I choose, if some customers leave?",
  tasks: [
    "readLimits() gives the content of the Python file: { today: 50, limits: [{ limit: 130, result: 1134.84, new_orders: 41, new_result: 255.38, … }] }. today is the limit used now.",
    "For each row, the estimated result is: result − new_result × leave ÷ 100, where leave is the number typed in #leave.",
    "Write one line per row in #limits, in the order received: “Free from €130: €1135”. Round to whole euros, only in the text.",
    "In #advice, name the limit with the highest estimate and its gain compared with today's limit: “Choose €130: €201 more than today.” Calculate the gain before you round it.",
    "If today's limit has the highest estimate: “Keep today's limit: €50.”",
    "Update the lines and the advice each time the field changes. If it is empty, below 0 or above 100, write “Enter a percentage from 0 to 100.” in #advice and leave the lines as they are.",
  ],
  starter: 'const leaveField = document.querySelector("#leave");\nconst list = document.querySelector("#limits");\nconst advice = document.querySelector("#advice");\nconst data = readLimits();\n\n// Your calculator starts here.\n',
  solution: 'const leaveField = document.querySelector("#leave");\nconst list = document.querySelector("#limits");\nconst advice = document.querySelector("#advice");\nconst data = readLimits();\n\nfunction estimate(row, leave) {\n  return row.result - (row.new_result * leave) / 100;\n}\n\nfunction show() {\n  const text = leaveField.value;\n  const leave = Number(text);\n  if (text === "" || leave < 0 || leave > 100) {\n    advice.textContent = "Enter a percentage from 0 to 100.";\n    return;\n  }\n  const today = data.limits.find(function (row) {\n    return row.limit === data.today;\n  });\n  let best = today;\n  list.textContent = "";\n  for (const row of data.limits) {\n    const item = document.createElement("li");\n    item.textContent = "Free from €" + row.limit + ": €" + estimate(row, leave).toFixed(0);\n    list.append(item);\n    if (estimate(row, leave) > estimate(best, leave)) {\n      best = row;\n    }\n  }\n  if (best === today) {\n    advice.textContent = "Keep today\'s limit: €" + today.limit + ".";\n    return;\n  }\n  const gain = estimate(best, leave) - estimate(today, leave);\n  advice.textContent = "Choose €" + best.limit + ": €" + gain.toFixed(0) + " more than today.";\n}\n\nleaveField.addEventListener("input", show);\nshow();\n',
  solutionNote: "best starts with today's row, not with the first one: a new limit must beat today's rule to replace it. estimate() is written once and used for the lines, the comparison and the gain, so they can never disagree.",
  hints: [
    "Write estimate(row, leave) first. Check it with console.log: for the limit of €130 and 40%, you should find about 1032.69.",
    "To find the best row, keep it in a variable while you draw the lines. Start with today's row, and replace it only when the estimate is higher.",
    'Number("") is 0, so an empty field looks correct. Test the text of the field before you use the number, and leave the function before you empty the list.',
  ],
  checks: { "lines-right": "One line per limit, with the right estimate", "best-limit": "The best limit and its gain are right", "keep-today": "Today's limit is kept when nothing beats it", "live-field": "The page follows the field", "wrong-value": "A wrong percentage is explained and changes no line" },
  skillChecks: { "web.decision-tool.apply": ["lines-right", "best-limit", "keep-today", "live-field", "wrong-value"] },
  model: {
    load(w, file) { w.file = file; this.show(w); },
    show(w) {
      const { file } = w, text = w["leave.value"], leave = Number(text);
      if (text === "" || leave < 0 || leave > 100) { w.advice = "Enter a percentage from 0 to 100."; return; }
      w["limits.items"] = file.limits.map((row) => `Free from €${row.limit}: €${estimate(row, leave).toFixed(0)}`).join(" | ");
      const today = estimate(file.limits.find((row) => row.limit === file.today), leave);
      const best = file.limits.reduce((a, b) => (estimate(b, leave) > estimate(a, leave) ? b : a));
      const gain = estimate(best, leave) - today;
      w.advice = gain > 0 ? `Choose €${best.limit}: €${gain.toFixed(0)} more than today.` : `Keep today's limit: €${file.today}.`;
    },
    on(_, w) { this.show(w); },
  },
  scenarios(r) {
    const see = ["limits.items", "advice"];
    const leave = (n) => type("leave", String(n));
    // Exact halves would make the rounded text depend on how the sum is written,
    // and close estimates on the last decimal: such draws are replaced.
    const clear = (file, share) => {
      const all = file.limits.map((row) => estimate(row, share)), today = all[file.limits.findIndex((row) => row.limit === file.today)];
      const sorted = [...all].sort((a, b) => b - a);
      return sorted[0] - sorted[1] > 1 && [...all, sorted[0] - today].every((x) => Math.abs(Math.abs(x % 1) - 0.5) > 0.02);
    };
    const shop = (shares, wanted) => {
      for (let tries = 0; tries < 400; tries += 1) {
        const from = r.int(3, 8) * 10, base = r.int(40000, 90000) / 100;
        const rows = [{ limit: from, paying: r.int(20, 40), losing: r.int(0, 9), result: base, new_orders: 0, new_result: 0 }];
        for (let k = 1; k <= r.int(2, 3); k += 1) {
          const orders = rows[k - 1].new_orders + r.int(5, 15);
          rows.push({ limit: from + k * r.int(2, 4) * 10 + k, paying: rows[0].paying + orders, losing: rows[0].losing, result: Math.round((base + orders * 4.9) * 100) / 100, new_orders: orders, new_result: Math.round(orders * r.int(700, 1500)) / 100 });
        }
        const file = { today: from, limits: r.pick([rows, [...rows].reverse()]) };
        if (new Set(rows.map((row) => row.limit)).size === rows.length && shares.every((s) => clear(file, s)) && wanted(file)) return file;
      }
      return REAL;
    };
    const wins = (file, share) => file.limits.reduce((a, b) => (estimate(b, share) > estimate(a, share) ? b : a)).limit !== file.today;
    const some = r.int(1, 3) * 5, many = r.int(8, 10) * 10;
    return [
      { check: "lines-right", label: "The file of the Python project", see, given: REAL, actions: [] },
      { check: "lines-right", label: "The figures of another shop", generated: true, see: ["limits.items"], given: shop([0, some], () => true), actions: [leave(some)] },
      { check: "best-limit", label: "10%, then 40% of departures", see, given: REAL, actions: [leave(10), leave(40)] },
      { check: "best-limit", label: "Another shop, everybody stays", generated: true, see, given: shop([0], (file) => wins(file, 0)), actions: [] },
      { check: "keep-today", label: "90% of departures", see: ["advice"], given: REAL, actions: [leave(90)] },
      { check: "keep-today", label: "Another shop loses its customers", generated: true, see: ["advice"], given: shop([0, many], (file) => !wins(file, many)), actions: [leave(many)] },
      { check: "live-field", label: "The owner changes their mind", see, given: REAL, actions: [leave(90), leave(20), leave(0), leave(100)] },
      { check: "wrong-value", label: "Empty, too high, below zero, then right", see, given: REAL, actions: [leave(40), leave(""), leave(101), leave(-5), leave(100)] },
    ];
  },
};

const CARRIERS = { today: "Blue Van", carriers: [{ name: "Blue Van", month: 0, parcel: 7 }, { name: "North Post", month: 90, parcel: 5 }, { name: "City Bikes", month: 240, parcel: 4 }] };
const costOf = (carrier, parcels) => carrier.month + carrier.parcel * parcels;
function cheapest({ today, carriers }, parcels) {
  const now = carriers.find((one) => one.name === today);
  return carriers.reduce((best, one) => (costOf(one, parcels) < costOf(best, parcels) ? one : best), now);
}
const carrier = {
  id: "atlas.forms-case-carrier",
  kind: "activity",
  title: "Which carrier should we choose?",
  summary: "The page compares three carriers, then says if the choice survives a wrong guess.",
  skills: ["web.decision-tool.apply"],
  document: { contract: FORMS_LIST_CONTRACT, nodes: [el("main", {},
    el("h1", {}, "Which carrier should we choose?"),
    field("Parcels each month (your guess)", "parcels", { type: "number", value: "60", min: "0" }),
    el("ul", { id: "costs", "aria-label": "Cost of each carrier" }),
    line("advice", "…", { role: "status" }), line("doubt", "…"))] },
  given: CARRIERS,
  harness: (file) => `function readCarriers() {\n  return ${js(file)};\n}`,
  concept: [
    "Many prices have two parts: an amount each month, and an amount for each use. Carriers, telephones and software are sold like this. The one that costs nothing per month is the cheapest for a small shop, and often the dearest for a big one. So “which is the cheapest?” has no answer without a number of uses.",
    "That number is a guess. A good tool does not hide it: it also answers “what if my guess is wrong?”. A simple way is to calculate again with half of the number, then with twice the number.",
    "If the choice stays the same, stop discussing the guess: it does not matter here. If the choice changes, this number deserves an hour of work before you sign: count the parcels of the last months, or ask for a contract that you can leave.",
  ],
  example: "// Two phone contracts. A: €10 a month and €2 per hour. B: €30 a month, all included.\nfunction costA(hours) {\n  return 10 + 2 * hours;\n}\nconsole.log(costA(8), \"or\", 30);  // 26 or 30: A\nconsole.log(costA(4), \"or\", 30);  // 18 or 30: still A\nconsole.log(costA(16), \"or\", 30); // 42 or 30: now B, so the number of hours matters",
  brief: "Three carriers have sent their prices to Harbor & Pine. The owner thinks that there will be 60 parcels each month, but is not sure. Build the page that compares the carriers, and that says if a wrong guess would change the choice.",
  tasks: [
    "readCarriers() gives { today: \"Blue Van\", carriers: [{ name: \"North Post\", month: 90, parcel: 5 }, … ] }. today is the carrier used now, month is the price of each month, parcel is the price of one parcel.",
    "Cost of a carrier: month + parcel × the number typed in #parcels. Write one line per carrier in #costs, in the order received: “North Post: €390 a month”",
    "In #advice, name the cheapest carrier and what the shop saves: “Choose North Post: €30 less than today each month.” If no carrier is cheaper than today's, even if one costs the same: “Keep Blue Van.”",
    "In #doubt, name the choice for half of the number, then for twice the number, with the same rule: “Half as many parcels: Blue Van. Twice as many: North Post.”",
    "Update the page when it opens and each time the field changes. If the field is empty, below 0 or not a whole number, write “Enter a whole number of parcels.” in #advice, empty #doubt, and leave the lines as they are.",
  ],
  starter: 'const parcelsField = document.querySelector("#parcels");\nconst list = document.querySelector("#costs");\nconst advice = document.querySelector("#advice");\nconst doubt = document.querySelector("#doubt");\nconst data = readCarriers();\n\n// Write two small functions first: cost(carrier, parcels) and best(parcels).\n',
  solution: 'const parcelsField = document.querySelector("#parcels");\nconst list = document.querySelector("#costs");\nconst advice = document.querySelector("#advice");\nconst doubt = document.querySelector("#doubt");\nconst data = readCarriers();\nconst today = data.carriers.find(function (carrier) {\n  return carrier.name === data.today;\n});\n\nfunction cost(carrier, parcels) {\n  return carrier.month + carrier.parcel * parcels;\n}\n\nfunction best(parcels) {\n  let choice = today;\n  for (const carrier of data.carriers) {\n    if (cost(carrier, parcels) < cost(choice, parcels)) {\n      choice = carrier;\n    }\n  }\n  return choice;\n}\n\nfunction show() {\n  const text = parcelsField.value;\n  const parcels = Number(text);\n  if (text === "" || parcels < 0 || parcels % 1 !== 0) {\n    advice.textContent = "Enter a whole number of parcels.";\n    doubt.textContent = "";\n    return;\n  }\n  list.textContent = "";\n  for (const carrier of data.carriers) {\n    const item = document.createElement("li");\n    item.textContent = carrier.name + ": €" + cost(carrier, parcels) + " a month";\n    list.append(item);\n  }\n  const choice = best(parcels);\n  if (choice === today) {\n    advice.textContent = "Keep " + today.name + ".";\n  } else {\n    const saved = cost(today, parcels) - cost(choice, parcels);\n    advice.textContent = "Choose " + choice.name + ": €" + saved + " less than today each month.";\n  }\n  doubt.textContent = "Half as many parcels: " + best(parcels / 2).name + ". Twice as many: " + best(parcels * 2).name + ".";\n}\n\nparcelsField.addEventListener("input", show);\nshow();\n',
  solutionNote: "best(parcels) receives the number instead of reading the field. So the same function answers three questions: the guess, half of it and twice it. With 60 parcels, North Post saves €30 a month, but Blue Van wins with 30: the owner should count the parcels of the last months before signing. With 120 the choice is still North Post.",
  hints: [
    "Test cost first with console.log: for North Post and 60 parcels, you should find 390. For Blue Van, 420.",
    "best(parcels) starts with today's carrier and changes only for a lower cost. Then two carriers with the same cost change nothing.",
    "For #doubt, call best(parcels / 2) and best(parcels * 2). If your function reads the field itself, give it a parameter instead.",
  ],
  checks: { "costs-right": "One line per carrier, with the right cost", "best-carrier": "The cheapest carrier and what it saves", "keep-carrier": "Today's carrier stays when nothing is cheaper", "wrong-guess": "The choice for half and twice as many parcels", "field-followed": "The page follows the field, and explains a wrong number" },
  skillChecks: { "web.decision-tool.apply": ["costs-right", "best-carrier", "keep-carrier", "wrong-guess", "field-followed"] },
  model: {
    load(w, file) { w.file = file; this.show(w); },
    show(w) {
      const { file } = w, text = w["parcels.value"], n = Number(text);
      if (text === "" || n < 0 || !Number.isInteger(n)) { w.advice = "Enter a whole number of parcels."; w.doubt = ""; return; }
      w["costs.items"] = file.carriers.map((one) => `${one.name}: €${costOf(one, n)} a month`).join(" | ");
      const now = file.carriers.find((one) => one.name === file.today), choice = cheapest(file, n);
      w.advice = choice === now ? `Keep ${now.name}.` : `Choose ${choice.name}: €${costOf(now, n) - costOf(choice, n)} less than today each month.`;
      w.doubt = `Half as many parcels: ${cheapest(file, n / 2).name}. Twice as many: ${cheapest(file, n * 2).name}.`;
    },
    on(_, w) { this.show(w); },
  },
  scenarios(r) {
    const see = ["costs.items", "advice", "doubt"];
    const guess = (n) => type("parcels", String(n));
    // Two carriers other than today's never share the lowest cost: the brief does not say which one to name.
    const clear = (file, n) => {
      const best = Math.min(...file.carriers.map((one) => costOf(one, n)));
      const equal = file.carriers.filter((one) => costOf(one, n) === best);
      return equal.length === 1 || equal.some((one) => one.name === file.today);
    };
    const offers = (numbers, wanted, otherwise) => {
      for (let tries = 0; tries < 400; tries += 1) {
        const parcel = r.int(7, 9), month = r.int(4, 10) * 10;
        const carriers = [{ name: "Red Bike", month: 0, parcel }, { name: "Coast Post", month, parcel: parcel - 2 }, { name: "Hill Van", month: month + r.int(8, 15) * 10, parcel: parcel - r.int(3, 4) }];
        const file = { today: r.pick(carriers).name, carriers: r.pick([carriers, [...carriers].reverse()]) };
        if (numbers.every((n) => [n / 2, n, n * 2].every((x) => clear(file, x))) && wanted(file)) return file;
      }
      return otherwise;
    };
    const name = (file, n) => cheapest(file, n).name;
    const some = r.int(20, 50) * 2, low = r.int(4, 9) * 2;
    const other = { today: "Red Bike", carriers: [{ name: "Red Bike", month: 0, parcel: 9 }, { name: "Coast Post", month: 40, parcel: 7 }, { name: "Hill Van", month: 190, parcel: 5 }] };
    return [
      { check: "costs-right", label: "The three offers", see: ["costs.items"], given: CARRIERS, actions: [] },
      { check: "costs-right", label: "Other offers", generated: true, see: ["costs.items"], given: offers([some], () => true, other), actions: [guess(some)] },
      { check: "best-carrier", label: "60, then 200 parcels", see: ["advice"], given: CARRIERS, actions: [guess(200)] },
      { check: "best-carrier", label: "Another shop", generated: true, see: ["advice"], given: offers([some], (file) => name(file, some) !== file.today, other), actions: [guess(some)] },
      { check: "keep-carrier", label: "Few parcels, then the same cost", see: ["advice"], given: CARRIERS, actions: [guess(20), guess(45)] },
      { check: "keep-carrier", label: "Another shop has the right carrier", generated: true, see: ["advice"], given: offers([low], (file) => name(file, low) === file.today, other), actions: [guess(low)] },
      { check: "wrong-guess", label: "60, 100, then 10 parcels", see: ["doubt"], given: CARRIERS, actions: [guess(100), guess(10)] },
      { check: "wrong-guess", label: "Another shop, another guess", generated: true, see: ["doubt"], given: offers([some], (file) => name(file, some / 2) !== name(file, some * 2), other), actions: [guess(some)] },
      { check: "field-followed", label: "Empty, below 0, a half parcel, then 80", see, given: CARRIERS, actions: [guess(20), guess(""), guess(-4), guess(2.5), guess(80), guess(0)] },
    ];
  },
};

export const CASE_ITEMS = Object.freeze([tool, carrier].map((item, index) => Object.freeze({ ...item, version: 1, number: index + 1, module: 9 })));
