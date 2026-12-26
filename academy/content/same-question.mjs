// Library > Compare: the same question on the same small tables, in a
// spreadsheet, in SQL, in Python (pandas) and in JavaScript. Data and code are
// shown as written here; the tests run each one and check that all four give
// `answer` (same-question.test.mjs).

export const ORDERS = [
  { id: "O1", channel: "Search", code: "M10", amount: 40 },
  { id: "O2", channel: "Email", code: "B20", amount: 25 },
  { id: "O3", channel: "Search", code: "C30", amount: 60 },
  { id: "O4", channel: "Social", code: "M10", amount: 40 },
  { id: "O5", channel: "Email", code: "Z99", amount: 15 },
];
export const PRODUCTS = [
  { code: "M10", cost: 8 },
  { code: "B20", cost: 10 },
  { code: "C30", cost: 12 },
];

// The same two tables as a sheet: orders in A1:D6, products in F1:G4.
export const SHEET = {
  A1: "id", B1: "channel", C1: "code", D1: "amount", F1: "code", G1: "cost",
  ...Object.fromEntries(ORDERS.flatMap((o, i) => [["A" + (i + 2), o.id], ["B" + (i + 2), o.channel], ["C" + (i + 2), o.code], ["D" + (i + 2), o.amount]])),
  ...Object.fromEntries(PRODUCTS.flatMap((p, i) => [["F" + (i + 2), p.code], ["G" + (i + 2), p.cost]])),
};

export const TOOLS = [
  { key: "sheet", name: "Spreadsheet" },
  { key: "sql", name: "SQL" },
  { key: "python", name: "Python (pandas)" },
  { key: "js", name: "JavaScript" },
];

// `sheetGives`: a formula fills one cell; the sentence says which one.
// `practise`: the activity of each lab where this is learnt.
export const SAME_QUESTIONS = [
  {
    id: "group",
    question: "How much did each channel bring in?",
    idea: "Group, then add",
    answer: { Search: 100, Email: 40, Social: 40 },
    sheet: '=SUMIF(B2:B6,"Search",D2:D6)',
    sheetGives: [100, "100 for Search. One formula per channel, filled down with $."],
    sql: "SELECT channel, SUM(amount) AS revenue\nFROM orders\nGROUP BY channel",
    python: 'orders.groupby("channel")["amount"].sum()',
    js: "const totals = {};\nfor (const order of orders) {\n  totals[order.channel] = (totals[order.channel] ?? 0) + order.amount;\n}\ntotals",
    trap: "SQL, pandas and JavaScript find the channels by themselves. The sheet only knows the ones you typed: a new channel is missing from the table, and nothing says so. Compare with the full total.",
    practise: { sheet: "fin.sheet-totals", sql: "py8.group", python: "py3.pd-groups", js: "atlas.forms-steps-build" },
  },
  {
    id: "filter",
    question: "How many orders are €40 or more?",
    idea: "Keep some lines, then count",
    answer: 3,
    sheet: '=COUNTIF(D2:D6,">=40")',
    sheetGives: [3, "3"],
    sql: "SELECT COUNT(*) AS large_orders\nFROM orders\nWHERE amount >= 40",
    python: 'int((orders["amount"] >= 40).sum())',
    js: "orders.filter((order) => order.amount >= 40).length",
    trap: "“€40 or more” is >=, “more than €40” is >. Two orders are exactly at €40, so the wrong sign gives 1 and not 3. Always test the limit itself.",
    practise: { sheet: "fin.sheet-totals", sql: "py8.select-where", python: "py3.pd-filter", js: "atlas.forms-steps-functions" },
  },
  {
    id: "join",
    question: "What is the cost of each order's product?",
    idea: "Bring a value from another table",
    answer: { O1: 8, O2: 10, O3: 12, O4: 8, O5: null },
    sheet: "=XLOOKUP(C2,F2:F4,G2:G4)",
    sheetGives: [8, "8 for O1. On the line of O5, it gives #N/A: Z99 is not in the list."],
    sql: "SELECT orders.id, products.cost\nFROM orders\nLEFT JOIN products ON products.code = orders.code\nORDER BY orders.id",
    python: 'orders.merge(products, on="code", how="left")[["id", "cost"]]',
    js: "orders.map((order) => {\n  const product = products.find((p) => p.code === order.code);\n  return { id: order.id, cost: product ? product.cost : null };\n})",
    trap: "The code Z99 has no product. LEFT JOIN and how=\"left\" keep the order with an empty cost. A plain JOIN, or merge without how, drops the order without a word.",
    practise: { sheet: "fin.sheet-lookup", sql: "py8.left-join", python: "py3.pd-merge", js: "atlas.forms-steps-find" },
  },
  {
    id: "missing",
    question: "Which orders have a code that is not in the list?",
    idea: "Find what has no partner",
    answer: ["O5"],
    sheet: "=COUNTIF(F2:F4,C6)",
    sheetGives: [0, "0 on the line of O5: its code is not there. The other lines give 1."],
    sql: "SELECT orders.id\nFROM orders\nLEFT JOIN products ON products.code = orders.code\nWHERE products.code IS NULL",
    python: 'orders[~orders["code"].isin(products["code"])]["id"].tolist()',
    js: "orders\n  .filter((order) => !products.some((p) => p.code === order.code))\n  .map((order) => order.id)",
    trap: "In SQL, an empty value is found with IS NULL. “= NULL” is never true: the query runs, gives nothing, and everything looks fine.",
    practise: { sheet: "fin.sheet-check", sql: "py8.null", python: "py3.pd-missing", js: "atlas.forms-steps-find" },
  },
  {
    id: "largest",
    question: "Which order is the largest?",
    idea: "Sort, or keep the best so far",
    answer: "O3",
    sheet: "=XLOOKUP(MAX(D2:D6),D2:D6,A2:A6)",
    sheetGives: ["O3", "O3"],
    sql: "SELECT id\nFROM orders\nORDER BY amount DESC, id\nLIMIT 1",
    python: 'orders.sort_values(["amount", "id"], ascending=[False, True]).iloc[0]["id"]',
    js: "[...orders].sort((a, b) => b.amount - a.amount)[0].id",
    trap: "If two orders are equal, which one comes first? Say it with a second column, such as id. In JavaScript, sort changes the list itself: [...orders] sorts a copy.",
    practise: { sheet: "fin.sheet-lookup", sql: "py8.best-of-each", python: "py3.pd-top", js: "atlas.forms-list-sorting" },
  },
  {
    id: "share",
    question: "Which share of the revenue comes from Search, in percent?",
    idea: "A part divided by the whole",
    answer: 55.56,
    sheet: '=ROUND(SUMIF(B2:B6,"Search",D2:D6)/SUM(D2:D6)*100,2)',
    sheetGives: [55.56, "55.56"],
    sql: "SELECT ROUND(100.0 * SUM(CASE WHEN channel = 'Search' THEN amount ELSE 0 END)\n  / SUM(amount), 2) AS share\nFROM orders",
    python: 'search = orders[orders["channel"] == "Search"]["amount"].sum()\nround(float(search / orders["amount"].sum() * 100), 2)',
    js: "const add = (list) => list.reduce((sum, order) => sum + order.amount, 0);\nconst search = add(orders.filter((order) => order.channel === \"Search\"));\nMath.round((search / add(orders)) * 10000) / 100",
    trap: "In many databases, a whole number divided by a whole number loses its decimals: 100 / 180 is 0. Writing 100.0 first avoids it.",
    practise: { sheet: "fin.sheet-totals", sql: "py8.month-change", python: "py3.pd-shares", js: "atlas.forms-steps-loop" },
  },
  {
    id: "repeated",
    question: "Which product codes were ordered more than once?",
    idea: "Count each value, keep the counts above 1",
    answer: ["M10"],
    sheet: "=COUNTIF(C2:C6,C2)",
    sheetGives: [2, "2 on the line of O1: M10 is there twice. A code seen once gives 1."],
    sql: "SELECT code\nFROM orders\nGROUP BY code\nHAVING COUNT(*) > 1",
    python: 'counts = orders["code"].value_counts()\ncounts[counts > 1].index.tolist()',
    js: "const count = {};\nfor (const order of orders) {\n  count[order.code] = (count[order.code] ?? 0) + 1;\n}\nObject.keys(count).filter((code) => count[code] > 1)",
    trap: "WHERE keeps lines before the count, HAVING keeps groups after it. For order numbers, a repeat is often a mistake; for product codes, it is good news.",
    practise: { sheet: "fin.sheet-check", sql: "py8.came-back", python: "py3.pd-repeated", js: "atlas.forms-steps-build" },
  },
  {
    id: "band",
    question: "Is each order “large” (from €40) or “small”?",
    idea: "One word per line, from a condition",
    answer: { O1: "large", O2: "small", O3: "large", O4: "large", O5: "small" },
    sheet: '=IF(D2>=40,"large","small")',
    sheetGives: ["large", "large for O1. Filled down, one word per line."],
    sql: "SELECT id, CASE WHEN amount >= 40 THEN 'large' ELSE 'small' END AS size\nFROM orders\nORDER BY id",
    python: 'orders["size"] = ["large" if amount >= 40 else "small" for amount in orders["amount"]]\norders[["id", "size"]]',
    js: "orders.map((order) => ({ id: order.id, size: order.amount >= 40 ? \"large\" : \"small\" }))",
    trap: "What happens to an order without an amount? In SQL it goes to ELSE and becomes “small”. Decide it, and write it, before someone else finds out.",
    practise: { sheet: "fin.sheet-lookup", sql: "py8.null", python: "py0.roas-action", js: "atlas.forms-steps-functions" },
  },
  {
    id: "piece",
    question: "How much did each product family bring in? The first letter of the code is the family.",
    idea: "Read a piece of a text, then group",
    answer: { M: 80, B: 25, C: 60, Z: 15 },
    sheet: '=SUMIF(C2:C6,"M*",D2:D6)',
    sheetGives: [80, "80 for M. The star means “anything after”. With =LEFT(C2,1) in a new column, one SUMIF per family does it."],
    sql: "SELECT SUBSTR(code, 1, 1) AS family, SUM(amount) AS revenue\nFROM orders\nGROUP BY family",
    python: 'orders.groupby(orders["code"].str[0])["amount"].sum()',
    js: "const totals = {};\nfor (const order of orders) {\n  const family = order.code[0];\n  totals[family] = (totals[family] ?? 0) + order.amount;\n}\ntotals",
    trap: "The first letter is number 1 in a spreadsheet and in SQL, and number 0 in Python and JavaScript. When the piece has no fixed length, look for the sign that ends it.",
    practise: { sheet: "fin.sheet-text", sql: "py8.campaign-country", python: "py9.text-pieces", js: "atlas.forms-steps-build" },
  },
];
