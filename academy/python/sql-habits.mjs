// Slips in a query that SQLite reports a few words too late, or with a word that
// says nothing (near ","): the shape of the query tells which one it is. Many come
// from Python or from a spreadsheet. sql-habits.test.mjs runs each slip, and the
// corrected query, in SQLite.
const near = (word) => new RegExp(`^near "${word}": syntax error`, "i");
const FROM = near("FROM"), SELECT = near("SELECT"), WORD = near("\\w+"), COMMA = near(","), OPEN = near("\\("), END = /^incomplete input/;

// [what SQLite says, what the query looks like without its texts, advice]
const SHAPES = [
  // Python and spreadsheets
  [OPEN, /\b\w+\.(upper|lower|strip|startswith|endswith|contains|replace|count)\s*\(/i, (m) => ({
    upper: "In SQL, the function comes first: UPPER(name).", lower: "In SQL, the function comes first: LOWER(name).", strip: "In SQL, the function comes first: TRIM(name).",
    replace: "In SQL, the function comes first: REPLACE(name, 'a', 'b').", count: "In SQL, the function comes first: COUNT(name).",
    startswith: "In SQL, the start of a text is tested with name LIKE 'L%'.", endswith: "In SQL, the end of a text is tested with name LIKE '%p'.", contains: "In SQL, a word inside a text is tested with name LIKE '%amp%'.",
  })[m[1].toLowerCase()]],
  [/^no such column: None$/, /\bNone\b/, "None is Python. In SQL, “no value” is tested with stock IS NULL, or stock IS NOT NULL."],
  [/^no such (?:table|column): /, /\bIN\s*\[/i, "In SQL, the list goes in round brackets: name IN ('Lamp', 'Desk')."],
  [/^near "&": syntax error/, /&&/, "SQL writes AND, not &&."],
  [/^unrecognized token: "#"/, /#/, "In SQL, a comment starts with --, not with #."],
  [near("/"), /\/\//, "In SQL, a comment starts with --, not with //."],
  [/^near "(?:FROM|;|\)|<|>|=)": syntax error|^incomplete input/i, /\d\s*%\s*(?:FROM\b|[,);]|$)/i, "Here % is not a percentage. For 20%, write 0.2, or divide by 100."],
  [/^unrecognized token: "\d+[€£$]"|^no such column: [€£$]\d/, /[€£$]/, "A number is written without its currency sign: price > 10."],
  [near("\\d+"), /[\w)]\s+x\s+\d/i, "To multiply, write *: price * 2."],
  // Signs and numbers
  [near("<"), /=</, "The = goes last: <=."],
  [near(">"), /=>/, "The = goes last: >=."],
  [COMMA, /\bBETWEEN\s+[\w.']+\s*,/i, "BETWEEN takes AND between its two values: price BETWEEN 10 AND 30."],
  [/^incomplete input|^near "[^"]+": syntax error|^row value misused/, /\bBETWEEN\s*\(\s*[\w.']+\s*,/i, "BETWEEN takes AND between its two values, without brackets: price BETWEEN 10 AND 30."],
  [COMMA, /[<>=]\s*\d+,\d/, "Decimals use a dot: 1.5, not 1,5."],
  [near(";"), /\([^()]*;[^()]*\)/, "Inside the brackets of a function, values are separated by a comma: ROUND(price, 2)."],
  [near("%"), /\bLIKE\s+%/i, "The text after LIKE goes between single quotes, with its %: name LIKE '%amp%'."],
  // Conditions
  [/^near "'/, /\bNOT\s+''/i, "To say “different”, write name <> 'Lamp'. NOT goes with IN, LIKE or BETWEEN."],
  [near("IN"), /\b(?:WHERE|AND|OR)\s+(?:NOT\s+)?IN\b/i, "The column is missing before IN: WHERE name NOT IN ('Lamp')."],
  [near("IS"), /\b(?:WHERE|AND|OR)\s+IS\b/i, "Each condition names its column again: price IS NOT NULL AND price > 0."],
  [near("[<>=]+"), /\b(?:WHERE|AND|OR)\s*(?:<>|[<>=])/i, "Each condition names its column again: price > 10 AND price < 30."],
  [WORD, /\b(?:WHERE|AND|OR)\s+[\w.]+\s*(?:<>|[<>]=?|=)\s*(?:''|[\d.]+)\s+(?!AND\b|OR\b|GROUP\b|ORDER\b|LIMIT\b|HAVING\b|THEN\b)[\w.]+\s*(?:<>|[<>]=?|=)/i, "Two conditions follow each other: AND or OR is missing between them."],
  [WORD, /\bFROM\s+\w+\s+IF\b/i, "To keep some rows, SQL uses WHERE, not IF: SELECT name FROM products WHERE price > 10."],
  [/^misuse of aggregate/, /\bWHERE\b(?:(?!\bGROUP\b|\bSELECT\b)[\s\S])*(?:<>|[<>]=?|=)\s*(MAX|MIN|AVG)\s*\(/i, (m) => `WHERE looks at one row at a time, so ${m[1].toUpperCase()} needs its own query, in brackets: price = (SELECT ${m[1].toUpperCase()}(price) FROM products).`],
  // CASE
  [WORD, /\bCASE\s+IF\b/i, "CASE goes with WHEN, not IF: CASE WHEN price > 20 THEN 'high' ELSE 'low' END."],
  [near("THEN"), /\bCASE\b(?:(?!\bWHEN\b)[\s\S])*?\bTHEN\b/i, "WHEN is missing after CASE: CASE WHEN price > 20 THEN 'high' ELSE 'low' END."],
  [/^near "(?:FROM|AS|,|\))": syntax error|^incomplete input/i, (q) => (q.match(/\bCASE\b/gi) ?? []).length > (q.match(/\bEND\b/gi) ?? []).length, "A CASE has no END: CASE WHEN price > 20 THEN 'high' ELSE 'low' END."],
  // SELECT and its functions
  [FROM, /\bSELECT\s+(?:DISTINCT\s+)?FROM\b/i, "Nothing stands between SELECT and FROM. Write the columns you want, or * for all of them."],
  [FROM, /,\s*FROM\b/i, "Remove the comma just before FROM: a comma only separates two columns."],
  [WORD, /\bSELECT\s+\*\s+(?!FROM\b)\w/i, "The word FROM is missing: SELECT * FROM products."],
  [near("DISTINCT"), /\bCOUNT\s+DISTINCT\b/i, "COUNT needs its brackets: COUNT(DISTINCT name)."],
  [/^wrong number of arguments to function COUNT/i, /\bCOUNT\s*\(\s*DISTINCT\s[^()]*,/i, "Here, COUNT(DISTINCT …) takes one column. For pairs, count the rows of a first step: WITH pairs AS (SELECT DISTINCT city, status FROM orders) SELECT COUNT(*) FROM pairs."],
  [/^no such column: (?:SUM|COUNT|AVG|MIN|MAX|ROUND|UPPER|LOWER)$/i, /\b(SUM|COUNT|AVG|MIN|MAX|ROUND|UPPER|LOWER)\s+[A-Za-z_]/i, (m) => `${m[1].toUpperCase()} needs its brackets: ${m[1].toUpperCase()}(price).`],
  // The end of the query
  [WORD, /\b(DESCENDING|ASCENDING)\b/i, (m) => (/^d/i.test(m[1]) ? "The word is DESC, short for descending: ORDER BY price DESC." : "The word is ASC, short for ascending: ORDER BY price ASC.")],
  [WORD, /\b(?:SORT(?:ED)?|ORDERED)\s+BY\b/i, "To sort, SQL writes ORDER BY."],
  [/^near "\w+": syntax error|^no such column/i, /\bOVER\s+(?:ORDER|PARTITION)\b/i, "OVER needs its brackets: RANK() OVER (ORDER BY amount)."],
  [END, /,\s*;?\s*$/, "The query ends with a comma. Remove it, or write what follows."],
  [END, /\b(WHERE|AND|OR|NOT|(?:GROUP|ORDER|PARTITION)\s+BY|SET|IN|LIKE|BETWEEN|ON|HAVING|LIMIT|OFFSET|FROM|JOIN)\s*;?\s*$/i, (m) => `Nothing follows ${m[1].toUpperCase()} at the end of the query. Finish it, or remove ${m[1].toUpperCase()}.`],
  // A query in a query
  [SELECT, /(?:<>|[<>]=?|=)\s*SELECT\b/i, "A query inside a query goes in brackets: price = (SELECT MAX(price) FROM products)."],
  [SELECT, /^\s*WITH\b[\s\S]*\)\s*,\s*SELECT\b/i, "Remove the comma after the last step of WITH, just before SELECT."],
  [SELECT, /\bWITH\s+\w+\s+AS\s+SELECT\b/i, "Each step of WITH goes in brackets: WITH big AS (SELECT … ) SELECT … FROM big."],
  [SELECT, /\bWITH\s+\w+\s*\(\s*SELECT\b/i, "The word AS is missing: WITH big AS (SELECT … ) SELECT … FROM big."],
  [END, (q) => /^\s*WITH\b[\s\S]*\)\s*;?\s*$/i.test(q) && q.split("(").length === q.split(")").length, "The steps of WITH are written, but the query itself is missing. After the last ), write SELECT … FROM and the name of a step."],
  // Changing a table
  [near("WHERE"), /\bSET\b(?:(?!\bWHERE\b)[\s\S])*,\s*WHERE\b/i, "Remove the comma just before WHERE."],
  [WORD, /^\s*UPDATE\s+(?!OR\b)(\w+)\s+(?!SET\b|AS\b)\w+\s*=/i, (m) => `The word SET is missing: UPDATE ${m[1]} SET …`],
  [FROM, /^\s*UPDATE\s+FROM\b/i, "UPDATE takes the table at once, without FROM: UPDATE products SET price = 3."],
  [/^near "\*": syntax error/, /^\s*DELETE\s+\*/i, "DELETE removes whole rows, so it takes no *: DELETE FROM products WHERE id = 1."],
  [WORD, /^\s*DELETE\s+(?!FROM\b)(\w+)/i, (m) => `The word FROM is missing: DELETE FROM ${m[1]} WHERE …`],
  [WORD, /^\s*INSERT\s+(?!INTO\b|OR\b)(\w+)/i, (m) => `The word INTO is missing: INSERT INTO ${m[1]} …`],
  [/^near "(?:'|\d|\?|:)|^near "\w+": syntax error/, /\bVALUES\s+(?!\()/i, "The values go in brackets: VALUES (2, 'Desk')."],
];

// A query that runs, and means something else than it seems. Read only after a
// check on its rows has failed (check-help.mjs).
const SILENT = [
  [/(?:<>|!=|=)\s*''\s+(OR|AND)\s+''(?!\s*(?:<>|!=|[<>=]|\|\||(?:NOT\s+)?(?:IN|LIKE|BETWEEN)\b|IS\b))/i, (m) => `A text alone after ${m[1].toUpperCase()} is not a condition. Name the column again: status = 'paid' OR status = 'sent'. Or write status IN ('paid', 'sent').`],
  [/(?:^|[\s(])[\d.]+\s*<=?\s*[A-Za-z_][\w.]*\s*<=?\s*[\d.]+/, "SQL does not read 10 < price < 30 as a range: it compares the first two, then compares 0 or 1 with 30. Write price > 10 AND price < 30."],
  [/''\s*\+(?!\s*\d)|[A-Za-z_]\w*\s*\+\s*''/, "In SQL, + adds numbers. To join texts, write ||: first || ' ' || last."],
];
export function silentSlip(queries) {
  const found = new Set();
  for (const query of queries) {
    const text = query.replace(/--.*$/gm, "");
    const bare = text.replace(/'[^']*'/g, "''");
    if (/(?:<>|!=|=)\s*'(?:%[^'%]*|[^'%]*[^'%\d\s]%|%[^'%]+%)'/.test(text) && !/\bLIKE\b/i.test(bare)) found.add("The % sign means “anything” only after LIKE: name LIKE 'L%'. After =, it is an ordinary sign.");
    for (const [shape, advice] of SILENT) {
      const hit = shape.exec(bare);
      if (hit) found.add(typeof advice === "function" ? advice(hit) : advice);
    }
  }
  return found.size === 1 ? [...found][0] : null;
}

// A function of Python or of a spreadsheet, under its name in SQL.
const FUNCTIONS = {
  AVERAGE: "In SQL, it is AVG(price).", MEAN: "In SQL, it is AVG(price).", COUNTA: "In SQL, it is COUNT(name): it counts the rows where name is not empty.",
  SUMIF: "In SQL, write SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END).", AVERAGEIF: "In SQL, write AVG(CASE WHEN status = 'paid' THEN amount END).",
  FIRST: "SQL has no first row by itself. Sort, then keep one: ORDER BY day LIMIT 1.", LAST: "SQL has no last row by itself. Sort the other way, then keep one: ORDER BY day DESC LIMIT 1.",
  STR: "In SQL, write CAST(price AS TEXT).", INT: "In SQL, write CAST(price AS INTEGER).", FLOAT: "In SQL, write CAST(price AS REAL).",
  ISEMPTY: "In SQL, write name IS NULL OR name = ''.", ISBLANK: "In SQL, write name IS NULL OR name = ''.", ROUNDUP: "In SQL, write CEIL(price).", ROUNDDOWN: "In SQL, write FLOOR(price).",
};
const KEYWORD = /^(?:ON|WHERE|JOIN|LEFT|RIGHT|INNER|CROSS|FULL|NATURAL|GROUP|ORDER|LIMIT|HAVING|UNION|USING|SET|AS|WINDOW|EXCEPT|INTERSECT)$/i;

// queries: the texts of the program that hold SQL. Silent when two different causes are possible.
export function sqlHabit(message, queries) {
  let m = /^no such function: (\w+)/.exec(message);
  if (m) return Object.hasOwn(FUNCTIONS, m[1].toUpperCase()) ? FUNCTIONS[m[1].toUpperCase()] : null;
  if ((m = /^table (\w+) has (\d+) columns but (\d+) values were supplied/.exec(message))) return `The table ${m[1]} has ${m[2]} columns, and this row gives ${m[3]}. Give them all, or name those you fill: INSERT INTO ${m[1]} (id, name) VALUES (2, 'Desk').`;
  if ((m = /^(\d+) values for (\d+) columns/.exec(message))) return `You name ${m[2]} columns, and give ${m[1]} values. Each column needs one value, in the same order.`;
  const found = new Set();
  const [, table, column] = /^no such column: (\w+)\.(\w+)$/.exec(message) ?? [];
  for (const query of queries) {
    const bare = query.replace(/--.*$/gm, "").replace(/'[^']*'/g, "''");
    if (table) {
      const tables = [...bare.matchAll(/\b(?:FROM|JOIN)\s+([A-Za-z_]\w*)(?:\s+AS)?(?:\s+([A-Za-z_]\w*))?/gi)].map(([, name, short]) => [name, short && !KEYWORD.test(short) ? short : null]);
      if (!new RegExp(`\\b${table}\\.${column}\\b`, "i").test(bare) || tables.some(([name, short]) => (short ?? name).toLowerCase() === table.toLowerCase())) continue;
      const long = tables.filter(([name, short]) => short && name.toLowerCase() === table.toLowerCase());
      const start = tables.filter(([name, short]) => !short && table.length === 1 && name[0].toLowerCase() === table.toLowerCase());
      if (long.length === 1) found.add(`In this query, ${table} has a short name, ${long[0][1]}: write ${long[0][1]}.${column}.`);
      else if (!long.length && start.length === 1) found.add(`No table is called ${table} in this query. Write ${start[0][0]} ${table} after FROM or JOIN to give this short name, or write ${start[0][0]}.${column}.`);
      continue;
    }
    for (const [says, shape, advice] of SHAPES) {
      if (!says.test(message)) continue;
      const hit = typeof shape === "function" ? (shape(bare) ? [] : null) : shape.exec(bare);
      if (!hit) continue;
      found.add(typeof advice === "function" ? advice(hit) : advice);
      break;
    }
  }
  return found.size === 1 ? [...found][0] : null;
}
