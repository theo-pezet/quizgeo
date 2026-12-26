// Chapter 4, continued — Carts that nobody pays for.
const CART = "customer.carts";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${CART}.${facet}`, question, options, answer: 0, explanation });

export const CART_LESSONS = [
  {
    id: "cust.carts",
    chapter: "customer",
    title: "Carts that nobody pays for",
    minutes: 25,
    summary: "Find the step where people stop, count what a reminder really adds, and see what a discount in it costs.",
    prerequisites: ["cust.email", "acq.funnel"],
    explain: [
      "In most online shops, more than half of the carts are never paid. Many of these people were only looking, or were adding up prices. An abandoned cart is not a lost order.",
      "Look at the steps one by one. For each step, divide the people who go on by the people who reached it. The step that loses the largest part is the one to repair first, even when another step loses more people in all.",
      "The usual causes are simple: a delivery price that appears at the end, a form that asks too much, an account to create, a way to pay that is missing. Try to order on your own phone, with one hand.",
      "A reminder by e-mail can bring some people back. Others would have come back alone. Send it to one half only, chosen by chance, and compare the orders of the two halves.",
      "A discount in the reminder brings more orders, and takes money from each of them, even from people who were going to pay the full price. Write only to people who agreed to receive your e-mails.",
    ],
    formula: { name: "Carts", text: "Carts without an order = 100% − orders ÷ carts × 100     Added by a reminder = orders with it − orders without it", note: "The second line is for two groups of the same size, chosen by chance." },
    example: {
      context: "1,000 carts, 600 forms opened, 300 deliveries chosen, 240 orders.",
      steps: ["Without an order: 100 − 240 ÷ 1,000 × 100 = 76%", "To the form: 600 ÷ 1,000 = 60% go on", "To the delivery: 300 ÷ 600 = 50% go on", "To the payment: 240 ÷ 300 = 80% go on"],
      answer: "The first step loses the most people, 400. The second one loses the largest part, one half: open the form, and read it.",
    },
    mistakes: [
      { title: "“We lose €60,000 a month in carts”", text: "This adds up all the carts, as if each one were an order. Nobody can win this amount. Count what one repair could bring." },
      { title: "Believing the click", text: "The tool counts each order that follows a click on the reminder. It cannot know who was going to order anyway." },
      { title: "Always the same code", text: "When each cart left brings 10% off, the good customers learn it first." },
    ],
    checks: [
      q("rate", "recall", "2,000 carts, 500 orders. How many carts are left without an order?", ["75%", "25%", "400%"], "500 of 2,000 are paid: 25%. The rest, 75%, is not."),
      q("weakest", "recall", "How do you compare two steps of an order?", ["By the part of the people who go on", "By the number of people who leave", "By the time that each step takes"], "The first steps see more people, so they lose more people. The part that goes on is fair to each step."),
      q("half", "recall", "Why does one half of the people not receive the reminder?", ["To see how many come back on their own", "To pay for fewer e-mails", "To send it to them the next day"], "Without this half, each order after a reminder seems to come from it."),
      q("surprise", "interpret", "Half of the people leave when the delivery price appears, on the last page. What do you try first?", ["Show this price earlier, on the page of the product", "Send three reminders and not one", "Make the last button larger"], "The surprise is the cause. A reminder brings people back to the same surprise."),
      q("list", "interpret", "“Our visitors keep products in the cart for weeks.” What can the shop offer?", ["A list of products to keep for later", "A cart that is emptied after an hour", "A code of 20% for everybody"], "They use the cart as a list. Give them a real one, and the figures of the cart become easier to read."),
      q("code", "interpret", "Since the reminders give 10% off, more regular customers leave their cart. What do you think?", ["They wait for the code: try a month without it", "The form has become too long", "They like the shop less"], "A discount that always comes teaches people to wait. A month without it shows what the shop really wins or loses."),
    ],
    exercises: [
      ex("steps", 1, "Where do people stop?", "cust.cart-steps", { lost: `${CART}.apply`, choice: `${CART}.interpret`, more: `${CART}.apply` }),
      ex("reminder", 2, "What the reminder adds", "cust.cart-reminder", { anyway: `${CART}.apply`, added: `${CART}.apply`, result: `${CART}.apply` }),
      ex("discount", 3, "A reminder with a discount", "cust.cart-discount", { without: `${CART}.apply`, coupon: `${CART}.apply`, choice: `${CART}.interpret` }),
    ],
    professional: "Before you buy a tool for reminders, place an order yourself, on a phone, as a new customer. Write down each moment when you hesitate. This list is often worth more than the tool.",
  },
];
