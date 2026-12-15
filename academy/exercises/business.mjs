// Business Finance: exercise generators. Amounts exclude VAT unless stated.
// Each returns `raw` so tests can recompute every answer independently.

import { rng, round2, eur, pct, plain } from "./kit.mjs";

const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const near = (a, b) => Math.abs(a - b) < 0.011;

// ---------- Revenue ----------

export function unitsTimesPrice(seed) {
  const r = rng("fin.units-price", seed);
  const units = r.step(50, 900, 10);
  const price = r.pick([12, 18.5, 24, 29.9, 35, 42, 49.5, 65]);
  const revenue = units * price;
  return {
    id: `fin.units-price@1-${seed}`,
    raw: { units, price },
    context: `A shop sold ${plain(units)} units of a backpack at ${eur(price)} each (excluding VAT).`,
    data: [
      { label: "Units sold", value: plain(units) },
      { label: "Price per unit (excl. VAT)", value: eur(price) },
    ],
    question: "What is the revenue from this product?",
    fields: [money("revenue", "Revenue", revenue)],
    hints: [
      "Revenue is what customers paid for what was sold.",
      "Revenue = units sold × price per unit.",
      `${plain(units)} × ${eur(price)} = ${eur(revenue)}`,
    ],
    steps: [`${plain(units)} × ${eur(price)} = ${eur(revenue)}`],
    takeaway: "Revenue says how much the business sold, not how much it earned. Costs come next.",
  };
}

export function netRevenue(seed) {
  const r = rng("fin.net-revenue", seed);
  const gross = r.step(20000, 80000, 500);
  const returns = r.step(500, Math.round(gross * 0.12), 50);
  const discounts = r.step(200, Math.round(gross * 0.08), 50);
  const net = gross - returns - discounts;
  return {
    id: `fin.net-revenue@1-${seed}`,
    raw: { gross, returns, discounts },
    context: "Last month's sales report (excluding VAT):",
    data: [
      { label: "Gross sales", value: eur(gross) },
      { label: "Refunded returns", value: eur(returns) },
      { label: "Discounts granted", value: eur(discounts) },
    ],
    question: "What is the net revenue?",
    fields: [money("net", "Net revenue", net)],
    hints: [
      "Money given back to customers, or never charged, is not revenue.",
      "Net revenue = gross sales − returns − discounts.",
      `${eur(gross)} − ${eur(returns)} − ${eur(discounts)} = ${eur(net)}`,
    ],
    steps: [`${eur(gross)} − ${eur(returns)} − ${eur(discounts)} = ${eur(net)}`],
    diagnose: (k, v) =>
      near(v, gross - returns) ? "You removed returns but not discounts." : near(v, gross - discounts) ? "You removed discounts but not returns." : null,
    takeaway: "Every margin in this lab starts from net revenue. A high return rate can make strong gross sales misleading.",
  };
}

export function excludingVat(seed) {
  const r = rng("fin.vat", seed);
  const net = r.step(1000, 30000, 100);
  const incl = net * 1.2;
  return {
    id: `fin.vat@1-${seed}`,
    raw: { incl },
    context: `Customers paid ${eur(incl)} including VAT. Use a VAT rate of 20% (the standard rate in mainland France).`,
    data: [
      { label: "Paid by customers (incl. VAT)", value: eur(incl) },
      { label: "VAT rate", value: pct(20) },
    ],
    question: "How much revenue does the shop keep, excluding VAT?",
    fields: [money("net", "Revenue excluding VAT", net)],
    hints: [
      "The amount paid is the price plus 20% of that price: it is 120% of the revenue, not 100%.",
      "Excluding VAT = including VAT ÷ 1.2.",
      `${eur(incl)} ÷ 1.2 = ${eur(net)}`,
    ],
    steps: [`${eur(incl)} = revenue × 1.2`, `Revenue = ${eur(incl)} ÷ 1.2 = ${eur(net)}`],
    diagnose: (k, v) =>
      near(v, incl * 0.8) ? "Removing 20% of the total takes off too much: VAT was 20% of the smaller, pre-tax amount." : null,
    takeaway: "VAT is collected for the state, not earned. Business metrics in this lab exclude it.",
  };
}

// ---------- COGS ----------

export function unitCogs(seed) {
  const r = rng("fin.unit-cogs", seed);
  const units = r.step(100, 1200, 20);
  const cost = r.pick([4.5, 7.2, 9, 11.8, 14, 17.5, 22]);
  return {
    id: `fin.unit-cogs@1-${seed}`,
    raw: { units, cost },
    context: `The shop sold ${plain(units)} units. Each unit cost ${eur(cost)} to buy from the supplier.`,
    data: [
      { label: "Units sold", value: plain(units) },
      { label: "Cost per unit", value: eur(cost) },
    ],
    question: "What is the cost of goods sold (COGS)?",
    fields: [money("cogs", "COGS", units * cost)],
    hints: [
      "COGS counts the cost of the units that were sold, not of everything bought.",
      "COGS = units sold × cost per unit.",
      `${plain(units)} × ${eur(cost)} = ${eur(units * cost)}`,
    ],
    steps: [`${plain(units)} × ${eur(cost)} = ${eur(units * cost)}`],
    takeaway: "COGS grows with sales. Costs that do not, such as rent or salaries, are not part of it.",
  };
}

export function landedCost(seed) {
  const r = rng("fin.landed", seed);
  const purchase = r.pick([6, 8.5, 10, 12.4, 15]);
  const freight = r.pick([0.6, 0.8, 1.2, 1.5]);
  const packaging = r.pick([0.3, 0.4, 0.5, 0.9]);
  const units = r.step(200, 1500, 50);
  const unit = round2(purchase + freight + packaging);
  return {
    id: `fin.landed@1-${seed}`,
    raw: { purchase, freight, packaging, units },
    context: `For each unit, the shop pays the supplier, pays inbound freight to its warehouse, and adds product packaging. It sold ${plain(units)} units.`,
    data: [
      { label: "Supplier price per unit", value: eur(purchase) },
      { label: "Inbound freight per unit", value: eur(freight) },
      { label: "Product packaging per unit", value: eur(packaging) },
      { label: "Units sold", value: plain(units) },
    ],
    question: "What is the full cost per unit, and the COGS for the units sold?",
    fields: [money("unit", "Cost per unit", unit), money("cogs", "COGS", unit * units)],
    hints: [
      "Everything needed to have the product ready to sell belongs in its cost.",
      "Unit cost = supplier price + freight + packaging; COGS = unit cost × units sold.",
      `${eur(purchase)} + ${eur(freight)} + ${eur(packaging)} = ${eur(unit)}; × ${plain(units)} = ${eur(unit * units)}`,
    ],
    steps: [`Unit cost: ${eur(purchase)} + ${eur(freight)} + ${eur(packaging)} = ${eur(unit)}`, `COGS: ${eur(unit)} × ${plain(units)} = ${eur(unit * units)}`],
    diagnose: (k, v) => (k === "cogs" && near(v, purchase * units) ? "Only the supplier price is counted. Add freight and packaging per unit." : null),
    takeaway: "Using the supplier price alone underestimates COGS and flatters the margin.",
  };
}

export function inventoryCogs(seed) {
  const r = rng("fin.inventory", seed);
  const opening = r.step(10000, 40000, 500);
  const purchases = r.step(15000, 50000, 500);
  const closing = r.step(5000, Math.min(opening + purchases - 5000, 40000), 500);
  const cogs = opening + purchases - closing;
  return {
    id: `fin.inventory@1-${seed}`,
    raw: { opening, purchases, closing },
    context: "Stock values at cost for the month:",
    data: [
      { label: "Stock at the start of the month", value: eur(opening) },
      { label: "Purchases during the month", value: eur(purchases) },
      { label: "Stock at the end of the month", value: eur(closing) },
    ],
    question: "What was the cost of the goods sold this month?",
    fields: [money("cogs", "COGS", cogs)],
    hints: [
      "Goods available to sell were the starting stock plus purchases. What is still on the shelf was not sold.",
      "COGS = opening stock + purchases − closing stock.",
      `${eur(opening)} + ${eur(purchases)} − ${eur(closing)} = ${eur(cogs)}`,
    ],
    steps: [`Available: ${eur(opening)} + ${eur(purchases)} = ${eur(opening + purchases)}`, `Sold: ${eur(opening + purchases)} − ${eur(closing)} = ${eur(cogs)}`],
    diagnose: (k, v) => (near(v, purchases) ? "Purchases are not COGS: part of them is still in stock, and stock bought earlier was also sold." : null),
    takeaway: "Buying a lot of stock lowers cash, not profit. Profit only sees the cost of what was sold.",
  };
}

// ---------- Gross profit ----------

export function grossProfitSimple(seed) {
  const r = rng("fin.gp", seed);
  const revenue = r.step(20000, 90000, 500);
  const cogs = Math.round(revenue * r.pick([0.3, 0.4, 0.45, 0.55, 0.6]));
  return {
    id: `fin.gp@1-${seed}`,
    raw: { revenue, cogs },
    context: "Monthly figures, excluding VAT:",
    data: [
      { label: "Net revenue", value: eur(revenue) },
      { label: "COGS", value: eur(cogs) },
    ],
    question: "What is the gross profit?",
    fields: [money("gp", "Gross profit", revenue - cogs)],
    hints: [
      "Gross profit is what is left from sales once the products themselves are paid for.",
      "Gross profit = net revenue − COGS.",
      `${eur(revenue)} − ${eur(cogs)} = ${eur(revenue - cogs)}`,
    ],
    steps: [`${eur(revenue)} − ${eur(cogs)} = ${eur(revenue - cogs)}`],
    takeaway: "Gross profit must still pay for marketing, salaries, rent and everything else. It is not the profit of the business.",
  };
}

export function grossProfitFromUnits(seed) {
  const r = rng("fin.gp-units", seed);
  const units = r.step(100, 800, 10);
  const price = r.pick([25, 32, 39.9, 45, 59]);
  const cost = round2(price * r.pick([0.35, 0.42, 0.5, 0.58]));
  const revenue = units * price,
    cogs = units * cost;
  return {
    id: `fin.gp-units@1-${seed}`,
    raw: { units, price, cost },
    context: `A shop sold ${plain(units)} lamps at ${eur(price)} each. Each lamp cost ${eur(cost)}.`,
    data: [
      { label: "Units sold", value: plain(units) },
      { label: "Price per unit", value: eur(price) },
      { label: "Cost per unit", value: eur(cost) },
    ],
    question: "Compute revenue, COGS and gross profit.",
    fields: [money("revenue", "Revenue", revenue), money("cogs", "COGS", cogs), money("gp", "Gross profit", revenue - cogs)],
    hints: [
      "Build it in three steps: what customers paid, what the products cost, then the difference.",
      "Revenue = units × price; COGS = units × cost; gross profit = revenue − COGS.",
      `${eur(revenue)} − ${eur(cogs)} = ${eur(revenue - cogs)}`,
    ],
    steps: [`Revenue: ${plain(units)} × ${eur(price)} = ${eur(revenue)}`, `COGS: ${plain(units)} × ${eur(cost)} = ${eur(cogs)}`, `Gross profit: ${eur(revenue)} − ${eur(cogs)} = ${eur(revenue - cogs)}`, `Check: ${plain(units)} × (${eur(price)} − ${eur(cost)}) = ${eur(units * (price - cost))}`],
    takeaway: "Gross profit per unit (price − cost) times units gives the same result: a useful cross-check.",
  };
}

export function grossLoss(seed) {
  const r = rng("fin.gp-loss", seed);
  const units = r.step(100, 600, 20);
  const cost = r.pick([18, 22, 26, 30]);
  const price = round2(cost * r.pick([0.7, 0.8, 0.9]));
  const gp = units * (price - cost);
  return {
    id: `fin.gp-loss@1-${seed}`,
    raw: { units, price, cost },
    context: `To clear old stock, a shop sold ${plain(units)} jackets at ${eur(price)}. Each jacket had cost ${eur(cost)}.`,
    data: [
      { label: "Units sold", value: plain(units) },
      { label: "Clearance price", value: eur(price) },
      { label: "Cost per unit", value: eur(cost) },
    ],
    question: "What is the gross profit on this sale? Use a minus sign for a loss.",
    fields: [money("gp", "Gross profit", gp)],
    hints: [
      "Compare price and cost per jacket first: which one is bigger?",
      "Gross profit = units × (price − cost).",
      `${plain(units)} × (${eur(price)} − ${eur(cost)}) = ${eur(gp)}`,
    ],
    steps: [`Per jacket: ${eur(price)} − ${eur(cost)} = ${eur(price - cost)}`, `Total: ${plain(units)} × ${eur(price - cost)} = ${eur(gp)}`],
    diagnose: (k, v) => (near(v, -gp) ? "Right size, wrong sign: selling below cost is a loss, so the gross profit is negative." : null),
    takeaway: "Selling below cost can still be sensible (cash, storage), but it must be a decision, not a surprise.",
  };
}

// ---------- Gross margin rate ----------

export function marginRate(seed) {
  const r = rng("fin.gmr", seed);
  const revenue = r.step(20000, 90000, 1000);
  const cogs = Math.round(revenue * r.pick([0.32, 0.4, 0.45, 0.52, 0.6, 0.65]));
  const gp = revenue - cogs;
  return {
    id: `fin.gmr@1-${seed}`,
    raw: { revenue, cogs },
    context: "Monthly figures, excluding VAT:",
    data: [
      { label: "Net revenue", value: eur(revenue) },
      { label: "COGS", value: eur(cogs) },
    ],
    question: "What is the gross margin rate?",
    fields: [percent("gmr", "Gross margin rate", (gp / revenue) * 100)],
    hints: [
      "The margin rate says how many cents of each euro of sales remain after product costs.",
      "Gross margin rate = (revenue − COGS) ÷ revenue × 100.",
      `${eur(gp)} ÷ ${eur(revenue)} × 100 = ${pct((gp / revenue) * 100)}`,
    ],
    steps: [`Gross profit: ${eur(revenue)} − ${eur(cogs)} = ${eur(gp)}`, `Rate: ${eur(gp)} ÷ ${eur(revenue)} × 100 = ${pct((gp / revenue) * 100)}`],
    diagnose: (k, v) =>
      near(v, (gp / cogs) * 100)
        ? "You divided by COGS: that is the markup. The margin rate divides by revenue."
        : near(v, gp / revenue)
          ? "That is a decimal; multiply by 100 for a percentage."
          : null,
    takeaway: "A 60% margin means 60 cents of each euro of sales are left to pay for marketing and everything else.",
  };
}

export function marginFromPrice(seed) {
  const r = rng("fin.gmr-unit", seed);
  const price = r.pick([20, 24, 30, 40, 48, 60, 75, 80]);
  const cost = round2(price * r.pick([0.25, 0.35, 0.4, 0.5, 0.6]));
  const rate = ((price - cost) / price) * 100;
  return {
    id: `fin.gmr-unit@1-${seed}`,
    raw: { price, cost },
    context: `A candle sells for ${eur(price)} (excl. VAT) and costs ${eur(cost)} to produce.`,
    data: [
      { label: "Price (excl. VAT)", value: eur(price) },
      { label: "Cost per unit", value: eur(cost) },
    ],
    question: "What is its gross margin rate?",
    fields: [percent("gmr", "Gross margin rate", rate)],
    hints: [
      "The same formula works for one unit as for the whole business.",
      "Margin rate = (price − cost) ÷ price × 100.",
      `(${eur(price)} − ${eur(cost)}) ÷ ${eur(price)} × 100 = ${pct(rate)}`,
    ],
    steps: [`Margin per unit: ${eur(price)} − ${eur(cost)} = ${eur(price - cost)}`, `÷ ${eur(price)} × 100 = ${pct(rate)}`],
    diagnose: (k, v) => (near(v, ((price - cost) / cost) * 100) ? "You divided by the cost: that is the markup, not the margin rate." : null),
    takeaway: "Margin rate is the number most often used to compare products and to set how much can be spent to acquire a customer.",
  };
}

export function priceForMargin(seed) {
  const r = rng("fin.price-margin", seed);
  const cost = r.pick([6, 9, 12, 15, 18, 24]);
  const target = r.pick([40, 50, 60, 70, 75]);
  const price = cost / (1 - target / 100);
  return {
    id: `fin.price-margin@1-${seed}`,
    raw: { cost, target },
    context: `A product costs ${eur(cost)}. The shop wants a ${target}% gross margin rate on it.`,
    data: [
      { label: "Cost per unit", value: eur(cost) },
      { label: "Target gross margin rate", value: pct(target) },
    ],
    question: "At what price (excl. VAT) must it sell?",
    fields: [money("price", "Price", price)],
    hints: [
      `With a ${target}% margin, the cost is the remaining ${100 - target}% of the price.`,
      `Price = cost ÷ (1 − ${target / 100}).`,
      `${eur(cost)} ÷ ${plain(1 - target / 100)} = ${eur(price)}`,
    ],
    steps: [`Cost = ${100 - target}% of the price`, `Price = ${eur(cost)} ÷ ${plain(1 - target / 100)} = ${eur(price)}`, `Check: (${eur(price)} − ${eur(cost)}) ÷ ${eur(price)} = ${pct(target)}`],
    diagnose: (k, v) =>
      near(v, cost * (1 + target / 100))
        ? `Adding ${target}% to the cost gives a ${target}% markup, which is a lower margin rate than ${target}%.`
        : null,
    takeaway: "Pricing from a target margin is a division. Adding the percentage to the cost is the classic mistake.",
  };
}

// ---------- Markup ----------

export function markupRate(seed) {
  const r = rng("fin.markup", seed);
  const cost = r.pick([8, 10, 12, 16, 20, 25]);
  const price = round2(cost * r.pick([1.5, 1.8, 2, 2.5, 3]));
  const markup = ((price - cost) / cost) * 100;
  return {
    id: `fin.markup@1-${seed}`,
    raw: { price, cost },
    context: `A mug costs ${eur(cost)} and sells for ${eur(price)} (excl. VAT).`,
    data: [
      { label: "Cost per unit", value: eur(cost) },
      { label: "Price (excl. VAT)", value: eur(price) },
    ],
    question: "What is the markup, in percent of the cost?",
    fields: [percent("markup", "Markup", markup)],
    hints: [
      "Markup compares the amount added with the cost you started from.",
      "Markup = (price − cost) ÷ cost × 100.",
      `(${eur(price)} − ${eur(cost)}) ÷ ${eur(cost)} × 100 = ${pct(markup)}`,
    ],
    steps: [`Added: ${eur(price)} − ${eur(cost)} = ${eur(price - cost)}`, `÷ ${eur(cost)} × 100 = ${pct(markup)}`, `For comparison, the margin rate is ${pct(((price - cost) / price) * 100)}`],
    diagnose: (k, v) => (near(v, ((price - cost) / price) * 100) ? "You divided by the price: that is the margin rate. Markup divides by the cost." : null),
    takeaway: "Buyers and suppliers often talk markup; finance talks margin. Same euros, different base.",
  };
}

export function marginToMarkup(seed) {
  const r = rng("fin.margin-markup", seed);
  const margin = r.pick([15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80]);
  const markup = (margin / (100 - margin)) * 100;
  return {
    id: `fin.margin-markup@1-${seed}`,
    raw: { margin },
    context: `A supplier tells you a product line has a ${margin}% gross margin rate.`,
    data: [{ label: "Gross margin rate", value: pct(margin) }],
    question: "What markup on cost does that correspond to?",
    fields: [percent("markup", "Markup", markup)],
    hints: [
      `Imagine a price of €100: the margin is €${margin} and the cost is €${100 - margin}.`,
      "Markup = margin ÷ (100 − margin) × 100.",
      `${margin} ÷ ${100 - margin} × 100 = ${pct(markup)}`,
    ],
    steps: [`On a €100 price: margin €${margin}, cost €${100 - margin}`, `Markup: ${margin} ÷ ${100 - margin} × 100 = ${pct(markup)}`],
    diagnose: (k, v) => (near(v, margin) ? "Margin and markup are not the same percentage: they use different bases." : null),
    takeaway: "Markup is always higher than the margin rate for the same product (for positive margins).",
  };
}

export function priceFromMarkup(seed) {
  const r = rng("fin.price-markup", seed);
  const cost = r.pick([5, 7.5, 12, 18, 22]);
  const markup = r.pick([40, 60, 80, 100, 150]);
  const price = cost * (1 + markup / 100);
  return {
    id: `fin.price-markup@1-${seed}`,
    raw: { cost, markup },
    context: `A shop prices its products with a ${markup}% markup on cost. A notebook costs ${eur(cost)}.`,
    data: [
      { label: "Cost", value: eur(cost) },
      { label: "Markup", value: pct(markup) },
    ],
    question: "What is its price, and its gross margin rate?",
    fields: [money("price", "Price", price), percent("gmr", "Gross margin rate", ((price - cost) / price) * 100)],
    hints: [
      "Markup is applied to the cost, so start from the cost.",
      "Price = cost × (1 + markup); margin rate = (price − cost) ÷ price × 100.",
      `${eur(cost)} × ${plain(1 + markup / 100)} = ${eur(price)}; margin ${pct(((price - cost) / price) * 100)}`,
    ],
    steps: [`Price: ${eur(cost)} × ${plain(1 + markup / 100)} = ${eur(price)}`, `Margin rate: (${eur(price)} − ${eur(cost)}) ÷ ${eur(price)} × 100 = ${pct(((price - cost) / price) * 100)}`],
    takeaway: "A 100% markup is only a 50% margin. Knowing both avoids costly misunderstandings in negotiations.",
  };
}

// ---------- Contribution margin ----------

function orderCosts(r) {
  const price = r.pick([35, 45, 59, 72, 89]);
  const cost = round2(price * r.pick([0.3, 0.38, 0.45]));
  const shipping = r.pick([4.5, 5.9, 6.5, 7.2]);
  const feeRate = r.pick([1.5, 2, 2.5, 3]);
  const fee = round2((price * feeRate) / 100);
  const contribution = round2(price - cost - shipping - fee);
  return { price, cost, shipping, feeRate, fee, contribution };
}

export function contributionPerOrder(seed) {
  const r = rng("fin.contribution", seed);
  const o = orderCosts(r);
  return {
    id: `fin.contribution@1-${seed}`,
    raw: o,
    context: "One typical order, excluding VAT:",
    data: [
      { label: "Price paid", value: eur(o.price) },
      { label: "Product cost", value: eur(o.cost) },
      { label: "Shipping paid by the shop", value: eur(o.shipping) },
      { label: "Payment fee", value: pct(o.feeRate) + " of the price" },
    ],
    question: "What is the gross profit per order, and the contribution per order?",
    fields: [money("gp", "Gross profit per order", o.price - o.cost), money("contribution", "Contribution per order", o.contribution)],
    hints: [
      "Gross profit removes the product cost only. Contribution also removes every cost that comes with each order.",
      "Contribution = price − product cost − shipping − payment fee (fee = price × rate).",
      `Fee: ${eur(o.price)} × ${pct(o.feeRate)} = ${eur(o.fee)}; ${eur(o.price)} − ${eur(o.cost)} − ${eur(o.shipping)} − ${eur(o.fee)} = ${eur(o.contribution)}`,
    ],
    steps: [`Gross profit: ${eur(o.price)} − ${eur(o.cost)} = ${eur(o.price - o.cost)}`, `Payment fee: ${eur(o.price)} × ${pct(o.feeRate)} = ${eur(o.fee)}`, `Contribution: ${eur(o.price - o.cost)} − ${eur(o.shipping)} − ${eur(o.fee)} = ${eur(o.contribution)}`],
    diagnose: (k, v) => (k === "contribution" && near(v, o.price - o.cost - o.shipping) ? "Do not forget the payment fee: it is a percentage of the price." : null),
    takeaway: "Contribution is what each order really brings to pay fixed costs and marketing. It is the right base for an acquisition budget.",
  };
}

export function contributionRate(seed) {
  const r = rng("fin.contribution-rate", seed);
  const o = orderCosts(r);
  const rate = (o.contribution / o.price) * 100;
  return {
    id: `fin.contribution-rate@1-${seed}`,
    raw: o,
    context: "One typical order, excluding VAT:",
    data: [
      { label: "Price paid", value: eur(o.price) },
      { label: "Product cost", value: eur(o.cost) },
      { label: "Shipping paid by the shop", value: eur(o.shipping) },
      { label: "Payment fee", value: eur(o.fee) },
    ],
    question: "What are the gross margin rate and the contribution margin rate?",
    fields: [percent("gmr", "Gross margin rate", ((o.price - o.cost) / o.price) * 100), percent("rate", "Contribution margin rate", rate)],
    hints: [
      "Both rates divide by the price; they differ by what is subtracted first.",
      "Contribution rate = (price − product cost − shipping − fee) ÷ price × 100.",
      `${eur(o.contribution)} ÷ ${eur(o.price)} × 100 = ${pct(rate)}`,
    ],
    steps: [`Gross margin rate: ${eur(o.price - o.cost)} ÷ ${eur(o.price)} × 100 = ${pct(((o.price - o.cost) / o.price) * 100)}`, `Contribution: ${eur(o.price)} − ${eur(o.cost)} − ${eur(o.shipping)} − ${eur(o.fee)} = ${eur(o.contribution)}`, `Contribution rate: ${eur(o.contribution)} ÷ ${eur(o.price)} × 100 = ${pct(rate)}`],
    takeaway: "The gap between the two rates is the cost of fulfilling orders. Free shipping offers widen it.",
  };
}

export function operatingResult(seed) {
  const r = rng("fin.operating", seed);
  const orders = r.step(300, 2000, 50);
  const unit = r.pick([9.5, 12, 14.8, 18, 22.5]);
  const fixed = r.step(5000, 30000, 1000);
  const contribution = orders * unit;
  return {
    id: `fin.operating@1-${seed}`,
    raw: { orders, unit, fixed },
    context: "A month of activity:",
    data: [
      { label: "Orders", value: plain(orders) },
      { label: "Contribution per order", value: eur(unit) },
      { label: "Fixed costs (rent, salaries, software)", value: eur(fixed) },
    ],
    question: "What is the total contribution, and what is left after fixed costs?",
    fields: [money("total", "Total contribution", contribution), money("result", "Result after fixed costs", contribution - fixed)],
    hints: [
      "Contribution is earned order by order; fixed costs are paid once a month whatever the orders.",
      "Total contribution = orders × contribution per order; result = total − fixed costs.",
      `${plain(orders)} × ${eur(unit)} = ${eur(contribution)}; − ${eur(fixed)} = ${eur(contribution - fixed)}`,
    ],
    steps: [`Total contribution: ${plain(orders)} × ${eur(unit)} = ${eur(contribution)}`, `After fixed costs: ${eur(contribution)} − ${eur(fixed)} = ${eur(contribution - fixed)}`],
    diagnose: (k, v) => (k === "result" && near(v, fixed - contribution) ? "Order matters: contribution minus fixed costs." : null),
    takeaway: "This result is before tax and before some other items. A full income statement comes in a later lesson.",
  };
}

// ---------- Break-even ----------

export function breakEvenUnits(seed) {
  const r = rng("fin.break-even", seed);
  let fixed, unit;
  do {
    fixed = r.step(3000, 25000, 500);
    unit = r.pick([7, 9.5, 12, 15, 18.5, 24]);
  } while (Number.isInteger(fixed / unit));
  const exact = fixed / unit;
  const units = Math.ceil(exact);
  return {
    id: `fin.break-even@1-${seed}`,
    raw: { fixed, unit },
    context: `A shop has ${eur(fixed)} of fixed costs per month. Each order brings ${eur(unit)} of contribution.`,
    data: [
      { label: "Fixed costs per month", value: eur(fixed) },
      { label: "Contribution per order", value: eur(unit) },
    ],
    question: "How many orders per month are needed to cover the fixed costs? Give a whole number.",
    fields: [{ key: "units", label: "Orders needed", unit: "", expected: units, decimals: 0 }],
    hints: [
      "Each order pays a slice of the fixed costs. How many slices fill the whole amount?",
      "Break-even orders = fixed costs ÷ contribution per order, rounded up.",
      `${eur(fixed)} ÷ ${eur(unit)} = ${plain(exact, 2)} → ${units}`,
    ],
    steps: [`${eur(fixed)} ÷ ${eur(unit)} = ${plain(exact, 2)}`, `A fraction of an order does not exist: round up to ${units}`, `Check: ${units} × ${eur(unit)} = ${eur(units * unit)} ≥ ${eur(fixed)}`],
    diagnose: (k, v) =>
      v === Math.floor(exact)
        ? `With ${Math.floor(exact)} orders the shop is still ${eur(fixed - Math.floor(exact) * unit)} short. Round up.`
        : null,
    takeaway: "Break-even is a floor, not a goal. Above it, each extra order adds its full contribution to profit.",
  };
}

export function breakEvenRevenue(seed) {
  const r = rng("fin.break-even-revenue", seed);
  const fixed = r.step(5000, 40000, 1000);
  const rate = r.pick([20, 25, 30, 40, 50]);
  const revenue = fixed / (rate / 100);
  return {
    id: `fin.break-even-revenue@1-${seed}`,
    raw: { fixed, rate },
    context: `Fixed costs are ${eur(fixed)} per month. The contribution margin rate is ${rate}%.`,
    data: [
      { label: "Fixed costs per month", value: eur(fixed) },
      { label: "Contribution margin rate", value: pct(rate) },
    ],
    question: "What monthly revenue is needed to break even?",
    fields: [money("revenue", "Break-even revenue", revenue)],
    hints: [
      `Each euro of sales brings ${rate} cents of contribution.`,
      "Break-even revenue = fixed costs ÷ contribution rate.",
      `${eur(fixed)} ÷ ${plain(rate / 100)} = ${eur(revenue)}`,
    ],
    steps: [`${eur(fixed)} ÷ ${plain(rate / 100)} = ${eur(revenue)}`, `Check: ${eur(revenue)} × ${pct(rate)} = ${eur(fixed)}`],
    diagnose: (k, v) => (near(v, fixed * (1 + rate / 100)) ? "Break-even revenue is a division by the rate, not an addition." : null),
    takeaway: "A lower contribution rate (discounts, free shipping) raises the revenue needed just to break even.",
  };
}

export function breakEvenWithAds(seed) {
  const r = rng("fin.break-even-ads", seed);
  const fixed = r.step(4000, 15000, 500);
  const ads = r.step(2000, 12000, 500);
  const unit = r.pick([11, 14.5, 18, 22, 27.5]);
  const needed = Math.ceil((fixed + ads) / unit);
  const current = needed + r.pick([-120, -60, -20, 30, 80, 150]);
  const ok = current >= needed;
  return {
    id: `fin.break-even-ads@1-${seed}`,
    raw: { fixed, ads, unit, current },
    context: `A shop pays ${eur(fixed)} of fixed costs and plans ${eur(ads)} of advertising next month. Each order brings ${eur(unit)} of contribution. It currently receives about ${plain(current)} orders a month.`,
    data: [
      { label: "Fixed costs", value: eur(fixed) },
      { label: "Advertising budget", value: eur(ads) },
      { label: "Contribution per order", value: eur(unit) },
      { label: "Current orders per month", value: plain(current) },
    ],
    question: "How many orders are needed to cover fixed costs and advertising, and does the current volume reach it?",
    fields: [
      { key: "units", label: "Orders needed", unit: "", expected: needed, decimals: 0 },
      choice("Is the current volume enough?", ["Yes", "No"], ok ? 0 : 1),
    ],
    hints: [
      "The advertising budget has to be paid like a fixed cost for the month.",
      "Orders needed = (fixed costs + ad budget) ÷ contribution per order, rounded up.",
      `(${eur(fixed)} + ${eur(ads)}) ÷ ${eur(unit)} → ${needed} orders; current ${plain(current)}`,
    ],
    steps: [`To cover: ${eur(fixed)} + ${eur(ads)} = ${eur(fixed + ads)}`, `÷ ${eur(unit)} = ${plain((fixed + ads) / unit, 2)} → ${needed} orders`, `${plain(current)} orders ${ok ? "≥" : "<"} ${needed}: ${ok ? "covered" : "not covered"}`],
    takeaway: "If the ads do not bring enough extra orders to pay for themselves, they move break-even further away. The Acquisition Economics chapter measures that.",
  };
}

// ---------- Fixed and variable costs ----------

export function costClassify(seed) {
  const r = rng("fin.cost-classify", seed);
  const product = r.pick([12, 15.5, 18, 22, 27]);
  const shipping = r.pick([4.5, 5.9, 6.5]);
  const fee = r.pick([0.6, 0.9, 1.2]);
  const rent = r.step(1500, 4000, 100);
  const software = r.step(200, 900, 50);
  const variable = round2(product + shipping + fee);
  return {
    id: `fin.cost-classify@1-${seed}`,
    raw: { product, shipping, fee, rent, software },
    context: "An online shop lists its costs:",
    data: [
      { label: "Product cost (per order)", value: eur(product) },
      { label: "Warehouse rent (per month)", value: eur(rent) },
      { label: "Shipping paid by the shop (per order)", value: eur(shipping) },
      { label: "E-commerce software (per month)", value: eur(software) },
      { label: "Payment fee (per order)", value: eur(fee) },
    ],
    question: "What are the variable costs per order, and the fixed costs per month?",
    fields: [money("variable", "Variable costs per order", variable), money("fixed", "Fixed costs per month", rent + software)],
    hints: [
      "Ask of each cost: does it change if one more order comes in?",
      "Variable = costs per order added together; fixed = monthly costs added together.",
      `${eur(product)} + ${eur(shipping)} + ${eur(fee)} = ${eur(variable)}; ${eur(rent)} + ${eur(software)} = ${eur(rent + software)}`,
    ],
    steps: [`Per order: ${eur(product)} + ${eur(shipping)} + ${eur(fee)} = ${eur(variable)}`, `Per month: ${eur(rent)} + ${eur(software)} = ${eur(rent + software)}`],
    diagnose: (k, v) =>
      k === "variable" && near(v, product)
        ? "Shipping and the payment fee also come with each order."
        : k === "fixed" && near(v, rent + software + variable)
          ? "Costs per order do not belong in the monthly fixed costs."
          : null,
    takeaway: "Sorting costs this way is the first step of every break-even or budget discussion.",
  };
}

export function totalCost(seed) {
  const r = rng("fin.total-cost", seed);
  const fixed = r.step(3000, 15000, 500);
  const variable = r.pick([14, 18.5, 22, 26.4, 31]);
  const orders = r.step(200, 1500, 50);
  const total = fixed + orders * variable;
  return {
    id: `fin.total-cost@1-${seed}`,
    raw: { fixed, variable, orders },
    context: `A shop has ${eur(fixed)} of fixed costs per month and ${eur(variable)} of variable costs per order. It shipped ${plain(orders)} orders.`,
    data: [
      { label: "Fixed costs per month", value: eur(fixed) },
      { label: "Variable costs per order", value: eur(variable) },
      { label: "Orders", value: plain(orders) },
    ],
    question: "What is the total cost of the month, and the average cost per order?",
    fields: [money("total", "Total cost", total), money("average", "Average cost per order", total / orders)],
    hints: [
      "Fixed costs are paid once; variable costs once per order.",
      "Total = fixed + orders × variable; average = total ÷ orders.",
      `${eur(fixed)} + ${plain(orders)} × ${eur(variable)} = ${eur(total)}; ÷ ${plain(orders)} = ${eur(total / orders)}`,
    ],
    steps: [`Variable part: ${plain(orders)} × ${eur(variable)} = ${eur(orders * variable)}`, `Total: ${eur(fixed)} + ${eur(orders * variable)} = ${eur(total)}`, `Average per order: ${eur(total)} ÷ ${plain(orders)} = ${eur(total / orders)}`],
    diagnose: (k, v) => (k === "average" && near(v, variable) ? "The average also carries a share of the fixed costs." : null),
    takeaway: "The average cost per order includes fixed costs, so it falls as volume grows. The variable cost per order does not.",
  };
}

export function averageCost(seed) {
  const r = rng("fin.average-cost", seed);
  const fixed = r.step(4000, 12000, 1000);
  const variable = r.pick([10, 12.5, 16, 20]);
  const low = r.step(200, 600, 50);
  const high = low * r.pick([2, 3, 4]);
  const a = fixed / low + variable,
    b = fixed / high + variable;
  return {
    id: `fin.average-cost@1-${seed}`,
    raw: { fixed, variable, low, high },
    context: `Fixed costs: ${eur(fixed)} per month. Variable costs: ${eur(variable)} per order. Compare a quiet month and a busy month.`,
    data: [
      { label: "Fixed costs per month", value: eur(fixed) },
      { label: "Variable costs per order", value: eur(variable) },
      { label: "Orders in a quiet month", value: plain(low) },
      { label: "Orders in a busy month", value: plain(high) },
    ],
    question: "What is the average cost per order in each month?",
    fields: [money("quiet", "Quiet month", a), money("busy", "Busy month", b)],
    hints: [
      "The same fixed costs are shared by more or fewer orders.",
      "Average = fixed ÷ orders + variable per order.",
      `${eur(fixed)} ÷ ${plain(low)} + ${eur(variable)} = ${eur(a)}; ${eur(fixed)} ÷ ${plain(high)} + ${eur(variable)} = ${eur(b)}`,
    ],
    steps: [`Quiet: ${eur(fixed)} ÷ ${plain(low)} = ${eur(fixed / low)} of fixed cost per order, + ${eur(variable)} = ${eur(a)}`, `Busy: ${eur(fixed)} ÷ ${plain(high)} = ${eur(fixed / high)}, + ${eur(variable)} = ${eur(b)}`],
    takeaway: "Spreading fixed costs over more orders is why volume matters, and why a quiet month can look unprofitable per order.",
  };
}

// ---------- Putting it together: one month of a shop ----------

function monthFigures(r) {
  const orders = r.step(400, 2000, 50);
  const price = r.pick([39, 45, 52, 60, 68]);
  const cost = round2(price * r.pick([0.32, 0.38, 0.44]));
  const shipping = r.pick([4.9, 5.5, 6.2]);
  const feeRate = r.pick([1.5, 2, 2.5]);
  const fee = round2((price * feeRate) / 100);
  const unit = round2(price - cost - shipping - fee);
  const fixed = r.step(6000, 24000, 500);
  return { orders, price, cost, shipping, feeRate, fee, unit, fixed };
}

export function monthCase(seed) {
  const r = rng("fin.month", seed);
  const m = monthFigures(r);
  const revenue = m.orders * m.price,
    gp = m.orders * (m.price - m.cost),
    contribution = m.orders * m.unit,
    result = contribution - m.fixed,
    breakEven = Math.ceil(m.fixed / m.unit);
  return {
    id: `fin.month@1-${seed}`,
    raw: m,
    context: `One month of an online shop that buys and resells products (amounts excluding VAT). Each order is one product.`,
    data: [
      { label: "Orders", value: plain(m.orders) },
      { label: "Price per order", value: eur(m.price) },
      { label: "Product cost per order", value: eur(m.cost) },
      { label: "Shipping per order", value: eur(m.shipping) },
      { label: "Payment fee", value: pct(m.feeRate) + " of the price" },
      { label: "Fixed costs per month", value: eur(m.fixed) },
    ],
    question: "Build the month: revenue, gross profit, total contribution, result after fixed costs, and the break-even number of orders.",
    fields: [
      money("revenue", "Revenue", revenue),
      money("gp", "Gross profit", gp),
      money("contribution", "Total contribution", contribution),
      money("result", "Result after fixed costs", result),
      { key: "breakEven", label: "Break-even orders", unit: "", expected: breakEven, decimals: 0 },
    ],
    hints: [
      "Work per order first (price, product cost, shipping, fee), then multiply by the orders.",
      "Gross profit = orders × (price − product cost); contribution = orders × (price − product cost − shipping − fee); result = contribution − fixed; break-even = fixed ÷ contribution per order, rounded up.",
      `Per order: ${eur(m.price)} − ${eur(m.cost)} − ${eur(m.shipping)} − ${eur(m.fee)} = ${eur(m.unit)}; × ${plain(m.orders)} = ${eur(contribution)}; − ${eur(m.fixed)} = ${eur(result)}`,
    ],
    steps: [
      `Revenue: ${plain(m.orders)} × ${eur(m.price)} = ${eur(revenue)}`,
      `Gross profit: ${plain(m.orders)} × (${eur(m.price)} − ${eur(m.cost)}) = ${eur(gp)}`,
      `Fee per order: ${eur(m.price)} × ${pct(m.feeRate)} = ${eur(m.fee)}; contribution per order: ${eur(m.price)} − ${eur(m.cost)} − ${eur(m.shipping)} − ${eur(m.fee)} = ${eur(m.unit)}`,
      `Total contribution: ${plain(m.orders)} × ${eur(m.unit)} = ${eur(contribution)}`,
      `Result: ${eur(contribution)} − ${eur(m.fixed)} = ${eur(result)}`,
      `Break-even: ${eur(m.fixed)} ÷ ${eur(m.unit)} = ${plain(m.fixed / m.unit)} → ${breakEven} orders`,
    ],
    diagnose: (k, v) =>
      k === "contribution" && near(v, gp)
        ? "That is gross profit. Contribution also removes shipping and the payment fee."
        : k === "breakEven" && v === Math.ceil(m.fixed / (m.price - m.cost))
          ? "Divide by contribution per order, not gross profit per order."
          : null,
    takeaway: "Each layer removes one family of costs. Knowing where the money goes tells you which lever (price, product cost, shipping, volume) matters most.",
  };
}

export function priceCut(seed) {
  const r = rng("fin.price-cut", seed);
  const m = monthFigures(r);
  const cut = r.pick([5, 10, 15]);
  const newPrice = round2(m.price * (1 - cut / 100));
  const newFee = round2((newPrice * m.feeRate) / 100);
  const newUnit = round2(newPrice - m.cost - m.shipping - newFee);
  const before = Math.ceil(m.fixed / m.unit),
    after = Math.ceil(m.fixed / newUnit);
  return {
    id: `fin.price-cut@1-${seed}`,
    raw: { ...m, cut },
    context: `The shop considers a ${cut}% price cut. Costs per order stay the same, except the payment fee, which follows the price.`,
    data: [
      { label: "Current price", value: eur(m.price) },
      { label: "Product cost per order", value: eur(m.cost) },
      { label: "Shipping per order", value: eur(m.shipping) },
      { label: "Payment fee", value: pct(m.feeRate) + " of the price" },
      { label: "Fixed costs per month", value: eur(m.fixed) },
      { label: "Price cut", value: pct(cut) },
    ],
    question: "What are the break-even orders before and after the cut?",
    fields: [
      { key: "before", label: "Break-even orders now", unit: "", expected: before, decimals: 0 },
      { key: "after", label: "Break-even orders after the cut", unit: "", expected: after, decimals: 0 },
    ],
    hints: [
      "A price cut comes straight out of the contribution of every order.",
      "Contribution per order = price − product cost − shipping − fee; break-even = fixed ÷ contribution, rounded up.",
      `Now ${eur(m.unit)} → ${before} orders; after: ${eur(newPrice)} − ${eur(m.cost)} − ${eur(m.shipping)} − ${eur(newFee)} = ${eur(newUnit)} → ${after} orders`,
    ],
    steps: [
      `Now: contribution ${eur(m.unit)} per order; ${eur(m.fixed)} ÷ ${eur(m.unit)} → ${before} orders`,
      `New price: ${eur(m.price)} × ${plain(1 - cut / 100)} = ${eur(newPrice)}; fee ${eur(newFee)}`,
      `New contribution: ${eur(newPrice)} − ${eur(m.cost)} − ${eur(m.shipping)} − ${eur(newFee)} = ${eur(newUnit)}`,
      `After: ${eur(m.fixed)} ÷ ${eur(newUnit)} → ${after} orders (${pct(((after - before) / before) * 100, 0)} more)`,
    ],
    takeaway: `A ${cut}% price cut needs far more than ${cut}% extra orders just to stay level, because it comes entirely out of contribution.`,
  };
}
