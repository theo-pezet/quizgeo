// A tool that says “fraud”: how often is it right? Counts before percentages.
// Each case returns `raw`.
import { rng, round2, pct, plain, eur } from "./kit.mjs";

const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const share = (key, label, expected) => ({ key, label, unit: "%", expected: round2(expected), decimals: 2 });

export function alarmCount(seed) {
  const r = rng("stat.alarm-count", seed);
  const all = r.pick([10000, 20000]), rate = r.pick([1, 2]), finds = r.pick([80, 90]), wrong = r.pick([4, 5]);
  const bad = (all * rate) / 100, good = all - bad, caught = (bad * finds) / 100, falseOnes = (good * wrong) / 100, alarms = caught + falseOnes;
  return {
    id: `stat.alarm-count@1-${seed}`,
    raw: { all, rate, finds, wrong },
    context: `A tool looks at each order and says if it looks like a fraud. In a year, the shop has ${plain(all)} orders.`,
    data: [
      { label: "Orders that are really frauds", value: `${rate}%` }, { label: "Frauds that raise an alarm", value: `${finds}%` },
      { label: "Honest orders that raise an alarm too", value: `${wrong}%` },
    ],
    question: "How many frauds raise an alarm? How many honest orders do? When there is an alarm, how often is it really a fraud?",
    fields: [count("caught", "Frauds with an alarm", caught), count("falseOnes", "Honest orders with an alarm", falseOnes), share("right", "Alarms that are right (%)", (100 * caught) / alarms)],
    hints: [
      "Leave the percentages for the end. First count the frauds and the honest orders of the year.",
      `Frauds: ${plain(all)} × ${rate}%. All the others are honest. Then see how many of each group raise an alarm.`,
      `${plain(caught)} frauds and ${plain(falseOnes)} honest orders raise an alarm. Divide the frauds by all the alarms.`,
    ],
    steps: [
      `Frauds: ${plain(all)} × ${rate}% = ${plain(bad)}. Honest orders: ${plain(all)} − ${plain(bad)} = ${plain(good)}`,
      `Frauds with an alarm: ${plain(bad)} × ${finds}% = ${plain(caught)}`, `Honest orders with an alarm: ${plain(good)} × ${wrong}% = ${plain(falseOnes)}`,
      `Alarms: ${plain(caught)} + ${plain(falseOnes)} = ${plain(alarms)}. Right: ${plain(caught)} ÷ ${plain(alarms)} = ${pct(round2((100 * caught) / alarms))}`,
    ],
    takeaway: `The tool finds ${finds}% of the frauds, and most of its alarms are still wrong, because honest orders are so many. An alarm is a reason to look, and not a proof.`,
  };
}

export function alarmCost(seed) {
  const r = rng("stat.alarm-cost", seed);
  const all = r.pick([10000, 20000]), check = r.pick([3, 4]), loss = r.pick([15, 20, 25, 80, 100, 120]);
  const bad = all / 100, good = all - bad;
  const setting = (finds, wrong) => {
    const caught = (bad * finds) / 100, alarms = caught + (good * wrong) / 100, missed = bad - caught;
    return { finds, wrong, caught, alarms, missed, cost: alarms * check + missed * loss };
  };
  const strict = setting(60, 1), loose = setting(90, 5);
  const say = (s) => `finds ${s.finds}% of the frauds, and stops ${s.wrong}% of the honest orders`;
  return {
    id: `stat.alarm-cost@1-${seed}`,
    raw: { all, bad, check, loss, a: { finds: 60, wrong: 1 }, b: { finds: 90, wrong: 5 } },
    context: `The tool has two settings. In a year, ${plain(bad)} of the ${plain(all)} orders are frauds. A person checks each alarm, and never makes a mistake. A fraud without an alarm is lost for the shop.`,
    data: [
      { label: "Quiet setting", value: say(strict) }, { label: "Nervous setting", value: say(loose) },
      { label: "To check one alarm", value: eur(check) }, { label: "Lost for one fraud that is missed", value: eur(loss) },
    ],
    question: "For each setting, what do the checks and the missed frauds cost in a year? Which setting do you choose?",
    fields: [
      { key: "a", label: "Cost of the quiet setting", unit: "€", expected: round2(strict.cost), decimals: 2 },
      { key: "b", label: "Cost of the nervous setting", unit: "€", expected: round2(loose.cost), decimals: 2 },
      { key: "choice", type: "choice", label: "Setting", options: ["Quiet", "Nervous"], expected: strict.cost < loose.cost ? 0 : 1 },
    ],
    hints: [
      "Two costs for each setting: all the alarms must be checked, the right ones and the wrong ones, and each missed fraud is lost.",
      `Quiet setting: ${plain(strict.caught)} frauds and ${plain((good * 1) / 100)} honest orders to check, and ${plain(strict.missed)} frauds missed.`,
      `Quiet setting: ${plain(strict.alarms)} × ${eur(check)} + ${plain(strict.missed)} × ${eur(loss)}. Do the same for the other one.`,
    ],
    steps: [["Quiet", strict], ["Nervous", loose]].flatMap(([name, s]) => [
      `${name}: ${plain(s.caught)} frauds + ${plain((good * s.wrong) / 100)} honest orders = ${plain(s.alarms)} alarms, and ${plain(bad)} − ${plain(s.caught)} = ${plain(s.missed)} missed`,
      `${name}: ${plain(s.alarms)} × ${eur(check)} + ${plain(s.missed)} × ${eur(loss)} = ${eur(s.cost)}`,
    ]),
    takeaway: "There is no best setting for everybody. If a missed case costs a lot, accept more false alarms. If it costs little, do not bother honest people. Their trouble has a price too, and it is not in this table.",
  };
}

export function alarmPlace(seed) {
  const r = rng("stat.alarm-place", seed);
  const finds = r.pick([80, 90]), wrong = r.pick([5, 10]), few = r.pick([2, 4]), many = r.pick([20, 30, 40, 50]);
  const of = (rate) => {
    const bad = 10 * rate, caught = (bad * finds) / 100, falseOnes = ((1000 - bad) * wrong) / 100;
    return { rate, bad, caught, falseOnes, right: (100 * caught) / (caught + falseOnes) };
  };
  const first = r.chance(0.5), [a, b] = (first ? [few, many] : [many, few]).map(of);
  const good = [a, b].map((x) => x.right >= 80);
  return {
    id: `stat.alarm-place@1-${seed}`,
    raw: { finds, wrong, a: a.rate, b: b.rate },
    context: `An AI tool reads reviews and says which ones are false. It finds ${finds}% of the false reviews, and it also accuses ${wrong}% of the true ones. You use it on two lists of 1,000 reviews.`,
    data: [{ label: "List A", value: `${a.rate}% of the reviews are false` }, { label: "List B", value: `${b.rate}% of the reviews are false` }],
    question: "In each list, how often is an alarm right? The rule of the shop: a review is taken away without reading it only if at least 80% of the alarms are right. For which lists?",
    fields: [
      share("a", "Alarms that are right, list A (%)", a.right), share("b", "Alarms that are right, list B (%)", b.right),
      { key: "choice", type: "choice", label: "Without reading", options: ["List A only", "List B only", "Neither list"], expected: good[0] ? 0 : good[1] ? 1 : 2 },
    ],
    hints: [
      "The tool is the same, but the lists are not. Count the false and the true reviews of each list.",
      `List A: ${plain(a.bad)} false reviews and ${plain(1000 - a.bad)} true ones. How many of each group are accused?`,
      `List A: ${plain(a.caught)} ÷ (${plain(a.caught)} + ${plain(a.falseOnes)}). Do the same for list B, then compare with 80%.`,
    ],
    steps: [["A", a], ["B", b]].flatMap(([k, x]) => [
      `List ${k}: ${plain(x.bad)} × ${finds}% = ${plain(x.caught)} false reviews accused, ${plain(1000 - x.bad)} × ${wrong}% = ${plain(x.falseOnes)} true reviews accused`,
      `List ${k}: ${plain(x.caught)} ÷ (${plain(x.caught)} + ${plain(x.falseOnes)}) = ${pct(round2(x.right))}`,
    ]),
    takeaway: "A tool does not have one quality: it depends on where you use it. Ask how common the thing is in your own list before you trust an alarm. And even at 80%, one person accused out of five did nothing: give them a way to answer.",
  };
}
