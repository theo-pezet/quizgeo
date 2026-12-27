// Chapter 9, continued — Hire one person: the need, the cost, a fair choice, the first months.
const P = "executive.hiring";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${P}.${facet}`, question, options, answer: 0, explanation });

export const HIRING_LESSONS = [
  {
    id: "exec.hiring",
    chapter: "executive",
    title: "Hire someone: the need, the cost, a fair choice",
    minutes: 30,
    summary: "Say which work is missing, count the real first year, compare people with the same scale, and help the new one to start.",
    prerequisites: ["exec.agency", "exec.risk"],
    explain: [
      "Start with the work, and not with the person. Which work is not done today? For how many hours a week, and for how long? A need of two months is for a freelancer. A need of ten hours may be a job to share in the team.",
      "Write the job in five lines: what this person will have changed after six months, what they decide alone, and the three or four things that they must know on the first day. A list of twenty demands brings fewer good people: many of them do not dare to answer.",
      "Write the salary in the advert. People who want more do not lose their time, nor yours. Women and men then start from the same figure.",
      "Ask the same questions to everyone, in the same order, and give points before you talk with your colleagues. Studies have agreed on this for a long time: such a structured interview says much more than a free conversation, where we choose the person who is like us. Add a short task that looks like the real work, and pay for it.",
      "Do not ask about age, children, health or religion. It says nothing about the work, and in many countries it is against the law. Keep your notes: a person can ask why they were not chosen.",
      "A signed contract is the middle of the way. Prepare the first week, give one real thing to finish in the first month, and speak together each week. Many of those who leave early have decided in the first weeks.",
    ],
    formula: { name: "The first year", text: "One month = salary × (1 + charges)     First year = 12 × one month + what is paid once     One full month of work = first year ÷ full months", note: "The charges change with the country and with the salary: ask an accountant for the real figure before you write the contract." },
    example: {
      context: "A salary of €2,500 a month, 40% of charges, €4,000 paid once. During the first four months, the person works at half speed. Each order leaves €25.",
      steps: ["One month: 2,500 × 1.4 = €3,500", "First year: 12 × 3,500 + 4,000 = €46,000", "Full months: 12 − 4 ÷ 2 = 10, so 46,000 ÷ 10 = €4,600 each", "Orders that pay for one month: 3,500 ÷ 25 = 140"],
      answer: "In the first year, a full month of work costs €4,600, almost twice the salary of the contract. Later, 140 added orders a month pay for this person.",
    },
    mistakes: [
      { title: "Hiring to breathe", text: "The team is tired, so we take the first person who can start on Monday. First stop what is no longer useful. A wrong choice costs months, to them and to you." },
      { title: "“I knew it in five minutes”", text: "In five minutes, you know if you like a person. Read the points of the whole interview before you decide." },
      { title: "Looking for a copy of yourself", text: "Two people who know the same things forget the same things. Look for what the team cannot do." },
    ],
    checks: [
      q("start", "recall", "What do you write first, before the advert?", ["The work that is not done today", "The diploma and the years of experience", "The name of the job, as others write it"], "Without it, you compare people with each other, and not with a need. It also tells you if you must hire at all."),
      q("charges", "recall", "The contract says €2,500 a month. Why does the shop pay more?", ["The shop also pays charges on the salary", "The person pays their taxes with the difference", "The bank takes a part of each payment"], "They pay for the health care, the pension and more. Their rate depends on the country and on the salary."),
      q("same", "recall", "Why ask everyone the same questions?", ["So that the answers can be compared", "So that the interviews take less time", "So that nobody can prepare an answer"], "With different questions, the points speak of the questions. You can even send them the day before: the job is not a quiz."),
      q("like", "interpret", "“She studied where I did, and we laughed a lot. Let us take her.” What do you answer?", ["Good to know. Which points did she get on the four needs of the job?", "Then she will fit in the team, and this is what counts most", "No: a person whom the manager likes must never be hired"], "Liking her is not a fault. It is just not on the list that you wrote, and the next person had no chance to laugh about the same school."),
      q("task", "interpret", "A shop asks each candidate for a full marketing plan, at home, without pay. What do you think of it?", ["It asks for too much: a short task, close to the work, and paid", "It is normal: those who really want the job will do it", "It is clever: the shop gets eight plans for the price of none"], "Parents and people who already work cannot give a free weekend. So you lose good people, and the others may see their ideas used without them."),
      q("leave", "interpret", "The last two people left after three months. What do you look at first?", ["What they were promised, and what they found", "The salaries that other shops write in their adverts", "The schools where they studied, to choose better ones"], "Ask them: people who have left often answer honestly. If the job is not the one of the advert, the third person will leave too."),
    ],
    exercises: [
      ex("cost", 1, "The real cost of the first year", "exec.hiring-cost", { month: "math.percentage.apply", year: `${P}.apply`, useful: `${P}.recall`, each: `${P}.apply` }),
      ex("score", 2, "Two people, the same questions", "exec.hiring-score", { a: `${P}.apply`, b: `${P}.apply`, choice: `${P}.interpret` }),
      ex("worth", 3, "Does this job pay for itself?", "exec.hiring-worth", { need: "finance.break-even.apply", low: `${P}.apply`, high: `${P}.apply`, choice: `${P}.interpret` }),
    ],
    professional: "Answer everybody who came to an interview, also the ones you do not choose, with one true reason. They are customers, they talk, and one of them may be right for the next job.",
  },
];
