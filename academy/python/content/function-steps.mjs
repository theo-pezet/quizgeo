// Going further with functions: a function given to another one, results produced
// one at a time, a function around a function, one rule in one place. It is also
// what assistants write most, so it must be readable. Standard library only.
import { but, tests } from "./web-steps.mjs";

const step = (e) => ({ version: 1, kind: "function", mobile: ["py-advanced-1"], concepts: ["advanced-functions", "functions"], skill: "python.advanced-functions.write", ...e });

const S = {
  key: `def top(products, by, n):
    return sorted(products, key=by, reverse=True)[:n]


def revenue(product):
    return product["price"] * product["sold"]


products = [
    {"name": "Oak lamp", "price": 24, "sold": 40, "returned": 6},
    {"name": "Pine desk", "price": 90, "sold": 15, "returned": 0},
    {"name": "Oak box", "price": 12, "sold": 70, "returned": 1},
]
for p in top(products, revenue, 2):
    print("revenue:", p["name"], revenue(p))
for p in top(products, lambda p: p["returned"] / p["sold"], 1):
    print("most often returned:", p["name"])
`,
  lazy: `def large_orders(lines, limit):
    for line in lines:
        number, amount = line.strip().split(";")
        if float(amount) >= limit:
            yield number, float(amount)


lines = ["1042;60\\n", "1043;24\\n", "1044;310.50\\n", "1045;95\\n"]
for number, amount in large_orders(lines, 90):
    print(number, amount)

first = next(large_orders(lines, 90))
print("the first one only:", first)
`,
  wrap: `def remember(function):
    known = {}

    def wrapper(value):
        if value not in known:
            known[value] = function(value)
        return known[value]

    return wrapper


@remember
def delivery_days(country):
    print("   … a slow question about", country)
    return {"FR": 2, "DE": 4}.get(country, 9)


print(delivery_days("FR"))
print(delivery_days("FR"))
print(delivery_days("ES"))
`,
  once: `FREE_FROM = 50
MEMBER_PART = 0.9


def to_pay(total, member):
    if member:
        total = total * MEMBER_PART
    delivery = 0 if total >= FREE_FROM else 5
    return round(total + delivery, 2)


def basket_line(total, member):
    return f"To pay: €{to_pay(total, member):.2f}"


def letter(name, total, member):
    return f"Hello {name}, we have received your payment of €{to_pay(total, member):.2f}."


def invoice(number, total, member):
    return {"number": number, "amount": to_pay(total, member)}


print(basket_line(52, True))
print(letter("Ada", 52, True))
print(invoice(1042, 52, True))
`,
  fast: `def with_names(orders, customers):
    names = {}
    for c in customers:
        names[c["id"]] = c["name"]
    result = []
    for order in orders:
        result.append((order["number"], names.get(order["customer"], "?")))
    return result


customers = [{"id": 7, "name": "Ada"}, {"id": 9, "name": "Noor"}]
orders = [{"number": 1042, "customer": 9}, {"number": 1043, "customer": 3}, {"number": 1044, "customer": 9}]
print(with_names(orders, customers))
`,
  half: `def first_from(days, day):
    low, high = 0, len(days)
    while low < high:
        middle = (low + high) // 2
        if days[middle] < day:
            low = middle + 1
        else:
            high = middle
    return low


days = ["2026-03-01", "2026-03-01", "2026-03-04", "2026-03-09"]
print(first_from(days, "2026-03-04"))
print(first_from(days, "2026-03-05"))
print(first_from(days, "2026-04-01"))
`,
  tree: `def count_all(category):
    total = category["products"]
    for child in category["inside"]:
        total += count_all(child)
    return total


def path_to(category, name):
    if category["name"] == name:
        return [name]
    for child in category["inside"]:
        path = path_to(child, name)
        if path is not None:
            return [category["name"]] + path
    return None


shop = {"name": "Shop", "products": 0, "inside": [
    {"name": "Lamps", "products": 2, "inside": [
        {"name": "Desk lamps", "products": 5, "inside": []},
        {"name": "Floor lamps", "products": 3, "inside": []},
    ]},
    {"name": "Desks", "products": 4, "inside": []},
]}
print(count_all(shop))
print(path_to(shop, "Floor lamps"))
print(path_to(shop, "Chairs"))
`,
};

export const FUNCTION_STEPS = {
  id: "functions-further",
  title: "Going further with functions",
  summary: "Give a function to another one, produce results one at a time, put a function around another, keep each rule in one place, and make a slow program fast.",
  recap: "On mobile: Advanced functions, idiomatic Python; Writing clean code. Here: you write them, on the data of a small shop. An assistant uses these forms often: you will be able to read them.",
  exercises: [
    step({
      id: "py9.fn-key",
      title: "Sort by what you choose",
      concepts: ["advanced-functions", "lists"],
      goal: "Give a function to another function, like any other value.",
      instructions: [
        "“The best products” means nothing alone: best for revenue, for the number sold, for few returns? One function can serve all three, if you tell it how to measure.",
        "The name of a function without brackets, revenue, is the function itself. revenue(p) calls it. So you can give revenue to top, and top will call it.",
        "Write top(products, by, n): the n products with the largest by(product), the largest first. If two are equal, they keep the order of the list. The list received does not change.",
        "lambda p: p[\"sold\"] is a function without a name, in one line. It is handy when it is used only once.",
      ],
      starter: S.key.replace("    return sorted(products, key=by, reverse=True)[:n]", "    ..."),
      solution: S.key,
      tests: tests(`
SHOP = [{"name": "Oak lamp", "price": 24, "sold": 40}, {"name": "Pine desk", "price": 90, "sold": 15}, {"name": "Oak box", "price": 12, "sold": 70}]

def _names(got):
    if got is None or got is ...:
        raise AssertionError("Your function gives nothing back. Is the return missing?")
    assert isinstance(got, list), f"A list of products is expected. Yours is: {got!r}."
    return [p["name"] if isinstance(p, dict) else p for p in got]

def test_by_revenue():
    """By revenue: the desk (1350), then the lamp (960)."""
    _expect(_names(top(SHOP, lambda p: p["price"] * p["sold"], 2)), ["Pine desk", "Oak lamp"], "The names are")

def test_by_sold():
    """By number sold: the same function gives another order."""
    _expect(_names(top(SHOP, lambda p: p["sold"], 3)), ["Oak box", "Oak lamp", "Pine desk"], "The names are")

def test_equal():
    """Two equal products keep the order of the list."""
    _expect(_names(top(SHOP, lambda p: 1, 2)), ["Oak lamp", "Pine desk"], "The names are")

def test_list_unchanged():
    """The list received stays as it was. Asking for more than there is gives them all."""
    shop = [dict(p) for p in SHOP]
    _expect(len(_names(top(shop, lambda p: p["sold"], 10))), 3, "The number of products is")
    _expect(shop, SHOP, "The list received is now")

def test_new_data():
    """Other products and another measure, different at every test run."""
    r = _random.Random(SEED)
    shop = [{"name": f"Product {n}", "stock": s} for n, s in enumerate(r.sample(range(100), 7))]
    middle = r.randint(20, 80)
    want = sorted(shop, key=lambda p: -abs(p["stock"] - middle))[:3]
    got = top(shop, lambda p: abs(p["stock"] - middle), 3)
    _expect(_names(got), _names(want), "The names are")`),
      wrong: [
        but(S.key, ["key=by, reverse=True", "key=by"]),
        but(S.key, ["key=by, reverse=True", 'key=lambda p: p["price"] * p["sold"], reverse=True']),
        but(S.key, ["    return sorted(products, key=by, reverse=True)[:n]", "    products.sort(key=by, reverse=True)\n    return products[:n]"]),
        but(S.key, ["    return sorted(products, key=by, reverse=True)[:n]", "    return sorted(products, key=by)[::-1][:n]"]),
        but(S.key, ["[:n]", ""]),
      ],
      hints: [
        "sorted has the same idea: sorted(products, key=by) calls by for each product to know how to sort.",
        "Largest first: reverse=True. The first n: [:n].",
        "In one line: return sorted(products, key=by, reverse=True)[:n]",
      ],
      docs: [["revenue or revenue(p)?", "revenue: the function, to give or to keep. revenue(p): the result of the call, a number."], ["reverse=True", "Keeps equal products in their order. Sorting, then turning the list around with [::-1], would turn them around too."]],
      takeaway: "When only one small part changes from one use to the next, make this part a parameter, even when it is a function.",
      objectives: { test_list_unchanged: "python.lists.write" },
    }),
    step({
      id: "py9.fn-yield",
      title: "One at a time",
      concepts: ["advanced-functions", "loops"],
      goal: "Read a list that is too long for the memory, with yield.",
      instructions: [
        "Ten years of orders are in one file. Building the list of all the large ones would fill the memory, only to look at the first three.",
        "A function with yield gives one result, waits, and goes on when the next one is asked for. It is called a generator. You use it with for, or with next(…) for one result.",
        "Write large_orders(lines, limit). Each line looks like \"1042;60\". Give, one at a time, the number (a text) and the amount (a float) of the orders of limit or more.",
        "Do not build a list, and read a line only when it is needed.",
      ],
      starter: S.lazy.replace(/    for line in lines:\n[\s\S]*?float\(amount\)\n/, "    ...\n").replace("first = next(large_orders(lines, 90))\nprint(\"the first one only:\", first)\n", "# When it works, it shows <generator …>: nothing has run yet. Ask for the results:\n# for number, amount in large_orders(lines, 90):\n#     print(number, amount)\n").replace("for number, amount in large_orders(lines, 90):\n    print(number, amount)", "print(large_orders(lines, 90))"),
      solution: S.lazy,
      tests: tests(`
def _run(lines, limit, n=None):
    got = large_orders(lines, limit)
    assert got is not None and got is not ..., "Your function gives nothing back. Is there a yield in it?"
    assert hasattr(got, "__next__"), f"Your function gives {'a list' if isinstance(got, list) else repr(got)}. Use yield, and no list: the results must come one at a time."
    out = []
    for x in got:
        out.append(tuple(x) if isinstance(x, (list, tuple)) else x)
        if n and len(out) == n:
            break
    return out

def test_example():
    """€90 or more: 1044 and 1045."""
    _expect(_run(["1042;60\\n", "1043;24\\n", "1044;310.50\\n", "1045;95\\n"], 90), [("1044", 310.5), ("1045", 95.0)], "The results are")

def test_edge():
    """Exactly the limit is kept."""
    _expect(_run(["1;50", "2;49.99"], 50), [("1", 50.0)], "The results are")

def test_nothing():
    """No large order, or no line: no result, and no error."""
    _expect(_run(["1;5"], 50), [], "The results are")
    _expect(_run([], 50), [], "The results are")

def test_no_more_than_needed():
    """For two results, it reads only the lines up to the second one."""
    read = []
    def endless():
        n = 0
        while n < 500:
            n += 1
            read.append(n)
            yield f"{n};{100 if n % 10 == 0 else 5}\\n"
    _expect(_run(endless(), 50, 2), [("10", 100.0), ("20", 100.0)], "The two results are")
    assert len(read) <= 21, f"{len(read)} lines were read for two results: 20 are enough. Give each result as soon as it is found, inside the loop."

def test_new_data():
    """Other lines, different at every test run."""
    r = _random.Random(SEED)
    rows = [(str(1000 + n), r.randint(100, 9999) / 100) for n in range(20)]
    limit = r.randint(20, 80)
    _expect(_run([f"{n};{a}\\n" for n, a in rows], limit), [(n, a) for n, a in rows if a >= limit], "The results are")`),
      wrong: [
        but(S.lazy, ["def large_orders(lines, limit):\n", "def large_orders(lines, limit):\n    found = []\n"], ["yield number, float(amount)", "found.append((number, float(amount)))\n    return found"]),
        but(S.lazy, ["def large_orders(lines, limit):\n", "def large_orders(lines, limit):\n    found = []\n"], ["yield number, float(amount)", "found.append((number, float(amount)))\n    yield from found"]),
        but(S.lazy, [">= limit", "> limit"]),
        but(S.lazy, ["yield number, float(amount)", "yield number, amount"]),
        but(S.lazy, ["            yield number, float(amount)", "            yield number, float(amount)\n            return"]),
      ],
      hints: [
        "Write the loop as if you wanted to print each large order. Then replace print(…) by yield.",
        "line.strip().split(\";\") gives two texts: the number and the amount.",
        "The last line, inside the if: yield number, float(amount).",
      ],
      docs: [["Printing it shows <generator …>", "Nothing has run yet: the function waits for the first question. Use for, or list(…) if you are sure that it is short."], ["Once only", "A generator is used up after one loop. Call the function again to start from the beginning."]],
      takeaway: "return gives everything at the end. yield gives each result as soon as it is ready, and does no more work than you ask for.",
      objectives: { test_edge: "python.conditionals.write" },
    }),
    step({
      id: "py9.fn-wrap",
      title: "The line that starts with @",
      concepts: ["advanced-functions", "dictionaries"],
      goal: "Write a function that adds something to another one, without changing it.",
      instructions: [
        "You will meet lines such as @app.get(\"/products\") or @cache just above a function. They are decorators: they take the function below and replace it by a new one, which does a little more.",
        "delivery_days asks a slow service. Write remember(function): it returns a new function, which keeps each answer and does not ask the same question twice.",
        "Inside remember: a dictionary known, then a function wrapper(value). If value is not in known, call function(value) and keep the result. In all cases, return the kept result. On its last line, remember returns wrapper, without brackets.",
        "Each decorated function has its own dictionary. An answer of None or 0 is an answer too: it must be kept.",
      ],
      starter: S.wrap.replace(/    known = \{\}[\s\S]*?    return wrapper\n/, "    known = {}\n\n    def wrapper(value):\n        ...\n\n    return wrapper\n"),
      solution: S.wrap,
      tests: tests(`
def _spy(answer):
    asked = []
    def slow(value):
        asked.append(value)
        return answer(value)
    return slow, asked

def _wrapped(function):
    new = remember(function)
    assert callable(new), f"remember must return a function: return wrapper, without brackets. Yours returns {new!r}."
    return new

def test_same_answer():
    """The new function gives the same answers as the first one."""
    slow, asked = _spy(lambda c: len(c) * 2)
    quick = _wrapped(slow)
    _expect([quick("FR"), quick("Spain"), quick("FR")], [4, 10, 4], "The answers are")

def test_asked_once():
    """FR three times and DE once: two questions to the slow function."""
    slow, asked = _spy(str.lower)
    quick = _wrapped(slow)
    for c in ["FR", "FR", "DE", "FR"]:
        quick(c)
    _expect(asked, ["FR", "DE"], "The slow function was asked for")

def test_not_before():
    """Decorating a function does not call it."""
    slow, asked = _spy(str.lower)
    _wrapped(slow)
    _expect(asked, [], "The slow function was asked for")

def test_nothing_is_an_answer():
    """None and 0 are kept like the other answers."""
    for nothing in (None, 0):
        slow, asked = _spy(lambda v: nothing)
        quick = _wrapped(slow)
        _expect([quick("XX"), quick("XX")] == [nothing, nothing], True, f"When the answer is {nothing}, getting it twice gives")
        _expect(len(asked), 1, f"When the answer is {nothing}, the number of questions is")

def test_two_functions():
    """Two decorated functions do not mix their answers."""
    a, b = _wrapped(lambda v: v + 1), _wrapped(lambda v: v * 100)
    _expect([a(3), b(3), a(3), b(3)], [4, 300, 4, 300], "The answers of the two functions are")

def test_new_data():
    """Other questions, different at every test run."""
    r = _random.Random(SEED)
    slow, asked = _spy(lambda v: v * v)
    quick = _wrapped(slow)
    values = [r.randint(1, 8) for _ in range(20)]
    _expect([quick(v) for v in values], [v * v for v in values], "The answers are")
    _expect(sorted(asked), sorted(set(values)), "The slow function was asked for")`),
      wrong: [
        but(S.wrap, ["        if value not in known:\n            known[value] = function(value)\n", "        known[value] = function(value)\n"]),
        but(S.wrap, ["if value not in known:", "if not known.get(value):"]),
        but(S.wrap, ["def remember(function):\n    known = {}\n", "known = {}\n\n\ndef remember(function):\n"]),
        but(S.wrap, ["if value not in known:", "if not known:"], ["return known[value]", "return known.get(value)"]),
        but(S.wrap, ["            known[value] = function(value)\n        return known[value]", "            known[value] = function(value)\n            return known[value]"]),
      ],
      hints: [
        "wrapper can use known and function, because it was written inside remember.",
        "if value not in known: known[value] = function(value). Then, outside the if: return known[value].",
        "Do not test the answer itself: None and 0 look like “nothing”. Test if the question is in known.",
      ],
      docs: [["@remember", "The same as writing delivery_days = remember(delivery_days) under the function."], ["Ready-made", "from functools import cache does this. Like every cache, it can keep an answer that is out of date."]],
      takeaway: "A decorator puts a function around another. When you read one, ask what happens before, after, or instead of the call.",
      objectives: { test_asked_once: "python.dictionaries.write" },
    }),
    step({
      id: "py9.fn-once",
      title: "Repair: three amounts for one order",
      concepts: ["code-quality", "functions"],
      skill: "python.code-quality.debug",
      goal: "Find a rule that was copied three times, and put it in one place.",
      instructions: [
        "Ada is a member: 10% less. She orders for €52. The basket says one amount, the letter another, and the invoice a third one. The same rule was written three times, and corrected in some of the copies only.",
        "The right rule: a member pays 90% of the total. Then the delivery costs €5, or nothing from €50, counted on what is left after the reduction. Round to the cent.",
        "Write to_pay(total, member) with this rule, using FREE_FROM and MEMBER_PART. Then make the three functions call it. Their texts do not change.",
      ],
      starter: `FREE_FROM = 50
MEMBER_PART = 0.9


def to_pay(total, member):
    ...


def basket_line(total, member):
    if member:
        total = total * 0.9
    if total < 50:
        total = total + 5
    return f"To pay: €{total:.2f}"


def letter(name, total, member):
    amount = total if total >= 50 else total + 5
    if member:
        amount = amount * 0.9
    return f"Hello {name}, we have received your payment of €{amount:.2f}."


def invoice(number, total, member):
    if member:
        total = total * 0.95
    delivery = 5
    if total > 50:
        delivery = 0
    return {"number": number, "amount": round(total + delivery, 2)}


print(basket_line(52, True))
print(letter("Ada", 52, True))
print(invoice(1042, 52, True))
`,
      solution: S.once,
      tests: tests(`
def _near(got, want, what):
    assert isinstance(got, (int, float)), f"{what}: a number is expected. Yours: {got!r}."
    assert abs(got - want) < 0.0001, f"{what}: {want:.2f} is expected. Yours: {got}."

def test_rule():
    """The rule itself: member or not, below and above €50, rounded to the cent."""
    for total, member, want in [(52, True, 51.8), (52, False, 52), (30, False, 35), (30, True, 32), (100, True, 90), (33.33, True, 35)]:
        _near(to_pay(total, member), want, f"to_pay({total}, {member})")

def test_edge():
    """Exactly €50 left to pay: the delivery is free."""
    _near(to_pay(50, False), 50, "to_pay(50, False)")
    _near(to_pay(49.99, False), 54.99, "to_pay(49.99, False)")

def test_same_amount():
    """The basket, the letter and the invoice say the same amount."""
    _expect(basket_line(52, True), "To pay: €51.80", "The basket says")
    _expect(letter("Ada", 52, True), "Hello Ada, we have received your payment of €51.80.", "The letter says")
    _expect(invoice(1042, 52, True), {"number": 1042, "amount": 51.8}, "The invoice says")

def test_one_place():
    """The rule changes in one place: the three texts follow."""
    world = to_pay.__globals__
    old = {k: world[k] for k in ("FREE_FROM", "MEMBER_PART")}
    try:
        world.update(FREE_FROM=80, MEMBER_PART=0.5)
        got = [to_pay(100, True), basket_line(100, True), letter("Ada", 100, True), invoice(1, 100, True)["amount"]]
    finally:
        world.update(old)
    _expect(got, [55, "To pay: €55.00", "Hello Ada, we have received your payment of €55.00.", 55], "With FREE_FROM = 80 and MEMBER_PART = 0.5, a member who orders for €100 gets")

def test_new_data():
    """Other orders, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(8):
        total, member = r.randint(10, 120), r.random() < 0.5
        left = total * 0.9 if member else total
        want = round(left + (0 if left >= 50 else 5), 2)
        _near(to_pay(total, member), want, f"to_pay({total}, {member})")
        _near(invoice(1, total, member)["amount"], want, f"The invoice for {total}, {member}")`),
      wrong: [
        but(S.once, ["total >= FREE_FROM", "total > FREE_FROM"]),
        but(S.once, ["total >= FREE_FROM", "total >= 50"]),
        but(S.once, ["return round(total + delivery, 2)", "return total + delivery"]),
        but(S.once, ["    if member:\n        total = total * MEMBER_PART\n    delivery = 0 if total >= FREE_FROM else 5\n    return round(total + delivery, 2)", "    delivery = 0 if total >= FREE_FROM else 5\n    if member:\n        total = total * MEMBER_PART\n    return round(total + delivery, 2)"]),
        but(S.once, ['"amount": to_pay(total, member)', '"amount": round(total * 0.9 + (0 if total * 0.9 >= 50 else 5), 2) if member else to_pay(total, member)']),
        but(S.once, ['{to_pay(total, member):.2f}"', '{to_pay(total, False):.2f}"']),
      ],
      hints: [
        "Write to_pay first, and try it alone: to_pay(52, True) must give 51.8.",
        "First the reduction, then the delivery, counted on what is left.",
        "Then each of the three functions needs one line: its text or its dictionary, with to_pay(total, member) in it.",
      ],
      docs: [["Is every copy bad?", "Two lines that look the same by chance can stay apart. A rule of the shop, such as a price or a limit, must have one place."], ["A name for a number", "FREE_FROM says what 50 means, and changes everywhere at once."]],
      takeaway: "When a rule is written three times, it will be corrected twice. Give it a name and one place, then call it.",
      objectives: { test_edge: "python.conditionals.write" },
    }),
    step({
      id: "py9.fn-fast",
      title: "Repair: the report that takes all night",
      concepts: ["advanced-functions", "dictionaries"],
      skill: "python.advanced-functions.apply",
      goal: "Find why a program becomes slow when the shop grows, and repair it.",
      instructions: [
        "This program is right. With 100 orders, it ends at once. With 100,000 orders and 100,000 customers, it does not end before the morning.",
        "Count the work. For each order, it reads the list of customers again. Ten times more orders and ten times more customers: a hundred times more work.",
        "Repair with_names(orders, customers). Read the customers once, and keep the names in a dictionary: finding a key takes about the same time in a small dictionary and in a very large one.",
        "The results stay the same: one pair (number, name) for each order, in the order of the orders, and \"?\" when nobody has this id.",
      ],
      starter: S.fast.replace(/    names = \{\}[\s\S]*?    return result\n/, `    result = []
    for order in orders:
        found = "?"
        for c in customers:
            if c["id"] == order["customer"]:
                found = c["name"]
        result.append((order["number"], found))
    return result
`),
      solution: S.fast,
      tests: tests(`
def _pairs(orders, customers):
    got = with_names(orders, customers)
    assert isinstance(got, list), f"A list of pairs is expected. Yours is: {got!r}."
    return [tuple(x) if isinstance(x, list) else x for x in got]

def test_same_results():
    """Two orders of Noor, and one of an unknown customer."""
    people = [{"id": 7, "name": "Ada"}, {"id": 9, "name": "Noor"}]
    orders = [{"number": 1042, "customer": 9}, {"number": 1043, "customer": 3}, {"number": 1044, "customer": 9}]
    _expect(_pairs(orders, people), [(1042, "Noor"), (1043, "?"), (1044, "Noor")], "The pairs are")

def test_empty():
    """No customer, or no order: no error."""
    _expect(_pairs([{"number": 1, "customer": 7}], []), [(1, "?")], "The pairs are")
    _expect(_pairs([], [{"id": 7, "name": "Ada"}]), [], "The pairs are")

def test_reads_once():
    """400 orders, 400 customers: each customer is read a few times, and not 400 times."""
    read = [0]
    def one():
        read[0] += 1
        assert read[0] <= 4000, "With 400 orders and 400 customers, your function has already read the customers' lines more than 4,000 times. Go through the list of customers once, before the loop on the orders."
    class Line(dict):
        def __getitem__(self, key):
            one()
            return dict.__getitem__(self, key)
        def get(self, key, default=None):
            one()
            return dict.get(self, key, default)
    people = [Line(id=n, name=f"Customer {n}") for n in range(400)]
    orders = [{"number": n, "customer": (n * 7) % 400} for n in range(400)]
    _expect(_pairs(orders, people)[:2], [(0, "Customer 0"), (1, "Customer 7")], "The first two pairs are")

def test_new_data():
    """Other orders, different at every test run."""
    r = _random.Random(SEED)
    ids = r.sample(range(1000), 12)
    people = [{"id": i, "name": f"C{i}"} for i in ids[:9]]
    orders = [{"number": 2000 + n, "customer": r.choice(ids)} for n in range(15)]
    want = [(o["number"], f"C{o['customer']}" if o["customer"] in ids[:9] else "?") for o in orders]
    _expect(_pairs(orders, people), want, "The pairs are")`),
      wrong: [
        but(S.fast, ["    names = {}\n    for c in customers:\n        names[c[\"id\"]] = c[\"name\"]\n    result = []\n    for order in orders:\n", "    result = []\n    for order in orders:\n        names = {c[\"id\"]: c[\"name\"] for c in customers}\n"]),
        but(S.fast, ["names.get(order[\"customer\"], \"?\")", "names[order[\"customer\"]]"]),
        but(S.fast, ["names.get(order[\"customer\"], \"?\")", "names.get(order[\"customer\"])"]),
        but(S.fast, ["names[c[\"id\"]] = c[\"name\"]", "names[c[\"name\"]] = c[\"id\"]"]),
      ],
      hints: [
        "A loop inside a loop is not always wrong. Here, the inner one asks the same question of the same list again and again.",
        "Before the loop on the orders, build a dictionary: the id is the key, and the name is the value.",
        "Then, for each order: names.get(order[\"customer\"], \"?\").",
      ],
      docs: [["O(n), O(n²)", "A way to say how the work grows with n lines. O(n): ten times more lines, ten times more work. O(n²): a hundred times more. You will hear “big O”."], ["if x in my_list", "It also reads the list, from the beginning. For many questions, use a set or a dictionary."]],
      takeaway: "Before you ask for a faster computer, count how many times the program reads the same thing.",
      objectives: { test_same_results: "python.dictionaries.write", test_empty: "python.dictionaries.write" },
    }),
    step({
      id: "py9.fn-half",
      title: "Open the book in the middle",
      concepts: ["advanced-functions", "loops"],
      skill: "python.advanced-functions.apply",
      goal: "Find a place in a very long sorted list by looking at a few lines only.",
      instructions: [
        "You look for a name in a paper dictionary. You do not read from page 1: you open it in the middle, and one half is out. This is a binary search. In a million sorted lines, twenty looks are enough.",
        "The days of the orders are sorted, the oldest first. Write first_from(days, day): the position of the first order made on this day or later. If there is none, return len(days).",
        "Keep two positions, low and high: the answer is always between them. Look at the middle. If this day is too early, the answer is after it: low = middle + 1. If not, the answer is here or before: high = middle.",
        "Stop when low and high meet.",
      ],
      starter: S.half.replace(/    while low < high:\n[\s\S]*?high = middle\n/, "    # While low and high have not met: look at the middle, and throw away one half.\n    ...\n"),
      solution: S.half,
      tests: tests(`
from collections.abc import Sequence as _Sequence

class _Days(_Sequence):
    # A list that counts how many of its lines are looked at.
    def __init__(self, days, most):
        self.days, self.most, self.looks = days, most, 0
    def __len__(self):
        return len(self.days)
    def __getitem__(self, at):
        got = self.days[at]
        self.looks += len(got) if isinstance(at, slice) else 1
        if self.looks > self.most:
            raise AssertionError(f"Your function has looked at more than {self.most} of the {len(self.days)} lines. Each look must throw away one half of what is left: does the distance between low and high always become smaller?")
        return got

MARCH = ["2026-03-01", "2026-03-01", "2026-03-04", "2026-03-09"]

def _first(days, day, most=60):
    got = first_from(_Days(days, most), day)
    assert got is not None and got is not ..., "Your function gives nothing back. Is the return missing?"
    return got

def test_found():
    """4 March is at position 2."""
    _expect(_first(MARCH, "2026-03-04"), 2, "The position is")

def test_between():
    """Nothing on 5 March: the next order is at position 3."""
    _expect(_first(MARCH, "2026-03-05"), 3, "The position is")

def test_equal():
    """Two orders on 1 March: the first of them."""
    _expect(_first(MARCH, "2026-03-01"), 0, "The position is")
    _expect(_first(["2026-05-02"] * 9, "2026-05-02"), 0, "With nine orders on the same day, the position is")

def test_ends():
    """Before the first day, after the last one, and an empty list."""
    _expect(_first(MARCH, "2025-12-31"), 0, "Before the first day, the position is")
    _expect(_first(MARCH, "2026-04-01"), 4, "After the last day, the position is")
    _expect(_first([], "2026-04-01"), 0, "In an empty list, the position is")

def test_few_looks():
    """20,000 orders: 30 looks at most."""
    days = [f"{2000 + n // 1000}-{n % 1000:03d}" for n in range(20000)]
    for n in (0, 1, 7777, 19999):
        _expect(_first(days, days[n], 30), n, f"For the line {n}, the position is")

def test_new_data():
    """Other days, different at every test run."""
    r = _random.Random(SEED)
    days = sorted(f"2026-{r.randint(1, 12):02d}-{r.randint(1, 28):02d}" for _ in range(40))
    for _ in range(12):
        day = f"2026-{r.randint(1, 12):02d}-{r.randint(1, 28):02d}"
        _expect(_first(days, day), sum(d < day for d in days), f"For {day}, the position is")`),
      wrong: [
        but(S.half, ["days[middle] < day", "days[middle] <= day"]),
        but(S.half, ["low = middle + 1", "low = middle"]),
        but(S.half, ["high = middle\n", "high = middle - 1\n"]),
        but(S.half, ["len(days)\n", "len(days) - 1\n"]),
        but(S.half, ["    low, high = 0, len(days)\n", "    for n, d in enumerate(days):\n        if d >= day:\n            return n\n    return len(days)\n    low, high = 0, len(days)\n"]),
      ],
      hints: [
        "while low < high: then middle = (low + high) // 2.",
        "Try it on paper with the four days of March and 2026-03-05. Write low, high and middle on each line.",
        "if days[middle] < day: low = middle + 1. Else: high = middle. After the loop: return low.",
      ],
      docs: [["The time limit was reached", "The loop never ends. When low and high are neighbours, the middle is low: with low = middle, nothing moves any more."], ["Ready-made", "from bisect import bisect_left, then bisect_left(days, day). In real work, use it. Here, write it once, to know what it does."], ["The list must be sorted", "If it is not, the answer is wrong, and no error is shown."]],
      takeaway: "This is why a database with an index finds one order among millions so fast: it does not read the rows, it throws them away by halves or better.",
      objectives: { test_ends: "python.loops.write" },
    }),
    step({
      id: "py9.fn-tree",
      title: "Boxes inside boxes",
      concepts: ["advanced-functions", "dictionaries"],
      goal: "Walk through data that contains data of the same shape, with a function that calls itself.",
      instructions: [
        "The menu of a shop is a tree: “Lamps” contains “Desk lamps”, which can contain other categories. Nobody knows how deep it goes. A menu, folders, the elements of a page and the answers to a comment have the same shape.",
        "Each category has a name, its own products, and a list inside, which can be empty.",
        "Write count_all(category): its own products, plus those of all the categories inside it, at any depth.",
        "Write path_to(category, name): the names to follow, from this category to the one called name, both included. If it is not there, None.",
        "A function can call itself, on something smaller. This is recursion. It stops because, at the end, the list inside is empty.",
      ],
      starter: S.tree.replace(/    total = category\["products"\][\s\S]*?    return total\n/, "    ...\n").replace(/    if category\["name"\] == name:[\s\S]*?    return None\n/, "    ...\n"),
      solution: S.tree,
      tests: tests(`
def _c(name, products, *inside):
    return {"name": name, "products": products, "inside": list(inside)}

SHOP = _c("Shop", 0, _c("Lamps", 2, _c("Desk lamps", 5), _c("Floor lamps", 3, _c("For reading", 1))), _c("Desks", 4))

def test_count_one():
    """A category with nothing inside: its own products."""
    _expect(count_all(_c("Desks", 4)), 4, "count_all gives")

def test_count_deep():
    """The whole shop has 15 products, and Lamps has 11."""
    _expect(count_all(SHOP), 15, "For the shop, count_all gives")
    _expect(count_all(SHOP["inside"][0]), 11, "For Lamps, count_all gives")

def test_path():
    """The path to a deep category, then to a category that comes later."""
    _expect(path_to(SHOP, "For reading"), ["Shop", "Lamps", "Floor lamps", "For reading"], "The path is")
    _expect(path_to(SHOP, "Desks"), ["Shop", "Desks"], "The path is")

def test_path_ends():
    """The category itself, and a name that does not exist."""
    _expect(path_to(SHOP, "Shop"), ["Shop"], "The path to the shop itself is")
    _expect(path_to(SHOP, "Chairs"), None, "For a category that does not exist, the answer is")

def test_unchanged():
    """Counting twice gives the same answer: nothing is added to the tree."""
    import copy
    before = copy.deepcopy(SHOP)
    count_all(SHOP), path_to(SHOP, "For reading")
    _expect(SHOP == before, True, "The tree is the same after the calls:")

def test_new_data():
    """Another tree, different at every test run."""
    r = _random.Random(SEED)
    nodes = [_c("C0", r.randint(0, 9))]
    parent = {}
    for n in range(1, 25):
        up = r.randrange(len(nodes))
        nodes.append(_c(f"C{n}", r.randint(0, 9)))
        nodes[up]["inside"].append(nodes[n])
        parent[n] = up
    _expect(count_all(nodes[0]), sum(x["products"] for x in nodes), "count_all gives")
    n = r.randint(12, 24)
    want = [n]
    while want[0]:
        want.insert(0, parent[want[0]])
    _expect(path_to(nodes[0], f"C{n}"), [f"C{x}" for x in want], f"The path to C{n} is")`),
      wrong: [
        but(S.tree, ["total += count_all(child)", "total += child[\"products\"]"]),
        but(S.tree, ["    total = category[\"products\"]\n", "    total = 0\n"]),
        but(S.tree, ["        if path is not None:\n            return [category[\"name\"]] + path\n", "        return [category[\"name\"]] + path if path else None\n"]),
        but(S.tree, ["return [category[\"name\"]] + path", "return path"]),
        but(S.tree, ["return [category[\"name\"]] + path", "return path + [category[\"name\"]]"]),
      ],
      hints: [
        "Suppose that count_all already works for the categories inside. Then you only have to add: its own products, plus count_all(child) for each child.",
        "For path_to, begin with the easy case: if the name of this category is the right one, return [name].",
        "In the loop: path = path_to(child, name). If it is not None, return [category[\"name\"]] + path. The return None comes after the loop, not inside it.",
      ],
      docs: [["RecursionError", "The function calls itself without end. Is each call made on something smaller? Python stops after about a thousand calls inside each other."], ["Only the first child is searched", "A return None inside the loop stops at the first child. Wait until all of them have been tried."]],
      takeaway: "When data contains data of the same shape, write what to do for one box, and let the function do the same for the boxes inside.",
      objectives: { test_unchanged: "python.dictionaries.write" },
    }),
    {
      id: "py9.fn-read",
      version: 1,
      kind: "questions",
      mobile: ["py-pratiques-1", "py-advanced-1"],
      title: "Would you keep this code?",
      concepts: ["code-quality", "advanced-functions"],
      goal: "Read what an assistant gives you, and ask for the right change.",
      instructions: ["An assistant wrote this for the report of the month. It runs, and the total looks right. Read it, then answer."],
      code: `def process(d, f=lambda x: x["t"] > 50, r=[]):
    for x in d:
        if f(x):
            r.append(x["t"])
    return sum(r)

orders = [{"t": 60}, {"t": 24}, {"t": 95}]

A = process(orders)
B = process(orders)
C = process(orders, f=lambda x: True, r=[])
D = (x["t"] * 2 for x in orders)
first = list(D)
second = list(D)`,
      questions: [
        { id: "q_twice", prompt: "A is 155. What is B, with the same orders?", options: ["155, as the call is the same", "310", "0: the orders were used up", "An error: r is already full"], answer: 1, explain: "r=[] is made once, when the function is created. The second call adds to the list of the first one. The report is right the first time, and wrong the next.", skill: "python.code-quality.read" },
        { id: "q_all", prompt: "What does f=lambda x: True change in C?", options: ["Every order is kept: 179", "Only the first order is kept", "The orders are sorted", "The amounts are replaced by True"], answer: 0, explain: "f decides which orders are kept. A function that always says True keeps them all: 60 + 24 + 95.", skill: "python.advanced-functions.read" },
        { id: "q_second", prompt: "first is [120, 48, 190]. What is second?", options: ["The same list", "[240, 96, 380]", "An error, because D has no more values", "An empty list"], answer: 3, explain: "With round brackets, D is a generator: it gives each value once. No error is shown, and a second total would be 0.", skill: "python.advanced-functions.read" },
        { id: "q_ask", prompt: "Which request helps most the person who will read this in six months?", options: ["Make it as short as possible, in one single line", "Add a comment above each line to say what it does", "Rename process, d, f and r after what they hold", "Put it inside a class, as large programs do"], answer: 2, explain: "large_total(orders, keep) can be read without looking inside. A comment on each line repeats the code, and grows old faster than it.", skill: "python.code-quality.read" },
        { id: "q_before", prompt: "You ask the assistant to tidy this function. What do you need before you accept?", options: ["A version with fewer lines than before", "Tests that gave the right results before, and still do", "A promise from it that nothing has changed at all", "The same number of functions as in the first version"], answer: 1, explain: "Tidying must not change the results. Only cases with known answers show it, including two calls in a row.", skill: "python.code-quality.read" },
      ],
      hints: ["Follow the list r during two calls in a row. When is it created?", "Square brackets make a list; round brackets make a generator.", "Good code answers “what is it?” with its names, and “does it still work?” with its tests."],
      docs: [["r=[] in the first line", "Write r=None, then in the function: if r is None: r = []. Or do not make it a parameter at all."]],
      takeaway: "Code that runs once is not finished. Ask what happens at the second call, and whether the names say what the values are.",
    },
  ],
};
