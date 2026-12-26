// Chapter 4, continued — Customers who bring customers.
const REF = "customer.referrals";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${REF}.${facet}`, question, options, answer: 0, explanation });

export const REFERRAL_LESSONS = [
  {
    id: "cust.referrals",
    chapter: "customer",
    title: "Customers who bring customers",
    minutes: 25,
    summary: "Count what a referral programme costs, find how many friends would have come anyway, and see whether it can grow by itself.",
    prerequisites: ["acq.cac", "math.percentages"],
    explain: [
      "People trust a friend more than an advert. When a customer talks about the shop without being asked, it is word of mouth. When the shop gives a link to share, and a reward, it is a referral programme.",
      "The programme is a small funnel: some customers invite, each of them invites a few friends, and some of these friends order. Multiply the three to know how many arrive.",
      "The cost is easy to follow, because nothing is paid before an order. Count both rewards: the one of the friend and the one of the customer. A voucher that is never used costs nothing.",
      "The hard question is who would have come anyway. Someone who already wanted to order asks a friend for a link, and gets €10 off. The programme counts this order, but did not bring it. A test with a group that cannot invite tells the two apart.",
      "The number of new customers that one customer brings is called the viral coefficient, or K. Below 1, each wave is smaller than the one before, and it stops. Almost every shop is below 1. It is still useful: it adds to every other source.",
    ],
    formula: { name: "What an invitation brings", text: "Friends who order = customers who invite × friends invited by each × share who order     Real cost = all the rewards paid ÷ friends who would not have come alone     K = friends invited by one customer × share who order", note: "For K, count the invitations of all the new customers, also those who invite nobody." },
    example: {
      context: "The shop has 1,000 customers. 10% invite 3 friends each, and 10% of these friends order. One new customer costs €20 in rewards. A test shows that half of the friends would have come anyway.",
      steps: ["Customers who invite: 1,000 × 10% = 100", "Friends invited: 100 × 3 = 300", "Friends who order: 300 × 10% = 30", "Rewards paid: 30 × 20 = €600", "Because of the programme: 30 × 50% = 15 friends", "Real cost: 600 ÷ 15 = €40"],
      answer: "The table of the programme says €20 for one new customer. The real cost is €40, because only half of them came thanks to it.",
    },
    mistakes: [
      { title: "Counting one reward only", text: "The friend gets €10 off, and the customer a voucher of €20. Both are paid by the shop." },
      { title: "Thanking the programme for every friend", text: "Some would have ordered without it. If you cannot run a test, say that the cost is a minimum." },
      { title: "Promising that it will grow by itself", text: "K is almost always below 1. When it is above, it falls soon: the same friends are invited again and again." },
    ],
    checks: [
      q("both", "recall", "A friend gets €10 off, and the customer a voucher of €20 that is always used. What does one new customer cost?", ["€30", "€10", "€20"], "The shop pays both rewards. Count them for each friend who orders."),
      q("k", "recall", "A new customer invites 4 friends on average, and 10% of them order. What is K?", ["0.4", "4", "2.5"], "4 × 0.10. Ten new customers bring four others."),
      q("below", "recall", "K is 0.5. What happens after 800 new customers?", ["400 more, then 200, then 100", "800 more in each wave", "Nothing: K must be above 1 to bring anyone"], "Each wave is half of the last one. Together they bring almost 800 more, and then it stops."),
      q("alone", "interpret", "The invitations cost €15 for one new customer, and the adverts €25. What do you ask before you move the budget?", ["How many of these friends would have come anyway", "Which colour the button of the invitation has", "How to give twice as much to each friend"], "The price of €15 counts every friend. And the number of invitations does not grow because you spend more on them."),
      q("cheat", "interpret", "One customer has invited 45 “friends” with almost the same e-mail address. What is likely?", ["The customer invites themselves to get the vouchers", "This customer is very popular", "The adverts have started to work"], "It happens in every programme. Pay the reward after the time to send back is over, one per delivery address, and with a limit for each customer."),
      q("when", "interpret", "When do you offer to invite a friend?", ["Just after a good experience: the parcel arrived, or a review with five stars", "On the first visit, before any order", "In the e-mail that says sorry for a late parcel"], "People recommend what they already like. Before that moment, there is nothing to tell a friend."),
    ],
    exercises: [
      ex("cost", 1, "What does an invited friend cost?", "cust.referral-cost", { friends: "math.percentage.apply", one: `${REF}.apply`, choice: `${REF}.interpret` }),
      ex("extra", 2, "Who would have come anyway?", "cust.referral-extra", { extra: "math.percentage.apply", real: `${REF}.apply`, choice: `${REF}.interpret` }),
      ex("waves", 3, "Will it grow by itself?", "cust.referral-waves", { k: `${REF}.apply`, waves: `${REF}.apply`, choice: `${REF}.interpret` }),
    ],
    professional: "Read what customers write when they invite a friend: these are the best words for your adverts. And tell people that they receive a reward for the invitation: the friend has a right to know, and trusts you more.",
  },
];
