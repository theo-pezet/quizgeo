// Chapter 2, continued — Texts and dates in a spreadsheet. The formulas are
// those of sheet-texts@1 and sheet-dates@1 (sheet/texts.mjs, sheet/dates.mjs).

const ex = (id, level, title, generator, cells, skill) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf: Object.fromEntries(cells.map((c) => [c, skill])) });
const block = (cols, from, to) => [...cols].flatMap((c) => Array.from({ length: to - from + 1 }, (_, i) => c + (from + i)));
const q = (id, skill, question, options, explanation) => ({ id, skill, question, options, answer: 0, explanation });

const TEXT = "analytics.text-cleaning", DATES = "analytics.sheet-dates";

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
  {
    id: "fin.sheet-dates",
    chapter: "business",
    title: "Days, weeks and months in a sheet",
    minutes: 25,
    summary: "Count the days between two dates, total a month to its last day, and compare a Monday with a Monday.",
    prerequisites: ["fin.sheet-text"],
    explain: [
      "For a spreadsheet, a date is a number: one more every day. 4 May 2026 is 46146, and 5 May is 46147. The cell only shows it as a date. So the days between two dates are a subtraction: =C2-B2.",
      "If a result shows 46146 where you wait for a date, nothing is wrong: give the cell the date format. If a date does not move to the right of its cell, it may be a text, and no formula can count with it.",
      "A month has 28, 29, 30 or 31 days, so never add 30. EDATE(D2,1) gives the same day one month later, and EOMONTH(D2,0) the last day of the month.",
      "To total a month, take its first day, included, and stop before the first day of the next one. The condition is the same for every month, and the last evening is not lost.",
      "WEEKDAY(A2,2) gives the day of the week: 1 for Monday, 7 for Sunday. Most shops do not sell the same on a Tuesday and on a Saturday, so compare each day with the same day of another week.",
      "4/5/2026 is 4 May in Paris and April 5 in New York. In a file you share, write 2026-05-04: year, month, day. It is read in one way, and it sorts in the order of time.",
    ],
    formula: { name: "Dates that count", text: '=C2-B2     =EDATE(D2,1)     =SUMIFS($B$2:$B$11,$A$2:$A$11,">="&D2,$A$2:$A$11,"<"&D3)     =WEEKDAY(A2,2)', note: "Days between two dates, next month, revenue of the month that starts in D2 and stops before D3, day of the week from Monday." },
    example: {
      context: "An order was placed on 27 February 2026 and delivered on 3 March. The shop promises 3 days. Is it late?",
      steps: ["February 2026 has 28 days: from the 27th to the 28th, 1 day", "From 28 February to 3 March, 3 days", "Together: 1 + 3 = 4 days, and 4 is more than 3"],
      answer: "Yes, by one day. With 3 − 27, the numbers of the days alone would give −24.",
    },
    mistakes: [
      { title: "Counting with the number of the day", text: "=DAY(C2)-DAY(B2) is right inside one month, and wrong as soon as the delivery is in the next one." },
      { title: "Losing the last day", text: "“Until 31 March” drops the sales of that evening when the export also holds the hour. “Before 1 April” keeps them all." },
      { title: "A bad Monday", text: "Monday is often lower than Sunday. Before you call a meeting, look at the Monday of last week." },
    ],
    checks: [
      q("subtract", `${DATES}.recall`, "B2 is 28 February 2026 and C2 is 2 March 2026. What does =C2-B2 give?", ["2", "−26", "4"], "A date is a number of days. 1 March is one day later, 2 March is two days later."),
      q("format", `${DATES}.recall`, "=EDATE(D2,1) shows 46174 in the cell. What do you do?", ["Give the cell the date format", "Divide the result by 30", "Type the date in its place"], "46174 is 1 June 2026, shown as a number. Only the format of the cell changes, never its value."),
      q("next-month", `${DATES}.recall`, "D2 is 1 January. Which formula always gives 1 February?", ["=EDATE(D2,1)", "=D2+30", "=MONTH(D2)+1"], "D2+30 gives 31 January. MONTH(D2)+1 gives 2, the number of the month, and not a date."),
      q("monday-sunday", `${DATES}.interpret`, "On Monday, revenue is 35% lower than on Sunday. What do you look at first?", ["The Monday of the week before", "The budget of the adverts", "The prices of the products"], "Monday may simply be a quieter day. Compared with the last Monday, you see if something really changed."),
      q("month-unfinished", `${DATES}.interpret`, "It is 12 May. May has €4,000, April had €9,000. What do you say?", ["May is not finished: compare 12 days", "May is 56% lower than April", "April was an exception"], "Twelve days against thirty say nothing. Compare 1 to 12 May with 1 to 12 April, and look at the weekends in each."),
      q("which-date", `${DATES}.interpret`, "A supplier writes 03/04/2026. What do you do?", ["Ask: 3 April or 4 March?", "Read it as 3 April", "Read it as 4 March"], "Both readings exist, and nothing in the cell says which one is right. Ask once, then agree on 2026-04-03."),
    ],
    exercises: [
      ex("delivery-days", 1, "Late, or on time?", "sheet.delivery-days", [...block("D", 2, 8), "G3", "G4", "G5"], `${DATES}.apply`),
      ex("month-totals", 2, "Three months over a new year", "sheet.month-totals", ["D3", "D4", "D5", "E2", "E3", "E4", "E7"], `${DATES}.apply`),
      ex("weekdays", 3, "Monday is not Sunday", "sheet.weekdays", [...block("C", 2, 15), "F2", "F3", "F5", "F6"], `${DATES}.apply`),
    ],
    professional: "Write the period on every figure: “1 to 12 May, against 1 to 12 April”. It takes one short line, and it avoids the question that ruins the meeting.",
  },
];
