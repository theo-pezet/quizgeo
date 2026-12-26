"""Data of the practice project "Which pages should we improve first?".

Writes python/datasets/harbor-search/search.csv and pages.json. Everything is
invented; the three products of the mission "The SEO plan" keep their figures
in November. Same seed, same files.

    python3 academy/tools/make-search-dataset.py
"""
import csv
import json
import pathlib
import random

OUT = pathlib.Path(__file__).resolve().parents[1] / "python" / "datasets" / "harbor-search"

# The usual order of each page: orders for 100 visits, and what one order brings
# with the rules of the shop (tools/make-harbor-dataset.py).
PAGES = {
    "/": {"name": "Home page", "orders_per_100": 1.0, "order_result": 9.42},
    "/lamps/oak-lamp": {"name": "Oak lamp", "orders_per_100": 2.0, "order_result": 9.42},
    "/lamps/desk-light": {"name": "Desk light", "orders_per_100": 1.6, "order_result": 5.54},
    "/shelves/pine-shelf": {"name": "Pine shelves", "orders_per_100": 1.5, "order_result": 18.60},
    "/tables/harbor-table": {"name": "Harbor table", "orders_per_100": 0.8, "order_result": -5.40},
    "/boxes/oak-box": {"name": "Oak box", "orders_per_100": 1.2, "order_result": 1.66},
    "/guides/clean-oak-wood": {"name": "Guide: clean oak wood", "orders_per_100": 0.1, "order_result": 9.42},
}
# query, page, impressions in November, average position, fixed clicks (or None)
QUERIES = [
    ("harbor and pine", "/", 2400, 1.0, 960),
    ("Harbor & Pine", "/", 700, 1.0, 294),
    ("harborandpine", "/", 310, 1.0, 141),
    ("harbour and pine shop", "/", 260, 1.2, 88),
    ("harbor and pine lamp", "/lamps/oak-lamp", 420, 1.1, 155),
    ("harbor & pine table", "/tables/harbor-table", 380, 1.1, 133),
    ("wooden furniture shop", "/", 5200, 27.4, None),
    ("pine harbor furniture", "/", 340, 18.3, None),
    ("oak desk lamp", "/lamps/oak-lamp", 6000, 8.0, 120),
    ("oak table lamp", "/lamps/oak-lamp", 2100, 9.2, None),
    ("wooden lamp", "/lamps/oak-lamp", 3400, 15.1, None),
    ("small oak lamp", "/lamps/oak-lamp", 450, 4.1, None),
    ("oak lamp made in europe", "/lamps/oak-lamp", 120, 2.6, None),
    ("oak desk lamp", "/lamps/desk-light", 2600, 19.6, None),
    ("desk light", "/lamps/desk-light", 8800, 21.3, None),
    ("small desk light", "/lamps/desk-light", 900, 10.8, None),
    ("reading light for desk", "/lamps/desk-light", 700, 12.2, None),
    ("pine wall shelves", "/shelves/pine-shelf", 9000, 11.0, 90),
    ("pine shelf", "/shelves/pine-shelf", 3100, 7.6, None),
    ("wooden wall shelf 80 cm", "/shelves/pine-shelf", 1300, 12.9, None),
    ("kitchen shelf wood", "/shelves/pine-shelf", 2400, 16.4, None),
    ("solid wood dining table", "/tables/harbor-table", 12000, 14.0, 60),
    ("oak dining table", "/tables/harbor-table", 9400, 17.5, None),
    ("table for six people", "/tables/harbor-table", 6100, 13.1, None),
    ("small wooden table", "/tables/harbor-table", 3700, 19.9, None),
    ("oak box with lid", "/boxes/oak-box", 1500, 6.3, None),
    ("wooden box", "/boxes/oak-box", 7800, 24.8, None),
    ("small wooden box", "/boxes/oak-box", 2200, 13.7, None),
    ("how to clean oak wood", "/guides/clean-oak-wood", 7600, 2.9, None),
    ("oil for oak furniture", "/guides/clean-oak-wood", 5100, 4.4, None),
    ("remove water stain from oak", "/guides/clean-oak-wood", 6900, 5.2, None),
    ("how to clean pine shelves", "/guides/clean-oak-wood", 1900, 7.7, None),
]
CURVE = [(1, 25), (2, 15), (3, 10), (5, 6), (8, 2), (11, 1), (14, 0.5), (20, 0.2), (30, 0.05)]


def rate(position):
    """Clicks for 100 times shown, between two points of the curve."""
    for (a, x), (b, y) in zip(CURVE, CURVE[1:]):
        if position <= b:
            return x + (y - x) * (position - a) / (b - a)
    return CURVE[-1][1]


def main():
    draw = random.Random(20261226)
    rows = []
    for month, share in (("2026-10", 0.92), ("2026-11", 1.0)):
        for query, page, shown, position, clicks in QUERIES:
            n = shown if share == 1 else round(shown * share * draw.uniform(0.94, 1.06))
            place = position if share == 1 else round(max(1, position * draw.uniform(0.99, 1.09)), 1)
            if clicks is None:
                hit = round(n * rate(place) / 100 * draw.uniform(0.85, 1.15))
            else:
                hit = clicks if share == 1 else round(clicks * n / shown)
            rows.append([month, query, page, hit, n, f"{100 * hit / n:.1f}%", f"{place:.1f}"])
    rows.sort(key=lambda row: (row[0], -row[3], row[1], row[2]))
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT / "search.csv", "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(["month", "query", "page", "clicks", "impressions", "ctr", "position"])
        writer.writerows(rows)
    with open(OUT / "pages.json", "w", encoding="utf-8") as f:
        json.dump(PAGES, f, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
