// Customers who bring customers: what a referral programme costs, how many of these
// customers would have come alone, and whether it spreads by itself.
// Each case returns `raw`.
import { rng, round2, eur, pct, plain } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });

// From the customers to the friends who order, and the two rewards.
export function referralCost(seed) {
  const r = rng("cust.referral-cost", seed);
  const customers = r.step(2000, 8000, 2000), share = r.pick([4, 5, 8, 10]), each = r.pick([2, 3, 4]), join = r.pick([5, 10, 15, 20]);
  const inviting = (customers * share) / 100, friends = Math.round((inviting * each * join) / 100);
  const off = r.pick([10, 12, 15]), voucher = r.pick([10, 15, 20]), used = r.pick([40, 50, 60, 80]);
  const one = off + (voucher * used) / 100, cheaper = r.chance(0.65);
  const advert = Math.round(one * (cheaper ? r.pick([1.3, 1.5, 1.8]) : r.pick([0.6, 0.7, 0.8])));
  return {
    id: `cust.referral-cost@1-${seed}`,
    raw: { customers, share, each, join, off, voucher, used, advert },
    context: `Harbor Pine has ${plain(customers)} customers, and lets them invite friends. The friend gets ${eur(off)} off the first order. When the friend has ordered, the customer receives a voucher of ${eur(voucher)}. Some vouchers stay in a drawer: only ${pct(used)} are used.`,
    data: [
      { label: "Customers who invite", value: pct(share) },
      { label: "Friends invited by each of them", value: plain(each) },
      { label: "Invited friends who order", value: pct(join) },
      { label: "A new customer from the adverts costs", value: eur(advert) },
    ],
    question: "How many friends order? What does one of these new customers cost, with the two rewards? Is it cheaper than the adverts?",
    fields: [
      count("friends", "Friends who order", friends),
      money("one", "Cost of one new customer by invitation", one),
      { key: "choice", type: "choice", label: "Cheaper for one new customer", options: ["The invitations", "The adverts"], expected: one < advert ? 0 : 1 },
    ],
    hints: [
      `Go step by step: first the customers who invite, ${pct(share)} of ${plain(customers)}.`,
      `Then the friends they invite, ${plain(each)} each, and the ${pct(join)} who order.`,
      `Each friend who orders costs ${eur(off)}, and a voucher of ${eur(voucher)} that is used ${plain(used)} times out of 100.`,
    ],
    steps: [
      `Customers who invite: ${plain(customers)} × ${pct(share)} = ${plain(inviting)}`,
      `Friends invited: ${plain(inviting)} × ${plain(each)} = ${plain(inviting * each)}`,
      `Friends who order: ${plain(inviting * each)} × ${pct(join)} = ${plain(friends)}`,
      `One new customer: ${eur(off)} + ${eur(voucher)} × ${pct(used)} = ${eur(one)}`,
      `The adverts: ${eur(advert)}`,
    ],
    takeaway: "The rewards are paid only when a friend orders: a referral programme rarely loses much money. But look at the number of friends too. A cheap source that brings few people does not replace the others.",
  };
}

// Some friends would have come without the reward.
export function referralExtra(seed) {
  const r = rng("cust.referral-extra", seed);
  const extraShare = r.pick([40, 50, 60, 80]), friends = r.step(100, 400, 20), one = r.step(18, 30, 2);
  const real = (one * 100) / extraShare, still = r.chance(0.5);
  const advert = still ? Math.ceil(real * r.pick([1.15, 1.3])) : Math.max(one + 2, Math.floor(real * r.pick([0.75, 0.85])));
  const extra = (friends * extraShare) / 100, cost = friends * one;
  const cheaper = cost / extra < advert;
  return {
    id: `cust.referral-extra@1-${seed}`,
    raw: { friends, one, alone: 100 - extraShare, advert },
    context: `${plain(friends)} friends ordered with an invitation. Each of them cost ${eur(one)} in rewards. The shop then ran a test: for a month, one half of its customers, drawn by lot, could not invite. The result: ${pct(100 - extraShare)} of these friends would have ordered anyway, because people talk about their lamp without any reward.`,
    data: [{ label: "A new customer from the adverts costs", value: eur(advert) }],
    question: "How many of these friends came because of the programme? What did one of them really cost? Is it still cheaper than the adverts?",
    fields: [
      count("extra", "Friends who came because of the programme", extra),
      money("real", "Real cost of one of them", cost / extra),
      { key: "choice", type: "choice", label: "With this real cost, cheaper for one new customer", options: ["The invitations", "The adverts"], expected: cheaper ? 0 : 1 },
    ],
    hints: [
      `${pct(100 - extraShare)} would have come anyway. Only the others count for the programme.`,
      `The rewards were paid to all: ${plain(friends)} × ${eur(one)}. Divide this by the friends who came because of the programme.`,
      `${plain(friends)} × ${pct(extraShare)} = ${plain(extra)} friends. Then ${eur(cost)} ÷ ${plain(extra)}.`,
    ],
    steps: [
      `Because of the programme: ${plain(friends)} × ${pct(extraShare)} = ${plain(extra)}`,
      `Rewards paid: ${plain(friends)} × ${eur(one)} = ${eur(cost)}`,
      `Real cost: ${eur(cost)} ÷ ${plain(extra)} = ${eur(cost / extra)}`,
      `The adverts: ${eur(advert)}`,
    ],
    takeaway: "The adverts also claim customers who would have come alone. To be fair, measure both in the same way: here only the invitations were tested.",
  };
}

// Does it spread by itself?
export function referralWaves(seed) {
  const r = rng("cust.referral-waves", seed);
  const grows = r.chance(0.25);
  const [each, join] = grows ? r.pick([[6, 20], [5, 30], [4, 30]]) : r.pick([[2, 10], [3, 10], [2, 20], [4, 10], [3, 20], [5, 10], [2, 30]]);
  const k = (each * join) / 100, start = r.step(200, 900, 100);
  const first = start * k, second = first * k;
  return {
    id: `cust.referral-waves@1-${seed}`,
    raw: { start, each, join },
    context: `${plain(start)} new customers arrived this month. On average, one new customer invites ${plain(each)} friends, and ${pct(join)} of the invited friends order. These friends then invite others in the same way. Someone at the meeting says: “It will grow by itself, we can stop the adverts.”`,
    data: [],
    question: "How many new customers does one customer bring? Count the friends of the first wave and those of the second wave together. If the rates stay the same, are the waves larger each time?",
    fields: [
      { key: "k", label: "New customers brought by one customer", unit: "", expected: round2(k), decimals: 2 },
      count("waves", "First wave + second wave", Math.round(first + second)),
      { key: "choice", type: "choice", label: "From one wave to the next", options: ["Smaller and smaller", "Larger and larger"], expected: k < 1 ? 0 : 1 },
    ],
    hints: [
      `One customer invites ${plain(each)} friends, and ${plain(join)} out of 100 order: multiply.`,
      `First wave: ${plain(start)} × this number. Second wave: the first wave × the same number.`,
      "Below 1, each wave is smaller than the one before. Above 1, it is larger.",
    ],
    steps: [
      `One customer brings: ${plain(each)} × ${pct(join)} = ${plain(k)}`,
      `First wave: ${plain(start)} × ${plain(k)} = ${plain(first)}`,
      `Second wave: ${plain(first)} × ${plain(k)} = ${plain(round2(second))}`,
      `Together: ${plain(Math.round(first + second))}`,
    ],
    takeaway: grows
      ? "Above 1, it does grow by itself, and it never lasts: the same friends are soon invited by three people, and the rate falls. Measure it again every month before you stop anything."
      : "Below 1, the invitations add to what the other sources bring, and stop with them. Stop the adverts, and the waves die out too.",
  };
}
