// Chapter 5, continued — Stock: when to order again, how many, and what an
// empty shelf costs a marketing team.
const STOCK = "budget.stock";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${STOCK}.${facet}`, question, options, answer: 0, explanation });

export const STOCK_LESSONS = [
  {
    id: "bud.stock",
    chapter: "budgeting",
    title: "Stock: when to order, and how many",
    minutes: 25,
    summary: "Find the day when the order must leave, weigh a big order against what will stay on the shelf, and count what an empty shelf costs.",
    prerequisites: ["bud.cash", "fin.contribution"],
    explain: [
      "A good campaign can sell the last lamp on a Tuesday. The adverts go on, people come, and nobody can buy. Marketing does not manage the stock, but it must know it before it spends.",
      "Between the order and the delivery, the shop goes on selling. So it orders before the shelf is empty: when the stock comes down to the order point.",
      "The order point has two parts. The first is what an average period of waiting sells. The second is the safety stock, for a busy period or a late lorry. Without it, the shelf is empty about every other time, because half of the periods sell more than the average.",
      "A big order often has a lower price. It also has a cost: money that sleeps in boxes, and products that nobody buys at full price at the end of the season.",
      "Nobody keeps enough stock for every case. More safety costs money each month; less safety loses orders. Choose it for the products that bring the most.",
    ],
    formula: { name: "Order point", text: "Order point = sales a day × days of waiting + safety stock", note: "Safety stock = sales in a busy period of the same length − sales in an average one." },
    example: {
      context: "A shop sells 6 lamps a day. A delivery takes 10 days. The busiest 10 days of last year sold 84 lamps. There are 120 lamps this morning.",
      steps: ["While waiting, on average: 6 × 10 = 60 lamps", "Safety stock: 84 − 60 = 24 lamps", "Order point: 60 + 24 = 84 lamps", "(120 − 84) ÷ 6 = 6 days"],
      answer: "The order must leave in 6 days, although the shelf still looks full.",
    },
    mistakes: [
      { title: "Ordering when the shelf looks empty", text: "With 10 days of waiting, 6 lamps left are sold in one day. The shop then has nothing for nine days." },
      { title: "Counting with the average only", text: "An average period hides the busy ones. A campaign, a holiday or a newspaper article is never average." },
      { title: "Looking at the price of one lamp", text: "“20% off if you take 1,000.” Ask first how many you will sell, and what the others will be worth in autumn." },
    ],
    checks: [
      q("point", "recall", "When does a shop order again?", ["When the stock comes down to the order point", "When the shelf is empty", "On the first day of each month"], "The lamps arrive some days later. Until then, the shop needs something to sell."),
      q("safety", "recall", "What is the safety stock for?", ["A period that sells more, or a late delivery", "The sales of an average period", "Products that are broken"], "The average period is the other part of the order point. The safety stock covers what goes beyond it."),
      q("longer", "recall", "The supplier now takes 14 days, and not 7. What happens to the order point?", ["It goes up", "It goes down", "It stays the same"], "The shop sells for twice as many days while it waits. It must order earlier."),
      q("campaign", "interpret", "A campaign starts on Monday and should double the sales. What do you check first?", ["Whether the stock can hold until the next delivery", "Whether the adverts are ready in two sizes", "Whether last year's campaign had the same colours"], "Twice the sales empty the shelf twice as fast. The order point of a normal week is too low for that one."),
      q("sold-out", "interpret", "The product of the main advert is sold out for a week. What do you do today?", ["Stop this advert, and show a product in stock", "Leave it: people will remember the shop", "Lower the price of the product"], "Each click is paid and finds nothing. The budget can go to a product that people can buy."),
      q("never", "interpret", "“In two years, this shop was never out of stock.” What do you think?", ["It may keep too much: ask what this stock costs", "It is perfect, and nothing should change", "Its products do not sell"], "Never is expensive. An empty shelf from time to time on a small product can cost less than boxes that wait all year."),
    ],
    exercises: [
      ex("point", 1, "The day of the order", "bud.stock-point", { usual: `${STOCK}.apply`, safety: `${STOCK}.apply`, days: `${STOCK}.apply` }),
      ex("order", 2, "One big order, or small ones?", "bud.stock-order", { small: `${STOCK}.apply`, big: `${STOCK}.apply`, choice: `${STOCK}.interpret` }),
      ex("empty", 3, "Sold out, and the adverts go on", "bud.stock-empty", { missing: "finance.unit-economics.apply", stopped: `${STOCK}.apply`, lamps: `${STOCK}.apply` }),
    ],
    professional: "Before each campaign, send one line to the person who orders: the product, the date, and the sales you expect. Ask for two answers: how many are in stock, and how many days a delivery takes.",
  },
];
