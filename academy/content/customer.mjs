// Chapter 4 — Customer Economics. Customers, orders, revenue and
// contribution are kept apart throughout. LTV is always an estimate over a
// stated horizon, built on assumptions; cohort figures in exercises come
// from the cohort model (teaching assumptions, see sim/cohort.mjs).

const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, skill, question, options, explanation) => ({ id, skill, question, options, answer: 0, explanation });

export const CUSTOMER_LESSONS = [
  {
    id: "cust.basics",
    chapter: "customer",
    title: "Customers, orders and revenue",
    minutes: 12,
    summary: "Average order value, purchase frequency and revenue per customer.",
    prerequisites: ["math.averages", "fin.revenue"],
    explain: [
      "A customer is a person; an order is one purchase. One customer can place several orders, so “per order” and “per customer” figures are different things.",
      "Average order value (AOV) = revenue ÷ orders. Purchase frequency = orders ÷ customers, over a stated period. Revenue per customer = revenue ÷ customers = AOV × frequency.",
      "Revenue can grow because there are more customers, because they order more often, or because each order is bigger. Splitting it tells you which lever worked.",
    ],
    formula: { name: "Per order, per customer", text: "AOV = revenue ÷ orders     Frequency = orders ÷ customers     Revenue per customer = AOV × frequency" },
    example: {
      context: "In a year: 2,000 customers placed 3,000 orders worth €150,000.",
      steps: ["AOV: €150,000 ÷ 3,000 = €50", "Frequency: 3,000 ÷ 2,000 = 1.5 orders per customer", "Revenue per customer: €150,000 ÷ 2,000 = €75 (= €50 × 1.5)"],
      answer: "AOV €50, 1.5 orders per customer, €75 per customer.",
    },
    mistakes: [
      { title: "AOV as revenue per customer", text: "€50 per order is not €50 per customer when customers order 1.5 times." },
      { title: "Frequency without a period", text: "“1.5 orders per customer” means nothing until you say: per year, per quarter…" },
    ],
    checks: [
      q("aov", "customer.metrics.recall", "Average order value divides revenue by…", ["Orders", "Customers", "Visits"], "Per order: revenue ÷ orders."),
      q("freq", "customer.metrics.recall", "Purchase frequency divides orders by…", ["Customers, over a stated period", "Revenue", "Days"], "Orders per customer, per period."),
      q("lever", "customer.metrics.interpret", "Revenue grew while customers and AOV stayed flat. What changed?", ["Customers ordered more often", "Nothing: it is impossible", "Prices went up"], "Revenue = customers × frequency × AOV."),
      q("loyal", "customer.metrics.interpret", "Shop A and shop B have the same AOV. A's customers order 3 times a year, B's once. Per customer, A earns…", ["Three times more revenue", "The same", "Less"], "Revenue per customer = AOV × frequency."),
    ],
    exercises: [
      ex("aov-freq", 1, "AOV, frequency, revenue per customer", "cust.aov-freq", { aov: "customer.revenue-per-customer.apply", freq: "customer.revenue-per-customer.apply", perCustomer: "customer.revenue-per-customer.apply" }),
      ex("driver", 2, "What drove the growth?", "cust.driver", { aov: "customer.revenue-per-customer.apply", freq: "customer.revenue-per-customer.apply", choice: "customer.metrics.interpret" }),
      ex("contrib-customer", 3, "Contribution per customer", "cust.contrib-customer", { value: "customer.revenue-per-customer.apply" }),
    ],
    professional: "Marketing plans speak in customers, finance in revenue, operations in orders. This lesson is the translation table between them.",
  },
  {
    id: "cust.retention",
    chapter: "customer",
    title: "Repeat purchase, retention and churn",
    minutes: 14,
    summary: "Who comes back, who stays, who leaves — and why churn compounds.",
    prerequisites: ["cust.basics", "math.percentages"],
    explain: [
      "Repeat purchase rate: the share of customers who ordered at least twice over a period. It counts customers, not orders.",
      "Retention rate: the share of the customers present at the start of a period who are still customers at the end. New customers arriving during the period are left out, otherwise growth hides losses. Churn = 100% − retention.",
      "For subscriptions, retention is measured month by month, and it compounds: with 5% monthly churn, a cohort keeps 95% × 95% × … — about 54% after a year, not 40%.",
    ],
    formula: { name: "Retention", text: "Repeat rate = customers with 2+ orders ÷ customers     Retention = (end − new) ÷ start     Churn = 1 − retention", note: "Share left after n periods = (1 − churn)^n" },
    example: {
      context: "A subscription started the month with 5,000 subscribers, gained 600 and ended with 5,100.",
      steps: ["Retained: 5,100 − 600 = 4,500", "Retention: 4,500 ÷ 5,000 = 90%", "Churn: 100% − 90% = 10%"],
      answer: "90% retention, 10% churn — although the subscriber count grew.",
    },
    mistakes: [
      { title: "End ÷ start", text: "5,100 ÷ 5,000 = 102% includes new subscribers: it is growth, not retention." },
      { title: "Churn × months", text: "5% × 12 = 60% overstates the loss: each month's churn applies to fewer people (0.95^12 ≈ 54% remain)." },
    ],
    checks: [
      q("repeat", "customer.retention.recall", "The repeat purchase rate counts…", ["Customers who ordered at least twice", "All orders after the first", "Orders per customer"], "It is a share of customers."),
      q("new", "customer.retention.recall", "Why are new subscribers removed when computing retention?", ["They were not there at the start, so they cannot be retained", "They pay less", "They are counted in churn"], "Retention follows the customers present at the start."),
      q("growth", "customer.retention.interpret", "The subscriber count rises every month. Can churn still be a problem?", ["Yes: acquisition may be hiding many cancellations", "No: growth means low churn", "Only if prices fall"], "Count changes mix new subscribers and losses."),
      q("compound", "customer.retention.interpret", "Monthly churn is 5%. After 12 months, a cohort has kept about…", ["54%", "40%", "95%"], "0.95^12 ≈ 0.54."),
    ],
    exercises: [
      ex("repeat", 1, "Repeat purchase rate", "cust.repeat", { rate: "customer.repeat.apply", perCustomer: "customer.revenue-per-customer.apply" }),
      ex("retention", 2, "Retention and churn", "cust.retention", { retention: "customer.churn.apply", churn: "customer.churn.apply" }),
      ex("churn-compound", 3, "Churn over several months", "cust.churn-compound", { active: "customer.churn.apply", share: "customer.churn.apply" }),
    ],
    professional: "Ask for retention of the customers present at the start, never just the net change in customers. It is the first thing investors check in a subscription business.",
  },
  {
    id: "cust.cohorts",
    chapter: "customer",
    title: "Reading a cohort table",
    minutes: 15,
    summary: "Follow the customers acquired in one month: how many return, when, and what they spend.",
    prerequisites: ["cust.retention", "math.data"],
    explain: [
      "A cohort is a group of customers who started in the same period, for example everyone who placed a first order in January. A cohort table follows that group month after month.",
      "Each row answers three questions: what share of the cohort ordered that month, how much revenue that brings per cohort customer (counting those who did not order), and how much has accumulated so far.",
      "Cohorts let you compare acquisition sources and periods fairly: the same months after acquisition, not the same calendar months.",
      "The cohorts in these exercises are simulated with expected values: real cohorts are noisier, and small cohorts especially so.",
    ],
    formula: { name: "Per cohort customer", text: "Revenue per customer in month m = share ordering in month m × average order value     Cumulative = sum from month 0" },
    example: {
      context: "A January cohort: month 0 everyone orders (€60 on average); 15% order in month 1, 10% in month 2, 8% in month 3, each at €60.",
      steps: ["Month 1: 15% × €60 = €9 per customer", "Month 2: 10% × €60 = €6", "Month 3: 8% × €60 = €4.80", "Cumulative after month 3: €60 + €9 + €6 + €4.80 = €79.80"],
      answer: "€79.80 of revenue per January customer after three months.",
    },
    mistakes: [
      { title: "Judging a cohort on month 1", text: "A discount can bring many early returns that fade fast. Look at the whole curve." },
      { title: "Mixing calendar months and cohort months", text: "December sales include many cohorts; month 6 of the January cohort is one group." },
      { title: "Building a repeat rate from monthly shares", text: "15% ordering each month does not tell you how many different customers came back: often the same loyal customers order again and again (fewer repeat buyers), sometimes buying once removes the need for a while and orders spread over more people (more repeat buyers). The repeat rate needs customer-level data (who ordered at least twice), not monthly shares." },
    ],
    checks: [
      q("what", "customer.cohort.recall", "A cohort is…", ["Customers who started in the same period, followed over time", "All customers of a month", "Customers of one channel"], "Same start, followed together."),
      q("per", "customer.cohort.recall", "“Revenue per customer” in a cohort row divides by…", ["All customers of the cohort, including those who did not order", "Only those who ordered that month", "Orders"], "That is what makes rows add up to a per-customer total."),
      q("discount", "customer.cohort.interpret", "Cohort A returns more in month 1, cohort B more from month 3 on. Which matters more for profit?", ["Usually the later months: they add up over time", "Month 1 only", "Neither"], "Long tails of repeat orders accumulate."),
      q("noise", "customer.cohort.interpret", "A cohort of 40 customers shows 25% returning in month 2. How much should you trust it?", ["Little: with so few customers, one or two orders change the figure a lot", "Fully", "More than a big cohort"], "Small cohorts are noisy; see Applied Statistics."),
    ],
    exercises: [
      ex("cohort-read", 1, "Read a cohort table", "cust.cohort-read", { active: "customer.cohort.apply", total: "customer.cohort.apply" }),
      ex("cohort-compare", 2, "Compare two cohorts", "cust.cohort-compare", { pp: "customer.cohort.apply", choice: "customer.cohort.interpret" }),
    ],
    professional: "Cohort tables are how growth teams judge channels, promotions and product changes. Ask for them whenever someone presents a retention claim.",
  },
  {
    id: "cust.ltv",
    chapter: "customer",
    title: "Customer lifetime value (LTV)",
    minutes: 16,
    summary: "Revenue LTV and contribution LTV over a stated horizon — an estimate, not a fact.",
    prerequisites: ["cust.cohorts", "fin.contribution"],
    explain: [
      "Lifetime value (LTV) is what one customer is expected to bring over a horizon you choose: 12 months, 24 months… There is no LTV without a horizon and assumptions.",
      "Revenue LTV adds the expected revenue: first order + expected repeat orders × repeat order value. Contribution LTV keeps only what is left after variable costs: revenue LTV × contribution rate. Only contribution LTV can be compared with a CAC.",
      "Start simple: add up a cohort's revenue per customer over the months you have observed. Beyond those months, any LTV is a forecast; more advanced models (probabilistic, discounted cash flows) come later.",
    ],
    formula: { name: "LTV over a horizon", text: "Revenue LTV = first order + expected repeat orders × repeat order value     Contribution LTV = revenue LTV × contribution rate" },
    example: {
      context: "First order €60; over the next 11 months a customer places 0.8 repeat orders on average, at €55. Contribution rate 30%.",
      steps: ["Repeat revenue: 0.8 × €55 = €44", "12-month revenue LTV: €60 + €44 = €104", "12-month contribution LTV: €104 × 30% = €31.20"],
      answer: "€104 of revenue, €31.20 of contribution per customer over 12 months.",
    },
    mistakes: [
      { title: "No horizon", text: "“Our LTV is €300” — over how long? An LTV over 5 years cannot be compared with this month's CAC without saying so." },
      { title: "Revenue LTV against CAC", text: "CAC is paid out of contribution. Revenue LTV overstates what a customer is worth." },
      { title: "Hoped-for retention", text: "An LTV built on assumed repeat rates can justify any CAC. Use observed cohorts first." },
    ],
    demo: { type: "ltv" },
    checks: [
      q("horizon", "customer.ltv.recall", "An LTV figure is meaningful only with…", ["A horizon and its assumptions", "A large customer base", "A subscription model"], "LTV is an estimate over a stated period."),
      q("which", "customer.ltv.recall", "Which LTV is compared with CAC?", ["Contribution LTV", "Revenue LTV", "Either"], "Acquisition is paid from contribution."),
      q("forecast", "customer.ltv.interpret", "You have 6 months of cohort data and quote a 24-month LTV. The last 18 months are…", ["A forecast, resting on assumptions", "Measured", "Irrelevant"], "Only observed months are measured."),
      q("optimistic", "customer.ltv.interpret", "Raising the assumed repeat rate from 10% to 30% triples projected repeat revenue. What should you do before using it?", ["Check it against real cohorts", "Use it: it is more motivating", "Divide CAC by three"], "Assumptions must be tested."),
    ],
    exercises: [
      ex("ltv-revenue", 1, "Revenue LTV", "cust.ltv-revenue", { ltv: "customer.ltv.apply" }),
      ex("ltv-contribution", 2, "Contribution LTV", "cust.ltv-contribution", { ltv: "customer.ltv.apply", choice: "customer.ltv.interpret" }),
      ex("ltv-cohort", 3, "LTV from a cohort table", "cust.ltv-cohort", { ltv: "customer.ltv.apply" }),
    ],
    professional: "Always present LTV as “12-month contribution LTV, from the January–March cohorts”. The precision of the label is what makes the number usable.",
  },
  {
    id: "cust.ltv-cac",
    chapter: "customer",
    title: "LTV/CAC and payback period",
    minutes: 16,
    summary: "Is a customer worth what they cost, and how long until the money comes back?",
    prerequisites: ["cust.ltv", "acq.first-order"],
    explain: [
      "LTV/CAC = contribution LTV ÷ CAC, over a stated horizon. Above 1, a customer brings back more contribution than they cost — over that horizon, before fixed costs.",
      "A ratio of 3 is often quoted as a target. It is a rule of thumb, not a law: a business with high fixed costs needs more, a reliable cohort with fast payback can accept less, and a ratio built on optimistic retention is worth little.",
      "Payback period: the month in which a cohort's cumulative contribution per customer first covers the CAC. A customer can lose money on the first order and pay back months later — if the business has the cash to wait.",
    ],
    formula: { name: "LTV/CAC and payback", text: "LTV/CAC = contribution LTV ÷ CAC     Payback month = first month where cumulative contribution per customer ≥ CAC" },
    example: {
      context: "12-month contribution LTV €31.20, CAC €26. First-order contribution €18.",
      steps: ["LTV/CAC: €31.20 ÷ €26 = 1.2×", "First order: €18 − €26 = −€8 per customer", "Payback comes later, when repeat orders have added the missing €8 of contribution."],
      answer: "1.2× over 12 months: acquisition pays back within the year, but leaves little for fixed costs.",
    },
    mistakes: [
      { title: "“3:1 or nothing”", text: "The right ratio depends on payback, cash, fixed costs and confidence in the LTV." },
      { title: "Ratio without payback", text: "Two channels with the same ratio can return the money in 2 months or in 18." },
    ],
    checks: [
      q("rule", "customer.ltv-cac.interpret", "An LTV/CAC of 3 guarantees that…", ["Nothing by itself: it depends on the horizon, payback, fixed costs and the reliability of the LTV", "The business is profitable", "Customers stay three years"], "It is a rule of thumb, not a guarantee."),
      q("cash", "customer.ltv-cac.interpret", "Two channels: A has LTV/CAC 4× with an 18-month payback, B 2× with a 2-month payback. Cash is tight. Which suits better now?", ["B: the money comes back quickly", "A: the ratio is higher", "Neither"], "Payback decides what cash can sustain."),
      q("payback", "customer.ltv-cac.recall", "The payback month is the first month where…", ["Cumulative contribution per customer reaches the CAC", "Revenue per customer reaches the CAC", "The customer orders again"], "Contribution, cumulated."),
      q("below1", "customer.ltv-cac.recall", "LTV/CAC below 1 over the chosen horizon means…", ["Customers bring back less contribution than they cost, over that horizon", "The LTV is wrong", "CAC is too low"], "Below 1, acquisition does not pay back within the horizon."),
    ],
    exercises: [
      ex("ltv-cac", 1, "LTV/CAC", "cust.ltv-cac", { ratio: "customer.ltv-cac.apply", choice: "customer.ltv-cac.interpret" }),
      ex("payback", 2, "Payback from a cohort", "cust.payback", { first: "acquisition.first-order.apply", month: "customer.payback.apply" }),
      ex("optimistic", 3, "When retention was too optimistic", "cust.optimistic", { planned: "customer.ltv-cac.apply", real: "customer.ltv-cac.apply", choice: "customer.ltv-cac.interpret" }),
    ],
    professional: "Present LTV/CAC with its horizon, its payback and its source (observed or assumed). That turns a slogan into a decision.",
  },
  {
    id: "cust.subscription",
    chapter: "customer",
    title: "Subscriptions: churn and lifetime",
    minutes: 14,
    summary: "Constant-churn lifetime, subscription LTV, and why small churn changes matter.",
    prerequisites: ["cust.ltv-cac"],
    explain: [
      "A subscriber pays every month until they cancel. With a constant monthly churn c, the expected number of months paid is 1 ÷ c: 5% churn gives 20 months on average.",
      "Contribution LTV (no horizon) = monthly contribution ÷ churn. This simple model assumes churn never changes; in reality it is usually higher in the first months. Use it as a first estimate, then compare with cohorts.",
      "E-commerce customers are not subscribers: they may come back after any gap. That is why e-commerce LTV is better built from cohorts over a horizon than from a churn rate.",
    ],
    formula: { name: "Constant churn", text: "Expected lifetime (months) = 1 ÷ churn     Contribution LTV = monthly contribution ÷ churn" },
    example: {
      context: "€30 per month, 60% contribution rate, 6% monthly churn.",
      steps: ["Monthly contribution: €30 × 60% = €18", "Lifetime: 1 ÷ 0.06 ≈ 16.67 months", "LTV: €18 ÷ 0.06 = €300", "With 5% churn: €18 ÷ 0.05 = €360, 20% more"],
      answer: "€300 per subscriber; €360 if churn falls to 5%.",
    },
    mistakes: [
      { title: "Applying 1 ÷ churn to an online shop", text: "Shop customers do not “cancel”; use cohorts over a horizon instead." },
      { title: "Forgetting early churn", text: "If many cancel after the first month, the constant-churn LTV is too high." },
    ],
    checks: [
      q("lifetime", "customer.subscription.recall", "Monthly churn is 10%. With constant churn, the expected lifetime is…", ["10 months", "90 months", "1 month"], "1 ÷ 0.1 = 10."),
      q("assume", "customer.subscription.recall", "The formula LTV = monthly contribution ÷ churn assumes…", ["Churn stays the same every month", "Nobody ever cancels", "Prices rise"], "Constant churn, no horizon."),
      q("ecom", "customer.subscription.interpret", "Why is 1 ÷ churn a poor fit for an online clothing shop?", ["Its customers do not cancel; they return after irregular gaps", "Clothes are cheap", "It always overestimates"], "Use cohorts for non-subscription businesses."),
      q("small", "customer.subscription.interpret", "Churn falls from 10% to 8%. LTV rises by…", ["25%", "2%", "20%"], "Lifetime goes from 1 ÷ 0.1 = 10 to 1 ÷ 0.08 = 12.5 months: 12.5 ÷ 10 = 1.25, so +25%."),
    ],
    exercises: [
      ex("sub-ltv", 1, "Lifetime and LTV", "cust.sub-ltv", { lifetime: "customer.subscription.apply", ltv: "customer.subscription.apply" }),
      ex("churn-change", 2, "A churn improvement", "cust.churn-change", { before: "customer.subscription.apply", after: "customer.subscription.apply", change: "customer.subscription.apply" }),
      ex("sub-payback", 3, "Payback with churn", "cust.sub-payback", { naive: "customer.payback.apply", real: "customer.payback.apply" }),
    ],
    professional: "Subscription businesses live and die by churn. Before discussing acquisition budgets, ask for monthly churn by cohort.",
  },
];
