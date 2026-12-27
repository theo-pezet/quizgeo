// First steps on the side of the server: answer a request, check what arrives,
// show each customer their own data only, take a message once, know who sent it.
// Nothing listens to the network: a request is a dictionary given to a function,
// as Flask or FastAPI would do. Standard library only.
import { CHANGE_STEPS } from "./change-steps.mjs";
import { PROJECT_STEPS } from "./project-steps.mjs";
import { but, tests as kit } from "./web-steps.mjs";

const tests = (body) => kit(`
def _answer(got, status, what):
    assert got is not None and got is not ..., f"{what}: your function gives nothing back. Is the return missing?"
    assert isinstance(got, tuple) and len(got) == 2, f"{what}: two values are expected, the status and the data: return 200, data. Yours: {got!r}."
    assert got[0] == status, f"{what}: status {status} is expected. Yours is {got[0]!r}."
    return got[1]

` + body.trim());
const SKILL = "python.web-backends.";
const step = (e) => ({ version: 1, kind: "function", mobile: ["py-http-1"], concepts: ["web-backends", "dictionaries"], skill: SKILL + "write", ...e });

const CATALOGUE = `PRODUCTS = {
    12: {"name": "Oak lamp", "price": 24},
    15: {"name": "Oak box", "price": 12},
    31: {"name": "Pine desk", "price": 90},
}
`;
const S = {
  route: `${CATALOGUE}

def answer(method, path):
    parts = path.strip("/").split("/")
    if parts[0] != "products" or len(parts) > 2:
        return 404, {"error": "No such page"}
    if method != "GET":
        return 405, {"error": "This address can only be read"}
    if len(parts) == 1:
        return 200, list(PRODUCTS.values())
    if not parts[1].isdecimal() or int(parts[1]) not in PRODUCTS:
        return 404, {"error": "No such product"}
    return 200, PRODUCTS[int(parts[1])]


for method, path in [("GET", "/products"), ("GET", "/products/12"), ("GET", "/products/99"), ("DELETE", "/products/12")]:
    print(method, path, "→", answer(method, path))
`,
  order: `import json

${CATALOGUE}

def create_order(body):
    try:
        data = json.loads(body)
    except ValueError:
        return 400, {"error": "This is not JSON"}
    if not isinstance(data, dict):
        return 400, {"error": "An object is expected"}
    product = data.get("product")
    quantity = data.get("quantity")
    if type(product) is not int or product not in PRODUCTS:
        return 400, {"error": "Unknown product"}
    if type(quantity) is not int or not 1 <= quantity <= 20:
        return 400, {"error": "The quantity goes from 1 to 20"}
    return 201, {"product": product, "quantity": quantity, "total": PRODUCTS[product]["price"] * quantity}


print(create_order('{"product": 12, "quantity": 2}'))
print(create_order('{"product": 12, "quantity": -5}'))
print(create_order('{"product": 31, "quantity": 1, "price": 1}'))
print(create_order("hello"))
`,
  own: `ORDERS = {
    1042: {"customer": "ada", "total": 60, "address": "3 Quay Street"},
    1043: {"customer": "emil", "total": 24, "address": "18 Mill Lane"},
}


def show_order(user, number):
    if user is None:
        return 401, {"error": "Please sign in"}
    order = ORDERS.get(number)
    if order is None or order["customer"] != user:
        return 404, {"error": "No such order"}
    return 200, order


print(show_order("ada", 1042))
print(show_order("ada", 1043))
print(show_order("ada", 9999))
print(show_order(None, 1042))
`,
  once: `def payment_received(event, orders, seen):
    if event["id"] in seen:
        return 200, "already done"
    order = orders.get(event["order"])
    if order is None:
        return 404, "no such order"
    if event["amount"] != order["total"]:
        return 400, "wrong amount"
    order["paid"] = True
    order["parcels"] += 1
    seen.add(event["id"])
    return 200, "done"


orders = {1042: {"total": 60, "paid": False, "parcels": 0}}
seen = set()
message = {"id": "ev_1", "order": 1042, "amount": 60}
print(payment_received(message, orders, seen))
print(payment_received(message, orders, seen))
print(orders)
`,
  sign: `import hashlib
import hmac


def signature(secret, body):
    return hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()


def is_real(secret, body, received):
    if not isinstance(received, str) or not received.isascii():
        return False
    return hmac.compare_digest(signature(secret, body), received)


secret = "pine-and-harbor"
body = '{"id": "ev_1", "order": 1042, "amount": 60}'
signed = signature(secret, body)
print(signed[:16], "…")
print("the real one:", is_real(secret, body, signed))
print("amount changed:", is_real(secret, body.replace("60", "1"), signed))
print("no signature:", is_real(secret, body, None))
`,
};

const SLOW = `import hashlib
import secrets


def slow_hash(password, salt):
    result = (salt + password).encode()
    for _ in range(2000):
        result = hashlib.sha256(result).digest()
    return result.hex()
`;
const PASSWORD_END = `

users, sessions = {}, {}
save_password(users, "ada@shop.example", "three lamps on a boat")
save_password(users, "emil@shop.example", "three lamps on a boat")
for email, kept in users.items():
    print(email, kept)
print("right:", sign_in(users, sessions, "ada@shop.example", "three lamps on a boat"))
print("wrong:", sign_in(users, sessions, "ada@shop.example", "three lamps"))
`;
const LIMIT_END = `

failures = {}
for now in [0, 10, 20, 30, 40, 50, 899, 900]:
    print(now, try_to_sign_in(failures, "ada", now, lambda: False))
print("Emil:", try_to_sign_in(failures, "emil", 901, lambda: True))
`;
S.password = `${SLOW}

def save_password(users, email, password):
    if len(password) < 15:
        return False
    salt = secrets.token_hex(16)
    users[email] = {"salt": salt, "hash": slow_hash(password, salt)}
    return True


def sign_in(users, sessions, email, password):
    kept = users.get(email)
    if kept is None:
        return None
    if not secrets.compare_digest(slow_hash(password, kept["salt"]), kept["hash"]):
        return None
    token = secrets.token_urlsafe(32)
    sessions[token] = email
    return token
${PASSWORD_END}`;
S.limit = `LIMIT = 5
WINDOW = 900  # seconds: 15 minutes


def try_to_sign_in(failures, email, now, check):
    recent = [t for t in failures.get(email, []) if now - t < WINDOW]
    if len(recent) >= LIMIT:
        return "wait"
    if check():
        failures[email] = []
        return "in"
    failures[email] = recent + [now]
    return "wrong"
${LIMIT_END}`;

const SESSION_END = `

day = {
    "phone": {"email": "ada", "start": 0, "seen": 0},
    "computer": {"email": "ada", "start": 500, "seen": 500},
    "tablet": {"email": "emil", "start": 0, "seen": 0},
}
print(who(day, "phone", 1000), who(day, "phone", 2500))
print("after a break:", who(day, "computer", 2500))
print("closed for Ada:", close_all(day, "ada"), "- left:", list(day))
`;
S.session = `IDLE = 1800      # seconds without any request: 30 minutes
LONGEST = 28800  # seconds since the sign-in: 8 hours


def who(sessions, token, now):
    session = sessions.get(token)
    if session is None:
        return None
    if now - session["seen"] >= IDLE or now - session["start"] >= LONGEST:
        del sessions[token]
        return None
    session["seen"] = now
    return session["email"]


def close_all(sessions, email, keep=None):
    closed = [t for t in sessions if sessions[t]["email"] == email and t != keep]
    for token in closed:
        del sessions[token]
    return len(closed)
${SESSION_END}`;

export const SERVER_STEPS = {
  id: "server-first-steps",
  title: "On the side of the server: first steps",
  summary: "What happens between a click and an answer. Write the function that answers, never trust what arrives, and change a database without losing anything.",
  recap: "On mobile: Python and HTTP APIs. Here: you write the other side, the one that answers. Tools such as Flask or FastAPI call functions like these.",
  exercises: [
    step({
      id: "py9.srv-route",
      title: "A question comes in",
      concepts: ["web-backends", "dictionaries", "conditionals"],
      goal: "Read a method and an address, and give a status with the data.",
      instructions: [
        "When someone opens a page, the server receives a method and an address: GET /products/12. GET means “I only want to read”. The server answers with a number, the status, and with data.",
        "Write answer(method, path). It returns two values, such as return 200, data. GET /products: 200 and the list of all the products. GET /products/12: 200 and this product.",
        "Any other address, or a product that does not exist: 404 and a dictionary with the key \"error\". Another method on /products or on the address of a product, such as DELETE: 405 and \"error\". This exercise only reads.",
      ],
      starter: `${CATALOGUE}

def answer(method, path):
    parts = path.strip("/").split("/")   # "/products/12" gives ["products", "12"]
    ...


for method, path in [("GET", "/products"), ("GET", "/products/12"), ("GET", "/products/99"), ("DELETE", "/products/12")]:
    print(method, path, "→", answer(method, path))
`,
      solution: S.route,
      tests: tests(`
def _error(method, path, status):
    data = _answer(answer(method, path), status, f"{method} {path}")
    assert isinstance(data, dict) and str(data.get("error") or "").strip(), f"{method} {path}: the data must be a dictionary with the key 'error' and a short text. Yours: {data!r}."

def test_one_product():
    """GET /products/12 gives the lamp, with the status 200."""
    _expect(_answer(answer("GET", "/products/12"), 200, "GET /products/12"), PRODUCTS[12], "The data is")

def test_all_products():
    """GET /products gives the list of the three products."""
    _expect(_answer(answer("GET", "/products"), 200, "GET /products"), list(PRODUCTS.values()), "The data is")

def test_not_found():
    """An unknown number, a word in the place of the number, another address: 404."""
    for path in ["/products/99", "/products/lamp", "/products/-12", "/customers", "/", "/products/12/reviews"]:
        _error("GET", path, 404)

def test_other_method():
    """DELETE or POST on these addresses: 405, and nothing is deleted."""
    before = len(PRODUCTS)
    _error("DELETE", "/products/12", 405)
    _error("POST", "/products", 405)
    _expect(len(PRODUCTS), before, "The number of products is now")

def test_new_data():
    """Another catalogue, different at every test run."""
    r = _random.Random(SEED)
    old = dict(PRODUCTS)
    try:
        PRODUCTS.clear()
        for n in r.sample(range(40, 99), 4):
            PRODUCTS[n] = {"name": f"Product {n}", "price": r.randint(5, 90)}
        for n in PRODUCTS:
            _expect(_answer(answer("GET", f"/products/{n}"), 200, f"GET /products/{n}"), PRODUCTS[n], "The data is")
        _error("GET", "/products/12", 404)
    finally:
        PRODUCTS.clear()
        PRODUCTS.update(old)`),
      wrong: [
        but(S.route, ['    if method != "GET":\n        return 405, {"error": "This address can only be read"}\n', ""]),
        but(S.route, ["not parts[1].isdecimal() or int(parts[1])", "int(parts[1])"]),
        but(S.route, [' or int(parts[1]) not in PRODUCTS:\n        return 404', ":\n        return 404"], ["PRODUCTS[int(parts[1])]\n\n", "PRODUCTS.get(int(parts[1]))\n\n"]),
        but(S.route, [" or len(parts) > 2", ""]),
        but(S.route, ['return 404, {"error": "No such product"}', 'return 200, {"error": "No such product"}']),
        but(S.route, ["return 200, list(PRODUCTS.values())", "return 200, PRODUCTS"]),
      ],
      hints: [
        "Deal with the address first: parts[0] must be \"products\", and there are one or two parts.",
        "The number in the address is a text: \"12\". Test parts[1].isdecimal() before int(parts[1]).",
        "Then the method, then the two good cases: one part gives the list, two parts give one product.",
      ],
      docs: [["Why the number matters", "200: here it is. 404: there is nothing here. 405: this address exists, but you cannot do that. A search engine, a page and another program read this number, and not your sentence."], ["In a real project", "Flask and FastAPI cut the address for you. You write one function for each address."]],
      takeaway: "Every question gets a clear answer, even a strange one. An error with the status 200 is a lie: the other side believes that all is well.",
      objectives: { test_other_method: "python.conditionals.write" },
    }),
    step({
      id: "py9.srv-order",
      title: "The page said it was correct",
      concepts: ["web-backends", "data-validation"],
      goal: "Check again, on the server, everything that a page has sent.",
      instructions: [
        "The page of the shop has a menu from 1 to 20 and checks each field. But anybody can write to the server without your page, and send what they like. The checks of the page help honest people; the checks of the server protect the shop.",
        "Write create_order(body). body is a text. A good one: {\"product\": 12, \"quantity\": 2}. Answer 201 (“created”) with a dictionary: product, quantity and total.",
        "Answer 400 with an \"error\" when the text is not JSON, when it is not an object, when the product is unknown, or when the quantity is not a whole number from 1 to 20.",
        "The total comes from your prices. If the message holds a price, do not read it.",
      ],
      starter: `import json

${CATALOGUE}

def create_order(body):
    data = json.loads(body)
    ...


print(create_order('{"product": 12, "quantity": 2}'))
print(create_order('{"product": 12, "quantity": -5}'))
print(create_order('{"product": 31, "quantity": 1, "price": 1}'))
print(create_order("hello"))
`,
      solution: S.order,
      tests: tests(`
def _refused(body, why):
    try:
        got = create_order(body)
    except Exception as e:
        raise AssertionError(f"{why}: your function stops with {type(e).__name__}. It must answer 400. Body: {body}")
    data = _answer(got, 400, f"{why}, body {body}")
    assert isinstance(data, dict) and str(data.get("error") or "").strip(), f"{why}: the data must be a dictionary with the key 'error'. Yours: {data!r}."

def test_good_order():
    """Two lamps at €24: created, for €48."""
    _expect(_answer(create_order('{"product": 12, "quantity": 2}'), 201, "A good order"), {"product": 12, "quantity": 2, "total": 48}, "The data is")

def test_price_of_the_shop():
    """The message says that the desk costs €1. The total is still €90."""
    data = _answer(create_order('{"product": 31, "quantity": 1, "price": 1, "total": 1}'), 201, "An order with a price in it")
    assert data.get("total") == 90, f"The price must come from PRODUCTS, and never from the message: 90 is expected. Yours: {data.get('total')!r}."

def test_quantity():
    """0, negative, 21, half a lamp, a text, true, or nothing: refused. 1 and 20 are accepted."""
    for q in ["0", "-5", "21", "1.5", '"2"', "true", "null"]:
        _refused('{"product": 12, "quantity": ' + q + "}", "A quantity that is not a whole number from 1 to 20")
    _refused('{"product": 12}', "No quantity")
    for q in (1, 20):
        _answer(create_order(_json.dumps({"product": 12, "quantity": q})), 201, f"Quantity {q}")

def test_product():
    """An unknown product, a text, a list or nothing: refused."""
    for p in ["99", '"12"', "null", "[12]"]:
        _refused('{"product": ' + p + ', "quantity": 1}', "An unknown product")
    _refused('{"quantity": 1}', "No product")

def test_not_an_order():
    """A text that is not JSON, or JSON that is not an object: refused, without a crash."""
    for body in ["hello", "", "[1, 2]", "12", "null"]:
        _refused(body, "This is not an order")

def test_new_data():
    """Other orders, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(8):
        p, q = r.choice(list(PRODUCTS)), r.randint(1, 20)
        data = _answer(create_order(_json.dumps({"product": p, "quantity": q})), 201, f"Product {p}, quantity {q}")
        _expect(data.get("total"), PRODUCTS[p]["price"] * q, "The total is")`),
      wrong: [
        but(S.order, ['PRODUCTS[product]["price"] * quantity', 'data.get("price", PRODUCTS[product]["price"]) * quantity']),
        but(S.order, ["type(quantity) is not int or not 1", "not isinstance(quantity, int) or not 1"]),
        but(S.order, ["type(quantity) is not int or not 1", "not 1"]),
        but(S.order, ["1 <= quantity <= 20", "1 <= quantity < 20"]),
        but(S.order, ["1 <= quantity <= 20", "quantity <= 20"]),
        but(S.order, ['    if not isinstance(data, dict):\n        return 400, {"error": "An object is expected"}\n', ""]),
        but(S.order, ['    try:\n        data = json.loads(body)\n    except ValueError:\n        return 400, {"error": "This is not JSON"}\n', "    data = json.loads(body)\n"]),
      ],
      hints: [
        "json.loads stops with a ValueError when the text is not JSON: put it in try, and answer 400 in except ValueError.",
        "data.get(\"quantity\") gives None when the key is missing. In Python, True counts as the number 1, so test type(quantity) is not int.",
        "Do the refusals first, one if for each. On the last line: 201, with PRODUCTS[product][\"price\"] * quantity.",
      ],
      docs: [["Why 400?", "The mistake is in the question. 500 would mean that the server itself is broken, and somebody would be woken up at night."], ["What not to say", "Say what to correct. Do not send the whole Python error: it describes the inside of your program to a stranger."]],
      takeaway: "A check in the page is a kindness. A check on the server is the rule. Prices, rights and limits are decided on the server only.",
      objectives: { test_quantity: "python.data-validation.write", test_not_an_order: "python.exception-handling.write" },
    }),
    step({
      id: "py9.srv-own",
      title: "Repair: the order of someone else",
      concepts: ["web-backends", "conditionals"],
      skill: SKILL + "debug",
      goal: "Close one of the most common holes of web applications.",
      instructions: [
        "Ada is signed in and opens her order: /orders/1042. She changes the number in the address to 1043, and reads the name and the address of Emil. No password was stolen: the server never asked whose order it is.",
        "Repair show_order(user, number). user is the name of the person who is signed in, or None.",
        "Nobody is signed in: 401. The order belongs to this person: 200 and the order. It belongs to someone else, or it does not exist: 404, with exactly the same answer in both cases, so that nobody can find out which numbers exist.",
      ],
      starter: `ORDERS = {
    1042: {"customer": "ada", "total": 60, "address": "3 Quay Street"},
    1043: {"customer": "emil", "total": 24, "address": "18 Mill Lane"},
}


def show_order(user, number):
    order = ORDERS.get(number)
    if order is None:
        return 404, {"error": "No such order"}
    return 200, order


print(show_order("ada", 1042))
print(show_order("ada", 1043))
print(show_order("ada", 9999))
print(show_order(None, 1042))
`,
      solution: S.own,
      tests: tests(`
def test_own_order():
    """Ada opens her own order."""
    _expect(_answer(show_order("ada", 1042), 200, "Ada opens 1042, her order"), ORDERS[1042], "The data is")

def test_order_of_someone_else():
    """Ada opens the order of Emil: 404, and nothing about Emil in the answer."""
    data = _answer(show_order("ada", 1043), 404, "Ada opens 1043, the order of Emil")
    text = str(data).lower()
    assert "mill" not in text and "emil" not in text, f"The answer still speaks of Emil: {data!r}."

def test_same_answer():
    """The order of someone else and an order that does not exist get the same answer."""
    a, b = show_order("ada", 1043), show_order("ada", 9999)
    _answer(b, 404, "Ada opens 9999, which does not exist")
    assert a == b, f"The two answers must be the same. For 1043: {a!r}. For 9999: {b!r}. The difference says that 1043 exists."

def test_nobody():
    """Nobody is signed in: 401, whether the order exists or not."""
    for n in (1042, 9999):
        _answer(show_order(None, n), 401, f"Nobody is signed in and asks for {n}")

def test_new_data():
    """Other orders and other customers, different at every test run."""
    r = _random.Random(SEED)
    old = dict(ORDERS)
    people = ["mina", "leo", "ines"]
    try:
        ORDERS.clear()
        for n in r.sample(range(2000, 2999), 6):
            ORDERS[n] = {"customer": r.choice(people), "total": r.randint(10, 90), "address": "—"}
        for n, order in ORDERS.items():
            for who in people:
                _answer(show_order(who, n), 200 if who == order["customer"] else 404, f"{who} opens an order of {order['customer']}")
    finally:
        ORDERS.clear()
        ORDERS.update(old)`),
      wrong: [
        but(S.own, ['        return 404, {"error": "No such order"}', '        return (404 if order is None else 403), {"error": "No such order"}']),
        but(S.own, ['    if user is None:\n        return 401, {"error": "Please sign in"}\n', ""]),
        but(S.own, ['    if user is None:\n        return 401, {"error": "Please sign in"}\n    order = ORDERS.get(number)\n', '    order = ORDERS.get(number)\n    if order is None:\n        return 404, {"error": "No such order"}\n    if user is None:\n        return 401, {"error": "Please sign in"}\n']),
        but(S.own, ['    if order is None or order["customer"] != user:\n        return 404, {"error": "No such order"}', '    if order is None:\n        return 404, {"error": "No such order"}\n    if order["customer"] != user:\n        return 404, {"error": "Not your order"}']),
        but(S.own, ['order["customer"] != user', 'user not in ("ada", "emil")']),
      ],
      hints: [
        "Three questions, in this order: is somebody signed in? Does the order exist? Is it theirs?",
        "The last two give the same answer, so they can share one if, with or.",
        "order[\"customer\"] != user compares the owner of the order with the person who asks.",
      ],
      docs: [["The name of this hole", "Broken access control. The OWASP list of web risks has put it in first place since 2021."], ["A number that is hard to guess?", "It helps a little, but an address is copied, sent and kept. The question “is it theirs?” must be asked each time."]],
      takeaway: "Being signed in is not enough. For each piece of data, the server must ask: does this person have the right to see this one?",
      objectives: { test_nobody: "python.conditionals.write" },
    }),
    step({
      id: "py9.srv-once",
      title: "The message that arrives twice",
      concepts: ["web-backends", "tuples-and-sets"],
      goal: "Receive a webhook, and do its work once only.",
      instructions: [
        "When a customer pays, the payment service sends a message to your server: “order 1042, €60 received”. A message that one server sends to another by itself is called a webhook.",
        "If your answer gets lost, the service sends the same message again. Without care, two parcels leave for one payment.",
        "Write payment_received(event, orders, seen). seen is a set with the id of the messages already dealt with. Known id: 200, and nothing changes. Unknown order: 404. Amount different from the total: 400.",
        "If all is well: set \"paid\" to True, add 1 to \"parcels\", keep the id in seen, and return 200. Each return has a status and a short text. A refused message is not kept in seen: it can come again once the problem is solved.",
      ],
      starter: `def payment_received(event, orders, seen):
    order = orders.get(event["order"])
    ...


orders = {1042: {"total": 60, "paid": False, "parcels": 0}}
seen = set()
message = {"id": "ev_1", "order": 1042, "amount": 60}
print(payment_received(message, orders, seen))
print(payment_received(message, orders, seen))
print(orders)
`,
      solution: S.once,
      tests: tests(`
def _shop():
    return {1042: {"total": 60, "paid": False, "parcels": 0}, 1043: {"total": 24, "paid": False, "parcels": 0}}

def test_first_time():
    """The payment is written, one parcel leaves, and the id is kept."""
    orders, seen = _shop(), set()
    _answer(payment_received({"id": "ev_1", "order": 1042, "amount": 60}, orders, seen), 200, "The first message")
    _expect(orders[1042], {"total": 60, "paid": True, "parcels": 1}, "The order is now")
    _expect(set(seen), {"ev_1"}, "seen holds")
    _expect(orders[1043]["parcels"], 0, "For the other order, parcels is")

def test_again():
    """The same message three times: always 200, and only one parcel."""
    orders, seen = _shop(), set()
    for turn in range(3):
        _answer(payment_received({"id": "ev_1", "order": 1042, "amount": 60}, orders, seen), 200, f"The same message, time {turn + 1}")
    _expect(orders[1042]["parcels"], 1, "After three times the same message, parcels is")

def test_two_messages():
    """Two different messages, two orders: two parcels."""
    orders, seen = _shop(), set()
    payment_received({"id": "ev_1", "order": 1042, "amount": 60}, orders, seen)
    payment_received({"id": "ev_2", "order": 1043, "amount": 24}, orders, seen)
    _expect([o["parcels"] for o in orders.values()], [1, 1], "The parcels are")

def test_wrong_amount():
    """€1 for an order of €60: refused, nothing leaves, and the id is not kept."""
    orders, seen = _shop(), set()
    _answer(payment_received({"id": "ev_1", "order": 1042, "amount": 1}, orders, seen), 400, "€1 paid for an order of €60")
    _expect(orders, _shop(), "The orders are now")
    _expect(set(seen), set(), "seen holds")

def test_unknown_order():
    """The order arrives after the message: 404 first, then the same message works."""
    orders, seen = {}, set()
    event = {"id": "ev_9", "order": 1042, "amount": 60}
    _answer(payment_received(event, orders, seen), 404, "A message about an unknown order")
    orders.update(_shop())
    _answer(payment_received(event, orders, seen), 200, "The same message, once the order exists")
    _expect(orders[1042]["parcels"], 1, "parcels is")

def test_new_data():
    """Many messages in any order, different at every test run."""
    r = _random.Random(SEED)
    orders = {n: {"total": r.randint(10, 90), "paid": False, "parcels": 0} for n in range(1, 7)}
    paid = r.sample(list(orders), 4)
    events = [{"id": f"ev_{n}", "order": n, "amount": orders[n]["total"]} for n in paid] * 2
    r.shuffle(events)
    seen = set()
    for e in events:
        payment_received(e, orders, seen)
    _expect({n: o["parcels"] for n, o in orders.items()}, {n: int(n in paid) for n in orders}, "The parcels of each order are")`),
      wrong: [
        but(S.once, ['    if event["id"] in seen:\n        return 200, "already done"\n', ""]),
        but(S.once, ['return 200, "already done"', 'return 400, "already done"']),
        but(S.once, ['    if event["amount"] != order["total"]:\n        return 400, "wrong amount"\n', ""]),
        but(S.once, ['    order = orders.get', '    seen.add(event["id"])\n    order = orders.get']),
        but(S.once, ['    seen.add(event["id"])\n', ""]),
        but(S.once, ['if event["id"] in seen:', 'if seen:']),
      ],
      hints: [
        "Start with the id: if event[\"id\"] in seen, answer 200 at once. An error would make the service send it again and again.",
        "Then the two refusals. They change nothing, so they come before any change.",
        "At the end only: order[\"paid\"] = True, order[\"parcels\"] += 1, seen.add(event[\"id\"]).",
      ],
      docs: [["In a real project", "The ids are kept in the database, and the payment and the id are written together, so that a power cut cannot keep only one of them."], ["The same idea elsewhere", "The button “Pay” clicked twice, a form sent again after a reload: give each action an id, and do each id once."]],
      takeaway: "On a network, a message can be lost, or arrive twice. Give each one an id, and make the second time harmless.",
      objectives: { test_again: "python.conditionals.write" },
    }),
    step({
      id: "py9.srv-sign",
      title: "Who really sent this message?",
      concepts: ["web-backends", "web-apis-and-secrets"],
      goal: "Refuse a message whose signature is not right.",
      instructions: [
        "The address of your webhook is not a secret for long. A stranger could write to it: “order 1042 is paid”. So the service signs each message with a secret that only you and it know.",
        "signature(secret, body) is given. It mixes the secret with the text and gives 64 characters. Change one letter of the text, and the result is completely different. Without the secret, nobody can calculate it.",
        "Write is_real(secret, body, received): calculate the signature yourself, and compare it with the one received. Return True or False. A message without a signature, None or \"\", is refused.",
        "Compare with hmac.compare_digest(a, b) and not with ==. It takes the same time whether the first letter or the last one is wrong, so a stranger learns nothing from your speed.",
      ],
      starter: `import hashlib
import hmac


def signature(secret, body):
    return hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()


def is_real(secret, body, received):
    ...


secret = "pine-and-harbor"
body = '{"id": "ev_1", "order": 1042, "amount": 60}'
signed = signature(secret, body)
print(signed[:16], "…")
print("the real one:", is_real(secret, body, signed))
print("amount changed:", is_real(secret, body.replace("60", "1"), signed))
print("no signature:", is_real(secret, body, None))
`,
      solution: S.sign,
      tests: tests(`
import hashlib as _hashlib
import hmac as _hmac

def _sign(secret, body):
    return _hmac.new(secret.encode(), body.encode(), _hashlib.sha256).hexdigest()

def _ask(secret, body, received, want, what):
    try:
        got = is_real(secret, body, received)
    except Exception as e:
        raise AssertionError(f"{what}: your function stops with {type(e).__name__}. It must return {want}.")
    assert got is not None and got is not ..., "Your function gives nothing back. Is the return missing?"
    assert got is want, f"{what}: {want} is expected. Yours: {got!r}."

def test_real():
    """The message of the service is accepted."""
    _ask("oak", '{"order": 1042}', _sign("oak", '{"order": 1042}'), True, "A message signed with the right secret")

def test_changed():
    """One figure of the text was changed on the way: refused."""
    _ask("oak", '{"order": 1043}', _sign("oak", '{"order": 1042}'), False, "A message changed after it was signed")

def test_other_secret():
    """Signed with another secret: refused."""
    _ask("oak", '{"order": 1042}', _sign("pine", '{"order": 1042}'), False, "A message signed with another secret")

def test_missing():
    """No signature, an empty one, half of one, strange letters: refused, without a crash."""
    good = _sign("oak", "x")
    for received in [None, "", good[:32], good + "0", "é" * 64]:
        _ask("oak", "x", received, False, f"The signature {received!r}")

def test_safe_comparison():
    """The comparison is the one that always takes the same time."""
    calls = []
    old = _hmac.compare_digest
    names = is_real.__globals__
    changed = [k for k, v in names.items() if v is old]
    def watched(a, b):
        calls.append(1)
        return old(a, b)
    try:
        _hmac.compare_digest = watched
        for k in changed:
            names[k] = watched
        is_real("oak", "x", _sign("oak", "x"))
    finally:
        _hmac.compare_digest = old
        for k in changed:
            names[k] = old
    assert calls, "The answer is right, but == stops at the first wrong letter, and that time can be measured. Compare with hmac.compare_digest(a, b)."

def test_new_data():
    """Other secrets and messages, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(5):
        secret, body = f"key-{r.randint(1, 10**9)}", _json.dumps({"order": r.randint(1, 9999), "note": "café"})
        good = _sign(secret, body)
        _ask(secret, body, good, True, "A message signed with the right secret")
        i = r.randrange(64)
        _ask(secret, body, good[:i] + ("0" if good[i] != "0" else "1") + good[i + 1:], False, f"One wrong character, at place {i + 1},")`),
      wrong: [
        but(S.sign, ["hmac.compare_digest(signature(secret, body), received)", "signature(secret, body)[:8] == received[:8]"]),
        but(S.sign, ["hmac.compare_digest(signature(secret, body), received)", "len(received) == 64"]),
        but(S.sign, ["    if not isinstance(received, str) or not received.isascii():\n        return False\n", ""]),
        but(S.sign, ["hmac.compare_digest(signature(secret, body), received)", 'hmac.compare_digest(signature("oak", body), received)']),
        but(S.sign, ["hmac.compare_digest(signature(secret, body), received)", "signature(secret, body) == received"]),
        but(S.sign, ["    if not isinstance(received, str) or not received.isascii():\n        return False\n", "    if not received:\n        return True\n"]),
      ],
      hints: [
        "signature(secret, body) gives the one you expect. The message is real when the two are the same.",
        "compare_digest stops with a TypeError on None, and on a text with letters such as é. Refuse them first: if not received or not received.isascii(): return False.",
        "Last line: return hmac.compare_digest(signature(secret, body), received).",
      ],
      docs: [["The text exactly as it came", "Sign and compare the body as you received it. If you read the JSON and write it again, one space can change, and so does the signature."], ["Where does the secret live?", "Never in the code: outside it, in the environment of the server. If it is seen by somebody, change it."]],
      takeaway: "Before you read a message, make sure of who sent it. A signature proves two things: the sender knows the secret, and nobody changed the text.",
      objectives: { test_missing: "python.exception-handling.write" },
    }),
    step({
      id: "py9.srv-password",
      title: "Somebody copied the list of customers",
      concepts: ["web-backends", "dictionaries"],
      goal: "Keep passwords in such a way that a copied list does not give them away.",
      instructions: [
        "One day, a stranger may copy your list of customers. If the passwords are written in it, all the accounts are open, and also other sites, as many people use the same password twice. So never keep a password: keep a result that cannot be turned back.",
        "slow_hash(password, salt) is given. The salt is a random text, different for each person: two people with the same password then get two different results. It is slow on purpose: nobody notices it for one password, but a stranger wants to try millions.",
        "Write save_password(users, email, password). Under 15 characters, change nothing and return False. Otherwise, make a new salt with secrets.token_hex(16), put {\"salt\": …, \"hash\": …} in users[email], and return True. Ask for no capital letter and no figure: length counts more.",
        "Write sign_in(users, sessions, email, password). If the password is right, make a token with secrets.token_urlsafe(32), write sessions[token] = email, and return the token. The browser will show it with each request.",
        "If the password is wrong, or if nobody has this email, return None in both cases. A stranger must not learn who is a customer.",
      ],
      starter: `${SLOW}

def save_password(users, email, password):
    ...


def sign_in(users, sessions, email, password):
    ...
${PASSWORD_END}`,
      solution: S.password,
      tests: tests(`
import random as _dice

LONG = "a long walk by the sea"

def _saved(people):
    users = {}
    for email, password in people:
        assert save_password(users, email, password) is True, "save_password must return True when the password is kept."
        assert isinstance(users.get(email), dict) and {"salt", "hash"} <= set(users[email]), f"users[email] must hold a salt and a hash. Yours: {users.get(email)!r}."
    return users

def test_not_kept():
    """The password itself is nowhere in the list."""
    users = _saved([("ada", LONG)])
    assert LONG not in repr(users), f"The password can be read in the list: {users!r}."
    assert users["ada"]["hash"] == slow_hash(LONG, users["ada"]["salt"]), "The hash must be slow_hash(password, salt), with the salt that you keep."

def test_same_password():
    """Two people chose the same password: nobody can see it."""
    _dice.seed(1)
    users = _saved([("ada", LONG)])
    _dice.seed(1)
    users |= _saved([("emil", LONG)])
    assert users["ada"]["salt"] != users["emil"]["salt"], "Both people have the same salt. Make a new one each time, with secrets.token_hex(16). The module random can be predicted."
    assert users["ada"]["hash"] != users["emil"]["hash"], "Both people have the same hash: use the salt of each one."

def test_too_short():
    """14 characters are refused, 15 are enough, even without figures."""
    users = {"ada": {"salt": "s", "hash": "h"}}
    assert save_password(users, "ada", "a" * 14) is False, "14 characters: False is expected."
    assert users == {"ada": {"salt": "s", "hash": "h"}}, "A refused password must change nothing."
    assert save_password(users, "ada", "green sea house") is True, "15 small letters and spaces are enough: True is expected."

def test_right_password():
    """The right password opens a session."""
    users, sessions = _saved([("ada", LONG), ("emil", "another long walk")]), {}
    token = sign_in(users, sessions, "emil", "another long walk")
    assert isinstance(token, str) and len(token) >= 40, f"A long token is expected, from secrets.token_urlsafe(32). Yours: {token!r}."
    assert sessions == {token: "emil"}, f"sessions must say that this token belongs to emil. Yours: {sessions!r}."

def test_new_token():
    """Each visit has its own token, and nobody can guess it."""
    users, sessions = _saved([("ada", LONG)]), {}
    _dice.seed(1)
    a = sign_in(users, sessions, "ada", LONG)
    _dice.seed(1)
    b = sign_in(users, sessions, "ada", LONG)
    assert a != b, "The same token came twice: it can be predicted. Use secrets.token_urlsafe(32)."
    assert len(sessions) == 2, "Two visits, two sessions: the phone stays signed in when the computer signs in."

def test_refused():
    """A wrong password and an unknown person get the same answer."""
    users, sessions = _saved([("ada", LONG), ("emil", "another long walk")]), {}
    for email, password in [("ada", LONG + " "), ("ada", "another long walk"), ("ada", ""), ("nobody", LONG), ("ada", users["ada"]["hash"])]:
        got = sign_in(users, sessions, email, password)
        assert got is None, f"{email!r} with a wrong password, or unknown: None is expected. Yours: {got!r}."
    assert sessions == {}, "Nobody signed in, but sessions is not empty."

def test_new_data():
    """Other people and passwords, different at every test run."""
    r = _random.Random(SEED)
    people = [(f"p{k}@shop.example", " ".join(r.choice(["oak", "sea", "lamp", "boat", "mill"]) for _ in range(6)) + str(k)) for k in range(4)]
    users, sessions = _saved(people), {}
    r.shuffle(people)
    for i, (email, password) in enumerate(people):
        assert sign_in(users, sessions, email, people[i - 1][1]) is None, "The password of someone else must be refused."
        assert sessions.get(sign_in(users, sessions, email, password)) == email, "The right password must open a session for this person."`),
      wrong: [
        but(S.password, ['"hash": slow_hash(password, salt)}', '"hash": slow_hash(password, salt), "password": password}']),
        but(S.password, ["salt = secrets.token_hex(16)", 'salt = "harbor"']),
        but(S.password, ["salt = secrets.token_hex(16)", "salt = email"], ["secrets.token_urlsafe(32)", "email + slow_hash(password, email)"]),
        but(S.password, ["len(password) < 15", "len(password) <= 15"]),
        but(S.password, ["len(password) < 15", "len(password) < 8"]),
        but(S.password, ["secrets.token_urlsafe(32)", "slow_hash(email, email)"]),
        but(S.password, ["    if kept is None:\n        return None\n", ""]),
        but(S.password, ["    if kept is None:\n        return None\n", '    if kept is None:\n        return "unknown email"\n']),
        but(S.password, ["    sessions[token] = email\n", ""]),
        but(S.password, ["import secrets\n", "import secrets\nimport random\n"], ["secrets.token_urlsafe(32)", 'str(random.random()) + "-" * 40']),
      ],
      hints: [
        "In save_password: the length first, then salt = secrets.token_hex(16), then the dictionary with the salt and slow_hash(password, salt).",
        "To check a password, do not turn the hash back: nobody can. Calculate slow_hash again, with the salt of this person, and compare the two results.",
        "users.get(email) gives None for an unknown person: return None before you read the salt. Compare with secrets.compare_digest(a, b), as with a signature.",
      ],
      docs: [["In real life, do not write this yourself", "Use a known library with Argon2id, or the sign-in of your framework. slow_hash shows the idea, and is far too fast for a real shop."], ["What still tells who is a customer", "An unknown email answers faster here, because nothing is calculated. Good libraries calculate a false hash to take the same time."], ["15 characters", "It is the advice of NIST when the password is the only proof. With a second one, such as a code on the phone, 8 are accepted."]],
      takeaway: "Keep the proof, never the password. A new salt for each person, a slow calculation, a token that nobody can guess, and one answer for every refusal.",
      objectives: { test_refused: "python.conditionals.write" },
    }),
    step({
      id: "py9.srv-limit",
      title: "Ten thousand tries in one night",
      concepts: ["web-backends", "lists"],
      goal: "Stop somebody who tries one password after another, without closing the door for ever.",
      instructions: [
        "A program can try thousands of passwords in a night. So the server counts the failures of each account, and makes people wait. This is called rate limiting.",
        "Write try_to_sign_in(failures, email, now, check). failures holds, for each email, the times of its failures, in seconds. now is the present time. check() looks at the password, and gives True or False.",
        "If the account has LIMIT failures or more that are less than WINDOW seconds old, return \"wait\" and do not call check. Otherwise call it once: return \"in\" or \"wrong\".",
        "After a wrong password, add now to the failures of this account. After a right one, forget its failures. An answer \"wait\" is not a failure: it adds nothing. An account that is not in failures has none.",
      ],
      starter: `LIMIT = 5
WINDOW = 900  # seconds: 15 minutes


def try_to_sign_in(failures, email, now, check):
    ...
${LIMIT_END}`,
      solution: S.limit,
      tests: tests(`
def _go(failures, email, now, good, want, what):
    calls = []
    def check():
        calls.append(1)
        return good
    got = try_to_sign_in(failures, email, now, check)
    assert got == want, f"{what}: {want!r} is expected. Yours: {got!r}."
    assert len(calls) == (0 if want == "wait" else 1), f"{what}: check was called {len(calls)} time(s). Call it once, and never when the answer is 'wait'."

def test_first_time():
    """Nobody failed yet."""
    _go({}, "ada", 100, True, "in", "A right password, the first time")
    _go({}, "ada", 100, False, "wrong", "A wrong password, the first time")

def test_five_then_wait():
    """Five failures in a row, then even the right password waits."""
    failures = {}
    for now in range(5):
        _go(failures, "ada", now, False, "wrong", f"Failure number {now + 1}")
    _go(failures, "ada", 5, False, "wait", "A sixth try")
    _go(failures, "ada", 6, True, "wait", "The right password, one second later")

def test_time_passes():
    """A failure counts for less than 900 seconds."""
    failures = {}
    for now in [0, 100, 200, 300, 400]:
        _go(failures, "ada", now, False, "wrong", f"A failure at {now} s")
    _go(failures, "ada", 899, False, "wait", "At 899 s, the five failures still count")
    _go(failures, "ada", 900, False, "wrong", "At 900 s, the first failure is forgotten")
    _go(failures, "ada", 901, False, "wait", "At 901 s, five failures count again")
    _go(failures, "ada", 1000, True, "in", "At 1000 s, one more is forgotten")

def test_waiting_adds_nothing():
    """A stranger who insists does not close the door for longer."""
    failures = {}
    for now in range(5):
        _go(failures, "ada", now, False, "wrong", f"Failure number {now + 1}")
    for now in range(10, 890, 40):
        _go(failures, "ada", now, False, "wait", f"A try at {now} s")
    _go(failures, "ada", 905, True, "in", "At 905 s, the tries that waited must not count")

def test_right_password_forgets():
    """After a right password, the count starts again."""
    failures = {}
    for now in range(4):
        _go(failures, "ada", now, False, "wrong", f"Failure number {now + 1}")
    _go(failures, "ada", 5, True, "in", "The right password")
    for now in range(6, 11):
        _go(failures, "ada", now, False, "wrong", f"A failure at {now} s, after a right password")

def test_each_account():
    """The failures of Ada do not stop Emil."""
    failures = {"ada": [1, 2, 3, 4, 5]}
    _go(failures, "emil", 6, True, "in", "Emil, while Ada waits")
    _go(failures, "ada", 7, True, "wait", "Ada, after Emil signed in")

def test_new_data():
    """Another night, different at every test run."""
    r = _random.Random(SEED)
    failures, past, now = {}, {}, 0
    for _ in range(80):
        now += r.choice([1, 20, 90, 250])
        email, good = r.choice(["ada", "emil"]), r.random() < 0.08
        past[email] = [t for t in past.get(email, []) if t > now - 900]
        want = "wait" if len(past[email]) > 4 else "in" if good else "wrong"
        _go(failures, email, now, good, want, f"{email} at {now} s")
        if want == "in":
            past[email] = []
        if want == "wrong":
            past[email].append(now)`),
      wrong: [
        but(S.limit, ["now - t < WINDOW", "now - t <= WINDOW"]),
        but(S.limit, ["len(recent) >= LIMIT", "len(recent) > LIMIT"]),
        but(S.limit, [" if now - t < WINDOW", ""]),
        but(S.limit, ['        return "wait"', '        failures[email] = recent + [now]\n        return "wait"']),
        but(S.limit, ["        failures[email] = []\n", ""]),
        but(S.limit, ["failures[email] = []", "failures.clear()"]),
        but(S.limit, ["def try_to_sign_in(failures, email, now, check):\n", 'def try_to_sign_in(failures, email, now, check):\n    email = "all"\n']),
        but(S.limit, ["    recent = [", "    good = check()\n    recent = ["], ["if check():", "if good:"]),
      ],
      hints: [
        "Start with the failures that still count: a list of the times t of this account for which now - t < WINDOW.",
        "failures.get(email, []) gives an empty list for an account that never failed.",
        "The order: too many recent failures → \"wait\". Then check() once. Right → empty the list of this account. Wrong → the recent ones, and now.",
      ],
      docs: [["By account, and not only by address", "A stranger can come from a thousand machines. Counting by account sees all their tries. Many shops count both."], ["The other side", "Anybody can make Ada wait, by failing in her place. This is why the wait is short, and why the link “I forgot my password” must still work."], ["429", "On a network, the status “429 Too Many Requests” says: wait before you ask again."]],
      takeaway: "Count what failed, for a short time, for each account. The same idea protects a form, a search, or an API that you pay for.",
      objectives: { test_time_passes: "python.lists.write" },
    }),
    step({
      id: "py9.srv-session",
      title: "Still signed in, on a phone that was lost",
      concepts: ["web-backends", "dictionaries"],
      goal: "End a visit after a time, and close all the visits of a person.",
      instructions: [
        "After the sign-in, the browser shows its token with each request. Whoever holds the token is this person: if a phone is lost, the visit must not stay open for ever. The server decides when it ends, as a page can be changed by its visitor.",
        "sessions holds, for each token, the email, the time of the sign-in (start) and the time of the last request (seen), in seconds.",
        "Write who(sessions, token, now). An unknown token gives None. If the last request is IDLE seconds old or more, or the sign-in LONGEST seconds old or more, remove the session and return None. Otherwise write now in seen, and return the email.",
        "Write close_all(sessions, email, keep=None), for a lost phone or a new password. Remove all the sessions of this person, except the token keep when it is given. Return how many you removed.",
      ],
      starter: `IDLE = 1800      # seconds without any request: 30 minutes
LONGEST = 28800  # seconds since the sign-in: 8 hours


def who(sessions, token, now):
    ...


def close_all(sessions, email, keep=None):
    ...
${SESSION_END}`,
      solution: S.session,
      tests: tests(`
def _one(email="ada", start=0, seen=0):
    return {"email": email, "start": start, "seen": seen}

def _who(sessions, token, now, want, what):
    got = who(sessions, token, now)
    assert got == want, f"{what}: {want!r} is expected. Yours: {got!r}."

def _close(sessions, want, *args):
    try:
        got = close_all(sessions, *args)
    except RuntimeError as e:
        raise AssertionError(f"{e}. Do not remove from a dictionary while you go through it: first make the list of the tokens to close.")
    assert got == want, f"close_all must return how many sessions it removed: {want}. Yours: {got!r}."

def test_known():
    """A recent request gives the email, and its time is written."""
    sessions = {"t1": _one(), "t2": _one("emil")}
    _who(sessions, "t2", 100, "emil", "The token t2 at 100 s")
    assert sessions == {"t1": _one(), "t2": _one("emil", 0, 100)}, f"Only seen changes, and only for this token. Yours: {sessions!r}."

def test_unknown():
    """A token that nobody has."""
    sessions = {"t1": _one()}
    _who(sessions, "t9", 10, None, "An unknown token")
    assert sessions == {"t1": _one()}, "An unknown token must change nothing."

def test_silence():
    """30 minutes without a request end the visit, and 29:59 do not."""
    sessions = {"t1": _one(), "t2": _one("emil")}
    _who(sessions, "t1", 1799, "ada", "1,799 s after the last request")
    _who(sessions, "t1", 3598, "ada", "1,799 s after the new last request")
    _who(sessions, "t2", 1800, None, "1,800 s after the last request")
    assert "t2" not in sessions, "A session that is over must be removed from sessions."
    _who(sessions, "t2", 1801, None, "The same token, one second later")

def test_longest():
    """After 8 hours, even somebody who never stops must sign in again."""
    sessions = {"t1": _one("ada", 0, 28700), "t2": _one("emil", 1, 28700)}
    _who(sessions, "t1", 28800, None, "8 hours after the sign-in")
    assert "t1" not in sessions, "A session that is over must be removed from sessions."
    _who(sessions, "t2", 28800, "emil", "One second less than 8 hours after the sign-in")

def test_close_all():
    """All the sessions of one person, and nobody else's."""
    sessions = {"a": _one(), "b": _one("emil"), "c": _one(), "d": _one()}
    _close(sessions, 3, "ada")
    assert list(sessions) == ["b"], f"Only the session of emil must be left. Yours: {list(sessions)!r}."
    _close(sessions, 0, "ada")

def test_keep():
    """The session of the person who asks stays open."""
    sessions = {"a": _one(), "b": _one("emil"), "c": _one()}
    _close(sessions, 1, "ada", "c")
    assert sorted(sessions) == ["b", "c"], f"c must stay for ada, and b for emil. Yours: {sorted(sessions)!r}."

def test_new_data():
    """Another day, different at every test run."""
    r = _random.Random(SEED)
    sessions = {f"t{k}": _one(r.choice(["ada", "emil", "noor"]), r.randint(0, 900), 900) for k in range(9)}
    mine = {t: dict(s) for t, s in sessions.items()}
    now = 900
    for _ in range(40):
        now += r.choice([5, 300, 900])
        t = f"t{r.randrange(9)}"
        s = mine.get(t)
        want = s["email"] if s and s["seen"] > now - 1800 and s["start"] > now - 28800 else None
        _who(sessions, t, now, want, f"{t} at {now} s")
        if want:
            s["seen"] = now
        else:
            mine.pop(t, None)
        assert sessions == mine, f"After {t} at {now} s, these sessions are expected: {mine!r}. Yours: {sessions!r}."
    kept = r.choice(["t0", "t1", None])
    gone = [t for t, s in mine.items() if s["email"] == "ada" and t != kept]
    _close(sessions, len(gone), "ada", kept)
    assert sorted(sessions) == sorted(set(mine) - set(gone)), f"Wrong sessions left after close_all: {sorted(sessions)!r}."`),
      wrong: [
        but(S.session, ['now - session["seen"] >= IDLE', 'now - session["seen"] > IDLE']),
        but(S.session, [' or now - session["start"] >= LONGEST', ""]),
        but(S.session, ['now - session["start"] >= LONGEST', 'now - session["start"] > LONGEST']),
        but(S.session, ['    session["seen"] = now\n', ""]),
        but(S.session, ["        del sessions[token]\n        return None\n", "        return None\n"]),
        but(S.session, ["    if session is None:\n        return None\n", ""]),
        but(S.session, [" and t != keep", ""]),
        but(S.session, ['sessions[t]["email"] == email and t != keep', "t != keep"]),
        but(S.session, ["    closed = [t for t in sessions if sessions[t][\"email\"] == email and t != keep]\n    for token in closed:\n        del sessions[token]\n    return len(closed)", "    n = 0\n    for t in sessions:\n        if sessions[t][\"email\"] == email and t != keep:\n            del sessions[t]\n            n += 1\n    return n"]),
        but(S.session, ["return len(closed)", "return closed"]),
      ],
      hints: [
        "sessions.get(token) gives None for an unknown token. Then look at the two times: now − seen, and now − start.",
        "Write the new time in seen only when the session is still good. A visit that is over is removed: del sessions[token].",
        "In close_all, first make a list of the tokens to remove, then go through this list. Python refuses a dictionary that shrinks while you read it.",
      ],
      docs: [["How long?", "The more there is to steal, the shorter. OWASP names 2 to 5 minutes without a request for a bank, and 15 to 30 for a site with less risk."], ["Signing out", "The button must remove the session on the server too. If only the browser forgets its token, a copy of the token still works."], ["A new password", "Close the other sessions when the password changes: it often changes because somebody else was in."]],
      takeaway: "A visit needs an end that the server decides: after a silence, after a day of work, and as soon as the person asks for it.",
      objectives: { test_close_all: "python.dictionaries.write" },
    }),
    {
      id: "py9.srv-cookie",
      version: 1,
      kind: "questions",
      mobile: ["py-http-1"],
      title: "The page about cats that cancels orders",
      concepts: ["web-backends"],
      goal: "See what another site can do with the browser of your customer, and close the doors one by one.",
      instructions: [
        "The shop gives the token to the browser in a cookie: a short text that the browser then sends by itself with each request to the shop. This is handy, and it is also the danger: the request may start from the page of somebody else.",
        "Ada is signed in at the shop. In another tab, she opens a page about cats, made by a stranger. Suppose that her browser sends the cookie whenever it is allowed to. Read, then answer.",
      ],
      code: `The answer of the shop, after the sign-in
  Set-Cookie: session=Zk3...; Path=/; Secure; SameSite=None

What the shop can do
  GET   /orders                the orders of the person signed in
  GET   /orders/1042/cancel    cancels the order
  POST  /address               changes the address of delivery

The page about cats, on cats.example
  <img src="https://shop.example/orders/1042/cancel">
  <form action="https://shop.example/address" method="post">
    <input name="address" value="9 Thief Road">
  </form>
  ... and a script that sends the form as soon as the page opens`,
      questions: [
        { id: "q_image", prompt: "Ada only looks at the cats. What happens to her order 1042?", options: ["Nothing: she did not click on anything in the shop", "Nothing: an image can only bring back a picture", "It is cancelled: the browser asks for the address, with her cookie", "It is shown on the page about cats, with her name"], answer: 2, explain: "To show an image, the browser asks for its address. The shop sees a good cookie, and cancels. This is called CSRF: a request made in the name of the visitor, from another site.", skill: SKILL + "read" },
        { id: "q_get", prompt: "What is wrong with GET /orders/1042/cancel, even without the cats?", options: ["The number of the order can be read in the address", "GET must only read: a link or an image is enough to call it", "A cancellation should answer 404 when it has worked", "The address is too long to be typed on a phone"], answer: 1, explain: "Browsers, search engines and previews of messages open links without asking. What changes something goes through POST, PUT, PATCH or DELETE.", skill: SKILL + "read" },
        { id: "q_same", prompt: "The cookie becomes SameSite=Lax. What changes for the form of the stranger?", options: ["It arrives at the shop without the cookie: nobody is signed in", "It no longer leaves the page about cats", "Ada must type her password before it is sent", "It is still accepted, but written in the journal"], answer: 0, explain: "With Lax, the cookie does not travel with a form sent by another site. It still travels when Ada follows a simple link to the shop: one more reason to change nothing with GET.", skill: SKILL + "read" },
        { id: "q_token", prompt: "The shop also puts a secret text in its own forms, new for each visit, and checks it. Why does it stop the stranger?", options: ["The secret text makes the form too long to be copied", "The stranger's page can neither read this text nor guess it", "The browser refuses to send two secrets at the same time", "It hides the address of the shop from other sites"], answer: 1, explain: "It is a CSRF token. Most frameworks have one: check that it is on. Use it with SameSite, and not in its place.", skill: SKILL + "read" },
        { id: "q_http", prompt: "You add HttpOnly to the cookie. What does it protect against?", options: ["A stranger who listens to the network between Ada and the shop", "Another site that sends a form in her name", "Somebody who guesses her password after many tries", "A bad script in a page of the shop that wants to copy the token"], answer: 3, explain: "HttpOnly hides the cookie from the scripts of the page. This is also why a token does not go in localStorage, which every script of the page can read. Secure is the one for the network.", skill: SKILL + "read" },
        { id: "q_cors", prompt: "A script on cats.example asks for GET /orders with fetch. The answers of the shop say nothing about other sites. What does the script get?", options: ["The orders of Ada, as she is signed in", "The orders, but without her address", "An error: the browser does not let it read the answer", "The password of Ada, but in a form that cannot be read"], answer: 2, explain: "A page may not read the answers of another site, unless that site allows it with the header Access-Control-Allow-Origin. These rules are called CORS. They protect what is read: they do not stop every request from leaving.", skill: SKILL + "read" },
      ],
      hints: ["The browser adds the cookie by itself. Ask who started the request, and not who is signed in.", "Reading and changing are two different dangers.", "Each word of the cookie closes one door: Secure for the network, HttpOnly for scripts, SameSite for other sites."],
      docs: [["A good start", "Set-Cookie: session=…; Path=/; Secure; HttpOnly; SameSite=Lax. Then a CSRF token in the forms, and no change with GET."], ["Do browsers not do it alone?", "Some already refuse such cookies by default, and not all in the same way. Write your choice in the cookie."]],
      takeaway: "A good cookie says who is signed in. It does not say who wanted the request. Check both.",
    },
    ...CHANGE_STEPS,
    {
      id: "py9.srv-online",
      version: 1,
      kind: "questions",
      mobile: ["py-http-1"],
      title: "The site goes online",
      concepts: ["web-backends"],
      goal: "Follow a page from the address that people type to the server, and say which step fails.",
      instructions: [
        "People type a name. The DNS, a directory of the whole internet, gives the number of the machine for this name. The browser goes there, checks its certificate, then asks for the page. Putting a new version of the site on this machine is called deploying.",
        "The shop has just moved to a new machine and deployed version 41. Read what the team sees, then answer.",
      ],
      code: `10:00  DNS of the shop
       shop.example        ->  203.0.113.7   may be kept for 3600 s
       www.shop.example    ->  (nothing)
       before today, shop.example was 198.51.100.20

10:01  certificate of shop.example: valid until 3 January

10:02  version 41 online (version 40 is kept)
10:03  GET  /lamps/pier     200
10:03  GET  /lamps/quay     200
10:04  POST /orders         500   KeyError: 'MAIL_KEY'
10:05  POST /orders         500   KeyError: 'MAIL_KEY'
10:06  GET  /desks/tide     200`,
      questions: [
        { id: "q_www", prompt: "Some people type www.shop.example, and the browser says that it cannot find the site. Which step fails?", options: ["The server refuses them", "The DNS has no line for this name", "The certificate is too old", "Version 41 has a mistake"], answer: 1, explain: "Without a number, the browser does not know where to go: nothing arrives in the journal of the server. Add a line for www, and a redirect to the main name.", skill: SKILL + "read" },
        { id: "q_old", prompt: "At 10:20, a customer still sees the old site. What is the most likely reason?", options: ["Their DNS still gives the old number, for up to one hour", "Version 41 was not deployed", "The phone keeps the old pictures until the customer clears its memory", "The new machine is too slow"], answer: 0, explain: "Answers of the DNS are kept for the time written next to them: here 3600 seconds. So keep the old machine on for a while after a move.", skill: SKILL + "read" },
        { id: "q_first", prompt: "Nobody can order since 10:04. What do you do first?", options: ["Look for the mistake, however long it takes", "Write to all the customers", "Restart the machine until it works", "Put version 40 back online"], answer: 3, explain: "Customers come first. This is why the last version is kept. Then look for the cause calmly, and check that orders work again.", skill: SKILL + "read" },
        { id: "q_key", prompt: "The same version works on the computer of the developer. What is different?", options: ["The computer has a newer Python", "On a computer, the orders are never really sent to the shop, so nothing fails", "The setting MAIL_KEY exists there, and not on the new machine", "The code changed on the way"], answer: 2, explain: "Secrets are not in the code: each machine receives them on its own. Keep a list of their names, and let the program stop at the start when one is missing.", skill: SKILL + "read" },
        { id: "q_day", prompt: "What happens on 4 January if nobody does anything?", options: ["The site stays online, but it can no longer be found in the results of search engines", "Browsers show a warning before the site, and most people leave", "The site becomes slower", "Nothing, if the DNS is right"], answer: 1, explain: "The certificate is over. Most hosts renew it on their own: check that it is on, and ask for a message two weeks before the end.", skill: SKILL + "read" },
        { id: "q_lock", prompt: "The address starts with https. What does it tell the customer?", options: ["The shop is honest", "The server has no security problem", "The shop never keeps the card number after the payment", "Nobody on the way can read or change what is sent"], answer: 3, explain: "It protects the road, and says that the machine belongs to this name. A false shop can have it too, and the server can still be badly written.", skill: SKILL + "read" },
      ],
      hints: ["Follow the order: name, number, certificate, request, code. Ask how far the visitor went.", "A line in the journal means that the visitor reached the server.", "When something breaks just after a change, go back to before the change first."],
      docs: [["After each deployment", "Do the most important thing yourself: here, one real order. A page that answers 200 does not say that people can buy."]],
      takeaway: "Name, certificate, server, code, settings: find the step that fails before you repair. And always keep a way back.",
    },
    ...PROJECT_STEPS,
    {
      id: "py9.srv-trust",
      version: 1,
      kind: "questions",
      mobile: ["py-http-1"],
      title: "Which part can be trusted?",
      concepts: ["web-backends"],
      goal: "Say where each check belongs, before you publish a page that an assistant wrote.",
      instructions: ["An assistant wrote this server for the shop. It works in the demonstration. Read it as a stranger would, then answer."],
      code: `def update_price(user, body):
    # the button is hidden for customers
    data = json.loads(body)
    PRODUCTS[data["product"]]["price"] = data["price"]
    return 200, "saved"


def refund(user, body):
    data = json.loads(body)
    order = ORDERS[data["order"]]
    if order["customer"] == user:
        send_money(user, data["amount"])
        return 200, "sent"
    return 404, "no such order"


def delete_review(user, body):
    try:
        remove(json.loads(body)["review"])
    except Exception:
        pass
    return 200, "deleted"`,
      questions: [
        { id: "q_hidden", prompt: "Who can change a price with update_price?", options: ["Only the employees, as the button is hidden", "Anybody who writes to this address", "Nobody, because the prices are on the server", "Only people who are signed in"], answer: 1, explain: "Hiding a button changes the page, and not the server. The function receives user and never looks at it: it must check the right of this person first.", skill: SKILL + "read" },
        { id: "q_refund", prompt: "refund checks the customer. What can Ada still do?", options: ["Get the money of an order made by Emil", "Read the address where Emil receives parcels", "Ask for a refund of €5,000 on an order of €60", "Nothing: the customer is checked, and that is enough"], answer: 2, explain: "The amount comes from the message. The server must calculate it from the order, and remember that this order was already refunded.", skill: SKILL + "read" },
        { id: "q_silent", prompt: "The review does not exist, and delete_review answers 200, “deleted”. Why is it a problem?", options: ["The page says that it worked, and the review may still be there", "A deletion that worked must always answer 404, and never 200", "200 may only be used for reading, and not for a deletion", "The server will stop at the next request about this review"], answer: 0, explain: "except Exception: pass hides every error, even a broken database. The person believes the answer, and nobody is told.", skill: SKILL + "read" },
        { id: "q_first", prompt: "You have ten minutes before the site opens. What do you do first?", options: ["Write clearer names for the functions", "Add comments to explain each check that is missing", "Test the site again with your own account", "Close update_price to customers, on the server"], answer: 3, explain: "One request can set every price to €0. Your own account proves only the normal case: the danger comes from requests that your page never sends.", skill: SKILL + "read" },
      ],
      hints: ["For each function, look for the line that uses user. Is there one?", "For each value of data, ask: what if a stranger chose it?", "Which mistake can cost the most, in the least time?"],
      docs: [["Three questions for each address", "Who asks? Do they have the right, for this very object? Which values come from them, and which ones must I calculate?"]],
      takeaway: "A demonstration shows that the right request works. Security is about all the others: read the code with the eyes of a stranger.",
    },
  ],
};
