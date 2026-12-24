"""Generates the Harbor & Pine order export (fictional shop, invented figures).

Same products, prices and delivery rule as the ATLAS exercises. Fixed seed: the
same file every time. Bad lines are added on purpose. Standard library only.

    python3 academy/tools/make-harbor-dataset.py
"""
import csv
import datetime
import json
import pathlib
import random

OUT = pathlib.Path(__file__).resolve().parents[1] / "python" / "datasets" / "harbor-pine"
CATALOGUE = {
    "L1": {"name": "Oak lamp", "price": 24, "cost": 11, "shipping": 8},
    "S2": {"name": "Pine shelf", "price": 35, "cost": 19, "shipping": 12},
    "T3": {"name": "Harbor table", "price": 120, "cost": 78, "shipping": 45},
    "B4": {"name": "Oak box", "price": 12, "cost": 7, "shipping": 8},
    "D5": {"name": "Desk light", "price": 18, "cost": 9, "shipping": 8},
}
BASKETS = [({"T3": 1}, 24), ({"L1": 1}, 14), ({"L1": 2}, 10), ({"B4": 1}, 12), ({"B4": 3}, 6), ({"S2": 1}, 12), ({"S2": 2}, 6), ({"D5": 1}, 8), ({"L1": 1, "B4": 1}, 8), ({"S2": 1, "D5": 1}, 7), ({"T3": 1, "L1": 2}, 6), ({"T3": 2}, 3), ({"L1": 2, "S2": 1, "B4": 2}, 4)]
BAD = {20: ("{o}", "{d}", "L1", "0"), 47: ("{o}", "{d}", "X9", "1"), 71: ("{o}", "{d}", "S2", "two"), 96: ("{o}", "{d}", "B4", "-1"), 118: ("{o}", "{d}", "D5", "1.5"), 131: ("{o}", "{d}", "K7", "2")}


def main():
    rng = random.Random(20261224)
    rows, day = [], datetime.date(2026, 10, 1)
    for number in range(1001, 1121):
        day += datetime.timedelta(days=rng.choice([0, 0, 1, 1, 1]))
        basket = rng.choices([b for b, _ in BASKETS], [w for _, w in BASKETS])[0]
        for product, quantity in basket.items():
            rows.append((f"HP-{number}", day.isoformat(), product, str(quantity)))
    for at, bad in BAD.items():
        rows.insert(at, tuple(x.format(o=rows[at][0], d=rows[at][1]) for x in bad))
    for at in (33, 88, 140):  # the export repeats a line
        rows.insert(at + 1, rows[at])
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT / "orders.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(("order", "date", "product", "quantity"))
        w.writerows(rows)
    (OUT / "catalogue.json").write_text(json.dumps(CATALOGUE, indent=2) + "\n", encoding="utf-8")


main()
