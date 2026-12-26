// Chapter 3, continued — Words that sell without lying.
const P = "acquisition.copy";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${P}.${facet}`, question, options, answer: 0, explanation });

export const COPY_LESSONS = [
  {
    id: "acq.copy",
    chapter: "acquisition",
    title: "Write words that sell, and that are true",
    minutes: 30,
    summary: "Turn facts into reasons to buy, put them where people read them, and judge a text by the orders that stay.",
    prerequisites: ["acq.funnel", "math.percentages"],
    explain: [
      "Writing to make somebody act is called copywriting: an advert, the subject of an e-mail, the page of a product, the word on a button. It is not about beautiful sentences. A good text says to the right person why this thing helps them.",
      "Start from a fact, then ask “so what?”. The lamp has a battery. So what? It needs no plug. So what? You read in the garden until midnight. The last answer is the benefit. Write the benefit first, and the fact just after it as the proof.",
      "Many texts follow four steps, called AIDA: attention, interest, desire, action. The title stops the reader, the first lines speak about their problem, the proof makes them want it, and one button says what happens next. “Order for €48” is clearer than “Submit”. This button is the call to action.",
      "A story helps people to remember: somebody has a problem, they try something, and something changes. This is storytelling. Use a real customer who agrees, with their own words. An invented customer shown as a real one is a lie, and in many countries it is against the law.",
      "People read the top of a page, and fewer and fewer of them go on. A scroll map, one kind of heatmap, shows how far they go. Put the answer to the first doubt high on the page.",
    ],
    formula: { name: "From the text to the money", text: "Reach block 3 = visitors × share who go on to block 2 × share who go on to block 3     Orders that stay for 1,000 = (orders − cancelled) ÷ times shown × 1,000", note: "Judge a text by what happens at the end, and not by the clicks." },
    example: {
      context: "1,000 people open a page. 60% go on to block 2, then 50% of them to block 3. A text shown 4,000 times brings 30 orders, and 6 are cancelled.",
      steps: ["Block 2: 1,000 × 60% = 600", "Block 3: 600 × 50% = 300", "Orders that stay: 30 − 6 = 24", "24 ÷ 4,000 × 1,000 = 6"],
      answer: "300 people see block 3, and 6 orders stay for 1,000 times shown.",
    },
    mistakes: [
      { title: "Speaking about yourself", text: "“We are proud to present our new collection.” The reader asks what it changes for them. Count the “we” and the “you” in your text." },
      { title: "Promising more than the shop does", text: "“Tomorrow at your door” brings clicks. If the parcel takes four days, it also brings cancelled orders and bad reviews." },
      { title: "False hurry", text: "“Only 2 left!” when the stock is full, or a clock that starts again at each visit: people notice it, and the law of many countries forbids it." },
    ],
    checks: [
      q("benefit", "recall", "Which sentence is a benefit?", ["You read at night without waking anybody", "The lamp gives 200 lumens, with a warm light", "A new idea of light, for people with taste"], "It says what changes in the life of the reader. The number of lumens is a fact. “A new idea of light” says nothing that anybody could check."),
      q("cta", "recall", "What is a call to action?", ["The words that say what to do next", "A phone call made to a new customer", "The first sentence of a sales page"], "For example the text of a button. Say what happens after the click."),
      q("proof", "recall", "“It lasts for years.” What makes this sentence believable?", ["A two-year guarantee, written next to it", "Large letters, and a photo of the team", "The word “really” in front of “lasts”"], "A fact that can be checked. Large letters only say the same thing louder."),
      q("button", "interpret", "The button of the last step says “Continue”. People stop there. What do you try first?", ["“Pay €48”, since they do not know what comes next", "“Continue now!”, in red and in larger letters", "“Join the adventure”, which is warmer and more fun"], "People hesitate when they do not know if they are about to pay. Then measure, as this is only a good guess."),
      q("story", "interpret", "You have no customer story for the new desk. What do you do?", ["Call five customers, and ask one to tell theirs", "Write one yourself, with a first name and a photo", "Take one from the page of another shop, and adapt it"], "A real story takes a few calls. The two others invent a customer or take the words of others."),
      q("clicks", "interpret", "A new title doubles the clicks, and the sales do not move. What does it tell you?", ["The title promises something that the page does not give", "The title is a success, and the page needs no change", "The visitors are too few to say anything about the title"], "This is the first thing to check: read the title, then the page, as a stranger would."),
    ],
    exercises: [
      ex("lines", 1, "Fact, benefit, or nothing", "acq.copy-lines", { facts: `${P}.recall`, benefits: `${P}.recall`, empty: `${P}.recall` }),
      ex("depth", 2, "Who reads the guarantee?", "acq.copy-depth", { now: `${P}.apply`, missed: `${P}.apply`, moved: `${P}.apply` }),
      ex("promise", 3, "Tomorrow, or in four days", "acq.copy-promise", { a: `${P}.apply`, b: `${P}.apply`, choice: `${P}.interpret` }),
    ],
    professional: "Read your text aloud to somebody who does not know the shop, then ask what they would get, and what they must do now. If they hesitate, the text is not finished. Keep a file of the words that your customers use: they write better titles than you do.",
  },
];
