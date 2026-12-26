// Chapter 2, continued — Texts in a spreadsheet: names typed by hand, campaign
// names, amounts that arrived as text. The formulas are those of sheet-texts@1
// (sheet/texts.mjs).

const ex = (id, level, title, generator, cells, skill) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf: Object.fromEntries(cells.map((c) => [c, skill])) });
const block = (cols, from, to) => [...cols].flatMap((c) => Array.from({ length: to - from + 1 }, (_, i) => c + (from + i)));
const q = (id, skill, question, options, explanation) => ({ id, skill, question, options, answer: 0, explanation });

const TEXT = "analytics.text-cleaning";

export const TEXT_LESSONS = [
  {
    id: "fin.sheet-text",
    chapter: "business",
    title: "Clean the names in an export",
    minutes: 25,
    summary: "Make one word out of three spellings, read the country inside a campaign name, and turn “1,290.50 EUR” into a number.",
    prerequisites: ["fin.sheet-check"],
    explain: [
      "Half of the work on an export is on words, not on numbers. The same channel is typed in three ways, the country hides inside a campaign name, and the amounts came with their currency. No total is right before that.",
      "Three functions clean a text. TRIM takes away the spaces at the start, at the end, and the double ones. LOWER writes everything in small letters. SUBSTITUTE replaces a piece of text with another one, or with nothing: \"\".",
      "Three functions cut a text. LEFT(A2,2) keeps the first two characters, RIGHT(A2,2) the last two, and MID(A2,4,5) keeps five characters from the fourth one. LEN counts them all.",
      "A length often changes from one line to the next. So never count by eye: FIND(\"_\",A2) gives the place of the sign, and the formula follows. FIND stops with an error if the sign is not there; ISNUMBER tells you which case it is.",
      "Digits that come out of a text are still a text, and SUM skips them. VALUE makes a number of them. Then only, add up.",
      "Work in new columns and leave the export as it came. When a figure looks strange, you can go back to the line it came from.",
    ],
    formula: { name: "Clean, cut, count", text: '=LOWER(TRIM(A2))     =MID(A2,4,FIND("_",A2,4)-4)     =VALUE(SUBSTITUTE(B2," EUR",""))', note: "FR_email_desk gives email: the second _ is character 9, and 9 − 4 = 5 letters. Excel 365 also has TEXTBEFORE and TEXTAFTER, which cut at a sign without counting. Older versions do not know them." },
    example: {
      context: "A campaign is named DE_search_boxes. Which part is the channel, and how does a formula find it?",
      steps: ["The country has two letters, then _: the channel starts at character 4", 'FIND("_",A2,4) looks from character 4 and finds the next _ at character 10', "Length: 10 − 4 = 6 characters", "MID(A2,4,6) keeps search"],
      answer: "search. For DE_email_boxes the same formula finds the _ at character 9, and keeps 5 letters: email.",
    },
    mistakes: [
      { title: "Counting the letters by eye", text: "=MID(A2,4,6) is right for “search” and wrong for “email”. Let FIND count on each line." },
      { title: "Forgetting VALUE", text: "The cell shows 45 and SUM gives 0: it is a text that looks like a number." },
      { title: "Correcting inside the export", text: "Next week the export comes back with the same errors. A formula cleans it again; a correction by hand is lost." },
    ],
    checks: [
      q("trim", `${TEXT}.recall`, "“ email” and “email” do not add up together. What is wrong?", ["The first one starts with a space", "The first one is a number", "They are in two columns"], "A space is a character like another one. For SUMIF, these are two different words. TRIM takes the space away."),
      q("find", `${TEXT}.recall`, "What does FIND(\"_\",\"FR_email\") give?", ["3, the place of the sign", "2, the letters before it", "email, what comes after"], "F is 1, R is 2, and _ is 3. To keep only what is before, take 1 away: LEFT(A2,FIND(\"_\",A2)-1)."),
      q("mid", `${TEXT}.recall`, "In MID(A2,4,5), what is the 5?", ["How many characters to keep", "The character where it stops", "The number of the column"], "MID takes the start, then the length. From character 4, five characters go up to character 8."),
      q("digits", `${TEXT}.interpret`, "A column made with LEFT shows 45, 60 and 80. Its SUM is 0. Why?", ["LEFT brings back texts", "SUM needs four lines", "The numbers are too small"], "What is cut from a text stays a text, even when it is made of digits. VALUE(LEFT(…)) makes a number."),
      q("rule", `${TEXT}.interpret`, "One campaign is named “summer FR”, with no _. What do you do?", ["Show the line, and agree on one rule", "Hide the error with a 0", "Delete the line from the export"], "Its spend is real. If you hide it, the total by country is too low and nobody knows. The names are the problem to solve."),
      q("own-name", `${TEXT}.interpret`, "Why count apart the clicks of people who searched for the shop's name?", ["They already knew the shop", "They cost more than the others", "Their words are too short"], "These people were already looking for you. Mixed with the others, they make advertising look better at finding new customers than it is."),
    ],
    exercises: [
      ex("clean-names", 1, "One channel, three spellings", "sheet.clean-names", [...block("C", 2, 7), ...block("F", 2, 4), "F6"], `${TEXT}.apply`),
      ex("campaign-names", 2, "The country inside the campaign name", "sheet.campaign-names", [...block("CD", 2, 7), ...block("G", 2, 4)], `${TEXT}.apply`),
      ex("text-costs", 3, "Costs that arrived as text", "sheet.text-costs", [...block("CD", 2, 7), "G3", "G4"], `${TEXT}.apply`),
    ],
    professional: "Agree with your team on how campaigns are named: always the same parts, in the same order, with the same sign between them. It takes ten minutes once, and saves an hour of cleaning every month.",
  },
];
