// Chapter 6, continued — Talk to a few customers, and watch them.
const TALK = "stats.interviews";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${TALK}.${facet}`, question, options, answer: 0, explanation });

export const INTERVIEW_LESSONS = [
  {
    id: "stat.interviews",
    chapter: "statistics",
    title: "Talk to ten customers",
    minutes: 25,
    summary: "Ask questions that do not hold their answer, watch people use a page, and know what ten people can and cannot tell you.",
    prerequisites: ["stat.probability", "stat.survey"],
    explain: [
      "The figures of a shop say where people leave. They do not say why. For that, talk to customers, and watch some of them. This work is called user research.",
      "Ask about what they did, and not about what they would do. “Tell me about the last time you bought a lamp” gives facts. “Would you buy this lamp?” gives politeness.",
      "Do not put the answer in the question. “Is our page easy to use?” asks for a yes. “What did you look for on this page?” does not. Then be silent for some seconds: the best part often comes after.",
      "In a usability test, give a task and watch: “Order this lamp for your mother.” Do not help. Note where the person stops, and not what they think of the colours.",
      "Five or ten people are enough to meet the problems that many customers have. They are not enough to say how many customers have them. The interviews find the question, and a survey or a test measures the answer.",
    ],
    formula: { name: "The chance to meet a problem", text: "Chance to see it at least once = 1 − (1 − share of customers who have it) ^ number of people", note: "It supposes people chosen by chance among the customers. Colleagues and friends are not." },
    example: {
      context: "One customer in four does not understand the button “Continue”. The team watches 5 people.",
      steps: ["One person has no problem: 1 − 0.25 = 0.75", "None of the five: 0.75^5 = 0.237, or 23.7%", "At least one: 100 − 23.7 = 76.3%"],
      answer: "There is a good chance to see it, and nearly one chance in four to miss it. Five more people take the chance to see it to 94%.",
    },
    mistakes: [
      { title: "Asking what people want", text: "They will ask for more choice, lower prices and a faster delivery. Ask what they did last time, and what was difficult." },
      { title: "Showing your idea too early", text: "Once you have shown it, people speak of it to please you. First their life, then your page." },
      { title: "Choosing the sentence that you like", text: "One customer always says what the team already thought. Write down all the problems, with the number of people, before you choose a quote." },
    ],
    checks: [
      q("past", "recall", "Which question gives the most useful answer?", ["When did you last buy a lamp, and how?", "Would you buy a lamp from us next year?", "Do you like our lamps?"], "It asks for a fact. The two others ask for a promise or for a compliment."),
      q("silent", "recall", "In a usability test, the person cannot find the button. What do you do?", ["Wait, and note where they look", "Show them the button", "Ask if the button is large enough"], "At home, nobody will show it to them. What they try first tells you where the button should be."),
      q("five", "recall", "What can five people tell you?", ["Some of the problems that exist", "The share of customers with each problem", "That there is no other problem"], "They show that a problem exists. For a share, you need many more people. And what nobody met may still exist."),
      q("lead", "interpret", "“Our new form is faster, isn't it?” What is wrong with this question?", ["It holds the answer that you hope for", "It is too short", "It should be asked by e-mail"], "People agree, to be kind. Ask them to fill in the form, and measure the time."),
      q("who", "interpret", "The team watched eight colleagues, and all of them could order. What do you say?", ["Colleagues know the shop: watch customers", "The page is good for everybody", "Eight is not enough: watch 200 colleagues"], "More people of the wrong kind do not help. Two real customers can tell you more."),
      q("figure", "interpret", "6 of 8 people did not see the date of the delivery. What do you write in the report?", ["6 of the 8 people did not see it", "75% of our customers do not see it", "Customers never see it"], "It is exact, and it shows that the group is small. To know the share of all customers, measure it."),
    ],
    exercises: [
      ex("enough", 1, "Will they meet the problem?", "stat.interviews-enough", { none: `${TALK}.apply`, seen: `${TALK}.apply`, more: `${TALK}.apply` }),
      ex("people", 2, "Twenty times, by one person", "stat.interviews-people", { first: "math.percentage.apply", second: "math.percentage.apply", choice: `${TALK}.interpret` }),
      ex("repair", 3, "What do you repair first?", "stat.interviews-repair", { colour: `${TALK}.apply`, form: `${TALK}.apply`, choice: `${TALK}.interpret` }),
    ],
    professional: "Ask before you record, say what you will do with the recording, and delete it when the work is done. In the report, no names: “a customer who bought twice” is enough.",
  },
];
