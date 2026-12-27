// Three subjects that a marketing team meets early: adverts whose bids are set
// by a machine, the launch of a product, and a free trial or a free version.
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const asks = (skill) => (id, facet, question, options, explanation) => ({ id, skill: `${skill}.${facet}`, question, options, answer: 0, explanation });
const B = "acquisition.bidding", L = "executive.launch", T = "customer.trials";
const b = asks(B), l = asks(L), t = asks(T);

export const BIDDING_LESSONS = [
  {
    id: "acq.bidding",
    chapter: "acquisition",
    title: "Let the machine set the bids",
    minutes: 30,
    summary: "Give the machine a target that leaves money, judge a lower target by what it adds, and look behind the one figure of its report.",
    prerequisites: ["acq.click-value", "acq.roas-mer"],
    explain: [
      "For each search, the shops who want to appear are compared in less than a second. The price that you accept counts, and so does the quality: does the advert answer the search, and does the page keep the promise? A useful advert can appear above another one that offers more. The tools often show this mark as a quality score.",
      "Nobody can choose a price for each search by hand. So the tools do it, and call it smart bidding: you give a target, and the machine raises its bid for people who look like your buyers, and lowers it for the others. The target is often a cost per order, or a ROAS: the revenue divided by the adverts.",
      "The machine does exactly what you ask, and nothing more. If the sales that you send to it are wrong, or counted twice, it learns from wrong sales. If you count a visit to the contact page like an order, it will bring you many visits to the contact page.",
      "It also needs examples. With hundreds of orders a month, it learns quickly. With five orders a month, it guesses: Google asks for at least 15 in 30 days for a target of ROAS, and more is better. After each change, leave it alone for two weeks or more, and look at the total and not at each day.",
      "A strict target brings few orders with a fine ROAS. A lower one brings more orders, and each new one costs more than the last. What you look for is between the two: the point where the next euro still brings more than it costs.",
      "Some campaigns choose everything alone: the searches, the places, the pictures. Ask them for the detail. People who type the name of your shop buy easily, and many would have come without any advert. They make the report look good, and they can hide a loss on everybody else.",
    ],
    formula: { name: "Two figures of ROAS", text: "Nothing is left at: 1 ÷ margin     Target = 1 ÷ (margin − what the shop keeps)     ROAS of a step = added revenue ÷ added adverts", note: "The margin is what is left of an order after the product, the parcel and the payment, before the adverts." },
    example: {
      context: "An order is €100, and €40 is left before the adverts. The shop wants to keep €15. With a target of 5, the adverts cost €3,000 and bring €15,000. With a target of 4, they cost €5,000 and bring €21,000.",
      steps: ["Nothing left at 100 ÷ 40 = 2.5", "Target: 100 ÷ 25 = 4", "Target of 5: 15,000 × 40% − 3,000 = €3,000 left", "Target of 4: 21,000 × 40% − 5,000 = €3,400 left", "The added €2,000 bring €6,000: a ROAS of 3, above 2.5"],
      answer: "The lower target leaves €400 more a month. A next step is worth a trial, as long as the added money stays above 2.5.",
    },
    mistakes: [
      { title: "Changing the target every two days", text: "The orders of a click often arrive some days later, so you judge clicks that have not finished their work. One change, then two or three weeks." },
      { title: "Being proud of a ROAS of 12", text: "It often means that the machine only buys the easy orders: people who already know you. Look at how many new customers it brings." },
      { title: "Giving the revenue when the margins differ", text: "A lamp that leaves 60% and a desk that leaves 15% need two targets, or two campaigns. If not, the machine happily sells the desk." },
    ],
    checks: [
      b("quality", "recall", "Two shops offer a price for the same search. Who appears first?", ["It depends on the price and on how useful the advert and the page are", "Always the one who offers more: the page is only read after the click", "The one who has paid the tool for the longest time"], "So a better page can cost you less for the same place."),
      b("zero", "recall", "30% of an order is left before the adverts. Below which ROAS do you lose money?", ["3.33", "0.3", "30"], "1 ÷ 0.3 = 3.33. The adverts then take exactly what the order leaves."),
      b("few", "recall", "Why does the machine do poorly with five orders a month?", ["It has too few examples to learn who buys", "It only works for large companies that pay more", "It refuses shops whose orders are too small"], "With so few orders, choose a simpler goal, or set the prices of the clicks by hand."),
      b("pause", "interpret", "You lowered the target on Monday. On Wednesday, the ROAS is bad. What do you do?", ["Nothing yet: two days say little, and the machine is still learning", "Go back to the old target at once, before more money is lost", "Lower the target again, so that the machine learns faster"], "Orders often come some days after the click: the last days always look worse than they are. Decide the date of your check before you change anything."),
      b("calls", "interpret", "The number of “sales” doubled in one week, and the shop has the same orders. Where do you look first?", ["At what the tool counts as a sale", "At the competitors, who must have stopped", "At the season, since people buy more in this month"], "Somebody may have added a visit, a call or a second tag to the count. The machine now learns from it: repair it first."),
      b("name", "interpret", "An automatic campaign shows a ROAS of 9. What do you ask before you double its budget?", ["How much of it comes from people who typed the name of the shop", "Which pictures it used, so that the team can make others like them", "Whether 9 can become 10 with a stricter target"], "The easy orders are limited: the added budget will go to the others, and their ROAS is the one that counts."),
    ],
    exercises: [
      ex("target", 1, "Which target do you give?", "acq.bid-target", { zero: `${B}.apply`, most: "math.percentage.apply", target: `${B}.apply` }),
      ex("lower", 2, "A lower target: more orders, less ROAS", "acq.bid-lower", { strict: `${B}.apply`, lower: `${B}.apply`, next: `${B}.apply`, choice: `${B}.interpret` }),
      ex("name", 3, "The name of the shop hides the rest", "acq.bid-brand", { all: "finance.roas.apply", others: "finance.roas.apply", left: `${B}.apply`, choice: `${B}.interpret` }),
    ],
    professional: "Write on one page: the target, why this figure, the date of the last change and the date of the next check. When the results move, half of the discussion is already answered.",
  },
];

export const LAUNCH_LESSONS = [
  {
    id: "exec.launch",
    chapter: "executive",
    title: "Launch a new product",
    minutes: 30,
    summary: "Know if people will pay before you make it, count the sales that it takes from your other products, and decide with the ordinary months.",
    prerequisites: ["exec.position", "exec.risk"],
    explain: [
      "Many new products disappoint, and often the launch is not the reason: few people had the problem. So the first question is not “how do we announce it?”, but “who will stop using what, on the day they buy this?”.",
      "Opinions are free, so they are kind. Ask for something that costs a little: an order paid in advance, a deposit, a place on a trial. If you take money for a product that does not exist yet, say it clearly, give a date, and pay back at once if you stop.",
      "Start small. A first series, one country, or one group of customers. You will find the errors with fifty customers and not with five thousand, and the text of your page will be written with their words.",
      "A new product also takes sales from the old ones: people had one lamp to buy, and they bought the other. This is called cannibalisation. It is not always bad. If you do not offer the cheaper lamp, somebody else may. But count it, because the report of the new product will not say it.",
      "Prepare the day: what the page says, who answers the questions, what happens if you sell three times more than expected, and who can stop everything. Try the whole path yourself, from the advert to the parcel.",
      "Then do not judge on the first week. Your best customers buy first, out of curiosity. Write in advance what you want to see after three months, and what will make you stop.",
    ],
    formula: { name: "What a launch really adds", text: "Added = what the new product leaves − sales taken × what the old product left     Months = 1 + (paid once − first month) ÷ ordinary month", note: "To know the sales taken, ask the buyers what they would have done, and compare the old product with the same weeks of last year." },
    example: {
      context: "The shop sells 200 small lamps in a month, and each leaves €18. A quarter of the buyers would have taken the large lamp, which leaves €32. The launch cost €5,000. The first month adds €2,000, and the next ones €500 each.",
      steps: ["Small lamps: 200 × 18 = €3,600", "Large lamps not sold: 200 × 25% = 50, so 50 × 32 = €1,600", "Really added: 3,600 − 1,600 = €2,000", "Still to pay: 5,000 − 2,000 = €3,000, so 3,000 ÷ 500 = 6 more months"],
      answer: "The launch is paid back after 7 months, and not after 2 as the first report suggested.",
    },
    mistakes: [
      { title: "“Everybody loves it”", text: "Everybody was asked by the person who made it. Count those who paid." },
      { title: "The same date for everything", text: "New product, new site and new prices on the same day: if the sales fall, nobody will know why." },
      { title: "Never closing anything", text: "Each product needs photos, stock and answers. A shop that only adds ends with forty lamps, and customers who cannot choose." },
    ],
    checks: [
      l("proof", "recall", "What is the best sign that people will buy?", ["Some of them have already paid", "Most of them say that they would buy it", "Many of them liked the photo of the product"], "Saying yes costs nothing. A payment, even a small one, is a decision."),
      l("cannibal", "recall", "What is cannibalisation?", ["The new product takes sales from another product of the same shop", "A competitor copies the new product and sells it for less", "Two shops of the same group buy from one supplier"], "Some of these buyers would have bought from you anyway."),
      l("small", "recall", "Why start with a small group of customers?", ["Errors are found while they still cost little", "A small group always buys more than a large one", "The law asks for it in most countries"], "You will change the page, the parcel, and sometimes the product."),
      l("week", "interpret", "First week: 300 sales. The team wants to order 15,000 lamps for the year. What do you answer?", ["Let us wait for ordinary weeks: the best customers bought first", "Yes: 300 sales a week during 50 weeks make 15,000 lamps", "No: the sales of a new product always stop after a week"], "Look at the fourth week, and at how many buyers were new. Order enough to wait, and no more."),
      l("cheaper", "interpret", "The small lamp takes many sales from the large one, and leaves less. A competitor prepares the same small lamp. What do you do?", ["Compare with a future where the competitor sells it, and not with today", "Stop the small lamp, since each of its sales takes money away from the shop", "Keep it, but hide it on the last page of the site"], "If these customers leave for the other shop, you lose the whole sale. The comparison must be with what will really happen without your lamp."),
      l("stop", "interpret", "After three months, the sales are half of what was written. The maker of the product asks for “one more campaign”. What do you look at first?", ["What was written before the launch, and what the buyers say", "The price of a new campaign, to find a cheaper one", "The sales of the first week, which were better than expected"], "A limit written before is easier to respect. If buyers love it and few people know it, a campaign can help. If they do not come back, it will only bring more of the same."),
    ],
    exercises: [
      ex("net", 1, "The sales that it takes from the others", "exec.launch-net", { taken: "math.percentage.apply", gross: `${L}.apply`, net: `${L}.apply`, choice: `${L}.interpret` }),
      ex("first", 2, "Paid in advance: how many will you sell?", "exec.launch-first", { rate: "math.percentage.apply", sold: `${L}.apply`, left: `${L}.apply`, asleep: `${L}.apply` }),
      ex("pay", 3, "The first month, and the others", "exec.launch-pay", { months: "finance.break-even.apply", year: `${L}.apply`, choice: `${L}.interpret` }),
    ],
    professional: "Before the launch, write one paragraph dated in one year: “It failed, because…”. Ask each person of the team to write theirs. You will read risks that nobody had dared to say aloud.",
  },
];

export const TRIAL_LESSONS = [
  {
    id: "cust.trial",
    chapter: "customer",
    title: "Free first: a trial, or a free version",
    minutes: 25,
    summary: "Count what free costs for each customer who pays, choose how a trial starts, and find the share that must pay.",
    prerequisites: ["cust.ltv", "cust.subscription"],
    explain: [
      "A free trial ends: after 14 days, people pay or leave. A free version does not end: it does less, and some people pay for the rest. The second way is often called freemium.",
      "Free is not free for you. Each person costs help, computing and time. The few who pay also pay for all the others. So divide the whole cost by the number of customers, and not by the number of people who tried.",
      "The most important moment comes early: the first time the product is really useful to the person. For an application that draws a room, it is perhaps the first finished room. Count how many people reach this moment, and in how many minutes. This is called activation. A longer trial does not help somebody who never got there.",
      "Asking for a bank card at the start has two effects. Fewer people begin, and many more pay at the end. Some of them only forgot. Look at who is still there after three months, and at the money that you had to give back.",
      "Say the price, the day of the first payment and the way to stop before the person starts, and make stopping as easy as starting. It is cheaper: an angry person asks the bank, and then tells their friends. It is also often the law. In the European Union, a person who buys online usually has 14 days to change their mind, and since June 2026 the site must offer a function to do it, in two steps. The details change with the country and the product: ask somebody who knows.",
      "What do you give for free? Enough to be useful, and to be shown to others. Keep for the paid version what people need once they use the product often: more rooms, a team, an export.",
    ],
    formula: { name: "Who pays for free?", text: "Cost for one customer = cost of a trial ÷ share who pay     Share that must pay = cost of one person ÷ price", note: "Both must be for the same time: one month with one month." },
    example: {
      context: "1,000 people start a trial that costs €2 each. 50 of them pay, and each leaves €70. For the free version, each person costs €0.10 a month, and the complete one costs €5 a month.",
      steps: ["Share who pay: 50 ÷ 1,000 = 5%", "Trials for one customer: 2 ÷ 5% = €40", "In the end: 50 × 70 − 1,000 × 2 = €1,500", "Free version: 0.10 ÷ 5 = 2% must pay"],
      answer: "The trial takes €40 of the €70 that a customer leaves. For the free version, nothing is lost as soon as 2 people out of 100 pay.",
    },
    mistakes: [
      { title: "Celebrating the number of trials", text: "Trials are a cost. The good news is a person who uses the product in the second week." },
      { title: "A longer trial, to help people decide", text: "Most people decide in the first days, or forget. First help them to finish one useful thing." },
      { title: "Hiding the button that stops", text: "The figures look better for one quarter. Then come the refunds, the bad reviews, and sometimes the law." },
    ],
    checks: [
      t("difference", "recall", "What is the difference between a free trial and a free version?", ["The trial ends, and the free version does not", "The trial is for companies, and the free version for people", "The trial never asks for an address"], "A free version does less, for as long as the person likes."),
      t("moment", "recall", "What is activation?", ["The first time that the product is really useful to the person", "The click on the link in the first e-mail", "The day when the bank card is accepted"], "Find this moment by looking at what the people who stayed did in their first days."),
      t("must", "recall", "A free user costs €0.20 a month, and the paid version is €10. Which share must pay?", ["2%", "20%", "0.2%"], "0.20 ÷ 10 = 0.02, so 2 people out of 100."),
      t("forgot", "interpret", "With the card at the start, three times more people pay. Half of them leave after the first payment. What does it say?", ["Many had forgotten: count those who are still there later", "The product becomes worse after two weeks", "The card is the best way, since the first payment is what counts"], "Write to everyone before the first payment. Fewer will pay by mistake, and you will see how many really want it."),
      t("longer", "interpret", "Only 3% pay. A colleague wants a trial of 60 days in place of 14. What do you check first?", ["How many people do something useful in the first days", "How many competitors offer 60 days or more", "How much the price can go down with a longer trial"], "If most people stop on the first day, 46 more days will change nothing, and each of them costs money."),
      t("assistant", "interpret", "You add an AI assistant to the free version. Each question costs you €0.02. What do you do first?", ["Count the questions of a normal person in a month, then choose a limit", "Nothing: two cents is too little to be counted", "Make it a paid tool for everybody, before anyone tries it"], "A person who asks 50 questions a month costs €1. With 20,000 people, it is €20,000 each month."),
    ],
    exercises: [
      ex("cost", 1, "What a free trial costs", "cust.trial-cost", { rate: "math.percentage.apply", each: `${T}.apply`, left: `${T}.apply`, most: `${T}.apply` }),
      ex("card", 2, "With or without the bank card?", "cust.trial-card", { once: "math.percentage.apply", mail: `${T}.apply`, card: `${T}.apply`, choice: `${T}.interpret` }),
      ex("free", 3, "A version that stays free", "cust.free-version", { income: `${T}.apply`, cost: `${T}.apply`, left: `${T}.apply`, zero: `${T}.apply` }),
    ],
    professional: "Each month, call five people who stopped during the trial. Ask what they wanted to do on the first day. It says more than the figures, and costs one hour.",
  },
];
