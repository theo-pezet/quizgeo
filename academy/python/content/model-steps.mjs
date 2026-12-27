// Your first model, by hand: guess, rule, mistakes, learning, unseen data,
// probability, one step of training. Plain Python and small lists, before the
// "Towards AI Engineering" module, where the same ideas come with NumPy,
// input validation and 25 to 40 lines per function.
import { tests as kit, but } from "./web-steps.mjs";

const NEAR = `
def _near(got, expected, what="The result"):
    assert got is not None and got is not ..., "Your function gives nothing back. Is the return missing?"
    assert isinstance(got, (int, float)), f"{what}: a number is expected. Yours is: {got!r}."
    assert abs(got - expected) < 1e-6, f"{what}: expected {round(expected, 4)}, yours is {round(got, 4)}."
`;
const tests = (body) => kit(NEAR + "\n" + body.trim());
const step = (e) => ({ version: 1, kind: "function", mobile: ["py-ia-1"], ...e });

const S = {
  rank: `def share_found(customers, calls):
    """Among those who left, the share that the first calls reach."""
    left = sum(gone for score, gone in customers)
    if left == 0:
        return None
    first = sorted(customers, key=lambda c: c[0], reverse=True)[:calls]
    return sum(gone for score, gone in first) / left


def well_ordered(customers):
    """How often does somebody who left have a higher score than somebody who stayed?"""
    left = [score for score, gone in customers if gone]
    stayed = [score for score, gone in customers if not gone]
    if not left or not stayed:
        return None
    points = 0
    for a in left:
        for b in stayed:
            if a > b:
                points += 1
            elif a == b:
                points += 0.5
    return points / (len(left) * len(stayed))


# Given: ten customers, with the score of the model and what happened (1: left).
customers = [(0.9, 1), (0.2, 0), (0.7, 0), (0.6, 1), (0.1, 0), (0.4, 0), (0.8, 1), (0.3, 0), (0.3, 1), (0.05, 0)]
for calls in (2, 4, 10):
    share = share_found(customers, calls)
    if share is not None:
        print(f"{calls} calls reach {share:.0%} of those who left; without a model, about {calls / len(customers):.0%}")
print("Pairs in the right order:", well_ordered(customers))
`,
  together: `def goes_with(orders, product, least=2):
    """The products bought more often with this one than in general."""
    baskets = [set(order) for order in orders]
    with_it = [basket for basket in baskets if product in basket]
    found = []
    for other in sorted(set().union(*baskets) - {product}):
        both = sum(other in basket for basket in with_it)
        if both < least:
            continue
        here = both / len(with_it)
        everywhere = sum(other in basket for basket in baskets) / len(baskets)
        if here > everywhere:
            found.append((other, here / everywhere))
    return sorted(found, key=lambda pair: -pair[1])


# Given: twelve orders. The gift card is in most of them.
orders = [
    ["lamp", "bulb", "card"], ["lamp", "bulb"], ["lamp", "bulb", "card"], ["lamp", "card"],
    ["rug", "card"], ["rug", "mat", "card"], ["rug", "mat"], ["vase", "card"],
    ["vase", "card"], ["vase", "card"], ["bulb", "card"], ["mat", "card"],
]
for product in ("lamp", "rug"):
    for other, times in goes_with(orders, product) or []:
        print(f"With the {product}, the {other} is bought {times:.1f} times more often than usual")
`,
  tree: `def mistakes(rows):
    """Everybody gets the most common answer: how many are wrong?"""
    left = sum(row["left"] for row in rows)
    return min(left, len(rows) - left)


def best_question(rows, clues):
    """The clue and the limit that leave the fewest mistakes, or None."""
    best, fewest = None, mistakes(rows)
    for clue in clues:
        for limit in sorted({row[clue] for row in rows}):
            yes = [row for row in rows if row[clue] >= limit]
            no = [row for row in rows if row[clue] < limit]
            total = mistakes(yes) + mistakes(no)
            if total < fewest:
                best, fewest = (clue, limit), total
    return best


# Given: ask the best question, then do the same in each group, twice at most.
def show(rows, clues, space=""):
    question = best_question(rows, clues) if len(space) < 8 else None
    if question is None:
        left = sum(row["left"] for row in rows)
        print(space + f"{'leaves' if left > len(rows) / 2 else 'stays'} (customers: {len(rows)}, wrong: {mistakes(rows)})")
        return
    clue, limit = question
    print(space + f"{clue} >= {limit}?  yes:")
    show([row for row in rows if row[clue] >= limit], clues, space + "    ")
    print(space + "no:")
    show([row for row in rows if row[clue] < limit], clues, space + "    ")


table = [(12, 5, 0), (75, 1, 1), (90, 8, 0), (20, 1, 0), (80, 2, 1), (95, 1, 1), (35, 2, 0), (70, 6, 0), (15, 3, 0), (88, 1, 1)]
customers = [{"days": days, "orders": orders, "left": left} for days, orders, left in table]
show(customers, ["days", "orders"])
`,
  folds: `def folds(rows, k):
    """k groups: the rows go into them one after the other, like cards."""
    return [rows[start::k] for start in range(k)]


def exams(rows, k, learn, score):
    """One mark per group, each time with a model that never saw this group."""
    groups = folds(rows, k)
    marks = []
    for number, group in enumerate(groups):
        others = [row for i, g in enumerate(groups) if i != number for row in g]
        marks.append(score(learn(others), group))
    return marks


# Given: a small model that learns one limit, and its accuracy.
def learn_limit(rows):
    return min(sorted(days for days, left in rows), key=lambda x: sum((days >= x) != left for days, left in rows))


def accuracy(limit, rows):
    return sum((days >= limit) == left for days, left in rows) / len(rows)


customers = [(3, 0), (12, 0), (75, 1), (40, 1), (90, 1), (8, 0), (20, 1), (45, 0), (50, 0), (80, 1), (66, 1), (5, 0), (30, 0), (70, 0), (95, 1)]
marks = exams(customers, 5, learn_limit, accuracy)
print("Five exams:", [f"{mark:.0%}" for mark in marks])
print(f"From {min(marks):.0%} to {max(marks):.0%}, {sum(marks) / len(marks):.0%} on average")
`,
  groups: `def nearest(points, centres):
    """For each customer, the number of the closest centre."""
    chosen = []
    for x, y in points:
        distances = [(x - cx) ** 2 + (y - cy) ** 2 for cx, cy in centres]
        chosen.append(distances.index(min(distances)))
    return chosen


def move(points, chosen, centres):
    """Each centre goes to the middle of its customers."""
    moved = []
    for number, centre in enumerate(centres):
        mine = [p for p, c in zip(points, chosen) if c == number]
        if mine:
            centre = (sum(x for x, y in mine) / len(mine), sum(y for x, y in mine) / len(mine))
        moved.append(centre)
    return moved


# For each customer: how often they buy, and how much they spend, from 0 to 10.
customers = [(1, 2), (2, 1), (1, 1), (8, 3), (9, 2), (2, 9), (1, 8)]
centres = [customers[0], customers[3], customers[5]]
for step in range(10):
    chosen = nearest(customers, centres)
    centres = move(customers, chosen, centres)
for number, (often, spend) in enumerate(centres):
    print(f"group {number}: {chosen.count(number)} customers, often {often:.1f}, spend {spend:.1f}")
`,
  guess: `def average_guess(past):
    return sum(past) / len(past)


def mean_error(actual, guess):
    return sum(abs(value - guess) for value in actual) / len(actual)


last_week = [20, 22, 19, 25, 24]
this_week = [21, 27, 18, 30, 24]
guess = average_guess(last_week)
print("guess:", guess, "mean error:", mean_error(this_week, guess))
`,
  rule: `def predict(days, limit):
    return [1 if d >= limit else 0 for d in days]


def accuracy(actual, predicted):
    right = sum(1 for a, p in zip(actual, predicted) if a == p)
    return right / len(actual)


days = [3, 12, 75, 40, 90, 8]
left = [0, 0, 1, 1, 1, 0]
predicted = predict(days, 60)
print(predicted, accuracy(left, predicted))
`,
  boxes: `def boxes(actual, predicted):
    result = {"found": 0, "missed": 0, "false_alarm": 0, "quiet": 0}
    for a, p in zip(actual, predicted):
        if a == 1 and p == 1:
            result["found"] += 1
        elif a == 1:
            result["missed"] += 1
        elif p == 1:
            result["false_alarm"] += 1
        else:
            result["quiet"] += 1
    return result


def share_found(actual, predicted):
    b = boxes(actual, predicted)
    leavers = b["found"] + b["missed"]
    if leavers == 0:
        return None
    return b["found"] / leavers


left = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1]
nobody = [0] * 10
careful = [0, 0, 1, 0, 1, 0, 0, 0, 1, 1]
print("nobody:", boxes(left, nobody), share_found(left, nobody))
print("careful:", boxes(left, careful), share_found(left, careful))
`,
  learn: `def mistakes(days, left, limit):
    return sum(1 for d, a in zip(days, left) if (d >= limit) != (a == 1))


def best_limit(days, left):
    best = None
    for limit in sorted(set(days)):
        if best is None or mistakes(days, left, limit) < mistakes(days, left, best):
            best = limit
    return best


days = [3, 12, 75, 40, 90, 8, 35, 50]
left = [0, 0, 1, 1, 1, 0, 0, 0]
limit = best_limit(days, left)
print("limit:", limit, "mistakes:", mistakes(days, left, limit))
`,
  unseen: `def accuracy(days, left, limit):
    right = sum(1 for d, a in zip(days, left) if (d >= limit) == (a == 1))
    return right / len(days)


def best_limit(days, left):
    return max(sorted(set(days)), key=lambda limit: accuracy(days, left, limit))


def learn_and_judge(days, left, n):
    limit = best_limit(days[:n], left[:n])
    return {
        "limit": limit,
        "seen": accuracy(days[:n], left[:n], limit),
        "new": accuracy(days[n:], left[n:], limit),
    }


days = [3, 12, 75, 40, 90, 8, 20, 45, 50, 80]
left = [0, 0, 1, 1, 1, 0, 0, 0, 0, 1]
print(learn_and_judge(days, left, 6))
`,
  split: `def split(rows):
    customers = list(dict.fromkeys(row["customer"] for row in rows))
    known = set(customers[:int(len(customers) * 0.75)])
    train = [row for row in rows if row["customer"] in known]
    test = [row for row in rows if row["customer"] not in known]
    return train, test


rows = [
    {"customer": "Ada", "month": 1}, {"customer": "Emil", "month": 1},
    {"customer": "Mina", "month": 1}, {"customer": "Noor", "month": 1},
    {"customer": "Ada", "month": 2}, {"customer": "Emil", "month": 2},
    {"customer": "Mina", "month": 2}, {"customer": "Noor", "month": 2},
]
train, test = split(rows)
print("train:", [(r["customer"], r["month"]) for r in train])
print("test: ", [(r["customer"], r["month"]) for r in test])
`,
  probability: `import math


def probability(values, weights, bias):
    score = bias + sum(v * w for v, w in zip(values, weights))
    return 1 / (1 + math.exp(-score))


# values: days since the last order, number of orders
print(probability([40, 2], [0.05, -0.4], -1))
print(probability([5, 9], [0.05, -0.4], -1))
`,
  train: `import math


def probability(x, w, b):
    return 1 / (1 + math.exp(-(w * x + b)))


def one_step(xs, ys, w, b, rate):
    errors = [probability(x, w, b) - y for x, y in zip(xs, ys)]
    slope_w = sum(e * x for e, x in zip(errors, xs)) / len(xs)
    slope_b = sum(errors) / len(xs)
    return w - rate * slope_w, b - rate * slope_b


months = [0.1, 0.4, 2.5, 1.3, 3.0, 0.3]
left = [0, 0, 1, 1, 1, 0]
w, b = 0, 0
for i in range(200):
    w, b = one_step(months, left, w, b, 0.5)
print("w:", round(w, 2), "b:", round(b, 2))
print([round(probability(x, w, b), 2) for x in months])
`,
};

export const MODEL_STEPS = {
  id: "first-model",
  title: "Your first model, by hand",
  summary: "Predict who will stop buying, with plain Python: a guess, a rule, its mistakes, a limit learned from data, a fair test, a probability, one step of training.",
  recap: "On mobile: Python for AI. Here: you build each piece yourself, on lists short enough to check by hand. No library needed.",
  exercises: [
    step({
      id: "py9.model-guess",
      title: "The simplest prediction",
      concepts: ["honest-model-evaluation", "functions"],
      goal: "Make a first guess, and measure how far it is from what really happened.",
      instructions: [
        "Harbor & Pine sent 20, 22, 19, 25 and 24 parcels a day last week. How many per day this week?",
        "Write average_guess(past): the average of the past numbers. It is a model already: the simplest one.",
        "Write mean_error(actual, guess): on average, how many parcels is the guess wrong by, too high or too low? For 10 and 20 parcels and a guess of 15, the answer is 5.",
      ],
      starter: S.guess.replace("    return sum(past) / len(past)", "    ...").replace("    return sum(abs(value - guess) for value in actual) / len(actual)", "    ..."),
      solution: S.guess,
      tests: tests(`
def test_guess():
    """The average of last week is 22."""
    _near(average_guess([20, 22, 19, 25, 24]), 22, "Guess")
    _near(average_guess([3, 4]), 3.5, "Guess")

def test_error():
    """Too high and too low both count: they do not cancel each other."""
    _near(mean_error([10, 20], 15), 5, "Mean error")
    _near(mean_error([21, 27, 18, 30, 24], 22), 4, "Mean error")

def test_new_data():
    """Other weeks, different at every test run."""
    r = _random.Random(SEED)
    past, now = [[r.randint(5, 60) for _ in range(n)] for n in (6, 9)]
    guess = sum(past) / 6
    _near(average_guess(past), guess, "Guess")
    _near(mean_error(now, guess), sum(abs(v - guess) for v in now) / 9, "Mean error")`),
      wrong: [
        but(S.guess, ["abs(value - guess)", "(value - guess)"]),
        but(S.guess, ["for value in actual) / len(actual)", "for value in actual)"]),
        but(S.guess, ["sum(past) / len(past)", "sorted(past)[len(past) // 2]"]),
        but(S.guess, ["abs(value - guess) for value in actual) / len(actual)", "(value - guess) ** 2 for value in actual) / len(actual)"]),
      ],
      hints: [
        "The average is the sum divided by how many there are: sum(past) / len(past).",
        "10 and 20 against 15: the differences are -5 and +5. Their average is 0, but the guess is wrong both times.",
        "abs(value - guess) removes the sign. Add these distances for every actual value, then divide by len(actual).",
      ],
      docs: [["Mean absolute error", "The average distance between the guess and the truth, in the same unit as the data: here, parcels."], ["Baseline", "The simplest guess is called a baseline. A clever model that does not beat it is worth nothing."]],
      takeaway: "Start with the simplest guess and its error. Every later model must do better.",
      skill: "python.honest-model-evaluation.write",
    }),
    step({
      id: "py9.model-rule",
      title: "Who is about to leave?",
      concepts: ["honest-model-evaluation", "loops"],
      goal: "Predict yes or no with a rule, and count how often it is right.",
      instructions: [
        "Some customers stop buying. The longer since their last order, the more likely. days holds the days since the last order; left holds what happened next: 1 the customer left, 0 the customer stayed.",
        "Write predict(days, limit): a list with 1 for each number of days that is at least the limit, and 0 for the others.",
        "Write accuracy(actual, predicted): the share of right predictions, between 0 and 1.",
      ],
      starter: S.rule.replace("    return [1 if d >= limit else 0 for d in days]", "    ...").replace(/    right = [^\n]*\n    return right \/ len\(actual\)/, "    ..."),
      solution: S.rule,
      tests: tests(`
def test_predict():
    """At least the limit gives 1. Exactly the limit counts."""
    _expect(predict([3, 60, 59, 61], 60), [0, 1, 0, 1])

def test_accuracy():
    """Five right answers out of six; all right; none right."""
    _near(accuracy([0, 0, 1, 1, 1, 0], [0, 0, 1, 0, 1, 0]), 5 / 6, "Accuracy")
    _near(accuracy([1, 0], [1, 0]), 1, "Accuracy")
    _near(accuracy([1, 0], [0, 1]), 0, "Accuracy")

def test_new_data():
    """Other customers, different at every test run."""
    r = _random.Random(SEED)
    days, left, limit = [r.randint(1, 100) for _ in range(12)], [r.randint(0, 1) for _ in range(12)], r.randint(20, 70)
    expected = [1 if d >= limit else 0 for d in days]
    _expect(predict(days, limit), expected)
    _near(accuracy(left, expected), sum(a == p for a, p in zip(left, expected)) / 12, "Accuracy")`),
      wrong: [
        but(S.rule, ["d >= limit", "d > limit"]),
        but(S.rule, ["1 if d >= limit else 0", "0 if d >= limit else 1"]),
        but(S.rule, ["if a == p)", "if a == p == 1)"]),
        but(S.rule, ["right / len(actual)", "right"]),
      ],
      hints: [
        "predict looks at each number of days on its own: 1 if d >= limit, else 0.",
        "zip(actual, predicted) gives the pairs: what happened, and what you said. A prediction is right when the two are equal, for 0 as for 1.",
        "right = sum(1 for a, p in zip(actual, predicted) if a == p), then divide by the number of customers.",
      ],
      docs: [["Classification", "Predicting a group (leaves, stays) instead of a number."], ["Accuracy", "Right predictions ÷ all predictions."]],
      takeaway: "A model can be one line: a number and a limit. What matters is that you can measure it.",
      skill: "python.honest-model-evaluation.write",
    }),
    step({
      id: "py9.model-boxes",
      title: "80% right, and useless",
      concepts: ["honest-model-evaluation", "dictionaries"],
      goal: "Sort the predictions into four boxes, and see what accuracy hides.",
      instructions: [
        "Two customers out of ten left. A model that says “nobody leaves” is right 8 times out of 10. It helps no one.",
        "Write boxes(actual, predicted), a dictionary with four counts: \"found\" (left, and we said so), \"missed\" (left, and we said nothing), \"false_alarm\" (stayed, and we said they would leave), \"quiet\" (stayed, and we said nothing).",
        "Write share_found(actual, predicted): among the customers who left, the share that we found. If nobody left, return None: there is no share to give.",
      ],
      starter: S.boxes.replace(/    for a, p in zip[\s\S]*?    return result\n/, "    ...\n    return result\n").replace(/    b = boxes[\s\S]*?\/ leavers\n/, "    ...\n"),
      solution: S.boxes,
      tests: tests(`
def test_four_boxes():
    """One customer in each box, then several."""
    _expect(boxes([1, 1, 0, 0], [1, 0, 1, 0]), {"found": 1, "missed": 1, "false_alarm": 1, "quiet": 1})
    _expect(boxes([1, 0, 0, 0, 1, 1], [0, 1, 1, 0, 0, 1]), {"found": 1, "missed": 2, "false_alarm": 2, "quiet": 1})

def test_nobody_leaves():
    """“Nobody leaves” is right 8 times out of 10 and finds 0% of the leavers."""
    _near(share_found([0] * 8 + [1, 1], [0] * 10), 0, "Share found")

def test_nobody_left():
    """If nobody left, the share is None, not 0."""
    got = share_found([0, 0, 0], [0, 1, 0])
    assert got is None, f"Expected None, your function gives {got!r}."
    _near(share_found([1, 0], [1, 1]), 1, "Share found")

def test_new_data():
    """Other customers, different at every test run."""
    r = _random.Random(SEED)
    actual, predicted = [1, 1, 0] + [r.randint(0, 1) for _ in range(15)], [1, 0, 1] + [r.randint(0, 1) for _ in range(15)]
    n = lambda a, p: sum(1 for pair in zip(actual, predicted) if pair == (a, p))
    _expect(boxes(actual, predicted), {"found": n(1, 1), "missed": n(1, 0), "false_alarm": n(0, 1), "quiet": n(0, 0)})
    _near(share_found(actual, predicted), n(1, 1) / (n(1, 1) + n(1, 0)), "Share found")`),
      wrong: [
        but(S.boxes, ['result["missed"] += 1', 'result["false_alarm"] += 1'], ['        elif p == 1:\n            result["false_alarm"] += 1', '        elif p == 1:\n            result["missed"] += 1']),
        but(S.boxes, ['b["found"] + b["missed"]', 'b["found"] + b["false_alarm"]']),
        but(S.boxes, ["        return None", "        return 0"]),
        but(S.boxes, ['return b["found"] / leavers', 'return (b["found"] + b["quiet"]) / len(actual)']),
      ],
      hints: [
        "Go through zip(actual, predicted). Each pair (a, p) goes into one box: (1, 1) found, (1, 0) missed, (0, 1) false alarm, (0, 0) quiet.",
        "result[\"found\"] += 1 adds one to a box. Use if, elif and else, so that each customer lands in one box only.",
        "The customers who left are found + missed. If that is 0, return None; else return found / (found + missed).",
      ],
      docs: [["Their usual names", "found = true positive, missed = false negative, false_alarm = false positive, quiet = true negative. The table of the four is the confusion matrix."], ["Recall and precision", "The share found is the recall: found ÷ (found + missed). The precision asks another question: when we warn, how often is it true? found ÷ (found + false_alarm)."]],
      takeaway: "When one answer is rare, accuracy flatters. Look at the four boxes.",
      skill: "python.honest-model-evaluation.write",
      objectives: { test_nobody_leaves: "python.honest-model-evaluation.interpret" },
    }),
    step({
      id: "py9.model-learn",
      title: "Let the data choose the limit",
      concepts: ["honest-model-evaluation", "loops"],
      goal: "Learn: try several rules, and keep the one with the fewest mistakes.",
      instructions: [
        "60 days was your idea. Past customers may know better.",
        "Write mistakes(days, left, limit): how many customers the rule gets wrong. The rule says “leaves” when days is at least the limit.",
        "Write best_limit(days, left): try each number found in days as a limit, and return the one with the fewest mistakes. If two are equal, return the smaller one.",
      ],
      starter: S.learn.replace(/    return sum\(1 for d, a[^\n]*/, "    ...").replace(/    best = None\n[\s\S]*?    return best\n/, "    ...\n").replace(/limit = best_limit[\s\S]*/, 'print("limit:", best_limit(days, left))\n'),
      solution: S.learn,
      tests: tests(`
def _wrong(days, left, limit):
    return sum(1 for d, a in zip(days, left) if (1 if d >= limit else 0) != a)

def _best(days, left):
    return min(sorted(set(days)), key=lambda limit: (_wrong(days, left, limit), limit))

def test_mistakes():
    """Missed customers and false alarms both count as mistakes."""
    _expect(mistakes([10, 50, 80], [0, 1, 0], 50), 1)
    _expect(mistakes([10, 50, 80], [1, 1, 0], 60), 3)
    _expect(mistakes([10, 50], [0, 1], 50), 0)

def test_best():
    """The limit that separates the two groups is found, in any order."""
    _expect(best_limit([3, 12, 75, 40, 90, 8], [0, 0, 1, 1, 1, 0]), 40)
    _expect(best_limit([90, 40, 3], [1, 0, 0]), 90)

def test_equal():
    """Two limits with as many mistakes: the smaller one."""
    _expect(best_limit([30, 20, 10], [1, 0, 1]), 10)
    _expect(best_limit([40, 20, 10, 30], [1, 1, 0, 0]), 20)

def test_new_data():
    """Other customers, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(6):
        days = r.sample(range(1, 120), 12)
        left = [1 if d + r.randint(-35, 35) > 60 else 0 for d in days]
        _expect(best_limit(days, left), _best(days, left))`),
      wrong: [
        but(S.learn, ["(d >= limit) != (a == 1)", "d >= limit and a == 0"]),
        but(S.learn, ["mistakes(days, left, limit) < mistakes(days, left, best)", "mistakes(days, left, limit) <= mistakes(days, left, best)"]),
        but(S.learn, ["sorted(set(days))", "days"]),
        but(S.learn, ["mistakes(days, left, limit) < mistakes(days, left, best)", "mistakes(days, left, limit) > mistakes(days, left, best)"]),
      ],
      hints: [
        "For one customer, the rule says d >= limit. It is a mistake when that differs from a == 1.",
        "In best_limit, go through sorted(set(days)) and keep the best limit so far in a variable.",
        "Replace the best only when the new limit has strictly fewer mistakes. As you go from small to large, the smaller one stays when they are equal.",
      ],
      docs: [["Training", "This is what training is: choose the numbers of a model so that it makes few mistakes on known cases. Here there is one number; a large model has billions."], ["sorted(set(days))", "Each value once, from small to large."]],
      takeaway: "To learn is to try, count the mistakes, and keep the best.",
      skill: "python.honest-model-evaluation.write",
      objectives: { test_new_data: "python.loops.write" },
    }),
    step({
      id: "py9.model-unseen",
      title: "Judge it on customers it never saw",
      concepts: ["honest-model-evaluation", "functions"],
      goal: "Learn on one part of the data, and measure on the other.",
      instructions: [
        "The limit was chosen because it suits these customers. How good is it with new ones? Keep some aside to find out.",
        "accuracy and best_limit are given. Write learn_and_judge(days, left, n): choose the limit with the first n customers only.",
        "Return a dictionary: \"limit\", \"seen\" (accuracy on the first n customers) and \"new\" (accuracy on all the others).",
      ],
      starter: S.unseen.replace(/    limit = best_limit\(days\[:n\][\s\S]*?\n    }\n/, "    ...\n"),
      solution: S.unseen,
      tests: tests(`
def _acc(days, left, limit):
    return sum((1 if d >= limit else 0) == a for d, a in zip(days, left)) / len(days)

def _want(days, left, n):
    limit = min(sorted(set(days[:n])), key=lambda x: (-_acc(days[:n], left[:n], x), x))
    return {"limit": limit, "seen": _acc(days[:n], left[:n], limit), "new": _acc(days[n:], left[n:], limit)}

def _compare(got, want):
    assert isinstance(got, dict) and set(got) == set(want), f"A dictionary with limit, seen and new is expected. Yours: {got!r}."
    for key in want:
        _near(got[key], want[key], key)

def test_example():
    """Perfect on the first six, right half of the time on the four others."""
    days, left = [3, 12, 75, 40, 90, 8, 20, 45, 50, 80], [0, 0, 1, 1, 1, 0, 0, 0, 0, 1]
    _compare(learn_and_judge(days, left, 6), {"limit": 40, "seen": 1.0, "new": 0.5})

def test_no_peeking():
    """If the answers of the new customers change, the limit does not."""
    days = [10, 20, 30, 40, 15, 25, 35]
    a = learn_and_judge(days, [0, 0, 1, 1, 0, 0, 1], 4)
    b = learn_and_judge(days, [0, 0, 1, 1, 1, 1, 0], 4)
    _compare(a, {"limit": 30, "seen": 1.0, "new": 1.0})
    _compare(b, {"limit": 30, "seen": 1.0, "new": 0.0})

def test_new_data():
    """Other customers, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(4):
        days = r.sample(range(1, 120), 20)
        left = [1 if d + r.randint(-45, 45) > 60 else 0 for d in days]
        _compare(learn_and_judge(days, left, 12), _want(days, left, 12))`),
      wrong: [
        but(S.unseen, ["best_limit(days[:n], left[:n])", "best_limit(days, left)"]),
        but(S.unseen, ["best_limit(days[:n], left[:n])", "best_limit(days[n:], left[n:])"]),
        but(S.unseen, ['"new": accuracy(days[n:], left[n:], limit)', '"new": accuracy(days, left, limit)']),
        but(S.unseen, ['"new": accuracy(days[n:], left[n:], limit)', '"new": accuracy(days[n:], left[n:], best_limit(days[n:], left[n:]))']),
      ],
      hints: [
        "days[:n] gives the first n values, days[n:] gives all the others.",
        "Call best_limit once, with days[:n] and left[:n].",
        "Then use the same limit twice: accuracy(days[:n], left[:n], limit) and accuracy(days[n:], left[n:], limit).",
      ],
      docs: [["Train and test", "The rows used to learn are the training set; the rows kept aside are the test set."], ["Overfitting", "Very good on what it saw, poor on the rest: the model learned these customers by heart."]],
      takeaway: "The only score that counts is the one on data the model never saw.",
      skill: "python.honest-model-evaluation.write",
      objectives: { test_example: "python.honest-model-evaluation.interpret" },
    }),
    step({
      id: "py9.model-same-people",
      kind: "debug",
      title: "Repair: the test that was too easy",
      concepts: ["honest-model-evaluation", "dictionaries"],
      goal: "Find how the model met its test customers before the test.",
      instructions: [
        "The table has one row per customer and per month. split(rows) cuts it: three quarters to learn, one quarter to test. The score is excellent, and in the shop the model is poor.",
        "Run the code and read the names on both sides. Mina and Noor are in both: the model already knows them.",
        "Repair split: take the customers in the order they first appear. All the rows of the first three quarters of the customers go to train, all the rows of the others go to test. With 4 customers: 3 and 1; when it does not fall right, round the first part down. Keep the order of the rows.",
      ],
      starter: but(S.split, [/    customers = [\s\S]*?    return train, test\n/.exec(S.split)[0], "    cut = int(len(rows) * 0.75)\n    return rows[:cut], rows[cut:]\n"]),
      solution: S.split,
      tests: tests(`
def _rows(names):
    seen = {}
    out = []
    for name in names:
        seen[name] = seen.get(name, 0) + 1
        out.append({"customer": name, "month": seen[name]})
    return out

def _try(names, known):
    rows = _rows(names)
    copy = [dict(row) for row in rows]
    got = split(rows)
    assert isinstance(got, tuple) and len(got) == 2, "split must return two lists: train, test."
    show = lambda part: [(row["customer"], row["month"]) for row in part]
    train, test = show(got[0]), show(got[1])
    both = sorted({c for c, _ in train} & {c for c, _ in test})
    assert not both, f"In both parts: {', '.join(both)}."
    for name, part, want in [("train", train, [r for r in copy if r["customer"] in known]), ("test", test, [r for r in copy if r["customer"] not in known])]:
        assert part == show(want), f"{name}: expected {show(want)}, yours is {part}."

def test_nobody_in_both():
    """The four customers of the example: three to learn, one to test."""
    _try(["Ada", "Emil", "Mina", "Noor"] * 2, {"Ada", "Emil", "Mina"})

def test_first_appearance():
    """Customers count in the order they first appear, not in alphabetical order, and have different numbers of rows."""
    _try(["Zoe", "Zoe", "Zoe", "Bo", "Mina", "Zoe", "Ada", "Bo", "Ada", "Ada"], {"Zoe", "Bo", "Mina"})

def test_new_data():
    """Other customers, different at every test run."""
    r = _random.Random(SEED)
    names = [f"C{r.randint(1, 9)}" for _ in range(30)]
    order = list(dict.fromkeys(names))
    _try(names, set(order[:len(order) * 3 // 4]))`),
      wrong: [
        but(S.split, ['list(dict.fromkeys(row["customer"] for row in rows))', 'sorted({row["customer"] for row in rows})']),
        but(S.split, ["int(len(customers) * 0.75)", "len(customers) // 2"]),
        but(S.split, [/    customers = [\s\S]*?    return train, test\n/.exec(S.split)[0], "    rows = sorted(rows, key=lambda r: r[\"customer\"])\n    cut = int(len(rows) * 0.75)\n    return rows[:cut], rows[cut:]\n"]),
        but(S.split, ['    test = [row for row in rows if row["customer"] not in known]', "    test = rows[int(len(rows) * 0.75):]"]),
      ],
      hints: [
        "Do not cut the rows: cut the list of customers. Then each row follows its customer.",
        "list(dict.fromkeys(names)) gives each name once, in the order of first appearance.",
        "known = set(customers[:int(len(customers) * 0.75)]). A row goes to train if row[\"customer\"] in known, else to test.",
      ],
      docs: [["Leak", "Information from the test that reaches the learning. The score goes up, and it means nothing."], ["Usual leaks", "The same person on both sides, the future used to predict the past, a column that is filled in only after the event."]],
      takeaway: "A score that is too good is a clue. Look for what the model already knew.",
      skill: "python.honest-model-evaluation.write",
      objectives: { test_nobody_in_both: "python.honest-model-evaluation.interpret" },
    }),
    step({
      id: "py9.model-probability",
      title: "From a score to a probability",
      concepts: ["logistic-regression-from-scratch", "functions"],
      goal: "Mix several clues into one number between 0 and 1.",
      instructions: [
        "One clue is little. Days since the last order push towards leaving; a long list of orders pushes towards staying. Give each clue a weight, and add.",
        "The score is: bias + value 1 × weight 1 + value 2 × weight 2, and so on. The bias is the starting point, before any clue.",
        "A score can be any number. Turn it into a probability with 1 / (1 + e^(-score)): math.exp(-score) computes e^(-score).",
        "Write probability(values, weights, bias), for any number of clues. A score of 0 gives 0.5.",
      ],
      starter: S.probability.replace(/    score = [\s\S]*?-score\)\)\n/, "    ...\n"),
      solution: S.probability,
      tests: tests(`
import math as _math

def test_zero():
    """A score of 0 gives 0.5, even with clues that cancel each other."""
    _near(probability([7], [0], 0), 0.5, "Probability")
    _near(probability([2, 4], [2, -1], 0), 0.5, "Probability")

def test_example():
    """40 days and 2 orders: the score is 0.2, the probability about 0.55."""
    _near(probability([40, 2], [0.05, -0.4], -1), 1 / (1 + _math.exp(-0.2)), "Probability")

def test_up_and_down():
    """Three clues. A higher score gives a higher probability, always between 0 and 1."""
    low, high = probability([1, 1, 1], [-3, -2, -4], 1), probability([1, 1, 1], [3, 2, 4], 1)
    _near(low, 1 / (1 + _math.exp(8)), "Probability for a score of -8")
    _near(high, 1 / (1 + _math.exp(-10)), "Probability for a score of 10")

def test_new_data():
    """Other clues and weights, different at every test run."""
    r = _random.Random(SEED)
    n = r.randint(2, 5)
    values, weights, bias = [r.randint(0, 9) for _ in range(n)], [r.randint(-10, 10) / 20 for _ in range(n)], r.choice([-1, 0.5, 2])
    _near(probability(values, weights, bias), 1 / (1 + _math.exp(-(bias + sum(v * w for v, w in zip(values, weights))))), "Probability")`),
      wrong: [
        but(S.probability, ["score = bias + sum", "score = sum"]),
        but(S.probability, ["math.exp(-score)", "math.exp(score)"]),
        but(S.probability, ["return 1 / (1 + math.exp(-score))", "return min(1, max(0, score))"]),
        but(S.probability, ["bias + sum(v * w for v, w in zip(values, weights))", "bias + values[0] * weights[0] + (values[1] * weights[1] if len(values) > 1 else 0)"]),
      ],
      hints: [
        "First the score alone, and print it: for 40 days and 2 orders it must be -1 + 2 - 0.8 = 0.2.",
        "sum(v * w for v, w in zip(values, weights)) works for any number of clues. Do not forget the bias.",
        "Then return 1 / (1 + math.exp(-score)). The minus sign matters: without it, the probability goes down when the score goes up.",
      ],
      docs: [["Sigmoid", "The name of 1 / (1 + e^(-score)). It is flat near 0 and near 1, and steep in the middle."], ["Logistic regression", "Weights, a bias and a sigmoid: that is the whole model."]],
      takeaway: "A weight says how much a clue pushes, and in which direction. The sigmoid turns the sum into a probability.",
      skill: "python.logistic-regression-from-scratch.write",
    }),
    step({
      id: "py9.model-one-step",
      title: "One step of training",
      concepts: ["logistic-regression-from-scratch", "loops"],
      goal: "Correct a weight and a bias a little, in the direction that reduces the errors.",
      instructions: [
        "With one clue x, the model gives probability(x, w, b). It is given. At the start, w and b are 0: it says 0.5 for everyone.",
        "For each customer, the error is probability - y, where y is 1 if the customer left. Said 0.5 and the customer left: the error is -0.5, too low.",
        "Write one_step(xs, ys, w, b, rate). slope_w is the average of error × x, and slope_b is the average of the errors. Return the pair (w - rate × slope_w, b - rate × slope_b).",
        "Compute both slopes before you change anything. The rest of the code repeats your step 200 times: watch the probabilities move.",
      ],
      starter: S.train.replace(/    errors = \[[\s\S]*?rate \* slope_b\n/, "    ...\n    return w, b\n"),
      solution: S.train,
      tests: tests(`
import math as _math

def _step(xs, ys, w, b, rate):
    e = [1 / (1 + _math.exp(-(w * x + b))) - y for x, y in zip(xs, ys)]
    return w - rate * sum(a * x for a, x in zip(e, xs)) / len(xs), b - rate * sum(e) / len(xs)

def _compare(got, want):
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"A pair (w, b) is expected. Yours: {got!r}."
    _near(got[0], want[0], "w")
    _near(got[1], want[1], "b")

def test_by_hand():
    """Two customers, w = b = 0: the errors are 0.5 and -0.5, so w becomes 0.5 and b stays 0."""
    _compare(one_step([1, 3], [0, 1], 0, 0, 1), (0.5, 0))

def test_both_from_the_same_start():
    """The bias uses the errors made before the weight changed."""
    _compare(one_step([1, 2, 4], [0, 1, 1], 0.5, -1, 0.8), _step([1, 2, 4], [0, 1, 1], 0.5, -1, 0.8))

def test_many_steps():
    """After 300 steps, the customers who left have the high probabilities."""
    xs, ys, w, b = [0.1, 0.4, 2.5, 1.3, 3.0, 0.3], [0, 0, 1, 1, 1, 0], 0, 0
    for _ in range(300):
        w, b = one_step(xs, ys, w, b, 0.5)
    for x, y in zip(xs, ys):
        p = 1 / (1 + _math.exp(-(w * x + b)))
        assert (p > 0.5) == (y == 1), f"For x = {x}, the model says {p:.2f} and the answer is {y}."

def test_new_data():
    """Other customers and starts, different at every test run."""
    r = _random.Random(SEED)
    n = r.randint(3, 8)
    case = ([r.randint(1, 30) / 10 for _ in range(n)], [r.randint(0, 1) for _ in range(n)], r.choice([-0.5, 0.3, 1]), r.choice([-1, 0.2]), r.choice([0.1, 0.5]))
    _compare(one_step(*case), _step(*case))`),
      wrong: [
        but(S.train, ["w - rate * slope_w, b - rate * slope_b", "w + rate * slope_w, b + rate * slope_b"]),
        but(S.train, ["zip(errors, xs)) / len(xs)", "zip(errors, xs))"], ["sum(errors) / len(xs)", "sum(errors)"]),
        but(S.train, ["sum(e * x for e, x in zip(errors, xs))", "sum(errors)"]),
        but(S.train, ["    slope_b = sum(errors) / len(xs)\n", "    w = w - rate * slope_w\n    slope_b = sum(probability(x, w, b) - y for x, y in zip(xs, ys)) / len(xs)\n"], ["return w - rate * slope_w, b", "return w, b"]),
      ],
      hints: [
        "Start with the list of errors: errors = [probability(x, w, b) - y for x, y in zip(xs, ys)].",
        "slope_w = sum(e * x for e, x in zip(errors, xs)) / len(xs), and slope_b = sum(errors) / len(xs).",
        "Subtract, since the slope points to where the error grows: return w - rate * slope_w, b - rate * slope_b.",
      ],
      docs: [["Gradient descent", "Many small steps, each against the slope. All neural networks learn this way."], ["The rate", "The size of the step. Too small, it takes forever; too large, it jumps over the good place."]],
      takeaway: "Training is this step, repeated: look at the errors, and move each number a little against them.",
      skill: "python.logistic-regression-from-scratch.write",
      objectives: { test_many_steps: "python.loops.write" },
    }),
    step({
      id: "py9.model-groups",
      title: "Groups that nobody named",
      concepts: ["loops", "lists", "functions"],
      goal: "Put customers who look alike together, without any right answer to learn from.",
      instructions: [
        "Until now, the model learned from customers whose answer was known: left, or stayed. Here nobody knows the answer. You only want to see which customers are alike. This is called clustering.",
        "Each customer has two clues from 0 to 10: how often they buy, and how much they spend. You choose how many groups you want, and one starting point for each: its centre.",
        "Write nearest(points, centres): for each customer, the number of the closest centre (0, 1, 2…). If two are as close, take the first. To compare distances, (x - cx)² + (y - cy)² is enough.",
        "Write move(points, chosen, centres): each centre goes to the average of its customers, as a pair (x, y). A centre without any customer stays where it is. The program then repeats both, until the groups no longer change.",
      ],
      starter: S.groups.replace(/    chosen = \[\][\s\S]*?return chosen\n/, "    ...\n").replace(/    moved = \[\][\s\S]*?return moved\n/, "    ...\n"),
      solution: S.groups,
      tests: tests(`
def _pairs(got, want):
    assert isinstance(got, list) and all(isinstance(c, (tuple, list)) and len(c) == 2 for c in got), f"A list of pairs (x, y) is expected. Yours: {got!r}."
    assert len(got) == len(want), f"{len(want)} centres are expected. Yours: {len(got)}. A group without customers keeps its centre."
    for number, (g, w) in enumerate(zip(got, want)):
        _near(g[0], w[0], f"Centre {number}, first value")
        _near(g[1], w[1], f"Centre {number}, second value")

def _chosen(points, centres, want):
    got = nearest(points, centres)
    assert got == want, f"The numbers of the groups: {want} is expected. Yours: {got!r}."

def test_nearest():
    """Each customer goes to the closest centre."""
    _chosen([(1, 1), (9, 9), (2, 1)], [(0, 0), (10, 10)], [0, 1, 0])

def test_both_clues():
    """Both clues count, in both directions."""
    _chosen([(0, 9), (9, 0), (5, 1)], [(9, 1), (1, 9)], [1, 0, 0])
    _chosen([(5, 5)], [(5, 0), (2, 3)], [1])

def test_equal():
    """As close to two centres: the first one."""
    _chosen([(5, 0)], [(0, 0), (10, 0)], [0])

def test_move():
    """The centre goes to the average of its customers."""
    _pairs(move([(1, 2), (3, 6), (9, 9)], [0, 0, 1], [(0, 0), (5, 5)]), [(2, 4), (9, 9)])

def test_empty_group():
    """A centre that nobody chose stays where it is."""
    _pairs(move([(1, 1)], [1], [(7, 7), (0, 0)]), [(7, 7), (1, 1)])

def test_new_data():
    """Two real groups, different at every test run: they are found."""
    r = _random.Random(SEED)
    low = [(r.uniform(0, 3), r.uniform(0, 3)) for _ in range(r.randint(3, 6))]
    high = [(r.uniform(7, 10), r.uniform(7, 10)) for _ in range(r.randint(3, 6))]
    points, centres = low + high, [low[0], high[0]]
    _chosen(points, centres, [0] * len(low) + [1] * len(high))
    middle = lambda ps: (sum(p[0] for p in ps) / len(ps), sum(p[1] for p in ps) / len(ps))
    _pairs(move(points, nearest(points, centres), centres), [middle(low), middle(high)])`),
      wrong: [
        but(S.groups, ["distances.index(min(distances))", "distances.index(max(distances))"]),
        but(S.groups, ["(x - cx) ** 2 + (y - cy) ** 2", "(x - cx) ** 2"]),
        but(S.groups, ["(x - cx) ** 2 + (y - cy) ** 2", "(x - cx) + (y - cy)"]),
        but(S.groups, ["        if mine:\n            centre =", "        if not mine:\n            continue\n        centre ="], ["        moved.append(centre)", "        moved.append(centre)"]),
        but(S.groups, ["/ len(mine), sum(y for x, y in mine) / len(mine)", "/ len(points), sum(y for x, y in mine) / len(points)"]),
      ],
      hints: [
        "For one customer, make the list of its distances to every centre. distances.index(min(distances)) gives the number of the smallest, and the first one when two are equal.",
        "In move, go through for number, centre in enumerate(centres), and collect the customers whose chosen number is this one.",
        "If the collected list is empty, keep the centre. If not: (sum of the x ÷ how many, sum of the y ÷ how many).",
      ],
      docs: [["k-means", "The name of this method. In scikit-learn, KMeans does it. Other starting points can give other groups: try several."], ["Why from 0 to 10?", "With euros and numbers of orders side by side, the euros would decide alone, because they are larger. Bring the clues to the same scale first."]],
      takeaway: "The program always finds as many groups as you ask for, even if there are none. A group is useful when you can name it, and would treat it differently.",
      skill: "python.loops.write",
      objectives: { test_empty_group: "python.data-validation.write" },
    }),
    step({
      id: "py9.model-tree",
      title: "One question, then another",
      concepts: ["loops", "conditionals", "functions"],
      goal: "Find the question that separates the customers best: the first branch of a decision tree.",
      instructions: [
        "A decision tree is a model that you can read: “60 days or more since the last order?”, then, for those who say yes, “2 orders or more?”. At the end of each path, there is an answer. The computer finds the questions alone, one after the other.",
        "Each customer is a dictionary, with clues and the answer: {\"days\": 75, \"orders\": 1, \"left\": 1}. left is 1 for those who left, and 0 for the others.",
        "Write mistakes(rows): if you give the most common answer to all these customers, how many are wrong? With 3 who left and 7 who stayed, it is 3. For an empty list, 0.",
        "Write best_question(rows, clues): try each clue, in the order of the list, and each limit found in the customers, from the smallest. The customers with row[clue] >= limit go to one side, the others to the other side.",
        "Give back the pair (clue, limit) with the fewest mistakes in the two sides together. If two are equal, keep the first. If no question does better than no question at all, give back None.",
      ],
      starter: S.tree.replace(/    left = sum[\s\S]*?len\(rows\) - left\)\n/, "    ...\n").replace(/    best, fewest = None[\s\S]*?return best\n/, "    ...\n"),
      solution: S.tree,
      tests: tests(`
def _rows(*table):
    return [{"days": d, "orders": o, "left": a} for d, o, a in table]

def _ask(rows, clues, want):
    got = best_question(rows, clues)
    got = tuple(got) if isinstance(got, list) else got
    assert got == want, f"For {rows}, the best question is {want!r}. Yours: {got!r}."

def _wrong(rows):
    ones = [row for row in rows if row["left"] == 1]
    return min(len(ones), len(rows) - len(ones))

def test_mistakes():
    """The least common answer is the number of mistakes."""
    for answers, want in [([1, 1, 0, 0, 0, 0], 2), ([1, 1, 1, 0], 1), ([1, 1], 0), ([0, 1], 1), ([], 0)]:
        got = mistakes(_rows(*[(1, 1, a) for a in answers]))
        assert got == want, f"With the answers {answers}, {want} are wrong. Yours: {got!r}."

def test_one_clue():
    """The limit that separates those who left from the others."""
    _ask(_rows((10, 1, 0), (20, 1, 0), (70, 1, 1), (90, 1, 1)), ["days"], ("days", 70))
    _ask(_rows((90, 1, 1), (20, 1, 0), (10, 1, 0), (70, 1, 1), (80, 1, 0)), ["days"], ("days", 70))

def test_other_side():
    """The question also works when those below the limit are the ones who left."""
    _ask(_rows((50, 1, 1), (50, 2, 1), (50, 5, 0), (50, 8, 0)), ["days", "orders"], ("orders", 5))

def test_best_clue():
    """All the clues are tried, and the best one wins."""
    rows = _rows((10, 1, 1), (20, 9, 0), (70, 2, 1), (90, 8, 0), (95, 1, 1))
    _ask(rows, ["days", "orders"], ("orders", 8))
    _ask(rows, ["days"], None)

def test_equal():
    """Two questions as good: the first clue, then the smallest limit."""
    rows = _rows((10, 1, 0), (80, 7, 1))
    _ask(rows, ["days", "orders"], ("days", 80))
    _ask(rows, ["orders", "days"], ("orders", 7))
    _ask(_rows((1, 0, 0), (2, 0, 1), (3, 0, 0), (4, 0, 1)), ["days"], ("days", 2))
    _ask(_rows((1, 0, 0), (9, 0, 1), (10, 0, 0), (40, 0, 1)), ["days"], ("days", 9))

def test_no_question():
    """No question helps: None."""
    _ask(_rows((10, 1, 0), (80, 7, 0)), ["days", "orders"], None)
    _ask(_rows((10, 1, 0), (10, 1, 1)), ["days", "orders"], None)

def test_new_data():
    """Other customers, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(6):
        rows = _rows(*[(r.randint(1, 30), r.randint(0, 6), r.randint(0, 1)) for _ in range(12)])
        tries = [(sum(_wrong([x for x in rows if (x[c] >= v) == side]) for side in (True, False)), i, v, c) for i, c in enumerate(["days", "orders"]) for v in {x[c] for x in rows}]
        few, _, limit, clue = min(tries)
        _ask(rows, ["days", "orders"], (clue, limit) if few < _wrong(rows) else None)`),
      wrong: [
        but(S.tree, ["return min(left, len(rows) - left)", "return left"]),
        but(S.tree, ["return min(left, len(rows) - left)", "return len(rows) - left"]),
        but(S.tree, ["if row[clue] >= limit]\n            no", "if row[clue] > limit]\n            no"]),
        but(S.tree, ["if total < fewest:", "if total <= fewest:"]),
        but(S.tree, ["best, fewest = None, mistakes(rows)", "best, fewest = None, len(rows) + 1"]),
        but(S.tree, ["mistakes(yes) + mistakes(no)", "mistakes(yes)"]),
        but(S.tree, ["    for clue in clues:\n", "    for clue in clues[:1]:\n"]),
        but(S.tree, ["best, fewest = (clue, limit), total", "best = (clue, limit)"]),
      ],
      hints: [
        "In mistakes, count those who left, then those who stayed. The smaller number is wrong.",
        "In best_question, keep two variables: the best question so far, and its number of mistakes. Start with None and mistakes(rows).",
        "For each limit: make the list yes, make the list no, then add mistakes(yes) and mistakes(no). Change the best only if this total is smaller.",
      ],
      docs: [["Random forest", "Hundreds of small trees, each made with other customers and other clues, then a vote. It is often better than one tree, and nobody can read it any more."], ["In a real project", "scikit-learn has DecisionTreeClassifier. It measures how mixed the groups are in a finer way, but the idea is this one."]],
      takeaway: "With enough questions, a tree makes no mistake at all on the customers it knows: it has a path for each of them. This is why a tree is stopped early, and judged on others.",
      skill: "python.functions.write",
      objectives: { test_no_question: "python.data-validation.write" },
    }),
    step({
      id: "py9.model-folds",
      title: "Five exams, not one",
      concepts: ["honest-model-evaluation", "functions"],
      goal: "Judge a model several times, each time on customers it never saw, and see how much its mark moves.",
      instructions: [
        "With 15 customers, keeping 3 aside gives a mark that depends on luck: which 3? So take turns. Cut the customers into 5 groups. Each group is the exam once, and the model learns on the 4 others. This is called cross validation.",
        "Write folds(rows, k): a list of k groups. The rows go into them one after the other, like cards: the first into group 0, the second into group 1, and so on, then again from group 0.",
        "Write exams(rows, k, learn, score): the list of the k marks, in the order of the groups. learn(others) receives all the rows of the other groups, and gives a new model. score(model, group) gives its mark.",
        "Here, learn and score are functions that you receive, like any other value. This way, exams works for every model.",
      ],
      starter: S.folds.replace(/    return \[rows\[start::k\][^\n]*\n/, "    ...\n").replace(/    groups = folds\(rows, k\)[\s\S]*?return marks\n/, "    ...\n"),
      solution: S.folds,
      tests: tests(`
def _spy(rows, k):
    seen = []
    def learn(others):
        seen.append(sorted(others))
        return len(seen)
    def score(model, group):
        return (model, sorted(group))
    return exams(rows, k, learn, score), seen

def test_folds():
    """The rows are given like cards."""
    for rows, k, want in [([1, 2, 3, 4, 5, 6], 3, [[1, 4], [2, 5], [3, 6]]), ([1, 2, 3, 4, 5], 2, [[1, 3, 5], [2, 4]]), (["a", "b"], 2, [["a"], ["b"]])]:
        got = folds(rows, k)
        assert isinstance(got, list) and [list(g) for g in got] == want, f"folds({rows}, {k}) gives {want}. Yours: {got!r}."

def test_never_seen():
    """The model never learns with the group of its exam."""
    marks, seen = _spy([1, 2, 3, 4, 5, 6], 3)
    assert len(seen) == 3, f"A new model learns for each of the 3 groups. Yours learned {len(seen)} times."
    for others, exam in zip(seen, [[1, 4], [2, 5], [3, 6]]):
        both = [row for row in exam if row in others]
        assert not both, f"The model learned with {both}, and these rows are in its exam."
        assert sorted(others + exam) == [1, 2, 3, 4, 5, 6], f"For the exam {exam}, the model learns with all the others. Yours received {others}."

def test_marks():
    """One mark for each group, in order, each with its own model."""
    marks, seen = _spy([1, 2, 3, 4, 5, 6], 3)
    want = [(1, [1, 4]), (2, [2, 5]), (3, [3, 6])]
    assert marks is not None and list(marks) == want, f"Each group is marked with the model that learned without it. Expected {want}, yours: {marks!r}."

def test_same_values():
    """Two equal rows are two customers: both are used."""
    marks, seen = _spy([7, 7, 7, 7], 2)
    assert seen == [[7, 7], [7, 7]], f"Four customers look the same: each model learns with two of them. Yours received {seen}."

def test_new_data():
    """Other rows and other numbers of groups, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(5):
        k = r.randint(2, 5)
        rows = [r.randint(0, 50) for _ in range(r.randint(k * 2, 20))]
        groups = [[row for i, row in enumerate(rows) if i % k == n] for n in range(k)]
        got = exams(rows, k, lambda others: sum(others) / len(others), lambda model, group: sum(group) / len(group) - model)
        want = [sum(g) / len(g) - (sum(rows) - sum(g)) / (len(rows) - len(g)) for g in groups]
        assert isinstance(got, (list, tuple)) and len(got) == k, f"{k} marks are expected. Yours: {got!r}."
        for number, (a, b) in enumerate(zip(got, want)):
            _near(a, b, f"Mark of group {number}")`),
      wrong: [
        but(S.folds, ["if i != number for row in g]", "for row in g]"]),
        but(S.folds, ["others = [row for i, g in enumerate(groups) if i != number for row in g]", "others = [row for row in rows if row not in group]"]),
        but(S.folds, ["score(learn(others), group)", "score(learn(group), others)"]),
        but(S.folds, ["score(learn(others), group)", "score(learn(others), others)"]),
        but(S.folds, ["[rows[start::k] for start in range(k)]", "[rows[start * (len(rows) // k):(start + 1) * (len(rows) // k)] for start in range(k)]"]),
        but(S.folds, ["    return marks\n", "    return sum(marks) / k\n"]),
      ],
      hints: [
        "rows[start::k] takes one row out of k, from the place start.",
        "In exams, for each number of group, put the rows of all the other groups into one new list.",
        "Then model = learn(others), and score(model, group) goes at the end of the list of marks.",
      ],
      docs: [["How many groups?", "Five or ten is usual. More groups give more to learn from each time, and take longer."], ["Not for every table", "If one customer has several rows, keep them in one group. And with dates, never learn from the future: always put the exam after the lesson."]],
      takeaway: "One mark is an opinion. Five marks also say how much to trust it: if they go from 33% to 100%, you know that you need more customers, not one more decimal.",
      skill: "python.honest-model-evaluation.write",
      objectives: { test_folds: "python.functions.write" },
    }),
    step({
      id: "py9.model-rank",
      title: "Who do we call first?",
      concepts: ["honest-model-evaluation", "functions"],
      goal: "Judge a model by the order it gives to customers, when the team can only call a few of them.",
      instructions: [
        "The team can make 200 calls, and the shop has 10,000 customers. “Will this one leave, yes or no?” does not help. The model must put the customers in the right order. Each customer is a pair: the score of the model, then 1 if they left, 0 if they stayed.",
        "Write share_found(customers, calls): call the customers with the highest scores first. Among all those who left, which share do these calls reach? A number from 0 to 1. If nobody left, give back None.",
        "If two customers have the same score, keep the order of the list. The list that you receive must not change.",
        "Write well_ordered(customers): take every pair made of one who left and one who stayed. The pair gives 1 point if the one who left has the higher score, half a point if the scores are equal. Give back points ÷ number of pairs.",
        "If nobody left, or if everybody left, there is no pair: None.",
      ],
      starter: S.rank.replace(/    left = sum\(gone[\s\S]*?\/ left\n/, "    ...\n").replace(/    left = \[score[\s\S]*?len\(stayed\)\)\n/, "    ...\n").replace("    if share is not None:\n", "    if isinstance(share, float):\n"),
      solution: S.rank.replace("    if share is not None:\n", "    if isinstance(share, float):\n"),
      tests: tests(`
def _pairs(rows):
    a = [s for s, g in rows if g]
    b = [s for s, g in rows if not g]
    return sum((x > y) + (x == y) / 2 for x in a for y in b) / (len(a) * len(b))

def test_share():
    """The calls go to the highest scores."""
    rows = [(0.2, 0), (0.9, 1), (0.5, 1), (0.7, 0), (0.1, 1), (0.3, 1)]
    for calls, want in [(1, 0.25), (2, 0.25), (3, 0.5), (6, 1)]:
        _near(share_found(list(rows), calls), want, f"{calls} call(s) for {rows}")

def test_same_score():
    """Same score: the order of the list decides."""
    _near(share_found([(0.5, 0), (0.5, 1), (0.5, 1)], 1), 0, "Three equal scores, and the first customer stayed")
    _near(share_found([(0.5, 1), (0.5, 0), (0.5, 0)], 1), 1, "Three equal scores, and the first customer left")

def test_list_kept():
    """The list of the shop is not changed."""
    rows = [(0.2, 0), (0.9, 1), (0.5, 1)]
    share_found(rows, 2)
    well_ordered(rows)
    assert rows == [(0.2, 0), (0.9, 1), (0.5, 1)], f"The list has changed: {rows}. Use sorted(), which makes a new list."

def test_order():
    """The share of pairs in the right order."""
    for rows, want in [([(0.9, 1), (0.8, 1), (0.1, 0)], 1), ([(0.1, 1), (0.9, 0)], 0), ([(0.5, 1), (0.5, 0)], 0.5), ([(0.9, 1), (0.3, 1), (0.6, 0), (0.1, 0)], 0.75)]:
        _near(well_ordered(rows), want, f"well_ordered({rows})")

def test_nobody():
    """Nobody left, or everybody: there is nothing to measure."""
    got = share_found([(0.4, 0), (0.2, 0)], 1)
    assert got is None, f"Nobody left: share_found gives None. Yours: {got!r}."
    for rows in ([(0.4, 0), (0.2, 0)], [(0.4, 1), (0.2, 1)], []):
        got = well_ordered(rows)
        assert got is None, f"well_ordered({rows}) gives None: there is no pair. Yours: {got!r}."

def test_new_data():
    """Other customers, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(6):
        rows = [(r.randint(0, 20) / 20, int(r.random() < 0.4)) for _ in range(r.randint(6, 25))] + [(0.5, 1), (0.45, 0)]
        calls = r.randint(1, len(rows))
        top = sorted(rows, key=lambda c: -c[0])[:calls]
        _near(share_found(list(rows), calls), sum(g for s, g in top) / sum(g for s, g in rows), f"{calls} call(s) for {rows}")
        _near(well_ordered(list(rows)), _pairs(rows), f"well_ordered({rows})")`),
      wrong: [
        but(S.rank, ["key=lambda c: c[0], reverse=True)", "key=lambda c: c[0])"]),
        but(S.rank, ["key=lambda c: c[0], reverse=True)", "reverse=True)"]),
        but(S.rank, ["for score, gone in first) / left", "for score, gone in first) / calls"]),
        but(S.rank, ["points += 0.5", "points += 1"]),
        but(S.rank, ["points += 0.5", "points += 0"]),
        but(S.rank, ["if not left or not stayed:", "if not left:"]),
        but(S.rank, ["    if left == 0:\n        return None\n", ""]),
        but(S.rank, ["    first = sorted(customers, key=lambda c: c[0], reverse=True)[:calls]", "    customers.sort(key=lambda c: c[0], reverse=True)\n    first = customers[:calls]"]),
      ],
      hints: [
        "sorted(customers, key=lambda c: c[0], reverse=True) gives a new list, with the highest scores first. [:calls] keeps the first ones.",
        "The last figure of each pair is 1 or 0: sum() counts those who left.",
        "For well_ordered, make two lists of scores: left and stayed. Then two loops, one inside the other, compare each with each.",
      ],
      docs: [["AUC", "The name of the second mark in the reports: area under the ROC curve. 1 is a perfect order, 0.5 is what luck gives, and 0 is the order upside down. scikit-learn has roc_auc_score."], ["Lift", "What the first calls reach, compared with calls made by chance. If 10% of the calls reach 40% of those who left, the lift is 4."]],
      takeaway: "A mark for all the customers says if the model puts them in a good order. The share found with your number of calls says if it is useful to you. Always ask for the second one.",
      skill: "python.honest-model-evaluation.write",
      objectives: { test_nobody: "python.data-validation.write" },
    }),
    step({
      id: "py9.model-together",
      title: "Bought together, or only popular?",
      concepts: ["dictionaries", "lists", "functions"],
      goal: "Find the products that really go together, and not those that everybody buys anyway.",
      instructions: [
        "Under the lamp, the page says: “Often bought together”. The easy way counts the products found most often in the orders of the lamp. The gift card wins. It wins with the rug too, because it is in most orders.",
        "Write goes_with(orders, product, least=2). For each other product, compare two shares: its share in the orders that hold this product, and its share in all the orders. Divide the first by the second. This is called the lift.",
        "Keep a product only if its lift is above 1, and if at least least orders hold the two products together. One order proves nothing.",
        "Give back a list of pairs (other product, lift): the highest lift first, and the alphabetical order when two are equal. A product written twice in one order counts once. If nobody bought this product, give back an empty list.",
      ],
      starter: S.together.replace(/    baskets = \[set[\s\S]*?-pair\[1\]\)\n/, "    ...\n"),
      solution: S.together,
      tests: tests(`
def _go(orders, product, want, **more):
    copy = [list(order) for order in orders]
    got = goes_with(copy, product, **more)
    assert isinstance(got, list), f"A list of pairs is expected. Yours: {got!r}."
    assert copy == orders, "The orders have changed. Work on new lists."
    assert all(isinstance(pair, (tuple, list)) and len(pair) == 2 for pair in got), f"Each element is a pair (product, lift). Yours: {got!r}."
    assert [pair[0] for pair in got] == [name for name, _ in want], f"With {product!r} in {orders}, the products are {[name for name, _ in want]}, in this order. Yours: {[pair[0] for pair in got]}."
    for (name, lift), pair in zip(want, got):
        _near(pair[1], lift, f"The lift of {name!r} with {product!r}")

_ORDERS = [["lamp", "bulb", "card"], ["lamp", "bulb", "card"], ["lamp", "card"], ["rug", "card"], ["rug", "card"], ["rug", "card"], ["vase", "bulb"], ["vase", "card"]]

def test_lift():
    """The share with the product, divided by the share in all the orders."""
    _go([["lamp", "bulb"], ["lamp", "bulb"], ["rug"], ["rug"]], "lamp", [("bulb", 2)])
    _go([["a", "b"], ["a", "b"], ["a"], ["b"], ["c"], ["c"], ["c"], ["c"]], "a", [("b", 16 / 9)])

def test_popular():
    """What is in every order is not a companion."""
    _go([["lamp", "bulb", "card"], ["lamp", "bulb", "card"], ["rug", "card"], ["rug", "card"]], "lamp", [("bulb", 2)])
    _go(_ORDERS, "vase", [])

def test_least():
    """One order proves nothing, except if you ask for it."""
    orders = [["lamp", "mat"], ["lamp", "bulb"], ["lamp", "bulb"], ["rug"], ["rug"], ["rug"]]
    _go(orders, "lamp", [("bulb", 2)])
    _go(orders, "lamp", [("bulb", 2), ("mat", 2)], least=1)
    _go(orders, "lamp", [], least=3)

def test_order_of_the_list():
    """The highest lift first, then the alphabetical order."""
    orders = [["tea", "cup", "milk", "bag"], ["tea", "cup", "milk", "bag"], ["bag"], ["rug"], ["rug"], ["rug"]]
    _go(orders, "tea", [("cup", 3), ("milk", 3), ("bag", 2)])

def test_twice():
    """Two bulbs in one order: one order."""
    _go([["lamp", "bulb", "bulb"], ["lamp"], ["rug"], ["rug"]], "lamp", [])
    _go([["lamp", "lamp", "bulb"], ["lamp", "bulb", "bulb"], ["rug"], ["rug"]], "lamp", [("bulb", 2)])

def test_never_bought():
    """A product that nobody bought, or no order at all."""
    _go(_ORDERS, "sofa", [])
    _go([], "lamp", [])

def test_new_data():
    """Other orders, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(5):
        orders = [r.sample(["a", "b", "c", "d", "e"], r.randint(1, 3)) for _ in range(r.randint(8, 24))]
        n, mine = len(orders), sum("a" in o for o in orders)
        want = {}
        for x in "bcde":
            both, all_x = sum("a" in o and x in o for o in orders), sum(x in o for o in orders)
            if both >= 2 and both * n > mine * all_x:
                want[x] = both * n / (mine * all_x)
        got = goes_with([list(o) for o in orders], "a")
        assert isinstance(got, list) and {p[0] for p in got} == set(want), f"With 'a' in {orders}, the products are {sorted(want)}. Yours: {got!r}."
        for name, lift in got:
            _near(lift, want[name], f"The lift of {name!r}")
        assert all(x[1] >= y[1] - 1e-9 for x, y in zip(got, got[1:])), f"The highest lift comes first. Yours: {got!r}."`),
      wrong: [
        but(S.together, ["found.append((other, here / everywhere))", "found.append((other, here))"]),
        but(S.together, ["        if here > everywhere:\n            found", "        if True:\n            found"]),
        but(S.together, ["if both < least:", "if both <= least:"]),
        but(S.together, ["if both < least:", "if both < 2:"]),
        but(S.together, ["[set(order) for order in orders]", "[list(order) for order in orders]"], ["set().union(*baskets)", "{x for b in baskets for x in b}"], ["sum(other in basket for basket in with_it)", "sum(basket.count(other) for basket in with_it)"]),
        but(S.together, ["key=lambda pair: -pair[1])", "key=lambda pair: pair[1])"]),
        but(S.together, ["for other in sorted(set().union(*baskets) - {product}):", "for other in sorted(set().union(*baskets) - {product}, reverse=True):"]),
        but(S.together, ["/ len(baskets)\n", "/ len(with_it)\n"]),
      ],
      hints: [
        "Turn each order into a set first: a product is in it or not, and never twice.",
        "Make the list of the orders that hold the product. If other is in 2 of these 3, its share here is 2 / 3. Then the same in all the orders.",
        "Put (other, here / everywhere) in a list. For the order at the end: sort the names first, then sorted(found, key=lambda pair: -pair[1]). When two are equal, sorted keeps the order they had.",
      ],
      docs: [["In a real shop", "Thousands of products and millions of orders: the same count is written in SQL, where a table of orders is joined with itself. The minimum is then far above 2."], ["Recommendation", "Large sites also look at people: “those who bought what you bought also liked…”. The danger is the same: what is popular comes out everywhere."]],
      takeaway: "Before you say that two things go together, ask how often the second one happens anyway. It is true for products, for adverts and for the causes of a breakdown.",
      skill: "python.functions.write",
      objectives: { test_popular: "python.honest-model-evaluation.write" },
    }),
    {
      id: "py9.model-trust",
      version: 1,
      kind: "questions",
      title: "Would you use this model?",
      mobile: ["py-ia-1"],
      concepts: ["honest-model-evaluation", "logistic-regression-from-scratch"],
      goal: "Read a short report about a model, and decide what it allows you to say.",
      instructions: ["Read the report, then answer. Nothing runs here."],
      code: `Model: which customers will leave?
1,000 customers kept aside. 50 of them left.

               left   stayed
we warned        30      120
we said nothing  20      830

accuracy of the model              86%
accuracy of "nobody leaves"        95%

weights:  days since last order   +0.05
          number of orders        -0.40`,
      questions: [
        { id: "q_found", prompt: "Among the customers who left, what share did the model find?", options: ["86%", "20%: 30 of the 150 warned", "60%: 30 of the 50 who left", "3%: 30 of the 1,000"], answer: 2, explain: "30 found and 20 missed: 30 ÷ 50 = 60%. The 20% answers another question: when we warn, how often is it true?", skill: "python.honest-model-evaluation.interpret" },
        { id: "q_baseline", prompt: "“Nobody leaves” is right more often: 95% against 86%. Is it the better model?", options: ["No: it finds none of the 50 leavers", "Yes: between two models, the higher accuracy wins", "Yes, as soon as there are 1,000 customers", "No: a model with weights is always better"], answer: 0, explain: "Accuracy is not what you need here. A model that finds no one cannot help you keep anyone.", skill: "python.honest-model-evaluation.interpret" },
        { id: "q_cost", prompt: "A warning sends a €2 voucher. A customer kept is worth €60. What do you still need to know before you decide?", options: ["Nothing: 30 × €60 is far above 150 × €2, so we can start today", "The accuracy with one more decimal", "How many customers leave in another shop", "How many of them stay because of the voucher"], answer: 3, explain: "The model finds who may leave. It does not say that a voucher makes them stay: only a test with and without the voucher can.", skill: "python.honest-model-evaluation.interpret" },
        { id: "q_weight", prompt: "What does the weight -0.40 for the number of orders say?", options: ["40% of customers with orders stay", "With more orders, the model finds leaving less likely", "Making people order once more will keep 40% of them", "Orders matter eight times more than days"], answer: 1, explain: "It describes the model, not a cause. And the two weights do not compare directly: one is per day, the other per order.", skill: "python.logistic-regression-from-scratch.interpret" },
        { id: "q_seen", prompt: "A colleague finds 99% with the same data. The customers used for the score were also used to learn. What do you answer?", options: ["Great, let us use it", "Let it learn for longer, until the score reaches 100%", "Measure it again on customers it has never seen", "The 1% left must be errors in the data"], answer: 2, explain: "A model can learn its customers by heart. Only new customers show what it is worth.", skill: "python.honest-model-evaluation.interpret" },
      ],
      hints: ["For each percentage, ask: a share of what?", "Read the table by column (what happened) and by row (what we said).", "A model describes. It does not prove a cause."],
      docs: [["Next", "Towards AI Engineering takes the same ideas with NumPy, several clues at once, and the checks that real data needs."]],
      takeaway: "Before you trust a model, ask: compared with what, measured on whom, and what does a mistake cost?",
    },
  ],
};
