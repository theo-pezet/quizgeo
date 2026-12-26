// Chapter 3, continued — Pay a creator for a video.
const CREATOR = "acquisition.creators";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${CREATOR}.${facet}`, question, options, answer: 0, explanation });

export const CREATOR_LESSONS = [
  {
    id: "acq.creators",
    chapter: "acquisition",
    title: "Pay a creator for a video?",
    minutes: 25,
    summary: "Compare two offers on social media, count the orders that a video really adds, and choose between a fee and a part of each sale.",
    prerequisites: ["acq.costs", "acq.incrementality"],
    explain: [
      "A creator, or influencer, has an audience that listens. A shop can pay them to show a product. It is an advert, and in many countries the video must say so clearly.",
      "The number of followers says little. On social media, a video is shown to a part of them only, and to other people too. Ask for the views of the last ten videos, and count what you pay for 1,000 views, with the product that you give.",
      "A code or a special link counts some of the orders. It misses the people who come back later without it. It also counts regular customers who found the code. So look at the days before and the days after too.",
      "This comparison works only if nothing else changed: no other campaign, no holiday, no new price. With two or three creators, start them in different weeks. You will see more.",
      "A fee puts the risk on the shop. A part of each sale puts it on the creator. Good creators often refuse to carry all the risk, and they have reasons: they do not decide the price, nor the page where people arrive.",
    ],
    formula: { name: "A video", text: "For 1,000 views = (fee + product given) ÷ views × 1,000     Orders added = orders after − orders of the same number of usual days", note: "Fee and part of each sale are equal at: fee ÷ (average order × part) orders." },
    example: {
      context: "A shop has 140 orders in 14 days. In the 7 days after a video, it has 100 orders, 18 of them with the code. An order leaves €12. The video cost €250, and the code gives €2 off.",
      steps: ["Seven usual days: 140 ÷ 2 = 70 orders", "The video adds: 100 − 70 = 30 orders", "30 × €12 = €360", "360 − 18 × 2 − 250 = €74"],
      answer: "The code alone says 18 orders, and €216 before the costs: the video would look like a loss. The days say that it paid for itself.",
    },
    mistakes: [
      { title: "Paying for followers", text: "Some followers left years ago, some never see the videos, and some were bought. Pay for people who watch." },
      { title: "Believing only the code", text: "It can count too few orders, or too many. Use it with a second figure, never alone." },
      { title: "Writing the words of the creator", text: "Their audience hears the difference at once. Give the facts that must be right, and what must not be said. The rest is their work." },
    ],
    checks: [
      q("followers", "recall", "Which figure do you ask for first?", ["The views of the last ten videos", "The number of followers", "The views of the best video"], "It says what a usual video gives. The best one is an exception, and the followers may not watch."),
      q("code", "recall", "Why can a code count too few orders?", ["People come back later and forget it", "Codes work only once a day", "The shop hides the other orders"], "They saw the video, they buy three days later by typing the name of the shop. Nothing links the two."),
      q("said", "recall", "The shop pays for the video. What must people see?", ["That it is an advert", "The price that the shop paid", "The contract of the creator"], "A hidden advert misleads people, and many countries forbid it. Check the rule where your customers live."),
      q("holiday", "interpret", "The video came out one week before Christmas, and the orders doubled. What do you say?", ["Christmas may explain it: compare with last year", "The video doubled the orders", "The video did nothing"], "Two things changed on the same days. Last year's figures, or a video in a quiet week, would say more."),
      q("small", "interpret", "A small account costs more for 1,000 views, and all its viewers restore old furniture. You sell oil for wood. What do you do?", ["Try it, and count the cost for one order", "Refuse: the price for 1,000 views decides", "Ask for a part of their next videos"], "The price of a view is a first look. What counts is the price of an order, and these viewers need the product."),
      q("risk", "interpret", "A creator refuses to be paid only by sale. What is a fair answer?", ["A smaller fee, and a part of each sale", "Look for someone who accepts to work free", "Pay the double, without a contract"], "Both sides then win when it works, and nobody loses everything when it does not."),
    ],
    exercises: [
      ex("views", 1, "Two creators, two audiences", "acq.creator-views", { large: `${CREATOR}.apply`, small: `${CREATOR}.apply`, choice: `${CREATOR}.interpret` }),
      ex("days", 2, "Before and after the video", "acq.creator-days", { usual: `${CREATOR}.apply`, added: `${CREATOR}.apply`, result: "acquisition.first-order.apply" }),
      ex("deal", 3, "A fee, or a part of each sale", "acq.creator-deal", { equal: `${CREATOR}.apply`, part: "math.percentage.apply", choice: `${CREATOR}.interpret` }),
    ],
    professional: "Write one page before you sign: the date, the product, what must be said, who can use the video later and for how long, and how the result will be counted. The last two lines are the ones that people forget.",
  },
];
