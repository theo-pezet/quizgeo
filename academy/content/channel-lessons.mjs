// Two channels that a marketer runs every week: search adverts (chapter 3) and
// e-mail (chapter 4). What an e-mail tool counts as “opened”: see PROGRAM.md.

const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, skill, question, options, explanation) => ({ id, skill, question, options, answer: 0, explanation });
const CLICK = "acquisition.click-value", MAIL = "customer.email";

export const CLICK_LESSONS = [
  {
    id: "acq.click-value",
    chapter: "acquisition",
    title: "What is a click worth?",
    minutes: 25,
    summary: "Find the highest price you can pay for a click, stop the searches that lose money, and judge a higher bid.",
    prerequisites: ["acq.costs", "fin.contribution"],
    explain: [
      "In search adverts, you say how much you accept to pay for a click. To choose this price, start from the order, not from the competitors.",
      "One click is worth what an order brings × the conversion rate. If an order brings €30 and one click out of 50 buys, a click is worth €30 ÷ 50 = €0.60. At €0.60, the shop works for nothing. To keep a part, pay less.",
      "The same advert appears for many different searches. “Oak desk lamp” is typed by someone who wants to buy. “Lamp ideas” is typed by someone who looks around. The second click is often cheaper, and often a waste.",
      "So read the list of searches, not only the total of the campaign. Take away the words that never sell: advertising tools call them negative keywords.",
      "When you raise your bid, you win more clicks, and you may also pay more for those you already had. Count what the higher bid adds, and compare it with what it costs in all.",
    ],
    formula: { name: "The value of a click", text: "One click is worth = what an order brings × conversion rate     Highest price = value of a click × (1 − share to keep)", note: "What an order brings = price − product − delivery − payment fee, before the adverts." },
    example: {
      context: "An order brings €40. Out of 400 clicks, 10 people bought. The shop wants to keep half of what an order brings.",
      steps: ["Conversion rate: 10 ÷ 400 = 2.5%", "One click is worth €40 × 2.5% = €1", "Half of it stays in the shop: €1 × 50% = €0.50"],
      answer: "The shop can pay up to €0.50 for a click, on average.",
    },
    mistakes: [
      { title: "Looking for the cheapest click", text: "At €0.20, a click that sells one time out of 500 costs €100 per order. At €1, a click that sells one time out of 20 costs €20." },
      { title: "Using the price of the product", text: "The lamp sells for €80, and the order brings €30. The value of a click comes from the €30." },
      { title: "Judging after ten clicks", text: "If one click out of 50 buys, ten clicks without an order mean nothing. Wait for a few hundred." },
    ],
    checks: [
      q("worth", `${CLICK}.recall`, "An order brings €20, and one click out of 40 buys. One click is worth…", ["€0.50", "€0.80", "€2"], "The €20 of one order pay for 40 clicks: €20 ÷ 40 = €0.50."),
      q("page", `${CLICK}.recall`, "The page is improved, and it sells twice as often. What happens to the value of a click?", ["It doubles", "It does not change", "It falls by half"], "Each click becomes an order twice as often, so it brings twice as much."),
      q("negative", `${CLICK}.recall`, "What is a negative keyword?", ["A word for which the advert must not appear", "A word that people use to complain", "A search with a very low price"], "A shop that sells new lamps can add “repair”: the people who type it do not want to buy."),
      q("cheap", `${CLICK}.interpret`, "“Our clicks cost 30% less than last month!” What do you ask first?", ["How many orders did they bring?", "How did we get this price?", "Can we buy twice as many?"], "A cheaper click often comes from people who are less sure to buy. The orders say if it is good news."),
      q("ideas", `${CLICK}.interpret`, "The search “lamp ideas” has 600 clicks and no order. What is the best thing to do?", ["Stop the advert there, and write an article instead", "Raise the bid, to be seen first", "Lower the price of the lamps"], "These people want ideas. An article can help them at no cost per click, and some will come back."),
      q("few", `${CLICK}.interpret`, "One click out of 50 buys, on average. A new search has 12 clicks and no order. What do you conclude?", ["Nothing yet: 12 clicks are too few", "The search does not work", "The page is broken"], "Even a good search would often have no order after 12 clicks. Look again after a few hundred."),
    ],
    exercises: [
      ex("value", 1, "The highest price of a click", "acq.click-value", { rate: "math.percentage.apply", value: `${CLICK}.apply`, max: `${CLICK}.apply` }),
      ex("words", 2, "Which search do you stop?", "acq.search-words", { r1: `${CLICK}.apply`, r2: `${CLICK}.apply`, r3: `${CLICK}.apply`, choice: `${CLICK}.interpret` }),
      ex("bid", 3, "A higher bid", "acq.higher-bid", { cost: `${CLICK}.apply`, extra: "finance.contribution-margin.apply", result: `${CLICK}.apply` }),
    ],
    professional: "Many campaigns now choose the bids by themselves. They still need two things from you: what an order really brings, and the list of searches you refuse. Give them the wrong amount, and they will spend it very well.",
  },
];

export const EMAIL_LESSONS = [
  {
    id: "cust.email",
    chapter: "customer",
    title: "E-mail: read a newsletter in euros",
    minutes: 25,
    summary: "Count what arrived, compare two e-mails sent to lists of different sizes, and decide how often to write.",
    prerequisites: ["cust.basics", "fin.contribution"],
    explain: [
      "An e-mail costs almost nothing to send. Its real price is the patience of the people who read it. Someone who leaves the list will not read the next one.",
      "Start with what arrived: e-mails sent, minus those that came back. Then count the clicks and the people who left, as a share of what arrived.",
      "Be careful with “opened”. Some mail programs load the pictures before the person looks at the message, so the tool counts an opening that never happened. Clicks and orders are safer.",
      "To compare two e-mails, use the same number of people: euros for 1,000 e-mails that arrived. The total always favours the longest list.",
      "A message sent to the people it concerns often does better than a message sent to everybody. The list of those who bought a desk is short, and they need a desk lamp.",
      "Write only to people who agreed to receive your news, and let them leave with one click. A list bought somewhere brings complaints, and your next e-mails then go to the spam folder.",
    ],
    formula: { name: "Reading a newsletter", text: "Arrived = sent − not delivered     Click rate = people who clicked ÷ arrived × 100     For 1,000 e-mails = money brought ÷ arrived × 1,000", note: "Money brought = orders × what one order brings after its costs." },
    example: {
      context: "10,000 e-mails sent, 200 not delivered, 245 people clicked, 49 orders. An order brings €20.",
      steps: ["Arrived: 10,000 − 200 = 9,800", "Click rate: 245 ÷ 9,800 = 2.5%", "Money brought: 49 × €20 = €980", "For 1,000 e-mails: €980 ÷ 9,800 × 1,000 = €100"],
      answer: "A click rate of 2.5%, and €100 for 1,000 e-mails.",
    },
    mistakes: [
      { title: "Celebrating the openings", text: "A subject like “Your order” is opened by everyone, and it disappoints everyone. Look at what people do next." },
      { title: "Writing more, because it works", text: "Each e-mail brings some orders, so two bring more than one. The people who leave are only seen months later." },
      { title: "Counting an order twice", text: "Someone clicks in the e-mail, then types the name of the shop. The e-mail and the search both claim this order." },
    ],
    checks: [
      q("base", `${MAIL}.recall`, "A click rate divides the people who clicked by…", ["The e-mails that arrived", "The orders", "All the customers of the shop"], "Only an e-mail that arrived can be clicked."),
      q("opened", `${MAIL}.recall`, "Why is the number of openings not reliable?", ["Some programs load the pictures on their own", "People open the same message only once", "Tools hide this number"], "The tool counts an opening when a small picture is loaded. The program may load it before anyone looks."),
      q("agree", `${MAIL}.recall`, "Who may receive the newsletter of a shop?", ["People who agreed to receive it", "Everyone who visited the site", "Anyone whose address is on the web"], "Ask first, and keep a trace of the answer. The rules have a few exceptions: your legal contact knows them."),
      q("total", `${MAIL}.interpret`, "E-mail A went to 20,000 people and brought €900. E-mail B went to 3,000 people and brought €300. What do you say?", ["B works better for those who receive it", "A works better: it brought three times more", "They cannot be compared"], "For 1,000 e-mails, A brings €45 and B brings €100."),
      q("silent", `${MAIL}.interpret`, "The orders of the newsletter are stable, but 2% of the list leaves each month. What do you see?", ["The list is getting smaller, and orders will follow", "Everything is fine: orders are stable", "The subject lines are too short"], "At 2% a month, more than a fifth of the list is gone in a year. New readers must come in, or the orders will fall."),
      q("holdout", `${MAIL}.interpret`, "How do you know what the newsletter really adds?", ["Keep a group that does not receive it, and compare", "Count the orders after a click", "Ask the customers if they liked it"], "Some readers would have ordered anyway. A group without the newsletter shows how many."),
    ],
    exercises: [
      ex("rates", 1, "What did the newsletter do?", "cust.email-rates", { arrived: `${MAIL}.apply`, click: `${MAIL}.apply`, left: `${MAIL}.apply` }),
      ex("compare", 2, "Two e-mails, two lists", "cust.email-compare", { lamps: `${MAIL}.apply`, desk: `${MAIL}.apply`, choice: `${MAIL}.interpret` }),
      ex("more", 3, "Write twice a week?", "cust.email-more", { gain: `${MAIL}.apply`, lost: `${MAIL}.apply`, result: `${MAIL}.apply` }),
    ],
    professional: "In your report, write one line for each e-mail: arrived, clicks, orders, euros for 1,000, people who left. After ten newsletters, this small table is worth more than any advice about the best day to send.",
  },
];
