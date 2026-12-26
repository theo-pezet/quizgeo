"""Data of the practice project "Write the Monday report once".

Writes python/datasets/harbor-monday/export.csv: five weeks of orders, and the
first order of a sixth one. Everything is invented. The orders from #701 are the
ones of the Finance mission "The Monday report" (harbor-monday.test.mjs checks it).

    python3 academy/tools/make-monday-dataset.py
"""
import csv
import datetime
import pathlib

OUT = pathlib.Path(__file__).resolve().parents[1] / "python" / "datasets" / "harbor-monday"
START = datetime.date(2026, 4, 6)

# order, days after Monday 6 April, channel as it was typed, status, amount
ROWS = [
    (683, 0, "search", "paid", 110), (684, 1, "Social", "paid", 70), (685, 2, "email", "paid", 85),
    (686, 4, "search ", "paid", 140), (687, 5, "SEARCH", "refunded", 95), (688, 6, " email", "paid", 125),
    (689, 7, "email", "paid", 100), (690, 8, "search", "paid", 135), (691, 9, "social", "paid", 65),
    (692, 10, "Search", "paid", 160), (692, 10, "Search", "paid", 160), (693, 12, "EMAIL", "paid", 90), (694, 13, "search", "paid", 105),
    (695, 14, "search", "paid", 120), (696, 15, " Social", "paid", 55), (697, 16, "email", "paid", 115),
    (698, 18, "social", "refunded", 80), (699, 19, "Search", "paid", 145), (700, 20, "Email ", "paid", 95),
    (701, 21, "search", "paid", 120), (702, 22, "Email", "paid", 90), (703, 23, " social", "paid", 60),
    (704, 24, "SEARCH", "paid", 150), (705, 25, "email", "paid", 110), (706, 26, "Search ", "paid", 80),
    (707, 27, "email", "refunded", 70), (708, 28, "search", "paid", 90), (709, 29, "EMAIL", "paid", 95),
    (710, 30, "search", "paid", 400), (710, 30, "search", "paid", 400), (711, 31, "social ", "paid", 50),
    (712, 32, "search", "refunded", 130), (713, 33, " Email", "paid", 105), (714, 34, "Social", "paid", 60),
    (715, 35, "search", "paid", 75),
]

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT / "export.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["order", "date", "channel", "status", "amount"])
        for order, day, channel, status, amount in ROWS:
            w.writerow([f"#{order}", START + datetime.timedelta(days=day), channel, status, f"{amount}.00"])
