// Chapter 6, continued — An alarm is a reason to look, and not a proof.
const P = "stats.alarm";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${P}.${facet}`, question, options, answer: 0, explanation });

export const ALARM_LESSONS = [
  {
    id: "stat.alarm",
    chapter: "statistics",
    title: "The alarm that is usually wrong",
    minutes: 30,
    summary: "Find how often an alarm is right, choose a setting by its cost, and see why the same tool is good here and bad there.",
    prerequisites: ["stat.probability", "math.percentages"],
    explain: [
      "A tool finds 90% of the frauds. It says that this order is a fraud. Is it 90% sure? No, and this mistake is made by doctors, judges and managers. The tool can be good, and most of its alarms wrong.",
      "Two questions look the same. “Among the frauds, how many raise an alarm?” describes the tool. “Among the alarms, how many are frauds?” is what you need when an alarm is in front of you. The rule that goes from the first to the second is called Bayes’ theorem.",
      "You do not need the formula. Imagine 10,000 orders and count. If 100 are frauds, the tool finds 90. If it also stops 5% of the 9,900 honest orders, this makes 495 false alarms. Out of 585 alarms, 90 are right.",
      "What decides is how common the thing is before you look: the base rate. When it is rare, the honest people are so many that a small share of them is more than all the frauds.",
      "This is the same for AI tools: a detector of texts written by AI, a score that says which customer will leave, a filter for false reviews. Ask for two figures, what it finds and what it accuses wrongly. Then ask how common the thing is in your list.",
    ],
    formula: { name: "How often is an alarm right?", text: "Right alarms = cases × share found     False alarms = the others × share accused wrongly     Alarms that are right = right alarms ÷ (right alarms + false alarms)", note: "Data people call the last one precision, and the share found recall. A false alarm is a false positive." },
    example: {
      context: "1,000 e-mails arrive, and 50 are dangerous. The filter finds 80% of them, and it also stops 2% of the good ones.",
      steps: ["Right alarms: 50 × 80% = 40", "Good e-mails: 1,000 − 50 = 950, and 950 × 2% = 19 false alarms", "40 ÷ (40 + 19) = 67.8%"],
      answer: "About one e-mail out of three in the box of dangerous messages is a good one. Somebody must look in it.",
    },
    mistakes: [
      { title: "Believing the figure of the seller", text: "“95% accurate” can hide everything. A tool that never raises an alarm is right 99% of the time when 1% of the orders are frauds, and it finds none." },
      { title: "Turning the question round", text: "Most frauds raise an alarm. It does not follow that most alarms are frauds. Most cooks own a knife, too." },
      { title: "Punishing on one alarm", text: "Block an account, refuse a job, take away a review: behind a false alarm there is a person who did nothing. Look first, and let people answer." },
    ],
    checks: [
      q("base", "recall", "What is the base rate?", ["How common the thing is before any test", "How often the tool finds what it looks for", "How many alarms the tool raises in a day"], "For example 1% of the orders are frauds. The tool changes nothing to it."),
      q("direction", "recall", "An alarm rings. Which figure do you need?", ["Among the alarms, the share that are frauds", "Among the frauds, the share that raise an alarm", "Among all the orders, the share that are honest"], "You know that there is an alarm, and you want to know if there is a fraud."),
      q("never", "recall", "1% of the orders are frauds. A tool never raises an alarm. How often does it judge an order rightly?", ["99% of the time, and it is of no use", "1% of the time, since it finds nothing", "50% of the time, as with a coin"], "It is right for each honest order. This is why one figure called “accuracy” is not enough."),
      q("rare", "interpret", "The same tool is used in a country where frauds are ten times rarer. What happens?", ["A larger share of its alarms is false", "Its alarms are right just as often", "It finds a smaller share of the frauds"], "The tool did not change. There are fewer frauds to find, and as many honest people to accuse."),
      q("ai", "interpret", "A detector says that a job letter was written by AI. What do you do?", ["Ask how often it accuses wrongly, and talk with the person", "Refuse the letter, because the tool is made for this", "Run the same detector again on the same letter, to be sure"], "The same tool on the same text says the same thing: a second run brings no new information."),
      q("two", "interpret", "How can you have fewer false alarms, and still find the frauds?", ["Look at a second and different sign before you act", "Stop looking at the orders that seem honest", "Raise more alarms, to be sure to miss nothing"], "For example, an alarm and a new address. Few honest orders have both, if the two signs do not go together."),
    ],
    exercises: [
      ex("count", 1, "Ten thousand orders", "stat.alarm-count", { caught: `${P}.recall`, falseOnes: `${P}.apply`, right: `${P}.apply` }),
      ex("cost", 2, "Quiet or nervous?", "stat.alarm-cost", { a: `${P}.apply`, b: `${P}.apply`, choice: `${P}.interpret` }),
      ex("place", 3, "One tool, two lists", "stat.alarm-place", { a: `${P}.apply`, b: `${P}.apply`, choice: `${P}.interpret` }),
    ],
    professional: "Before you buy such a tool, try it on 200 cases that you already know, taken from your own list. Write four numbers: found, missed, accused wrongly, left alone rightly. The seller cannot give them to you, because they depend on your customers.",
  },
];
