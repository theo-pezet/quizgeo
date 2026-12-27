// Two choices of each month: which price to ask, and what to publish without
// paying for adverts.
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const asks = (skill) => (id, facet, question, options, explanation) => ({ id, skill: `${skill}.${facet}`, question, options, answer: 0, explanation });
const P = "finance.pricing", N = "acquisition.social";
const p = asks(P), n = asks(N);

export const PRICING_LESSONS = [
  {
    id: "fin.pricing",
    chapter: "business",
    title: "Which price do we ask?",
    minutes: 30,
    summary: "Find the price under which you lose money, compare three prices by what they leave, and check a pack before you offer it.",
    prerequisites: ["fin.contribution", "fin.promotions"],
    explain: [
      "Three things give a price. The costs give the lowest one. The other shops give an idea of what people know. And what the product is worth for the customer gives the highest one. Most teams look only at the first two.",
      "Begin with the costs of one more order: the product, the parcel, the payment, often the advert. In Europe, the price shown to people includes the VAT, and this part is not yours. Take it away before you count.",
      "A higher price loses some orders, and each one that stays leaves more. How strongly people react is called the price elasticity. Nobody can guess it at a desk: try two or three prices in a fair way, and look at what is left.",
      "Do not show two prices to two people at the same moment for the same lamp. They compare, and they feel cheated. Try by town, by period, or with two versions of the product. If a program chooses a price for each person, the European Union asks you to say so.",
      "People judge a price next to another one. With a lamp at €35, €49 and €95, many choose the middle one. This is fair if the three products are real, and if the page says clearly what changes.",
      "A pack sells two things together for a little less. It helps the person who did not know which bulb to take. But those who already took both get the discount too. Count them first.",
    ],
    formula: { name: "From the costs to the page", text: "Price on the page = (costs of one order + what you want to be left) × (1 + VAT)     Left = price ÷ (1 + VAT) − costs", note: "With 20% of VAT, multiply or divide by 1.2. Taking 20% away from the price gives a wrong result." },
    example: {
      context: "A lamp costs €25 with its parcel and its advert. The shop wants €15 to be left. VAT is 20%. Another shop sells a similar lamp for €60.",
      steps: ["Lowest price: 25 × 1.2 = €30", "With €15 left: (25 + 15) × 1.2 = €48", "At €60: 60 ÷ 1.2 − 25 = €25 left"],
      answer: "€48 is enough for the shop, and people already pay €60 elsewhere. The costs say from where to start. A test says where to stop.",
    },
    mistakes: [
      { title: "Costs × 2, for everything", text: "It is quick, and it forgets the customer. Some products are then too dear, and others are given away." },
      { title: "Always a little less than the others", text: "They can go down too. And a lower price also says something about the quality." },
      { title: "Judging a price by the number of orders", text: "The lowest price almost always wins this race. Compare what is left." },
    ],
    checks: [
      p("vat", "recall", "A price of €60 includes 20% of VAT. What does the shop keep before its costs?", ["€50", "€48", "€72"], "60 ÷ 1.2 = 50. The VAT is 20% of €50, and not 20% of €60."),
      p("floor", "recall", "What do the costs of one order tell you about its price?", ["The price under which each sale loses money", "The price that people are ready to pay", "The price that brings the most orders"], "Above it, the question is what the product is worth for people."),
      p("elastic", "recall", "What is the price elasticity?", ["How strongly orders react to a price", "How often a shop may change its prices", "How far a price is from the costs"], "If the price goes up by 10% and orders fall by 5%, people react little."),
      p("up", "interpret", "The price goes up by 10%, and orders fall by 10%. Each order left €10 on a price of €50. What do you expect?", ["More money: each order now leaves €15", "Less money, since there are fewer orders", "The same money, since the two cancel out"], "90 orders × €15 is €1,350. Before, it was 100 × €10 = €1,000."),
      p("pack", "interpret", "Most buyers of the lamp already take the bulb. Is a cheaper pack a good idea?", ["Probably not: it gives a discount for nothing", "Yes, because a pack always sells more", "Yes, because two products cost less to send"], "There are few new buyers of the bulb to win, and many who will pay less."),
      p("person", "interpret", "A tool proposes a higher price to people who have an expensive phone. What do you say?", ["No: one price for the same product, and no surprise", "Yes: they can pay it, and they will not know", "Yes, if the difference stays under 10%"], "They will know: people compare. In the European Union, the shop must also say it when a program chooses the price for each person."),
    ],
    exercises: [
      ex("floor", 1, "The lowest price of a vase", "fin.price-floor", { floor: `${P}.apply`, price: `${P}.apply`, left: `${P}.apply` }),
      ex("three", 2, "Three towns, three prices", "fin.price-three", { low: `${P}.apply`, middle: `${P}.apply`, high: `${P}.apply`, choice: `${P}.interpret` }),
      ex("pack", 3, "The lamp and its bulb", "fin.price-pack", { before: "finance.unit-economics.apply", after: `${P}.apply`, needed: `${P}.apply`, choice: `${P}.interpret` }),
    ],
    professional: "Once a year, take the twenty products that sell the most, and ask for each one: would we choose this price today? Costs move each month, and nobody looks at the old prices.",
  },
];

export const SOCIAL_LESSONS = [
  {
    id: "acq.social",
    chapter: "acquisition",
    title: "Publish without paying for adverts",
    minutes: 25,
    summary: "Read what a post really did, count the hours behind “free”, and give more time to the kind of post that works.",
    prerequisites: ["acq.funnel", "acq.costs"],
    explain: [
      "A post without an advert is often called organic. The network chooses who sees it. Only a small part of your followers will, and also some people who do not know you.",
      "So the number of reactions depends first on the network. To know if people liked a post, divide by those who saw it. This is one form of the engagement rate. Another form divides by the followers: say which one you use.",
      "A “like” costs nothing. A person who saves the post, sends it to a friend or asks a question has shown more. Look at these first, and then at the visits of the site.",
      "It is not free. An idea, a photo, a text, the answers: count the hours. Then ask new customers how they found the shop, because many people see a post and come back later without any link.",
      "Choose one or two networks where your customers already are, and two or three subjects that you know better than others: how a lamp is made, how to light a small room. Five networks with the same picture are work for nobody.",
      "Answer people. A question under a post is a customer in front of the counter. And if you make a mistake, say it in the same place, quickly and simply.",
    ],
    formula: { name: "Two rates", text: "Engagement, by people reached = reacted, saved or answered ÷ saw the post     Visits for one hour = visits ÷ hours of work", note: "Compare a post with your own earlier posts, on the same network. The averages of other companies are counted in many different ways." },
    example: {
      context: "A shop publishes 10 posts in a month. Each one takes 3 hours, and an hour costs €30. The posts bring 600 visits and 40 first orders. An order leaves €25.",
      steps: ["Hours: 10 × 3 = 30, and 30 × 30 = €900", "Visits for one hour: 600 ÷ 30 = 20", "One order: 900 ÷ 40 = €22.50", "Left: 40 × 25 − 900 = €100"],
      answer: "The posts pay for themselves, by a little. The next question is which of the ten did the work.",
    },
    mistakes: [
      { title: "Following the followers", text: "The number goes up almost alone, and it buys nothing. Follow the visits, the questions and the orders." },
      { title: "Publishing each day, whatever happens", text: "Ten weak posts teach the network that people pass by. Three good ones take the same time." },
      { title: "Copying what worked for somebody else", text: "You see the result, and not the reason. Try the idea with your own subject, then measure." },
    ],
    checks: [
      n("organic", "recall", "What is an organic post?", ["A post shown without paying for an advert", "A post about natural products", "A post written by a customer"], "The network decides who sees it. With an advert, you pay to choose."),
      n("rate", "recall", "A post was seen by 500 people. 25 saved it or answered. Which rate is it?", ["5%", "20%", "0.5%"], "25 ÷ 500 = 5% of the people reached."),
      n("base", "recall", "Your tool says 6%, and the agency says 0.4%, for the same post. Why?", ["One divides by those who saw it, the other by the followers", "One counts the week, and the other counts the whole year", "One of the two tools has lost most of the reactions"], "Ask “… % of what?” before you compare."),
      n("free", "interpret", "A colleague says: “Let us stop the adverts, our posts are free.” What do you answer?", ["Let us count the hours, and compare the cost of an order", "Yes: everything that costs nothing is better", "No: people never buy because of a post"], "Sometimes the posts win. With the hours, you know it."),
      n("drop", "interpret", "This month, half as many people saw the posts. The engagement rate did not change. What do you think?", ["The network shows them less; people still like them", "The subjects have become boring for our readers", "Many followers have left the account"], "What people do after seeing a post did not move. Look for what changed in the network, or in the kind of post."),
      n("angry", "interpret", "Under a post, a customer writes that their lamp arrived broken. What do you do?", ["Answer there, kindly, then solve it in private", "Delete it, because everybody can read it", "Wait, since such messages disappear quickly"], "Hundreds of people read the answer, and most of them have never bought anything yet."),
    ],
    exercises: [
      ex("seen", 1, "Two posts, and who saw them", "acq.social-seen", { part: "math.percentage.apply", one: `${N}.apply`, two: `${N}.apply`, choice: `${N}.interpret` }),
      ex("cost", 2, "“Social networks are free”", "acq.social-cost", { cost: `${N}.apply`, each: `${N}.apply`, left: `${N}.apply`, choice: `${N}.interpret` }),
      ex("keep", 3, "Twenty hours a month", "acq.social-keep", { video: `${N}.apply`, photo: `${N}.apply`, guide: `${N}.apply`, choice: `${N}.interpret` }),
    ],
    professional: "Keep a simple list: date, subject, kind, hours, people reached, saved, visits. After three months, it is worth more than any article about “the best time to publish”.",
  },
];
