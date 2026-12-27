import test from "node:test";
import assert from "node:assert/strict";
import { LOGIC_SLIPS, logicSlip, statements } from "./logic-slips.mjs";
import { EXERCISES } from "./content/index.mjs";

// One wrong program for each slip of logic-slips.mjs, and the same one corrected.
const EXAMPLES = [
  { kind: "return-in-loop", line: 5, wrong: "def add(values):\n    total = 0\n    for v in values:\n        total += v\n        return total\n", right: "def add(values):\n    total = 0\n    for v in values:\n        total += v\n    return total\n" },
  { kind: "both-return", line: 5, wrong: "def all_paid(orders):\n    for o in orders:\n        if not o['paid']:\n            return False\n        else:\n            return True\n", right: "def all_paid(orders):\n    for o in orders:\n        if not o['paid']:\n            return False\n    return True\n" },
  { kind: "reset-in-loop", line: 3, wrong: "def add(values):\n    for v in values:\n        total = 0\n        total += v\n    return total\n", right: "def add(values):\n    total = 0\n    for v in values:\n        total += v\n    return total\n" },
  { kind: "reset-in-loop", line: 2, wrong: "for v in values:\n    kept = []\n    if v > 3:\n        kept.append(v)\nprint(kept)\n", right: "for v in values:\n    kept = []\n    for x in v:\n        kept.append(x)\n    print(kept)\n" },
  { kind: "replaced-not-added", line: 3, wrong: "total = 0\nfor v in values:\n    total = v\nprint(total)\n", right: "best = 0\nfor v in values:\n    if v > best:\n        best = v\nprint(best)\n" },
  { kind: "after-loop", line: 4, wrong: "prices = []\nfor row in rows:\n    price = float(row['price'])\nprices.append(price)\nprint(prices)\n", right: "prices = []\nfor row in rows:\n    price = float(row['price'])\n    prices.append(price)\nprint(prices)\n" },
  { kind: "shrinking-list", line: 3, wrong: "for v in values:\n    if v < 0:\n        values.remove(v)\n", right: "kept = []\nfor v in values:\n    if v >= 0:\n        kept.append(v)\n" },
  { kind: "last-one-missing", line: 1, wrong: "for i in range(len(values) - 1):\n    print(values[i])\n", right: "for i in range(len(values) - 1):\n    print(values[i + 1] - values[i])\n" },
  { kind: "always-true", line: 1, wrong: "if channel == 'Email' or 'Search':\n    print(channel)\n", right: "if channel == 'Email' or channel == 'Search':\n    print(channel)\n" },
  { kind: "result-lost", line: 2, wrong: "name = ' Lamp '\nname.strip()\nprint(name)\n", right: "name = ' Lamp '\nname = name.strip()\nprint(name)\n" },
  { kind: "result-lost", line: 1, wrong: "sorted(values)\nprint(values)\n", right: "values = sorted(values)\nprint(values)\n" },
  { kind: "result-lost", line: 2, wrong: "df = load()\ndf['city'].str.strip()\nprint(df)\n", right: "df = load()\ndf['city'] = df['city'].str.strip()\nprint(df)\n" },
  { kind: "result-lost", line: 2, wrong: "df = load()\ndf['price'].fillna(0)\nprint(df)\n", right: "df = load()\ndf['price'] = df['price'].fillna(0)\nprint(df)\n" },
  { kind: "result-lost", line: 2, wrong: "df = load()\ndf.drop(columns=['note'])\nprint(df)\n", right: "df = load()\ndf = df.drop(columns=['note'])\nprint(df)\n" },
  { kind: "gives-none", line: 1, wrong: "ranked = values.sort()\nprint(ranked)\n", right: "values.sort()\nprint(values)\n" },
  { kind: "not-called", line: 1, wrong: "name = text.strip\nprint(name)\n", right: "name = text.strip()\nprint(name)\n" },
  { kind: "two-equals", line: 1, wrong: "total == 5\nprint(total)\n", right: "total = 5\nprint(total == 5)\n" },
  { kind: "equals-plus", line: 3, wrong: "count = 1\nif found:\n    count =+ 1\n", right: "count = 1\nif found:\n    count += 1\n" },
  { kind: "sql-other-meaning", line: 4, wrong: 'rows = db.execute("""\nSELECT city\nFROM orders\nWHERE paid = NULL\n""")\n', right: 'rows = db.execute("""\nSELECT city\nFROM orders\nWHERE paid IS NULL\n""")\n' },
  { kind: "sql-other-meaning", line: 1, wrong: 'sql = "SELECT CAST(day AS DATE) FROM orders"\n', right: 'sql = "SELECT CAST(amount AS INTEGER), date(day) FROM orders"\n' },
  { kind: "sql-other-meaning", line: 1, wrong: "sql = \"SELECT id FROM orders WHERE day >= '31/01/2026'\"\n", right: "sql = \"SELECT id FROM orders WHERE day >= '2026-01-31'\"\n" },
  { kind: "sql-other-meaning", line: 1, wrong: "sql = \"SELECT city + ' shop' FROM orders\"\n", right: "sql = \"SELECT city || ' shop', amount + 1, date(day, '+7 days') FROM orders WHERE city <> 'Lyon'\"\n" },
  { kind: "sql-other-meaning", line: 1, wrong: 'db.execute("UPDATE orders SET city = 1 WHERE city <> NULL")\n', right: 'db.execute("UPDATE orders SET city = NULL WHERE id = 1")\n' },
  { kind: "sql-other-meaning", line: 1, wrong: "sql = \"SELECT id FROM orders WHERE status = 'paid' OR 'sent'\"\n", right: "sql = \"SELECT id FROM orders WHERE status = 'paid' OR status = 'sent' OR 'a' IN (status)\"\n" },
  { kind: "sql-other-meaning", line: 1, wrong: 'sql = "SELECT name FROM products WHERE 10 < price < 30"\n', right: 'sql = "SELECT name FROM products WHERE 10 < price AND price < 30"\n' },
  { kind: "sql-other-meaning", line: 1, wrong: "sql = \"SELECT name FROM products WHERE name = 'L%'\"\n", right: "sql = \"SELECT name FROM products WHERE name LIKE 'L%' OR name = '50%' OR strftime('%m', day) = '01'\"\n" },
  { kind: "half-question", line: 1, wrong: "if 'a' and 'b' in text:\n    print(text)\n", right: "if 'a' in text and 'b' in text:\n    print(text)\n" },
  { kind: "kept-default", line: 1, wrong: "def add(item, basket=[]):\n    basket.append(item)\n    return basket\n", right: "def add(item, basket=None):\n    if basket is None:\n        basket = []\n    basket.append(item)\n    return basket\n" },
  { kind: "same-object", line: 1, wrong: "good = bad = []\ngood.append(1)\nprint(bad)\n", right: "good = []\nbad = []\nleft = right = 0\ngood.append(1)\nprint(bad)\n" },
  { kind: "same-object", line: 1, wrong: "grid = [[0] * 3] * 3\ngrid[0][0] = 1\nprint(grid)\n", right: "grid = [[0] * 3 for _ in range(3)]\ngrid[0][0] = 1\nprint(grid)\n" },
  { kind: "copy-changed", line: 1, wrong: "df[df['price'] > 2]['price'] = 0\nprint(df)\n", right: "df.loc[df['price'] > 2, 'price'] = 0\nprint(df)\n" },
  { kind: "copy-changed", line: 1, wrong: "df['price'][df['price'] > 2] = 0\nprint(df)\n", right: "df['price'] = df['price'].fillna(0)\nshop['a']['b'] = 0\ntable[i > 2]['x'] = 1\nprint(df)\n" },
  { kind: "copy-changed", line: 1, wrong: "df['price'].fillna(0, inplace=True)\nprint(df)\n", right: "df['price'] = df['price'].fillna(0)\nprint(df)\n" },
  { kind: "copy-changed", line: 2, wrong: "for i, row in df.iterrows():\n    row['total'] = row['price'] * 2\nprint(df)\n", right: "for i, row in df.iterrows():\n    totals.append(row['price'] * 2)\nprint(totals)\n" },
  { kind: "loop-name-changed", line: 2, wrong: "for p in prices:\n    p = p * 2\nprint(prices)\n", right: "for p in prices:\n    p = p * 2\n    doubled.append(p)\nprint(doubled)\n" },
  { kind: "equals-nothing", line: 1, wrong: "if price == float('nan'):\n    print('missing')\n", right: "if math.isnan(price):\n    print('missing')\n" },
  { kind: "equals-nothing", line: 1, wrong: "empty = df[df['city'] == None]\nprint(empty)\n", right: "empty = df[df['city'].isna()]\nprint(empty)\n" },
  { kind: "power-sign", line: 1, wrong: "area = side ^ 2\nprint(area)\n", right: "area = side ** 2\nprint(area)\nboth = first ^ second\nbit = both ^ 1\nprint(both)\n" },
  { kind: "is-value", line: 1, wrong: "if city is 'Lyon':\n    print(city)\n", right: "if city == 'Lyon' or city is None:\n    print(city)\n" },
  { kind: "print-kept", line: 3, wrong: "def add(a, b):\n    total = a + b\n    return print(total)\n", right: "def add(a, b):\n    total = a + b\n    print(total)\n    return total\n" },
  { kind: "never-runs", line: 3, wrong: "def add(a, b):\n    return a + b\n    print(a)\n", right: "def add(a, b):\n    print(a)\n    return a + b\n" },
  { kind: "name-in-quotes", line: 3, wrong: "def add(a, b):\n    total = a + b\n    return 'total'\n", right: "def add(a, b):\n    total = a + b\n    return total\n" },
];

const files = (v) => (typeof v === "string" ? [v] : Object.values(v ?? {}).filter((x) => typeof x === "string"));
const solutions = EXERCISES.flatMap((e) => files(e.solution).filter((c) => /\n/.test(c)).map((code) => ({ id: e.id, code })));

test("no solution of the course is suspected", () => {
  assert.ok(solutions.length > 150, String(solutions.length));
  for (const { id, code } of solutions) assert.equal(logicSlip(code), null, `${id}: ${JSON.stringify(logicSlip(code))}`);
});

test("each slip is seen, on its line, and its corrected form is not", () => {
  assert.deepEqual([...new Set(EXAMPLES.map((x) => x.kind))].sort(), [...LOGIC_SLIPS].sort());
  for (const { kind, line, wrong, right } of EXAMPLES) {
    const found = logicSlip(wrong);
    assert.deepEqual([found?.kind, found?.line], [kind, line], wrong);
    assert.match(found.text, /[.!…]$/);
    assert.equal(logicSlip(right), null, right);
  }
});

test("a slip that the start code already has is left to the learner", () => {
  for (const { wrong } of EXAMPLES) assert.equal(logicSlip(wrong, wrong), null);
  for (const e of EXERCISES) for (const code of files(e.starter)) assert.equal(logicSlip(code, code), null, e.id);
});

test("a place left empty for the learner is not a bug of the start code", () => {
  const { starter } = EXERCISES.find((e) => e.id === "py0.first-total");
  assert.match(starter, /total = \.\.\./);
  assert.equal(logicSlip(starter), null);
  assert.equal(logicSlip(starter.replace("total = ...", "total = order"), starter)?.kind, "replaced-not-added");
});

test("a return pushed into its loop is seen in the solutions too", () => {
  let tried = 0, seen = 0;
  for (const { code } of solutions) {
    const all = statements(code), lines = code.split("\n");
    all.forEach((s, i) => {
      if (!/^return\b/.test(s.text) || !all[i - 1] || all[i - 1].indent <= s.indent) return;
      let j = i - 1;
      while (all[j].indent > s.indent) j--;
      if (!/^for\b/.test(all[j].text) || all[j + 1].indent !== s.indent + 4) return;
      if (all.slice(j, i).some((x) => /^(?:continue|try:|return)/.test(x.text)) || (all[i + 1]?.line ?? s.line + 1) > s.line + 4) return;
      tried++;
      const moved = lines.with(s.line - 1, "    " + lines[s.line - 1]).join("\n");
      if (logicSlip(moved)?.line === s.line) seen++;
    });
  }
  assert.ok(tried >= 20, String(tried));
  assert.ok(seen / tried > 0.9, `${seen} of ${tried}`);
});

test("texts, comments and long lines are not read as code", () => {
  assert.equal(logicSlip('print("x == 3")\n# total =+ 1\nnote = """\nreturn 1\nx == 2\n"""\n'), null);
  assert.deepEqual(statements('a = f(1,\n      2)\nb = "x # y"  # no\n').map((s) => [s.line, s.text]), [[1, "a = f(1,       2)"], [3, 'b = ""']]);
  assert.deepEqual(statements('a = "not closed\nb = 1\n'), []);
  for (const code of ["", "\n\n", ")))", "for", "if x:\n", "for x in y:\n", "def f():\n    for a in b:\n"]) assert.equal(logicSlip(code), null, code);
});
