// ATLAS Module 8 — Measure and improve (atlas-measure-curriculum@1).
//
// Same engine, page contract, storage and freezing rules as Module 7. Nothing is
// measured for real: record() writes in a list of the page, and the visitors are
// made up by shop code added after the learner's code. That code holds raw
// facts, never the figures or the decision the page should show.
import { FORMS_LIST_CONTRACT } from "./forms-protocol.mjs";
import { button, checkbox, click, el, field, line, pick, type } from "./forms-page.mjs";

export const MEASURE_POLICY = "atlas-measure-durable@1";
export const MEASURE_SKILLS = Object.freeze({
  "web.measure-events.apply": "Record what really happened, once",
  "web.measure-consent.apply": "Measure only with the visitor's agreement",
  "web.measure-funnel.apply": "Count people and find where they leave",
  "web.measure-split.apply": "Compare two versions fairly",
  "web.measure-links.apply": "Name the links of a campaign so that its visits are counted together",
});

const page = (title, ...content) => ({ contract: FORMS_LIST_CONTRACT, nodes: [el("main", {}, el("h1", {}, title), ...content)] });
const list = (id, label) => el("ul", { id, "aria-label": label });
const plain = (id, text, attrs = {}) => button(id, text, { type: "button", ...attrs });
const status = (id) => line(id, "…", { role: "status" });
const measured = el("section", {}, el("h2", {}, "What was measured"), list("recorded", "Measured events"));
const js = (value) => JSON.stringify(value);

// ---- The shop's code ----------------------------------------------------

const RECORD = `function record(name, details) {
  const shopLine = document.createElement("li");
  shopLine.textContent = name + " " + JSON.stringify(details || {});
  document.querySelector("#recorded").append(shopLine);
}`;
const event = (name, details = {}) => `${name} ${js(details)}`;
const note = (w, name, details) => { w.events = [...(w.events ?? []), event(name, details)]; w["recorded.items"] = w.events.join(" | "); };

// ---- 1. Events ----------------------------------------------------------

const BASKET = 'const quantity = document.querySelector("#quantity");\nconst add = document.querySelector("#add");\nconst order = document.querySelector("#order");\nconst message = document.querySelector("#status");\nlet basket = 0;\n';
const events = {
  id: "atlas.forms-measure-events",
  kind: "activity",
  title: "Record what really happened",
  summary: "Add measurement to a page that works, at the right places.",
  skills: ["web.measure-events.apply"],
  document: page("Oak lamp, €24", field("Quantity", "quantity", { type: "number", value: "1" }), plain("add", "Add to basket"), plain("order", "Order"), status("status"), measured),
  harness: () => RECORD,
  concept: [
    "A shop wants to know how many people open the page, fill a basket and order. The page can tell it: at each of these moments, it records an event. An event has a name and a few details.",
    "Measure what happened, not what was clicked. A click on “Order” with an empty basket is not an order. If you record it, the shop believes it sells more than it does.",
    "Choose names that say a finished fact: page_opened, added, ordered. Keep them for ever: when a name changes, the figures before and after can no longer be compared.",
    "Real shops send these events to a measuring tool. Here, record() only writes them in the page, so that you can see them.",
  ],
  example: 'button.addEventListener("click", function () {\n  if (email.value === "") {\n    message.textContent = "Enter your email.";\n    return;\n  }\n  message.textContent = "Welcome!";\n  record("subscribed", { place: "footer" });\n});',
  brief: "This lamp page works, but the shop knows nothing about its visitors. Add the three measurements. Do not change what the page does.",
  tasks: [
    'When the page opens, call record("page_opened", {}) once.',
    'When lamps are really added, call record("added", { quantity: … }) with the number of lamps just added, as a number.',
    'When an order is really placed, call record("ordered", { quantity: … }) with the number of lamps in the order.',
    "A refused click (wrong quantity, empty basket) records nothing.",
  ],
  starter: `${BASKET}\nadd.addEventListener("click", function () {\n  const count = Number(quantity.value);\n  if (count < 1 || count % 1 !== 0) {\n    message.textContent = "Choose 1 lamp or more.";\n    return;\n  }\n  basket = basket + count;\n  message.textContent = "Basket: " + basket;\n});\n\norder.addEventListener("click", function () {\n  if (basket === 0) {\n    message.textContent = "Your basket is empty.";\n    return;\n  }\n  message.textContent = "Thank you! Lamps ordered: " + basket;\n  basket = 0;\n});\n`,
  solution: `${BASKET}\nrecord("page_opened", {});\n\nadd.addEventListener("click", function () {\n  const count = Number(quantity.value);\n  if (count < 1 || count % 1 !== 0) {\n    message.textContent = "Choose 1 lamp or more.";\n    return;\n  }\n  basket = basket + count;\n  message.textContent = "Basket: " + basket;\n  record("added", { quantity: count });\n});\n\norder.addEventListener("click", function () {\n  if (basket === 0) {\n    message.textContent = "Your basket is empty.";\n    return;\n  }\n  message.textContent = "Thank you! Lamps ordered: " + basket;\n  record("ordered", { quantity: basket });\n  basket = 0;\n});\n`,
  solutionNote: "Each record comes after the refusals, so it only runs when the action succeeded. The order is recorded before the basket goes back to 0: one line later, every order would have a quantity of 0.",
  hints: [
    "page_opened does not wait for a click: write it outside the two functions.",
    "In each function, find the line where the action has really succeeded. record goes after the return of the refusal.",
    "The quantity of the order is in basket. Look at the last line of that function: what is basket worth after it?",
  ],
  checks: { "opened-once": "The opening is recorded once", "adds-recorded": "Each addition is recorded with its quantity", "refusals-ignored": "Refused clicks are not recorded", "order-size": "An order is recorded with its size" },
  skillChecks: { "web.measure-events.apply": ["opened-once", "adds-recorded", "refusals-ignored", "order-size"] },
  model: {
    load(w) { w.basket = 0; note(w, "page_opened"); },
    on({ type: kind, target }, w) {
      if (kind !== "click") return;
      const count = Number(w["quantity.value"]);
      if (target === "add") {
        if (count < 1 || count % 1 !== 0) { w.status = "Choose 1 lamp or more."; return; }
        w.basket += count;
        w.status = `Basket: ${w.basket}`;
        note(w, "added", { quantity: count });
      } else if (target === "order") {
        if (!w.basket) { w.status = "Your basket is empty."; return; }
        w.status = `Thank you! Lamps ordered: ${w.basket}`;
        note(w, "ordered", { quantity: w.basket });
        w.basket = 0;
      }
    },
  },
  scenarios(r) {
    const add = click("add"), order = click("order"), write = (n) => type("quantity", String(n));
    const a = r.int(2, 9), b = r.int(2, 9);
    const see = ["recorded.items", "status"];
    return [
      { check: "opened-once", label: "Someone looks and leaves", see: ["recorded.items"], actions: [] },
      { check: "adds-recorded", label: "One lamp, then three", see, actions: [add, write(3), add] },
      { check: "adds-recorded", label: "Other quantities", generated: true, see, actions: [write(a), add, write(b), add] },
      { check: "refusals-ignored", label: "An order without a basket", see, actions: [order, order] },
      { check: "refusals-ignored", label: "Wrong quantities", see, actions: [write(0), add, write(1.5), add, order] },
      { check: "order-size", label: "Two orders", see, actions: [write(2), add, add, order, order, write(1), add, order] },
      { check: "order-size", label: "Another basket", generated: true, see, actions: [write(a), add, write(b), add, order] },
    ].map((s) => ({ given: null, ...s }));
  },
};

// ---- 2. Consent ---------------------------------------------------------

const ASKING = "May we measure your visit?";
const YES = "Thank you. Your visit is measured.";
const NO = "Nothing is measured.";
const consent = {
  id: "atlas.forms-measure-consent",
  kind: "activity",
  title: "Ask before you measure",
  summary: "Record nothing without agreement, and respect a refusal.",
  skills: ["web.measure-consent.apply"],
  document: page("Oak lamp, €24", status("status"), plain("accept", "Accept"), plain("refuse", "Refuse"), plain("look", "See the lamp from above"), plain("order", "Order"), measured),
  harness: () => RECORD,
  concept: [
    "In many countries, and in the whole European Union, a page must ask before it follows its visitors for statistics. Until the person says yes, the answer is no.",
    "Things happen before the choice. Keep them in memory, in the page, without sending them. If the visitor accepts, send them in the same order. If the visitor refuses, forget them.",
    "Refusing must be as easy as accepting, and people may change their mind. A refusal is not a technical problem to get around: it is an answer.",
    "Never put a name or an email in an event. A figure such as “12 orders” does not need them. This lesson is not legal advice.",
  ],
  example: 'let waiting = [];\n\nfunction remember(name) {\n  waiting.push(name);\n}\n\nfunction sendAll() {\n  for (const name of waiting) {\n    record(name, {});\n  }\n  waiting = [];\n}',
  brief: "This page measures everyone, even the people who refuse. Make it respect the choice.",
  tasks: [
    `When the page opens, write in #status: “${ASKING}”`,
    'A click on #look is the event "looked", and a click on #order is the event "ordered". Both have empty details: {}.',
    "Before a choice, record nothing, but remember these events.",
    `#accept: write “${YES}”, record the remembered events in order, then record the next ones immediately.`,
    `#refuse: write “${NO}”, forget the remembered events, and record nothing from now on.`,
    "The visitor can change their mind at any time with the same two buttons. What happened during a refusal is never recorded.",
  ],
  starter: 'const message = document.querySelector("#status");\n\nfunction measure(name) {\n  // Is it allowed?\n  record(name, {});\n}\n\ndocument.querySelector("#look").addEventListener("click", function () {\n  measure("looked");\n});\ndocument.querySelector("#order").addEventListener("click", function () {\n  measure("ordered");\n});\n',
  solution: `const message = document.querySelector("#status");\nlet choice = "none";\nlet waiting = [];\n\nmessage.textContent = "${ASKING}";\n\nfunction measure(name) {\n  if (choice === "yes") {\n    record(name, {});\n  } else if (choice === "none") {\n    waiting.push(name);\n  }\n}\n\ndocument.querySelector("#accept").addEventListener("click", function () {\n  choice = "yes";\n  message.textContent = "${YES}";\n  for (const name of waiting) {\n    record(name, {});\n  }\n  waiting = [];\n});\ndocument.querySelector("#refuse").addEventListener("click", function () {\n  choice = "no";\n  message.textContent = "${NO}";\n  waiting = [];\n});\n\ndocument.querySelector("#look").addEventListener("click", function () {\n  measure("looked");\n});\ndocument.querySelector("#order").addEventListener("click", function () {\n  measure("ordered");\n});\n`,
  solutionNote: "There are three states, not two: no choice yet, yes and no. With a simple true or false, “no choice yet” and “no” would be the same, and the page could not tell what to remember.",
  hints: [
    'Keep the choice in a variable with three values: "none", "yes" or "no".',
    "All measurements go through measure(). It is the only place that has to look at the choice.",
    "Empty the array after sending it, and also after a refusal. Otherwise old events could come back later.",
  ],
  checks: { "waits-for-choice": "Nothing is recorded before the choice", "accept-sends": "After a yes, events are recorded in order", "refusal-respected": "After a no, nothing is recorded", "mind-changed": "The visitor can change their mind" },
  skillChecks: { "web.measure-consent.apply": ["waits-for-choice", "accept-sends", "refusal-respected", "mind-changed"] },
  model: {
    load(w) { w.choice = "none"; w.waiting = []; w.status = ASKING; },
    on({ target }, w) {
      const name = { look: "looked", order: "ordered" }[target];
      if (name && w.choice === "yes") note(w, name);
      else if (name && w.choice === "none") w.waiting.push(name);
      if (target === "accept") { w.choice = "yes"; w.status = YES; for (const n of w.waiting) note(w, n); w.waiting = []; }
      if (target === "refuse") { w.choice = "no"; w.status = NO; w.waiting = []; }
    },
  },
  scenarios(r) {
    const look = click("look"), order = click("order"), accept = click("accept"), refuse = click("refuse");
    const any = (count) => Array.from({ length: count }, () => r.pick([look, order]));
    return [
      { check: "waits-for-choice", label: "Clicks without a choice", actions: [look, order, look] },
      { check: "accept-sends", label: "Two events, then yes", actions: [look, order, accept, order] },
      { check: "accept-sends", label: "Another visit", generated: true, actions: [...any(3), accept, ...any(2)] },
      { check: "accept-sends", label: "Yes, twice", actions: [look, accept, accept, order] },
      { check: "refusal-respected", label: "Two events, then no", actions: [look, order, refuse, look, order] },
      { check: "mind-changed", label: "No, then yes", actions: [look, refuse, order, accept, look] },
      { check: "mind-changed", label: "Yes, no, and yes again", generated: true, actions: [...any(2), accept, ...any(1), refuse, ...any(2), accept, order] },
    ].map((s) => ({ given: null, see: ["status", "recorded.items"], ...s }));
  },
};

// ---- 3. A form that loses people ----------------------------------------

const JOIN = 'const person = document.querySelector("#person");\nconst email = document.querySelector("#email");\nconst join = document.querySelector("#join");\nconst message = document.querySelector("#status");\n';
const form = {
  id: "atlas.forms-measure-form",
  kind: "activity",
  title: "Which field stops people?",
  summary: "Measure a form without keeping what people type.",
  skills: ["web.measure-events.apply"],
  document: page("Join the club", field("First name", "person", { type: "text" }), field("Email", "email", { type: "text" }), plain("join", "Join"), status("status"), measured),
  harness: () => RECORD,
  concept: [
    "Forty people open a form and ten send it. Where did the others stop? Three facts are enough: the form was started, a field was refused, the form was sent.",
    "“Started” means that the person typed something, not that the page opened. It happens once per visit, even if they type a hundred letters. Keep a variable that says whether it is already recorded.",
    "Record the name of the field, never its content. “The email was refused” helps the shop. The email itself is personal, and it would stay in the measuring tool for years.",
  ],
  example: 'let opened = false;\n\nmenu.addEventListener("click", function () {\n  if (!opened) {\n    opened = true;\n    record("menu_opened", {});\n  }\n});',
  brief: "This form works, but half of the people never finish it. Add the three measurements. Do not change what the page does.",
  tasks: [
    'The first time someone types in #person or #email, call record("form_started", {}). Only once per visit.',
    'Each time the form is refused, call record("form_refused", { field: "person" }) or record("form_refused", { field: "email" }), for the field named in the message.',
    'When the form is accepted, call record("form_sent", {}).',
    "Never record what the person typed.",
  ],
  starter: `${JOIN}\njoin.addEventListener("click", function () {\n  if (person.value.trim() === "") {\n    message.textContent = "Enter your first name.";\n    return;\n  }\n  if (!email.value.includes("@")) {\n    message.textContent = "This email has no @.";\n    return;\n  }\n  message.textContent = "Welcome!";\n  join.disabled = true;\n});\n`,
  solution: `${JOIN}let started = false;\n\nfunction start() {\n  if (!started) {\n    started = true;\n    record("form_started", {});\n  }\n}\n\nperson.addEventListener("input", start);\nemail.addEventListener("input", start);\n\njoin.addEventListener("click", function () {\n  if (person.value.trim() === "") {\n    message.textContent = "Enter your first name.";\n    record("form_refused", { field: "person" });\n    return;\n  }\n  if (!email.value.includes("@")) {\n    message.textContent = "This email has no @.";\n    record("form_refused", { field: "email" });\n    return;\n  }\n  message.textContent = "Welcome!";\n  record("form_sent", {});\n  join.disabled = true;\n});\n`,
  solutionNote: "Both fields share one function, because people do not always start with the first field. With these events, the shop can say “12 started, 7 refusals on the email, 5 sent”, and it knows which field to improve. It still cannot say who they were.",
  hints: [
    "The event “input” fires at each letter. let started = false; stays outside the function that listens to it.",
    "A refusal is recorded just before its return.",
    'In the details, write the name of the field yourself: { field: "email" }. If you see email.value inside a record, a personal detail is leaving the page.',
  ],
  checks: { "started-once": "The start is recorded once", "refusals-named": "Each refusal names its field, and nothing else", "sent-counted": "A form that is sent is recorded" },
  skillChecks: { "web.measure-events.apply": ["started-once", "refusals-named", "sent-counted"] },
  model: {
    load(w) { w.started = false; w.sent = false; },
    on({ type: kind }, w) {
      if (kind !== "click") {
        if (!w.started) { w.started = true; note(w, "form_started"); }
        return;
      }
      if (w.sent) return;
      const missing = !w["person.value"].trim() ? ["person", "Enter your first name."] : !w["email.value"].includes("@") ? ["email", "This email has no @."] : null;
      if (missing) { w.status = missing[1]; note(w, "form_refused", { field: missing[0] }); return; }
      w.status = "Welcome!";
      w.sent = true;
      note(w, "form_sent");
    },
  },
  scenarios(r) {
    const join = click("join"), person = (text) => type("person", text), email = (text) => type("email", text);
    const who = r.pick(["Ines", "Omar", "Lena", "Hugo"]);
    const address = `${who.toLowerCase()}@example.com`;
    return [
      { check: "started-once", label: "Two fields, not sent", actions: [person("Ada"), email("ada@"), person("Ada L.")] },
      { check: "started-once", label: "The email first", generated: true, actions: [email(address), person(who)] },
      { check: "refusals-named", label: "A click on an empty form", actions: [join] },
      { check: "refusals-named", label: "A name, then a wrong email twice", actions: [person("Ada"), join, email("ada"), join] },
      { check: "refusals-named", label: "Someone else", generated: true, actions: [email(who), join, person(who), join] },
      { check: "sent-counted", label: "Right the first time", actions: [person("Ada"), email("ada@example.com"), join, join] },
      { check: "sent-counted", label: "Refused, corrected, sent", generated: true, actions: [join, person(who), join, email(address), join] },
    ].map((s) => ({ given: null, see: ["recorded.items", "status"], ...s }));
  },
};

// ---- 4. Two purposes ----------------------------------------------------

const ASK_TWO = "Choose what we may do.";
const PURPOSES = 'const statistics = document.querySelector("#statistics");\nconst adverts = document.querySelector("#adverts");\nconst message = document.querySelector("#status");\n';
const purposes = {
  id: "atlas.forms-measure-purposes",
  kind: "activity",
  title: "Yes to figures, no to adverts",
  summary: "Two uses, two answers, and nothing ticked in advance.",
  skills: ["web.measure-consent.apply"],
  document: page("Oak lamp, €24", checkbox("Count my visit in the shop's figures", "statistics"), checkbox("Show me adverts for what I looked at", "adverts"), plain("save", "Save my choices"), plain("none", "Refuse everything"), status("status"), plain("look", "See the lamp from above"), measured),
  harness: () => RECORD,
  concept: [
    "“We measure your visit” often hides several uses: counting visits, but also showing adverts on other sites. Someone may agree to the first and not to the second. Ask one question per use.",
    "A box ticked in advance is not an agreement: the person did nothing. The boxes start empty, and an empty box means no.",
    "Ticking a box is not an answer yet either: the person is still choosing. Their answer is what they save. So keep the saved choices in variables, and never read the boxes when you measure.",
    "This lesson teaches a behaviour. It is not legal advice.",
  ],
  example: '// What the person saved, not what the boxes show now\nlet newsletter = false;\n\nsave.addEventListener("click", function () {\n  newsletter = box.checked;\n});',
  brief: "The shop uses one “yes” for everything. Separate the two uses.",
  tasks: [
    `When the page opens, write in #status: “${ASK_TWO}”. Until something is saved, everything is refused.`,
    'A click on #look calls record("looked", { purpose: "statistics" }) if statistics are accepted, then record("looked", { purpose: "adverts" }) if adverts are accepted.',
    "#save: the two boxes become the visitor's choices. Write “Saved: statistics”, “Saved: adverts”, “Saved: statistics and adverts” or “Everything is refused.”",
    "#none: untick both boxes, refuse both uses and write “Everything is refused.”",
    "A box that is ticked or unticked but not saved changes nothing.",
  ],
  starter: `${PURPOSES}\ndocument.querySelector("#save").addEventListener("click", function () {\n  message.textContent = "Saved.";\n});\n\ndocument.querySelector("#look").addEventListener("click", function () {\n  record("looked", { purpose: "everything" });\n});\n`,
  solution: `${PURPOSES}let mayCount = false;\nlet mayAdvertise = false;\n\nmessage.textContent = "${ASK_TWO}";\n\nfunction say() {\n  if (mayCount && mayAdvertise) {\n    message.textContent = "Saved: statistics and adverts";\n  } else if (mayCount) {\n    message.textContent = "Saved: statistics";\n  } else if (mayAdvertise) {\n    message.textContent = "Saved: adverts";\n  } else {\n    message.textContent = "Everything is refused.";\n  }\n}\n\ndocument.querySelector("#save").addEventListener("click", function () {\n  mayCount = statistics.checked;\n  mayAdvertise = adverts.checked;\n  say();\n});\n\ndocument.querySelector("#none").addEventListener("click", function () {\n  statistics.checked = false;\n  adverts.checked = false;\n  mayCount = false;\n  mayAdvertise = false;\n  say();\n});\n\ndocument.querySelector("#look").addEventListener("click", function () {\n  if (mayCount) {\n    record("looked", { purpose: "statistics" });\n  }\n  if (mayAdvertise) {\n    record("looked", { purpose: "adverts" });\n  }\n});\n`,
  solutionNote: "Two variables hold the answer and two boxes hold the draft. Keeping them apart is what makes “not saved yet” possible. Refusing takes one click, accepting takes two or three: refusing must never be the harder path.",
  hints: [
    "You need two variables, both false at the start: one per use.",
    "Read statistics.checked and adverts.checked in one place only: the function of #save.",
    "In #look, write two separate if. With else if, the second use would be lost when both are accepted.",
  ],
  checks: { "nothing-by-default": "Nothing is accepted until it is saved", "each-use": "Each use follows its own answer", "refuse-all": "Everything can be refused in one click" },
  skillChecks: { "web.measure-consent.apply": ["nothing-by-default", "each-use", "refuse-all"] },
  model: {
    load(w) { w.may = []; w.status = ASK_TWO; },
    on({ type: kind, target }, w) {
      if (kind !== "click") return;
      if (target === "look") { for (const purpose of w.may) note(w, "looked", { purpose }); return; }
      if (target === "none") { w["statistics.checked"] = false; w["adverts.checked"] = false; }
      w.may = ["statistics", "adverts"].filter((name) => w[name + ".checked"]);
      w.status = w.may.length ? `Saved: ${w.may.join(" and ")}` : "Everything is refused.";
    },
  },
  scenarios(r) {
    const look = click("look"), save = click("save"), none = click("none");
    const tick = (name, on = true) => pick(name, on);
    const one = r.pick(["statistics", "adverts"]);
    const other = one === "adverts" ? "statistics" : "adverts";
    const see = ["status", "recorded.items"];
    const boxes = [...see, "statistics.checked", "adverts.checked"];
    return [
      { check: "nothing-by-default", label: "No answer", see, actions: [look] },
      { check: "nothing-by-default", label: "Ticked, not saved", see, actions: [tick("statistics"), look, save, look] },
      { check: "nothing-by-default", label: "Unticked, not saved", see, actions: [tick("adverts"), save, tick("adverts", false), look] },
      { check: "each-use", label: "Statistics only", see, actions: [tick("statistics"), save, look] },
      { check: "each-use", label: "Both", see, actions: [tick("statistics"), tick("adverts"), save, look] },
      { check: "each-use", label: "One, then the other", generated: true, see, actions: [tick(one), save, look, tick(one, false), tick(other), save, look] },
      { check: "refuse-all", label: "Yes, then no", see: boxes, actions: [tick("statistics"), tick("adverts"), save, look, none, look] },
      { check: "refuse-all", label: "Saved again after a refusal", generated: true, see: boxes, actions: [tick(one), none, save, look] },
    ].map((s) => ({ given: null, ...s }));
  },
};

// ---- 5. Funnel ----------------------------------------------------------

const STEPS = [["seen", "Seen"], ["added", "Added"], ["ordered", "Ordered"]];
// Facts are written inside the function: the learner may call it from the first line.
const EVENTS = (rows) => `function readEvents() {
  const shopRows = ${js(rows)};
  const shopEvents = [];
  for (const shopRow of shopRows) { shopEvents.push({ visitor: shopRow[0], step: shopRow[1] }); }
  return shopEvents;
}`;
// How many visitors reach each step; some of them do the same thing twice.
function visits([seen, added, ordered]) {
  const rows = [];
  for (let i = 0; i < seen; i += 1) {
    const id = `v${i + 1}`;
    rows.push([id, "seen"]);
    if (i % 2) rows.push([id, "seen"]);
    if (i < added) rows.push([id, "added"], ...(i % 3 ? [] : [[id, "added"]]));
    if (i < ordered) rows.push([id, "ordered"], ...(i ? [] : [[id, "ordered"]]));
  }
  return rows;
}
const funnel = {
  id: "atlas.forms-measure-funnel",
  kind: "activity",
  title: "Where do people leave?",
  summary: "Turn raw events into three figures that help to decide.",
  skills: ["web.measure-funnel.apply"],
  document: page("From visit to order", status("status"), list("steps", "Steps")),
  given: [10, 4, 3],
  harness: (counts) => `${EVENTS(visits(counts))}`,
  concept: [
    "A list of events says little. A funnel says more: how many people reached each step, and which part of them went on to the next one.",
    "Count people, not events. A visitor who opens the page three times is one visitor. To count each person once, keep the names already seen in an array and check it with indexOf: it gives -1 when the name is not there.",
    "A rate compares a step with the one before: 4 people out of 10 is 40%. The lowest rate shows where most people leave. It says where to look, not why they leave.",
  ],
  example: 'function countColours(cars) {\n  const known = [];\n  for (const car of cars) {\n    if (known.indexOf(car.colour) === -1) {\n      known.push(car.colour);\n    }\n  }\n  return known.length;\n}',
  brief: "The shop has 10 visitors and 3 orders. Its owner wants to improve one step first. Show which one.",
  tasks: [
    'readEvents() gives an array of events like { visitor: "v1", step: "seen" }. The steps are "seen", "added" and "ordered". The same visitor can appear several times in a step: count them once.',
    "Write three lines in #steps. The first one is like “Seen: 10”.",
    "The other two add the rate from the step before, rounded with Math.round: “Added: 4 (40%)” and “Ordered: 3 (75%)”. If nobody reached the step before, the rate is 0%.",
    "In #status, name the step with the lowest rate: “Look first at: Added”. If both rates are equal, choose Added.",
    "If there is no visitor at all, write in #status: “No visitor yet.” Still show the three lines.",
  ],
  starter: 'const events = readEvents();\nconst steps = document.querySelector("#steps");\nconst message = document.querySelector("#status");\n\nfunction countPeople(step) {\n  // How many different visitors reached this step?\n}\n',
  solution: 'const events = readEvents();\nconst steps = document.querySelector("#steps");\nconst message = document.querySelector("#status");\n\nfunction countPeople(step) {\n  const people = [];\n  for (const event of events) {\n    if (event.step === step && people.indexOf(event.visitor) === -1) {\n      people.push(event.visitor);\n    }\n  }\n  return people.length;\n}\n\nfunction rate(count, before) {\n  return before === 0 ? 0 : Math.round((count / before) * 100);\n}\n\nfunction show(text) {\n  const line = document.createElement("li");\n  line.textContent = text;\n  steps.append(line);\n}\n\nconst seen = countPeople("seen");\nconst added = countPeople("added");\nconst ordered = countPeople("ordered");\nconst addedRate = rate(added, seen);\nconst orderedRate = rate(ordered, added);\n\nshow("Seen: " + seen);\nshow("Added: " + added + " (" + addedRate + "%)");\nshow("Ordered: " + ordered + " (" + orderedRate + "%)");\n\nif (seen === 0) {\n  message.textContent = "No visitor yet.";\n} else if (orderedRate < addedRate) {\n  message.textContent = "Look first at: Ordered";\n} else {\n  message.textContent = "Look first at: Added";\n}\n',
  solutionNote: "Three small functions do the work: one counts, one calculates, one writes. Rates compare neighbours: 3 orders out of 4 baskets is 75%, even if it is only 30% of all visitors.",
  hints: [
    "In countPeople, keep an array of visitors. Add a visitor only for the right step, and only if indexOf gives -1.",
    "The rate of Ordered compares with Added, not with Seen. Test for 0 before you divide.",
    "Calculate the two rates once and keep them in variables: you need them for the lines and for the advice.",
  ],
  checks: { "people-once": "Each person counts once", "rates-right": "Rates compare a step with the one before", "advice-right": "The weakest step is named", "nobody": "An empty shop is handled" },
  skillChecks: { "web.measure-funnel.apply": ["people-once", "rates-right", "advice-right", "nobody"] },
  model: {
    load(w, counts) {
      const rates = counts.map((n, i) => (i && counts[i - 1] ? Math.round((n / counts[i - 1]) * 100) : 0));
      w["steps.items"] = STEPS.map(([, label], i) => `${label}: ${counts[i]}${i ? ` (${rates[i]}%)` : ""}`).join(" | ");
      w.status = counts[0] === 0 ? "No visitor yet." : `Look first at: ${rates[2] < rates[1] ? "Ordered" : "Added"}`;
    },
    on() {},
  },
  scenarios(r) {
    const make = (check, label, given, generated = false) => ({ check, label, given, generated, see: ["steps.items", "status"], actions: [] });
    const seen = r.int(14, 20), added = r.int(7, 12);
    let ordered = r.int(2, 6);
    // 57.9% and 58.3% are both written 58%. Whether they are equal is not a
    // question for a beginner, so this pair is not drawn.
    const same = (x, y) => Math.round(x * 100) === Math.round(y * 100) && x !== y;
    if (same(added / seen, ordered / added)) ordered = ordered === 6 ? 5 : ordered + 1;
    return [
      make("people-once", "Ten visitors", [10, 4, 3]),
      make("people-once", "Another day", [seen, added, ordered], true),
      make("rates-right", "A rate to round", [7, 6, 2]),
      make("advice-right", "People leave at the last step", [8, 6, 1]),
      make("advice-right", "Two equal rates", [8, 4, 2]),
      make("nobody", "Nobody came", [0, 0, 0]),
      make("nobody", "Visitors but no basket", [r.int(3, 9), 0, 0], true),
    ];
  },
};

// ---- 4. Two versions ----------------------------------------------------

const VISITORS = (numbers) => `var shopShow;
var shopTurn;
function onVisitor(show) { shopShow = show; }
document.querySelector("#arrives").addEventListener("click", function () {
  const shopNumbers = ${js(numbers)};
  const shopNumber = shopNumbers[shopTurn || 0];
  if (shopNumber === undefined) { return; }
  shopTurn = (shopTurn || 0) + 1;
  document.querySelector("#visitor").textContent = "Visitor on the page: " + shopNumber;
  if (shopShow) { shopShow(shopNumber); }
});`;
const LABELS = { A: "Order now", B: "Get my lamp" };
const versionOf = (n) => (n % 2 ? "B" : "A");
const split = {
  id: "atlas.forms-measure-split",
  kind: "activity",
  title: "Two versions, fairly",
  summary: "Give each visitor one version, always the same, and count both.",
  skills: ["web.measure-split.apply"],
  document: page("Oak lamp, €24", plain("order", "…"), el("section", {}, el("h2", {}, "Simulated visitors"), line("visitor", "Nobody yet"), plain("arrives", "A visitor arrives")), measured),
  given: [4, 7, 4, 9],
  harness: (numbers) => `${RECORD}\n${VISITORS(numbers)}`,
  concept: [
    "Would another text on the button bring more orders? Do not guess, and do not compare this week with last week: too many other things change. Show both texts during the same days, each to half of the visitors. This is an A/B test.",
    "A person must keep the same version at each visit. Otherwise, nobody can say which text made them order. So the version depends on the visitor, not on chance or on the turn.",
    "Here each visitor has a number. The remainder of a division by 2 cuts the numbers into two halves: number % 2 is 0 for even numbers and 1 for odd ones.",
    "Count each person once per event, with the version they saw.",
  ],
  example: 'function roomOf(guest) {\n  return guest % 3 === 0 ? "Blue" : "Green";\n}\n\nonGuest(function (guest) {\n  door.textContent = roomOf(guest);\n});',
  brief: "The shop hesitates between “Order now” and “Get my lamp”. Build the test.",
  tasks: [
    "onVisitor(…) gives your function the number of each visitor who arrives. The same visitor can come back.",
    "Even number: version A, #order says “Order now”. Odd number: version B, #order says “Get my lamp”.",
    'The first time a visitor arrives, record("seen", { version: … }) with "A" or "B". Nothing when the same visitor comes back.',
    'A click on #order records("ordered", { version: … }), once per visitor, even if the visitor comes back later. Before the first visitor, a click records nothing.',
  ],
  starter: 'const order = document.querySelector("#order");\n\nfunction versionOf(visitor) {\n  // "A" or "B"?\n}\n\nonVisitor(function (visitor) {\n  // A visitor is on the page.\n});\n',
  solution: 'const order = document.querySelector("#order");\nconst seen = [];\nconst ordered = [];\nlet current = null;\n\nfunction versionOf(visitor) {\n  return visitor % 2 === 0 ? "A" : "B";\n}\n\nonVisitor(function (visitor) {\n  current = visitor;\n  const version = versionOf(visitor);\n  order.textContent = version === "A" ? "Order now" : "Get my lamp";\n  if (seen.indexOf(visitor) === -1) {\n    seen.push(visitor);\n    record("seen", { version: version });\n  }\n});\n\norder.addEventListener("click", function () {\n  if (current === null || ordered.indexOf(current) !== -1) {\n    return;\n  }\n  ordered.push(current);\n  record("ordered", { version: versionOf(current) });\n});\n',
  solutionNote: "versionOf always gives the same answer for the same visitor, so there is nothing to remember. The two arrays hold people, one for each kind of event. In a real page the number would come from a random value kept in the visitor's browser, with their agreement.",
  hints: [
    "versionOf only needs the visitor: visitor % 2 === 0 means an even number.",
    "Keep the current visitor in a variable declared outside the functions. The click on #order needs it.",
    "Use two arrays: visitors already seen, and visitors who already ordered. Look with indexOf before you record.",
  ],
  checks: { "same-version": "A visitor always sees the same version", "seen-once": "Each visitor is counted once", "ordered-once": "Each order goes to the right version, once" },
  skillChecks: { "web.measure-split.apply": ["same-version", "seen-once", "ordered-once"] },
  model: {
    load(w, numbers) { w.numbers = [...numbers]; w.known = []; w.bought = []; w.now = null; },
    on({ target }, w) {
      if (target === "arrives" && w.numbers.length) {
        w.now = w.numbers.shift();
        w.visitor = `Visitor on the page: ${w.now}`;
        w.order = LABELS[versionOf(w.now)];
        if (!w.known.includes(w.now)) { w.known.push(w.now); note(w, "seen", { version: versionOf(w.now) }); }
      }
      if (target === "order" && w.now !== null && !w.bought.includes(w.now)) { w.bought.push(w.now); note(w, "ordered", { version: versionOf(w.now) }); }
    },
  },
  scenarios(r) {
    const come = click("arrives"), order = click("order");
    const a = r.int(10, 40) * 2, b = r.int(10, 40) * 2 + 1, c = r.pick([a + 2, b + 2]);
    const see = ["order", "recorded.items"];
    return [
      { check: "same-version", label: "Two even numbers, then an odd one", see, given: [2, 8, 5], actions: [come, come, come] },
      { check: "same-version", label: "A visitor comes back", generated: true, see, given: [a, b, a], actions: [come, come, come] },
      { check: "seen-once", label: "The same visitor three times", see, given: [7, 7, 4, 7], actions: [come, come, come, come] },
      { check: "ordered-once", label: "Impatient clicks", see, given: [3, 6], actions: [order, come, order, order, come, order] },
      { check: "ordered-once", label: "Orders again another day", generated: true, see, given: [a, c, a, b], actions: [come, order, come, order, come, order, come, order] },
    ];
  },
};

// ---- 5. Project ---------------------------------------------------------

// Raw rows: people who come back, people who order at the second visit, staff.
const VISITS = ({ A, B }) => `function readVisits() {
  const shopPlan = ${js({ A, B })};
  const shopRows = [];
  for (const shopVersion of ["A", "B"]) {
    for (let shopI = 0; shopI < shopPlan[shopVersion][0]; shopI += 1) {
      const shopBuys = shopI < shopPlan[shopVersion][1];
      const shopKind = shopI % 4;
      shopRows.push({ visitor: shopVersion + shopI, version: shopVersion, ordered: shopBuys && shopKind !== 1, staff: false });
      if (shopKind !== 3) { shopRows.push({ visitor: shopVersion + shopI, version: shopVersion, ordered: shopBuys && shopKind !== 2, staff: false }); }
    }
    shopRows.push({ visitor: "S" + shopVersion, version: shopVersion, ordered: true, staff: true });
  }
  return shopRows;
}`;
const GAP = 2;
const percent = ([people, orders]) => (people ? (orders / people) * 100 : 0);
const report = {
  id: "atlas.forms-measure-report",
  kind: "project",
  title: "Did the new button win?",
  summary: "A report that counts people, compares two versions and knows when to say nothing.",
  skills: ["web.measure-funnel.apply", "web.measure-split.apply"],
  document: page("A/B test: the order button", field("Visitors needed in each version", "needed", { type: "number", value: "100", min: "1" }), list("results", "Results"), status("decision")),
  given: { A: [120, 6], B: [118, 13] },
  harness: VISITS,
  concept: [
    "This project joins the module: clean the data, count people, compare two rates, and write a decision that the shop can use.",
    "Decide the rules before you look at the figures: how many visitors to wait for, and which difference is worth a change. If you look every day and stop when you like the result, chance decides for you.",
    "“We do not know yet” is a correct result. With few visitors, two orders more or less change everything. The rule used here is simple. For a stronger one, see the test of two rates in the Marketing Experimentation chapter of the Finance lab.",
  ],
  example: "// A plan that works:\n// 1. count(version): people and orders, each person once\n// 2. show(): two lines with their rates\n// 3. decide(): too early? too close? which one is better?\n// 4. run all of it again when the field changes",
  brief: "The test is over. The shop's team wants one sentence, and figures it can trust.",
  tasks: [
    'readVisits() gives rows like { visitor: "A12", version: "A", ordered: true, staff: false }. Ignore the rows where staff is true.',
    "A visitor can have several rows. Count each one once. A visitor has ordered if one of their rows says so, and counts for one order only.",
    "Write two lines in #results, A then B: “A: 6 orders from 120 visitors (5.0%)”. Use toFixed(1). Without any visitor, the rate is 0.0%.",
    "If a version has fewer visitors than #needed, write in #decision: “Too early to decide: 100 visitors needed in each version.”",
    `Otherwise, compare the two rates before rounding. If they differ by less than ${GAP} points: “No clear difference: keep version A.”`,
    "Otherwise: “Choose version B: +6.0 points.” or “Keep version A: B is 3.0 points lower.” (the difference, with toFixed(1)).",
    "When #needed changes, update #decision. If it is not a whole number of 1 or more, write: “Enter a whole number, 1 or more.”",
  ],
  starter: 'const needed = document.querySelector("#needed");\nconst results = document.querySelector("#results");\nconst decision = document.querySelector("#decision");\nconst visits = readVisits();\n\n// Your report starts here.\n',
  solution: 'const needed = document.querySelector("#needed");\nconst results = document.querySelector("#results");\nconst decision = document.querySelector("#decision");\nconst visits = readVisits();\n\nfunction count(version) {\n  const people = [];\n  const buyers = [];\n  for (const visit of visits) {\n    if (visit.staff || visit.version !== version) {\n      continue;\n    }\n    if (people.indexOf(visit.visitor) === -1) {\n      people.push(visit.visitor);\n    }\n    if (visit.ordered && buyers.indexOf(visit.visitor) === -1) {\n      buyers.push(visit.visitor);\n    }\n  }\n  const rate = people.length === 0 ? 0 : (buyers.length / people.length) * 100;\n  return { people: people.length, orders: buyers.length, rate: rate };\n}\n\nconst a = count("A");\nconst b = count("B");\n\nfunction show(name, result) {\n  const line = document.createElement("li");\n  line.textContent = name + ": " + result.orders + " orders from " + result.people + " visitors (" + result.rate.toFixed(1) + "%)";\n  results.append(line);\n}\n\nfunction decide() {\n  const minimum = Number(needed.value);\n  const gap = b.rate - a.rate;\n  if (minimum < 1 || minimum % 1 !== 0) {\n    return "Enter a whole number, 1 or more.";\n  }\n  if (a.people < minimum || b.people < minimum) {\n    return "Too early to decide: " + minimum + " visitors needed in each version.";\n  }\n  if (Math.abs(gap) < 2) {\n    return "No clear difference: keep version A.";\n  }\n  if (gap > 0) {\n    return "Choose version B: +" + gap.toFixed(1) + " points.";\n  }\n  return "Keep version A: B is " + Math.abs(gap).toFixed(1) + " points lower.";\n}\n\nfunction update() {\n  decision.textContent = decide();\n}\n\nshow("A", a);\nshow("B", b);\nneeded.addEventListener("input", update);\nupdate();\n',
  solutionNote: "decide() returns a sentence and leaves as soon as one rule applies: the order of the tests is the order of the rules. The figures are counted once, and only the decision is written again when the field changes.",
  hints: [
    "Write count(version) first and print its result with console.log. Two arrays are enough: people, and people who ordered.",
    "In decide(), begin with what prevents a decision: a wrong number, then too few visitors, then a small difference. Return a sentence each time.",
    "Math.abs(gap) gives the size of the difference without its sign. Compare it with 2 before you use toFixed.",
  ],
  checks: { "clean-count": "People are counted once, without the staff", "too-early": "The report waits for enough visitors", "too-close": "A small difference changes nothing", "decision-right": "The decision and its size are right", "needed-field": "The field changes the decision" },
  skillChecks: { "web.measure-funnel.apply": ["clean-count"], "web.measure-split.apply": ["too-early", "too-close", "decision-right", "needed-field"] },
  model: {
    load(w, { A, B }) {
      w["results.items"] = [["A", A], ["B", B]].map(([name, v]) => `${name}: ${v[1]} orders from ${v[0]} visitors (${percent(v).toFixed(1)}%)`).join(" | ");
      this.decide(w, { A, B });
      w.plan = { A, B };
    },
    decide(w, { A, B }) {
      const needed = Number(w["needed.value"]);
      const gap = percent(B) - percent(A);
      w.decision = needed < 1 || needed % 1 ? "Enter a whole number, 1 or more."
        : Math.min(A[0], B[0]) < needed ? `Too early to decide: ${needed} visitors needed in each version.`
          : Math.abs(gap) < GAP ? "No clear difference: keep version A."
            : gap > 0 ? `Choose version B: +${gap.toFixed(1)} points.` : `Keep version A: B is ${Math.abs(gap).toFixed(1)} points lower.`;
    },
    on(_, w) { this.decide(w, w.plan); },
  },
  scenarios(r) {
    const write = (n) => type("needed", String(n));
    const see = ["results.items", "decision"];
    const people = r.int(100, 130);
    const make = (check, label, given, actions = [], generated = false) => ({ check, label, see, given, actions, generated });
    return [
      make("clean-count", "Visitors who come back", { A: [120, 6], B: [118, 13] }),
      make("clean-count", "Another test", { A: [r.int(40, 90), r.int(5, 9)], B: [r.int(40, 90), r.int(5, 9)] }, [], true),
      make("clean-count", "Nobody saw version B", { A: [12, 3], B: [0, 0] }),
      make("too-early", "99 visitors", { A: [130, 4], B: [99, 20] }),
      make("too-early", "Version A is the late one", { A: [r.int(20, 95), 4], B: [120, 25] }, [], true),
      make("too-close", "One more order", { A: [110, 9], B: [110, 10] }),
      make("too-close", "One order fewer", { A: [120, 9], B: [120, 8] }),
      make("decision-right", "B is better", { A: [100, 5], B: [100, 11] }),
      make("decision-right", "B is worse", { A: [100, 12], B: [120, 6] }),
      make("decision-right", "Other figures", { A: [people, r.int(4, 8)], B: [people, r.int(16, 25)] }, [], true),
      make("needed-field", "Ask for more, then less", { A: [60, 3], B: [64, 12] }, [write(60), write(61), write(0), write(2.5), write(20)]),
    ];
  },
};

// ---- 8. The links of a campaign -------------------------------------------

const OWN = "https://harborpine.example";
const LINKS = (links) => `var shopLinks = ${js(links)};
var shopNames = [];
for (const shopLink of shopLinks) {
  const shopMade = campaignLink(shopLink.address, shopLink.source, shopLink.medium, shopLink.campaign);
  const shopLine = document.createElement("li");
  shopLine.textContent = shopMade === "" ? "Refused" : String(shopMade);
  document.querySelector("#links").append(shopLine);
  const shopParts = String(shopMade).split("#")[0].split("utm_campaign=");
  if (shopParts.length === 2 && shopNames.indexOf(shopParts[1].split("&")[0]) === -1) {
    shopNames.push(shopParts[1].split("&")[0]);
  }
}
document.querySelector("#report").textContent = "Campaigns in the report: " + shopNames.length;`;
// Written another way than the solution: the model must not copy its mistakes.
const cleanName = (text) => text.trim().toLowerCase().replace(/[ _]+/g, "-");
const linkOf = ({ address, source, medium, campaign }) => {
  const names = [source, medium, campaign].map(cleanName);
  if (!names.every((name) => /^[a-z0-9-]+$/.test(name))) return "Refused";
  const [, before, hash] = /^([^#]*)(#.*)?$/.exec(address);
  return `${before}${before.includes("?") ? "&" : "?"}utm_source=${names[0]}&utm_medium=${names[1]}&utm_campaign=${names[2]}${hash ?? ""}`;
};
const links = {
  id: "atlas.forms-measure-links",
  kind: "activity",
  title: "One campaign, four names",
  summary: "Build the links of a newsletter, so that all its visits are counted under one name.",
  skills: ["web.measure-links.apply"],
  document: page("Links of the campaign", list("links", "Links to copy"), line("report", "…")),
  given: [
    { address: `${OWN}/lamps`, source: "Newsletter", medium: "email", campaign: "Spring Sale" },
    { address: `${OWN}/lamps`, source: "newsletter", medium: "Email", campaign: " spring_sale" },
    { address: `${OWN}/search?q=lamp#results`, source: "instagram", medium: "social", campaign: "SPRING  SALE" },
  ],
  harness: LINKS,
  concept: [
    "A measuring tool sees a visit arrive, and not where the person was before. You tell it with three values at the end of the address: utm_source says where the link was (newsletter), utm_medium says the kind of channel (email), and utm_campaign is the name of your action (spring-sale).",
    "The tool compares these names letter by letter. “Spring Sale”, “spring_sale” and “spring-sale” become three campaigns in the report, and none of them looks good. So a program writes the names, and not four people by hand.",
    "In an address, ? opens the list of values and & separates them. If there is already a ?, the next value starts with &. What follows # stays at the end: after it, the server and most tools read nothing.",
    "An address is copied, kept in histories and sent to other sites. Never put an email, a name or a customer number in it. Put these values only on the links that come from outside: on a link inside your own site, they would hide where the visit really came from.",
  ],
  example: 'function fileName(title) {\n  let name = "";\n  for (const letter of title.trim().toLowerCase()) {\n    const next = letter === " " ? "." : letter;\n    // Two dots in a row? Keep one.\n    if (next === "." && name.slice(-1) === ".") {\n      continue;\n    }\n    name = name + next;\n  }\n  return name;\n}\nconsole.log(fileName(" Winter  Price List")); // winter.price.list',
  brief: "Four people send the same campaign. In the report, it has four names and four small results. From today, one function writes all the links.",
  tasks: [
    "Write function campaignLink(address, source, medium, campaign). It returns the address, followed by utm_source, utm_medium and utm_campaign, in this order.",
    "Clean the three names in the same way: no space at the two ends, small letters, and one hyphen for any group of spaces and _. “Spring  Sale” and “spring_sale” become spring-sale.",
    "The address may already have values: https://harborpine.example/search?q=lamp then goes on with &. If it has a #, your values come before it.",
    'After cleaning, a name may hold only the letters a to z, digits and hyphens. If one of the three is empty or has another character, such as the @ of an email, return "".',
  ],
  starter: `function campaignLink(address, source, medium, campaign) {\n  // The names as each person writes them. What does the report make of them?\n  return address + "?source=" + source + "&campaign=" + campaign;\n}\n`,
  solution: `const allowed = "abcdefghijklmnopqrstuvwxyz0123456789-";\n\nfunction clean(text) {\n  let name = "";\n  for (const letter of text.trim().toLowerCase()) {\n    const next = letter === " " || letter === "_" ? "-" : letter;\n    if (next === "-" && letter !== "-" && name.slice(-1) === "-") {\n      continue;\n    }\n    name = name + next;\n  }\n  return name;\n}\n\nfunction isAllowed(name) {\n  for (const letter of name) {\n    if (allowed.indexOf(letter) === -1) {\n      return false;\n    }\n  }\n  return name !== "";\n}\n\nfunction campaignLink(address, source, medium, campaign) {\n  const names = [clean(source), clean(medium), clean(campaign)];\n  if (!names.every(isAllowed)) {\n    return "";\n  }\n  const hash = address.indexOf("#");\n  const before = hash === -1 ? address : address.slice(0, hash);\n  const after = hash === -1 ? "" : address.slice(hash);\n  const sign = before.indexOf("?") === -1 ? "?" : "&";\n  return before + sign + "utm_source=" + names[0] + "&utm_medium=" + names[1] + "&utm_campaign=" + names[2] + after;\n}\n`,
  solutionNote: "clean() is written once and used three times: that is what makes the names equal. Refusing a strange name is better than repairing it in silence, as the person can then choose another one. Outside this course, new URL(address) and its searchParams cut the address and add the values for you. Keep a shared list of the sources and media too: no program can guess that “insta” and “instagram” are the same place.",
  hints: [
    "Write clean(text) alone first. Print clean(\" Spring  Sale\") and clean(\"spring_sale\") with console.log: they must be equal.",
    'Cut the address before you add anything: const hash = address.indexOf("#"). The first part gets your values, and the second part comes back at the end.',
    'Look for ? only in the part before the #. If it is there, start with "&utm_source=", and with "?utm_source=" if not.',
  ],
  checks: { "one-name": "One campaign has one name", "address-kept": "The address still works", "no-person": "A name that is empty or unsafe is refused" },
  skillChecks: { "web.measure-links.apply": ["one-name", "address-kept", "no-person"] },
  model: {
    load(w, given) {
      const made = given.map(linkOf);
      w["links.items"] = made.join(" | ");
      w.report = `Campaigns in the report: ${new Set(made.filter((m) => m !== "Refused").map((m) => /utm_campaign=([^#]*)/.exec(m)[1])).size}`;
    },
    on() {},
  },
  scenarios(r) {
    const see = ["links.items", "report"], page = r.pick(["lamps", "shelves", "stools", "tables"]), season = r.pick(["summer", "autumn", "winter"]), n = r.int(11, 99);
    const link = (path, campaign, source = "newsletter", medium = "email") => ({ address: OWN + path, source, medium, campaign });
    const make = (check, label, given, generated = false) => ({ check, label, see, given, actions: [], generated });
    return [
      make("one-name", "Capitals and spaces", [link("/lamps", "Spring Sale", "Newsletter", "Email"), link("/lamps", "spring_sale"), link("/lamps", "  SPRING SALE ")]),
      make("one-name", "Several spaces, or a space and _", [link("/", "black  friday"), link("/", "Black _ Friday"), link("/", "black-friday")]),
      make("one-name", "Another season", [link(`/${page}`, `${season} ${n}`, "Partner Shop", "referral"), link(`/${page}`, `${season.toUpperCase()}_${n}`, "partner_shop", "Referral"), link(`/${page}`, `${season} ${n + 1}`, "partner-shop", "referral")], true),
      make("address-kept", "An address with values", [link("/search?q=lamp", "sale"), link("/search?q=lamp&page=2", "sale")]),
      make("address-kept", "An address with a #", [link("/lamps#reviews", "sale"), link("/search?q=lamp#top", "sale"), link("/help#where?", "sale")]),
      make("address-kept", "Other addresses", [link(`/${page}?page=${n}#list`, season), link(`/${page}#n${n}`, season), link(`/${page}`, season)], true),
      make("no-person", "An email in the name", [link("/lamps", "ada@example.com"), link("/lamps", "sale", "ada@example.com"), link("/lamps", "sale")]),
      make("no-person", "Signs that cut the address", [link("/lamps", "lamps & shelves"), link("/lamps", "50%"), link("/lamps", "sale#2"), link("/lamps", "sale 2")]),
      make("no-person", "Nothing, or only spaces", [link("/lamps", ""), link("/lamps", "sale", "   "), link("/lamps", "sale", "newsletter", ""), link("/lamps", "sale")]),
    ];
  },
};

// ---- 9. The visits that come back ------------------------------------------

const orderWord = (n) => `${n} ${n === 1 ? "order" : "orders"}`;
const visitWord = (n) => `${n} ${n === 1 ? "visit" : "visits"}`;
const SOURCES = (visits) => `for (const shopRow of sourceReport(${js(visits)})) {
  const shopLine = document.createElement("li");
  shopLine.textContent = shopRow.source + ": " + shopRow.visits + (shopRow.visits === 1 ? " visit, " : " visits, ") + shopRow.orders + (shopRow.orders === 1 ? " order, " : " orders, ") + shopRow.sales + " €";
  document.querySelector("#sources").append(shopLine);
}`;
// Written another way than the solution: the model must not copy its mistakes.
const sourceOf = (address) => {
  const found = /^[^?#]*\?(?:[^#]*&)?utm_source=([^&#]*)/.exec(address);
  return found?.[1] ? found[1].toLowerCase().replace(/%20|[+_]/g, "-") : "unknown";
};
const visitsFrom = {
  id: "atlas.forms-measure-sources",
  kind: "activity",
  title: "Where did the buyers come from?",
  summary: "Read the links of the visits, and count the sales of each source.",
  skills: ["web.measure-links.apply"],
  document: page("Sales of the week", list("sources", "Sales by source")),
  given: [
    { address: "/lamps?utm_source=Newsletter&utm_medium=email", paid: 48 },
    { address: "/lamps?q=oak&utm_source=newsletter#reviews", paid: 0 },
    { address: "/lamps?utm_source=Partner_Shop", paid: 64 },
    { address: "/lamps", paid: 24 },
  ],
  harness: SOURCES,
  concept: [
    "The links of a campaign carry a name: utm_source=newsletter. When the visits arrive, a program reads this name and adds up the sales. That is all a report by source does.",
    "The values of an address are between ? and #, with & between them. Each one is a name, then =, then a value. Look for the exact name: old_utm_source is another one.",
    "Old links were written by hand. Clean the names when you read them, or Newsletter and newsletter become two lines. In an address, a space is written + or %20.",
    "A visit without a name is not a “direct” visit of somebody who loves the shop. It can come from an app, a private message or an old link. Write unknown: a report must show what it does not know.",
  ],
  example: 'function valueOf(text, name) {\n  // text: "size=40&wood=oak"\n  for (const part of text.split("&")) {\n    if (part.startsWith(name + "=")) {\n      return part.slice(name.length + 1);\n    }\n  }\n  return "";\n}\n\nconsole.log(valueOf("size=40&wood=oak", "wood")); // oak',
  brief: "The shop paid for a newsletter, two creators and a partner. Before it pays again, it wants to know which of them brought orders. You have the address of each visit, and what the person paid: 0 if they bought nothing.",
  tasks: [
    "Write function sourceReport(visits). Each visit is { address, paid }. It returns a list with one object for each source: { source, visits, orders, sales }.",
    "The source is the value of utm_source, in small letters, with - in the place of _, + and %20. If the value is missing or empty, the source is unknown.",
    "visits counts all the visits, orders counts those where paid is more than 0, and sales is the sum of paid.",
    "The largest sales come first. If two sources have the same sales, the one with the fewest visits comes first: it needed fewer people.",
  ],
  starter: 'function sourceReport(visits) {\n  // One line for all the visits. Where did they come from?\n  return [{ source: "unknown", visits: visits.length, orders: 0, sales: 0 }];\n}\n',
  solution: 'function sourceOf(address) {\n  const beforeHash = address.split("#")[0];\n  const start = beforeHash.indexOf("?");\n  if (start === -1) {\n    return "unknown";\n  }\n  for (const part of beforeHash.slice(start + 1).split("&")) {\n    if (part.startsWith("utm_source=")) {\n      const name = part.slice("utm_source=".length).toLowerCase();\n      return name.replaceAll("%20", "-").replaceAll("+", "-").replaceAll("_", "-") || "unknown";\n    }\n  }\n  return "unknown";\n}\n\nfunction sourceReport(visits) {\n  const rows = [];\n  for (const visit of visits) {\n    const source = sourceOf(visit.address);\n    let row = rows.find((r) => r.source === source);\n    if (row === undefined) {\n      row = { source: source, visits: 0, orders: 0, sales: 0 };\n      rows.push(row);\n    }\n    row.visits = row.visits + 1;\n    if (visit.paid > 0) {\n      row.orders = row.orders + 1;\n      row.sales = row.sales + visit.paid;\n    }\n  }\n  return rows.sort((a, b) => b.sales - a.sales || a.visits - b.visits);\n}\n',
  solutionNote: "sourceOf answers one question and always gives a name, so the report has no special case. This report gives each order to the visit where it was paid. Somebody can read the newsletter on Monday and come back alone on Friday: the newsletter then receives nothing. Compare the sales with the price of each action before you decide, and look at more than one week.",
  hints: [
    "Write sourceOf(address) alone first. Cut at the #, then take what follows the ?, then split at each &.",
    'startsWith("utm_source=") finds the exact name. includes would also accept old_utm_source=, or a value that holds these letters.',
    "For each visit, look for the row of its source. If there is none, create it with three zeros. Then add this visit. Sort at the end.",
  ],
  checks: { "one-line": "A source has one line, however its name was written", "right-value": "The source is read at the right place", "unknown-shown": "Visits without a name are shown", "figures": "Visits, orders, sales and order of the lines are right" },
  skillChecks: { "web.measure-links.apply": ["one-line", "right-value", "unknown-shown", "figures"] },
  model: {
    load(w, given) {
      const sources = [...new Set(given.map((v) => sourceOf(v.address)))];
      const rows = sources.map((source) => {
        const mine = given.filter((v) => sourceOf(v.address) === source);
        return { source, visits: mine.length, orders: mine.filter((v) => v.paid).length, sales: mine.reduce((n, v) => n + v.paid, 0) };
      });
      rows.sort((a, b) => b.sales - a.sales || a.visits - b.visits);
      w["sources.items"] = rows.map((x) => `${x.source}: ${visitWord(x.visits)}, ${orderWord(x.orders)}, ${x.sales} €`).join(" | ");
    },
    on() {},
  },
  scenarios(r) {
    const see = ["sources.items"], where = r.pick(["/lamps", "/desks", "/boxes"]), who = r.pick(["Paper Shop", "Oak Club", "Wood Week"]), a = r.int(20, 90), b = r.int(100, 180);
    const visit = (query, paid = 0) => ({ address: `/lamps${query}`, paid });
    const make = (check, label, given, generated = false) => ({ check, label, see, given, actions: [], generated });
    return [
      make("one-line", "Capitals and _", [visit("?utm_source=Newsletter", 48), visit("?utm_source=newsletter", 24), visit("?utm_source=Partner_Shop", 12), visit("?utm_source=partner-shop")]),
      make("one-line", "Spaces in an address", [visit("?utm_source=oak+club+paris", 12), visit("?utm_source=Oak%20Club%20Paris", 24), visit("?utm_source=oak_club_paris")]),
      make("one-line", "Another source", [{ address: `${where}?utm_source=${who.replace(" ", "+")}`, paid: a }, { address: `${where}?utm_source=${who.replace(" ", "%20").toUpperCase()}`, paid: b }, { address: where, paid: 5 }], true),
      make("right-value", "Other values around it", [visit("?q=oak&utm_source=newsletter&utm_medium=email", 48), visit("?utm_medium=social&utm_source=instagram", 24)]),
      make("right-value", "The # and what follows", [visit("?utm_source=newsletter#reviews", 48), visit("#top?utm_source=lost", 24)]),
      make("right-value", "Names that look like it", [visit("?old_utm_source=paper&utm_source=newsletter", 48), visit("?utm_source_old=paper", 24), visit("?q=utm_source", 12)]),
      make("unknown-shown", "No name, or an empty one", [visit("", 48), visit("?utm_source=", 24), visit("?utm_source=&utm_medium=email"), visit("?utm_source=newsletter", 12)]),
      make("unknown-shown", "Another week", [{ address: `${where}?page=${a}`, paid: b }, { address: `${where}?utm_medium=email`, paid: a }, { address: `${where}?utm_source=news${a}`, paid: 1 }], true),
      make("figures", "Many visits, few orders", [visit("?utm_source=creator"), visit("?utm_source=creator"), visit("?utm_source=creator", 24), visit("?utm_source=partner", 64)]),
      make("figures", "The same sales", [visit("?utm_source=creator", 24), visit("?utm_source=creator"), visit("?utm_source=partner", 24), visit("?utm_source=paper"), visit("?utm_source=paper"), visit("?utm_source=radio")]),
      make("figures", "Other sales", [{ address: `${where}?utm_source=first`, paid: a }, { address: `${where}?utm_source=second`, paid: b }, { address: `${where}?utm_source=first`, paid: 0 }, { address: `${where}?utm_source=second`, paid: 9 }], true),
    ];
  },
};

export const MEASURE_ITEMS = Object.freeze([events, consent, form, purposes, funnel, split, report, links, visitsFrom].map((item, index) => Object.freeze({ ...item, version: 1, number: index + 1, module: 8 })));
