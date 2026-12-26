// Chapter 3, continued — Adverts for people who do not buy today.
const P = "acquisition.reach";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${P}.${facet}`, question, options, answer: 0, explanation });

export const REACH_LESSONS = [
  {
    id: "acq.reach",
    chapter: "acquisition",
    title: "Be known by people who do not buy today",
    minutes: 30,
    summary: "Count people and not times shown, see what a second medium really adds, and find out if a campaign made the shop better known.",
    prerequisites: ["acq.costs", "acq.incrementality"],
    explain: [
      "Few people buy a lamp this week. The others will buy in a year or two, from a shop that they remember. Adverts for them build brand awareness: being known. They bring few clicks, so the usual figures look bad.",
      "Two words matter here. Reach is the number of different people who saw the advert at least once. Frequency is the number of times that each of them saw it, on average. Times shown = reach × frequency.",
      "Seeing an advert once is often not enough to remember it. After many times, people are only bored. Nobody has a magic number: look at the reach and the frequency together, and set a limit for each person.",
      "With two media, do not add the two audiences. Some people are in both. What counts is the number of people that the second one adds.",
      "To know if it worked, ask people. “Which lamp shops do you know?” is harder, and says more, than “Do you know Harbor & Pine?”, where some people say yes to please you. Ask before and after, also in a region without the campaign.",
    ],
    formula: { name: "People, and not times shown", text: "Frequency = times shown ÷ people reached     Reached by A or B = A + B × (100% − A)     Effect = rise with the campaign − rise without it", note: "The second line supposes that seeing A has nothing to do with seeing B. The last one needs two regions that moved together before." },
    example: {
      context: "A film is shown 90,000 times to 30,000 people. In a town, a magazine is read by 30% of the adults, and 50% see the film. Shop names given: from 8% to 14% with the film, from 9% to 11% without it.",
      steps: ["Frequency: 90,000 ÷ 30,000 = 3", "Magazine and film: 30 + 50 × 70% = 65%, and not 80%", "Rise with the film: 14 − 8 = 6 points. Without it: 11 − 9 = 2 points", "Effect: 6 − 2 = 4 points"],
      answer: "The film adds 35% of the adults to those of the magazine. It may have made the shop better known by 4 points: compare with the margin of the survey before you say it.",
    },
    mistakes: [
      { title: "Celebrating the times shown", text: "“One million times shown!” It can be 500,000 people twice, or 20,000 people fifty times. Ask for the number of people." },
      { title: "Judging it with the clicks", text: "These people do not need a lamp today. An advert that makes a shop known loses against a search advert each time, if you count the orders of the week." },
      { title: "Using “brand” to avoid counting", text: "“It is for the image” can hide any waste. Decide before you start what you will measure, where, and when." },
    ],
    checks: [
      q("reach", "recall", "What is the reach of an advert?", ["The number of different people who saw it", "The number of times that it was shown", "The number of people who clicked on it"], "One person who sees it ten times counts for one person, and for ten times shown."),
      q("frequency", "recall", "60,000 times shown, 20,000 people. What is the frequency?", ["3", "0.33", "40,000"], "60,000 ÷ 20,000: each person saw it three times, on average. Some saw it once, and others ten times."),
      q("overlap", "recall", "The posters reach 40% of a town, and the radio 30%. Together, they reach…", ["Less than 70%, as some people are in both", "Exactly 70%, the sum of the two", "More than 70%, as each one helps the other"], "Somebody who sees the posters and hears the radio is one person. 70% would need two audiences with nobody in common."),
      q("limit", "interpret", "The frequency went from 4 to 11, and the reach did not move. What do you do?", ["Set a limit for each person, or look for new people", "Spend more, because people now know the film by heart", "Change nothing: the times shown are still going up"], "The new money shows the same film to the same people. It brings nobody new."),
      q("clicks", "interpret", "A film for the brand has a cost per order five times higher than the search adverts. Do you stop it?", ["Not on this figure: it was not made to sell this week", "Yes, since the same money sells more in search", "No, because a brand must never be counted in euros"], "Choose the measure that fits the goal, and choose it before the start. Being known can be measured too, with a survey and a region without the film."),
      q("south", "interpret", "The shop is better known by 5 points in the region of the campaign, and by 4 in the region without it. What do you say?", ["Something else moved both: the campaign shows little", "The campaign brought 5 points, a good result", "The campaign also worked in the other region"], "Perhaps it was an article in the newspaper, or the season. Only the difference, 1 point, can come from the campaign."),
    ],
    exercises: [
      ex("people", 1, "The same film, twelve times", "acq.reach-people", { shown: `${P}.recall`, often: `${P}.apply`, heavy: `${P}.apply` }),
      ex("two", 2, "The posters and the radio", "acq.reach-two", { both: `${P}.apply`, added: `${P}.apply`, choice: `${P}.interpret` }),
      ex("known", 3, "Do they know us now?", "acq.reach-known", { rise: `${P}.recall`, effect: `${P}.apply`, people: `${P}.apply`, choice: `${P}.interpret` }),
    ],
    professional: "Before you pay for a film, write one page: who must know the shop, how many of them there are, how many you can reach at least three times with this budget, and the question that you will ask them after. If the budget reaches 2% of them, choose a smaller town.",
  },
];
