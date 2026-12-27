// Changing a database: other right ways of writing pass, and the questions say
// what the database really does. Solutions, starters and wrong answers are tested
// with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CHANGE_STEPS } from "./content/change-steps.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const [every, price, forget, slow] = CHANGE_STEPS;
const OTHERS = [
  [price, `def change_price(conn, product, price):\n    found = conn.execute("SELECT id, price FROM products WHERE id = :id", {"id": product}).fetchall()\n    if len(found) != 1:\n        return False\n    try:\n        conn.execute("UPDATE products SET price = ? WHERE id = ?", [price, product])\n        conn.execute("INSERT INTO price_history VALUES (?, ?)", found[0])\n    except Exception:\n        conn.rollback()\n        raise\n    conn.commit()\n    return True`],
  [price, `def change_price(conn, product, price):\n    with conn:\n        kept = conn.execute("INSERT INTO price_history SELECT id, price FROM products WHERE id = ?", (product,)).rowcount\n        conn.execute("UPDATE products SET price = ? WHERE id = ?", (price, product))\n    return kept == 1`],
  [slow, `def prepare(conn):\n    try:\n        conn.execute("CREATE INDEX by_day ON orders (placed, amount)")\n    except Exception:\n        pass\ndef month_total(conn, month):\n    amounts = [a for (a,) in conn.execute("SELECT amount FROM orders WHERE placed GLOB ?", [month + "*"])]\n    return len(amounts), sum(amounts)`],
  [slow, `def prepare(conn):\n    if not conn.execute("PRAGMA index_list(orders)").fetchall():\n        conn.execute("CREATE INDEX i ON orders (placed DESC)")\n        conn.commit()\ndef month_total(conn, month):\n    y, m = map(int, month.split("-"))\n    after = f"{y + m // 12}-{m % 12 + 1:02}"\n    return conn.execute("SELECT COUNT(*), TOTAL(amount) FROM orders WHERE placed BETWEEN ? AND ?", (month, after)).fetchone()`],
  [forget, `def forget_customer(conn, email):\n    with conn:\n        a = conn.execute("DELETE FROM newsletter WHERE email = ? COLLATE NOCASE", (email,))\n        b = conn.execute("UPDATE orders SET (name, email) = (NULL, NULL) WHERE email = ? COLLATE NOCASE", (email,))\n        return [a.rowcount, b.rowcount]`],
  [forget, `def forget_customer(conn, email):\n    same = "WHERE lower(email) = ?"\n    who = [email.lower()]\n    letters = conn.execute("SELECT COUNT(*) FROM newsletter " + same, who).fetchone()[0]\n    orders = conn.execute("SELECT COUNT(*) FROM orders " + same, who).fetchone()[0]\n    with conn:\n        conn.execute("DELETE FROM newsletter " + same, who)\n        conn.execute("UPDATE orders SET name = ?, email = ? " + same, [None, None] + who)\n    return letters, orders`],
];

test("other right ways of writing pass, and the questions tell the truth", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  await py.loadPackagesFromImports("import sqlite3");
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const [x, code] of OTHERS) for (const seed of [1, 7, 12345]) {
    const ns = py.globals.get("dict")();
    await harness.get("run_main")(code, ns);
    const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
    assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
  }
  // The window of the questions, on a real table of 214 products.
  const lines = every.code.split("\n").filter((line) => line.startsWith("shop> ")).map((line) => line.slice(6).replace(/ *--.*$/, "").replace(/^\.+$/, "ROLLBACK;").replace(/^\.+ *$/, "ROLLBACK;")).filter(Boolean);
  const answers = every.code.split("\n").filter((line) => line && !line.startsWith("shop> "));
  py.globals.set("LINES", py.toPy(lines));
  const seen = JSON.parse(py.runPython(`
import json, sqlite3
db = sqlite3.connect(":memory:", isolation_level=None)
db.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price REAL)")
db.execute("CREATE TABLE carts (id INTEGER, email TEXT)")
db.executemany("INSERT INTO products VALUES (?, ?, ?, ?)", [(i, "Oak lamp" if i == 12 else f"Product {i}", "Shelves" if i > 183 else "Lamps", 45 if i == 12 else 100) for i in range(1, 215)])
db.executemany("INSERT INTO carts VALUES (?, ?)", [(1, None), (2, "ada@example.com")])
said = []
for line in LINES:
    got = db.execute(line)
    if line.startswith("SELECT"):
        said += [" | ".join(f"{v:g}" if isinstance(v, float) else str(v) for v in row) for row in got]
    elif line[:6] in ("UPDATE", "DELETE"):
        said.append(f"{got.rowcount} row{'' if got.rowcount == 1 else 's'} changed")
json.dumps([said, db.execute("SELECT price FROM products WHERE id = 200").fetchone()[0], db.execute("SELECT price FROM products WHERE id = 12").fetchone()[0]])`));
  assert.deepEqual(seen[0], answers);
  assert.ok(lines.includes("ROLLBACK;") && Math.abs(seen[1] - 81) < 1e-9 && seen[2] === 49);
});
