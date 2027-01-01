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

// ---------- Independent helpers for the statistics formulas (no import
// from stats/num.mjs): plain loops, Simpson integration for the normal. ----------
const iMean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const iSorted = (xs) => [...xs].sort((a, b) => a - b);
const iQuant = (xs, q) => {
  const s = iSorted(xs), pos = (s.length - 1) * q, lo = Math.floor(pos);
  return s[lo] + (pos - lo) * ((s[lo + 1] ?? s[lo]) - s[lo]);
};
const iVar = (xs, sample) => xs.reduce((a, x) => a + (x - iMean(xs)) ** 2, 0) / (xs.length - (sample ? 1 : 0));
const iPhi = (z) => {
  // Simpson's rule on the density from 0 to |z|, 20,000 intervals.
  const f = (t) => Math.exp((-t * t) / 2) / Math.sqrt(2 * Math.PI), a = Math.abs(z), n = 20000, h = a / n;
  let s = f(0) + f(a);
  for (let i = 1; i < n; i++) s += f(i * h) * (i % 2 ? 4 : 2);
  const half = (s * h) / 3;
  return z >= 0 ? 0.5 + half : 0.5 - half;
};
const iBinom = (k, n, p) => {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return c * p ** k * (1 - p) ** (n - k);
};

// Chapter 7 independent helpers: z-test and Wilson/Newcombe written out
// again here, hypergeometric by direct products.
const iZ = (k1, n1, k2, n2) => {
  const p = (k1 + k2) / (n1 + n2);
  return (k2 / n2 - k1 / n1) / Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
};
const iWilson = (k, n) => {
  const z = 1.959963984540054, ph = k / n, c = (ph + (z * z) / (2 * n)) / (1 + (z * z) / n);
  const h = (z / (1 + (z * z) / n)) * Math.sqrt((ph * (1 - ph)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, c - h), Math.min(1, c + h)];
};
const iChoose = (n, k) => {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return c;
};
const orderLeaves = (r) => r.revenue / r.orders - r.goods / r.orders - r.parcels / r.orders;
const ASKED = {
  contribution: orderLeaves,
  margin: (r) => 100 - (r.goods / r.revenue) * 100,
  breakEven: (r) => { let n = Math.max(0, Math.floor(r.fixed / orderLeaves(r)) - 2); while (n * orderLeaves(r) < r.fixed - 1e-6) n++; return n; },
  runway: (r) => r.cash / r.burn,
  blended: (r) => r.ads / r.newcomers + r.other / r.newcomers,
  paid: (r) => r.ads / r.fromAds,
  payback: (r) => (r.ads + r.other) / (r.newcomers * r.monthly),
  conversion: (r) => (r.orders / r.visits) * 100,
  roas: (r) => r.claimed / r.ads,
  mer: (r) => r.revenue / (r.ads + r.other),
  growth: (r) => (r.revenue / r.lastYear) * 100 - 100,
  repeat: (r) => (r.returned / r.past) * 100,
};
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
  "fin.promo-volume": ({ price, cost, off, orders }) => {
    const before = price - cost, after = before - (price * off) / 100;
    let need = 0;
    while (need * after < orders * before - 1e-6) need++;
    return { before, after, need };
  },
  "fin.promo-result": ({ normal, full, low, promo, later }) => {
    const change = promo * low - normal * full, both = promo * low + later * full - 2 * normal * full;
    return { change, both, choice: both > 0 ? 0 : change > 0 ? 1 : 2 };
  },
  "fin.promo-delivery": ({ added, margin, fee, already, more }) => {
    const each = added * (margin / 100) - fee;
    return { each, given: already * fee, result: more * each - already * fee };
  },
  "acq.click-value": ({ brings, per, keep }) => ({ rate: (1 / per) * 100, value: brings / per, max: (brings * (100 - keep)) / 100 / per }),
  "acq.search-words": ({ brings, rows }) => {
    const out = rows.map((x) => brings * x.orders - x.cost);
    return { r1: out[0], r2: out[1], r3: out[2], choice: [0, 1, 2].sort((a, b) => out[a] - out[b])[0] };
  },
  "acq.higher-bid": ({ per, brings, low, high, before, after }) => {
    const cost = after * high - before * low, extra = ((after - before) / per) * brings;
    return { cost, extra, result: extra - cost };
  },
  "acq.creator-views": ({ large, small, lampCost }) => {
    const paid = (c) => (1000 * (c.fee + lampCost)) / ((c.followers * c.share) / 100), a = paid(large), b = paid(small);
    assert.ok(Number.isInteger(large.views) && Number.isInteger(small.views) && Math.abs(a - b) > 0.1 * Math.min(a, b), "clearly different prices");
    return { large: a, small: b, choice: b < a ? 1 : 0 };
  },
  "acq.creator-days": ({ before, after, code, leaves, off, fee }) => {
    const usual = (before * 7) / 14, added = after - usual;
    assert.ok(Number.isInteger(usual) && code !== added && code <= after, "the code never tells the truth alone");
    return { usual, added, result: added * leaves - code * off - fee };
  },
  "fin.currency-receive": ({ price, per, fee, next }) => {
    assert.ok(Math.abs(next - per) > 0.04 && next > 0.7 && next < 1);
    return { euros: price / per, net: (price / per) * (1 - fee / 100), choice: price / next > price / per ? 0 : 1 };
  },
  "fin.currency-profit": ({ price, per, next, cost }) => {
    assert.ok(price / next - cost > 5 && price / per - cost > 5, "no loss: the lesson is about a smaller profit");
    return { before: price / per - cost, now: price / next - cost, price: (price * next) / per };
  },
  "fin.currency-growth": ({ last, now, per, next }) => {
    const pounds = (100 * (now - last)) / last, euros = (100 * (now / next - last / per)) / (last / per);
    assert.ok(Number.isInteger(now) && Math.abs(euros) >= 1.5 && Math.abs(euros - pounds) > 4, "the two changes are clearly different");
    return { pounds, euros, choice: now > last ? 0 : 1 };
  },
  "acq.copy-lines": ({ lines }) => {
    assert.ok(lines.length === 6 && new Set(lines.map((l) => l.text)).size === 6);
    const [facts, benefits, empty] = ["F", "B", "E"].map((kind) => lines.filter((l) => l.kind === kind).length);
    return { facts, benefits, empty };
  },
  "acq.copy-depth": ({ people, s2, s3, s4 }) => {
    const now = (people * s2 * s3 * s4) / 1e6, moved = (people * s2) / 100;
    assert.ok(Number.isInteger(now) && Number.isInteger(moved) && now < moved / 2, "whole people, and a clear loss");
    return { now, moved, missed: ((people - now) / people) * 100 };
  },
  "acq.copy-promise": ({ shown, a, b }) => {
    const stay = (m) => (m.orders - m.back) / (shown / 1000);
    assert.ok((a.orders > b.orders) === (a.clicks > b.clicks) && (a.orders > b.orders) !== (stay(a) > stay(b)), "clicks and orders point to the wrong text");
    return { a: stay(a), b: stay(b), choice: stay(a) > stay(b) ? 0 : 1 };
  },
  "exec.position-swot": ({ facts }) => {
    assert.ok(facts.length === 6 && new Set(facts.map((f) => f.text)).size === 6);
    return Object.fromEntries(["S", "W", "O", "T"].map((box) => [box.toLowerCase(), facts.filter((f) => f.box === box).length]));
  },
  "exec.position-lead": ({ rows }) => {
    const each = rows.map((x) => x.want * x.us - x.want * x.them), best = Math.max(...each);
    const wanted = rows.reduce((a, b) => (b.want > a.want ? b : a)), ahead = rows.reduce((a, b) => (b.us - b.them > a.us - a.them ? b : a));
    assert.ok(each.every((x) => x === best || best - x >= 4) && rows.indexOf(wanted) !== each.indexOf(best) && rows.indexOf(ahead) !== each.indexOf(best), "neither the most wanted nor the largest lead alone");
    return { q0: each[0], q1: each[1], q2: each[2], choice: each.indexOf(best) };
  },
  "exec.position-message": ({ people, a, b }) => {
    assert.ok([a, b].every((m) => Number.isInteger(m.understood) && m.kept < m.understood) && a.kept !== b.kept && (a.kept > b.kept) !== (a.kept / a.understood > b.kept / b.understood), "the better rate among those who understood is not the better sentence");
    return { a: (a.kept / people) * 100, b: (b.kept / people) * 100, choice: a.kept > b.kept ? 0 : 1 };
  },
  "exec.goal-progress": ({ start, now, target, week }) => {
    const done = (100 * (now - start)) / (target - start), time = (100 * week) / 12;
    assert.ok(Number.isInteger(now) && now > start && now < target && Math.abs(done - time) > 9.9, "whole people, on the way, and a clear answer");
    return { done, time, choice: done > time ? 0 : 1 };
  },
  "exec.idea-rank": ({ ideas }) => {
    const each = ideas.map((x) => (x.gain / x.weeks) * (x.chance / 100)), sorted = [...each].sort((a, b) => b - a);
    assert.ok(ideas.every((x) => Number.isInteger(x.gain)) && sorted[0] > 1.5 * sorted[1]);
    return { i0: each[0], i1: each[1], i2: each[2], choice: each.indexOf(sorted[0]) };
  },
  "exec.quarter-weeks": ({ people, away, daily, ideas }) => {
    const free = (people * 12 - away) * (1 - daily / 100), wanted = ideas.reduce((s, x) => s + x.weeks, 0), least = ideas.reduce((a, b) => (b.perWeek < a.perWeek ? b : a));
    assert.ok(Number.isInteger(free) && wanted > free && ideas.every((x) => x.weeks > 0 && wanted - x.weeks <= free) && away > 0, "one idea less is enough, whichever it is");
    return { free, wanted, choice: ideas.indexOf(least) };
  },
  "cust.referral-cost": ({ customers, share, each, join, off, voucher, used, advert }) => {
    const friends = customers * (share / 100) * each * (join / 100), one = off + voucher * (used / 100);
    assert.ok(Math.abs(friends - Math.round(friends)) < 1e-6 && Math.abs(one - advert) > 0.15 * one, "whole friends and a clear answer");
    return { friends, one, choice: advert > one ? 0 : 1 };
  },
  "cust.referral-extra": ({ friends, one, alone, advert }) => {
    const extra = friends - friends * (alone / 100), real = (friends * one) / extra;
    assert.ok(Math.abs(extra - Math.round(extra)) < 1e-6 && advert > one && Math.abs(real - advert) > 0.05 * real, "the first cost always looks better than the adverts");
    return { extra, real, choice: real < advert ? 0 : 1 };
  },
  "cust.referral-waves": ({ start, each, join }) => {
    const first = (start * each * join) / 100, second = (first * each * join) / 100;
    assert.ok([first, second].every(Number.isInteger) && first !== start);
    return { k: first / start, waves: first + second, choice: first > start ? 1 : 0 };
  },
  "acq.lead-source": ({ fair, ads }) => {
    const a = fair.cost / fair.contracts, b = ads.cost / ads.contracts;
    assert.ok(Math.abs(a - b) > 0.2 * Math.min(a, b) && [fair, ads].every((s) => s.contacts > s.quotes && s.quotes > s.contracts && s.cost / s.contacts > 1), "a clear answer, and fewer people at each step");
    return { fair: a, ads: b, choice: a < b ? 0 : 1 };
  },
  "acq.open-quotes": ({ quotes, chances, signed, goal }) => {
    let paper = 0, worth = 0;
    for (const { amount, stage, days } of quotes) { paper += amount; if (days <= 90) worth += amount * (chances[stage] / 100); }
    assert.ok(quotes.filter((x) => x.days > 90).length === 1 && quotes.every((x) => x.days < 45 || x.days > 110) && goal > signed + worth);
    return { paper, expected: worth, missing: goal - (signed + worth) };
  },
  "acq.lead-goal": ({ goal, size, win, quoted, delay, left }) => {
    const quotes = goal / size / (win / 100), contacts = quotes / (quoted / 100);
    assert.ok([goal / size, quotes, contacts].every((x) => Math.abs(x - Math.round(x)) < 1e-9) && Math.abs(delay - left) >= 3 && left > 0);
    return { quotes, contacts, choice: left < delay ? 1 : 0 };
  },
  "acq.creator-deal": ({ order, part, fee, expected }) => {
    const cost = (n) => (n * order * part) / 100;
    let equal = 0;
    while (cost(equal) < fee) equal++;
    assert.ok(cost(equal) === fee && expected !== equal);
    return { equal, part: cost(expected), choice: cost(expected) > fee ? 0 : 1 };
  },
  "cust.cart-steps": ({ counts }) => {
    const lost = [0, 1, 2].map((i) => (counts[i] - counts[i + 1]) / counts[i]), weak = lost.indexOf(Math.max(...lost));
    assert.ok([...lost].sort((a, b) => b - a)[1] < lost[weak] - 0.02, "one step is clearly the weakest");
    const passed = [...counts];
    passed[weak + 1] += counts[weak] / 10;
    for (let i = weak + 2; i < 4; i++) passed[i] = (passed[i - 1] * counts[i]) / counts[i - 1];
    const more = passed[3] - counts[3];
    return { lost: (100 * (counts[0] - counts[3])) / counts[0], choice: weak, more: Math.round(more) };
  },
  "cust.cart-reminder": ({ group, without, withIt, claimed, leaves, tool }) => {
    assert.ok(claimed > withIt - without && claimed <= withIt, "the tool counts too much, and not more than all the orders");
    return { anyway: (100 * without) / group, added: withIt - without, result: withIt * leaves - without * leaves - tool };
  },
  "cust.cart-discount": ({ order, leaves, off, plainOrders, couponOrders }) => {
    const usual = plainOrders * leaves, coupon = couponOrders * leaves - (couponOrders * order * off) / 100;
    assert.ok(couponOrders > plainOrders && coupon > 0 && Math.abs(usual - coupon) > 0.02 * usual, "one way is clearly better");
    return { without: usual, coupon, choice: coupon > usual ? 0 : 1 };
  },
  "cust.email-rates": ({ sent, bounced, clicked, left }) => ({ arrived: sent - bounced, click: (100 * clicked) / (sent - bounced), left: (100 * left) / (sent - bounced) }),
  "cust.email-compare": ({ brings, large, small, a, b }) => ({ lamps: (a * brings) / (large / 1000), desk: (b * brings) / (small / 1000), choice: a / large > b / small ? 0 : 1 }),
  "cust.email-more": ({ brings, orders, value, tool, left }) => ({ gain: orders * brings - tool, lost: left * value, result: orders * brings - tool - left * value }),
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
  // Summit phase 3, slice 2 — Budgeting & Forecasting
  "bud.pnl": ({ revenue, cogs, variable, marketing, fixed }) => ({ gp: revenue - cogs, contribution: revenue - cogs - variable, op: revenue - cogs - variable - marketing - fixed }),
  "bud.pnl-net": ({ op, interest, tax }) => ({ pbt: op - interest, net: ((op - interest) * (100 - tax)) / 100 }),
  "bud.op-margin": ({ revenue, contribution, marketing, fixed }) => ({ op: contribution - marketing - fixed, margin: (100 * (contribution - marketing - fixed)) / revenue }),
  "bud.op-leverage": ({ revenue, rate, fixed, growth }) => {
    const before = (revenue * rate) / 100 - fixed,
      after = (revenue * (100 + growth) * rate) / 10000 - fixed;
    assert.ok(before > 0 && (after / before - 1) * 100 > growth, "profit grows faster than revenue");
    return { op1: after, change: 100 * (after / before - 1) };
  },
  "bud.budget-topdown": ({ revenue, share, brand }) => ({ budget: (revenue * share) / 100, paid: (revenue * share * (100 - brand)) / 10000, monthly: (revenue * share * (100 - brand)) / 120000 }),
  "bud.budget-bottomup": ({ target, cac, retention, topDown }) => ({ need: target * cac + retention, choice: topDown >= target * cac + retention ? 0 : 1 }),
  "bud.forecast-growth": ({ last, g, m }) => {
    let v = last;
    for (let i = 0; i < m; i++) v += (v * g) / 100;
    return { value: v };
  },
  "bud.forecast-cohorts": ({ cohorts, shares, aov, repeatAov, budget, cac }) => {
    const fresh = Math.round(budget / cac);
    const repeat = cohorts.reduce((t, n, i) => t + (n * shares[i]) / 100, 0);
    assert.ok(repeat > 0 && fresh > 0);
    return { fresh, repeat, revenue: fresh * aov + repeat * repeatAov };
  },
  "bud.cost-forecast": ({ revenue, cogsRate, varRate, orders, perStaff, staffCost, fixed }) => {
    let staff = 0;
    while (staff * perStaff < orders) staff++;
    return { staff, total: (revenue * cogsRate) / 100 + (revenue * varRate) / 100 + staff * staffCost + fixed };
  },
  "bud.variance": ({ budRev, actRev, budAds, actAds }) => ({ rev: actRev - budRev, revPct: (100 * (actRev - budRev)) / budRev, ads: actAds - budAds, choice: actAds > budAds ? 1 : 0 }),
  "bud.variance-split": ({ budOrders, budAov, actOrders, actAov }) => {
    const volume = (actOrders - budOrders) * budAov,
      aov = (actAov - budAov) * actOrders;
    assert.ok(Math.abs(volume + aov - (actOrders * actAov - budOrders * budAov)) < 1e-6, "effects add up to the variance");
    return { volume, aov, total: actOrders * actAov - budOrders * budAov };
  },
  "bud.allocation": ({ cacs, caps, budget }) => {
    // Brute force over a €100 grid: no allocation buys more customers.
    let best = 0;
    for (let a = 0; a <= Math.min(caps[0], budget); a += 100)
      for (let b = 0; b <= Math.min(caps[1], budget - a); b += 100) {
        const c = Math.min(caps[2], budget - a - b);
        best = Math.max(best, a / cacs[0] + b / cacs[1] + c / cacs[2]);
      }
    const cheapest = cacs.indexOf(Math.min(...cacs));
    return { first: Math.min(caps[cheapest], budget), customers: best };
  },
  "bud.allocation-value": ({ cacA, cacB, ltvA, ltvB }) => {
    assert.ok(ltvB / cacB > ltvA / cacA && cacB > cacA, "the dearer channel is worth more per euro");
    return { a: ltvA / cacA, b: ltvB / cacB };
  },
  "bud.marginal": ({ levels, customers, k }) => {
    for (let i = 2; i < levels.length; i++) assert.ok(customers[i] - customers[i - 1] < customers[i - 1] - customers[i - 2], "diminishing returns");
    const avg = levels[k] / customers[k],
      marginal = (levels[k] - levels[k - 1]) / (customers[k] - customers[k - 1]);
    assert.ok(marginal > avg, "marginal above average");
    return { avg, marginal };
  },
  "bud.marginal-stop": ({ levels, customers, value }) => {
    // The best spend is the level with the most contribution after ads.
    const net = levels.map((s, i) => customers[i] * value - s);
    const j = net.indexOf(Math.max(...net));
    return { best: levels[j], profit: net[j] };
  },
  "bud.scenarios": ({ orders, low, high, aov, rate, ads, fixed }) => {
    const op = (o) => (o * aov * rate) / 100 - ads - fixed;
    assert.ok(low < orders && orders < high);
    return { low: op(low), base: op(orders), high: op(high) };
  },
  "bud.sensitivity": ({ orders, aov, rate, ads, fixed }) => {
    const contribution = (orders * aov * rate) / 100;
    return { base: contribution - ads - fixed, orders: -contribution / 10, maxAds: contribution - fixed };
  },
  "bud.cash": ({ opening, sales, late, lastMonthLate, stock, ops }) => {
    const receipts = sales - (sales * late) / 100 + lastMonthLate;
    return { receipts, closing: opening + receipts - stock - ops };
  },
  "bud.stock-point": ({ day, wait, busy, stock }) => {
    let days = 0;
    while (stock - day * (days + 1) >= busy) days++;
    return { usual: day * wait, safety: busy - day * wait, days };
  },
  "bud.stock-order": ({ price, lower, clear, month, months, lot }) => {
    const sold = month * months, small = sold * price, big = sold * lower + (lot - sold) * (lower - clear);
    return { small, big, choice: big < small ? 0 : big > small ? 1 : 2 };
  },
  "bud.stock-empty": ({ day, brings, days, ads }) => {
    const normal = (day * brings - ads) * days;
    return { missing: normal + ads * days, stopped: normal, lamps: day * days };
  },
  "bud.depreciation": ({ price, years, revenue, costs }) => {
    assert.ok(price % years === 0);
    return { dep: price / years, ebitda: revenue - costs, profit: (years * (revenue - costs) - price) / years };
  },
  "bud.two-shops": ({ years, price, rent, revenue, costs }) => {
    const rented = years * (revenue - costs - rent), bought = years * (revenue - costs) - price;
    assert.ok(Math.abs(rented - bought) >= 0.1 * price, "a clear difference");
    return { a: rented / years, b: (bought + price) / years, choice: rented > bought ? 0 : 1 };
  },
  "bud.working-capital": ({ stock, owed, owes, growth, bank }) => {
    const size = (g) => (stock * (100 + g) + owed * (100 + g) - owes * (100 + g)) / 100, more = size(growth) - size(0);
    assert.ok(size(0) > 0 && Math.abs(bank - more) >= 0.1 * more);
    return { tied: size(0), more, choice: bank >= more ? 0 : 1 };
  },
  "bud.invest-payback": ({ lamps, more, wear, care, price, years }) => {
    const month = lamps * more - lamps * wear - care;
    let months = 0, paid = 0;
    while (paid < price) { paid += month; months++; }
    assert.ok(month > 0 && months < 12 * years, "the machine is paid before it is worth nothing");
    return { month, months, total: 12 * years * month - price };
  },
  "bud.invest-today": ({ rate, amounts, price }) => {
    // From the last year back to today, one year at a time.
    const back = (x) => (100 * x) / (100 + rate), today = back(amounts[0] + back(amounts[1] + back(amounts[2])));
    assert.ok(amounts.reduce((a, b) => a + b, 0) > price && Math.abs(today - price) > 20, "the simple sum always says yes");
    return { third: back(back(back(amounts[2]))), today, result: today - price };
  },
  "bud.invest-later": ({ price, off, rate }) => {
    const now = price - (price * off) / 100, owed = now + (now * rate) / 100;
    assert.ok(Math.abs(owed - price) > 0.004 * price, "one way is clearly cheaper");
    return { now, owed, worth: (100 * (price - now)) / now, choice: owed < price ? 1 : 0 };
  },
  "bud.cash-profit": ({ customers, cac, monthly, months }) => ({ out: customers * cac, in: customers * monthly * months }),
  // Tables: the same figures, reached line by line and not by group.
  "sheet.first-amounts": ({ rows }) => Object.fromEntries(rows.map((x, i) => ["D" + (i + 2), Array(x.quantity).fill(x.price).reduce((a, b) => a + b, 0)])),
  "sheet.first-budget": ({ costs, budget }) => {
    let left = budget;
    for (const x of costs) left -= x;
    return { B8: budget - left, B10: left };
  },
  "sheet.first-fee": ({ fee, orders }) => {
    let all = 0;
    const out = {};
    orders.forEach((x, i) => (all += out["C" + (i + 4)] = fee + x));
    return { ...out, C10: all };
  },
  "sheet.sumif": ({ channels, rows }) => {
    const out = Object.fromEntries(channels.flatMap((_, i) => [["F" + (i + 2), 0], ["G" + (i + 2), 0]]));
    for (const x of rows) (out["F" + (channels.indexOf(x.channel) + 2)] += x.amount), out["G" + (channels.indexOf(x.channel) + 2)]++;
    return out;
  },
  "sheet.threshold": ({ from, amounts }) => {
    let n = 0, large = 0, all = 0;
    for (const x of amounts) (all += x), x >= from && (n++, (large += x));
    return { E3: n, E4: large, E5: (100 * large) / all, E6: (all - large) / (amounts.length - n) };
  },
  "sheet.pivot": ({ channels, months, rows }) => {
    const out = Object.fromEntries(["F", "G", "H"].flatMap((c) => [2, 3, 4].map((r) => [c + r, 0])));
    for (const x of rows) out["FGH"[channels.indexOf(x.channel)] + (months.indexOf(x.month) + 2)] += x.amount;
    return out;
  },
  "sheet.lookup": ({ products, lines }) => {
    const price = new Map(products.map((p) => [p.code, p.price]));
    return Object.fromEntries(lines.flatMap((x, i) => [["C" + (i + 2), price.get(x.code)], ["D" + (i + 2), x.qty * price.get(x.code)]]));
  },
  "sheet.bands": ({ bands, amounts }) => Object.fromEntries(amounts.flatMap((x, i) => {
    let rate = 0;
    for (const [from, r] of bands) if (x >= from) rate = r;
    return [["C" + (i + 2), rate], ["D" + (i + 2), x - (x * rate) / 100]];
  })),
  "sheet.missing": ({ stock, costs }) => {
    const cost = new Map(costs.map((p) => [p.code, p.cost])), out = { D8: 0, D9: 0 };
    stock.forEach((p, i) => {
      out["C" + (i + 2)] = cost.get(p.code) ?? 0;
      out["D" + (i + 2)] = (cost.get(p.code) ?? 0) * p.stock;
      cost.has(p.code) ? (out.D8 += cost.get(p.code) * p.stock) : out.D9++;
    });
    return out;
  },
  "sheet.text-amounts": ({ amounts, texts, empty }) => ({ E3: amounts.length - (empty !== null), E4: amounts.length - (empty !== null) - texts.length, E5: texts.length, E6: texts.reduce((s, i) => s + amounts[i], 0) }),
  "sheet.duplicates": ({ rows }) => {
    const seen = {}, out = { B10: 0, B11: 0 };
    rows.forEach((x, i) => {
      seen[x.id] = (seen[x.id] ?? 0) + 1;
      out["D" + (i + 2)] = seen[x.id] === 1 ? 1 : 0;
      seen[x.id] === 1 ? (out.B10 += x.amount) : out.B11++;
    });
    rows.forEach((x, i) => (out["C" + (i + 2)] = seen[x.id]));
    return out;
  },
  "sheet.reconcile": ({ orders, paid }) => {
    const bank = new Map(paid.map((p) => [p.id, p.amount])), out = { D9: 0, D10: 0, D11: 0 };
    orders.forEach((o, i) => {
      const got = bank.get(o.id) ?? 0;
      out["C" + (i + 2)] = got;
      out["D" + (i + 2)] = o.amount - got;
      out.D9 += o.amount - got;
      if (got !== o.amount) out.D10++;
      if (!bank.has(o.id)) out.D11++;
    });
    return out;
  },
  "sheet.months": ({ now, before }) => {
    const last = new Map(before.map((x) => [x.channel, x.revenue])), out = { B7: 0, C7: 0 };
    now.forEach((x, i) => {
      const old = last.get(x.channel);
      Object.assign(out, { ["C" + (i + 2)]: old ?? 0, ["D" + (i + 2)]: x.revenue - (old ?? 0), ["E" + (i + 2)]: old ? (x.revenue / old - 1) * 100 : 0 });
      out.B7 += x.revenue;
    });
    for (const x of before) out.C7 += x.revenue;
    return { ...out, D7: out.B7 - out.C7, E7: (out.B7 / out.C7 - 1) * 100 };
  },
  "sheet.margin-report": ({ channels, products, lines }) => {
    const p = new Map(products.map((x) => [x.code, x])), out = {}, group = Object.fromEntries(channels.map((c) => [c, [0, 0]]));
    lines.forEach((x, i) => {
      const [revenue, cost] = [x.qty * p.get(x.code).price, x.qty * p.get(x.code).cost];
      out["D" + (i + 2)] = revenue, out["E" + (i + 2)] = cost, group[x.channel][0] += revenue, group[x.channel][1] += cost;
    });
    channels.forEach((c, i) => ((out["L" + (i + 2)] = group[c][0]), (out["M" + (i + 2)] = (100 * (group[c][0] - group[c][1])) / group[c][0])));
    return out;
  },
  "sheet.report-checks": ({ channels, products, lines }) => {
    const price = new Map(products.map((x) => [x.code, x.price])), seen = new Set(), out = { L2: 0, L3: 0, L4: 0, L6: 0, L7: 0, L8: 0, L9: 0 };
    lines.forEach((x, i) => {
      const repeat = seen.has(x.id), revenue = repeat || !price.has(x.code) ? 0 : x.qty * price.get(x.code), at = channels.indexOf(x.channel);
      seen.add(x.id);
      out["E" + (i + 2)] = repeat ? 0 : 1, out["F" + (i + 2)] = revenue, out.L6 += revenue;
      if (repeat) out.L8++;
      else if (!price.has(x.code)) out.L9++;
      out["L" + (at < 0 ? 7 : at + 2)] += revenue;
    });
    return out;
  },
  // Texts wanted (columns C and D) are checked in sheet/texts.test.mjs.
  "sheet.clean-names": ({ rows }) => {
    const out = { F2: 0, F3: 0, F4: 0, F6: 0 };
    for (const x of rows) out["F" + ({ search: 2, email: 3, social: 4 }[x.typed.trim().toLowerCase()] ?? 6)] += x.orders;
    return out;
  },
  "sheet.campaign-names": ({ rows }) => {
    const out = { G2: 0, G3: 0, G4: 0 };
    for (const x of rows) out[{ FR: "G2", DE: "G3", ES: "G4" }[x.country]] += x.spend;
    return out;
  },
  "sheet.text-costs": ({ shop, rows }) => {
    const out = { G3: 0, G4: 0 };
    rows.forEach((x, i) => ((out["C" + (i + 2)] = x.cost), (out[x.words.toLowerCase().includes(shop) ? "G3" : "G4"] += x.cost)));
    return out;
  },
  "sheet.delivery-days": ({ promised, rows }) => {
    const out = { G3: 0, G4: 0 };
    rows.forEach((x, i) => ((out["D" + (i + 2)] = x.days), (out.G3 += x.days / rows.length), (out.G4 += x.days > promised)));
    return { ...out, G5: (100 * out.G4) / rows.length };
  },
  "sheet.month-totals": ({ start, rows }) => {
    // The calendar in words: "2025-12" is before "2026-01".
    const iso = (n) => new Date((n - 25569) * 86400000).toISOString().slice(0, 7), out = { E2: 0, E3: 0, E4: 0, E7: 0 };
    const [y, m] = iso(start).split("-").map(Number), names = [0, 1, 2].map((i) => `${y + Math.floor((m - 1 + i) / 12)}-${String(((m - 1 + i) % 12) + 1).padStart(2, "0")}`);
    for (const x of rows) out["E" + (names.indexOf(iso(x.day)) + 2)] = (out["E" + (names.indexOf(iso(x.day)) + 2)] ?? 0) + x.amount;
    out.E7 = out.E1 ?? 0;
    return out;
  },
  "sheet.weekdays": ({ start, revenue }) => {
    const out = {}, week = [], end = [];
    revenue.forEach((x, i) => {
      const day = "MonTueWedThuFriSatSun".indexOf(new Date((start + i - 25569) * 86400000).toUTCString().slice(0, 3)) / 3 + 1;
      out["C" + (i + 2)] = day;
      (day > 5 ? end : week).push(x);
    });
    const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
    return { ...out, F2: mean(week), F3: mean(end), F5: (100 * (revenue[13] - revenue[12])) / revenue[12], F6: (100 * (revenue[13] - revenue[6])) / revenue[6] };
  },
  "sheet.forecast": ({ g, start }) => {
    const out = {};
    let v = start;
    for (let row = 4; row <= 8; row++) out["B" + row] = v = v + (v * g) / 100;
    return out;
  },
  "sheet.cohorts": ({ values }) => {
    const row = (r) => ["B", "C", "D", "E"].reduce((t, c) => t + (values[c + r] ?? 0), 0);
    const april = values.E2 + values.E3 + values.E4 + values.E5;
    for (const c of ["B2", "C3", "D4", "E5"]) assert.ok(values[c] > 0, "each cohort starts with first orders");
    assert.equal(values.B3, undefined, "no revenue before a cohort exists");
    return { F2: row(2), F3: row(3), F4: row(4), F5: row(5), E6: april, E7: (100 * (april - values.E5)) / april };
  },
  "sheet.scenarios": ({ base, low, high, aov, rate, costs }) => {
    const out = {};
    [Math.round(base * low), base, Math.round(base * high)].forEach((o, i) => {
      const c = "BCD"[i];
      out[c + "4"] = (o * aov * rate) / 100;
      out[c + "5"] = (o * aov * rate) / 100 - costs;
    });
    return out;
  },
  "sheet.variance": ({ bud, act }) => Object.fromEntries(bud.flatMap((b, i) => [["D" + (i + 2), act[i] - b], ["E" + (i + 2), (100 * (act[i] - b)) / b]])),
  // Summit phase 4 — Applied Statistics
  "stat.centre": ({ xs }) => {
    assert.ok(iMean(xs) > iQuant(xs, 0.5) * 1.3, "the viral day pulls the mean well above the median");
    return { mean: iMean(xs), median: iSorted(xs)[4] };
  },
  "stat.mode": ({ xs }) => {
    const c = {};
    for (const x of xs) c[x] = (c[x] ?? 0) + 1;
    const top = Math.max(...Object.values(c));
    const winners = Object.keys(c).filter((k) => c[k] === top);
    assert.equal(winners.length, 1, "a single mode");
    return { mode: Number(winners[0]), mean: iMean(xs) };
  },
  "stat.quartiles": ({ xs }) => {
    const s = iSorted(xs);
    return { q1: s[2], median: s[4], q3: s[6], iqr: s[6] - s[2] };
  },
  "stat.percentile": ({ xs }) => ({ p90: iSorted(xs)[18] }),
  "stat.spread": ({ a, b }) => {
    assert.equal(iMean(a), iMean(b));
    assert.ok(iVar(b) > iVar(a));
    return { mean: iMean(a), sdA: Math.sqrt(iVar(a, false)), sdB: Math.sqrt(iVar(b, false)) };
  },
  "stat.sample": ({ xs }) => ({ var: iVar(xs, true), sd: Math.sqrt(iVar(xs, true)) }),
  "stat.which": ({ xs, population }) => ({ choice: population ? 0 : 1, sd: Math.sqrt(iVar(xs, !population)) }),
  "stat.fences": ({ xs }) => {
    const s = iSorted(xs), iqr = s[6] - s[2];
    const count = xs.filter((x) => x > s[6] + 1.5 * iqr || x < s[2] - 1.5 * iqr).length;
    assert.ok(count >= 1, "the big session is flagged");
    return { iqr, high: s[6] + 1.5 * iqr, count };
  },
  "stat.skew": ({ mean, median }) => ({ gap: mean - median }),
  "stat.conditional": ({ mobile, desktop, cm, cd }) => ({ p: (100 * (cm + cd)) / (mobile + desktop), pm: (100 * cm) / mobile, mc: (100 * cm) / (cm + cd) }),
  "stat.independence": ({ total, a, b, both }) => {
    const independent = Math.abs(both / a - b / total) < 0.005;
    assert.ok(independent || both / a > 1.5 * (b / total), "clearly one case or the other");
    return { pb: (100 * b) / total, pba: (100 * both) / a, choice: independent ? 0 : 1 };
  },
  "stat.binomial": ({ n, p, k }) => ({ exact: 100 * iBinom(k, n, p), atLeast: 100 * (1 - iBinom(0, n, p)) }),
  "stat.binomial-spread": ({ n, p, k }) => {
    let cdf = 0;
    for (let i = 0; i <= k; i++) cdf += iBinom(i, n, p);
    return { mean: n * p, sd: Math.sqrt(n * p * (1 - p)), cdf: 100 * cdf };
  },
  "stat.normal": ({ mu, sigma, x }) => ({ z: (x - mu) / sigma, below: 100 * iPhi((x - mu) / sigma) }),
  "stat.normal-range": ({ mu, sigma, k }) => ({ low: mu - k * sigma, high: mu + k * sigma, share: 100 * (iPhi(k) - iPhi(-k)) }),
  "stat.bias": ({ shareSubs, satSubs, satOthers }) => ({ survey: satSubs, all: (shareSubs * satSubs + (100 - shareSubs) * satOthers) / 100 }),
  "stat.lln": ({ p, at }) => {
    assert.ok(Math.abs(at[0] - 100 * p) >= 2 * Math.abs(at[2] - 100 * p) && Math.abs(at[2] - 100 * p) < 1.5, "after 5,000 visitors the rate is close");
    return { gap20: Math.abs(at[0] - 100 * p), gap5000: Math.abs(at[2] - 100 * p) };
  },
  "stat.se": ({ n, k }) => {
    const p = k / n;
    return { p: (100 * k) / n, se: 100 * Math.sqrt((p * (1 - p)) / n), se4: 100 * Math.sqrt((p * (1 - p)) / (4 * n)) };
  },
  "stat.se-mean": ({ n, s }) => ({ se: s / Math.sqrt(n) }),
  "exec.market-size": ({ homes, buy, spend, online, wood, revenue }) => {
    const market = homes * (buy / 100) * spend, reach = market * (online / 100) * (wood / 100);
    assert.ok(revenue > 0 && revenue < reach / 4);
    return { market, reach, share: 100 / (reach / revenue) };
  },
  "exec.market-one": ({ reach, basket, conversion, now }) => {
    const orders = reach / 100 / basket, visits = orders / (conversion / 100);
    assert.ok(Math.abs(orders - Math.round(orders)) < 1e-6 && Math.abs(visits - Math.round(visits)) < 1e-6, "whole orders and visits");
    assert.ok(visits / 12 / now > 2, "far above today");
    return { orders, visits, times: visits / 12 / now };
  },
  "exec.market-range": ({ low, middle, high }) => {
    const ratio = high.map((h, i) => h / low[i]), order = [...ratio].sort((a, b) => b - a);
    assert.ok(order[0] > 1.5 * order[1], "one guess is clearly the least sure");
    return { middle: middle[0] * middle[1] * middle[2], low: low[0] * low[1] * low[2], choice: ratio.indexOf(order[0]) };
  },
  "stat.interviews-enough": ({ share, n, more }) => {
    let none = 100, later = 100;
    for (let k = 1; k <= more; k++) { if (k <= n) none *= (100 - share) / 100; later *= (100 - share) / 100; }
    return { none, seen: 100 - none, more: 100 - later };
  },
  "stat.interviews-people": ({ n, first, second, third }) => {
    const best = Math.max(first.people, second.people), loud = first.times > second.times ? first : second;
    assert.ok(first.people !== second.people && third.people < best && loud.people < best && best < n, "the problem said most often touches fewer people");
    return { first: (first.people / n) * 100, second: (second.people / n) * 100, choice: first.people === best ? 0 : 1 };
  },
  "stat.interviews-repair": ({ n, small, large }) => {
    const colour = (small.visitors / n) * small.stuck, form = (large.visitors / n) * large.stuck;
    assert.ok(large.stuck > small.stuck && Math.abs(colour - form) > 0.1 * Math.max(colour, form), "a clear difference");
    return { colour, form, choice: colour > form ? 0 : 1 };
  },
  "acq.bid-target": ({ margin, keep, order }) => {
    const free = (order / 100) * margin - (order / 100) * keep;
    assert.ok(free > 0);
    return { zero: order / ((order / 100) * margin), most: free, target: order / free };
  },
  "acq.bid-lower": ({ margin, spend, revenue, spend2, revenue2 }) => {
    const left = (s, v) => v - v * (1 - margin / 100) - s, strict = left(spend, revenue), lower = left(spend2, revenue2);
    assert.ok(spend2 > spend && revenue / spend > revenue2 / spend2, "the lower target has a lower ROAS");
    assert.ok(Math.abs(lower - strict) >= 100, "a clear difference");
    return { strict, lower, next: (revenue2 - revenue) / (spend2 - spend), choice: lower > strict ? 1 : 0 };
  },
  "acq.bid-brand": ({ margin, spend, revenue, name, nameRevenue }) => {
    const all = (revenue + nameRevenue) / (spend + name), left = revenue - revenue * (1 - margin / 100) - spend;
    assert.ok(all * margin > 100, "the report always looks good");
    assert.ok(Math.abs(left) > 0.09 * spend, "a clear sign");
    return { all, others: revenue / spend, left, choice: left > 0 ? 0 : 1 };
  },
  "exec.launch-net": ({ sold, share, leaves, old }) => {
    const taken = sold / (100 / share), before = sold * old * (share / 100), net = sold * leaves - before;
    assert.ok(old > leaves && Math.abs(net) > sold, "a clear sign");
    return { taken: Math.round(taken), gross: sold * leaves, net, choice: net > 0 ? 0 : 1 };
  },
  "exec.launch-first": ({ visitors, paid, later, made, cost }) => {
    const sold = ((paid / visitors) * later) / 2;
    assert.ok(made > sold);
    return { rate: (paid / visitors) * 100, sold: Math.round(sold), left: made - Math.round(sold), asleep: (made - Math.round(sold)) * cost };
  },
  "exec.launch-pay": ({ once, first, later }) => {
    let months = 1, till = first - once, year = till;
    while (till < 0) { months += 1; till += later; }
    for (let m = 2; m <= 12; m += 1) year += later;
    assert.ok(Math.abs(year) >= 400, "a clear sign");
    return { months, year, choice: year > 0 ? 0 : 1 };
  },
  "fin.price-floor": ({ product, parcel, adverts, want, asked }) => {
    const cost = product + parcel + adverts;
    return { floor: cost + cost / 5, price: (cost + want) * 1.2, left: asked - asked / 6 - cost };
  },
  "fin.price-three": ({ prices, cost, orders }) => {
    const left = prices.map((p, i) => orders[i] * p - orders[i] * cost), top = Math.max(...left);
    assert.ok(orders[0] > orders[1] && orders[1] > orders[2], "a higher price has fewer orders");
    assert.equal(left.filter((x) => x > 0.93 * top).length, 1, "a clear best price");
    return { low: left[0], middle: left[1], high: left[2], choice: left.indexOf(top) };
  },
  "fin.price-pack": ({ orders, lamp, bulb, off, n1, n2 }) => {
    const before = orders * lamp + n1 * bulb, after = orders * lamp + n2 * bulb - n2 * off;
    let needed = 0;
    while (needed * (bulb - off) < n1 * bulb) needed += 1;
    assert.ok(n2 > n1 && n2 < orders);
    return { before, after, needed, choice: after > before ? 0 : 1 };
  },
  "acq.social-seen": ({ followers, one, two }) => {
    const [a, b] = [one, two].map(([seen, did]) => (did / seen) * 100);
    assert.ok((one[1] > two[1]) !== (a > b), "the most reactions are never on the best post");
    return { part: (one[0] / followers) * 100, one: a, two: b, choice: a > b ? 0 : 1 };
  },
  "acq.social-cost": ({ posts, hours, hour, orders, leaves }) => {
    const cost = posts * hours * hour;
    return { cost, each: cost / orders, left: orders * leaves - cost, choice: orders * leaves > cost ? 0 : 1 };
  },
  "acq.social-keep": ({ rows }) => {
    const [video, photo, guide] = rows.map(([posts, hours, visits]) => visits / posts / hours).map(Math.round);
    return { video, photo, guide, choice: [video, photo, guide].indexOf(Math.max(video, photo, guide)) };
  },
  "cust.inbox-spam": ({ seen, complaints }) => {
    const perThousand = complaints / (seen / 1000);
    return { rate: perThousand / 10, most: seen / 1000, choice: perThousand < 1 ? 0 : perThousand < 3 ? 1 : 2 };
  },
  "cust.inbox-where": ({ sizes, clicks }) => {
    const rate = (k) => clicks[k] / sizes[k], order = [0, 1, 2].sort((a, b) => rate(a) - rate(b)), ill = order[0];
    assert.equal(rate(order[1]), rate(order[2]), "the two others are the same");
    return { all: (100 * (clicks[0] + clicks[1] + clicks[2])) / (sizes[0] + sizes[1] + sizes[2]), low: 100 * rate(ill), missing: Math.round(sizes[ill] * (rate(order[1]) - rate(ill))), choice: ill };
  },
  "cust.inbox-silent": ({ active, silent, goodSpam, badSpam, orders, leaves }) => {
    const before = (goodSpam + badSpam) / ((active + silent) / 100);
    assert.ok(before > 0.3 || before < 0.1, "never close to the limit");
    return { before, after: goodSpam / (active / 100), lost: orders * leaves, choice: before > 0.3 ? 0 : 1 };
  },
  "exec.incident-cost": ({ minutes, hour, back, leaves, ads }) => {
    const missed = Math.round((minutes * hour) / 60), lost = missed - Math.round((missed * back) / 100);
    return { missed, lost, cost: lost * leaves + (ads * minutes) / 60 };
  },
  "exec.incident-minutes": ({ promise, each }) => {
    const allowed = 43200 - (43200 * promise) / 100, stopped = each.reduce((a, b) => a + b);
    return { allowed, real: ((43200 - stopped) / 43200) * 100, choice: stopped <= allowed ? 0 : 1 };
  },
  "exec.incident-clock": ({ blind, repair, per, saved }) => {
    assert.equal(saved, Math.max(blind - 5, repair - 10), "the better action saves the most");
    return { blind, repair, orders: Math.round((saved / 60) * per), choice: blind - 5 > repair - 10 ? 0 : 1 };
  },
  "bud.balance": ({ bank, stock, machines, clients, suppliers, loan, event }) => {
    // Each event, written in both lists: [owned, owed].
    const moves = [[-1000 + 1000, 0], [1000, 1000], [1000 - 500, 0], [-1000, 0]][event], change = moves[0] - moves[1];
    return { own: bank + stock + machines + clients, owe: suppliers + loan, equity: bank + stock + machines + clients - suppliers - loan, choice: change === 0 ? 0 : change > 0 ? 1 : 2 };
  },
  "bud.where-cash": ({ profit, wear, stock, clients, suppliers, machine, loan }) => {
    const activity = [profit, wear, -stock, -clients, suppliers].reduce((a, b) => a + b);
    return { activity, change: activity - machine + loan };
  },
  "bud.burn-rate": ({ out, in: received, cash, loan, less }) => {
    let months = 0, left = cash;
    while (left > 0) { left += received - out; months += 1; }
    assert.equal(left, 0, "a whole number of months");
    return { burn: out - received, runway: months, longer: cash / (out - less - received), choice: months > loan ? 0 : 1 };
  },
  "exec.flow-time": ({ done, open, limit, late }) => {
    assert.ok(limit < open && limit >= done);
    return { now: open / done, less: limit / done, more: open / done + late / done };
  },
  "exec.flow-wait": ({ work, wait }) => {
    const all = [...work, ...wait].reduce((a, b) => a + b), longest = Math.max(...wait);
    assert.equal(wait.filter((x) => x > longest - 3).length, 1, "one wait is clearly the longest");
    return { all, share: (work.reduce((a, b) => a + b) / all) * 100, after: all - longest + 2, choice: wait.indexOf(longest) };
  },
  "exec.flow-date": ({ weeks, left, late }) => {
    const mean = (list) => list.reduce((a, b) => a + b) / list.length, slow = mean([...weeks].sort((a, b) => a - b).slice(0, 4));
    assert.ok(left / mean(weeks) < late, "at the usual pace, the date holds");
    return { usual: left / mean(weeks), bad: left / slow, choice: left / slow <= late ? 0 : 1 };
  },
  "acq.local-count": ({ seen, routes, came, buys, leaves }) => ({ share: (routes / seen) * 100, visits: Math.round(routes * came / 100), left: Math.round(routes * came * buys / 10000) * leaves }),
  "acq.local-stars": ({ reviews, sum, goal, month }) => {
    let needed = 0;
    while ((sum + 5 * needed) / (reviews + needed) < goal - 1e-9) needed += 1;
    return { needed, months: needed / month, angry: (sum + 1) / (reviews + 1) };
  },
  "acq.local-reach": ({ a, b }) => ({ click: b[0] / b[1], near: a[0] / a[2], wide: b[0] / b[2], choice: a[0] / a[2] < b[0] / b[2] ? 0 : 1 }),
  "acq.image-cost": ({ day, rights, shot, tool, hours, hour, made }) => {
    const photo = day / shot + rights / shot, total = hour * hours + tool;
    return { photo, total, ai: total / made, choice: photo < total / made ? 0 : 1 };
  },
  "acq.image-rights": ({ rows, extend, fee, each }) => {
    const ready = rows.filter((x) => /posters/.test(x.use) && x.until >= 2027).length, missing = rows.length - ready;
    assert.equal(rows.length, 5);
    assert.ok(missing >= 2 && ready >= 1);
    return { ready, extend: extend * missing, fresh: each * missing + fee, choice: extend * missing < each * missing + fee ? 0 : 1 };
  },
  "acq.image-true": ({ n1, r1, n2, r2, cost, leaves }) => {
    const left = (n, rate) => n * leaves - n * (rate / 100) * (leaves + cost);
    assert.ok(n2 > n1 && r2 > r1);
    return { kept: Math.round(n2 * (1 - r2 / 100)), photo: left(n1, r1), ai: left(n2, r2), choice: 1 };
  },
  "cust.return-cost": ({ orders, rate, leaves, out, label, work, lost }) => {
    const back = orders / (100 / rate), each = [out, label, work, lost].reduce((a, b) => a + b), left = orders * leaves - back * (leaves + each);
    assert.ok(left > 0);
    return { back: Math.round(back), each, left, per: left / orders };
  },
  "cust.return-why": ({ soldA, backA, costA, soldB, backB, costB }) => {
    assert.ok(backB / soldB > backA / soldA, "the rug always has the highest share");
    return { rateA: (100 * backA) / soldA, rateB: (100 * backB) / soldB, costA: backA * costA, costB: backB * costB, choice: backA * costA > backB * costB ? 0 : 1 };
  },
  "cust.return-free": ({ n1, r1, c1, n2, r2, c2, leaves }) => {
    const left = (n, rate, cost) => n * leaves - n * (rate / 100) * (leaves + cost), free = left(n1, r1, c1), paid = left(n2, r2, c2);
    assert.ok(n1 > n2 && r1 > r2 && Math.abs(free - paid) > 0.04 * free, "a clear difference");
    return { kept: Math.round(n1 * (1 - r1 / 100)), free, paid, choice: free > paid ? 0 : 1 };
  },
  "cust.help-cost": ({ orders, messages, minutes, hour }) => ({ per: Math.round(messages / (orders / 100)), each: (hour / 60) * minutes, order: ((hour / 60) * minutes * messages) / orders }),
  "cust.help-reasons": ({ parcel, m1, other, broken, m3 }) => {
    assert.ok(parcel > other && parcel > broken && other * 6 < Math.max(parcel * m1, broken * m3), "the middle line is never the answer");
    return { share: (parcel / (parcel + other + broken)) * 100, parcel: parcel / (60 / m1), broken: broken / (60 / m3), choice: parcel * m1 > broken * m3 ? 0 : 1 };
  },
  "cust.help-bot": ({ messages, person, solved, wrong, worth }) => {
    const alone = (messages / 100) * solved, before = messages * person, pay = before - alone * person + messages / 10, lost = (alone / 100) * wrong * worth;
    assert.ok(pay < before, "the invoice is always lower");
    return { before, pay, lost, choice: pay + lost < before ? 0 : 1 };
  },
  "ana.tool-gap": ({ orders, phone, seen, shown }) => ({ site: orders - phone, share: (seen / (orders - phone)) * 100, real: Math.round((shown * (orders - phone)) / seen) }),
  "ana.tool-sum": ({ search, social, email, till, spend }) => {
    const sum = search + social + email;
    assert.ok(sum > till && Math.max(search, social, email) < till);
    return { sum, extra: sum - till, claimed: spend / sum, real: spend / till };
  },
  "ana.tool-drop": ({ till1, seen1, till2, seen2 }) => {
    const share1 = seen1 / till1, share2 = seen2 / till2, steady = Math.abs(share1 - share2) < 0.02;
    assert.ok(seen2 < 0.87 * seen1, "the tool always shows a fall");
    assert.equal(steady, till2 < 0.9 * till1);
    return { seen: (seen2 / seen1) * 100 - 100, till: (till2 / till1) * 100 - 100, share: share2 * 100, choice: steady ? 1 : 0 };
  },
  "cust.trial-cost": ({ started, customers, cost, worth }) => {
    assert.ok(started * cost < customers * worth);
    return { rate: (customers / started) * 100, each: (started * cost) / customers, left: customers * worth - started * cost, most: (customers * worth) / started };
  },
  "cust.trial-card": ({ visitors, s1, p1, k1, s2, p2, k2 }) => {
    const walk = (...shares) => Math.round(shares.reduce((n, s) => n * (s / 100), visitors)), mail = walk(s1, p1, k1), card = walk(s2, p2, k2);
    assert.ok(walk(s2, p2) > walk(s1, p1) && Math.abs(mail - card) > 0.1 * Math.max(mail, card), "the first payment always says: the card");
    return { once: walk(s2, p2), mail, card, choice: mail > card ? 0 : 1 };
  },
  "cust.free-version": ({ people, cost, share, price }) => {
    const income = people * (share / 100) * price, all = people * cost;
    assert.equal((income > all), share > (cost / price) * 100);
    return { income, cost: all, left: income - all, zero: (cost / price) * 100 };
  },
  "exec.hiring-cost": ({ salary, charges, start, learn }) => {
    // Month by month: what is paid, and how much work is done.
    let year = start, useful = 0;
    for (let m = 1; m <= 12; m += 1) { year += salary + (salary / 100) * charges; useful += m <= learn ? 0.5 : 1; }
    return { month: salary + (salary / 100) * charges, year, useful, each: year / useful };
  },
  "exec.hiring-score": ({ weights, a, b }) => {
    const total = (s) => weights.flatMap((w, i) => Array(w).fill(s[i])).reduce((x, y) => x + y, 0), sum = (s) => s.reduce((x, y) => x + y, 0);
    assert.ok(Math.abs(total(a) - total(b)) >= 4 && (total(a) > total(b)) === (sum(a) <= sum(b)), "clear, and the weights matter");
    return { a: total(a), b: total(b), choice: total(a) > total(b) ? 0 : 1 };
  },
  "exec.hiring-worth": ({ cost, left, careful, hopeful }) => {
    let need = 0; while (need * left < cost) need += 1;
    const low = careful * left - cost, high = hopeful * left - cost;
    assert.ok(high > low && Math.min(Math.abs(low), Math.abs(high)) > cost * 0.1, "two different guesses, two clear signs");
    return { need, low, high, choice: low > 0 ? 0 : high > 0 ? 1 : 2 };
  },
  "exec.benchmark-share": ({ market, own, market2, own2 }) => {
    const before = own / (market / 100), after = own2 / (market2 / 100);
    assert.ok(Math.abs(after / before - 1) > 0.03, "a clear difference");
    return { up: (own2 / own) * 100 - 100, all: (market2 / market) * 100 - 100, before, after, choice: after > before ? 0 : 1 };
  },
  "exec.benchmark-mix": ({ phone, theirs, p, d, sp, sd }) => {
    // One thousand visits, counted one group after the other.
    const rate = (mobile, a, b) => (mobile * 10 * a + (1000 - mobile * 10) * b) / 1000;
    const ours = rate(phone, p, d), sector = rate(theirs, sp, sd), same = rate(phone, sp, sd);
    assert.ok(sector > ours + 0.1 && Math.abs(ours - same) > 0.1 && p > sp === d > sd, "the totals look bad, and the answer is clear");
    return { ours, sector, same, choice: same < ours ? 0 : 1 };
  },
  "exec.benchmark-gap": ({ visits, conv, theirs, left, back, others, cost }) => {
    const orders = visits * (conv / 100), goal = visits * ((conv + theirs) / 200);
    const sentBack = orders * (back / 100), goalBack = orders * ((back + others) / 200);
    const a = (goal - orders) * left, b = (sentBack - goalBack) * cost;
    assert.ok(Math.abs(a - b) > 0.2 * Math.max(a, b), "a clear difference");
    return { orders, a, b, choice: b < a ? 0 : 1 };
  },
  "exec.agency-fee": ({ part, fixed, spend }) => {
    const same = fixed / (part / 100);
    assert.ok(Math.abs(spend / same - 1) > 0.2, "a clear difference");
    return { now: spend * (part / 100), same, choice: spend < same ? 0 : 1 };
  },
  "exec.agency-inside": ({ hour, salary, useful, need }) => {
    let limit = 1;
    while (hour * limit <= salary) limit += 1;
    assert.ok(need <= useful && Math.abs(need / limit - 1) > 0.2, "one person is enough, and the difference is clear");
    return { agency: hour * need, inside: salary / useful, limit, choice: need < limit ? 0 : 1 };
  },
  "exec.agency-leave": ({ setup, fee, other, tried, chance }) => {
    // Month by month: those after the notice are paid only if the shop goes on.
    let stop = setup, likely = setup, fixed = 0;
    for (let month = 1; month <= 12; month += 1) {
      fixed += other;
      if (month <= tried + 1) stop += fee;
      likely += month <= tried + 1 ? fee : (fee * (100 - chance)) / 100;
    }
    assert.ok(Math.abs(likely / fixed - 1) > 0.07, "a clear difference");
    return { stop, fixed, likely, choice: likely < fixed ? 0 : 1 };
  },
  "acq.resale-place": ({ price, part, cost, ads, month }) => {
    const left = price * (1 - part / 100) - cost;
    let needed = 0, paid = 0;
    while (paid < month) { needed += 1; paid += left; }
    assert.ok(Math.abs((price * part) / 100 - ads) >= 3, "a clear difference");
    return { fee: price - cost - left, left, needed, choice: price - cost - ads < left ? 0 : 1 };
  },
  "acq.resale-shop": ({ shown, part, cost }) => {
    const net = (shown * 100) / 120, paid = net - net * (part / 100);
    assert.ok(Math.abs(paid - cost) >= 3, "a clear difference");
    return { net, paid, left: paid - cost, choice: paid > cost ? 0 : 1 };
  },
  "acq.resale-moved": ({ sales, left, own, month, moved }) => {
    // Customer by customer: the first ones would have bought on our site.
    const gone = (sales * moved) / 100;
    assert.ok(Number.isInteger(gone));
    let gain = -month;
    for (let i = 0; i < sales; i += 1) gain += i < gone ? left - own : left;
    const limit = (100 * (left - month / sales)) / own;
    assert.ok(Math.abs(limit - moved) > 5 && own > left, "a clear difference");
    return { lost: gone * own, gain, limit, choice: moved < limit ? 0 : 1 };
  },
  "acq.reach-people": ({ budget, cpm, people, heavy }) => {
    const shown = (1000 * budget) / cpm;
    assert.ok(Number.isInteger(people) && (shown - (people / 10) * heavy) / (0.9 * people) >= 1, "everybody reached saw it at least once");
    return { shown, often: shown / people, heavy: (100 * heavy * people) / 10 / shown };
  },
  "acq.reach-two": ({ town, a, b, again }) => {
    // Those who are missed by both are the others.
    const missed = town * (1 - a / 100) * (1 - b / 100), added = Math.round(town - missed - (town * a) / 100);
    assert.ok(Math.abs(added - again) > 0.2 * added, "a clear difference");
    return { both: 100 - (100 * missed) / town, added, choice: added > again ? 0 : 1 };
  },
  "acq.reach-known": ({ adults, before, after, other, otherAfter, asked, margin }) => {
    const effect = after - before - (otherAfter - other), wave = (p) => ((p / 100) * (1 - p / 100)) / asked;
    const error = Math.sqrt(wave(before) + wave(after) + wave(other) + wave(otherAfter));
    assert.ok(Math.abs(margin - 196 * error) < 0.006 && (effect > 1.3 * margin || effect < 0.7 * margin), "clearly one case or the other");
    return { rise: after - before, effect, people: (adults * effect) / 100, choice: effect > margin ? 0 : 1 };
  },
  "stat.alarm-count": ({ all, rate, finds, wrong }) => {
    const caught = all * (rate / 100) * (finds / 100), falseOnes = all * (1 - rate / 100) * (wrong / 100);
    // Bayes' theorem, without counting anybody.
    const p = rate / 100, right = (p * finds) / (p * finds + (1 - p) * wrong);
    assert.ok(right < 0.5 && Math.abs(caught - Math.round(caught)) < 1e-6 && Math.abs(falseOnes - Math.round(falseOnes)) < 1e-6);
    return { caught: Math.round(caught), falseOnes: Math.round(falseOnes), right: 100 * right };
  },
  "stat.alarm-cost": ({ all, bad, check, loss, a, b }) => {
    const cost = ({ finds, wrong }) => (bad * finds * check + (all - bad) * wrong * check + bad * (100 - finds) * loss) / 100;
    assert.ok(Math.abs(cost(a) - cost(b)) > 0.03 * cost(a), "a clear difference");
    return { a: cost(a), b: cost(b), choice: cost(a) < cost(b) ? 0 : 1 };
  },
  "stat.alarm-place": ({ finds, wrong, a, b }) => {
    const right = (rate) => (100 * rate * finds) / (rate * finds + (100 - rate) * wrong), ok = [a, b].map((x) => right(x) >= 80);
    assert.ok(!(ok[0] && ok[1]));
    return { a: right(a), b: right(b), choice: ok[0] ? 0 : ok[1] ? 1 : 2 };
  },
  "stat.survey-score": ({ sent, high, middle, low }) => {
    const answers = high + middle + low;
    assert.ok(answers < sent && middle > 0);
    return { rate: (100 * answers) / sent, low: (100 * low) / answers, score: (100 * (high - low)) / answers };
  },
  "stat.survey-silent": ({ loyal, once, a, b, high, low }) => {
    const average = (m, n) => high + ((low - high) * n) / (m + n);
    assert.ok(a / loyal > 3 * (b / once) && average(a, b) - average(loyal, once) > 5, "clearly too good");
    return { heard: average(a, b), all: average(loyal, once) };
  },
  "stat.survey-change": ({ n, p, d, last, before }) => {
    // Each answer is worth +100, 0 or −100: the usual margin of an average.
    const mean = p - d, variance = (p * (100 - mean) ** 2 + d * (100 + mean) ** 2 + (100 - p - d) * mean ** 2) / 100;
    const margin = 1.96 * Math.sqrt(variance / n), both = Math.sqrt(margin ** 2 + before ** 2), size = Math.abs(mean - last);
    assert.ok(size > 1.3 * both || size < 0.8 * both, "clearly one case or the other");
    assert.ok(last > -100 && last < 100);
    return { margin, both };
  },
  "stat.ci": ({ n, k }) => {
    const p = k / n, m = 1.96 * Math.sqrt((p * (1 - p)) / n);
    assert.ok(k >= 10 && n - k >= 10, "conditions of the normal approximation hold");
    return { margin: 100 * m, low: 100 * (p - m), high: 100 * (p + m) };
  },
  "stat.ci-mean": ({ n, s, m }) => {
    assert.ok(n >= 30);
    return { low: m - (1.96 * s) / Math.sqrt(n), high: m + (1.96 * s) / Math.sqrt(n) };
  },
  "stat.n": ({ p, mPts }) => {
    // Smallest n whose margin is at most the target.
    let n = 1;
    while (1.96 * Math.sqrt((p * (1 - p)) / n) > mPts / 100 + 1e-12) n++;
    let n2 = n;
    while (1.96 * Math.sqrt((p * (1 - p)) / n2) > mPts / 200 + 1e-12) n2++;
    return { n, n2 };
  },
  "stat.correlation": ({ sx, sy, cov }) => ({ r: cov / (sx * sy) }),
  "stat.selection": ({ spendApp, spendOthers }) => ({ diff: spendApp - spendOthers, ratio: spendApp / spendOthers }),
  "sheet.stats-spread": ({ xs }) => {
    const m = iMean(xs);
    return { B11: m, ...Object.fromEntries(xs.map((x, i) => ["C" + (i + 2), (x - m) ** 2])), B12: iVar(xs, true), B13: Math.sqrt(iVar(xs, true)), B14: Math.max(...xs) - Math.min(...xs) };
  },
  "sheet.stats-compare": ({ target, a, b }) => ({
    B11: iMean(a), C11: iMean(b), B12: Math.min(...a), C12: Math.min(...b), B13: Math.max(...a), C13: Math.max(...b),
    ...Object.fromEntries(a.map((v, i) => ["D" + (i + 3), v < target ? 1 : 0])),
    D11: a.filter((v) => v < target).length,
  }),
  // Summit phase 4, slice 2 — Marketing Experimentation
  "exp.unit": ({ users, sessions, right, options }) => ({ spu: sessions / users, choice: options.indexOf(right) }),
  "exp.allocation": ({ daily, share, days }) => ({ treat: Math.round((daily * days * share) / 100), control: daily * days - Math.round((daily * days * share) / 100) }),
  "exp.lift": ({ k1, n1, k2, n2 }) => ({ a: (100 * k1) / n1, b: (100 * k2) / n2, abs: 100 * (k2 / n2 - k1 / n1), rel: 100 * ((k2 * n1) / (n2 * k1) - 1) }),
  "exp.guardrail": ({ conv1, conv2, ret1, ret2, limit }) => ({ conv: conv2 - conv1, ret: ret2 - ret1, choice: ret2 - ret1 > limit ? 1 : 0 }),
  "exp.mde": ({ p, n }) => {
    const mde = 2.8016 * Math.sqrt((2 * p * (1 - p)) / n);
    return { mde: 100 * mde, rel: (100 * mde) / p, choice: 0.05 * p >= mde ? 0 : 1 };
  },
  "exp.duration": ({ need, daily }) => {
    let days = 0;
    while (days * daily < 2 * need) days++;
    return { days, weeks: 7 * Math.ceil(days / 7) };
  },
  "exp.pvalues": ({ ps }) => ({ sig: ps.filter((p) => p < 0.05).length }),
  "exp.false-positives": ({ k, a }) => {
    let none = 1;
    for (let i = 0; i < k; i++) none *= 1 - a;
    return { expected: k * a, atLeast: 100 * (1 - none) };
  },
  "exp.ztest": ({ k1, k2, n }) => {
    const p = (k1 + k2) / (2 * n), se = Math.sqrt((p * (1 - p) * 2) / n), z = (k2 - k1) / n / se;
    return { pooled: 100 * p, se: 100 * se, z, choice: Math.abs(z) > 1.96 ? 0 : 1 };
  },
  "exp.newcombe": ({ k1, n1, k2, n2 }) => {
    const [l1, u1] = iWilson(k1, n1), [l2, u2] = iWilson(k2, n2), p1 = k1 / n1, p2 = k2 / n2, d = p2 - p1;
    const low = d - Math.sqrt((p2 - l2) ** 2 + (u1 - p1) ** 2), high = d + Math.sqrt((u2 - p2) ** 2 + (p1 - l1) ** 2);
    return { low: 100 * low, high: 100 * high, choice: low <= 0 && high >= 0 ? 0 : 1 };
  },
  "exp.n": ({ p1, relLift }) => {
    // The lesson's closed-form formula, rewritten; and a sanity check that
    // its n reaches 80% power (one-tail approximation) while n − 2 does not.
    const p2 = p1 * (1 + relLift / 100), pb = (p1 + p2) / 2;
    const n = Math.ceil((1.96 * Math.sqrt(2 * pb * (1 - pb)) + 0.8416 * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p2 - p1) ** 2 - 1e-9);
    const power = (m) => iPhi((Math.abs(p2 - p1) - 1.96 * Math.sqrt((2 * pb * (1 - pb)) / m)) / Math.sqrt((p1 * (1 - p1) + p2 * (1 - p2)) / m));
    assert.ok(power(n) >= 0.7999 && power(n - 2) < 0.8);
    return { n };
  },
  "exp.power-read": ({ tests, power }) => ({ hits: tests * power, misses: tests * (1 - power) }),
  "exp.fisher": ({ k1, n1, k2, n2, shown }) => {
    const N = n1 + n2, c = k1 + k2;
    // Exact hypergeometric probabilities by direct products, compared with the shown table.
    for (const [x, q] of shown) assert.ok(Math.abs((iChoose(n2, x) * iChoose(n1, c - x)) / iChoose(N, c) - q) < 1e-6);
    const obs = shown.find(([x]) => x === k2)[1];
    return { obs, p: shown.filter(([, q]) => q <= obs).reduce((t, [, q]) => t + q, 0) };
  },
  "exp.which-test": ({ cells }) => ({ min: Math.min(...cells), choice: cells.every((x) => x >= 10) ? 0 : 1 }),
  "exp.value": ({ visitors, low, mid, high, value, cost }) => {
    const g = (l) => visitors * 12 * (l / 100) * value;
    return { gLow: g(low), gMid: g(mid), gHigh: g(high), net: g(mid) - cost };
  },
  "exp.small-win": ({ k1, k2, n, value, cost, monthly }) => {
    const gain = monthly * 12 * ((k2 - k1) / n) * value;
    return { rel: 100 * (k2 / k1 - 1), sig: Math.abs(iZ(k1, n, k2, n)) > 1.96 ? 0 : 1, gain, worth: gain > cost ? 0 : 1 };
  },
  "exp.multiple": ({ k, a }) => ({ fwer: 100 * (1 - (1 - a) ** k), bonf: (100 * a) / k }),
  "exp.peek": ({ rates }) => {
    assert.ok(rates[3] > rates[0], "more looks, more false positives");
    return { ratio: rates[3] / 5 };
  },
  "exp.srm": ({ n1, n2 }) => {
    const e = (n1 + n2) / 2, chi2 = ((n1 - e) ** 2 + (n2 - e) ** 2) / e;
    return { chi2, choice: chi2 > 10.83 ? 0 : 1 };
  },
  "exp.novelty": ({ weeks }) => {
    assert.ok(weeks[0] > weeks[3], "the lift fades");
    return { w1: weeks[0], late: (weeks[2] + weeks[3]) / 2 };
  },
  "exp.holdout": ({ exposed, held, ke, kh, aov, spend }) => {
    const inc = ke - (exposed * kh) / held;
    return { inc, rev: inc * aov, iroas: (inc * aov) / spend };
  },
  "exp.incrementality": ({ attributed, incremental, spend, aov }) => ({ share: (100 * incremental) / attributed, roas: (attributed * aov) / spend, iroas: (incremental * aov) / spend }),
  // Summit phase 5 — Advanced Marketing Analytics, Executive Decision-Making
  "ana.attribution": ({ paths, focus }) => {
    let last = 0, linear = 0;
    for (const p of paths) {
      if (p.path[p.path.length - 1] === focus) last += p.n;
      for (const c of p.path) if (c === focus) linear += p.n / p.path.length;
    }
    return { last, linear };
  },
  "ana.overcredit": ({ rows }) => {
    const ratios = rows.map((x) => x.attributed / x.incremental);
    assert.ok(ratios[0] > ratios[1] && ratios[1] > ratios[2], "brand search most over-credited, prospecting least");
    return { r0: ratios[0], r1: ratios[1], r2: ratios[2] };
  },
  "ana.regression": ({ xs, ys, x0 }) => {
    const mx = iMean(xs), my = iMean(ys);
    let sxy = 0, sxx = 0;
    xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; });
    const b = sxy / sxx, a = my - b * mx;
    assert.ok(x0 >= Math.min(...xs) && x0 <= Math.max(...xs), "the prediction stays inside the data");
    return { b, a, pred: a + b * x0 };
  },
  "ana.r2": ({ xs, ys, i }) => {
    const mx = iMean(xs), my = iMean(ys);
    let sxy = 0, sxx = 0, sst = 0;
    xs.forEach((x, k) => { sxy += (x - mx) * (ys[k] - my); sxx += (x - mx) ** 2; sst += (ys[k] - my) ** 2; });
    const b = sxy / sxx, a = my - b * mx;
    const res = ys.map((y, k) => y - (a + b * xs[k]));
    return { r2: 1 - res.reduce((t, e) => t + e * e, 0) / sst, res: res[i] };
  },
  "ana.adstock": ({ spend, lambda }) => {
    const a1 = spend[0], a2 = spend[1] + lambda * a1, a3 = lambda * a2, a4 = lambda * a3;
    return { w2: a2, w3: a3, w4: a4 };
  },
  "ana.saturation": ({ max, half, x1, x2 }) => {
    const f = (x) => (max * x) / (x + half);
    assert.ok((f(x2) - f(x1)) / (x2 - x1) < f(x1) / x1, "the marginal response is below the average");
    return { y1: f(x1), y2: f(x2), marg: (f(x2) - f(x1)) / (x2 - x1) };
  },
  "ana.geo": ({ tPre, cPre, tPost, cPost }) => {
    const expected = (tPre * cPost) / cPre;
    return { naive: 100 * (tPost / tPre - 1), expected, lift: 100 * (tPost / expected - 1) };
  },
  "ana.geo-design": ({ regions, share, weekly }) => ({ test: regions * share, orders: weekly * share }),
  "ana.rfm": ({ c }) => {
    const R = c.recency <= 30 ? 3 : c.recency <= 90 ? 2 : 1, F = c.frequency >= 5 ? 3 : c.frequency >= 2 ? 2 : 1, M = c.monetary >= 400 ? 3 : c.monetary >= 100 ? 2 : 1;
    const seg = F >= 2 && R === 3 ? 0 : F >= 2 ? 1 : R >= 2 ? 2 : 3;
    return { r: R, f: F, m: M, choice: seg };
  },
  "ana.rfm-value": ({ segs, winback, cost }) => {
    const total = segs.reduce((t, x) => t + x.n * x.rev, 0), cust = segs.reduce((t, x) => t + x.n, 0);
    return { custShare: (100 * segs[0].n) / cust, revShare: (100 * segs[0].n * segs[0].rev) / total, net: segs[1].n * (winback * segs[1].rev * 0.35 - cost) };
  },
  "ana.forecast": ({ ys }) => {
    const test = ys.slice(21);
    const naive = test.reduce((t, y) => t + Math.abs(y - ys[20]), 0) / 3;
    const seasonal = test.reduce((t, y, i) => t + Math.abs(y - ys[9 + i]), 0) / 3;
    return { naive, seasonal, choice: seasonal <= naive ? 0 : 1 };
  },
  "ana.leakage": ({ actual, fc }) => ({ mae: actual.reduce((t, a, i) => t + Math.abs(a - fc[i]), 0) / actual.length, mape: (100 * actual.reduce((t, a, i) => t + Math.abs(a - fc[i]) / a, 0)) / actual.length }),
  // Which figures answer each question, written again from the report alone.
  "exec.which": (r) => ({ value: ASKED[r.ask](r) }),
  "exec.asked": (r) => ({ value: ASKED[r.ask](r) }),
  "exec.three": (r) => ({ a: ASKED[r.asks[0]](r), b: ASKED[r.asks[1]](r), c: ASKED[r.asks[2]](r) }),
  "exec.kpi": ({ cash, burn, cac, monthlyContrib }) => ({ runway: cash / burn, payback: cac / monthlyContrib }),
  "exec.missing": ({ rev0, rev1, ads0, ads1 }) => ({ rev: 100 * (rev1 / rev0 - 1), ads: 100 * (ads1 / ads0 - 1), ratio: (rev1 - rev0) / (ads1 - ads0) }),
  "exec.strategies": ({ cash0, fixed, base, firstContrib, floor, plans }) => {
    const out = {};
    let best = 3, bestN = -1;
    plans.forEach((p, i) => {
      const n = Math.round(p.spend / p.cac), cash = cash0 + base + n * firstContrib - p.spend - fixed;
      out["c" + i] = n;
      out["e" + i] = cash;
      if (cash >= floor && n > bestN) (best = i), (bestN = n);
    });
    return { ...out, choice: best };
  },
  "exec.ev": ({ a, b, maxLoss }) => {
    const ev = a.p * a.win + (1 - a.p) * a.lose;
    return { ev, worst: a.lose, choice: -a.lose <= maxLoss && ev > b.sure ? 0 : 1 };
  },
  "exec.tree": ({ outcomes }) => {
    assert.ok(Math.abs(outcomes.reduce((t, o) => t + o.p, 0) - 1) < 1e-9, "probabilities sum to 1");
    return { ev: outcomes.reduce((t, o) => t + o.p * o.op, 0), pLoss: 100 * outcomes.filter((o) => o.op < 0).reduce((t, o) => t + o.p, 0) };
  },
  "exec.headline": ({ plan, actual }) => ({ v: actual - plan, vp: (100 * (actual - plan)) / plan }),
  "exec.chart": ({ a, b, axisMin }) => {
    assert.ok((b - axisMin) / (a - axisMin) > b / a, "the truncated axis exaggerates");
    return { real: 100 * (b / a - 1), looks: (b - axisMin) / (a - axisMin) };
  },
  "exec.quality": ({ p, win, lose }) => ({ ev: p * win + (1 - p) * lose }),
  "exec.voi": ({ p, gain, loss, testCost }) => {
    const now = Math.max(p * gain + (1 - p) * loss, 0), info = p * gain;
    return { now, info, choice: info - now > testCost ? 0 : 1 };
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
  "bud.pnl": ({ revenue, cogs, variable, fixed }) => ["op", revenue - cogs - variable - fixed],
  "bud.pnl-net": ({ op, tax }) => ["net", (op * (100 - tax)) / 100],
  "bud.op-margin": ({ contribution, marketing, fixed }) => ["margin", (100 * (contribution - marketing - fixed)) / contribution],
  "bud.op-leverage": ({ growth }) => ["change", growth],
  "bud.budget-topdown": ({ revenue, share, brand }) => ["paid", (revenue * share * brand) / 10000],
  "bud.forecast-growth": ({ last, g, m }) => ["value", last * (1 + (g * m) / 100)],
  "bud.forecast-cohorts": ({ aov, budget, cac }) => ["revenue", Math.round(budget / cac) * aov],
  "bud.variance": ({ budRev, actRev }) => ["revPct", (100 * (actRev - budRev)) / actRev],
  "bud.marginal": ({ levels, customers, k }) => ["marginal", levels[k] / customers[k]],
  "bud.cash": ({ sales }) => ["receipts", sales],
  "stat.spread": ({ a }) => ["sdA", iVar(a, false)],
  "stat.sample": ({ xs }) => ["sd", Math.sqrt(iVar(xs, false))],
  "stat.conditional": ({ cm, cd }) => ["pm", (100 * cm) / (cm + cd)],
  "stat.binomial": ({ n, p }) => ["atLeast", 100 * n * p],
  "stat.normal": ({ mu, sigma, x }) => ["below", 100 - 100 * iPhi((x - mu) / sigma)],
  "stat.se": ({ n, k }) => ["se4", (100 * Math.sqrt(((k / n) * (1 - k / n)) / n)) / 4],
  "stat.se-mean": ({ n, s }) => ["se", s / n],
  "stat.ci-mean": ({ s, m }) => ["low", m - 1.96 * s],
  "exp.lift": ({ k1, n1, k2, n2 }) => ["rel", 100 * (k2 / n2 - k1 / n1)],
  "exp.false-positives": ({ k, a }) => ["atLeast", 100 * k * a],
  "ana.adstock": () => ["w3", 0],
  "ana.geo": ({ tPre, tPost }) => ["lift", 100 * (tPost / tPre - 1)],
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
        const want = f.type === "choice" ? expected[f.key] : f.decimals === 0 ? expected[f.key] : f.decimals > 2 ? Math.round(expected[f.key] * 10 ** f.decimals) / 10 ** f.decimals : round2(expected[f.key]);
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
  const order = CHAPTERS.flatMap((c) => [...c.lessons, ...(c.missions ?? [])]);
  for (const lesson of LESSONS) {
    assert.ok(order.includes(lesson.id), lesson.id + " listed in a chapter");
    for (const p of lesson.prerequisites) {
      assert.ok(lessonById[p], lesson.id + " prerequisite " + p);
      assert.ok(order.indexOf(p) < order.indexOf(lesson.id), lesson.id + " prerequisite comes first");
    }
    for (const k of lessonSkills(lesson)) assert.ok(skills[k], lesson.id + " unknown skill " + k);
    if (lesson.kind) continue; // workspace and missions: tested on their own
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
    "fin.sheet-first": [[24 * 3, 72], [12 * 2, 24], [72 + 24, 96], [30 * 3, 90], [90 + 24, 114]],
    "fin.sheet-totals": [[80 + 120, 200], [200 / 2, 100]],
    "fin.sheet-lookup": [[3 * 12, 36]],
    "fin.sheet-report": [[(100 * 10 + 900 * 50) / 100, 460], [(460 / 1000) * 100, 46], [(10 + 50) / 2, 30]],
    "fin.sheet-check": [[500 - 420, 80], [4 - 3, 1]],
    "acq.click-value": [[(10 / 400) * 100, 2.5], [40 * 0.025, 1], [1 * 0.5, 0.5], [0.2 * 500, 100], [1 * 20, 20]],
    "acq.creators": [[140 / 2, 70], [100 - 70, 30], [30 * 12, 360], [360 - 18 * 2 - 250, 74]],
    "acq.leads": [[60000 / 6000, 10], [10 / 0.25, 40], [40 / 0.2, 200], [8000 * 0.5 + 10000 * 0.2, 6000]],
    "fin.currency": [[36 / 0.8, 45], [45 - 30, 15], [36 / 0.9, 40], [40 - 30, 10], [45 * 0.9, 40.5]],
    "acq.copy": [[1000 * 0.6, 600], [600 * 0.5, 300], [30 - 6, 24], [(24 / 4000) * 1000, 6]],
    "exec.position": [[5 * (8 - 6), 10], [9 * (3 - 8), -45], [(90 / 200) * 100, 45]],
    "exec.goals": [[3000 - 2000, 1000], [2300 - 2000, 300], [(300 / 1000) * 100, 30], [(6 / 12) * 100, 50], [(6000 * 0.5) / 3, 1000]],
    "cust.referrals": [[1000 * 0.1, 100], [100 * 3, 300], [300 * 0.1, 30], [30 * 20, 600], [30 * 0.5, 15], [600 / 15, 40]],
    "cust.carts": [[100 - (240 / 1000) * 100, 76], [(600 / 1000) * 100, 60], [(300 / 600) * 100, 50], [(240 / 300) * 100, 80]],
    "cust.email": [[10000 - 200, 9800], [(245 / 9800) * 100, 2.5], [49 * 20, 980], [(980 / 9800) * 1000, 100], [(900 / 20000) * 1000, 45], [(300 / 3000) * 1000, 100]],
    "fin.promotions": [[50 - 30, 20], [50 * 0.9 - 30, 15], [300 * 20, 6000], [6000 / 15, 400], [Math.round((400 / 300 - 1) * 100), 33], [Math.round((5 / 20) * 100), 25], [20 - 50 * 0.2, 10]],
    "fin.sheet-dates": [[(Date.UTC(2026, 2, 3) - Date.UTC(2026, 1, 27)) / 86400000, 4], [1 + 3, 4]],
    "fin.sheet-text": [["DE_search_boxes".indexOf("_", 3) + 1, 10], [10 - 4, 6], ["DE_email_boxes".indexOf("_", 3) + 1, 9], [9 - 4, 5]],
    "cust.basics": [[150000 / 3000, 50], [3000 / 2000, 1.5], [150000 / 2000, 75], [50 * 1.5, 75]],
    "cust.retention": [[5100 - 600, 4500], [(4500 / 5000) * 100, 90], [100 - 90, 10], [(5100 / 5000) * 100, 102], [Math.round(0.95 ** 12 * 100), 54], [5 * 12, 60]],
    "cust.cohorts": [[0.15 * 60, 9], [0.1 * 60, 6], [0.08 * 60, 4.8], [60 + 9 + 6 + 4.8, 79.8]],
    "cust.ltv": [[0.8 * 55, 44], [60 + 44, 104], [104 * 0.3, 31.2]],
    "cust.ltv-cac": [[31.2 / 26, 1.2], [18 - 26, -8]],
    "cust.subscription": [[30 * 0.6, 18], [1 / 0.06, 16.67], [18 / 0.06, 300], [18 / 0.05, 360], [(360 / 300 - 1) * 100, 20], [1 / 0.1, 10], [(1 / 0.08 / (1 / 0.1) - 1) * 100, 25]],
    "bud.pnl": [[200000 - 80000, 120000], [120000 - 20000, 100000], [100000 - 40000 - 30000, 30000], [30000 - 5000, 25000], [25000 * 0.75, 18750]],
    "bud.operating": [[200000 * 0.4 - 60000, 20000], [(20000 / 200000) * 100, 10], [220000 * 0.4 - 60000, 28000], [(28000 / 20000 - 1) * 100, 40]],
    "bud.marketing-budget": [[800000 * 0.1, 80000], [2000 * 35 + 8000, 78000], [80000 - 78000, 2000]],
    "bud.revenue-forecast": [[9000 / 30, 300], [300 * 60, 18000], [400 * 0.1 + 300 * 0.15, 85], [85 * 50, 4250], [18000 + 4250, 22250], [(1.03 ** 6 - 1) * 100, 19.41], [3 * 6, 18], [(1.03 * 1.03 - 1) * 100, 6.09]],
    "bud.cost-forecast": [[100000 * 0.5, 50000], [2000 / 800, 2.5], [3 * 3000, 9000], [50000 + 9000 + 15000, 74000], [Math.ceil(4200 / 2000), 3]],
    "bud.variance": [[2000 * 50, 100000], [1900 * 52, 98800], [98800 - 100000, -1200], [(-1200 / 100000) * 100, -1.2], [(1900 - 2000) * 50, -5000], [(52 - 50) * 1900, 3800]],
    "bud.allocation": [[36 / 30, 1.2], [81 / 45, 1.8]],
    "bud.marginal": [[15000 / 520, 28.85], [5000 / 120, 41.67]],
    "bud.scenarios": [[3000 * 50 * 0.4 - 45000, 15000], [3000 * 0.85, 2550], [2550 * 50 * 0.4 - 45000, 6000], [3000 * 1.15, 3450], [3450 * 50 * 0.4 - 45000, 24000]],
    "bud.sensitivity": [[3000 * 50 * 0.4, 60000], [60000 - 20000 - 25000, 15000], [60000 * 0.9, 54000], [54000 - 20000 - 25000, 9000], [22000, 20000 * 1.1], [60000 - 22000 - 25000, 13000], [60000 - 25000, 35000]],
    "exec.market": [[(10 * 5 * 200) / 100, 100], [100 * 0.3, 30], [30e6 / 100, 300000], [300000 / 250, 1200], [1200 / 0.02, 60000]],
    "stat.interviews": [[1 - 0.25, 0.75], [Math.round(1000 * 0.75 ** 5) / 1000, 0.237], [100 - 23.7, 76.3], [Math.round(100 - 100 * 0.75 ** 10), 94]],
    "exec.benchmark": [[(4.4 - 4) / 4 * 100, 10], [(60 - 50) / 50 * 100, 20], [4 / 50 * 100, 8], [Math.round(4.4 / 60 * 1e4) / 100, 7.33], [90 * 1.5 / 100 + 10 * 3.5 / 100, 1.7]],
    "exec.hiring": [[2500 * 1.4, 3500], [12 * 3500 + 4000, 46000], [12 - 4 / 2, 10], [46000 / 10, 4600], [3500 / 25, 140]],
    "exec.launch": [[200 * 18, 3600], [200 * 0.25, 50], [50 * 32, 1600], [3600 - 1600, 2000], [5000 - 2000, 3000], [3000 / 500, 6]],
    "acq.bidding": [[100 / 40, 2.5], [100 / 25, 4], [15000 * 0.4 - 3000, 3000], [21000 * 0.4 - 5000, 3400], [(21000 - 15000) / 2000, 3]],
    "fin.pricing": [[25 * 1.2, 30], [(25 + 15) * 1.2, 48], [60 / 1.2 - 25, 25]],
    "acq.social": [[10 * 3, 30], [30 * 30, 900], [600 / 30, 20], [900 / 40, 22.5], [40 * 25 - 900, 100]],
    "cust.inbox": [[(50 / 20000) * 100, 0.25], [20000 / 1000, 20], [(20000 / 1000) * 3, 60]],
    "exec.incident": [[2 * 10, 20], [20 * 0.6, 12], [12 * 20, 240], [2 * 30, 60], [240 + 60, 300]],
    "bud.balance": [[20000 + 5000 - 3000 + 1000, 23000], [23000 - 30000, -7000], [-7000 + 10000, 3000]],
    "exec.flow": [[20 / 4, 5], [8 / 4, 2], [24 / 4, 6], [24 / 2, 12]],
    "acq.local": [[40 * (4.5 - 4), 20], [20 / 0.5, 40], [150 * 0.6, 90]],
    "acq.images": [[800 + 200, 1000], [1000 / 40, 25], [30 + 6 * 35, 240], [240 / 8, 30]],
    "cust.returns": [[300 * 0.2, 60], [240 * 25, 6000], [60 * 15, 900], [6000 - 900, 5100], [5100 / 300, 17]],
    "cust.help": [[(150 / 1000) * 100, 15], [(24 * 10) / 60, 4], [150 * 4, 600], [60 * 4, 240]],
    "ana.tools": [[660 - 60, 600], [(480 / 600) * 100, 80], [40 / 0.8, 50]],
    "cust.trial": [[(50 / 1000) * 100, 5], [2 / 0.05, 40], [50 * 70 - 1000 * 2, 1500], [(0.1 / 5) * 100, 2]],
    "exec.agency": [[5000 * 0.1, 500], [800 / 0.1, 8000], [600 + 5 * 800, 4600]],
    "acq.resale": [[120 / 1.2, 100], [100 * 0.6, 60], [60 - 35, 25], [50 * 20, 1000], [10 * 45, 450], [1000 - 450, 550]],
    "acq.reach": [[90000 / 30000, 3], [Math.round(100 - 70 * 0.5), 65], [14 - 8, 6], [11 - 9, 2], [6 - 2, 4], [Math.round(50 * 0.7), 35]],
    "stat.alarm": [[50 * 0.8, 40], [950 * 0.02, 19], [Math.round((400 * 100) / 59) / 10, 67.8]],
    "stat.survey": [[(100 * 200) / 2000, 10], [50 - 20, 30], [Math.round(1960 * Math.sqrt((0.5 + 0.2 - 0.09) / 200)) / 10, 10.8]],
    "bud.finance-words": [[200000 - 185000, 15000], [20000 / 5, 4000], [15000 - 4000, 11000], [30000 + 10000 - 8000, 32000], [32000 * 0.25, 8000]],
    "bud.invest": [[1100 + 1210 - 2000, 310], [1100 / 1.1, 1000], [1210 / 1.1 ** 2, 1000], [1000 + 1000 - 2000, 0]],
    "bud.stock": [[6 * 10, 60], [84 - 60, 24], [60 + 24, 84], [(120 - 84) / 6, 6]],
    "bud.cash": [[80000 * 0.8 + 6000, 70000], [40000 + 25000, 65000], [30000 + 70000 - 65000, 35000]],
    "stat.centre": [[50 + 52 + 55 + 58 + 60 + 61 + 64 + 66 + 400, 866], [866 / 9, 96.22], [466 / 8, 58.25]],
    "stat.quantiles": [[1 + 8 * 0.25, 3], [63 - 35, 28]],
    "stat.spread": [[4 + 1 + 0 + 1 + 4, 10], [10 / 5, 2], [Math.sqrt(2), 1.41], [400 + 100 + 0 + 100 + 400, 1000], [1000 / 5, 200], [Math.sqrt(200), 14.14]],
    "stat.sample": [[30 + 42 + 50 + 58 + 66 + 78, 324], [324 / 6, 54], [576 + 144 + 16 + 16 + 144 + 576, 1472], [1472 / 5, 294.4], [Math.sqrt(294.4), 17.16], [Math.sqrt(1472 / 6), 15.66]],
    "stat.outliers": [[70 - 45, 25], [45 - 1.5 * 25, 7.5], [70 + 1.5 * 25, 107.5]],
    "stat.probability": [[(195 / 9000) * 100, 2.17], [(90 / 6000) * 100, 1.5], [(105 / 3000) * 100, 3.5], [(90 / 195) * 100, 46.15]],
    "stat.binomial": [[120 * 0.008 * 0.2097152 * 100, 20.13], [0.8 ** 10 * 100, 10.74], [100 - 10.74, 89.26], [Math.sqrt(1.6), 1.26], [10 * 0.2, 2]],
    "stat.normal": [[(3000 - 4000) / 500, -2], [100 * iPhi(-2), 2.28]],
    "stat.sampling": [[0.3 * 85 + 0.7 * 55, 64], [85 - 64, 21]],
    "stat.standard-error": [[(27 / 900) * 100, 3], [100 * Math.sqrt((0.03 * 0.97) / 900), 0.57], [100 * Math.sqrt((0.03 * 0.97) / 3600), 0.28]],
    "stat.confidence": [[100 * Math.sqrt((0.05 * 0.95) / 1000), 0.69], [1.96 * 0.69, 1.35], [5 - 1.35, 3.65], [5 + 1.35, 6.35]],
    "stat.correlation": [[3200000 / (1000 * 4000), 0.8]],
    "exp.design": [[92000 / 40000, 2.3]],
    "exp.metrics": [[(400 / 10000) * 100, 4], [(450 / 10000) * 100, 4.5], [4.5 - 4, 0.5], [(0.5 / 4) * 100, 12.5]],
    "exp.hypotheses": [[Math.sqrt((2 * 0.05 * 0.95) / 10000), 0.003082], [2.8 * 0.003082 * 100, 0.863], [(0.863 / 5) * 100, 17.26]],
    "exp.significance": [[20 * 0.05, 1], [(1 - 0.95 ** 20) * 100, 64.15]],
    "exp.ztest": [[(445 / 10000) * 100, 4.45], [100 * Math.sqrt((0.0445 * 0.9555 * 2) / 5000), 0.41], [iZ(200, 5000, 245, 5000), 2.18], [2 * (1 - iPhi(iZ(200, 5000, 245, 5000))), 0.029]],
    "exp.power": [[(0.1 + 0.12) / 2, 0.11], [1.96 * Math.sqrt(2 * 0.11 * 0.89), 0.8673], [0.8416 * Math.sqrt(0.09 + 0.1056), 0.3722], [Math.ceil((0.8673 + 0.3722) ** 2 / 0.02 ** 2), 3841]],
    "exp.business": [[200000 * 12 * 0.01 * 30, 720000], [720000 * 0.05, 36000], [720000 * 0.3, 216000], [720000 * 0.55, 396000], [216000 - 80000, 136000], [36000 - 80000, -44000]],
    "exp.peeking": [[(1 - 0.95 ** 10) * 100, 40.13], [5 / 10, 0.5]],
    "exp.srm": [[(600 ** 2 / 50000) * 2, 14.4]],
    "exp.fisher": [[3 + 9, 12], [10 + 11, 21], [0.02997, 0.03]],
    "exp.holdout": [[(600 / 20000) * 100, 3], [100000 * 0.03, 3000], [3300 - 3000, 300], [300 * 60, 18000], [18000 / 20000, 0.9]],
    "ana.attribution": [[200 + 300 + 100, 600], [200 / 2 + 100 / 3, 133.33], [200 / 2 + 300 + 100 / 3, 433.33]],
    "ana.regression": [[300 / 100, 3], [80 - 3 * 10, 50], [50 + 3 * 12, 86]],
    "ana.mmm": [[20 + 0.5 * 20, 30], [0.5 * 30, 15], [0.5 * 15, 7.5]],
    "ana.geo": [[(1200 / 1000 - 1) * 100, 20], [2200 / 2000, 1.1], [1000 * 1.1, 1100], [(1200 / 1100 - 1) * 100, 9.09]],
    "ana.rfm": [[6 >= 5 ? 3 : 2, 3], [60 <= 90 ? 2 : 1, 2]],
    "ana.forecast": [[(10 + 10 + 15) / 3, 11.67], [((10 / 100 + 10 / 120 + 15 / 150) / 3) * 100, 9.44]],
    "exec.question": [[9000 + 3000, 12000], [12000 / 400, 30]],
    "exec.dashboard": [[480000 / 60000, 8], [45 / 9, 5]],
    "exec.allocation": [[3000 - 1000, 2000], [80 < 100 ? 100 : 0, 100]],
    "exec.risk": [[0.5 * 300 + 0.5 * -200, 50], [0.5 * 300, 150], [150 - 50, 100]],
    "exec.reporting": [[186000 - 200000, -14000], [(-14000 / 200000) * 100, -7]],
    "exec.decision": [[0.7 * 200 + 0.3 * -50, 125]],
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
  assert.equal(Object.keys(checks).length, LESSONS.filter((l) => !l.kind).length);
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
    if (lesson.kind) continue;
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

// ---------- Professional mission (Summit phase 3, slice 2) ----------

test("mission QBR: figures recomputed independently, consistent story, never reviewed", async () => {
  const { MISSIONS, STEPS, QBR, PLANS } = await import("./content/mission-qbr.mjs");
  const { itemsFor } = await import("./review.mjs");
  const m = MISSIONS[0];
  assert.equal(lessonById[m.id], m);
  assert.ok(CHAPTERS.find((c) => c.id === m.chapter).missions.includes(m.id));
  for (const p of m.prerequisites) assert.ok(lessonById[p]);
  // Step 1: Q1 income statement.
  const s1 = STEPS["mission.qbr.pnl@1"]().fields;
  assert.deepEqual(s1.map((f) => f.expected), [79800, -8200, -4.32]);
  // Step 2: LTV/CAC per channel; Social below 1.
  const s2 = STEPS["mission.qbr.channels@1"]().fields;
  assert.deepEqual(s2.slice(0, 3).map((f) => f.expected), [round2(46 / 30), round2(38 / 44), round2(52 / 40)]);
  assert.equal(s2[3].options[s2[3].expected], "Social");
  // Step 3: both marginal CACs €50, above each channel's LTV.
  const s3 = STEPS["mission.qbr.margin@1"]().fields;
  assert.deepEqual(s3.slice(0, 2).map((f) => f.expected), [6000 / 120, 8000 / 160]);
  // Step 4: plans, from first principles.
  const op = (lost, mkt) => ((190000 - lost * 70) * 42) / 100 - mkt - 38000;
  assert.deepEqual(STEPS["mission.qbr.plans@1"]().fields.map((f) => f.expected), [1090, op(160, 42000), 600 * 46 + 340 * 38 + 150 * 52 - 38000, 1210, op(40, 48000), 720 * 46 + 340 * 38 + 150 * 52 - 44000]);
  assert.equal(PLANS.A.op, op(0, 50000));
  // The case is built so that no plan meets every objective.
  for (const p of Object.values(PLANS)) assert.ok(p.customers < 1250 * 1.1 || p.op < 0);
  assert.ok(Object.values(PLANS).every((p) => p.marketing <= QBR.target.budgetCap));
  // The model answer quotes the figures the steps compute.
  const text = m.recommendation.modelAnswer.join(" ");
  for (const n of ["−€8,200", "€10,320", "€8,400", "1,090", "€42,000"]) assert.ok(text.includes(n), n);
  assert.ok(m.recommendation.alternatives.length >= 2, "other defensible answers are shown");
  assert.ok(m.recommendation.criteria.length >= 6);
  // Skills exist; mission items never come back as reviews.
  for (const k of lessonSkills(m)) assert.ok(skills[k], k);
  for (const k of lessonSkills(m)) assert.ok(itemsFor(k).every((i) => i.lessonId !== m.id));
});

test("mission QBR: a step is an ordinary item; the recommendation is a versioned note, not evidence", async () => {
  const { note, recommendation } = await import("./progress.mjs");
  const s = load({}).state;
  const p = beginItem(s, "mission.qbr", "pnl");
  const r = submitItem(s, slotOf("mission.qbr", "pnl"), Object.fromEntries(p.snapshot.fields.map((f) => [f.key, String(f.expected)])));
  assert.ok(r.items.every((i) => i.status === "correct"));
  assert.ok(note(s, "mission.qbr@1", "Plan B: cut Social to €14,000."));
  assert.equal(recommendation(s, "mission.qbr@1"), "Plan B: cut Social to €14,000.");
  assert.equal(s.attempts.length, 1, "writing a recommendation records no attempt");
  assert.ok(validate(s));
});

// ---------- curriculum/ proposal v0: ids in the example resolve ----------
test("curriculum example: every academy, skill and mobile id it names exists (dangling-id check prototype)", async () => {
  const { readFileSync } = await import("node:fs");
  const map = JSON.parse(readFileSync(new URL("../curriculum/examples/roas.json", import.meta.url)));
  const mobileKeys = JSON.parse(readFileSync(new URL("../src/content/__tests__/keys-v1.2.json", import.meta.url))); // read-only
  const concepts = new Set(map.concepts.map((c) => c.id));
  for (const c of map.concepts) for (const k of c.skills ?? []) assert.ok(skills[k], "skill " + k);
  for (const l of Object.values(lessonById).filter((x) => x.mobile))
    assert.ok(map.links.some((k) => k.from.startsWith(`mobile:${l.mobile.unit}:`)), l.id + ": its mobile unit is in the map");
  for (const l of map.links) {
    const [kind, ref] = [l.from.slice(0, l.from.indexOf(":")), l.from.slice(l.from.indexOf(":") + 1)];
    if (kind === "academy") {
      const [lesson, item] = ref.split("/");
      assert.ok(lessonById[lesson], "lesson " + lesson);
      if (item) assert.ok(lessonById[lesson].exercises.some((e) => e.id === item), "exercise " + ref);
    } else if (kind === "mobile") {
      const [unit, ...card] = ref.split(":");
      assert.ok(mobileKeys[unit], "mobile unit " + unit);
      if (card.length) assert.ok(mobileKeys[unit].includes(ref), "mobile card " + ref);
    }
    const [tk, tid] = [l.to.slice(0, l.to.indexOf(":")), l.to.slice(l.to.indexOf(":") + 1)];
    assert.ok(tk === "concept" ? concepts.has(tid) : skills[tid], "target " + l.to);
  }
});

// ---------- Chapter 7 language rules and the Experimentation Review ----------

test("chapter 7 never presents a p-value as P(H0 true), nor non-significance as proof of no effect", async () => {
  const { EXPERIMENT_LESSONS } = await import("./content/experiments.mjs");
  const bad = /probability (that )?(the )?(H0|null hypothesis|there is no difference) is true|proves? (there is )?no effect|proof of no effect/i;
  const negated = /\bnot\b|\bNOT\b|≠|nothing new|isn't|is never/;
  for (const l of EXPERIMENT_LESSONS) {
    const texts = [...l.explain, l.example.answer, ...l.example.steps, ...l.mistakes.map((m) => m.text), l.professional, ...l.checks.flatMap((c) => [c.options[c.answer], c.explanation])];
    for (const t of texts) if (bad.test(t)) assert.ok(negated.test(t), `${l.id}: “${t}”`);
    for (const e of l.exercises)
      for (let seed = 1; seed <= 20; seed++) {
        const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](seed);
        const right = g.fields.filter((f) => f.type === "choice").map((f) => f.options[f.expected]);
        for (const t of [...g.steps, g.takeaway, ...right]) if (bad.test(t)) assert.ok(negated.test(t), `${e.generator.id}: “${t}”`);
      }
  }
});

test("mission Experimentation Review: figures recomputed independently, four distinct verdicts, never reviewed", async () => {
  const { MISSIONS, STEPS, DOSSIER: D, FIG } = await import("./content/mission-exp.mjs");
  const { itemsFor } = await import("./review.mjs");
  const m = MISSIONS[0];
  assert.equal(lessonById[m.id], m);
  assert.ok(CHAPTERS.find((c) => c.id === "experimentation").missions.includes(m.id));
  const lifts = (e) => [100 * (e.k2 / e.n2 - e.k1 / e.n1), 100 * ((e.k2 * e.n1) / (e.n2 * e.k1) - 1)];
  const r2 = (x) => Math.round(x * 100) / 100;
  assert.deepEqual(STEPS["mission.exp.effects@1"]().fields.map((f) => f.expected), [...lifts(D.E1), ...lifts(D.E2), ...lifts(D.E4)].map(r2));
  const z = ["E1", "E2", "E4"].map((k) => iZ(D[k].k1, D[k].n1, D[k].k2, D[k].n2));
  const s2 = STEPS["mission.exp.tests@1"]().fields;
  assert.deepEqual(s2.slice(0, 3).map((f) => f.expected), z.map(r2));
  assert.equal(s2[3].options[s2[3].expected], "E1 and E4");
  assert.ok(Math.abs(z[0]) > 1.96 && Math.abs(z[1]) < 1.96 && Math.abs(z[2]) > 1.96);
  const chi2 = ((D.E3.n1 - 50000) ** 2 + (D.E3.n2 - 50000) ** 2) / 50000;
  assert.equal(STEPS["mission.exp.quality@1"]().fields[0].expected, chi2);
  assert.ok(chi2 > 10.83, "E3 has a sample ratio mismatch");
  // E1: significant but its whole interval is worth less than the licence.
  assert.ok(FIG.E1.gainHigh < D.E1.cost && FIG.E1.gain < D.E1.cost);
  // E4 pays across its interval once shipping is counted; E2's interval includes 0 and a large gain.
  assert.ok(FIG.E4.netLow > 0 && FIG.E2.ci.low < 0 && FIG.E2.ci.high > 0.02);
  // E2 was far too small for the effect worth detecting.
  assert.ok(FIG.E2.n > 10 * D.E2.n1);
  const text = m.recommendation.modelAnswer.join(" ");
  for (const k of ["E1", "E2", "E3", "E4"]) assert.ok(text.includes(k + " —"), "a verdict for " + k);
  for (const word of ["do not deploy", "new, independent test", "new test", "deploy, with monitoring", "if it held", "inflates false positives"]) assert.ok(text.toLowerCase().includes(word.toLowerCase()), word);
  assert.ok(!/the lift is real/i.test(text), "conditional wording only");
  assert.ok(m.recommendation.alternatives.length >= 2 && m.recommendation.criteria.length >= 6);
  for (const k of lessonSkills(m)) assert.ok(skills[k], k);
  for (const k of lessonSkills(m)) assert.ok(itemsFor(k).every((i) => i.lessonId !== m.id));
});

test("mission Experimentation Review v2 steps: expected values follow the displayed figures and the lesson's constants", async () => {
  const { STEPS, SHOWN, DOSSIER: D, FIG2 } = await import("./content/mission-exp.mjs");
  const v = STEPS["mission.exp.value@2"]();
  // A learner using only the displayed interval gets exactly the expected answer.
  const shownLow = Number(v.context.match(/E4 ([\d.]+) to/)[1]);
  assert.equal(shownLow, SHOWN.e4.low);
  const fromDisplay = D.E4.usersPerYear * (shownLow / 100) * 22 - D.E4.usersPerYear * (2100 / 60000 + shownLow / 100) * 1.2;
  assert.equal(v.fields.find((f) => f.key === "e4low").expected, Math.round(fromDisplay * 100) / 100);
  assert.ok(/projections, not promises/i.test(v.context));
  // @1 kept its full-precision expectation (published, unchanged): the difference is what @2 fixes.
  const v1 = STEPS["mission.exp.value@1"]();
  assert.notEqual(v1.fields.find((f) => f.key === "e4low").expected, v.fields.find((f) => f.key === "e4low").expected);
  // Sample size with the lesson's rounded constants equals the exact one here.
  assert.equal(STEPS["mission.exp.quality@2"]().fields.find((f) => f.key === "n").expected, FIG2.n);
});

test("mission Run a quarter: preparation figures recomputed independently; corrections show them", async () => {
  const { MISSIONS, STEPS } = await import("./content/mission-quarter.mjs");
  const r2 = (x) => Math.round(x * 100) / 100;
  const ex = (id) => STEPS[id]().fields.filter((f) => f.type !== "choice").map((f) => f.expected);
  assert.deepEqual(ex("mission.quarter.unit@1"), [r2(18000 / 520), r2(20000 / 470), r2(6000 / 180), 28]);
  assert.deepEqual(ex("mission.quarter.marginal@1"), [r2(6000 / 90), r2(26000 / 560), r2(6000 / 90 - 28)]);
  // 240k revenue, 144k variable (43.2k now), 98k old suppliers, 52k fixed, 60k ads.
  assert.deepEqual(ex("mission.quarter.cash@1"), [170000 + 240000 - 43200 - 98000 - 52000 - 60000, 240000 - 144000 - 60000 - 52000]);
  assert.deepEqual(ex("mission.quarter.luck@1"), [90, r2(100 * (1180 / 1090 - 1)), 60]);
  for (const id of Object.keys(STEPS)) {
    const c = STEPS[id]();
    const text = c.steps.join(" ") + " " + c.hints[2];
    for (const f of c.fields.filter((x) => x.type !== "choice"))
      assert.ok(text.replace(/,/g, "").includes(String(f.expected).replace("-", "−")) || text.replace(/,/g, "").includes(String(Math.abs(f.expected))), `${id} ${f.key} ${f.expected}`);
    for (const f of c.fields.filter((x) => x.type === "choice")) assert.equal(new Set(f.options).size, f.options.length);
  }
  const m = MISSIONS[0];
  assert.equal(m.game, "mission.quarter");
  for (const e of m.exercises) assert.ok(STEPS[`${e.generator.id}@${e.generator.version}`]);
  assert.ok(m.recommendation.modelAnswer[0].includes("your figures will differ"));
  assert.ok(m.brief.some((p) => /simplifies/.test(p) && /no stock/.test(p)));
});

test("Finance Lab v1 closure audit: no blocking finding", async () => {
  const { audit } = await import("./tools/audit.mjs");
  const r = audit();
  assert.deepEqual(r.blocking, []);
  assert.equal(r.stats.chapters, 9);
  // Known and documented: two legacy registry skills with no item (HANDOFF.md).
  assert.deepEqual(r.stats.unevaluated.sort(), ["finance.ad-budget.decide", "finance.paid-media-cac.interpret"]);
});
