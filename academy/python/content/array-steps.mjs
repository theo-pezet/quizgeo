// First steps with NumPy arrays: one operation for a whole column, masks,
// rows and columns, shapes that do not fit, views, scores. Before the
// Statistics module, which imports NumPy in its first line, and long before
// Towards AI Engineering, where every function also checks its inputs.
import { but } from "./web-steps.mjs";

const step = (e) => ({ version: 1, kind: "function", mobile: ["py-ia-1"], requires: ["numpy"], ...e });

const KIT = `import random as _random
import numpy as _np

def _same(got, expected, what="Your function"):
    assert got is not None and got is not ..., f"{what} gives nothing back. Is the return missing?"
    got, expected = _np.asarray(got), _np.asarray(expected)
    assert got.dtype != object, f"{what}: the result is not made of numbers."
    assert got.shape == expected.shape, f"{what}: the shape {expected.shape} is expected. Yours is {got.shape}."
    if got.dtype == bool or expected.dtype == bool:
        ok = (got == expected).all()
    else:
        ok = _np.allclose(got, expected, atol=1e-6, equal_nan=True)
    assert ok, f"{what}: expected {expected.round(3).tolist()}. Yours: {got.round(3).tolist()}."

def _pair(got, what):
    assert got is not None and got is not ..., "Your function gives nothing back. Is the return missing?"
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Two results are expected: {what}."
    return got

`;
const tests = (body) => KIT + body.trim() + "\n";

const S = {
  whole: `import numpy as np


def with_tax(prices, percent):
    return (prices * (1 + percent / 100)).round(2)


prices = np.array([24, 12, 120, 35])
print(prices * 2)
print(with_tax(prices, 20))
`,
  mask: `import numpy as np


def big_orders(amounts, limit):
    big = amounts >= limit
    return big.sum(), amounts[big].sum()


amounts = np.array([48, 12, 35, 120, 50, 9])
print(amounts >= 50)
print(big_orders(amounts, 50))
`,
  table: `import numpy as np


def totals(sales):
    return sales.sum(axis=1), sales.sum(axis=0)


# One row per product, one column per day.
sales = np.array([
    [3, 0, 5, 2],
    [1, 4, 0, 6],
    [2, 2, 2, 2],
])
print(sales.shape)
print(totals(sales))
`,
  corner: `import numpy as np


def weekend(sales):
    return sales[:, -2:]


def without_first_product(sales):
    return sales[1:]


# One row per product, one column per day, from Monday to Sunday.
sales = np.array([
    [3, 0, 5, 2, 4, 9, 7],
    [1, 4, 0, 6, 2, 8, 5],
    [2, 2, 2, 2, 2, 1, 0],
])
print(weekend(sales))
print(without_first_product(sales))
`,
  shares: `import numpy as np


def shares(sales):
    per_product = sales.sum(axis=1).reshape(-1, 1)
    return sales / per_product


sales = np.array([
    [3, 0, 5, 2],
    [1, 4, 0, 5],
    [2, 2, 2, 2],
])
print(shares(sales))
`,
  copy: `import numpy as np


def without_bad_day(visits, day):
    fixed = visits.copy()
    fixed[day] = 0
    return fixed


visits = np.array([120, 95, 4000, 130])
print(without_bad_day(visits, 2))
print(visits)   # the first figures must stay as they were
`,
  scores: `import numpy as np


def estimates(rooms, prices, start):
    return rooms @ prices + start


# One row per room: chairs, tables, lamps.
rooms = np.array([
    [4, 1, 2],
    [0, 2, 1],
])
prices = np.array([35, 120, 24])
print(estimates(rooms, prices, 50))
`,
  scale: `import numpy as np


def same_scale(table):
    return (table - table.mean(axis=0)) / table.std(axis=0)


# One row per customer: orders, euros spent.
customers = np.array([
    [1, 24.0],
    [3, 180.0],
    [2, 96.0],
    [6, 700.0],
])
print(same_scale(customers))
`,
};
const SHARES_BAD = but(S.shares, [".reshape(-1, 1)", ""]);
const COPY_BAD = but(S.copy, ["visits.copy()", "visits"]);

export const ARRAY_STEPS = {
  id: "arrays-first-steps",
  title: "NumPy: a whole table at once",
  summary: "Compute on a column or a table without a loop: masks, rows and columns, shapes that do not fit, copies, scores. Small tables that you can check by hand.",
  recap: "NumPy is under pandas, statistics and machine learning. Here: one idea at a time, before the modules that use it from their first line.",
  exercises: [
    step({
      id: "py9.array-whole",
      title: "All the prices at once",
      concepts: ["numpy-arrays", "arithmetic-operators"],
      goal: "Change every value of a column with one operation.",
      instructions: [
        "With a list, you need a loop to change each price. A NumPy array does the operation on every value: prices * 2 doubles them all.",
        "Write with_tax(prices, percent). Add the tax to every price: with 20 percent, 24 becomes 28.8. Round to 2 decimals with .round(2).",
        "Then try [24, 12] * 2 with a normal list, and look at the difference.",
      ],
      starter: `import numpy as np


def with_tax(prices, percent):
    ...


prices = np.array([24, 12, 120, 35])
print(prices * 2)
print(with_tax(prices, 20))
`,
      solution: S.whole,
      tests: tests(`
def test_example():
    """20 percent of tax on four prices."""
    _same(with_tax(_np.array([24, 12, 120, 35]), 20), [28.8, 14.4, 144, 42])

def test_rounded():
    """The result has at most 2 decimals."""
    _same(with_tax(_np.array([19.99, 0.35]), 5.5), [21.09, 0.37])

def test_prices_unchanged():
    """The array you receive stays as it was."""
    prices = _np.array([10.0, 20.0])
    with_tax(prices, 10)
    _same(prices, [10, 20], "After your function, the array of prices")

def test_new_data():
    """Other prices, different at every test run."""
    r = _random.Random(SEED)
    prices, percent = [r.randint(1, 300) for _ in range(6)], r.choice([5, 10, 21])
    _same(with_tax(_np.array(prices), percent), _np.array(prices) * (100 + percent) / 100)`),
      wrong: [
        but(S.whole, ["(prices * (1 + percent / 100)).round(2)", "(prices + percent).round(2)"]),
        but(S.whole, ["(prices * (1 + percent / 100)).round(2)", "(prices * percent / 100).round(2)"]),
        but(S.whole, [".round(2)", ""]),
        but(S.whole, ["    return (prices * (1 + percent / 100)).round(2)", "    prices *= 2\n    return prices"]),
      ],
      hints: [
        "For one price: price * (1 + percent / 100). For the whole array, it is written the same way.",
        "prices * (1 + percent / 100) gives a new array. No loop is needed.",
        "return (prices * (1 + percent / 100)).round(2). The parentheses are around the whole product.",
      ],
      docs: [["np.array([24, 12])", "Makes an array from a list. All its values have the same type."], ["List and array", "[24, 12] * 2 repeats the list: [24, 12, 24, 12]. np.array([24, 12]) * 2 computes: [48 24]."]],
      takeaway: "One operation for the whole column: shorter to read, and fast with a million values.",
      skill: "python.numpy-arrays.write",
    }),
    step({
      id: "py9.array-mask",
      title: "Only the large orders",
      concepts: ["numpy-arrays", "comparisons-and-logic"],
      goal: "Choose values with a condition, and count them.",
      instructions: [
        "amounts >= 50 compares every value. It gives an array of True and False, as long as the first one. This is called a mask.",
        "A mask does two things. amounts[mask] keeps the values where it is True. mask.sum() counts the True, because True is worth 1.",
        "Write big_orders(amounts, limit): give back the number of orders of at least this limit, then the total of their amounts.",
      ],
      starter: `import numpy as np


def big_orders(amounts, limit):
    ...


amounts = np.array([48, 12, 35, 120, 50, 9])
print(amounts >= 50)
print(big_orders(amounts, 50))
`,
      solution: S.mask,
      tests: tests(`
def _check(amounts, limit, count, total):
    got = _pair(big_orders(_np.array(amounts), limit), "the number of orders, then their total")
    _same(got[0], count, "Number of orders")
    _same(got[1], total, "Total")

def test_example():
    """120 and 50 are at least 50: 2 orders, €170."""
    _check([48, 12, 35, 120, 50, 9], 50, 2, 170)

def test_none():
    """No order reaches the limit: 0 and 0."""
    _check([10, 20], 500, 0, 0)

def test_new_data():
    """Other amounts, different at every test run."""
    r = _random.Random(SEED)
    amounts = [r.randint(5, 200) for _ in range(12)]
    limit = amounts[3]
    big = [a for a in amounts if a >= limit]
    _check(amounts, limit, len(big), sum(big))`),
      wrong: [
        but(S.mask, ["amounts >= limit\n", "amounts > limit\n"]),
        but(S.mask, ["big.sum(), amounts[big].sum()", "amounts[big].sum(), big.sum()"]),
        but(S.mask, ["big.sum(), amounts[big].sum()", "len(big), amounts[big].sum()"]),
        but(S.mask, ["big.sum(), amounts[big].sum()", "big.sum(), big.sum()"]),
        but(S.mask, ["big.sum(), amounts[big].sum()", "big.sum(), amounts[big]"]),
      ],
      hints: [
        "Start with the mask: big = amounts >= limit.",
        "big.sum() counts. len(big) would give the number of all the orders.",
        "return big.sum(), amounts[big].sum()",
      ],
      docs: [["A mask", "An array of True and False. amounts[mask] keeps the values, in the same order."], ["Two conditions", "(amounts >= 50) & (amounts < 100), with the parentheses. The word and does not work here."]],
      takeaway: "A condition on an array is an array too: use it to choose or to count.",
      skill: "python.numpy-arrays.write",
    }),
    step({
      id: "py9.array-table",
      title: "Rows or columns?",
      concepts: ["numpy-arrays"],
      goal: "Add up a table in the right direction.",
      instructions: [
        "sales has one row per product and one column per day. Its shape is (3, 4): 3 rows, then 4 columns.",
        "sales.sum() adds up everything. With axis, you say which direction disappears: axis=0 puts the rows together, axis=1 puts the columns together.",
        "Write totals(sales). Give back the total of each product, then the total of each day. For this table: 3 values, then 4 values.",
      ],
      starter: `import numpy as np


def totals(sales):
    ...


# One row per product, one column per day.
sales = np.array([
    [3, 0, 5, 2],
    [1, 4, 0, 6],
    [2, 2, 2, 2],
])
print(sales.shape)
print(totals(sales))
`,
      solution: S.table,
      tests: tests(`
def _check(sales):
    got = _pair(totals(_np.array(sales)), "the totals of the products, then the totals of the days")
    _same(got[0], [sum(row) for row in sales], "Totals of the products")
    _same(got[1], [sum(day) for day in zip(*sales)], "Totals of the days")

def test_example():
    """3 products and 4 days."""
    _check([[3, 0, 5, 2], [1, 4, 0, 6], [2, 2, 2, 2]])

def test_square():
    """2 products and 2 days: the shapes cannot help you here."""
    _check([[1, 2], [10, 20]])

def test_new_data():
    """Another table, different at every test run."""
    r = _random.Random(SEED)
    days = r.randint(5, 7)
    _check([[r.randint(0, 9) for _ in range(days)] for _ in range(r.randint(2, 4))])`),
      wrong: [
        but(S.table, ["sales.sum(axis=1), sales.sum(axis=0)", "sales.sum(axis=0), sales.sum(axis=1)"]),
        but(S.table, ["sales.sum(axis=1), sales.sum(axis=0)", "sales.sum(), sales.sum()"]),
        but(S.table, ["sales.sum(axis=1), sales.sum(axis=0)", "sales.mean(axis=1), sales.mean(axis=0)"]),
      ],
      hints: [
        "The total of a product adds up its days: the columns disappear, so axis=1.",
        "Check the length: with 3 products, the first result must have 3 values.",
        "return sales.sum(axis=1), sales.sum(axis=0)",
      ],
      docs: [["shape", "(rows, columns). sales.shape[0] is the number of rows."], ["axis", "The direction that disappears. A table (3, 4) with axis=0 gives 4 values, with axis=1 it gives 3. mean, max and min use it in the same way."]],
      takeaway: "Say the shape you expect before you run: it finds most mistakes of direction.",
      skill: "python.numpy-arrays.write",
      objectives: { test_square: "python.numpy-arrays.interpret" },
    }),
    step({
      id: "py9.array-part",
      title: "Saturday and Sunday",
      concepts: ["numpy-arrays", "slicing-and-comprehensions"],
      goal: "Take some rows or some columns of a table.",
      instructions: [
        "table[rows, columns] takes a part of the table. A colon alone means “all of them”: sales[:, 0] is Monday for all the products.",
        "Write weekend(sales): the last two columns, for all the products. Negative places count from the end, as in a list.",
        "Write without_first_product(sales): all the rows except the first one.",
      ],
      starter: `import numpy as np


def weekend(sales):
    ...


def without_first_product(sales):
    ...


# One row per product, one column per day, from Monday to Sunday.
sales = np.array([
    [3, 0, 5, 2, 4, 9, 7],
    [1, 4, 0, 6, 2, 8, 5],
    [2, 2, 2, 2, 2, 1, 0],
])
print(weekend(sales))
print(without_first_product(sales))
`,
      solution: S.corner,
      tests: tests(`
def _table(seed):
    r = _random.Random(seed)
    return [[r.randint(0, 9) for _ in range(7)] for _ in range(r.randint(3, 5))]

def test_weekend():
    """The two last columns, one row per product."""
    _same(weekend(_np.array([[3, 0, 5, 2, 4, 9, 7], [1, 4, 0, 6, 2, 8, 5], [2, 2, 2, 2, 2, 1, 0]])), [[9, 7], [8, 5], [1, 0]], "weekend")

def test_without_first():
    """All the products except the first one, with their seven days."""
    _same(without_first_product(_np.array([[3, 0, 5], [1, 4, 0], [2, 2, 2]])), [[1, 4, 0], [2, 2, 2]], "without_first_product")

def test_new_data():
    """Another table, different at every test run."""
    t = _table(SEED)
    _same(weekend(_np.array(t)), [row[5:] for row in t], "weekend")
    _same(without_first_product(_np.array(t)), t[1:], "without_first_product")`),
      wrong: [
        but(S.corner, ["sales[:, -2:]", "sales[-2:]"]),
        but(S.corner, ["sales[:, -2:]", "sales[:, -2]"]),
        but(S.corner, ["sales[:, -2:]", "sales[:, :2]"]),
        but(S.corner, ["sales[1:]", "sales[:, 1:]"]),
        but(S.corner, ["sales[1:]", "sales[1]"]),
      ],
      hints: [
        "Rows come first, columns second. For the weekend you keep all the rows: sales[:, …].",
        "-2: means “from the second-to-last to the end”.",
        "weekend: sales[:, -2:]. without_first_product: sales[1:].",
      ],
      docs: [["sales[0]", "The first row. The same as sales[0, :]."], ["sales[:, 0]", "The first column, for all the rows."], ["-2 and -2:", "sales[:, -2] is one column, Saturday. sales[:, -2:] is a table with two columns."]],
      takeaway: "Rows, comma, columns. A colon alone keeps everything.",
      skill: "python.numpy-arrays.write",
    }),
    step({
      id: "py9.array-shares",
      kind: "debug",
      title: "Repair: shapes that do not fit",
      concepts: ["numpy-arrays", "reading-tracebacks"],
      goal: "Divide each row by its own total.",
      instructions: [
        "We want to know when each product is sold: each row divided by its total, so that each row adds up to 1. The program stops with “operands could not be broadcast together”.",
        "sales has the shape (3, 4) and the totals have the shape (3,). NumPy compares shapes from the right: 4 against 3 does not fit.",
        "Give the totals the shape (3, 1), one row per product and a single column. Then each row meets its own total. .reshape(-1, 1) does this.",
        "Be careful with a table that has as many rows as columns: the first program does not stop, and gives wrong shares.",
      ],
      starter: SHARES_BAD,
      solution: S.shares,
      tests: tests(`
def _check(table):
    _same(shares(_np.array(table)), [[v / sum(row) for v in row] for row in table], "shares")

def test_example():
    """3 products and 4 days: each row adds up to 1."""
    _check([[3, 0, 5, 2], [1, 4, 0, 5], [2, 2, 2, 2]])

def test_square():
    """2 products and 2 days: no error message, but the right totals."""
    _check([[1, 3], [10, 30]])

def test_new_data():
    """Another table, different at every test run."""
    r = _random.Random(SEED)
    days = r.randint(2, 6)
    _check([[r.randint(1, 9) for _ in range(days)] for _ in range(r.randint(2, 6))])`),
      wrong: [
        SHARES_BAD,
        but(S.shares, ["sales.sum(axis=1).reshape(-1, 1)", "sales.sum(axis=0)"]),
        but(S.shares, ["sales.sum(axis=1).reshape(-1, 1)", "sales.sum()"]),
        but(S.shares, [".reshape(-1, 1)", ".reshape(1, -1)"]),
      ],
      hints: [
        "axis=1 is right: these are the totals of the products. Only their shape is a problem.",
        "Print sales.shape and per_product.shape. You need (3, 4) and (3, 1).",
        "per_product = sales.sum(axis=1).reshape(-1, 1)",
      ],
      docs: [["Broadcasting", "NumPy repeats a dimension of 1 to fit the other one: (3, 4) with (3, 1) works, and so does (3, 4) with (4,). (3, 4) with (3,) does not."], [".reshape(-1, 1)", "One column, and as many rows as needed: -1 means “compute it for me”."], ["keepdims=True", "sales.sum(axis=1, keepdims=True) gives the shape (3, 1) directly."]],
      takeaway: "When shapes do not fit, print them before you change anything.",
      skill: "python.numpy-arrays.interpret",
    }),
    step({
      id: "py9.array-copy",
      kind: "debug",
      title: "Repair: the figures that changed",
      concepts: ["numpy-arrays"],
      goal: "Correct a copy, and keep the first figures.",
      instructions: [
        "On day 2 a robot made 4,000 visits. without_bad_day replaces them with 0 for one report. But the first array changes too, and the next report is wrong.",
        "fixed = visits does not make a copy: it gives a second name to the same array.",
        "Repair the function: the result has 0 on this day, and visits stays as it was.",
      ],
      starter: COPY_BAD,
      solution: S.copy,
      tests: tests(`
def test_result():
    """The bad day is 0 in the result."""
    _same(without_bad_day(_np.array([120, 95, 4000, 130]), 2), [120, 95, 0, 130])

def test_first_figures_stay():
    """The array you gave still has its 4,000 visits."""
    visits = _np.array([120, 95, 4000, 130])
    without_bad_day(visits, 2)
    _same(visits, [120, 95, 4000, 130], "After your function, the first array")

def test_part_of_a_table():
    """It also works with a part of a table, and the table stays as it was."""
    table = _np.array([[5, 6, 7], [8, 9, 10]])
    _same(without_bad_day(table[1], 0), [0, 9, 10])
    _same(table, [[5, 6, 7], [8, 9, 10]], "After your function, the table")

def test_new_data():
    """Other visits, different at every test run."""
    r = _random.Random(SEED)
    visits, day = [r.randint(50, 200) for _ in range(9)], r.randint(0, 8)
    array = _np.array(visits)
    _same(without_bad_day(array, day), visits[:day] + [0] + visits[day + 1:])
    _same(array, visits, "After your function, the first array")`),
      wrong: [
        COPY_BAD,
        but(S.copy, ["visits.copy()", "visits[:]"]),
        but(S.copy, ["    fixed[day] = 0\n", ""]),
        but(S.copy, ["fixed[day] = 0", "fixed[fixed == fixed.max()] = 0"]),
        but(S.copy, ["    fixed = visits.copy()\n    fixed[day] = 0\n    return fixed", "    return np.delete(visits, day)"]),
      ],
      hints: [
        "Print visits before and after the call. Which line changes it?",
        "With a list, visits[:] makes a copy. With a NumPy array it does not: it is another view of the same values.",
        "fixed = visits.copy()",
      ],
      docs: [["array.copy()", "A new array with the same values. Change it as you like."], ["A view", "A part of an array, such as table[1] or visits[:3], shares its values with the array. If you change one, you change the other."]],
      takeaway: "Before you change an array that you received, make a copy.",
      skill: "python.numpy-arrays.write",
    }),
    step({
      id: "py9.array-scores",
      title: "Two rooms, three prices",
      concepts: ["numpy-arrays", "arithmetic-operators"],
      goal: "Multiply and add in one operation: the heart of many models.",
      instructions: [
        "Each row is a room to furnish: chairs, tables, lamps. prices has one price for each of these three columns.",
        "The first room costs 4 × 35 + 1 × 120 + 2 × 24 = 308. rooms @ prices does this calculation for every row.",
        "Write estimates(rooms, prices, start): the cost of each room, plus start, a fixed amount for the delivery.",
      ],
      starter: `import numpy as np


def estimates(rooms, prices, start):
    ...


# One row per room: chairs, tables, lamps.
rooms = np.array([
    [4, 1, 2],
    [0, 2, 1],
])
prices = np.array([35, 120, 24])
print(estimates(rooms, prices, 50))
`,
      solution: S.scores,
      tests: tests(`
def _check(rooms, prices, start):
    _same(estimates(_np.array(rooms), _np.array(prices), start), [sum(n * p for n, p in zip(row, prices)) + start for row in rooms], "estimates")

def test_example():
    """308 + 50 and 264 + 50."""
    _check([[4, 1, 2], [0, 2, 1]], [35, 120, 24], 50)

def test_no_delivery():
    """Without the fixed amount."""
    _check([[1, 0], [0, 1], [2, 2]], [10, 7], 0)

def test_new_data():
    """Other rooms and prices, different at every test run."""
    r = _random.Random(SEED)
    n = r.randint(2, 5)
    _check([[r.randint(0, 6) for _ in range(n)] for _ in range(r.randint(3, 6))], [r.randint(5, 90) for _ in range(n)], r.randint(5, 60))`),
      wrong: [
        but(S.scores, ["rooms @ prices + start", "rooms * prices + start"]),
        but(S.scores, ["rooms @ prices + start", "rooms @ prices"]),
        but(S.scores, ["rooms @ prices + start", "rooms @ (prices + start)"]),
        but(S.scores, ["rooms @ prices + start", "(rooms * prices).sum() + start"]),
      ],
      hints: [
        "rooms * prices multiplies and stops there: it still has three columns. @ also adds up each row.",
        "The result has one value per room. start is added to each of them.",
        "return rooms @ prices + start",
      ],
      docs: [["@", "Each row is multiplied by the prices, then added up. A table (2, 3) @ 3 prices gives 2 values. The middle numbers must be equal."], ["And in a model?", "A linear model does exactly this: columns are what we know, prices are its weights, and start is called the bias."]],
      takeaway: "table @ weights + start: you will see this line in every model.",
      skill: "python.numpy-arrays.write",
    }),
    step({
      id: "py9.array-scale",
      title: "Orders and euros on the same scale",
      concepts: ["numpy-arrays", "descriptive-statistics-in-python"],
      goal: "Compare columns that do not have the same unit.",
      instructions: [
        "One column counts orders, from 1 to 6. The other counts euros, from 24 to 700. If a program adds them up, it only sees the euros.",
        "Write same_scale(table). In each column, take away the average of the column, then divide by its standard deviation, table.std(axis=0).",
        "Each column then has an average of 0. A value of 1 means “one standard deviation above the average”, for orders and for euros.",
      ],
      starter: `import numpy as np


def same_scale(table):
    ...


# One row per customer: orders, euros spent.
customers = np.array([
    [1, 24.0],
    [3, 180.0],
    [2, 96.0],
    [6, 700.0],
])
print(same_scale(customers))
`,
      solution: S.scale,
      tests: tests(`
def _check(table):
    columns = []
    for column in zip(*table):
        m = sum(column) / len(column)
        sd = (sum((v - m) ** 2 for v in column) / len(column)) ** 0.5
        columns.append([(v - m) / sd for v in column])
    _same(same_scale(_np.array(table)), [list(row) for row in zip(*columns)], "same_scale")

def test_example():
    """Four customers and two columns."""
    _check([[1, 24.0], [3, 180.0], [2, 96.0], [6, 700.0]])

def test_square():
    """Two customers and two columns: by column, not by row."""
    _check([[1, 10.0], [3, 50.0]])

def test_table_unchanged():
    """The table you receive stays as it was."""
    table = _np.array([[1.0, 10.0], [3.0, 50.0]])
    same_scale(table)
    _same(table, [[1, 10], [3, 50]], "After your function, the table")

def test_new_data():
    """Another table, different at every test run."""
    r = _random.Random(SEED)
    _check([[r.randint(0, 9) + i, r.uniform(10, 900), i * 2.5] for i in range(6)])`),
      wrong: [
        but(S.scale, ["table.mean(axis=0)", "table.mean()"], ["table.std(axis=0)", "table.std()"]),
        but(S.scale, [" / table.std(axis=0)", ""]),
        but(S.scale, ["(table - table.mean(axis=0)) / table.std(axis=0)", "table - table.mean(axis=0) / table.std(axis=0)"]),
        but(S.scale, ["(table - table.mean(axis=0)) / table.std(axis=0)", "((table.T - table.mean(axis=1)) / table.std(axis=1)).T"]),
        but(S.scale, ["    return (table - table.mean(axis=0)) / table.std(axis=0)", "    average, sd = table.mean(axis=0), table.std(axis=0)\n    table -= average\n    return table / sd"]),
      ],
      hints: [
        "The average of each column is table.mean(axis=0): two values here, one per column.",
        "A table (4, 2) minus 2 values works: NumPy uses them for every row.",
        "return (table - table.mean(axis=0)) / table.std(axis=0). Watch the parentheses.",
      ],
      docs: [["table.std(axis=0)", "The standard deviation of each column. NumPy divides by the number of rows, not by this number minus 1. To prepare a table for a model, this difference does not matter."], ["A column that never changes", "Its standard deviation is 0, and the division fails. The AI module shows what to do."]],
      takeaway: "Before you compare or add columns, put them on the same scale.",
      skill: "python.numpy-arrays.write",
      objectives: { test_square: "python.numpy-arrays.interpret" },
    }),
    {
      id: "py9.array-predict",
      version: 1,
      kind: "questions",
      mobile: ["py-ia-1"],
      title: "Which shape comes out?",
      concepts: ["numpy-arrays"],
      goal: "Predict the shape of a result before you run it.",
      instructions: ["Read the program, then answer without running it. A shape is written (rows, columns)."],
      code: `import numpy as np

week = np.array([[3, 0, 5],
                 [1, 4, 0]])
bonus = np.array([10, 20, 30])

A = week.sum(axis=0)
B = week + bonus
C = week[week > 2]
D = week @ bonus
E = week[:, 0]
E[0] = 99`,
      questions: [
        { id: "q_axis", prompt: "What is A?", options: ["[8 5]: one total for each row", "13: the total of the whole table", "[4 4 5]: one total for each column", "[3 4 5]: the largest value of each column"], answer: 2, explain: "axis=0 puts the rows together. The three columns stay.", skill: "python.numpy-arrays.interpret" },
        { id: "q_broadcast", prompt: "What does B hold?", options: ["A table (2, 3): bonus is added to each row", "A table (3, 3), because bonus has 3 values", "Nothing: the shapes do not fit, so it stops", "A table (2, 4): bonus becomes a new column"], answer: 0, explain: "(2, 3) and (3,) fit from the right. The three values are used for each row.", skill: "python.numpy-arrays.interpret" },
        { id: "q_mask", prompt: "What is C?", options: ["A table (2, 3), with 0 where the value is 2 or less", "A table of True and False", "The number 3, because three values are large", "[3 5 4]: a simple array, without rows"], answer: 3, explain: "The values that are kept no longer make a rectangle, so NumPy gives them in one line.", skill: "python.numpy-arrays.interpret" },
        { id: "q_product", prompt: "What is the shape of D?", options: ["(2, 3), like the table week", "(2,): one value for each row of week", "(3,): one value for each column of week", "It stops: a table needs another table"], answer: 1, explain: "Each row is multiplied by the three bonuses, then added up: 180 and 90.", skill: "python.numpy-arrays.interpret" },
        { id: "q_view", prompt: "After the last line, what is week[0, 0]?", options: ["3: only E has changed", "0: the value was moved into E", "99: E shares its values with week", "Nothing: E is protected, so the line stops"], answer: 2, explain: "E is a view of the first column. With week[:, 0].copy(), week would keep its 3.", skill: "python.numpy-arrays.interpret" },
      ],
      hints: ["A: which direction disappears with axis=0?", "D: a table (2, 3) @ 3 values.", "E is a part of week, not a copy."],
      docs: [["Three questions to ask", "What is the shape before? Which direction disappears? Is it a copy or a view?"]],
      takeaway: "If you can predict the shape, you understand the line.",
    },
  ],
};
