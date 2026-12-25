// First steps with pandas: other right ways of writing pass, the start code
// earns nothing, and joining and selecting rest on several activities. The
// solutions and wrong answers are tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PANDAS_STEPS } from "./content/pandas-steps.mjs";
import { EXERCISES } from "./content/index.mjs";
import { objectivesOf } from "./skills.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const item = (name) => PANDAS_STEPS.find((e) => e.id === "py3.pd-" + name);

let env;
async function python() {
  if (env !== undefined) return env;
  if (!existsSync(PYODIDE) || !readdirSync(PYODIDE).some((f) => f.startsWith("pandas-"))) return (env = null);
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  await py.loadPackage(["pandas"], { messageCallback: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  py.runPython("import os\nos.makedirs('/data', exist_ok=True)");
  return (env = { py, harness });
}
async function grade({ py, harness }, exercise, code, seeds) {
  for (const [name, text] of Object.entries(exercise.files)) py.FS.writeFile("/data/" + name, text);
  const ns = py.globals.get("dict")();
  await harness.get("run_main")(code, ns);
  return seeds.flatMap((seed) => harness.get("run_tests")(ns, exercise.tests, seed, "").toJs({ dict_converter: Object.fromEntries }));
}

const PAID = `paid = orders[orders["status"].eq("paid")].copy()\n    paid["revenue"] = paid.quantity * paid.price`;
const OTHERS = {
  columns: [
    `def add_amount(orders):\n    result = orders.copy()\n    result["amount"] = result["quantity"].mul(result["price"])\n    return result\ndef total(orders):\n    return add_amount(orders)["amount"].sum()`,
    `def add_amount(orders):\n    return orders.assign(amount=lambda t: t.quantity * t.price)\ndef total(orders):\n    return sum(q * p for q, p in zip(orders["quantity"], orders["price"]))`,
  ],
  filter: [
    `def big_orders(orders, minimum):\n    t = orders.assign(amount=orders.quantity * orders.price)\n    return t.query("status == 'paid' and amount >= @minimum")[["order", "customer", "amount"]]`,
    `def big_orders(orders, minimum):\n    t = orders[orders["status"] == "paid"]\n    t = t.assign(amount=t["quantity"] * t["price"])\n    t = t[t["amount"] >= minimum]\n    return t[["amount", "customer", "order"]].reset_index(drop=True)`,
  ],
  top: [
    `def top(orders, n):\n    t = orders.assign(amount=orders.quantity * orders.price).sort_values("order")\n    return t.nlargest(n, "amount", keep="first")[["order", "product", "amount"]]`,
    `def top(orders, n):\n    t = orders.assign(amount=orders.quantity * orders.price)\n    return t.sort_values("order").sort_values("amount", ascending=False, kind="stable")[["order", "product", "amount"]].iloc[:n]`,
  ],
  missing: [
    `def summary(reviews):\n    n = int(reviews["rating"].count())\n    return {"reviews": reviews.shape[0], "rated": n, "average": None if n == 0 else round(reviews["rating"].sum() / n, 2)}\ndef to_ask(reviews):\n    return list(reviews[reviews["rating"].isnull()]["order"])`,
  ],
  groups: [
    `def by_channel(orders):\n    ${PAID}\n    g = paid.groupby("channel")["revenue"]\n    t = pd.DataFrame({"orders": g.size(), "revenue": g.sum(), "average": g.mean().round(2)})\n    return t.reset_index().sort_values(["revenue", "channel"], ascending=[False, True])`,
    `def by_channel(orders):\n    ${PAID}\n    return paid.groupby("channel").agg(orders=("order", "size"), revenue=("revenue", "sum"), average=("revenue", "mean")).sort_index().sort_values("revenue", ascending=False, kind="stable")`,
  ],
  shares: [
    `def shares(orders):\n    ${PAID}\n    t = paid.groupby(["channel", "product"])["revenue"].sum().reset_index()\n    totals = paid.groupby("channel")["revenue"].sum()\n    t["share"] = (t["revenue"] / t["channel"].map(totals) * 100).round(1)\n    return t.sort_values(["channel", "revenue", "product"], ascending=[True, False, True])`,
  ],
  merge: [
    `def by_category(orders, products):\n    ${PAID}\n    paid["category"] = paid["product"].map(products.set_index("product")["category"]).fillna("Unknown")\n    return paid.groupby("category")["revenue"].sum().reset_index().sort_values(["revenue", "category"], ascending=[False, True])`,
    `def by_category(orders, products):\n    ${PAID}\n    t = paid.merge(products, how="left").groupby("category", dropna=False, as_index=False)["revenue"].sum().fillna({"category": "Unknown"})\n    return t.sort_values(["revenue", "category"], ascending=[False, True])`,
  ],
  repeated: [
    `def sold_and_stock(orders, stock):\n    ${PAID}\n    t = pd.DataFrame({"sold": paid.groupby("product")["quantity"].sum()})\n    t["stock"] = stock.groupby("product")["stock"].sum()\n    return t.reset_index()`,
    `def sold_and_stock(orders, stock):\n    ${PAID}\n    s = stock.groupby("product", as_index=False)["stock"].sum()\n    t = paid.merge(s, on="product", validate="many_to_one")\n    return t.groupby("product").agg(sold=("quantity", "sum"), stock=("stock", "first"))`,
  ],
  pivot: [
    `def month_table(orders):\n    ${PAID}\n    paid["month"] = pd.to_datetime(paid["day"]).dt.strftime("%Y-%m")\n    return paid.groupby(["month", "channel"])["revenue"].sum().unstack(fill_value=0)`,
    `def month_table(orders):\n    ${PAID}\n    paid["month"] = pd.to_datetime(paid["day"]).dt.to_period("M")\n    return pd.pivot_table(paid, values="revenue", index="month", columns="channel", aggfunc="sum").fillna(0)`,
  ],
};

test("other right ways of writing pass", { timeout: 200_000 }, async (t) => {
  const e = await python();
  if (!e) return t.skip("pandas not found: run academy/tools/fetch-pyodide-packages.py (the scientific CI job does).");
  for (const x of PANDAS_STEPS) {
    if (x.kind === "questions") continue;
    const others = OTHERS[x.id.slice(7)];
    assert.ok(others?.length, x.id);
    for (const code of others) assert.deepEqual((await grade(e, x, "import pandas as pd\n" + code, [1, 7, 12345])).filter((r) => !r.ok).map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
  }
});

test("start codes run, and no check passes before the learner writes", { timeout: 100_000 }, async (t) => {
  const e = await python();
  if (!e) return t.skip("pandas not found");
  for (const x of PANDAS_STEPS) if (x.kind !== "questions") assert.deepEqual((await grade(e, x, x.starter, [7])).filter((r) => r.ok), [], x.id);
});

test("selecting and joining can be shown again on another activity", () => {
  for (const s of ["python.pandas-selecting.write", "python.pandas-joining.write"])
    assert.ok(EXERCISES.filter((e) => Object.values(objectivesOf(e)).includes(s)).length >= 2, s);
});
