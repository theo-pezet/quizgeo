// Harbor & Pine — the server of the shop. The program plays one day of requests
// again: orders, second clicks, a curious visitor, and a partner whose program
// writes its quantities as text. Nothing listens to a network. Data:
// tools/make-server-dataset.py. SERVER_FIGURES is calculated again without Python
// in harbor-server.test.mjs.
export const SERVER_FIGURES = Object.freeze({
  requests: 142, visitors: 19, orders: 24, sales: 2409, again: 4,
  hotel: { orders: 6, value: 879 }, signedOut: { orders: 3, value: 370 }, stock: { orders: 3, value: 352, reefWanted: 4 },
  curious: { read: 24, sent: 4, accepted: 2, paid: 310 },
});

const REFUSED = String.raw`"""How a function of the server says no (given)."""


class Refused(Exception):
    """raise Refused(404, "No such order") stops the function. app.py turns it into an answer."""

    def __init__(self, status, message):
        super().__init__(f"{status} {message}")
        self.status = status
        self.message = message
`;

const LOAD = String.raw`"""Reading the files (given)."""
import csv


def _rows(name):
    with open(f"data/{name}.csv", encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def _lines(text):
    """From "12x2 60x1" to {12: 2, 60: 1}."""
    return {int(p): int(q) for p, q in (part.split("x") for part in text.split())}


def load_shop():
    """What the server knows at 8 in the morning."""
    return {
        "products": {int(p["number"]): {"name": p["name"], "price": int(p["price"]), "stock": int(p["stock"])} for p in _rows("products")},
        "orders": {int(o["number"]): {"number": int(o["number"]), "email": o["email"], "lines": _lines(o["lines"]), "total": int(o["total"]), "state": o["state"]} for o in _rows("orders")},
        "keys": {},
    }


def load_sessions():
    """token -> email, for the people who are signed in."""
    return {s["token"]: s["email"] for s in _rows("sessions")}


def load_requests():
    """The requests of the day, in order: "time", "visitor", "method", "path", "token" and "body" (a text)."""
    return _rows("requests")
`;

const APP = String.raw`"""From a request to an answer (given): it calls your functions in the right order."""
from shop.refused import Refused
from shop.server import cancel, find, own_order, place, read_order


def answer(request, sessions, shop):
    """The status and the data that go back to the visitor."""
    try:
        action, number = find(request["method"], request["path"])
        if action == "products":
            return 200, list(shop["products"].values())
        if action == "product":
            if number not in shop["products"]:
                raise Refused(404, "No such product")
            return 200, shop["products"][number]
        email = sessions.get(request["token"])
        if email is None:
            raise Refused(401, "Sign in first")
        if action == "order":
            key, lines = read_order(request["body"], shop["products"])
            known = (email, key) in shop["keys"]
            order = place(email, key, lines, shop)
            return (200 if known else 201), order
        if action == "see":
            return 200, own_order(number, email, shop)
        return 200, cancel(number, email, shop)
    except Refused as no:
        return no.status, {"error": no.message}
`;

const DOCS = {
  find: `    """Which action is asked, and for which number.

    GET  /products             -> ("products", None)
    GET  /products/12          -> ("product", 12)
    POST /orders               -> ("order", None)
    GET  /orders/1042          -> ("see", 1042)
    POST /orders/1042/cancel   -> ("cancel", 1042)

    What follows "?" does not count. An address of this list with another
    method: Refused(405, "Wrong method"). Any other address: Refused(404,
    "No such address")."""`,
  read: `    """The key and the lines of an order: ("a7", {12: 2, 60: 1}).

    body: a text such as '{"key": "a7", "lines": [{"product": 12, "quantity": 2}]}'
    products: number -> {"name", "price", "stock"}

    The browser makes one key for each order, and sends it again if the person
    clicks twice. A product that comes twice: add the quantities.

    Refused(400, "...") with a message that helps the person who wrote the
    program, if the body is not a JSON object, if the key is not a text or is
    empty, if there is no line, if a product does not exist, or if a quantity
    is not a whole number from 1 to 20 (after the addition too)."""`,
  place: `    """Write the order, take the products from the stock, and return the order:
    {"number", "email", "lines", "total", "state": "paid"}.

    shop: {"products", "orders", "keys"}. The number is the largest one + 1.
    The total is made with the prices of the shop.

    shop["keys"] holds (email, key) -> number. If this person already sent this
    key, return the order of the first time and change nothing.
    If one product is missing, Refused(409, "Not enough left: Pier lamp"), and
    nothing changes, not even for the other lines."""`,
  own: `    """The order with this number, if it belongs to this person.

    Otherwise Refused(404, "No such order"): the same answer if it belongs to
    somebody else, or if it does not exist."""`,
  cancel: `    """Cancel an order of this person, put its products back, and return it.

    An order that was already cancelled is returned as it is: its products are
    not put back twice. An order in the state "sent" cannot be cancelled:
    Refused(409, "Already sent")."""`,
};
const HEAD = (what) => `"""The rules of the shop.${what}"""
import json

from shop.refused import Refused


`;
const TODO = `${HEAD(" Write the five functions;\ntests/test_server.py checks them on a small shop of tea.")}def find(method, path):
${DOCS.find}
    raise NotImplementedError


def read_order(body, products):
${DOCS.read}
    raise NotImplementedError


def place(email, key, lines, shop):
${DOCS.place}
    raise NotImplementedError


def own_order(number, email, shop):
${DOCS.own}
    raise NotImplementedError


def cancel(number, email, shop):
${DOCS.cancel}
    raise NotImplementedError
`;
const MODEL = `${HEAD(" (Model version.)")}ADDRESSES = {
    ("products",): {"GET": "products"},
    ("products", "number"): {"GET": "product"},
    ("orders",): {"POST": "order"},
    ("orders", "number"): {"GET": "see"},
    ("orders", "number", "cancel"): {"POST": "cancel"},
}


def find(method, path):
${DOCS.find}
    parts = path.split("?")[0].strip("/").split("/")
    number = None
    if len(parts) > 1:
        if not (parts[1].isascii() and parts[1].isdecimal()):
            raise Refused(404, "No such address")
        number = int(parts[1])
        parts[1] = "number"
    actions = ADDRESSES.get(tuple(parts))
    if actions is None:
        raise Refused(404, "No such address")
    if method not in actions:
        raise Refused(405, "Wrong method")
    return actions[method], number


def read_order(body, products):
${DOCS.read}
    try:
        data = json.loads(body)
    except ValueError:
        raise Refused(400, "The body is not JSON")
    if not isinstance(data, dict):
        raise Refused(400, "The body must be an object")
    key, asked = data.get("key"), data.get("lines")
    if not isinstance(key, str) or not key:
        raise Refused(400, "A key is missing")
    if not isinstance(asked, list) or not asked:
        raise Refused(400, "There is no line")
    lines = {}
    for line in asked:
        if not isinstance(line, dict):
            raise Refused(400, "A line must be an object")
        product, quantity = line.get("product"), line.get("quantity")
        if type(product) is not int or product not in products:
            raise Refused(400, f"No such product: {product!r}")
        if type(quantity) is not int or quantity < 1:
            raise Refused(400, f"The quantity must be a whole number from 1 to 20, and not {quantity!r}")
        lines[product] = lines.get(product, 0) + quantity
        if lines[product] > 20:
            raise Refused(400, f"The quantity must be a whole number from 1 to 20, and not {lines[product]}")
    return key, lines


def place(email, key, lines, shop):
${DOCS.place}
    if (email, key) in shop["keys"]:
        return shop["orders"][shop["keys"][email, key]]
    products = shop["products"]
    for product, quantity in lines.items():
        if products[product]["stock"] < quantity:
            raise Refused(409, "Not enough left: " + products[product]["name"])
    for product, quantity in lines.items():
        products[product]["stock"] -= quantity
    number = max(shop["orders"], default=0) + 1
    total = sum(products[product]["price"] * quantity for product, quantity in lines.items())
    shop["orders"][number] = {"number": number, "email": email, "lines": lines, "total": total, "state": "paid"}
    shop["keys"][email, key] = number
    return shop["orders"][number]


def own_order(number, email, shop):
${DOCS.own}
    order = shop["orders"].get(number)
    if order is None or order["email"] != email:
        raise Refused(404, "No such order")
    return order


def cancel(number, email, shop):
${DOCS.cancel}
    order = own_order(number, email, shop)
    if order["state"] == "sent":
        raise Refused(409, "Already sent")
    if order["state"] == "paid":
        for product, quantity in order["lines"].items():
            shop["products"][product]["stock"] += quantity
        order["state"] = "cancelled"
    return order
`;

const MAIN = String.raw`"""Harbor & Pine: one day at the server of the shop.

Run from the project folder: python main.py   (outputs/journal.csv is written)
"""
import csv
import json
import os
from collections import Counter

from shop.app import answer
from shop.load import load_requests, load_sessions, load_shop

# Write a visitor here, for example "198.51.100.10", and run again:
# you will read all that they asked, and what the server answered.
LOOK_AT = ""


def worth(body, products):
    """What a refused order would have been worth, if somebody read it kindly."""
    try:
        return sum(products[int(x["product"])]["price"] * max(int(x["quantity"]), 0) for x in json.loads(body)["lines"])
    except (ValueError, KeyError, TypeError):
        return 0


def main():
    shop, sessions, requests = load_shop(), load_sessions(), load_requests()
    before = set(shop["orders"])
    journal = []
    for request in requests:
        status, data = answer(request, sessions, shop)
        journal.append({**request, "status": status, "reason": data["error"] if status >= 400 else ""})

    print(f"{len(journal)} requests from {len({j['visitor'] for j in journal})} visitors.")
    print("Answers: " + ", ".join(f"{n} × {status}" for status, n in sorted(Counter(j["status"] for j in journal).items())))

    new = [o for number, o in shop["orders"].items() if number not in before]
    again = sum(j["status"] == 200 and j["method"] == "POST" and j["path"] == "/orders" for j in journal)
    print()
    print(f"{len(new)} new orders, {sum(o['total'] for o in new)} €. {again} second clicks made no second order.")
    print("Stock tonight: " + ", ".join(f"{p['name']} {p['stock']}" for p in shop["products"].values()))

    print()
    print("Orders refused:")
    for status, why in [(400, "badly written"), (401, "not signed in"), (409, "not enough stock")]:
        these = [j for j in journal if j["method"] == "POST" and j["path"] == "/orders" and j["status"] == status]
        print(f"  {status} {why}: {len(these)}, worth {sum(worth(j['body'], shop['products']) for j in these)} €")

    print()
    print("Visitors with more than two refusals:")
    for visitor, n in Counter(j["visitor"] for j in journal if j["status"] >= 400).most_common():
        if n > 2:
            theirs = [j for j in journal if j["visitor"] == visitor]
            print(f"  {visitor}: {n} refused out of {len(theirs)}")
            for (status, reason), k in Counter((j["status"], j["reason"]) for j in theirs if j["status"] >= 400).most_common(3):
                print(f"      {k} × {status} {reason}")

    if LOOK_AT:
        print()
        print(f"All that {LOOK_AT} asked:")
        for j in journal:
            if j["visitor"] == LOOK_AT:
                print(f"  {j['time']} {j['method']} {j['path']} {j['body']}")
                print(f"      -> {j['status']} {j['reason']}")

    os.makedirs("outputs", exist_ok=True)
    with open("outputs/journal.csv", "w", encoding="utf-8", newline="") as f:
        # The token opens the account of a person: it never goes into a journal.
        writer = csv.DictWriter(f, ["time", "visitor", "method", "path", "status", "reason"], extrasaction="ignore", lineterminator="\n")
        writer.writeheader()
        writer.writerows(journal)


if __name__ == "__main__":
    main()
`;

const TESTS = String.raw`"""Tests on a small invented shop of tea. They run with pytest on your computer
and with the workspace's own test runner."""
import copy
import json

from shop.refused import Refused
from shop.server import cancel, find, own_order, place, read_order


def tea_shop():
    return {
        "products": {1: {"name": "Mint", "price": 5, "stock": 10}, 2: {"name": "Cup", "price": 8, "stock": 2}},
        "orders": {
            7: {"number": 7, "email": "lin", "lines": {1: 3, 2: 1}, "total": 23, "state": "paid"},
            9: {"number": 9, "email": "lin", "lines": {1: 1}, "total": 5, "state": "sent"},
        },
        "keys": {},
    }


def no(status, function, *args):
    """The function must refuse with this status, and change nothing. Gives the message."""
    before = copy.deepcopy(args)
    try:
        got = function(*args)
    except Refused as refusal:
        assert refusal.status == status, f"{function.__name__}{args}: status {status} expected, not {refusal.status}"
        assert args == before, "a refusal must change nothing"
        return refusal.message
    raise AssertionError(f"{function.__name__}{args}: Refused({status}, ...) expected, not {got!r}")


def body(*lines, key="k1"):
    return json.dumps({"key": key, "lines": [{"product": p, "quantity": q} for p, q in lines]})


def test_the_five_addresses():
    assert find("GET", "/products") == ("products", None)
    assert find("GET", "/products/12") == ("product", 12)
    assert find("POST", "/orders") == ("order", None)
    assert find("GET", "/orders/7") == ("see", 7)
    assert find("POST", "/orders/7/cancel") == ("cancel", 7)
    assert find("GET", "/products/12?from=/mail") == ("product", 12)


def test_other_addresses_and_methods():
    for path in ["/", "/tea", "/products/mint", "/products/-1", "/products/1/cancel", "/orders/7/pay", "/orders/cancel", "/orders/7/cancel/now"]:
        no(404, find, "GET", path)
    for method, path in [("POST", "/products"), ("GET", "/orders"), ("DELETE", "/orders/7"), ("GET", "/orders/7/cancel")]:
        no(405, find, method, path)


def test_a_good_order_is_read():
    products = tea_shop()["products"]
    assert read_order(body((1, 2), (2, 1)), products) == ("k1", {1: 2, 2: 1})
    assert read_order(body((1, 2), (2, 1), (1, 18)), products) == ("k1", {1: 20, 2: 1})


def test_a_bad_order_is_refused():
    products = tea_shop()["products"]
    for text in ["", "{", "[]", "null", '{"key": "k"}', '{"lines": [{"product": 1, "quantity": 1}]}', body(), body((1, 1), key=""), body((1, 1), key=5), '{"key": "k", "lines": [3]}', '{"key": "k", "lines": {"product": 1}}', '{"key": "k", "lines": [{"product": 1}]}']:
        no(400, read_order, text, products)
    for line in [(3, 1), ("1", 1), (True, 1), (None, 1), (1, 0), (1, -5), (1, 21), (1, 1.5), (1, "2"), (1, True), (1, None)]:
        no(400, read_order, body((2, 1), line), products)
    no(400, read_order, body((1, 15), (1, 6)), products)


def test_an_order_is_placed():
    shop = tea_shop()
    order = place("ana", "k1", {1: 2, 2: 1}, shop)
    assert order == {"number": 10, "email": "ana", "lines": {1: 2, 2: 1}, "total": 18, "state": "paid"}
    assert shop["orders"][10] == order
    assert [p["stock"] for p in shop["products"].values()] == [8, 1]


def test_a_second_click_changes_nothing():
    shop = tea_shop()
    first = copy.deepcopy(place("ana", "k1", {2: 2}, shop))
    after = copy.deepcopy(shop)
    assert place("ana", "k1", {2: 2}, shop) == first
    assert shop == after
    assert place("ana", "k2", {1: 1}, shop)["number"] == 11
    assert place("lin", "k1", {1: 1}, shop)["email"] == "lin", "the same key, from another person, is another order"


def test_all_the_lines_or_none():
    assert "Cup" in no(409, place, "ana", "k1", {1: 2, 2: 3}, tea_shop())
    shop = tea_shop()
    no(409, place, "ana", "k1", {2: 3}, shop)
    assert place("ana", "k1", {2: 1}, shop)["number"] == 10, "a refused order does not use its key"


def test_an_order_belongs_to_somebody():
    shop = tea_shop()
    assert own_order(7, "lin", shop)["total"] == 23
    assert no(404, own_order, 7, "ana", shop) == no(404, own_order, 8, "ana", shop)


def test_cancelling_puts_the_products_back_once():
    shop = tea_shop()
    for _ in range(2):
        assert cancel(7, "lin", shop)["state"] == "cancelled"
        assert [p["stock"] for p in shop["products"].values()] == [13, 3]


def test_what_cannot_be_cancelled():
    no(409, cancel, 9, "lin", tea_shop())
    no(404, cancel, 9, "ana", tea_shop())
    no(404, cancel, 7, "ana", tea_shop())
`;

export const HARBOR_SERVER_TEMPLATE = {
  id: "harbor-pine-server",
  label: "Harbor & Pine — A day at the server of the shop",
  entry: "main.py",
  requires: [],
  files: {
    "main.py": MAIN,
    "shop/__init__.py": "",
    "shop/refused.py": REFUSED,
    "shop/load.py": LOAD,
    "shop/app.py": APP,
    "shop/server.py": TODO,
    "tests/test_server.py": TESTS,
    "DAY.md": "# What happened today\n\nWrite for the owner of the shop, in about 150 words.\n\n## The orders\n\n## The orders that we lost, and why\n\n## The visitors to look at\n\n## What we do tomorrow\n",
    "README.md": "# Harbor & Pine: a day at the server of the shop\n\nA Skilltrail practice project. Harbor & Pine is a fictional shop; every figure is invented.\n\nThe page of the shop is what people see. The server is what decides: which orders are accepted, at which price, and who may read them. It can trust nothing that comes from outside. You write its five rules, then the program plays one whole day of requests again.\n\nNothing listens to the internet here: a request is a line of a file. With a tool such as Flask or FastAPI, the same functions could answer real people.\n\n1. Open `data/requests.csv` and read about twenty lines. Then read `shop/app.py`: it calls your functions, and turns each `Refused` into an answer.\n2. Write the five functions of `shop/server.py`, in order. Run the tests after each one.\n3. Run `main.py` and read its report. On your computer, it also writes `outputs/journal.csv`, with the answer to each request.\n4. Look at the visitors with the most refusals. Write one of them in `LOOK_AT`, at the top of `main.py`, and run again: you read all that they asked. What did each of them try to do? Do not decide on the number alone.\n5. Write `DAY.md` for the owner: what was sold, what was lost and why, and what to do tomorrow.\n",
  },
  dataFiles: { "data/products.csv": "datasets/harbor-server/products.csv", "data/orders.csv": "datasets/harbor-server/orders.csv", "data/sessions.csv": "datasets/harbor-server/sessions.csv", "data/requests.csv": "datasets/harbor-server/requests.csv" },
  modelFiles: { "shop/server.py": MODEL },
  grid: [
    "All tests pass.",
    "I read the requests of each visitor with many refusals, and not only the number.",
    "I separate the partner to help from the person who looks for the orders of others.",
    "Each figure in the text comes from the program or from the files.",
    "The orders lost have a value in euros, and a reason that the owner can understand.",
    "The text does not say that somebody stole anything: it says what was asked, and what was answered.",
    "Tomorrow's list has a person or a first step for each point.",
    "No token and no email of a customer is copied into the text.",
  ],
  model: [
    "Today the shop received 24 orders, worth €2,409. Four people clicked twice on the button: each of them has one order, and pays once.",
    "We lost more than we see. The hotel tried six times to order, for €879, and was refused six times. Its program writes the quantities between quotes, as a text. I will call them tomorrow morning with one example that works. They want our products, and nothing told us that they could not order.",
    "Three people were no longer signed in when they ordered, for €370. The page must keep their basket and bring them back to it after they sign in. Three more orders, for €352, asked for a Reef lamp: there are none left. We can buy four more for these people, and the page must say “sold out” before the last step.",
    "One visitor asked for our orders one by one, from 1001 to 1024, and was refused each time. The same account sent two orders with its own prices, €1 and €0. The server counted ours: €310. Nobody's data went out. I suggest that we look at these two orders before we send them, and that we slow down an account after ten refusals.",
    "Another visitor tried five addresses that do not exist here. Programs do this to every site: there is nothing to do.",
  ],
};
