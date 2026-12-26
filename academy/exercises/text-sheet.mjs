// Spreadsheet exercises on texts (sheet-texts@1): names typed by hand, codes
// inside a campaign name, amounts that arrived as text. Expected values are
// computed here in plain JavaScript, never with the formula evaluator, and the
// hidden variants change the words and their lengths.

import { build, down, grid, mixed } from "./tables-sheet.mjs";

const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const CHANNELS = ["search", "email", "social"];

// The same word, as three people would type it.
const HANDS = [(w) => w, (w) => ` ${w}`, (w) => `${w} `, (w) => w.toUpperCase(), (w) => w[0].toUpperCase() + w.slice(1), (w) => ` ${w[0].toUpperCase()}${w.slice(1)}`, (w) => `${w.toUpperCase()}  `];
export function sheetCleanNames(seed) {
  return build("sheet.clean-names", seed, {
    texts: true,
    draw: (r, k) => {
      // One line is about a channel the table forgot.
      const words = mixed(r, [...CHANNELS, r.pick(CHANNELS), r.pick(CHANNELS), r.pick(["radio", "press"])]);
      return { rows: words.map((w, i) => ({ word: w, typed: HANDS[(i + k + r.int(0, 1)) % HANDS.length](w), orders: r.int(11, 60) })) };
    },
    cells: ({ rows }) => ({ ...grid(["Channel, as typed", "Orders", "Clean name"], rows.map((x) => [x.typed, x.orders, null])), E1: "Channel", F1: "Orders", ...down("E", 2, 4, (_, i) => CHANNELS[i]), E6: "Not in the table" }),
    expected: ({ rows }) => ({ ...down("C", 2, 7, (_, i) => rows[i].word), ...down("F", 2, 4, (_, i) => sum(rows.filter((x) => x.word === CHANNELS[i]).map((x) => x.orders))), F6: sum(rows.filter((x) => !CHANNELS.includes(x.word)).map((x) => x.orders)) }),
    labels: (cell) => (cell[0] === "C" ? `the channel of line ${cell.slice(1)}, in small letters, with no space around it` : cell === "F6" ? "orders of column B that are not in F2:F4" : `orders of ${CHANNELS[cell.slice(1) - 2]}`),
    context: "Three people typed the channel of each order. For you, “Email”, “ email” and “EMAIL ” are one channel. For a spreadsheet, a space makes another word. The sign ␣ shows these spaces.",
    question: "Write the clean name in C, then the orders of each channel in F. In F6, count the orders that the table leaves out.",
    hints: [
      "Two functions, one inside the other: TRIM takes the spaces away, LOWER writes in small letters.",
      "F2 adds the orders whose clean name is E2: SUMIF, on column C. F6 is the total of B minus the total of F2:F4.",
      "C2: =LOWER(TRIM(A2))   F2: =SUMIF($C$2:$C$7,E2,$B$2:$B$7)   F6: =SUM(B2:B7)-SUM(F2:F4)",
    ],
    steps: ["C2: =LOWER(TRIM(A2)), then fill down", "F2: =SUMIF($C$2:$C$7,E2,$B$2:$B$7), then fill down", "F6: =SUM(B2:B7)-SUM(F2:F4). It is not 0: one line has a channel that is not in the table. Add it, or say so under the report", "With SUMIF on column A, the names with a space would be missing from F too. Column A stays as it came: you can always check it."],
    takeaway: "Clean in a new column, never over the data. Then add up from the clean column, and show what the table leaves out.",
  });
}

const COUNTRIES = ["FR", "DE", "ES"], KINDS = ["search", "social", "email", "shopping", "video"], GOODS = ["lamps", "shelves", "desk", "outlet", "box"];
export function sheetCampaignNames(seed) {
  return build("sheet.campaign-names", seed, {
    texts: true,
    draw: (r) => {
      const countries = mixed(r, [...COUNTRIES, ...COUNTRIES]), kinds = mixed(r, [...KINDS, r.pick(KINDS)]);
      return { rows: countries.map((country, i) => ({ country, kind: kinds[i], goods: r.pick(GOODS), spend: r.step(100, 900, 10) })) };
    },
    cells: ({ rows }) => ({ ...grid(["Campaign", "Spend (€)", "Country", "Channel"], rows.map((x) => [`${x.country}_${x.kind}_${x.goods}`, x.spend, null, null])), F1: "Country", G1: "Spend (€)", ...down("F", 2, 4, (_, i) => COUNTRIES[i]) }),
    expected: ({ rows }) => ({ ...down("C", 2, 7, (_, i) => rows[i].country), ...down("D", 2, 7, (_, i) => rows[i].kind), ...down("G", 2, 4, (_, i) => sum(rows.filter((x) => x.country === COUNTRIES[i]).map((x) => x.spend))) }),
    labels: (cell) => (cell[0] === "C" ? `country of line ${cell.slice(1)}: the first two letters` : cell[0] === "D" ? `channel of line ${cell.slice(1)}: what is between the two _` : `spend of ${COUNTRIES[cell.slice(1) - 2]}`),
    context: "The advertising tool only gives the name of the campaign. Your team always writes it in the same way: country_channel_product. So the country and the channel are already there, inside the name.",
    question: "Take out the country in C and the channel in D. Then add up the spend of each country in G.",
    hints: [
      "The country always has two letters: LEFT. The channel starts at character 4, but its length changes: look for the second _.",
      'FIND("_",A2,4) gives the place of the first _ after character 4. The channel stops just before it. In Excel 365, TEXTBEFORE and TEXTAFTER do the same.',
      'C2: =LEFT(A2,2)   D2: =MID(A2,4,FIND("_",A2,4)-4)   or =TEXTBEFORE(TEXTAFTER(A2,"_"),"_")   G2: =SUMIF($C$2:$C$7,F2,$B$2:$B$7)',
    ],
    steps: ['C2: =LEFT(A2,2), then fill down', 'D2: =MID(A2,4,FIND("_",A2,4)-4), then fill down', "For FR_email_desk, the second _ is character 9. 9 − 4 = 5 letters from character 4: email", "G2: =SUMIF($C$2:$C$7,F2,$B$2:$B$7), then fill down"],
    takeaway: "A name written with a rule is a small table. The rule matters more than the formula: agree on it with the team before the first campaign.",
  });
}

const SHOPS = ["pine", "cedar", "birch"], OTHERS = ["oak shelf", "desk lamp", "wooden box", "floor lamp", "small desk"];
const capital = (w) => w[0].toUpperCase() + w.slice(1);
const OWN = [(n) => `${n} shop`, (n) => `Harbor and ${capital(n)}`, (n) => `${n.toUpperCase()} lamp`, (n) => `lamp harbor ${n}`, (n) => `${n} shelf`];
const euros = (x) => `${Math.floor(x).toLocaleString("en-GB")}.${String(Math.round(x * 100) % 100).padStart(2, "0")} EUR`;
export function sheetTextCosts(seed) {
  return build("sheet.text-costs", seed, {
    texts: true,
    draw: (r, k) => {
      const shop = SHOPS[k % 3]; // typed inside a formula, the name fails
      const own = mixed(r, OWN).slice(0, 2 + ((k + 1) % 3)).map((make) => make(shop)), rows = mixed(r, [...own.map((words) => ({ words, own: true })), ...mixed(r, OTHERS).slice(0, 6 - own.length).map((words) => ({ words, own: false }))]);
      // Amounts with and without a comma: their length changes.
      return { shop, rows: rows.map((x, i) => ({ ...x, cost: (i + k) % 3 ? r.int(1200, 98000) / 100 : r.int(100000, 420000) / 100 })) };
    },
    cells: ({ rows, shop }) => ({ ...grid(["Words searched", "Cost, as exported", "Cost (€)", "Type"], rows.map((x) => [x.words, euros(x.cost), null, null])), F1: "Name to look for", G1: shop, F3: "Shop (€)", F4: "Other (€)" }),
    expected: ({ rows }) => ({ ...down("C", 2, 7, (_, i) => rows[i].cost), ...down("D", 2, 7, (_, i) => (rows[i].own ? "Shop" : "Other")), G3: sum(rows.filter((x) => x.own).map((x) => x.cost)), G4: sum(rows.filter((x) => !x.own).map((x) => x.cost)) }),
    labels: (cell) => (cell[0] === "C" ? `the cost of line ${cell.slice(1)}, as a number` : cell[0] === "D" ? `Shop if the words of line ${cell.slice(1)} hold the name in G1, Other if not` : cell === "G3" ? "cost of the lines Shop" : "cost of the lines Other"),
    context: "The export writes each cost as a text, such as “1,290.50 EUR”: SUM would give 0. And some people searched for the shop itself. They already know it, so their clicks are counted apart.",
    question: "Turn each cost into a number in C. In D, write Shop when the words hold the name in G1, with or without capitals, and Other when they do not. Then the cost of each type in G.",
    hints: [
      "Take “ EUR” away with SUBSTITUTE, then VALUE makes a number. To know if a name is inside a text, SEARCH gives its place, or an error.",
      'IF(ISNUMBER(SEARCH(…)), "Shop", "Other") answers for one line. SEARCH does not look at capitals; FIND does.',
      'C2: =VALUE(SUBSTITUTE(B2," EUR",""))   D2: =IF(ISNUMBER(SEARCH($G$1,A2)),"Shop","Other")   G3: =SUMIF(D2:D7,"Shop",C2:C7)   G4: =SUMIF(D2:D7,"Other",C2:C7)',
    ],
    steps: ['C2: =VALUE(SUBSTITUTE(B2," EUR","")), then fill down', 'D2: =IF(ISNUMBER(SEARCH($G$1,A2)),"Shop","Other"), then fill down', 'G3: =SUMIF(D2:D7,"Shop",C2:C7)   G4: =SUMIF(D2:D7,"Other",C2:C7)', "Check: G3 + G4 is the total of column C."],
    takeaway: "A cost is a number before it is a cost. And a click on your own name is not a customer that advertising found: always show it apart.",
  });
}

export const TEXT_SOLUTIONS = {
  "sheet.clean-names": { ...down("C", 2, 7, (r) => `=LOWER(TRIM(A${r}))`), ...down("F", 2, 4, (r) => `=SUMIF($C$2:$C$7,E${r},$B$2:$B$7)`), F6: "=SUM(B2:B7)-SUM(F2:F4)" },
  "sheet.campaign-names": { ...down("C", 2, 7, (r) => `=LEFT(A${r},2)`), ...down("D", 2, 7, (r) => `=MID(A${r},4,FIND("_",A${r},4)-4)`), ...down("G", 2, 4, (r) => `=SUMIF($C$2:$C$7,F${r},$B$2:$B$7)`) },
  "sheet.text-costs": { ...down("C", 2, 7, (r) => `=VALUE(SUBSTITUTE(B${r}," EUR",""))`), ...down("D", 2, 7, (r) => `=IF(ISNUMBER(SEARCH($G$1,A${r})),"Shop","Other")`), G3: '=SUMIF(D2:D7,"Shop",C2:C7)', G4: '=SUMIF(D2:D7,"Other",C2:C7)' },
};
