// A first look at the figures of a shop, with plain Python: what makes the
// money, the busiest days, when to order again, and the days that lie. They come
// before the messy export of the same module, whose rules are longer.
import { tests as kit, but } from "./web-steps.mjs";

const NEAR = `
def _near(got, expected, what="The result"):
    assert got is not None and got is not ..., "Your function gives nothing back. Is the return missing?"
    assert isinstance(got, (int, float)), f"{what}: a number is expected. Yours is: {got!r}."
    assert abs(got - expected) < 1e-6, f"{what}: expected {round(expected, 4)}, yours is {round(got, 4)}."

def _pair(got):
    assert got is not None and got is not ..., "Your function gives nothing back. Is the return missing?"
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Two values are expected: return a, b. Yours is: {got!r}."
    return tuple(got)
`;
const tests = (body) => kit(NEAR + "\n" + body.trim());
const step = (e) => ({ version: 1, kind: "function", mobile: ["py-4"], ...e });

const S = {
  makers: `def money_makers(sales, percent):
    total = sum(sales.values())
    names = sorted(sales, key=sales.get, reverse=True)
    kept = []
    money = 0
    for name in names:
        if money * 100 >= total * percent:
            break
        kept.append(name)
        money += sales[name]
    return kept


sales = {"Oak lamp": 5200, "Cable": 340, "Pine shelf": 3900, "Bulb": 260, "Oak table": 8800, "Hook": 90, "Stool": 1410}
print(money_makers(sales, 80))
print(len(sales), "products in the shop")
`,
  busiest: `def busiest(sales, days):
    best = None
    for start in range(len(sales) - days + 1):
        total = sum(sales[start:start + days])
        if best is None or total > best[1]:
            best = (start, total)
    return best


# lamps sold each day, from the 1st to the 14th
sales = [4, 6, 3, 5, 9, 14, 12, 8, 11, 4, 2, 5, 6, 3]
print(busiest(sales, 5))
print(busiest(sales, 30))
`,
  left: `def busiest(sales, days):
    totals = [sum(sales[i:i + days]) for i in range(len(sales) - days + 1)]
    return max(totals)


def days_left(sales, wait, stock):
    point = busiest(sales, wait)
    if stock <= point:
        return 0
    a_day = sum(sales) / len(sales)
    return int((stock - point) / a_day)


sales = [4, 6, 3, 5, 9, 14, 12, 8, 11, 4, 2, 5, 6, 9]
for stock in [120, 80, 50]:
    print(stock, "lamps: order in", days_left(sales, 5, stock), "days")
`,
  soldOut: `def usual_sales(days):
    open_days = [d for d in days if d["sold"] < d["morning"]]
    left_out = len(days) - len(open_days)
    if not open_days:
        return None, left_out
    return sum(d["sold"] for d in open_days) / len(open_days), left_out


days = [
    {"morning": 20, "sold": 7},
    {"morning": 13, "sold": 9},
    {"morning": 4, "sold": 4},
    {"morning": 0, "sold": 0},
    {"morning": 0, "sold": 0},
    {"morning": 30, "sold": 8},
]
print(usual_sales(days))
`,
};

export const SHOP_STEPS = [
  step({
    id: "py3.money-makers",
    title: "Which products make the money?",
    concepts: ["dictionaries", "lists", "loops"],
    goal: "Find the few products that bring most of the revenue.",
    instructions: [
      "A shop has hundreds of products, and a few of them pay for everything. These are the ones that must never be sold out, and that deserve the good pictures.",
      "sales is a dictionary: product → revenue in euros. Write money_makers(sales, percent): put the products in order, the largest revenue first, and keep them one by one until together they reach at least percent % of the total. Give back the list of their names, in this order.",
      "Stop as soon as the part is reached. If one product alone brings exactly 80%, it is enough for 80.",
    ],
    starter: `def money_makers(sales, percent):
    ...


sales = {"Oak lamp": 5200, "Cable": 340, "Pine shelf": 3900, "Bulb": 260, "Oak table": 8800, "Hook": 90, "Stool": 1410}
print(money_makers(sales, 80))
print(len(sales), "products in the shop")
`,
    solution: S.makers,
    tests: tests(`
def test_the_shop():
    """Three products of seven bring 80%."""
    sales = {"Oak lamp": 5200, "Cable": 340, "Pine shelf": 3900, "Bulb": 260, "Oak table": 8800, "Hook": 90, "Stool": 1410}
    _expect(money_makers(sales, 80), ["Oak table", "Oak lamp", "Pine shelf"])

def test_exactly_reached():
    """One product brings exactly 80%: the next one is not needed."""
    _expect(money_makers({"cable": 15, "lamp": 80, "hook": 5}, 80), ["lamp"])

def test_everything():
    """100% needs every product that sells."""
    _expect(money_makers({"cable": 15, "lamp": 80, "hook": 5}, 100), ["lamp", "cable", "hook"])

def test_no_sale():
    """No product at all: an empty list."""
    _expect(money_makers({}, 80), [])

def test_sales_stay():
    """The dictionary received does not change."""
    sales = {"a": 1, "b": 9}
    money_makers(sales, 50)
    assert sales == {"a": 1, "b": 9}, f"The dictionary changed: {sales!r}. Work on a list of names."

def test_other_shops():
    """Other products, different at every test run."""
    r = _random.Random(SEED)
    money = r.sample(range(10, 900), 12)
    sales = {f"product {n}": m for n, m in enumerate(money)}
    order = sorted(sales, key=lambda n: -sales[n])
    for percent in (30, 50, 90):
        n = next(k for k in range(1, 13) if sum(sales[x] for x in order[:k]) * 100 >= sum(money) * percent)
        _expect(money_makers(sales, percent), order[:n], f"For {percent}%, yours")`),
    wrong: [
      but(S.makers, [", reverse=True", ""]),
      but(S.makers, ["sorted(sales, key=sales.get, reverse=True)", "list(sales)"]),
      but(S.makers, ["money * 100 >= total * percent", "money * 100 > total * percent"]),
      but(S.makers, ["        if money * 100 >= total * percent:\n            break\n        kept.append(name)\n        money += sales[name]", "        money += sales[name]\n        if money * 100 > total * percent:\n            break\n        kept.append(name)"]),
      but(S.makers, ["key=sales.get, ", ""]),
      but(S.makers, ["money * 100 >= total * percent", "len(kept) * 100 >= len(names) * percent"]),
    ],
    hints: [
      "sorted(sales, key=sales.get, reverse=True) gives the names, the largest revenue first. sum(sales.values()) gives the total.",
      "Keep two things in the loop: the list of names, and the money they bring together.",
      "Look at the money before you add a product: if the part is already reached, break. To compare without rounding, write money * 100 >= total * percent.",
    ],
    docs: [["key=sales.get", "sorted compares what sales.get(name) gives, the revenue, and not the names themselves."], ["80 and 20", "People often say that 20% of the products bring 80% of the revenue. It is only an image: count it for your own shop."]],
    takeaway: "A list by revenue tells you where one hour of work counts. It does not say what to stop: a cable at €8 can help to sell a lamp.",
    skill: "python.dictionaries.write",
    objectives: { test_the_shop: "python.lists.write", test_exactly_reached: "python.loops.write" },
  }),
  step({
    id: "py3.busiest",
    title: "The busiest week can start on a Thursday",
    concepts: ["lists", "slicing-and-comprehensions", "loops"],
    goal: "Find the busiest days in a row, wherever they start.",
    instructions: [
      "Reports often go from Monday to Sunday. Customers do not. To know how many lamps to keep, you need the busiest days in a row, whatever the first day is.",
      "Write busiest(sales, days). sales holds the lamps sold each day. Look at every group of days days in a row, and give back two values: the place where the best group starts (0 for the first day), and its total.",
      "When two groups are equal, keep the first one. When the list is too short for one group, give None.",
    ],
    starter: `def busiest(sales, days):
    ...


# lamps sold each day, from the 1st to the 14th
sales = [4, 6, 3, 5, 9, 14, 12, 8, 11, 4, 2, 5, 6, 3]
print(busiest(sales, 5))
print(busiest(sales, 30))
`,
    solution: S.busiest,
    tests: tests(`
def test_in_the_middle():
    """The best five days start at place 4, and sell 54 lamps."""
    assert _pair(busiest([4, 6, 3, 5, 9, 14, 12, 8, 11, 4, 2, 5, 6, 3], 5)) == (4, 54), f"Expected: (4, 54). Yours: {busiest([4, 6, 3, 5, 9, 14, 12, 8, 11, 4, 2, 5, 6, 3], 5)!r}."

def test_at_the_end():
    """The last group counts too."""
    got = _pair(busiest([1, 1, 1, 5, 6], 2))
    assert got == (3, 11), f"Expected: (3, 11). Yours: {got!r}. Does your loop go as far as the last group?"

def test_equal():
    """Two equal groups: the first one."""
    got = _pair(busiest([3, 3, 1, 3, 3], 2))
    assert got == (0, 6), f"Expected: (0, 6). Yours: {got!r}."

def test_whole_list():
    """A group as long as the list, and days without a sale."""
    got = _pair(busiest([0, 0, 0], 3))
    assert got == (0, 0), f"Expected: (0, 0). Yours: {got!r}."

def test_too_short():
    """Three days cannot hold a group of four."""
    _expect(busiest([5, 5, 5], 4), None)

def test_other_days():
    """Other sales, different at every test run."""
    r = _random.Random(SEED)
    for days in (1, 3, 7):
        sales = [r.randint(0, 30) for _ in range(25)]
        totals = [sum(sales[i:i + days]) for i in range(26 - days)]
        want = (totals.index(max(totals)), max(totals))
        got = _pair(busiest(sales, days))
        assert got == want, f"{sales}, {days} in a row. Expected: {want}. Yours: {got!r}."`),
    wrong: [
      but(S.busiest, ["len(sales) - days + 1", "len(sales) - days"]),
      but(S.busiest, ["total > best[1]", "total >= best[1]"]),
      but(S.busiest, ["range(len(sales) - days + 1)", "range(0, len(sales) - days + 1, days)"]),
      but(S.busiest, ["best = None\n", "best = (0, 0)\n"], ["best is None or ", ""]),
      but(S.busiest, ["best = (start, total)", "best = (start + 1, total)"]),
      but(S.busiest, ["range(len(sales) - days + 1)", "range(len(sales))"]),
    ],
    hints: [
      "sales[start:start + days] is a group of days in a row. sum(...) gives its total.",
      "How many groups are there? In 14 days, the first group of 5 starts at 0 and the last one at 9: range(len(sales) - days + 1).",
      "Keep the best pair (start, total) in a variable, None at the beginning. Change it only when a total is larger.",
    ],
    docs: [["sales[4:9]", "The elements at places 4, 5, 6, 7 and 8: five of them. The end is not taken."], ["return a, b", "Gives two values together, a tuple. To read them: start, total = busiest(sales, 5)."]],
    takeaway: "The calendar cuts a busy period in two, and hides it. A window that moves by one day finds it.",
    skill: "python.lists.write",
    objectives: { test_equal: "python.loops.write", test_too_short: "python.conditionals.write" },
  }),
  step({
    id: "py3.order-day",
    title: "In how many days must the order leave?",
    concepts: ["functions", "conditionals", "arithmetic-operators"],
    goal: "Turn a list of sales into a date for the next order.",
    instructions: [
      "A delivery takes some days, and the shop goes on selling. So the order leaves when the stock comes down to the order point: what the busiest period of the same length sold. busiest is already written, and gives this number.",
      "Write days_left(sales, wait, stock). sales holds the lamps sold each day, wait is the number of days between the order and the delivery, and stock is what is on the shelf this morning.",
      "Give the number of whole days before the stock comes down to the order point, with the average sales of a day. If it is already there or lower, give 0: the order leaves today.",
    ],
    starter: `def busiest(sales, days):
    totals = [sum(sales[i:i + days]) for i in range(len(sales) - days + 1)]
    return max(totals)


def days_left(sales, wait, stock):
    ...


sales = [4, 6, 3, 5, 9, 14, 12, 8, 11, 4, 2, 5, 6, 9]
for stock in [120, 80, 50]:
    print(stock, "lamps: order in", days_left(sales, 5, stock), "days")
`,
    solution: S.left,
    tests: tests(`
SALES = [4, 6, 3, 5, 9, 14, 12, 8, 11, 4, 2, 5, 6, 9]

def test_the_shelf_looks_full():
    """120 lamps, 7 sold a day, and an order point of 54: 9 whole days."""
    _near(days_left(SALES, 5, 120), 9, "Days")

def test_whole_days():
    """Half a day does not count: the order would leave too late."""
    got = days_left(SALES, 5, 74)
    _near(got, 2, "20 lamps to sell, 7 a day")

def test_already_low():
    """At the order point or under it: today."""
    _near(days_left(SALES, 5, 54), 0, "At the order point")
    _near(days_left(SALES, 5, 12), 0, "Under the order point")

def test_longer_wait():
    """A longer delivery means an earlier order."""
    a, b = days_left(SALES, 3, 130), days_left(SALES, 10, 130)
    _near(a, 13, "With 3 days of waiting")
    _near(b, 7, "With 10 days of waiting")

def test_other_shops():
    """Other sales, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(6):
        sales = [r.randint(1, 12) for _ in range(20)]
        wait, stock = r.randint(2, 8), r.randint(20, 300)
        point = max(sum(sales[i:i + wait]) for i in range(21 - wait))
        more = max(0, stock - point)
        if more * 20 % sum(sales) == 0:
            more, stock = more + 1, max(stock, point) + 1
        if more * 20 % sum(sales):
            _near(days_left(sales, wait, stock), more * 20 // sum(sales), f"Sales {sales}, {wait} days of waiting, {stock} in stock")`),
    wrong: [
      but(S.left, ["(stock - point) / a_day", "stock / a_day"]),
      but(S.left, ["    if stock <= point:\n        return 0\n", ""]),
      but(S.left, ["int((stock - point) / a_day)", "round((stock - point) / a_day)"]),
      but(S.left, ["int((stock - point) / a_day)", "(stock - point) / a_day"]),
      but(S.left, ["busiest(sales, wait)\n    if", "wait * sum(sales) / len(sales)\n    if"]),
      but(S.left, ["sum(sales) / len(sales)", "busiest(sales, wait) / wait"]),
    ],
    hints: [
      "Three steps: the order point, the lamps that can still be sold before it, and the lamps sold in an average day.",
      "The order point is busiest(sales, wait). The average is sum(sales) / len(sales).",
      "int(2.9) gives 2: the whole days. First test the case where the stock is already low, or the answer would be negative.",
    ],
    docs: [["The same idea in Finance", "The lesson “Stock: when to order, and how many” explains the order point with one shop and a calculator."]],
    takeaway: "Three short lines, run each morning for each product, and nobody has to look at the shelves.",
    skill: "python.conditionals.write",
    objectives: { test_the_shelf_looks_full: "python.functions.write", test_other_shops: "python.functions.write" },
  }),
  step({
    id: "py3.sold-out-days",
    kind: "debug",
    title: "Repair: the lamp that nobody wanted",
    concepts: ["lists", "data-validation"],
    goal: "Repair an average that takes a sold-out day for a quiet day.",
    instructions: [
      "The report says that this lamp sells 4.7 a day, so the shop ordered few. It was sold out again in a week. Run the program, and look at the days.",
      "Each day has morning, the lamps on the shelf when the shop opens, and sold. When all of them are sold, or when there are none, the day does not say how many people wanted one.",
      "Repair usual_sales(days). It gives back two values: the average of the days that still had lamps in the evening, and the number of days left out. If no day is left, the average is None. A day with lamps and no sale is a real quiet day: keep it.",
    ],
    starter: `def usual_sales(days):
    sold = [d["sold"] for d in days]
    return sum(sold) / len(sold), 0


days = [
    {"morning": 20, "sold": 7},
    {"morning": 13, "sold": 9},
    {"morning": 4, "sold": 4},
    {"morning": 0, "sold": 0},
    {"morning": 0, "sold": 0},
    {"morning": 30, "sold": 8},
]
print(usual_sales(days))
`,
    solution: S.soldOut,
    tests: tests(`
def _days(*pairs):
    return [{"morning": m, "sold": s} for m, s in pairs]

def test_the_report():
    """Three days still had lamps in the evening: 8 a day, and 3 days left out."""
    average, out = _pair(usual_sales(_days((20, 7), (13, 9), (4, 4), (0, 0), (0, 0), (30, 8))))
    _near(average, 8, "Average")
    _near(out, 3, "Days left out")

def test_last_lamp():
    """A day that sells its last lamp is left out: more people came, perhaps."""
    average, out = _pair(usual_sales(_days((10, 2), (5, 5))))
    _near(average, 2, "Average")
    _near(out, 1, "Days left out")

def test_quiet_day():
    """Lamps on the shelf, and no sale: this day counts."""
    average, out = _pair(usual_sales(_days((10, 0), (10, 4))))
    _near(average, 2, "Average")
    _near(out, 0, "Days left out")

def test_nothing_left():
    """Always sold out: nobody can say, so None."""
    average, out = _pair(usual_sales(_days((0, 0), (3, 3))))
    assert average is None, f"Expected: None. Yours: {average!r}."
    _near(out, 2, "Days left out")

def test_other_weeks():
    """Other days, different at every test run."""
    r = _random.Random(SEED)
    pairs = []
    for _ in range(20):
        m = r.choice([0, 3, 12, 25])
        pairs.append((m, r.randint(0, min(m, 9))))
    kept = [s for m, s in pairs if s < m]
    average, out = _pair(usual_sales(_days(*pairs)))
    _near(out, 20 - len(kept), "Days left out")
    _near(average, sum(kept) / len(kept), "Average") if kept else None`),
    wrong: [
      but(S.soldOut, ['d["sold"] < d["morning"]', 'd["morning"] > 0']),
      but(S.soldOut, ['d["sold"] < d["morning"]', 'd["sold"] > 0']),
      but(S.soldOut, ["/ len(open_days), left_out", "/ len(days), left_out"]),
      but(S.soldOut, ["return None, left_out", "return 0, left_out"]),
      but(S.soldOut, ["    if not open_days:\n        return None, left_out\n", ""]),
    ],
    hints: [
      "Which days had no lamp left in the evening? Compare sold with morning.",
      "Make a new list with the days where sold is smaller than morning. Then use only this list, for the sum and for the number of days.",
      "len(days) minus the length of the new list gives the days left out. An empty list has no average: return None, left_out.",
    ],
    docs: [["What is still wrong", "The days left out may be the best ones: the lamps went before noon. So the real demand is probably higher than this average. That is why the function also says how many days it left out."]],
    takeaway: "Sales are not what people wanted: they are what they could buy. An empty shelf looks like an unloved product.",
    skill: "python.lists.debug",
    objectives: { test_nothing_left: "python.data-validation.write", test_quiet_day: "python.data-validation.write" },
  }),
];
