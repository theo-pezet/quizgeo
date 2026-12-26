"""Data of the practice project "The shop moves to a new site".

Writes python/datasets/harbor-move/: the pages of the old site with three months
of visits and sales, the pages of the new site, and the redirects left by the
move before. Everything is invented. Same seed, same files.

    python3 academy/tools/make-move-dataset.py
"""
import csv
import pathlib
import random

OUT = pathlib.Path(__file__).resolve().parents[1] / "python" / "datasets" / "harbor-move"

# address on the old site, title, usual visits, euros for one visit
OLD = [
    ("/", "Harbor & Pine: lamps, desks and boxes in wood", 5200, 0.9),
    ("/about", "Who we are", 640, 0.1),
    ("/contact", "Write to us", 410, 0),
    ("/products/lamps.html", "All our lamps", 2600, 1.1),
    ("/products/desks.html", "All our desks", 1400, 1.6),
    ("/products/boxes.html", "All our boxes and racks", 900, 0.8),
    ("/products/pier-lamp.html", "Pier lamp, oak and linen", 3100, 1.4),
    ("/products/quay-lamp.html", "Quay lamp, for reading", 1200, 1.2),
    ("/products/buoy-lamp.html", "Buoy lamp, small and round", 760, 0.9),
    ("/products/mast-lamp.html", "Mast floor lamp", 540, 2.1),
    ("/products/dune-lamp.html", "Dune lamp, light wood", 480, 1.0),
    ("/products/Reef_Lamp.html", "Reef lamp, for the wall", 690, 1.3),
    ("/products/wave-lamp.html", "Wave lamp", 520, 1.1),
    ("/products/wave-lamp.html?wood=oak", "Wave lamp in oak", 260, 1.5),
    ("/products/lighthouse-lamp.html", "Lighthouse lamp, tall and white", 2150, 1.7),
    ("/products/tide-desk.html", "Tide desk, 120 cm", 980, 3.4),
    ("/products/cove-desk.html", "Cove desk with a drawer", 610, 3.1),
    ("/products/Anchor_Desk.html", "Anchor desk, for two", 350, 4.0),
    ("/products/folding-desk.html", "Folding desk for small rooms", 830, 2.2),
    ("/products/shell-box.html", "Shell box", 300, 0.7),
    ("/products/sand-box.html", "Sand box, set of three", 270, 0.8),
    ("/products/pebble-box.html", "Pebble box", 190, 0.6),
    ("/products/gull-rack.html", "Gull coat rack", 420, 1.0),
    ("/products/pine-rack.html", "Pine coat rack", 230, 0.9),
    ("/products/garden-chair.html", "Garden chair (no longer made)", 740, 0),
    ("/products/oak.html", "Order a piece of oak to see the colour", 330, 0.4),
    ("/products/gift-card.html", "Gift card", 280, 1.9),
    ("/guides/clean-oak-wood.html", "How to clean oak wood", 1900, 0.2),
    ("/guides/choose-lamp.html", "How to choose a lamp", 1350, 0.5),
    ("/guides/oil-a-desk.html", "Oil a desk, step by step", 620, 0.1),
    ("/guides/wax-a-desk.html", "Wax a desk, step by step", 340, 0.1),
    ("/guides/assemble-desk.html", "Put your desk together", 560, 0),
    ("/guides/lamp-height.html", "How high should a lamp be?", 450, 0.3),
    ("/blog/pine.html", "Where our pine comes from", 210, 0),
    ("/blog/delivery.html", "Our van crosses the mountains: a delivery story", 160, 0),
    ("/blog/workshop-visit.html", "A day in the workshop", 240, 0.1),
    ("/blog/repair-first.html", "Why we repair first", 180, 0.1),
    ("/blog/new-website.html", "We have a new website!", 25, 0),
    ("/blog/summer-fair-2019.html", "Meet us at the summer fair", 12, 0),
    ("/offers/christmas-2023.html", "Christmas offers 2023", 95, 0),
    ("/offers/summer-2022.html", "Summer offers 2022", 30, 0),
    ("/jobs/carpenter-2021.html", "We are looking for a carpenter", 18, 0),
    ("/help/delivery-times.html", "How long does a delivery take?", 720, 0.1),
    ("/help/returns.html", "Send something back", 510, 0),
    ("/help/payment.html", "How can I pay?", 260, 0.1),
    ("/help/spare-parts.html", "Order a missing screw or a shade", 310, 0.2),
]

NEW = [
    ("/", "Harbor & Pine: lamps, desks and storage in wood"), ("/about", "Who we are"), ("/contact", "Write to us"),
    ("/lamps", "All our lamps"), ("/desks", "All our desks"), ("/storage", "Boxes, racks and shelves"),
    ("/lamps/pier-lamp", "Pier lamp, oak and linen"), ("/lamps/quay-lamp", "Quay lamp, for reading"), ("/lamps/buoy-lamp", "Buoy lamp, small and round"),
    ("/lamps/mast-lamp", "Mast floor lamp"), ("/lamps/dune-lamp", "Dune lamp, light wood"), ("/lamps/reef-lamp", "Reef lamp, for the wall"),
    ("/lamps/wave-lamp", "Wave lamp, oak or pine"), ("/lamps/beacon-lamp", "Beacon lamp, the new name of the Lighthouse"),
    ("/desks/tide-desk", "Tide desk, 120 cm"), ("/desks/cove-desk", "Cove desk with a drawer"), ("/desks/anchor-desk", "Anchor desk, for two"),
    ("/desks/pocket-desk", "Pocket desk: it folds against the wall"),
    ("/storage/shell-box", "Shell box"), ("/storage/sand-box", "Sand box, set of three"), ("/storage/pebble-box", "Pebble box"),
    ("/storage/gull-rack", "Gull coat rack"), ("/storage/pine-rack", "Pine coat rack"), ("/storage/sail-shelf", "Sail shelf"),
    ("/samples/oak", "Order a sample of oak"), ("/samples/pine", "Order a sample of pine"),
    ("/woods/oak", "Oak: hard, heavy, for life"), ("/woods/pine", "Pine: light, from forests nearby"),
    ("/gift-card", "Gift card"),
    ("/guides/clean-oak-wood", "How to clean oak wood"), ("/guides/which-lamp", "Which lamp for which room?"), ("/guides/oil-or-wax", "Oil or wax? Care for a desk"),
    ("/guides/assemble-desk", "Put your desk together"), ("/guides/lamp-height", "How high should a lamp be?"),
    ("/stories/workshop-visit", "A day in the workshop"), ("/stories/repair-first", "Why we repair first"),
    ("/help/delivery", "When does my parcel arrive?"), ("/help/returns", "Send something back"), ("/help/payment", "How can I pay?"), ("/help/spare-parts", "Order a missing screw or a shade"),
]

# The redirects of the last move, two years ago.
MOVES = [
    ("/shop/lamp1.php", "/products/pier-lamp.html"), ("/shop/lamp2.php", "/products/quay-lamp.html"),
    ("/shop/desk1.php", "/products/tide-desk.html"), ("/shop/desk2.php", "/shop/desk1.php"),
    ("/shop/box.php", "/products/boxes.html"), ("/shop/chair.php", "/products/garden-chair.html"),
    ("/lamps", "/products/lamps.html"), ("/desks", "/products/desks.html"),
    ("/guide.php", "/guides/choose-lamp.html"), ("/contact.php", "/contact"),
    ("/xmas", "/offers/christmas-2023.html"), ("/promo", "/sale"), ("/sale", "/promo"), ("/shop/old.php", "/shop/gone.php"),
]


def write(name, head, rows):
    with open(OUT / name, "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(head)
        writer.writerows(rows)


def main(seed=11):
    draw = random.Random(seed)
    old = []
    for address, title, usual, euros in OLD:
        visits = round(usual * draw.uniform(0.92, 1.08))
        old.append([address, title, visits, round(visits * euros * draw.uniform(0.9, 1.1))])
    OUT.mkdir(parents=True, exist_ok=True)
    write("old-pages.csv", ["address", "title", "visits", "sales"], old)
    write("new-pages.csv", ["address", "title"], NEW)
    write("old-moves.csv", ["from", "to"], MOVES)
    return old


if __name__ == "__main__":
    main()
