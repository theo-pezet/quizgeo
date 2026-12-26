"""Data of the practice project "Which words waste our money?".

Writes python/datasets/harbor-adverts/searches.csv: what people typed before
they clicked on the advert of the Pier lamp, in July and August, after the
mission "Should we pay for these clicks?". Everything is invented. The adverts
on the name of the shop and on "cheap lamp" are already stopped, as the mission
decides. Same seed, same file.

    python3 academy/tools/make-advert-dataset.py
"""
import csv
import pathlib
import random

OUT = pathlib.Path(__file__).resolve().parents[1] / "python" / "datasets" / "harbor-adverts"

# Orders for 100 clicks, by what people want; then their searches, with the
# usual number of clicks of one of them in two months.
WANTS = [
    # People who want this lamp: a few large searches, and many small ones.
    (3.3, 900, ["wooden table lamp"]),
    (3.4, 210, ["oak table lamp", "wooden bedside lamp", "small wooden lamp"]),
    (3.4, 34, [
        "wood lamp", "wooden lamp for bedroom", "wooden lamp for living room", "oak lamp", "table lamp in wood",
        "bedside lamp oak", "natural wood table lamp", "wooden reading lamp", "oak bedside light", "small oak lamp",
        "wooden lamp with shade", "round wooden lamp", "Wooden Table Lamp", "wooden desk lamp", "table lamp wood and linen",
        "handmade wooden lamp", "warm light wooden lamp", "wooden lamp made in europe", "low wooden lamp", "wood and metal lamp",
        "scandinavian table lamp", "simple wooden lamp", "wooden lamp 30 cm", "light wood lamp", "dark wood table lamp",
    ]),
    (6.0, 27, ["wooden lamp gift", "gift for new home lamp", "lamp gift for parents", "wedding gift wooden lamp", "gift oak lamp", "birthday gift lamp", "small gift for home wood"]),
    (1.4, 38, ["cheap wooden lamp", "cheap oak lamp", "cheap bedside lamp", "cheap table lamp wood", "wooden lamp cheap delivery"]),
    # People who want something else.
    (0.1, 46, ["how to make a wooden lamp", "how to clean a wooden lamp", "how to change a lamp cable", "how to paint a lamp", "how to make a lamp shade", "How to drill wood for a lamp"]),
    (0.0, 41, ["free lamp plans", "free wooden lamp plans", "wooden lamp plans", "table lamp plans free download", "oak lamp plans pdf"]),
    (0.1, 33, ["lamp repair near me", "wooden lamp repair", "table lamp repair price", "repair old lamp", "lamp switch repair"]),
    (0.5, 39, ["second-hand wooden lamp", "second hand lamps", "second hand table lamp", "oak lamp second hand"]),
    (0.2, 36, ["lamp bulb e27", "bulb for table lamp", "small lamp bulb", "warm bulb for wooden lamp"]),
    # Too few clicks to know.
    (2.5, 11, ["kids lamp wood", "wooden lamp for kids", "kids bedside lamp", "lamp for kids room"]),
    (2.0, 9, ["outdoor wooden lamp", "wooden lamp garden", "lamp for boat", "battery wooden lamp", "wooden wall lamp", "large wooden lamp", "wooden floor lamp", "blue wooden lamp"]),
]


def main(seed=7):
    draw = random.Random(seed)
    rows = []
    for rate, usual, searches in WANTS:
        for search in searches:
            clicks = max(1, round(usual * draw.uniform(0.55, 1.5))) if usual < 900 else 1410
            spent = round(sum(draw.uniform(0.22, 0.38) for _ in range(clicks)), 2)
            orders = sum(draw.random() < rate / 100 for _ in range(clicks))
            rows.append([search, clicks, f"{spent:.2f}", orders])
    rows.sort(key=lambda row: (-row[1], row[0]))
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT / "searches.csv", "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(["search", "clicks", "spent", "orders"])
        writer.writerows(rows)
    return rows


if __name__ == "__main__":
    main()
