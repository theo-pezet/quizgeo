// Classic wrong answers of the Finance exercises that did not recognise them,
// and what to say about each. Only the text shown after a mistake: the grading, the case
// and its reference stay those of the exercise. Kept apart so that no published
// exercise changes.
//
// id -> (raw, want) => ({ field: [[wrong value, message], …] })
//   raw: the figures of the case; want: the expected value of each field.

const upsideDown = (a, b) => `Upside down: divide ${a} by ${b}, not the other way round.`;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const mean = (xs) => sum(xs) / xs.length;
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const NO_FEE = "The payment fee is missing: 2% of everything the customer pays.";
const FEE_ON_ALL = "The payment fee is 2% of everything the customer pays, delivery included.";
const LOSS_IGNORED = "Only the good case is counted. Add the other case, with its probability and its minus sign.";
const LOSS_AS_GAIN = "The loss was added as a gain. Keep its minus sign.";

export const TYPICAL = {
  // ---------- Foundations and business finance ----------
  "math.compare": (r) => Object.fromEntries(["a", "b"].map((k) => [k, [[r[k].customers / r[k].spend, upsideDown("the spend", "the customers")]]])),
  "math.mean": (r) => ({ mean: [[sum(r.values), "This is the total. Divide it by the number of days."], [median(r.values), "This is the median, the middle value. The average is the total divided by the number of days."]] }),
  "math.chart": (r) => ({ gap: [[Math.max(...r.values), "This is the best month alone. Take away the lowest month."], [Math.max(...r.values) - r.values.at(-1), "This compares the best month with the last one. The question asks for the lowest."], [Math.max(...r.values) - mean(r.values), "This compares the best month with the average. The question asks for the lowest."]] }),
  "fin.units-price": (r) => ({ revenue: [[r.units * r.price * 1.2, "VAT was added. Revenue is counted without VAT, and this price is already without it."], [(r.units * r.price) / 1.2, "VAT was removed, but this price is already without it."]] }),
  "fin.unit-cogs": (r) => ({ cogs: [[r.cost, "This is the cost of one unit. Multiply it by the units sold."]] }),
  "fin.gp": (r) => ({ gp: [[r.revenue + r.cogs, "The cost was added. Gross profit is what is left once COGS is taken away."], [(1 - r.cogs / r.revenue) * 100, "This is the gross margin rate, in %. The question asks for the amount in euros."]] }),
  "fin.gp-units": (r) => ({
    revenue: [[r.price, "This is the price of one lamp. Multiply it by the units sold."]],
    cogs: [[r.cost, "This is the cost of one lamp. Multiply it by the units sold."]],
    gp: [[r.price - r.cost, "This is the gross profit of one lamp. Multiply it by the units sold."], [r.units * r.price + r.units * r.cost, "The cost was added. Take COGS away from revenue."]],
  }),
  "fin.price-markup": (r, w) => ({
    price: [[r.cost / (1 - r.markup / 100), "You used the markup as a margin rate. A markup is a % of the cost: cost × (1 + markup)."], [(r.cost * r.markup) / 100, "This is only the amount added. The price is the cost plus this amount."]],
    gmr: [[r.markup, "This is the markup. The margin rate divides the same euros by the price, so it is lower."], [(r.cost / w.price) * 100, "This is the share of the cost in the price. The margin rate is the rest."]],
  }),
  "fin.average-cost": (r) => Object.fromEntries([["quiet", r.low], ["busy", r.high]].map(([k, n]) => [k, [[r.fixed / n, "This is only the fixed cost per order. Add the variable cost of an order."], [r.fixed + r.variable * n, "This is the total cost of the month. Divide it by the orders."], [(r.fixed + r.variable) / n, "The variable cost is already per order: divide only the fixed costs, then add it."]]])),
  "fin.contribution-rate": (r) => ({
    gmr: [[(r.cost / r.price) * 100, "This is the share of the product cost. The gross margin rate is what is left."], [r.price - r.cost, "This is the gross margin in euros. Divide it by the price for a rate."]],
    rate: [[r.contribution, "This is the contribution in euros. Divide it by the price for a rate."], [((r.contribution + r.fee) / r.price) * 100, "The payment fee is missing from the costs."], [((r.contribution + r.shipping) / r.price) * 100, "Shipping is missing from the costs."]],
  }),
  "fin.break-even-ads": (r) => ({ units: [[Math.ceil(r.fixed / r.unit), "Advertising is missing: add it to the fixed costs before dividing."], [Math.floor((r.fixed + r.ads) / r.unit), "Round up: this number of orders leaves a small loss."], [Math.ceil(r.ads / r.unit), "This covers the advertising alone. Add the fixed costs."]] }),
  "fin.promo-volume": (r, want) => ({
    before: [[r.price, "This is the price. Take away the costs of the order."]],
    after: [[(r.price * (100 - r.off)) / 100, "This is the new price. Take away the costs of the order."], [want.before * (1 - r.off / 100), "The discount is on the price, not on what the order brings."], [(r.price - r.cost) - r.off, "The discount is a percentage of the price, not an amount in euros."]],
    need: [[Math.ceil((r.orders * (100 + r.off)) / 100), `${r.off}% more orders are not enough: each one brings much less than before.`], [Math.floor((r.orders * want.before) / want.after), "Round up: with one order less, the week brings a little less than a normal one."], [Math.ceil((r.orders * want.before) / want.after) - r.orders, "These are the extra orders. The question asks for all the orders of the week."]],
  }),
  "fin.promo-result": (r) => ({
    change: [[(r.promo - r.normal) * r.full, "In the promotion week, an order brings less. Use the amount of that week."], [r.promo * r.low, "This is what the promotion week brought. Take away a normal week."], [r.normal * r.full - r.promo * r.low, "The size is right. Turn the subtraction round: the promotion week minus a normal week."], [(r.promo - r.normal) * r.low, "A normal week brings the full amount for each order, not the lower one."]],
    both: [[r.promo * r.low + r.later * r.full, "This is what the two weeks brought. Take away two normal weeks."], [r.promo * r.low + r.later * r.full - r.normal * r.full, "Compare two weeks with two normal weeks, not with one."], [(r.later - r.normal) * r.full, "This is the week after alone. Add the change of the promotion week."], [(r.promo + r.later - 2 * r.normal) * r.full, "In the promotion week, an order brings less. Use the amount of that week."]],
  }),
  "fin.promo-delivery": (r, want) => ({
    each: [[(r.added * r.margin) / 100, "Take away the delivery, which the shop now pays."], [r.added - r.fee, "Only the margin on these products is a gain, not their whole price."], [r.added, "Only the margin on these products is a gain. Then take away the delivery."], [((r.basket + r.added) * r.margin) / 100 - r.fee, "The first products of the basket were already sold. Count only those that were added."]],
    given: [[(r.already + r.more) * r.fee, "The delivery of those who added products is already counted in the first answer."], [r.more * r.fee, "These customers added products. The question is about the others, who were already above."]],
    result: [[r.more * want.each, "Take away what is given to those already above."], [r.already * r.fee - r.more * want.each, "The size is right. Turn the subtraction round: the gain minus what is given."], [r.more * want.each - (r.already + r.more) * r.fee, "The delivery of those who added products was already taken away in the first answer."]],
  }),
  "acq.click-value": (r) => ({
    rate: [[r.per, "This is the number of clicks for one order. The rate is 1 ÷ this number, in percent."], [1 / r.per, "This is the rate as a fraction. Multiply by 100 for a percentage."]],
    value: [[r.brings, "This is what a whole order brings. It pays for all the clicks that were needed."], [r.per / r.brings, upsideDown("what an order brings", "the clicks for one order")], [r.brings * r.per, "Divide by the number of clicks. One click is a small part of the order."]],
    max: [[((r.brings / r.per) * r.keep) / 100, "This is the part the shop keeps. The rest can go to the adverts."], [r.brings / r.per, "At this price, the shop keeps nothing. Take its share away."], [(r.brings / r.per) * (1 + r.keep / 100), "The share of the shop makes the price lower, not higher."]],
  }),
  "acq.search-words": (r) => Object.fromEntries(r.rows.map((x, i) => ["r" + (i + 1), [[x.orders * r.brings, "Take away the cost of the clicks."], [x.cost - x.orders * r.brings, "The size is right. Turn the subtraction round: what the orders bring, minus the cost."], [r.brings - x.cost / x.orders, "This is the result for one order. The question asks for all the orders of this search."], [x.cost / x.orders, "This is the cost of one order. The question asks for what the search brings, once its clicks are paid."]]])),
  "acq.higher-bid": (r) => {
    const orders = (r.after - r.before) / r.per, cost = r.after * r.high - r.before * r.low;
    return {
      cost: [[(r.after - r.before) * r.high, "The clicks you already had now cost more too. Compare everything spent, after and before."], [r.after * r.high, "This is all the spending after the change. Take away what was spent before."], [r.after * (r.high - r.low), "The new clicks did not exist before: they cost their whole price."]],
      extra: [[(r.after / r.per) * r.brings, "This counts all the orders. Count only the extra ones."], [(r.after - r.before) * r.brings, "This multiplies the extra clicks. Only one click out of " + r.per + " becomes an order."], [orders, "This is the number of extra orders. Multiply it by what an order brings."]],
      result: [[cost - orders * r.brings, "The size is right. Turn the subtraction round: what the extra orders bring, minus what was spent."], [orders * r.brings - (r.after - r.before) * r.high, "The old clicks also cost more now. Count everything that was spent."]],
    };
  },
  "acq.creator-views": (r) => Object.fromEntries([["large", r.large], ["small", r.small]].map(([key, c]) => [key, [
    [(1000 * c.fee) / c.views, "The shop also gives a lamp. Add its cost to the fee."], [(1000 * (c.fee + r.lampCost)) / c.followers, "Many followers do not see the video. Divide by the views."], [(1000 * c.fee) / c.followers, "Divide by the views, and add the cost of the lamp."], [(c.fee + r.lampCost) / c.views, "This is the price of one view. Multiply it by 1,000."],
  ]])),
  "acq.creator-days": (r, want) => ({
    usual: [[r.before, "This is two weeks. Compare the same number of days: seven."], [r.before / 14, "This is one usual day. Count seven of them."]],
    added: [[r.code, "This is what the code counts. Compare the seven days with seven usual days."], [r.after - r.before, "Seven days are compared here with fourteen."], [r.after, "Some of these orders would have come without the video."]],
    result: [[want.added * r.leaves - r.fee, "The codes are missing: each one takes some euros from an order."], [want.added * (r.leaves - r.off) - r.fee, "Only the orders with the code have the price off."], [r.code * (r.leaves - r.off) - r.fee, "This counts only the orders with the code. Use all the orders that the video adds."], [r.after * r.leaves - r.code * r.off - r.fee, "Use only the orders that the video adds."], [want.added * r.leaves - r.code * r.off, "The price of the video is not taken away yet."]],
  }),
  "fin.currency-receive": (r) => ({
    euros: [[r.price * r.per, `This multiplies by ${r.per.toFixed(2)}. One pound is worth more than one euro here: divide, and the number becomes larger.`], [r.price / r.next, "This is the rate of next month. Use the one of today."]],
    net: [[(r.price / r.per) * (r.fee / 100), "This is what the service keeps. Take it off the price in euros."], [r.price / r.per - r.fee, `The service keeps ${r.fee}% of the euros, and not €${r.fee}.`], [r.price * r.per * (1 - r.fee / 100), "The pounds were multiplied by the rate. Divide them."]],
  }),
  "fin.currency-profit": (r) => {
    const mixed = [r.price - r.cost, "This takes euros off pounds. Change the price into euros first."];
    const was = r.price / r.per, is = r.price / r.next;
    return {
      before: [mixed, [r.price * r.per - r.cost, "The price in pounds was multiplied by the rate. Divide it."], [was, "This is the price in euros. Take off the costs."], [is - r.cost, "This uses the rate of today."]],
      now: [mixed, [r.price * r.next - r.cost, "The price in pounds was multiplied by the rate. Divide it."], [is, "This is the price in euros. Take off the costs."], [was - r.cost, "This uses the rate of a year ago."]],
      price: [[was, "This is the amount in euros. Turn it into pounds with the rate of today."], [r.price + was - is, "This adds euros to pounds. Start from the euros that you need, then turn them into pounds."], [was / r.next, "To go from euros to pounds, multiply by the rate."]],
    };
  },
  "fin.currency-growth": (r, want) => ({
    pounds: [[(100 * (r.now - r.last)) / r.now, "Divide by the sales of last year, not of this year."], [want.euros, "This is the change in euros."], [-want.pounds, "The size is right, but the sign is wrong: this year − last year."]],
    euros: [[want.pounds, "This is the change in pounds. With one rate for both years, the effect of the rate disappears: use the rate of each year."], [(100 * (r.now * r.next - r.last * r.per)) / (r.last * r.per), "The pounds were multiplied by the rates. Divide them."], [-want.euros, "The size is right, but the sign is wrong: this year − last year."]],
  }),
  "acq.copy-lines": (r) => ({
    facts: [[r.F + r.B, "This counts all that is not empty. A sentence about the day of the reader is a benefit."]],
    benefits: [[r.F + r.B, "This counts all that is not empty. A sentence that only describes the lamp is a fact."], [r.B + r.E, "This may count some empty sentences. “You will love it” does not say what changes."]],
    empty: [[r.E + r.B, "This may count all that is not a fact about the lamp. Some of these sentences say what changes for the reader."]],
  }),
  "acq.copy-depth": (r) => ({
    now: [[(r.people * r.s4) / 100, "This applies the last percentage to all the visitors. It applies only to those who reached block 3."], [(r.people * r.s2 * r.s3) / 1e4, "These people reach block 3. One more step."]],
    missed: [[(r.s2 * r.s3 * r.s4) / 1e4, "This share reaches the guarantee. The question asks for the others."], [100 - r.s4, "This is the loss between block 3 and block 4. Count from all the visitors."]],
    moved: [[(r.people * r.s2 * r.s3) / 1e4, "These people reach block 3."]],
  }),
  "acq.copy-promise": (r) => Object.fromEntries(["a", "b"].map((k) => [k, [
    [(1000 * r[k].orders) / r.shown, "This counts the orders that were cancelled too. Take them away first."], [(100 * (r[k].orders - r[k].back)) / r.shown, "This is for 100 times shown. The question asks for 1,000."], [(1000 * r[k].clicks) / r.shown, "These are the clicks. Count the orders that stay."],
  ]])),
  "exec.position-swot": (r) => ({
    s: [[r.S + r.O, "This may count all that helps. What comes from outside is an opportunity."]], w: [[r.W + r.T, "This may count all that harms. What comes from outside is a threat."]],
    o: [[r.S + r.O, "This may count all that helps. What is inside the shop is a strength."]], t: [[r.W + r.T, "This may count all that harms. What is inside the shop is a weakness."]],
  }),
  "exec.position-lead": (r) => Object.fromEntries(r.rows.map((x, i) => ["q" + i, [
    [x.want * x.us, "This forgets the other shop. Take its mark away first, then multiply."], [x.us - x.them, "This is the difference between the two shops. Multiply it by how much the quality counts."], [x.want * (x.them - x.us), "The size is right, but the sign is wrong: Harbor Pine − the other shop."],
  ]])),
  "exec.position-message": (r) => Object.fromEntries(["a", "b"].map((k) => [k, [
    [(100 * r[k].kept) / r[k].understood, "This divides by those who understood. Divide by all the people who saw the sentence."], [(100 * r[k].understood) / r.people, "These people said what the shop sells. How many also said why to buy here?"],
  ]])),
  "exec.goal-progress": (r) => ({
    done: [[(100 * r.now) / r.target, "This counts from zero. Take the start away from both numbers."], [(100 * (r.now - r.start)) / r.start, "This compares with the start. Compare with the whole way: wanted − start."]],
    time: [[100 - (100 * r.week) / 12, "This is the time that is left."]],
  }),
  "exec.idea-rank": (r) => Object.fromEntries(r.ideas.map((x, i) => ["i" + i, [
    [x.gain / x.weeks, "This forgets that the idea can fail. Multiply by the chance."], [(x.gain * x.chance) / 100, "This is the expected profit of the whole idea. Divide by its weeks of work."],
  ]])),
  "exec.quarter-weeks": (r) => {
    const present = r.people * 12 - r.away;
    return { free: [[present, "Take off the daily work too."], [(r.people * 12 * (100 - r.daily)) / 100, `Take off the ${r.away} weeks away before you count the daily work.`], [(present * r.daily) / 100, "This is the daily work. The other part is free."]] };
  },
  "cust.referral-cost": (r) => {
    const inviting = (r.customers * r.share) / 100;
    return {
      friends: [[(inviting * r.join) / 100, `Each of them invites ${r.each} friends: multiply by ${r.each} too.`], [inviting * r.each, "These are the friends invited. Only some of them order."], [(r.customers * r.each * r.join) / 100, "This counts all the customers. Only some of them invite."]],
      one: [[r.off + r.voucher, "Some vouchers are never used, and cost nothing. Count only the share that is used."], [r.off, "The customer who invites also gets a reward."], [(r.voucher * r.used) / 100, "The friend gets a reward too: add it."]],
    };
  },
  "cust.referral-extra": (r, want) => ({
    extra: [[r.friends - want.extra, "These friends would have come anyway. The others came because of the programme."]],
    real: [[r.one, "The rewards were paid for all the friends, but only some came because of the programme. Divide by these."], [(r.one * 100) / r.alone, "Divide by the friends who came because of the programme, and not by those who would have come anyway."]],
  }),
  "cust.referral-waves": (r, want) => {
    const first = Math.round(want.k * r.start);
    return {
      k: [[want.k * 100, `${r.join}% is ${r.join / 100}, and not ${r.join}.`], [r.each, "This is the number of friends invited. Only some of them order."]],
      waves: [[first, "This is the first wave only. Add the second one."], [2 * first, "The second wave starts from the first one, and not from the customers of the start."], [Math.round(first * want.k), "This is the second wave only. Add the first one."], [Math.round(r.start + first + first * want.k), "Do not count the customers of the start: only the two waves."]],
    };
  },
  "acq.lead-source": (r) => Object.fromEntries([["fair", r.fair], ["ads", r.ads]].map(([key, s]) => [key, [
    [s.cost / s.contacts, "This is the price of one contact. Divide by the contracts signed."], [s.cost / s.quotes, "This is the price of one quote. Divide by the contracts signed."],
  ]])),
  "acq.open-quotes": (r, want) => {
    const silent = r.quotes.find((x) => x.days > 90), all = want.expected + (silent.amount * r.chances[silent.stage]) / 100;
    return {
      paper: [[want.paper - silent.amount, "On paper, the silent quote is still in the list. Add the four amounts."]],
      expected: [[all, `${silent.name} has been silent for ${silent.days} days: the team counts 0.`], [want.paper - silent.amount, "Multiply each amount by its chance."]],
      missing: [[r.goal - r.signed - want.paper, "This counts the quotes on paper. Use their worth, with the chances."], [r.goal - want.expected, "Take away what is already signed too."], [r.goal - r.signed, "Take away the worth of the open quotes too."], [r.goal - r.signed - all, `The silent quote of ${silent.name} is counted here. The team counts 0.`]],
    };
  },
  "acq.lead-goal": (r) => {
    const contracts = r.goal / r.size;
    return {
      quotes: [[contracts, "This is the number of contracts. Not every quote is signed: more quotes are needed."], [Math.round((contracts * r.win) / 100), "There must be more quotes than contracts. Divide by the share, do not multiply."]],
      contacts: [[(contracts * 100) / r.quoted, "This starts from the contracts. Start from the quotes: the contacts must first become quotes."], [(contracts * 100) / r.win, "This is the number of quotes. Go one more step back."]],
    };
  },
  "acq.creator-deal": (r) => ({
    equal: [[Math.round(r.fee / r.order), "The creator receives only a part of each order."], [Math.ceil(r.fee / r.part), "The part is a percentage of an order, and not an amount in euros."]],
    part: [[r.expected * r.order, "This is all that customers pay. Take the part of the creator."], [(r.order * r.part) / 100, "This is for one order. Count all the orders expected."]],
  }),
  "cust.cart-steps": (r, want) => {
    const c = r.counts, w = want.choice;
    return {
      lost: [[(100 * c[3]) / c[0], "This is the part that pays. The question asks for the others."], [100 * (1 - c[3] / c[1]), "This starts from the people who opened the form. Start from all the carts."]],
      more: [[Math.round(c[w] / 10), "Not all of them reach the payment: the next steps lose some people too."], [Math.round(c[3] / 10), "Take ten out of 100 of the people who reach the weak step, and not of the orders."], [Math.round(c[0] / 10), "Only a part of the carts reaches this step."]],
    };
  },
  "cust.cart-reminder": (r, want) => ({
    anyway: [[(100 * r.withIt) / r.group, "This is the group with the reminder. Look at the other one."], [(100 * r.without) / (2 * r.group), "Each group has half of the people."]],
    added: [[r.claimed, "This is what the tool counts. Some of these people were coming back alone: compare the two groups."], [r.withIt, "These are all the orders of the group. Take away what happens without the reminder."]],
    result: [[want.added * r.leaves, "The price of the tool is not taken away yet."], [r.claimed * r.leaves - r.tool, "This believes the tool. Use only the orders that the reminder adds."], [r.withIt * r.leaves - r.tool, "Use only the orders that the reminder adds."]],
  }),
  "cust.cart-discount": (r) => ({
    without: [[r.plainOrders * r.order, "This is what customers pay. Use what one order leaves."]],
    coupon: [[r.couponOrders * r.leaves, "The discount is not counted: it comes out of what each order leaves."], [r.couponOrders * r.leaves * (1 - r.off / 100), "The discount is a part of the price, and not of what the order leaves."], [r.couponOrders * r.order * (1 - r.off / 100), "This is what customers pay. Use what one order leaves."]],
  }),
  "cust.email-rates": (r, want) => ({
    arrived: [[r.sent, "Take away those that were not delivered."], [r.sent + r.bounced, "Those that were not delivered are taken away, not added."]],
    click: [[(100 * r.clicked) / r.sent, "Divide by the e-mails that arrived, and not by those that were sent."], [r.clicked / want.arrived, "This is the rate as a fraction. Multiply by 100 for a percentage."]],
    left: [[(100 * r.left) / r.sent, "Divide by the e-mails that arrived, and not by those that were sent."], [(100 * r.left) / r.clicked, "Divide by the e-mails that arrived, and not by the people who clicked."], [r.left / want.arrived, "This is the rate as a fraction. Multiply by 100 for a percentage."]],
  }),
  "cust.email-compare": (r) => Object.fromEntries([["lamps", r.a, r.large], ["desk", r.b, r.small]].map(([key, orders, list]) => [key, [[orders * r.brings, "This is the total. Divide it by the e-mails that arrived, then multiply by 1,000."], [(orders * 1000) / list, "This is a number of orders for 1,000 e-mails. Multiply it by what an order brings."], [(orders * r.brings) / list, "This is the amount for one e-mail. Multiply it by 1,000."]]])),
  "cust.email-more": (r) => ({
    gain: [[r.orders * r.brings, "Take away the price of the extra e-mails."], [r.orders * r.brings - r.tool - r.left * r.value, "This is already the final result. Here, count only this month."]],
    lost: [[r.left, "This is a number of people. Multiply it by what one of them brings in a year."], [r.left * r.brings, "Use what a person on the list brings in a year, not what an order brings."]],
    result: [[r.orders * r.brings - r.left * r.value, "The price of the extra e-mails is missing."], [r.left * r.value - (r.orders * r.brings - r.tool), "The size is right. Turn the subtraction round: what was earned, minus what is lost."], [r.orders * r.brings - r.tool + r.left * r.value, "The people who left are a loss: take it away."]],
  }),
  "fin.price-cut": (r) => ({
    before: [[Math.floor(r.fixed / r.unit), "Round up: this number of orders leaves a small loss."], [Math.ceil(r.fixed / r.price), "You divided by the price. Only the contribution of an order pays the fixed costs."]],
    after: [[Math.ceil(r.fixed / (r.unit * (1 - r.cut / 100))), "The cut was applied to the contribution. It applies to the price; the costs do not fall, so the contribution falls more."], [Math.ceil(r.fixed / (r.price * (1 - r.cut / 100))), "You divided by the new price. Use the new contribution of an order."]],
  }),
  // ---------- Acquisition and customers ----------
  "acq.paid-blended": (r) => ({
    paid: [[(r.ads + r.other) / r.paidCustomers, "The other marketing costs are not paid media. Use the advertising spend alone."], [r.ads / (r.paidCustomers + r.organic), "Organic customers did not come from the ads. Divide by the customers attributed to ads."]],
    blended: [[r.ads / (r.paidCustomers + r.organic), "Blended CAC uses all marketing costs: the other costs are missing."], [(r.ads + r.other) / r.paidCustomers, "Blended CAC divides by all new customers, organic ones included."], [(r.ads + r.other) / r.organic, "Blended CAC divides by all new customers, not only the organic ones."]],
  }),
  "acq.double": (r) => ({
    sum: [[r.revenue, "This is the shop's own revenue. Add what the two platforms report."]],
    mer: [[(r.a + r.b) / r.spend, "You used the revenue reported by the platforms, which counts some orders twice. MER uses the shop's total revenue."], [r.spend / r.revenue, upsideDown("the total revenue", "the ad spend")]],
  }),
  "acq.incremental": (r) => ({
    attributedCpa: [[r.attributed / r.spend, upsideDown("the spend", "the orders")]],
    incrementalCpa: [[r.spend / (r.attributed - r.incremental), "You divided by the orders that would have come anyway. Divide by the incremental ones."], [r.incremental / r.spend, upsideDown("the spend", "the orders")]],
  }),
  "cust.driver": (r) => ({
    aov: [[r.rev1 / r.c1, "This is the revenue per customer. AOV divides by the orders."], [r.rev0 / r.o0, "This is last year's AOV."]],
    freq: [[r.c1 / r.o1, upsideDown("the orders", "the customers")], [r.o0 / r.c0, "This is last year's figure."]],
  }),
  "cust.cohort-compare": (r) => ({ pp: [[r.a[1].active - r.b[1].active, "This is the gap in month 1. Read the row of month 6."], [(r.b[6].active / r.a[6].active - 1) * 100, "This is a relative difference, in %. For points, subtract the two rates."]] }),
  "cust.optimistic": (r) => ({
    planned: [[r.cac / r.ltvA, upsideDown("the LTV", "the CAC")], [r.ltvA - r.cac, "This is LTV minus CAC, in euros. The ratio divides them."]],
    real: [[r.cac / r.ltvO, upsideDown("the LTV", "the CAC")], [r.ltvO - r.cac, "This is LTV minus CAC, in euros. The ratio divides them."]],
  }),
  "cust.sub-payback": (r, w) => ({
    naive: [[w.naive + 1, "The first payment comes in month 0, so the count is one month less."], [w.naive - 1, "At this month, the payments do not reach the CAC yet."]],
    real: [[w.real + 1, "The CAC is already reached one row earlier. The first row is month 0."], [w.real - 1, "At this month, the cumulative contribution is still below the CAC."]],
  }),
  // ---------- Budget ----------
  "bud.budget-bottomup": (r) => ({ need: [[r.target * r.cac, "The retention spend is missing: the plan needs it too."], [r.target * r.cac - r.retention, "The retention spend is a cost: add it."]] }),
  "bud.variance-split": (r) => ({
    volume: [[(r.actOrders - r.budOrders) * r.actAov, "Value the extra or missing orders at the budget AOV. The change in AOV is counted in the other effect."], [r.actOrders - r.budOrders, "This is a number of orders. Multiply it by the budget AOV."]],
    aov: [[(r.actAov - r.budAov) * r.budOrders, "Apply the change in AOV to the actual orders. With the budget orders, a part is missing from the total."], [r.actAov - r.budAov, "This is the change for one order. Multiply it by the actual orders."]],
    total: [[(r.actOrders - r.budOrders) * (r.actAov - r.budAov), "Add the two effects; do not multiply the two gaps."]],
  }),
  "bud.allocation": (r) => ({
    first: [[r.budget, "This channel has a maximum spend. Past it, the money goes to the next cheapest one."]],
    customers: [[r.budget / Math.min(...r.cacs), "This ignores the maximum spend of the cheapest channel."], [r.budget / mean(r.cacs), "An average CAC does not work here. Fill the cheapest channel first, then the next one."]],
  }),
  "bud.allocation-value": (r) => ({
    a: [[r.cacA / r.ltvA, upsideDown("the LTV", "the CAC")], [r.ltvA - r.cacA, "This is the gain per customer. The question asks for the contribution per euro spent: divide."]],
    b: [[r.cacB / r.ltvB, upsideDown("the LTV", "the CAC")], [r.ltvB - r.cacB, "This is the gain per customer. The question asks for the contribution per euro spent: divide."]],
  }),
  "bud.marginal-stop": (r, w) => ({
    best: [[r.levels.at(-1), "More customers is not more profit: in the last step, a customer costs more than the contribution they bring."], [r.levels[0], "The first step has the lowest average CAC, but the next steps still earn money: compare each marginal CAC with the contribution."]],
    profit: [[w.profit + w.best, "The advertising spend is missing: take it away from the contribution."]],
  }),
  "bud.scenarios": (r) => Object.fromEntries([["low", r.low], ["base", r.orders], ["high", r.high]].map(([k, n]) => {
    const c = (n * r.aov * r.rate) / 100;
    return [k, [[c, "This is the contribution. Take away advertising and fixed costs."], [c - r.ads, "Fixed costs are missing."], [c - r.fixed, "Advertising is missing."], [n * r.aov - r.ads - r.fixed, "You used all the revenue. Only the contribution rate of it is left to pay these costs."]]];
  })),
  "bud.sensitivity": (r, w) => {
    const c = (r.orders * r.aov * r.rate) / 100;
    return {
      base: [[c, "This is the contribution. Take away advertising and fixed costs."], [r.orders * r.aov - r.ads - r.fixed, "You used all the revenue. Only the contribution rate of it is left to pay these costs."]],
      orders: [[w.base - c * 0.1, "This is the new profit. The question asks how much it changes."], [-w.base * 0.1, "The profit does not fall by 10%: the contribution does, and the other costs stay."], [-r.orders * r.aov * 0.1, "This is the lost revenue. The costs of these orders disappear too: count the lost contribution."]],
      maxAds: [[c, "The fixed costs must be paid too: take them away."], [w.base, "This is the profit left today. It can be added to the present advertising."]],
    };
  },
  "bud.cash-profit": (r) => ({
    out: [[r.cac, "This is the cost of one subscriber."]],
    in: [[r.customers * r.monthly, "This is one month of contribution. Count all the months."], [r.customers * r.monthly * r.months - r.customers * r.cac, "This is what is left after the CAC. The question asks for the contribution brought back."]],
  }),
  "mission.qbr.pnl": () => ({
    contribution: [[190000 * 0.58, "This is the variable costs. The contribution is 42% of revenue."]],
    op: [[79800 - 38000, "Marketing is missing from the costs."], [79800 - 50000, "Fixed costs are missing."], [190000 - 88000, "You started from revenue. Start from the contribution."], [79800 - 54000 - 38000, "The €4,000 of email and loyalty is already in the €50,000 of marketing."]],
    margin: [[(-8200 / 79800) * 100, "The operating margin divides by revenue, not by the contribution."]],
  }),
  "mission.qbr.channels": () => Object.fromEntries([["search", 30, 46], ["social", 44, 38], ["aff", 40, 52]].map(([k, cac, ltv]) => [k, [[cac / ltv, upsideDown("the LTV", "the CAC")], [cac, "This is the CAC. Divide the LTV by it."]]])),
  "mission.qbr.margin": () => ({
    searchM: [[24000 / 720, "This is the average CAC at the new budget. The marginal CAC divides the extra spend by the extra customers."], [18000 / 600, "This is the average CAC of Q1. The marginal CAC divides the extra spend by the extra customers."]],
    socialM: [[14000 / 340, "This is the average CAC at the new budget. The marginal CAC divides the spend removed by the customers lost."], [22000 / 500, "This is the average CAC of Q1. The marginal CAC divides the spend removed by the customers lost."]],
  }),
  "mission.qbr.plans": () => {
    const NO_ORDERS = "The change in first orders is missing: fewer customers also means less contribution this month.", NO_RATE = "You counted the lost revenue. Only 42% of it was contribution.", EMAIL = "Email and loyalty is not acquisition spend: leave it out of this value.";
    return {
      bCustomers: [[1250 - 340, "Social still brings 340 customers with its smaller budget."]],
      bOp: [[-200, NO_ORDERS], [-11400, NO_RATE]],
      bValue: [[6320, EMAIL], [48320, "The acquisition spend is missing: take it away."]],
      cOp: [[-6200, NO_ORDERS], [-9000, NO_RATE]],
      cValue: [[5840, EMAIL], [53840, "The acquisition spend is missing: take it away."]],
    };
  },
  // ---------- Statistics ----------
  "stat.mode": (r, w) => ({ mode: [[r.xs.filter((x) => x === w.mode).length, "This is how many times the mode appears. The mode is the value itself."]], mean: [[mean([...new Set(r.xs)]), "Each order counts, not each different value once."], [sum(r.xs), "This is the total number of items. Divide it by the orders."]] }),
  "stat.percentile": (r) => ({ p90: [[1 + (r.xs.length - 1) * 0.9, "This is the position in the list. Read the value at that position."], [Math.max(...r.xs), "This is the slowest parcel: the maximum, not the 90th percentile."], [mean(r.xs), "This is the average. It hides the slow parcels."], [median(r.xs), "This is the median, the 50th percentile."]] }),
  "stat.which": (r) => {
    const n = r.xs.length, ss = sum(r.xs.map((x) => (x - mean(r.xs)) ** 2)), d = r.population ? n : n - 1;
    return { sd: [[Math.sqrt(ss / (r.population ? n - 1 : n)), r.population ? "This divides by n − 1, for a sample. Here every member is known: divide by n." : "This divides by n, for a whole population. For a sample, divide by n − 1."], [ss / d, "This is the variance. Take its square root."]] };
  },
  "stat.fences": (r, w) => ({ high: [[w.high - 0.5 * w.iqr, "This adds one IQR to Q3. The rule adds 1.5 × IQR."], [1.5 * w.iqr, "This is 1.5 × IQR. Add it to Q3."], [w.high - 1.5 * w.iqr, "This is Q3. Add 1.5 × IQR to it."]], iqr: [[Math.max(...r.xs) - Math.min(...r.xs), "This is the range, from the lowest to the highest. The IQR is Q3 − Q1."]] }),
  "stat.skew": (r) => ({ gap: [[(r.mean / r.median - 1) * 100, "This is a gap in %. The question asks for euros: subtract."]] }),
  "stat.independence": (r) => {
    const joint = [(r.both / r.total) * 100, "This is the share of all customers who did both."];
    return { pb: [joint], pba: [[joint[0], joint[1] + " “Given that they opened” means: divide by those who opened."], [(r.both / r.b) * 100, "This is P(opened | bought). The condition comes after the bar: divide by those who opened."]] };
  },
  "stat.binomial-spread": (r) => {
    const P = [(1 - r.p) ** r.n];
    for (let i = 1; i <= r.k; i++) P.push((P[i - 1] * (r.n - i + 1) * r.p) / (i * (1 - r.p)));
    return {
      sd: [[r.n * r.p * (1 - r.p), "This is the variance. Take its square root."], [Math.sqrt(r.n * r.p), "The factor (1 − p) is missing: √(n × p × (1 − p))."]],
      cdf: [[P.at(-1) * 100, `This is the probability of exactly ${r.k}. Add those of the smaller numbers, 0 included.`], [(sum(P) - P.at(-1)) * 100, `${r.k} itself is missing: “${r.k} or fewer” includes it.`], [(sum(P) - P[0]) * 100, "Zero conversions is missing."], [(1 - sum(P)) * 100, `This is the probability of more than ${r.k}.`]],
    };
  },
  "stat.normal-range": (r, w) => ({ share: [[100 - (100 - w.share) / 2, "This is everything below the upper bound. Take away what is below the lower bound."], [100 - w.share, "This is the share outside the two bounds."], [w.share / 2, "This is one side of the mean only."]] }),
  "stat.bias": (r) => ({ all: [[(r.satSubs + r.satOthers) / 2, "This is a simple average. The two groups do not have the same size: weight each one by its share."], [((100 - r.shareSubs) * r.satSubs + r.shareSubs * r.satOthers) / 100, "The two weights are swapped."]], survey: [[r.satOthers, "This is the later phone survey of the other customers."]] }),
  "stat.lln": (r) => ({ gap20: [[r.at[0], "This is the observed rate. The gap is its distance from the true rate."]], gap5000: [[r.at[2], "This is the observed rate. The gap is its distance from the true rate."]] }),
  "stat.ci": (r, w) => {
    const p = r.k / r.n, se = Math.sqrt((p * (1 - p)) / r.n) * 100;
    return { margin: [[se, "This is the standard error. Multiply it by 1.96."], [2 * w.margin, "This is the full width of the interval. The margin is half of it."]], low: [[p * 100 - se, "You used one standard error. Use 1.96 of them."]], high: [[p * 100 + se, "You used one standard error. Use 1.96 of them."]] };
  },
  "stat.n": (r, w) => ({
    n: [[w.n - 1, "Round up: with fewer, the margin is slightly larger than asked."], [Math.ceil((1.96 ** 2 * 0.25) / (r.mPts / 100) ** 2), "This uses 50% as the rate, the most careful choice. Use the rate you expect."]],
    n2: [[w.n * 2, "Half the margin needs four times as many, not twice: the margin is squared."], [w.n / 2, "A smaller margin needs more observations, not fewer."], [Math.ceil(w.n / 4), "A smaller margin needs more observations, not fewer: multiply by 4."]],
  }),
  "stat.correlation": (r) => ({ r: [[r.cov / r.sx ** 2, "This is the slope of the line. For r, divide by the two standard deviations."], [r.cov / r.sx, "Divide by both standard deviations, not only by the first."], [r.cov / r.sy, "Divide by both standard deviations, not only by the second."]] }),
  "stat.selection": (r) => ({ ratio: [[r.spendApp / r.spendOthers - 1, "This is how much more, as a part of the others' spend. “How many times” divides the two amounts."], [r.spendOthers / r.spendApp, upsideDown("the app users' spend", "the others' spend")]], diff: [[(r.spendApp / r.spendOthers - 1) * 100, "This is a difference in %. The question asks for euros: subtract."]] }),
  // ---------- Experiments ----------
  "exp.unit": (r) => ({ spu: [[r.users / r.sessions, upsideDown("the sessions", "the users")], [r.pageviews / r.sessions, "This is page views per session."], [r.pageviews / r.users, "This is page views per user."]] }),
  "exp.allocation": (r, w) => ({ treat: [[(r.daily * r.share) / 100, "This is one day. Multiply by the days of the test."]], control: [[(r.daily * (100 - r.share)) / 100, "This is one day. Multiply by the days of the test."], [w.treat + w.control, "This is everybody. Take away the treatment group."]] }),
  "exp.guardrail": (r) => ({ conv: [[(r.conv2 / r.conv1 - 1) * 100, "This is the relative change, in %. For points, subtract the two rates."]], ret: [[(r.ret2 / r.ret1 - 1) * 100, "This is the relative change, in %. For points, subtract the two rates."]] }),
  "exp.mde": (r, w) => ({ mde: [[w.mde / 2.8, "Multiply by 2.8 (1.96 + 0.84). Without it, this is only the standard error."], [(w.mde * 1.96) / 2.8, "This uses 1.96 alone. The 0.84 gives the 80% power: use 2.8."], [w.mde / Math.SQRT2, "The 2 under the root is missing: there are two groups."]] }),
  "exp.duration": (r, w) => ({ days: [[Math.ceil(r.need / r.daily), "This is enough for one group. The test needs two."], [w.days - 1, "Round up: on this day, some users are still missing."]], weeks: [[w.weeks / 7, "This is a number of weeks. The question asks for days."], [w.days, "This is not a whole number of weeks: each weekday must count the same number of times."]] }),
  "exp.pvalues": (r, w) => ({ sig: [[r.ps.length - w.sig, "These are the tests that are not significant. Count the p-values below 0.05."], [r.ps.filter((p) => p < 0.01).length, "The threshold here is 5%, not 1%."]] }),
  "exp.ztest": (r, w) => {
    const p = (r.k1 + r.k2) / (2 * r.n), se = Math.sqrt((p * (1 - p)) / r.n), d = Math.abs(r.k2 - r.k1) / r.n;
    return { pooled: [[2 * p * 100, "Divide by the users of both groups, not of one."]], se: [[se * 100, "The factor 2 is missing under the root: each group brings its own uncertainty."]], z: [[d / se, "The standard error used is that of one group. The factor 2 is missing under the root."], [1 / w.z, upsideDown("the difference", "its standard error")]] };
  },
  "exp.newcombe": (r) => ({ low: [[(r.b[0] - r.a[1]) * 100, "Subtracting the ends of the two intervals gives a range that is too wide. Combine the two distances with a root of squares."]], high: [[(r.b[1] - r.a[0]) * 100, "Subtracting the ends of the two intervals gives a range that is too wide. Combine the two distances with a root of squares."]] }),
  "exp.n": (r, w) => ({ n: [[2 * w.n, "This is the total for both groups. The question asks for one group."], [w.n - 1, "Round up."]] }),
  "exp.power-read": (r, w) => ({ hits: [[r.tests, "Even a real effect is not found every time: multiply by the power."], [r.tests * 0.05, "5% is the rate of false positives when nothing changes. Here every effect is real: use the power."]], misses: [[r.tests * 0.05, "5% is the rate of false positives. The misses are 1 − power."]] }),
  "exp.fisher": (r, w) => {
    const probs = r.shown.map(([, p]) => p), upper = sum(r.shown.filter(([x]) => x >= r.k2).map(([, p]) => p));
    return { p: [[upper, "This adds one side only. Two-sided: add every split at most as likely as the observed one."], [2 * upper, "This doubles one side: a real convention, but not the one asked here. Add every split at most as likely as the observed one."], [sum(probs.filter((p) => p < w.obs - 1e-4)), "The observed split itself is missing."]] };
  },
  "exp.which-test": (r) => ({ min: [[Math.min(r.cells[0], r.cells[2]) + Math.min(r.cells[1], r.cells[3]), "This adds two counts. Look for the smallest of the four cells."]] }),
  "exp.value": (r) => {
    const YEAR = "This is one month. The question asks for the first year.", at = (lift) => (r.visitors * lift * r.value) / 100;
    return { gLow: [[at(r.low), YEAR], [at(r.low) * 1200, "The lift is in points: 0.02 points is 0.0002 of the visitors."]], gMid: [[at(r.mid), YEAR], [at(r.mid) * 12 - r.cost, "This is the net gain. Here, give the contribution before the cost."]], gHigh: [[at(r.high), YEAR]], net: [[at(r.mid) - r.cost, "The gain is that of one month, but the cost is that of the year."], [at(r.low) * 12 - r.cost, "This is the net gain at the low end, not at the estimate."]] };
  },
  "exp.small-win": (r) => {
    const abs = (r.k2 - r.k1) / r.n;
    return { rel: [[abs * 100, "This is the lift in points. For a relative lift, divide it by the control rate."]], gain: [[r.monthly * abs * r.value, "This is one month. The question asks for a year."], [r.monthly * 12 * (r.k2 / r.k1 - 1) * r.value, "You used the relative lift. The extra orders come from the lift in points."], [r.monthly * 12 * abs * r.value - r.cost, "This is after the cost. The question asks for the contribution, then compares it with the cost."]] };
  },
  "exp.multiple": (r) => ({ fwer: [[r.k * r.a * 100, "Adding the 5% counts some cases twice. Use 1 − 0.95 to the power of the comparisons."], [(1 - r.a) ** r.k * 100, "This is the probability of no false positive at all. Take it away from 100%."]], bonf: [[r.a * r.k * 100, "Bonferroni divides the 5% by the comparisons; it does not multiply."]] }),
  "exp.peek": (r) => ({ ratio: [[r.rates.at(-1), "This is the rate itself, in %. Divide it by 5%."], [r.rates.at(-1) / r.rates[0], "This compares with the row of one look. The question compares with 5%."]] }),
  "exp.srm": (r, w) => ({ chi2: [[w.chi2 / 2, "This is one group. Add the same amount for the other one."], [w.chi2 * 2, "Each group is compared with its expected number, half of the total: not with the other group."]] }),
  "exp.novelty": (r) => ({ late: [[mean(r.weeks), "This is the average of all the weeks. Take weeks 3 and 4 only."], [mean(r.weeks.slice(1)), "Week 2 is still in it. Take weeks 3 and 4 only."], [r.weeks[2] + r.weeks[3], "This is the sum of the two weeks. Divide it by 2."]] }),
  "exp.holdout": (r) => {
    const ALL = "This counts every purchase of the exposed group. Some would have happened without the ads: use the incremental ones.";
    return { inc: [[r.ke - r.kh, "The two groups do not have the same size. Use the holdout's rate on the exposed group, then subtract."], [(r.kh / r.held) * r.exposed, "This is what would have happened without ads. Take it away from the purchases seen."]], rev: [[r.ke * r.aov, ALL], [(r.ke - r.kh) * r.aov, "The two groups do not have the same size. Use the holdout's rate on the exposed group first."]], iroas: [[(r.ke * r.aov) / r.spend, ALL]] };
  },
  "exp.incrementality": (r) => ({ share: [[(1 - r.incremental / r.attributed) * 100, "This is the share that would have happened anyway."]], roas: [[r.spend / (r.attributed * r.aov), upsideDown("the revenue", "the spend")]], iroas: [[r.spend / (r.incremental * r.aov), upsideDown("the revenue", "the spend")], [((r.attributed - r.incremental) * r.aov) / r.spend, "This uses the purchases that would have happened anyway."]] }),
  "mission.exp.effects": () => Object.fromEntries([["E1", 2.4, 2.52], ["E2", 3.2, 4.2], ["E4", 3.5, 4]].flatMap(([e, c, t]) => [[e + "abs", [[(t / c - 1) * 100, "This is the relative lift. For points, subtract the two rates."]]], [e + "rel", [[t - c, "This is the lift in points. For a relative lift, divide it by the control rate."], [((t - c) / t) * 100, "Divide by the control rate, the starting point, not by the treatment."]]]])),
  "mission.exp.tests": (r, w) => Object.fromEntries(["E1z", "E2z", "E4z"].map((k) => [k, [[w[k] * Math.SQRT2, "The standard error used is that of one group. The factor 2 is missing under the root."], [1 / w[k], upsideDown("the difference", "its standard error")]]])),
  "mission.exp.quality": (r, w) => ({ chi2: [[w.chi2 / 2, "This is one group. Add the same amount for the other one."], [w.chi2 * 2, "Each group is compared with its expected number, 50,000: not with the other group."]], n: [[2 * w.n, "This is the total for both groups. The question asks for one group."]] }),
  "mission.exp.value": () => ({
    e1gain: [[144000 - 240000, "This is after the licence. Here, give the contribution before the cost."]],
    e4net: [[165000, "The extra shipping is missing: €1.20 on every order under the new rule."], [165000 - 1500000 * 0.005 * 1.2, "The extra shipping is paid on every order under the new rule, not only on the added ones."]],
    e4low: [[1500000 * 0.00285 * 22, "The extra shipping is missing: €1.20 on every order under the new rule."]],
  }),
  // ---------- The delivery question ----------
  "mission.delivery.today": () => ({
    lamp: [[10, NO_FEE], [24 - 11 - 8 - 0.48, "The lamp costs less than €50: the customer also pays €5 of delivery."], [29 - 11 - 8 - 0.48, FEE_ON_ALL]],
    shelves: [[20, NO_FEE], [75 - 50 - 1.5, "The shelves cost €50 or more: today, their delivery is free for the customer."]],
    table: [[-3, NO_FEE], [120 - 78 - 2.4, "The parcel is missing: the shop pays €45 to send a table."]],
    mixed: [[23, NO_FEE], [168 - 100 - 3.36, "The parcel is missing: the shop pays €45 to send this order."]],
  }),
  "mission.delivery.limit": () => ({ shelves: [[18.6, "This is today's result. With the new limit, the customer also pays €5 of delivery."], [25, NO_FEE], [75 - 50 - 1.4, FEE_ON_ALL]], table: [[-5.4, "This is today's result. With the new limit, the customer also pays €5 of delivery."], [2, NO_FEE], [125 - 123 - 2.4, FEE_ON_ALL]] }),
  "mission.delivery.leave": () => ({ today: [[18.6, "This is one order. There are ten."]], stay: [[7, "With 7 customers, the shop earns €164.50: a little less than today. Round up."], [2, "This is how many customers may leave. The question asks how many must stay."]] }),
  "mission.delivery.compare": () => Object.fromEntries([["m130", 1134.84, 255.38], ["m200", 1149.54, 329]].map(([k, all, fresh]) => [k, [[all * 0.6, "Only the new orders can leave. Take 40% of what they bring, not of the whole result."], [all - fresh * 0.6, "You took away 60%. 40% leave."], [all - fresh, "This is the result if all of them leave. Only 40% do."]]])),
  // ---------- The SEO plan ----------
  "mission.seo.report": () => ({ all: [[10.88, "This is the average of the four rates. The lines do not have the same size: divide the total of the clicks by the total of the times shown."]], without: [[1.17, "This is the average of the three rates. Divide the total of the clicks by the total of the times shown."], [270 / 294, "Leave the name of the shop out of both totals: the clicks and the times shown."]] }),
  "mission.seo.orders": () => Object.fromEntries([["lamp", 113.04], ["shelves", 150.66], ["table", -31.1]].map(([k, all]) => [k, [[all, "This counts all the clicks at the target. Some of them come already today: use the difference between the two rates."]]])),
  "mission.seo.ads": () => ({ fresh: [[180, "These are the clicks that replace an ad. The others are new."]], orders: [[125.55, "This counts all the clicks. Those that replace an ad bring no new order."], [50.22, "This is for the clicks that replace an ad. They bring no new order."]], saved: [[54, "The shop saves the price of a click only when the click replaces an ad."], [90, "The shop saves the price of a click only when the click replaces an ad."]], total: [[75.33, "The shop also saves money on the ads. Add it."], [39.33, "The money saved on the ads is a gain: add it."]] }),
  "mission.seo.payback": () => ({
    year: [[641.12, "This counts the full gain from the first month. Months 1 to 3 bring nothing, and months 4 to 6 only half."], [213.2, "The €40 of each month is missing."]],
    later: [[1611.68, "This counts the full gain from the first month. Months 1 to 3 bring nothing, and months 4 to 6 only half."], [1423.76, "The €40 of each month is missing."]],
    month: [[13, "After 13 months, the plan is still at −€105.04."], [9, "This counts the full gain from the first month. The pages need time to rise."]],
  }),
  // ---------- Did the work pay? ----------
  "mission.proof.rise": () => ({ both: [[411.9, "This is November ÷ January. A rise is the difference ÷ January: 100 less."], [75.72, "You divided by November. A rise is compared with the start: divide by January."], [354.17, "This is the average of the two rises. Add the clicks of the two pages first."]], others: [[150, "This is November ÷ January. A rise is the difference ÷ January: 100 less."], [33.33, "You divided by November. Divide by January."]] }),
  "mission.proof.due": () => ({ lampAlone: [[120, "This is January. Without the work, the page would still have followed the season."], [60, "This is what the season adds. The page keeps its 120 clicks of January too."]], lamp: [[70, "This is November − January. A part of it is the season."]], shelves: [[585, "This is November − January. A part of it is the season."]] }),
  "mission.proof.worth": () => ({ moved: [[20, "The ads rose by 20 clicks, but the season alone would have given 600. Compare with 600."], [-20, "The ads rose by 20 clicks, but the season alone would have given 600. Compare with 600."]], fresh: [[540, "Some of these clicks left the ads: they are not new customers."]], november: [[100.44, "The shop also saves the price of the clicks that left the ads. Add it."], [150.66, "This counts all the clicks as new. Some of them left the ads."], [186.66, "This counts all the clicks as new. Those that left the ads bring no new order."]], usual: [[204.66, "January is quieter than November: divide by the season, do not multiply."], [68.22, "To undo “× 1.5”, divide by 1.5. Half less is not the same."]] }),
  "mission.proof.next": () => ({ shelves: [[50.96, "€40 is for the two pages. One page costs €20."], [90.96, "Take away the follow-up of this page."]], lamp: [[1.26, "Take away the follow-up of this page."], [-38.74, "€40 is for the two pages. One page costs €20."], [18.74, "The follow-up costs more than the page brings: the result is negative."]], again: [[15, "After 15 months, a little is still to pay. Round up."], [9, "This leaves out the follow-up of €20 a month."], [84, "The €1,700 is already spent. Only the new price counts."]] }),
  // ---------- The open day ----------
  "mission.openday.channels": () => ({ news: [[0.15, "This is the share as a number. The field wants a percentage: multiply by 100."], [6.67, "This is visits ÷ places. Turn it over: places ÷ visits."], [64.29, "This is the part of the newsletter in all the bookings. Divide by the visits from the newsletter."]], group: [[0.05, "This is the share as a number. The field wants a percentage: multiply by 100."], [20, "This is visits ÷ places. Turn it over: places ÷ visits."], [17.14, "This is the part of the group in all the bookings. Divide by the visits from the group."]], cafe: [[0.52, "This is the share as a number. The field wants a percentage: multiply by 100."], [1.92, "This is visits ÷ places. Turn it over: places ÷ visits."], [18.57, "This is the part of the café in all the bookings. Divide by the visits from the café."]], all: [[24, "This is the average of the three rates. The café had 50 visits and the newsletter 600: add up the places, add up the visits, then divide."], [72, "Rates of different groups cannot be added. Add up the places and the visits first."], [0.12, "This is the share as a number. The field wants a percentage: multiply by 100."]] }),
  "mission.openday.came": () => ({ growth: [[34.07, "You divided by the visitors of this year. Growth starts from last year: divide by 60."], [31, "This is the number of people. Divide it by the 60 visitors of last year."], [151.67, "This is this year as a part of last year. The growth is what goes over 100."], [75, "This is the growth of the bookings. The question is about the people who came."]], last: [[133.33, "Turn it over: people who came ÷ places booked."], [25, "This is the share of the people who did not come."]], share: [[153.85, "Turn it over: people who came ÷ places booked."], [35, "This is the share of the people who did not come."]], points: [[10, "The size is right. The share went down: write a minus sign."], [-13.33, "This is the fall in percent. In points, subtract the two shares."], [13.33, "This is the fall in percent. In points, subtract the two shares."]] }),
  "mission.openday.spent": () => ({ total: [[21, "These are averages for one visitor. Multiply each one by its number of visitors."], [955.5, "This uses the average of the two averages. Find the sales of each half, then add."], [364, "This is the morning. Add the afternoon."], [455, "This is the afternoon. Add the morning."]], each: [[10.5, "This is the average of the two averages. The afternoon had more visitors: divide the sales of the day by 91."], [5.85, "Divide by the people who came, 91, and not by those who booked."]] }),
  "mission.openday.again": () => ({ left: [[491.4, "This is what the things sold cost. 40% is left, not 60%."], [519, "You took the cost of the day away first. Here, take 40% of the sales."]], result: [[519, "The things sold must be paid too: only 40% of the €819 is left before the cost of the day."], [207.6, "Take 40% of the sales first, then take the whole cost of the day away."], [-27.6, "The shop does not lose money here: €327.60 is more than €300."]], need: [[83, "With 83 visitors, a little of the cost is not paid. Round up."], [34, "This counts the whole €9. Only 40% of it, €3.60, is left to pay for the day."], [33, "This counts the whole €9. Only 40% of it, €3.60, is left to pay for the day."]], missing: [[105, "This is how many people would have come. Take away the 91 who came."], [49, "These are all the people who did not come. Last year too, some stayed at home."], [35, "This is how many would still stay at home. The question is about those who would come."]] }),
  // ---------- The bigger basket ----------
  "mission.basket.order": () => ({ before: [[46, "This is the median, the order in the middle. The average is revenue ÷ orders."]], shown: [[47, "This is the median, the order in the middle. The average is revenue ÷ orders."], [52, "This leaves out the restaurant. Here, count every order."], [61, "This is the figure of the tool, rounded. Give the cents."]], after: [[20800 / 401, "Take the restaurant out of the number of orders too: 400."], [61, "The restaurant is out of the count, but its €3,600 are still in the revenue."], [47, "This is the median, the order in the middle. The average is revenue ÷ orders."]] }),
  "mission.basket.chance": () => ({ one: [[0.08, "You divided by 400. Divide by its square root: 20."], [600, "Divide by √400, do not multiply."], [2.12, "This is the error of the difference. The question asks for one average."]], low: [[-0.94, "This is the error of one average. Use the error of the difference: €2.12."], [-0.12, "The error is not multiplied by 1.96."], [2.16, "The size is right, but the lowest value is below zero: write a minus sign."], [47.84, "This is around the average of October. The question is about the change: €2."], [-3.88, "Errors do not add up directly: √(1.5² + 1.5²) is €2.12, and not €3."]], high: [[4.94, "This is the error of one average. Use the error of the difference: €2.12."], [4.12, "The error is not multiplied by 1.96."], [4.16, "This is what you add. Start from the €2."], [7.88, "Errors do not add up directly: √(1.5² + 1.5²) is €2.12, and not €3."], [56.16, "This is around an average. The question is about the change: €2."]] }),
  "mission.basket.visitor": () => ({ orderBlock: [[1.06, "This is for one visitor. The average order divides by the orders."], [5280 / 108, "These are the orders of the other group."]], orderPlain: [[1.08, "This is for one visitor. The average order divides by the orders."], [5400 / 88, "These are the orders of the other group."]], visitBlock: [[60, "This is for one order. Divide by the visitors: 5,000."], [1.76, "This is the share of visitors who ordered. The question asks for their revenue."], [0.53, "Each group has 5,000 visitors, not 10,000."]], visitPlain: [[50, "This is for one order. Divide by the visitors: 5,000."], [2.16, "This is the share of visitors who ordered. The question asks for their revenue."], [0.54, "Each group has 5,000 visitors, not 10,000."]] }),
  "mission.basket.worth": () => ({ need: [[10, "This is what must be left after the costs. Only 40% of the revenue is left, so more revenue is needed."], [4, "This is 40% of the €10. Divide by 0.4: more revenue is needed, not less."], [150, "The €600 must come back in 6 months, not in one."], [60, "This is what must be left for 1,000 visitors if the money came back in one month."], [250, "This is for all the visitors of a month. The question asks for 1,000 of them."], [0.03, "This is for one visitor. The question asks for 1,000 of them."], [16.67, "Only 40% of the revenue is left after the costs, not 60%."]], group: [[393380, "The variation of both groups counts: multiply by 2."], [628, "Square 627.2, then multiply by 2."], [1255, "Square 627.2 before you multiply by 2."], [1573520, "This is for the two groups together."], [786759, "Round up: this number of visitors is a minimum."]], wait: [[79, "There are two groups. Together, they need twice as many visitors."], [157, "After 157 months, some visitors are still missing. Round up."], [14, "This is in years. The question asks for months."]] }),
  // ---------- Should we pay for these clicks? ----------
  "mission.advert.first": () => ({ leaves: [[20.4, "This is the price. Take away the €9.40 that one lamp costs."], [9.4, "This is the cost of a lamp. Take it away from the price."], [14.6, "This is with the usual price. During the offer, the lamp sells at €20.40."]], each: [[0.25, "This is the price of a click. Divide the €500 of the week by the lamps sold."], [500, "This is for the whole week. Divide it by the 6 lamps."], [333.33, "These are the clicks for one lamp. Each one costs €0.25."]], result: [[434, "It is a loss: write a minus sign."], [66, "This is what the lamps leave. Take away the €500 of the clicks."], [-500, "This is the price of the clicks. The 6 lamps bring something back."], [-377.6, "This counts the whole price of the lamps. Each one leaves €11."]] }),
  "mission.advert.page": () => ({ rate: [[0.02, "This is a share as a number. The field wants a percentage: multiply by 100."], [0.3, "This is the old page."], [1, "Divide by the 1,000 clicks of the new page, and not by all of them."], [50, "These are the clicks for one lamp. Divide the other way: 20 ÷ 1,000."]], worth: [[0.41, "This uses the price of the lamp. A lamp leaves €11."], [12.5, "This is the advert paid for one lamp. A click is worth €11 × 2%."], [22, "Multiply €11 by 2%, which is 0.02."], [0.25, "This is what a click costs. What does it bring?"]], result: [[30, "The clicks cost more than the lamps bring: write a minus sign."], [220, "This is what the lamps leave. Take away the €250 of the clicks."], [-280, "This half has 1,000 clicks: €250, and not €500."], [158, "This counts the whole price of the lamps. Each one leaves €11."]] }),
  "mission.advert.words": () => ({ name: [[198, "This is what the lamps leave. Take away the €30 of the clicks."], [337.2, "This counts the whole price of the lamps. Each one leaves €11."]], wood: [[297, "This is what the lamps leave. Take away the €270 of the clicks."], [280.8, "This counts the whole price of the lamps. Each one leaves €11."], [-27, "The lamps bring more than the clicks cost: no minus sign."]], cheap: [[189, "It is a loss: write a minus sign."], [11, "This is what the lamp leaves. Take away the €200 of the clicks."], [-200, "One lamp was sold: it brings €11 back."], [-179.6, "This counts the whole price of the lamp. It leaves €11."]] }),
  "mission.advert.name": () => ({ added: [[18, "This is what the tool counts. Without the advert, 20 lamps were sold anyway."], [15, "Without the advert, 15 more people used the free result. How many lamps are missing in all?"], [-2, "With the advert, there are 23 lamps in all: the free result sold 5 of them."], [23, "This is the whole week with the advert. Take away the week without it."], [-3, "The week with the advert sold more: no minus sign."]], real: [[33, "This is what the 3 lamps leave. Take away the €30 of the advert."], [168, "This counts the 18 lamps of the tool. The advert adds 3."], [31.2, "This counts the whole price of the lamps. Each one leaves €11."]], max: [[0.3, "This is what the shop pays today. What is a click worth?"], [0.61, "This uses the price of the lamp. A lamp leaves €11."], [3, "This is the part of the clicks that buy, in %. Multiply €11 by 3%."], [33.33, "These are the clicks for one lamp. Divide €11 by this number."]] }),
  // ---------- Should the lamp cost more? ----------
  "mission.price.wood": () => ({ now: [[40, "This is the price. Take away what one lamp costs."], [24, "This is the cost of a lamp. Take it away from the price."], [13, "This is January, with the wood. Today, a lamp costs €24."], [8000, "This is for the whole month. The question asks for one lamp."]], later: [[16, "This is today. From January, add €3 to the cost."], [10, "The wood is counted twice."], [19, "The wood adds to the cost: what is left goes down."], [27, "This is the new cost of a lamp. Take it away from €40."]], month: [[6500, "This is what January leaves. Compare it with today."], [3, "This is for one lamp. Multiply by the 500 lamps."], [8000, "This is what today leaves. Compare it with January."], [-1500, "The label already says “less”: write the size, without the minus sign."]], same: [[615, "615 lamps leave €7,995: a little less than today. Round up."], [116, "These are the lamps to add. The question asks for all the lamps."], [594, "What a lamp leaves goes down by 18.75%, but the lamps must go up by more than that: divide €8,000 by €13."], [500, "This is today. Each lamp leaves less in January, so more are needed."]] }),
  "mission.price.lose": () => ({ raised: [[20, "This leaves out the wood. In January, a lamp costs €27."], [4, "This is the rise of the price. Take the cost of a lamp away from €44."], [13, "This is what a lamp leaves at €40."]], floor: [[382, "382 lamps leave €6,494: a little less. Round up."], [471, "This brings back the money of today. In January, the choice is between the two prices with the new cost."], [117, "These are the lamps that can be lost. The question asks for the ones to sell."], [325, "You used €20 for a lamp. With the wood, it leaves €17."]], lose: [[76.6, "This is the part to keep. Take it away from 100%."], [30.55, "Divide by the 500 lamps of today, and not by the 383."], [117, "This is a number of lamps. Divide it by 500."], [0.23, "This is a share as a number. The field wants a percentage: multiply by 100."], [5.8, "This compares with the money of today. In January, the wood costs more with both prices."]] }),
  "mission.price.trial": () => ({ south: [[8, "Sales went down: write a minus sign."], [-8.7, "Divide by the four weeks before: 300."], [92, "This is what is left of the sales. The change is this minus 100."], [-24, "This is a number of lamps. Divide it by 300."], [-0.08, "This is a share as a number. The field wants a percentage: multiply by 100."]], alone: [[242, "This takes away 8 lamps. The south lost 8 in 100: multiply 250 by 0.92."], [226, "This takes away the 24 lamps of the south. The north is smaller: use the percentage."], [250, "This forgets the season. The south lost 8% without any new price."], [207, "This is what the north really sold."], [270, "The south went down, not up."]], effect: [[-17.2, "This still holds the season. Compare the 207 lamps with the 230 of the line above."], [-17, "This still holds the season. Compare the 207 lamps with the 230 of the line above."], [-9.2, "This subtracts the two changes. It is close, but the season works on what is sold: divide 207 by 230."], [10, "Sales went down: write a minus sign."], [-11.11, "Divide by the lamps expected without the new price: 230."], [-23, "This is a number of lamps. Divide it by 230."]] }),
  "mission.price.month": () => ({ left: [[8500, "This keeps the 500 lamps. With 10% fewer, 450 are sold."], [19800, "This is the revenue. Take away the €27 of each lamp."], [9000, "This leaves out the wood. In January, a lamp leaves €17."], [5850, "This is with €13 for a lamp, the old price."]], gain: [[-350, "This compares with the time before the wood went up. In January, €40 leaves €6,500."], [2000, "This keeps the 500 lamps. With 10% fewer, 450 are sold."], [-200, "This is the change of the revenue. Compare what is left."], [7650, "This is what is left. Take away the €6,500 of the old price."]], revenue: [[200, "It goes down, from €20,000 to €19,800: write a minus sign."], [2000, "This keeps the 500 lamps. With 10% fewer, 450 are sold."], [-2000, "This keeps the old price. The 450 lamps are sold at €44."], [19800, "This is the new revenue. The question asks for the change."]], twice: [[6800, "This is what is left. Take away the €6,500 of the old price."], [2300, "This is twice the gain. When sales fall more, the gain gets smaller."], [575, "The gain is not cut in two. Start again from the lamps: 400 × €17."], [-1200, "This compares with the time before the wood went up. In January, €40 leaves €6,500."]] }),
  // ---------- Do AI assistants recommend us? ----------
  "mission.answers.asked": () => ({ all: [[0.53, "This is the share as a number. The field wants a percentage: multiply by 100."], [21, "This is the number of answers. Divide it by the 40 answers."], [47.5, "This is the share of the answers that do not name the shop."]], real: [[2.5, "You divided by the 40 answers. Only 20 of them come from the questions without the name."], [0.05, "This is the share as a number. The field wants a percentage: multiply by 100."], [100, "These are the questions that contain the name of the shop. The question asks for the two others."], [95, "This is the share of the answers that do not name the shop."]] }),
  "mission.answers.chance": () => ({ rise: [[6, "This is the number of answers. Compare the shares: 20 ÷ 200 and 14 ÷ 200."], [42.86, "This is the growth in percent. In points, subtract the two shares."], [0.03, "This is a share as a number. In points, multiply by 100."], [-3, "June minus May, and not the other way."]], low: [[0.22, "The error is not multiplied by 1.96."], [2.46, "The size is right, but the lowest value is below zero: write a minus sign."], [-0.54, "This is the error of May alone. Join the errors of the two months."], [-4.69, "Errors do not add up directly: take the square root of the sum of their squares."], [-0.02, "This is written as a share. In points, multiply by 100."]], high: [[5.78, "The error is not multiplied by 1.96."], [5.46, "This is what you add. Start from the 3 points."], [6.54, "This is the error of May alone. Join the errors of the two months."], [10.69, "Errors do not add up directly: take the square root of the sum of their squares."], [0.08, "This is written as a share. In points, multiply by 100."]] }),
  "mission.answers.brings": () => ({ assistant: [[0.03, "This is the orders for one visit. Multiply by what an order leaves: €22."], [2.5, "This is the share of visits that become an order. Multiply it by €22, as a share: 0.025."], [66, "This is for the whole month. Divide by the 120 visits."], [22, "This is for one order. Most visits bring none: divide by the visits."], [40, "This is the number of visits for one order."]], search: [[0.02, "This is the orders for one visit, rounded. Multiply by what an order leaves: €22."], [1.5, "This is the share of visits that become an order. Multiply it by €22, as a share: 0.015."], [1320, "This is for the whole month. Divide by the 4,000 visits."], [66.67, "This is the number of visits for one order."]], month: [[0.55, "This is for one visit. Count the three orders."], [2640, "You multiplied the visits by €22. Only the orders leave money."], [1320, "This is the line of the search engines."], [22, "This is for one order. There were three."]] }),
  "mission.answers.price": () => ({ orders: [[18, "18 orders leave €396: a little less than the price. Round up."], [6, "This is the price for one visit or for the orders of June. Divide €400 by the €22 that one order leaves."], [16, "These are more orders, on top of the three of June: do not take them away."], [22, "Add nothing: the question asks for the orders that pay for the subscription."]], visits: [[727, "This uses 18.18 orders. An order is whole: start from 19."], [728, "This uses 18.18 orders. An order is whole: start from 19."], [1267, "This is the rate of the search engines, 1.5%. The assistants have 2.5%."], [48, "Turn it over: divide the orders by 0.025, do not multiply."], [880, "This is all the visits. The question asks for the ones to add to the 120."]], times: [[6.33, "This compares only the added visits. Count the 120 of June too."], [0.14, "Turn it over: the visits needed ÷ the visits of June."], [880, "This is the number of visits. Divide it by the 120 of June."]] }),
  // ---------- Who made the sale? ----------
  "mission.claims.sum": () => ({ claimed: [[3000, "These are the real orders. Add up the three reports."], [2300, "This counts each order once. The three reports count some of them several times."]], touched: [[3000, "700 of these orders met none of the three channels."], [1200, "These orders met one channel only. Those that met two or three count too."], [1100, "These orders met several channels. Those that met only one count too."]], over: [[600, "This compares with all the orders. The tools could only claim the 2,300 that met a channel."], [1100, "This is the number of orders claimed more than once. 200 of them are claimed three times."]] }),
  "mission.claims.rules": () => ({ lastSocial: [[1400, "This counts every order that met social. Count only the lines that end with it."], [1100, "These are the orders where social comes first and is not alone. Look at the end of the line."]], sharedSocial: [[1400, "Each order is shared between its channels: with two of them, social gets half."], [750, "The line with three channels gives social a third of its orders."], [850, "With three channels, each one gets a third, and not a half."]], lastSearch: [[1300, "This counts every order that met search. In one line, e-mail comes last."], [500, "Search is also last after social."]], sharedSearch: [[1300, "Each order is shared between its channels: with two of them, search gets half."], [800, "The line with three channels gives search a third of its orders."], [900, "With three channels, each one gets a third, and not a half."]] }),
  "mission.claims.off": () => ({ social: [[720, "This is for one half and for three months."], [240, "This is for one half of the country. The two halves count."], [1440, "This is for three months. Divide by 3."], [1400, "This is what the tool claims. Use the two halves of the test."]], search: [[180, "This is for one half and for three months."], [60, "This is for one half of the country. The two halves count."], [360, "This is for three months. Divide by 3."], [1300, "This is what the tool claims. Use the two halves of the test."]] }),
  "mission.claims.decide": () => ({ social: [[21600, "Take away the price of the adverts."], [48600, "This uses the claims of the tool. Use the extra orders of the test."]], search: [[5400, "Take away the price of the adverts."], [6600, "The size is right, but search costs more than it brings: write a minus sign."], [46500, "This uses the claims of the tool. Use the extra orders of the test."]], best: [[10935, "Take away the price of the adverts."], [1065, "The size is right, but search still costs more than it brings: write a minus sign."], [14955, "This is social at its highest. The question is about search."]], worst: [[16245, "Take away the price of the adverts."], [-12000, "This is search at its lowest. The question is about social."]] }),
  // ---------- Can the assistant write our product pages? ----------
  "mission.drafts.read": () => ({ same: [[5, "Two of these are different in the sheet, or are not in it. Read the bulb and the guarantee again."], [4, "One of these is different in the sheet, or is not in it."]], against: [[4, "The sheet says nothing about the customers, nor about the oil. This is not the same as saying the opposite."], [1, "There are two: look at the bulb and at the guarantee."]], unknown: [[4, "The bulb and the guarantee are in the sheet: it says something else."], [1, "There are two: look at the last two statements."]] }),
  "mission.drafts.trial": () => ({ ready: [[85, "This also counts the drafts with a sentence to improve. They are true, but not ready."], [26, "This is the number of drafts. Divide it by 40."], [13, "This divides by the 200 pages. The trial has 40 drafts."]], wrong: [[6, "This is the number of drafts. Divide it by 40."], [35, "This also counts the 8 drafts that are true, with a sentence to improve."], [23.08, "You divided by the good drafts. Divide by the whole trial."], [3, "This divides by the 200 pages. The trial has 40 drafts."]], pages: [[6, "This is the number in the trial. Take the same share of 200 pages."], [70, "This also counts the drafts that are true, with a sentence to improve."]] }),
  "mission.drafts.cost": () => ({ minutes: [[240, "This is only the reading. Add the sentences to improve and the drafts to repair."], [92, "All the 40 drafts are read first: add 6 minutes for each."], [800, "Only 8 drafts are improved and 6 are repaired, not all 40."]], each: [[4.15, "Add the price of the draft: €0.10."], [166, "This is the price of the 40 texts. Divide it by 40."], [249.1, "An hour has 60 minutes: divide the minutes by 60 first."], [166.1, "This is the price of the 40 texts. Divide it by 40 before you add the draft."]], saved: [[1550, "Take away the €300 of preparation."], [2080, "This counts the price of the drafts only. A finished text costs more: someone reads it."], [2100, "This leaves out the price of each text. Take it away for the 200 pages."]], from: [[38, "After 38 pages, a little is still to pay. Round up."], [25, "This divides by the €12 of the copywriter. One page saves less: take away its own price."], [71, "This divides by the price of a text. Divide by what one text saves."], [26, "One text costs more than its draft: someone reads it."]] }),
  "mission.drafts.skip": () => ({ returns: [[120, "These are the orders on the false pages. 20% of them come back."], [6, "This takes 20% of the pages. Take 20% of their orders."], [160, "Only 30 pages have a false statement, not the 200."]], lost: [[1080, "This counts every order on the false pages. 20% of them come back."], [24, "This is the number of returns. Each one costs €9."], [1440, "Only 30 pages have a false statement, not the 200."]], months: [[3, "After 3 months, a little is still to pay. Round up."], [1, "This is the price for the 30 false pages. All 200 are read, as nothing shows which ones are false."], [8, "This is the price of a copywriter. The check costs €4.15 a text."]] }),
  // ---------- The Monday report ----------
  "mission.monday.read": () => ({ small: [[400 + 800 - 610, "Start from this week alone: €800."], [210, "This is taken from the week before. The hotel ordered this week."], [1005, "Start from the clean week, €800, and not from the figure of the dashboard."]], change: [[31.15, "This is the change with the hotel. Use what is left without it."], [34.43, "The size is right, but revenue went down: write a minus sign."], [65.57, "This is the week as a percentage of the one before. Take away 100 to keep only the change."], [-50, "You compared with this week. Compare with the week before: €610."], [52.5, upsideDown("this week", "the week before")]], share: [[65.57, "Divide by the revenue of this week, €800, and not of the week before."], [200, upsideDown("the order of the hotel", "the week")], [28.47, "Divide by the clean week, €800, and not by the figure of the dashboard."]] }),
  // ---------- Should we win back quiet customers? ----------
  "mission.market.sale": () => ({
    lamp: [[40, "The commission is missing: 15% of €90."], [34, "The commission is 15% of the price, and not of what is left after the cost."], [76.5, "The product, its box and its delivery cost €50 too."]],
    shelf: [[26, "The commission is missing: 15% of €60."], [22.1, "The commission is 15% of the price, and not of what is left after the cost."], [51, "The product, its box and its delivery cost €34 too."]],
    box: [[6, "The commission is missing: 15% of €20."], [5.1, "The commission is 15% of the price, and not of what is left after the cost."], [17, "The product, its box and its delivery cost €14 too."]],
  }),
  "mission.market.trial": () => ({
    lamp: [[1590, "Take away its adverts, €300."]], shelf: [[1700, "Take away its adverts, €200."]], box: [[720, "Take away its adverts, €900."], [180, "The adverts cost more than the sales leave: the result is negative."]],
    total: [[2610, "The subscription is missing: two months at €55."], [2555, "The subscription is paid for two months."], [2860, "The boxes lost €180: take this amount away, and do not add it."], [4010, "The adverts and the subscription are missing."]],
  }),
  "mission.market.moved": () => ({
    lamps: [[25, "The season took 5 lamps: without the trial, our site would have sold 95, and not 100."]], shelves: [[13, "The season took 3 shelves: without the trial, our site would have sold 57, and not 60."]],
    lost: [[1212, "This counts the sales that the season took too. Use 20 lamps and 10 shelves."], [30, "This is a number of sales. Multiply each product by what it leaves on our site."], [720, "These are the lamps. Add the shelves."], [240, "These are the shelves. Add the lamps."], [700, "This is what they leave on the marketplace. The question asks for our own site."]],
    added: [[2500, "This is the result of the trial. Take away what our own site lost."], [3460, "Our site lost these sales: take their amount away, and do not add it."]],
  }),
  "mission.market.plan": () => ({
    two: [[1830, "Take the subscription away: two months at €55."], [1540, "This is the trial with the small box."], [2680, "Take away the sales that only changed place."]],
    year: [[20640, "€1,720 is for two months: there are six times two months in a year."], [3440, "This is for four months."]],
    limit: [[10.56, "This is what can be added to the 15% of today."], [44.44, "This leaves out the adverts and the sales that changed place."], [38.89, "This leaves out the sales that changed place."], [29.44, "Add a part of the price, and not of what the lamp leaves."]],
  }),
  "mission.record.sales": () => ({
    growth: [[80, "This is the growth of the orders. Each order was also cheaper."], [153, "This is November as a share of October. The growth is what was added."], [34.64, "Divide by October, and not by November."]],
    october: [[40000, "This is the revenue. Take away the €56 that each order costs."], [28000, "This is what the orders cost. The question asks for what is left."]],
    november: [[61200, "This is the revenue. Take away the €56 that each order costs."], [21600, "In November, one order leaves €68 − €56 = €12, and not €24."], [18360, "The 15% is taken from the price of €80, and not from the €24 that is left."]],
  }),
  "mission.record.returns": () => ({
    today: [[22, "This is the first week. Add the four weeks, then divide by the 900 orders."], [12.75, "Do not take the average of the four shares: the weeks do not have the same number of orders."], [104, "This is a number of orders. Divide it by the 900."]],
    back: [[104, "This is until today. Take the share of the first week for the 900 orders."], [90, "This is the share of October. Use the first week of November."]],
    october: [[10800, "Take away the cost of the 50 returns."], [11300, "An order that comes back leaves nothing: count the 450 that were kept."]],
    november: [[8424, "Take away the cost of the 198 returns."], [8028, "An order that comes back leaves nothing: count the 702 that were kept."], [8096, "This stops on 4 December. More parcels will come back."]],
  }),
  "mission.record.adverts": () => ({
    extra: [[1040, "This is what the tools claim together. Take the 900 orders of the till away."], [-140, "The sign is the wrong way round: start with what the tools claim."]],
    october: [[13100, "The adverts are a cost: take them away."], [4100, "October had €3,000 of adverts, and not €6,000."]],
    november: [[348, "The adverts cost more than the orders left: write a minus sign."], [11652, "The adverts are a cost: take them away."], [2652, "November had €6,000 of adverts, and not €3,000."]],
  }),
  "mission.record.december": () => ({
    october: [[22.44, "Divide by the 500 orders sent, and not by the 450 that were kept."], [24, "This is an order that is kept. Some of them come back."]],
    november: [[8.05, "Divide by the 900 orders sent, and not by the 702 that were kept."], [12, "This is an order that is kept. Some of them come back."]],
    needed: [[2085, "With 2,085 orders, a little is still missing: round up."], [1131, "December must pay its adverts first: add the €6,000."], [956, "The adverts are paid by the orders, but December must also leave €7,100."], [1092, "One order leaves €6.28 once the returns are paid, and not €12."]],
  }),
  "mission.winter.usual": () => ({
    october: [[-3000, "This is the change of the month. Add what was in the bank."], [30000, "Take away what is paid."]],
    november: [[8000, "Begin with the end of October, and not with 1 October."], [-4000, "This is the change of the month. Add the end of October."]],
    december: [[21000, "Begin with the end of November, and not with 1 October."], [9000, "This is the change of the month. Add the end of November."]],
  }),
  "mission.winter.hotel": () => ({
    earn: [[12000, "This is what the hotel pays. Take away what the lamps cost."], [6600, "This is what the lamps cost. Take it away from the price."]],
    november: [[10400, "The hotel pays in February. In November, only the wood is paid."], [11600, "The wood is paid: the money leaves the account."]],
    december: [[19400, "The hotel pays in February: 10 December + 60 days."], [14000, "The wood of November is still paid."]],
  }),
  "mission.winter.adverts": () => ({
    earn: [[8400, "This is before the adverts. Take away their €6,000."], [4800, "Each lamp also costs a parcel of €10."], [12000, "The lamps must also be made and sent."]],
    need: [[6000, "The lamps to sell must also be made in November."], [15600, "The parcels are paid in December."]],
    november: [[-7600, "The 240 lamps must also be made in November."], [-8200, "This is without the hotel. Take both projects."]],
    december: [[12200, "The parcels must be paid too: €10 for each lamp."], [3200, "This is the end of November plus the sales. December also has its usual receipts and payments."], [16400, "This is without the hotel. Take both projects."]],
  }),
  "mission.winter.help": () => ({
    november: [[-8800, "The supplier also waits until December."], [-8200, "The hotel also pays its deposit in November."], [3800, "The hotel pays half of the €12,000 now, and not all of it."]],
    borrow: [[2200, "This brings the account to zero. The owner wants €2,000 in it."]],
    interest: [[378, "This is the interest of a year. Take one month."], [37.8, "This is 9% for a tenth of a year. A month is a twelfth."]],
    half: [[8000, "Pay the interest of the loan too."], [15768.5, "This is the good case. In the bad one, 120 lamps are not sold."], [6768.5, "The parcels of the lamps not sold are not paid either."]],
  }),
  "mission.recall.signal": () => ({
    wrote: [[0.33, "This divides by all the lamps. The 4 messages come from batch B: divide by its 500 buyers."], [4, "This is a number of people. Divide it by the 500 buyers of batch B."], [10, "This divides by the 40 tested lamps. The people who wrote are among the 500 buyers."]],
    rate: [[6, "This is a number of lamps. Divide it by the 40 tested."], [7.5, "This counts the tests of batch A too. Keep batch B only."], [1.2, "This divides by the lamps sold. Divide by the 40 tested."]],
    hot: [[180, "This counts batch A too. The 15% comes from batch B only."], [4, "These are the people who wrote. Use the share of the tests."], [6, "These are the lamps found in the test. Take the same share of the 500 sold."]],
  }),
  "mission.recall.wait": () => ({
    sold: [[8, "This is one day. The laboratory needs 10."]], hot: [[80, "These are all the lamps sold while we wait. 15% of them are too hot."], [75, "These are the lamps too hot among those already sold. Take 15% of the new ones."]],
    gain: [[3600, "€45 is the price. One lamp leaves €18."], [216, "All the lamps sold leave something, and not only the hot ones."]],
    back: [[3600, "Add the parcel: €6 for each lamp."], [612, "Nobody knows which ones are too hot: all of them come back."], [2640, "The customer gets the whole €45 back, and not what is left after our gain."]],
  }),
  "mission.recall.reach": () => ({
    all: [[38.18, "Each place does not weigh the same. Divide all the answers by all the lamps."], [62.5, "This is our own site only."], [52, "This is the share without an answer."], [240, "This is a number of people. Divide it by the 500 lamps of batch B."]],
    town: [[2, "Divide by the 110 lamps sold in town, and not by the 500."], [90.91, "This is the share without an answer."], [4.17, "Divide by the lamps sold in town, and not by all the answers."]],
    out: [[240, "These are the people who answered. The others are the question."], [120, "This is our own site only. Add the two other places."]],
    hot: [[36, "This takes 15% of the people who answered."], [75, "This is for the whole batch. Take 15% of the lamps without an answer."]],
  }),
  "mission.recall.cost": () => ({
    now: [[12240, "Only 90 people want the money. The 150 others get a base for €14."], [6150, "Add the parcel of the 90 refunds: €6 each."], [3360, "90 people want their money back: €51 each."]],
    like: [[6690, "This is for the 240 answers. There are 500 buyers."], [7246.75, "Divide by the 240 answers first, then multiply by 500."]],
    most: [[22500, "Add the parcel: €6 for each lamp."], [7000, "This is if all of them choose the base."], [61200, "Batch B has 500 lamps. This counts batch A too."]],
  }),
  "mission.quiet.who": () => ({ back: [[72, "This is a number of customers. Divide it by the 200 of January."], [64, "This is the share of the quiet ones. The question asks for those who ordered again."], [56.25, "You divided by the quiet customers. Divide by all the 200 customers of January."]], quiet: [[72, "These are the customers who ordered again. The quiet ones are the others."]], later: [[90, "This is everyone who comes back one day. 72 of them are already back: take them away."], [14, "20% is a share of all those who come back one day, not of the 72 who are already back. First find that total: 72 ÷ 0.8."], [14.4, "20% is a share of all those who come back one day, not of the 72 who are already back. First find that total: 72 ÷ 0.8."], [26, "20% is a share of those who come back one day, not of the quiet customers."], [25.6, "20% is a share of those who come back one day, not of the quiet customers."], [128, "Most of the quiet customers never come back. Use the habit of the older customers."]] }),
  "mission.quiet.test": () => ({ letter: [[48, "This is a number of customers. Divide it by the 400 of the group."], [6, "Divide by the 400 of this group, not by the 800 of the test."]], nothing: [[28, "This is a number of customers. Divide it by the 400 of the group."], [3.5, "Divide by the 400 of this group, not by the 800 of the test."]], extra: [[48, "Some of these customers would have come back without a letter. The other group shows how many."], [5, "This is the difference in points. The question asks for customers."], [76, "This adds the two groups. Look for the difference."]] }),
  "mission.quiet.money": () => ({ letter: [[576, "Take away the 400 letters too."], [832, "Everyone in this group used the voucher: an order leaves €12, not €24."], [1152, "Take away the vouchers and the letters."], [537.6, "All the 400 letters are paid, not only the 48 that worked."], [-4544, "Only the 48 who ordered used the voucher, not all the 400."]], nothing: [[336, "Nobody in this group had a voucher: an order brings €24."], [352, "This group received no letter: there is nothing to take away."]], change: [[416, "The campaign brought less than doing nothing: the change is negative."], [-80, "This counts the extra orders and the letters. The 28 others used a voucher too."], [160, "This counts the extra orders at €24. Everyone used a voucher, and the others too."], [240, "This is only what the extra orders bring. Take away the letters, and the vouchers of the others."]] }),
  "mission.quiet.better": () => ({ plain: [[960, "Take away the 400 e-mails."], [959.2, "All the 400 e-mails are paid, not only the 40 that worked."], [472, "This e-mail has no voucher: an order brings the whole €24."], [280, "This is what it brings more than nothing. The question asks for what it brings."]], voucher: [[576, "Take away the 400 e-mails."], [1144, "Everyone used the voucher: an order leaves €12."], [256, "This is the letter. An e-mail costs €0.02."], [-104, "This is the difference with doing nothing. The question asks for what it brings."]], need: [[40, "With a voucher, one order leaves half as much: more orders are needed."], [79, "The e-mails cost the same in both cases: compare what the orders leave, €960."], [48, "This is what it had. With 48 orders, it brings less."], [56, "This is enough to bring as much as doing nothing. Compare with the simple e-mail."], [57, "This is enough to bring as much as doing nothing. Compare with the simple e-mail."]] }),
  // ---------- Analytics ----------
  "ana.attribution": (r) => {
    const all = sum(r.paths.filter((p) => p.path.includes(r.focus)).map((p) => p.n)), first = sum(r.paths.filter((p) => p.path[0] === r.focus).map((p) => p.n));
    return { last: [[all, `This counts every path with ${r.focus}. Last-click counts only the paths that end with it.`], [first, `This is first-click: the paths that start with ${r.focus}. Last-click looks at the end.`]], linear: [[all, "Each path is shared equally between its touchpoints: with three of them, each one gets a third."]] };
  },
  "ana.overcredit": (r) => Object.fromEntries(r.rows.map((x, i) => ["r" + i, [[x.incremental / x.attributed, upsideDown("the attributed conversions", "the incremental ones")]]])),
  "ana.regression": (r, w) => {
    const mx = mean(r.xs), my = mean(r.ys), sxy = sum(r.xs.map((x, i) => (x - mx) * (r.ys[i] - my))), sxx = sum(r.xs.map((x) => (x - mx) ** 2)), b = sxy / sxx;
    return { b: [[sxx / sxy, upsideDown("the sum of the products", "the sum of the squares of x")], [my / mx, "This divides the two means. The slope uses the two sums of the exercise."]], a: [[my + b * mx, "Take b × the mean spend away from the mean orders; do not add it."]], pred: [[b * r.x0, "The intercept is missing: add a."]] };
  },
  "ana.r2": (r, w) => ({ r2: [[1 - w.r2, "This is the part the line does not explain. R² is 1 minus it."], [Math.sqrt(w.r2), "This is r. R² is its square."]] }),
  "ana.saturation": (r, w) => ({ y1: [[(r.max * r.x1) / r.half, "The spend is missing in the lower part: divide by (spend + half point)."]], y2: [[(r.max * r.x2) / r.half, "The spend is missing in the lower part: divide by (spend + half point)."]], marg: [[w.y2 - w.y1, "This is for all the extra spend. Divide by the number of extra €1k."], [w.y2 / r.x2, "This is the average since the first euro. The question is about the last step only."]] }),
  "ana.geo-design": (r, w) => ({ test: [[r.regions - w.test, "These are the control regions."]], orders: [[r.weekly / r.regions, "This is one region. Count all the test regions."], [r.weekly - w.orders, "These are the orders of the control regions."]] }),
  "ana.rfm": (r, w) => Object.fromEntries(["r", "f", "m"].map((k) => [k, [[4 - w[k], "Read the scale again: 3 is the best score and 1 the lowest."]]])),
  "ana.rfm-value": (r, w) => {
    const risk = r.segs.find((s) => s.name === "At risk"), cost = risk.n * r.cost, gain = w.net + cost, loyal = r.segs.find((s) => s.name === "Active loyal");
    return { net: [[gain, "The cost of the campaign is missing."], [risk.n * r.winback * risk.rev - cost, "You counted revenue. Only 35% of it is contribution."], [gain - cost * r.winback, "The campaign costs money for everyone contacted, not only for those who come back."]], revShare: [[(loyal.rev / sum(r.segs.map((s) => s.rev))) * 100, "The segments do not have the same size. Multiply each revenue per customer by its customers first."]] };
  },
  "ana.forecast": (r, w) => ({ naive: [[w.naive * 3, "This is the sum of the three errors. Divide it by 3."]], seasonal: [[w.seasonal * 3, "This is the sum of the three errors. Divide it by 3."]] }),
  "ana.leakage": (r, w) => {
    const errors = r.actual.map((a, i) => a - r.fc[i]);
    return { mae: [[Math.abs(mean(errors)), "The errors cancel each other here. Take each one without its sign before the average."], [sum(errors.map(Math.abs)), "This is the sum of the errors. Divide it by the number of weeks."]], mape: [[mean(errors.map((e, i) => Math.abs(e) / r.fc[i])) * 100, "Divide each error by the actual value, not by the forecast."], [(w.mae / mean(r.actual)) * 100, "This divides the MAE by the average week. MAPE takes the % of each week, then the average."]] };
  },
  // ---------- Executive decisions ----------
  "exec.kpi": (r) => ({ runway: [[r.burn / r.cash, upsideDown("the cash", "the monthly burn")]], payback: [[r.monthlyContrib / r.cac, upsideDown("the CAC", "the monthly contribution")]] }),
  "exec.missing": (r) => ({ rev: [[(1 - r.rev0 / r.rev1) * 100, "Growth divides by the starting point: last quarter, not this one."]], ads: [[(1 - r.ads0 / r.ads1) * 100, "Growth divides by the starting point: last quarter, not this one."]], ratio: [[r.rev1 / r.ads1, "This is all the revenue per euro of ads. Use only what was added, on both sides."], [r.rev0 / r.ads0, "This is last quarter's ratio. Use only what was added, on both sides."]] }),
  "exec.strategies": (r, w) => Object.fromEntries(r.plans.map((p, i) => ["e" + i, [[w["e" + i] - r.cash0, "This is the profit of the quarter. Add it to the cash of today."], [w["e" + i] - w["c" + i] * r.firstContrib, "The contribution of the new customers is missing."], [w["e" + i] - r.base, "The contribution of the existing customers is missing."], [w["e" + i] + r.fixed, "Fixed costs are missing."]]])),
  "exec.ev": (r) => ({ ev: [[r.a.p * r.a.win, LOSS_IGNORED], [r.a.p * r.a.win - (1 - r.a.p) * r.a.lose, LOSS_AS_GAIN], [r.a.win + r.a.lose, "Each result must be multiplied by its probability first."]], worst: [[(1 - r.a.p) * r.a.lose, "The worst case is the whole loss: if it happens, its probability no longer matters."]] }),
  "exec.tree": (r) => ({ ev: [[mean(r.outcomes.map((o) => o.op)), "This is a simple average. Weight each scenario by its probability."], [sum(r.outcomes.map((o) => o.p * Math.abs(o.op))), LOSS_AS_GAIN], [sum(r.outcomes.map((o) => o.p * Math.max(0, o.op))), "The scenario with a loss is missing."], [sum(r.outcomes.map((o) => o.op)), "Each result must be multiplied by its probability first."]] }),
  "exec.voi": (r, w) => ({ now: [[r.p * r.gain - (1 - r.p) * r.loss, LOSS_AS_GAIN], [r.p * r.gain, "Deciding now, you also take the bad case: add it with its probability."], [r.p * r.gain + (1 - r.p) * r.loss, "Launching now loses money on average. The best choice is then not to launch: €0."]], info: [[w.info - r.testCost, "The question asks for the value before the cost of the test."], [w.info - w.now, "This is what the information adds. The question asks for the whole expected value."], [r.gain, "The good case is not certain: multiply it by its probability."]] }),
  "exec.headline": (r) => ({ vp: [[((r.actual - r.plan) / r.actual) * 100, "The variance is a % of the plan, not of the actual figure."], [(r.actual / r.plan) * 100, "This is the actual as a share of the plan. The variance is the distance from 100%."]] }),
  "exec.chart": (r) => ({ real: [[((r.b - r.a) / r.b) * 100, "Divide by the starting point: last week."], [((r.b - r.axisMin) / (r.a - r.axisMin) - 1) * 100, "This is what the chart suggests. The real change uses the orders themselves."]], looks: [[r.b / r.a, "This is the real ratio. On the chart, a bar starts at the bottom of the axis: take it away from both."]] }),
  "exec.quality": (r) => ({ ev: [[r.p * r.win, LOSS_IGNORED], [r.p * r.win - (1 - r.p) * r.lose, LOSS_AS_GAIN], [r.win, "This is what happened. The expected value uses what could happen, known before."]] }),
  // ---------- Run a quarter ----------
  "mission.quarter.unit": () => ({ ...Object.fromEntries([["Search", 18000, 520], ["Social", 20000, 470], ["Affiliates", 6000, 180]].map(([k, spend, n]) => [k, [[n / spend, upsideDown("the spend", "the new customers")]]])), contrib1: [[42, "This is the variable costs of the order. The contribution is the other 40%."]] }),
  "mission.quarter.marginal": () => ({
    marginal: [[26000 / 560, "This is the average CAC at the higher budget. The marginal CAC divides the extra spend by the extra customers."]],
    average: [[20000 / 470, "This is the average CAC at the first budget."]],
    gap: [[26000 / 560 - 28, "You used the average CAC. An extra customer costs the marginal CAC."], [66.67 - 70, "You took away the whole first order. Only 40% of it is contribution."]],
  }),
  "mission.quarter.cash": () => ({
    cash: [[56000, "All the variable costs were paid now. Only 30% of them are paid this month."], [254800, "Last month's suppliers are missing: they are paid now."], [-13200, "This is the change of the month. Add the cash at the start."]],
    profit: [[84800, "Profit counts all the variable costs of the month, even those paid next month."], [-13200, "This is the change in cash. Profit counts the costs of the month, paid or not."], [-114000, "Last month's suppliers are not a cost of this month."]],
  }),
  "mission.quarter.luck": () => ({ luck: [[150, "This compares the reference with the expected figure. Luck is what was observed minus what was expected."]], luckPct: [[(90 / 1180) * 100, "Divide by the expected figure, not by the observed one."]], gap: [[150, "Compare the reference with what was observed: both had the same swings."]] }),
  // ---------- Exercises that already named a mistake: their other boxes ----------
  "fin.landed": (r, w) => ({ unit: [[r.purchase, "This is the supplier price alone. Add freight and packaging."], [r.purchase + r.freight, "Packaging is missing."], [r.purchase + r.packaging, "Freight is missing."]], cogs: [[w.unit, "This is the cost of one unit. Multiply it by the units sold."]] }),
  "fin.total-cost": (r, w) => ({ total: [[r.variable * r.orders, "Fixed costs are missing."], [r.fixed + r.variable, "The variable cost is per order: multiply it by the orders first."]], average: [[r.fixed / r.orders, "This is the share of the fixed costs only. Add the variable cost of an order."], [w.total, "This is the total cost. Divide it by the orders."]] }),
  "fin.contribution": (r, w) => ({ gp: [[(w.gp / r.price) * 100, "This is the gross margin rate, in %. The question asks for euros."], [r.price - r.cost - r.shipping, "Gross profit only takes away the product cost. Shipping comes after."]], contribution: [[r.price - r.shipping - r.fee, "The product cost is missing."], [w.gp - r.fee, "Shipping is missing."], [w.gp - r.shipping - r.feeRate, "The fee is a % of the price, not an amount in euros."]] }),
  "fin.operating": (r, w) => ({ total: [[w.total - r.fixed, "Fixed costs come after. The total contribution is the orders × the contribution of one."]], result: [[w.total + r.fixed, "Fixed costs are a cost: take them away."], [r.unit - r.fixed, "Multiply the contribution of one order by the orders first."]] }),
  "fin.month": (r, w) => ({
    gp: [[w.revenue - r.orders * (r.cost + r.shipping), "Gross profit only takes away the product cost. Shipping comes after."], [r.price - r.cost, "This is the gross profit of one order. Multiply it by the orders."]],
    contribution: [[r.orders * (r.unit + r.fee), "The payment fee is missing."], [r.orders * (r.unit + r.shipping), "Shipping is missing."], [r.unit, "This is the contribution of one order. Multiply it by the orders."]],
    result: [[w.gp - r.fixed, "You started from gross profit. Shipping and fees must come off too."], [w.revenue - r.fixed, "You started from revenue. Start from the contribution."]],
    breakEven: [[Math.floor(r.fixed / r.unit), "Round up: this number of orders leaves a small loss."], [Math.ceil(r.fixed / (r.price - r.cost)), "You divided by the gross profit of an order. Shipping and fees must come off too."], [Math.ceil(r.fixed / r.price), "You divided by the price. Only the contribution of an order pays the fixed costs."]],
  }),
  "acq.funnel": (r) => ({ clicks: [[r.impressions * r.ctrRate, "The CTR is a percentage: divide by 100 too."], [(r.impressions * r.cvr) / 100, "You used the conversion rate. Clicks come from impressions with the CTR."]] }),
  "acq.cpc-cpa": (r) => ({ cpc: [[r.clicks / r.spend, upsideDown("the spend", "the clicks")], [r.spend / r.conversions, "This is the CPA. CPC divides by the clicks."]], cpa: [[r.conversions / r.spend, upsideDown("the spend", "the conversions")], [r.clicks / r.conversions, "This is a number of clicks per conversion. CPA divides the spend."]] }),
  "acq.chain": (r) => ({ cpc: [[r.cpmValue / 1000 / r.ctrRate, "The CTR is a percentage: 0.5% is 0.005."], [r.cpmValue / r.ctrRate, "The CPM is the price of 1,000 impressions: find first how many clicks they bring."], [r.cpmValue / 1000, "This is the cost of one impression. Only a part of them brings a click."]] }),
  "acq.cpa-cac": (r) => ({ cpa: [[r.spend / r.newCustomers, "This is the CAC. CPA divides by all purchases."], [r.conversions / r.spend, upsideDown("the spend", "the purchases")]], cac: [[r.newCustomers / r.spend, upsideDown("the spend", "the new customers")]] }),
  "acq.first-order": (r, w) => ({ contribution: [[r.aov * (1 - r.rate / 100), "This is the part that pays the costs. The contribution is the other part."], [r.aov - r.cac, "This is the order minus the CAC. The contribution applies the rate to the order."]], profit: [[w.contribution + r.cac, "The CAC is a cost: take it away."], [r.cac - w.contribution, "Order matters: contribution minus CAC."]] }),
  "acq.holdout": (r, w) => ({ incremental: [[(r.heldConv / r.held) * r.exposed, "This is what would have happened without ads. Take it away from the purchases seen."]], share: [[(1 - w.incremental / r.attributed) * 100, "This is the share that would have happened anyway."], [(w.incremental / r.exposedConv) * 100, "Divide by the attributed purchases, not by all those of the exposed group."], [(r.attributed / w.incremental) * 100, upsideDown("the incremental purchases", "the attributed ones")]] }),
  "cust.aov-freq": (r) => ({ aov: [[r.revenue / r.customers, "This is per customer. AOV divides by the orders."]], freq: [[r.customers / r.orders, upsideDown("the orders", "the customers")]] }),
  "cust.repeat": (r) => ({ perCustomer: [[r.customers / r.orders, upsideDown("the orders", "the customers")], [r.orders / r.repeaters, "Divide by all the customers, not only by those who came back."]], rate: [[(r.repeaters / r.orders) * 100, "Divide by the customers, not by the orders."]] }),
  "cust.retention": (r, w) => ({ churn: [[(1 - r.end / r.start) * 100, "New subscribers are mixed in: growth can hide churn. Subtract them first."], [w.retention, "This is the share that stayed. Churn is the share that left."]], retention: [[((r.end - r.added) / r.end) * 100, "Divide by the subscribers at the start, not at the end."], [w.churn, "This is the share that left. Retention is the share that stayed."]] }),
  "cust.churn-compound": (r, w) => ({ active: [[Math.round(r.start * (1 - (r.churn * r.months) / 100)), "Churn compounds: it applies to fewer people each month, so you cannot multiply it by the number of months."], [r.start - w.active, "This is how many left. The question asks who is still there."], [Math.round(r.start * (1 - r.churn / 100)), "This is after one month only."]], share: [[100 - w.share, "This is the share that left. The question asks for the share still there."], [100 - r.churn, "This is after one month only."]] }),
  "cust.cohort-read": (r) => ({ active: [[r.shown[3].active, "This is the row of month 3. The first row is month 0."]], total: [[r.shown[4].cum, "The question asks for all the months of the table, not only up to month 4."]] }),
  "cust.payback": (r) => ({ first: [[r.cac - r.cum[0], "Order matters: contribution minus CAC."], [r.cum[0], "The CAC is missing: take it away."], [r.cum[0] + r.cac, "The CAC is a cost: take it away."]] }),
  "cust.sub-ltv": (r) => ({ lifetime: [[1 / r.churn, "The churn is a percentage: 8% is 0.08."], [12 / (r.churn / 100), "The churn is per month, so the result is already in months."]], ltv: [[(r.price * r.rate) / 100, "This is one month of contribution. Multiply it by the lifetime."]] }),
  "cust.churn-change": (r, w) => ({ before: [[(r.monthly * r.before) / 100, "This multiplies by the churn. LTV divides by it."], [r.monthly / r.before, "The churn is a percentage: 8% is 0.08."]], after: [[(r.monthly * r.after) / 100, "This multiplies by the churn. LTV divides by it."], [r.monthly / r.after, "The churn is a percentage: 8% is 0.08."]], change: [[w.after - w.before, "This is the change in euros. Divide it by the LTV before."], [((w.after - w.before) / w.after) * 100, "Divide by the LTV before, the starting point."]] }),
  "bud.pnl": (r) => {
    const gp = r.revenue - r.cogs, contribution = gp - r.variable;
    return { gp: [[contribution, "This is the contribution. Gross profit only takes away COGS."], [r.revenue - r.variable, "Gross profit takes away COGS, not the other variable costs."]], contribution: [[contribution - r.marketing, "Marketing comes after the contribution."]], op: [[contribution - r.marketing, "Fixed costs are missing."], [gp - r.marketing - r.fixed, "The other variable costs are missing."]] };
  },
  "bud.pnl-net": (r, w) => ({ pbt: [[r.op + r.interest, "Interest is a cost: take it away."], [r.op, "Interest is missing: take it away."]], net: [[(w.pbt * r.tax) / 100, "This is the tax itself. Net profit is what is left."], [w.pbt - r.tax, "The tax is a %, not an amount in euros."]] }),
  "bud.op-margin": (r) => ({ op: [[r.contribution - r.marketing, "Fixed costs are missing."], [r.contribution - r.fixed, "Marketing is missing from the costs."], [r.revenue - r.marketing - r.fixed, "You started from revenue. Start from the contribution."]], margin: [[(r.contribution / r.revenue) * 100, "This is the contribution rate. Take away marketing and fixed costs first."]] }),
  "bud.op-leverage": (r, w) => {
    const now = (r.revenue * r.rate) / 100 - r.fixed;
    return { op1: [[now, "This is this year's operating profit."], [now * (1 + r.growth / 100), "Profit does not grow like revenue when costs are fixed: compute it again from the new revenue."], [w.op1 + r.fixed, "Fixed costs are missing."]], change: [[w.op1 - now, "This is the change in euros. Divide it by this year's profit."], [(1 - now / w.op1) * 100, "Divide by this year's profit, the starting point."]] };
  },
  "bud.budget-topdown": (r, w) => ({ budget: [[r.revenue / r.share, "This divides by the percentage. Multiply revenue by it."]], monthly: [[w.budget / 12, "The brand share is still in it. Use the paid budget."]], paid: [[w.budget - r.brand, "The brand share is a %, not an amount in euros."]] }),
  "bud.forecast-cohorts": (r) => ({ repeat: [[sum(r.cohorts) * (mean(r.shares) / 100), "An average rate does not work: each cohort has its own size and its own rate."], [sum(r.cohorts), "These are all the customers of the earlier cohorts. Only a share of each one orders again."]] }),
  "bud.cost-forecast": (r, w) => ({ total: [[w.total - r.fixed, "Fixed costs are missing."], [w.total - w.staff * r.staffCost, "The staff cost is missing."], [w.total - (r.revenue * r.varRate) / 100, "The variable costs other than products are missing."], [w.total - w.staff * r.staffCost + (r.orders / r.perStaff) * r.staffCost, "You cannot hire a part of a person here: round the staff up first."]] }),
  "bud.variance": (r) => ({ rev: [[r.budRev - r.actRev, "Order matters: actual minus budget."]], ads: [[r.budAds - r.actAds, "Order matters: actual minus budget."]] }),
  "bud.marginal": (r) => ({
    avg: [[(r.levels[r.k] - r.levels[r.k - 1]) / (r.customers[r.k] - r.customers[r.k - 1]), "This is the marginal CAC. The average divides all the spend by all the customers."], [r.customers[r.k] / r.levels[r.k], upsideDown("the spend", "the customers")]],
    marginal: [[(r.levels[r.k] - r.levels[r.k - 1]) / r.customers[r.k], "Divide the extra spend by the extra customers only."]],
  }),
  "exec.market-size": (r, want) => ({
    market: [[r.homes * r.spend, "Not all the homes buy a lamp in a year. Take the part that does."], [(r.homes * r.buy) / 100, "This is a number of homes. Multiply it by what each one spends."], [want.market * 100, "A percentage is a number out of 100: divide by 100."]],
    reach: [[(want.market * r.online) / 100, "This is all that is sold online. Keep the part for wooden lamps."], [(want.market * r.wood) / 100, "This is wooden lamps everywhere. Keep the part sold online."], [(want.market * (r.online + r.wood)) / 100, "The two parts are not added. Take the second one of what is left after the first."]],
    share: [[(100 * r.revenue) / want.market, "Compare with the part that the shop can serve, and not with all the lamps."], [r.revenue / want.reach, "This is a share as a number. The field wants a percentage: multiply by 100."]],
  }),
  "exec.market-one": (r, want) => ({
    orders: [[r.reach / 100, "This is an amount in euros. Divide it by the average order."], [r.reach / r.basket, "This is the whole market. Take 1% of it."]],
    visits: [[(want.orders * r.conversion) / 100, "More visits than orders are needed. Divide by the conversion rate."], [want.orders / r.conversion, "A percentage is a number out of 100: divide the orders by it, then multiply by 100."], [want.visits / 12, "This is for one month. The question asks for a year."]],
    times: [[want.visits / r.now, "The visits needed are for a year, and those of today for a month. Compare the same period."], [(r.now * 12) / want.visits, "The other way round: visits needed ÷ visits of today."]],
  }),
  "exec.market-range": (r, want) => ({
    middle: [[want.low, "These are the lowest ideas. Take the middle column."], [r.middle[0] * r.middle[2], "Each shop orders several times in a year."], [r.high[0] * r.high[1] * r.high[2], "These are the highest ideas. Take the middle column."]],
    low: [[want.middle, "These are the best ideas. Take the first column of figures."], [r.low[0] * r.low[2], "Each shop orders several times in a year."], [want.middle * Math.min(...r.low.map((l, i) => l / r.middle[i])), "Here, only one guess is at its lowest. Take the three lowest together."]],
  }),
  "stat.interviews-enough": (r, want) => ({
    none: [[want.seen, "This is the chance to see it at least once. Here, nobody has it."], [Math.max(0, 100 - r.share * r.n), "The chances do not add up. Multiply the share without the problem by itself."], [100 - r.share, "This is for one customer. All of them must be without the problem."]],
    seen: [[want.none, "This is the chance that none has it. Take it away from 100%."], [Math.min(100, r.share * r.n), "The chances do not add up: some of these cases have two customers with the problem. Start from the chance that none has it."], [r.share, "This is the chance with one customer."]],
    more: [[100 - want.more, "This is the chance that none has it. Take it away from 100%."], [Math.min(100, r.share * r.more), "The chances do not add up. Start from the chance that none has it."]],
  }),
  "stat.interviews-people": (r) => {
    const all = r.first.times + r.second.times + r.third.times;
    return Object.fromEntries(["first", "second"].map((key) => [key, [[(100 * r[key].times) / all, "This is a share of the mentions. Count the people."], [(100 * r[key].times) / r.n, "This divides the mentions by the people. One person can say it ten times."]]]));
  },
  "stat.interviews-repair": (r) => Object.fromEntries([["colour", r.small], ["form", r.large]].map(([key, x]) => [key, [
    [x.visitors * x.stuck, "Divide by the number of people in the trial."], [x.visitors - (x.visitors * x.stuck) / r.n, "These visitors go on. Count those who are stopped."], [x.visitors / r.n, "This is for one person stopped. Multiply by the number of people stopped."],
  ]])),
  "exec.hiring-cost": ({ salary, charges, start, learn }, want) => ({
    month: [[salary, "This is the salary of the contract. The shop pays the charges on top."], [(salary * charges) / 100, "These are the charges alone. Add the salary."]],
    year: [[want.year - start, "Add what is paid once: the advert, the computer, the training."], [salary * 12 + start, "The charges are missing: the shop pays them each month."], [want.month + start, "This counts one month only. A year has 12."]],
    useful: [[12 - learn, "A month of learning is not lost: it counts for a half."], [12, "The first months count for a half, as the person is learning."], [learn / 2, "This is what is lost by learning. Take it away from 12."]],
    each: [[want.year / 12, "Divide by the full months of work, and not by 12."], [want.year / (12 - learn), "A month of learning counts for a half: divide by the full months of work."]],
  }),
  "acq.bid-target": ({ margin, keep, order }, want) => ({
    zero: [[margin / 100, "This is the share that is left, as a number. The ROAS is the other way round: 1 ÷ this share."], [want.target, "This is the target with the share of the shop. Here, the shop keeps nothing."], [(100 / margin) * 100, "The question asks for a number of times, and not for a percentage: divide by 100."]],
    most: [[(order * margin) / 100, "With this amount, nothing is left for the shop. Take its share away first."], [(order * keep) / 100, "This is what the shop keeps. The question asks for the adverts."]],
    target: [[want.zero, "At this ROAS nothing is left. The shop wants to keep its share."], [100 / keep, "This divides by what the shop keeps. Divide by what may go to the adverts."], [(100 / (margin - keep)) * 100, "The question asks for a number of times, and not for a percentage: divide by 100."]],
  }),
  "acq.bid-lower": ({ margin, spend, revenue, spend2, revenue2 }) => ({
    strict: [[(revenue * margin) / 100, "Take the adverts away."], [revenue - spend, "The products, the parcels and the payments must be paid too: start from the share of the revenue that is left."]],
    lower: [[(revenue2 * margin) / 100, "Take the adverts away."], [revenue2 - spend2, "The products, the parcels and the payments must be paid too: start from the share of the revenue that is left."]],
    next: [[revenue2 / spend2, "This is the ROAS of the whole month. Take only what was added: added revenue ÷ added adverts."], [revenue / spend, "This is the ROAS of the strict month. Take only what was added."]],
  }),
  "acq.bid-brand": ({ margin, spend, revenue, name, nameRevenue }, want) => ({
    all: [[(revenue / spend + nameRevenue / name) / 2, "Do not take the average of two ROAS: add the revenues, add the adverts, then divide."], [want.others, "This is the ROAS of the others alone. The report counts everybody."]],
    others: [[want.all, "This is the ROAS of everybody. Take the line of the others."], [nameRevenue / name, "This is the ROAS of the people who typed the name of the shop."]],
    left: [[(revenue * margin) / 100, "Take the adverts away."], [revenue - spend, "The products, the parcels and the payments must be paid too: start from the share of the revenue that is left."], [spend - (revenue * margin) / 100, "The sign is the wrong way round: start with what the orders leave, then take the adverts away."]],
  }),
  "exec.launch-net": ({ sold, share, leaves, old }, want) => ({
    taken: [[sold - want.taken, "These are the buyers who would not have taken the large lamp."]],
    gross: [[sold * old, "This is with the amount of the large lamp. The small one leaves less."]],
    net: [[(sold - want.taken) * leaves, "A large lamp not sold loses what a large lamp leaves, and not what a small one leaves."], [want.taken * old - sold * leaves, "The sign is the wrong way round: start with what the small lamps leave."]],
  }),
  "exec.launch-first": ({ visitors, paid, later, made, cost }, want) => ({
    rate: [[paid / visitors, "This is the share as a number. The field wants a percentage: multiply by 100."], [(50 * paid) / visitors, "The first question asks for the whole share. The half comes after."]],
    sold: [[(later * paid) / visitors, "Ordinary visitors buy less often: take half of this."]],
    left: [[made - 2 * want.sold, "This keeps the share of the best customers. Count half of it."]],
    asleep: [[made * cost, "This is the money for all the lamps made. Count only those left."], [want.sold * cost, "These lamps are sold. Count those left."]],
  }),
  "exec.launch-pay": ({ once, first, later }, want) => ({
    months: [[want.months - 1, "The first month counts too: add one."], [Math.ceil(once / first), "This takes the first month as the rule. The later months bring less."], [Math.ceil(once / later), "The first month brings more than the others: take it away first."]],
    year: [[first * 12 - once, "This takes the first month as the rule. The eleven others bring less."], [first + 12 * later - once, "This counts 13 months: the first one, and 12 others."], [first + 11 * later, "Take away what was paid once."]],
  }),
  "fin.price-floor": ({ product, parcel, adverts, want, asked }, want_) => ({
    floor: [[product + parcel + adverts, "This is without VAT. The price on the page includes it: × 1.2."], [(product + parcel) * 1.2, "The adverts of the order are a cost too."]],
    price: [[product + parcel + adverts + want, "This is without VAT. The price on the page includes it: × 1.2."], [(product + parcel + adverts) * 1.2 + want, "Add what the shop wants before the VAT, and not after: the VAT is counted on it too."]],
    left: [[asked - product - parcel - adverts, "A part of this price is VAT. Divide it by 1.2 first."], [(asked * 4) / 5 - product - parcel - adverts, "Taking 20% away is not the opposite of adding 20%: divide by 1.2."], [asked - want_.floor, "Take the VAT away from the two prices, or this counts it as money for the shop."]],
  }),
  "fin.price-three": ({ prices, cost, orders }) => Object.fromEntries(["low", "middle", "high"].map((key, i) => [key, [[orders[i] * prices[i], "This is the revenue. Take away what each lamp costs."], [orders[i] * prices[i] - cost, "Each lamp sold costs this, and not only one."]]])),
  "fin.price-pack": ({ orders, lamp, bulb, off, n1, n2 }) => ({
    before: [[orders * (lamp + bulb), "Only a part of the buyers took a bulb."], [orders * lamp, "Add what the bulbs left."]],
    after: [[orders * lamp + n2 * bulb, "In a pack, the bulb leaves less: take the discount away."], [orders * (lamp - off) + n2 * bulb, "Only the packs have the discount."], [orders * lamp + n1 * bulb + n2 * (bulb - off), "The people who took a bulb before now take the pack: do not count them twice."]],
    needed: [[n1, "Each pack leaves less than a bulb at the normal price: more packs are needed."]],
  }),
  "acq.social-seen": ({ followers, one, two }) => ({
    part: [[one[0] / followers, "This is the share as a number. The field wants a percentage: multiply by 100."], [(100 * two[0]) / followers, "This is the second post."]],
    one: [[(100 * one[1]) / followers, "This divides by the followers. Divide by the people who saw the post."], [one[1] / one[0], "This is the share as a number. The field wants a percentage: multiply by 100."]],
    two: [[(100 * two[1]) / followers, "This divides by the followers. Divide by the people who saw the post."], [two[1] / two[0], "This is the share as a number. The field wants a percentage: multiply by 100."]],
  }),
  "acq.social-cost": ({ posts, hours, hour, orders, leaves }, want) => ({
    cost: [[posts * hour, "One post takes more than one hour: multiply by the hours too."], [hours * hour, "This is one post. Count all of them."], [posts * hours, "These are hours. Multiply by the price of one hour."]],
    left: [[orders * leaves, "Take away the cost of the posts."], [want.cost - orders * leaves, "The sign is the wrong way round: start with what the orders leave."]],
  }),
  "acq.social-keep": ({ rows }) => Object.fromEntries(["video", "photo", "guide"].map((key, i) => [key, [[rows[i][2] / rows[i][0], "This is for one post. Divide by all the hours."], [rows[i][2] / rows[i][1], "These are the hours of one post. Count the hours of all of them."]]])),
  "cust.inbox-spam": ({ seen, complaints }) => ({
    rate: [[complaints / seen, "This is the rate as a number. The field wants a percentage: multiply by 100."], [(1000 * complaints) / seen, "This is the number for 1,000 messages. A percentage is for 100."]],
    most: [[seen / 100, "This is 1%. 0.1% is ten times less."], [seen / 10000, "This is 0.01%. 0.1% is one in a thousand."]],
  }),
  "cust.inbox-where": ({ sizes, clicks }, want) => {
    const rates = sizes.map((n, k) => (100 * clicks[k]) / n), ill = rates.indexOf(Math.min(...rates));
    return {
      all: [[rates.reduce((a, b) => a + b) / 3, "The three services do not have the same size: divide all the clicks by all the messages."]],
      low: [[Math.max(...rates), "This is the rate where all goes well."]],
      missing: [[want.missing + clicks[ill], "Take away the clicks that really came."]],
    };
  },
  "cust.inbox-silent": ({ active, silent, goodSpam, badSpam, orders }) => ({
    before: [[(100 * badSpam) / silent, "This is the silent part alone. Take the whole list."], [(100 * goodSpam) / active + (100 * badSpam) / silent, "Two rates cannot be added: add the complaints, then the messages."]],
    after: [[(100 * goodSpam) / (active + silent), "If you write only to those who clicked, divide by them only."]],
    lost: [[orders, "This is the number of orders. Multiply by what one order leaves."]],
  }),
  "exec.incident-cost": ({ minutes, hour, back, leaves, ads }) => ({
    missed: [[minutes * hour, "The orders are counted for one hour: change the minutes into hours."]],
    lost: [[(minutes / 60) * hour * (back / 100), "These are the customers who came back. Take them away."]],
    cost: [[(minutes / 60) * hour * (1 - back / 100) * leaves, "The adverts were also paid during the breakdown."], [(minutes / 60) * hour * (1 - back / 100) * leaves + ads, "The adverts are given for one hour: count the time of the breakdown."]],
  }),
  "exec.incident-minutes": ({ promise, each }) => ({
    allowed: [[(100 - promise) * 14.4, "This is for one day. Count the 30 days."], [432 * promise, "These are the minutes when it must work. The question is about the breakdowns."], [7.2 * (100 - promise), "These are hours. Multiply by 60."]],
    real: [[each.reduce((a, b) => a + b) / 432, "This is the share of the breakdowns. Take it away from 100."]],
  }),
  "exec.incident-clock": ({ blind, repair, per, saved }) => ({
    blind: [[blind + repair, "This is the whole breakdown. Stop when the team learns it."]],
    repair: [[blind + repair, "This is the whole breakdown. Begin when the team learns it."]],
    orders: [[saved * per, "The orders are counted for one hour: divide by 60."], [((blind + repair) * per) / 60, "These are all the orders of the breakdown. Count only the minutes saved."]],
  }),
  "bud.balance": ({ bank, stock, machines, clients, suppliers, loan }) => ({
    own: [[bank + stock + machines, "What customers still have to pay belongs to the shop too."], [bank, "This is the bank account only."]],
    owe: [[suppliers + loan + clients, "What customers still have to pay is owned by the shop, and not owed."], [loan, "The bills of the suppliers must be paid too."]],
    equity: [[bank - suppliers - loan, "Count all that the shop owns, and not only the bank account."]],
  }),
  "bud.where-cash": ({ profit, wear, stock, clients, suppliers, machine, loan }, want) => ({
    activity: [[profit - wear - stock - clients + suppliers, "The depreciation was a cost that nobody paid this year: add it back."], [profit - stock - clients + suppliers, "Add the depreciation back too."], [profit + wear + stock + clients - suppliers, "More stock and more unpaid invoices take money out of the bank. Bills not yet paid leave it there."], [profit + wear - stock - clients - suppliers, "The shop owes more to its suppliers: this money is still in the bank."]],
    change: [[want.activity - machine, loan ? "The loan also came into the account." : ""], [want.activity + loan, "The machine was paid from this account."], [want.activity, "This is before the machine."]].filter(([, say]) => say),
  }),
  "bud.burn-rate": ({ out, in: received, cash, less }) => ({
    burn: [[out, "This is what the company pays. Take away what it receives."]],
    runway: [[cash / out, "The company also receives money each month: divide by the net burn."]],
    longer: [[cash / (out - received + less), "The company spends less: the net burn goes down."], [cash / (out - less), "Divide by the net burn: take away what the company receives too."]],
  }),
  "exec.flow-time": ({ done, open, limit, late }) => ({
    now: [[open * done, "Divide by the tasks finished in a week."], [done / open, "It is the other way round: tasks in progress ÷ tasks finished."]],
    less: [[done / limit, "It is the other way round: tasks in progress ÷ tasks finished."], [(open - limit) / done, "Count the tasks that are in progress, and not those that are put back."]],
    more: [[late / done, "The urgent tasks come in addition to the ones already in progress."]],
  }),
  "exec.flow-wait": ({ work, wait, save }) => ({
    all: [[wait.reduce((a, b) => a + b), "This is the waiting only. Add the days of work."], [work.reduce((a, b) => a + b), "This is the work only. Add the waiting."]],
    share: [[(100 * work.reduce((a, b) => a + b)) / wait.reduce((a, b) => a + b), "Divide by all the days, and not only by the days of waiting."], [(100 * wait.reduce((a, b) => a + b)) / [...work, ...wait].reduce((a, b) => a + b), "This is the share of the days of waiting."]],
    after: [[[...work, ...wait].reduce((a, b) => a + b) - save - 2, "The wait falls to 2 days: these 2 days are still there."]],
  }),
  "exec.flow-date": ({ weeks, left }) => ({
    usual: [[left / Math.max(...weeks), "This is the best week. Take the average of the eight."], [weeks.reduce((a, b) => a + b) / 8, "This is the pace. Divide the tasks that are left by it."]],
    bad: [[left / Math.min(...weeks), "This is the slowest week alone. Take the average of the four slowest."], [[...weeks].sort((a, b) => a - b).slice(0, 4).reduce((a, b) => a + b) / 4, "This is the pace. Divide the tasks that are left by it."]],
  }),
  "acq.local-count": ({ seen, routes, came, buys, leaves }) => ({
    share: [[routes / seen, "This is the share as a number. The field wants a percentage: multiply by 100."]],
    visits: [[routes, "This is the number of people who asked for the way. Some of them did not come."], [(seen * came) / 100, "Only the people who asked for the way are counted here."]],
    left: [[(routes * came * leaves) / 100, "Not every visitor buys."], [(routes * buys * leaves) / 100, "Begin with the people who really came."]],
  }),
  "acq.local-stars": ({ reviews, sum, goal }) => ({
    needed: [[Math.round(reviews * (goal - sum / reviews)), "These are the missing stars. Each new 5 brings only 5 − the goal."]],
    angry: [[sum / reviews - 1, "One review does not weigh as much as all the others: add 1 star to the sum, and 1 review to the count."], [sum / (reviews + 1), "The angry review also gives 1 star."]],
  }),
  "acq.local-reach": ({ a, b }) => ({
    click: [[b[0] / b[2], "This is the cost of one visitor. Divide by the clicks."], [a[0] / a[1], "This is the circle of 5 km."]],
    near: [[a[0] / a[1], "This is the cost of one click. Divide by the people who came."]],
    wide: [[b[0] / b[1], "This is the cost of one click. Divide by the people who came."]],
  }),
  "acq.image-cost": ({ day, shot, tool, hours, hour, made }, want) => ({
    photo: [[day / shot, "The right to use the photos is a part of their price: add it."]],
    total: [[tool, "The tool is not the whole cost: add the hours of the team."], [hours * hour, "Add the price of the tool."]],
    ai: [[tool / made, "The tool is not the whole cost: add the hours of the team."], [want.total, "This is the cost of all the pictures. Divide it by those that can be used."]],
  }),
  "acq.image-rights": ({ extend, fee, each }, want) => ({
    ready: [[5 - want.ready, "These are the photos that cannot be used yet."]],
    extend: [[5 * extend, "Some photos are ready. Pay only for the others."], [want.ready * extend, "These photos are ready already. Pay for the others."]],
    fresh: [[fee, "Add the price of each new photo."], [fee + 5 * each, "Some photos are ready. Count only the others."]],
  }),
  "acq.image-true": ({ n1, r1, n2, r2, leaves }, want) => ({
    kept: [[(n2 * r2) / 100, "These are the orders that came back."]],
    photo: [[(n1 - (n1 * r1) / 100) * leaves, "Take away what the returns cost."]],
    ai: [[want.kept * leaves, "Take away what the returns cost."]],
  }),
  "cust.return-cost": ({ orders, rate, leaves, out, label }, want) => ({
    back: [[orders - want.back, "These are the orders that were kept."]],
    each: [[out + label, "The two parcels are not all: add the working time, and the value lost."]],
    left: [[(orders - want.back) * leaves, "Take away what the returns cost."], [orders * leaves - want.back * want.each, "An order that came back does not leave anything: count only those that were kept."]],
    per: [[want.left / (orders - want.back), "This divides by the orders that were kept. The question asks for each order sent."], [leaves, "This is an order that is kept. Some of them come back."]],
  }),
  "cust.return-why": ({ soldA, costA, soldB, costB }) => ({
    costA: [[soldA * costA, "Only the lamps that came back cost this, and not all those sold."]],
    costB: [[soldB * costB, "Only the rugs that came back cost this, and not all those sold."]],
  }),
  "cust.return-free": ({ n1, r1, c1, n2, r2, c2, leaves }, want) => ({
    kept: [[(n1 * r1) / 100, "These are the orders that came back."]],
    free: [[want.kept * leaves, "Take away what the returns cost."], [n1 * leaves - ((n1 * r1) / 100) * c1, "An order that came back does not leave anything: count only those that were kept."]],
    paid: [[(n2 - (n2 * r2) / 100) * leaves, "Take away what the returns cost."], [n2 * leaves - ((n2 * r2) / 100) * c2, "An order that came back does not leave anything: count only those that were kept."]],
  }),
  "cust.help-cost": ({ orders, messages, minutes, hour }, want) => ({
    per: [[messages / orders, "This is for one order. Multiply by 100."], [orders / messages, "This is the number of orders for one message. Turn it round."]],
    each: [[hour / minutes, "Divide the hour by 60 to have one minute, then multiply by the minutes."], [hour * minutes, "The minutes are a part of an hour: divide by 60."]],
    order: [[want.each, "This is one message. Most orders bring no message at all."], [(messages * want.each) / 100, "Divide by all the orders."]],
  }),
  "cust.help-reasons": ({ parcel, m1, other, broken, m3 }) => ({
    share: [[parcel / (parcel + other + broken), "This is the share as a number. The field wants a percentage: multiply by 100."]],
    parcel: [[parcel * m1, "These are minutes. Divide by 60."]],
    broken: [[broken * m3, "These are minutes. Divide by 60."]],
  }),
  "cust.help-bot": ({ messages, person, solved, wrong, worth }, want) => ({
    pay: [[(messages * (100 - solved) * person) / 100, "The assistant reads every message, and each one costs something: add it."], [messages * 0.1, "Some messages still go to a person: add them."], [(messages * solved * person) / 100, "The people answer the other messages, and not those of the assistant."]],
    lost: [[(messages * wrong * worth) / 100, "The assistant answers only a part of the messages alone. Take the wrong ones among them."]],
  }),
  "ana.tool-gap": ({ orders, phone, seen, shown }, want) => ({
    site: [[orders, "The orders by phone never went through the site: take them away."], [orders + phone, "The orders by phone are already in the till: take them away."]],
    share: [[(seen / orders) * 100, "The orders by phone never went through the site: take them away first."], [seen / want.site, "This is the share as a number. The field wants a percentage: multiply by 100."], [100 - want.share, "This is what the tool misses."]],
    real: [[Math.round(shown * (seen / want.site)), "The real number is larger than the one of the tool: divide by the share."], [shown, "This is what the tool shows. It misses some orders."]],
  }),
  "ana.tool-sum": ({ search, social, email, till, spend }) => ({
    claimed: [[spend / (search + social), "Add the orders of the e-mails too: their cost is in the amount."]],
    extra: [[till - search - social - email, "The sign is the wrong way round: start with what the tools claim."]],
  }),
  "ana.tool-drop": ({ till1, seen1, till2, seen2 }) => ({
    seen: [[seen2 - seen1, "This is a number of orders. Divide it by the orders of last month."], [((seen2 - seen1) / seen2) * 100, "Divide by the old number, and not by the new one."]],
    till: [[till2 - till1, "This is a number of orders. Divide it by the orders of last month."]],
    share: [[(seen1 / till1) * 100, "This is the share of last month."], [seen2 / till2, "This is the share as a number. The field wants a percentage: multiply by 100."]],
  }),
  "cust.trial-cost": ({ started, customers, cost, worth }, want) => ({
    rate: [[customers / started, "This is the share as a number. The field wants a percentage: multiply by 100."]],
    each: [[cost, "This is one trial. Those who do not pay also cost money: share all the trials among the customers."], [started * cost, "This is the cost of all the trials. Share it among the customers."]],
    left: [[customers * worth, "Take away the cost of all the trials."], [customers * (worth - cost), "All the trials cost money, and not only those of the people who paid."]],
    most: [[worth, "One trial does not bring a customer each time: share this among all the trials."], [want.left / started, "This is what is left for each trial. The question asks for the highest cost: start before the cost."]],
  }),
  "cust.trial-card": ({ visitors, s1, p1, s2, p2, k2 }, want) => ({
    once: [[(visitors * p2) / 100, "Only those who start the trial can pay. Apply the first share too."], [want.card, "These are the people still there after three months. The question asks for the first payment."]],
    mail: [[(visitors * s1 * p1) / 1e4, "These people paid once. Apply the last share too."]],
    card: [[want.once, "These people paid once. Apply the last share too."], [(visitors * s2 * k2) / 1e4, "The share of those who pay is missing."]],
  }),
  "cust.free-version": ({ people, cost, share, price }, want) => ({
    income: [[people * price, "Only a few people pay. Apply their share first."]],
    cost: [[((people * share) / 100) * cost, "Everybody costs something, and not only those who pay."]],
    left: [[want.income, "Take away the cost of all the people."], [want.cost - want.income, "The sign is the wrong way round: start with what comes in."]],
    zero: [[cost / price, "This is the share as a number. The field wants a percentage: multiply by 100."], [price / cost, "This is the number of people whom one payer covers. The question asks for a share."]],
  }),
  "exec.hiring-score": ({ weights, a, b }, want) => {
    const sum = (s) => s.reduce((x, y) => x + y, 0), no = "These are the points without their weights. Multiply each line by its weight first.", swap = "This is the total of the other person.", all = sum(weights);
    return { a: [[sum(a), no], [want.a / all, `This is an average. The question asks for the total: do not divide by ${all}.`], [want.b, swap]], b: [[sum(b), no], [want.b / all, `This is an average. The question asks for the total: do not divide by ${all}.`], [want.a, swap]] };
  },
  "exec.hiring-worth": ({ cost, left, careful, hopeful }, want) => ({
    need: [[Math.floor(cost / left), "With this number, a little of the cost is still to pay. Take the next whole number."]],
    low: [[careful * left, "Take away the cost of the person."], [cost - careful * left, "The sign is the wrong way round: start with what the orders leave, then take the cost away."], [want.high, "This is the hopeful guess."]],
    high: [[hopeful * left, "Take away the cost of the person."], [cost - hopeful * left, "The sign is the wrong way round: start with what the orders leave, then take the cost away."], [want.low, "This is the careful guess."]],
  }),
  "exec.benchmark-share": (r, want) => ({
    up: [[(100 * (r.own2 - r.own)) / r.own2, "Divide by the sales of last year, where the rise starts."], [want.after - want.before, "This is the change of the market share, in points. The question asks for our sales."]],
    all: [[(100 * (r.market2 - r.market)) / r.market2, "Divide by the sales of last year, where the rise starts."]],
    before: [[(100 * r.own) / (r.market - r.own), "All the shops include ours. Divide by the whole market."], [(100 * r.own) / r.market2, "Both figures must be of last year."], [r.own / r.market, "This is a share as a number. The field wants a percentage: multiply by 100."]],
    after: [[(100 * r.own2) / r.market, "Both figures must be of this year: the market moved too."], [r.own2 / r.market2, "This is a share as a number. The field wants a percentage: multiply by 100."]],
  }),
  "exec.benchmark-mix": (r) => ({
    ours: [[(r.p + r.d) / 2, "This gives the same weight to both. Most of our visits come from a phone."], [r.p + r.d, "Each rate counts only for its share of the visits."]],
    sector: [[(r.sp + r.sd) / 2, "Each rate counts for its share of the visits in the study."], [(r.phone * r.sp + (100 - r.phone) * r.sd) / 100, "These are our shares of visits. Keep them for the next question."]],
    same: [[(r.theirs * r.p + (100 - r.theirs) * r.d) / 100, "The other way round: this is our conversion with the visitors of the study. Take their rates and our visits."], [(r.theirs * r.sp + (100 - r.theirs) * r.sd) / 100, "These are the visits of the study. Use the shares of our own visits."]],
  }),
  "exec.benchmark-gap": (r, want) => ({
    orders: [[r.visits * r.conv, "A percentage is out of 100: divide by 100."], [(r.visits * r.theirs) / 100, "This is with the conversion of the others."]],
    a: [[want.a * 2, "This closes the whole gap. The team thinks that it can close half of it."], [want.a / r.left, "This is a number of orders. Multiply it by what one order leaves."], [((r.visits * (r.conv + r.theirs)) / 200) * r.left, "This counts all the orders. Count only those that are added."]],
    b: [[want.b * 2, "This closes the whole gap. The team thinks that it can close half of it."], [want.b / r.cost, "This is a number of orders. Multiply it by what one order sent back costs."], [((r.visits * (r.back - r.others)) / 200) * r.cost, "The returns are a part of the orders, and not of the visits."]],
  }),
  "exec.agency-fee": (r) => ({
    now: [[r.spend, "This is the budget of the adverts. The agency takes only a part of it."], [r.spend + (r.spend * r.part) / 100, "This counts the adverts too. Both agencies leave them out: count the agency only."], [r.fixed, "This is agency B."]],
    same: [[(r.fixed * r.part) / 100, "This is a part of the fixed price. Look for the budget whose part makes the fixed price: divide."], [r.fixed * r.part, "Divide by the percentage, and do not multiply."], [r.fixed / r.part, "A percentage is out of 100: multiply by 100."]],
  }),
  "exec.agency-inside": (r, want) => ({
    agency: [[r.hour * r.useful, "This is for all the useful hours of a person. The shop needs fewer hours."], [r.hour, "This is for one hour."]],
    inside: [[r.salary / r.need, "This divides by the hours that the shop needs. The question asks for the useful hours of the person."], [r.salary / 151.67, "Holidays, meetings and training take a part of these hours. Use the useful ones."]],
    limit: [[want.limit - 1, "With this number of hours, the person does not yet cost less."]],
  }),
  "exec.agency-leave": (r) => {
    const { setup, fee, other, tried, chance } = r, stay = setup + 12 * fee;
    return {
      stop: [[setup + fee * tried, "The month of notice is paid too."], [fee * (tried + 1), "Agency A also asks for an amount at the start."], [stay, "This is for the whole year."]],
      fixed: [[other * tried, "The rest of the year is paid too, even if the shop stops."], [other * (tried + 1), "Agency B has no notice: it is paid for 12 months in any case."]],
      likely: [[(setup + fee * (tried + 1) + stay) / 2, "This gives the same chance to both cases. Use the chances of the owner."], [((100 - chance) * (setup + fee * (tried + 1)) + chance * stay) / 100, "The two chances are the wrong way round."]],
    };
  },
  "acq.resale-place": (r, want) => ({
    fee: [[r.part, "This is the percentage. Apply it to the price of the lamp."], [((r.price - r.cost) * r.part) / 100, "The commission is a part of the price, and not of what is left after the lamp."], [(r.price * r.part) / 100 + r.month, "The subscription is paid once a month, and not on each lamp."]],
    left: [[r.price - want.fee, "The lamp, its box and its delivery cost something too."], [r.price - r.cost, "The commission is missing."], [r.price - want.fee - r.cost - r.ads, "The adverts are for our own site. They are not paid on the marketplace here."], [r.price - want.fee - r.cost - r.month, "The subscription is paid once a month. Count it in the next question."]],
    needed: [[want.needed - 1, "With this number of lamps, a part of the subscription is not paid yet. Take the next whole number."], [Math.ceil(r.month / want.fee), "This divides by the commission. The subscription is paid by what each sale leaves."], [Math.ceil(r.month / r.price), "This divides by the price. A sale leaves less than its price."]],
  }),
  "acq.resale-shop": (r, want) => ({
    net: [[r.shown * 0.8, "This takes 20% away from the price with VAT. The VAT is 20% of the price without it: divide by 1.2."], [r.shown, "The VAT is still in this price."]],
    paid: [[(want.net * r.part) / 100, "This is the part that the shop keeps. The rest is paid to us."], [(r.shown * (100 - r.part)) / 100, "Take the VAT away first: the part of the shop is counted on the price without VAT."], [want.net / (1 + r.part / 100), "The shop keeps a part of the price without VAT. It does not add this part to our price."]],
    left: [[want.net - r.cost, "The part of the shop is missing."], [r.cost - want.paid, "The sign is the wrong way round: what we receive, minus what the lamp costs."]],
  }),
  "acq.resale-moved": (r, want) => ({
    lost: [[(r.sales * r.moved) / 100, "This is a number of sales. Multiply it by what each one leaves on our site."], [(r.sales * r.moved * r.left) / 100, "This is what they leave on the marketplace. The question asks for our own site."], [r.sales * r.own, "This counts all the sales. Only a part of them changed place."]],
    gain: [[r.sales * r.left - r.month, "This is what the marketplace leaves. Take away what our own site lost."], [r.sales * r.left - want.lost, "The subscription is missing."], [(r.sales * (100 - r.moved) * r.left) / 100 - r.month, "The sales that changed place still leave something on the marketplace. Count them there, then take away what they would have left on our site."]],
    limit: [[r.moved, "This is the share of this month. Look for the share where the gain is zero."], [(100 * r.left) / r.own, "The subscription is missing."]],
  }),
  "acq.reach-people": (r, want) => ({
    shown: [[r.budget / r.cpm, "This price is for 1,000 times shown: multiply by 1,000."], [r.budget * r.cpm, "Divide the money by the price, then multiply by 1,000."]],
    often: [[r.people / want.shown, "The other way round: times shown, divided by the people."], [r.heavy, "This is for one person in ten. Take everybody."]],
    heavy: [[10, "They are 10% of the people, and they saw it more often than the others. Count the times."], [(100 * r.heavy * r.people) / want.shown, "Only one person in ten saw it 12 times."], [want.heavy / 100, "This is a share as a number. The field wants a percentage: multiply by 100."]],
  }),
  "acq.reach-two": (r) => ({
    both: [[r.a + r.b, "Some adults are in both groups, and this counts them twice."], [(r.a * r.b) / 100, "These are the adults who are in both groups. Count those who are in at least one."], [(r.b * (100 - r.a)) / 100, "This is only what the radio adds. Put the posters with it."], [Math.max(r.a, r.b), "The radio also reaches adults who do not see the posters."]],
    added: [[(r.town * r.b) / 100, "Some of these adults already see the posters. Count only the others."], [(r.town * r.a * r.b) / 10000, "These adults are in both groups: the radio does not add them."]],
  }),
  "acq.reach-known": (r, want) => ({
    rise: [[(100 * (r.after - r.before)) / r.before, "This is the change in percent. The question asks for points: after minus before."], [r.after, "This is the share after the campaign. Take away the share before."]],
    effect: [[want.rise, "The region without the campaign rose too. Take its rise away."], [r.after - r.otherAfter, "This compares the two regions after the campaign only. They were not equal before."], [r.otherAfter - r.other, "This is the rise without the campaign."]],
    people: [[(r.adults * want.rise) / 100, "Count only the points that come from the campaign."], [(r.asked * want.effect) / 100, "These are the people of the survey. The question is about all the adults of the north."], [(r.adults * r.after) / 100, "These are all the adults who know the shop. Many knew it before."]],
  }),
  "stat.alarm-count": (r, want) => {
    const bad = (r.all * r.rate) / 100;
    return {
      caught: [[bad, "These are all the frauds. Some of them raise no alarm."], [(r.all * r.finds) / 100, "This is a share of all the orders. Only a few of them are frauds: count these first."]],
      falseOnes: [[(r.all * r.wrong) / 100, "Take away the frauds first: this share is for the honest orders."], [(bad * r.wrong) / 100, "This share is for the honest orders, and not for the frauds."]],
      right: [[r.finds, "This is the share of the frauds that raise an alarm. The question starts from the alarms."], [(100 * want.caught) / want.falseOnes, "Divide by all the alarms, the right ones too."], [100 - want.right, "This is the share of the alarms that are wrong."], [want.right / 100, "This is a share as a number. The field wants a percentage: multiply by 100."], [(100 * want.caught) / r.all, "Divide by the alarms, and not by all the orders."]],
    };
  },
  "stat.alarm-cost": (r) => Object.fromEntries(["a", "b"].map((key) => {
    const s = r[key], caught = (r.bad * s.finds) / 100, wrong = ((r.all - r.bad) * s.wrong) / 100, missed = r.bad - caught;
    return [key, [
      [(caught + wrong) * r.check, "The missed frauds cost money too."], [missed * r.loss, "Each alarm must be checked, and this costs money too."],
      [wrong * r.check + missed * r.loss, "The right alarms are checked too: nobody knows yet that they are right."], [caught * r.check + missed * r.loss, "The honest orders with an alarm must be checked too."],
      [(caught + wrong) * r.check + caught * r.loss, "The shop loses the frauds that are missed, and not those that are found."],
    ]];
  })),
  "stat.alarm-place": (r, want) => Object.fromEntries(["a", "b"].map((key) => {
    const bad = 10 * r[key], caught = (bad * r.finds) / 100, wrong = ((1000 - bad) * r.wrong) / 100;
    return [key, [
      [r.finds, "This is the share of the false reviews that are found. The question starts from the alarms."], [100 - want[key], "This is the share of the alarms that are wrong."],
      [(100 * r.finds) / (r.finds + r.wrong), "Two shares are not two numbers of reviews. Count the reviews of this list first."], [(100 * caught) / (caught + 10 * r.wrong), "Only the true reviews can be accused wrongly. Take away the false ones first."],
      [(caught + wrong) / 10, "This is the share of the reviews that are accused, right or wrong."],
    ]];
  })),
  "stat.survey-score": (r, want) => {
    const n = r.high + r.middle + r.low;
    return {
      rate: [[(100 * r.high) / r.sent, "All the answers count here, good or bad. Add the three lines."], [want.rate / 100, "This is a share as a number. The field wants a percentage: multiply by 100."]],
      low: [[(100 * r.low) / r.sent, "Divide by the number of answers, and not by all the customers."], [(100 * r.low) / (r.high + r.low), "The answers 7 and 8 are in the total too."], [(100 * (r.low + r.middle)) / n, "7 and 8 are not in this group: only 0 to 6."]],
      score: [[(100 * r.high) / n, "This is the share of 9 and 10. Take away the share of 0 to 6."], [(100 * (r.high - r.low)) / (r.high + r.low), "The answers 7 and 8 are in the total too."], [r.high - r.low, "This is a number of people. The score is a difference between two shares."], [(100 * (r.high + r.middle - r.low)) / n, "7 and 8 do not count as happy customers. They are only in the total."], [-want.score, "The other way round: 9 and 10 first, minus 0 to 6."]],
    };
  },
  "stat.survey-silent": (r, want) => ({
    heard: [[(r.high + r.low) / 2, "The two groups do not have the same number of answers. Weigh each score with its answers."], [want.all, "This is for all the customers. Here, weigh with the answers."]],
    all: [[(r.high + r.low) / 2, "The two groups do not have the same size. Weigh each score with its customers."], [want.heard, "This is for the answers. Here, weigh with the customers of each group."]],
  }),
  "stat.survey-change": (r, want) => ({
    margin: [[want.margin / 100, "This is the margin as a decimal. In points, multiply by 100."], [want.margin / 1.96, "This is the standard error. For 95%, multiply by 1.96."], [196 * Math.sqrt((r.p + r.d) / 100 / r.n), "Take (P − D)² away under the square root."], [(196 * Math.sqrt((r.p + r.d) / 100 - ((r.p - r.d) / 100) ** 2)) / r.n, "Divide by the number of answers before the square root, not after."]],
    both: [[want.margin + r.before, "Two margins are not added. Take the square root of the sum of their squares."], [Math.max(want.margin, r.before), "The change has the doubt of both quarters: its margin is larger than each one."], [want.margin ** 2 + r.before ** 2, "Now take the square root."], [Math.abs(want.margin - r.before), "The doubts do not cancel each other. Add the squares, then take the square root."]],
  }),
  "bud.depreciation": (r, want) => ({
    dep: [[r.price, "This is the whole price. Share it between the years of use."]],
    ebitda: [[want.ebitda - r.price / r.years, "This is the operating profit. The EBITDA comes before the depreciation."], [want.ebitda - r.price, "The price of the machine is not in the EBITDA."]],
    profit: [[want.ebitda - r.price, "This counts the whole price in one year. Count the depreciation of one year."], [want.ebitda, "This is the EBITDA. Take away the depreciation of one year."], [want.ebitda + r.price / r.years, "The depreciation is a cost: take it away."]],
  }),
  "bud.two-shops": (r, want) => ({
    a: [[want.b, "The rent of the van is a cost of the year. Take it away."]],
    b: [[want.b - r.price / r.years, "This is the operating profit. The EBITDA comes before the depreciation."], [want.b - r.price, "The price of the van is not in the EBITDA."], [want.a, "Shop B pays no rent for its van."]],
  }),
  "bud.working-capital": (r, want) => ({
    tied: [[r.stock + r.owed + r.owes, "What the shop has not paid yet is lent by its suppliers. Take it away."], [r.stock + r.owes - r.owed, "Customers who have not paid hold money of the shop. Add it, and take away what the shop must still pay."], [r.stock - r.owed - r.owes, "Customers who have not paid hold money of the shop. Add it."], [r.stock + r.owed, "The suppliers lend a part of this: take away what the shop has not paid yet."]],
    more: [[want.tied + want.more, "This is the working capital after the growth. The question asks for the difference."], [(r.stock * r.growth) / 100, "This counts the stock alone. The unpaid amounts grow too."]],
  }),
  "bud.invest-payback": (r, want) => ({
    month: [[r.lamps * r.more, "This is what customers pay. Take away the power, the time and the care of the machine."], [r.lamps * (r.more - r.wear), "The care of the machine is missing: it is paid each month."], [r.lamps * (r.more - r.wear - r.care), "The care is paid once a month, and not for each lamp."]],
    months: [[Math.floor(r.price / want.month), "After this month, a small part is still to pay. Count the month that ends it."], [Math.ceil(r.price / (r.lamps * r.more)), "Divide by what is left each month, and not by what customers pay."]],
    total: [[want.month * 12 * r.years, "The price of the machine is not taken away yet."], [want.month * r.years - r.price, "The machine leaves this amount each month. A year has 12."]],
  }),
  "bud.invest-today": (r, want) => {
    const all = r.amounts.reduce((a, b) => a + b, 0), f = 1 + r.rate / 100;
    return {
      third: [[r.amounts[2] / f, "One division is for one year. This money comes after three."], [r.amounts[2] * f ** 3, "This goes the other way, from today to later. Divide instead."], [r.amounts[2] * (1 - r.rate / 100) ** 3, "To go back one year, divide by 1 + the rate. It is not the same as taking the % away."], [r.amounts[2] * (1 - (3 * r.rate) / 100), "To go back one year, divide by 1 + the rate, once for each year."]],
      today: [[all, "This is the simple sum. Money that comes later is worth less today."], [all / f, "Each year has its own number of divisions: one, two, then three."], [all / f ** 3, "Only the last amount waits for three years."]],
      result: [[all - r.price, "This takes the simple sum. Use what the amounts are worth today."], [-want.result, "Money that comes in, minus the price: the sign is the other way round."], [want.today, "The price is not taken away yet."]],
    };
  },
  "bud.invest-later": (r, want) => ({
    now: [[(r.price * r.off) / 100, "This is the discount. Take it away from the full price."], [r.price / (1 + r.off / 100), "The discount is a part of the full price: full price × (100 − discount) ÷ 100."]],
    owed: [[(want.now * r.rate) / 100, "These are the interests. The shop also gives back what it borrowed."], [r.price * (1 + r.rate / 100), "The shop borrows only the price of today, after the discount."], [want.now + r.rate, "The rate is a percentage of the loan, and not an amount in euros."]],
    worth: [[r.off, "The discount is counted from the full price. Here, start from the price of today."], [(100 * want.now) / r.price, "This is the price of today as a part of the full price. The question asks how much higher the full price is."]],
  }),
  "bud.stock-point": (r, want) => ({
    usual: [[r.busy, "This is the busiest period. Start with an average one."], [r.day, "This is one day. The shop waits longer than that."]],
    safety: [[r.busy, "This is all that a busy period sells. The safety stock is only what goes beyond an average period."], [r.stock - want.usual, "The safety stock does not depend on what is on the shelf today. Compare the two periods."]],
    days: [[Math.floor(r.stock / r.day), "On that day, the shelf is empty. The order must leave earlier."], [Math.floor((r.stock - want.usual) / r.day), "This leaves nothing for a busy period. Stop at the order point: the average period and the safety stock."], [r.stock - r.busy, "This is a number of lamps. Divide it by the lamps sold each day."], [Math.floor(r.busy / r.day), "Start from the stock of this morning, and take the order point away."]],
  }),
  "bud.stock-order": (r, want) => ({
    small: [[r.month * r.price, "This is one month. Count the whole season."], [r.lot * r.price, "With small batches, the shop orders only what it sells."], [r.month * r.months * r.lower, "The lower price is only for the big order."]],
    big: [[r.lot * r.lower, "Some lamps are left in autumn. Take away what the discount shop pays for them."], [r.month * r.months * r.lower, "The shop pays for all the lamps of the big order, and not only for those it sells."], [r.lot * r.lower + (r.lot - r.month * r.months) * r.clear, "The discount shop gives money back: take it away."], [r.lot * (r.lower - r.clear), "Only the lamps that are left go to the discount shop."], [r.lot * r.price - (r.lot - r.month * r.months) * r.clear, "The big order has a lower price for each lamp."]],
  }),
  "bud.stock-empty": (r, want) => ({
    missing: [[want.missing + r.ads * r.days, "On a normal day, the adverts are paid too. Without lamps, only what the orders bring is missing."], [r.day * r.brings, "This is one day. Count all the days without lamps."], [want.missing - r.ads * r.days, "This is with the adverts stopped. Here, they go on."], [r.ads * r.days, "This is what the adverts cost. The orders lost would have brought more."]],
    stopped: [[r.ads * r.days, "This is what stopping the adverts saves. Take it away from the money missing."], [want.missing, "Stopping the adverts saves their price for each of these days."], [want.missing + r.ads * r.days, "Stopping the adverts saves money: take it away."], [r.day * r.brings - r.ads, "This is one day. Count all the days without lamps."]],
    lamps: [[r.day, "This is one day. Count all the days without lamps."]],
  }),
  "bud.cash": (r) => ({ receipts: [[r.sales * (1 - r.late / 100), "Last month's late payments are missing: they arrive now."], [r.sales * (r.late / 100) + r.lastMonthLate, "You kept the late part. This month receives the other part."]], closing: [[r.sales * (1 - r.late / 100) + r.lastMonthLate - r.stock - r.ops, "This is the change of the month. Add the cash at the start."], [r.opening + r.sales - r.stock - r.ops, "Not every sale is paid this month: use the money received."]] }),
  "stat.centre": (r) => ({ mean: [[median(r.xs), "This is the median. The mean is the sum divided by the number of values."], [sum(r.xs), "This is the sum. Divide it by the number of values."]], median: [[mean(r.xs), "This is the mean. The median is the middle of the sorted list."]] }),
  "stat.quartiles": (r, w) => ({ median: [[mean(r.xs), "This is the mean. The median is the middle of the sorted list."], [r.xs[(r.xs.length - 1) / 2], "Sort the values before counting positions."]], q3: [[r.xs[((r.xs.length - 1) * 3) / 4], "Sort the values before counting positions."]], iqr: [[Math.max(...r.xs) - Math.min(...r.xs), "This is the range, from the lowest to the highest. The IQR is Q3 − Q1."], [w.q3 - w.median, "This goes from the median to Q3. The IQR starts at Q1."]] }),
  "stat.spread": (r) => {
    const ss = (xs) => sum(xs.map((x) => (x - mean(xs)) ** 2));
    return { mean: [[sum(r.a), "This is the sum. Divide it by the number of days."]], sdB: [[ss(r.b) / r.b.length, "This is the variance (squared units): take its square root."], [Math.sqrt(ss(r.b) / (r.b.length - 1)), "This divides by N − 1 (a sample). Here the five days are the whole population: divide by N."], [Math.max(...r.b) - Math.min(...r.b), "This is the range. The standard deviation uses every value."]], sdA: [[Math.max(...r.a) - Math.min(...r.a), "This is the range. The standard deviation uses every value."]] };
  },
  "stat.conditional": (r) => ({ p: [[((r.cm / r.mobile + r.cd / r.desktop) / 2) * 100, "This is a simple average. The two groups do not have the same size: add the counts first."]], pm: [[(r.cm / (r.mobile + r.desktop)) * 100, "This divides by all visitors. “Given mobile” means: divide by mobile visitors."]] }),
  "stat.binomial": (r, w) => ({ exact: [[r.p ** r.k * (1 - r.p) ** (r.n - r.k) * 100, "This is one precise order of the sales. Multiply by the number of ways to place them."], [r.p ** r.k * 100, "The visitors who do not buy count too, and so do the ways to place the sales."]], atLeast: [[100 - w.atLeast, "This is the probability of no sale. “At least one” is the rest."]] }),
  "stat.normal": (r) => ({ z: [[(r.mu - r.x) / r.sigma, "Order matters: the value minus the mean. Below the mean, z is negative."], [r.x - r.mu, "Divide this distance by the standard deviation."]] }),
  "stat.se": (r) => {
    const p = r.k / r.n;
    return { se: [[((p * (1 - p)) / r.n) * 100, "Take the square root."], [Math.sqrt(p / r.n) * 100, "The factor (1 − p) is missing: √(p × (1 − p) ÷ n)."], [Math.sqrt(p * (1 - p)) * 100, "This is the spread of one visitor. Divide by n under the root."]] };
  },
  "stat.ci-mean": (r) => {
    const se = r.s / Math.sqrt(r.n), SD = "Use the standard error (SD ÷ √n), not the SD: the interval is about the mean, not individual orders.", ONE = "You used one standard error. Use 1.96 of them.";
    return { high: [[r.m + 1.96 * r.s, SD], [r.m + se, ONE]], low: [[r.m - se, ONE]] };
  },
  "exp.lift": (r) => {
    const a = r.k1 / r.n1, b = r.k2 / r.n2;
    return { abs: [[(b / a - 1) * 100, "This is the relative lift. For points, subtract the two rates."]], rel: [[((b - a) / b) * 100, "Divide by the control rate, the starting point, not by the treatment."], [(r.k2 / r.k1 - 1) * 100, "The two groups do not have the same size: compare rates, not counts."]] };
  },
  "exp.false-positives": (r) => ({ expected: [[(1 - (1 - r.a) ** r.k) * 100, "This is the probability of at least one. The expected number is tests × α."], [r.k * (1 - r.a), "These are the tests that stay quiet. The question asks for the false alarms."]], atLeast: [[(1 - r.a) ** r.k * 100, "This is the probability of no false positive. “At least one” is the rest."]] }),
  "ana.adstock": (r) => {
    const [s1, s2, s3] = r.spend, L = r.lambda, a2 = s2 + L * s1, a3 = s3 + L * a2;
    return { w2: [[s2, "Week 1 still carries over: add its share."], [s1 + s2, "Only a part of week 1 carries over: multiply it by the carry-over rate."]], w3: [[s3 + L * s2, "Carry over the adstock of week 2, not only its spend."]], w4: [[a3, "This is week 3. It fades once more."]] };
  },
  "ana.geo": (r) => ({ naive: [[(r.cPost / r.cPre - 1) * 100, "This is the change in the control regions."], [(1 - r.tPre / r.tPost) * 100, "Divide by the period before, the starting point."]], expected: [[r.tPre + r.cPost - r.cPre, "The regions do not have the same size: apply the control's growth in %, not its extra orders."], [r.tPre, "The control regions changed too: apply their trend."]], lift: [[(r.tPost / r.tPre - r.cPost / r.cPre) * 100, "This is a difference in points. The lift divides by the expected orders."]] }),
};

const same = (x, value, decimals) => Number.isFinite(value) && Math.abs(x - value) <= 0.5 * 10 ** -decimals + 1e-9;

// The message for a wrong answer, or null. `fields` are those of the case.
export function typicalMistake(id, ex, fields, key, x) {
  const field = fields.find((f) => f.key === key);
  if (!field || same(x, field.expected, field.decimals)) return null;
  const want = Object.fromEntries(fields.map((f) => [f.key, f.expected]));
  let known = [];
  try {
    known = TYPICAL[id]?.(ex?.raw ?? {}, want)[key] ?? [];
  } catch {} // an older case with other figures: no message, never an error
  const found = known.find(([value]) => value !== 0 && same(x, value, field.decimals) && !same(field.expected, value, field.decimals));
  if (found) return found[1];
  // The answer of another box: not for small whole numbers, equal by chance, nor
  // for a figure so close to the right one that it is a matter of rounding.
  if ((Number.isInteger(x) && Math.abs(x) < 10) || Math.abs(x - field.expected) <= 0.01 * Math.abs(field.expected)) return null;
  const other = fields.find((f) => f.key !== key && f.type !== "choice" && f.unit === field.unit && same(x, f.expected, f.decimals));
  return other ? `This is the answer to another box: “${other.label}”.` : null;
}

// ---- Last chance: what was done with the figures of the question ---------

const SIGNS = [["+", (a, b) => a + b, "add"], ["−", (a, b) => a - b, "take away"], ["×", (a, b) => a * b, "multiply"], ["÷", (a, b) => a / b, "divide"]];
const givensOf = (data) => (data ?? []).map((d) => {
  const m = /^[+€]*([\d,]+(?:\.\d+)?) ?([%×]?)$/.exec(String(d.value));
  return m && { label: d.label, text: String(d.value).replace(/^[+€]+/, ""), value: Number(m[1].replaceAll(",", "")), percent: m[2] === "%" };
});
// One calculation on two figures, by their places: 48 ÷ 160, 160 − 48…
function calculate(givens, { i, j, sign, by100 }) {
  const a = givens[i], b = givens[j];
  if (!a || !b) return NaN;
  const share = (d, other) => (d.percent && !other.percent && (sign === "×" || sign === "÷") ? d.value / 100 : d.value);
  return SIGNS.find(([s]) => s === sign)[1](share(a, b), share(b, a)) * (by100 ? 100 : 1);
}
function calculations(givens, inPercent) {
  const all = [];
  for (let i = 0; i < givens.length; i++) for (let j = 0; j < givens.length; j++) {
    if (i === j) continue;
    for (const [sign] of SIGNS) if (i < j || sign === "−" || sign === "÷") all.push({ i, j, sign, by100: false });
    if (inPercent) all.push({ i, j, sign: "÷", by100: true });
  }
  return all;
}

// `data`: the figures shown with the question; `others`: ({ data, fields }) other
// cases of the same exercise. The right calculation is known only when the same
// one, on two figures, gives the answer of every case: never by chance.
export function fromTheFigures(data, others, field, x) {
  if (same(x, field.expected, field.decimals) || (Number.isInteger(x) && Math.abs(x) < 10)) return null;
  const givens = givensOf(data);
  const copied = givens.find((d) => d && same(x, d.value, field.decimals));
  if (copied) return `This is a figure of the question: “${copied.label}”. The answer is calculated from it.`;
  if (givens.length > 8 || others.length < 5) return null;
  const all = calculations(givens, field.unit === "%");
  const cases = others.map((o) => [givensOf(o.data), o.fields.find((f) => f.key === field.key)]).concat([[givens, field]]);
  const right = all.filter((c) => cases.every(([g, f]) => f && same(f.expected, calculate(g, c), f.decimals)));
  if (right.length !== 1) return null;
  const [good] = right;
  const done = all.find((c) => c !== good && Math.min(c.i, c.j) === Math.min(good.i, good.j) && Math.max(c.i, c.j) === Math.max(good.i, good.j) && same(x, calculate(givens, c), field.decimals));
  if (!done) return null;
  const written = (c) => `${givens[c.i].text} ${c.sign} ${givens[c.j].text}${c.by100 ? " × 100" : ""}`;
  if (done.sign !== good.sign) return `You calculated ${written(done)}. Here, ${SIGNS.find(([s]) => s === good.sign)[2]}: ${written(good)}.`;
  return done.i === good.i ? null : `You calculated ${written(done)}. It is the other way round: ${written(good)}.`;
}

// The learner stopped on the way: the answer is a result written in the worked
// calculation (“Clicks: 200,000 × 1% = 2,000”).
export function fromTheSteps(steps, field, x) {
  if (same(x, field.expected, field.decimals) || (Number.isInteger(x) && Math.abs(x) < 10)) return null;
  for (const step of steps ?? []) {
    for (const [, sign, text] of step.matchAll(/[=→] ?([−-]?)[€]?(\d[\d,]*(?:\.\d+)?)(?![\d.,]*\d)(?! ?[×÷+−*/^-])/g)) {
      const value = Number(text.replaceAll(",", "")) * (sign ? -1 : 1);
      if (same(x, value, field.decimals)) return `This figure is on the way, but the question asks for another one: “${step}”`;
    }
  }
  return null;
}
