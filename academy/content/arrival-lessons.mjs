// Two quiet losses: the e-mails that nobody sees, and the hours when the site does not sell.
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const asks = (skill) => (id, facet, question, options, explanation) => ({ id, skill: `${skill}.${facet}`, question, options, answer: 0, explanation });
const M = "customer.inbox", I = "executive.incident";
const m = asks(M), i = asks(I);

export const INBOX_LESSONS = [
  {
    id: "cust.inbox",
    chapter: "customer",
    title: "The e-mails that nobody sees",
    minutes: 30,
    summary: "Prove that a message comes from you, keep complaints low, and find where your e-mails go to the spam folder.",
    prerequisites: ["cust.email"],
    explain: [
      "Your tool says “delivered”. It means that the other server took the message. The message can still be in the spam folder, where nobody looks. To arrive in the right place is called deliverability.",
      "First, prove who you are. Anybody can write your address on a message, as on the back of an envelope. Three lines in the public settings of your domain repair this. SPF is the list of the servers that may write in your name. DKIM puts a signature on each message. DMARC says what to do with a message that fails the two others, and where to send you a report.",
      "Google asks for the three of them from companies that send about 5,000 messages a day or more to Gmail addresses. Microsoft asks for the same on Outlook addresses. For a small shop, they are useful too: they also stop people who write to your customers in your name.",
      "Then, look at the complaints. Google asks to stay under 0.1% of people who click “Report spam”, and never to reach 0.3%. Three people in a thousand are enough to put all your messages in danger.",
      "So make it easy to leave: one click, and no more messages after two days at most. Someone who leaves costs you nothing. Someone who complains costs you the others.",
      "Write to the people who read you. Addresses that have been silent for a long time bring few orders. Some are abandoned, and some have become traps for those who buy lists. Ask one last time, then stop.",
    ],
    formula: { name: "Complaints", text: "Rate of complaints = people who report spam ÷ messages in the inboxes × 100", note: "Under 0.1% is the goal, and 0.3% is the wall. Your e-mail tool or Google Postmaster Tools shows the rate." },
    example: {
      context: "A bakery writes to 20,000 people on Gmail. 50 of them click “Report spam”.",
      steps: ["50 ÷ 20,000 × 100 = 0.25%", "The goal: 0.1% of 20,000 = 20 complaints", "The wall: 0.3% of 20,000 = 60 complaints"],
      answer: "With 0.25%, the bakery is far above the goal and close to the wall. Ten more complaints, and its messages are in danger.",
    },
    mistakes: [
      { title: "Buying a list of addresses", text: "These people never asked for anything. They complain, and your real customers stop receiving your messages too." },
      { title: "Hiding the link to leave", text: "The person does not stay. They click “spam”, which is larger, and always at the same place." },
      { title: "Changing the subject first", text: "When one mail service falls and the others do not, the words are not the first suspect." },
    ],
    checks: [
      m("delivered", "recall", "Your tool says “delivered”. What do you know?", ["The server of the other person took the message", "The person has the message in their inbox", "The person has opened the message once"], "The folder is chosen afterwards, and nobody tells you which one."),
      m("spf", "recall", "What does SPF say?", ["Which servers may send messages in your name", "How many messages you may send in a day", "Which customers agreed to receive your news"], "It is a line in the settings of your domain. When you change your e-mail tool, change it too."),
      m("dmarc", "recall", "A message fails SPF and DKIM. What says what to do with it?", ["DMARC", "The subject of the message", "The number of pictures in it"], "DMARC can say: only tell me, put it in the spam folder, or refuse it. Begin with the first one, and read the reports."),
      m("new-tool", "interpret", "You change your e-mail tool on Monday. On Tuesday, many messages go to spam. What do you check first?", ["That SPF and DKIM include the new tool", "That the new tool has nicer templates", "That Tuesday is a good day to write"], "The new servers are not on your list yet, so your own messages look like false ones."),
      m("leave", "interpret", "“If we make it easy to leave, we lose people.” What do you answer?", ["They would leave by the “spam” button, which hurts everybody", "Yes, so the link should be small and grey", "Yes, but they will come back on their own next year"], "Leaving and complaining are the two doors. Only one of them costs you the other readers."),
      m("fast", "interpret", "A new shop has 40,000 addresses and has never written. How does it begin?", ["With a few hundred people who bought lately, then more", "With everybody on the same day, to save time", "With the oldest addresses, which have waited the most"], "A new sender with a very large first message looks like a robot. Grow little by little, and watch the complaints."),
    ],
    exercises: [
      ex("spam", 1, "Three people in a thousand", "cust.inbox-spam", { rate: "math.percentage.apply", most: `${M}.apply`, choice: `${M}.interpret` }),
      ex("where", 2, "The subject, or the folder?", "cust.inbox-where", { all: `${M}.apply`, low: `${M}.apply`, missing: `${M}.apply`, choice: `${M}.interpret` }),
      ex("silent", 3, "The people who never click", "cust.inbox-silent", { before: `${M}.apply`, after: `${M}.apply`, lost: `${M}.apply`, choice: `${M}.interpret` }),
    ],
    professional: "Open one free address in each large mail service, and put them on your list. After each newsletter, look where it arrived. It takes two minutes, and no report tells you this so clearly.",
  },
];

export const INCIDENT_LESSONS = [
  {
    id: "exec.incident",
    chapter: "executive",
    title: "The day the site falls",
    minutes: 30,
    summary: "Count what a breakdown costs, read a promise like “99.9%”, and make sure that the same thing does not happen twice.",
    prerequisites: ["fin.contribution", "exec.flow"],
    explain: [
      "One day, the payment page will not work. It is not a question of luck: every site stops at some time. What changes is how long it lasts, and who knows about it. Developers call this an incident.",
      "On that day, the order matters. Stop what makes it worse: the adverts that bring people to a broken page. Go back to the last version that worked. Tell the customers in one honest sentence. Look for the cause after that, and not before.",
      "One person decides, and one person writes to the others. If five people touch the site at the same time, nobody knows what repaired it.",
      "The company that hosts your site often promises a share of the time: 99.9%, for example. It sounds perfect. It still allows about 43 minutes of breakdown a month. It says nothing about the hour: it can be on Saturday at 6 p.m.",
      "A few days later, write one page: what happened, hour by hour, what it cost, why, and what you change. It is called a post-mortem. Do not look for a guilty person. If one wrong click can stop the shop, the problem is that one click can do it.",
      "If personal data has got out, it is another matter. In the European Union, you must usually tell the data authority within 72 hours after you learn it. Call the person in charge of data at once.",
    ],
    formula: { name: "A breakdown", text: "Cost = orders really lost × what one order leaves + adverts paid for nothing     Minutes allowed in 30 days = 43,200 × (100 − promise) ÷ 100", note: "30 days × 24 hours × 60 minutes = 43,200 minutes. Some customers come back later: do not count them as lost." },
    example: {
      context: "A site stops for 2 hours. It usually receives 10 orders an hour, and one order leaves €20. 40% of the customers come back later. The adverts cost €30 an hour.",
      steps: ["Orders not made: 2 × 10 = 20", "Really lost: 20 − 40% = 12", "Orders: 12 × €20 = €240", "Adverts: 2 × €30 = €60"],
      answer: "€300. With this figure, you know if an alarm at €15 a month is expensive.",
    },
    mistakes: [
      { title: "Looking for the cause while the shop is closed", text: "Go back to the version that worked first. The cause will still be there tomorrow, in the files." },
      { title: "“Who did this?”", text: "Next time, the person who sees the problem will say nothing for an hour. That hour is what costs the most." },
      { title: "Learning it from a customer", text: "One customer calls, and a hundred leave without a word. An alarm on the number of payments is simple, and it sees almost everything." },
    ],
    checks: [
      i("first", "recall", "The payment page is broken. What comes first?", ["Stop the adverts, and go back to the last good version", "Find the exact cause in the new code", "Call a meeting with all the teams"], "First stop the loss. The cause can wait until the shop is open again."),
      i("nines", "recall", "“99.9% of the time” leaves how much breakdown in a month?", ["About 43 minutes", "About 4 minutes", "About 7 hours"], "43,200 minutes × 0.1% = 43.2 minutes. Seven hours is 99%."),
      i("page", "recall", "What is in a good post-mortem?", ["The hours, the cost, the causes, and actions with a name", "The name of the person who made the mistake", "The promise that it will never happen again"], "A promise is not an action. “Ada adds an alarm on the payments before Friday” is one."),
      i("guilty", "interpret", "A developer deleted a table by mistake. What is the useful question?", ["Why could one command delete it, with no way back?", "Why was this person not more careful that day?", "Who hired this person, and with which tests?"], "Everybody makes a mistake one day. A copy that was tried, and a right that this account does not need, protect you every day."),
      i("quiet", "interpret", "Orders fall to zero at 6 p.m. on Saturday, and no page shows an error. What do you do?", ["Place an order yourself, now", "Wait for Monday's report to be sure", "Lower the prices for the evening"], "Zero is not a slow evening. Many breakdowns show no error: only the payments stop."),
      i("say", "interpret", "What do you write to the customers during the breakdown?", ["“Payment does not work. We are on it. News at 7 p.m.”", "Nothing, because most of them have not noticed it", "“A technical optimisation is in progress”"], "Say what does not work and when you will speak again. Then speak again at 7 p.m., even without good news."),
    ],
    exercises: [
      ex("cost", 1, "What did Saturday cost?", "exec.incident-cost", { missed: `${I}.apply`, lost: `${I}.apply`, cost: `${I}.apply` }),
      ex("minutes", 2, "“It works 99.9% of the time”", "exec.incident-minutes", { allowed: `${I}.apply`, real: `${I}.apply`, choice: `${I}.interpret` }),
      ex("clock", 3, "Where was the time lost?", "exec.incident-clock", { blind: `${I}.apply`, repair: `${I}.apply`, orders: `${I}.apply`, choice: `${I}.interpret` }),
    ],
    professional: "Choose a quiet morning, and ask: “If the payment stops now, who knows it, who can stop the adverts, and who can go back?” Write the three names and their phone numbers on one page. Print it.",
  },
];
