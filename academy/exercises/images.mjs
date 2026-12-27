// The pictures of a shop: what one costs, what we may do with it, and what it
// promises. Returns `raw`.
import { rng, round2, plain, eur, pct } from "./kit.mjs";
import { cases, whole, far } from "./after-sale.mjs";

const money = (key, label, expected) => ({ key, label, unit: "€", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });

const PRICES = cases(
  { day: [600, 700, 800, 900], rights: [200, 300, 400], shot: [20, 25, 40, 50], tool: [20, 30, 40], hours: [4, 5, 6, 8, 10, 12], hour: [30, 35, 40], made: [5, 8, 10, 20] },
  (c) => { const a = (c.day + c.rights) / c.shot, b = (c.tool + c.hours * c.hour) / c.made; return whole(a * 100) && whole(b * 100) && far(a, b, 0.2); },
);
export function imageCost(seed) {
  const r = rng("acq.image-cost", seed), photo = r.chance(0.5);
  const { day, rights, shot, tool, hours, hour, made } = r.pick(PRICES.filter((c) => ((c.day + c.rights) / c.shot < (c.tool + c.hours * c.hour) / c.made) === photo));
  const all = day + rights, ai = tool + hours * hour;
  return {
    id: `acq.image-cost@1-${seed}`,
    raw: { day, rights, shot, tool, hours, hour, made },
    context: `The shop needs pictures of its lamps in a room. A photographer works for one day, and gives ${shot} pictures that can be used. With an AI tool, a person of the team spends ${hours} hours to ask, choose and correct, and keeps ${made} pictures that show the lamp as it is.`,
    data: [
      { label: "Day of the photographer", value: eur(day) }, { label: "Right to use the photos: site and adverts, 3 years", value: eur(rights) },
      { label: "AI tool for the month", value: eur(tool) }, { label: "One hour of the team", value: eur(hour) },
    ],
    question: "What does one usable photo cost? What do the AI pictures cost, with the working time? And one of them?",
    fields: [money("photo", "One photo (€)", all / shot), money("total", "All the AI pictures (€)", ai), money("ai", "One AI picture (€)", ai / made), choice("Which one costs less, for a picture that can be used?", ["The photo", "The AI picture"], photo ? 0 : 1)],
    hints: ["The right to use the photos is a part of their price.", `The working time: ${hours} × ${eur(hour)}. Then add the tool.`, "Divide by the pictures that can be used, and not by those that were made."],
    steps: [
      `The photographer: ${eur(day)} + ${eur(rights)} = ${eur(all)}, and ${eur(all)} ÷ ${shot} = ${eur(all / shot)}`, `AI pictures: ${eur(tool)} + ${hours} × ${eur(hour)} = ${eur(ai)}`, `One of them: ${eur(ai)} ÷ ${made} = ${eur(ai / made)}`,
      photo ? "The tool costs almost nothing. The hours do." : "Here the hours are few enough for the AI pictures to cost less.",
    ],
    takeaway: "Count the working time and the pictures thrown away. And the price is not the only question: only a photo of the real lamp proves what the customer will receive.",
  };
}

const NAMES = ["Quay lamp", "Dune rug", "Pine shelf", "Pier lamp", "Oak table"];
const RENEW = cases(
  { missing: [2, 3, 4], extend: [50, 60, 80, 100, 120, 150], fee: [120, 150, 200, 250, 300], each: [20, 25, 30, 40] },
  (c) => far(c.missing * c.extend, c.fee + c.missing * c.each, 0.12),
);
export function imageRights(seed) {
  const r = rng("acq.image-rights", seed), extendWins = r.chance(0.5);
  const { missing, extend, fee, each } = r.pick(RENEW.filter((c) => (c.missing * c.extend < c.fee + c.missing * c.each) === extendWins));
  // The lines that cannot be used: no poster in the contract, or too short.
  const order = NAMES.map((_, i) => [r.int(0, 1e6), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i), bad = new Set(order.slice(0, missing));
  const rows = NAMES.map((name, i) => {
    if (!bad.has(i)) return { name, use: "Site, adverts, posters", until: r.pick([2028, 2029, 2030]) };
    return order.indexOf(i) % 2 ? { name, use: "Site, adverts, posters", until: r.pick([2025, 2026]) } : { name, use: r.pick(["Site only", "Site and adverts"]), until: r.pick([2028, 2029]) };
  });
  const more = missing * extend, fresh = fee + missing * each;
  return {
    id: `acq.image-rights@1-${seed}`,
    raw: { rows, extend, fee, each },
    context: "In April 2027, the shop wants five posters in the street, one for each product, for one month. The photos exist already. Here is what the contracts with the photographer allow.",
    table: { caption: "What each contract allows", columns: ["Photo", "Use", "Until the end of"], rows: rows.map((x) => [x.name, x.use, String(x.until)]) },
    data: [{ label: "To add the posters to an old photo, or more time", value: `${eur(extend)} each` }, { label: "A new session, posters included", value: `${eur(fee)}, plus ${eur(each)} a photo` }],
    question: "How many photos can go on a poster as they are? For the others, what does it cost to ask for the missing right? And to make new photos?",
    fields: [count("ready", "Photos ready for a poster", 5 - missing), money("extend", "To ask for the missing right (€)", more), money("fresh", "New photos (€)", fresh), choice("What do you do?", ["Ask for the missing right", "Make new photos of these products", "Use them: the shop has already paid"], more < fresh ? 0 : 1)],
    hints: ["A photo needs two things: posters in its contract, and a date that covers April 2027.", `Photos to settle: 5 − those that are ready. Each one costs ${eur(extend)}.`, `New session: ${eur(fee)}, then ${eur(each)} for each photo that is missing.`],
    steps: [
      `Not ready: ${rows.filter((_, i) => bad.has(i)).map((x) => `${x.name} (${x.use.includes("posters") ? "ended in " + x.until : x.use.toLowerCase()})`).join(", ")}`,
      `Ready: 5 − ${missing} = ${5 - missing}`, `Missing right: ${missing} × ${eur(extend)} = ${eur(more)}`, `New photos: ${eur(fee)} + ${missing} × ${eur(each)} = ${eur(fresh)}`,
      "Having the file is not having the right. Without it, the photographer can ask for the posters to come down, and for money.",
    ],
    takeaway: "Keep one list: each picture, who made it, for which use, where, and until when. Talk about posters and resellers before the first session, when the price is still open.",
  };
}

const SHOWS = cases(
  { n1: [200, 300, 400, 500], r1: [8, 10, 12], more: [10, 20, 25, 30, 40], r2: [15, 20, 25, 30, 40], cost: [14, 16, 18, 20], leaves: [20, 24, 28, 30] },
  (c) => { const n2 = (c.n1 * (100 + c.more)) / 100, b1 = (c.n1 * c.r1) / 100, b2 = (n2 * c.r2) / 100; return [n2, b1, b2].every(whole) && far((c.n1 - b1) * c.leaves - b1 * c.cost, (n2 - b2) * c.leaves - b2 * c.cost, 0.06); },
);
const showLeft = (n, rate, cost, leaves) => { const back = Math.round((n * rate) / 100); return (n - back) * leaves - back * cost; };
const second = (c) => Math.round((c.n1 * (100 + c.more)) / 100);
export function imageTrue(seed) {
  const r = rng("acq.image-true", seed), real = r.chance(0.6);
  const c = r.pick(SHOWS.filter((x) => (showLeft(x.n1, x.r1, x.cost, x.leaves) > showLeft(second(x), x.r2, x.cost, x.leaves)) === real)), { n1, r1, r2, cost, leaves } = c;
  const n2 = second(c), b1 = Math.round((n1 * r1) / 100), b2 = Math.round((n2 * r2) / 100), left1 = showLeft(n1, r1, cost, leaves), left2 = showLeft(n2, r2, cost, leaves);
  return {
    id: `acq.image-true@1-${seed}`,
    raw: { n1, r1, n2, r2, cost, leaves },
    context: `Two pictures of the same rug, shown to two halves of the visitors chosen at random. The photo was taken in a real room. The other picture was made with AI: the room is larger, and the rug looks thicker than it is. An order that is kept leaves ${eur(leaves)}, and a return costs ${eur(cost)}.`,
    table: { caption: "After six weeks, returns included", columns: ["Picture", "Orders", "Came back"], rows: [["Photo", plain(n1), pct(r1)], ["AI picture", plain(n2), pct(r2)]] },
    data: [],
    question: "How many orders are kept with the AI picture? What is left with each picture, once the returns are paid?",
    fields: [
      count("kept", "Orders kept with the AI picture", n2 - b2), money("photo", "Left with the photo (€)", left1), money("ai", "Left with the AI picture (€)", left2),
      choice("Which picture do you keep on the page?", ["The one that leaves the most money, in any case", "The photo, or an AI picture that shows the rug as it is", "The AI picture, with the words “made with AI” under it"], 1),
    ],
    hints: [`AI picture: ${pct(r2)} of ${plain(n2)} orders came back. Take them away.`, "Left = orders kept × what one leaves − orders that came back × the cost of one.", "Before the money, ask: does this picture show what the customer will receive?"],
    steps: [
      `AI picture: ${plain(n2)} × ${pct(r2)} = ${plain(b2)} came back, so ${plain(n2 - b2)} were kept`, `Photo: ${plain(n1 - b1)} × ${eur(leaves)} − ${plain(b1)} × ${eur(cost)} = ${eur(left1)}`, `AI picture: ${plain(n2 - b2)} × ${eur(leaves)} − ${plain(b2)} × ${eur(cost)} = ${eur(left2)}`,
      real ? "The wrong picture brings orders, and the returns take the money back." : "The wrong picture leaves more money this month. It still shows a rug that does not exist: this misleads people, and the law forbids it.",
    ],
    takeaway: "A label does not repair a false picture. Whatever the tool, the customer must receive what they saw.",
  };
}
