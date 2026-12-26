"""Data of the practice project "The server of the shop": one invented day of requests.

Run from academy/: python3 tools/make-server-dataset.py
The addresses of the visitors come from the ranges kept for documentation.
"""
import csv
import json
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "python" / "datasets" / "harbor-server"
r = random.Random(20261226)

PRODUCTS = [
    (12, "Pier lamp", 48, 30), (15, "Oak box", 12, 60), (21, "Reef lamp", 64, 5), (31, "Tide desk", 190, 8),
    (34, "Pocket desk", 120, 10), (40, "Cove shelf", 35, 25), (52, "Linen shade", 18, 40), (60, "Beeswax", 9, 80),
]
PRICE = {n: p for n, _, p, _ in PRODUCTS}
NAMES = ["ada", "emil", "noor", "lea", "tom", "ines", "karl", "mina", "paul", "rosa", "sven", "yara", "ivo", "jana", "hugo", "nils"]
people = {n: {"email": f"{n}@mail.example", "token": f"{n}-{r.randrange(16**8):08x}", "from": f"198.51.100.{10 + i}"} for i, n in enumerate(NAMES)}
people["max"] = {"email": "max@mail.example", "token": f"max-{r.randrange(16**8):08x}", "from": "203.0.113.9"}
people["hotel"] = {"email": "orders@hotel.example", "token": f"hotel-{r.randrange(16**8):08x}", "from": "192.0.2.50"}

# Orders of the days before.
old = []
for number in range(1001, 1025):
    name = NAMES[(number * 7) % len(NAMES)] if number % 6 else "hotel"
    lines = {r.choice([12, 15, 40, 52, 60]): r.randint(1, 3)}
    if r.random() < 0.4:
        lines[r.choice([12, 15, 40, 52, 60])] = 1
    state = "sent" if number < 1014 else "cancelled" if number == 1017 else "paid"
    old.append([number, people[name]["email"], " ".join(f"{p}x{q}" for p, q in lines.items()), sum(PRICE[p] * q for p, q in lines.items()), state])

requests = []


def ask(minute, name, method, path, body="", token=True, visitor=None):
    who = people.get(name)
    sent = body if isinstance(body, str) else json.dumps(body, ensure_ascii=False)
    requests.append([minute * 60 + r.randrange(60), visitor or who["from"], method, path, who["token"] if who and token is True else token or "", sent])


def order(minute, name, *lines, key=None, **more):
    key = key or f"{name}-{minute}"
    ask(minute, name, "POST", "/orders", {"key": key, "lines": [{"product": p, "quantity": q, **more} for p, q in lines]})
    return key


# Ordinary customers look, then order.
for name in NAMES:
    start = r.randrange(5, 640)
    ask(start, name, "GET", "/products", token="")
    for _ in range(r.randint(1, 3)):
        ask(start + r.randint(1, 3), name, "GET", f"/products/{r.choice(PRODUCTS)[0]}" + r.choice(["", "", "?from=mail"]), token="")
for minute, name, lines in [
    (12, "ada", [(12, 1)]), (31, "emil", [(21, 2)]), (47, "noor", [(15, 3), (60, 2)]), (66, "lea", [(31, 1)]), (90, "tom", [(21, 2)]),
    (104, "ines", [(12, 2), (52, 2)]), (133, "karl", [(40, 1), (40, 2)]), (151, "mina", [(21, 1)]), (170, "paul", [(34, 1)]),
    (188, "rosa", [(12, 2), (21, 1)]), (215, "sven", [(60, 4)]), (240, "yara", [(21, 2)]), (262, "ivo", [(31, 1), (12, 1)]), (290, "jana", [(15, 1)]),
    (320, "hugo", [(34, 1), (52, 1)]), (355, "nils", [(12, 1), (60, 1)]), (390, "ada", [(52, 1)]), (421, "lea", [(40, 2)]), (455, "tom", [(12, 1)]),
    (480, "noor", [(21, 1)]), (512, "karl", [(31, 1)]), (544, "ines", [(15, 6)]), (590, "mina", [(12, 1), (40, 1)]), (622, "sven", [(34, 1)]),
]:
    order(minute, name, *lines)

# A second click a few seconds later: the same key.
for minute, name, lines in [(66, "lea", [(31, 1)]), (262, "ivo", [(31, 1), (12, 1)]), (512, "karl", [(31, 1)]), (455, "tom", [(12, 1)])]:
    order(minute, name, *lines)

# Orders seen and cancelled by their owner.
mine = {name: [o for o in old if o[1] == people[name]["email"]] for name in people}
for minute, name in [(20, "ada"), (75, "noor"), (140, "karl"), (333, "hugo"), (505, "rosa")]:
    if mine[name]:
        ask(minute, name, "GET", f"/orders/{mine[name][-1][0]}")
paid = [o for o in old if o[4] == "paid" and "hotel" not in o[1]]
owner = {people[n]["email"]: n for n in people}
for minute, o in [(82, paid[0]), (84, paid[0]), (270, paid[2]), (410, paid[4])]:
    ask(minute, owner[o[1]], "POST", f"/orders/{o[0]}/cancel")
sent = [o for o in old if o[4] == "sent" and "hotel" not in o[1]]
for minute, o in [(118, sent[-1]), (436, sent[-3])]:
    ask(minute, owner[o[1]], "POST", f"/orders/{o[0]}/cancel")

# The visit was over: the browser still had its old token.
for minute, name, lines in [(300, "yara", [(12, 2)]), (470, "paul", [(31, 1), (52, 2)]), (601, "emil", [(12, 1)])]:
    ask(minute, name, "POST", "/orders", {"key": f"{name}-{minute}", "lines": [{"product": p, "quantity": q} for p, q in lines]}, token=f"{name}-old")

# Max goes through the numbers of the orders, one by one, then tries his own prices.
for k, number in enumerate(range(1001, 1025)):
    ask(200 + k // 6, "max", "GET", f"/orders/{number}")
ask(205, "max", "POST", f"/orders/{paid[5][0]}/cancel")
order(208, "max", (31, 1), price=1)
order(209, "max", (34, 1), price=0)
order(211, "max", (12, -5))
order(212, "max", (15, True))

# The program of a hotel writes its quantities as text.
for minute, lines in [(60, [(52, "6")]), (180, [(12, "4"), (52, "4")]), (300, [(40, "3")]), (420, [(12, "2"), (60, "10")]), (540, [(34, "1")]), (600, [(15, "8")])]:
    order(minute, "hotel", *lines)
    ask(minute + 1, "hotel", "GET", "/products", token="")

# Robots, and a request that was cut on its way.
for minute, path in [(155, "/wp-login.php"), (155, "/admin"), (156, "/.env"), (156, "/orders/1001/cancel"), (157, "/products/all")]:
    ask(minute, None, "GET", path, token="", visitor="203.0.113.77")
ask(366, "jana", "POST", "/orders", '{"key": "jana-366", "lines": [{"product": 12, "qua')
order(367, "jana", (12, 1))

requests.sort(key=lambda x: x[0])
OUT.mkdir(parents=True, exist_ok=True)


def write(name, head, rows):
    with open(OUT / name, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(head)
        w.writerows(rows)


write("products.csv", ["number", "name", "price", "stock"], PRODUCTS)
write("orders.csv", ["number", "email", "lines", "total", "state"], old)
write("sessions.csv", ["token", "email"], [[p["token"], p["email"]] for p in people.values()])
write("requests.csv", ["time", "visitor", "method", "path", "token", "body"], [[f"{8 + t // 3600:02d}:{t // 60 % 60:02d}:{t % 60:02d}", *rest] for t, *rest in requests])
print(len(requests), "requests")
