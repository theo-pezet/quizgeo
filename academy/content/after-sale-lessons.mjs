// After the sale: parcels that come back, customers who write, and tools that
// do not count the same orders.
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const asks = (skill) => (id, facet, question, options, explanation) => ({ id, skill: `${skill}.${facet}`, question, options, answer: 0, explanation });
const R = "customer.returns", H = "customer.help", M = "analytics.tools";
const r = asks(R), h = asks(H), m = asks(M);

export const RETURN_LESSONS = [
  {
    id: "cust.returns",
    chapter: "customer",
    title: "The parcels that come back",
    minutes: 30,
    summary: "Count what a return really costs, find the product to work on first, and decide who pays for the parcel back.",
    prerequisites: ["fin.contribution", "cust.basics"],
    explain: [
      "A customer opens the parcel, does not like the lamp, and sends it back. The sale disappears from the revenue, but its costs stay: the parcel out, often the parcel back, the time to check it, and a lamp that cannot always be sold as new.",
      "The share of orders that come back is called the return rate. It changes a lot with the product: clothes come back far more often than books. Compare each product with itself, month after month.",
      "Many returns start on the product page. The colour was not the one of the photo, or the lamp was smaller than people thought. Ask the reason on the return form, with five or six choices, and read them each month.",
      "Free returns bring orders, because people take less risk. They also bring orders that come back: some people order three sizes and keep one. Neither rule is always right. Only a test, counted in orders that are kept, can tell.",
      "In the European Union, a person who buys online usually has 14 days to change their mind, without a reason. The shop then gives back the price and the normal delivery. The customer pays for the parcel back, unless the shop offers it. A broken product is another case: the shop pays. Some products have their own rules, so check for yours.",
      "A return is also a moment with the customer. Money given back in three days, with a kind word, often brings a second order. Money given back after five e-mails never does.",
    ],
    formula: { name: "With the returns", text: "Left = orders kept × what one leaves − orders returned × what one costs     Return rate = orders returned ÷ orders sent", note: "Use the orders of one same month, and wait until its parcels had the time to come back." },
    example: {
      context: "A shop sends 300 orders. 20% come back. An order that is kept leaves €25, and a return costs €15.",
      steps: ["Came back: 300 × 20% = 60, so 240 are kept", "Kept: 240 × 25 = €6,000", "Returns: 60 × 15 = €900", "Left: 6,000 − 900 = €5,100", "For each order sent: 5,100 ÷ 300 = €17"],
      answer: "An order leaves €17, and not €25. If an advert costs €20 for each order, the shop loses money and the report does not show it.",
    },
    mistakes: [
      { title: "Reading last week", text: "The parcels of last week are still at the customer's home. The return rate of a fresh week always looks good." },
      { title: "Making returns difficult", text: "The rate goes down, and so do the second orders. People also read about it in the reviews." },
      { title: "Counting the revenue before the returns", text: "An advert can bring many orders that come back. Judge it on the orders that are kept." },
    ],
    checks: [
      r("rate", "recall", "What is the return rate?", ["Orders sent back, divided by orders sent", "Orders sent back, divided by orders kept", "Money given back, divided by the profit"], "60 orders back out of 300 sent is 20%."),
      r("stay", "recall", "A lamp comes back in perfect condition. What has the shop lost?", ["The parcels and the working time", "Nothing, since the lamp can be sold again", "The whole price of the lamp"], "The lamp goes back on the shelf. The post and the hours do not come back."),
      r("page", "recall", "Many rugs come back with the reason “not the colour of the photo”. Where is the cause?", ["On the product page", "In the parcel company", "In the price of the rug"], "Show the rug in daylight, next to something that everybody knows."),
      r("fresh", "interpret", "Orders sent this week: 1% came back. Usually it is 15%. What do you say?", ["It is too early to know", "The new photos have worked", "Customers have become easier to please"], "The parcels have only just arrived. Compare weeks of the same age: each one after 30 days, for example."),
      r("advert", "interpret", "Advert A brings 100 orders and 40 come back. Advert B, at the same price, brings 80 and 8 come back. Which one do you keep?", ["B, which brings 72 orders that are kept", "A, which brings the most orders", "Both, as they cost the same"], "A brings 60 orders that are kept, and pays for 40 returns."),
      r("hide", "interpret", "A colleague wants to hide the return form, to lower the rate. What do you answer?", ["The cause stays, and we lose the customer", "Good: fewer returns are always better", "Good, if the form can be found by phone"], "The rate would go down for a bad reason. In the European Union, a site must also offer an easy way to change one's mind."),
    ],
    exercises: [
      ex("cost", 1, "What one return really costs", "cust.return-cost", { back: "math.percentage.apply", each: `${R}.apply`, left: `${R}.apply`, per: `${R}.apply` }),
      ex("why", 2, "Which page do you repair first?", "cust.return-why", { rateA: "math.percentage.apply", rateB: "math.percentage.apply", costA: `${R}.apply`, costB: `${R}.apply`, choice: `${R}.interpret` }),
      ex("free", 3, "Should returns be free?", "cust.return-free", { kept: "math.percentage.apply", free: `${R}.apply`, paid: `${R}.apply`, choice: `${R}.interpret` }),
    ],
    professional: "Once a month, open ten parcels that came back, with the person who writes the product pages. You see in one hour what no report says.",
  },
];

export const HELP_LESSONS = [
  {
    id: "cust.help",
    chapter: "customer",
    title: "When customers write to you",
    minutes: 25,
    summary: "Know what a message costs, remove the reason that takes the most time, and judge an AI assistant with its wrong answers.",
    prerequisites: ["cust.basics", "fin.contribution"],
    explain: [
      "A customer who writes has a problem that the shop did not solve before. The message costs time. It also tells you, for free, what is wrong with the site, the parcels or the product.",
      "Count the messages for 100 orders. This is often called the contact rate. The number of messages alone goes up when the shop grows, and it says nothing.",
      "Put each message in a group: the parcel, a broken product, a question before buying. Then multiply by the time of an answer. The most frequent reason is not always the one that takes the most hours.",
      "The best work is to remove the cause. A tracking link sent on time, a stronger box, a line about the bulb on the product page: each one makes messages disappear, month after month.",
      "Two figures say if the help is good. How long does the person wait for the first answer? And is the problem solved with one answer? A fast answer that solves nothing brings a second message, less kind.",
      "An AI assistant can answer simple questions at night, for a few cents. Let it say that it is a machine, and let people reach a human easily. For a refund, a danger or an angry person, give the message to a human at once. And read some of its answers each week: it is just as sure of itself when it is wrong.",
    ],
    formula: { name: "What help costs", text: "One message = cost of an hour × minutes ÷ 60     For each order = all the messages × cost of one ÷ orders", note: "The minutes count from the reading to the last answer, with the search in the files." },
    example: {
      context: "A shop has 1,000 orders and 150 messages in the month. An answer takes 10 minutes, and an hour costs €24. A tracking link would avoid 60 of the messages.",
      steps: ["For 100 orders: 150 ÷ 1,000 × 100 = 15 messages", "One message: 24 × 10 ÷ 60 = €4", "The month: 150 × 4 = €600", "With the link: 60 × 4 = €240 saved"],
      answer: "The help costs €600 a month, and one link removes €240 of it. The customers of these 60 messages are also happier: they did not have to ask.",
    },
    mistakes: [
      { title: "Asking the team to answer faster, and nothing else", text: "The answers become short, the problem stays, and the person writes again. Count the problems solved." },
      { title: "Hiding the address of the help", text: "People then write in the reviews, or ask their bank for the money." },
      { title: "Counting the messages of the assistant as solved", text: "Some people left without an answer. Ask them: “Did this solve your problem?”" },
    ],
    checks: [
      h("rate", "recall", "The shop has 2,000 orders and 240 messages. How many messages for 100 orders?", ["12", "24", "8.3"], "240 ÷ 2,000 × 100 = 12."),
      h("grow", "recall", "Messages went from 200 to 260, and orders from 1,000 to 2,000. What happened?", ["People need help less often", "The help has become worse", "The team answers more slowly"], "It was 20 messages for 100 orders. It is now 13."),
      h("first", "recall", "Which two figures say that the help is good?", ["The waiting time, and the problems solved at once", "The length of the answers, and their number", "The messages received, and the hours paid"], "Fast and useless is not good. Useful after six days is not good either."),
      h("cause", "interpret", "40% of the messages ask where the parcel is. What do you do first?", ["Send the tracking link before they ask", "Hire somebody for these questions", "Write a longer answer, once for all"], "The message disappears with its cause. A person can then help those who have a real problem."),
      h("human", "interpret", "A person writes: “The lamp burned my hand.” Who answers?", ["A human, at once, and the sales may have to stop", "The assistant, which answers in two seconds", "The person who writes the product pages, on Monday"], "It is a danger, and perhaps not only for this person. The mission about the lamp that gets too hot shows what comes next."),
      h("solved", "interpret", "The report says that the assistant solved 80% of the messages. What do you ask?", ["How do we know that they are solved?", "How do we reach 100% next month?", "How many people can we now let go?"], "Often, “solved” means that the person stopped writing. Read fifty of these conversations, and count."),
    ],
    exercises: [
      ex("cost", 1, "What a message costs", "cust.help-cost", { per: "math.percentage.apply", each: `${H}.apply`, order: `${H}.apply` }),
      ex("reasons", 2, "Where do the hours go?", "cust.help-reasons", { share: "math.percentage.apply", parcel: `${H}.apply`, broken: `${H}.apply`, choice: `${H}.interpret` }),
      ex("bot", 3, "The assistant that answers first", "cust.help-bot", { before: `${H}.apply`, pay: `${H}.apply`, lost: `${H}.apply`, choice: `${H}.interpret` }),
    ],
    professional: "Spend one hour each month answering customers yourself. Marketing directors who do it write better pages, and know the problems before the reports.",
  },
];

export const TOOL_LESSONS = [
  {
    id: "ana.tools",
    chapter: "advanced",
    title: "Three tools, three numbers",
    minutes: 25,
    summary: "Explain why the till, the analytics tool and the adverts do not agree, choose the right one for each question, and see when the ruler has changed.",
    prerequisites: ["acq.incrementality", "ana.attribution"],
    explain: [
      "The till says 560 orders. The analytics tool says 450. The adverts and the e-mails claim 730 together. Nobody lies: they do not count the same thing.",
      "The till counts the orders paid. It is right for the money. It does not know where the people came from.",
      "The analytics tool counts what happens in the browser. It misses the people who refuse the cookies, those who block it, those who close the page too early, and every order taken by phone. It usually shows less than the till.",
      "Each advertising tool counts the orders of the people whom it touched, during some days after a click, and sometimes after an advert that was only seen. Two tools can count the same order. So their sum is often more than the till.",
      "The days are different too. An advertising tool often puts the order on the day of the click, and the till on the day of the payment. The hours of two countries, the taxes, the delivery and the orders given back also change the total.",
      "Do not look for equality. Choose one source for each question, write it down, and follow the distance between them. A distance that stays the same is normal. A distance that moves means that something has broken, or that the banner about cookies has changed.",
    ],
    formula: { name: "What does the tool see?", text: "Share seen = orders seen by the tool ÷ orders made on the site     Real number, about = number in the tool ÷ share seen", note: "Take the orders that never go through the site away first." },
    example: {
      context: "The till has 660 orders, 60 of them by phone. The analytics tool shows 480. For one campaign, it shows 40.",
      steps: ["On the site: 660 − 60 = 600", "Seen: 480 ÷ 600 = 80%", "The campaign: 40 ÷ 80% = 50"],
      answer: "The campaign brought about 50 orders. It is an estimate: it supposes that its visitors refuse the cookies as often as the others.",
    },
    mistakes: [
      { title: "Adding the reports of the adverts", text: "One order can be in three reports. The sum can even be more than the sales of the shop." },
      { title: "Trying to make the numbers equal", text: "Weeks of work, and they will still be different. Explain the distance once, and watch it." },
      { title: "Changing the source when it helps", text: "The till one month, the advertising tool the next: the curve goes up, and it says nothing." },
    ],
    checks: [
      m("money", "recall", "How much did the shop sell in March? Which source do you open?", ["The till", "The analytics tool", "The sum of the adverts"], "Only the till knows every order paid, and those given back."),
      m("less", "recall", "Why does the analytics tool usually show fewer orders than the till?", ["Some visitors refuse it or block it", "It counts only the new customers", "It waits until the parcel arrives"], "Pages closed too early and phone orders are missing too."),
      m("more", "recall", "Why can the adverts claim more orders than the till?", ["Two tools count the same order", "They count the orders of the competitors", "They count the visitors as orders"], "The person saw one advert, clicked on another, and paid once."),
      m("move", "interpret", "The tool saw 85% of the orders each month. This month it is 60%. What do you check first?", ["What changed on the site: the banner, the tag", "Which products sell less than before", "Whether the adverts are too expensive"], "The distance between two sources moved. The sales themselves may be exactly the same."),
      m("day", "interpret", "The advertising tool shows 20 orders for Monday today. On Friday, it shows 27 for the same Monday. Why?", ["It puts later orders on the day of the click", "Somebody has changed the figures by hand", "The shop has given money back to seven people"], "Some people click on Monday and pay on Thursday. So do not judge an advert on yesterday."),
      m("compare", "interpret", "You compare two pages for the same visitors. The tool misses 20% of the orders on both. Can you use it?", ["Yes: both pages miss about the same share", "No: a tool that misses orders is useless", "Yes, after adding 20% to the better page"], "The comparison stays fair as long as both sides are seen in the same way."),
    ],
    exercises: [
      ex("gap", 1, "What the tool does not see", "ana.tool-gap", { site: `${M}.apply`, share: "math.percentage.apply", real: `${M}.apply` }),
      ex("sum", 2, "More orders than the shop has", "ana.tool-sum", { sum: `${M}.apply`, extra: `${M}.apply`, claimed: `${M}.apply`, real: `${M}.apply` }),
      ex("drop", 3, "“Our orders are falling!”", "ana.tool-drop", { seen: "math.percent-change.apply", till: "math.percent-change.apply", share: `${M}.apply`, choice: `${M}.interpret` }),
    ],
    professional: "Write one page for the whole company: which source answers which question, and the usual distance between them. It ends half of the arguments in the Monday meeting.",
  },
];
