// One way to build each project, step by step. Every step names the checks that
// pass once it is done, so a learner can test after each one.
//
// This is a way to work, not help on the code: it says nothing that the brief
// does not say, it opens for everyone and it is not recorded. It lives outside
// the frozen exercises, so it can be improved without a new version.
// project-plans.test.mjs builds each project in this order and checks it.
export const PROJECT_PLANS = Object.freeze({
  "atlas.forms-checkout": [
    { text: "The price. Write one function that calculates the amount, and one that writes #total and blocks #pay. Call it when the page opens and after each change.", checks: ["live-total"] },
    { text: "The errors. When the form is submitted, look at the three fields, write each error, mark the field and move the focus. Disable #address for a pickup.", checks: ["errors-shown"] },
    { text: "The way out of an error. Typing in a field clears its error. Choosing pickup clears the address error.", checks: ["errors-cleared"] },
    { text: "The order. When the three fields are right, write the confirmation and block #pay for good.", checks: ["order-placed", "order-once", "address-rule"] },
  ],
  "atlas.forms-list-shop": [
    { text: "The catalogue. Draw one line per product and write #count. The cart is empty for now: say so, and disable #empty.", checks: ["catalogue"] },
    { text: "Search and order. Before you draw, choose which products to show and in which order.", checks: ["find"] },
    { text: "The cart. Give each product its Add button, then draw the lines of the cart and the total.", checks: ["cart-lines"] },
    { text: "Less, or nothing. Give each line its Remove button, and make #empty work.", checks: ["remove", "separate"] },
    { text: "The stock. Disable Add when the cart already holds everything.", checks: ["stock-limit"] },
  ],
  "atlas.forms-quality-import": [
    { text: "Read the file. Make a list from the text, or explain that the file cannot be read.", checks: ["broken-file"] },
    { text: "The good lines. Write them with the email hidden, count them and add the total.", checks: ["accepted", "private"] },
    { text: "The bad lines. Refuse the wrong formats first, then the unknown products.", checks: ["refused"] },
    { text: "Speed. Remember each product that you have loaded, and also the ids that nobody knows.", checks: ["fast"] },
  ],
  "atlas.forms-server-order": [
    { text: "When all goes well. Ask for the product, show it, then make #total and #send follow the quantity.", checks: ["loading", "quantity-rule"] },
    { text: "When loading fails. Say it, and let #retry ask again.", checks: ["load-again"] },
    { text: "The order. Send it, block what must not change while waiting, and treat both answers.", checks: ["ordering"] },
    { text: "Two parcels? Make sure that sending again uses the same key.", checks: ["one-parcel"] },
  ],
  "atlas.forms-measure-report": [
    { text: "The figures. For each version, count the visitors and the orders without the staff, and write the two lines.", checks: [] },
    { text: "Not enough visitors. Compare both versions with #needed before you say anything else.", checks: ["too-early"] },
    { text: "The decision. Compare the two rates before you round them: a small difference, a better B or a lower B.", checks: ["clean-count", "too-close", "decision-right"] },
    { text: "The field. When #needed changes, decide again, and refuse a wrong number.", checks: ["needed-field"] },
  ],
  "atlas.forms-case-delivery": [
    { text: "The estimates. Write a function that calculates one row, then one line per row, when the page opens and when the field changes.", checks: [] },
    { text: "The best limit. Find the row with the highest estimate, and write its gain compared with today.", checks: ["lines-right", "best-limit"] },
    { text: "Today's limit. If nothing beats it, say so.", checks: ["keep-today", "live-field"] },
    { text: "The field. Refuse an empty or impossible percentage before you calculate.", checks: ["wrong-value"] },
  ],
  "atlas.forms-access-basket": [
    { text: "The smallest part first. Open and close the delivery text, with the right aria-expanded.", checks: ["delivery-state"] },
    { text: "The products. Draw each one with its Add button and its full name. A click says that the product was added.", checks: ["names-clear", "add-said"] },
    { text: "The basket. Draw its lines, the total and #empty, and draw them again after each change. Remove takes a line out.", checks: ["basket-right"] },
    { text: "The focus after Remove. Send it to the next line, else to the last one, else to the title.", checks: ["remove-focus"] },
    { text: "The question. Show the dialog, and treat its three ways out: keep, Escape and yes.", checks: ["dialog-works"] },
  ],
  "atlas.forms-page-product": [
    { text: "The picture. Put it in #photo with its words and its size, then write the two properties that make it fit.", checks: ["photo-right", "photo-fits"] },
    { text: "The table. Write the caption, the row of headings, then the two sizes.", checks: ["sizes-right"] },
    { text: "The form. The choice of size with its question first, then the email, the list of countries and the button.", checks: ["size-choice", "order-sent"] },
    { text: "The states. The colours of the button, its look under the mouse, its height, and one outline for the keyboard.", checks: ["button-clear"] },
    { text: "The two layouts. One column first, then two in @media.", checks: ["two-layouts"] },
  ],
  "atlas.forms-git-week": [
    { text: "The key first. Write the rule in .gitignore, and save it on main.", checks: ["key-safe"] },
    { text: "The sale. Make the branch winter, change prices.txt, write winter.txt, and save.", checks: [] },
    { text: "The legal notice. Go back to main, find the commit that removed it, and reverse it. Then merge winter.", checks: ["winter-branch", "legal-back"] },
    { text: "The work of Ana. Pull, read the conflict in prices.txt, write the three lines, and finish the merge.", checks: ["prices-agreed", "team-kept"] },
    { text: "The server. Push main, and read git status one last time.", checks: ["all-sent"] },
  ],
  "atlas.forms-start-page": [
    { text: "The top. Choose your subject, then write the main title and a paragraph that says more. Update the page and look.", checks: ["opening"] },
    { text: "The parts. Two h2, with a sentence or a list under each one.", checks: ["parts", "listed"] },
    { text: "The link. Give an id to one of the h2, and write a link that goes there.", checks: ["jumps"] },
    { text: "The colour. Write one rule for your titles between <style> and </style>.", checks: ["coloured"] },
  ],
  "atlas.forms-first-receipt": [
    { text: "The delivery. Write delivery, as in the last activity.", checks: ["delivery"] },
    { text: "The sentence. Write receiptLine, and compare it with the example, space by space.", checks: ["line"] },
    { text: "The amount. Write toPay: calculate the total, then add what delivery gives back.", checks: ["to-pay"] },
  ],
  "atlas.forms-steps-evening": [
    { text: "One order, then the day. Write orderTotal, then earned, which uses it.", checks: ["earned"] },
    { text: "The names. Write notPaid.", checks: ["reminders"] },
    { text: "The biggest order. Write biggestOrder, and try a day without orders.", checks: ["biggest", "equal-orders", "quiet-day"] },
  ],
});
