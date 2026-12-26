// Harbor & Pine — from which amount should delivery be free? Step 2 of the
// delivery case: the Finance mission works on a few orders by hand, this project
// on all of them, ATLAS Module 9 turns the result into a page.
// DELIVERY_ROWS is the content of outputs/limits.json with the model files. The
// other two steps use it; harbor-delivery.test.mjs calculates it again without
// Python, and tests/scientific/harbor_delivery.py runs the model itself.
export const DELIVERY_TODAY = 50;
export const DELIVERY_ROWS = Object.freeze([
  { limit: 30, paying: 37, losing: 30, result: 757.54, new_orders: 0, new_result: 0 },
  { limit: 50, paying: 73, losing: 30, result: 933.94, new_orders: 0, new_result: 0 },
  { limit: 75, paying: 82, losing: 30, result: 978.04, new_orders: 9, new_result: 184.86 },
  { limit: 130, paying: 114, losing: 30, result: 1134.84, new_orders: 41, new_result: 255.38 },
  { limit: 200, paying: 117, losing: 30, result: 1149.54, new_orders: 44, new_result: 329 },
].map(Object.freeze));

const CONFIG = String.raw`"""Rules of the shop, and the limits to compare. Amounts in euros."""

TODAY = 50                        # today, delivery is free from this amount of products
LIMITS = [30, 50, 75, 130, 200]   # the limits to compare
DELIVERY_PRICE = 5                # what the customer pays below the limit
PAYMENT_FEE = 0.02                # share of everything the customer pays, kept by the bank
`;

const LOAD = String.raw`"""Reading the files (given). Wrong and repeated lines are left out: sorting them
is the subject of the project "Do our orders make money?"."""
import csv
import json


def load_catalogue(path="data/catalogue.json"):
    """{"L1": {"name", "price", "cost", "shipping"}, ...}: amounts in euros."""
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def load_orders(catalogue, path="data/orders.csv"):
    """[{"L1": 2, "S2": 1}, ...]: one basket per order, product -> quantity."""
    baskets, seen = {}, set()
    with open(path, encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            line = tuple(row.values())
            if row["product"] not in catalogue or not row["quantity"].isdigit() or row["quantity"] == "0" or line in seen:
                continue
            seen.add(line)
            basket = baskets.setdefault(row["order"], {})
            basket[row["product"]] = basket.get(row["product"], 0) + int(row["quantity"])
    return list(baskets.values())
`;

const DOCS = {
  order: `    """What one order brings, when delivery is free from \`limit\` euros of products.

    products: price x quantity of every product in the basket
    delivery: DELIVERY_PRICE if products is below the limit, else 0
    costs: cost x quantity of every product
           + the highest shipping among the products (one parcel, charged once)
           + PAYMENT_FEE x (products + delivery)

    Returns two values: does the customer pay delivery (True or False),
    and the result: products + delivery - costs."""`,
  compare: `    """One dict per limit, in the order received:

    "limit"
    "paying": how many orders pay delivery with this limit
    "losing": how many orders have a result below 0
    "result": the results of all orders together
    "new_orders": how many orders pay with this limit, but do not pay with \`today\`
    "new_result": the results of these new orders together, with this limit

    Round "result" and "new_result" to 2 decimals, at the end."""`,
  estimate: `    """The result if \`leave\` percent of the new paying customers stop buying.

    row: one dict of compare_limits. leave: from 0 to 100.
    We suppose that the customers who leave are like the others: 10 percent of
    them take away 10 percent of "new_result"."""`,
};
const HEAD = (what) => `"""From which amount should delivery be free?${what}"""
from config import DELIVERY_PRICE, PAYMENT_FEE


`;
const TODO = `${HEAD(" Write the three functions;\ntests/test_limits.py checks them on small examples.")}def order_result(basket, catalogue, limit):
${DOCS.order}
    raise NotImplementedError


def compare_limits(orders, catalogue, limits, today):
${DOCS.compare}
    raise NotImplementedError


def estimate(row, leave):
${DOCS.estimate}
    raise NotImplementedError
`;
const MODEL = `${HEAD(" (Model version.)")}def order_result(basket, catalogue, limit):
${DOCS.order}
    products = sum(catalogue[p]["price"] * n for p, n in basket.items())
    pays = products < limit
    delivery = DELIVERY_PRICE if pays else 0
    costs = sum(catalogue[p]["cost"] * n for p, n in basket.items())
    costs += max(catalogue[p]["shipping"] for p in basket)
    costs += PAYMENT_FEE * (products + delivery)
    return pays, products + delivery - costs


def compare_limits(orders, catalogue, limits, today):
${DOCS.compare}
    pays_today = [order_result(basket, catalogue, today)[0] for basket in orders]
    rows = []
    for limit in limits:
        results = [order_result(basket, catalogue, limit) for basket in orders]
        new = [result for (pays, result), before in zip(results, pays_today) if pays and not before]
        rows.append({
            "limit": limit,
            "paying": sum(pays for pays, _ in results),
            "losing": sum(result < 0 for _, result in results),
            "result": round(sum(result for _, result in results), 2),
            "new_orders": len(new),
            "new_result": round(sum(new), 2),
        })
    return rows


def estimate(row, leave):
${DOCS.estimate}
    return row["result"] - row["new_result"] * leave / 100
`;

const MAIN = String.raw`"""Harbor & Pine: from which amount should delivery be free?

Run from the project folder: python main.py   (outputs/limits.json is written)
"""
import json
import os

from config import LIMITS, TODAY
from shop.limits import compare_limits, estimate
from shop.load import load_catalogue, load_orders


def main():
    catalogue = load_catalogue()
    orders = load_orders(catalogue)
    rows = compare_limits(orders, catalogue, LIMITS, TODAY)

    print(f"{len(orders)} orders. Today, delivery is free from {TODAY} €.")
    print()
    print("If every customer stays:")
    for row in rows:
        print(f"  free from {row['limit']:>3} €: {row['paying']:>3} orders pay delivery, result {row['result']:>8.2f} €")

    print()
    print("If some of the customers who start paying leave:")
    for leave in (0, 10, 20, 40, 60, 80, 100):
        best = max(rows, key=lambda row: estimate(row, leave))
        print(f"  {leave:>3} % leave: best limit {best['limit']:>3} €, result {estimate(best, leave):>8.2f} €")

    os.makedirs("outputs", exist_ok=True)
    with open("outputs/limits.json", "w", encoding="utf-8") as f:
        json.dump({"today": TODAY, "limits": rows}, f, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
`;

const TESTS = String.raw`"""Tests on a small invented catalogue, and on the four orders of the Finance
mission. They run with pytest on your computer and with the workspace's own
test runner."""
import copy
import math

from shop.limits import compare_limits, estimate, order_result

SHOP = {
    "a": {"name": "Cup", "price": 10, "cost": 4, "shipping": 3},
    "b": {"name": "Bench", "price": 50, "cost": 30, "shipping": 25},
    "c": {"name": "Bowl", "price": 20, "cost": 8, "shipping": 6},
}
HARBOR = {
    "lamp": {"name": "Oak lamp", "price": 24, "cost": 11, "shipping": 8},
    "shelf": {"name": "Pine shelf", "price": 35, "cost": 19, "shipping": 12},
    "table": {"name": "Harbor table", "price": 120, "cost": 78, "shipping": 45},
}
ORDERS = [{"a": 1}, {"c": 2}, {"b": 1}, {"b": 2}]


def close(x, y):
    return math.isclose(x, y, abs_tol=0.0051)


def test_the_four_orders_of_the_finance_mission():
    baskets = [{"lamp": 1}, {"shelf": 2}, {"table": 1}, {"table": 1, "lamp": 2}]
    today = [order_result(b, HARBOR, 50) for b in baskets]
    assert [pays for pays, _ in today] == [True, False, False, False]
    assert all(close(x, y) for (_, x), y in zip(today, [9.42, 18.60, -5.40, 19.64]))
    assert all(close(order_result(b, HARBOR, 130)[1], y) for b, y in zip(baskets, [9.42, 23.50, -0.50, 19.64]))


def test_delivery_is_free_from_the_limit_itself():
    assert order_result({"b": 1}, SHOP, 50)[0] is False
    assert order_result({"b": 1}, SHOP, 51)[0] is True


def test_one_parcel_is_charged_once():
    pays, result = order_result({"a": 1, "b": 1, "c": 2}, SHOP, 50)
    assert not pays and close(result, 100 - 4 - 30 - 16 - 25 - 2)


def test_each_limit_is_compared_with_today():
    before = copy.deepcopy(ORDERS)
    rows = compare_limits(ORDERS, SHOP, [100, 0, 30], today=30)
    assert ORDERS == before
    assert [row["limit"] for row in rows] == [100, 0, 30]
    assert [row["paying"] for row in rows] == [3, 0, 1]
    assert [row["losing"] for row in rows] == [1, 1, 1]
    assert [row["new_orders"] for row in rows] == [2, 0, 0]
    assert all(close(row["result"], x) for row, x in zip(rows, [41.7, 27.0, 31.9]))
    assert all(close(row["new_result"], x) for row, x in zip(rows, [21.0, 0, 0]))


def test_amounts_are_rounded_to_the_cent():
    shop = {"a": {"name": "Cup", "price": 9.99, "cost": 4, "shipping": 3}}
    row = compare_limits([{"a": 1}, {"a": 3}], shop, [20], today=5)[0]
    assert row["result"] == 22.06 and row["new_result"] == 7.69


def test_only_new_paying_customers_can_leave():
    row = {"limit": 80, "result": 200.0, "new_result": 60.0}
    assert [round(estimate(row, leave), 2) for leave in (0, 10, 50, 100)] == [200, 194, 170, 140]
`;

export const HARBOR_DELIVERY_TEMPLATE = {
  id: "harbor-pine-delivery",
  label: "Harbor & Pine — From which amount should delivery be free?",
  entry: "main.py",
  requires: [],
  files: {
    "main.py": MAIN,
    "config.py": CONFIG,
    "shop/__init__.py": "",
    "shop/load.py": LOAD,
    "shop/limits.py": TODO,
    "tests/test_limits.py": TESTS,
    "NOTES.md": "# What I found\n\n## The best limit if every customer stays\n\n## When does the best limit change?\n\n## What this calculation supposes\n",
    "README.md": "# Harbor & Pine: from which amount should delivery be free?\n\nStep 2 of the delivery case. Harbor & Pine is a fictional shop; every figure is invented.\n\nToday, a customer pays €5 for delivery, and nothing from €50 of products. The Finance mission “The delivery question” looks at four orders by hand. Here, you calculate all 120 orders, for five possible limits.\n\n1. Write the three functions of `shop/limits.py`. The first test holds the four orders of the mission.\n2. Run `main.py`. Read both tables: if everybody stays, then if some customers leave.\n3. The first table is the start of step 3, in ATLAS Module 9. You can also open it under the console: `outputs/limits.json`.\n4. Write `NOTES.md` in a few lines.\n\nOn your computer: `python main.py`, and `python -m pytest` for the tests (Python 3.10 or later; nothing else to install, except pytest).\n",
  },
  dataFiles: {
    "data/orders.csv": "datasets/harbor-pine/orders.csv",
    "data/catalogue.json": "datasets/harbor-pine/catalogue.json",
  },
  modelFiles: { "shop/limits.py": MODEL },
  grid: [
    "All tests pass, and the four orders of the mission give the same results as by hand.",
    "The notes give the best limit if every customer stays, with its result.",
    "They say from which share of departures the best limit changes.",
    "They compare each result with today's, not only the results with each other.",
    "They say how many orders still lose money, and which ones.",
    "They name what the calculation supposes: the customers who leave are like the others.",
    "They say what could be better than expected: some customers may add a product to reach the limit.",
    "They stay short, and the figures come from the program.",
  ],
  model: [
    "If every customer stays, the highest limit wins: free delivery from €200 brings €1,149.54, against €933.94 today. But the step from €130 to €200 brings only €14.70 more.",
    "Not everyone will stay. With 10% of departures among the 44 orders that start paying, €200 is still the best limit. From about 20%, €130 is better: it asks fewer people to pay. It stays better than today until more than three quarters of them leave.",
    "Why so much room? Of the 41 orders that start paying at €130, 30 are a table sold alone. Today, each one loses €5.40. With delivery paid, it loses €0.50. When such a customer leaves, the shop loses nothing.",
    "No limit solves the table: 30 orders still lose money at €130 and at €200. That needs another decision, such as its price or its own delivery fee.",
    "The calculation supposes that the customers who leave are like those who stay. If the customers with two shelves leave first, the result is lower. It also ignores customers who add a lamp to reach the limit. Only a test in the shop can tell.",
  ],
};
