// Working with an agency: two ways to pay it, doing the work inside, and the
// price of leaving. Each case returns `raw`.
import { rng, round2, plain, eur } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label, unit: "€", expected: round2(expected), decimals: 2 });

export function agencyFee(seed) {
  const r = rng("exec.agency-fee", seed);
  const part = r.pick([10, 12, 15]), fixed = r.pick([900, 1200, 1500, 1800]), same = (100 * fixed) / part;
  const spend = Math.round((same * r.pick([0.6, 0.7, 1.4, 1.6])) / 500) * 500;
  const now = (spend * part) / 100;
  return {
    id: `exec.agency-fee@1-${seed}`,
    raw: { part, fixed, spend },
    context: "Two agencies offer to manage the adverts of the shop. The work is the same. The budget of the adverts is paid on top, in both cases.",
    data: [
      { label: "Agency A", value: `${part}% of the advert budget, each month` }, { label: "Agency B", value: `${eur(fixed)} a month, whatever the budget` },
      { label: "Advert budget today", value: `${eur(spend)} a month` },
    ],
    question: "What does agency A cost in a month with the budget of today? For which budget do the two cost the same? Which one is cheaper today?",
    fields: [
      money("now", "Agency A, today (€)", now), money("same", "Budget where both cost the same (€)", same),
      { key: "choice", type: "choice", label: "Cheaper today", options: ["Agency A", "Agency B"], expected: now < fixed ? 0 : 1 },
    ],
    hints: [
      "Agency A takes a part of the budget. Agency B always takes the same amount.",
      `Look for the budget whose ${part}% make ${eur(fixed)}.`,
      `${eur(fixed)} ÷ ${part}%. Below this budget, the part is smaller than the fixed price.`,
    ],
    steps: [
      `Agency A today: ${eur(spend)} × ${part}% = ${eur(now)}`, `The same price: ${eur(fixed)} ÷ ${part}% = ${eur(same)}`,
      `${eur(spend)} is ${spend < same ? "below" : "above"} ${eur(same)}, so agency ${now < fixed ? "A" : "B"} is cheaper today`,
    ],
    takeaway: "Look at what each contract rewards. Agency A earns more when you spend more, also when these euros sell nothing. Agency B earns the same, and may do less. Neither is dishonest: write the result that you expect in both cases.",
  };
}

export function agencyInside(seed) {
  const r = rng("exec.agency-inside", seed);
  const hour = r.pick([70, 80, 90]), salary = r.pick([3600, 4000, 4500]), useful = r.pick([100, 120, 125]);
  const limit = Math.ceil(salary / hour), need = Math.round(limit * r.pick([0.5, 0.7, 1.3, 1.5]));
  return {
    id: `exec.agency-inside@1-${seed}`,
    raw: { hour, salary, useful, need },
    context: `The shop needs about ${need} hours of work a month on its adverts and its e-mails. It can ask an agency, or hire a person. This person costs the same each month, also when there is less to do. Once the holidays, the meetings and the training are taken away, ${useful} useful hours are left in a month.`,
    data: [{ label: "Agency", value: `${eur(hour)} an hour` }, { label: "Person, with all the charges", value: `${eur(salary)} a month` }, { label: "Useful hours of the person", value: `${useful} a month` }],
    question: "What does the agency cost in a month for this work? What does one useful hour of the person cost, if all the hours are used? From how many whole hours a month does the person cost less than the agency?",
    fields: [
      money("agency", "Agency, in a month (€)", hour * need), money("inside", "One useful hour of the person (€)", salary / useful),
      { key: "limit", label: "Hours from which the person costs less", unit: "", expected: Math.floor(salary / hour) + 1, decimals: 0 },
      { key: "choice", type: "choice", label: "Cheaper for this work", options: ["The agency", "The person"], expected: hour * need < salary ? 0 : 1 },
    ],
    hints: [
      "The agency is paid by the hour. The person is paid by the month, whatever the number of hours.",
      `Agency: ${need} × ${eur(hour)}. For the limit, find how many hours of the agency make ${eur(salary)}.`,
      `${plain(salary)} ÷ ${hour} = ${plain(salary / hour)}. Take the next whole number of hours.`,
    ],
    steps: [
      `Agency: ${need} × ${eur(hour)} = ${eur(hour * need)}`, `Person: ${eur(salary)} ÷ ${useful} = ${eur(round2(salary / useful))} for one useful hour`,
      `${plain(salary)} ÷ ${hour} = ${plain(salary / hour)}, so from ${Math.floor(salary / hour) + 1} hours`, `For ${need} hours: ${eur(hour * need)} against ${eur(salary)}`,
    ],
    takeaway: "The price of the hour is not the whole answer. An agency brings several skills and can be stopped. A person learns your customers and stays. Many shops keep the choices inside, and buy the skills that they need for a few hours.",
  };
}

const LEAVE = [];
for (const setup of [500, 1000, 1500]) for (const fee of [900, 1000, 1100]) for (const other of [700, 800]) for (const tried of [3, 4]) for (const chance of [30, 50, 70]) {
  const stop = setup + fee * (tried + 1), stay = setup + fee * 12, likely = (chance * stop + (100 - chance) * stay) / 100;
  if (Math.abs(likely - other * 12) > 0.08 * other * 12) LEAVE.push({ setup, fee, other, tried, chance });
}
export function agencyLeave(seed) {
  const r = rng("exec.agency-leave", seed);
  const c = r.pick(LEAVE), { setup, fee, other, tried, chance } = c;
  const stop = setup + fee * (tried + 1), stay = setup + fee * 12, fixed = other * 12, likely = (chance * stop + (100 - chance) * stay) / 100;
  return {
    id: `exec.agency-leave@1-${seed}`,
    raw: { ...c },
    context: `The shop has never worked with an agency. It wants to try for ${tried} months, then stop or go on until the end of the year. From what other shops say, the owner thinks that there are ${chance} chances in 100 to stop.`,
    data: [
      { label: "Agency A", value: `${eur(setup)} at the start, then ${eur(fee)} a month` }, { label: "To leave agency A", value: "one month of notice, which is paid" },
      { label: "Agency B", value: `${eur(other)} a month` }, { label: "To leave agency B", value: "not before 12 months: the rest is paid in any case" },
    ],
    question: `What does agency A cost if the shop stops after ${tried} months, with the notice? What does agency B cost in the same case? With the chances of the owner, what does agency A cost on average? Which contract do you choose on the price?`,
    fields: [
      money("stop", "Agency A, if the shop stops (€)", stop), money("fixed", "Agency B, if the shop stops (€)", fixed), money("likely", "Agency A, on average (€)", likely),
      { key: "choice", type: "choice", label: "On the price", options: ["Agency A", "Agency B"], expected: likely < fixed ? 0 : 1 },
    ],
    hints: [
      `If the shop stops, agency A is paid for ${tried} months, plus one month of notice. Agency B is paid for the whole year.`,
      `If the shop goes on, agency A costs ${eur(setup)} + 12 × ${eur(fee)} = ${eur(stay)}.`,
      `On average: ${chance}% × ${eur(stop)} + ${100 - chance}% × ${eur(stay)}.`,
    ],
    steps: [
      `Agency A, stopped: ${eur(setup)} + ${tried + 1} × ${eur(fee)} = ${eur(stop)}`, `Agency B, stopped or not: 12 × ${eur(other)} = ${eur(fixed)}`,
      `Agency A, on average: ${chance}% × ${eur(stop)} + ${100 - chance}% × ${eur(stay)} = ${eur(likely)}`,
    ],
    takeaway: "The lowest price for a month is not always the lowest price. The right to leave has a value, above all the first time. You can ask agency B for it: a contract is discussed before it is signed, and not after.",
  };
}
