// Chapter 3, continued — Sell through a marketplace, or through another shop.
const P = "acquisition.resale";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${P}.${facet}`, question, options, answer: 0, explanation });

export const RESALE_LESSONS = [
  {
    id: "acq.resale",
    chapter: "acquisition",
    title: "Sell through somebody else: a marketplace, a reseller",
    minutes: 30,
    summary: "Count what is left once the other has taken its part, and see which sales are really new.",
    prerequisites: ["fin.gross-margin", "acq.costs"],
    explain: [
      "Your own site is not the only place to sell. A marketplace is a large site that shows the products of many shops. A reseller is a shop that buys your lamps and sells them again. Both already have the customers. Both take a part of the price.",
      "On a marketplace, you stay the seller. You pay a commission on each sale, often a subscription, and sometimes adverts to be seen among the others. Read on what the commission is counted: it is often the price with VAT, and sometimes the delivery too.",
      "With a reseller, you sell many lamps at once, at a wholesale price. Shops often keep between 30% and 50% of the price without VAT. It pays for their rent, their team, and the lamps that nobody buys. In the European Union, you can advise a price to them, or give a highest one. You cannot impose a fixed price or a lowest one.",
      "What do you lose besides the money? The customer. On a marketplace, the address belongs to the site, and you may not write to sell again. In a shop, you do not even know who bought. Your second sale starts from zero.",
      "The last question is the hardest. Some of these customers would have come to your own site. Their sale is not new: it only changed place, and it leaves less. Count what the new place adds, and not what it sells.",
    ],
    formula: { name: "From the price of the customer to yours", text: "Marketplace: left = price − commission − cost of the product     Reseller: paid to you = price with VAT ÷ 1.2 × (100% − part of the shop)     Really added = sales × left − subscription − sales that changed place × left on your site", note: "1.2 is for a VAT of 20%. Compare amounts without VAT with each other." },
    example: {
      context: "A shelf is sold for €120 with VAT, and costs €35. A shop keeps 40% of the price without VAT. A marketplace sold 50 other shelves this month: each left €20, and 10 of these customers would have bought on our site, where a shelf leaves €45. There is no subscription.",
      steps: ["Without VAT: 120 ÷ 1.2 = €100", "Paid by the shop: 100 × 60% = €60, and 60 − 35 = €25 is left", "Marketplace: 50 × 20 = €1,000", "Sales that changed place: 10 × 45 = €450, so 1,000 − 450 = €550 is really added"],
      answer: "A shelf sold to the shop leaves €25. The marketplace seems to bring €1,000, and adds €550.",
    },
    mistakes: [
      { title: "Taking the part of the shop from the price with VAT", text: "The VAT goes to the state. Take it away first, then count the part of the shop. In the other order, the figure is wrong." },
      { title: "Looking only at the number of sales", text: "“200 sales in a month!” How much does each one leave? And how many of these people knew your site already?" },
      { title: "Depending on one place", text: "If 80% of your sales come from one marketplace, it can change its commission or close your account, and your month is gone." },
    ],
    checks: [
      q("market", "recall", "On a marketplace, who sells the lamp to the customer?", ["Our shop, and the site takes a commission", "The site, which bought the lamp from us before", "The site and our shop, with one half for each"], "The marketplace only brings the two together. You send the lamp, and you answer when it arrives broken."),
      q("wholesale", "recall", "What is a wholesale price?", ["The price that a reseller pays to us", "The price that a customer pays in the shop", "The lowest price of the year on our site"], "The reseller adds its own part and the VAT to this price. What is left must still pay for the lamp and for your work."),
      q("vat", "recall", "The customer pays €120 in a shop, with 20% VAT. From what does the shop take its part?", ["€100", "€120", "€96"], "120 ÷ 1.2 = €100 without VAT. Taking 20% away from 120 gives €96, which is a common mistake."),
      q("moved", "interpret", "After one month on a marketplace, 90 lamps are sold there, and our own site sells 40 fewer than usual. What do you say?", ["Up to 40 of these sales may only have changed place", "The marketplace has brought 90 new customers", "Our site has a fault, and it has nothing to do with this"], "The two may be linked, and a month can also be weak by chance. Look at the usual ups and downs, then ask some customers."),
      q("cheaper", "interpret", "A reseller sells our lamp for €10 less than our site. What can we do?", ["Speak with it, and look at our own price", "Impose our price on it in the contract", "Lower our price at once, below its own"], "In Europe, a shop that resells chooses its price, and a contract that fixes it is a serious fault. You can advise a price, or sell other models there."),
      q("first", "interpret", "Which lamp do you send first to a marketplace?", ["One model that leaves enough after the commission", "All the models, to be seen as much as possible", "The model that nobody wants on our own site"], "Begin small, with a product that can pay the commission. You will read the result better, and your own site keeps the rest."),
    ],
    exercises: [
      ex("place", 1, "One sale on a marketplace", "acq.resale-place", { fee: "math.percentage.apply", left: `${P}.apply`, needed: `${P}.apply`, choice: `${P}.interpret` }),
      ex("shop", 2, "The price for a reseller", "acq.resale-shop", { net: `${P}.recall`, paid: `${P}.apply`, left: `${P}.apply`, choice: `${P}.interpret` }),
      ex("moved", 3, "The sales that only changed place", "acq.resale-moved", { lost: `${P}.apply`, gain: `${P}.apply`, limit: `${P}.apply`, choice: `${P}.interpret` }),
    ],
    professional: "Before you sign with a reseller, ask what happens to the lamps that it does not sell. Some send them back, and your good month becomes a bad one.",
  },
];
