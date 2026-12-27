// SQL for another database: the advice names what to write here, and that works.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { explain } from "./errors.mjs";
import { EQUIVALENTS } from "./sql-dialects.mjs";

const sqlite = (queries) => {
  const code = `import json, sqlite3, sys
out = []
for q in json.load(sys.stdin):
    db = sqlite3.connect(":memory:")
    db.executescript("CREATE TABLE orders(id INTEGER PRIMARY KEY, city TEXT, amount REAL, day TEXT); INSERT INTO orders VALUES (1,'Paris',24,'2026-01-05')")
    try: out.append(["ok", db.execute(q).fetchall()])
    except Exception as e: out.append([type(e).__name__, str(e)])
print(json.dumps(out))`;
  return JSON.parse(spawnSync("python3", ["-c", code], { input: JSON.stringify(queries), encoding: "utf8" }).stdout);
};
const advice = (query, [kind, message]) => explain(`  File "main.py", line 2, in <module>\nsqlite3.${kind}: ${message}\n`, `import sqlite3\nrows = db.execute("""${query}""").fetchall()`).fix;

test("every example given in place of a foreign function works in SQLite", () => {
  const examples = Object.values(EQUIVALENTS);
  sqlite(examples.map((x) => `SELECT ${x} FROM orders`)).forEach(([state, value], i) => assert.ok(state === "ok" && value[0][0] !== null, `${examples[i]}: ${value}`));
  const [[, month], [, days], [, left], [, right]] = sqlite(["DATE_TRUNC", "DATEDIFF", "LEFT", "RIGHT"].map((f) => `SELECT ${EQUIVALENTS[f]} FROM orders`));
  assert.deepEqual([month, days, left, right], [[["2026-01"]], [[4]], [["Par"]], [["ris"]]]);
});

const FOREIGN = [
  ["SELECT TOP 5 * FROM orders", /LIMIT 5/], ["SELECT * FROM orders FETCH FIRST 5 ROWS ONLY", /LIMIT 5/],
  ["SELECT * FROM orders WHERE city ILIKE 'par%'", /write LIKE/], ["SELECT DISTINCT ON (city) city FROM orders", /ROW_NUMBER/],
  ["SELECT city FROM orders QUALIFY ROW_NUMBER() OVER (ORDER BY id) = 1", /WITH step/], ["SELECT city, SUM(amount) FROM orders GROUP BY ALL", /names of the columns/],
  ["SELECT * EXCEPT(city) FROM orders", /names of the columns/], ["SELECT EXTRACT(MONTH FROM day) FROM orders", /strftime\('%m', day\)/],
  ["SELECT day + INTERVAL '7 days' FROM orders", /date\(day, '-7 days'\)/], ["SELECT DATE_SUB(day, INTERVAL 7 DAY) FROM orders", /date\(day, '-7 days'\)/],
  ["SELECT day::date FROM orders", /CAST/], ["SELECT GROUP_CONCAT(city SEPARATOR ',') FROM orders", /second value/],
  ["SELECT CURRENT_DATE()", /no brackets/], ["SELECT ISNULL(city, 'x') FROM orders", /COALESCE/], ["SELECT NVL(city, 'x') FROM orders", /COALESCE/],
  ["INSERT INTO orders VALUES (1,'x',1,'2026-01-01') ON DUPLICATE KEY UPDATE amount = 1", /ON CONFLICT/],
  ["TRUNCATE TABLE orders", /DELETE FROM/], ["SHOW TABLES", /sqlite_master/], ["DESCRIBE orders", /PRAGMA table_info/], ["USE shop", /Remove this line/],
  ["ALTER TABLE orders MODIFY amount INT", /Create a new table/], ["SELECT * FROM shop.orders", /write orders instead of shop\.orders/],
  ["SELECT STR_TO_DATE(day, '%d/%m/%Y') FROM orders", /SUBSTR\(day, 7, 4\)/], ["SELECT * FROM orders WHERE city REGEXP '^P'", /finish the work in Python/],
];
test("a query for another database is recognised, and told what to write here", () => {
  sqlite(FOREIGN.map(([q]) => q)).forEach((answer, i) => {
    const [query, expected] = FOREIGN[i];
    assert.notEqual(answer[0], "ok", query);
    const text = advice(query, answer);
    assert.match(text, expected, query);
    assert.ok(text.length < 260, `${query}: ${text.length}`);
  });
});

test("the whole constructions given in the advice work too", () => {
  for (const [state, value] of sqlite(["SELECT name FROM sqlite_master WHERE type = 'table'", "PRAGMA table_info(orders)", "SELECT GROUP_CONCAT(city, ', ') FROM orders",
    "INSERT INTO orders VALUES (1,'x',3,'2026-01-01') ON CONFLICT (id) DO UPDATE SET amount = excluded.amount", "SELECT * FROM orders WHERE city LIKE 'par%'"])) assert.equal(state, "ok", value);
});

test("a slip in a query for SQLite keeps its own advice", () => {
  const wrong = ["SELECT city amount FORM orders", "SELECT city, FROM orders", "SELECT LENGHT(city) FROM orders", "SELECT 'TOP 5 INTERVAL', FROM orders", "SELECT city FROM orderz"];
  sqlite(wrong).forEach((answer, i) => assert.doesNotMatch(advice(wrong[i], answer), /belongs to|another database/, wrong[i]));
});
