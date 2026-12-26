// Chapter 6, continued — What customers say: a score, the people who are
// silent, and changes that are only chance.
const SURVEY = "stats.survey";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${SURVEY}.${facet}`, question, options, answer: 0, explanation });

export const SURVEY_LESSONS = [
  {
    id: "stat.survey",
    chapter: "statistics",
    title: "What customers say: surveys and the NPS",
    minutes: 25,
    summary: "Calculate a satisfaction score, see what the silent customers hide, and tell a real change from chance.",
    prerequisites: ["stat.sampling", "stat.confidence"],
    explain: [
      "Many companies ask one question: “Would you recommend us to a friend, from 0 to 10?” They take the share of 9 and 10, and subtract the share of 0 to 6. The result is the NPS, for Net Promoter Score. It goes from −100 to 100.",
      "The answers 7 and 8 are in the total, but not in the score. So two shops with the same average can have very different scores.",
      "Most people do not answer. Those who do are often the regular customers, or those with a problem. The score speaks of them, and not of everybody. Always give the share of customers who answered.",
      "The score also moves by chance. With 200 answers, 10 points on each side is common. A team that explains each move of 4 points explains noise.",
      "A score says that something is wrong, never what. Add one open question: “What is the main reason for your answer?” Reading 50 sentences often teaches more than the score. And look at what people do: do they order again?",
    ],
    formula: {
      name: "The score and its margin",
      text: "NPS = % of 9 and 10 − % of 0 to 6     Margin (95%) = 1.96 × √((P + D − (P − D)²) ÷ answers)     Margin of a change = √(margin 1² + margin 2²)",
      note: "P: share of 9 and 10. D: share of 0 to 6. Both as decimals; multiply the margin by 100 to have points. For 100 answers or more.",
    },
    example: {
      context: "2,000 customers got the question. 200 answered: 100 gave 9 or 10, 60 gave 7 or 8, and 40 gave 6 or less.",
      steps: ["Answered: 200 ÷ 2,000 = 10%", "Score: 50% − 20% = 30", "Margin: 1.96 × √((0.5 + 0.2 − 0.3²) ÷ 200) = 0.108, or 10.8 points"],
      answer: "The score is 30, and anything between about 19 and 41 is possible, for the kind of people who answered.",
    },
    mistakes: [
      { title: "Asking only happy people", text: "The question sent just after a five-star review, or given in the hand by the seller, gives a fine score. It says nothing." },
      { title: "Paying for a good answer", text: "“10% off if you give us a 10.” The score goes up, and nobody knows anything any more. For public reviews, it is often against the law." },
      { title: "Comparing with another sector", text: "A bank and a toy shop do not have the same usual score. Compare the shop with itself, with the same question at the same moment." },
    ],
    checks: [
      q("seven", "recall", "Somebody answers 7. What happens to the score?", ["They count in the total, on neither side", "They count as a happy customer", "They count as an unhappy customer"], "Only 9 and 10 are added, and only 0 to 6 are taken away. But one more answer in the total makes both shares smaller."),
      q("range", "recall", "The score is −5. What does it mean?", ["More people gave 0 to 6 than 9 or 10", "5% of the customers are not happy", "There is a mistake: a score cannot be below zero"], "The score is a difference between two shares. It goes from −100 to 100."),
      q("more", "recall", "How do you make the margin half as large?", ["Get four times as many answers", "Get twice as many answers", "Ask the same people twice"], "The margin follows the square root of the number of answers."),
      q("silent", "interpret", "“Our score is 62!” What do you ask first?", ["Who was asked, and how many answered", "What the score of our rivals is", "How we can get 70 next month"], "With 3% of answers, all from regular customers, 62 says little about the shop."),
      q("small", "interpret", "The score went from 34 to 38, with a margin of the change of 13 points. The team wants to celebrate the new parcel. What do you say?", ["We do not know yet if the parcel did anything", "The parcel brought 4 points", "The parcel does not work"], "Four points is well inside the margin. It proves neither that the parcel works, nor that it does not."),
      q("why", "interpret", "The score of first-time buyers fell by a lot. What is the best next step?", ["Read what they wrote, and look at their orders", "Send them the question again", "Give a voucher to all of them"], "The score says where to look. The sentences and the orders say why: a late parcel, a broken lamp, a wrong colour."),
    ],
    exercises: [
      ex("score", 1, "From the answers to the score", "stat.survey-score", { rate: "math.percentage.apply", low: "math.percentage.apply", score: `${SURVEY}.apply` }),
      ex("silent", 2, "Those who did not answer", "stat.survey-silent", { heard: `${SURVEY}.apply`, all: `${SURVEY}.apply`, choice: `${SURVEY}.interpret` }),
      ex("change", 3, "Up or down: is it chance?", "stat.survey-change", { margin: `${SURVEY}.apply`, both: `${SURVEY}.apply`, choice: `${SURVEY}.interpret` }),
    ],
    professional: "Under each satisfaction score, write three things: how many people answered, out of how many, and the margin. If a slide has no room for them, it has no room for the score.",
  },
];
