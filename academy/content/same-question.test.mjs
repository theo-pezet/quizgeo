// Every line of code shown in Library > Compare is run, on the tables shown,
// and must give the answer written there.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { runInNewContext } from "node:vm";
import { ORDERS, PRODUCTS, SAME_QUESTIONS, SHEET, TOOLS } from "./same-question.mjs";
import { evaluateSheet } from "../sheet/formula.mjs";
import { lessonById } from "./index.mjs";
import { exerciseById } from "../python/content/index.mjs";
import { getFormsItem } from "../atlas/forms-curriculum.mjs";

const plain = (x) => JSON.parse(JSON.stringify(x));
// The three shapes an answer can have: one value, a list, one value per name.
function shape(rows, answer) {
  if (Array.isArray(answer)) return rows.map((r) => (r && typeof r === "object" ? Object.values(r)[0] : r));
  if (answer && typeof answer === "object") return Array.isArray(rows) ? Object.fromEntries(rows.map((r) => Object.values(r))) : rows;
  return Array.isArray(rows) ? Object.values(rows[0])[0] : rows;
}
const python = (code) => execFileSync("python3", ["-I", "-c", code], { encoding: "utf8", input: JSON.stringify({ orders: ORDERS, products: PRODUCTS, questions: SAME_QUESTIONS }) });
const hasPandas = (() => {
  try {
    execFileSync("python3", ["-I", "-c", "import pandas"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

test("the sheet gives what its sentence says", () => {
  for (const { id, sheet, sheetGives } of SAME_QUESTIONS) {
    const [value, sentence] = sheetGives;
    assert.equal(evaluateSheet({ ...SHEET, I1: sheet }, { cols: 9, rows: 6 }, true).I1, value, id);
    assert.ok(sentence.startsWith(String(value)), id);
  }
  // The cases the sentences mention.
  const other = (formula) => evaluateSheet({ ...SHEET, I1: formula }, { cols: 9, rows: 6 }, true).I1;
  assert.equal(other("=XLOOKUP(C6,F2:F4,G2:G4)").code, "#N/A");
  assert.deepEqual([2, 3, 4, 5].map((r) => other(`=COUNTIF(F2:F4,C${r})`)), [1, 1, 1, 1]);
  assert.equal(other('=COUNTIF(D2:D6,">40")'), 1);
});

test("SQL gives the answer", () => {
  const out = JSON.parse(python(`
import json, sqlite3, sys
data = json.load(sys.stdin)
db = sqlite3.connect(":memory:"); db.row_factory = sqlite3.Row
db.execute("CREATE TABLE orders (id TEXT, channel TEXT, code TEXT, amount INTEGER)")
db.execute("CREATE TABLE products (code TEXT, cost INTEGER)")
db.executemany("INSERT INTO orders VALUES (:id, :channel, :code, :amount)", data["orders"])
db.executemany("INSERT INTO products VALUES (:code, :cost)", data["products"])
print(json.dumps({q["id"]: [dict(r) for r in db.execute(q["sql"])] for q in data["questions"]}))`));
  for (const { id, answer } of SAME_QUESTIONS) assert.deepEqual(shape(out[id], answer), answer, id);
});

test("JavaScript gives the answer, and leaves the tables as they were", () => {
  for (const { id, js, answer } of SAME_QUESTIONS) {
    const world = { orders: plain(ORDERS), products: plain(PRODUCTS) };
    assert.deepEqual(shape(plain(runInNewContext(js, world)), answer), answer, id);
    assert.deepEqual(plain(world.orders), ORDERS, id);
  }
});

test("pandas gives the answer", { skip: hasPandas ? false : "pandas is not installed here; the scientific stack job runs it" }, () => {
  const out = JSON.parse(python(`
import ast, json, sys
import pandas as pd
data = json.load(sys.stdin)
def last_value(code):
    names = {"pd": pd, "orders": pd.DataFrame(data["orders"]), "products": pd.DataFrame(data["products"])}
    tree = ast.parse(code)
    last = ast.Expression(tree.body.pop().value)
    exec(compile(tree, "shown", "exec"), names)
    v = eval(compile(last, "shown", "eval"), names)
    return json.loads(v.to_json(orient="records")) if isinstance(v, pd.DataFrame) else json.loads(v.to_json()) if isinstance(v, pd.Series) else v
print(json.dumps({q["id"]: last_value(q["python"]) for q in data["questions"]}))`));
  for (const { id, answer } of SAME_QUESTIONS) assert.deepEqual(shape(out[id], answer), answer, id);
});

test("every question is complete, and each tool leads to a real activity", () => {
  assert.equal(new Set(SAME_QUESTIONS.map((q) => q.id)).size, SAME_QUESTIONS.length);
  for (const q of SAME_QUESTIONS) {
    for (const { key } of TOOLS) assert.ok(q[key] && q.practise[key], `${q.id} ${key}`);
    assert.ok(lessonById[q.practise.sheet], q.id);
    assert.ok(exerciseById[q.practise.sql] && exerciseById[q.practise.python], q.id);
    assert.ok(getFormsItem(q.practise.js), `${q.id} ${q.practise.js}`);
    assert.ok(q.trap.length > 60 && q.trap.length < 260, `${q.id} ${q.trap.length}`);
  }
});
