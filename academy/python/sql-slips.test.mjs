// One small slip in a right query: the advice must name it. The messages are
// those of SQLite, taken on these queries.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { explain, explainCheck } from "./errors.mjs";
import { sqlSlip } from "./sql-slips.mjs";

const SHOP = "CREATE TABLE products (id, name, price, stock); CREATE TABLE orders (id, customer_id, status); CREATE TABLE lines (order_id, product_id, quantity);";
const RUN = "import sqlite3, sys\ndb = sqlite3.connect(':memory:')\ndb.executescript(sys.argv[1])\ntry:\n    db.execute(sys.stdin.read())\n    print('no error')\nexcept Exception as e:\n    print(e)";
const real = spawnSync("python3", ["-c", "import sqlite3; print('ok')"], { encoding: "utf8" }).stdout?.trim() === "ok";
const stopped = (query) => spawnSync("python3", ["-I", "-c", RUN, SHOP], { input: query, encoding: "utf8" }).stdout.trim();
const program = (query) => `import sqlite3\nshop = sqlite3.connect(":memory:")\nQUERY = """\n${query}\n"""\nresult = shop.execute(QUERY)\n`;

const CASES = [
  ["SELECT name FRM products", /Did you mean FROM\?/],
  ["SELET name FROM products", /Did you mean SELECT\?/],
  ["name, price FROM products", /starts with SELECT/],
  ["SELECT name price, stock FROM products ORDER BY price DESC name", /DESC and name follow each other/],
  ["SELECT name, COUNT(* AS n FROM products", /one \) is missing/],
  ["SELECT name FROM products WHERE name = 'Lamp", /missing single quote|quote ' is missing/],
  ["SELECT ordersid FROM orders", /A dot is missing: orders\.id/],
  ["SELECT oders.id FROM orders", /reads orders, not oders: write orders\.id/],
  ["SELECT CONT(*) FROM products", /Did you mean COUNT\?/],
  ["SELECT id FROM orders JOIN lines lines.order_id = orders.id", /ON is missing after JOIN lines/],
  ["SELECT status FROM orders GROUPBY status", /GROUP BY in two words/],
  ["SELECT status FROM orders GROUP status", /GROUP is always followed by BY/],
  ["SELECT id FROM order", /order is a word of SQL, not a table. Is the table called orders\?/],
  ["SELECT ROUND(AVG(price) 2) FROM products", /comma is missing before 2/],
  ['SELECT COUNT(*) AS paid FROM orders WHERE status = "paid"', /use single quotes: 'paid'/],
  ["SELECT name SUM(price) FROM products", /name and SUM follow each other/],
];
for (const [query, expected] of CASES)
  test(query, { skip: real ? false : "needs Python" }, () => {
    const message = stopped(query);
    assert.notEqual(message, "no error");
    const stderr = `Traceback (most recent call last):\n  File "main.py", line 6, in <module>\nsqlite3.OperationalError: ${message}\n`;
    assert.match(explain(stderr, program(query)).fix, expected, message);
    assert.match(explainCheck(`OperationalError: ${message} (line 6 of your code)`, program(query)), expected);
  });

test("when it is not certain, nothing is invented", () => {
  assert.equal(sqlSlip('near "orders": syntax error', ""), null);
  const two = 'A = "SELECT name FRM products"\nB = "SELECT id FROM products"';
  assert.equal(sqlSlip('near "products": syntax error', two), null, "two queries hold this word");
  assert.equal(sqlSlip("misuse of aggregate: SUM()", program("SELECT name FROM products WHERE SUM(price) > 3")), null);
  // The table orders is not a misspelled ORDER.
  assert.doesNotMatch(sqlSlip('near "orders": syntax error', program("SELECT orders.id orders.status FROM orders")) ?? "", /ORDER\?/);
});

test("a very long query is read quickly", () => {
  const started = Date.now();
  sqlSlip('near "name": syntax error', program("SELECT " + "name, ".repeat(4000) + "price name FROM products"));
  assert.ok(Date.now() - started < 1000, `${Date.now() - started} ms`);
});
