// Chapter 3 — Acquisition Economics. The CAC lesson keeps its own workspace
// (Light, Training, Deep work), built before Summit. Definitions follow
// common advertising-platform usage (see content/PROGRAM.md, sources);
// where usage varies (blended CAC, MER), the lesson says which one we use.

const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });

export const ACQUISITION_LESSONS = [
  {
    id: "acq.funnel",
    chapter: "acquisition",
    title: "Impressions, clicks and conversions",
    minutes: 12,
    summary: "CTR and conversion rate: how an ad audience turns into orders.",
    prerequisites: ["math.percentages"],
    explain: [
      "An impression is one display of an ad. A click is one visit it brings. A conversion is the action you pay for: here, an order.",
      "Click-through rate (CTR) = clicks ÷ impressions: how attractive the ad is. Conversion rate = orders ÷ clicks: how well the site turns visits into orders.",
      "Each stage keeps a share of the stage above: orders = impressions × CTR × conversion rate.",
    ],
    formula: { name: "Funnel", text: "CTR (%) = clicks ÷ impressions × 100     Conversion rate (%) = orders ÷ clicks × 100", note: "Orders = impressions × CTR × conversion rate (rates as decimals)." },
    example: {
      context: "An ad is shown 400,000 times with a 1.5% CTR; 2% of the visits order.",
      steps: ["Clicks: 400,000 × 0.015 = 6,000", "Orders: 6,000 × 0.02 = 120"],
      answer: "6,000 clicks and 120 orders.",
    },
    mistakes: [
      { title: "Conversion rate on impressions", text: "Orders ÷ impressions mixes ad and site performance. Use clicks for the site's conversion rate." },
      { title: "Comparing CTRs across formats", text: "Search ads and video ads have very different normal CTRs; compare like with like." },
    ],
    checks: [
      { id: "ctr", skill: "acquisition.funnel.recall", question: "CTR divides clicks by…", options: ["Impressions", "Orders", "Spend"], answer: 0, explanation: "CTR = clicks ÷ impressions." },
      { id: "where", skill: "acquisition.funnel.interpret", question: "CTR is high but almost nobody orders. Where should you look first?", options: ["The landing page and offer after the click", "The ad's image", "The number of impressions"], answer: 0, explanation: "A high CTR shows the ad works; the problem is after the click." },
      { id: "double", skill: "acquisition.funnel.interpret", question: "Doubling CTR, all else equal, does what to orders?", options: ["Doubles them", "Leaves them unchanged", "Halves them"], answer: 0, explanation: "Orders = impressions × CTR × conversion rate." },
    ],
    exercises: [
      ex("ctr", 1, "Click-through rate", "acq.ctr", { ctr: "acquisition.ctr.apply" }),
      ex("cvr", 2, "Conversion rate", "acq.cvr", { cvr: "acquisition.conversion-rate.apply" }),
      ex("funnel", 3, "Plan a funnel", "acq.funnel", { clicks: "acquisition.ctr.apply", orders: "acquisition.conversion-rate.apply" }),
    ],
    professional: "Every acquisition review starts with this funnel. It separates what the ad does (impressions, CTR) from what the site does (conversion rate).",
  },
  {
    id: "acq.costs",
    chapter: "acquisition",
    title: "CPM, CPC and CPA",
    minutes: 14,
    summary: "The price of impressions, clicks and conversions, and how they connect.",
    prerequisites: ["acq.funnel", "math.ratios"],
    explain: [
      "CPM is the cost of 1,000 impressions, CPC the cost of one click, CPA the cost of one conversion (action). All three divide the same spend by a different count.",
      "They are linked: CPC = CPM ÷ (1,000 × CTR) and CPA = CPC ÷ conversion rate. Lower CPA comes from cheaper attention, a better ad, or a better site.",
      "When there are no conversions, CPA is not defined. Say “no conversions” — never show €0.",
    ],
    formula: { name: "Cost metrics", text: "CPM = spend ÷ impressions × 1,000     CPC = spend ÷ clicks     CPA = spend ÷ conversions", note: "CPC = CPM ÷ (1,000 × CTR)     CPA = CPC ÷ conversion rate" },
    example: {
      context: "€3,000 bought 500,000 impressions, 5,000 clicks and 100 orders.",
      steps: ["CPM: €3,000 ÷ 500,000 × 1,000 = €6", "CPC: €3,000 ÷ 5,000 = €0.60", "CPA: €3,000 ÷ 100 = €30", "Check: €6 ÷ (1,000 × 1%) = €0.60; €0.60 ÷ 2% = €30"],
      answer: "CPM €6, CPC €0.60, CPA €30.",
    },
    mistakes: [
      { title: "Multiplying by the conversion rate", text: "Each click is only a fraction of an order, so one order costs more than one click: divide." },
      { title: "A CPA of €0", text: "No conversions means CPA cannot be computed, and the money was spent for nothing." },
    ],
    checks: [
      { id: "cpm", skill: "acquisition.cost-metrics.recall", question: "CPM is the cost of…", options: ["1,000 impressions", "1 impression", "1,000 clicks"], answer: 0, explanation: "M is the Roman numeral for 1,000 (mille)." },
      { id: "zero", skill: "acquisition.cost-metrics.recall", question: "A campaign spent €800 and brought no conversion. Its CPA is…", options: ["Not defined", "€0", "€800"], answer: 0, explanation: "€800 ÷ 0 has no value; report the spend and “no conversions”." },
      { id: "lever", skill: "acquisition.cost-metrics.interpret", question: "CPC stays the same but conversion rate doubles. CPA…", options: ["Halves", "Doubles", "Stays the same"], answer: 0, explanation: "CPA = CPC ÷ conversion rate." },
    ],
    exercises: [
      ex("cpm", 1, "Cost per thousand impressions", "acq.cpm", { cpm: "acquisition.cpm.apply" }),
      ex("cpc-cpa", 2, "CPC, CPA and a campaign without sales", "acq.cpc-cpa", { cpc: "acquisition.cpc.apply", cpa: "acquisition.cpa.apply", choice: "acquisition.cost-metrics.interpret" }),
      ex("chain", 3, "From CPM to CPA", "acq.chain", { cpc: "acquisition.cpc.apply", cpa: "acquisition.cpa.apply" }),
    ],
    professional: "Platforms optimise what you ask them to. Knowing the chain CPM → CPC → CPA lets you see whether a cost increase comes from the auction, the ad or the site.",
  },
  {
    id: "acq.cac",
    chapter: "acquisition",
    kind: "workspace",
    title: "Customer acquisition cost (CAC)",
    minutes: 25,
    summary: "Paid-media CAC, then a full profitability case with five KPIs and a budget recommendation.",
    prerequisites: ["acq.costs", "fin.gross-margin"],
    skills: [
      "finance.paid-media-cac.apply",
      "finance.gross-profit.apply",
      "finance.gross-margin-rate.apply",
      "finance.roas.apply",
      "finance.gross-profit-less-ads.apply",
    ],
  },
  {
    id: "acq.blended",
    chapter: "acquisition",
    title: "Paid-media and blended CAC",
    minutes: 12,
    summary: "CPA, paid-media CAC and blended CAC: who is counted, and which costs.",
    prerequisites: ["acq.cac"],
    explain: [
      "CPA counts every conversion, including customers who had already bought. CAC counts only new customers: acquiring someone happens once.",
      "Paid-media CAC = ad spend ÷ new customers attributed to ads. It depends on the attribution rule.",
      "Blended CAC = all acquisition costs ÷ all new customers, whatever brought them. It ignores attribution. Definitions of “all costs” vary (with or without agency fees, tools, salaries): in this lab we include advertising and other marketing costs, and say so.",
    ],
    formula: { name: "CAC", text: "Paid-media CAC = ad spend ÷ new customers attributed to ads     Blended CAC = all marketing costs ÷ all new customers" },
    example: {
      context: "€12,000 of ads, €3,000 of other marketing. 300 new customers attributed to ads, 200 others.",
      steps: ["Paid-media: €12,000 ÷ 300 = €40", "Blended: (€12,000 + €3,000) ÷ (300 + 200) = €15,000 ÷ 500 = €30"],
      answer: "Paid-media CAC €40, blended CAC €30.",
    },
    mistakes: [
      { title: "CPA as CAC", text: "If half the buyers were existing customers, CAC is twice the CPA." },
      { title: "Comparing CACs defined differently", text: "A blended CAC with salaries and one without cannot be compared. Write down what is included." },
    ],
    checks: [
      { id: "once", skill: "acquisition.cac.recall", question: "Why does CAC count only first-time customers?", options: ["A customer is acquired once; later orders are repeat business", "Because returning customers are cheaper", "It is a reporting habit with no reason"], answer: 0, explanation: "Repeat orders matter, but in Customer Economics, not in CAC." },
      { id: "organic", skill: "acquisition.cac.interpret", question: "Many customers arrive by word of mouth. Compared with paid-media CAC, blended CAC is likely…", options: ["Lower", "Higher", "Identical"], answer: 0, explanation: "Organic customers add customers without adding ad spend." },
      { id: "attribution", skill: "acquisition.cac.interpret", question: "Which CAC does not depend on an attribution rule?", options: ["Blended CAC", "Paid-media CAC", "Both depend on it"], answer: 0, explanation: "Blended CAC uses all costs and all new customers." },
    ],
    exercises: [
      ex("blended", 1, "Blended CAC", "acq.blended", { cac: "acquisition.blended-cac.apply" }),
      ex("paid-blended", 2, "Paid-media vs blended", "acq.paid-blended", { paid: "finance.paid-media-cac.apply", blended: "acquisition.blended-cac.apply", choice: "acquisition.cac.interpret" }),
      ex("cpa-cac", 3, "CPA is not CAC", "acq.cpa-cac", { cpa: "acquisition.cpa.apply", cac: "finance.paid-media-cac.apply" }),
    ],
    professional: "Investors and finance teams ask for blended CAC; channel managers live with paid-media CAC. Report both, with their definitions.",
  },
  {
    id: "acq.roas-mer",
    chapter: "acquisition",
    title: "ROAS and MER",
    mobile: { unit: "mkt-paid-1", title: "Ads: the basics" }, // trial on one skill: curriculum/examples/roas.json
    minutes: 12,
    summary: "Revenue per euro of ads, campaign by campaign and for the whole business.",
    prerequisites: ["acq.blended"],
    explain: [
      "ROAS (return on ad spend) = revenue attributed to ads ÷ ad spend. It is a revenue ratio, credited by an attribution rule; it is not profit.",
      "MER (marketing efficiency ratio) = total revenue ÷ total marketing spend. It ignores attribution and looks at the whole business. Some tools publish the inverse (spend ÷ revenue): check the convention before comparing.",
      "Platforms each credit themselves: adding their attributed revenue often gives more than the shop actually sold.",
    ],
    formula: { name: "ROAS and MER", text: "ROAS = attributed revenue ÷ ad spend     MER = total revenue ÷ total marketing spend" },
    example: {
      context: "Platform A reports €60,000 of revenue for €10,000 of ads, platform B €50,000 for €10,000. The shop sold €80,000 in total.",
      steps: ["ROAS A: €60,000 ÷ €10,000 = 6×; ROAS B: €50,000 ÷ €10,000 = 5×", "Attributed in total: €110,000, more than the €80,000 sold", "MER: €80,000 ÷ €20,000 = 4×"],
      answer: "Platforms suggest 5–6×; the business-level MER is 4×.",
    },
    mistakes: [
      { title: "Adding platform revenue", text: "Overlapping attribution counts some orders twice." },
      { title: "ROAS as profit", text: "A ROAS of 3 with a 25% contribution rate loses money: break-even ROAS is 4." },
    ],
    checks: [
      { id: "profit", skill: "acquisition.roas-mer.interpret", question: "A ROAS of 3 means…", options: ["€3 of attributed revenue per €1 of ads", "€3 of profit per €1 of ads", "Sales tripled"], answer: 0, explanation: "ROAS is revenue, and attributed revenue at that." },
      { id: "mer", skill: "acquisition.roas-mer.recall", question: "MER compares…", options: ["Total revenue with total marketing spend", "Attributed revenue with ad spend", "Orders with clicks"], answer: 0, explanation: "MER is a business-level ratio." },
      { id: "falling", skill: "acquisition.roas-mer.interpret", question: "Every platform shows a stable ROAS, but MER is falling. The most likely explanation?", options: ["Platforms credit themselves for sales that would have happened anyway", "The shop's revenue figures are wrong", "MER always falls in winter"], answer: 0, explanation: "MER is the reality check on attribution." },
    ],
    exercises: [
      ex("roas", 1, "ROAS", "acq.roas", { roas: "finance.roas.apply" }),
      ex("mer", 2, "MER", "acq.mer", { mer: "acquisition.mer.apply" }),
      ex("double", 3, "When platforms add up to too much", "acq.double", { sum: "acquisition.mer.apply", mer: "acquisition.mer.apply", choice: "acquisition.roas-mer.interpret" }),
    ],
    professional: "Use ROAS to steer campaigns inside a platform, MER to decide the total budget. When they disagree, believe MER and test.",
  },
  {
    id: "acq.first-order",
    chapter: "acquisition",
    title: "First-order profitability",
    minutes: 14,
    summary: "Does the first order pay for the customer? Break-even ROAS and maximum CAC.",
    prerequisites: ["acq.roas-mer", "fin.contribution"],
    explain: [
      "A new customer's first order brings its contribution: order value × contribution rate. First-order profit = that contribution − CAC.",
      "Break-even ROAS on first orders = 1 ÷ contribution rate: with a 25% contribution rate, each euro of ads must bring €4 of revenue just to pay for itself.",
      "The maximum CAC for first-order payback is the first order's contribution. Spending more can still be right if customers come back — that is the next chapter (LTV), not a reason to skip this check.",
    ],
    formula: { name: "First order", text: "First-order profit = order value × contribution rate − CAC     Break-even ROAS = 1 ÷ contribution rate" },
    example: {
      context: "First order €80, contribution rate 30%, CAC €30.",
      steps: ["Contribution: €80 × 30% = €24", "First-order profit: €24 − €30 = −€6", "Break-even ROAS: 1 ÷ 0.30 ≈ 3.33×"],
      answer: "Each new customer loses €6 on the first order; the campaign needs a ROAS of about 3.33× to break even on first orders.",
    },
    mistakes: [
      { title: "Comparing CAC with the order value", text: "A €30 CAC on an €80 order looks cheap, but only €24 of that order is left after variable costs." },
      { title: "Assuming repeat orders", text: "“They will come back” must be measured (retention), not assumed." },
    ],
    checks: [
      { id: "be", skill: "acquisition.first-order.recall", question: "Contribution rate is 50%. Break-even ROAS on first orders is…", options: ["2×", "0.5×", "50×"], answer: 0, explanation: "1 ÷ 0.5 = 2." },
      { id: "loss", skill: "acquisition.first-order.interpret", question: "A campaign loses money on first orders. When can it still be a good investment?", options: ["When enough customers come back and their later orders cover the loss", "Never", "Always, since revenue grows"], answer: 0, explanation: "That is the LTV question of chapter 4." },
      { id: "margin", skill: "acquisition.first-order.interpret", question: "Two shops report the same ROAS of 3. Shop A has a 40% contribution rate, shop B 25%. Which one is profitable on first orders?", options: ["Shop A only", "Shop B only", "Both"], answer: 0, explanation: "Break-even ROAS: 2.5× for A, 4× for B." },
    ],
    exercises: [
      ex("first-order", 1, "Profit on the first order", "acq.first-order", { contribution: "finance.contribution-margin.apply", profit: "acquisition.first-order.apply" }),
      ex("be-roas", 2, "Break-even ROAS", "acq.be-roas", { be: "acquisition.first-order.apply", choice: "acquisition.first-order.interpret" }),
      ex("max-cac", 3, "Maximum CAC", "acq.max-cac", { max: "acquisition.first-order.apply", choice: "acquisition.first-order.interpret" }),
    ],
    professional: "Know your break-even ROAS and maximum CAC before any campaign review. Then the question “is this ROAS good?” has an answer.",
  },
  {
    id: "acq.incrementality",
    chapter: "acquisition",
    title: "Attributed vs incremental performance",
    minutes: 15,
    summary: "What ads are credited with, and what they really add.",
    prerequisites: ["acq.first-order"],
    explain: [
      "Attribution assigns each order to the ads a customer saw or clicked. Some of those customers would have bought anyway: attribution measures credit, not cause.",
      "Incremental results are what ads add compared with no ads. They are measured with a controlled comparison: a random group of customers who see no ads (a holdout) shows what would have happened anyway.",
      "Incremental CPA = spend ÷ incremental orders. It is higher than the attributed CPA, often by a lot, and it is the one that tells you what the next euro of ads buys.",
      "Exercises at level 2 use the simulator: the gap between attributed and incremental there comes from teaching assumptions, not from sector statistics. In a real business it must be measured.",
    ],
    formula: { name: "Incrementality", text: "Incremental orders = (rate with ads − rate without ads) × customers exposed     Incremental CPA = spend ÷ incremental orders" },
    example: {
      context: "50,000 customers could see ads, 1,250 bought (2.5%). 10,000 held out, 200 bought (2%). The platform attributed 900 purchases. Spend €9,000.",
      steps: ["Extra rate: 2.5% − 2% = 0.5 points", "Incremental: 0.5% × 50,000 = 250 purchases", "Attributed CPA: €9,000 ÷ 900 = €10; incremental CPA: €9,000 ÷ 250 = €36"],
      answer: "The ads added about 250 purchases, not 900; each added purchase cost €36.",
    },
    mistakes: [
      { title: "Comparing counts between unequal groups", text: "Compare rates: the groups do not have the same size." },
      { title: "Treating attribution as proof", text: "High attributed numbers show the ads were around the purchase, not that they caused it." },
    ],
    checks: [
      { id: "holdout", skill: "acquisition.incrementality.recall", question: "A holdout group is…", options: ["A random group kept away from the ads, to see what happens without them", "The customers who did not click", "The best customers"], answer: 0, explanation: "Random assignment makes the groups comparable." },
      { id: "budget", skill: "acquisition.incrementality.interpret", question: "To decide whether to raise the budget, which figure matters most?", options: ["Incremental CPA or incremental ROAS", "Attributed ROAS", "CTR"], answer: 0, explanation: "The budget buys incremental results." },
      { id: "brand", skill: "acquisition.incrementality.interpret", question: "Ads on searches for your own brand name show a huge ROAS. Why be careful?", options: ["Many of those searchers would have bought anyway", "Brand ads are always unprofitable", "ROAS cannot be computed for brand ads"], answer: 0, explanation: "Their incremental effect is often much smaller than their attributed one." },
    ],
    exercises: [
      ex("holdout", 1, "Read a holdout test", "acq.holdout", { incremental: "acquisition.incrementality.apply", share: "acquisition.incrementality.apply" }),
      ex("incremental", 2, "Attributed vs incremental CPA (simulated)", "acq.incremental", { attributedCpa: "acquisition.cpa.apply", incrementalCpa: "acquisition.incrementality.apply", choice: "acquisition.incrementality.interpret" }),
    ],
    professional: "Ask for incremental evidence before scaling a channel. Holdouts and geo tests are covered in Marketing Experimentation; reading one is a skill every marketing director needs now.",
  },
];
