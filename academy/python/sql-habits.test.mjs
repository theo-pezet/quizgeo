// Each slip is run in SQLite for its real message, then the query as the advice
// writes it is run too: advice that does not work would be worse than none.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import test from "node:test";
import { sqlAdvice } from "./check-help.mjs";
import { explain } from "./errors.mjs";
import { silentSlip } from "./sql-habits.mjs";
import { queriesIn } from "./sql-slips.mjs";

const SHOP = "CREATE TABLE products (id INTEGER, name TEXT, price REAL, stock INTEGER); CREATE TABLE orders (id INTEGER, city TEXT, status TEXT, amount REAL, day TEXT); CREATE TABLE lines (order_id INTEGER, product_id INTEGER, quantity INTEGER);";
const RUN = "import json, sqlite3, sys\nout = []\nfor q in json.load(sys.stdin):\n    db = sqlite3.connect(':memory:')\n    db.executescript(sys.argv[1])\n    try:\n        db.execute(q)\n        out.append('')\n    except Exception as e:\n        out.append(str(e))\nprint(json.dumps(out))";
const real = spawnSync("python3", ["-c", "import sqlite3; print('ok')"], { encoding: "utf8" }).stdout?.trim() === "ok";
const messages = (queries) => JSON.parse(spawnSync("python3", ["-I", "-c", RUN, SHOP], { input: JSON.stringify(queries), encoding: "utf8" }).stdout);
const program = (query) => `import sqlite3\nshop = sqlite3.connect(":memory:")\nQUERY = """\n${query}\n"""\nresult = shop.execute(QUERY)\n`;
const advice = (message, code) => explain(`Traceback (most recent call last):\n  File "main.py", line 6, in <module>\nsqlite3.OperationalError: ${message}\n`, code).fix;

// [slip, words of the advice, the query written as the advice says]
const CASES = [
  ["SELECT name.upper() FROM products", "UPPER(name)", "SELECT UPPER(name) FROM products"],
  ["SELECT name FROM products WHERE name.startswith('L')", "LIKE 'L%'", "SELECT name FROM products WHERE name LIKE 'L%'"],
  ["SELECT name FROM products WHERE stock = None", "IS NULL", "SELECT name FROM products WHERE stock IS NULL"],
  ["SELECT name FROM products WHERE name IN ['Lamp', 'Desk']", "round brackets", "SELECT name FROM products WHERE name IN ('Lamp', 'Desk')"],
  ["SELECT name FROM products WHERE price > 1 && stock > 1", "AND, not &&", "SELECT name FROM products WHERE price > 1 AND stock > 1"],
  ["SELECT name FROM products # all", "starts with --", "SELECT name FROM products -- all"],
  ["SELECT price * 20% FROM products", "0.2", "SELECT price * 0.2 FROM products"],
  ["SELECT name FROM products WHERE price > 10€", "without its currency sign", "SELECT name FROM products WHERE price > 10"],
  ["SELECT price x 2 FROM products", "price * 2", "SELECT price * 2 FROM products"],
  ["SELECT name FROM products WHERE price =< 10", "<=.", "SELECT name FROM products WHERE price <= 10"],
  ["SELECT name FROM products WHERE price => 10", ">=.", "SELECT name FROM products WHERE price >= 10"],
  ["SELECT name FROM products WHERE price BETWEEN 10, 30", "10 AND 30", "SELECT name FROM products WHERE price BETWEEN 10 AND 30"],
  ["SELECT name FROM products WHERE price BETWEEN (10, 30)", "10 AND 30", "SELECT name FROM products WHERE price BETWEEN 10 AND 30"],
  ["SELECT name FROM products WHERE price >= 1,5", "1.5, not 1,5", "SELECT name FROM products WHERE price >= 1.5"],
  ["SELECT ROUND(price; 2) FROM products", "ROUND(price, 2)", "SELECT ROUND(price, 2) FROM products"],
  ["SELECT name FROM products WHERE name LIKE %amp%", "LIKE '%amp%'", "SELECT name FROM products WHERE name LIKE '%amp%'"],
  ["SELECT name FROM products WHERE name NOT 'Lamp'", "<> 'Lamp'", "SELECT name FROM products WHERE name <> 'Lamp'"],
  ["SELECT name FROM products WHERE NOT IN ('Lamp')", "before IN", "SELECT name FROM products WHERE name NOT IN ('Lamp')"],
  ["SELECT name FROM products WHERE price > 10 AND < 30", "column again", "SELECT name FROM products WHERE price > 10 AND price < 30"],
  ["SELECT name FROM products WHERE price > 10 stock > 1", "AND or OR is missing", "SELECT name FROM products WHERE price > 10 AND stock > 1"],
  ["SELECT name FROM products IF price > 10", "WHERE, not IF", "SELECT name FROM products WHERE price > 10"],
  ["SELECT name FROM products WHERE price = MAX(price)", "(SELECT MAX(price) FROM products)", "SELECT name FROM products WHERE price = (SELECT MAX(price) FROM products)"],
  ["SELECT CASE price > 20 THEN 'high' ELSE 'low' END FROM products", "WHEN is missing", "SELECT CASE WHEN price > 20 THEN 'high' ELSE 'low' END FROM products"],
  ["SELECT CASE WHEN price > 20 THEN 'high' ELSE 'low' FROM products", "no END", "SELECT CASE WHEN price > 20 THEN 'high' ELSE 'low' END FROM products"],
  ["SELECT FROM products", "between SELECT and FROM", "SELECT * FROM products"],
  ["SELECT name, FROM products", "comma just before FROM", "SELECT name FROM products"],
  ["SELECT * products", "FROM is missing", "SELECT * FROM products"],
  ["SELECT COUNT DISTINCT name FROM products", "COUNT(DISTINCT name)", "SELECT COUNT(DISTINCT name) FROM products"],
  ["SELECT COUNT(DISTINCT city, status) FROM orders", "takes one column", "WITH pairs AS (SELECT DISTINCT city, status FROM orders) SELECT COUNT(*) FROM pairs"],
  ["SELECT SUM price FROM products", "SUM(price)", "SELECT SUM(price) FROM products"],
  ["SELECT name FROM products ORDER BY price DESCENDING", "price DESC", "SELECT name FROM products ORDER BY price DESC"],
  ["SELECT name FROM products SORT BY price", "ORDER BY", "SELECT name FROM products ORDER BY price"],
  ["SELECT RANK() OVER ORDER BY amount FROM orders", "OVER (ORDER BY amount)", "SELECT RANK() OVER (ORDER BY amount) FROM orders"],
  ["SELECT name FROM products GROUP BY", "Nothing follows GROUP BY", "SELECT name FROM products"],
  ["WITH big AS (SELECT * FROM products), SELECT * FROM big", "Remove the comma after the last step", "WITH big AS (SELECT * FROM products) SELECT * FROM big"],
  ["WITH big (SELECT * FROM products) SELECT * FROM big", "AS is missing", "WITH big AS (SELECT * FROM products) SELECT * FROM big"],
  ["WITH big AS (SELECT * FROM products)", "the query itself is missing", "WITH big AS (SELECT * FROM products) SELECT * FROM big"],
  ["SELECT p.name FROM products JOIN lines l ON products.id = l.product_id", "products p after FROM", "SELECT p.name FROM products p JOIN lines l ON p.id = l.product_id"],
  ["SELECT products.name FROM products p JOIN lines l ON p.id = l.product_id", "write p.name", "SELECT p.name FROM products p JOIN lines l ON p.id = l.product_id"],
  ["UPDATE products SET price = 3, WHERE id = 1", "comma just before WHERE", "UPDATE products SET price = 3 WHERE id = 1"],
  ["UPDATE products price = 3", "SET is missing", "UPDATE products SET price = 3"],
  ["DELETE products WHERE id = 1", "DELETE FROM products", "DELETE FROM products WHERE id = 1"],
  ["INSERT products (id, name) VALUES (2, 'Desk')", "INSERT INTO products", "INSERT INTO products (id, name) VALUES (2, 'Desk')"],
  ["INSERT INTO products VALUES (2, 'Desk')", "has 4 columns, and this row gives 2", "INSERT INTO products (id, name) VALUES (2, 'Desk')"],
  ["SELECT AVERAGE(price) FROM products", "AVG(price)", "SELECT AVG(price) FROM products"],
  ["SELECT INT(price), STR(price) FROM products", "CAST(price AS", "SELECT CAST(price AS INTEGER), CAST(price AS TEXT) FROM products"],
];
const said = real ? messages(CASES.map(([slip]) => slip)) : [];
CASES.forEach(([slip, words], i) =>
  test(slip, { skip: real ? false : "needs Python" }, () => {
    assert.ok(said[i], "SQLite refuses this query");
    const text = advice(said[i], program(slip));
    assert.ok(text.includes(words), `${said[i]}\n→ ${text}`);
  }));
test("each query written as the advice says works", { skip: real ? false : "needs Python" }, () => {
  assert.deepEqual(messages(CASES.map(([, , right]) => right)).filter(Boolean), []);
});

const ROWS = "2 rows expected, your query gives 3 rows. Not expected: ('Desk',).";
for (const [query, words] of [
  ["SELECT id FROM orders WHERE status = 'paid' OR 'sent'", /IN \('paid', 'sent'\)/],
  ["SELECT name FROM products WHERE 10 < price < 30", /price > 10 AND price < 30/],
  ["SELECT name || ' ' + stock FROM products", /\|\|/],
  ["SELECT name FROM products WHERE name = 'L%'", /only after LIKE/],
])
  test(`runs, and means something else: ${query}`, () => assert.match(sqlAdvice(ROWS, program(query)), words));

test("no solution of the course is suspected", async () => {
  let read = 0;
  for (const file of readdirSync(new URL("./content/", import.meta.url)).filter((name) => /\.mjs$/.test(name) && !/\.test\./.test(name)))
    for (const value of Object.values(await import(`./content/${file}`))) {
      const seen = new Set();
      const walk = (x) => {
        if (!x || typeof x !== "object" || seen.has(x)) return;
        seen.add(x);
        if (typeof x.solution === "string") {
          const queries = queriesIn(x.solution);
          read += queries.length;
          assert.equal(silentSlip(queries), null, `${x.id}\n${queries.join("\n")}`);
        }
        Object.values(x).forEach(walk);
      };
      walk(value);
    }
  assert.ok(read > 50, `${read} queries read`);
});
