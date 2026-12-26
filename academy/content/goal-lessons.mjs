// Chapter 9, continued — A quarter of work: objectives, order, and what to leave out.
const G = "executive.goals";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${G}.${facet}`, question, options, answer: 0, explanation });

export const GOAL_LESSONS = [
  {
    id: "exec.goals",
    chapter: "executive",
    title: "Plan a quarter: goals, order, and what to leave out",
    minutes: 25,
    summary: "Turn a wish into a result that can be measured, put the ideas in order, and check that they fit in the weeks of the team.",
    prerequisites: ["exec.question", "math.percentages"],
    explain: [
      "“Be more visible” is a wish: in three months, nobody can say if it happened. A goal needs a result that a stranger could check, with a number at the start, a number at the end and a date.",
      "Many companies write this as OKR: objectives and key results. The objective says in one sentence what should change. Two or three key results say how you will know. The things you do, such as sending a newsletter, are neither: they are the means.",
      "Then come the ideas, always more than the team can do. To put them in order, compare what each one should bring with the work it takes: profit × chance ÷ weeks. Lists called ICE or RICE do the same with points.",
      "Count the weeks before you promise. A person does not give twelve weeks to new ideas in a quarter: there are holidays, customers to answer, and work that comes back every week.",
      "A plan is finished when it says what will not be done. This list, often called “not now”, avoids having the same discussion each week.",
    ],
    formula: { name: "Progress, order and room", text: "Progress = (now − start) ÷ (wanted − start)     Value of an idea = profit × chance ÷ weeks of work     Free weeks = (people × weeks − weeks away) × share left after daily work", note: "Profit and chance are guesses. Write who guessed, and compare with what happened." },
    example: {
      context: "The number of subscribers was 2,000 at the start. It should be 3,000 after 12 weeks, and it is 2,300 after 6 weeks. One idea could bring €6,000 with a chance of 50%, for 3 weeks of work.",
      steps: ["Whole way: 3,000 − 2,000 = 1,000", "Done: 2,300 − 2,000 = 300, so 300 ÷ 1,000 = 30%", "Time: 6 ÷ 12 = 50%", "The idea: 6,000 × 0.50 ÷ 3 = €1,000 for one week of work"],
      answer: "30% of the way for 50% of the time: the team is late. The idea is worth €1,000 for each week, to be compared with the others.",
    },
    mistakes: [
      { title: "Counting progress from zero", text: "2,300 out of 3,000 looks like 77%. But 2,000 were already there: only 30% of the way is done." },
      { title: "Taking an action for a result", text: "“Send eight newsletters” can be done without any effect. Write what the newsletters should change." },
      { title: "Seven goals for one quarter", text: "With seven priorities there is none. Two or three goals are enough, and the rest goes on the list “not now”." },
    ],
    checks: [
      q("result", "recall", "Which one is a key result?", ["Orders from former customers go from 300 to 400 per month", "Send eight newsletters", "Be the shop that people love"], "It has a start, an end, and anybody can check it. The second is an action, and the third an objective without a measure."),
      q("progress", "recall", "The start was 200, the goal is 300, and you are at 250. Which part of the way is done?", ["50%", "83%", "25%"], "(250 − 200) ÷ (300 − 200). Dividing 250 by 300 counts what was already there."),
      q("value", "recall", "An idea could bring €10,000 with a chance of 20%, for 4 weeks. What is it worth for one week?", ["€500", "€2,500", "€2,000"], "10,000 × 0.20 = 2,000, then ÷ 4."),
      q("boss", "interpret", "The director brings a new idea in week 5. The team has no free week. What do you answer?", ["Yes, and here is what we would stop to do it", "Yes, we will find the time", "No, the plan is closed"], "The director may be right. Show the price: the idea that would wait. Then the choice is made with open eyes."),
      q("game", "interpret", "The goal is “1,000 more subscribers”, and a contest brings 1,200 people who only want the prize. What was missing?", ["A second result that watches quality, such as orders from new subscribers", "A larger prize", "A goal of 2,000"], "A number that becomes a goal attracts ways to move it without the effect. Pair it with one that would get worse."),
      q("missed", "interpret", "The quarter ends at 70% of an ambitious goal. What do you do first?", ["Look at what moved the result, and what did not", "Write 70% as the next goal, to be sure", "Look for who is responsible"], "If a missed goal is punished, the next ones will be easy ones. What you learn decides the next plan."),
    ],
    exercises: [
      ex("progress", 1, "Late or ahead?", "exec.goal-progress", { done: "math.percentage.apply", time: "math.percentage.apply", choice: `${G}.interpret` }),
      ex("rank", 2, "Which idea first?", "exec.idea-rank", { i0: `${G}.apply`, i1: `${G}.apply`, i2: `${G}.apply`, choice: `${G}.interpret` }),
      ex("weeks", 3, "Four ideas, and not enough weeks", "exec.quarter-weeks", { free: `${G}.apply`, wanted: `${G}.apply`, choice: `${G}.interpret` }),
    ],
    professional: "Fifteen minutes each week are enough: one line per result, with its progress, what changed, and what you need. Keep the page of the last quarter next to it. In a year, you will know how good your guesses are.",
  },
];
