// ATLAS Module 4 — Forms and interactive apps (atlas-forms-curriculum@1).
//
// Each work item holds its page (a validated tree), its texts and a reference
// model written here, on the Academy side. The model predicts what the page
// must show after every user action. The Runner receives the page, the code and
// the actions only: never an expected value, a check or a score.
//
// PUBLISHED CONTENT IS FROZEN. Attempts store the seed and what was observed,
// and are graded again from this file. Changing a page, a rule, a scenario or a
// generator requires a new item version with the old definition kept
// (forms.test.mjs pins a fingerprint of every version).
import { FORMS_LIMITS, formsHasKeys, sanitizeFormValue } from "./forms-protocol.mjs";
import { button, checkbox, choice, click, enter, field, line, page, pick, status, type } from "./forms-page.mjs";
import { LIST_ITEMS, LIST_POLICY, LIST_SKILLS } from "./lists-curriculum.mjs";
import { ACCESS_ITEMS, ACCESS_POLICY, ACCESS_SKILLS } from "./access-curriculum.mjs";
import { CASE_ITEMS, CASE_POLICY, CASE_SKILLS } from "./case-curriculum.mjs";
import { DEBUG_ITEMS, DEBUG_POLICY, DEBUG_SKILLS } from "./debug-curriculum.mjs";
import { PAGE_ITEMS, PAGE_POLICY, PAGE_SKILLS } from "./page-curriculum.mjs";
import { readPage, readThemes } from "./page-engine.mjs";
import { GIT_ITEMS, GIT_POLICY, GIT_SKILLS, playGit } from "./git-curriculum.mjs";
import { FIRST_ITEMS, FIRST_POLICY, FIRST_SKILLS } from "./first-curriculum.mjs";
import { START_ITEMS, START_POLICY, START_SKILLS } from "./start-curriculum.mjs";
import { STEPS_ITEMS, STEPS_POLICY, STEPS_SKILLS } from "./steps-curriculum.mjs";
import { MEASURE_ITEMS, MEASURE_POLICY, MEASURE_SKILLS } from "./measure-curriculum.mjs";
import { SERVER_ITEMS, SERVER_POLICY, SERVER_SKILLS } from "./server-curriculum.mjs";
import { QUALITY_ITEMS, QUALITY_POLICY, QUALITY_SKILLS } from "./quality-curriculum.mjs";

export const FORMS_CURRICULUM_CONTRACT = "atlas-forms-curriculum@1";
export const FORMS_POLICY = "atlas-forms-durable@1";
export const FORMS_MODULE_VERSION = 1;

export const FORMS_SKILLS = Object.freeze({
  "web.forms-read.apply": "Read form values when they are submitted",
  "web.forms-validate.apply": "Validate input and accept only complete data",
  "web.forms-errors.apply": "Show useful, accessible errors next to the right field",
  "web.forms-state.apply": "Keep a page in step with the state of its form",
  "web.forms-submit.apply": "Control submission: once, on purpose, and reversible",
  "web.forms-debug.apply": "Find and fix the bugs of a form workflow",
});

const DELIVERY = [["standard", "Standard (€5)"], ["express", "Express (€12)"], ["pickup", "Pick up in store (free)"]];
const DELIVERY_PRICE = { standard: 5, express: 12, pickup: 0 };
const UNIT_PRICE = 24;
const GIFT_PRICE = 3;

// ---- Rules shared by the reference models -------------------------------

const isEmail = (value) => {
  const text = value.trim();
  const at = text.indexOf("@");
  const dot = text.lastIndexOf(".");
  return at > 0 && at === text.lastIndexOf("@") && !text.includes(" ") && dot > at + 1 && dot < text.length - 1;
};
const wholeQuantity = (value) => (value !== "" && Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 10 ? Number(value) : null);
const orderTotal = (w) => {
  const quantity = wholeQuantity(w["quantity.value"]);
  return quantity === null ? null : quantity * UNIT_PRICE + DELIVERY_PRICE[w["delivery.value"]] + (w["gift.checked"] ? GIFT_PRICE : 0);
};
const EMAIL_ERROR = "Enter an email like name@example.com.";

// ---- Work items ---------------------------------------------------------
// model.load(w) runs once, model.on(event, w) after every action that reaches
// the page. `w` maps "id" to a text and "id.property" to a value.

const reading = {
  id: "atlas.forms-reading",
  kind: "activity",
  title: "Read a form when it is sent",
  summary: "Stop the page from reloading and use what the customer typed.",
  skills: ["web.forms-read.apply"],
  document: page("Harbor & Pine news", "signup", [
    field("Your name", "name", { type: "text" }),
    field("Your email", "email", { type: "email" }),
    button("join", "Join the list"),
  ], [status("confirmation", "Nothing sent yet.")]),
  concept: [
    "When a customer sends a form, the browser fires a submit event on the form, then reloads the page. event.preventDefault() keeps the page open, so your code can answer.",
    "A field's text is in its value property, and it is always a string. Read it inside the handler: a value read when the page loads is the empty text from before the customer typed.",
  ],
  example: 'const form = document.querySelector("#search");\nconst word = document.querySelector("#word");\n\nform.addEventListener("submit", function (event) {\n  event.preventDefault();\n  console.log("Searching for " + word.value);\n});',
  brief: "The Harbor & Pine shop wants to thank customers who join its news list, without reloading the page.",
  tasks: [
    "Listen for the submit event of #signup and keep the page open.",
    'Write in #confirmation: Thank you, NAME. News will go to EMAIL.',
    "Use the values present at the moment of sending, every time the form is sent.",
  ],
  starter: 'const form = document.querySelector("#signup");\nconst nameField = document.querySelector("#name");\nconst emailField = document.querySelector("#email");\nconst confirmation = document.querySelector("#confirmation");\n\n// Listen for the submit event here.\n',
  solution: 'const form = document.querySelector("#signup");\nconst nameField = document.querySelector("#name");\nconst emailField = document.querySelector("#email");\nconst confirmation = document.querySelector("#confirmation");\n\nform.addEventListener("submit", function (event) {\n  event.preventDefault();\n  confirmation.textContent = "Thank you, " + nameField.value + ". News will go to " + emailField.value + ".";\n});\n',
  solutionNote: "preventDefault() comes first, so the page stays open even if a later line fails. The two values are read inside the handler, which is why a second send uses the new text.",
  hints: [
    'Start with form.addEventListener("submit", function (event) { ... }).',
    "The first line of the handler is event.preventDefault(); with the parentheses.",
    'Build the sentence with + : "Thank you, " + nameField.value + ". News will go to " + emailField.value + "."',
  ],
  checks: { "page-stays": "The page stays open and answers", "latest-values": "Every send uses the latest values" },
  skillChecks: { "web.forms-read.apply": ["page-stays", "latest-values"] },
  model: {
    on(event, w) {
      if (event.type === "submit") w.confirmation = `Thank you, ${w["name.value"]}. News will go to ${w["email.value"]}.`;
    },
  },
  scenarios(r) {
    const see = ["confirmation"];
    const [a, b] = r.people(2);
    return [
      { check: "page-stays", label: "Send with the button", see, actions: [type("name", "Ada"), type("email", "ada@example.com"), click("join")] },
      { check: "page-stays", label: "Send with the Enter key", see, actions: [type("name", "Noor"), type("email", "noor@example.com"), enter("signup")] },
      { check: "latest-values", label: "Correct the name, then send again", see, actions: [type("name", "Leo"), type("email", "leo@example.com"), click("join"), type("name", "Léo"), click("join")] },
      { check: "latest-values", label: "Two different customers", generated: true, see, actions: [type("name", a.name), type("email", a.email), click("join"), type("name", b.name), type("email", b.email), enter("signup")] },
    ];
  },
};

const validating = {
  id: "atlas.forms-validating",
  kind: "activity",
  title: "Check the answers before accepting them",
  summary: "Refuse an incomplete form and say what is missing.",
  skills: ["web.forms-validate.apply"],
  document: page("Harbor & Pine news", "signup", [
    field("Your name", "name", { type: "text" }, "name-error"),
    field("Your email", "email", { type: "email" }, "email-error"),
    button("join", "Join the list"),
  ], [status("confirmation", "Not on the list yet.")]),
  concept: [
    "Never trust that a form is complete. Check every answer when the form is sent, and accept it only if all of them are good.",
    'A name made of spaces looks filled but is empty: text.trim() removes the spaces around it. text.indexOf("@") gives a position, or -1 when the character is absent.',
    "An error that stays on screen after the customer fixed it is wrong too. Decide every message again on each send: either the error text, or an empty text.",
  ],
  example: 'const age = document.querySelector("#age");\nconst ageError = document.querySelector("#age-error");\n\nfunction checkAge() {\n  const valid = age.value.trim() !== "";\n  ageError.textContent = valid ? "" : "Enter your age.";\n  return valid;\n}',
  brief: "Some customers send the form with an empty name or half an email. The list must accept complete answers only.",
  tasks: [
    "On submit, keep the page open and check both fields.",
    "If the name is empty or only spaces, write in #name-error: Enter your name.",
    `If the email is not valid, write in #email-error: ${EMAIL_ERROR} A valid email here has no space, one @ with something before it, and a dot after the @ with something on both sides of it.`,
    "If a field is correct, its error text is empty.",
    "If both are correct, write in #confirmation: Welcome, NAME. (without the spaces around the name). Otherwise write: Check your answers.",
  ],
  starter: 'const form = document.querySelector("#signup");\nconst nameField = document.querySelector("#name");\nconst emailField = document.querySelector("#email");\nconst nameError = document.querySelector("#name-error");\nconst emailError = document.querySelector("#email-error");\nconst confirmation = document.querySelector("#confirmation");\n\nfunction isEmail(text) {\n  // Return true only for a valid email.\n  return true;\n}\n\nform.addEventListener("submit", function (event) {\n  event.preventDefault();\n  // Check both fields, then write the three messages.\n});\n',
  solution: 'const form = document.querySelector("#signup");\nconst nameField = document.querySelector("#name");\nconst emailField = document.querySelector("#email");\nconst nameError = document.querySelector("#name-error");\nconst emailError = document.querySelector("#email-error");\nconst confirmation = document.querySelector("#confirmation");\n\nfunction isEmail(text) {\n  const at = text.indexOf("@");\n  const dot = text.lastIndexOf(".");\n  const oneAt = at > 0 && at === text.lastIndexOf("@");\n  return oneAt && text.indexOf(" ") === -1 && dot > at + 1 && dot < text.length - 1;\n}\n\nform.addEventListener("submit", function (event) {\n  event.preventDefault();\n  const customer = nameField.value.trim();\n  const nameOk = customer !== "";\n  const emailOk = isEmail(emailField.value.trim());\n  nameError.textContent = nameOk ? "" : "Enter your name.";\n  emailError.textContent = emailOk ? "" : "Enter an email like name@example.com.";\n  confirmation.textContent = nameOk && emailOk ? "Welcome, " + customer + "." : "Check your answers.";\n});\n',
  solutionNote: "Both fields are checked before anything is written, so the customer sees every problem at once. Each message is always rewritten, so a fixed field loses its error.",
  hints: [
    'Compute two booleans first, for example const nameOk = nameField.value.trim() !== "";',
    'For the email, compare positions: const at = text.indexOf("@"); const dot = text.lastIndexOf(".");',
    'Write each error every time: nameError.textContent = nameOk ? "" : "Enter your name.";',
  ],
  checks: { "empty-refused": "Empty answers are refused", "email-checked": "The email format is checked", "fixed-accepted": "Corrected answers are accepted" },
  skillChecks: { "web.forms-validate.apply": ["empty-refused", "email-checked", "fixed-accepted"] },
  model: {
    on(event, w) {
      if (event.type !== "submit") return;
      const name = w["name.value"].trim();
      const email = isEmail(w["email.value"]);
      w["name-error"] = name ? "" : "Enter your name.";
      w["email-error"] = email ? "" : EMAIL_ERROR;
      w.confirmation = name && email ? `Welcome, ${name}.` : "Check your answers.";
    },
  },
  scenarios(r) {
    const see = ["name-error", "email-error", "confirmation"];
    const [a] = r.people(1);
    const wrong = r.pick([a.email.replace("@", ""), a.email.replace(".com", ""), "@example.com", a.name.toLowerCase() + "@", a.name.toLowerCase() + "@.com"]);
    return [
      { check: "empty-refused", label: "Send an empty form", see, actions: [click("join")] },
      { check: "empty-refused", label: "A name made of spaces", see, actions: [type("name", "   "), type("email", "ada@example.com"), click("join")] },
      { check: "email-checked", label: "An email without @", see, actions: [type("name", "Ada"), type("email", "ada.example.com"), click("join")] },
      { check: "email-checked", label: "An email without a dot", see, actions: [type("name", "Ada"), type("email", "ada@example"), click("join")] },
      { check: "email-checked", label: "Five more wrong emails", see: ["email-error", "confirmation"], actions: [type("name", "Ada"), ...["ada lovelace@example.com", "@example.com", "ada@@example.com", "ada@.com", "ada@example."].flatMap((v) => [type("email", v), enter("signup")])] },
      { check: "email-checked", label: "Another wrong email", generated: true, see, actions: [type("name", a.name), type("email", wrong), enter("signup")] },
      { check: "fixed-accepted", label: "Refused, corrected, then accepted", see, actions: [type("email", "noor@"), click("join"), type("name", " Noor "), type("email", "noor@example.com"), click("join")] },
      { check: "fixed-accepted", label: "Another customer is accepted", generated: true, see, actions: [type("name", a.name), type("email", a.email), click("join")] },
    ];
  },
};

const errors = {
  id: "atlas.forms-errors",
  kind: "activity",
  title: "Make errors easy to find and fix",
  summary: "Mark the right field, move the customer to it, and clear the error on edit.",
  skills: ["web.forms-errors.apply"],
  document: page("Delivery address", "delivery", [
    field("Street", "street", { type: "text" }, "street-error"),
    field("City", "city", { type: "text" }, "city-error"),
    button("save", "Save address"),
  ], [status("result", "No address saved.")]),
  concept: [
    'Red alone is not enough: some customers do not see it, some listen to the page. setAttribute("aria-invalid", "true") tells a screen reader that this field has a problem. The page already links each field to its message.',
    "field.focus() puts the cursor in a field. Moving to the first wrong field saves the customer from searching for it.",
    "The input event fires on every keystroke. Use it to remove the error as soon as the customer starts fixing it.",
  ],
  example: 'phone.setAttribute("aria-invalid", "true");\nphone.classList.add("field-error");\nphoneError.textContent = "Enter your phone number.";\nphone.focus();\n\nphone.addEventListener("input", function () {\n  phone.removeAttribute("aria-invalid");\n  phone.classList.remove("field-error");\n  phoneError.textContent = "";\n});',
  brief: "Customers abandon the address form because they cannot tell which field is wrong. Make each error visible, announced and quick to fix.",
  tasks: [
    "On submit, keep the page open. A field is wrong when it is empty or only spaces.",
    "For each wrong field: write its error (Enter your street. / Enter your city.), set aria-invalid to true, and add the class field-error to the field.",
    "Put the focus on the first wrong field, from top to bottom.",
    "When the customer types in a field, remove that field's error text, class and aria-invalid at once.",
    "When both are correct, write in #result: Address saved. Otherwise leave #result unchanged.",
  ],
  starter: 'const form = document.querySelector("#delivery");\nconst street = document.querySelector("#street");\nconst streetError = document.querySelector("#street-error");\nconst city = document.querySelector("#city");\nconst cityError = document.querySelector("#city-error");\nconst result = document.querySelector("#result");\n\nfunction showError(field, message, text) {\n  // Text, class and aria-invalid.\n}\n\nfunction clearError(field, message) {\n  // The opposite of showError.\n}\n',
  solution: 'const form = document.querySelector("#delivery");\nconst street = document.querySelector("#street");\nconst streetError = document.querySelector("#street-error");\nconst city = document.querySelector("#city");\nconst cityError = document.querySelector("#city-error");\nconst result = document.querySelector("#result");\n\nfunction showError(field, message, text) {\n  message.textContent = text;\n  field.classList.add("field-error");\n  field.setAttribute("aria-invalid", "true");\n}\n\nfunction clearError(field, message) {\n  message.textContent = "";\n  field.classList.remove("field-error");\n  field.removeAttribute("aria-invalid");\n}\n\nstreet.addEventListener("input", function () {\n  clearError(street, streetError);\n});\ncity.addEventListener("input", function () {\n  clearError(city, cityError);\n});\n\nform.addEventListener("submit", function (event) {\n  event.preventDefault();\n  const streetOk = street.value.trim() !== "";\n  const cityOk = city.value.trim() !== "";\n  if (!cityOk) {\n    showError(city, cityError, "Enter your city.");\n    city.focus();\n  }\n  if (!streetOk) {\n    showError(street, streetError, "Enter your street.");\n    street.focus();\n  }\n  if (streetOk && cityOk) {\n    result.textContent = "Address saved.";\n  }\n});\n',
  solutionNote: "showError and clearError change the same three things, so no half-removed error can stay behind. Street is handled last, so it keeps the focus when both fields are wrong.",
  hints: [
    "Write showError and clearError first: each one changes the text, the class and aria-invalid.",
    'Clear on edit with street.addEventListener("input", function () { clearError(street, streetError); });',
    "If both fields are wrong, the last focus() call wins. Call it for the street last, or only once.",
  ],
  checks: { "errors-marked": "Each wrong field is marked", "focus-first": "The focus goes to the first wrong field", "clears-on-edit": "Errors disappear while fixing" },
  skillChecks: { "web.forms-errors.apply": ["errors-marked", "focus-first", "clears-on-edit"] },
  model: {
    on(event, w) {
      const mark = (id, text) => { w[`${id}-error`] = text; w[`${id}.invalid`] = Boolean(text); w[`${id}.class.field-error`] = Boolean(text); };
      if (event.type === "edit") return mark(event.target, "");
      if (event.type !== "submit") return;
      const wrong = ["street", "city"].filter((id) => !w[`${id}.value`].trim());
      for (const id of wrong) mark(id, `Enter your ${id}.`);
      if (!wrong.length) w.result = "Address saved.";
      for (const id of ["street", "city"]) if (wrong.length) w[`${id}.focused`] = id === wrong[0];
    },
  },
  scenarios(r) {
    const marks = ["street-error", "street.invalid", "street.class.field-error", "city-error", "city.invalid", "city.class.field-error"];
    const focus = ["street.focused", "city.focused"];
    const [a] = r.addresses(1);
    const first = r.pick(["street", "city"]);
    const other = first === "street" ? "city" : "street";
    return [
      { check: "errors-marked", label: "Both fields empty", see: marks, actions: [click("save")] },
      { check: "errors-marked", label: "Only the city is missing", see: [...marks, "result"], actions: [type("street", "4 Quay Road"), click("save")] },
      { check: "focus-first", label: "Both wrong: focus on the street", see: focus, actions: [click("save")] },
      { check: "focus-first", label: "Street correct: focus on the city", see: focus, actions: [type("street", "4 Quay Road"), type("city", "  "), enter("delivery")] },
      { check: "clears-on-edit", label: "Fix one field at a time", see: marks, actions: [click("save"), type("street", "4"), type("city", "B")] },
      { check: "clears-on-edit", label: "Refused, fixed, then saved", generated: true, see: [...marks, "result"], actions: [type(first, a[first]), click("save"), type(other, a[other]), click("save")] },
    ];
  },
};

const state = {
  id: "atlas.forms-state",
  kind: "activity",
  title: "Keep the total and the button up to date",
  summary: "Recompute the page from the form each time something changes.",
  skills: ["web.forms-state.apply"],
  document: page("Oak lamp, €24", "order", [
    field("Quantity (1 to 10)", "quantity", { type: "number", value: "1", min: "1", max: "10" }),
    choice("Delivery", "delivery", DELIVERY),
    checkbox("Gift wrap (€3)", "gift"),
    checkbox("I accept the terms of sale", "terms"),
    button("pay", "Place order"),
  ], [line("total", "Total: …")]),
  concept: [
    "The form is the state: quantity, delivery, options. Everything else on the page (total, button) is computed from it. Write one update() function that recomputes all of it, and call it after every change and once at the start.",
    'A number field still gives a string: "2" + 1 is "21". Convert with Number(field.value) before calculating. A checkbox has no useful value: read checkbox.checked, which is true or false.',
    "Text and number fields fire input while the customer types. Lists and checkboxes fire change.",
  ],
  example: 'function update() {\n  const seats = Number(seatsField.value);\n  price.textContent = "Price: €" + seats * 15;\n  book.disabled = seats < 1;\n}\n\nseatsField.addEventListener("input", update);\nupdate();',
  brief: "On the lamp page, the total must always match the form, and an order must be impossible while something is missing.",
  tasks: [
    "Write in #total: Total: €AMOUNT. One lamp costs €24. Delivery costs €5 (standard), €12 (express) or nothing (pickup). Gift wrap costs €3.",
    "If the quantity is not a whole number from 1 to 10, write: Total: check the quantity.",
    "Disable #pay unless the quantity is valid and the terms are accepted.",
    "All of this is correct when the page opens and after every change.",
  ],
  starter: 'const quantity = document.querySelector("#quantity");\nconst delivery = document.querySelector("#delivery");\nconst gift = document.querySelector("#gift");\nconst terms = document.querySelector("#terms");\nconst total = document.querySelector("#total");\nconst pay = document.querySelector("#pay");\n\nfunction update() {\n  // 1. Read the form. 2. Compute. 3. Write the total and the button state.\n}\n\nupdate();\n',
  solution: 'const quantity = document.querySelector("#quantity");\nconst delivery = document.querySelector("#delivery");\nconst gift = document.querySelector("#gift");\nconst terms = document.querySelector("#terms");\nconst total = document.querySelector("#total");\nconst pay = document.querySelector("#pay");\nconst deliveryPrices = { standard: 5, express: 12, pickup: 0 };\n\nfunction update() {\n  const count = Number(quantity.value);\n  const valid = count >= 1 && count <= 10 && count % 1 === 0;\n  if (valid) {\n    let amount = count * 24 + deliveryPrices[delivery.value];\n    if (gift.checked) {\n      amount = amount + 3;\n    }\n    total.textContent = "Total: €" + amount;\n  } else {\n    total.textContent = "Total: check the quantity";\n  }\n  pay.disabled = !(valid && terms.checked);\n}\n\nquantity.addEventListener("input", update);\ndelivery.addEventListener("change", update);\ngift.addEventListener("change", update);\nterms.addEventListener("change", update);\nupdate();\n',
  solutionNote: "update() never adds to an old total: it starts again from the form. That is why unticking the gift box or going back to one lamp needs no extra code.",
  hints: [
    'Start update() with const count = Number(quantity.value); and test it: count >= 1 && count <= 10 && count % 1 === 0.',
    "Keep the prices in an object: const deliveryPrices = { standard: 5, express: 12, pickup: 0 }; then deliveryPrices[delivery.value].",
    "pay.disabled = !(valid && terms.checked); and the same update function listens to the four fields.",
  ],
  checks: { "total-follows": "The total follows the form", "quantity-guard": "A wrong quantity gives no total", "button-guard": "The button opens only when everything is ready" },
  skillChecks: { "web.forms-state.apply": ["total-follows", "quantity-guard", "button-guard"] },
  model: {
    load(w) { this.on({}, w); },
    on(_event, w) {
      const total = orderTotal(w);
      w.total = total === null ? "Total: check the quantity" : `Total: €${total}`;
      w["pay.disabled"] = total === null || !w["terms.checked"];
    },
  },
  scenarios(r) {
    const n = r.int(3, 10);
    const way = r.pick(["express", "pickup"]);
    const bad = r.pick(["0", "11", "", "2.5", "-3"]);
    return [
      { check: "total-follows", label: "Change the quantity and the delivery", see: ["total"], actions: [type("quantity", "3"), pick("delivery", "express"), pick("delivery", "pickup")] },
      { check: "total-follows", label: "Tick and untick gift wrap", see: ["total"], actions: [pick("gift", true), type("quantity", "2"), pick("gift", false)] },
      { check: "total-follows", label: "Another order", generated: true, see: ["total"], actions: [pick("delivery", way), pick("gift", true), type("quantity", String(n))] },
      { check: "quantity-guard", label: "Zero, then a correct quantity", see: ["total", "pay.disabled"], actions: [pick("terms", true), type("quantity", "0"), type("quantity", "4")] },
      { check: "quantity-guard", label: "The limits: 1, 10, 11 and a half lamp", see: ["total", "pay.disabled"], actions: [pick("terms", true), type("quantity", "10"), type("quantity", "11"), type("quantity", "1"), type("quantity", "2.5")] },
      { check: "quantity-guard", label: "Another wrong quantity", generated: true, see: ["total", "pay.disabled"], actions: [pick("terms", true), type("quantity", bad), type("quantity", String(n))] },
      { check: "button-guard", label: "Change the terms, then the quantity", see: ["pay.disabled"], actions: [pick("terms", true), pick("terms", false), pick("terms", true), type("quantity", "0"), type("quantity", "2")] },
    ];
  },
};

const submission = {
  id: "atlas.forms-submission",
  kind: "activity",
  title: "Send once, then allow changes",
  summary: "Move the form between editing and sent, without a double order.",
  skills: ["web.forms-submit.apply"],
  document: page("Ask the workshop", "request", [
    field("Your question", "message", { type: "text" }),
    button("send", "Send question"),
    button("edit", "Change my question", { type: "button", disabled: "" }),
  ], [status("status", "Not sent."), line("count", "Questions sent: 0")]),
  concept: [
    "Impatient customers click twice. After an accepted send, disable the button: the browser then ignores the second click, and the Enter key too.",
    "This form has two states: editing and sent. Each control is either usable or not in each state. Write one function that applies a state, and no control can be forgotten.",
    'A button with type="button" never sends the form: it only fires click.',
  ],
  example: 'function setSent(sent) {\n  comment.disabled = sent;\n  post.disabled = sent;\n  change.disabled = !sent;\n}',
  brief: "The workshop receives the same question two or three times. A question must be sent once, and the customer must be able to change it and send it again.",
  tasks: [
    "On submit, keep the page open. If the question is empty or only spaces, write in #status: Write your question first. and send nothing.",
    "Otherwise write in #status: Sent: QUESTION (without the spaces around it), add 1 to #count (Questions sent: 1), disable #message and #send, and enable #edit.",
    "When #edit is clicked: enable #message and #send, disable #edit, write in #status: Editing. and put the focus in #message.",
  ],
  starter: 'const form = document.querySelector("#request");\nconst message = document.querySelector("#message");\nconst send = document.querySelector("#send");\nconst edit = document.querySelector("#edit");\nconst status = document.querySelector("#status");\nconst count = document.querySelector("#count");\nlet sentCount = 0;\n\nfunction setSent(sent) {\n  // Enable or disable the three controls.\n}\n',
  solution: 'const form = document.querySelector("#request");\nconst message = document.querySelector("#message");\nconst send = document.querySelector("#send");\nconst edit = document.querySelector("#edit");\nconst status = document.querySelector("#status");\nconst count = document.querySelector("#count");\nlet sentCount = 0;\n\nfunction setSent(sent) {\n  message.disabled = sent;\n  send.disabled = sent;\n  edit.disabled = !sent;\n}\n\nform.addEventListener("submit", function (event) {\n  event.preventDefault();\n  const question = message.value.trim();\n  if (question === "") {\n    status.textContent = "Write your question first.";\n    return;\n  }\n  sentCount = sentCount + 1;\n  status.textContent = "Sent: " + question;\n  count.textContent = "Questions sent: " + sentCount;\n  setSent(true);\n});\n\nedit.addEventListener("click", function () {\n  setSent(false);\n  status.textContent = "Editing.";\n  message.focus();\n});\n',
  solutionNote: "The number of questions lives in a variable, not in the text of the page: the text is only how it is shown. setSent() is the single place that decides which controls work.",
  hints: [
    "In the submit handler, treat the empty question first and leave with return.",
    'Keep the number in a variable: sentCount = sentCount + 1; then count.textContent = "Questions sent: " + sentCount;',
    "In the edit handler, enable the field before calling message.focus(): a disabled field cannot take the focus.",
  ],
  checks: { "sent-once": "One question is sent once", "edit-again": "The question can be changed and sent again", "empty-refused": "An empty question is not sent" },
  skillChecks: { "web.forms-submit.apply": ["sent-once", "edit-again", "empty-refused"] },
  model: {
    load(w) { w.sent = 0; },
    on(event, w) {
      const set = (sent) => { w["message.disabled"] = sent; w["send.disabled"] = sent; w["edit.disabled"] = !sent; };
      if (event.type === "submit") {
        const question = w["message.value"].trim();
        if (!question) { w.status = "Write your question first."; return; }
        w.sent += 1;
        w.status = `Sent: ${question}`;
        w.count = `Questions sent: ${w.sent}`;
        set(true);
      } else if (event.type === "click" && event.target === "edit") {
        set(false);
        w.status = "Editing.";
        w["message.focused"] = true;
      }
    },
  },
  scenarios(r) {
    const controls = ["message.disabled", "send.disabled", "edit.disabled"];
    const [q, q2] = r.questions(2);
    return [
      { check: "sent-once", label: "Click twice", see: ["status", "count", ...controls], actions: [type("message", "Do you repair lamps?"), click("send"), click("send")] },
      { check: "sent-once", label: "Click, then press Enter", generated: true, see: ["status", "count"], actions: [type("message", q), click("send"), enter("request")] },
      { check: "edit-again", label: "Change and send again", see: ["status", "count", ...controls], actions: [type("message", "Is oak in stock?"), click("send"), click("edit"), type("message", "Is pine in stock?"), click("send")] },
      { check: "edit-again", label: "The cursor returns to the question", see: ["message.focused", "status"], actions: [type("message", q2), click("send"), click("edit")] },
      { check: "empty-refused", label: "Only spaces, then a real question", see: ["status", "count", "send.disabled"], actions: [type("message", "   "), click("send"), type("message", q), click("send")] },
    ];
  },
};

const debugging = {
  id: "atlas.forms-debugging",
  kind: "activity",
  title: "Repair a basket form",
  summary: "Three bugs, one form: find them by watching what the page does.",
  skills: ["web.forms-debug.apply"],
  document: page("Pine shelf", "basket-form", [
    field("Quantity", "quantity", { type: "number", value: "1", min: "1" }, "quantity-error"),
    button("add", "Add to basket"),
  ], [status("basket", "Basket: 0")]),
  concept: [
    "Reproduce the problem before changing the code. Use the form as a customer would, note what you expected and what happened, then look for the line responsible.",
    'console.log(typeof x, x) shows both the type and the value. Many form bugs are a string where you expected a number, or a value read too early.',
    "Fix one bug, run again, and only then look for the next one.",
  ],
  example: 'console.log(typeof field.value, field.value);\n// string 2',
  brief: "A colleague wrote this basket form in a hurry. Customers say that the page reloads, that the numbers are strange and that the quantity they type is ignored.",
  tasks: [
    "The page stays open when the form is sent.",
    "Each send adds the quantity typed at that moment: 2 then 3 gives Basket: 5.",
    "An empty quantity, or less than 1, writes in #quantity-error: Enter 1 or more. and leaves the basket unchanged. A correct send empties the error.",
  ],
  starter: 'const form = document.querySelector("#basket-form");\nconst quantity = document.querySelector("#quantity");\nconst error = document.querySelector("#quantity-error");\nconst basket = document.querySelector("#basket");\nconst typed = quantity.value;\nlet items = 0;\n\nform.addEventListener("submit", function (event) {\n  event.preventDefault;\n  if (typed < 1) {\n    error.textContent = "Enter 1 or more.";\n    return;\n  }\n  items = items + typed;\n  basket.textContent = "Basket: " + items;\n});\n',
  solution: 'const form = document.querySelector("#basket-form");\nconst quantity = document.querySelector("#quantity");\nconst error = document.querySelector("#quantity-error");\nconst basket = document.querySelector("#basket");\nlet items = 0;\n\nform.addEventListener("submit", function (event) {\n  event.preventDefault();\n  const typed = Number(quantity.value);\n  if (typed < 1) {\n    error.textContent = "Enter 1 or more.";\n    return;\n  }\n  error.textContent = "";\n  items = items + typed;\n  basket.textContent = "Basket: " + items;\n});\n',
  solutionNote: "event.preventDefault without parentheses names the function but does not call it. The quantity was read once, when the page opened. And items + typed joined texts until Number() was added. The old error also had to be emptied.",
  hints: [
    "Send the form: the page reloads although preventDefault is there. Compare that line with your earlier exercises, character by character.",
    "When does const typed = quantity.value; run: when the page opens, or when the form is sent?",
    'Add console.log(typeof typed, typed); in the handler. Then remember what "0" + "1" gives.',
  ],
  checks: { "page-stays": "The page stays open", "adds-numbers": "Quantities are added as numbers", "error-handled": "A wrong quantity is refused, then forgotten" },
  skillChecks: { "web.forms-debug.apply": ["page-stays", "adds-numbers", "error-handled"] },
  model: {
    load(w) { w.items = 0; },
    on(event, w) {
      if (event.type !== "submit") return;
      const typed = Number(w["quantity.value"]);
      w["quantity-error"] = typed < 1 ? "Enter 1 or more." : "";
      if (typed >= 1) { w.items += typed; w.basket = `Basket: ${w.items}`; }
    },
  },
  scenarios(r) {
    const a = r.int(2, 9), b = r.int(2, 9);
    const see = ["basket", "quantity-error"];
    return [
      { check: "page-stays", label: "Add one shelf", see, actions: [click("add")] },
      { check: "adds-numbers", label: "Two, then three shelves", see, actions: [type("quantity", "2"), click("add"), type("quantity", "3"), click("add")] },
      { check: "adds-numbers", label: "Other quantities", generated: true, see, actions: [type("quantity", String(a)), click("add"), type("quantity", String(b)), enter("basket-form")] },
      { check: "error-handled", label: "Zero, then a correct quantity", see, actions: [type("quantity", "0"), click("add"), type("quantity", String(a)), click("add")] },
      { check: "error-handled", label: "An empty quantity", see, actions: [type("quantity", ""), click("add")] },
    ];
  },
};

const FIELD_ERRORS = { name: "Enter your name.", email: EMAIL_ERROR, address: "Enter your address." };

const checkout = {
  id: "atlas.forms-checkout",
  kind: "project",
  title: "Harbor & Pine checkout",
  summary: "A complete checkout: live total, conditional address, errors and one confirmed order.",
  skills: ["web.forms-read.apply", "web.forms-validate.apply", "web.forms-errors.apply", "web.forms-state.apply", "web.forms-submit.apply"],
  document: page("Checkout: oak lamp, €24", "checkout", [
    field("Your name", "name", { type: "text" }, "name-error"),
    field("Your email", "email", { type: "email" }, "email-error"),
    field("Quantity (1 to 10)", "quantity", { type: "number", value: "1", min: "1", max: "10" }),
    choice("Delivery", "delivery", DELIVERY),
    field("Delivery address", "address", { type: "text" }, "address-error"),
    checkbox("Gift wrap (€3)", "gift"),
    line("total", "Total: …"),
    button("pay", "Place order"),
  ], [status("status", "Your order is not placed yet.")]),
  concept: [
    "This project joins everything: state, validation, errors and submission. Build it in that order and run it after each step.",
    "Fictional shop, fictional customers: nothing is sent or paid, and no real data is needed.",
  ],
  example: "// A plan that works:\n// 1. update(): total, address field, button\n// 2. check one field: showError / clearError\n// 3. submit: check all, focus the first error, or confirm",
  brief: "Build the checkout page of the Harbor & Pine shop. You choose how to organise the code.",
  tasks: [
    "Total: same prices as before (lamp €24, standard €5, express €12, pickup free, gift wrap €3). Write Total: €AMOUNT, or Total: check the quantity when the quantity is not a whole number from 1 to 10. Correct when the page opens and after every change.",
    "Disable #pay while the quantity is wrong.",
    "Address: disable #address when the delivery is pickup, and enable it otherwise.",
    `Submit: keep the page open and check the name (not empty), the email (same rule as before) and, unless it is a pickup, the address (not empty). Errors: ${FIELD_ERRORS.name} / ${FIELD_ERRORS.email} / ${FIELD_ERRORS.address}`,
    "Each wrong field gets its error text and aria-invalid true. The focus goes to the first wrong field, from top to bottom. #status becomes: Fix the fields above.",
    "Typing in a field removes its own error text and aria-invalid. Choosing pickup removes the address error too.",
    "Everything correct: write in #status: Order placed for NAME: €AMOUNT (name without the spaces around it), and disable #pay for good, so the order cannot be placed twice.",
  ],
  starter: 'const form = document.querySelector("#checkout");\nconst status = document.querySelector("#status");\n\n// Your checkout starts here.\n',
  solution: 'const form = document.querySelector("#checkout");\nconst nameField = document.querySelector("#name");\nconst email = document.querySelector("#email");\nconst quantity = document.querySelector("#quantity");\nconst delivery = document.querySelector("#delivery");\nconst address = document.querySelector("#address");\nconst gift = document.querySelector("#gift");\nconst total = document.querySelector("#total");\nconst pay = document.querySelector("#pay");\nconst status = document.querySelector("#status");\nconst nameError = document.querySelector("#name-error");\nconst emailError = document.querySelector("#email-error");\nconst addressError = document.querySelector("#address-error");\nconst deliveryPrices = { standard: 5, express: 12, pickup: 0 };\nlet placed = false;\n\nfunction isEmail(text) {\n  const at = text.indexOf("@");\n  const dot = text.lastIndexOf(".");\n  const oneAt = at > 0 && at === text.lastIndexOf("@");\n  return oneAt && text.indexOf(" ") === -1 && dot > at + 1 && dot < text.length - 1;\n}\n\nfunction amount() {\n  const count = Number(quantity.value);\n  if (count < 1 || count > 10 || count % 1 !== 0) {\n    return null;\n  }\n  return count * 24 + deliveryPrices[delivery.value] + (gift.checked ? 3 : 0);\n}\n\nfunction clearError(field, message) {\n  message.textContent = "";\n  field.removeAttribute("aria-invalid");\n}\n\nfunction update() {\n  const sum = amount();\n  total.textContent = sum === null ? "Total: check the quantity" : "Total: €" + sum;\n  pay.disabled = placed || sum === null;\n  address.disabled = delivery.value === "pickup";\n  if (address.disabled) {\n    clearError(address, addressError);\n  }\n}\n\nfunction check(field, message, valid, text) {\n  if (valid) {\n    clearError(field, message);\n  } else {\n    message.textContent = text;\n    field.setAttribute("aria-invalid", "true");\n  }\n  return valid;\n}\n\nnameField.addEventListener("input", function () {\n  clearError(nameField, nameError);\n});\nemail.addEventListener("input", function () {\n  clearError(email, emailError);\n});\naddress.addEventListener("input", function () {\n  clearError(address, addressError);\n});\nquantity.addEventListener("input", update);\ndelivery.addEventListener("change", update);\ngift.addEventListener("change", update);\n\nform.addEventListener("submit", function (event) {\n  event.preventDefault();\n  const customer = nameField.value.trim();\n  const nameOk = check(nameField, nameError, customer !== "", "Enter your name.");\n  const emailOk = check(email, emailError, isEmail(email.value.trim()), "Enter an email like name@example.com.");\n  const addressOk = check(address, addressError, address.disabled || address.value.trim() !== "", "Enter your address.");\n  if (nameOk && emailOk && addressOk) {\n    placed = true;\n    status.textContent = "Order placed for " + customer + ": €" + amount();\n    update();\n    return;\n  }\n  status.textContent = "Fix the fields above.";\n  if (!nameOk) {\n    nameField.focus();\n  } else if (!emailOk) {\n    email.focus();\n  } else {\n    address.focus();\n  }\n});\n\nupdate();\n',
  solutionNote: "update() rebuilds what depends on the form, check() handles one field completely, and the submit handler only decides. The placed variable keeps the button closed even when the customer changes a field after ordering.",
  hints: [
    "Begin with the total and the button only, exactly as in activity 4. Run tests: the first check should pass before you continue.",
    "Give check(field, message, valid, text) the whole job for one field: write or clear the error, set or remove aria-invalid, and return valid.",
    "After an order, changing the quantity must not reopen the button. Keep let placed = false; and use pay.disabled = placed || sum === null;",
  ],
  checks: {
    "live-total": "The total and the button follow the form",
    "address-rule": "The address is asked only when it is needed",
    "errors-shown": "Wrong fields are explained and marked",
    "errors-cleared": "Errors disappear while fixing",
    "order-placed": "A correct order is confirmed with the right amount",
    "order-once": "The order is placed only once",
  },
  skillChecks: {
    "web.forms-read.apply": ["order-placed"],
    "web.forms-validate.apply": ["errors-shown", "address-rule", "order-placed"],
    "web.forms-errors.apply": ["errors-shown", "errors-cleared"],
    "web.forms-state.apply": ["live-total", "address-rule"],
    "web.forms-submit.apply": ["order-placed", "order-once"],
  },
  model: {
    load(w) { w.placed = false; this.refresh(w); },
    mark(w, id, text) { w[`${id}-error`] = text; w[`${id}.invalid`] = Boolean(text); },
    refresh(w) {
      const total = orderTotal(w);
      w.total = total === null ? "Total: check the quantity" : `Total: €${total}`;
      w["pay.disabled"] = w.placed || total === null;
      w["address.disabled"] = w["delivery.value"] === "pickup";
      if (w["address.disabled"]) this.mark(w, "address", "");
    },
    on(event, w) {
      const fields = ["name", "email", "address"];
      if (event.type === "edit" && fields.includes(event.target)) this.mark(w, event.target, "");
      this.refresh(w);
      if (event.type !== "submit") return;
      const valid = { name: w["name.value"].trim() !== "", email: isEmail(w["email.value"]), address: w["address.disabled"] || w["address.value"].trim() !== "" };
      const wrong = fields.filter((id) => !valid[id]);
      for (const id of fields) this.mark(w, id, valid[id] ? "" : FIELD_ERRORS[id]);
      if (wrong.length) for (const id of fields) w[`${id}.focused`] = id === wrong[0];
      w.placed = !wrong.length;
      w.status = wrong.length ? "Fix the fields above." : `Order placed for ${w["name.value"].trim()}: €${orderTotal(w)}`;
      this.refresh(w);
    },
  },
  scenarios(r) {
    const [a] = r.people(1);
    const [home] = r.addresses(1);
    const n = String(r.int(2, 10));
    const way = r.pick(["standard", "express"]);
    const errorKeys = ["name-error", "name.invalid", "email-error", "email.invalid", "address-error", "address.invalid"];
    return [
      { check: "live-total", label: "Quantity, delivery and gift wrap", see: ["total", "pay.disabled"], actions: [type("quantity", "3"), pick("delivery", "express"), pick("gift", true), type("quantity", "11"), type("quantity", "10"), type("quantity", "2.5"), type("quantity", "1"), type("quantity", "0")] },
      { check: "live-total", label: "Another basket", generated: true, see: ["total"], actions: [pick("delivery", way), type("quantity", n), pick("gift", true)] },
      { check: "address-rule", label: "Pickup, then home delivery", see: ["address.disabled", "total"], actions: [pick("delivery", "pickup"), pick("delivery", "standard")] },
      { check: "address-rule", label: "Pickup needs no address", see: ["address-error", "status"], actions: [type("name", "Ada"), type("email", "ada@example.com"), click("pay"), pick("delivery", "pickup"), click("pay")] },
      { check: "errors-shown", label: "Everything is missing", see: [...errorKeys, "status"], actions: [click("pay")] },
      { check: "errors-shown", label: "The first wrong field gets the focus", see: ["name.focused", "email.focused", "address.focused", "status"], actions: [type("name", a.name), type("email", "ada@example"), click("pay"), type("email", a.email), enter("checkout")] },
      { check: "errors-cleared", label: "Fix the fields one by one", see: errorKeys, actions: [click("pay"), type("name", "N"), type("email", "n"), type("address", "4 Quay Road")] },
      { check: "order-placed", label: "Home delivery", see: ["status", "pay.disabled"], actions: [type("name", " Noor "), type("email", "noor@example.com"), type("address", "4 Quay Road"), type("quantity", "2"), click("pay")] },
      { check: "order-placed", label: "Another customer", generated: true, see: ["status", "pay.disabled"], actions: [type("name", a.name), type("email", a.email), pick("delivery", way), type("address", home.street), type("quantity", n), pick("gift", true), enter("checkout")] },
      { check: "order-once", label: "Change the quantity after ordering", see: ["status", "pay.disabled"], actions: [type("name", "Leo"), type("email", "leo@example.com"), pick("delivery", "pickup"), click("pay"), type("quantity", "5"), click("pay")] },
    ];
  },
};

export const FORMS_ITEMS = Object.freeze([reading, validating, errors, state, submission, debugging, checkout].map((item, index) => Object.freeze({ ...item, version: 1, number: index + 1 })));
export const FORMS_ITEM_IDS = Object.freeze(FORMS_ITEMS.map((item) => item.id));

// Modules 0A, 1B, 1C, 2B and 5 to 12 share the engine below, the workspace and the storage.
export const FORMS_ALL_ITEMS = Object.freeze([...FORMS_ITEMS, ...LIST_ITEMS, ...QUALITY_ITEMS, ...SERVER_ITEMS, ...MEASURE_ITEMS, ...CASE_ITEMS, ...ACCESS_ITEMS, ...DEBUG_ITEMS, ...STEPS_ITEMS, ...PAGE_ITEMS, ...GIT_ITEMS, ...FIRST_ITEMS, ...START_ITEMS]);
export const FORMS_COURSE = Object.freeze({
  module: 4, title: "Forms and interactive apps", items: FORMS_ITEMS, skills: FORMS_SKILLS, policy: FORMS_POLICY,
  summary: "Read what a customer types, check it, explain errors and control what is sent. Ends with a complete checkout for the Harbor & Pine shop.",
});
export const LIST_COURSE = Object.freeze({
  module: 5, title: "Lists and data", items: LIST_ITEMS, skills: LIST_SKILLS, policy: LIST_POLICY,
  summary: "Build the page from data: draw lists, search, sort, and give every line its own buttons. Ends with a complete shop and its cart.",
});
export const QUALITY_COURSE = Object.freeze({
  module: 6, title: "Quality, security and speed", items: QUALITY_ITEMS, skills: QUALITY_SKILLS, policy: QUALITY_POLICY,
  summary: "Test code, refuse bad data, block dangerous links, protect customers and avoid slow work. Ends with a safe import desk.",
});
export const SERVER_COURSE = Object.freeze({
  module: 7, title: "Talk to a server", items: SERVER_ITEMS, skills: SERVER_SKILLS, policy: SERVER_POLICY,
  summary: "Wait for an answer, survive failures, send an order only once and ignore late results. Ends with a complete product page. The server is simulated.",
});
export const MEASURE_COURSE = Object.freeze({
  module: 8, title: "Measure and improve", items: MEASURE_ITEMS, skills: MEASURE_SKILLS, policy: MEASURE_POLICY,
  summary: "Record what visitors do, with their agreement, find where they leave and compare two versions. Ends with the report of an A/B test. The visitors are simulated.",
});
export const CASE_COURSE = Object.freeze({
  module: 9, title: "Case: the delivery question", items: CASE_ITEMS, skills: CASE_SKILLS, policy: CASE_POLICY,
  summary: "Two pages that help the shop's owner choose: a limit for free delivery, then a carrier. The first is the last step of a case that also uses Finance and Python. You can do them without the other steps.",
});
export const ACCESS_COURSE = Object.freeze({
  module: 10, title: "A shop everyone can use", items: ACCESS_ITEMS, skills: ACCESS_SKILLS, policy: ACCESS_POLICY,
  summary: "Make pages work with the keyboard and with a screen reader: say what is open, say what changed, and never lose the user's place. Ends with a complete shop page without a mouse.",
});
export const DEBUG_COURSE = Object.freeze({
  module: 11, title: "Debugging: from the complaint to the cause", items: DEBUG_ITEMS, skills: DEBUG_SKILLS, policy: DEBUG_POLICY,
  summary: "Start from what a customer says: make it happen, make it smaller, find the first wrong step, and repair without breaking the rest. Ends with a page, four complaints and one bug that nobody reported.",
});
// Added after Module 11, but it belongs between Modules 2 and 3: the numbers of
// the other modules are already in saved work, backups and documents.
export const STEPS_COURSE = Object.freeze({
  module: "2B", title: "Lists and objects, step by step", items: STEPS_ITEMS, skills: STEPS_SKILLS, policy: STEPS_POLICY,
  summary: "Take one item, read an object, count, find, build a new list, then filter and map. Small steps before the pages of the next modules. Ends with the accounts of a day at the shop.",
});
// Same place for Module 1B, between Modules 1 and 2. The learner writes HTML and
// CSS there: page-engine.mjs reads the page, and the Runner is not used.
export const PAGE_COURSE = Object.freeze({
  module: "1B", title: "Pictures, tables and forms", items: PAGE_ITEMS, skills: PAGE_SKILLS, policy: PAGE_POLICY,
  summary: "Show pictures that everyone can understand, build a price table, ask the right questions in a form, and show what can be clicked. Ends with a complete product page, then with the way a list of results shows a page.",
});
// Before Module 2, for someone who has never written code.
export const FIRST_COURSE = Object.freeze({
  module: "1C", title: "JavaScript: the first lines", items: FIRST_ITEMS, skills: FIRST_SKILLS, policy: FIRST_POLICY,
  summary: "Never written code? Start here: a value and its name, a calculation, a sentence, your first errors, a function, a choice. Ends with a small receipt. If you already write a little JavaScript, go to Module 2.",
});
// Before Module 0, for someone who has never written HTML. Same reader as 1B.
export const START_COURSE = Object.freeze({
  module: "0A", title: "Your first page", items: START_ITEMS, skills: START_SKILLS, policy: START_POLICY,
  summary: "Never written a web page? Start here: a title and a paragraph, tags to repair, a list, a link and a colour. Ends with a small page about a subject you choose. If you already write a little HTML, go to Module 0.",
});
export const isPageItem = (item) => item?.language === "html";
// Module 12: a list of Git commands, played in memory by git-engine.mjs.
export const GIT_COURSE = Object.freeze({
  module: 12, title: "Git: save, compare, share", items: GIT_ITEMS, skills: GIT_SKILLS, policy: GIT_POLICY,
  summary: "Keep every version of your work, find what changed, undo a mistake, work on a branch, solve a conflict and share with a team. Ends with a week at the shop. Git is simulated here: nothing leaves this page.",
});
export const isGitItem = (item) => item?.language === "git";
// Graded by rules that read the work itself, without the Runner.
export const isRuleItem = (item) => isPageItem(item) || isGitItem(item);
const moduleRank = (number) => ({ "0A": -0.5, "1B": 1.5, "1C": 1.6, "2B": 2.5 })[number] ?? number;
export const inModuleOrder = (modules) => [...modules].sort((a, b) => moduleRank(a.number) - moduleRank(b.number));
// Modules 0A and 1C are for people who begin. Someone who has already passed
// something further on is not sent back to them, unless they opened one.
export function modulesToFollow(modules) {
  const all = inModuleOrder(modules);
  return all.filter((module, i) => !["0A", "1C"].includes(module.number) || module.items.some((item) => item.passed || item.draftAt || item.attemptAt) || !all.slice(i + 1).some((later) => moduleRank(later.number) >= Math.ceil(moduleRank(module.number)) && later.items.some((item) => item.passed)));
}
export const FORMS_COURSES = Object.freeze([START_COURSE, PAGE_COURSE, FIRST_COURSE, STEPS_COURSE, FORMS_COURSE, LIST_COURSE, QUALITY_COURSE, SERVER_COURSE, MEASURE_COURSE, CASE_COURSE, ACCESS_COURSE, DEBUG_COURSE, GIT_COURSE]);
export const courseOf = (item) => FORMS_COURSES.find((course) => course.items.includes(item));

export const getFormsItem = (id, version = null) => FORMS_ALL_ITEMS.find((item) => item.id === id && (version === null || item.version === version)) ?? null;
export const formsEvaluationRef = (item) => `atlas:${item.id}@${item.version}`;

// ---- Seeded variety -----------------------------------------------------

export const isFormsSeed = (seed) => Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff;
export const newFormsSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

function random(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), s | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min, max) => min + Math.floor(next() * (max - min + 1));
  const pickOne = (list) => list[int(0, list.length - 1)];
  const some = (list, count) => {
    const rest = [...list];
    return Array.from({ length: count }, () => rest.splice(int(0, rest.length - 1), 1)[0]);
  };
  return {
    int, pick: pickOne,
    people: (count) => some(["Mina", "Theo", "Ines", "Omar", "Yuki", "Paul", "Sana", "Emil", "Rosa", "Hugo"], count).map((name) => ({ name, email: `${name.toLowerCase()}${int(1, 99)}@example.com` })),
    addresses: (count) => some(["Harbor Street", "Pine Lane", "Dock Road", "Mill Way", "Station Square"], count).map((street) => ({ street: `${int(1, 90)} ${street}`, city: pickOne(["Bergen", "Porto", "Gdansk", "Nantes"]) })),
    // Module 5. Prices are all different unless the caller changes them.
    products: (count) => {
      const prices = some(Array.from({ length: 60 }, (_, i) => i + 8), count);
      return some([["Cedar bench", "tables"], ["Birch desk", "tables"], ["Copper lamp", "lighting"], ["Paper lantern", "lighting"], ["Cork board", "storage"], ["Wine rack", "storage"], ["Walnut shelf", "storage"], ["Reading light", "lighting"], ["Side table", "tables"], ["Linen box", "storage"]], count)
        .map(([name, category], i) => ({ name, price: prices[i], category, stock: int(1, 4) }));
    },
    questions: (count) => some(["Do you ship abroad?", "Can I return a shelf?", "Is the varnish safe?", "Do you sell bulbs?", "Are you open on Sunday?"], count),
  };
}

// ---- Reference trace ----------------------------------------------------

function* walk(nodes) {
  for (const node of nodes) {
    yield node;
    if (node.children) yield* walk(node.children);
  }
}
const textOf = (node) => (node.type === "text" ? node.text : node.children.map(textOf).join(""));

// The page as the browser first shows it, in the flat form the models use.
function openPage(document) {
  const w = {};
  for (const node of walk(document.nodes)) {
    const { id } = node.attrs ?? {};
    if (!id) continue;
    w[id] = textOf(node);
    if (node.tag === "ul") w[`${id}.items`] = "";
    if (formsHasKeys(document.contract)) {
      const state = (name) => (node.attrs[name] === undefined ? null : node.attrs[name] === "true");
      Object.assign(w, { [`${id}.hidden`]: node.attrs.hidden !== undefined, [`${id}.expanded`]: state("aria-expanded"), [`${id}.selected`]: state("aria-selected"), [`${id}.pressed`]: state("aria-pressed"), [`${id}.tabindex`]: node.attrs.tabindex ?? null, [`${id}.within`]: null });
    }
    if (!["input", "select", "button"].includes(node.tag)) continue;
    w[`${id}.disabled`] = node.attrs.disabled !== undefined;
    w[`${id}.invalid`] = false;
    if (node.tag === "input") Object.assign(w, node.attrs.type === "checkbox" ? { [`${id}.checked`]: node.attrs.checked !== undefined } : { [`${id}.value`]: node.attrs.value ?? "" });
    if (node.tag === "select") w[`${id}.value`] = node.children[0].attrs.value;
  }
  return w;
}

// model = null gives the page of a program that does nothing.
function trace(document, actions, model, given) {
  const nodes = [...walk(document.nodes)];
  const byId = (id) => nodes.find((n) => n.attrs?.id === id);
  const submitButton = nodes.find((n) => n.tag === "button" && n.attrs.type === "submit")?.attrs.id;
  const w = openPage(document);
  const snapshot = (submitted) => ({ submitted, page: { ...w } });
  if (model?.load) model.load(w, given);
  const steps = [snapshot(null)];
  for (const action of actions) {
    const { target } = action;
    let submitted = null;
    // Focus is part of the expectation only in the step where the brief asks to
    // move it: anywhere else, user actions and valid designs move it freely.
    for (const key of Object.keys(w)) if (key.endsWith(".focused")) delete w[key];
    if (action.type === "submit" || target === submitButton) {
      if (!w[`${submitButton}.disabled`]) {
        submitted = model ? "prevented" : "unprevented";
        model?.on({ type: "submit", target }, w);
      }
    } else if (action.type === "key") {
      model?.on({ type: "key", key: action.value }, w);
    } else if (action.type === "press") {
      model?.on({ type: "press", target, ...action.value }, w);
    } else if (!w[`${target}.disabled`]) {
      const node = byId(target);
      if (action.type === "click") model?.on({ type: "click", target }, w);
      else {
        w[typeof action.value === "boolean" ? `${target}.checked` : `${target}.value`] = node.tag === "input" && node.attrs.type !== "checkbox" ? sanitizeFormValue(node.attrs.type, action.value) : action.value;
        model?.on({ type: "edit", target }, w);
      }
    }
    steps.push(snapshot(submitted));
    if (submitted === "unprevented") break;
  }
  return steps;
}

const withData = (document, data) => ({
  ...document,
  nodes: document.nodes.map((node) => (node.tag === "script" ? { ...node, children: [{ type: "text", text: JSON.stringify(data) }] } : node)),
});

// Modules 6 and 7: the code really run is the learner's, then the shop's.
export const withHarness = (code, append) => (append ? `${code}\n${append}` : code);

// A plan is everything one test run needs. `expected[step][i]` belongs to
// `see[i]`; undefined means "not checked at this step".
export function buildFormsPlan(item, seed) {
  if (!isFormsSeed(seed)) throw Error("ATLAS forms: invalid seed.");
  // One fact per rule: what is wrong in the page, or an empty text.
  if (isRuleItem(item)) return item.rules.map(({ check, label, wants }, index) => ({ id: `${item.id.slice("atlas.forms-".length)}-${index + 1}`, check, label, wants, generated: false, actions: [], see: ["page"], observeIds: [], expected: [[null, ""]], untouched: [[null, null]] }));
  return item.scenarios(random(seed)).map((scenario, index) => {
    // Module 5: a scenario may bring its own data, so the page differs.
    const own = scenario.data ? withData(item.document, scenario.data) : null;
    const document = own ?? item.document;
    const row = ({ submitted, page }) => [submitted, ...scenario.see.map((key) => page[key])];
    return {
      id: `${item.id.slice("atlas.forms-".length)}-${index + 1}`,
      check: scenario.check, label: scenario.label, generated: Boolean(scenario.generated),
      actions: scenario.actions, see: scenario.see,
      observeIds: [...new Set(scenario.see.map((key) => key.split(".")[0]))],
      expected: trace(document, scenario.actions, item.model, scenario.given).map(row),
      untouched: trace(document, scenario.actions, null).map(row),
      ...(own ? { document: own } : {}),
      ...(item.harness ? { append: item.harness(scenario.given) } : {}),
    };
  });
}

// ---- Observation and grading -------------------------------------------

const STATES = ["expanded", "selected", "pressed"]; // aria-… attributes of a button, null when absent
function readKey(readings, key) {
  const [id, property, name] = key.split(".");
  const r = readings.find((x) => x.id === id);
  if (!r?.exists) return null;
  if (!property) return r.text;
  if (property === "items") return r.items === null ? null : r.items.join(" | ").slice(0, FORMS_LIMITS.valueChars);
  if (property === "invalid") return r.invalid === "true";
  if (STATES.includes(property)) return r[property] === null ? null : r[property] === "true";
  if (property === "class") return r.classes.includes(name);
  return r[property];
}

export function observeRules(item, code) {
  const work = isGitItem(item) ? playGit(item, code) : item.themes ? readThemes(code) : readPage(code);
  return item.rules.map((rule) => ({ steps: [[null, rule.read(work).slice(0, FORMS_LIMITS.valueChars)]] }));
}

// Turns one validated Runner result into the compact facts an attempt stores.
export function observeFormsResult(scenario, result) {
  if (result.status === "ok") return { steps: result.steps.map((s) => [s.submitted, ...scenario.see.map((key) => readKey(s.readings, key))]) };
  const { name, message, line } = result.error;
  return { failure: { status: result.status, name, message: message.slice(0, 300), line } };
}

export const FORMS_LEARNER_FAILURES = Object.freeze(["error", "timeout", "memory", "stack", "output_limit", "dom_limit"]);

export function validateFormsObservation(scenario, observed) {
  const keys = observed && typeof observed === "object" && !Array.isArray(observed) ? Object.keys(observed) : [];
  if (keys.length !== 1) return false;
  if (keys[0] === "failure") {
    const f = observed.failure;
    return Boolean(f) && Object.keys(f).sort().join() === "line,message,name,status" && FORMS_LEARNER_FAILURES.includes(f.status) &&
      typeof f.name === "string" && f.name.length > 0 && f.name.length <= 80 && typeof f.message === "string" && f.message.length <= 300 &&
      (f.line === null || (Number.isInteger(f.line) && f.line >= 1));
  }
  const { steps } = observed;
  if (!Array.isArray(steps) || !steps.length || steps.length > scenario.actions.length + 1) return false;
  const reloaded = steps.at(-1)?.[0] === "unprevented";
  if (steps.length < scenario.actions.length + 1 && !reloaded) return false;
  return steps.every((step, i) => Array.isArray(step) && step.length === scenario.see.length + 1 &&
    [null, "prevented", "unprevented"].includes(step[0]) && (step[0] !== "unprevented" || i === steps.length - 1) &&
    step.slice(1).every((v) => v === null || typeof v === "boolean" || (typeof v === "string" && v.length <= 500)));
}

const KEY_NAMES = { ArrowLeft: "the left arrow", ArrowRight: "the right arrow", ArrowUp: "the up arrow", ArrowDown: "the down arrow" };
const describeAction = (item, action) => {
  const node = [...walk(item.document.nodes)].find((n) => n.attrs?.id === action.target);
  if (action.type === "key") return `pressing ${KEY_NAMES[action.value] ?? action.value}`;
  if (action.type === "submit") return "pressing Enter in the form";
  if (action.type === "press") return `clicking “${action.value.button}” in line ${action.value.item} of #${action.target}`;
  if (action.type === "click") return `clicking “${textOf(node)}”`;
  if (typeof action.value === "boolean") return `${action.value ? "ticking" : "unticking"} #${action.target}`;
  if (node.tag === "select") return `choosing ${action.value} in #${action.target}`;
  return action.value.trim() ? `typing “${action.value}” in #${action.target}` : action.value ? `typing only spaces in #${action.target}` : `emptying #${action.target}`;
};
const describeValue = (key, value) => {
  const [id, property, name] = key.split(".");
  const quoted = (v) => (v === null ? "missing from the page" : v === "" ? "empty" : `“${v}”`);
  if (!property) return `#${id} is ${quoted(value)}`;
  if (property === "within") return value === null ? `the focus is not in #${id}` : `the focus is on “${value}” in #${id}`;
  if (STATES.includes(property)) return value === null ? `#${id} has no aria-${property}` : `#${id} has aria-${property}="${value}"`;
  if (property === "tabindex") return value === null ? `#${id} has no tabindex` : `#${id} has tabindex="${value}"`;
  if (value === null) return `#${id} is missing from the page`;
  if (property === "hidden") return `#${id} is ${value ? "hidden" : "visible"}`;
  if (property === "items") return value ? `#${id} shows ${value.split(" | ").map((v) => `“${v}”`).join(", ")}` : `#${id} has no line`;
  if (property === "class") return `#${id} ${value ? "has" : "does not have"} the class ${name}`;
  if (property === "invalid") return `#${id} ${value ? "is" : "is not"} marked aria-invalid`;
  if (property === "focused") return `the focus ${value ? "is" : "is not"} in #${id}`;
  if (property === "disabled") return `#${id} is ${value ? "disabled" : "enabled"}`;
  return `#${id} holds ${quoted(value)}`;
};

function gradeScenario(item, scenario, observed) {
  const base = { id: scenario.id, check: scenario.check, label: scenario.label, generated: scenario.generated };
  if (isRuleItem(item)) {
    const wrong = observed.steps?.[0][1];
    return wrong === "" ? { ...base, passed: true, where: null, expected: null, actual: null, failure: null } : { ...base, passed: false, where: isGitItem(item) ? "In your repository" : "In your code", expected: scenario.wants, actual: String(wrong || "nothing could be read"), failure: null };
  }
  if (observed.failure) return { ...base, passed: false, where: null, expected: null, actual: null, failure: observed.failure };
  for (const [i, expected] of scenario.expected.entries()) {
    const actual = observed.steps[i];
    const where = i === 0 ? "When the page opens" : `After ${describeAction(item, scenario.actions[i - 1])}`;
    if (actual[0] !== expected[0]) {
      const say = (v) => (v === "prevented" ? "the form is sent and the page stays open" : v === "unprevented" ? "the browser reloads the page and everything typed is lost" : "nothing is sent");
      return { ...base, passed: false, where, expected: say(expected[0]), actual: say(actual[0]), failure: null };
    }
    for (const [k, key] of scenario.see.entries()) {
      if (expected[k + 1] !== undefined && expected[k + 1] !== actual[k + 1]) {
        return { ...base, passed: false, where, expected: describeValue(key, expected[k + 1]), actual: describeValue(key, actual[k + 1]), failure: null };
      }
    }
  }
  return { ...base, passed: true, where: null, expected: null, actual: null, failure: null };
}

// Pure: the same facts always give the same verdict, live or from a backup.
export function gradeForms(item, seed, observations) {
  const plan = buildFormsPlan(item, seed);
  if (!Array.isArray(observations) || observations.length !== plan.length || !plan.every((s, i) => validateFormsObservation(s, observations[i]))) throw Error("ATLAS forms: these observations do not match the exercise.");
  const results = plan.map((scenario, i) => gradeScenario(item, scenario, observations[i]));
  const checks = Object.entries(item.checks).map(([id, label]) => ({ id, label, passed: results.filter((r) => r.check === id).every((r) => r.passed) }));
  const ok = new Set(checks.filter((c) => c.passed).map((c) => c.id));
  return {
    results, checks,
    passed: checks.every((c) => c.passed),
    skills: Object.fromEntries(Object.entries(item.skillChecks).map(([skill, needed]) => [skill, needed.every((id) => ok.has(id))])),
  };
}

// HTML source shown to the learner.
export function formsPageSource(document) {
  const plain = (v) => v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const esc = (v) => plain(v).replaceAll('"', "&quot;");
  // Data of the page: one item per line, as a person would write it. Inside
  // <script>, HTML reads &quot; as it stands: quotes are never replaced there.
  const line = (v) => (Array.isArray(v) ? `[${v.map(line).join(", ")}]` : v && typeof v === "object" ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${line(x)}`).join(", ")} }` : JSON.stringify(v));
  const data = (text) => {
    let value;
    try { value = JSON.parse(text); } catch { return text; }
    return Array.isArray(value) && value.length ? `[\n${value.map((v) => "  " + line(v)).join(",\n")}\n]` : line(value);
  };
  const show = (node, pad) => {
    if (node.type === "text") return pad + plain(node.text);
    const attrs = Object.entries(node.attrs).map(([k, v]) => (v === "" && k !== "value" ? ` ${k}` : ` ${k}="${esc(v)}"`)).join("");
    if (node.tag === "input") return `${pad}<input${attrs}>`;
    if (node.tag === "script") return `${pad}<script${attrs}>${data(textOf(node)).replaceAll("\n", "\n" + pad)}</script>`;
    if (node.children.every((c) => c.type === "text")) return `${pad}<${node.tag}${attrs}>${plain(textOf(node))}</${node.tag}>`;
    return `${pad}<${node.tag}${attrs}>\n${node.children.map((c) => show(c, pad + "  ")).join("\n")}\n${pad}</${node.tag}>`;
  };
  return document.nodes.map((node) => show(node, "")).join("\n");
}
