// First steps with statistics: spread, middle, then chance, seen by making it
// happen many times. Plain Python and short lists, before the Statistics module,
// which starts with NumPy and SciPy. Functions that draw receive a generator
// (rng), so the same seed always gives the same answer.
import { but, tests } from "./web-steps.mjs";

const step = (e) => ({ version: 1, kind: "function", mobile: [], ...e });

const S = {
  spread: `def average(values):
    return sum(values) / len(values)


def spread(values):
    middle = average(values)
    squares = [(value - middle) ** 2 for value in values]
    return (sum(squares) / (len(values) - 1)) ** 0.5


calm = [10, 11, 9, 10, 10, 9, 11]
wild = [0, 25, 3, 22, 1, 18, 1]
print(average(calm), spread(calm))
print(average(wild), spread(wild))
`,
  median: `def median(values):
    ordered = sorted(values)
    middle = len(ordered) // 2
    if len(ordered) % 2 == 1:
        return ordered[middle]
    return (ordered[middle - 1] + ordered[middle]) / 2


orders = [24, 30, 12, 18, 900]
print(sum(orders) / len(orders))
print(median(orders))
`,
  day: `import random


def one_day(rng, visitors, rate):
    orders = 0
    for _ in range(visitors):
        if rng.random() < rate:
            orders += 1
    return orders


rng = random.Random(7)
print([one_day(rng, 100, 0.05) for _ in range(10)])
`,
  chance: `import random


def one_day(rng, visitors, rate):
    return sum(rng.random() < rate for _ in range(visitors))


def chance_of(rng, visitors, rate, orders, times):
    found = 0
    for _ in range(times):
        if one_day(rng, visitors, rate) >= orders:
            found += 1
    return found / times


print(chance_of(random.Random(7), 100, 0.05, 9, 2000))
`,
  shuffle: `import random


def difference(a, b):
    return sum(b) / len(b) - sum(a) / len(a)


def lucky_share(rng, a, b, times):
    seen = abs(difference(a, b))
    everyone = a + b
    found = 0
    for _ in range(times):
        rng.shuffle(everyone)
        if abs(difference(everyone[:len(a)], everyone[len(a):])) >= seen:
            found += 1
    return found / times


# 1 is an order, 0 is a visit without order.
a = [1] * 6 + [0] * 94
b = [1] * 13 + [0] * 87
print(difference(a, b))
print(lucky_share(random.Random(7), a, b, 2000))
`,
  interval: `def rate_interval(orders, visitors):
    if orders < 5 or visitors - orders < 5:
        return None
    rate = orders / visitors
    margin = 2 * (rate * (1 - rate) / visitors) ** 0.5
    return rate - margin, rate + margin


for orders, visitors in [(5, 100), (50, 1000), (500, 10000)]:
    print(visitors, rate_interval(orders, visitors))
`,
  again: `import random


def draw_again(rng, values):
    return [rng.choice(values) for _ in values]


def average_interval(rng, values, times):
    averages = []
    for _ in range(times):
        sample = draw_again(rng, values)
        averages.append(sum(sample) / len(sample))
    averages.sort()
    return averages[int(times * 0.025)], averages[int(times * 0.975)]


baskets = [12, 24, 24, 31, 38, 38, 45, 52, 60, 76, 90, 110]
print(sum(baskets) / len(baskets))
print(average_interval(random.Random(7), baskets, 2000))
`,
  early: `def decide(days, planned):
    orders = {"A": 0, "B": 0}
    visitors = {"A": 0, "B": 0}
    for day in days:
        for version in ["A", "B"]:
            orders[version] += day[version][0]
            visitors[version] += day[version][1]
        if visitors["A"] >= planned and visitors["B"] >= planned:
            gap = orders["B"] / visitors["B"] - orders["A"] / visitors["A"]
            if gap >= 0.02:
                return "B"
            if gap <= -0.02:
                return "A"
            return "no clear difference"
    return "not finished"


# Each day: (orders, visitors) of each version.
days = [{"A": (3, 100), "B": (9, 100)}, {"A": (7, 100), "B": (4, 100)}, {"A": (6, 100), "B": (5, 100)}]
print(decide(days, 300))
`,
};
const EARLY = but(S.early,
  ['        if visitors["A"] >= planned and visitors["B"] >= planned:\n            gap = orders["B"] / visitors["B"] - orders["A"] / visitors["A"]\n            if gap >= 0.02:\n                return "B"\n            if gap <= -0.02:\n                return "A"\n            return "no clear difference"\n    return "not finished"',
    '        gap = orders["B"] / visitors["B"] - orders["A"] / visitors["A"]\n        if gap >= 0.02:\n            return "B"\n        if gap <= -0.02:\n            return "A"\n    return "no clear difference"']);

// Exact answers, to judge a simulation without asking for one way of drawing.
const EXACT = `
from math import comb as _comb

def _close(got, expected, margin, what):
    assert got is not None and got is not ..., "Your function gives nothing back. Is the return missing?"
    assert isinstance(got, (int, float)), f"{what}: a number is expected. Yours is: {got!r}."
    assert abs(got - expected) <= margin, f"{what}: about {expected:.3f} is expected. Your function gives {got:.3f}."

def _at_least(orders, visitors, rate):
    return sum(_comb(visitors, k) * rate ** k * (1 - rate) ** (visitors - k) for k in range(orders, visitors + 1))

def _by_luck(ka, na, kb, nb):
    k, seen = ka + kb, abs(kb / nb - ka / na)
    return sum(_comb(na, i) * _comb(nb, k - i) for i in range(max(0, k - nb), min(na, k) + 1) if abs((k - i) / nb - i / na) >= seen - 1e-9) / _comb(na + nb, k)
`;

export const STAT_STEPS = {
  id: "stats-first-steps",
  title: "Statistics: luck comes first",
  summary: "See what luck can do before you believe a figure: spread, median, simulated days, an A/B test by shuffling, intervals. Plain Python, one idea at a time.",
  recap: "In the Finance Lab: Applied Statistics and Marketing Experimentation. Here: you make luck happen thousands of times and count.",
  exercises: [
    step({
      id: "py9.stat-spread",
      title: "Same average, different weeks",
      concepts: ["descriptive-statistics-in-python", "functions"],
      goal: "Measure how far the days are from their average.",
      instructions: [
        "Two weeks have the same average: 10 orders a day. In one, every day looks the same. In the other, some days have nothing. The average does not show it.",
        "Write spread(values), the standard deviation, in four steps. Take the distance of each value to the average. Multiply each distance by itself. Add them all and divide by the number of values minus 1. Take the square root (** 0.5).",
        "average(values) is given. Run your function on both weeks.",
      ],
      starter: `def average(values):
    return sum(values) / len(values)


def spread(values):
    middle = average(values)
    ...


calm = [10, 11, 9, 10, 10, 9, 11]
wild = [0, 25, 3, 22, 1, 18, 1]
print(average(calm), spread(calm))
print(average(wild), spread(wild))
`,
      solution: S.spread,
      tests: tests(EXACT + `
def test_small():
    """[8, 10, 12]: the distances are −2, 0 and 2, so 4 + 0 + 4 = 8, 8 ÷ 2 = 4, and the root is 2."""
    _close(spread([8, 10, 12]), 2.0, 1e-9, "Spread of [8, 10, 12]")

def test_weeks():
    """The calm week has a spread of about 0.8, the other one about 11.1."""
    _close(spread([10, 11, 9, 10, 10, 9, 11]), 0.8165, 0.001, "Calm week")
    _close(spread([0, 25, 3, 22, 1, 18, 1]), 11.1355, 0.001, "Wild week")

def test_same_value():
    """Seven identical days have a spread of 0."""
    _close(spread([4] * 7), 0.0, 1e-9, "Identical days")

def test_new_data():
    """Other values, different at every test run."""
    import statistics
    r = _random.Random(SEED)
    values = [r.randint(0, 200) for _ in range(r.randint(5, 12))]
    _close(spread(values), statistics.stdev(values), 1e-6, f"Spread of {values}")`),
      wrong: [
        but(S.spread, ["(len(values) - 1)", "len(values)"]),
        but(S.spread, [" ** 0.5\n\n\ncalm", "\n\n\ncalm"]),
        but(S.spread, ["(value - middle) ** 2", "value - middle"]),
        but(S.spread, ["(value - middle) ** 2", "abs(value - middle)"]),
      ],
      hints: [
        "The distances are value - middle. Some are below 0: without the squares, they would cancel out and always give 0.",
        "squares = [(value - middle) ** 2 for value in values] does the first two steps.",
        "return (sum(squares) / (len(values) - 1)) ** 0.5. Watch the parentheses: the root comes last.",
      ],
      docs: [["Standard deviation", "A usual distance between a value and the average, in the same unit as the values: here, orders."], ["Why minus 1?", "Seven days stand for all the days of the shop. They are a little too close to their own average, and dividing by 6 instead of 7 corrects that."], ["x ** 0.5", "The square root of x."]],
      takeaway: "An average without its spread hides half of the story.",
      skill: "python.descriptive-statistics-in-python.write",
    }),
    step({
      id: "py9.stat-median",
      title: "One order of €900",
      concepts: ["descriptive-statistics-in-python", "lists"],
      goal: "Find the value in the middle, which one huge order cannot move.",
      instructions: [
        "Five orders: €24, €30, €12, €18 and €900. Their average is €196.80, but no customer spent anything like that.",
        "Write median(values): put the values in order and give the one in the middle, here 24.",
        "With an even number of values, give the average of the two in the middle. The list you receive must stay as it was.",
      ],
      starter: `def median(values):
    ...


orders = [24, 30, 12, 18, 900]
print(sum(orders) / len(orders))
print(median(orders))
`,
      solution: S.median,
      tests: tests(EXACT + `
def test_example():
    """The median of the five orders is 24."""
    _close(median([24, 30, 12, 18, 900]), 24, 1e-9, "Median of the five orders")

def test_even():
    """Four values: the average of the two in the middle."""
    _close(median([40, 10, 30, 20]), 25, 1e-9, "Median of [40, 10, 30, 20]")

def test_one():
    """With one value, this value."""
    _close(median([7]), 7, 1e-9, "Median of [7]")

def test_list_unchanged():
    """The list keeps its order: another part of the program may need it."""
    values = [24, 30, 12, 18]
    median(values)
    assert values == [24, 30, 12, 18], f"After your function, the list is {values}. Use sorted(values), which makes a copy."

def test_new_data():
    """Other values, different at every test run."""
    import statistics
    r = _random.Random(SEED)
    values = [r.randint(5, 900) for _ in range(r.randint(4, 11))]
    _close(median(values), statistics.median(values), 1e-9, f"Median of {values}")`),
      wrong: [
        but(S.median, ["sorted(values)", "values"]),
        but(S.median, ["ordered = sorted(values)", "values.sort()\n    ordered = values"]),
        but(S.median, ["(ordered[middle - 1] + ordered[middle]) / 2", "ordered[middle]"]),
        but(S.median, ["(ordered[middle - 1] + ordered[middle]) / 2", "(ordered[middle] + ordered[middle + 1]) / 2"]),
        "def median(values):\n    return sum(values) / len(values)\n",
      ],
      hints: [
        "ordered = sorted(values) gives a new list, from the smallest to the largest.",
        "len(ordered) // 2 is the place of the middle. With 5 values it is 2, the third one, because places start at 0.",
        "If len(ordered) % 2 == 0, give (ordered[middle - 1] + ordered[middle]) / 2.",
      ],
      docs: [["sorted(values)", "A new list in order. values.sort() would change the list itself."], ["// and %", "7 // 2 is 3, the whole part. 7 % 2 is 1, what is left: 1 means an odd number."]],
      takeaway: "When the average and the median are far apart, look for a few extreme values.",
      skill: "python.descriptive-statistics-in-python.write",
    }),
    step({
      id: "py9.stat-day",
      title: "A day made by luck",
      concepts: ["statistical-tests-in-python", "reproducible-analysis", "loops"],
      goal: "Imitate a day in the shop, where each visitor may or may not order.",
      instructions: [
        "In a normal month, 5 visitors in 100 order: the rate is 0.05. That does not mean 5 orders after each 100 visitors.",
        "Write one_day(rng, visitors, rate). For each visitor, draw a number with rng.random(), between 0 and 1. If it is below the rate, this visitor orders. Give back the number of orders.",
        "Run it: ten days with the same shop, the same visitors and the same rate. Look at how different they are.",
      ],
      starter: `import random


def one_day(rng, visitors, rate):
    orders = 0
    # For each visitor, draw a number and compare it with the rate.
    ...


rng = random.Random(7)
print([one_day(rng, 100, 0.05) for _ in range(10)])
`,
      solution: S.day,
      tests: tests(EXACT + `
def _days(n, visitors, rate, seed):
    r = _random.Random(seed)
    days = [one_day(r, visitors, rate) for _ in range(n)]
    assert None not in days, "Your function gives nothing back. Is the return missing?"
    return days

def test_sure():
    """With a rate of 0 nobody orders. With a rate of 1 everybody does."""
    assert _days(3, 40, 0, 1) == [0, 0, 0], f"With a rate of 0, expected 0 orders. Yours: {_days(3, 40, 0, 1)}"
    assert _days(3, 40, 1, 1) == [40, 40, 40], f"With a rate of 1, expected 40 orders. Yours: {_days(3, 40, 1, 1)}"

def test_days_differ():
    """Days are not all the same, and none is absurd: between 0 and 20 orders for 100 visitors."""
    days = _days(60, 100, 0.05, SEED)
    assert len(set(days)) > 3, f"Your days are almost all the same: {days[:10]}. Each visitor needs a new draw."
    assert max(days) <= 20, f"A day with {max(days)} orders from 100 visitors at 5% is almost impossible. Does each visitor have an own draw?"

def test_right_rate():
    """Over 400 days, the average is close to 5 orders for 100 visitors."""
    days = _days(400, 100, 0.05, SEED + 1)
    _close(sum(days) / len(days), 5, 0.7, "Average of 400 days")

def test_same_seed():
    """The same seed gives the same days: anyone can check your figures."""
    a, b = _days(20, 80, 0.3, 5), _days(20, 80, 0.3, 5)
    assert a == b, "Two runs with the same seed give different days. Draw with rng.random(), not with random.random()."`),
      wrong: [
        but(S.day, ["rng.random() < rate", "rng.random() > rate"]),
        but(S.day, ["rng.random() < rate", "random.random() < rate"]),
        "def one_day(rng, visitors, rate):\n    return round(visitors * rate)\n",
        "def one_day(rng, visitors, rate):\n    if rng.random() < rate:\n        return visitors\n    return 0\n",
        but(S.day, ["            orders += 1\n    return orders", "            orders += 1\n        return orders"]),
      ],
      hints: [
        "for _ in range(visitors): repeats once per visitor. The name _ says that the value is not used.",
        "Inside: if rng.random() < rate: orders += 1. With a rate of 0.05, about 5 draws in 100 are below it.",
        "return orders comes after the loop, not inside it.",
      ],
      docs: [["rng.random()", "A new number between 0 and 1 at each call, all equally likely."], ["random.Random(7)", "A generator with a seed. The same seed gives the same numbers again, so a colleague can check your result."]],
      takeaway: "The same shop has days with 2 orders and days with 9. Nothing changed but luck.",
      skill: "python.statistical-tests-in-python.write",
      objectives: { test_same_seed: "python.reproducible-analysis.write" },
    }),
    step({
      id: "py9.stat-chance",
      title: "Nine orders: is it the new photo?",
      concepts: ["statistical-tests-in-python", "loops"],
      goal: "Count how often luck alone does as well.",
      instructions: [
        "Yesterday the shop changed its main photo. It had 9 orders from 100 visitors, instead of 5 as usual. Did the photo do that?",
        "Imagine that the photo changes nothing, so the rate is still 0.05. How many ordinary days have 9 orders or more?",
        "Write chance_of(rng, visitors, rate, orders, times): make that many days with one_day, which is given, and give back the share of days with at least this number of orders. A share is between 0 and 1.",
      ],
      starter: `import random


def one_day(rng, visitors, rate):
    return sum(rng.random() < rate for _ in range(visitors))


def chance_of(rng, visitors, rate, orders, times):
    ...


print(chance_of(random.Random(7), 100, 0.05, 9, 2000))
`,
      solution: S.chance,
      tests: tests(EXACT + `
def test_nine():
    """9 orders or more, when the usual is 5: about 6 days in 100."""
    _close(chance_of(_random.Random(SEED), 100, 0.05, 9, 2000), _at_least(9, 100, 0.05), 0.035, "Share of days with 9 orders or more")

def test_at_least():
    """“At least 5” includes the days with exactly 5."""
    _close(chance_of(_random.Random(SEED + 1), 100, 0.05, 5, 2000), _at_least(5, 100, 0.05), 0.07, "Share of days with 5 orders or more")

def test_sure_things():
    """At least 0 orders: always, so 1. At least 11 orders from 10 visitors: never, so 0."""
    _close(chance_of(_random.Random(3), 10, 0.5, 0, 50), 1, 1e-9, "At least 0 orders")
    _close(chance_of(_random.Random(3), 10, 0.5, 11, 50), 0, 1e-9, "At least 11 orders from 10 visitors")

def test_new_data():
    """Another shop, different at every test run."""
    r = _random.Random(SEED)
    visitors, rate = r.randint(30, 80), r.choice([0.1, 0.2, 0.3])
    orders = round(visitors * rate) + r.randint(0, 3)
    _close(chance_of(_random.Random(SEED + 2), visitors, rate, orders, 2000), _at_least(orders, visitors, rate), 0.07, f"{orders} orders or more from {visitors} visitors at {rate}")`),
      wrong: [
        but(S.chance, [">= orders", "> orders"]),
        but(S.chance, [">= orders", "== orders"]),
        but(S.chance, ["found / times", "found"]),
        but(S.chance, [">= orders", "<= orders"]),
        but(S.chance, ["    found = 0\n    for _ in range(times):\n        if one_day(rng, visitors, rate) >= orders:\n            found += 1\n    return found / times", "    return 1 if one_day(rng, visitors, rate) >= orders else 0"]),
      ],
      hints: [
        "Count: found = 0 before the loop, then one day at each turn of for _ in range(times).",
        "A day counts if one_day(rng, visitors, rate) >= orders. “At least” includes the number itself.",
        "Give back found / times, after the loop.",
      ],
      docs: [["What this share says", "If nothing had changed, about 6 days in 100 would do as well or better. This is not rare enough to be sure, and it does not say that the photo is useless."], ["What it does not say", "It is not the chance that the photo works. It only says how surprising yesterday would be without it."]],
      takeaway: "Before you explain a good day, ask how often luck makes one.",
      skill: "python.statistical-tests-in-python.write",
    }),
    step({
      id: "py9.stat-shuffle",
      title: "Is B better, or lucky?",
      concepts: ["statistical-tests-in-python", "lists"],
      goal: "Judge an A/B test by mixing the two groups again and again.",
      instructions: [
        "Version A: 6 orders from 100 visitors. Version B: 13 from 100. B wins by 7 points, but the visitors were divided by luck.",
        "If the two versions are the same, the names A and B mean nothing. So put everyone together, mix, and cut again into two groups of the same sizes as before.",
        "Write lucky_share(rng, a, b, times): do this that many times, and give back the share of the mixes where the difference is at least as large as the real one, in one direction or the other (use abs).",
        "difference(a, b) is given. The lists a and b must stay as they were.",
      ],
      starter: `import random


def difference(a, b):
    return sum(b) / len(b) - sum(a) / len(a)


def lucky_share(rng, a, b, times):
    seen = abs(difference(a, b))
    everyone = a + b
    ...


# 1 is an order, 0 is a visit without order.
a = [1] * 6 + [0] * 94
b = [1] * 13 + [0] * 87
print(difference(a, b))
print(lucky_share(random.Random(7), a, b, 2000))
`,
      solution: S.shuffle,
      tests: tests(EXACT + `
def _groups(ka, na, kb, nb):
    return [1] * ka + [0] * (na - ka), [1] * kb + [0] * (nb - kb)

def test_example():
    """6 and 13 orders from 100 visitors: luck does as much in about 15 mixes out of 100."""
    a, b = _groups(6, 100, 13, 100)
    _close(lucky_share(_random.Random(SEED), a, b, 2000), _by_luck(6, 100, 13, 100), 0.05, "Share of mixes")

def test_clear_difference():
    """5 orders against 30 from 100 visitors: luck almost never does that."""
    a, b = _groups(5, 100, 30, 100)
    _close(lucky_share(_random.Random(SEED), a, b, 500), 0, 0.02, "Share of mixes")

def test_no_difference():
    """Two equal groups: every mix does at least as much, so the share is 1."""
    a, b = _groups(8, 50, 8, 50)
    _close(lucky_share(_random.Random(SEED), a, b, 200), 1, 1e-9, "Share of mixes")

def test_other_sizes():
    """Groups of different sizes: 30 visitors against 90."""
    a, b = _groups(12, 30, 18, 90)
    _close(lucky_share(_random.Random(SEED), a, b, 2000), _by_luck(12, 30, 18, 90), 0.03, "Share of mixes, 30 and 90 visitors")

def test_lists_unchanged():
    """The two lists stay as they were."""
    a, b = _groups(3, 10, 5, 10)
    lucky_share(_random.Random(1), a, b, 20)
    assert (a, b) == _groups(3, 10, 5, 10), "Your function changed a or b. Mix a new list: a + b."`),
      wrong: [
        but(S.shuffle, ["        rng.shuffle(everyone)\n", ""]),
        but(S.shuffle, ["if abs(difference(everyone[:len(a)], everyone[len(a):])) >= seen", "if difference(everyone[:len(a)], everyone[len(a):]) >= seen"]),
        but(S.shuffle, ["everyone[:len(a)], everyone[len(a):]", "everyone[:len(everyone) // 2], everyone[len(everyone) // 2:]"]),
        but(S.shuffle, [">= seen", "> seen"]),
        but(S.shuffle, ["found / times", "1 - found / times"]),
      ],
      hints: [
        "rng.shuffle(everyone) mixes the list itself. It gives nothing back.",
        "The new first group is everyone[:len(a)] and the new second group is everyone[len(a):].",
        "Count the mixes where abs(difference(first, second)) >= seen, then divide by times.",
      ],
      docs: [["This share has a name", "It is the p-value of the test. Small means that luck alone would rarely do this. Many teams ask for less than 0.05, decided before the test."], ["And here?", "About 0.15: a difference like this one is not rare without any effect. The test needs more visitors; it does not prove that A and B are equal."], ["rng.shuffle(list)", "Puts the elements in a random order, in the list itself."]],
      takeaway: "If mixing the names often gives the same difference, the difference is not a proof.",
      skill: "python.statistical-tests-in-python.write",
    }),
    step({
      id: "py9.stat-interval",
      title: "5% of what?",
      concepts: ["statistical-tests-in-python", "conditionals"],
      goal: "Write a rate with its uncertainty, and see what more visitors change.",
      instructions: [
        "5 orders from 100 visitors and 500 from 10,000 are both 5%. You can trust the second much more.",
        "Write rate_interval(orders, visitors): a pair (low, high) around the rate. The margin is 2 × the square root of rate × (1 − rate) ÷ visitors. Give shares, not percentages.",
        "This formula fails with very small numbers. With fewer than 5 orders, or fewer than 5 visitors who did not order, give back None: it is better to say nothing.",
      ],
      starter: `def rate_interval(orders, visitors):
    rate = orders / visitors
    ...


for orders, visitors in [(5, 100), (50, 1000), (500, 10000)]:
    print(visitors, rate_interval(orders, visitors))
`,
      solution: S.interval,
      tests: tests(EXACT + `
def _pair(got, low, high, what):
    assert got is not None and got is not ..., f"{what}: your function gives nothing back. Is the return missing?"
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"{what}: a pair (low, high) is expected. Yours is: {got!r}."
    _close(got[0], low, 5e-4, what + ", low")
    _close(got[1], high, 5e-4, what + ", high")

def test_three_sizes():
    """5% with 100, 1,000 and 10,000 visitors: the interval becomes narrower."""
    _pair(rate_interval(5, 100), 0.0064, 0.0936, "5 of 100")
    _pair(rate_interval(50, 1000), 0.0362, 0.0638, "50 of 1,000")
    _pair(rate_interval(500, 10000), 0.0456, 0.0544, "500 of 10,000")

def test_other_rates():
    """Very low, middle and high rates."""
    _pair(rate_interval(5, 1000000), 0.0000005, 0.0000095, "5 of 1,000,000")
    _pair(rate_interval(5, 10), 0.1838, 0.8162, "5 of 10")
    _pair(rate_interval(95, 100), 0.9064, 0.9936, "95 of 100")
    _pair(rate_interval(26, 31), 0.7066, 0.9708, "26 of 31")

def test_too_small():
    """0, 4 or almost all: None, because the formula would look much too sure."""
    for orders, visitors in [(0, 50), (4, 400), (50, 50), (96, 100), (3, 6)]:
        got = rate_interval(orders, visitors)
        assert got is None, f"{orders} orders of {visitors} visitors: expected None. Yours: {got!r}."

def test_new_data():
    """Other figures, different at every test run."""
    r = _random.Random(SEED)
    visitors = r.randint(200, 5000)
    orders = r.randint(40, visitors // 2)
    rate = orders / visitors
    margin = 2 * (rate * (1 - rate) / visitors) ** 0.5
    _pair(rate_interval(orders, visitors), rate - margin, rate + margin, f"{orders} of {visitors}")`),
      wrong: [
        but(S.interval, ["2 * (rate", "(rate"]),
        but(S.interval, [" / visitors) ** 0.5", ") ** 0.5 / visitors"]),
        but(S.interval, ["    if orders < 5 or visitors - orders < 5:\n        return None\n", ""]),
        but(S.interval, ["orders < 5 or visitors - orders < 5", "orders <= 5"]),
        but(S.interval, ["orders < 5 or visitors - orders < 5", "orders < 5"]),
        but(S.interval, ["return rate - margin, rate + margin", "return 100 * (rate - margin), 100 * (rate + margin)"]),
      ],
      hints: [
        "Start with the small numbers: if orders < 5 or visitors - orders < 5: return None.",
        "margin = 2 * (rate * (1 - rate) / visitors) ** 0.5. The division is inside the root.",
        "return rate - margin, rate + margin gives the pair.",
      ],
      docs: [["What the interval says", "Made this way, about 95 intervals out of 100 contain the true rate. It is a rule of thumb: the Statistics module uses a better method for small numbers."], ["Four times more visitors", "The margin becomes half as large, because of the square root. Precision is expensive."]],
      takeaway: "Give a rate with its interval. “5%, between 1% and 9%” is honest; “5%” is not finished.",
      skill: "python.statistical-tests-in-python.write",
    }),
    step({
      id: "py9.stat-again",
      title: "If other customers had come",
      concepts: ["statistical-tests-in-python", "reproducible-analysis", "lists"],
      goal: "Get an interval for an average without any formula, by drawing from your own data.",
      instructions: [
        "Twelve baskets have an average of €50. Twelve other customers would have given another average. How different?",
        "Write draw_again(rng, values): a new list of the same length, where each element is drawn from values with rng.choice. The same basket can come twice, and another one not at all.",
        "Write average_interval(rng, values, times): make that many new lists, keep the average of each one, put the averages in order, and give back a pair. The first is at place int(times * 0.025) and the second at int(times * 0.975): 95% of the averages are between them.",
      ],
      starter: `import random


def draw_again(rng, values):
    ...


def average_interval(rng, values, times):
    ...


baskets = [12, 24, 24, 31, 38, 38, 45, 52, 60, 76, 90, 110]
print(sum(baskets) / len(baskets))
print(average_interval(random.Random(7), baskets, 2000))
`,
      solution: S.again,
      tests: tests(EXACT + `
BASKETS = [12, 24, 24, 31, 38, 38, 45, 52, 60, 76, 90, 110]

def test_draw():
    """A new list has the same length, and only values of the first one."""
    got = draw_again(_random.Random(SEED), BASKETS)
    assert got is not None and got is not ..., "draw_again gives nothing back. Is the return missing?"
    assert len(got) == 12, f"The new list must have 12 values. Yours has {len(got)}."
    assert set(got) <= set(BASKETS), "The new list holds a value that is not in the first one."

def test_values_can_repeat():
    """The same basket can come twice: ten different values almost never all come back together."""
    r = _random.Random(SEED)
    assert draw_again(r, [1, 2]) is not None, "draw_again gives nothing back. Is the return missing?"
    kinds = [len(set(draw_again(r, list(range(10))))) for _ in range(50)]
    assert min(kinds) < 10, "In 50 lists, each value always came exactly once. Then the average never changes: draw with rng.choice, not rng.sample or shuffle."

def test_interval():
    """For the twelve baskets, about 95% of the averages are between €35 and €67."""
    got = average_interval(_random.Random(SEED), BASKETS, 2000)
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"A pair is expected. Yours is: {got!r}."
    _close(got[0], 34.9, 2.5, "Low")
    _close(got[1], 67.2, 3.0, "High")

def test_no_doubt():
    """Twelve identical baskets: every average is the same."""
    got = average_interval(_random.Random(1), [30] * 12, 100)
    assert got is not None and tuple(got) == (30, 30), f"Expected: (30.0, 30.0). Yours: {got!r}."

def test_same_seed():
    """The same seed gives the same interval."""
    a, b = (average_interval(_random.Random(5), BASKETS, 200) for _ in range(2))
    assert a == b, "Two runs with the same seed give different intervals. Draw with rng, not with random."`),
      wrong: [
        but(S.again, ["[rng.choice(values) for _ in values]", "rng.sample(values, len(values))"]),
        but(S.again, ["rng.choice(values)", "random.choice(values)"]),
        but(S.again, ["    averages.sort()\n", ""]),
        but(S.again, ["averages[int(times * 0.025)], averages[int(times * 0.975)]", "averages[0], averages[-1]"]),
        but(S.again, ["for _ in values]", "for _ in range(5)]"]),
        but(S.again, ["times * 0.025", "times * 0.25"], ["times * 0.975", "times * 0.75"]),
      ],
      hints: [
        "draw_again fits on one line: return [rng.choice(values) for _ in values].",
        "In average_interval, start with averages = []. At each turn: sample = draw_again(rng, values), then averages.append(sum(sample) / len(sample)).",
        "After the loop, averages.sort(), then return averages[int(times * 0.025)], averages[int(times * 0.975)].",
      ],
      docs: [["This method has a name", "The bootstrap. It works for a median or a ratio too, where no simple formula exists."], ["When not to use it", "With very few values, or values that are not independent, such as the days of one week: the new lists cannot show what your data never saw."], ["rng.choice(values)", "One element, drawn at random. The list does not change, so it can come again."]],
      takeaway: "Your data can tell you how much to trust its own average.",
      skill: "python.statistical-tests-in-python.write",
      objectives: { test_same_seed: "python.reproducible-analysis.write" },
    }),
    step({
      id: "py9.stat-early",
      kind: "debug",
      title: "Repair: the winner found on Monday",
      concepts: ["statistical-tests-in-python", "conditionals", "dictionaries"],
      goal: "Decide once, at the moment that was planned before the test.",
      instructions: [
        "The team planned an A/B test with 300 visitors in each version. The program below looks every evening, and announces a winner as soon as the gap reaches 2 points.",
        "On the first evening it says B. Two days later, almost nothing is left of this lead. With so few visitors, a gap of 2 points often appears by luck, and the program looks for it every day.",
        "Repair decide(days, planned). It decides only once: on the first evening when both versions have at least the planned number of visitors, with everything seen until then.",
        "The answers: \"B\" if B is ahead by 0.02 or more, \"A\" if A is, and \"no clear difference\" otherwise. If the planned number is never reached: \"not finished\".",
      ],
      starter: EARLY,
      solution: S.early,
      tests: tests(`
def _day(ka, na, kb, nb):
    return {"A": (ka, na), "B": (kb, nb)}

def _check(days, planned, expected):
    got = decide(days, planned)
    assert got is not None, "Your function gives nothing back. Is the return missing?"
    assert got == expected, f"Expected: {expected!r}. Your function gives: {got!r}."

def test_first_evening():
    """B is ahead on the first evening, but nothing is clear after 300 visitors."""
    _check([_day(3, 100, 9, 100), _day(7, 100, 4, 100), _day(6, 100, 5, 100)], 300, "no clear difference")

def test_not_finished():
    """Fewer visitors than planned, in one version or in both: not finished."""
    _check([_day(3, 100, 9, 100)], 300, "not finished")
    _check([_day(3, 150, 30, 150), _day(3, 160, 30, 140)], 300, "not finished")
    _check([], 300, "not finished")

def test_winners():
    """At the planned moment, B or A can win."""
    _check([_day(5, 200, 14, 200), _day(5, 200, 16, 200)], 400, "B")
    _check([_day(20, 200, 9, 200), _day(18, 200, 8, 200)], 400, "A")

def test_only_once():
    """The days after the decision change nothing: the answer is the one of the planned evening."""
    _check([_day(10, 200, 10, 200), _day(10, 200, 40, 200)], 200, "no clear difference")

def test_new_data():
    """Another test, different at every run."""
    r = _random.Random(SEED)
    n = r.randint(80, 120)
    good, bad = r.randint(12, 16), r.randint(2, 5)
    _check([_day(bad, n, good, n), _day(good, n, bad, n)], 2 * n, "no clear difference")
    _check([_day(good, n, bad, n), _day(bad, n, good, n), _day(bad, n, good + 6, n)], 3 * n, "B")`),
      wrong: [
        EARLY,
        but(S.early, ['visitors["A"] >= planned and visitors["B"] >= planned', 'visitors["A"] >= planned or visitors["B"] >= planned']),
        but(S.early, ['visitors["A"] >= planned and visitors["B"] >= planned', 'visitors["A"] + visitors["B"] >= planned']),
        but(S.early, ['            return "no clear difference"\n', ""]),
        but(S.early, ['return "not finished"', 'return "no clear difference"']),
      ],
      hints: [
        "The totals are right. The problem is the moment: the gap is judged every evening.",
        "Put the decision inside if visitors[\"A\"] >= planned and visitors[\"B\"] >= planned:.",
        "Inside this if, all three answers must return, so nothing is decided later. After the loop: return \"not finished\".",
      ],
      docs: [["Why looking every day is dangerous", "Each look gives luck another chance to pass the limit. With daily looks, a test of two identical versions finds a “winner” much more often than planned."], ["Before the test", "Write down the number of visitors and the rule. Methods exist for tests that are read many times, but they use stricter limits."]],
      takeaway: "Choose the moment of the decision before you see the data.",
      skill: "python.statistical-tests-in-python.write",
    }),
    {
      id: "py9.stat-trust",
      version: 1,
      kind: "questions",
      mobile: [],
      title: "What can you say on Monday?",
      concepts: ["statistical-tests-in-python", "descriptive-statistics-in-python"],
      goal: "Turn a figure into a sentence that stays true.",
      instructions: ["Read the results of the week, then choose the sentence that you could defend."],
      code: `Orders per day, last month
  average 10, median 4, spread 15

A/B test, first 7 days
  A: 40 orders of 1,000
  B: 52 orders of 1,000
  mixes with a gap as large: 0.24

Rate of version A
  4.0%, interval 2.8% to 5.2%

Planned for the test
  4,000 visitors in each version`,
      questions: [
        { id: "q_median", prompt: "The average is 10 orders a day and the median is 4. What do you expect to see in the list of days?", options: ["Days that all have about 10 orders", "Many quiet days and a few very big ones", "A mistake: they must be equal", "Half of the days with exactly 4 orders"], answer: 1, explain: "Half of the days have 4 orders or fewer, so a few large days must pull the average up.", skill: "python.descriptive-statistics-in-python.interpret" },
        { id: "q_share", prompt: "What does 0.24 mean?", options: ["B is better with a chance of 24%", "B sells 24% more than A, once luck is taken away", "24% of the visitors saw the wrong version", "If A and B were the same, luck would give such a gap in about 24 cases of 100"], answer: 3, explain: "The share imagines that both versions are the same. It says how surprising the gap would be, not how likely it is that B is better.", skill: "python.statistical-tests-in-python.interpret" },
        { id: "q_report", prompt: "What do you write about the A/B test on Monday?", options: ["“B is ahead, but it is too early: 1,000 visitors of 4,000”", "“B wins: 52 orders against 40, so let us change the page today”", "“A and B are the same”", "“The test failed, and we should stop it now”"], answer: 0, explain: "The plan was 4,000 visitors. No clear difference yet is not the same as no difference.", skill: "python.statistical-tests-in-python.interpret" },
        { id: "q_interval", prompt: "How do you halve the width of the interval of the rate?", options: ["With twice as many visitors", "By rounding the rate to a whole number of percent", "With about four times as many visitors", "By computing it again tomorrow"], answer: 2, explain: "The width follows the square root of the number of visitors: four times more data, half the width.", skill: "python.statistical-tests-in-python.interpret" },
        { id: "q_seed", prompt: "A colleague runs your simulation and gets 0.23 instead of 0.24. What is the most likely reason?", options: ["The computer of your colleague is less precise than yours", "They used another seed: a simulation moves a little each time", "One of you must have changed the data by mistake", "The true answer changed since yesterday"], answer: 1, explain: "Another seed gives other draws. Write the seed next to the figure, and use more repetitions if the difference matters.", skill: "python.statistical-tests-in-python.interpret" },
      ],
      hints: ["The median cuts the days into two halves.", "The share of mixes starts from “both versions are the same”.", "Compare the number of visitors with the plan."],
      docs: [["Three different sentences", "“B is better”, “B is ahead so far” and “we cannot tell yet” are three different results. Choose the one that your data supports."]],
      takeaway: "A good sentence says the figure, its uncertainty and what is still unknown.",
    },
  ],
};
