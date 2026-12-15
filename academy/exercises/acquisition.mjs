// Acquisition Economics: exercise generators. Amounts exclude VAT.
// Each returns `raw` so tests can recompute every answer independently.
// Generators marked "simulated" read the economic simulator (SIM_VERSION 1):
// their figures follow teaching assumptions, not sector statistics, and a
// new simulator version requires a new generator version (fingerprints).

import { rng, round2, eur, pct, plain, times } from "./kit.mjs";
import { createWorld, simulateMonth, observe } from "../sim/world.mjs";

const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const ratio = (key, label, expected) => ({ key, label: label + " (×)", unit: "×", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const near = (a, b) => Math.abs(a - b) < 0.011;
const shuffled = (r, label, options, correct = 0) => {
  const o = r.shuffle(options, correct);
  return choice(label, o.options, o.expected);
};

// ---------- Funnel: impressions, clicks, conversions ----------

export function ctr(seed) {
  const r = rng("acq.ctr", seed);
  const impressions = r.step(10000, 200000, 1000);
  const rate = r.pick([0.4, 0.8, 1.2, 1.5, 2, 2.5, 3.5, 5]);
  const clicks = Math.round((impressions * rate) / 100);
  const exact = (clicks / impressions) * 100;
  return {
    id: `acq.ctr@1-${seed}`,
    raw: { impressions, clicks },
    context: `A search ad was shown ${plain(impressions)} times and clicked ${plain(clicks)} times.`,
    data: [
      { label: "Impressions", value: plain(impressions) },
      { label: "Clicks", value: plain(clicks) },
    ],
    question: "What is the click-through rate (CTR)?",
    fields: [percent("ctr", "CTR", exact)],
    hints: [
      "CTR answers: out of all the times the ad was seen, how often was it clicked?",
      "CTR = clicks ÷ impressions × 100.",
      `${plain(clicks)} ÷ ${plain(impressions)} × 100 = ${pct(exact)}`,
    ],
    steps: [`${plain(clicks)} ÷ ${plain(impressions)} = ${plain(clicks / impressions, 4)}`, `× 100 = ${pct(exact)}`],
    diagnose: (k, v) => (near(v, (impressions / clicks) * 100) ? "Clicks go on top: CTR is a share of impressions." : null),
    takeaway: "CTR measures how attractive the ad is to the people who see it. It says nothing yet about sales.",
  };
}

export function conversionRate(seed) {
  const r = rng("acq.cvr", seed);
  const clicks = r.step(500, 8000, 50);
  const rate = r.pick([0.8, 1.5, 2, 2.5, 3, 4]);
  const orders = Math.max(1, Math.round((clicks * rate) / 100));
  const exact = (orders / clicks) * 100;
  return {
    id: `acq.cvr@1-${seed}`,
    raw: { clicks, orders },
    context: `Ads brought ${plain(clicks)} clicks to the shop. ${plain(orders)} of those visits ended in an order.`,
    data: [
      { label: "Clicks", value: plain(clicks) },
      { label: "Orders from those clicks", value: plain(orders) },
    ],
    question: "What is the conversion rate of these ad clicks?",
    fields: [percent("cvr", "Conversion rate", exact)],
    hints: [
      "Conversion rate measures what happens after the click: how many visits turn into orders.",
      "Conversion rate = orders ÷ clicks × 100.",
      `${plain(orders)} ÷ ${plain(clicks)} × 100 = ${pct(exact)}`,
    ],
    steps: [`${plain(orders)} ÷ ${plain(clicks)} × 100 = ${pct(exact)}`],
    diagnose: (k, v) => (near(v, orders / clicks) ? "That is a decimal; multiply by 100." : null),
    takeaway: "Conversion rate depends on the site (price, trust, checkout) as much as on the ad. A good ad sending people to a slow page still converts poorly.",
  };
}

export function funnel(seed) {
  const r = rng("acq.funnel", seed);
  const impressions = r.step(200000, 2000000, 200000);
  const ctrRate = r.pick([0.5, 1, 1.5, 2]);
  const cvr = r.pick([1, 2, 2.5, 4, 5]);
  const clicks = (impressions * ctrRate) / 100;
  const orders = (clicks * cvr) / 100;
  return {
    id: `acq.funnel@1-${seed}`,
    raw: { impressions, ctrRate, cvr },
    context: "A campaign plan for next month:",
    data: [
      { label: "Expected impressions", value: plain(impressions) },
      { label: "Expected CTR", value: pct(ctrRate) },
      { label: "Expected conversion rate of clicks", value: pct(cvr) },
    ],
    question: "How many clicks and how many orders should the plan produce?",
    fields: [count("clicks", "Clicks", clicks), count("orders", "Orders", orders)],
    hints: [
      "Walk down the funnel: each stage keeps a percentage of the stage above.",
      "Clicks = impressions × CTR; orders = clicks × conversion rate (rates as decimals).",
      `${plain(impressions)} × ${pct(ctrRate)} = ${plain(clicks)}; × ${pct(cvr)} = ${plain(orders)}`,
    ],
    steps: [`Clicks: ${plain(impressions)} × ${plain(ctrRate / 100, 4)} = ${plain(clicks)}`, `Orders: ${plain(clicks)} × ${plain(cvr / 100, 4)} = ${plain(orders)}`],
    diagnose: (k, v) => (k === "orders" && v === Math.round((impressions * cvr) / 100) ? "Orders come from clicks, not from impressions." : null),
    takeaway: "A funnel shows where to act: doubling CTR or doubling conversion rate doubles orders the same way, at very different costs.",
  };
}

// ---------- CPM, CPC, CPA ----------

export function cpm(seed) {
  const r = rng("acq.cpm", seed);
  const spend = r.step(500, 20000, 100);
  const impressions = r.step(100000, 3000000, 50000);
  const value = (spend / impressions) * 1000;
  return {
    id: `acq.cpm@1-${seed}`,
    raw: { spend, impressions },
    context: `A social campaign cost ${eur(spend)} for ${plain(impressions)} impressions.`,
    data: [
      { label: "Spend", value: eur(spend) },
      { label: "Impressions", value: plain(impressions) },
    ],
    question: "What is the cost per thousand impressions (CPM)?",
    fields: [money("cpm", "CPM", value)],
    hints: [
      "CPM is the price of 1,000 impressions, not of one.",
      "CPM = spend ÷ impressions × 1,000.",
      `${eur(spend)} ÷ ${plain(impressions)} × 1,000 = ${eur(value)}`,
    ],
    steps: [`${eur(spend)} ÷ ${plain(impressions)} = ${eur(spend / impressions)} per impression (rounded)`, `× 1,000 = ${eur(value)}`],
    diagnose: (k, v) => (near(v, spend / impressions) ? "That is the cost of one impression. CPM is per thousand." : null),
    takeaway: "CPM is the price of attention. It is useful to compare audiences and formats, not to judge sales.",
  };
}

export function cpcCpa(seed) {
  const r = rng("acq.cpc-cpa", seed);
  const spend = r.step(1000, 9000, 100);
  const clicks = r.step(800, 6000, 50);
  const conversions = r.step(10, 120, 1);
  const spendB = r.step(300, 1500, 50);
  const clicksB = r.step(100, 600, 10);
  return {
    id: `acq.cpc-cpa@1-${seed}`,
    raw: { spend, clicks, conversions, spendB, clicksB },
    context: "Two campaigns last week:",
    data: [
      { label: "Campaign A spend", value: eur(spend) },
      { label: "Campaign A clicks", value: plain(clicks) },
      { label: "Campaign A conversions", value: plain(conversions) },
      { label: "Campaign B spend", value: eur(spendB) },
      { label: "Campaign B clicks", value: plain(clicksB) },
      { label: "Campaign B conversions", value: "0" },
    ],
    question: "Compute campaign A's CPC and CPA. What can you say about campaign B's CPA?",
    fields: [
      money("cpc", "CPC of A", spend / clicks),
      money("cpa", "CPA of A", spend / conversions),
      shuffled(r, "CPA of B", ["Not defined: there were no conversions", "€0", `${eur(spendB)}, its whole spend`]),
    ],
    hints: [
      "Each “cost per” divides the same spend by a different count.",
      "CPC = spend ÷ clicks; CPA = spend ÷ conversions. A division by zero has no answer.",
      `A: ${eur(spend)} ÷ ${plain(clicks)} = ${eur(spend / clicks)}; ${eur(spend)} ÷ ${conversions} = ${eur(spend / conversions)}`,
    ],
    steps: [`CPC: ${eur(spend)} ÷ ${plain(clicks)} = ${eur(spend / clicks)}`, `CPA: ${eur(spend)} ÷ ${conversions} = ${eur(spend / conversions)}`, `B: ${eur(spendB)} ÷ 0 cannot be computed. B spent ${eur(spendB)} for no conversion: report “no conversions”, not a CPA of €0.`],
    diagnose: (k, v) => (k === "cpa" && near(v, spend / clicks) ? "That is the CPC. CPA divides by conversions." : null),
    takeaway: "A dashboard showing a CPA of €0 or a blank for a campaign with no sales hides the most expensive kind of campaign.",
  };
}

export function costChain(seed) {
  const r = rng("acq.chain", seed);
  const cpmValue = r.pick([4, 6, 8, 10, 12, 15]);
  const ctrRate = r.pick([0.5, 0.8, 1, 1.5, 2]);
  const cvr = r.pick([1, 2, 2.5, 4]);
  const cpc = cpmValue / (1000 * (ctrRate / 100));
  const cpa = cpc / (cvr / 100);
  return {
    id: `acq.chain@1-${seed}`,
    raw: { cpmValue, ctrRate, cvr },
    context: "You only know three figures of a campaign:",
    data: [
      { label: "CPM", value: eur(cpmValue) },
      { label: "CTR", value: pct(ctrRate) },
      { label: "Conversion rate of clicks", value: pct(cvr) },
    ],
    question: "What are the CPC and the CPA?",
    fields: [money("cpc", "CPC", cpc), money("cpa", "CPA", cpa)],
    hints: [
      "Imagine 1,000 impressions: you know what they cost and how many clicks they bring.",
      "CPC = CPM ÷ (1,000 × CTR); CPA = CPC ÷ conversion rate (rates as decimals).",
      `1,000 impressions = ${eur(cpmValue)} and ${plain(10 * ctrRate)} clicks → CPC ${eur(cpc)}; ÷ ${plain(cvr / 100)} = ${eur(cpa)}`,
    ],
    steps: [
      `1,000 impressions cost ${eur(cpmValue)} and bring 1,000 × ${pct(ctrRate)} = ${plain(10 * ctrRate)} clicks`,
      `CPC: ${eur(cpmValue)} ÷ ${plain(10 * ctrRate)} = ${eur(cpc)}`,
      `CPA: ${eur(cpc)} ÷ ${plain(cvr / 100)} = ${eur(cpa)}`,
    ],
    diagnose: (k, v) => (k === "cpa" && near(v, cpc * (cvr / 100)) ? "Each click is only a fraction of a sale: divide by the conversion rate, do not multiply." : null),
    takeaway: "The chain CPM → CTR → CPC → conversion rate → CPA shows which lever moves acquisition cost: a better ad (CTR) or a better site (conversion).",
  };
}

// ---------- Paid-media and blended CAC ----------

export function blendedCac(seed) {
  const r = rng("acq.blended", seed);
  const ads = r.step(5000, 30000, 500);
  const other = r.step(1000, 8000, 500);
  const customers = r.step(200, 1500, 10);
  const value = (ads + other) / customers;
  return {
    id: `acq.blended@1-${seed}`,
    raw: { ads, other, customers },
    context: "Last month, all marketing costs and all first-time customers, whatever brought them:",
    data: [
      { label: "Advertising spend (all platforms)", value: eur(ads) },
      { label: "Other marketing costs (agency, influencers, tools)", value: eur(other) },
      { label: "New customers (all channels, including organic)", value: plain(customers) },
    ],
    question: "What is the blended CAC?",
    fields: [money("cac", "Blended CAC", value)],
    hints: [
      "Blended means everything together: all acquisition costs, all new customers.",
      "Blended CAC = (advertising + other marketing costs) ÷ all new customers.",
      `(${eur(ads)} + ${eur(other)}) ÷ ${plain(customers)} = ${eur(value)}`,
    ],
    steps: [`Costs: ${eur(ads)} + ${eur(other)} = ${eur(ads + other)}`, `÷ ${plain(customers)} new customers = ${eur(value)}`],
    diagnose: (k, v) => (near(v, ads / customers) ? "Other marketing costs also belong in a blended CAC." : null),
    takeaway: "Blended CAC does not depend on any attribution rule: it is the cost of growth for the whole business. Definitions vary; state which costs you include.",
  };
}

export function paidVsBlended(seed) {
  const r = rng("acq.paid-blended", seed);
  const ads = r.step(6000, 24000, 500);
  const other = r.step(1000, 6000, 500);
  const paidCustomers = r.step(100, 500, 10);
  const organic = r.step(100, 800, 10);
  const paid = ads / paidCustomers,
    blended = (ads + other) / (paidCustomers + organic);
  return {
    id: `acq.paid-blended@1-${seed}`,
    raw: { ads, other, paidCustomers, organic },
    context: "The same month seen two ways:",
    data: [
      { label: "Advertising spend", value: eur(ads) },
      { label: "Other marketing costs", value: eur(other) },
      { label: "New customers attributed to ads", value: plain(paidCustomers) },
      { label: "Other new customers (organic, word of mouth…)", value: plain(organic) },
    ],
    question: "Compute the paid-media CAC and the blended CAC. Which one is lower here?",
    fields: [
      money("paid", "Paid-media CAC", paid),
      money("blended", "Blended CAC", blended),
      choice("Lower of the two", ["Paid-media CAC", "Blended CAC"], paid < blended ? 0 : 1),
    ],
    hints: [
      "Paid-media CAC looks at ads only; blended CAC looks at everything.",
      "Paid = ad spend ÷ customers attributed to ads; blended = all marketing costs ÷ all new customers.",
      `${eur(ads)} ÷ ${paidCustomers} = ${eur(paid)}; ${eur(ads + other)} ÷ ${paidCustomers + organic} = ${eur(blended)}`,
    ],
    steps: [`Paid-media: ${eur(ads)} ÷ ${paidCustomers} = ${eur(paid)}`, `Blended: (${eur(ads)} + ${eur(other)}) ÷ (${paidCustomers} + ${organic}) = ${eur(ads + other)} ÷ ${paidCustomers + organic} = ${eur(blended)}`],
    takeaway: "Organic customers pull blended CAC down; non-media costs push it up. Neither number says what the next euro of ads would bring.",
  };
}

export function cpaVsCac(seed) {
  const r = rng("acq.cpa-cac", seed);
  const spend = r.step(3000, 15000, 500);
  const conversions = r.step(150, 900, 10);
  const newShare = r.pick([0.4, 0.5, 0.6, 0.7]);
  const newCustomers = Math.round(conversions * newShare);
  return {
    id: `acq.cpa-cac@1-${seed}`,
    raw: { spend, conversions, newCustomers },
    context: "An ad platform reports purchases. The shop checked which buyers had never ordered before.",
    data: [
      { label: "Ad spend", value: eur(spend) },
      { label: "Purchases attributed to ads", value: plain(conversions) },
      { label: "…of which first-time customers", value: plain(newCustomers) },
    ],
    question: "What are the CPA and the paid-media CAC?",
    fields: [money("cpa", "CPA (per purchase)", spend / conversions), money("cac", "Paid-media CAC (per new customer)", spend / newCustomers)],
    hints: [
      "Both divide the ad spend, but not by the same people.",
      "CPA = spend ÷ purchases; paid-media CAC = spend ÷ first-time customers.",
      `${eur(spend)} ÷ ${plain(conversions)} = ${eur(spend / conversions)}; ${eur(spend)} ÷ ${plain(newCustomers)} = ${eur(spend / newCustomers)}`,
    ],
    steps: [`CPA: ${eur(spend)} ÷ ${plain(conversions)} = ${eur(spend / conversions)}`, `CAC: ${eur(spend)} ÷ ${plain(newCustomers)} = ${eur(spend / newCustomers)}`],
    diagnose: (k, v) => (k === "cac" && near(v, spend / conversions) ? "Returning customers are not acquired: divide by first-time customers only." : null),
    takeaway: "A low CPA can hide a high CAC when ads mostly reach people who already buy from you.",
  };
}

// ---------- ROAS and MER ----------

export function roas(seed) {
  const r = rng("acq.roas", seed);
  const spend = r.step(2000, 20000, 500);
  const attributed = round2(spend * r.pick([1.2, 1.8, 2.5, 3.2, 4, 5.5]));
  return {
    id: `acq.roas@1-${seed}`,
    raw: { spend, attributed },
    context: "The ad platform's report for the month:",
    data: [
      { label: "Ad spend", value: eur(spend) },
      { label: "Revenue attributed to the ads", value: eur(attributed) },
    ],
    question: "What is the ROAS?",
    fields: [ratio("roas", "ROAS", attributed / spend)],
    hints: [
      "ROAS compares revenue credited to ads with what the ads cost.",
      "ROAS = attributed revenue ÷ ad spend.",
      `${eur(attributed)} ÷ ${eur(spend)} = ${times(attributed / spend)}`,
    ],
    steps: [`${eur(attributed)} ÷ ${eur(spend)} = ${times(attributed / spend)}`],
    diagnose: (k, v) => (near(v, spend / attributed) ? "Revenue goes on top: ROAS is euros of revenue per euro spent." : null),
    takeaway: "ROAS is revenue, not profit, and it is credited by an attribution rule. A ROAS of 3 can still lose money.",
  };
}

export function mer(seed) {
  const r = rng("acq.mer", seed);
  const revenue = r.step(60000, 300000, 5000);
  const marketing = r.step(8000, 60000, 1000);
  return {
    id: `acq.mer@1-${seed}`,
    raw: { revenue, marketing },
    context: "The whole shop, last month (all channels):",
    data: [
      { label: "Total net revenue", value: eur(revenue) },
      { label: "Total marketing spend", value: eur(marketing) },
    ],
    question: "What is the marketing efficiency ratio (MER)?",
    fields: [ratio("mer", "MER", revenue / marketing)],
    hints: [
      "MER ignores attribution: all revenue against all marketing spend.",
      "MER = total revenue ÷ total marketing spend.",
      `${eur(revenue)} ÷ ${eur(marketing)} = ${times(revenue / marketing)}`,
    ],
    steps: [`${eur(revenue)} ÷ ${eur(marketing)} = ${times(revenue / marketing)}`],
    diagnose: (k, v) => (near(v, marketing / revenue) ? "Some tools report the inverse (spend ÷ revenue). Here MER is revenue ÷ spend, as a multiple." : null),
    takeaway: "MER is the business-level check on platform ROAS: if every platform reports a great ROAS but MER falls, attribution is flattering the ads.",
  };
}

export function doubleCounting(seed) {
  const r = rng("acq.double", seed);
  const revenue = r.step(50000, 150000, 5000);
  const a = round2(revenue * r.pick([0.55, 0.6, 0.7]));
  const b = round2(revenue * r.pick([0.5, 0.55, 0.6]));
  const spend = r.step(10000, 30000, 1000);
  return {
    id: `acq.double@1-${seed}`,
    raw: { revenue, a, b, spend },
    context: "Two ad platforms each report the revenue they think their ads produced. The shop's own accounts show its total revenue.",
    data: [
      { label: "Revenue attributed by platform A", value: eur(a) },
      { label: "Revenue attributed by platform B", value: eur(b) },
      { label: "Shop's total net revenue", value: eur(revenue) },
      { label: "Total ad spend (A + B)", value: eur(spend) },
    ],
    question: "Add up the attributed revenue, compute the MER on ad spend, and explain the gap.",
    fields: [
      money("sum", "Attributed revenue, A + B", a + b),
      ratio("mer", "MER (total revenue ÷ ad spend)", revenue / spend),
      shuffled(r, "Why can A + B exceed total revenue?", ["Both platforms credit themselves for some of the same orders", "The shop's accounts are wrong", "VAT is included in the accounts"]),
    ],
    hints: [
      "Compare the sum of the platforms' claims with what the shop actually sold.",
      "Sum = A + B; MER = total revenue ÷ ad spend.",
      `${eur(a)} + ${eur(b)} = ${eur(a + b)} > ${eur(revenue)}; MER = ${times(revenue / spend)}`,
    ],
    steps: [`A + B = ${eur(a + b)}, more than the ${eur(revenue)} the shop sold in total`, `MER: ${eur(revenue)} ÷ ${eur(spend)} = ${times(revenue / spend)}`, "A customer who saw an ad on both platforms is counted by each: attribution overlaps."],
    takeaway: "Never add platform-attributed revenue across platforms. Use MER or an experiment to see the whole picture.",
  };
}

// ---------- First-order profitability ----------

export function firstOrderProfit(seed) {
  const r = rng("acq.first-order", seed);
  const aov = r.pick([40, 55, 65, 80, 95]);
  const rate = r.pick([25, 30, 35, 40, 45]);
  const cac = r.step(10, 40, 1);
  const contribution = (aov * rate) / 100;
  return {
    id: `acq.first-order@1-${seed}`,
    raw: { aov, rate, cac },
    context: "A new customer's first order, and what it cost to win that customer:",
    data: [
      { label: "First order value (excl. VAT)", value: eur(aov) },
      { label: "Contribution margin rate", value: pct(rate) },
      { label: "Paid-media CAC", value: eur(cac) },
    ],
    question: "What does the first order contribute, and what is left after paying for the customer? (Use a minus sign for a loss.)",
    fields: [money("contribution", "Contribution of the first order", contribution), money("profit", "First-order profit per new customer", contribution - cac)],
    hints: [
      "Compare what one first order brings after variable costs with what one new customer cost.",
      "Contribution = order value × contribution rate; first-order profit = contribution − CAC.",
      `${eur(aov)} × ${pct(rate)} = ${eur(contribution)}; − ${eur(cac)} = ${eur(contribution - cac)}`,
    ],
    steps: [`Contribution: ${eur(aov)} × ${pct(rate)} = ${eur(contribution)}`, `After CAC: ${eur(contribution)} − ${eur(cac)} = ${eur(contribution - cac)}`],
    diagnose: (k, v) => (k === "profit" && near(v, aov - cac) ? "Use the contribution of the order, not its full value: the products and shipping must be paid first." : null),
    takeaway: "A first-order loss can be acceptable if customers come back. Whether they do is the subject of Customer Economics (LTV).",
  };
}

export function breakEvenRoas(seed) {
  const r = rng("acq.be-roas", seed);
  const rate = r.pick([20, 25, 30, 40, 50]);
  const be = 100 / rate;
  const actual = round2(be * r.pick([0.6, 0.8, 1.25, 1.5, 2]));
  return {
    id: `acq.be-roas@1-${seed}`,
    raw: { rate, actual },
    context: `A shop's contribution margin rate is ${rate}%. A campaign that brings only first orders reports a ROAS of ${times(actual)}.`,
    data: [
      { label: "Contribution margin rate", value: pct(rate) },
      { label: "Reported ROAS", value: times(actual) },
    ],
    question: "What ROAS does the campaign need just to pay for itself on first orders, and does it reach it (if the attributed revenue is real)?",
    fields: [ratio("be", "Break-even ROAS", be), choice("Does the campaign pay for itself?", ["Yes", "No"], actual >= be ? 0 : 1)],
    hints: [
      `Each euro of revenue brings ${rate} cents of contribution. How many euros of revenue are needed to recover one euro of ads?`,
      "Break-even ROAS = 1 ÷ contribution rate.",
      `1 ÷ ${plain(rate / 100)} = ${times(be)}; reported ${times(actual)}`,
    ],
    steps: [`1 ÷ ${plain(rate / 100)} = ${times(be)}`, `Reported ${times(actual)} is ${actual >= be ? "at or above" : "below"} ${times(be)}`, "Caution: this assumes the attributed revenue was really caused by the ads."],
    diagnose: (k, v) => (k === "be" && near(v, rate / 100) ? "Invert the rate: 1 ÷ contribution rate." : null),
    takeaway: "Know your break-even ROAS before reading any ad report: a “good” ROAS depends entirely on your margins.",
  };
}

export function maxCac(seed) {
  const r = rng("acq.max-cac", seed);
  const aov = r.pick([45, 60, 72, 90]);
  const cost = round2(aov * r.pick([0.35, 0.4, 0.45]));
  const shipping = r.pick([4.9, 5.5, 6.5]);
  const feeRate = r.pick([1.5, 2]);
  const fee = round2((aov * feeRate) / 100);
  const contribution = round2(aov - cost - shipping - fee);
  const current = round2(contribution * r.pick([0.7, 0.9, 1.2, 1.4]));
  return {
    id: `acq.max-cac@1-${seed}`,
    raw: { aov, cost, shipping, feeRate, current },
    context: "A shop wants every new customer to pay back their acquisition cost with their first order.",
    data: [
      { label: "Average first order (excl. VAT)", value: eur(aov) },
      { label: "Product cost", value: eur(cost) },
      { label: "Shipping paid by the shop", value: eur(shipping) },
      { label: "Payment fee", value: pct(feeRate) + " of the order" },
      { label: "Current paid-media CAC", value: eur(current) },
    ],
    question: "What is the highest CAC that the first order can pay for, and is the current CAC within it?",
    fields: [money("max", "Maximum CAC (first order)", contribution), choice("Is the current CAC within it?", ["Yes", "No"], current <= contribution ? 0 : 1)],
    hints: [
      "The first order can pay for the customer with what it leaves after all variable costs.",
      "Maximum CAC = order value − product cost − shipping − payment fee.",
      `${eur(aov)} − ${eur(cost)} − ${eur(shipping)} − ${eur(fee)} = ${eur(contribution)}`,
    ],
    steps: [`Fee: ${eur(aov)} × ${pct(feeRate)} = ${eur(fee)}`, `Contribution: ${eur(aov)} − ${eur(cost)} − ${eur(shipping)} − ${eur(fee)} = ${eur(contribution)}`, `Current CAC ${eur(current)} ${current <= contribution ? "≤" : ">"} ${eur(contribution)}`],
    diagnose: (k, v) => (k === "max" && near(v, aov - cost) ? "Shipping and the payment fee come out of the first order too." : null),
    takeaway: "This is the strictest acquisition rule. Most growing brands accept a higher CAC because they expect repeat orders — a bet that Customer Economics teaches you to check.",
  };
}

// ---------- Attributed vs incremental ----------

export function holdout(seed) {
  const r = rng("acq.holdout", seed);
  const exposed = r.step(20000, 100000, 5000);
  const held = r.step(5000, 20000, 1000);
  const baseRate = r.pick([1, 1.5, 2, 2.5]);
  const lift = r.pick([0.2, 0.4, 0.5, 0.8, 1]);
  const exposedConv = Math.round((exposed * (baseRate + lift)) / 100);
  const heldConv = Math.round((held * baseRate) / 100);
  const incremental = Math.round((exposedConv / exposed - heldConv / held) * exposed);
  const attributed = Math.round(exposedConv * r.pick([0.7, 0.8, 0.9]));
  return {
    id: `acq.holdout@1-${seed}`,
    raw: { exposed, held, exposedConv, heldConv, attributed },
    context: "A shop ran a holdout test: a random group of customers saw no ads for a month; everyone else could see them.",
    data: [
      { label: "Customers who could see the ads", value: plain(exposed) },
      { label: "…who bought", value: plain(exposedConv) },
      { label: "Customers held out (no ads)", value: plain(held) },
      { label: "…who bought anyway", value: plain(heldConv) },
      { label: "Purchases the ad platform attributed to its ads", value: plain(attributed) },
    ],
    question: "How many purchases did the ads really add (round to a whole number), and what share of the attributed purchases is that?",
    fields: [count("incremental", "Incremental purchases", incremental), percent("share", "Incremental ÷ attributed", (incremental / attributed) * 100)],
    hints: [
      "The held-out group shows how many would have bought without ads. Apply that rate to the exposed group.",
      "Incremental = (exposed rate − holdout rate) × exposed customers; share = incremental ÷ attributed × 100.",
      `(${plain(exposedConv)} ÷ ${plain(exposed)} − ${plain(heldConv)} ÷ ${plain(held)}) × ${plain(exposed)} ≈ ${plain(incremental)}`,
    ],
    steps: [
      `Rate with ads: ${plain(exposedConv)} ÷ ${plain(exposed)} = ${pct((exposedConv / exposed) * 100, 3)}`,
      `Rate without ads: ${plain(heldConv)} ÷ ${plain(held)} = ${pct((heldConv / held) * 100, 3)}`,
      `Incremental: difference × ${plain(exposed)} ≈ ${plain(incremental)} purchases`,
      `Share of attributed: ${plain(incremental)} ÷ ${plain(attributed)} × 100 = ${pct((incremental / attributed) * 100)}`,
    ],
    diagnose: (k, v) => (k === "incremental" && v === exposedConv - heldConv ? "The two groups have different sizes: compare rates, not counts." : null),
    takeaway: "Attribution credits ads with purchases that would partly have happened anyway. Only a controlled comparison measures what ads add. (Real tests also need enough customers for the difference to be reliable — see Applied Statistics.)",
  };
}

// Simulated: one month of a fictional shop with a holdout reading.
export function incrementalCpa(seed) {
  const kinds = ["apparel", "beauty", "homeGoods"];
  const r = rng("acq.incremental", seed);
  const world = createWorld(r.pick(kinds), seed);
  const month = simulateMonth(world);
  const spend = observe(month, "finance-kpis").adSpend;
  const attributed = Math.round(month.reported.attributedOrders);
  const incremental = Math.max(1, observe(month, "holdout-test").incrementalOrders);
  return {
    id: `acq.incremental@1-${seed}`,
    raw: { spend, attributed, incremental },
    simulated: true,
    context: "Simulated month of a fictional online shop (teaching assumptions, not sector statistics). A holdout test measured the orders the ads really added.",
    data: [
      { label: "Ad spend", value: eur(spend) },
      { label: "Orders attributed by the ad platform", value: plain(attributed) },
      { label: "Incremental orders (holdout test)", value: plain(incremental) },
    ],
    question: "Compute the CPA on attributed orders and the incremental CPA. Which one should guide the budget?",
    fields: [
      money("attributedCpa", "CPA on attributed orders", spend / attributed),
      money("incrementalCpa", "Incremental CPA", spend / incremental),
      shuffled(r, "Which should guide the budget?", ["The incremental CPA: it counts only orders the ads caused", "The attributed CPA: it is lower", "Neither: only CTR matters"]),
    ],
    hints: [
      "Same spend, two different counts of orders.",
      "CPA = spend ÷ attributed orders; incremental CPA = spend ÷ incremental orders.",
      `${eur(spend)} ÷ ${plain(attributed)} = ${eur(spend / attributed)}; ${eur(spend)} ÷ ${plain(incremental)} = ${eur(spend / incremental)}`,
    ],
    steps: [`Attributed: ${eur(spend)} ÷ ${plain(attributed)} = ${eur(spend / attributed)}`, `Incremental: ${eur(spend)} ÷ ${plain(incremental)} = ${eur(spend / incremental)}`, `The ads really cost ${times(attributed / incremental)} more per added order than the platform suggests.`],
    takeaway: "Budget decisions should rest on incremental results. The gap shown here comes from the simulator's teaching assumptions; in a real business it must be measured.",
  };
}
