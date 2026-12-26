// Chapter 9, continued — What the shop will be known for.
const P = "executive.position";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${P}.${facet}`, question, options, answer: 0, explanation });

export const POSITION_LESSONS = [
  {
    id: "exec.position",
    chapter: "executive",
    title: "What will people remember about you?",
    minutes: 30,
    summary: "Sort what you know about the shop, find the promise that people want and that you keep better, and check that a stranger understands it.",
    prerequisites: ["exec.question", "math.percentages"],
    explain: [
      "Ask ten customers why they buy from you and not from another shop. If you get ten answers, the shop has no clear place in people's minds. Choosing this place is called positioning: for whom, instead of what, and for which reason.",
      "Start with facts. A SWOT sorts them into four boxes: strengths and weaknesses are inside the shop, opportunities and threats come from outside. Write facts that can be checked. “Good quality” is an opinion. “We repair any lamp in three days” is a fact.",
      "Then look at the shop as customers do. Which qualities count for them, and who is better at each one? The place to take is where three things meet: people want it, you do it better, and you can prove it.",
      "A persona is a portrait of a typical customer, used to write for somebody and not for everybody. Build it from real conversations: what they try to do, what worries them, the words they use. A first name and a favourite coffee do not help to decide anything.",
      "Last, write it so that a stranger understands it in five seconds. Say what you sell, for whom, and why here. “Light, reinvented” says nothing. “Oak lamps that we repair for life” says all three.",
    ],
    formula: { name: "Where you can take a place", text: "Advantage = how much it counts for customers × (your mark − the mark of the other shop)     Understood = people who can say it again ÷ all the people who saw it", note: "The marks must come from customers. If the team gives them, the shop always wins." },
    example: {
      context: "Advice before buying counts 5 for customers: the shop has 8, the other one 6. A low price counts 9: the shop has 3, the other one 8.",
      steps: ["Advice: 5 × (8 − 6) = 10", "Low price: 9 × (3 − 8) = −45", "A sentence about advice is shown to 200 people, and 90 can say it again: 90 ÷ 200 = 45%"],
      answer: "The price counts more, but the shop cannot win there. It promises its advice, and shows prices clearly so that nobody is surprised.",
    },
    mistakes: [
      { title: "Promising everything", text: "“Quality, service and low prices” could be written by any shop. Cover the logo: if the sentence fits the shop next door, start again." },
      { title: "Putting a wish among the strengths", text: "“We could sell in Germany” is neither a strength nor an opportunity. It is an idea. Which fact, outside the shop, makes it possible?" },
      { title: "Asking the team instead of the customers", text: "The people who made the lamp know why it is good. They cannot know what a stranger understands." },
    ],
    checks: [
      q("box", "recall", "The price of oak goes up everywhere. In which box?", ["A threat", "A weakness", "An opportunity"], "It comes from outside, and it harms. The other shops suffer from it too."),
      q("inside", "recall", "Our site is slow on phones. In which box?", ["A weakness", "A threat", "A strength"], "It harms, but it is inside the shop: we can repair it ourselves."),
      q("sentence", "recall", "Which sentence says what you sell, for whom, and why here?", ["Desks for small flats, folded in ten seconds", "Discover a new way of living at home every day", "Quality, service and passion since 1998"], "The two others could be on any site. Nobody could say what these shops sell."),
      q("want", "interpret", "You are far ahead of the others on engraved names, and customers hardly care. What do you do?", ["Keep it as a small extra, and promise something else", "Put it in the first sentence, since nobody does it better", "Stop it at once, and copy what the other shop does"], "A lead on something that few people want does not bring them. It can still please those who come."),
      q("persona", "interpret", "Which line of a persona helps you to write the page of a desk?", ["“Will it go through my door?” came back in six calls out of ten", "Julie, 34, lives in Lyon, loves yoga and drinks her coffee black", "Our customers like beautiful things and want a home that looks calm"], "It comes from real conversations, and the page can answer it."),
      q("change", "interpret", "The new promise is two months old. The team is bored with it. What do you do?", ["Keep it: customers have only started to notice it", "Change it now: a shop must stay new and interesting", "Add three other promises next to it, one for each taste"], "The team reads it every day, and a customer a few times a year. Change it when customers no longer care, and not when you are tired."),
    ],
    exercises: [
      ex("swot", 1, "Six facts, four boxes", "exec.position-swot", { s: `${P}.recall`, w: `${P}.recall`, o: `${P}.recall`, t: `${P}.recall` }),
      ex("lead", 2, "Which promise?", "exec.position-lead", { q0: `${P}.apply`, q1: `${P}.apply`, q2: `${P}.apply`, choice: `${P}.interpret` }),
      ex("message", 3, "Five seconds to understand", "exec.position-message", { a: `${P}.apply`, b: `${P}.apply`, choice: `${P}.interpret` }),
    ],
    professional: "Write it once, for the team: “For [these people], who want [this], Harbor Pine is the shop that [does this], because [this proof].” It never goes on the site. It tells you which ideas to refuse.",
  },
];
