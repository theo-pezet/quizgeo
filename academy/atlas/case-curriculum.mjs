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

export const CASE_ITEMS = Object.freeze([tool].map((item, index) => Object.freeze({ ...item, version: 1, number: index + 1, module: 9 })));
