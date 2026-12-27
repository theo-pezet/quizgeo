// SQL that is right for another database. The workspace runs SQLite; pages on the
// web and assistants often answer for MySQL, PostgreSQL, SQL Server or BigQuery.
// Each example is run by sql-dialects.test.mjs: `day` is a text such as 2026-01-05.
const MONTH = "strftime('%m', day)", SIGNS = "SUBSTR(city, 1, 3)";
export const EQUIVALENTS = {
  DATE_TRUNC: "strftime('%Y-%m', day)", DATE_FORMAT: "strftime('%Y-%m', day)", TO_CHAR: "strftime('%Y-%m', day)", FORMAT_DATE: "strftime('%Y-%m', day)",
  YEAR: "strftime('%Y', day)", MONTH, DAY: "strftime('%d', day)", HOUR: "strftime('%H', day)", WEEKDAY: "strftime('%w', day)", DAYOFWEEK: "strftime('%w', day)", DATE_PART: MONTH,
  NOW: "date('now')", CURDATE: "date('now')", GETDATE: "date('now')", TODAY: "date('now')",
  DATEDIFF: "julianday(day) - julianday('2026-01-01')", DATE_DIFF: "julianday(day) - julianday('2026-01-01')",
  DATEADD: "date(day, '+7 days')", DATE_ADD: "date(day, '+7 days')", DATE_SUB: "date(day, '-7 days')",
  NVL: "COALESCE(city, 'unknown')", ISNULL: "COALESCE(city, 'unknown')",
  SAFE_DIVIDE: "amount / NULLIF(id, 0)", COUNTIF: "SUM(CASE WHEN amount > 20 THEN 1 ELSE 0 END)", COUNT_IF: "SUM(CASE WHEN amount > 20 THEN 1 ELSE 0 END)",
  LEFT: SIGNS, RIGHT: "SUBSTR(city, -3)", LEN: "LENGTH(city)", CHAR_LENGTH: "LENGTH(city)", CHARINDEX: "INSTR(city, 'a')", STRPOS: "INSTR(city, 'a')", LOCATE: "INSTR(city, 'a')",
  ARRAY_AGG: "GROUP_CONCAT(city)", LISTAGG: "GROUP_CONCAT(city)", GREATEST: "MAX(amount, 10)", LEAST: "MIN(amount, 10)", ANY_VALUE: "MIN(city)", RAND: "RANDOM()",
};
const ABSENT = /^(?:STDDEV|STDEV|VARIANCE|REGEXP|REGEXP_REPLACE|REGEXP_EXTRACT|REGEXP_SUBSTR|REGEXP_CONTAINS|REGEXP_LIKE|SPLIT_PART|SPLIT|INITCAP|GENERATE_SERIES|UNNEST|MD5|PERCENTILE_CONT|APPROX_QUANTILES)$/i;

// Whole constructions: [found in the query, advice].
const PHRASES = [
  [/^\s*SELECT\s+(?:DISTINCT\s+)?TOP\s*\(?\d/i, "TOP belongs to SQL Server. Here, write LIMIT 5 at the very end of the query."],
  [/\bFETCH\s+(?:FIRST|NEXT)\b/i, "FETCH FIRST belongs to other databases. Here, write LIMIT 5 at the very end of the query."],
  [/\bILIKE\b/i, "ILIKE belongs to PostgreSQL. Here, write LIKE: for the letters a to z, it already ignores capitals."],
  [/\bDISTINCT\s+ON\s*\(/i, "DISTINCT ON belongs to PostgreSQL. Here, number the rows with ROW_NUMBER() OVER (PARTITION BY … ORDER BY …) in a WITH step, then keep number 1."],
  [/\bQUALIFY\b/i, "QUALIFY belongs to other databases. Here, name this query WITH step AS ( … ), then write SELECT … FROM step WHERE …"],
  [/\bGROUP\s+BY\s+ALL\b/i, "GROUP BY ALL belongs to other databases. Here, write the names of the columns: those that are not in SUM, COUNT or AVG."],
  [/\*\s*EXCEPT\s*\(/i, "* EXCEPT belongs to BigQuery. Here, write the names of the columns that you want."],
  [/\bEXTRACT\s*\(/i, "EXTRACT belongs to other databases. Here, write strftime('%m', day) for the month, or strftime('%Y', day) for the year."],
  [/\bINTERVAL\b/i, "INTERVAL belongs to other databases. Here, write date(day, '-7 days'), or '+1 month'."],
  [/::\s*[A-Za-z]/, "A type after :: belongs to PostgreSQL. Here, write CAST(amount AS INTEGER). A date stays a text, such as 2026-01-05."],
  [/\bSEPARATOR\b/i, "SEPARATOR belongs to MySQL. Here, the separator is a second value: GROUP_CONCAT(city, ', ')."],
  [/\bWITHIN\s+GROUP\b/i, "WITHIN GROUP belongs to other databases. Here, sort the rows with ROW_NUMBER(), or calculate the median in Python with statistics.median."],
  [/\bCURRENT_(?:DATE|TIMESTAMP|TIME)\s*\(/i, "Here, CURRENT_DATE has no brackets. Or write date('now')."],
  [/\bON\s+DUPLICATE\s+KEY\b/i, "ON DUPLICATE KEY belongs to MySQL. Here, write ON CONFLICT (id) DO UPDATE SET amount = excluded.amount."],
  [/^\s*TRUNCATE\b/i, "TRUNCATE belongs to other databases. Here, DELETE FROM orders without WHERE removes all the rows: check twice that you want this."],
  [/^\s*(?:SHOW\s+TABLES|\\dt?\b)/i, "This command belongs to another database. Here, write SELECT name FROM sqlite_master WHERE type = 'table'."],
  [/^\s*(?:DESCRIBE|DESC|SHOW\s+COLUMNS)\b/i, "This command belongs to another database. Here, write PRAGMA table_info(orders)."],
  [/^\s*USE\s+\w+/i, "USE chooses a database, and here there is only one. Remove this line."],
  [/\bALTER\s+TABLE\s+\w+\s+(?:MODIFY|ALTER)\b/i, "SQLite cannot change the type of a column. Create a new table with the right type, then copy the rows with INSERT INTO … SELECT."],
  [/\bISNULL\s*\(/i, "ISNULL( ) belongs to SQL Server. Here, write COALESCE(city, 'unknown')."],
];

// queries: the texts of the program that hold SQL. Advice only when one single query can be the cause.
export function dialectSlip(message, queries) {
  const name = /^no such function: (\w+)/.exec(message)?.[1];
  if (name && Object.hasOwn(EQUIVALENTS, name.toUpperCase())) return `${name} belongs to another database: this one is SQLite. Here, write for example ${EQUIVALENTS[name.toUpperCase()]}.`;
  if (name && /^(?:STR_TO_DATE|TO_DATE|PARSE_DATE)$/i.test(name)) return `${name} belongs to another database. Here, a date stays a text. If it is written 31/01/2026, put its parts in order: SUBSTR(day, 7, 4) || '-' || SUBSTR(day, 4, 2) || '-' || SUBSTR(day, 1, 2).`;
  if (name && ABSENT.test(name)) return `${name} belongs to another database, and SQLite has nothing like it. Read the rows with SQL, then finish the work in Python.`;
  const table = /^no such table: (\w+)\.(\w+)$/.exec(message);
  if (table) return `There is only one database here, so a table has no name before it: write ${table[2]} instead of ${table[1]}.${table[2]}.`;
  if (!/syntax error|^unrecognized token: "[:\\]"|^no such column: INTERVAL/i.test(message)) return null;
  // What stopped SQLite must be near the construction, not in another query.
  const found = new Set();
  for (const query of queries) {
    const bare = query.replace(/--.*$/gm, "").replace(/'[^']*'/g, "''");
    const hit = PHRASES.find(([pattern]) => pattern.test(bare));
    if (hit) found.add(hit[1]);
  }
  return found.size === 1 ? [...found][0] : null;
}
