// First steps with pandas, placed at the start of the pandas module: one tool
// at a time, on a table small enough to check by hand (Harbor & Pine,
// fictional). Before them, the module went from reading a file straight to a
// 60-line cleaner. Expected rows are computed without pandas.

const ORDERS = `order,day,customer,channel,product,quantity,price,status
101,2026-01-08,Ada,Search,Oak lamp,2,24,paid
102,2026-01-09,Emil,Email,Oak box,1,12,paid
103,2026-01-21,Mina,Social,Harbor table,1,120,cancelled
104,2026-02-02,Noor,Search,Pine shelf,1,35,paid
105,2026-02-14,Ada,Email,Oak lamp,1,24,paid
106,2026-02-15,Hugo,Social,Oak box,4,12,paid
107,2026-02-27,Emil,Search,Desk lamp,1,50,paid
108,2026-03-03,Lena,Search,Oak box,2,12,cancelled
109,2026-03-11,Ada,Social,Pine shelf,2,35,paid
110,2026-03-12,Mina,Search,Cork board,3,16,paid
111,2026-03-30,Hugo,Search,Oak lamp,1,24,paid
112,2026-03-31,Noor,Search,Harbor table,1,120,paid
`;
const PRODUCTS = `product,category
Oak lamp,Lamps
Desk lamp,Lamps
Oak box,Storage
Pine shelf,Storage
Harbor table,Tables
`;
const STOCK = `product,place,stock
Oak lamp,Lyon,8
Oak lamp,Porto,4
Desk lamp,Lyon,6
Oak box,Lyon,20
Oak box,Porto,10
Pine shelf,Porto,3
Harbor table,Lyon,2
Cork board,Lyon,5
Cork board,Porto,1
`;
const REVIEWS = `order,rating,comment
101,5,Lovely light
102,4,
104,,Arrived late
105,5,
106,2,One box was broken
107,,
109,4,Easy to fix on the wall
`;

const KIT = `import random as _random
import pandas as _pd

_COLUMNS = ["order", "day", "customer", "channel", "product", "quantity", "price", "status"]

def _table(columns, rows):
    return _pd.DataFrame(rows, columns=columns)

def _orders(*rows):
    """Orders from (channel, product, quantity, price, status), the first one is number 1."""
    return _table(_COLUMNS, [(i, "2026-01-05", "Ada", *row) for i, row in enumerate(rows, 1)])

def _draw(seed, n=30):
    r = _random.Random(seed)
    prices = {"Oak lamp": 24, "Desk lamp": 50, "Oak box": 12, "Pine shelf": 35, "Harbor table": 120, "Cork board": 16, "Wine rack": 48}
    rows = []
    for i in range(n):
        product = r.choice(list(prices))
        rows.append((100 + i, f"2026-{r.randint(1, 5):02d}-{r.randint(1, 28):02d}", r.choice(["Ada", "Emil", "Mina", "Noor"]), r.choice(["Search", "Email", "Social"]), product, r.randint(1, 4), prices[product], r.choice(["paid", "paid", "paid", "cancelled"])))
    r.shuffle(rows)
    return _table(_COLUMNS, rows)

def _plain(v):
    if isinstance(v, str) or v is None:
        return v
    if _pd.isna(v):
        return None
    v = v.item() if hasattr(v, "item") else v
    return round(v, 2) if isinstance(v, float) else v

def _rows(df, columns=None):
    return [tuple(_plain(v) for v in row) for row in (df if columns is None else df[columns]).itertuples(index=False, name=None)]

def _dicts(df):
    return [dict(zip(df.columns, row)) for row in _rows(df)]

def _paid(df):
    return [o for o in _dicts(df) if o["status"] == "paid"]

def _round(value, digits):
    return round(value + 1e-9, digits)

def _same(a, b):
    if a is None or b is None or isinstance(a, str) or isinstance(b, str):
        return a == b
    return abs(a - b) < 0.011

def _check(got, expected, *columns):
    if got is None or got is ...:
        raise AssertionError("Your function gives nothing back. Is the return missing?")
    if isinstance(got, _pd.Series):
        raise AssertionError("Your function gives one column (a Series). A table is expected: keep the columns in a list, or add reset_index().")
    assert isinstance(got, _pd.DataFrame), f"Your function must give a table (DataFrame). It gives: {type(got).__name__}."
    if any(name in columns and name not in got.columns for name in got.index.names):
        got = got.reset_index()
    lost = [c for c in columns if c not in got.columns]
    assert not lost, f"The column {lost[0]} is missing. Yours: {', '.join(map(str, got.columns))}."
    more = [str(c) for c in got.columns if c not in columns]
    assert not more, f"Not asked: the column {more[0]}. Keep only: {', '.join(columns)}."
    rows = _rows(got, list(columns))
    equal = lambda a, b: all(_same(x, y) for x, y in zip(a, b))
    if len(rows) == len(expected) and all(equal(a, b) for a, b in zip(rows, expected)):
        return
    left, missing = list(rows), []
    for row in expected:
        at = next((i for i, other in enumerate(left) if equal(row, other)), None)
        if at is None:
            missing.append(row)
        else:
            left.pop(at)
    if not missing and not left:
        raise AssertionError(f"The rows are right, but not their order. First row expected: {expected[0]}. Yours: {rows[0]}.")
    many = lambda n: f"{n} row{'' if n == 1 else 's'}"
    text = f"{many(len(expected))} expected, yours has {many(len(rows))}." if len(expected) != len(rows) else "One row is not right." if len(missing) == 1 else f"{len(missing)} rows are not right."
    if missing:
        text += f" Missing: {missing[0]}."
    if left:
        text += f" Not expected: {left[0]}."
    raise AssertionError(text)

`;

const START = "import pandas as pd\n\n\n";
const program = (functions, end) => `${START}${functions.trim()}\n\n\n${end.trim()}\n`;
const tests = (expected, body) => KIT + expected.trim() + "\n\n" + body.trim() + "\n";
const but = (code, ...pairs) => {
  let out = code;
  for (const [from, to] of pairs) {
    if (!out.includes(from)) throw new Error("wrong answer not built: " + from);
    out = out.replace(from, to);
  }
  return out;
};
const step = (e) => ({ version: 1, kind: "function", requires: ["pandas"], timeoutMs: 30000, mobile: ["py-10"], files: { "orders.csv": ORDERS }, ...e });

const READ = `orders = pd.read_csv("/data/orders.csv")`;
const S = {
  amount: program(`
def add_amount(orders):
    return orders.assign(amount=orders["quantity"] * orders["price"])


def total(orders):
    return int((orders["quantity"] * orders["price"]).sum())`, `${READ}\nprint(add_amount(orders))\nprint(total(orders))`),
  filter: program(`
def big_orders(orders, minimum):
    orders = orders.assign(amount=orders["quantity"] * orders["price"])
    keep = (orders["status"] == "paid") & (orders["amount"] >= minimum)
    return orders.loc[keep, ["order", "customer", "amount"]]`, `${READ}\nprint(big_orders(orders, 48))`),
  top: program(`
def top(orders, n):
    orders = orders.assign(amount=orders["quantity"] * orders["price"])
    ranked = orders.sort_values(["amount", "order"], ascending=[False, True])
    return ranked[["order", "product", "amount"]].head(n)`, `${READ}\nprint(top(orders, 3))`),
  missing: program(`
def summary(reviews):
    known = reviews["rating"].dropna()
    return {
        "reviews": len(reviews),
        "rated": len(known),
        "average": round(float(known.mean()), 2) if len(known) else None,
    }


def to_ask(reviews):
    return reviews.loc[reviews["rating"].isna(), "order"].tolist()`, `reviews = pd.read_csv("/data/reviews.csv")\nprint(reviews)\nprint(summary(reviews))\nprint(to_ask(reviews))`),
  groups: program(`
def by_channel(orders):
    paid = orders[orders["status"] == "paid"]
    paid = paid.assign(amount=paid["quantity"] * paid["price"])
    result = paid.groupby("channel", as_index=False).agg(
        orders=("order", "count"),
        revenue=("amount", "sum"),
        average=("amount", "mean"),
    )
    result["average"] = result["average"].round(2)
    return result.sort_values(["revenue", "channel"], ascending=[False, True])`, `${READ}\nprint(by_channel(orders))`),
  shares: program(`
def shares(orders):
    paid = orders[orders["status"] == "paid"]
    paid = paid.assign(revenue=paid["quantity"] * paid["price"])
    result = paid.groupby(["channel", "product"], as_index=False)["revenue"].sum()
    channel_total = result.groupby("channel")["revenue"].transform("sum")
    result["share"] = (100 * result["revenue"] / channel_total).round(1)
    return result.sort_values(["channel", "revenue", "product"], ascending=[True, False, True])`, `${READ}\nprint(shares(orders))`),
  merge: program(`
def by_category(orders, products):
    paid = orders[orders["status"] == "paid"]
    paid = paid.assign(revenue=paid["quantity"] * paid["price"])
    full = paid.merge(products, on="product", how="left")
    full["category"] = full["category"].fillna("Unknown")
    result = full.groupby("category", as_index=False)["revenue"].sum()
    return result.sort_values(["revenue", "category"], ascending=[False, True])`, `${READ}\nproducts = pd.read_csv("/data/products.csv")\nprint(by_category(orders, products))`),
  repeatedBad: program(`
def sold_and_stock(orders, stock):
    paid = orders[orders["status"] == "paid"]
    full = paid.merge(stock, on="product")
    groups = full.groupby("product", as_index=False)
    return groups.agg(sold=("quantity", "sum"), stock=("stock", "sum"))`, `${READ}\nstock = pd.read_csv("/data/stock.csv")\nprint(sold_and_stock(orders, stock))`),
  repeated: program(`
def sold_and_stock(orders, stock):
    paid = orders[orders["status"] == "paid"]
    sold = paid.groupby("product", as_index=False).agg(sold=("quantity", "sum"))
    stocks = stock.groupby("product", as_index=False).agg(stock=("stock", "sum"))
    return sold.merge(stocks, on="product", how="left", validate="one_to_one")`, `${READ}\nstock = pd.read_csv("/data/stock.csv")\nprint(sold_and_stock(orders, stock))`),
  pivot: program(`
def month_table(orders):
    paid = orders[orders["status"] == "paid"]
    paid = paid.assign(month=paid["day"].str[:7], revenue=paid["quantity"] * paid["price"])
    return paid.pivot_table(index="month", columns="channel", values="revenue", aggfunc="sum", fill_value=0)`, `${READ}\nprint(month_table(orders))`),
};
const start = (functions, solution) => program(functions, solution.slice(solution.lastIndexOf("\n\n\n") + 3));

export const PANDAS_STEPS = [
  step({
    id: "py3.pd-columns",
    title: "Your first table",
    mobile: ["py-9", "py-data-1"],
    concepts: ["pandas-reading-data", "pandas-selecting"],
    goal: "Compute with a whole column at once — and leave the table you were given as it was.",
    instructions: [
      "orders.csv holds 12 orders of a small shop. pd.read_csv turns it into a table, called a DataFrame. Run the start code to see it.",
      "Write add_amount(orders): a new table with one more column, amount = quantity × price. The table received must not change.",
      "Write total(orders): the sum of these amounts for the whole table, as a whole number.",
    ],
    starter: start("def add_amount(orders):\n    ...\n\n\ndef total(orders):\n    ...", `x\n\n\n${READ}\nprint(orders)\nprint(add_amount(orders))\nprint(total(orders))`),
    solution: S.amount,
    tests: tests("", `
def test_amount():
    """Each order has its amount: order 101 is 2 × 24 = 48."""
    df = _pd.read_csv("/data/orders.csv")
    expected = [(*row, row[5] * row[6]) for row in _rows(df)]
    _check(add_amount(df.copy()), expected, *_COLUMNS, "amount")

def test_not_changed():
    """The table given to add_amount is still the same afterwards."""
    df = _orders(("Search", "Oak lamp", 2, 24, "paid"))
    result = add_amount(df)
    assert result is not None and "amount" in result, "add_amount must return the new table, with its column amount."
    assert "amount" not in df.columns, "The table received has a new column too. Work on a copy: orders.assign(…) or orders.copy()."

def test_total():
    """The total of the file is right."""
    df = _pd.read_csv("/data/orders.csv")
    expected = sum(o["quantity"] * o["price"] for o in _dicts(df))
    assert total(df) == expected, f"Expected: {expected}. Your function gives: {total(df)}."

def test_new_data():
    """Other orders, different at every test run."""
    df = _draw(SEED)
    _check(add_amount(df.copy()), [(*row, row[5] * row[6]) for row in _rows(df)], *_COLUMNS, "amount")
    assert total(df) == sum(o["quantity"] * o["price"] for o in _dicts(df)), "The total of other orders is not right."`),
    wrong: [
      but(S.amount, ['return orders.assign(amount=orders["quantity"] * orders["price"])', 'orders["amount"] = orders["quantity"] * orders["price"]\n    return orders']),
      but(S.amount, ['(orders["quantity"] * orders["price"]).sum()', 'orders["quantity"].sum() * orders["price"].sum()']),
      but(S.amount, ['(orders["quantity"] * orders["price"]).sum()', 'orders["price"].sum()']),
      but(S.amount, ['int((orders["quantity"] * orders["price"]).sum())', "825"]),
    ],
    hints: [
      "orders[\"quantity\"] is a whole column. orders[\"quantity\"] * orders[\"price\"] multiplies them row by row: no loop.",
      "orders.assign(amount=…) returns a new table with the new column. orders[\"amount\"] = … would change the table you received.",
      "For the total: (orders[\"quantity\"] * orders[\"price\"]).sum(), then int( … ).",
    ],
    docs: [["DataFrame and Series", "A DataFrame is a table. One of its columns, table[\"name\"], is a Series. Operations work on every row at once."], ["table.assign(new=…)", "A new table with one more column. The first one does not change."], [".sum(), .mean(), .max()", "One value for a whole column."]],
    takeaway: "Think in columns, and return a new table instead of changing the one you got.",
    skill: "python.pandas-selecting.write",
    objectives: { test_not_changed: "python.functions.write" },
  }),
  step({
    id: "py3.pd-filter",
    title: "Keep the rows that matter",
    concepts: ["pandas-selecting"],
    goal: "Choose rows with two conditions, then choose columns.",
    instructions: [
      "Write big_orders(orders, minimum): the paid orders whose amount (quantity × price) is at least minimum.",
      "Keep three columns: order, customer and amount. The rows stay in the order of the table.",
    ],
    starter: start('def big_orders(orders, minimum):\n    return orders[orders["status"] == "paid"]', S.filter),
    solution: S.filter,
    tests: tests(`
def _expected(df, minimum):
    return [(o["order"], o["customer"], o["quantity"] * o["price"]) for o in _paid(df) if o["quantity"] * o["price"] >= minimum]`, `
def test_example():
    """From €48 in the file: the right orders, in the order of the table."""
    df = _pd.read_csv("/data/orders.csv")
    _check(big_orders(df, 48), _expected(df, 48), "order", "customer", "amount")

def test_limits():
    """An order at exactly the minimum is kept; a cancelled one is not, whatever its amount."""
    df = _orders(("Search", "Oak lamp", 2, 24, "paid"), ("Search", "Oak lamp", 1, 47, "paid"), ("Email", "Harbor table", 1, 120, "cancelled"))
    _check(big_orders(df, 48), [(1, "Ada", 48)], "order", "customer", "amount")

def test_new_data():
    """Other orders and another minimum, different at every test run."""
    for i, minimum in enumerate([24, 50, 100, 5000]):
        df = _draw(SEED + i)
        _check(big_orders(df, minimum), _expected(df, minimum), "order", "customer", "amount")`),
    wrong: [but(S.filter, [">= minimum", "> minimum"]), but(S.filter, ['(orders["status"] == "paid") & ', ""]), but(S.filter, [" & ", " | "]), but(S.filter, [', ["order", "customer", "amount"]]', "]"]), but(S.filter, [" & ", " and "]), but(S.filter, ['orders["amount"] >= minimum', 'orders["price"] >= minimum'])],
    hints: [
      "orders[\"status\"] == \"paid\" gives True or False for each row. orders[ that ] keeps the rows with True.",
      "Two conditions: (first) & (second), each one between brackets. The word and does not work on columns.",
      "table.loc[rows, columns] does both: orders.loc[keep, [\"order\", \"customer\", \"amount\"]].",
    ],
    docs: [["A condition on a column", "Gives one True or False per row. table[condition] keeps the rows with True."], ["& | ~", "And, or, not, for columns. Put each condition between brackets: (a > 1) & (b == \"x\")."], ["table.loc[rows, columns]", "Chooses rows and columns together. A list of columns gives a table."]],
    takeaway: "Give your condition a name: keep = ( … ) & ( … ). You can print it and read it.",
    skill: "python.pandas-selecting.write",
  }),
  step({
    id: "py3.pd-top",
    title: "The biggest orders, always in the same order",
    concepts: ["pandas-selecting"],
    goal: "Sort by two columns, so that equal amounts never change places.",
    instructions: [
      "Write top(orders, n): the n orders with the highest amount (quantity × price), whatever their status.",
      "Highest amount first. For the same amount, the smallest order number first.",
      "Three columns: order, product and amount. If there are fewer than n orders, give them all.",
    ],
    starter: start('def top(orders, n):\n    return orders.sort_values("price").head(n)', S.top),
    solution: S.top,
    tests: tests(`
def _expected(df, n):
    rows = [(o["order"], o["product"], o["quantity"] * o["price"]) for o in _dicts(df)]
    return sorted(rows, key=lambda row: (-row[2], row[0]))[:n]`, `
def test_example():
    """The five biggest orders of the file."""
    df = _pd.read_csv("/data/orders.csv")
    _check(top(df, 5), _expected(df, 5), "order", "product", "amount")

def test_same_amount():
    """For the same amount, the smallest order number comes first, even if the table is mixed up."""
    df = _orders(("Search", "Oak box", 2, 12, "paid"), ("Search", "Oak lamp", 1, 24, "paid"), ("Email", "Desk lamp", 1, 50, "cancelled"), ("Email", "Cork board", 1, 24, "paid"))
    _check(top(df.iloc[::-1], 3), [(3, "Desk lamp", 50), (1, "Oak box", 24), (2, "Oak lamp", 24)], "order", "product", "amount")

def test_new_data():
    """Other orders, different at every test run, also with n larger than the table."""
    for i, n in enumerate([1, 4, 10, 99]):
        df = _draw(SEED + i)
        _check(top(df, n), _expected(df, n), "order", "product", "amount")`),
    wrong: [but(S.top, ['["amount", "order"], ascending=[False, True]', '"amount", ascending=False']), but(S.top, ["ascending=[False, True]", "ascending=False"]), but(S.top, ["ascending=[False, True]", "ascending=True"]), but(S.top, [".head(n)", ".head(5)"]), but(S.top, ['["amount", "order"], ascending=[False, True]', '["price", "order"], ascending=[False, True]'])],
    hints: [
      "First add the amount with assign, then sort by it: sort_values(\"amount\", ascending=False).",
      "Two columns, each with its own direction: sort_values([\"amount\", \"order\"], ascending=[False, True]).",
      "Then choose the columns with a list, table[[\"order\", \"product\", \"amount\"]], and keep the first rows with .head(n).",
    ],
    docs: [["table.sort_values(columns, ascending=…)", "Returns a sorted table. With two columns, the second one decides when the first ones are equal."], [".head(n)", "The first n rows, or all of them if there are fewer."]],
    takeaway: "A ranking says what happens to equals. If you do not choose, chance does.",
    skill: "python.pandas-selecting.write",
  }),
  step({
    id: "py3.pd-missing",
    title: "Two customers did not answer",
    concepts: ["pandas-cleaning", "data-validation"],
    goal: "Count what is missing, and keep it out of the average.",
    files: { "reviews.csv": REVIEWS },
    instructions: [
      "reviews.csv has one row per review, but some customers gave no rating. The cell is empty in the file, and pandas shows NaN.",
      "Write summary(reviews), a dictionary: \"reviews\" (number of rows), \"rated\" (rows with a rating) and \"average\" (average of the known ratings, 2 decimals; None if there is no rating at all).",
      "Write to_ask(reviews): the list of the order numbers without a rating, in the order of the table.",
    ],
    starter: start('def summary(reviews):\n    reviews = reviews.fillna(0)\n    return {"reviews": len(reviews), "rated": len(reviews), "average": reviews["rating"].mean()}\n\n\ndef to_ask(reviews):\n    ...', S.missing),
    solution: S.missing,
    tests: tests(`
def _reviews(*ratings):
    return _table(["order", "rating", "comment"], [(200 + i, float("nan") if r is None else float(r), None) for i, r in enumerate(ratings)])

def _expected(ratings):
    known = [r for r in ratings if r is not None]
    return {"reviews": len(ratings), "rated": len(known), "average": _round(sum(known) / len(known), 2) if known else None}

def _compare(ratings):
    got, expected = summary(_reviews(*ratings)), _expected(ratings)
    assert isinstance(got, dict) and set(got) == set(expected), f"summary must give a dictionary with: reviews, rated, average. Yours: {got}."
    for key in expected:
        assert _same(_plain(got[key]), expected[key]), f"{key}: expected {expected[key]}, yours is {got[key]}. The ratings were: {ratings}."`, `
def test_summary():
    """In the file: 7 reviews, 5 with a rating, and an average of 4."""
    got = summary(_pd.read_csv("/data/reviews.csv"))
    assert got == {"reviews": 7, "rated": 5, "average": 4.0}, f"Yours: {got}."

def test_no_rating():
    """Without any rating, the average is None: neither 0 nor nan."""
    got = summary(_reviews(None, None))
    assert got["average"] is None, f"Yours: {got['average']}."
    _compare([None, None])

def test_to_ask():
    """The two orders to ask again are 104 and 107."""
    got = to_ask(_pd.read_csv("/data/reviews.csv"))
    assert got == [104, 107], f"Expected: [104, 107]. Yours: {got}."

def test_new_data():
    """Other ratings, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(4):
        ratings = [r.choice([None, 1, 2, 3, 4, 5]) for _ in range(9)] + [None, 5]
        _compare(ratings)
        got = to_ask(_reviews(*ratings))
        expected = [200 + i for i, x in enumerate(ratings) if x is None]
        assert list(got) == expected, f"Expected: {expected}. Yours: {got}."`),
    wrong: [
      but(S.missing, ['reviews["rating"].dropna()', 'reviews["rating"].fillna(0)']),
      but(S.missing, [" if len(known) else None", ""]),
      but(S.missing, ['reviews["rating"].dropna()', 'reviews.dropna()["rating"]']),
      but(S.missing, ['reviews["rating"].isna()', 'reviews["rating"] == None']),
      but(S.missing, ['reviews["rating"].isna()', 'reviews["comment"].isna()']),
    ],
    hints: [
      "fillna(0) says “these customers gave 0”. They said nothing: leave them out with reviews[\"rating\"].dropna().",
      "len(known) counts the known ratings and known.mean() averages them. On an empty column, mean() gives nan: test len(known) first.",
      "reviews[\"rating\"].isna() is True where the rating is missing. Use it in .loc, then .tolist() on the column order.",
    ],
    docs: [["What NaN means", "“Not a number”: how pandas shows a missing value. NaN == NaN is False, so use isna() and notna()."], ["dropna(), fillna(value)", "Leave out the missing values, or replace them. On a whole table, dropna() drops a row as soon as any cell is empty."], ["mean(), sum(), count()", "They skip the missing values."]],
    takeaway: "No answer is not a zero. Say how many are missing, next to the average.",
    skill: "python.pandas-cleaning.write",
    objectives: { test_to_ask: "python.pandas-selecting.write", test_no_rating: "python.data-validation.write" },
  }),
  step({
    id: "py3.pd-groups",
    title: "One row per channel",
    mobile: ["py-10", "py-data-1"],
    concepts: ["pandas-aggregating"],
    goal: "Group rows, and compute several figures for each group.",
    instructions: [
      "Write by_channel(orders): one row per channel, for paid orders only.",
      "Columns: channel, orders (number of orders), revenue (sum of quantity × price) and average (average amount of an order, 2 decimals).",
      "Highest revenue first. For the same revenue, in the alphabetical order of the channels.",
    ],
    starter: start('def by_channel(orders):\n    return orders.groupby("channel")["quantity"].sum()', S.groups),
    solution: S.groups,
    tests: tests(`
def _expected(df):
    amounts = {}
    for o in _paid(df):
        amounts.setdefault(o["channel"], []).append(o["quantity"] * o["price"])
    rows = [(c, len(a), sum(a), _round(sum(a) / len(a), 2)) for c, a in amounts.items()]
    return sorted(rows, key=lambda row: (-row[2], row[0]))`, `
def test_example():
    """The three channels of the file, with their figures."""
    df = _pd.read_csv("/data/orders.csv")
    _check(by_channel(df), _expected(df), "channel", "orders", "revenue", "average")

def test_small_table():
    """A cancelled order counts nowhere, and equal revenues are in alphabetical order."""
    df = _orders(("Social", "Oak lamp", 1, 24, "paid"), ("Email", "Oak box", 2, 12, "paid"), ("Search", "Harbor table", 1, 120, "cancelled"), ("Social", "Oak box", 1, 12, "cancelled"))
    _check(by_channel(df), [("Email", 1, 24, 24), ("Social", 1, 24, 24)], "channel", "orders", "revenue", "average")

def test_new_data():
    """Other orders, different at every test run."""
    for i in range(4):
        df = _draw(SEED + i)
        _check(by_channel(df), _expected(df), "channel", "orders", "revenue", "average")`),
    wrong: [but(S.groups, ['orders[orders["status"] == "paid"]', "orders"]), but(S.groups, ['orders=("order", "count")', 'orders=("quantity", "sum")']), but(S.groups, ['average=("amount", "mean")', 'average=("price", "mean")']), but(S.groups, ["ascending=[False, True]", "ascending=[True, True]"]), but(S.groups, ['revenue=("amount", "sum")', 'revenue=("price", "sum")'])],
    hints: [
      "First the rows (paid only) and the column amount, then groupby(\"channel\").",
      ".agg(orders=(\"order\", \"count\"), revenue=(\"amount\", \"sum\"), …): new name = (column, computation).",
      "groupby(\"channel\", as_index=False) keeps channel as a column. Finish with sort_values on two columns.",
    ],
    docs: [["groupby(column).agg(name=(column, \"sum\"), …)", "One row per group, one new column per computation: \"sum\", \"mean\", \"count\", \"max\"…"], ["as_index=False", "Keeps the group as an ordinary column. Without it, the group becomes the index, on the left of the table."], ["df[\"average\"].round(2)", "Rounds a whole column."]],
    takeaway: "Choose the rows, compute the columns, group, then sort: one line for each step.",
    skill: "python.pandas-aggregating.write",
  }),
  step({
    id: "py3.pd-shares",
    title: "A share of what?",
    concepts: ["pandas-aggregating"],
    goal: "Compare each row with the total of its own group.",
    instructions: [
      "Write shares(orders), for paid orders only: one row per channel and product, with their revenue and the share of this product in the revenue of its channel.",
      "Columns: channel, product, revenue and share, in % with 1 decimal. In each channel, the shares make 100.",
      "Sort by channel, then highest revenue first, then by product.",
    ],
    starter: start('def shares(orders):\n    paid = orders[orders["status"] == "paid"]\n    paid = paid.assign(revenue=paid["quantity"] * paid["price"])\n    result = paid.groupby(["channel", "product"], as_index=False)["revenue"].sum()\n    result["share"] = 100 * result["revenue"] / result["revenue"].sum()\n    return result', S.shares),
    solution: S.shares,
    tests: tests(`
def _expected(df):
    revenue, total = {}, {}
    for o in _paid(df):
        amount = o["quantity"] * o["price"]
        revenue[o["channel"], o["product"]] = revenue.get((o["channel"], o["product"]), 0) + amount
        total[o["channel"]] = total.get(o["channel"], 0) + amount
    rows = [(c, p, r, _round(100 * r / total[c], 1)) for (c, p), r in revenue.items()]
    return sorted(rows, key=lambda row: (row[0], -row[2], row[1]))

def _no_tie(seed):
    """Orders without a share like 12.25, which can be rounded to 12.2 or to 12.3."""
    df = _draw(seed)
    total = {}
    for c, _, r, _ in _expected(df):
        total[c] = total.get(c, 0) + r
    tie = any(2000 * r % total[c] == 0 and 1000 * r % total[c] for c, _, r, _ in _expected(df))
    return _no_tie(seed + 1000) if tie else df`, `
def test_example():
    """The file: each product compared with its own channel."""
    df = _pd.read_csv("/data/orders.csv")
    _check(shares(df), _expected(df), "channel", "product", "revenue", "share")

def test_two_channels():
    """75 and 25 in one channel, 100 in the other."""
    df = _orders(("Email", "Oak box", 1, 25, "paid"), ("Email", "Oak lamp", 1, 75, "paid"), ("Social", "Oak lamp", 4, 100, "paid"), ("Social", "Oak box", 1, 25, "cancelled"))
    _check(shares(df), [("Email", "Oak lamp", 75, 75), ("Email", "Oak box", 25, 25), ("Social", "Oak lamp", 400, 100)], "channel", "product", "revenue", "share")

def test_new_data():
    """Other orders, different at every test run."""
    for i in range(4):
        df = _no_tie(SEED + i)
        _check(shares(df), _expected(df), "channel", "product", "revenue", "share")`),
    wrong: [but(S.shares, ['result.groupby("channel")["revenue"].transform("sum")', 'result["revenue"].sum()']), but(S.shares, ['result.groupby("channel")["revenue"].transform("sum")', 'result.groupby("channel")["revenue"].transform("max")']), but(S.shares, ['result.groupby("channel")["revenue"].transform("sum")', 'result.groupby("product")["revenue"].transform("sum")']), but(S.shares, ["100 * result", "result"]), but(S.shares, ["ascending=[True, False, True]", "ascending=True"])],
    hints: [
      "The start code divides by the total of the shop. You need the total of the channel, on every row.",
      "result.groupby(\"channel\")[\"revenue\"].transform(\"sum\") gives, for each row, the total of its channel.",
      "Then 100 * result[\"revenue\"] / channel_total, .round(1), and sort_values on three columns.",
    ],
    docs: [["transform(\"sum\")", "Computes for each group, but keeps one value per row — so you can divide row by row. sum() alone would give one row per group."], ["Percentages", "Always say of what: “40% of the revenue of this channel” and “40% of the shop” are two different facts."]],
    takeaway: "agg gives one row per group; transform gives each row the figure of its group.",
    skill: "python.pandas-aggregating.write",
  }),
  step({
    id: "py3.pd-merge",
    title: "Bring the category from another file",
    mobile: ["py-11", "py-data-1"],
    concepts: ["pandas-joining", "pandas-aggregating"],
    goal: "Join two tables without losing the orders that have no match.",
    files: { "orders.csv": ORDERS, "products.csv": PRODUCTS },
    instructions: [
      "The category of each product is in products.csv. The file is not complete: a new product is not in it yet.",
      "Write by_category(orders, products): the revenue of paid orders (quantity × price) for each category. Columns: category and revenue.",
      "A product without a category counts in the category Unknown. The total must be the same as before the join.",
      "Highest revenue first, then in the alphabetical order of the categories.",
    ],
    starter: start('def by_category(orders, products):\n    return orders.merge(products, on="product")', S.merge),
    solution: S.merge,
    tests: tests(`
def _expected(orders, products):
    kind = dict(_rows(products))
    revenue = {}
    for o in _paid(orders):
        c = kind.get(o["product"], "Unknown")
        revenue[c] = revenue.get(c, 0) + o["quantity"] * o["price"]
    return sorted(revenue.items(), key=lambda row: (-row[1], row[0]))`, `
def test_example():
    """The categories of the file, with one product that has none."""
    orders, products = _pd.read_csv("/data/orders.csv"), _pd.read_csv("/data/products.csv")
    _check(by_category(orders, products), _expected(orders, products), "category", "revenue")

def test_nothing_lost():
    """Orders of an unknown product are still in the total."""
    orders = _orders(("Search", "Oak lamp", 1, 24, "paid"), ("Search", "New chair", 1, 90, "paid"), ("Email", "Oak box", 1, 12, "cancelled"))
    products = _table(["product", "category"], [("Oak lamp", "Lamps"), ("Oak box", "Storage")])
    _check(by_category(orders, products), [("Unknown", 90), ("Lamps", 24)], "category", "revenue")

def test_new_data():
    """Other orders and other lists of products, different at every test run."""
    kinds = {"Oak lamp": "Lamps", "Desk lamp": "Lamps", "Oak box": "Storage", "Pine shelf": "Storage", "Harbor table": "Tables", "Cork board": "Office", "Wine rack": "Storage"}
    for i in range(4):
        orders = _draw(SEED + i)
        products = _table(["product", "category"], _random.Random(SEED + i).sample(list(kinds.items()), 5))
        _check(by_category(orders, products), _expected(orders, products), "category", "revenue")`),
    wrong: [but(S.merge, [', how="left"', ""]), but(S.merge, ['how="left"', 'how="right"']), but(S.merge, ['    full["category"] = full["category"].fillna("Unknown")\n', ""]), but(S.merge, ['orders[orders["status"] == "paid"]', "orders"]), but(S.merge, ['how="left"', 'how="outer"'])],
    hints: [
      "Run the start code and count: 12 orders before, 11 after. merge keeps only the products found in both tables.",
      "merge(products, on=\"product\", how=\"left\") keeps every row of the first table. The category is NaN when there is no match.",
      "groupby leaves NaN out, so name it first: full[\"category\"].fillna(\"Unknown\"). Then group, sum and sort.",
    ],
    docs: [["left.merge(right, on=\"column\", how=…)", "Puts together the rows with the same value. \"inner\" (the default) keeps the matches only; \"left\" keeps every row of the first table."], ["Check a join", "Compare the number of rows and the total before and after. indicator=True adds a column that says where each row comes from."]],
    takeaway: "After each merge, two questions: are all my rows here, and is the total the same?",
    skill: "python.pandas-joining.write",
    objectives: { test_nothing_lost: "python.data-validation.write" },
  }),
  step({
    id: "py3.pd-repeated",
    kind: "debug",
    title: "Repair: we sold twice as much as we did",
    mobile: ["py-11"],
    concepts: ["pandas-joining", "pandas-aggregating"],
    goal: "A merge can also repeat rows. Find why, and repair it.",
    files: { "orders.csv": ORDERS, "stock.csv": STOCK },
    instructions: [
      "stock.csv holds the stock of each product in each place: Lyon, Porto, or both.",
      "sold_and_stock(orders, stock) must give one row per product sold in paid orders: product, sold (quantity) and stock (both places together), in the alphabetical order of the products.",
      "It runs without an error. But only four Oak lamps were sold, and the table says eight. Find why, and repair the function.",
    ],
    starter: S.repeatedBad,
    solution: S.repeated,
    tests: tests(`
def _expected(orders, stock):
    sold, left = {}, {}
    for o in _paid(orders):
        sold[o["product"]] = sold.get(o["product"], 0) + o["quantity"]
    for product, _, n in _rows(stock):
        left[product] = left.get(product, 0) + n
    return [(p, sold[p], left[p]) for p in sorted(sold)]`, `
def test_sold():
    """A product kept in two places and sold twice: 3 sold and 12 in stock."""
    orders = _orders(("Search", "Oak lamp", 1, 24, "paid"), ("Email", "Oak lamp", 2, 24, "paid"), ("Email", "Oak lamp", 9, 24, "cancelled"))
    stock = _table(["product", "place", "stock"], [("Oak lamp", "Lyon", 8), ("Oak lamp", "Porto", 4)])
    _check(sold_and_stock(orders, stock), [("Oak lamp", 3, 12)], "product", "sold", "stock")

def test_example():
    """The two files of the exercise."""
    orders, stock = _pd.read_csv("/data/orders.csv"), _pd.read_csv("/data/stock.csv")
    _check(sold_and_stock(orders, stock), _expected(orders, stock), "product", "sold", "stock")

def test_new_data():
    """Other orders and another stock, different at every test run."""
    names = ["Oak lamp", "Desk lamp", "Oak box", "Pine shelf", "Harbor table", "Cork board", "Wine rack"]
    for i in range(4):
        r = _random.Random(SEED + i)
        stock = _table(["product", "place", "stock"], [(n, place, r.choice([3, 3, 5, 8])) for n in names for place in r.sample(["Lyon", "Porto", "Ghent"], r.randint(1, 3))])
        orders = _draw(SEED + i)
        _check(sold_and_stock(orders, stock), _expected(orders, stock), "product", "sold", "stock")`),
    wrong: [
      but(S.repeatedBad, ["paid.merge(stock,", 'paid.merge(stock.drop_duplicates("product"),']),
      but(S.repeatedBad, ['paid.merge(stock, on="product")', 'paid.merge(stock, on="product").drop_duplicates("order")']),
      but(S.repeatedBad, ['stock=("stock", "sum")', 'stock=("stock", "max")']),
      but(S.repeated, ['orders[orders["status"] == "paid"]', "orders"]),
      but(S.repeated, ['stock=("stock", "sum")', 'stock=("stock", "first")']),
    ],
    hints: [
      "Print the merged table for Oak lamp. How many rows are there for order 101?",
      "stock has two rows for Oak lamp, so each order appears twice — and each stock appears once per order. Both sums are wrong.",
      "Make one row per product on each side first (two groupby), then merge the two small tables.",
    ],
    docs: [["A merge repeats rows", "Each row of the left table is copied for every match on the right: 3 orders and 2 places make 6 rows."], ["validate=\"one_to_one\"", "merge then stops with an error if a key appears twice. \"many_to_one\" allows repeats on the left only."]],
    takeaway: "One row per key on each side, then merge. validate= checks it for you.",
    skill: "python.pandas-joining.write",
  }),
  step({
    id: "py3.pd-pivot",
    title: "Months down, channels across",
    mobile: ["py-11"],
    concepts: ["pandas-aggregating"],
    goal: "Turn a long list into the table that people like to read.",
    instructions: [
      "Write month_table(orders), for paid orders only: one row per month (like 2026-01), one column per channel, and in each cell the revenue (quantity × price).",
      "The months are the index of the table, in the order of time. A channel that sold nothing in a month shows 0, not NaN.",
    ],
    starter: start('def month_table(orders):\n    paid = orders[orders["status"] == "paid"]\n    paid = paid.assign(revenue=paid["quantity"] * paid["price"])\n    return paid.pivot_table(index="day", columns="channel", values="revenue")', S.pivot),
    solution: S.pivot,
    tests: tests(`
def _look(got, df):
    assert isinstance(got, _pd.DataFrame), "Your function must return a table (DataFrame)."
    cells = {}
    for o in _paid(df):
        key = (o["day"][:7], o["channel"])
        cells[key] = cells.get(key, 0) + o["quantity"] * o["price"]
    months, channels = sorted({m for m, _ in cells}), sorted({c for _, c in cells})
    mine = [str(m) for m in got.index]
    assert mine == months, f"The index must hold the months {months}. Yours: {mine[:6]}."
    assert sorted(map(str, got.columns)) == channels, f"One column per channel is expected: {channels}. Yours: {list(got.columns)}."
    for m in months:
        for c in channels:
            value, expected = got.loc[got.index[mine.index(m)], c], cells.get((m, c), 0)
            assert not _pd.isna(value), f"{m}, {c}: nothing was sold. Expected 0, yours is NaN."
            assert _same(_plain(value), expected), f"{m}, {c}: expected {expected}, yours is {_plain(value)}."`, `
def test_example():
    """The table of the file, month by month."""
    df = _pd.read_csv("/data/orders.csv")
    _look(month_table(df), df)

def test_several_orders():
    """Two orders of the same month and channel are added up, not averaged."""
    df = _orders(("Search", "Oak lamp", 1, 24, "paid"), ("Search", "Desk lamp", 1, 50, "paid"), ("Email", "Oak box", 1, 12, "cancelled"))
    _look(month_table(df), df)

def test_new_data():
    """Other orders, different at every test run."""
    for i in range(4):
        df = _draw(SEED + i, 14)
        _look(month_table(df), df)`),
    wrong: [but(S.pivot, [', aggfunc="sum"', ""]), but(S.pivot, [", fill_value=0", ""]), but(S.pivot, [".str[:7]", ".str[5:7]"]), but(S.pivot, ['orders[orders["status"] == "paid"]', "orders"]), but(S.pivot, ['index="month", columns="channel"', 'index="channel", columns="month"'])],
    hints: [
      "The month is the start of the text: paid[\"day\"].str[:7] gives 2026-01. Add it as a column.",
      "pivot_table averages unless you say otherwise. Ask for aggfunc=\"sum\".",
      "Empty cells: fill_value=0.",
    ],
    docs: [["pivot_table(index=…, columns=…, values=…, aggfunc=…, fill_value=…)", "index makes the rows, columns the columns, values fill the cells. The default computation is the average."], [".str", "Text methods for a whole column: .str[:7], .str.lower(), .str.strip()…"]],
    takeaway: "pivot_table averages by default. For money, ask for the sum.",
    skill: "python.pandas-aggregating.write",
  }),
  {
    id: "py3.pd-predict",
    version: 1,
    kind: "questions",
    title: "What does this line give?",
    mobile: ["py-data-1"],
    concepts: ["pandas-selecting", "pandas-aggregating", "pandas-joining"],
    goal: "Read short pandas code, and say what it returns before you run it.",
    instructions: ["Read the two tables and answer. Nothing runs here: work it out."],
    code: `sales                              places
  product   channel  amount          product   place
0 lamp      Search     40          0 lamp      Lyon
1 lamp      Email      20          1 lamp      Porto
2 box       Search    NaN          2 shelf     Lyon
3 shelf     Email      30`,
    questions: [
      { id: "q_mean", prompt: "sales[\"amount\"].mean()", options: ["22.5: the total of 90 shared by 4 rows", "nan, because one amount is missing", "30: the total of 90 shared by 3 rows", "An error, because one amount is missing"], answer: 2, explain: "mean() skips NaN in the total and in the count. If the missing amount is really 0, write it before: fillna(0) gives 22.5.", skill: "python.pandas-aggregating.interpret" },
      { id: "q_merge", prompt: "len(sales.merge(places, on=\"product\"))", options: ["5 rows", "4 rows", "7 rows", "3 rows"], answer: 0, explain: "Each of the 2 lamp rows matches 2 places: 4 rows. shelf matches 1. box matches nothing and disappears. 4 + 1 = 5.", skill: "python.pandas-aggregating.interpret" },
      { id: "q_filter", prompt: "sales[sales[\"amount\"] < 35]. Which products are left?", options: ["lamp, box and shelf", "box and shelf", "lamp only", "lamp and shelf"], answer: 3, explain: "20 (lamp) and 30 (shelf). NaN < 35 is False, so box is dropped without a word.", skill: "python.pandas-aggregating.interpret" },
      { id: "q_count", prompt: "sales.groupby(\"channel\")[\"amount\"].count() gives 1 for Search. Why not 2?", options: ["count() leaves out the first row of a group", "count() counts the known values. size() counts the rows.", "The two Search rows have the same product", "groupby keeps one row per product"], answer: 1, explain: "The amount of box is missing. count() of a column skips it; size() would give 2.", skill: "python.pandas-aggregating.interpret" },
      { id: "q_sort", prompt: "A colleague writes sales.sort_values(\"amount\") on one line, then prints sales on the next. What do they see?", options: ["The table in its first order", "The table sorted, smallest amount first", "The table sorted, without the box", "Only the column amount, sorted"], answer: 0, explain: "sort_values returns a new table and leaves sales as it was. Keep the result: sales = sales.sort_values(\"amount\").", skill: "python.pandas-aggregating.interpret" },
      { id: "q_total", prompt: "After the merge with places, a colleague adds up amount and finds 150. The total of sales is 90. What should the report say?", options: ["150, the most recent figure", "120, the average of the two totals", "90: the merge repeats the two lamp rows", "150, with the box counted as 0"], answer: 2, explain: "Each lamp sale appears once per place, so its 60 is counted twice. Add up before the merge, or make places one row per product.", skill: "python.pandas-aggregating.interpret" },
    ],
    hints: ["Work row by row on paper: the tables are short on purpose.", "A comparison with NaN is always False.", "In a merge, each row on the left is copied once per match on the right."],
    docs: [["Returned, not changed", "Most pandas methods give back a new table: sort_values, assign, merge, dropna. The first table stays as it was."]],
    takeaway: "Say how many rows you expect, then run. A surprise is a bug found early.",
  },
];
