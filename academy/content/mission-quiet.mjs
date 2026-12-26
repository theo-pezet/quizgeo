// Mission — Should we win back quiet customers? The voucher brings more people
// back than doing nothing, and still loses money: some would have come back
// alone, and they use the voucher too. No code.
// Every figure is calculated again independently in quiet-mission.test.mjs.
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 });

export const START = Object.freeze({ customers: 200, back: 72, share: 80 });
export const TEST = Object.freeze({ group: 400, letter: 48, nothing: 28, plain: 40, voucherMail: 48, order: 24, voucher: 12, post: 0.8, mail: 0.02 });
const S = START, T = TEST;
const quiet = S.customers - S.back, later = (S.back * 100) / S.share - S.back;
const rate = (n) => r2((100 * n) / T.group);
const post = r2(T.group * T.post), mail = r2(T.group * T.mail);
const withLetter = r2(T.letter * (T.order - T.voucher) - post), alone = T.nothing * T.order;
const plain = r2(T.plain * T.order - mail), voucherMail = r2(T.voucherMail * (T.order - T.voucher) - mail);
const fresh = (T.letter - T.nothing) * (T.order - T.voucher), gift = T.nothing * T.voucher;
// Quiet customers nobody wrote to yet. 400 of them stay without a message.
const REST = 2400, gain = r2(plain - alone), more = r2(((REST - T.group) / T.group) * gain);
const need = Math.ceil((plain + mail) / (T.order - T.voucher));

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected, decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected, decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const base = { data: [], raw: {} };

export const STEPS = {
  "mission.quiet.who@1": () => ({
    ...base,
    id: "mission.quiet.who@1",
    context: `In January, ${S.customers} people ordered for the first time. Six months later, ${S.back} of them have ordered again. The older customers show a habit: of 100 people who come back one day, ${S.share} do it in the first six months. The owner says: “The others are lost.”`,
    question: "What share of the January customers has ordered again? How many are quiet, that is, without a second order? If the habit holds, how many of the quiet ones will still come back alone?",
    fields: [
      percent("back", "Ordered again in six months", r2((100 * S.back) / S.customers)),
      count("quiet", "Quiet customers", quiet),
      count("later", "Quiet ones who will come back alone", later),
      { key: "choice", type: "choice", label: "What is a “quiet” customer, in this shop?", options: ["Someone who did not like the shop", "Someone lost, to replace with a new customer", "Someone who has not ordered again yet", "Someone who waits for a lower price"], expected: 2 },
    ],
    hints: ["Share = those who ordered again ÷ all the January customers.", `${S.back} is ${S.share}% of all those who will come back one day.`, `All of them: ${S.back} ÷ ${S.share / 100}. Take away the ${S.back} who are already back.`],
    steps: [
      `Ordered again: ${S.back} ÷ ${S.customers} = ${r2((100 * S.back) / S.customers)}%`,
      `Quiet: ${S.customers} − ${S.back} = ${quiet}`,
      `One day: ${S.back} ÷ ${S.share / 100} = ${n0(S.back + later)}. ${n0(S.back + later)} − ${S.back} = ${later} people will still come back, and nobody has to do anything`,
      "People do not buy a lamp every month. “Quiet” describes what they did, not what they think.",
    ],
    takeaway: "Before you try to win customers back, count those who come back alone. Look at the usual time between two orders of your own shop: six months is long for coffee, and short for a table.",
  }),
  "mission.quiet.test@1": () => ({
    ...base,
    id: "mission.quiet.test@1",
    context: `The shop has several thousand quiet customers. It chose ${n0(2 * T.group)} of them by chance, and made two equal groups. The first group received a letter with a voucher of ${eur(T.voucher)}. The second received nothing. After two months, the agency writes: “${T.letter} customers are back, thanks to the letter.”`,
    table: {
      caption: "Two months later",
      columns: ["Group", "Customers", "Ordered again"],
      rows: [["Letter with a voucher", n0(T.group), n0(T.letter)], ["Nothing", n0(T.group), n0(T.nothing)]],
    },
    question: "What share of each group ordered again? How many customers did the letter really bring back?",
    fields: [
      percent("letter", "With the letter", rate(T.letter)),
      percent("nothing", "With nothing", rate(T.nothing)),
      count("extra", "Customers brought back by the letter", T.letter - T.nothing),
      { key: "choice", type: "choice", label: "Why did the shop choose the two groups by chance?", options: ["So that they differ only by the letter", "So that the letter goes to the best customers", "To send fewer letters, as each one has a price", "To be sure that the letter works"], expected: 0 },
    ],
    hints: [`Divide by the size of one group: ${T.group}.`, "The second group shows what happens without a letter.", `${T.letter} came back with the letter, and ${T.nothing} would have come back without it.`],
    steps: [
      `With the letter: ${T.letter} ÷ ${T.group} = ${rate(T.letter)}%. With nothing: ${T.nothing} ÷ ${T.group} = ${rate(T.nothing)}%`,
      `The groups have the same size, so compare them directly: ${T.letter} − ${T.nothing} = ${T.letter - T.nothing} customers`,
      `The letter works: +${rate(T.letter) - rate(T.nothing)} points. But ${T.nothing} of the ${T.letter} would have come back alone, and the agency counts them too.`,
    ],
    takeaway: "Always keep a group that receives nothing. Without it, every customer who comes back looks like a success of your last message.",
  }),
  "mission.quiet.money@1": () => ({
    ...base,
    id: "mission.quiet.money@1",
    context: `An order brings ${eur(T.order)}, once the product and the delivery are paid. With the letter, everyone who came back used the voucher of ${eur(T.voucher)}. A letter costs ${eur(T.post)}, and ${T.group} were sent. In the first group ${T.letter} customers ordered, in the second ${T.nothing}, one order each.`,
    question: "What did each group bring, after the vouchers and the letters? What did the campaign change?",
    fields: [
      money("letter", "The group with the letter", withLetter),
      money("nothing", "The group with nothing", alone),
      money("change", "What the campaign changed", r2(withLetter - alone)),
      { key: "choice", type: "choice", label: "Which of these costs the shop the most?", options: [`The ${T.group} letters, sent to people who never answer`, `The vouchers of the ${T.nothing} who were coming anyway`, `The ${T.letter - T.nothing} extra orders, each one sold at a loss`, "The second group, which received no letter"], expected: 1 },
    ],
    hints: [`With a voucher, one order leaves ${eur(T.order)} − ${eur(T.voucher)}.`, `The ${T.group} letters are paid, even when nobody answers.`, "Change = the group with the letter − the group with nothing. It can be negative."],
    steps: [
      `With the letter: ${T.letter} × (${eur(T.order)} − ${eur(T.voucher)}) − ${T.group} × ${eur(T.post)} = ${eur(T.letter * (T.order - T.voucher))} − ${eur(post)} = ${eur(withLetter)}`,
      `With nothing: ${T.nothing} × ${eur(T.order)} = ${eur(alone)}`,
      `The change: ${eur(withLetter)} − ${eur(alone)} = ${eur(withLetter - alone)}`,
      `Three parts explain it. The ${T.letter - T.nothing} extra orders bring ${eur(fresh)}. The letters cost ${eur(post)}. The vouchers of the ${T.nothing} customers who were coming anyway cost ${eur(gift)}: the largest of the three`,
      `${eur(fresh)} − ${eur(post)} − ${eur(gift)} = ${eur(withLetter - alone)}, as above.`,
    ],
    takeaway: "More customers, less money: both are true. A discount is also paid to those who needed none, so count the whole group, not only the extra orders.",
  }),
  "mission.quiet.better@1": () => ({
    ...base,
    id: "mission.quiet.better@1",
    context: `The shop then tried two e-mails, at ${eur(T.mail)} each, on two new groups of ${T.group} quiet customers, also chosen by chance. Everyone had agreed to receive its news. The first e-mail only shows what is new: ${T.plain} people ordered. The second one adds the voucher of ${eur(T.voucher)}, and all the ${T.voucherMail} buyers used it. An order still brings ${eur(T.order)} before the voucher. The group with nothing had brought ${eur(alone)}.`,
    question: "What did each e-mail bring, after its costs? With the voucher, how many people would have to order to bring as much as the e-mail without it?",
    fields: [
      money("plain", "The e-mail without a voucher", plain),
      money("voucher", "The e-mail with the voucher", voucherMail),
      count("need", "Orders needed with the voucher", need),
      { key: "choice", type: "choice", label: "What does this calculation leave out?", options: ["The price of the e-mails, which is not zero", "The people who came back without any message", "What those who came back will buy later", "The customers who ordered in January"], expected: 2 },
    ],
    hints: [`Without a voucher, one order brings the whole ${eur(T.order)}. Then take away ${T.group} e-mails.`, `With it, one order leaves ${eur(T.order)} − ${eur(T.voucher)}.`, `The two e-mails cost the same. So ${T.plain} × ${eur(T.order)} must equal the number of orders × ${eur(T.order - T.voucher)}.`],
    steps: [
      `Without a voucher: ${T.plain} × ${eur(T.order)} − ${T.group} × ${eur(T.mail)} = ${eur(T.plain * T.order)} − ${eur(mail)} = ${eur(plain)}`,
      `With the voucher: ${T.voucherMail} × ${eur(T.order - T.voucher)} − ${eur(mail)} = ${eur(voucherMail)}. This is less than doing nothing (${eur(alone)})`,
      `As much as the simple e-mail: ${T.plain} × ${eur(T.order)} ÷ ${eur(T.order - T.voucher)} = ${need} orders out of ${T.group}. It had ${T.voucherMail}`,
      `The voucher brought ${T.voucherMail - T.plain} more people than the simple e-mail. If each of them orders many times later, it could change the answer. Nobody knows yet: look at these groups again in six months.`,
      `And ${T.plain} against ${T.nothing} is a small difference between two groups of ${T.group}: a part of it can be luck. The next sending must keep a group with nothing.`,
    ],
    takeaway: "The best message is often the simplest one. Start without a discount, and make the discount prove that it earns its price.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.quiet." + id, version: 1 }, skillOf });
const BACK = "customer.repeat.apply", INC = "acquisition.incrementality.apply", WHY = "acquisition.incrementality.interpret", UE = "finance.unit-economics.apply", MEAN = "finance.unit-economics.interpret";

export const MISSIONS = [
  {
    id: "mission.quiet",
    kind: "mission",
    chapter: "customer",
    title: "Mission: Should we win back quiet customers?",
    summary: "A letter with a voucher brings 48 customers back. The agency wants to send it to everybody. Find who would have come back alone, count the money, then choose the message.",
    minutes: 45,
    keywords: "win-back winback reactivation loyalty voucher discount coupon email newsletter control group inactive customers",
    prerequisites: ["cust.retention", "acq.incrementality"],
    brief: [
      "Harbor & Pine is a fictional shop. Many people order once, then nobody hears from them. A new customer is expensive, so the owner wants to bring these quiet customers back.",
      "An agency sent a letter with a voucher to some of them. It is proud of the result, and proposes to write to everybody. The owner asks you: “Shall we send it to all of them?”",
      "Step 1 looks at who is really quiet. Step 2 reads the test. Step 3 goes to euros. Step 4 compares two e-mails. Then you write to the owner. You need no code.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["One order, before any voucher", `Brings ${eur(T.order)}`], ["The voucher", eur(T.voucher)], ["One letter", eur(T.post)], ["One e-mail", eur(T.mail)], ["Each group of a test", `${T.group} customers, by chance`], ["Quiet customers not contacted yet", n0(REST)], ["Who may receive an e-mail", "People who agreed to it"]],
    },
    exercises: [
      step("who", 1, "Who is really quiet?", { back: BACK, quiet: BACK, later: BACK, choice: "customer.retention.interpret" }),
      step("test", 2, "Read the test", { letter: "math.percentage.apply", nothing: "math.percentage.apply", extra: INC, choice: WHY }),
      step("money", 3, "In euros", { letter: UE, nothing: UE, change: INC, choice: MEAN }),
      step("better", 4, "Two e-mails", { plain: UE, voucher: UE, need: "finance.break-even.apply", choice: "customer.ltv.interpret" }),
    ],
    recommendation: {
      prompt: [
        "Should the shop send the letter with the voucher to all its quiet customers? Answer first.",
        "What should it send instead, to whom, and what can it expect?",
        "The agency says that 48 customers came back. What is right, and what is missing?",
        "What will you look at later, and what could change your mind?",
      ],
      limit: 200,
      criteria: [
        "Answers the owner's question in the first sentence.",
        "Counts the customers who would have come back alone.",
        "Compares the results in euros, not only in customers.",
        "Explains that the voucher is also paid to people who needed none.",
        "Proposes a message, and writes only to people who agreed.",
        "Keeps a group that receives nothing next time.",
        "Says that later orders are not counted yet.",
        "Stays fair to the agency: its letter did bring people back.",
      ],
      modelAnswer: [
        "No: do not send the letter with the voucher. Send the simple e-mail about what is new.",
        `The letter did bring customers back: ${T.letter} out of ${T.group}, against ${T.nothing} in the group that received nothing. So ${T.letter - T.nothing} came because of it, not ${T.letter}.`,
        `But it cost us money. This group left ${eur(withLetter)}, and the group with nothing ${eur(alone)}. We paid the letters, and a voucher to people who were coming anyway.`,
        `The e-mail without a voucher did better: ${T.plain} orders and ${eur(plain)}, for the same number of people. That is ${eur(gain)} more than doing nothing.`,
        `I would send it to the ${n0(REST)} other quiet customers who agreed to our news, and keep ${T.group} of them without any message. If the result is the same, we gain about ${eur(more)}.`,
        "In six months, I will count the later orders of each group. If the voucher brought people who order often, I will look at it again. Our result comes from one test, and 12 more customers can be partly luck: the group without a message will tell us.",
      ],
      alternatives: [
        "Keep a voucher, but only above a certain amount, so that it pays for itself. Test it first on 400 people.",
        "Write earlier or later than six months. The best moment depends on what people bought.",
        "Do nothing for these customers, and improve the first delivery instead: people who are happy come back alone.",
      ],
    },
    professional: "“How many came back?” is the question of the agency. “How many more than without us, and for how much?” is the question of the person who pays.",
  },
];
