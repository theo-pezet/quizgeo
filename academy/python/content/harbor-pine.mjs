// Harbor & Pine — do our orders make money? A practice project (Projects page)
// on the shop built in ATLAS: same products, prices and delivery rule. It is not
// part of the numbered curriculum projects, so it has its own registry.
// Data: tools/make-harbor-dataset.py. HARBOR_FIGURES is checked against an
// independent JavaScript calculation in harbor-pine.test.mjs.
import { HARBOR_DELIVERY_TEMPLATE } from "./harbor-delivery.mjs";
import { HARBOR_ASSISTANT_TEMPLATE } from "./harbor-assistant.mjs";
import { HARBOR_MONDAY_TEMPLATE } from "./harbor-monday.mjs";
import { HARBOR_MOVE_TEMPLATE } from "./harbor-move.mjs";
import { HARBOR_SERVER_TEMPLATE } from "./harbor-server.mjs";
import { HARBOR_ADVERTS_TEMPLATE } from "./harbor-adverts.mjs";
import { HARBOR_SEARCH_TEMPLATE } from "./harbor-search.mjs";

export const HARBOR_FIGURES = Object.freeze({
  accepted: 140, refused: 9, reasons: { "wrong quantity": 4, "unknown product": 2, "repeated line": 3 },
  orders: 120, sales: 7688, tableSales: 4680, tableUnits: 39, tableAlone: -5.4, result: 933.94, losing: 30, lost: -162,
});
const F = HARBOR_FIGURES;
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const CONFIG = String.raw`"""Rules of the shop. Change a value here, run again, and compare."""

FREE_DELIVERY_FROM = 50   # from this amount of products, the customer pays no delivery
DELIVERY_PRICE = 5        # what the customer pays below that amount
PAYMENT_FEE = 0.02        # share of everything the customer pays, kept by the bank
MAX_QUANTITY = 20
`;

const LOAD = String.raw`"""Reading the files (given)."""
import csv
import json


def load_catalogue(path="data/catalogue.json"):
    """{"L1": {"name", "price", "cost", "shipping"}, ...}: amounts in euros.
    cost: what the shop pays for the product. shipping: what the carrier charges."""
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def load_rows(path="data/orders.csv"):
    """One dict per line of the export. Every value is a text, as in any CSV."""
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))
`;

const DOCS = {
  clean: `    """Sort the lines of the export: (accepted, refused).

    Test in this order:
    1. "wrong quantity": not a whole number from 1 to max_quantity ("2" is fine, "1.5" is not);
    2. "unknown product": not in the catalogue;
    3. "repeated line": same order, date, product and quantity as a line already accepted.

    accepted: dicts like {"order", "date", "product", "quantity"}, quantity as an int.
    refused: (line number, reason), the first line of data being 1.
    The rows received must not change."""`,
  sales: `    """[(name, units, sales)] for each product sold, highest sales first.
    Same sales: alphabetical order of names. sales = price × units."""`,
  order: `    """What one order brings. lines: the accepted lines of that order.

    products: price × quantity of every line
    delivery: DELIVERY_PRICE if products is below FREE_DELIVERY_FROM, else 0
    costs: cost × quantity of every line
           + the highest shipping among the products (one parcel, charged once)
           + PAYMENT_FEE × (products + delivery)
    result: products + delivery - costs

    Returns {"products", "delivery", "costs", "result"}."""`,
};
const HEAD = (what) => `"""The figures of the shop${what}"""
from config import DELIVERY_PRICE, FREE_DELIVERY_FROM, MAX_QUANTITY, PAYMENT_FEE


`;
const FIGURES_TODO = `${HEAD(". Write the three functions;\ntests/test_figures.py checks them on small examples.")}def clean_lines(rows, catalogue, max_quantity=MAX_QUANTITY):
${DOCS.clean}
    raise NotImplementedError


def product_sales(lines, catalogue):
${DOCS.sales}
    raise NotImplementedError


def order_result(lines, catalogue):
${DOCS.order}
    raise NotImplementedError
`;
const FIGURES_MODEL = `${HEAD(" (model version).")}def clean_lines(rows, catalogue, max_quantity=MAX_QUANTITY):
${DOCS.clean}
    accepted, refused, seen = [], [], set()
    for number, row in enumerate(rows, start=1):
        try:
            quantity = int(row["quantity"])
        except ValueError:
            quantity = 0
        key = (row["order"], row["date"], row["product"], quantity)
        if not 1 <= quantity <= max_quantity:
            refused.append((number, "wrong quantity"))
        elif row["product"] not in catalogue:
            refused.append((number, "unknown product"))
        elif key in seen:
            refused.append((number, "repeated line"))
        else:
            seen.add(key)
            accepted.append({"order": row["order"], "date": row["date"], "product": row["product"], "quantity": quantity})
    return accepted, refused


def product_sales(lines, catalogue):
${DOCS.sales}
    units = {}
    for line in lines:
        units[line["product"]] = units.get(line["product"], 0) + line["quantity"]
    table = [(catalogue[p]["name"], n, catalogue[p]["price"] * n) for p, n in units.items()]
    return sorted(table, key=lambda row: (-row[2], row[0]))


def order_result(lines, catalogue):
${DOCS.order}
    products = sum(catalogue[line["product"]]["price"] * line["quantity"] for line in lines)
    delivery = DELIVERY_PRICE if products < FREE_DELIVERY_FROM else 0
    costs = sum(catalogue[line["product"]]["cost"] * line["quantity"] for line in lines)
    costs += max(catalogue[line["product"]]["shipping"] for line in lines)
    costs += PAYMENT_FEE * (products + delivery)
    return {"products": products, "delivery": delivery, "costs": costs, "result": products + delivery - costs}
`;

const MAIN = String.raw`"""Harbor & Pine: do our orders make money?

Run from the project folder: python main.py   (outputs/report.md is written)
"""
import os

from shop.figures import clean_lines, order_result, product_sales
from shop.load import load_catalogue, load_rows


def main():
    catalogue = load_catalogue()
    lines, refused = clean_lines(load_rows(), catalogue)
    orders = {}
    for line in lines:
        orders.setdefault(line["order"], []).append(line)
    results = {number: order_result(content, catalogue) for number, content in orders.items()}
    losing = [number for number, r in results.items() if r["result"] < 0]
    total = sum(r["result"] for r in results.values())

    report = ["# Harbor & Pine: orders", ""]
    report.append(f"{len(lines)} lines accepted, {len(refused)} refused.")
    for number, reason in refused:
        report.append(f"- line {number}: {reason}")
    report += ["", "| Product | Units | Sales |", "|---|---|---|"]
    report += [f"| {name} | {units} | {sales:,.0f} € |" for name, units, sales in product_sales(lines, catalogue)]
    report += ["", f"{len(orders)} orders bring {total:,.2f} € after products, shipping and payment fees."]
    report.append(f"{len(losing)} orders lose money: {sum(results[n]['result'] for n in losing):,.2f} € in all.")
    for number in losing[:5]:
        content = ", ".join(f"{catalogue[x['product']]['name']} x{x['quantity']}" for x in orders[number])
        report.append(f"- {number} ({content}): {results[number]['result']:,.2f} €")
    text = "\n".join(report)
    print(text)
    os.makedirs("outputs", exist_ok=True)
    with open("outputs/report.md", "w", encoding="utf-8") as f:
        f.write(text + "\n")


if __name__ == "__main__":
    main()
`;

const TESTS = String.raw`"""Tests on a small invented catalogue, not on the shop's data. They run with
pytest on your computer and with the workspace's own test runner."""
import copy
import math

from shop.figures import clean_lines, order_result, product_sales

SHOP = {
    "a": {"name": "Cup", "price": 10, "cost": 4, "shipping": 3},
    "b": {"name": "Bench", "price": 50, "cost": 30, "shipping": 25},
    "c": {"name": "Bowl", "price": 20, "cost": 8, "shipping": 6},
}


def row(product, quantity, order="1", date="2026-01-01"):
    return {"order": order, "date": date, "product": product, "quantity": quantity}


def close(x, y):
    return math.isclose(x, y, abs_tol=1e-9)


def test_bad_lines_are_refused_with_the_right_reason():
    rows = [row("a", "2"), row("a", "0"), row("z", "1"), row("a", "x"), row("b", "1.5"), row("b", "-1"), row("z", "0"), row("b", "20"), row("b", "21")]
    accepted, refused = clean_lines(rows, SHOP)
    assert [(x["product"], x["quantity"]) for x in accepted] == [("a", 2), ("b", 20)]
    assert refused == [(2, "wrong quantity"), (3, "unknown product"), (4, "wrong quantity"), (5, "wrong quantity"), (6, "wrong quantity"), (7, "wrong quantity"), (9, "wrong quantity")]


def test_only_identical_lines_are_repeated():
    rows = [row("a", "1"), row("a", "1"), row("a", "2"), row("a", "1", order="2"), row("a", "1", date="2026-01-02")]
    before = copy.deepcopy(rows)
    accepted, refused = clean_lines(rows, SHOP)
    assert refused == [(2, "repeated line")] and len(accepted) == 4
    assert rows == before


def test_product_sales_are_sorted():
    lines = [row("c", 1), row("b", 1), row("a", 2), row("c", 1), row("a", 1), row("a", 1)]
    assert product_sales(lines, SHOP) == [("Bench", 1, 50), ("Bowl", 2, 40), ("Cup", 4, 40)]


def test_a_small_order_pays_delivery():
    r = order_result([row("a", 2)], SHOP)
    assert (r["products"], r["delivery"]) == (20, 5)
    assert close(r["costs"], 8 + 3 + 0.5) and close(r["result"], 13.5)


def test_free_delivery_starts_at_the_limit():
    r = order_result([row("b", 1)], SHOP)
    assert (r["products"], r["delivery"]) == (50, 0)
    assert close(r["costs"], 30 + 25 + 1) and close(r["result"], -6)


def test_one_parcel_is_charged_once():
    r = order_result([row("a", 1), row("b", 1), row("c", 2)], SHOP)
    assert r["products"] == 100 and close(r["costs"], 4 + 30 + 16 + 25 + 2)
`;

export const HARBOR_ORDERS_TEMPLATE = {
  id: "harbor-pine-orders",
  label: "Harbor & Pine — Do our orders make money?",
  entry: "main.py",
  requires: [],
  files: {
    "main.py": MAIN,
    "config.py": CONFIG,
    "shop/__init__.py": "",
    "shop/load.py": LOAD,
    "shop/figures.py": FIGURES_TODO,
    "tests/test_figures.py": TESTS,
    "RECOMMENDATION.md": "# What should the shop change?\n\nWrite for someone who does not code, in about 150 words.\n\n## What the figures say\n\n## What I would change first, and why\n\n## What the figures do not say\n",
    "README.md": "# Harbor & Pine: do our orders make money?\n\nA Skilltrail practice project. Harbor & Pine is a fictional shop; every figure is invented. Products, prices and the delivery rule are the ones of the shop you can build in ATLAS.\n\nThe shop sells well. But does each order bring money, once the product, the parcel and the payment are paid?\n\n1. Write the three functions of `shop/figures.py`. Run the tests after each one.\n2. Run `main.py` and read the report.\n3. Change a rule in `config.py` and run again: what happens to the result?\n4. Write `RECOMMENDATION.md`.\n\nOn your computer: `python main.py`, and `python -m pytest` for the tests (Python 3.10 or later; nothing else to install, except pytest).\n",
  },
  dataFiles: {
    "data/orders.csv": "datasets/harbor-pine/orders.csv",
    "data/catalogue.json": "datasets/harbor-pine/catalogue.json",
  },
  modelFiles: { "shop/figures.py": FIGURES_MODEL },
  grid: [
    "Refused lines are counted and explained, not silently dropped.",
    "Sales and result are not confused: the best-selling product is not called the most profitable.",
    "The recommendation names the orders that lose money, and why.",
    "One change is proposed first, with its expected effect in euros.",
    "The effect was calculated by changing a rule and running the program again.",
    "It says what customers might do after the change: some may stop buying.",
    "It says what is missing: advertising, returns, salaries, rent.",
    "Someone who does not code can read it.",
  ],
  model: [
    `The export has ${F.accepted + F.refused} lines. ${F.refused} are refused: ${F.reasons["wrong quantity"]} wrong quantities, ${F.reasons["unknown product"]} unknown products and ${F.reasons["repeated line"]} repeated lines. The unknown products deserve a question to the team: were they really sold?`,
    `The Harbor table leads the sales with ${eur(F.tableSales)} out of ${eur(F.sales)}. But a table sold alone loses ${eur(-F.tableAlone)}: €120 of price, minus €78 of product, €45 of shipping and €2.40 of payment fees. Delivery is free for the customer, not for the shop.`,
    `${F.orders} orders bring ${eur(F.result)} in all. ${F.losing} of them lose money, ${eur(-F.lost)} together. Every one is a single table sold alone. A table sold with two lamps makes money, because one parcel is charged once.`,
    `First change: sell the table at €130 instead of €120. Change the price in data/catalogue.json and run again: no order loses money, and the result rises by ${eur(10 * 0.98 * F.tableUnits)}, if every customer still buys. Some will not, so compare table orders before and after for a month.`,
    "What the figures do not say: advertising, returns, broken parcels, salaries and rent are missing. A positive result here is a contribution, not a profit.",
  ],
};

export const PRACTICE_TEMPLATES = Object.freeze({ [HARBOR_ORDERS_TEMPLATE.id]: HARBOR_ORDERS_TEMPLATE, [HARBOR_DELIVERY_TEMPLATE.id]: HARBOR_DELIVERY_TEMPLATE, [HARBOR_SEARCH_TEMPLATE.id]: HARBOR_SEARCH_TEMPLATE, [HARBOR_ADVERTS_TEMPLATE.id]: HARBOR_ADVERTS_TEMPLATE, [HARBOR_MOVE_TEMPLATE.id]: HARBOR_MOVE_TEMPLATE, [HARBOR_SERVER_TEMPLATE.id]: HARBOR_SERVER_TEMPLATE, [HARBOR_MONDAY_TEMPLATE.id]: HARBOR_MONDAY_TEMPLATE, [HARBOR_ASSISTANT_TEMPLATE.id]: HARBOR_ASSISTANT_TEMPLATE });
