// Chapter 2, continued — Working on tables in a spreadsheet: totals by
// category, lookups, checks. The formulas are those of sheet-tables@1
// (sheet/tables.mjs); they are written the same way in Excel, Google Sheets
// and LibreOffice (24.8 or later for XLOOKUP).

const ex = (id, level, title, generator, cells, skill) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf: Object.fromEntries(cells.map((c) => [c, skill])) });
const block = (cols, from, to) => [...cols].flatMap((c) => Array.from({ length: to - from + 1 }, (_, i) => c + (from + i)));
const q = (id, skill, question, options, explanation) => ({ id, skill, question, options, answer: 0, explanation });

const TOTALS = "analytics.table-totals", LOOKUP = "analytics.table-lookup", CHECK = "analytics.table-checks", REPORT = "analytics.table-report", FIRST = "analytics.sheet-start";

export const TABLE_LESSONS = [
  {
    id: "fin.sheet-first",
    chapter: "business",
    title: "Your first formulas",
    minutes: 12,
    summary: "Never used a spreadsheet? Multiply, add up, take away, and fill a column with one formula.",
    prerequisites: [],
    explain: [
      "A spreadsheet is a grid. Columns have letters, lines have numbers. Each cell has a name made of both: B2 is column B, line 2.",
      "A cell can hold a text, a number, or a formula. A formula starts with = and calculates: =B2*C2 multiplies what is in B2 by what is in C2. The signs are + to add, - to take away, * to multiply and / to divide.",
      "Write the names of the cells, not their numbers. If you type =24*3, the result never changes. With =B2*C2, a new price in B2 gives a new result at once.",
      "SUM adds up many cells: =SUM(D2:D4) adds everything from D2 to D4. The colon means “to”.",
      "Fill down copies a formula to the lines below and moves the line numbers for you: =B2*C2 becomes =B3*C3. When a cell must not move, write $ before its letter and its number: $B$1.",
    ],
    formula: { name: "First formulas", text: "=B2*C2     =SUM(D2:D4)     =B9-B8     =B4+$B$1", note: "$B$1 stays B1 when you fill down." },
    example: {
      context: "A shop sells 3 lamps at €24 and 2 boxes at €12. The prices are in B2 and B3, the quantities in C2 and C3.",
      steps: ["D2: =B2*C2 gives 24 × 3 = 72", "D3: =B3*C3 gives 12 × 2 = 24", "D4: =SUM(D2:D3) gives 72 + 24 = 96"],
      answer: "€96. If the price of a lamp goes up to €30, you change B2 only: D2 becomes 90 and the total 114.",
    },
    mistakes: [
      { title: "Forgetting the = sign", text: "B2*C2 without = is only a text. The cell shows what you typed." },
      { title: "Typing the result", text: "72 looks right today. When the price changes, it is wrong, and nothing tells you." },
      { title: "Letting a cell slide", text: "Filled down, =B4+B1 becomes =B5+B2. B2 is empty, so the delivery disappears without any error." },
    ],
    checks: [
      q("cell", `${FIRST}.recall`, "Which cell is in column C, line 4?", ["C4", "4C", "D3"], "The letter of the column first, then the number of the line."),
      q("equals", `${FIRST}.recall`, "You type B2*C2 and the cell shows B2*C2. What is missing?", ["The = sign at the start", "The word SUM at the start", "Parentheses around B2*C2"], "Without =, the spreadsheet takes it for a text."),
      q("range", `${FIRST}.recall`, "What does =SUM(B2:B6) add up?", ["Five cells, from B2 to B6", "Only two cells, B2 and B6", "Every cell of the column B"], "The colon means “to”: B2, B3, B4, B5 and B6."),
      q("follows", `${FIRST}.interpret`, "D2 holds =B2*C2. You change the price in B2. What happens to D2?", ["It changes at once", "It keeps its old result", "It shows an error"], "The formula reads the cell each time. This is why you write names of cells."),
      q("dollar", `${FIRST}.interpret`, "=B4+$B$1 is filled down one line. What does it become?", ["=B5+$B$1", "=B5+$B$2", "=B4+$B$1"], "B4 moves to B5. The signs $ keep B1 in its place."),
      q("typed", `${FIRST}.interpret`, "A colleague typed 96 in the total instead of a formula. What is the risk?", ["It stays 96 when the lines change", "The spreadsheet refuses to save it", "The other formulas stop working"], "A typed number does not follow. It is right today, and wrong after the next change."),
    ],
    exercises: [
      ex("amounts", 1, "The amount of each line", "sheet.first-amounts", block("D", 2, 5), `${FIRST}.apply`),
      ex("budget", 2, "A total, and what is left", "sheet.first-budget", ["B8", "B10"], `${FIRST}.apply`),
      ex("fee", 3, "The same delivery for every order", "sheet.first-fee", [...block("C", 4, 8), "C10"], `${FIRST}.apply`),
    ],
    professional: "Budgets, quotes, price lists, reports: most of them are made of these four formulas. The people who read your sheet click on the cells to see how you got there.",
  },
  {
    id: "fin.sheet-totals",
    chapter: "business",
    title: "Totals by category: SUMIF, COUNTIF",
    minutes: 20,
    summary: "Turn a long list of orders into one line per channel, per month or per product.",
    prerequisites: ["fin.sheet"],
    explain: [
      "A shop's data is a list: one line per order. A question is about groups: how much per channel, how many orders above €100? SUMIF adds only the lines you choose, COUNTIF counts them, AVERAGEIF gives their average.",
      "SUMIF reads like a sentence: look in this column, for this word, and add that column. Both columns must have the same number of lines.",
      "What to look for is called the criterion. It can be a cell (E2), a text between quotes (\"Search\"), a number, or a comparison between quotes (\">=100\"). Capital letters do not count; a space at the end of a word does.",
      "To compare with a cell, join the sign and the cell with &: \">=\"&E1. Between quotes, E1 would only be two characters.",
      "SUMIFS takes several conditions, all true at once. Careful: what to add comes first in SUMIFS, and last in SUMIF. COUNTIFS and AVERAGEIFS exist too.",
      "The lists never move when you fill down: fix them with $. The word to look for must move: leave it without $.",
    ],
    formula: { name: "Totals by category", text: "=SUMIF(where to look, what to look for, what to add)     =COUNTIF(where to look, what to look for)     =SUMIFS(what to add, list 1, criterion 1, list 2, criterion 2)", note: "In SUMIFS, what to add comes first." },
    example: {
      context: "B2:B5 holds the channels Search, Email, Search, Social. C2:C5 holds the amounts 80, 50, 120 and 30. What did Search bring?",
      steps: ["Look in B2:B5, for \"Search\": lines 1 and 3", "Add the same lines of C2:C5: 80 + 120 = 200", "=SUMIF(B2:B5,\"Search\",C2:C5) gives 200, and =COUNTIF(B2:B5,\"Search\") gives 2"],
      answer: "€200, from 2 orders: an average of €100 per order.",
    },
    mistakes: [
      { title: "Sorting and adding by hand", text: "It works once. With the next order, the total is wrong and nobody sees it." },
      { title: "Lists that slide when filled down", text: "Without $, B2:B11 becomes B3:B12 on the next line: the first order is lost, and no error is shown." },
      { title: "Adding up a table that already has a total", text: "If the range includes the line “Total”, everything is counted twice." },
    ],
    checks: [
      q("order", `${TOTALS}.recall`, "=SUMIF(B2:B9,\"Email\",C2:C9). Which cells are added?", ["Those of C2:C9 on the Email lines", "Those of B2:B9 that say Email", "All the cells from C2 to C9"], "SUMIF looks in the first range and adds the same lines of the third one."),
      q("ifs-order", `${TOTALS}.recall`, "What comes first in SUMIFS?", ["What to add", "The first list to look in", "The first word to look for"], "SUMIFS starts with what to add, because the number of conditions can change after it. SUMIF ends with it."),
      q("quotes", `${TOTALS}.recall`, "How do you count the amounts of at least the figure in E1?", ["=COUNTIF(B2:B9,\">=\"&E1)", "=COUNTIF(B2:B9,\">=E1\")", "=COUNTIF(B2:B9,>=E1)"], "The sign goes between quotes and & joins the figure of the cell. \">=E1\" compares with the letters E1."),
      q("zero", `${TOTALS}.interpret`, "SUMIF gives 0 for “Email”, but the list has Email orders. What is the likely reason?", ["The list says “Email ” with a space", "SUMIF does not work with words", "The amounts are not sorted"], "“Email ” and “Email” are two different texts. The word must be the same, spaces included."),
      q("total-check", `${TOTALS}.interpret`, "The totals by channel add up to €900, the list to €1,000. What does it tell you?", ["Some lines match no channel of the table", "SUMIF rounds the amounts too early", "One channel was counted twice"], "€100 belongs to a channel that the small table does not have, or that is spelled another way. Compare both totals every time."),
      q("dollar", `${TOTALS}.interpret`, "=SUMIF(B2:B11,E2,C2:C11) is filled down without $. What happens on the next line?", ["The first order is left out", "The result is always 0", "The same total is shown again"], "The ranges become B3:B12 and C3:C12: line 2 is no longer read, and nothing says so."),
    ],
    exercises: [
      ex("by-channel", 1, "Revenue and orders by channel", "sheet.sumif", block("FG", 2, 4), `${TOTALS}.apply`),
      ex("threshold", 2, "Orders above a limit", "sheet.threshold", block("E", 3, 6), `${TOTALS}.apply`),
      ex("pivot", 3, "A table by month and by channel", "sheet.pivot", block("FGH", 2, 4), `${TOTALS}.apply`),
    ],
    professional: "“Per channel”, “per month”, “per customer type”: most questions at work are a SUMIFS. Check that the parts add up to the whole before you send the table.",
  },
  {
    id: "fin.sheet-lookup",
    chapter: "business",
    title: "Bring a value from another table: XLOOKUP, VLOOKUP",
    minutes: 20,
    summary: "Find a price, a cost or a discount in a list, without copying it by hand.",
    prerequisites: ["fin.sheet-totals"],
    explain: [
      "Data lives in several tables: orders in one, prices in another. What links them is a code found in both. A lookup takes the code, finds its line in the other table, and brings back a figure of that line.",
      "XLOOKUP takes three parts: the value to find, the column where it is, the column to bring back. A fourth part says what to show if the value is not there.",
      "VLOOKUP is older and still in many files. It looks in the first column of a table and brings back the column with the number you give: 1 is the first one. End it with FALSE to find exactly the same value.",
      "Without FALSE, or with TRUE, VLOOKUP looks for the nearest value below. That is right for bands (discounts, delivery fees, tax) in a sorted table, and wrong for codes and names: it can bring back the price of another product.",
      "#N/A means “not in the list”. It is useful: it shows a missing code. IFERROR(formula, 0) replaces it, and then you must count what was missing.",
    ],
    formula: { name: "Lookups", text: "=XLOOKUP(value, where to look, what to bring back, if not found)     =VLOOKUP(value, table, column number, FALSE)     =IFERROR(formula, what to show if it fails)", note: "FALSE: exactly the same value. TRUE: the band it falls in, in a sorted table." },
    example: {
      context: "The price list has the codes B20, M10, C30 in F2:F4 and the prices 18, 12 and 25 in G2:G4. A2 holds M10. An order has 3 of them.",
      steps: ["Look for M10 in F2:F4: it is on the second line", "Bring back the second line of G2:G4: €12", "Amount: 3 × €12 = €36"],
      answer: "=XLOOKUP(A2,F2:F4,G2:G4) gives 12, and =VLOOKUP(A2,F2:G4,2,FALSE) gives the same.",
    },
    mistakes: [
      { title: "Forgetting FALSE", text: "VLOOKUP then brings back the nearest line. The figure looks normal, and it belongs to another product." },
      { title: "Typing the price by hand", text: "The day the price changes, some sheets have the old one and some the new one." },
      { title: "Hiding errors with 0", text: "A cost of 0 makes a margin of 100%. If you replace #N/A, show how many lines had it." },
    ],
    checks: [
      q("three-parts", `${LOOKUP}.recall`, "=XLOOKUP(A2,F2:F9,H2:H9). What does it bring back?", ["The figure of H on the line where F is A2", "The line number of A2 in the column F", "The first figure of H above A2"], "It finds A2 in the column F, then reads the column H on the same line."),
      q("col-number", `${LOOKUP}.recall`, "In =VLOOKUP(A2,F2:H9,3,FALSE), what is 3?", ["The third column of the table: H", "The third column of the sheet: C", "The number of lines to read"], "The columns are counted from the first one of the table: F is 1, G is 2, H is 3."),
      q("na", `${LOOKUP}.recall`, "A lookup shows #N/A. What does it mean?", ["The value is not in the list", "The price of this product is 0", "The formula has a missing part"], "Nothing in the list is exactly the value you look for. Often a code is new, or written another way."),
      q("true-or-false", `${LOOKUP}.interpret`, "Delivery costs €6 from 0 kg, €9 from 5 kg, €15 from 20 kg. How do you find the price for 7 kg?", ["VLOOKUP ending with TRUE", "VLOOKUP ending with FALSE", "XLOOKUP with three parts"], "7 kg is not in the table. TRUE finds the band it falls in: from 5 kg, so €9."),
      q("silent", `${LOOKUP}.interpret`, "Which mistake is the most dangerous?", ["A price found for another product", "A cell that shows #N/A", "A cell that shows #REF!"], "An error can be seen. A wrong but normal-looking price goes straight into the invoice."),
      q("zero-cost", `${LOOKUP}.interpret`, "Every missing cost was replaced by 0. What happens to the total margin?", ["It looks better than it is", "It looks worse than it is", "It does not change at all"], "A product that costs nothing earns its whole price. The margin is too high by the costs that are missing."),
    ],
    exercises: [
      ex("prices", 1, "Bring back the prices", "sheet.lookup", block("CD", 2, 6), `${LOOKUP}.apply`),
      ex("bands", 2, "A discount that depends on the basket", "sheet.bands", block("CD", 2, 6), `${LOOKUP}.apply`),
      ex("missing", 3, "Codes that are not in the list", "sheet.missing", [...block("CD", 2, 6), "D8", "D9"], `${LOOKUP}.apply`),
    ],
    professional: "Joining two tables on a code is the same idea as JOIN in SQL and merge in pandas. The question is the same as well: what happened to the lines that found no partner?",
  },
  {
    id: "fin.sheet-check",
    chapter: "business",
    title: "Check a sheet before you trust it",
    minutes: 20,
    summary: "Find amounts stored as text, repeated lines and gaps between two lists before they reach a report.",
    prerequisites: ["fin.sheet-lookup"],
    explain: [
      "An export is rarely clean, and a spreadsheet does not complain: SUM skips a text, counts a repeated line twice, and shows a total that looks fine. Five minutes of checks come before the first chart.",
      "Check 1, the figures are figures. COUNTA counts the filled cells, COUNT only the numbers. If they differ, some amounts are text: “45 EUR”, or a number with a space inside. Leave the title of the column out of the range.",
      "Check 2, one line is one thing. COUNTIF counts how many times a code is in the list. More than 1 is a repeat, or a real second payment: look before you remove anything.",
      "Check 3, the total agrees with another source: the bank, the accounts, last month's report. When it does not, compare line by line with a lookup. The gap column shows where to look.",
      "Keep the checks in the sheet, next to the total, so that the next person sees them and next month's data goes through them too.",
    ],
    formula: { name: "Three checks", text: "=COUNTA(B2:B9)-COUNT(B2:B9)     =COUNTIF($A$2:$A$9,A2)     =B2-XLOOKUP(A2,$F$2:$F$9,$G$2:$G$9,0)", note: "Amounts as text, times seen, gap with another list. Each of them has a value you expect: 0, 1 and 0." },
    example: {
      context: "The accounts say €500 for four orders. In the sheet, SUM gives €420. COUNTA gives 4 and COUNT gives 3.",
      steps: ["Gap: €500 − €420 = €80", "Amounts stored as text: 4 − 3 = 1", "One amount is text, and it must be the €80. The cell says “80 EUR”."],
      answer: "One cell explains the whole gap. Once it is corrected, SUM gives €500.",
    },
    mistakes: [
      { title: "Forcing the total to match", text: "Adding a line “correction: €80” makes the gap disappear, and the reason with it." },
      { title: "Removing repeats too fast", text: "Two payments with the same amount can be two real orders. Compare the code, not only the amount." },
    ],
    checks: [
      q("counta", `${CHECK}.recall`, "COUNTA(B2:B9) gives 8 and COUNT(B2:B9) gives 6. What does it mean?", ["Two cells hold text", "Two cells are empty", "Two cells are repeated"], "COUNTA counts everything that is filled, COUNT only the numbers. The two others are texts."),
      q("seen-twice", `${CHECK}.recall`, "=COUNTIF($A$2:$A$9,A2) gives 2. What does it say?", ["The code in A2 is there twice", "Two codes are missing", "The code in A2 is on line 2"], "It counts how many cells of the list hold the same code as A2, A2 itself included."),
      q("growing", `${CHECK}.recall`, "=COUNTIF($A$2:A5,A5) is on line 5. Which cells does it read?", ["From A2 down to its own line", "The whole column A", "Only the cell A5"], "The start is fixed by $, the end moves with the line. The first time a code is met, the count is 1."),
      q("sum-skips", `${CHECK}.interpret`, "One amount is written “1 200” with a space. What does SUM do?", ["It skips it and says nothing", "It reads it as 1,200", "It shows the error #VALUE!"], "For the sheet it is a text, and SUM only adds the numbers of a range. That is why COUNT is worth a look."),
      q("gap-zero", `${CHECK}.interpret`, "The total gap between two lists is €0. Can you stop there?", ["No: two gaps can cancel out", "Yes: the two lists are equal", "Yes, if both have as many lines"], "+€20 on one order and −€20 on another give 0. Count the lines with a gap as well."),
      q("keep-check", `${CHECK}.interpret`, "The checks are all good today. What do you do with them?", ["Leave them in the sheet", "Delete them to keep it tidy", "Replace them by their values"], "The data will change next month. A check that stays in the sheet works again by itself."),
    ],
    exercises: [
      ex("text-amounts", 1, "Amounts stored as text", "sheet.text-amounts", block("E", 3, 6), `${CHECK}.apply`),
      ex("duplicates", 2, "Payments listed twice", "sheet.duplicates", [...block("CD", 2, 8), "B10", "B11"], `${CHECK}.apply`),
      ex("reconcile", 3, "The shop against the bank", "sheet.reconcile", [...block("CD", 2, 7), "D9", "D10", "D11"], `${CHECK}.apply`),
    ],
    professional: "The person who says “the total is right, here is how I checked” is the one whose figures get used. Checks take minutes; a wrong figure in a meeting takes months to forget.",
  },
  {
    id: "fin.sheet-report",
    chapter: "business",
    title: "Build the Monday report",
    minutes: 30,
    summary: "From a raw export to three lines that people can trust, with the checks beside them.",
    prerequisites: ["fin.sheet-check"],
    explain: [
      "Every Monday, someone turns an export into a small table: revenue and margin by channel, compared with last month. The formulas are the ones you know. What is new is the order of work.",
      "First, one line at a time. Add columns next to the data, each one answering a single question: do I keep this line? what is its price? how much does it bring? Then only, add up by group.",
      "A rate is never added or averaged from the lines. Take the totals of the group, then divide: margin of a channel = its total margin ÷ its total revenue.",
      "A comparison has two lists, and they are never the same. A new channel has no past: its change in percent does not exist. A channel that stopped is not in today's list: take each total from its own list.",
      "Finish with the checks, under the table: what is not in it, how many lines were repeated, how many codes had no price. The report is short; the checks say what it leaves out.",
    ],
    formula: { name: "A report, in order", text: "1. one line: =quantity*XLOOKUP(code, codes, prices, 0)     2. by group: =SUMIF(groups, this group, amounts)     3. rates: =(revenue-cost)/revenue*100     4. what is missing: =total-SUM(groups)", note: "Rates come from the totals of the group, never from the average of the lines." },
    example: {
      context: "Email made two sales. One brought €100 with a margin of 10%, the other €900 with a margin of 50%. What is the margin of Email?",
      steps: ["Margin in euros: 10% of 100 is €10, and 50% of 900 is €450", "Total margin: 10 + 450 = €460. Total revenue: 100 + 900 = €1,000", "460 ÷ 1,000 × 100 = 46%"],
      answer: "46%. The average of the two rates, 30%, forgets that the second sale is nine times bigger.",
    },
    mistakes: [
      { title: "Everything in one formula", text: "It may work, but nobody can check it. One column per question, and each figure can be followed back to its line." },
      { title: "A report without its gaps", text: "If one channel is not in the table, the totals are right and the picture is wrong. Show the line “not in the table”." },
      { title: "A change of 0% for a new channel", text: "0% would mean “the same as last month”. If the cell must hold a number, say beside it that the channel is new." },
    ],
    checks: [
      q("first-step", `${REPORT}.recall`, "You have an export with codes and quantities. What do you compute first?", ["The revenue of each line", "The revenue of each channel", "The margin rate of the shop"], "Groups are made of lines. Once each line has its revenue, SUMIF does the rest."),
      q("rate", `${REPORT}.recall`, "How is the margin rate of a channel computed?", ["From the totals of the channel", "As the average of its lines", "As the sum of its lines"], "Total margin divided by total revenue. An average of rates gives a small sale the same weight as a big one."),
      q("order-of-work", `${REPORT}.recall`, "Where do the checks go?", ["In the sheet, next to the report", "In a message, if someone asks", "In a copy that you keep at home"], "The person who reads the total must see, at the same time, what it leaves out."),
      q("stopped", `${REPORT}.interpret`, "Your table starts from this month's channels. What can it not show?", ["A channel that stopped selling", "A channel that is new this month", "A channel that sells much less"], "It has no line in today's list, so no formula looks for it. Compare the total with last month's own total."),
      q("gap", `${REPORT}.interpret`, "The channels of the report add up to €9,200, the export to €10,000. What do you send?", ["The report, with a line for the €800", "The report, with €800 added to Search", "The report as it is, €800 is small"], "The gap has a reason: a channel that is not in the table, perhaps. Say it is there until you know it."),
      q("new-channel", `${REPORT}.interpret`, "A channel made €0 last month and €3,000 this month. What is its change in percent?", ["There is none: it is new", "+3,000%, and that is great", "+100%, as it doubled from 0"], "A percentage compares with a starting amount. From 0, there is nothing to compare with: give the euros."),
    ],
    exercises: [
      ex("months", 1, "This month and last month", "sheet.months", [...block("CDE", 2, 5), "B7", "C7", "D7", "E7"], `${REPORT}.apply`),
      ex("margin-report", 2, "Revenue and margin by channel", "sheet.margin-report", [...block("DE", 2, 9), ...block("LM", 2, 4)], `${REPORT}.apply`),
      ex("report-checks", 3, "The raw export, and its traps", "sheet.report-checks", [...block("EF", 2, 9), ...block("L", 2, 4), ...block("L", 6, 9)], `${REPORT}.apply`),
    ],
    professional: "A good report answers two questions: what happened, and what is not in here. The second one is why the first one is believed.",
  },
];
