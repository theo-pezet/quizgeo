// Each trap is played in SQLite: the wrong query runs without an error and gives
// something else than the corrected one. Then the advice is read.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { EXERCISES } from "./content/index.mjs";
import { logicSlip } from "./logic-slips.mjs";
import { sqlTrap } from "./sql-traps.mjs";

const SHOP = `CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);
INSERT INTO customers VALUES (1,'Ada','Lyon'),(2,'Noor','Paris'),(3,'Emil','Lyon'),(4,'Mia','Lille');
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, placed TEXT, status TEXT, amount INTEGER);
INSERT INTO orders VALUES (1,1,'2026-01-05','paid',40),(2,1,'2026-02-09','sent',15),(3,2,'2026-01-20','paid',90),(4,2,'2025-03-02','lost',5),(5,3,'2026-04-01','lost',20);`;
const RUN = "import json, sqlite3, sys\nout = []\nfor q in json.load(sys.stdin):\n    db = sqlite3.connect(':memory:')\n    db.executescript(sys.argv[1])\n    n = db.execute(q)\n    out.append(n.fetchall() if n.description else [n.rowcount])\nprint(json.dumps(out))";
const real = spawnSync("python3", ["-c", "import sqlite3; print('ok')"], { encoding: "utf8" }).stdout?.trim() === "ok";

const LEFT = "FROM customers c LEFT JOIN orders o ON o.customer_id = c.id";
// [query, words of the advice, corrected query, line of the trap]
const CASES = [
  [`SELECT c.name, o.id ${LEFT}\nWHERE o.status = 'paid'`, "after ON, with AND", `SELECT c.name, o.id ${LEFT} AND o.status = 'paid'`, 2],
  [`SELECT c.name, COUNT(*) ${LEFT} GROUP BY c.name`, "COUNT(o.id)", `SELECT c.name, COUNT(o.id) ${LEFT} GROUP BY c.name`],
  ["SELECT name, amount FROM customers JOIN orders ORDER BY name", "has no ON", "SELECT name, amount FROM customers JOIN orders ON orders.customer_id = customers.id ORDER BY name"],
  ["SELECT c.name FROM customers c JOIN orders o ON c.id = c.id", "compared with itself", "SELECT c.name FROM customers c JOIN orders o ON o.customer_id = c.id"],
  ["SELECT city, COUNT(*) FROM customers", "add GROUP BY city", "SELECT city, COUNT(*) FROM customers GROUP BY city"],
  ["SELECT city, name, COUNT(*) AS n\nFROM customers\nGROUP BY city", "name is not in GROUP BY", "SELECT city, name, COUNT(*) AS n FROM customers GROUP BY city, name", 3],
  ["SELECT COUNT(DISTINCT customer_id) / COUNT(*) FROM orders", "1 / 2 gives 0", "SELECT 1.0 * COUNT(DISTINCT customer_id) / COUNT(*) FROM orders"],
  ["SELECT name FROM customers ORDER BY 'name'", "without quotes", "SELECT name FROM customers ORDER BY name DESC"],
  ["SELECT id FROM orders WHERE 'status' = 'paid'", "without quotes", "SELECT id FROM orders WHERE status = 'paid'"],
  ["SELECT name FROM customers WHERE city = 'Lyon' AND city = 'Paris'", "city IN ('Lyon', 'Paris')", "SELECT name FROM customers WHERE city IN ('Lyon', 'Paris')"],
  ["SELECT id FROM orders WHERE amount BETWEEN 50 AND 10", "BETWEEN 10 AND 50", "SELECT id FROM orders WHERE amount BETWEEN 10 AND 50"],
  ["SELECT name FROM customers WHERE name LIKE '*a*'", "is %, not *", "SELECT name FROM customers WHERE name LIKE '%a%'"],
  ["SELECT id FROM orders WHERE strftime('%m', placed) = 1", "Compare with '01'", "SELECT id FROM orders WHERE strftime('%m', placed) = '01'"],
  ["SELECT id FROM orders WHERE strftime('%m', placed) = '1'", "Compare with '01'", "SELECT id FROM orders WHERE strftime('%m', placed) = '01'"],
  ["SELECT id FROM orders WHERE strftime('%Y', placed) = 2026", "Compare with '2026'", "SELECT id FROM orders WHERE strftime('%Y', placed) = '2026'"],
  ["SELECT DISTINCT(customer_id), id FROM orders", "the whole row", "SELECT customer_id, MAX(id) FROM orders GROUP BY customer_id"],
  ["SELECT id FROM orders WHERE status = 'paid' OR status = 'sent' AND amount > 50", "AND before OR", "SELECT id FROM orders WHERE (status = 'paid' OR status = 'sent') AND amount > 50"],
  ["DELETE FROM orders", "empties the whole orders table", "DELETE FROM orders WHERE status = 'lost'"],
  ["UPDATE orders SET amount = 0", "changes every row of orders", "UPDATE orders SET amount = 0 WHERE status = 'lost'"],
];
const program = (query) => `import sqlite3\nshop = connect()\nrows = shop.execute("""\n${query}\n""").fetchall()\n`;

test("each trap runs in silence, and the correction gives something else", { skip: !real && "no python3 here" }, () => {
  const run = spawnSync("python3", ["-I", "-c", RUN, SHOP], { input: JSON.stringify(CASES.flatMap(([wrong, , right]) => [wrong, right])), encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  const out = JSON.parse(run.stdout);
  CASES.forEach(([wrong], i) => assert.notDeepEqual(out[2 * i], out[2 * i + 1], wrong));
});

test("the advice says what to write, on the line of the trap", () => {
  for (const [wrong, words, right, line = 1] of CASES) {
    const slip = logicSlip(program(wrong));
    assert.ok(slip?.text.includes(words), `${wrong}: ${slip?.text}`);
    assert.match(slip.text, /[.!]$/);
    assert.equal(slip.line, 3 + line, wrong);
    assert.equal(logicSlip(program(right)), null, right);
  }
});

test("queries that are right are left alone", () => {
  for (const sql of [
    `SELECT c.name ${LEFT} WHERE o.id IS NULL`,
    `SELECT c.name, COUNT(o.id) ${LEFT} WHERE c.city = 'Lyon' GROUP BY c.id`,
    "SELECT city, MAX(amount), id FROM orders GROUP BY status",
    "SELECT strftime('%m', placed) AS month, SUM(amount) FROM orders GROUP BY month",
    "SELECT status AS state, COUNT(*) FROM orders GROUP BY state",
    "SELECT status, COUNT(*) FROM orders GROUP BY 1",
    "SELECT name, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS n FROM customers c",
    "WITH t AS (SELECT city, COUNT(*) AS n FROM customers GROUP BY city) SELECT city, n FROM t",
    "SELECT 100.0 * COUNT(DISTINCT customer_id) / COUNT(*) FROM orders",
    "SELECT id, SUM(amount) OVER (ORDER BY id) FROM orders",
    "SELECT id FROM orders WHERE amount BETWEEN 5 AND 9 OR status = 'paid'",
    "SELECT name FROM customers WHERE 'Lyon' = city",
    "SELECT city, COUNT(*) FROM customers GROUP BY LOWER(city)",
    "SELECT city, COUNT(*) FROM customers WHERE city = 'Lyon'",
    "SELECT c.name, c.city, COUNT(o.id) FROM customers c JOIN orders o ON o.customer_id = c.id GROUP BY c.name",
    "SELECT name, amount FROM customers c JOIN orders o WHERE o.customer_id = c.id",
    "SELECT c.name FROM customers c CROSS JOIN orders",
    "SELECT name FROM customers JOIN orders USING (id)",
    "SELECT 'total' AS name, SUM(amount) FROM orders UNION SELECT status, SUM(amount) FROM orders GROUP BY status",
  ]) assert.equal(sqlTrap(sql), null, sql);
});

test("no query of the course is suspected", () => {
  let read = 0;
  for (const e of EXERCISES) for (const code of typeof e.solution === "string" ? [e.solution] : Object.values(e.solution ?? {}).filter((x) => typeof x === "string")) {
    if (/\bSELECT\b/.test(code)) read++;
    assert.equal(logicSlip(code), null, `${e.id}: ${JSON.stringify(logicSlip(code))}`);
  }
  assert.ok(read > 20, String(read));
});
