// ATLAS Module 3 - JavaScript DOM & Events: experimental curriculum content,
// trusted host-side plan generator, DOM observation grading and summary.
//
// This module reuses the existing isolated QuickJS-WASM Runner, virtual DOM,
// execution protocol and host-side corrector contract unchanged. Learner code
// never runs in the Academy DOM or in the sandboxed preview: evaluations run
// in fresh isolated contexts and only a sanitized virtual-DOM snapshot is
// rendered in a script-free sandboxed iframe.
//
// Module 3 is an experimental preview. No draft, attempt or assistance event
// is written to IndexedDB/localStorage, save formats are unchanged and no
// Module 3 skill is added to the durable Skill passport. Durable persistence
// and passport credit are deferred to a later mission after acceptance.

import { stream } from "../sim/prng.mjs";
import { buildAtlasJsDocument } from "./js-document.mjs";
import { parseHtml, sanitizeHtml, walk, textContent } from "./html.mjs";
import { friendlyJsError, technicalJsError } from "./js-diagnostics.mjs";

export const ATLAS_JS_DOM_CONTRACT = "atlas-js-dom-curriculum@1";
export const ATLAS_JS_DOM_MODULE_ID = "module3-javascript-dom-events";
export const ATLAS_JS_DOM_VERSION = "atlas-js-module3@1";
export const ATLAS_JS_DOM_POLICY = "atlas-js-module3-experimental@1";
export const ATLAS_JS_DOM_DEFAULT_SEED = 20261220;
export const ATLAS_JS_DOM_DURABLE_CREDIT = false;
export const ATLAS_JS_DOM_GATES = Object.freeze(["sync-subset", "observations-valid"]);
export const ATLAS_JS_DOM_STATUS_LABELS = Object.freeze({
  passed: "Activity completed",
  failed: "Activity needs work",
  "not-evaluated": "Not evaluated",
});
export const ATLAS_JS_DOM_OUTCOME_LABELS = Object.freeze({
  "free-execution": "Free execution only - not an evaluation",
  independent: "Solved on your own",
  "with-help": "Solved with guidance",
  partial: "Partial completion - some checks or skills demonstrated",
  failed: "Not yet complete",
  "not-evaluated": "Not evaluated",
});
export const ATLAS_JS_DOM_FREE_EXECUTION_OUTCOME = "free-execution";
export const ATLAS_JS_DOM_FREE_EXECUTION_LABEL = ATLAS_JS_DOM_OUTCOME_LABELS[ATLAS_JS_DOM_FREE_EXECUTION_OUTCOME];

export const ATLAS_JS_DOM_SKILLS = Object.freeze({
  "web.js-dom-select.apply": "Use document.querySelector with supported id, class and tag selectors to reach page elements",
  "web.js-dom-text.apply": "Read and update element textContent to keep page content accurate",
  "web.js-dom-classes.apply": "Change visual states with classList add, remove, toggle and contains",
  "web.js-dom-events.apply": "Attach click listeners to page elements and handle controlled host clicks",
  "web.js-dom-state.apply": "Keep interactive state between controlled clicks and render quantity, total and status",
  "web.js-dom-debugging.apply": "Read evaluation evidence, locate broken DOM interactions and repair state, text and class logic",
});

// Shared Harbor & Pine fixture for all Module 3 activities and the mini-project.
// It uses only the existing ATLAS HTML allowlist and virtual-DOM operations.
export const ATLAS_JS_DOM_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine - Interactive cart (fictional workshop)</title>
  </head>
  <body>
    <main id="shop" class="shop">
      <header class="shop-header">
        <h1 id="shop-title">Harbor &amp; Pine</h1>
        <p id="shop-subtitle" class="subtitle muted">Workshop storefront</p>
      </header>
      <section id="product" class="product" aria-label="Featured product">
        <h2 id="product-name">Ash lounge chair</h2>
        <p id="product-price" class="price">Price: 40 €</p>
        <p id="stock-status" class="status muted">In stock</p>
        <div class="actions">
          <button id="add-item" class="btn" type="button">Add one item</button>
          <button id="remove-item" class="btn secondary" type="button">Remove one item</button>
          <button id="reset-cart" class="btn secondary" type="button">Reset cart</button>
        </div>
      </section>
      <section id="cart" class="cart empty" aria-label="Cart summary">
        <h2 id="cart-title">Your cart</h2>
        <p id="cart-status" class="status muted">Cart is empty.</p>
        <p id="cart-quantity" class="quantity">Quantity: 0</p>
        <p id="cart-total" class="total">Total: 0 €</p>
        <p id="cart-note" class="note muted">Add an item to start.</p>
      </section>
    </main>
  </body>
</html>`;

export const ATLAS_JS_DOM_CSS = `.shop { width: 100%; max-width: 48rem; margin: 0 auto; padding: 1rem; font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; line-height: 1.5; }
.shop-header h1 { color: #246b59; font-size: 1.5rem; }
.subtitle { color: #626d72; }
.product, .cart { background-color: #ffffff; border: 1px solid #d6dde0; border-radius: 8px; padding: 1rem; margin-top: 1rem; }
.product.featured { border-color: #b85c00; background-color: #fff8ee; }
.actions { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.75rem; }
.btn { background-color: #246b59; color: #ffffff; border: 0; border-radius: 6px; padding: 0.5rem 0.75rem; font-weight: 700; }
.btn.secondary { background-color: #e8eeec; color: #20282b; }
.status.available, .status.highlight { color: #175243; font-weight: 700; }
.muted { color: #626d72; }
.cart.empty { border-style: dashed; }
.cart.filled { background-color: #ffffff; }
.cart.discount { border-color: #b85c00; }
.note.discount { background-color: #fff3cd; padding: 0.25rem 0.5rem; border-radius: 4px; }`;

const BUILT_DOCUMENT = buildAtlasJsDocument(ATLAS_JS_DOM_HTML);
if (!BUILT_DOCUMENT.ok) {
  throw Error("The built-in Module 3 DOM fixture is outside the ATLAS JS document subset: " + BUILT_DOCUMENT.error);
}

function deepFreeze(value) {
  if (!value || typeof value !== "object") return value;
  for (const key of Object.keys(value)) deepFreeze(value[key]);
  if (!Object.isFrozen(value)) Object.freeze(value);
  return value;
}

function deepFreezeCopy(value) {
  if (Array.isArray(value)) return Object.freeze(value.map(deepFreezeCopy));
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value)) out[key] = deepFreezeCopy(value[key]);
    return Object.freeze(out);
  }
  return value;
}

function clone(value) {
  if (typeof structuredClone === "function") return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

export const ATLAS_JS_DOM_DOCUMENT = deepFreeze(clone(BUILT_DOCUMENT.document));

// --- Curriculum content (English, Harbor & Pine fictional universe) --------

export const ATLAS_JS_DOM_ACTIVITIES = Object.freeze([
  Object.freeze({
    id: "atlas.js-dom-selecting",
    moduleId: ATLAS_JS_DOM_MODULE_ID,
    number: 1,
    kind: "activity",
    version: 1,
    title: "Selecting page elements",
    summary: "Use document.querySelector with id, class and tag selectors to find the Harbor & Pine heading, subtitle and featured product name.",
    skill: "web.js-dom-select.apply",
    skills: Object.freeze(["web.js-dom-select.apply"]),
    evaluationRef: "atlas:atlas.js-dom-selecting@1",
    entry: null,
    entryFunctions: Object.freeze([]),
    scenarioCounts: Object.freeze({ fixed: 3, generated: 3 }),
    objectives: Object.freeze([
      "Select a page element by its exact id with document.querySelector('#id').",
      "Select an element by class and by tag, remembering that only the first matching element in document order is returned.",
      "Update the selected element textContent to complete the workshop page heading and product name.",
    ]),
    prerequisites: Object.freeze([
      "Module 2: variables, constants and strings.",
      "No previous DOM knowledge is required.",
    ]),
    explanation:
      "The browser page is a tree of elements. document.querySelector(selector) returns the first attached element matching a CSS selector, or null when nothing matches. This experimental workspace supports only five selector forms: #id, .class, tag, tag#id and tag.class. Tag names are case-insensitive, while ids and classes are case-sensitive like HTML. For example, document.querySelector('#shop-title') finds the h1 with id shop-title, document.querySelector('.price') finds the product price paragraph, and document.querySelector('h2') finds the first h2 in document order: the featured product name. Store the returned element in a const when you reuse it, then set its textContent to replace its visible text. Unsupported selectors such as descendant combinators, attribute selectors or querySelectorAll are refused by the isolated Runner.",
    guidedExample: Object.freeze({
      title: "Selecting by id, class and tag",
      code: "const heading = document.querySelector('#shop-title');\nconst price = document.querySelector('.price');\nconst product = document.querySelector('h2');\nconsole.log(heading.textContent, price.textContent, product.textContent);",
      expectedOutput: "Harbor & Pine Price: 40 € Ash lounge chair",
      note: "Each selector returns only the first attached match. The first h2 in this document is #product-name, while the price paragraph is reached through its class.",
    }),
    brief:
      "Harbor & Pine is preparing its workshop storefront page. Complete the script so the main heading reads 'Harbor & Pine Workshop', the subtitle reads 'Fictional outdoor furniture workshop' and the first h2 names the featured product 'Featured: Ash lounge chair'. Use the supported selector forms and textContent.",
    tasks: Object.freeze([
      "Keep the top-level script; no function entry point is needed for this activity.",
      "Set #shop-title textContent to 'Harbor & Pine Workshop'.",
      "Select the subtitle with the selector p.subtitle and set its textContent to 'Fictional outdoor furniture workshop'.",
      "Select the first h2 with the tag selector and set its textContent to 'Featured: Ash lounge chair'.",
      "Use only document.querySelector and textContent. Do not use innerHTML, querySelectorAll or browser APIs.",
    ]),
    starterCode:
      "const heading = document.querySelector('#shop-title');\nheading.textContent = 'Harbor & Pine';\n\n// TODO: select p.subtitle and update its textContent.\n// TODO: select the first h2 and update its textContent.\n",
    hints: Object.freeze([
      "Start with the selectors: #shop-title selects by id, p.subtitle selects the paragraph with class subtitle, and h2 selects the first h2 in document order.",
      "The subtitle element is already selected by p.subtitle; set its textContent to 'Fictional outdoor furniture workshop'.",
      "For the heading use 'Harbor & Pine Workshop'; for the first h2 use 'Featured: Ash lounge chair'. Change only the visible text through textContent.",
    ]),
    solutionCode:
      "document.querySelector('#shop-title').textContent = 'Harbor & Pine Workshop';\ndocument.querySelector('p.subtitle').textContent = 'Fictional outdoor furniture workshop';\ndocument.querySelector('h2').textContent = 'Featured: Ash lounge chair';\n",
    solutionExplanation:
      "The first statement uses an id selector to find the unique main heading and replace its text. The second uses a tag-and-class selector, p.subtitle, to reach the subtitle paragraph. The third uses the plain tag selector h2, which returns the first h2 in document order: #product-name. Every update uses textContent, so the browser Never interprets the string as HTML. Alternatives that store each element in a const first are equivalent.",
    tests: Object.freeze([
      Object.freeze({ id: "dom-select-id-class", label: "ID and class selectors", description: "The shop heading and subtitle match the required text after id and class selections." }),
      Object.freeze({ id: "dom-select-tag", label: "Tag selector and product name", description: "The first h2 resolves to the featured product name with the required text." }),
    ]),
    skillChecks: Object.freeze({
      "web.js-dom-select.apply": Object.freeze(["dom-select-id-class", "dom-select-tag"]),
    }),
  }),
  Object.freeze({
    id: "atlas.js-dom-updating",
    moduleId: ATLAS_JS_DOM_MODULE_ID,
    number: 2,
    kind: "activity",
    version: 1,
    title: "Updating page content",
    summary: "Read and update textContent so the cart title, unit price and stock label show accurate Harbor & Pine information.",
    skill: "web.js-dom-text.apply",
    skills: Object.freeze(["web.js-dom-text.apply"]),
    evaluationRef: "atlas:atlas.js-dom-updating@1",
    entry: null,
    entryFunctions: Object.freeze([]),
    scenarioCounts: Object.freeze({ fixed: 3, generated: 3 }),
    objectives: Object.freeze([
      "Read the current text of an element through its textContent property.",
      "Update several elements with textContent without using innerHTML.",
      "Build a cart title from a product name and keep commercial labels exact.",
    ]),
    prerequisites: Object.freeze([
      "Activity 1: selecting elements with document.querySelector.",
      "Module 2: string concatenation and variables.",
    ]),
    explanation:
      "textContent represents the text inside an element. Reading element.textContent returns a string; writing element.textContent replaces the element's children with one text node containing exactly the string you assign. That makes it the safe way to update page content: tags such as <script> or <img> written into textContent stay inert text and never execute. Build a label by reading one element and concatenating text from another. For example, const name = document.querySelector('#product-name').textContent; then set the cart title to 'Cart for ' + name. Updating an element's textContent detaches its previous child elements: in this fixture the elements you update are leaf paragraphs or headings, so no later selector depends on detached children.",
    guidedExample: Object.freeze({
      title: "Reading and composing textContent",
      code: "const name = document.querySelector('#product-name').textContent;\nconst note = document.querySelector('#cart-note');\nnote.textContent = 'Viewing ' + name + ' in the cart.';\nconsole.log(note.textContent);",
      expectedOutput: "Viewing Ash lounge chair in the cart.",
      note: "The script reads the product name as a string, concatenates it into a new sentence and replaces only the note's text.",
    }),
    brief:
      "Harbor & Pine wants the cart summary to identify the featured product and show clear price and stock labels. Update #cart-title to 'Cart for ' + the current #product-name text, set #product-price to 'Unit price: 40 €', and read #stock-status then set it to 'Stock status: ' + its current text.",
    tasks: Object.freeze([
      "Read the current #product-name textContent and set #cart-title to 'Cart for ' + that name.",
      "Set #product-price textContent to 'Unit price: 40 €'.",
      "Set #stock-status textContent to 'Stock status: In stock' by reading its current text and prefixing 'Stock status: '.",
      "Use textContent for every read and write. Do not use innerHTML or change the element structure.",
    ]),
    starterCode:
      "const productName = document.querySelector('#product-name').textContent;\ndocument.querySelector('#cart-title').textContent = 'Cart for ' + productName;\n\n// TODO: update #product-price to 'Unit price: 40 €'.\n// TODO: read #stock-status and prefix its text with 'Stock status: '.\n",
    hints: Object.freeze([
      "Select #product-price directly and assign the exact string 'Unit price: 40 €' to its textContent.",
      "For #stock-status, select the paragraph once and store it in a const because you read and write the same element.",
      "Set stock.textContent = 'Stock status: ' + stock.textContent; the read happens before the assignment replaces the old text.",
    ]),
    solutionCode:
      "const productName = document.querySelector('#product-name').textContent;\ndocument.querySelector('#cart-title').textContent = 'Cart for ' + productName;\ndocument.querySelector('#product-price').textContent = 'Unit price: 40 €';\nconst stock = document.querySelector('#stock-status');\nstock.textContent = 'Stock status: ' + stock.textContent;\n",
    solutionExplanation:
      "The product name is read from #product-name and joined to the prefix 'Cart for ' to update #cart-title. The price paragraph receives an exact commercial label whose total still matches the fixed 40 € unit price used by later cart activities. The stock paragraph is stored in a const because it is both read and written: 'Stock status: ' is concatenated with its old text 'In stock', then assigned back through textContent. Because textContent treats the value as plain text, this cannot inject markup.",
    tests: Object.freeze([
      Object.freeze({ id: "dom-text-title", label: "Cart title composed from product name", description: "The cart title reads 'Cart for Ash lounge chair'." }),
      Object.freeze({ id: "dom-text-price", label: "Price and stock labels", description: "The unit price and stock status display the exact requested text." }),
    ]),
    skillChecks: Object.freeze({
      "web.js-dom-text.apply": Object.freeze(["dom-text-title", "dom-text-price"]),
    }),
  }),
  Object.freeze({
    id: "atlas.js-dom-classes",
    moduleId: ATLAS_JS_DOM_MODULE_ID,
    number: 3,
    kind: "activity",
    version: 1,
    title: "Changing visual states",
    summary: "Use classList add, remove and toggle to show a featured product, available stock and an active cart note.",
    skill: "web.js-dom-classes.apply",
    skills: Object.freeze(["web.js-dom-classes.apply"]),
    evaluationRef: "atlas:atlas.js-dom-classes@1",
    entry: null,
    entryFunctions: Object.freeze([]),
    scenarioCounts: Object.freeze({ fixed: 3, generated: 3 }),
    objectives: Object.freeze([
      "Add and remove CSS class tokens with classList.add and classList.remove.",
      "Toggle a class with classList.toggle when the current state is known.",
      "Distinguish a class token from the element's textContent.",
    ]),
    prerequisites: Object.freeze([
      "Activities 1 and 2: selecting elements and updating textContent.",
      "Module 0/1: CSS class selectors and visual states.",
    ]),
    explanation:
      "CSS classes let one element switch between visual states without rewriting its text. element.classList.add('featured') adds the token, remove('muted') removes it, toggle('muted') removes the token when present and adds it when absent, and contains('muted') returns a boolean. The virtual DOM stores a bounded set of class tokens per element, so only valid tokens using letters, digits, underscores and hyphens are accepted; there is no style or innerHTML access. In this fixture the product starts with class 'product', the stock label with 'status muted' and the cart note with 'note muted'. Adding featured to the product, replacing muted with available on the stock label, and toggling muted off the note prepares clear visual states for later interactions.",
    guidedExample: Object.freeze({
      title: "Adding, removing and toggling classes",
      code: "const stock = document.querySelector('#stock-status');\nstock.classList.remove('muted');\nstock.classList.add('available');\nconsole.log(stock.classList.contains('available'));",
      expectedOutput: "true",
      note: "remove('muted') takes the grey muted state away, add('available') applies the green availability state and contains reports the result.",
    }),
    brief:
      "Make the Harbor & Pine product card look ready for the workshop: add the 'featured' class to #product, remove 'muted' and add 'available' on #stock-status, and toggle 'muted' on #cart-note so the note is no longer muted.",
    tasks: Object.freeze([
      "Select #product and call classList.add('featured').",
      "Select #stock-status, call classList.remove('muted') and classList.add('available').",
      "Select #cart-note and call classList.toggle('muted') to remove its initial muted class.",
      "Change only class tokens; leave the visible text of the elements unchanged.",
    ]),
    starterCode:
      "const product = document.querySelector('#product');\nproduct.classList.add('featured');\n\n// TODO: select #stock-status, remove 'muted' and add 'available'.\n// TODO: select #cart-note and toggle 'muted' so it is removed.\n",
    hints: Object.freeze([
      "Store #stock-status in a const so you can call both classList.remove('muted') and classList.add('available').",
      "For #cart-note, classList.toggle('muted') is enough because the fixture starts with the note muted.",
      "Check the final tokens: product has product and featured; stock has status and available; note has only note.",
    ]),
    solutionCode:
      "const product = document.querySelector('#product');\nproduct.classList.add('featured');\nconst stock = document.querySelector('#stock-status');\nstock.classList.remove('muted');\nstock.classList.add('available');\nconst note = document.querySelector('#cart-note');\nnote.classList.toggle('muted');\n",
    solutionExplanation:
      "classList.add('featured') extends the product card's class list without touching its existing product class. On the stock label, removing muted clears the grey state and adding available applies the availability highlight. The note starts muted, so toggle('muted') removes that token. Text content is never rewritten, which shows that visual state and page text are separate concerns. Using classList.toggle('muted', false) or classList.remove('muted') on the note would be equally valid alternatives.",
    tests: Object.freeze([
      Object.freeze({ id: "dom-class-add-remove", label: "Product and stock classes", description: "The product gains featured and the stock label replaces muted with available." }),
      Object.freeze({ id: "dom-class-toggle", label: "Note class toggled", description: "The note starts muted and ends with only the note class." }),
    ]),
    skillChecks: Object.freeze({
      "web.js-dom-classes.apply": Object.freeze(["dom-class-add-remove", "dom-class-toggle"]),
    }),
  }),
  Object.freeze({
    id: "atlas.js-dom-events",
    moduleId: ATLAS_JS_DOM_MODULE_ID,
    number: 4,
    kind: "activity",
    version: 1,
    title: "Handling click events",
    summary: "Attach a click listener to the Add button so a controlled host click updates the cart status text and its highlight class.",
    skill: "web.js-dom-events.apply",
    skills: Object.freeze(["web.js-dom-events.apply"]),
    evaluationRef: "atlas:atlas.js-dom-events@1",
    entry: null,
    entryFunctions: Object.freeze([]),
    scenarioCounts: Object.freeze({ fixed: 5, generated: 3 }),
    objectives: Object.freeze([
      "Attach a click handler to one selected element with addEventListener('click', handler).",
      "Update textContent and classList from inside the event handler.",
      "Understand that the host controls when and where a click is delivered; preview clicks and clicks inside the preview never run learner code.",
    ]),
    prerequisites: Object.freeze([
      "Activities 1-3: selectors, textContent and classList.",
      "Module 2: functions and function declarations.",
    ]),
    explanation:
      "An event listener is a function that runs later when a named event happens on an element. document.querySelector('#add-item') returns the Add button; addEventListener('click', function () { ... }) registers a click handler that the host can trigger with a controlled click. Clicking the button in the sandboxed preview does nothing because the preview contains no learner script. During Run and Run tests, the host sends a click to a target id and the isolated Runner invokes listeners attached to that element in order. The event object exposes type, target, currentTarget, preventDefault and stopPropagation, but there is no bubbling: attach the listener directly to the button you expect. Multiple controlled clicks invoke the handler repeatedly in the same scenario; each Run tests scenario starts in a fresh context with a fresh document.",
    guidedExample: Object.freeze({
      title: "Registering a click listener",
      code: "const button = document.querySelector('#add-item');\nbutton.addEventListener('click', function () {\n  document.querySelector('#cart-status').textContent = 'Guided click received.';\n});\nconsole.log('listener ready');",
      expectedOutput: "listener ready",
      note: "Loading the script logs 'listener ready'. After the host sends a controlled click on #add-item, the status text becomes 'Guided click received.'; clicking inside the preview never runs this handler.",
    }),
    brief:
      "Harbor & Pine's Add button should respond to a controlled click. Attach a click listener to #add-item that sets #cart-status textContent to 'Item added to cart.', removes its 'muted' class and adds its 'highlight' class. Other buttons have no listener in this activity and no click may change the page before the first host click.",
    tasks: Object.freeze([
      "Select #add-item and #cart-status with document.querySelector.",
      "Call addEventListener('click', function () { ... }) on the Add button.",
      "Inside the handler set status.textContent to 'Item added to cart.', remove 'muted' and add 'highlight'.",
      "Do not register listeners on the document or on unrelated elements; there is no bubbling.",
    ]),
    starterCode:
      "const addButton = document.querySelector('#add-item');\nconst status = document.querySelector('#cart-status');\n\n// TODO: add a click listener on addButton that sets status.textContent to\n// 'Item added to cart.', removes 'muted' and adds 'highlight'.\n",
    hints: Object.freeze([
      "Use addButton.addEventListener('click', function () { ... }); the handler body runs only when the host triggers a click on #add-item.",
      "Inside the handler, set status.textContent = 'Item added to cart.'; then status.classList.remove('muted'); and status.classList.add('highlight');.",
      "No click has happened yet when the script first loads: keep the initial status text and classes until the controlled click arrives.",
    ]),
    solutionCode:
      "const addButton = document.querySelector('#add-item');\nconst status = document.querySelector('#cart-status');\naddButton.addEventListener('click', function () {\n  status.textContent = 'Item added to cart.';\n  status.classList.remove('muted');\n  status.classList.add('highlight');\n});\n",
    solutionExplanation:
      "The script selects the button and the status paragraph once, then registers one click handler on the button. Before any host click, the page keeps its initial status. Each controlled click on #add-item invokes the handler and updates the status text and classes. Clicks on other targets are not handled because the listener is attached only to #add-item and events do not bubble. Updating the same status repeatedly is idempotent, which is enough for this first event activity.",
    tests: Object.freeze([
      Object.freeze({ id: "dom-event-click", label: "Controlled click updates status", description: "At least one controlled click on #add-item changes the status text and applies highlight while removing muted." }),
      Object.freeze({ id: "dom-event-target", label: "Unrelated targets do nothing", description: "Without an #add-item click, the status stays empty and unrelated targets never trigger the handler." }),
    ]),
    skillChecks: Object.freeze({
      "web.js-dom-events.apply": Object.freeze(["dom-event-click", "dom-event-target"]),
    }),
  }),
  Object.freeze({
    id: "atlas.js-dom-state",
    moduleId: ATLAS_JS_DOM_MODULE_ID,
    number: 5,
    kind: "activity",
    version: 1,
    title: "Managing interactive state",
    summary: "Keep a quantity between controlled Add and Remove clicks, render the total and cart messages, and never let quantity go below zero.",
    skill: "web.js-dom-state.apply",
    skills: Object.freeze(["web.js-dom-state.apply"]),
    evaluationRef: "atlas:atlas.js-dom-state@1",
    entry: null,
    entryFunctions: Object.freeze([]),
    scenarioCounts: Object.freeze({ fixed: 6, generated: 3 }),
    objectives: Object.freeze([
      "Keep a JavaScript variable as the source of truth between successive controlled clicks.",
      "Render quantity, total, status and note text from that state after every interaction.",
      "Guard Remove so repeated clicks at zero never create a negative quantity or total.",
    ]),
    prerequisites: Object.freeze([
      "Activities 1-4: selectors, textContent, classList and click listeners.",
      "Module 2: let, if/else, functions and arithmetic.",
    ]),
    explanation:
      "Interactive pages need a source of truth in JavaScript. Here let quantity = 0 stores the number of items in the cart; the visible paragraphs are only a rendering of that state. Register one click handler on #add-item that increments quantity and calls a renderCart() function, and one on #remove-item that decrements only when quantity > 0 and then calls renderCart(). Keeping renderCart() in one place guarantees that quantity, total (quantity * 40 €), status and note always agree after every click. A click on Remove in an empty cart is a valid interaction: the quantity stays 0, the status remains 'Cart is empty.' and the total remains 'Total: 0 €'. The cart starts empty, and each Run tests scenario starts with a fresh document and fresh variables.",
    guidedExample: Object.freeze({
      title: "One state variable, one render function",
      code: "const addButton = document.querySelector('#add-item');\nconst quantity = document.querySelector('#cart-quantity');\nlet count = 0;\naddButton.addEventListener('click', function () {\n  count = count + 1;\n  quantity.textContent = 'Quantity: ' + count;\n});\nconsole.log('quantity ready', count);",
      expectedOutput: "quantity ready 0",
      note: "The count variable holds the state. Each host click increments it and rewrites the paragraph from that value instead of reading text back from the page.",
    }),
    brief:
      "Harbor & Pine's cart needs a real quantity. Complete the interactive state script so Add increments quantity, Remove decrements it only when quantity > 0, and renderCart() updates #cart-quantity, #cart-total, #cart-status, #cart-note plus the empty/filled and muted/highlight classes after every click.",
    tasks: Object.freeze([
      "Keep let quantity = 0 as the source of truth and the existing renderCart() function.",
      "After Add: quantity increases by 1 and renderCart() runs.",
      "After Remove: decrease quantity only when quantity > 0, then call renderCart() even at zero so the empty state is rendered.",
      "In renderCart(): set 'Quantity: ' + quantity, 'Total: ' + (quantity * 40) + ' €', status to 'Cart is empty.' / '1 item in cart.' / quantity + ' items in cart.' and note to the matching empty / one-item / discount message.",
      "Update classes in renderCart(): cart toggles empty and filled, status toggles muted and highlight, note toggles muted.",
    ]),
    starterCode:
      "const addButton = document.querySelector('#add-item');\nconst removeButton = document.querySelector('#remove-item');\nconst quantityDisplay = document.querySelector('#cart-quantity');\nconst totalDisplay = document.querySelector('#cart-total');\nconst status = document.querySelector('#cart-status');\nconst note = document.querySelector('#cart-note');\nconst cart = document.querySelector('#cart');\nconst UNIT_PRICE = 40;\nlet quantity = 0;\n\nfunction renderCart() {\n  quantityDisplay.textContent = 'Quantity: ' + quantity;\n  totalDisplay.textContent = 'Total: ' + (quantity * UNIT_PRICE) + ' €';\n  status.textContent = quantity === 0 ? 'Cart is empty.' : quantity + ' item in cart.';\n  note.textContent = 'Add an item to start.';\n}\n\naddButton.addEventListener('click', function () {\n  quantity = quantity + 1;\n  renderCart();\n});\n\nremoveButton.addEventListener('click', function () {\n  // TODO: decrement only when quantity > 0, then call renderCart().\n});\n",
    hints: Object.freeze([
      "In renderCart(), branch on quantity === 0 and quantity === 1 before the plural branch: '1 item in cart.' for one item and quantity + ' items in cart.' for two or more.",
      "For the note use 'Add an item to start.' at zero, 'Add one more item for a discount.' at one and 'Quantity discount available.' from two items upward.",
      "Guard Remove with if (quantity > 0) { quantity = quantity - 1; } and call renderCart() after the guard. Use classList.toggle('empty', quantity === 0), toggle('filled', quantity > 0), toggle('muted', quantity === 0) on status/note and toggle('highlight', quantity > 0) on status.",
    ]),
    solutionCode:
      "const addButton = document.querySelector('#add-item');\nconst removeButton = document.querySelector('#remove-item');\nconst quantityDisplay = document.querySelector('#cart-quantity');\nconst totalDisplay = document.querySelector('#cart-total');\nconst status = document.querySelector('#cart-status');\nconst note = document.querySelector('#cart-note');\nconst cart = document.querySelector('#cart');\nconst UNIT_PRICE = 40;\nlet quantity = 0;\n\nfunction renderCart() {\n  quantityDisplay.textContent = 'Quantity: ' + quantity;\n  totalDisplay.textContent = 'Total: ' + (quantity * UNIT_PRICE) + ' €';\n  if (quantity === 0) {\n    status.textContent = 'Cart is empty.';\n    note.textContent = 'Add an item to start.';\n  } else if (quantity === 1) {\n    status.textContent = '1 item in cart.';\n    note.textContent = 'Add one more item for a discount.';\n  } else {\n    status.textContent = quantity + ' items in cart.';\n    note.textContent = 'Quantity discount available.';\n  }\n  cart.classList.toggle('empty', quantity === 0);\n  cart.classList.toggle('filled', quantity > 0);\n  status.classList.toggle('muted', quantity === 0);\n  status.classList.toggle('highlight', quantity > 0);\n  note.classList.toggle('muted', quantity === 0);\n}\n\naddButton.addEventListener('click', function () {\n  quantity = quantity + 1;\n  renderCart();\n});\n\nremoveButton.addEventListener('click', function () {\n  if (quantity > 0) {\n    quantity = quantity - 1;\n  }\n  renderCart();\n});\n",
    solutionExplanation:
      "quantity is the single source of truth. Add increments it and calls renderCart(); Remove decrements only inside the quantity > 0 guard and still calls renderCart() so an empty cart is re-rendered at zero. renderCart() derives every visible value from quantity: quantity and total text, singular/plural status, empty/one/discount note, and the empty/filled, muted/highlight classes through classList.toggle with a boolean second argument. Keeping rendering in one function prevents text and classes from drifting out of sync.",
    tests: Object.freeze([
      Object.freeze({ id: "dom-state-quantity-total", label: "Quantity, total and messages", description: "Add clicks render the exact quantity, total, singular/plural status and note messages." }),
      Object.freeze({ id: "dom-state-remove-boundary", label: "Remove never goes negative", description: "Remove at zero and repeated Remove keep quantity and total at zero." }),
      Object.freeze({ id: "dom-state-empty-visuals", label: "Empty and filled visual state", description: "Cart, status and note classes follow the empty/non-empty state after controlled clicks." }),
    ]),
    skillChecks: Object.freeze({
      "web.js-dom-state.apply": Object.freeze(["dom-state-quantity-total", "dom-state-remove-boundary", "dom-state-empty-visuals"]),
    }),
  }),
  Object.freeze({
    id: "atlas.js-dom-debugging",
    moduleId: ATLAS_JS_DOM_MODULE_ID,
    number: 6,
    kind: "activity",
    version: 1,
    title: "Debugging DOM interactions",
    summary: "Diagnose a broken interactive cart: wrong singular/plural text, Remove going below zero, Reset setting one item and visual classes that never clear.",
    skill: "web.js-dom-debugging.apply",
    skills: Object.freeze(["web.js-dom-debugging.apply"]),
    evaluationRef: "atlas:atlas.js-dom-debugging@1",
    entry: null,
    entryFunctions: Object.freeze([]),
    scenarioCounts: Object.freeze({ fixed: 9, generated: 3 }),
    objectives: Object.freeze([
      "Use failing scenario rows and controlled click sequences to locate wrong text, state and class behaviour.",
      "Repair Remove so it never drops below zero and Reset so it returns the cart to zero.",
      "Synchronize visible messages and classes with the quantity at every boundary.",
    ]),
    prerequisites: Object.freeze([
      "Activities 1-5: selectors, textContent, classList, events and interactive state.",
      "Ability to compare expected and observed values in Run tests.",
    ]),
    explanation:
      "Debugging DOM interactions means comparing the expected page after a controlled click sequence with what the isolated Runner actually rendered. This starter runs without syntax errors but has several logic defects: after two Add clicks #cart-status says '2 item in cart.' and the note already announces a discount; Remove subtracts even when quantity is zero; Reset sets quantity to 1 instead of 0; and renderCart adds classes without removing stale ones, so the cart can be both empty and filled, discount lights up at one item, and status/note stay highlighted when empty. Use Run tests rows to see the exact expected and observed texts and classes, change one cause at a time and re-run. Remember each scenario is isolated: a previous scenario cannot leak state into the next one.",
    guidedExample: Object.freeze({
      title: "Singular and plural from the same state",
      code: "const addButton = document.querySelector('#add-item');\nconst status = document.querySelector('#cart-status');\nlet count = 0;\naddButton.addEventListener('click', function () {\n  count = count + 1;\n  status.textContent = count === 1 ? '1 item in cart.' : count + ' items in cart.';\n});\nconsole.log('debug counter ready');",
      expectedOutput: "debug counter ready",
      note: "The handler chooses the singular message only for count === 1 and the plural message otherwise, instead of using one fixed suffix for every count.",
    }),
    brief:
      "The Harbor & Pine interactive cart starter is broken in several places. Diagnose the wrong singular/plural status and note, the negative quantity after Remove on an empty cart, the Reset that leaves one item, and the stale cart/status/note classes. Repair the script so Add, Remove, Reset, texts, totals and classes all match the cart contract.",
    tasks: Object.freeze([
      "Fix status and note messages for quantity 0, 1 and 2 or more.",
      "In the Remove handler, only decrement when quantity > 0; still call renderCart() so zero is rendered.",
      "In the Reset handler, set quantity = 0 and call renderCart().",
      "In renderCart(), use classList.toggle with boolean conditions: cart empty/filled, cart discount only when quantity >= 2, status muted/highlight, note muted/discount.",
      "Keep the same selectors and synchronous code; do not add browser APIs, timers, storage or network calls.",
    ]),
    starterCode:
      "const addButton = document.querySelector('#add-item');\nconst removeButton = document.querySelector('#remove-item');\nconst resetButton = document.querySelector('#reset-cart');\nconst quantityDisplay = document.querySelector('#cart-quantity');\nconst totalDisplay = document.querySelector('#cart-total');\nconst status = document.querySelector('#cart-status');\nconst note = document.querySelector('#cart-note');\nconst cart = document.querySelector('#cart');\nconst UNIT_PRICE = 40;\nlet quantity = 0;\n\nfunction renderCart() {\n  quantityDisplay.textContent = 'Quantity: ' + quantity;\n  totalDisplay.textContent = 'Total: ' + (quantity * UNIT_PRICE) + ' €';\n  if (quantity === 0) {\n    status.textContent = 'Cart is empty.';\n    note.textContent = 'Add an item to start.';\n  } else {\n    status.textContent = quantity + ' item in cart.';\n    note.textContent = 'Quantity discount available.';\n  }\n  cart.classList.add('empty');\n  cart.classList.add('filled');\n  cart.classList.toggle('discount', quantity > 0);\n  status.classList.add('highlight');\n  note.classList.remove('muted');\n}\n\naddButton.addEventListener('click', function () {\n  quantity = quantity + 1;\n  renderCart();\n});\n\nremoveButton.addEventListener('click', function () {\n  quantity = quantity - 1;\n  renderCart();\n});\n\nresetButton.addEventListener('click', function () {\n  quantity = 1;\n  renderCart();\n});\n",
    hints: Object.freeze([
      "Run tests on two Add clicks: the status says '2 item in cart.' and the one-item note already says a discount is available. Branch on quantity === 0, quantity === 1 and the plural case, and set the note to 'Add one more item for a discount.' for exactly one item.",
      "Remove from empty and repeated Remove produce negative quantity and total, and Reset after adding leaves one item. Guard Remove with quantity > 0 and make Reset set quantity = 0 before calling renderCart().",
      "Classes are added but stale tokens are never removed. Use classList.toggle('empty', quantity === 0), toggle('filled', quantity > 0), toggle('discount', quantity >= 2) on the cart; on status toggle('muted', quantity === 0) and toggle('highlight', quantity > 0); on note toggle('muted', quantity === 0) and toggle('discount', quantity >= 2).",
    ]),
    solutionCode:
      "const addButton = document.querySelector('#add-item');\nconst removeButton = document.querySelector('#remove-item');\nconst resetButton = document.querySelector('#reset-cart');\nconst quantityDisplay = document.querySelector('#cart-quantity');\nconst totalDisplay = document.querySelector('#cart-total');\nconst status = document.querySelector('#cart-status');\nconst note = document.querySelector('#cart-note');\nconst cart = document.querySelector('#cart');\nconst UNIT_PRICE = 40;\nlet quantity = 0;\n\nfunction renderCart() {\n  quantityDisplay.textContent = 'Quantity: ' + quantity;\n  totalDisplay.textContent = 'Total: ' + (quantity * UNIT_PRICE) + ' €';\n  if (quantity === 0) {\n    status.textContent = 'Cart is empty.';\n    note.textContent = 'Add an item to start.';\n  } else if (quantity === 1) {\n    status.textContent = '1 item in cart.';\n    note.textContent = 'Add one more item for a discount.';\n  } else {\n    status.textContent = quantity + ' items in cart.';\n    note.textContent = 'Quantity discount available.';\n  }\n  cart.classList.toggle('empty', quantity === 0);\n  cart.classList.toggle('filled', quantity > 0);\n  cart.classList.toggle('discount', quantity >= 2);\n  status.classList.toggle('muted', quantity === 0);\n  status.classList.toggle('highlight', quantity > 0);\n  note.classList.toggle('muted', quantity === 0);\n  note.classList.toggle('discount', quantity >= 2);\n}\n\naddButton.addEventListener('click', function () {\n  quantity = quantity + 1;\n  renderCart();\n});\n\nremoveButton.addEventListener('click', function () {\n  if (quantity > 0) {\n    quantity = quantity - 1;\n  }\n  renderCart();\n});\n\nresetButton.addEventListener('click', function () {\n  quantity = 0;\n  renderCart();\n});\n",
    solutionExplanation:
      "The repaired renderCart derives every message and class from quantity. Two Add clicks now produce '2 items in cart.' and the discount note, while one item keeps the singular message and the one-more-item note. Remove only decrements when quantity is above zero, so the empty cart can never show a negative quantity or total. Reset sets quantity back to zero and re-renders. classList.toggle with a boolean second argument both adds and removes tokens, so stale empty/filled, muted/highlight and discount classes disappear exactly when their condition becomes false.",
    tests: Object.freeze([
      Object.freeze({ id: "dom-debug-content", label: "Status, note and total texts repaired", description: "Zero, one and multiple item states show correct singular/plural status, note and total." }),
      Object.freeze({ id: "dom-debug-remove-floor", label: "Remove boundary repaired", description: "Remove at zero and repeated Remove never create a negative quantity or total." }),
      Object.freeze({ id: "dom-debug-reset-and-classes", label: "Reset and visual classes repaired", description: "Reset returns to zero, later Add works again, and cart/status/note classes match each state." }),
    ]),
    skillChecks: Object.freeze({
      "web.js-dom-debugging.apply": Object.freeze(["dom-debug-content", "dom-debug-remove-floor", "dom-debug-reset-and-classes"]),
    }),
  }),
]);

export const ATLAS_JS_DOM_PROJECT = Object.freeze({
  id: "atlas.js-dom-interactive-cart",
  moduleId: ATLAS_JS_DOM_MODULE_ID,
  number: 7,
  kind: "project",
  version: 1,
  title: "Mini-project - Harbor & Pine interactive cart",
  summary: "Build the complete Harbor & Pine interactive cart with Add, Remove, Reset, quantity, total, empty/filled messages and visual classes.",
  skills: Object.freeze([
    "web.js-dom-select.apply",
    "web.js-dom-text.apply",
    "web.js-dom-classes.apply",
    "web.js-dom-events.apply",
    "web.js-dom-state.apply",
  ]),
  evaluationRef: "atlas:atlas.js-dom-interactive-cart@1",
  entry: null,
  entryFunctions: Object.freeze([]),
  scenarioCounts: Object.freeze({ fixed: 10, generated: 5 }),
  objectives: Object.freeze([
    "Coordinate selectors, textContent, classList and three click listeners in one interactive script.",
    "Keep quantity as the source of truth, update every text and class from it and never allow a negative quantity.",
    "Handle empty, one-item, discounted, repeated Remove, Reset and post-Reset interactions with a fresh state per scenario.",
  ]),
  prerequisites: Object.freeze([
    "Module 2: variables, conditions, functions and synchronous logic.",
    "Module 3 activities 1-6: selectors, textContent, classes, events, state and debugging.",
  ]),
  explanation:
    "The interactive cart combines everything from Module 3. The fixture contains a fixed unit price of 40 €, three buttons (#add-item, #remove-item, #reset-cart) and four live text nodes (#cart-quantity, #cart-total, #cart-status, #cart-note) plus the cart, status and note containers. Keep let quantity = 0 as the single source of truth. Register one click listener per button. Add increments quantity, Remove decrements only above zero, Reset sets zero, and every handler calls one renderCart() function. That function must update quantity and total text, choose the exact empty / one / plural status and note, and synchronize classes: #cart is empty or filled and gains discount from two items upward; #cart-status is muted only when empty and highlight otherwise; #cart-note is muted only when empty and discount from two items upward. Every scenario runs in a fresh isolated context with a fresh virtual DOM, so no state may leak between scenarios. This is a local fictional preview with no payment, remote API or personal data; only host-controlled clicks and the existing virtual DOM subset are used.",
  guidedExample: Object.freeze({
    title: "Cart skeleton with one listener and one render function",
    code: "const addButton = document.querySelector('#add-item');\nconst status = document.querySelector('#cart-status');\nlet count = 0;\naddButton.addEventListener('click', function () {\n  count = count + 1;\n  status.textContent = count === 1 ? '1 item in cart.' : count + ' items in cart.';\n});\nconsole.log('cart skeleton ready');",
    expectedOutput: "cart skeleton ready",
    note: "The skeleton shows the pattern for one button. The project extends it to Add, Remove, Reset, quantity, total, note and all visual classes, keeping one render function as the source of every visible update.",
  }),
  brief:
    "Harbor & Pine needs its complete interactive cart. Implement Add, Remove and Reset on the built-in page, keep quantity and total correct, never allow a negative quantity, render the empty/one/plural status and note, and keep the empty/filled/discount/highlight/muted classes synchronized with each state. No payment, remote API, personal data, storage or asynchronous code is involved.",
  tasks: Object.freeze([
    "Select the three buttons and the five mutable elements (#cart, #cart-status, #cart-note, #cart-quantity, #cart-total) with supported selectors.",
    "Keep let quantity = 0 and UNIT_PRICE = 40. Add increments quantity; Remove decrements only when quantity > 0; Reset sets quantity = 0. Each handler calls renderCart().",
    "renderCart() sets 'Quantity: ' + quantity and 'Total: ' + (quantity * 40) + ' €'.",
    "Status: 'Cart is empty.' at 0, '1 item in cart.' at 1 and quantity + ' items in cart.' at 2 or more.",
    "Note: 'Add an item to start.' at 0, 'Add one more item for a discount.' at 1 and 'Quantity discount available.' at 2 or more.",
    "Classes: #cart toggles empty (quantity === 0), filled (quantity > 0) and discount (quantity >= 2); #cart-status toggles muted (quantity === 0) and highlight (quantity > 0); #cart-note toggles muted (quantity === 0) and discount (quantity >= 2).",
    "Use only synchronous JavaScript, document.querySelector, textContent, classList and addEventListener('click', ...). No innerHTML, querySelectorAll, timers, storage, network or browser APIs.",
  ]),
  starterCode:
    "const addButton = document.querySelector('#add-item');\nconst removeButton = document.querySelector('#remove-item');\nconst resetButton = document.querySelector('#reset-cart');\nconst quantityDisplay = document.querySelector('#cart-quantity');\nconst totalDisplay = document.querySelector('#cart-total');\nconst status = document.querySelector('#cart-status');\nconst note = document.querySelector('#cart-note');\nconst cart = document.querySelector('#cart');\nconst UNIT_PRICE = 40;\nlet quantity = 0;\n\nfunction renderCart() {\n  quantityDisplay.textContent = 'Quantity: ' + quantity;\n  totalDisplay.textContent = 'Total: 0 €';\n  status.textContent = 'Cart is empty.';\n  note.textContent = 'Add an item to start.';\n}\n\naddButton.addEventListener('click', function () {\n  quantity = quantity + 1;\n  renderCart();\n});\n\nremoveButton.addEventListener('click', function () {\n  // TODO: decrement only when quantity > 0 and call renderCart().\n});\n\nresetButton.addEventListener('click', function () {\n  // TODO: set quantity to 0 and call renderCart().\n});\n",
  hints: Object.freeze([
    "Build renderCart() first: derive quantity text, total, status and note from the single quantity variable with if / else if / else for 0, 1 and 2 or more.",
    "In the handlers, Add increments and calls renderCart(); Remove guards with if (quantity > 0) before decrementing and still calls renderCart(); Reset sets quantity = 0 and calls renderCart(). This guarantees zero never becomes negative and post-Reset Add starts from zero.",
    "For visual states use classList.toggle(token, boolean): cart empty = quantity === 0, filled = quantity > 0, discount = quantity >= 2; status muted = quantity === 0, highlight = quantity > 0; note muted = quantity === 0, discount = quantity >= 2. The boolean form removes stale tokens automatically.",
  ]),
  solutionCode:
    "const addButton = document.querySelector('#add-item');\nconst removeButton = document.querySelector('#remove-item');\nconst resetButton = document.querySelector('#reset-cart');\nconst quantityDisplay = document.querySelector('#cart-quantity');\nconst totalDisplay = document.querySelector('#cart-total');\nconst status = document.querySelector('#cart-status');\nconst note = document.querySelector('#cart-note');\nconst cart = document.querySelector('#cart');\nconst UNIT_PRICE = 40;\nlet quantity = 0;\n\nfunction renderCart() {\n  quantityDisplay.textContent = 'Quantity: ' + quantity;\n  totalDisplay.textContent = 'Total: ' + (quantity * UNIT_PRICE) + ' €';\n  if (quantity === 0) {\n    status.textContent = 'Cart is empty.';\n    note.textContent = 'Add an item to start.';\n  } else if (quantity === 1) {\n    status.textContent = '1 item in cart.';\n    note.textContent = 'Add one more item for a discount.';\n  } else {\n    status.textContent = quantity + ' items in cart.';\n    note.textContent = 'Quantity discount available.';\n  }\n  cart.classList.toggle('empty', quantity === 0);\n  cart.classList.toggle('filled', quantity > 0);\n  cart.classList.toggle('discount', quantity >= 2);\n  status.classList.toggle('muted', quantity === 0);\n  status.classList.toggle('highlight', quantity > 0);\n  note.classList.toggle('muted', quantity === 0);\n  note.classList.toggle('discount', quantity >= 2);\n}\n\naddButton.addEventListener('click', function () {\n  quantity = quantity + 1;\n  renderCart();\n});\n\nremoveButton.addEventListener('click', function () {\n  if (quantity > 0) {\n    quantity = quantity - 1;\n  }\n  renderCart();\n});\n\nresetButton.addEventListener('click', function () {\n  quantity = 0;\n  renderCart();\n});\n",
  solutionExplanation:
    "The project keeps quantity as the single source of truth and one renderCart() function as the single place that translates state into DOM text and classes. Add increments quantity; Remove only decrements inside quantity > 0 and still calls renderCart(), so zero is stable; Reset always returns to zero and renders the empty state. renderCart chooses the empty, exactly-one and plural messages, computes the total from the fixed 40 € unit price and uses classList.toggle with boolean second arguments so empty/filled, muted/highlight and discount classes are both added and removed as needed. Because every handler re-renders from quantity, an interaction after Reset starts cleanly from zero, and repeated Remove clicks cannot produce a negative quantity or total.",
  evaluationNote:
    "Project checks are mapped to the five applied Module 3 skills: selection, text content, visual classes, click events and interactive state. A partial cart can demonstrate only the checks that pass; the debugging skill remains assessed by Activity 6. Module 3 is an experimental preview with no durable credit or saved attempt.",
  tests: Object.freeze([
    Object.freeze({ id: "cart-empty-state", label: "Empty cart state", description: "Initial load and Remove/Add-Remove sequences render the empty quantity, total, status and note." }),
    Object.freeze({ id: "cart-add-updates", label: "Add updates quantity, total and messages", description: "One, two and four Add clicks render exact quantity, total, singular/plural status and note." }),
    Object.freeze({ id: "cart-remove-floor", label: "Remove never goes below zero", description: "Remove on an empty cart and repeated Remove clicks stay at quantity zero and total zero." }),
    Object.freeze({ id: "cart-reset", label: "Reset and interaction after Reset", description: "Reset returns every text and class to empty, and a later Add starts again from zero." }),
    Object.freeze({ id: "cart-visual-classes", label: "Visual classes follow cart state", description: "Cart empty/filled/discount, status muted/highlight and note muted/discount are correct after Add, Remove, Reset and discount transitions." }),
  ]),
  skillChecks: Object.freeze({
    "web.js-dom-select.apply": Object.freeze(["cart-empty-state"]),
    "web.js-dom-text.apply": Object.freeze(["cart-add-updates", "cart-remove-floor"]),
    "web.js-dom-classes.apply": Object.freeze(["cart-visual-classes"]),
    "web.js-dom-events.apply": Object.freeze(["cart-add-updates", "cart-reset"]),
    "web.js-dom-state.apply": Object.freeze(["cart-remove-floor", "cart-reset", "cart-visual-classes"]),
  }),
});

export const ATLAS_JS_DOM_WORK_ITEMS = Object.freeze([...ATLAS_JS_DOM_ACTIVITIES, ATLAS_JS_DOM_PROJECT]);

export const ATLAS_JS_DOM_MODULE = Object.freeze({
  id: ATLAS_JS_DOM_MODULE_ID,
  number: 3,
  title: "Module 3 - JavaScript DOM & Events",
  summary: "Experimental preview: six progressive DOM and events activities plus an interactive Harbor & Pine cart mini-project, using the existing isolated virtual DOM. No durable credit or Module 3 persistence yet.",
  activityIds: Object.freeze(ATLAS_JS_DOM_ACTIVITIES.map((item) => item.id)),
  projectId: ATLAS_JS_DOM_PROJECT.id,
  workItemIds: Object.freeze(ATLAS_JS_DOM_WORK_ITEMS.map((item) => item.id)),
  version: ATLAS_JS_DOM_VERSION,
});

for (const item of ATLAS_JS_DOM_WORK_ITEMS) deepFreeze(item);
deepFreeze(ATLAS_JS_DOM_MODULE);
deepFreeze(ATLAS_JS_DOM_SKILLS);

function freezeReferential(item) {
  const skills = item.skills ?? (item.skill ? [item.skill] : []);
  const checks = item.tests.map((test) => test.id);
  for (const skill of skills) {
    const mapped = item.skillChecks?.[skill];
    if (!Array.isArray(mapped) || mapped.length === 0) throw Error(`Module 3 referential ${item.evaluationRef}: missing skill mapping for ${skill}.`);
    for (const checkId of mapped) {
      if (!checks.includes(checkId)) throw Error(`Module 3 referential ${item.evaluationRef}: skill ${skill} maps unknown check ${checkId}.`);
    }
  }
  for (const checkId of Object.values(item.skillChecks ?? {}).flat()) {
    if (!checks.includes(checkId)) throw Error(`Module 3 referential ${item.evaluationRef}: unknown check ${checkId}.`);
  }
  return deepFreeze({
    activityId: item.id,
    version: item.version,
    moduleId: ATLAS_JS_DOM_MODULE_ID,
    edition: ATLAS_JS_DOM_VERSION,
    evaluationRef: item.evaluationRef,
    policy: ATLAS_JS_DOM_POLICY,
    durableCredit: false,
    persisted: false,
    checks: [...checks],
    gates: [...ATLAS_JS_DOM_GATES],
    skills: [...skills],
    skillChecks: Object.fromEntries(Object.entries(item.skillChecks ?? {}).map(([skill, list]) => [skill, [...list]])),
    fixedScenarioCount: item.scenarioCounts.fixed,
    generatedScenarioCount: item.scenarioCounts.generated,
  });
}

export const ATLAS_JS_DOM_REFERENTIALS = Object.freeze(Object.fromEntries(
  ATLAS_JS_DOM_WORK_ITEMS.map((item) => {
    const ref = freezeReferential(item);
    return [ref.evaluationRef, ref];
  }),
));

const ITEM_BY_ID = new Map(ATLAS_JS_DOM_WORK_ITEMS.map((item) => [item.id, item]));

export function getAtlasJsDomItem(id) {
  return ITEM_BY_ID.get(id) ?? null;
}

export function getAtlasJsDomReferential(itemOrId, version = undefined) {
  const candidate = typeof itemOrId === "string" ? ITEM_BY_ID.get(itemOrId) : itemOrId;
  const item = candidate ? ITEM_BY_ID.get(candidate.id) : null;
  if (!item) return null;
  const resolvedVersion = version === undefined ? item.version : version;
  if (!Number.isInteger(resolvedVersion) || resolvedVersion <= 0) return null;
  return ATLAS_JS_DOM_REFERENTIALS[`atlas:${item.id}@${resolvedVersion}`] ?? null;
}

export function domCurriculumDisplayList() {
  return ATLAS_JS_DOM_WORK_ITEMS.map((item) => ({
    id: item.id,
    number: item.number,
    kind: item.kind,
    title: item.title,
    skills: item.skills ?? (item.skill ? [item.skill] : []),
  }));
}

// --- Host-side expected DOM model (independent from learner code) -----------

const ITEM_OBSERVE_IDS = Object.freeze({
  "atlas.js-dom-selecting": Object.freeze(["shop-title", "shop-subtitle", "product-name"]),
  "atlas.js-dom-updating": Object.freeze(["cart-title", "product-price", "stock-status"]),
  "atlas.js-dom-classes": Object.freeze(["stock-status", "cart-note", "product-name"]),
  "atlas.js-dom-events": Object.freeze(["cart-status", "cart-total", "cart-note"]),
  "atlas.js-dom-state": Object.freeze(["cart-quantity", "cart-total", "cart-status", "cart-note"]),
  "atlas.js-dom-debugging": Object.freeze(["cart-quantity", "cart-total", "cart-status", "cart-note"]),
  "atlas.js-dom-interactive-cart": Object.freeze(["cart-quantity", "cart-total", "cart-status", "cart-note"]),
});

const BUTTON_TARGETS = Object.freeze(["add-item", "remove-item", "reset-cart"]);

function sortedClasses(list) {
  return [...new Set(list)].sort();
}

function randomInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

function countTarget(clicks, target) {
  return clicks.filter((entry) => entry === target).length;
}

function simulateCart(clicks, { resetEnabled = true } = {}) {
  let quantity = 0;
  for (const target of clicks) {
    if (target === "add-item") {
      quantity += 1;
    } else if (target === "remove-item") {
      if (quantity > 0) quantity -= 1;
    } else if (target === "reset-cart" && resetEnabled) {
      quantity = 0;
    }
  }
  return quantity;
}

function cartTexts(quantity, { includeDiscountNote = true } = {}) {
  let status;
  let note;
  if (quantity === 0) {
    status = "Cart is empty.";
    note = "Add an item to start.";
  } else if (quantity === 1) {
    status = "1 item in cart.";
    note = "Add one more item for a discount.";
  } else {
    status = quantity + " items in cart.";
    note = includeDiscountNote ? "Quantity discount available." : "Add one more item for a discount.";
  }
  return {
    quantity: "Quantity: " + quantity,
    total: "Total: " + (quantity * 40) + " €",
    status,
    note,
  };
}

function expectedFullCart(quantity) {
  const texts = cartTexts(quantity);
  return {
    texts: {
      "cart-quantity": texts.quantity,
      "cart-total": texts.total,
      "cart-status": texts.status,
      "cart-note": texts.note,
    },
    classes: {
      cart: sortedClasses(quantity === 0 ? ["cart", "empty"] : quantity >= 2 ? ["cart", "filled", "discount"] : ["cart", "filled"]),
      "cart-status": sortedClasses(quantity === 0 ? ["status", "muted"] : ["status", "highlight"]),
      "cart-note": sortedClasses(quantity === 0 ? ["note", "muted"] : quantity >= 2 ? ["note", "discount"] : ["note"]),
    },
  };
}

function expectedFor(itemId, clicks) {
  if (itemId === "atlas.js-dom-selecting") {
    return {
      texts: {
        "shop-title": "Harbor & Pine Workshop",
        "shop-subtitle": "Fictional outdoor furniture workshop",
        "product-name": "Featured: Ash lounge chair",
      },
      classes: {},
    };
  }
  if (itemId === "atlas.js-dom-updating") {
    return {
      texts: {
        "cart-title": "Cart for Ash lounge chair",
        "product-price": "Unit price: 40 €",
        "stock-status": "Stock status: In stock",
      },
      classes: {},
    };
  }
  if (itemId === "atlas.js-dom-classes") {
    return {
      texts: {
        "stock-status": "In stock",
        "cart-note": "Add an item to start.",
        "product-name": "Ash lounge chair",
      },
      classes: {
        product: sortedClasses(["product", "featured"]),
        "stock-status": sortedClasses(["status", "available"]),
        "cart-note": sortedClasses(["note"]),
      },
    };
  }
  if (itemId === "atlas.js-dom-events") {
    const clicked = clicks.includes("add-item");
    return {
      texts: {
        "cart-status": clicked ? "Item added to cart." : "Cart is empty.",
        "cart-total": "Total: 0 €",
        "cart-note": "Add an item to start.",
      },
      classes: {
        "cart-status": sortedClasses(clicked ? ["status", "highlight"] : ["status", "muted"]),
      },
    };
  }
  if (itemId === "atlas.js-dom-state") {
    const quantity = simulateCart(clicks, { resetEnabled: false });
    const texts = cartTexts(quantity, { includeDiscountNote: true });
    return {
      texts: {
        "cart-quantity": texts.quantity,
        "cart-total": texts.total,
        "cart-status": texts.status,
        "cart-note": texts.note,
      },
      classes: {
        cart: sortedClasses(quantity === 0 ? ["cart", "empty"] : ["cart", "filled"]),
        "cart-status": sortedClasses(quantity === 0 ? ["status", "muted"] : ["status", "highlight"]),
        "cart-note": sortedClasses(quantity === 0 ? ["note", "muted"] : ["note"]),
      },
    };
  }
  if (itemId === "atlas.js-dom-debugging" || itemId === "atlas.js-dom-interactive-cart") {
    const expected = expectedFullCart(simulateCart(clicks, { resetEnabled: true }));
    return { texts: expected.texts, classes: expected.classes };
  }
  throw Error("No Module 3 expected model for item " + itemId);
}

// --- Fixed and generated scenarios ------------------------------------------

const FIXED_SPECS = Object.freeze({
  "atlas.js-dom-selecting": Object.freeze([
    Object.freeze({ id: "select-initial", label: "Initial load with id, class and tag selections", clicks: Object.freeze([]), checkId: "dom-select-id-class" }),
    Object.freeze({ id: "select-after-heading-click", label: "Controlled click on the heading leaves selected text unchanged", clicks: Object.freeze(["product-name"]), checkId: "dom-select-tag" }),
    Object.freeze({ id: "select-after-static-clicks", label: "Two unrelated controlled clicks leave selected text unchanged", clicks: Object.freeze(["shop-title", "product-price"]), checkId: "dom-select-id-class" }),
  ]),
  "atlas.js-dom-updating": Object.freeze([
    Object.freeze({ id: "update-initial", label: "Initial content updates for cart title, price and stock", clicks: Object.freeze([]), checkId: "dom-text-title" }),
    Object.freeze({ id: "update-after-product-click", label: "Controlled click on the product name leaves text updates unchanged", clicks: Object.freeze(["product-name"]), checkId: "dom-text-price" }),
    Object.freeze({ id: "update-after-static-clicks", label: "Two unrelated controlled clicks leave updated copy unchanged", clicks: Object.freeze(["cart-total", "product-price"]), checkId: "dom-text-title" }),
  ]),
  "atlas.js-dom-classes": Object.freeze([
    Object.freeze({ id: "classes-initial", label: "Initial visual classes: featured product, available stock and active note", clicks: Object.freeze([]), checkId: "dom-class-add-remove" }),
    Object.freeze({ id: "classes-after-note-click", label: "Controlled click on the cart total leaves visual classes unchanged", clicks: Object.freeze(["cart-total"]), checkId: "dom-class-toggle" }),
    Object.freeze({ id: "classes-after-static-clicks", label: "Two unrelated controlled clicks leave visual classes unchanged", clicks: Object.freeze(["product-price", "cart-title"]), checkId: "dom-class-add-remove" }),
  ]),
  "atlas.js-dom-events": Object.freeze([
    Object.freeze({ id: "event-no-click", label: "Before any controlled click the cart status stays empty", clicks: Object.freeze([]), checkId: "dom-event-target" }),
    Object.freeze({ id: "event-one-add", label: "One controlled click on #add-item updates status text and classes", clicks: Object.freeze(["add-item"]), checkId: "dom-event-click" }),
    Object.freeze({ id: "event-unrelated-target", label: "Clicks on unrelated elements do not trigger the Add handler", clicks: Object.freeze(["product-name", "cart-title"]), checkId: "dom-event-target" }),
    Object.freeze({ id: "event-two-adds", label: "Two controlled clicks on #add-item keep the updated status", clicks: Object.freeze(["add-item", "add-item"]), checkId: "dom-event-click" }),
    Object.freeze({ id: "event-unrelated-then-add", label: "Unrelated clicks around an Add click still update status once", clicks: Object.freeze(["product-price", "add-item", "cart-note"]), checkId: "dom-event-click" }),
  ]),
  "atlas.js-dom-state": Object.freeze([
    Object.freeze({ id: "state-empty", label: "Empty cart before any controlled click", clicks: Object.freeze([]), checkId: "dom-state-empty-visuals" }),
    Object.freeze({ id: "state-single-add", label: "One Add click renders one item and 40 €", clicks: Object.freeze(["add-item"]), checkId: "dom-state-quantity-total" }),
    Object.freeze({ id: "state-multiple-adds", label: "Three Add clicks render three items and 120 €", clicks: Object.freeze(["add-item", "add-item", "add-item"]), checkId: "dom-state-quantity-total" }),
    Object.freeze({ id: "state-add-then-remove", label: "Add then Remove returns to the empty cart state", clicks: Object.freeze(["add-item", "remove-item"]), checkId: "dom-state-empty-visuals" }),
    Object.freeze({ id: "state-remove-from-empty", label: "Remove on an empty cart keeps quantity and total at zero", clicks: Object.freeze(["remove-item"]), checkId: "dom-state-remove-boundary" }),
    Object.freeze({ id: "state-repeated-remove", label: "Repeated Remove clicks never create a negative quantity", clicks: Object.freeze(["add-item", "add-item", "remove-item", "remove-item", "remove-item"]), checkId: "dom-state-remove-boundary" }),
  ]),
  "atlas.js-dom-debugging": Object.freeze([
    Object.freeze({ id: "debug-empty", label: "Debug: empty cart renders empty text and classes", clicks: Object.freeze([]), checkId: "dom-debug-content" }),
    Object.freeze({ id: "debug-single-add", label: "Debug: one Add click renders singular status and one-more-item note", clicks: Object.freeze(["add-item"]), checkId: "dom-debug-content" }),
    Object.freeze({ id: "debug-two-adds", label: "Debug: two Add clicks render plural status, discount note and classes", clicks: Object.freeze(["add-item", "add-item"]), checkId: "dom-debug-content" }),
    Object.freeze({ id: "debug-remove-empty", label: "Debug: Remove on an empty cart stays at zero", clicks: Object.freeze(["remove-item"]), checkId: "dom-debug-remove-floor" }),
    Object.freeze({ id: "debug-add-remove", label: "Debug: Add then Remove returns cleanly to zero", clicks: Object.freeze(["add-item", "remove-item"]), checkId: "dom-debug-remove-floor" }),
    Object.freeze({ id: "debug-repeated-remove", label: "Debug: repeated Remove clicks do not go negative", clicks: Object.freeze(["add-item", "remove-item", "remove-item"]), checkId: "dom-debug-remove-floor" }),
    Object.freeze({ id: "debug-reset", label: "Debug: Reset after two Adds returns to the empty cart", clicks: Object.freeze(["add-item", "add-item", "reset-cart"]), checkId: "dom-debug-reset-and-classes" }),
    Object.freeze({ id: "debug-after-reset", label: "Debug: a new Add after Reset starts again from one item", clicks: Object.freeze(["add-item", "add-item", "reset-cart", "add-item"]), checkId: "dom-debug-reset-and-classes" }),
    Object.freeze({ id: "debug-discount-clears", label: "Debug: Remove from two items clears discount text and classes", clicks: Object.freeze(["add-item", "add-item", "remove-item"]), checkId: "dom-debug-reset-and-classes" }),
  ]),
  "atlas.js-dom-interactive-cart": Object.freeze([
    Object.freeze({ id: "initial-empty", label: "Project: initial empty cart with empty classes and messages", clicks: Object.freeze([]), checkId: "cart-empty-state" }),
    Object.freeze({ id: "remove-from-empty", label: "Project: Remove on an empty cart keeps quantity and total at zero", clicks: Object.freeze(["remove-item"]), checkId: "cart-remove-floor" }),
    Object.freeze({ id: "single-add", label: "Project: one Add click renders one item, 40 € and filled classes", clicks: Object.freeze(["add-item"]), checkId: "cart-add-updates" }),
    Object.freeze({ id: "two-adds-discount", label: "Project: two Add clicks enable discount text and classes", clicks: Object.freeze(["add-item", "add-item"]), checkId: "cart-visual-classes" }),
    Object.freeze({ id: "add-then-remove", label: "Project: Add then Remove returns to the empty cart", clicks: Object.freeze(["add-item", "remove-item"]), checkId: "cart-empty-state" }),
    Object.freeze({ id: "repeated-remove-below-zero", label: "Project: repeated Remove clicks never produce a negative cart", clicks: Object.freeze(["add-item", "remove-item", "remove-item", "remove-item"]), checkId: "cart-remove-floor" }),
    Object.freeze({ id: "reset-after-three-adds", label: "Project: Reset after three Adds clears quantity, total, messages and classes", clicks: Object.freeze(["add-item", "add-item", "add-item", "reset-cart"]), checkId: "cart-reset" }),
    Object.freeze({ id: "new-interaction-after-reset", label: "Project: Add after Reset starts again from one item", clicks: Object.freeze(["add-item", "add-item", "reset-cart", "add-item"]), checkId: "cart-reset" }),
    Object.freeze({ id: "four-adds-total", label: "Project: four Add clicks total 160 € with plural messages", clicks: Object.freeze(["add-item", "add-item", "add-item", "add-item"]), checkId: "cart-add-updates" }),
    Object.freeze({ id: "discount-removed-on-remove", label: "Project: Remove from two items clears discount text and classes", clicks: Object.freeze(["add-item", "add-item", "remove-item"]), checkId: "cart-visual-classes" }),
  ]),
});

const GENERATED_CHECKS = Object.freeze({
  "atlas.js-dom-selecting": Object.freeze(["dom-select-id-class", "dom-select-tag", "dom-select-id-class"]),
  "atlas.js-dom-updating": Object.freeze(["dom-text-title", "dom-text-price", "dom-text-title"]),
  "atlas.js-dom-classes": Object.freeze(["dom-class-add-remove", "dom-class-toggle", "dom-class-add-remove"]),
  "atlas.js-dom-events": Object.freeze(["dom-event-click", "dom-event-target", "dom-event-click"]),
  "atlas.js-dom-state": Object.freeze(["dom-state-quantity-total", "dom-state-remove-boundary", "dom-state-empty-visuals"]),
  "atlas.js-dom-debugging": Object.freeze(["dom-debug-content", "dom-debug-remove-floor", "dom-debug-reset-and-classes"]),
  "atlas.js-dom-interactive-cart": Object.freeze(["cart-empty-state", "cart-add-updates", "cart-remove-floor", "cart-reset", "cart-visual-classes"]),
});

function sequenceKey(clicks) {
  return clicks.join(">");
}

function makeUniqueSequence(rand, used, { minLength, maxLength, targets, accept }) {
  for (let attempt = 0; attempt < 2000; attempt += 1) {
    const length = randomInt(rand, minLength, maxLength);
    const clicks = [];
    for (let index = 0; index < length; index += 1) {
      clicks.push(targets[Math.floor(rand() * targets.length)]);
    }
    if (accept && !accept(clicks)) continue;
    const key = sequenceKey(clicks);
    if (used.has(key)) continue;
    used.add(key);
    return clicks;
  }
  throw Error("Module 3 generated click sequence could not be built within bounds.");
}

function generatedSpecsFor(item, seed) {
  const rand = stream(seed, `atlas-js-dom.${item.id}.generated@1`);
  const used = new Set((FIXED_SPECS[item.id] ?? []).map((spec) => sequenceKey(spec.clicks)));
  const checks = GENERATED_CHECKS[item.id];
  const count = item.scenarioCounts.generated;
  if (!checks || checks.length !== count) throw Error(`Module 3 generated check mapping mismatch for ${item.id}.`);
  const out = [];
  const push = (clicks, index) => {
    out.push(Object.freeze({
      id: `generated-${index + 1}`,
      label: `Generated ${index + 1}: ${clicks.length} controlled click${clicks.length === 1 ? "" : "s"} (${clicks.join(", ")})`,
      clicks: Object.freeze(clicks),
      checkId: checks[index],
      generated: true,
    }));
  };

  if (item.id === "atlas.js-dom-selecting" || item.id === "atlas.js-dom-updating" || item.id === "atlas.js-dom-classes") {
    const pools = {
      "atlas.js-dom-selecting": ["shop-title", "shop-subtitle", "product-name", "product-price"],
      "atlas.js-dom-updating": ["product-name", "cart-title", "cart-total", "product-price"],
      "atlas.js-dom-classes": ["cart-total", "product-price", "cart-title", "stock-status"],
    };
    const targets = pools[item.id];
    for (let index = 0; index < count; index += 1) {
      const clicks = makeUniqueSequence(rand, used, {
        minLength: index + 1,
        maxLength: index + 3,
        targets,
      });
      push(clicks, index);
    }
    return out;
  }

  if (item.id === "atlas.js-dom-events") {
    const clickTargets = ["add-item", "add-item", "product-name", "cart-title", "product-price", "cart-note"];
    const noAddTargets = ["product-name", "cart-title", "product-price", "cart-note"];
    const specs = [
      { minLength: 2, maxLength: 5, targets: clickTargets, accept: (seq) => countTarget(seq, "add-item") >= 1 },
      { minLength: 2, maxLength: 4, targets: noAddTargets, accept: (seq) => countTarget(seq, "add-item") === 0 },
      { minLength: 3, maxLength: 6, targets: clickTargets, accept: (seq) => countTarget(seq, "add-item") >= 1 && seq[0] !== "add-item" },
    ];
    for (let index = 0; index < count; index += 1) {
      push(makeUniqueSequence(rand, used, specs[index]), index);
    }
    return out;
  }

  if (item.id === "atlas.js-dom-state") {
    const targets = ["add-item", "add-item", "remove-item", "remove-item"];
    const specs = [
      { minLength: 3, maxLength: 6, targets, accept: (seq) => countTarget(seq, "add-item") >= 2 && countTarget(seq, "remove-item") >= 1 },
      { minLength: 2, maxLength: 5, targets, accept: (seq) => seq[0] === "remove-item" && countTarget(seq, "remove-item") >= 2 },
      { minLength: 4, maxLength: 7, targets, accept: (seq) => countTarget(seq, "add-item") >= 1 && countTarget(seq, "remove-item") >= 1 },
    ];
    for (let index = 0; index < count; index += 1) {
      push(makeUniqueSequence(rand, used, specs[index]), index);
    }
    return out;
  }

  if (item.id === "atlas.js-dom-debugging") {
    const targets = ["add-item", "add-item", "remove-item", "remove-item", "reset-cart"];
    const specs = [
      { minLength: 3, maxLength: 7, targets, accept: (seq) => countTarget(seq, "add-item") >= 1 && countTarget(seq, "remove-item") >= 1 },
      { minLength: 3, maxLength: 8, targets, accept: (seq) => countTarget(seq, "add-item") >= 1 && countTarget(seq, "reset-cart") >= 1 },
      { minLength: 4, maxLength: 8, targets, accept: (seq) => countTarget(seq, "add-item") >= 1 && countTarget(seq, "remove-item") >= 2 },
    ];
    for (let index = 0; index < count; index += 1) {
      push(makeUniqueSequence(rand, used, specs[index]), index);
    }
    return out;
  }

  if (item.id === "atlas.js-dom-interactive-cart") {
    const targets = ["add-item", "add-item", "remove-item", "remove-item", "reset-cart"];
    const specs = [
      { minLength: 4, maxLength: 7, targets: ["add-item", "add-item", "remove-item"], accept: (seq) => countTarget(seq, "add-item") >= 2 && countTarget(seq, "remove-item") >= 1 },
      { minLength: 3, maxLength: 6, targets: ["remove-item", "add-item", "add-item", "reset-cart"], accept: (seq) => seq[0] === "remove-item" && countTarget(seq, "add-item") >= 1 && countTarget(seq, "remove-item") >= 2 },
      { minLength: 4, maxLength: 8, targets, accept: (seq) => countTarget(seq, "reset-cart") >= 1 && countTarget(seq, "add-item") >= 2 && seq[seq.length - 1] !== "reset-cart" },
      { minLength: 3, maxLength: 7, targets, accept: (seq) => countTarget(seq, "reset-cart") >= 1 && countTarget(seq, "add-item") >= 1 },
      { minLength: 5, maxLength: 9, targets, accept: (seq) => countTarget(seq, "remove-item") >= 2 && countTarget(seq, "add-item") >= 2 && countTarget(seq, "reset-cart") >= 1 },
    ];
    for (let index = 0; index < count; index += 1) {
      push(makeUniqueSequence(rand, used, specs[index]), index);
    }
    return out;
  }

  throw Error("No Module 3 generated scenario family for item " + item.id);
}

export function isValidAtlasJsDomSeed(seed) {
  return Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff;
}

function normalizeDomSeed(seed) {
  if (seed === undefined) return ATLAS_JS_DOM_DEFAULT_SEED;
  if (!isValidAtlasJsDomSeed(seed)) throw Error("Evaluation seed must be an unsigned 32-bit integer.");
  return seed;
}

function makeDomScenario(item, spec) {
  const expected = expectedFor(item.id, spec.clicks);
  const observeIds = ITEM_OBSERVE_IDS[item.id];
  for (const id of observeIds) {
    if (typeof expected.texts[id] !== "string") throw Error(`Module 3 scenario ${item.id}/${spec.id} misses expected text for observed id ${id}.`);
  }
  for (const id of Object.keys(expected.texts)) {
    if (!observeIds.includes(id)) throw Error(`Module 3 scenario ${item.id}/${spec.id} expects text for unobserved id ${id}.`);
  }
  for (const [id, classes] of Object.entries(expected.classes)) {
    if (!Array.isArray(classes) || classes.length === 0 || classes.length > 8) throw Error(`Module 3 scenario ${item.id}/${spec.id} has invalid expected classes for ${id}.`);
  }
  return deepFreeze({
    id: spec.id,
    label: spec.label,
    entry: null,
    args: Object.freeze([]),
    clicks: Object.freeze([...spec.clicks]),
    observeIds: Object.freeze([...observeIds]),
    expectedTexts: Object.freeze({ ...expected.texts }),
    expectedClasses: Object.freeze(Object.fromEntries(Object.entries(expected.classes).map(([id, list]) => [id, Object.freeze([...list])]))),
    checkId: spec.checkId,
    generated: spec.generated === true,
  });
}

export function getAtlasJsDomPlan(itemId, options = {}) {
  const item = getAtlasJsDomItem(itemId);
  if (!item) throw Error("Unknown Module 3 activity or mini-project.");
  const seed = normalizeDomSeed(options && typeof options === "object" ? options.seed : undefined);
  const referential = getAtlasJsDomReferential(item);
  if (!referential) throw Error("Missing Module 3 referential for " + item.id);
  const fixedSpecs = FIXED_SPECS[item.id];
  if (!Array.isArray(fixedSpecs) || fixedSpecs.length !== item.scenarioCounts.fixed) {
    throw Error(`Module 3 fixed scenario count mismatch for ${item.id}.`);
  }
  const generatedSpecs = generatedSpecsFor(item, seed);
  const specs = [...fixedSpecs, ...generatedSpecs];
  const scenarios = specs.map((spec) => makeDomScenario(item, spec));
  const seen = new Set();
  for (const scenario of scenarios) {
    if (seen.has(scenario.id)) throw Error("Duplicate Module 3 scenario id " + scenario.id);
    seen.add(scenario.id);
    if (!referential.checks.includes(scenario.checkId)) throw Error(`Module 3 scenario ${scenario.id} maps unknown check ${scenario.checkId}`);
    if (scenario.clicks.length > 12) throw Error(`Module 3 scenario ${scenario.id} exceeds the controlled click limit.`);
    if (scenario.observeIds.length > 8) throw Error(`Module 3 scenario ${scenario.id} exceeds the DOM observation limit.`);
  }
  return deepFreeze({
    contract: ATLAS_JS_DOM_CONTRACT,
    moduleVersion: ATLAS_JS_DOM_VERSION,
    referentialVersion: item.evaluationRef,
    evaluationRef: item.evaluationRef,
    policy: ATLAS_JS_DOM_POLICY,
    durableCredit: false,
    persisted: false,
    seed,
    fixedScenarioCount: fixedSpecs.length,
    generatedScenarioCount: generatedSpecs.length,
    item,
    referential,
    document: ATLAS_JS_DOM_DOCUMENT,
    scenarios: Object.freeze(scenarios),
  });
}

// --- Host grading (one DOM scenario) ---------------------------------------

function clip(value, max) {
  const text = String(value ?? "");
  return text.length > max ? text.slice(0, max - 3) + "..." : text;
}

function formatExpectedDom(scenario) {
  const textParts = scenario.observeIds.map((id) => `#${id}=${JSON.stringify(clip(scenario.expectedTexts[id], 80))}`);
  const classParts = Object.keys(scenario.expectedClasses ?? {}).map((id) => `#${id} classes=${JSON.stringify(scenario.expectedClasses[id].join(" "))}`);
  return clip([...textParts, ...classParts].join("; "), 1000);
}

function observedDomDisplay(readings, classesById) {
  const parts = [];
  for (const reading of readings) {
    if (!reading || !reading.exists) parts.push(`#${reading?.id ?? "?"}=(missing)`);
    else parts.push(`#${reading.id}=${JSON.stringify(clip(reading.text, 80))}`);
  }
  for (const [id, classes] of Object.entries(classesById)) {
    if (classes === null) parts.push(`#${id} classes=(missing)`);
    else parts.push(`#${id} classes=${JSON.stringify(classes.join(" "))}`);
  }
  return clip(parts.join("; "), 1000);
}

function baseScenarioResult(item, scenario) {
  return {
    scenarioId: scenario.id,
    label: scenario.label,
    status: "not-evaluated",
    reasonCode: "technical",
    expectedDisplay: formatExpectedDom(scenario),
    observedDisplay: "not evaluated",
    explanation: "Not evaluated.",
    technical: "",
    generated: scenario.generated === true,
    checkId: scenario.checkId,
  };
}

function notEvaluated(item, scenario, reasonCode, explanation, technical = "") {
  return {
    ...baseScenarioResult(item, scenario),
    status: "not-evaluated",
    reasonCode,
    observedDisplay: "not evaluated",
    explanation: clip(explanation, 2000),
    technical: clip(technical, 400),
  };
}

function validationNotEvaluated(item, scenario, validation) {
  const code = validation && typeof validation.code === "string" ? validation.code : "out-of-scope";
  const rawMessage = validation && typeof validation.message === "string" ? validation.message : "Source rejected by the synchronous subset validator.";
  const lineInfo = validation && Number.isInteger(validation.line) ? ` (line ${validation.line}${Number.isInteger(validation.column) ? `, column ${validation.column}` : ""})` : "";
  const prefix = code === "syntax-error"
    ? "Not evaluated - syntax error: "
    : code === "code-too-large"
      ? "Not evaluated - source too large: "
      : "Not evaluated - outside the supported synchronous subset: ";
  return notEvaluated(item, scenario, code, prefix + rawMessage + lineInfo);
}

function isOutOfScopeRuntimeError(error) {
  if (!error || typeof error !== "object") return false;
  const name = typeof error.name === "string" ? error.name : "";
  const message = typeof error.message === "string" ? error.message : "";
  return name === "UnsupportedApiError" || name === "UnsupportedSelectorError" || name === "UnsupportedEventError"
    || name === "UnhandledRejectionError" || name === "UnhandledRejectionLimitError"
    || (name === "ReferenceError" && /Unsupported browser API|outside the supported synchronous subset/i.test(message));
}

function snapshotElements(snapshotHtml) {
  const map = new Map();
  const parsed = parseHtml(sanitizeHtml(snapshotHtml).html).root;
  walk(parsed, (node) => {
    if (node.type !== "element") return;
    const id = typeof node.attrs?.id === "string" ? node.attrs.id : null;
    if (!id || map.has(id)) return;
    const classes = typeof node.attrs?.class === "string" ? node.attrs.class.trim().split(/\s+/).filter(Boolean) : [];
    map.set(id, { classes: sortedClasses(classes), text: textContent(node) });
  });
  return map;
}

function verifyDomSnapshotReadings(snapshotHtml, domReadings, observeIds) {
  if (typeof snapshotHtml !== "string" || !Array.isArray(domReadings)) return { ok: false, reason: "missing snapshot or readings" };
  if (domReadings.length !== observeIds.length) return { ok: false, reason: "reading count does not match observed ids" };
  const readings = new Map();
  for (let index = 0; index < domReadings.length; index += 1) {
    const reading = domReadings[index];
    if (!reading || reading.id !== observeIds[index]) return { ok: false, reason: "reading order/id mismatch" };
    if (typeof reading.exists !== "boolean" || typeof reading.text !== "string") return { ok: false, reason: "malformed reading" };
    readings.set(reading.id, reading);
  }
  let parsed;
  try {
    parsed = parseHtml(sanitizeHtml(snapshotHtml).html).root;
  } catch {
    return { ok: false, reason: "snapshot could not be parsed by the ATLAS sanitizer" };
  }
  const byId = new Map();
  walk(parsed, (node) => {
    if (node.type !== "element") return;
    const id = typeof node.attrs?.id === "string" ? node.attrs.id : null;
    if (id && !byId.has(id)) byId.set(id, node);
  });
  for (const id of observeIds) {
    const found = byId.get(id) ?? null;
    const reading = readings.get(id);
    if (!reading) return { ok: false, reason: `missing reading for ${id}` };
    if (reading.exists !== Boolean(found)) return { ok: false, reason: `existence mismatch for ${id}` };
    const expectedText = found ? textContent(found).slice(0, 2000) : "";
    if (reading.text !== expectedText) return { ok: false, reason: `snapshot/reading text mismatch for ${id}` };
  }
  return { ok: true };
}

export function evaluateAtlasJsDomScenario(item, scenario, response) {
  if (!item || !scenario || !scenario.expectedTexts || !scenario.expectedClasses) {
    return notEvaluated(item ?? {}, scenario ?? { observeIds: [], expectedTexts: {}, expectedClasses: {} }, "technical", "Not evaluated - missing Module 3 scenario definition.");
  }
  if (!response || response.type !== "result" || !response.result) {
    const message = typeof response?.message === "string" ? response.message : "The Runner did not return an evaluation result.";
    return notEvaluated(item, scenario, "technical", "Not evaluated - the isolated Runner did not complete this test: " + message, String(response?.reason ?? response?.type ?? ""));
  }
  const result = response.result;
  if (result.kind !== "evaluation") {
    return notEvaluated(item, scenario, "protocol", "Not evaluated - the Runner returned an unexpected result kind.");
  }
  const validation = result.validation;
  if (result.status === "out_of_scope") return validationNotEvaluated(item, scenario, validation);
  if (!validation || validation.ok !== true) {
    if (validation && validation.code === "not-run") {
      return notEvaluated(item, scenario, result.status || "technical", "Not evaluated - the test did not complete in the Runner" + (result.error ? ": " + friendlyJsError(result.error) : "."), technicalJsError(result.error));
    }
    return validationNotEvaluated(item, scenario, validation);
  }
  if (result.status === "error") {
    if (isOutOfScopeRuntimeError(result.error)) {
      return notEvaluated(item, scenario, "out-of-scope", "Not evaluated - outside the supported DOM/virtual-DOM subset: " + friendlyJsError(result.error), technicalJsError(result.error));
    }
    return {
      ...baseScenarioResult(item, scenario),
      status: "failed",
      reasonCode: "runtime-error",
      observedDisplay: "error (" + String(result.error?.name ?? "Error") + ")",
      explanation: "Test failed - the solution raised an error: " + friendlyJsError(result.error),
      technical: clip(technicalJsError(result.error), 400),
    };
  }
  if (result.status !== "ok") {
    return notEvaluated(
      item,
      scenario,
      result.status,
      `Not evaluated - execution did not complete (${result.status}): ${friendlyJsError(result.error) || "technical failure"}`,
      technicalJsError(result.error),
    );
  }

  const readingCheck = verifyDomSnapshotReadings(result.snapshotHtml, result.domReadings, scenario.observeIds);
  if (!readingCheck.ok) {
    return notEvaluated(item, scenario, "protocol", `Not evaluated - technical DOM observation rejected by the host corrector (${readingCheck.reason}).`);
  }
  const elements = snapshotElements(result.snapshotHtml);
  const observedClasses = {};
  for (const id of Object.keys(scenario.expectedClasses)) {
    observedClasses[id] = elements.has(id) ? elements.get(id).classes : null;
  }
  const observedDisplay = observedDomDisplay(result.domReadings, observedClasses);
  const mismatches = [];
  for (const id of scenario.observeIds) {
    const reading = result.domReadings.find((entry) => entry.id === id);
    const expectedText = scenario.expectedTexts[id];
    if (!reading || !reading.exists || reading.text !== expectedText) {
      mismatches.push(`#${id}: expected text ${JSON.stringify(expectedText)}, obtained ${reading?.exists ? JSON.stringify(clip(reading.text, 120)) : "(missing)"}`);
    }
  }
  for (const [id, expectedClasses] of Object.entries(scenario.expectedClasses)) {
    const actualClasses = observedClasses[id];
    if (actualClasses === null) {
      mismatches.push(`#${id} classes: expected ${JSON.stringify(expectedClasses.join(" "))}, obtained (missing)`);
    } else if (JSON.stringify(actualClasses) !== JSON.stringify(expectedClasses)) {
      mismatches.push(`#${id} classes: expected ${JSON.stringify(expectedClasses.join(" "))}, obtained ${JSON.stringify(actualClasses.join(" "))}`);
    }
  }
  if (mismatches.length === 0) {
    return {
      ...baseScenarioResult(item, scenario),
      status: "passed",
      reasonCode: null,
      observedDisplay,
      explanation: `Expected ${formatExpectedDom(scenario)}; obtained ${observedDisplay}.`,
    };
  }
  return {
    ...baseScenarioResult(item, scenario),
    status: "failed",
    reasonCode: "value-mismatch",
    observedDisplay,
    explanation: clip("Test failed - " + mismatches.join("; ") + ".", 2000),
  };
}

export function createAtlasJsDomSkippedResult(item, scenario, previous) {
  const reasonCode = previous?.reasonCode ?? "technical";
  const message = previous?.explanation ? ` Not run because an earlier test was not evaluated (${previous.explanation}).` : "";
  return notEvaluated(item, scenario, reasonCode, "Not evaluated - this test was not run." + message);
}

// --- Integrity-hardened summary with checks, skills and outcomes -----------

const RESULT_KEYS = new Set([
  "scenarioId", "label", "status", "reasonCode", "expectedDisplay", "observedDisplay", "explanation", "technical", "generated", "checkId",
]);
const FAILURE_REASON_CODES = new Set(["value-mismatch", "type-mismatch", "runtime-error"]);
const NOT_EVALUATED_REASON_CODES = new Set([
  "out-of-scope", "syntax-error", "code-too-large", "timeout", "stopped", "memory", "stack",
  "output_limit", "microtask_limit", "dom_limit", "runner_error", "protocol", "technical", "not-run", "error",
]);

function summaryInconsistencyResult(expectedEntry, message) {
  return {
    scenarioId: expectedEntry.id,
    label: expectedEntry.label,
    status: "not-evaluated",
    reasonCode: "technical",
    expectedDisplay: "not evaluated",
    observedDisplay: "not evaluated",
    explanation: `Not evaluated - ${message}.`,
    technical: "",
    generated: expectedEntry.generated === true,
    checkId: expectedEntry.checkId,
  };
}

function validateDomResultShape(result, expectedById, seenIds) {
  if (!result || typeof result !== "object" || Array.isArray(result)) return "result is not an object";
  if (typeof result.scenarioId !== "string" || !result.scenarioId) return "missing scenarioId";
  if (!expectedById.has(result.scenarioId)) return `unknown scenario id "${clip(result.scenarioId, 64)}"`;
  if (seenIds.has(result.scenarioId)) return `duplicate result for scenario "${result.scenarioId}"`;
  for (const key of Object.keys(result)) {
    if (!RESULT_KEYS.has(key)) return `unexpected field "${clip(key, 40)}"`;
  }
  for (const key of ["scenarioId", "label", "status", "reasonCode", "expectedDisplay", "observedDisplay", "explanation", "technical", "checkId"]) {
    if (!Object.prototype.hasOwnProperty.call(result, key)) return `missing field "${key}"`;
  }
  if (typeof result.label !== "string" || !result.label.length || result.label.length > 400) return "invalid label";
  if (!["passed", "failed", "not-evaluated"].includes(result.status)) return `invalid status "${clip(result.status, 32)}"`;
  if (!(result.reasonCode === null || (typeof result.reasonCode === "string" && result.reasonCode.length > 0 && result.reasonCode.length <= 64))) return "invalid reasonCode";
  if (typeof result.expectedDisplay !== "string" || !result.expectedDisplay.length || result.expectedDisplay.length > 1000) return "invalid expectedDisplay";
  if (typeof result.observedDisplay !== "string" || !result.observedDisplay.length || result.observedDisplay.length > 1000) return "invalid observedDisplay";
  if (typeof result.explanation !== "string" || !result.explanation.length || result.explanation.length > 2000) return "invalid explanation";
  if (typeof result.technical !== "string" || result.technical.length > 400) return "invalid technical";
  if (Object.prototype.hasOwnProperty.call(result, "generated") && typeof result.generated !== "boolean") return "invalid generated flag";
  if (typeof result.checkId !== "string" || !result.checkId.length || result.checkId.length > 80) return "invalid checkId";
  const expectedEntry = expectedById.get(result.scenarioId);
  if (expectedEntry && result.checkId !== expectedEntry.checkId) return `result checkId "${clip(result.checkId, 60)}" does not match expected check "${expectedEntry.checkId}"`;
  if (result.status === "passed") {
    if (result.reasonCode !== null) return "passed status requires a null reasonCode";
    if (result.observedDisplay === "not evaluated") return "passed status requires an observation";
    if (/^\s*(not evaluated|test failed)/i.test(result.explanation)) return "passed status conflicts with its explanation";
  } else if (result.status === "failed") {
    if (typeof result.reasonCode !== "string") return "failed status requires a reasonCode";
    if (NOT_EVALUATED_REASON_CODES.has(result.reasonCode)) return "failed status conflicts with its reasonCode";
    if (/^\s*not evaluated/i.test(result.explanation)) return "failed status conflicts with its explanation";
  } else {
    if (typeof result.reasonCode !== "string") return "not-evaluated status requires a reasonCode";
    if (FAILURE_REASON_CODES.has(result.reasonCode) || result.reasonCode === "failed" || result.reasonCode === "passed" || result.reasonCode === "not-evaluated") {
      return "not-evaluated status conflicts with its reasonCode";
    }
    if (result.observedDisplay !== "not evaluated") return "not-evaluated status must not expose an observation";
  }
  return null;
}

function aggregateDomCheckStatus(results) {
  if (results.length === 0) return "not-evaluated";
  if (results.some((result) => result.status === "not-evaluated")) return "not-evaluated";
  if (results.every((result) => result.status === "passed")) return "passed";
  return "failed";
}

export function summarizeAtlasJsDomEvaluation(item, results, meta = {}) {
  const rawMeta = meta && typeof meta === "object" && !Array.isArray(meta) ? meta : {};
  const expectedSource = rawMeta.expectedScenarios ?? rawMeta.scenarios ?? rawMeta.plan?.scenarios ?? null;
  const restMeta = { ...rawMeta };
  delete restMeta.expectedScenarios;
  delete restMeta.scenarios;
  delete restMeta.plan;
  const referential = item ? getAtlasJsDomReferential(item) : null;

  let expectedError = null;
  const expected = [];
  if (!Array.isArray(expectedSource)) {
    expectedError = "missing expected scenario list";
  } else {
    const seenExpected = new Set();
    for (const scenario of expectedSource) {
      if (!scenario || typeof scenario !== "object" || Array.isArray(scenario)) { expectedError = "malformed expected scenario"; break; }
      if (typeof scenario.id !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(scenario.id)) { expectedError = "malformed expected scenario id"; break; }
      if (seenExpected.has(scenario.id)) { expectedError = `duplicate expected scenario id "${scenario.id}"`; break; }
      if (!referential || typeof scenario.checkId !== "string" || !referential.checks.includes(scenario.checkId)) { expectedError = "malformed expected scenario checkId"; break; }
      seenExpected.add(scenario.id);
      expected.push({
        id: scenario.id,
        label: typeof scenario.label === "string" && scenario.label.length ? scenario.label.slice(0, 400) : scenario.id,
        generated: scenario.generated === true,
        checkId: scenario.checkId,
      });
    }
  }
  const expectedById = new Map(expected.map((entry) => [entry.id, entry]));
  let integrityError = expectedError;
  const list = Array.isArray(results) ? results : null;
  if (!integrityError && list === null) integrityError = "results must be an array";
  if (!integrityError && list.length !== expected.length) integrityError = `expected exactly ${expected.length} results for the expected scenarios, received ${list.length}`;
  if (!integrityError) {
    const seenIds = new Set();
    for (const result of list) {
      const shapeError = validateDomResultShape(result, expectedById, seenIds);
      if (shapeError) { integrityError = shapeError; break; }
      seenIds.add(result.scenarioId);
    }
    if (!integrityError) {
      for (const entry of expected) {
        if (!seenIds.has(entry.id)) { integrityError = `missing result for scenario "${entry.id}"`; break; }
      }
    }
  }

  const hintsRaw = restMeta.hintsUsed;
  const hintsUsed = Number.isInteger(hintsRaw) && hintsRaw > 0 ? Math.min(3, hintsRaw) : 0;
  delete restMeta.hintsUsed;
  const solutionConsultationsRaw = restMeta.solutionConsultations;
  const solutionConsultedRaw = restMeta.solutionConsulted;
  delete restMeta.solutionConsulted;
  delete restMeta.solutionConsultations;
  const solutionConsultations = Number.isInteger(solutionConsultationsRaw) && solutionConsultationsRaw > 0 ? Math.min(99, solutionConsultationsRaw) : 0;
  const solutionConsulted = solutionConsultedRaw === true || solutionConsultations > 0;
  const normalizedSolutionConsultations = solutionConsulted ? Math.max(1, solutionConsultations) : 0;
  const assistance = hintsUsed > 0 || solutionConsulted ? "with-help" : "independent";
  const seed = Number.isInteger(restMeta.seed) && restMeta.seed >= 0 && restMeta.seed <= 0xffffffff ? restMeta.seed : null;
  const fixedCount = Number.isInteger(restMeta.fixedScenarioCount) && restMeta.fixedScenarioCount >= 0 ? restMeta.fixedScenarioCount : item?.scenarioCounts?.fixed ?? null;
  const generatedCount = Number.isInteger(restMeta.generatedScenarioCount) && restMeta.generatedScenarioCount >= 0 ? restMeta.generatedScenarioCount : item?.scenarioCounts?.generated ?? null;
  delete restMeta.seed;
  delete restMeta.fixedScenarioCount;
  delete restMeta.generatedScenarioCount;

  const baseMetaFields = {
    contract: ATLAS_JS_DOM_CONTRACT,
    moduleVersion: ATLAS_JS_DOM_VERSION,
    referentialVersion: item?.evaluationRef ?? null,
    evaluationRef: item?.evaluationRef ?? null,
    policy: ATLAS_JS_DOM_POLICY,
    durableCredit: false,
    persisted: false,
    itemId: item?.id ?? "unknown",
    itemTitle: item?.title ?? "Unknown Module 3 item",
    itemKind: item?.kind ?? "activity",
    version: item?.version ?? 1,
  };

  const buildCheckAndSkillShells = (normalizedResults, payload) => {
    const checks = [];
    for (const gateId of ATLAS_JS_DOM_GATES) {
      checks.push(deepFreezeCopy({
        id: gateId,
        kind: "gate",
        label: gateId === "sync-subset" ? "Synchronous subset validation" : "Valid isolated DOM observations",
        description: gateId === "sync-subset"
          ? "Every scenario source stayed inside atlas-js-sync-subset@1 and the supported DOM subset."
          : "Every scenario completed with a validated sanitized DOM snapshot and consistent readings.",
        status: gateId === "sync-subset" ? payload.gates["sync-subset"] : payload.gates["observations-valid"],
        skillIds: [],
      }));
    }
    for (const test of item?.tests ?? []) {
      if (!checks.some((check) => check.id === test.id)) {
        const mappedSkills = referential ? referential.skills.filter((skill) => referential.skillChecks[skill]?.includes(test.id)) : [];
        checks.push(deepFreezeCopy({
          id: test.id,
          kind: "check",
          label: test.label,
          description: test.description,
          status: payload.checkStatuses[test.id],
          skillIds: mappedSkills,
        }));
      }
    }
    const skills = [];
    const requiredGatesPassed = ATLAS_JS_DOM_GATES.every((gateId) => payload.gates?.[gateId] === "passed");
    for (const skillId of referential?.skills ?? []) {
      const mappedChecks = referential.skillChecks[skillId] ?? [];
      const statuses = mappedChecks.map((checkId) => payload.checkStatuses[checkId] ?? "not-evaluated");
      let status;
      if (expectedError || integrityError || !requiredGatesPassed) status = "not-evaluated";
      else if (statuses.some((entry) => entry === "not-evaluated")) status = "not-evaluated";
      else if (statuses.every((entry) => entry === "passed")) status = "demonstrated";
      else status = "not-demonstrated";
      skills.push(deepFreezeCopy({
        id: skillId,
        label: ATLAS_JS_DOM_SKILLS[skillId] ?? skillId,
        status,
        requiredChecks: mappedChecks,
        passedChecks: mappedChecks.filter((checkId) => payload.checkStatuses[checkId] === "passed").length,
        failedChecks: mappedChecks.filter((checkId) => payload.checkStatuses[checkId] === "failed").length,
        notEvaluatedChecks: mappedChecks.filter((checkId) => (payload.checkStatuses[checkId] ?? "not-evaluated") === "not-evaluated").length,
      }));
    }
    return { checks, skills };
  };

  if (integrityError) {
    const safeError = clip(integrityError, 240);
    const placeholders = expected.map((entry) => summaryInconsistencyResult(entry, `result set failed the integrity check (${safeError})`));
    const checkStatuses = {};
    for (const testId of referential?.checks ?? []) checkStatuses[testId] = "not-evaluated";
    const { checks, skills } = buildCheckAndSkillShells(placeholders, {
      gates: { "sync-subset": "not-evaluated", "observations-valid": "not-evaluated" },
      checkStatuses,
    });
    return deepFreezeCopy({
      ...restMeta,
      ...baseMetaFields,
      seed,
      fixedScenarioCount: fixedCount,
      generatedScenarioCount: generatedCount,
      total: expected.length,
      passedCount: 0,
      failedCount: 0,
      notEvaluatedCount: expected.length,
      status: "not-evaluated",
      statusLabel: ATLAS_JS_DOM_STATUS_LABELS["not-evaluated"],
      outcome: "not-evaluated",
      outcomeLabel: ATLAS_JS_DOM_OUTCOME_LABELS["not-evaluated"],
      assistance,
      hintsUsed,
      solutionConsulted,
      solutionConsultations: normalizedSolutionConsultations,
      explanation: `Not evaluated - the Module 3 result set failed the integrity check: ${safeError}. No test or skill is considered demonstrated and no durable credit or save is created.`,
      results: placeholders,
      checks,
      skills,
      demonstratedSkills: [],
      integrity: { ok: false, error: safeError },
      reasonCode: "technical",
    });
  }

  const normalizedResults = list.map((result) => ({
    scenarioId: result.scenarioId,
    label: result.label,
    status: result.status,
    reasonCode: result.reasonCode,
    expectedDisplay: result.expectedDisplay,
    observedDisplay: result.observedDisplay,
    explanation: result.explanation,
    technical: result.technical,
    generated: result.generated === true,
    checkId: result.checkId,
  }));
  const total = expected.length;
  let passedCount = 0;
  let failedCount = 0;
  let notEvaluatedCount = 0;
  for (const result of normalizedResults) {
    if (result.status === "passed") passedCount += 1;
    else if (result.status === "failed") failedCount += 1;
    else notEvaluatedCount += 1;
  }
  const checkStatuses = {};
  for (const testId of referential?.checks ?? []) {
    checkStatuses[testId] = aggregateDomCheckStatus(normalizedResults.filter((result) => result.checkId === testId));
  }
  const outOfScopeFailure = normalizedResults.some((result) => result.status === "not-evaluated" && ["out-of-scope", "syntax-error", "code-too-large"].includes(result.reasonCode));
  const notEvaluatedPresent = normalizedResults.some((result) => result.status === "not-evaluated");
  const gates = {
    "sync-subset": outOfScopeFailure ? "failed" : notEvaluatedPresent ? "not-evaluated" : "passed",
    "observations-valid": notEvaluatedPresent ? "not-evaluated" : "passed",
  };
  const { checks, skills } = buildCheckAndSkillShells(normalizedResults, { gates, checkStatuses });
  const requiredGatesPassed = ATLAS_JS_DOM_GATES.every((gateId) => gates[gateId] === "passed");
  const demonstratedSkills = requiredGatesPassed
    ? skills.filter((skill) => skill.status === "demonstrated").map((skill) => skill.id)
    : [];
  const firstNotEvaluated = normalizedResults.find((result) => result.status === "not-evaluated");
  const experimentalNote = "This Module 3 result is an experimental curriculum preview: no durable credit is added to the Skill passport, nothing is saved to IndexedDB/localStorage or backups, and no Module 3 persistence format exists yet.";

  let status;
  let outcome;
  let explanation;
  if (notEvaluatedCount > 0) {
    status = "not-evaluated";
    outcome = "not-evaluated";
    const gateSummary = ATLAS_JS_DOM_GATES.map((gateId) => `${gateId} ${gates[gateId]}`).join(", ");
    explanation = `Not evaluated - ${notEvaluatedCount} of ${total} Module 3 scenario tests could not be evaluated under ${ATLAS_JS_DOM_CONTRACT} (integrity gates: ${gateSummary}). No test or skill is considered demonstrated. ${experimentalNote}`;
  } else if (passedCount === total) {
    status = "passed";
    outcome = assistance === "with-help" ? "with-help" : "independent";
    if (outcome === "independent") {
      explanation = `All ${total} Module 3 DOM tests passed without hints or reference-solution consultation in this tab. Outcome: ${ATLAS_JS_DOM_OUTCOME_LABELS[outcome]}. ${experimentalNote}`;
    } else {
      const parts = [];
      if (hintsUsed > 0) parts.push(`${hintsUsed} hint${hintsUsed === 1 ? "" : "s"} opened in this tab`);
      if (solutionConsulted) parts.push(`the reference solution consulted in this tab (${normalizedSolutionConsultations} consultation${normalizedSolutionConsultations === 1 ? "" : "s"})`);
      explanation = `All ${total} Module 3 DOM tests passed with ${parts.join(" and ")}. Outcome: ${ATLAS_JS_DOM_OUTCOME_LABELS[outcome]}. ${experimentalNote}`;
    }
  } else {
    status = "failed";
    outcome = passedCount > 0 ? "partial" : "failed";
    explanation = outcome === "partial"
      ? `Partial completion - ${passedCount} of ${total} Module 3 tests passed and ${demonstratedSkills.length} of ${skills.length} skills demonstrated. Outcome: ${ATLAS_JS_DOM_OUTCOME_LABELS[outcome]}. ${experimentalNote}`
      : `Not yet complete - 0 of ${total} Module 3 tests passed and no skill demonstrated. Outcome: ${ATLAS_JS_DOM_OUTCOME_LABELS[outcome]}. ${experimentalNote}`;
  }
  return deepFreezeCopy({
    ...restMeta,
    ...baseMetaFields,
    seed,
    fixedScenarioCount: fixedCount,
    generatedScenarioCount: generatedCount,
    total,
    passedCount,
    failedCount,
    notEvaluatedCount,
    status,
    statusLabel: ATLAS_JS_DOM_STATUS_LABELS[status],
    outcome,
    outcomeLabel: ATLAS_JS_DOM_OUTCOME_LABELS[outcome],
    assistance,
    hintsUsed,
    solutionConsulted,
    solutionConsultations: normalizedSolutionConsultations,
    explanation,
    results: normalizedResults,
    checks,
    skills,
    demonstratedSkills,
    integrity: { ok: true },
    reasonCode: status === "not-evaluated" ? firstNotEvaluated?.reasonCode ?? "technical" : null,
  });
}

// Module 3 does not persist anything; free execution is never an evaluation.
export function classifyAtlasJsDomExecution(kind) {
  if (kind === "run" || kind === "click" || kind === "free-execution") {
    return Object.freeze({
      outcome: ATLAS_JS_DOM_FREE_EXECUTION_OUTCOME,
      label: ATLAS_JS_DOM_OUTCOME_LABELS[ATLAS_JS_DOM_FREE_EXECUTION_OUTCOME],
      evaluated: false,
    });
  }
  return null;
}
