// What a manager of a small company looks at beside the sales: what the shop
// owns and owes, the work that waits, and the people who live next door.
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const asks = (skill) => (id, facet, question, options, explanation) => ({ id, skill: `${skill}.${facet}`, question, options, answer: 0, explanation });
const B = "budget.balance", F = "executive.flow", L = "acquisition.local";
const b = asks(B), f = asks(F), l = asks(L);

export const BALANCE_LESSONS = [
  {
    id: "bud.balance",
    chapter: "budgeting",
    title: "What the shop owns, and what it owes",
    minutes: 30,
    summary: "Read a balance sheet and a cash flow statement, and count how many months of money are left.",
    prerequisites: ["bud.pnl", "bud.cash", "bud.finance-words"],
    explain: [
      "A company has three financial statements. The income statement is a film: what came in and what was spent during a year. The balance sheet is a photo of one evening: what the company owns, and what it owes. The cash flow statement says why the bank account moved.",
      "What the company owns is called its assets: the money in the bank, the stock, the machines, and what customers still have to pay. What it owes is called its liabilities: the bills of the suppliers, and the loans.",
      "Take what it owes away from what it owns. The rest belongs to the owners: it is the equity. So the two sides are always equal: assets = liabilities + equity. This is why the page is called a balance.",
      "Profit makes equity go up, and a loss makes it go down. To borrow, or to change money into wood, does not change it.",
      "Then why can a shop with a good profit have an empty account? The cash flow statement answers, line by line. The depreciation was counted, but nobody paid it this year: add it back. More stock and more unpaid invoices: take them away. Bills not yet paid: add them. Then come the machines and the loans.",
      "Young companies often lose money on purpose, to grow. What the account loses each month is called the net burn rate. The number of months left is the runway.",
    ],
    formula: { name: "Three links", text: "Equity = what it owns − what it owes     Cash from the activity = profit + depreciation − more stock − more unpaid invoices + more bills to pay     Runway = money in the bank ÷ net burn of a month", note: "If the stock went down, add it instead. Each accountant uses more lines, in the same order." },
    example: {
      context: "In a year, a bakery makes €20,000 of profit, after €5,000 of depreciation. Its stock goes up by €3,000, and its bills to pay by €1,000. It buys an oven for €30,000 and receives a loan of €10,000.",
      steps: ["Activity: 20,000 + 5,000 − 3,000 + 1,000 = €23,000", "After the oven: 23,000 − 30,000 = −€7,000", "With the loan: −7,000 + 10,000 = €3,000"],
      answer: "The account goes up by €3,000 only, in a year with €20,000 of profit. The oven is there, and so is the loan.",
    },
    mistakes: [
      { title: "“We have €40,000, so we are rich”", text: "Look at the other side of the page. If €45,000 must be paid in January, the shop has a problem." },
      { title: "Counting a loan as a success", text: "The account is fuller, and the shop owes more. It has only bought time." },
      { title: "Reading only the profit", text: "Many companies that close had a profit the year before. They had no money left on one particular Friday." },
    ],
    checks: [
      b("photo", "recall", "Which page is a photo of one day?", ["The balance sheet", "The income statement", "The cash flow statement"], "The two others speak of a whole period: a month, a year."),
      b("equity", "recall", "A shop owns €90,000 and owes €60,000. What is its equity?", ["€30,000", "€150,000", "€60,000"], "Equity is what is left for the owners when everything is paid back."),
      b("add-back", "recall", "Why is the depreciation added back to the profit, to find the cash?", ["It was counted as a cost, but not paid this year", "It is a tax that the state gives back", "It is money that customers will pay later"], "The machine was paid on the day it was bought, perhaps three years ago."),
      b("stock", "interpret", "Sales go up, the profit too, and the account goes down. The stock has doubled. What happened?", ["The money has become wood and lamps", "The income statement is certainly wrong", "Customers have stopped paying their orders"], "Money in the stock is not in the bank. It comes back when the lamps are sold."),
      b("loan", "interpret", "“Great month: €50,000 more in the bank!” It is a loan. What do you say?", ["The shop has more time, and it owes €50,000 more", "The shop has earned €50,000 in one month", "The equity has gone up by €50,000"], "Equity does not move: the money and the debt go up together."),
      b("burn", "interpret", "A company has eight months of money. New money takes six months to find. When does it begin?", ["Now, because each delay eats the margin", "In six months, when it becomes necessary", "Never, because eight months is enough"], "Two months of margin is little. And a meeting goes better when the company does not need the money tomorrow."),
    ],
    exercises: [
      ex("sheet", 1, "A photo of 31 December", "bud.balance", { own: `${B}.apply`, owe: `${B}.apply`, equity: `${B}.apply`, choice: `${B}.interpret` }),
      ex("where", 2, "Where did the profit go?", "bud.where-cash", { activity: `${B}.apply`, change: `${B}.apply` }),
      ex("burn", 3, "How many months are left?", "bud.burn-rate", { burn: `${B}.apply`, runway: `${B}.apply`, longer: `${B}.apply`, choice: `${B}.interpret` }),
    ],
    professional: "You do not have to become an accountant. But before you ask for a budget, read these three pages. You will know if the company needs profit, cash or time, and your idea will speak of it.",
  },
];

export const FLOW_LESSONS = [
  {
    id: "exec.flow",
    chapter: "executive",
    title: "The work that waits",
    minutes: 30,
    summary: "Find out why everything takes a month, start fewer things, and give a date with its risk.",
    prerequisites: ["exec.goals", "math.averages"],
    explain: [
      "A task takes two days of work, and it is ready after four weeks. Where are the other days? It waited: for an answer, for a check, for its turn. In most teams, the waiting is much longer than the work.",
      "Little's law says it in one line: time in progress = tasks in progress ÷ tasks finished in a week. Twenty tasks open, five finished each week: four weeks for each. To open more tasks does not make the team faster. It makes all of them later.",
      "So many teams use a board, often called a kanban board: to do, in progress, done. Its most useful rule is a limit: no more than six cards in progress, for example. When the column is full, you help to finish a card before you take a new one.",
      "Other teams work in sprints. Every one or two weeks, they choose a few tasks, finish them, show them, and talk about how they worked. A task is often written as a user story: who needs it, what for, and how we will know that it works.",
      "People guess badly how long a task will take. Count what the team finished in the last weeks, and use that. Give two dates: one for a usual pace, one for a slow pace.",
      "These words do not repair anything alone. A board with forty cards in progress is a drawing of the problem.",
    ],
    formula: { name: "Little's law", text: "Time in progress = tasks in progress ÷ tasks finished in a week     Weeks needed = tasks left ÷ tasks finished in a week", note: "These are averages. They hold when the team finishes about as many tasks as it starts." },
    example: {
      context: "A team finishes 4 tasks each week, and has 20 in progress. In its slow weeks, it finishes 2. A project has 24 tasks left.",
      steps: ["One task: 20 ÷ 4 = 5 weeks", "With 8 in progress: 8 ÷ 4 = 2 weeks", "The project, usual pace: 24 ÷ 4 = 6 weeks", "The project, slow pace: 24 ÷ 2 = 12 weeks"],
      answer: "“Six weeks if all goes as usual, twelve if it goes badly.” And with fewer tasks in progress, each one is ready after two weeks and not five.",
    },
    mistakes: [
      { title: "Everybody busy, so everything is fine", text: "Look at the cards, and not at the people. A card that nobody has touched for ten days is the problem to solve today." },
      { title: "Everything is urgent", text: "Each urgent task pushes the others back. Choose one, and say which one waits." },
      { title: "More people, so less time", text: "If the page waits for a signature, two more developers will wait with it." },
    ],
    checks: [
      f("law", "recall", "A team has 12 tasks in progress and finishes 3 a week. How long does one task take?", ["About four weeks", "About three weeks", "About twelve weeks"], "12 ÷ 3 = 4. It is an average: some tasks are faster."),
      f("limit", "recall", "What does a limit on the tasks in progress do?", ["The team finishes a task before it opens a new one", "The team works fewer hours in the week", "The team refuses the tasks that are too long"], "The number finished stays about the same at first, and each task arrives sooner."),
      f("story", "recall", "What is a user story?", ["Who needs something, what for, and how we know it works", "The opinion that a customer writes after an order", "The list of all the pages that a visitor has opened"], "“As a customer who is travelling, I want to change the address, to receive my parcel.” It says the need, and leaves the solution open."),
      f("late", "interpret", "Everything is late. The boss asks to start the next project now, “to win time”. What do you answer?", ["It will make the present tasks later too", "Good idea: what begins early ends early", "Good idea, if everybody works on both projects"], "The same people share more open tasks. Finish one first."),
      f("wait", "interpret", "A page needs 3 days of work and is online after 20. What do you look at first?", ["Where it waited, and for whom", "Who works too slowly in the team", "How to do the 3 days of work in 2"], "Seventeen days are waiting. Even with no work at all, the page would take almost three weeks."),
      f("date", "interpret", "The boss wants one date, “not two”. Which one do you give for a printed poster?", ["The date of the slow pace, and you say why", "The date of the usual pace, since it is an average", "The date that the boss hopes for"], "An average pace is missed about one time in two. A printed poster cannot be late."),
    ],
    exercises: [
      ex("time", 1, "“We started yours yesterday”", "exec.flow-time", { now: `${F}.apply`, less: `${F}.apply`, more: `${F}.apply` }),
      ex("wait", 2, "The page that takes a month", "exec.flow-wait", { all: `${F}.apply`, share: "math.percentage.apply", after: `${F}.apply`, choice: `${F}.interpret` }),
      ex("date", 3, "Can we print the date?", "exec.flow-date", { usual: `${F}.apply`, bad: `${F}.apply`, choice: `${F}.interpret` }),
    ],
    professional: "On Monday, count the tasks in progress of your team, then your own. If you have nine, choose two, and tell the seven others when you will begin them. It feels slower, and people receive things sooner.",
  },
];

export const LOCAL_LESSONS = [
  {
    id: "acq.local",
    chapter: "acquisition",
    title: "Found by the people next door",
    minutes: 25,
    summary: "Keep the card of a shop on the maps right, ask for honest reviews, and count the people who really come.",
    prerequisites: ["acq.funnel", "acq.costs"],
    explain: [
      "Somebody types “lamp shop”, or “lamp shop near me”. Above the usual results, the engine often shows a map with a few shops. This is local search, and the work to be there is called local SEO. It matters for a shop, a restaurant, a plumber: everybody with a door or a van.",
      "The shop has a card there: name, address, phone, opening hours, photos, reviews. On Google it is called a Business Profile, and it is free. Claim it, choose the right category, and correct the hours before each holiday.",
      "Google says that three things count most: does the card answer the search, how far is the shop, and how well known is it? You cannot move the shop, and nobody can sell you a better place among the ordinary results. The first and the third are your work.",
      "Reviews help the engine, and above all the person who reads them. Ask every customer in the same way, at the right moment. Do not choose only the happy ones, do not pay, and do not write them yourself. Answer all of them, the bad ones first.",
      "Write the same name, address and hours everywhere: on your site, on the maps, on social networks. When they are different, a person arrives at a closed door.",
      "Then count at the door. The report of the card gives calls and requests for the way. Only a question at the till says who came.",
    ],
    formula: { name: "From the card to the till", text: "Visits = asked for the way × share who really came     Reviews of 5 needed = reviews today × (goal − average) ÷ (5 − goal)", note: "The second one supposes that all the new reviews give 5 stars. Real customers do not: it is the shortest time possible." },
    example: {
      context: "A bakery has 40 reviews, and an average of 4.0. It wants 4.5. Its card brought 150 requests for the way this month, and about 60% of these people came.",
      steps: ["Missing stars: 40 × (4.5 − 4.0) = 20", "Each 5 brings 5 − 4.5 = 0.5 more than the goal: 20 ÷ 0.5 = 40 reviews", "Visits: 150 × 60% = 90"],
      answer: "At least 40 good reviews to win half a star, and 90 visits a month from a free card.",
    },
    mistakes: [
      { title: "A card made once, five years ago", text: "The hours have changed, the photo shows the old door, and nobody has answered the last twelve reviews." },
      { title: "“Leave us 5 stars and win a lamp”", text: "Google and other sites that show reviews forbid it, and so does the law in several countries. Ask for an honest opinion." },
      { title: "A page for each town, with the same text", text: "Twenty pages where only the name of the town changes help nobody. Write a page for a town where you have something to say: a shop, a delivery, a customer." },
    ],
    checks: [
      l("three", "recall", "Google names three things that count for a place on the map. Which list is right?", ["Relevance, distance, and how well known the shop is", "Price, opening hours, and the number of photos", "The age of the shop, its size, and its adverts"], "You can work on the first and on the third. The distance depends on the person who searches."),
      l("pay", "recall", "An agency says: “For €300, we put you first on the map.” What do you know?", ["Nobody can buy a place among the ordinary results", "The price is right for a small town", "It works, but only for three months"], "Adverts exist, and they are marked as adverts. The rest is not for sale."),
      l("ask", "recall", "Whom do you ask for a review?", ["Every customer, in the same way", "The customers who looked very happy", "Friends and family, to begin with"], "To ask only the happy ones gives a false picture, and the rules of the sites forbid it."),
      l("angry", "interpret", "A review with one star says: “Nobody answers the phone.” It is true. What do you do?", ["Answer in public, repair it, and say what has changed", "Ask ten friends to write five stars", "Report the review, because it hurts the shop"], "The next customers read your answer. An excuse without a repair brings the same review next month."),
      l("calls", "interpret", "The card shows 200 requests for the way. Did 200 people come?", ["No: some gave up, and some knew the shop already", "Yes: people ask for the way only when they go", "Yes, and the real number is probably higher"], "Ask at the till for two weeks. Then you have a share that you can use each month."),
      l("hours", "interpret", "The shop closes during a week in August. What comes first?", ["Change the hours on the card and on the site", "Stop to answer the reviews for a week", "Lower the price of the lamps before leaving"], "A person who drives thirty minutes to a closed door does not come back, and says it to others."),
    ],
    exercises: [
      ex("count", 1, "From the map to the till", "acq.local-count", { share: "math.percentage.apply", visits: `${L}.apply`, left: `${L}.apply` }),
      ex("stars", 2, "How many reviews for half a star?", "acq.local-stars", { needed: `${L}.apply`, months: `${L}.apply`, angry: `${L}.apply` }),
      ex("reach", 3, "Five kilometres, or thirty?", "acq.local-reach", { click: "acquisition.cpc.apply", near: `${L}.apply`, wide: `${L}.apply`, choice: `${L}.interpret` }),
    ],
    professional: "Look for your own shop on a phone, in the street, as a stranger would. Call the number. Follow the way that the map gives. In ten minutes you will find what a report never shows.",
  },
];
