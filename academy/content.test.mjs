// Content quality and mathematical checks for every lesson and generator.
import test from "node:test";
import assert from "node:assert/strict";
import { CHAPTERS, LESSONS, lessonById, GENERATORS, exerciseFor, itemOf, lessonSkills } from "./content/index.mjs";
import { EXERCISES } from "./exercises/registry.mjs";
import { skills } from "./skills.mjs";
import { load, beginItem, submitItem, nextItem, slotOf, help, helpOf, validate } from "./progress.mjs";
import { attemptLevel } from "./evidence.mjs";
import { round2 } from "./finance-engine.mjs";

const SEEDS = 300;
const r2 = (n) => round2(n); // the rounding rule used by the generators

// Independent formulas: each recomputes the expected answers from `raw`.
const FORMULAS = {
  "math.share": ({ part, total }) => ({ share: part / total }),
  "math.per-unit": ({ spend, clicks }) => ({ perUnit: spend / clicks }),
  "math.compare": ({ a, b }) => ({ a: a.spend / a.customers, b: b.spend / b.customers, choice: a.spend / a.customers < b.spend / b.customers ? 0 : 1 }),
  "math.percent-of": ({ base, rate }) => ({ value: (base * rate) / 100 }),
  "math.rate": ({ buyers, visitors }) => ({ rate: (100 * buyers) / visitors }),
  "math.reverse": ({ sale, discount }) => ({ original: sale / (1 - discount / 100) }),
  "math.change": ({ before, after }) => ({ change: (100 * (after - before)) / before }),
  "math.successive": ({ up, down }) => ({ net: 100 * ((1 + up / 100) * (1 - down / 100) - 1) }),
  "math.points": ({ before, after }) => ({ pp: after - before, rel: (100 * (after - before)) / before }),
  "math.headline": () => ({}),
  "math.mean": ({ values }) => ({ mean: values.reduce((a, b) => a + b) / values.length }),
  "math.weighted": ({ a, b }) => ({ aov: (a.orders * a.aov + b.orders * b.aov) / (a.orders + b.orders) }),
  "math.chart": ({ values }) => ({ choice: values.indexOf(Math.max(...values)), gap: Math.max(...values) - Math.min(...values) }),
  "math.table": ({ revenue }) => {
    const total = revenue.reduce((a, b) => a + b);
    const top = revenue.indexOf(Math.max(...revenue));
    return { choice: top, share: (100 * revenue[top]) / total };
  },
  "fin.units-price": ({ units, price }) => ({ revenue: units * price }),
  "fin.net-revenue": ({ gross, returns, discounts }) => ({ net: gross - returns - discounts }),
  "fin.vat": ({ incl }) => ({ net: incl / 1.2 }),
  "fin.unit-cogs": ({ units, cost }) => ({ cogs: units * cost }),
  "fin.landed": ({ purchase, freight, packaging, units }) => ({ unit: purchase + freight + packaging, cogs: r2(purchase + freight + packaging) * units }),
  "fin.inventory": ({ opening, purchases, closing }) => ({ cogs: opening + purchases - closing }),
  "fin.gp": ({ revenue, cogs }) => ({ gp: revenue - cogs }),
  "fin.gp-units": ({ units, price, cost }) => ({ revenue: units * price, cogs: units * cost, gp: units * (price - cost) }),
  "fin.gp-loss": ({ units, price, cost }) => ({ gp: units * (price - cost) }),
  "fin.gmr": ({ revenue, cogs }) => ({ gmr: (100 * (revenue - cogs)) / revenue }),
  "fin.gmr-unit": ({ price, cost }) => ({ gmr: (100 * (price - cost)) / price }),
  "fin.price-margin": ({ cost, target }) => ({ price: cost / (1 - target / 100) }),
  "fin.markup": ({ price, cost }) => ({ markup: (100 * (price - cost)) / cost }),
  "fin.margin-markup": ({ margin }) => ({ markup: (100 * margin) / (100 - margin) }),
  "fin.price-markup": ({ cost, markup }) => {
    const price = cost * (1 + markup / 100);
    return { price, gmr: (100 * (price - cost)) / price };
  },
  "fin.contribution": ({ price, cost, shipping, feeRate }) => ({ gp: price - cost, contribution: price - cost - shipping - r2((price * feeRate) / 100) }),
  "fin.contribution-rate": ({ price, cost, shipping, feeRate }) => ({
    gmr: (100 * (price - cost)) / price,
    rate: (100 * r2(price - cost - shipping - r2((price * feeRate) / 100))) / price,
  }),
  "fin.operating": ({ orders, unit, fixed }) => ({ total: orders * unit, result: orders * unit - fixed }),
  "fin.break-even": ({ fixed, unit }) => ({ units: Math.ceil(fixed / unit) }),
  "fin.break-even-revenue": ({ fixed, rate }) => ({ revenue: fixed / (rate / 100) }),
  "fin.cost-classify": ({ product, shipping, fee, rent, software }) => ({ variable: product + shipping + fee, fixed: rent + software }),
  "fin.total-cost": ({ fixed, variable, orders }) => ({ total: fixed + orders * variable, average: (fixed + orders * variable) / orders }),
  "fin.average-cost": ({ fixed, variable, low, high }) => ({ quiet: fixed / low + variable, busy: fixed / high + variable }),
  "fin.month": ({ orders, price, cost, shipping, feeRate, fixed }) => {
    const unit = r2(price - cost - shipping - r2((price * feeRate) / 100));
    return { revenue: orders * price, gp: orders * (price - cost), contribution: orders * unit, result: orders * unit - fixed, breakEven: Math.ceil(fixed / unit) };
  },
  "fin.price-cut": ({ price, cost, shipping, feeRate, fixed, cut }) => {
    const unit = (p) => r2(p - cost - shipping - r2((p * feeRate) / 100));
    const after = unit(r2(price * (1 - cut / 100)));
    assert.ok(after > 0, "contribution stays positive after the cut");
    return { before: Math.ceil(fixed / unit(price)), after: Math.ceil(fixed / after) };
  },
  "acq.ctr": ({ impressions, clicks }) => ({ ctr: (100 * clicks) / impressions }),
  "acq.cvr": ({ clicks, orders }) => ({ cvr: (100 * orders) / clicks }),
  "acq.funnel": ({ impressions, ctrRate, cvr }) => ({ clicks: (impressions * ctrRate) / 100, orders: (impressions * ctrRate * cvr) / 10000 }),
  "acq.cpm": ({ spend, impressions }) => ({ cpm: (1000 * spend) / impressions }),
  "acq.cpc-cpa": ({ spend, clicks, conversions }) => ({ cpc: spend / clicks, cpa: spend / conversions }),
  "acq.chain": ({ cpmValue, ctrRate, cvr }) => ({ cpc: cpmValue / (10 * ctrRate), cpa: cpmValue / (10 * ctrRate) / (cvr / 100) }),
  "acq.blended": ({ ads, other, customers }) => ({ cac: (ads + other) / customers }),
  "acq.paid-blended": ({ ads, other, paidCustomers, organic }) => ({ paid: ads / paidCustomers, blended: (ads + other) / (paidCustomers + organic), choice: ads / paidCustomers < (ads + other) / (paidCustomers + organic) ? 0 : 1 }),
  "acq.cpa-cac": ({ spend, conversions, newCustomers }) => ({ cpa: spend / conversions, cac: spend / newCustomers }),
  "acq.roas": ({ spend, attributed }) => ({ roas: attributed / spend }),
  "acq.mer": ({ revenue, marketing }) => ({ mer: revenue / marketing }),
  "acq.double": ({ revenue, a, b, spend }) => {
    assert.ok(a + b > revenue, "the case must show overlapping attribution");
    return { sum: a + b, mer: revenue / spend };
  },
  "acq.first-order": ({ aov, rate, cac }) => ({ contribution: (aov * rate) / 100, profit: (aov * rate) / 100 - cac }),
  "acq.be-roas": ({ rate, actual }) => ({ be: 100 / rate, choice: actual >= 100 / rate ? 0 : 1 }),
  "acq.max-cac": ({ aov, cost, shipping, feeRate, current }) => {
    const max = r2(aov - cost - shipping - r2((aov * feeRate) / 100));
    return { max, choice: current <= max ? 0 : 1 };
  },
  "acq.holdout": ({ exposed, held, exposedConv, heldConv, attributed }) => {
    const incremental = Math.round((exposedConv / exposed - heldConv / held) * exposed);
    assert.ok(incremental > 0 && incremental <= attributed * 2);
    return { incremental, share: (100 * incremental) / attributed };
  },
  "acq.incremental": ({ spend, attributed, incremental }) => {
    assert.ok(incremental >= 1 && incremental <= attributed, "incremental never exceeds attributed");
    return { attributedCpa: spend / attributed, incrementalCpa: spend / incremental };
  },
  "sheet.margins": ({ rows }) => Object.fromEntries(rows.map((p, i) => [`D${i + 2}`, (100 * (p.price - p.cost)) / p.price])),
  "sheet.totals": ({ rows }) => {
    const rev = rows.reduce((s, x) => s + x.revenue, 0),
      sp = rows.reduce((s, x) => s + x.spend, 0);
    return { B6: rev, C6: sp, E6: rev / sp };
  },
  "sheet.break-even": ({ price, cost, shipping, fee, fixed }) => {
    const unit = price - cost - shipping - (price * fee) / 100;
    return { B7: unit, B8: fixed / unit };
  },
  "fin.break-even-ads": ({ fixed, ads, unit, current }) => {
    const needed = Math.ceil((fixed + ads) / unit);
    return { units: needed, choice: current >= needed ? 0 : 1 };
  },
  // Summit phase 3 — Customer Economics
  "cust.aov-freq": ({ customers, orders, revenue }) => ({ aov: revenue / orders, freq: orders / customers, perCustomer: revenue / customers }),
  "cust.driver": ({ c0, o0, rev0, c1, o1, rev1, driver }) => {
    const growth = [c1 / c0, o1 / c1 / (o0 / c0), rev1 / o1 / (rev0 / o0)];
    const top = growth.indexOf(Math.max(...growth));
    assert.equal(top, driver, "the stated driver is the largest change");
    assert.ok(growth[top] >= 1.15, "the driver clearly moved");
    return { aov: rev1 / o1, freq: o1 / c1, choice: top };
  },
  "cust.contrib-customer": ({ aov, freq, rate }) => ({ value: (aov * freq * rate) / 100 }),
  "cust.repeat": ({ customers, repeaters, orders }) => ({ rate: (100 * repeaters) / customers, perCustomer: orders / customers }),
  "cust.retention": ({ start, added, end }) => ({ retention: (100 * (end - added)) / start, churn: 100 - (100 * (end - added)) / start }),
  "cust.churn-compound": ({ start, churn, months }) => {
    let share = 1;
    for (let m = 0; m < months; m++) share -= share * (churn / 100);
    return { active: Math.round(start * share), share: 100 * share };
  },
  "cust.cohort-read": ({ shown, m }) => {
    assert.equal(shown[0].active, 100, "everyone orders in month 0");
    for (let i = 2; i < shown.length; i++) assert.ok(shown[i].active <= shown[i - 1].active, "returns fade");
    return { active: shown[m].active, total: shown.slice(0, 7).reduce((t, x) => t + x.revenue, 0) };
  },
  "cust.cohort-compare": ({ a, b }) => {
    assert.ok(a[1].active > b[1].active, "the discount cohort looks better in month 1");
    assert.ok(b[6].active > a[6].active, "the search cohort is better by month 6");
    return { pp: b[6].active - a[6].active };
  },
  "cust.ltv-revenue": ({ first, repeatOrders, repeatAov }) => ({ ltv: first + repeatOrders * repeatAov }),
  "cust.ltv-contribution": ({ revenueLtv, rate }) => ({ ltv: (revenueLtv * rate) / 100 }),
  "cust.ltv-cohort": ({ cum, rate }) => ({ ltv: (cum * rate) / 100 }),
  "cust.ltv-cac": ({ ltv, cac }) => ({ ratio: ltv / cac }),
  "cust.payback": ({ cum, cac }) => {
    let month = 0;
    while (cum[month] < cac) month++;
    assert.ok(month >= 1 && month < cum.length, "loses on the first order, pays back within 12 months");
    return { first: cum[0] - cac, month };
  },
  "cust.optimistic": ({ ltvA, ltvO, cac }) => {
    assert.ok(ltvO / cac < 1 && ltvA / cac > ltvO / cac, "real retention does not pay back");
    return { planned: ltvA / cac, real: ltvO / cac };
  },
  "cust.sub-ltv": ({ price, rate, churn }) => ({ lifetime: 100 / churn, ltv: (price * rate) / churn }),
  "cust.churn-change": ({ monthly, before, after }) => ({ before: (100 * monthly) / before, after: (100 * monthly) / after, change: 100 * (before / after - 1) }),
  "cust.sub-payback": ({ cac, monthly, cum }) => {
    let paid = 0,
      naive = -1;
    while (paid < cac - 1e-6) (paid += monthly), naive++;
    let real = 0;
    while (cum[real] < cac) real++;
    assert.ok(real > naive && real < cum.length, "churn delays payback, still within 12 months");
    return { naive, real };
  },
};

// Typical mistakes each generator must recognise: raw -> [field, wrong value].
const MISTAKES = {
  "math.share": ({ part, total }) => ["share", total / part],
  "math.percent-of": ({ base, rate }) => ["value", base * rate],
  "math.rate": ({ buyers, visitors }) => ["rate", buyers / visitors],
  "math.reverse": ({ sale, discount }) => ["original", sale * (1 + discount / 100)],
  "math.change": ({ before, after }) => ["change", (100 * (after - before)) / after],
  "math.successive": ({ up, down }) => ["net", up - down],
  "math.weighted": ({ a, b }) => ["aov", (a.aov + b.aov) / 2],
  "fin.net-revenue": ({ gross, returns }) => ["net", gross - returns],
  "fin.vat": ({ incl }) => ["net", incl * 0.8],
  "fin.inventory": ({ purchases }) => ["cogs", purchases],
  "fin.gp-loss": ({ units, price, cost }) => ["gp", units * (cost - price)],
  "fin.gmr": ({ revenue, cogs }) => ["gmr", (100 * (revenue - cogs)) / cogs],
  "fin.gmr-unit": ({ price, cost }) => ["gmr", (100 * (price - cost)) / cost],
  "fin.price-margin": ({ cost, target }) => ["price", cost * (1 + target / 100)],
  "fin.markup": ({ price, cost }) => ["markup", (100 * (price - cost)) / price],
  "fin.margin-markup": ({ margin }) => ["markup", margin],
  "fin.break-even": ({ fixed, unit }) => ["units", Math.floor(fixed / unit)],
  "fin.break-even-revenue": ({ fixed, rate }) => ["revenue", fixed * (1 + rate / 100)],
  "acq.ctr": ({ impressions, clicks }) => ["ctr", (100 * impressions) / clicks],
  "acq.cpm": ({ spend, impressions }) => ["cpm", spend / impressions],
  "acq.chain": ({ cpmValue, ctrRate, cvr }) => ["cpa", (cpmValue / (10 * ctrRate)) * (cvr / 100)],
  "acq.blended": ({ ads, customers }) => ["cac", ads / customers],
  "acq.cpa-cac": ({ spend, conversions }) => ["cac", spend / conversions],
  "acq.roas": ({ spend, attributed }) => ["roas", spend / attributed],
  "acq.mer": ({ revenue, marketing }) => ["mer", marketing / revenue],
  "acq.first-order": ({ aov, cac }) => ["profit", aov - cac],
  "acq.be-roas": ({ rate }) => ["be", rate / 100],
  "acq.max-cac": ({ aov, cost }) => ["max", aov - cost],
  "acq.holdout": ({ exposedConv, heldConv }) => ["incremental", exposedConv - heldConv],
  "fin.cost-classify": ({ product }) => ["variable", product],
  "fin.total-cost": ({ variable }) => ["average", variable],
  "fin.month": ({ orders, price, cost }) => ["contribution", orders * (price - cost)],
  "cust.aov-freq": ({ orders, revenue }) => ["perCustomer", revenue / orders],
  "cust.contrib-customer": ({ aov, freq }) => ["value", aov * freq],
  "cust.repeat": ({ customers, orders }) => ["rate", (100 * (orders - customers)) / customers],
  "cust.retention": ({ start, end }) => ["retention", (100 * end) / start],
  "cust.churn-compound": ({ churn, months }) => ["share", 100 - churn * months],
  "cust.cohort-read": ({ shown }) => ["total", shown[0].revenue],
  "cust.ltv-revenue": ({ repeatOrders, repeatAov }) => ["ltv", repeatOrders * repeatAov],
  "cust.ltv-contribution": ({ revenueLtv }) => ["ltv", revenueLtv],
  "cust.ltv-cohort": ({ cum }) => ["ltv", cum],
  "cust.ltv-cac": ({ ltv, cac }) => ["ratio", cac / ltv],
  "cust.payback": ({ cum, cac }) => ["month", cum.findIndex((c) => c >= cac) + 1],
  "cust.sub-ltv": ({ price, churn }) => ["ltv", price / (churn / 100)],
  "cust.churn-change": ({ before, after }) => ["change", (100 * (before - after)) / before],
};

const numbersIn = (text) =>
  [...text.replaceAll(",", "").replaceAll("−€", "-").replaceAll("€", "").replaceAll("−", "-").matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));

test("every generator: answers match an independent formula on 300 seeds", () => {
  for (const [key, make] of Object.entries(EXERCISES)) {
    const id = key.split("@")[0];
    assert.ok(FORMULAS[id], "missing formula for " + id);
    for (let seed = 1; seed <= SEEDS; seed++) {
      const ex = make(seed);
      const expected = FORMULAS[id](ex.raw);
      for (const f of ex.fields) {
        if (!(f.key in expected)) continue;
        // Same rounding rule as the answers: half away from zero (round2).
        const want = f.type === "choice" ? expected[f.key] : f.decimals === 0 ? expected[f.key] : round2(expected[f.key]);
        assert.ok(Math.abs(f.expected - want) < 1e-9, `${id} seed ${seed} ${f.key}: ${f.expected} vs ${want}`);
      }
    }
  }
});

test("every generator: complete, deterministic, varied, correction shows the answer", () => {
  for (const [key, make] of Object.entries(EXERCISES)) {
    const ids = new Set();
    for (let seed = 1; seed <= 60; seed++) {
      const ex = make(seed);
      assert.deepEqual(make(seed).fields, ex.fields, key + " deterministic");
      ids.add(JSON.stringify(ex.fields.map((f) => f.expected)) + JSON.stringify(ex.data));
      assert.ok(ex.context && ex.question && ex.takeaway, key + " texts");
      assert.equal(ex.hints.length, 3, key + " three hints");
      assert.ok(ex.steps.length >= 1, key + " correction");
      const shown = numbersIn(ex.steps.join(" ") + " " + ex.hints[2]);
      for (const f of ex.fields)
        // Spreadsheet corrections show formulas; their values are checked in sheet/formula.test.mjs.
        if (f.type !== "choice" && f.type !== "formula")
          assert.ok(shown.some((n) => Math.abs(n - f.expected) < 0.006), `${key} seed ${seed}: correction never shows ${f.expected}`);
      for (const f of ex.fields) if (f.type === "choice") assert.ok(f.expected >= 0 && f.expected < f.options.length);
    }
    assert.ok(ids.size >= 10, key + " too few distinct cases: " + ids.size);
  }
});

test("typical mistakes get a specific explanation", () => {
  for (const [id, mistake] of Object.entries(MISTAKES)) {
    let checked = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const ex = EXERCISES[id + "@1"](seed);
      const [key, wrong] = mistake(ex.raw);
      const f = ex.fields.find((x) => x.key === key);
      if (Math.abs(wrong - f.expected) <= 0.006) continue; // the mistake happens to give the right answer
      assert.ok(ex.diagnose?.(key, Number(wrong.toFixed(2))), `${id} seed ${seed}: no diagnosis for ${wrong}`);
      checked++;
    }
    assert.ok(checked > 50, id);
  }
});

test("lessons are complete and consistent", () => {
  const order = CHAPTERS.flatMap((c) => c.lessons);
  for (const lesson of LESSONS) {
    assert.ok(order.includes(lesson.id), lesson.id + " listed in a chapter");
    for (const p of lesson.prerequisites) {
      assert.ok(lessonById[p], lesson.id + " prerequisite " + p);
      assert.ok(order.indexOf(p) < order.indexOf(lesson.id), lesson.id + " prerequisite comes first");
    }
    for (const k of lessonSkills(lesson)) assert.ok(skills[k], lesson.id + " unknown skill " + k);
    if (lesson.kind === "workspace") continue;
    assert.ok(lesson.explain.length && lesson.formula.text && lesson.example.steps.length && lesson.example.answer, lesson.id);
    assert.ok(lesson.mistakes.length >= 1 && lesson.checks.length >= 1 && lesson.professional, lesson.id);
    assert.ok(lesson.exercises.length >= 2, lesson.id + " needs at least two exercises");
    const levels = lesson.exercises.map((e) => e.level);
    assert.deepEqual(levels, [...levels].sort(), lesson.id + " levels increase");
    for (const e of lesson.exercises) {
      const ex = exerciseFor({ ...e.generator, seed: 1 });
      assert.deepEqual(Object.keys(e.skillOf).sort(), ex.fields.map((f) => f.key).sort(), `${lesson.id}/${e.id} skills per field`);
    }
    for (const c of lesson.checks) assert.ok(c.answer >= 0 && c.answer < c.options.length && c.explanation);
  }
  // Each facet the brief asks for exists: recall, apply, interpret.
  const facets = new Set(LESSONS.flatMap(lessonSkills).map((k) => skills[k].facet));
  for (const f of ["recall", "apply", "interpret"]) assert.ok(facets.has(f), f);
});

test("worked examples are arithmetically right", () => {
  const checks = {
    "math.ratios": [[6000 / 150, 40], [4000 / 80, 50]],
    "math.percentages": [[60 / 0.75, 80], [80 * 0.25, 20], [120 / 1.2, 100]],
    "math.change": [[(40000 - 50000) / 500, -20], [40000 * 1.2, 48000], [(0.8 * 1.2 - 1) * 100, -4], [40000 * 1.25, 50000]],
    "math.points": [[36 - 40, -4], [(-4 / 40) * 100, -10]],
    "math.averages": [[(300 * 40 + 100 * 80) / 400, 50], [(40 + 80) / 2, 60]],
    "math.data": [[(30000 / 50000) * 100, 60]],
    "fin.revenue": [[50000 - 3000 - 2000, 45000], [12000 / 1.2, 10000], [12000 * 0.8, 9600]],
    "fin.cogs": [[20000 + 30000 - 15000, 35000]],
    "fin.gross-profit": [[400 * 45, 18000], [400 * 18, 7200], [400 * (45 - 18), 10800]],
    "fin.gross-margin": [[12 / 0.4, 30], [((30 - 12) / 30) * 100, 60], [12 * 1.6, 19.2], [((19.2 - 12) / 19.2) * 100, 37.5]],
    "fin.markup": [[25 - 10, 15], [(15 / 10) * 100, 150], [(15 / 25) * 100, 60], [(40 / 60) * 100, 66.67]],
    "fin.contribution": [[60 * 0.02, 1.2], [60 - 24 - 6 - 1.2, 28.8], [(28.8 / 60) * 100, 48], [((60 - 24) / 60) * 100, 60]],
    "fin.break-even": [[9000 / 24, 375], [12000 / 24, 500], [500 - 375, 125]],
    "fin.cost-behaviour": [[6000 + 300 * 20, 12000], [12000 / 300, 40], [6000 + 600 * 20, 18000], [18000 / 600, 30]],
    "acq.funnel": [[400000 * 0.015, 6000], [6000 * 0.02, 120]],
    "acq.costs": [[(3000 / 500000) * 1000, 6], [3000 / 5000, 0.6], [3000 / 100, 30], [6 / (1000 * 0.01), 0.6], [0.6 / 0.02, 30]],
    "acq.blended": [[12000 / 300, 40], [15000 / 500, 30]],
    "acq.roas-mer": [[60000 / 10000, 6], [50000 / 10000, 5], [60000 + 50000, 110000], [80000 / 20000, 4], [1 / 0.25, 4]],
    "acq.first-order": [[80 * 0.3, 24], [24 - 30, -6], [1 / 0.3, 3.33], [1 / 0.4, 2.5], [1 / 0.5, 2]],
    "acq.incrementality": [[(1250 / 50000) * 100, 2.5], [(200 / 10000) * 100, 2], [0.005 * 50000, 250], [9000 / 900, 10], [9000 / 250, 36]],
    "fin.sheet": [[((40 - 16) / 40) * 100, 60], [10 - 4 / 2, 8]],
    "cust.basics": [[150000 / 3000, 50], [3000 / 2000, 1.5], [150000 / 2000, 75], [50 * 1.5, 75]],
    "cust.retention": [[5100 - 600, 4500], [(4500 / 5000) * 100, 90], [100 - 90, 10], [(5100 / 5000) * 100, 102], [Math.round(0.95 ** 12 * 100), 54], [5 * 12, 60]],
    "cust.cohorts": [[0.15 * 60, 9], [0.1 * 60, 6], [0.08 * 60, 4.8], [60 + 9 + 6 + 4.8, 79.8]],
    "cust.ltv": [[0.8 * 55, 44], [60 + 44, 104], [104 * 0.3, 31.2]],
    "cust.ltv-cac": [[31.2 / 26, 1.2], [18 - 26, -8]],
    "cust.subscription": [[30 * 0.6, 18], [1 / 0.06, 16.67], [18 / 0.06, 300], [18 / 0.05, 360], [(360 / 300 - 1) * 100, 20], [1 / 0.1, 10], [(1 / 0.08 / (1 / 0.1) - 1) * 100, 25]],
    "fin.month": [[1000 * 50, 50000], [1000 * (50 - 20), 30000], [1000 * (50 - 20 - 6 - 1), 23000], [23000 - 15000, 8000], [Math.ceil(15000 / 23), 653], [15000 / 30, 500], [(5 / 23) * 100 > 20 ? 1 : 0, 1]],
  };
  for (const [id, pairs] of Object.entries(checks)) {
    const lesson = lessonById[id];
    const text = [lesson.example.context, ...lesson.example.steps, lesson.example.answer, ...lesson.checks.map((c) => c.explanation), ...lesson.mistakes.map((m) => m.text)].join(" ");
    const shown = numbersIn(text);
    for (const [computed, stated] of pairs) {
      assert.ok(Math.abs(computed - stated) < 0.01, `${id}: ${computed} ≠ ${stated}`);
      assert.ok(shown.some((n) => Math.abs(n - stated) < 0.01), `${id}: ${stated} not in the lesson text`);
    }
  }
  assert.equal(Object.keys(checks).length, LESSONS.filter((l) => l.kind !== "workspace").length);
});

// ---------- Attempts on lesson items ----------

test("an item is graded on the figures shown, per skill, and opens a new case after", () => {
  const s = load({}).state;
  const p = beginItem(s, "fin.gross-profit", "gp-units");
  assert.deepEqual(p.skills.sort(), ["finance.cogs.apply", "finance.gross-profit.apply", "finance.revenue.apply"]);
  const [rev, cogs, gp] = p.snapshot.fields;
  const res = submitItem(s, p ? slotOf("fin.gross-profit", "gp-units") : "", { revenue: String(rev.expected), cogs: String(cogs.expected), gp: "1" });
  assert.equal(res.attempt.results["finance.revenue.apply"], "correct");
  assert.equal(res.attempt.results["finance.gross-profit.apply"], "incorrect");
  assert.equal(res.items.find((i) => i.key === "gp").status, "incorrect");
  assert.doesNotThrow(() => validate(structuredClone(s)));
  const slot = slotOf("fin.gross-profit", "gp-units");
  assert.ok(nextItem(s, slot));
  const q = beginItem(s, "fin.gross-profit", "gp-units");
  assert.notEqual(q.caseId, p.caseId);
  assert.equal(helpOf(s, q.id).length, 0, "a new case is not a retry");
});

test("grading uses the frozen snapshot, not a regenerated case", () => {
  const s = load({}).state;
  const p = beginItem(s, "math.percentages", "percent-of");
  p.snapshot.fields[0].expected = 123.45; // as if the generator had changed since
  const res = submitItem(s, slotOf("math.percentages", "percent-of"), { value: "123.45" });
  assert.equal(res.items[0].status, "correct");
});

test("units, choices and unreadable answers", () => {
  const s = load({}).state;
  beginItem(s, "math.points", "points");
  const slot = slotOf("math.points", "points");
  const f = s.pending[slot].snapshot.fields;
  assert.match(submitItem(s, slot, { pp: f[0].expected + " %", rel: String(f[1].expected) }).errors.pp, /percentage points/);
  assert.ok(submitItem(s, slot, { pp: "abc", rel: "1" }).errors.pp);
  const ok = submitItem(s, slot, { pp: f[0].expected + " pp", rel: f[1].expected + "%" });
  assert.ok(ok.items.every((i) => i.status === "correct"));
  beginItem(s, "math.points", "check-pp");
  assert.ok(submitItem(s, slotOf("math.points", "check-pp"), { choice: "7" }).errors.choice);
  const check = submitItem(s, slotOf("math.points", "check-pp"), { choice: "0" });
  assert.equal(check.attempt.results["math.percentage-points.interpret"], "correct");
});

test("hints on an item cap only its skills and follow the evidence policy", () => {
  const s = load({}).state;
  const p = beginItem(s, "fin.markup", "markup");
  beginItem(s, "math.ratios", "share");
  assert.deepEqual(help(s, "hint", p.skills, "hint 1"), [slotOf("fin.markup", "markup")]);
  const f = p.snapshot.fields[0];
  const { attempt } = submitItem(s, slotOf("fin.markup", "markup"), { markup: String(f.expected) });
  assert.equal(attemptLevel(attempt, s.helpEvents, "finance.markup.apply"), 2);
});

test("the passport can only credit skills that some item really evaluates", () => {
  const evaluated = new Set();
  for (const l of LESSONS) {
    for (const e of l.exercises ?? []) Object.values(e.skillOf).forEach((k) => evaluated.add(k));
    for (const c of l.checks ?? []) evaluated.add(c.skill);
    for (const k of l.skills ?? []) evaluated.add(k);
  }
  for (const l of LESSONS) for (const k of lessonSkills(l)) assert.ok(evaluated.has(k));
  assert.ok(itemOf("math.ratios", "nope") === null);
  assert.ok(Object.keys(GENERATORS).length > Object.keys(EXERCISES).length);
});

test("browser test list of lessons is in sync with the content", async () => {
  const { readFileSync } = await import("node:fs");
  const py = readFileSync(new URL("./tests/browser/content_ids.py", import.meta.url), "utf8");
  const rows = [];
  for (const c of CHAPTERS) for (const id of c.lessons) if (!lessonById[id].kind) rows.push([c.id, id, lessonById[id].exercises.map((e) => e.id)]);
  assert.equal(py.split("LESSONS = ")[1].trim(), JSON.stringify(rows), "regenerate tests/browser/content_ids.py");
});

// ---------- Summit phase 2 ----------

test("question banks: at least three questions per lesson, options shuffled, answer kept", () => {
  const positions = new Set();
  for (const lesson of LESSONS) {
    if (lesson.kind === "workspace") continue;
    assert.ok(lesson.checks.length >= 3, lesson.id + " bank has " + lesson.checks.length);
    assert.equal(new Set(lesson.checks.map((c) => c.id)).size, lesson.checks.length, lesson.id + " unique ids");
    for (const c of lesson.checks) assert.ok(skills[c.skill], lesson.id + " " + c.skill);
    const seen = new Set();
    for (let seed = 1; seed <= 3 * lesson.checks.length; seed++) {
      const ex = GENERATORS[`bank.${lesson.id}@2`](seed);
      const c = lesson.checks.find((x) => ex.id === `bank.${lesson.id}.${x.id}`);
      const f = ex.fields[0];
      assert.equal(f.options[f.expected], c.options[c.answer], "the right answer survives the shuffle");
      assert.deepEqual([...f.options].sort(), [...c.options].sort());
      assert.equal(ex.skillOf.choice, c.skill);
      positions.add(f.expected);
      seen.add(c.id);
    }
    assert.equal(seen.size, lesson.checks.length, lesson.id + " every question is reachable");
  }
  assert.ok(positions.size === 3, "the right answer is not always in the same place");
});

test("every skill tested by questions has at least two distinct questions", () => {
  const per = {};
  for (const l of LESSONS) for (const c of l.checks ?? []) (per[c.skill] ??= new Set()).add(c.question);
  for (const [skill, qs] of Object.entries(per)) assert.ok(qs.size >= 2, skill + " has " + qs.size);
});

test("phase-1 quick checks stay available, unchanged, for attempts that used them", () => {
  const ex = GENERATORS["check.math.ratios.per@1"](1);
  assert.equal(ex.fields[0].expected, 0);
  assert.equal(itemOf("math.ratios", "check-per").ref.id, "check.math.ratios.per");
  assert.equal(itemOf("math.ratios", "check").ref.id, "bank.math.ratios");
  assert.equal(itemOf("math.ratios", "check").ref.version, 2);
  assert.ok(GENERATORS["bank.math.ratios@1"], "bank@1 kept for items opened before phase 3");
});

test("published generators never change silently", async () => {
  const { readFileSync } = await import("node:fs");
  const { canonical, hash } = await import("./ids.mjs");
  const file = new URL("./tests/fixtures/generator-fingerprints.json", import.meta.url);
  const published = JSON.parse(readFileSync(file, "utf8"));
  const now = {};
  for (const [key, make] of Object.entries(GENERATORS)) {
    const out = [];
    for (let seed = 1; seed <= 20; seed++) {
      const { diagnose, ...rest } = make(seed);
      out.push(rest);
    }
    now[key] = hash(canonical(out));
  }
  for (const [key, h] of Object.entries(published))
    assert.equal(now[key], h, `${key} changed: publish a new version instead of editing it`);
  const unpublished = Object.keys(now).filter((k) => !(k in published));
  assert.deepEqual(unpublished, [], "new generators: add their fingerprint (node academy/tools/fingerprints.mjs)");
});
