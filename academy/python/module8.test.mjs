// Module 8 (SQL): other right answers pass, one repair passes its own check,
// and no skill rests on a single activity. The solutions, the starters and the
// wrong answers are tested with every other exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { MODULE8 } from "./content/module8.mjs";
import { objectivesOf } from "./skills.mjs";
import { EXERCISES } from "./content/index.mjs";
import { sqlAdvice } from "./check-help.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const item = (name) => MODULE8.exercises.find((e) => e.id === "py8." + name);
const SEEDS = [1, 7, 12345];

let env;
async function python() {
  if (env !== undefined) return env;
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return (env = null);
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  py.runPython("import os\nos.makedirs('/data', exist_ok=True)");
  return (env = { py, harness });
}
async function grade({ py, harness }, exercise, code, seed) {
  for (const [name, text] of Object.entries(exercise.files)) py.FS.writeFile("/data/" + name, text);
  const ns = py.globals.get("dict")();
  await harness.get("run_main")(code, ns);
  return harness.get("run_tests")(ns, exercise.tests, seed, "").toJs({ dict_converter: Object.fromEntries });
}
// The start code with other queries in place of its own.
function write(exercise, queries) {
  let code = exercise.starter;
  for (const [name, sql] of Object.entries(typeof queries === "string" ? { QUERY: queries } : queries)) {
    const pattern = new RegExp(`${name} = """[\\s\\S]*?"""`);
    assert.match(code, pattern);
    code = code.replace(pattern, () => `${name} = """${sql}"""`);
  }
  return code;
}

const PAID = "FROM lines JOIN products ON products.id = product_id JOIN orders ON orders.id = order_id WHERE status = 'paid'";
const OTHERS = [
  ["returns", "WITH old AS (SELECT *, EXISTS (SELECT 1 FROM returns r WHERE r.order_id = o.id AND julianday(r.back) - julianday(o.sent) <= 30) AS b FROM orders o WHERE julianday('2026-06-30') - julianday(sent) >= 30) SELECT campaign, COUNT(*), ROUND(AVG(b) * 100, 1) AS share FROM old GROUP BY 1 ORDER BY 3 DESC, 1"],
  ["star", "WITH dated AS (SELECT *, COALESCE(last_day, '9999-12-31') AS until FROM products), named AS (SELECT amount, (SELECT family FROM dated d WHERE d.code = s.code AND s.day BETWEEN d.first_day AND d.until) AS f FROM sales s) SELECT COALESCE(f, 'unknown'), SUM(amount) FROM named GROUP BY 1 ORDER BY 2 DESC, 1"],
  ["first-columns", "select products.name, products.price from products order by price;"],
  ["first-rows", { LAMPS: "SELECT name, price FROM products WHERE category LIKE 'lamps' ORDER BY price", CHEAP: "SELECT name, price FROM products WHERE NOT price >= 30" }],
  ["first-order", "SELECT name, price FROM products ORDER BY 2 DESC, 1 ASC LIMIT 3"],
  ["first-count", { PAID: "SELECT SUM(status = 'paid') AS paid FROM orders", PIECES: 'SELECT TOTAL(quantity) AS "Pieces" FROM lines' }],
  ["select-where", "select name, price from products where not price > 50 and stock >= 1 order by 2, 1;"],
  ["null", { UNKNOWN: "SELECT id, name FROM customers WHERE city IS NULL", ELSEWHERE: "SELECT * FROM customers WHERE city IS NOT 'Lyon' ORDER BY id" }],
  ["null", { UNKNOWN: "SELECT id, name FROM customers WHERE COALESCE(city, '') = '' ORDER BY id", ELSEWHERE: "SELECT * FROM customers WHERE COALESCE(city, '?') <> 'Lyon' ORDER BY id" }],
  ["group", "SELECT * FROM (SELECT category, COUNT(id) AS n, ROUND(SUM(price) * 1.0 / COUNT(*), 2) AS a FROM products GROUP BY 1) WHERE n > 1 ORDER BY a DESC, category"],
  ["join", "SELECT p.name, SUM(l.quantity), SUM(l.quantity * l.price) FROM products p, lines l, orders o WHERE p.id = l.product_id AND o.id = l.order_id AND o.status = 'paid' GROUP BY p.name ORDER BY 3 DESC, 1"],
  ["join", "WITH paid AS (SELECT l.* FROM lines l JOIN orders o ON o.id = l.order_id WHERE o.status <> 'cancelled') SELECT name, SUM(quantity), SUM(quantity * paid.price) AS r FROM products JOIN paid ON product_id = id GROUP BY id ORDER BY r DESC, name"],
  ["left-join", "SELECT id, name, (SELECT COUNT(*) FROM orders WHERE customer_id = customers.id AND status = 'paid') AS n FROM customers ORDER BY n DESC, id"],
  ["left-join", "SELECT c.id, c.name, SUM(CASE WHEN o.status = 'paid' THEN 1 ELSE 0 END) AS n FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id, c.name ORDER BY n DESC, c.id"],
  ["two-steps", "SELECT COUNT(a), ROUND(1.0 * SUM(a) / COUNT(a), 2), MAX(a) FROM (SELECT SUM(l.quantity * l.price) AS a FROM lines l, orders o WHERE o.id = l.order_id AND o.status = 'paid' GROUP BY o.id)"],
  ["two-steps", "WITH paid AS (SELECT id FROM orders WHERE status = 'paid'), amounts AS (SELECT SUM(quantity * price) AS amount FROM lines WHERE order_id IN (SELECT id FROM paid) GROUP BY order_id) SELECT COUNT(*), AVG(amount), MAX(amount) FROM amounts;"],
  ["counted-twice", "SELECT (SELECT COUNT(*) FROM orders WHERE status = 'paid'), (SELECT SUM(quantity * price) FROM lines JOIN orders ON orders.id = order_id WHERE status = 'paid'), (SELECT SUM(delivery) FROM orders WHERE status = 'paid')"],
  ["counted-twice", "SELECT COUNT(*), SUM(amount), SUM(delivery) FROM (SELECT o.id, o.delivery, SUM(l.quantity * l.price) AS amount FROM orders o JOIN lines l ON l.order_id = o.id WHERE o.status = 'paid' GROUP BY o.id)"],
  ["months", "SELECT substr(placed, 1, 7) AS m, COUNT(DISTINCT order_id), SUM(quantity * price) FROM orders JOIN lines ON order_id = id WHERE status = 'paid' AND m IN ('2026-01', '2026-02', '2026-03') GROUP BY m ORDER BY m"],
  ["months", "SELECT strftime('%Y-%m', placed) AS m, COUNT(DISTINCT order_id), SUM(quantity * price) FROM orders JOIN lines ON order_id = id WHERE status = 'paid' AND date(placed) BETWEEN '2026-01-01' AND '2026-03-31' GROUP BY m ORDER BY m"],
  ["one-spelling", "SELECT TRIM(LOWER(source)), SUM(orders) FROM orders_by_source GROUP BY 1 ORDER BY 2 DESC, 1"],
  ["one-spelling", "WITH clean AS (SELECT REPLACE(LOWER(source), ' ', '') AS c, orders FROM orders_by_source) SELECT c, SUM(orders) AS n FROM clean GROUP BY c ORDER BY n DESC, c"],
  ["campaign-country", "WITH c AS (SELECT *, INSTR(name, '_') AS at FROM campaigns) SELECT IIF(at = 0, 'unknown', SUBSTR(name, 1, at - 1)) AS country, SUM(spend) AS s, ROUND(SUM(spend) * 1.0 / SUM(clicks), 2) FROM c GROUP BY country ORDER BY s DESC, country"],
  ["campaign-country", "SELECT CASE WHEN name NOT LIKE '%#_%' ESCAPE '#' THEN 'unknown' ELSE SUBSTRING(name, 1, INSTR(name, '_') - 1) END, SUM(spend), ROUND(CAST(SUM(spend) AS REAL) / SUM(clicks), 2) FROM campaigns GROUP BY 1 ORDER BY 2 DESC, 1"],
  ["came-back", "SELECT COUNT(*), COUNT(CASE WHEN n > 1 THEN 1 END), ROUND(AVG(CASE WHEN n > 1 THEN 100.0 ELSE 0 END), 1) FROM (SELECT COUNT(*) AS n FROM orders WHERE status = 'paid' GROUP BY customer_id)"],
  ["best-of-each", `WITH s AS (SELECT category, name, SUM(quantity) AS sold ${PAID} GROUP BY products.id) SELECT * FROM s WHERE sold = (SELECT MAX(sold) FROM s AS other WHERE other.category = s.category) ORDER BY 1, 2`],
  ["best-of-each", `WITH s AS (SELECT category, name, SUM(quantity) AS sold, DENSE_RANK() OVER (PARTITION BY category ORDER BY SUM(quantity) DESC) AS r ${PAID} GROUP BY products.id) SELECT category, name, sold FROM s WHERE r = 1 ORDER BY 1, 2`],
  ["month-change", "WITH m AS (SELECT substr(placed, 1, 7) AS month, SUM(quantity * price) AS r FROM orders JOIN lines ON order_id = id WHERE status = 'paid' GROUP BY 1) SELECT month, r, r - (SELECT r FROM m AS b WHERE b.month < m.month ORDER BY b.month DESC LIMIT 1), (SELECT SUM(r) FROM m AS b WHERE b.month <= m.month) FROM m ORDER BY month"],
  ["cohorts", "WITH paid AS (SELECT customer_id, placed, date(placed) AS day, MIN(placed) OVER (PARTITION BY customer_id) AS start FROM orders WHERE status = 'paid'), people AS (SELECT customer_id, substr(start, 1, 7) AS month, MAX(placed > start AND day <= date(start, '+60 days')) AS back FROM paid GROUP BY customer_id) SELECT month, COUNT(*), IIF(month < '2026-05', SUM(back), NULL) FROM people GROUP BY month ORDER BY month"],
  ["cohorts", "WITH f AS (SELECT customer_id AS c, MIN(placed) AS p FROM orders WHERE status = 'paid' GROUP BY 1) SELECT strftime('%Y-%m', p) AS m, COUNT(*), CASE WHEN strftime('%Y-%m', p) IN ('2026-05', '2026-06') THEN NULL ELSE SUM(EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = f.c AND o.status = 'paid' AND o.placed > f.p AND julianday(date(o.placed)) <= julianday(date(f.p)) + 60)) END FROM f GROUP BY m ORDER BY 1"],
  ["last-visit", "SELECT COALESCE((SELECT source FROM visits v WHERE v.visitor = s.visitor AND v.at <= s.at ORDER BY v.at DESC LIMIT 1), 'unknown') AS c, COUNT(*), SUM(amount) FROM sales s GROUP BY c ORDER BY 3 DESC, 1"],
  ["last-visit", "WITH one AS (SELECT sales.id, amount, MAX(visits.at), source FROM sales LEFT JOIN visits ON visits.visitor = sales.visitor AND NOT visits.at > sales.at GROUP BY sales.id) SELECT IFNULL(source, 'unknown') AS c, COUNT(id), SUM(amount) FROM one GROUP BY c ORDER BY SUM(amount) DESC, c"],
  ["audit", "WITH s AS (SELECT customer_id, SUM(quantity * price) AS spent FROM orders JOIN lines ON order_id = id WHERE status = 'paid' GROUP BY customer_id) SELECT id, name, spent FROM s JOIN customers ON id = customer_id ORDER BY spent DESC, id LIMIT 3"],
  ["monday", {
    ASLEEP: "SELECT c.id, c.name, date(MAX(o.placed)) FROM customers c JOIN orders o ON o.customer_id = c.id AND o.status = 'paid' WHERE NOT EXISTS (SELECT 1 FROM orders n WHERE n.customer_id = c.id AND n.status = 'paid' AND n.placed >= '2026-04-01') GROUP BY c.id ORDER BY 3, 1",
    SHORT: `WITH june AS (SELECT product_id, SUM(quantity) AS sold ${PAID} AND placed > '2026-06' GROUP BY product_id) SELECT name, sold, stock FROM products JOIN june ON product_id = id WHERE sold > stock ORDER BY name`,
    SHARES: `SELECT category, SUM(quantity * lines.price) AS r, ROUND(SUM(quantity * lines.price) * 100.0 / SUM(SUM(quantity * lines.price)) OVER (), 1) ${PAID} GROUP BY category ORDER BY r DESC, category`,
  }],
];

test("other right queries pass", { timeout: 120_000 }, async (t) => {
  const e = await python();
  if (!e) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  for (const [name, queries] of OTHERS) for (const seed of SEEDS)
    assert.deepEqual((await grade(e, item(name), write(item(name), queries), seed)).filter((r) => !r.ok).map((r) => `${r.name}: ${r.message}`), [], `${name} seed ${seed}\n${JSON.stringify(queries)}`);
  const covered = new Set(OTHERS.map(([name]) => name));
  for (const x of MODULE8.exercises) if (x.kind !== "questions") assert.ok(covered.has(x.id.slice(4)), x.id);
});

test("in the audit, one repair passes one check and leaves the others", { timeout: 120_000 }, async (t) => {
  const e = await python();
  if (!e) return t.skip("Pyodide not found");
  const exercise = item("audit");
  for (const [check, from, to] of [
    ["test_which_orders", "GROUP BY", "WHERE orders.status = 'paid'\nGROUP BY"],
    ["test_which_price", "quantity * products.price", "quantity * lines.price"],
    ["test_which_customer", "GROUP BY customers.name", "GROUP BY customers.id"],
  ]) {
    assert.ok(exercise.starter.includes(from), check);
    const passed = (await grade(e, exercise, exercise.starter.replace(from, to), 7)).filter((r) => r.ok).map((r) => r.name);
    assert.deepEqual(passed, [check]);
  }
});

test("start codes run, and no check passes before the learner writes", { timeout: 120_000 }, async (t) => {
  const e = await python();
  if (!e) return t.skip("Pyodide not found");
  for (const x of MODULE8.exercises) if (x.kind !== "questions") assert.deepEqual((await grade(e, x, x.starter, 7)).filter((r) => r.ok), [], x.id);
});

test("every SQL skill can be shown again on another activity", () => {
  const skills = new Set(MODULE8.exercises.flatMap((e) => Object.values(objectivesOf(e))).filter((s) => s.startsWith("python.sql-")));
  assert.equal(skills.size, 6);
  for (const s of skills) assert.ok(EXERCISES.filter((e) => Object.values(objectivesOf(e)).includes(s)).length >= 2, s);
});

test("the tests never show a query that answers", () => {
  for (const e of MODULE8.exercises) if (e.kind !== "questions") assert.doesNotMatch(e.tests, /GROUP BY|ORDER BY|JOIN|\bWHERE\b/, e.id);
});

// The advice next to a wrong answer, on the messages the checks really give.
const SLIPS = [
  ["first-columns", "SELECT price, name FROM products", /not in the right columns/],
  ["first-rows", { LAMPS: "SELECT name, price FROM products WHERE category = 'lamps'", CHEAP: "SELECT name, price FROM products WHERE price < 30" }, /letter by letter/],
  ["first-rows", { LAMPS: "SELECT name, price FROM products WHERE category = 'Lamps'", CHEAP: "SELECT name, price FROM products WHERE price <= 30" }, /should not be there/],
  ["first-rows", { LAMPS: "SELECT name, price FROM products", CHEAP: "SELECT name, price FROM products WHERE price < 30" }, /should not be there/],
  ["first-order", "SELECT name, price FROM products ORDER BY price DESC LIMIT 2", /loses rows/],
  ["null", { UNKNOWN: "SELECT id, name FROM customers WHERE city = NULL ORDER BY id", ELSEWHERE: "SELECT * FROM customers WHERE city IS NOT 'Lyon' ORDER BY id" }, /IS NULL/],
  ["one-spelling", "SELECT source, SUM(orders) FROM orders_by_source GROUP BY source ORDER BY 2 DESC, 1", /capital letter or a space/],
  ["one-spelling", "SELECT LOWER(TRIM(source)) AS c, SUM(orders) FROM orders_by_source GROUP BY source ORDER BY 2 DESC, c", /'(search|email)' is spread over several rows/],
  ["campaign-country", "SELECT CASE WHEN INSTR(name, '_') > 0 THEN SUBSTR(name, 1, INSTR(name, '_') - 1) ELSE 'unknown' END AS c, SUM(spend) AS s, SUM(spend) / SUM(clicks) FROM campaigns GROUP BY c ORDER BY s DESC, c", /decimals are lost/],
  ["cohorts", "WITH firsts AS (SELECT customer_id, MIN(placed) AS placed, strftime('%Y-%m', MIN(placed)) AS month FROM orders WHERE status = 'paid' GROUP BY customer_id) SELECT firsts.month, COUNT(DISTINCT firsts.customer_id), CASE WHEN firsts.month <= '2026-04' THEN COUNT(later.id) END FROM firsts LEFT JOIN orders AS later ON later.customer_id = firsts.customer_id AND later.status = 'paid' AND later.placed > firsts.placed AND julianday(date(later.placed)) - julianday(date(firsts.placed)) <= 60 GROUP BY firsts.month ORDER BY 1", /come back several times/],
  ["left-join", "SELECT c.id, c.name, COUNT(o.id) AS n FROM customers c JOIN orders o ON o.customer_id = c.id AND o.status = 'paid' GROUP BY c.id ORDER BY n DESC, c.id", /loses rows/],
];

test("the usual slips get their advice, and it never follows a right answer", { timeout: 240_000 }, async (t) => {
  const run = await python();
  if (!run) return t.skip("Pyodide is not in this checkout");
  for (const [name, queries, expected] of SLIPS) {
    const code = write(item(name), queries);
    const failed = (await grade(run, item(name), code, 7)).filter((r) => !r.ok && r.passed !== true && r.status !== "passed");
    const advice = failed.map((r) => sqlAdvice(r.message, code)).filter(Boolean);
    assert.ok(advice.length && advice.every((a) => expected.test(a)), `${name}: ${JSON.stringify(failed)} → ${JSON.stringify(advice)}`);
  }
  assert.equal(sqlAdvice("The check failed.", "x = NULL"), null);
  assert.equal(sqlAdvice("Expected: (3,). Your query gives: (4,)."), null);
});
