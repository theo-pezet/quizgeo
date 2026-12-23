// ATLAS Module 2 — JavaScript Fundamentals: curriculum content.
//
// This module holds the six progressive learning activities and the order
// engine mini-project of the Harbor & Pine fictional e-commerce universe.
// The content is data only (English UI text and starter/solution code).
// Edition @3 is the durable-credit edition documented in JS-CURRICULUM.md;
// historical @1/@2 editions remain frozen below. Official solutions stay
// inside atlas-js-sync-subset@1 and are validated by the tests.

export const ATLAS_JS_CURRICULUM_CONTRACT = "atlas-js-curriculum@1";
export const ATLAS_JS_MODULE2_ID = "module2-javascript-fundamentals";
// ATLAS JS SKILL PASSPORT 01: the durable-credit edition moves the current
// Module 2 content to version 3 with a new policy and seven new referentials.
// The previous `@2` edition/policy/referentials (and the original `@1` set)
// remain frozen below as append-only history and never credit the passport.
export const ATLAS_JS_MODULE2_VERSION = "atlas-js-module2@3";
export const ATLAS_JS_MODULE2_SUPERSEDED_VERSION = "atlas-js-module2@2";
export const ATLAS_JS_MODULE2_SUPERSEDED_VERSION_V1 = "atlas-js-module2@1";
export const ATLAS_JS_CURRICULUM_DEFAULT_SEED = 20261220;
export const ATLAS_JS_CURRICULUM_POLICY = "atlas-js-module2-durable@3";
export const ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY = "atlas-js-module2-experimental@2";
export const ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY_V1 = "atlas-js-module2-experimental@1";
export const ATLAS_JS_CURRICULUM_DURABLE_CREDIT = true;
export const ATLAS_JS_CURRICULUM_GATES = Object.freeze(["sync-subset", "observations-valid"]);
export const ATLAS_JS_DURABLE_POLICY_RULE =
  "A JavaScript skill is credited only from an evaluated Module 2 attempt stored in the confirmed IndexedDB snapshot under a frozen referential with durableCredit=true (edition atlas-js-module2@3): both integrity gates sync-subset and observations-valid must pass, every check mapped to that skill must pass, the check code revision and assistance history must be valid and referenced, and the attempt must be confirmed saved. Experimental referentials @1/@2 stay in history and never credit retroactively. Free Run and diagnostic pilots are never evidence. This is persisted local pedagogical evidence, never a professional certification; long-term retention is not assessed.";

// Assistance events distinguish hints from reference-solution consultations.
// Stored events are persisted by js-storage.mjs and projected into durable
// credit only when a confirmed durable @3 attempt references a coherent
// history; a solution consultation is always assistance, never autonomy.
export const ATLAS_JS_CURRICULUM_ASSISTANCE_EVENT_SCHEMA = "atlas-js-curriculum-assistance@1";
export const ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS = Object.freeze({
  hint: "hint-opened",
  solution: "solution-consulted",
});

// Experimental outcomes distinguish free execution from evaluated outcomes.
// They are displayed in the workspace and never written to storage/passport.
export const ATLAS_JS_CURRICULUM_OUTCOME_LABELS = Object.freeze({
  "free-execution": "Free execution only — not an evaluation",
  independent: "Solved on your own",
  "with-help": "Solved with guidance",
  partial: "Partial completion — some checks or skills demonstrated",
  failed: "Not yet complete",
  "not-evaluated": "Not evaluated",
});
export const ATLAS_JS_CURRICULUM_FREE_EXECUTION_OUTCOME = "free-execution";
export const ATLAS_JS_CURRICULUM_FREE_EXECUTION_LABEL = ATLAS_JS_CURRICULUM_OUTCOME_LABELS["free-execution"];

export const ATLAS_JS_CURRICULUM_SKILLS = Object.freeze({
  "web.js-variables-types.apply": "Declare constants and variables, distinguish numbers, strings and booleans, and build typed commercial labels",
  "web.js-operators-metrics.apply": "Use arithmetic operators, percentages and rounding to compute commercial indicators such as net revenue",
  "web.js-conditions.apply": "Write comparison and logical conditions with if/else decision rules for commercial eligibility",
  "web.js-functions.apply": "Define reusable functions with parameters and return values, and compose calculations across helper functions",
  "web.js-arrays-objects.apply": "Read arrays and objects and accumulate values with loops, including empty and mixed collections",
  "web.js-debugging.apply": "Read a runtime diagnostic, locate a broken calculation and fix condition and assignment mistakes",
});

export const ATLAS_JS_CURRICULUM_STATUS_LABELS = Object.freeze({
  passed: "Activity completed",
  failed: "Activity needs work",
  "not-evaluated": "Not evaluated",
});

const activity = (definition) => definition;

export const ATLAS_JS_MODULE2_ACTIVITIES = Object.freeze([
  activity({
    id: "atlas.js-variables-types",
    moduleId: ATLAS_JS_MODULE2_ID,
    number: 1,
    kind: "activity",
    version: 3,
    title: "Variables, constants and types",
    summary: "Declare constants and variables, recognise numbers, strings and booleans, and build an exact product price label.",
    skill: "web.js-variables-types.apply",
    skills: Object.freeze(["web.js-variables-types.apply"]),
    evaluationRef: "atlas:atlas.js-variables-types@3",
    entry: "productPriceLabel",
    entryFunctions: Object.freeze(["productPriceLabel"]),
    scenarioCounts: Object.freeze({ fixed: 4, generated: 3 }),
    objectives: Object.freeze([
      "Declare values that never change with const and values that are updated with let.",
      "Distinguish numbers, strings and booleans, and convert values explicitly when building text.",
      "Compute a product line total and return an exact catalogue label.",
    ]),
    prerequisites: Object.freeze([
      "Basic arithmetic: multiplication and addition.",
      "No prior JavaScript experience is required.",
    ]),
    explanation:
      "A variable is a named place to store a value. Use const when the value never changes after it is created (a unit price, a quantity, a computed total) and let when you need to update the value later (a label you build step by step). JavaScript distinguishes types: 12.5 and 4 are numbers, \"Harbor & Pine\" is a string, and true or false is a boolean. The + operator adds numbers, but if either operand is a string it concatenates text instead. Convert a boolean explicitly with String(inStock) when it must appear in a label. Prefer clear names and keep every calculation inside the supported synchronous subset; a product total is price * quantity, not price + quantity.",
    guidedExample: Object.freeze({
      title: "Constants, a computed total and a label extended with let",
      code: "const price = 24;\nconst quantity = 2;\nconst total = price * quantity;\nlet label = \"Unit price: \" + price;\nlabel = label + \" | Total: \" + total;\nconsole.log(label);",
      expectedOutput: "Unit price: 24 | Total: 48",
      note: "price, quantity and total never change, so they are const. label is extended once, so it is declared with let. Numeric multiplication happens before concatenation; console.log shows the typed string result.",
    }),
    brief:
      "Harbor & Pine is preparing its autumn catalogue. Complete the function productPriceLabel(price, quantity, inStock) so it returns one exact label for a product line. The label must show the unit price, the quantity, the computed total and whether the product is available.",
    tasks: Object.freeze([
      "Keep the function name productPriceLabel(price, quantity, inStock) and return a string in exactly this form: price=<price>, quantity=<quantity>, total=<total>, available=<true|false>.",
      "Declare the computed total as price * quantity (not price + quantity). Use const for values that do not change and let for a value you update.",
      "Convert the boolean inStock explicitly, for example with String(inStock), so the label contains the text true or false.",
      "Do not round or format numbers: decimals keep their natural JavaScript representation and zero prints as 0. Stay inside the supported synchronous subset (no templates, arrow functions or browser APIs).",
    ]),
    starterCode:
      "function productPriceLabel(price, quantity, inStock) {\n  var total = price + quantity;\n  return price + \" x \" + quantity + \" = \" + total;\n}\n",
    hints: Object.freeze([
      "Start from the required format: price=..., quantity=..., total=..., available=..., separated by commas and spaces.",
      "The commercial total is price * quantity. Addition would combine the numbers incorrectly; store the result in a const.",
      "Convert the boolean with String(inStock) so the last field is available=true or available=false, then return the complete label.",
    ]),
    solutionCode:
      "function productPriceLabel(price, quantity, inStock) {\n  const total = price * quantity;\n  let label = \"price=\" + price;\n  label = label + \", quantity=\" + quantity;\n  label = label + \", total=\" + total;\n  label = label + \", available=\" + String(inStock);\n  return label;\n}\n",
    solutionExplanation:
      "The solution stores price, quantity and total in const bindings because those values never change, and builds the label in a let binding that is extended one field at a time. price * quantity performs numeric multiplication. Each concatenation with a string converts the number to its natural JavaScript text, and String(inStock) makes the boolean conversion explicit so true or false is printed as text. No rounding is applied: decimal prices keep their exact representation and zero displays as 0.",
    tests: Object.freeze([
      Object.freeze({ id: "variables-typed-output", label: "Typed product label", description: "The label has the exact four fields, correct numeric total and explicit true/false text for standard and decimal products." }),
      Object.freeze({ id: "variables-zero-boundaries", label: "Zero values and types", description: "Zero quantity and zero price produce total 0 without losing the quantity, price or availability text." }),
    ]),
    skillChecks: Object.freeze({
      "web.js-variables-types.apply": Object.freeze(["variables-typed-output", "variables-zero-boundaries"]),
    }),
  }),
  activity({
    id: "atlas.js-operators-metrics",
    moduleId: ATLAS_JS_MODULE2_ID,
    number: 2,
    kind: "activity",
    version: 3,
    title: "Operators and commercial indicators",
    summary: "Use arithmetic operators, percentages and cent rounding to compute a net revenue after a discount.",
    skill: "web.js-operators-metrics.apply",
    skills: Object.freeze(["web.js-operators-metrics.apply"]),
    evaluationRef: "atlas:atlas.js-operators-metrics@3",
    entry: "netRevenue",
    entryFunctions: Object.freeze(["netRevenue"]),
    scenarioCounts: Object.freeze({ fixed: 4, generated: 3 }),
    objectives: Object.freeze([
      "Apply arithmetic operators with correct precedence to compute gross revenue and a percentage discount.",
      "Use Math.round to round a monetary result to the nearest cent.",
      "Check commercial indicator results on zero, full-discount and decimal cases.",
    ]),
    prerequisites: Object.freeze([
      "Activity 1: variables, constants and numeric types.",
      "Understanding of percentages: a 10% discount is 10 / 100 of the gross amount.",
    ]),
    explanation:
      "Commercial indicators combine several operators. Gross revenue is price * quantity. A discount of discountPercent percent is gross * discountPercent / 100, and the net revenue is gross minus that discount. Multiplication and division happen before addition and subtraction unless parentheses change the order; using const variables for gross, discount and net makes the calculation readable and avoids repeating expressions. Money often needs cent rounding: Math.round(net * 100) / 100 multiplies by 100 to work in cents, rounds to the nearest integer, and divides back to euros. Keep the returned value as a finite number, never a formatted string.",
    guidedExample: Object.freeze({
      title: "Gross revenue, a percentage discount and a rounded net amount",
      code: "const price = 24;\nconst quantity = 4;\nconst gross = price * quantity;\nconst discount = gross * 10 / 100;\nconst net = gross - discount;\nconsole.log(Math.round(net * 100) / 100);",
      expectedOutput: "86.4",
      note: "gross is 96 and the 10% discount is 9.6, leaving 86.4. The cent rounding keeps the result a number; it does not turn it into a currency string.",
    }),
    brief:
      "Harbor & Pine wants to display the net revenue of a promotional order. Complete netRevenue(price, quantity, discountPercent) so it returns the amount left after applying the percentage discount, rounded to the nearest cent as a number.",
    tasks: Object.freeze([
      "Keep the function name netRevenue(price, quantity, discountPercent) and return a number rounded to the nearest cent.",
      "Compute gross revenue with multiplication, then compute the discount with gross * discountPercent / 100 and subtract it from gross.",
      "Use Math.round(net * 100) / 100 to round to cents, and return the rounded number rather than a string.",
      "Handle zero discount, full discount and decimal prices naturally. Stay inside the supported synchronous subset.",
    ]),
    starterCode:
      "function netRevenue(price, quantity, discountPercent) {\n  const gross = price + quantity;\n  return gross - discountPercent;\n}\n",
    hints: Object.freeze([
      "Revenue before the discount is price * quantity, not price + quantity.",
      "A percentage applies by multiplying by discountPercent / 100; subtract that discount from the gross revenue.",
      "Round the final amount to cents with Math.round(net * 100) / 100 and return that number.",
    ]),
    solutionCode:
      "function netRevenue(price, quantity, discountPercent) {\n  const gross = price * quantity;\n  const discount = gross * discountPercent / 100;\n  const net = gross - discount;\n  return Math.round(net * 100) / 100;\n}\n",
    solutionExplanation:
      "The solution computes gross revenue with multiplication, then converts the percentage into a discount amount by multiplying by discountPercent and dividing by 100. Subtracting the discount from gross gives the net revenue. Multiplying by 100 shifts euros to cents, Math.round returns the nearest integer number of cents, and dividing by 100 returns the rounded amount as a number. The formula works for zero discount, full discount and decimal prices without formatting the result as text.",
    entry: "netRevenue",
    tests: Object.freeze([
      Object.freeze({ id: "operators-commercial-formula", label: "Revenue and discount formula", description: "Gross revenue and percentage discount are combined correctly for standard and decimal orders." }),
      Object.freeze({ id: "operators-boundary-discount", label: "Zero and full discount boundaries", description: "A 0% discount leaves gross revenue unchanged and a 100% discount returns 0." }),
      Object.freeze({ id: "operators-rounding-cents", label: "Rounding to cents", description: "Fractional-cent results are rounded to the nearest cent with Math.round and returned as a number." }),
    ]),
    skillChecks: Object.freeze({
      "web.js-operators-metrics.apply": Object.freeze(["operators-commercial-formula", "operators-boundary-discount", "operators-rounding-cents"]),
    }),
  }),
  activity({
    id: "atlas.js-conditions",
    moduleId: ATLAS_JS_MODULE2_ID,
    number: 3,
    kind: "activity",
    version: 3,
    title: "Conditions and decision rules",
    summary: "Write comparison and logical conditions with if / else if / else to decide free-shipping eligibility.",
    skill: "web.js-conditions.apply",
    skills: Object.freeze(["web.js-conditions.apply"]),
    evaluationRef: "atlas:atlas.js-conditions@3",
    entry: "shippingFee",
    entryFunctions: Object.freeze(["shippingFee"]),
    scenarioCounts: Object.freeze({ fixed: 5, generated: 3 }),
    objectives: Object.freeze([
      "Use comparison operators such as >=, <=, === and !== to express commercial thresholds.",
      "Combine conditions with logical operators and ordered if / else if / else branches.",
      "Verify boundary values, membership rules and empty orders.",
    ]),
    prerequisites: Object.freeze([
      "Activities 1 and 2: variables, numeric expressions and comparisons.",
      "Understanding of true and false boolean values.",
    ]),
    explanation:
      "A condition chooses which code path runs. Comparison operators return a boolean: subtotal >= 75 is true when the subtotal reaches the threshold, and member === true is true for a member. An if statement runs its block when the condition is true; else if checks another rule in order and else handles the remaining case. Order matters: check the empty-order rule, then membership, then the free-shipping threshold before falling back to the paid fee. Use strict equality === rather than a single =, because = assigns a value instead of comparing it. Boolean expressions can be combined with && (and) and || (or).",
    guidedExample: Object.freeze({
      title: "An ordered if / else if / else decision",
      code: "const subtotal = 74.99;\nconst member = false;\nlet fee = 9.9;\nif (subtotal <= 0) {\n  fee = 0;\n} else if (member === true) {\n  fee = 0;\n} else if (subtotal >= 75) {\n  fee = 0;\n}\nconsole.log(fee);",
      expectedOutput: "9.9",
      note: "74.99 is below the 75 free-shipping threshold and the customer is not a member, so the paid shipping fee remains 9.9. At exactly 75 the >= condition would set the fee to 0.",
    }),
    brief:
      "Harbor & Pine applies three shipping rules: an empty order (subtotal <= 0) ships for 0; members ship for 0 on any order; non-members ship for 0 when the subtotal is at least 75, otherwise they pay 9.9. Complete shippingFee(subtotal, member) to return the correct numeric fee.",
    tasks: Object.freeze([
      "Keep the function name shippingFee(subtotal, member) and return a number: 0 or 9.9.",
      "Handle an empty order first: when subtotal <= 0 the shipping fee is 0.",
      "Members (member === true) always ship for 0; non-members ship for 0 when subtotal >= 75 and pay 9.9 below that threshold.",
      "Use strict comparison === and check the boundary exactly at 75. Do not use switch, templates or browser APIs; stay inside the supported synchronous subset.",
    ]),
    starterCode:
      "function shippingFee(subtotal, member) {\n  if (subtotal > 75) {\n    return 0;\n  }\n  return 9.9;\n}\n",
    hints: Object.freeze([
      "Start with the empty order: when subtotal <= 0, no shipping fee should be charged.",
      "Members ship free on every order, so check member === true before the threshold rule.",
      "The free-shipping threshold includes exactly 75: use subtotal >= 75. Otherwise return the paid fee 9.9.",
    ]),
    solutionCode:
      "function shippingFee(subtotal, member) {\n  if (subtotal <= 0) {\n    return 0;\n  }\n  if (member === true) {\n    return 0;\n  }\n  if (subtotal >= 75) {\n    return 0;\n  }\n  return 9.9;\n}\n",
    solutionExplanation:
      "The function checks the rules in a clear order. An empty or negative subtotal returns 0 first. Then a strict comparison member === true gives every member free shipping. A non-member whose subtotal reaches the inclusive threshold subtotal >= 75 also pays 0. Every remaining non-member order below 75 falls through to the paid fee 9.9. Using >= handles the exact boundary 75, while === avoids the assignment bug of a single =.",
    entry: "shippingFee",
    tests: Object.freeze([
      Object.freeze({ id: "conditions-threshold-boundaries", label: "Threshold boundaries", description: "Non-member orders below 75 pay 9.9 and orders exactly at 75 or above ship for 0." }),
      Object.freeze({ id: "conditions-membership-rule", label: "Membership rule", description: "A member with a true value ships for 0 even below the threshold; a non-member does not receive the member rule." }),
      Object.freeze({ id: "conditions-zero-order", label: "Empty order rule", description: "An order with subtotal 0 or less ships for 0 regardless of membership." }),
    ]),
    skillChecks: Object.freeze({
      "web.js-conditions.apply": Object.freeze(["conditions-threshold-boundaries", "conditions-membership-rule", "conditions-zero-order"]),
    }),
  }),
  activity({
    id: "atlas.js-functions",
    moduleId: ATLAS_JS_MODULE2_ID,
    number: 4,
    kind: "activity",
    version: 3,
    title: "Functions and reusable calculations",
    summary: "Define reusable helper functions with parameters and return values, then compose them into a final order charge.",
    skill: "web.js-functions.apply",
    skills: Object.freeze(["web.js-functions.apply"]),
    evaluationRef: "atlas:atlas.js-functions@3",
    entry: "finalCharge",
    entryFunctions: Object.freeze(["lineTotal", "discountAmount", "finalCharge"]),
    scenarioCounts: Object.freeze({ fixed: 6, generated: 3 }),
    objectives: Object.freeze([
      "Declare functions with parameters and return a value from each helper.",
      "Call one function from another to reuse a calculation instead of duplicating it.",
      "Keep calculations pure and return precise numbers.",
    ]),
    prerequisites: Object.freeze([
      "Activities 1–3: variables, operators and conditions.",
      "Ability to read a function declaration and its return statement.",
    ]),
    explanation:
      "A function packages a calculation behind a name. Its parameters are local inputs, and return sends one result back to the caller; code after return in the same path does not run. Small pure functions are easier to test and reuse: lineTotal(price, quantity) computes a line amount, discountAmount(gross, discountPercent) returns a discount rounded to cents, and finalCharge(price, quantity, discountPercent, shippingFee) calls those helpers to build the final charge. Prefer returning a value to writing global variables. A function declared in the supported synchronous subset cannot use arrow syntax, default parameters or the this value; use classic function declarations and keep each helper responsible for one calculation.",
    guidedExample: Object.freeze({
      title: "A helper function called by another function",
      code: "function lineTotal(price, quantity) {\n  return price * quantity;\n}\nfunction discountAmount(gross, discountPercent) {\n  return Math.round(gross * discountPercent) / 100;\n}\nfunction finalCharge(price, quantity, discountPercent, shippingFee) {\n  const subtotal = lineTotal(price, quantity);\n  const discount = discountAmount(subtotal, discountPercent);\n  return Math.round((subtotal - discount + shippingFee) * 100) / 100;\n}\nconsole.log(finalCharge(24, 2, 10, 9.9));",
      expectedOutput: "53.1",
      note: "lineTotal returns 48 and discountAmount returns the rounded 10% discount of 4.8. finalCharge reuses both helpers, adds the shipping fee and rounds the final amount to cents.",
    }),
    brief:
      "Harbor & Pine wants one reusable calculation for order charges. Implement the three helper functions lineTotal(price, quantity), discountAmount(gross, discountPercent) and finalCharge(price, quantity, discountPercent, shippingFee). Each function is called directly by the tests and must return the expected number.",
    tasks: Object.freeze([
      "Implement lineTotal(price, quantity) returning price * quantity.",
      "Implement discountAmount(gross, discountPercent) returning the discount rounded to cents with Math.round(gross * discountPercent) / 100.",
      "Implement finalCharge(price, quantity, discountPercent, shippingFee) by calling lineTotal and discountAmount, subtracting the rounded discount from the subtotal, adding shippingFee and rounding the final charge to cents with Math.round(value * 100) / 100.",
      "Return numbers from every function; do not use global state, arrow functions, default parameters or browser APIs.",
    ]),
    starterCode:
      "function lineTotal(price, quantity) {\n  return price + quantity;\n}\n\nfunction discountAmount(gross, discountPercent) {\n  return 0;\n}\n\nfunction finalCharge(price, quantity, discountPercent, shippingFee) {\n  return lineTotal(price, quantity);\n}\n",
    hints: Object.freeze([
      "lineTotal should return price * quantity so it can be reused by finalCharge.",
      "The discount in cents is Math.round(gross * discountPercent); dividing by 100 returns the rounded discount amount.",
      "In finalCharge call lineTotal and discountAmount, then return Math.round((subtotal - discount + shippingFee) * 100) / 100.",
    ]),
    solutionCode:
      "function lineTotal(price, quantity) {\n  return price * quantity;\n}\n\nfunction discountAmount(gross, discountPercent) {\n  return Math.round(gross * discountPercent) / 100;\n}\n\nfunction finalCharge(price, quantity, discountPercent, shippingFee) {\n  const subtotal = lineTotal(price, quantity);\n  const discount = discountAmount(subtotal, discountPercent);\n  return Math.round((subtotal - discount + shippingFee) * 100) / 100;\n}\n",
    solutionExplanation:
      "lineTotal is a pure function that multiplies price by quantity. discountAmount receives a gross amount and a percentage, multiplies them to obtain the discount in cents, rounds with Math.round and divides by 100 to return euros. finalCharge calls both helpers: it reuses lineTotal for the subtotal, passes that subtotal to discountAmount, subtracts the rounded discount, adds the shipping fee and rounds the final result to cents. Keeping one responsibility per function makes each calculation easy to verify and reuse.",
    entry: "finalCharge",
    tests: Object.freeze([
      Object.freeze({ id: "functions-line-total", label: "Line total helper", description: "lineTotal returns the correct numeric product for fixed and generated inputs." }),
      Object.freeze({ id: "functions-discount-helper", label: "Discount helper", description: "discountAmount returns the rounded discount amount independently of finalCharge." }),
      Object.freeze({ id: "functions-composition", label: "Composed final charge", description: "finalCharge reuses the helper calculations and returns the rounded total including shipping." }),
    ]),
    skillChecks: Object.freeze({
      "web.js-functions.apply": Object.freeze(["functions-line-total", "functions-discount-helper", "functions-composition"]),
    }),
  }),
  activity({
    id: "atlas.js-arrays-objects",
    moduleId: ATLAS_JS_MODULE2_ID,
    number: 5,
    kind: "activity",
    version: 3,
    title: "Arrays, objects and loops",
    summary: "Store products as objects in an array and accumulate the catalogue value with a loop.",
    skill: "web.js-arrays-objects.apply",
    skills: Object.freeze(["web.js-arrays-objects.apply"]),
    evaluationRef: "atlas:atlas.js-arrays-objects@3",
    entry: "catalogueValue",
    entryFunctions: Object.freeze(["catalogueValue"]),
    scenarioCounts: Object.freeze({ fixed: 4, generated: 3 }),
    objectives: Object.freeze([
      "Read object properties such as price and quantity from items in an array.",
      "Iterate over a collection with for...of or a classic indexed loop.",
      "Accumulate a total starting from 0 so an empty collection returns 0.",
    ]),
    prerequisites: Object.freeze([
      "Activities 1–4: variables, arithmetic, conditions and functions.",
      "Understanding of arrays and objects as collections of values.",
    ]),
    explanation:
      "An array is an ordered collection accessed by index, from 0 to length - 1. An object stores named properties; item.price reads the price property and item.quantity reads the quantity. A loop visits every item: for (const item of items) runs once per element, while for (let i = 0; i < items.length; i = i + 1) uses an index. To compute a catalogue total, start a running number at 0 and add price * quantity for every item. Starting at 0 is essential: an empty array has no iterations and must return 0. Avoid mutating the input array or its objects when a calculation only needs to read them.",
    guidedExample: Object.freeze({
      title: "Accumulating an array of product objects",
      code: "const items = [\n  { name: \"Ash chair\", price: 80, quantity: 2 },\n  { name: \"Cedar table\", price: 45, quantity: 1 }\n];\nlet total = 0;\nfor (const item of items) {\n  total = total + item.price * item.quantity;\n}\nconsole.log(total);",
      expectedOutput: "205",
      note: "The loop visits each object, reads price and quantity with dot notation and adds their product to total. If items were empty, the loop would run zero times and total would stay 0.",
    }),
    brief:
      "Harbor & Pine stores its catalogue as an array of product objects; each object has a name, a price and an available quantity. Complete catalogueValue(items) so it returns the total value of all products in the array, including empty arrays and items with zero stock.",
    tasks: Object.freeze([
      "Keep the function name catalogueValue(items) and return a finite number.",
      "Iterate over items with for...of or a classic for loop. For each item add item.price * item.quantity to an accumulator that starts at 0.",
      "An empty array must return 0; items with quantity 0 contribute 0 without causing an error or skipping other items.",
      "Do not mutate the input items, use switch/templates or call browser APIs. Alternatives such as indexed loops, while loops or array methods are accepted.",
    ]),
    starterCode:
      "function catalogueValue(items) {\n  let total = 0;\n  for (const item of items) {\n    total = total + item.price;\n  }\n  return total;\n}\n",
    hints: Object.freeze([
      "Each product object has price and quantity properties; read them with item.price and item.quantity.",
      "Multiply price by quantity for each item and add that product to total inside the loop.",
      "Start let total = 0 before the loop; when items is empty the loop runs zero times and total is already 0.",
    ]),
    solutionCode:
      "function catalogueValue(items) {\n  let total = 0;\n  for (const item of items) {\n    total = total + item.price * item.quantity;\n  }\n  return total;\n}\n",
    solutionExplanation:
      "The accumulator total starts at 0, which makes the empty catalogue case return the correct zero automatically. The for...of loop visits each product object; item.price and item.quantity read the object's numeric properties, and their product is added to total. The function only reads the input and returns a finite number. An indexed for loop, a while loop or forEach can compute the same sum, so equivalent iteration styles are accepted.",
    entry: "catalogueValue",
    tests: Object.freeze([
      Object.freeze({ id: "arrays-catalogue-sum", label: "Catalogue value sum", description: "The total adds price * quantity for every product, including decimal prices and generated catalogues." }),
      Object.freeze({ id: "arrays-empty-catalogue", label: "Empty catalogue", description: "An empty array returns 0 without throwing or inventing items." }),
      Object.freeze({ id: "arrays-mixed-stock", label: "Mixed stock quantities", description: "Zero-quantity items add 0 while the remaining products still contribute their value." }),
    ]),
    skillChecks: Object.freeze({
      "web.js-arrays-objects.apply": Object.freeze(["arrays-catalogue-sum", "arrays-empty-catalogue", "arrays-mixed-stock"]),
    }),
  }),
  activity({
    id: "atlas.js-debugging",
    moduleId: ATLAS_JS_MODULE2_ID,
    number: 6,
    kind: "activity",
    version: 3,
    title: "Diagnosing and fixing a broken calculation",
    summary: "Reproduce a runtime TypeError with Run, read the diagnostic and repair a broken order rule: null placeholder, missing total and an assignment in a condition.",
    skill: "web.js-debugging.apply",
    skills: Object.freeze(["web.js-debugging.apply"]),
    evaluationRef: "atlas:atlas.js-debugging@3",
    entry: "orderStatus",
    entryFunctions: Object.freeze(["orderStatus"]),
    scenarioCounts: Object.freeze({ fixed: 4, generated: 3 }),
    objectives: Object.freeze([
      "Use Run and the friendly error message (type, line and column) to locate a broken statement.",
      "Repair a calculation that reads a property from null and compute the total before comparing it.",
      "Use >= for an inclusive threshold and strict === true instead of an accidental assignment in a condition.",
    ]),
    prerequisites: Object.freeze([
      "Activities 1–5: variables, operators, conditions, functions and arrays/objects.",
      "Ability to read a function name and line number in an error diagnostic.",
    ]),
    explanation:
      "Debugging starts by reproducing the failure with Run or Run tests, then reading the diagnostic: the error name, message and line number point to the statement that broke. The starter below ends with a sample call to orderStatus(100, 1, false), so clicking Run immediately reproduces the failure: it declares const details = null and then reads details.total, which raises a TypeError because null has no properties. It also never computes price * quantity. After removing that broken placeholder, compute const total = price * quantity. The priority rule uses total >= 100 so exactly 100 is included, and the membership test must be isMember === true. A single = in a condition is an assignment, not a comparison, and would overwrite isMember and make every non-priority order look like a member order. Fix the code and re-run the tests until every case and boundary passes.",
    guidedExample: Object.freeze({
      title: "Reading a diagnostic and fixing an assignment bug",
      code: "function badge(total) {\n  if (total > 100) {\n    return \"priority\";\n  }\n  return \"standard\";\n}\nconsole.log(badge(100));",
      expectedOutput: "standard",
      note: "The first version used total > 100, so an order of exactly 100 was not priority. Changing the comparison to total >= 100 makes the boundary inclusive. When a condition uses a single = by mistake, it assigns instead of comparing; use === true for a boolean test.",
    }),
    brief:
      "The order status starter for Harbor & Pine is broken: clicking Run crashes when it tries to read a total from a null placeholder. It never computes price * quantity, and its membership condition uses assignment instead of comparison. Its inclusive priority rule must return priority whenever total >= 100, including exactly 100. Diagnose the failures and repair orderStatus(price, quantity, isMember).",
    tasks: Object.freeze([
      "Run the starter to observe the runtime error, then remove the broken placeholder and compute const total = price * quantity.",
      "Return \"priority\" when total >= 100, including orders whose total is exactly 100.",
      "Otherwise return \"member\" only when isMember === true; all remaining orders return \"standard\".",
      "Use strict comparison operators (>= and ===), keep the classic function and stay inside the supported synchronous subset.",
    ]),
    starterCode:
      "function orderStatus(price, quantity, isMember) {\n  const details = null;\n  if (details.total >= 100) {\n    return \"priority\";\n  }\n  if (isMember = true) {\n    return \"member\";\n  }\n  return \"standard\";\n}\n\nconsole.log(orderStatus(100, 1, false));\n",
    hints: Object.freeze([
      "Run the starter and read the TypeError message: details is null, so reading details.total fails. Replace that placeholder with the real total price * quantity.",
      "Once total is computed, keep the inclusive priority rule total >= 100 so an order of exactly 100 returns priority.",
      "In the second condition use strict comparison isMember === true. A single = assigns true to isMember and sends every non-priority order to the member branch.",
    ]),
    solutionCode:
      "function orderStatus(price, quantity, isMember) {\n  const total = price * quantity;\n  if (total >= 100) {\n    return \"priority\";\n  }\n  if (isMember === true) {\n    return \"member\";\n  }\n  return \"standard\";\n}\n",
    solutionExplanation:
      "The repaired function computes total = price * quantity instead of reading a property from null, which removes the TypeError and supplies the number the decision rules need. The first condition uses total >= 100 so a 100-euro order is priority. The second condition uses strict equality isMember === true: it compares the boolean without modifying the parameter, and non-members fall through to \"standard\". The fix addresses both the crash and the two logic bugs revealed by the boundary and membership scenarios.",
    entry: "orderStatus",
    tests: Object.freeze([
      Object.freeze({ id: "debugging-priority-rule", label: "Priority rule repaired", description: "The function runs without error and returns priority for orders above the threshold." }),
      Object.freeze({ id: "debugging-boundary-rule", label: "Inclusive priority boundary", description: "An order totaling exactly 100 is priority even for a member; the > boundary bug is fixed." }),
      Object.freeze({ id: "debugging-membership-branch", label: "Membership and standard branches", description: "Members below the priority threshold get member and non-members get standard without assignment side effects." }),
    ]),
    skillChecks: Object.freeze({
      "web.js-debugging.apply": Object.freeze(["debugging-priority-rule", "debugging-boundary-rule", "debugging-membership-branch"]),
    }),
  }),
]);

export const ATLAS_JS_MODULE2_PROJECT = Object.freeze({
  id: "atlas.js-order-engine",
  moduleId: ATLAS_JS_MODULE2_ID,
  number: 7,
  kind: "project",
  version: 3,
  title: "Mini-project — Harbor & Pine order engine",
  summary: "Build the calculation engine for a fictional Harbor & Pine order: subtotal, discount, shipping, total and validation.",
  skills: Object.freeze([
    "web.js-variables-types.apply",
    "web.js-operators-metrics.apply",
    "web.js-conditions.apply",
    "web.js-functions.apply",
    "web.js-arrays-objects.apply",
  ]),
  evaluationRef: "atlas:atlas.js-order-engine@3",
  entry: null,
  entryFunctions: Object.freeze(["calculateSubtotal", "discountRate", "shippingCost", "calculateOrder", "validateOrder"]),
  scenarioCounts: Object.freeze({ fixed: 32, generated: 5 }),
  objectives: Object.freeze([
    "Model a fictional order as an object containing an items array and a customer object.",
    "Reuse functions to compute a subtotal from product objects, apply member and threshold discount rules, decide shipping and produce the final rounded total.",
    "Validate order data with conditions, typeof checks and Array.isArray, returning booleans without throwing.",
  ]),
  prerequisites: Object.freeze([
    "Activities 1–5 of Module 2: variables and types, operators, conditions, functions, arrays, objects and loops.",
    "Ability to read a function contract and test a calculation on empty, boundary and invalid inputs.",
  ]),
  explanation:
    "An order engine coordinates several small functions around one data shape. An order is an object like { items: [{ name, price, quantity }], customer: { member } }: items is an array of product objects and customer is an object with a boolean member property. Business rules: calculateSubtotal(items) adds price * quantity for every item and returns 0 for an empty array. discountRate(customer, subtotal) returns 0.15 for a member with subtotal >= 150, 0.10 for a member below 150, 0.05 for a non-member with subtotal >= 200 and 0 otherwise. shippingCost(subtotal, customer) returns 0 for an empty order (subtotal === 0), for a member, or for a non-member with subtotal >= 75; otherwise it returns 9.9. calculateOrder(order) reuses the helpers, subtracts subtotal * rate from subtotal, adds shipping and returns Math.round(result * 100) / 100. validateOrder(order) returns true only when the order is a non-null object with an items array, a customer object whose member property is a boolean, and every item is an object with a finite non-negative price and a finite positive integer quantity; an empty items array is valid. The project is evaluated per check and maps each check to skills so partial progress is visible: a failing helper does not hide unrelated skills you have demonstrated. No DOM or events are used in this module.",
  guidedExample: Object.freeze({
    title: "A small order calculation with a helper function and conditions",
    code: "function calculateSubtotal(items) {\n  let subtotal = 0;\n  for (const item of items) {\n    subtotal = subtotal + item.price * item.quantity;\n  }\n  return subtotal;\n}\nfunction shippingFor(subtotal, member) {\n  if (subtotal === 0 || member === true || subtotal >= 75) {\n    return 0;\n  }\n  return 9.9;\n}\nconst order = { items: [{ name: \"Chair\", price: 24, quantity: 2 }], customer: { member: false } };\nconst subtotal = calculateSubtotal(order.items);\nconsole.log(subtotal, shippingFor(subtotal, order.customer.member));",
    expectedOutput: "48 9.9",
    note: "The subtotal helper accumulates product values from the array of objects. The shipping helper combines three free-shipping cases with logical OR; a non-member order of 48 is below 75, so the fee is 9.9.",
  }),
  brief:
    "Harbor & Pine needs a small order engine for its future fictional e-commerce shop. Complete the five functions calculateSubtotal(items), discountRate(customer, subtotal), shippingCost(subtotal, customer), calculateOrder(order) and validateOrder(order) so the engine computes subtotals, discounts, shipping fees, final order totals and validates incoming order data.",
    tasks: Object.freeze([
      "calculateSubtotal(items): add price * quantity for each item object and return 0 for an empty array.",
      "discountRate(customer, subtotal): members get 0.15 when subtotal >= 150 and 0.10 otherwise; non-members get 0.05 when subtotal >= 200 and 0 otherwise.",
      "shippingCost(subtotal, customer): return 0 when subtotal === 0, when customer.member === true, or when subtotal >= 75; otherwise return 9.9.",
      "calculateOrder(order): call calculateSubtotal, discountRate and shippingCost, subtract the discount (subtotal * rate), add shipping and return the final total rounded to cents with Math.round(value * 100) / 100.",
      "validateOrder(order): return true only for a non-null non-array order object with an items array and a non-null non-array customer object whose member is a boolean; each item must be a non-null non-array object with a finite non-negative numeric price and a finite positive integer quantity. Empty items are valid. Return false without throwing for any invalid input.",
      "Use only the supported synchronous subset. Do not use DOM APIs, events, classes, arrow functions, templates, external requests or storage.",
    ]),
    starterCode:
      "function calculateSubtotal(items) {\n  let subtotal = 0;\n  for (const item of items) {\n    subtotal = subtotal + item.price;\n  }\n  return subtotal;\n}\n\nfunction discountRate(customer, subtotal) {\n  return 0;\n}\n\nfunction shippingCost(subtotal, customer) {\n  return 9.9;\n}\n\nfunction calculateOrder(order) {\n  return calculateSubtotal(order.items);\n}\n\nfunction validateOrder(order) {\n  return true;\n}\n",
    hints: Object.freeze([
      "Build the engine bottom-up: calculateSubtotal needs a loop that adds item.price * item.quantity to a running total that starts at 0, so an empty array returns 0.",
      "Encode the exact discount and shipping rules with if / else if / else. Members ship free, non-members ship free from 75, empty orders ship for 0, and calculateOrder must reuse the three helpers and round only its final result to cents.",
      "validateOrder must reject null or array orders, missing or non-array items, null or non-object customers, a missing or non-boolean customer.member, null or non-object items, non-numeric prices or quantities, negative prices and quantities that are not positive integers. Use typeof, Array.isArray, isFinite and Math.floor(item.quantity) !== item.quantity, and return a boolean without throwing.",
    ]),
    solutionCode:
      "function calculateSubtotal(items) {\n  let subtotal = 0;\n  for (const item of items) {\n    subtotal = subtotal + item.price * item.quantity;\n  }\n  return subtotal;\n}\n\nfunction discountRate(customer, subtotal) {\n  if (customer.member === true) {\n    if (subtotal >= 150) {\n      return 0.15;\n    }\n    return 0.10;\n  }\n  if (subtotal >= 200) {\n    return 0.05;\n  }\n  return 0;\n}\n\nfunction shippingCost(subtotal, customer) {\n  if (subtotal === 0) {\n    return 0;\n  }\n  if (customer.member === true) {\n    return 0;\n  }\n  if (subtotal >= 75) {\n    return 0;\n  }\n  return 9.9;\n}\n\nfunction calculateOrder(order) {\n  const subtotal = calculateSubtotal(order.items);\n  const rate = discountRate(order.customer, subtotal);\n  const discount = subtotal * rate;\n  const shipping = shippingCost(subtotal, order.customer);\n  return Math.round((subtotal - discount + shipping) * 100) / 100;\n}\n\nfunction validateOrder(order) {\n  if (order === null || typeof order !== \"object\" || Array.isArray(order)) {\n    return false;\n  }\n  if (!Array.isArray(order.items)) {\n    return false;\n  }\n  if (order.customer === null || typeof order.customer !== \"object\" || Array.isArray(order.customer)) {\n    return false;\n  }\n  if (typeof order.customer.member !== \"boolean\") {\n    return false;\n  }\n  for (const item of order.items) {\n    if (item === null || typeof item !== \"object\" || Array.isArray(item)) {\n      return false;\n    }\n    if (typeof item.price !== \"number\" || !isFinite(item.price) || item.price < 0) {\n      return false;\n    }\n    if (typeof item.quantity !== \"number\" || !isFinite(item.quantity) || item.quantity <= 0) {\n      return false;\n    }\n    if (Math.floor(item.quantity) !== item.quantity) {\n      return false;\n    }\n  }\n  return true;\n}\n",
    solutionExplanation:
      "calculateSubtotal starts from 0 and accumulates price * quantity across the items array, so an empty order returns 0. discountRate checks membership first and then the member threshold 150, falling back to the non-member threshold 200 and a 0 rate. shippingCost applies the empty-order, member and inclusive 75 threshold rules before returning 9.9. calculateOrder composes the three helpers, subtracts the discount from the subtotal, adds the shipping fee and rounds only the final amount to cents. validateOrder guards every property access with null, typeof and Array.isArray checks, verifies customer.member is a boolean, then checks each item for finite non-negative prices and finite positive integer quantities; invalid data returns false without throwing. Each helper has one responsibility, so the evaluation can report per-skill progress even when one function is still incomplete.",
  evaluationNote:
    "Project checks are mapped to skills: arrays-objects (subtotal), conditions (discount and shipping rules), operators-metrics (subtotal, discount and total), functions (order total and validation) and variables-types (order validation). A partially working engine can therefore demonstrate some skills without being marked complete.",
  tests: Object.freeze([
    Object.freeze({ id: "project-subtotal", label: "Subtotal from product objects", description: "calculateSubtotal sums price * quantity for fixed and generated catalogues, including an empty array." }),
    Object.freeze({ id: "project-discount-rate", label: "Discount eligibility rules", description: "discountRate returns the documented member and non-member rates at the configured thresholds." }),
    Object.freeze({ id: "project-shipping-cost", label: "Shipping fee rules", description: "shippingCost applies free shipping for empty orders, members and orders of 75 or more, otherwise 9.9." }),
    Object.freeze({ id: "project-order-total", label: "Composed order total", description: "calculateOrder reuses the helpers, applies the discount and shipping fee and rounds the final total to cents." }),
    Object.freeze({ id: "project-order-validation", label: "Order data validation", description: "validateOrder returns a boolean, accepting valid and empty orders and rejecting invalid quantities, missing customers and malformed data." }),
  ]),
  skillChecks: Object.freeze({
    "web.js-variables-types.apply": Object.freeze(["project-order-validation", "project-order-total"]),
    "web.js-operators-metrics.apply": Object.freeze(["project-subtotal", "project-discount-rate", "project-order-total"]),
    "web.js-conditions.apply": Object.freeze(["project-discount-rate", "project-shipping-cost"]),
    "web.js-functions.apply": Object.freeze(["project-order-total", "project-order-validation"]),
    "web.js-arrays-objects.apply": Object.freeze(["project-subtotal"]),
  }),
});

export const ATLAS_JS_MODULE2_WORK_ITEMS = Object.freeze([
  ...ATLAS_JS_MODULE2_ACTIVITIES,
  ATLAS_JS_MODULE2_PROJECT,
]);

export const ATLAS_JS_MODULE2_MODULE = Object.freeze({
  id: ATLAS_JS_MODULE2_ID,
  number: 2,
  title: "Module 2 — JavaScript Fundamentals",
  summary: "Six progressive activities and an order-engine mini-project: variables and types, operators, conditions, reusable functions, arrays/objects/loops and debugging, all in the fictional Harbor & Pine e-commerce universe.",
  activityIds: Object.freeze(ATLAS_JS_MODULE2_ACTIVITIES.map((item) => item.id)),
  projectId: ATLAS_JS_MODULE2_PROJECT.id,
  workItemIds: Object.freeze(ATLAS_JS_MODULE2_WORK_ITEMS.map((item) => item.id)),
  version: ATLAS_JS_MODULE2_VERSION,
});

function deepFreeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const key of Object.keys(value)) deepFreeze(value[key]);
  if (!Object.isFrozen(value)) Object.freeze(value);
  return value;
}

for (const item of ATLAS_JS_MODULE2_WORK_ITEMS) deepFreeze(item);
deepFreeze(ATLAS_JS_MODULE2_MODULE);

function freezeReferential({ activityId, version, edition, evaluationRef, policy, durableCredit, checks, skills, skillChecks, fixedScenarioCount, generatedScenarioCount }) {
  for (const skill of skills) {
    const mapped = skillChecks?.[skill];
    if (!Array.isArray(mapped) || mapped.length === 0) throw Error(`Module 2 referential ${evaluationRef}: missing skill mapping for ${skill}.`);
    for (const checkId of mapped) {
      if (!checks.includes(checkId)) throw Error(`Module 2 referential ${evaluationRef}: skill ${skill} maps unknown check ${checkId}.`);
    }
  }
  for (const checkId of Object.values(skillChecks ?? {}).flat()) {
    if (!checks.includes(checkId)) throw Error(`Module 2 referential ${evaluationRef}: unknown check ${checkId}.`);
  }
  return deepFreeze({
    activityId,
    version,
    moduleId: ATLAS_JS_MODULE2_ID,
    edition,
    evaluationRef,
    policy,
    durableCredit: durableCredit === true,
    checks: [...checks],
    gates: [...ATLAS_JS_CURRICULUM_GATES],
    skills: [...skills],
    skillChecks: Object.fromEntries(Object.entries(skillChecks).map(([skill, list]) => [skill, [...list]])),
    fixedScenarioCount,
    generatedScenarioCount,
  });
}

export function buildCurriculumReferential(item) {
  if (!item || typeof item !== "object") throw Error("Module 2 referential requires an item.");
  const skills = item.skills ?? (item.skill ? [item.skill] : []);
  return freezeReferential({
    activityId: item.id,
    version: item.version,
    edition: ATLAS_JS_MODULE2_VERSION,
    evaluationRef: item.evaluationRef,
    policy: ATLAS_JS_CURRICULUM_POLICY,
    durableCredit: ATLAS_JS_CURRICULUM_DURABLE_CREDIT,
    checks: item.tests.map((test) => test.id),
    skills,
    skillChecks: item.skillChecks ?? {},
    fixedScenarioCount: item.scenarioCounts.fixed,
    generatedScenarioCount: item.scenarioCounts.generated,
  });
}

// Frozen version-1 experimental referentials from CURRICULUM 01, preserved
// append-only (never rebuilt from the current objectives). They stay
// queryable for audit/replay and document the superseded edition/policy.
const LEGACY_V1_REFERENTIAL_SPECS = Object.freeze([
  {
    activityId: "atlas.js-variables-types",
    checks: ["variables-typed-output", "variables-zero-boundaries"],
    skills: ["web.js-variables-types.apply"],
    skillChecks: { "web.js-variables-types.apply": ["variables-typed-output", "variables-zero-boundaries"] },
    fixedScenarioCount: 4, generatedScenarioCount: 3,
  },
  {
    activityId: "atlas.js-operators-metrics",
    checks: ["operators-commercial-formula", "operators-boundary-discount", "operators-rounding-cents"],
    skills: ["web.js-operators-metrics.apply"],
    skillChecks: { "web.js-operators-metrics.apply": ["operators-commercial-formula", "operators-boundary-discount", "operators-rounding-cents"] },
    fixedScenarioCount: 4, generatedScenarioCount: 3,
  },
  {
    activityId: "atlas.js-conditions",
    checks: ["conditions-threshold-boundaries", "conditions-membership-rule", "conditions-zero-order"],
    skills: ["web.js-conditions.apply"],
    skillChecks: { "web.js-conditions.apply": ["conditions-threshold-boundaries", "conditions-membership-rule", "conditions-zero-order"] },
    fixedScenarioCount: 4, generatedScenarioCount: 3,
  },
  {
    activityId: "atlas.js-functions",
    checks: ["functions-line-total", "functions-discount-helper", "functions-composition"],
    skills: ["web.js-functions.apply"],
    skillChecks: { "web.js-functions.apply": ["functions-line-total", "functions-discount-helper", "functions-composition"] },
    fixedScenarioCount: 4, generatedScenarioCount: 3,
  },
  {
    activityId: "atlas.js-arrays-objects",
    checks: ["arrays-catalogue-sum", "arrays-empty-catalogue", "arrays-mixed-stock"],
    skills: ["web.js-arrays-objects.apply"],
    skillChecks: { "web.js-arrays-objects.apply": ["arrays-catalogue-sum", "arrays-empty-catalogue", "arrays-mixed-stock"] },
    fixedScenarioCount: 4, generatedScenarioCount: 3,
  },
  {
    activityId: "atlas.js-debugging",
    checks: ["debugging-priority-rule", "debugging-boundary-rule", "debugging-membership-branch"],
    skills: ["web.js-debugging.apply"],
    skillChecks: { "web.js-debugging.apply": ["debugging-priority-rule", "debugging-boundary-rule", "debugging-membership-branch"] },
    fixedScenarioCount: 4, generatedScenarioCount: 3,
  },
  {
    activityId: "atlas.js-order-engine",
    checks: ["project-subtotal", "project-discount-rate", "project-shipping-cost", "project-order-total", "project-order-validation"],
    skills: [
      "web.js-variables-types.apply",
      "web.js-operators-metrics.apply",
      "web.js-conditions.apply",
      "web.js-functions.apply",
      "web.js-arrays-objects.apply",
    ],
    skillChecks: {
      "web.js-variables-types.apply": ["project-order-validation", "project-order-total"],
      "web.js-operators-metrics.apply": ["project-subtotal", "project-discount-rate", "project-order-total"],
      "web.js-conditions.apply": ["project-discount-rate", "project-shipping-cost"],
      "web.js-functions.apply": ["project-order-total", "project-order-validation"],
      "web.js-arrays-objects.apply": ["project-subtotal"],
    },
    fixedScenarioCount: 16, generatedScenarioCount: 5,
  },
]);

const LEGACY_V1_REFERENTIALS = Object.fromEntries(LEGACY_V1_REFERENTIAL_SPECS.map((spec) => {
  const evaluationRef = `atlas:${spec.activityId}@1`;
  return [evaluationRef, freezeReferential({
    activityId: spec.activityId,
    version: 1,
    edition: ATLAS_JS_MODULE2_SUPERSEDED_VERSION_V1,
    evaluationRef,
    policy: ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY_V1,
    durableCredit: false,
    checks: spec.checks,
    skills: spec.skills,
    skillChecks: spec.skillChecks,
    fixedScenarioCount: spec.fixedScenarioCount,
    generatedScenarioCount: spec.generatedScenarioCount,
  })];
}));

// Frozen version-2 experimental referentials from CURRICULUM REVIEW 01 and
// PERSISTENCE 01: same checks/skills as v1, with the reviewed counts
// (conditions 5 fixed, functions 6 fixed, order-engine 32 fixed). Kept
// append-only and explicitly non-durable; it is never rebuilt from @3 content.
const LEGACY_V2_REFERENTIAL_SPECS = Object.freeze(LEGACY_V1_REFERENTIAL_SPECS.map((spec) => ({
  ...spec,
  fixedScenarioCount:
    spec.activityId === "atlas.js-order-engine" ? 32
      : spec.activityId === "atlas.js-conditions" ? 5
        : spec.activityId === "atlas.js-functions" ? 6
          : spec.fixedScenarioCount,
})));
const LEGACY_V2_REFERENTIALS = Object.fromEntries(LEGACY_V2_REFERENTIAL_SPECS.map((spec) => {
  const evaluationRef = `atlas:${spec.activityId}@2`;
  return [evaluationRef, freezeReferential({
    activityId: spec.activityId,
    version: 2,
    edition: ATLAS_JS_MODULE2_SUPERSEDED_VERSION,
    evaluationRef,
    policy: ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY,
    durableCredit: false,
    checks: spec.checks,
    skills: spec.skills,
    skillChecks: spec.skillChecks,
    fixedScenarioCount: spec.fixedScenarioCount,
    generatedScenarioCount: spec.generatedScenarioCount,
  })];
}));

export const ATLAS_JS_CURRICULUM_REFERENTIALS = Object.freeze({
  ...LEGACY_V1_REFERENTIALS,
  ...LEGACY_V2_REFERENTIALS,
  ...Object.fromEntries(ATLAS_JS_MODULE2_WORK_ITEMS.map((item) => {
    const ref = buildCurriculumReferential(item);
    return [ref.evaluationRef, ref];
  })),
});

const ITEM_BY_ID = new Map(ATLAS_JS_MODULE2_WORK_ITEMS.map((item) => [item.id, item]));

export function getAtlasJsCurriculumItem(id) {
  return ITEM_BY_ID.get(id) ?? null;
}

export function getAtlasJsCurriculumReferential(itemOrId, version = undefined) {
  const candidate = typeof itemOrId === "string" ? ITEM_BY_ID.get(itemOrId) : itemOrId;
  const item = candidate ? ITEM_BY_ID.get(candidate.id) : null;
  if (!item) return null;
  const resolvedVersion = version === undefined ? item.version : version;
  if (!Number.isInteger(resolvedVersion) || resolvedVersion <= 0) return null;
  return ATLAS_JS_CURRICULUM_REFERENTIALS[`atlas:${item.id}@${resolvedVersion}`] ?? null;
}

// Pure, frozen assistance event builder for Module 2. Stored events are
// created by js-storage.mjs; this builder itself performs no I/O.
export function createAtlasJsCurriculumAssistanceEvent({ itemId, kind, hintIndex = null, sequence = null } = {}) {
  const item = ITEM_BY_ID.get(String(itemId ?? "")) ?? null;
  if (!item) throw Error("Module 2 assistance event requires a known item id.");
  const kinds = Object.values(ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS);
  if (!kinds.includes(kind)) throw Error("Module 2 assistance event requires a known kind.");
  let normalizedHintIndex = null;
  if (kind === ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint) {
    const hintTotal = item.hints?.length ?? 0;
    if (!Number.isInteger(hintIndex) || hintIndex < 1 || hintIndex > hintTotal) {
      throw Error("Module 2 hint assistance event requires a valid hint index.");
    }
    normalizedHintIndex = hintIndex;
  }
  const normalizedSequence = Number.isInteger(sequence) && sequence >= 0 && sequence <= 100000 ? sequence : null;
  return Object.freeze({
    schema: ATLAS_JS_CURRICULUM_ASSISTANCE_EVENT_SCHEMA,
    moduleId: ATLAS_JS_MODULE2_ID,
    itemId: item.id,
    evaluationRef: item.evaluationRef,
    itemVersion: item.version,
    edition: ATLAS_JS_MODULE2_VERSION,
    policy: ATLAS_JS_CURRICULUM_POLICY,
    kind,
    hintIndex: normalizedHintIndex,
    sequence: normalizedSequence,
    assistance: true,
    durable: false,
    persisted: false,
  });
}
