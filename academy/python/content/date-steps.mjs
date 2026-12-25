// First steps with dates: a text is not a date, days between, weeks, months,
// a calendar with holes, two countries. Standard library and short lists,
// before "Dates, time series and automation", which starts with three date
// formats, then ISO weeks and rolling windows with pandas.
import { but, tests } from "./web-steps.mjs";

const step = (e) => ({ version: 1, kind: "function", mobile: ["py-regex-1"], ...e });

const DATES = `
from datetime import date as _date, datetime as _datetime, timedelta as _timedelta, timezone as _timezone

def _is(got, expected, what="Your function"):
    assert not (got is None and expected is not None) and got is not ..., f"{what} gives nothing back. Is the return missing?"
    if type(expected) is _date and isinstance(got, str):
        raise AssertionError(f"{what} gives the text {got!r}. A date is expected, made with date(…) or date.fromisoformat(…).")
    assert got == expected, f"{what}: expected {_show(expected)}. Yours: {_show(got)}."

def _show(x):
    if isinstance(x, (_date, _datetime)):
        return x.isoformat()
    if isinstance(x, (list, tuple)):
        inside = ", ".join(_show(v) for v in x)
        return f"({inside})" if isinstance(x, tuple) else f"[{inside}]"
    if isinstance(x, dict):
        return "{" + ", ".join(f"{_show(k)}: {_show(v)}" for k, v in x.items()) + "}"
    return repr(x)

def _day(r, first=_date(2025, 1, 1), days=800):
    return first + _timedelta(days=r.randint(0, days))
`;

const S = {
  read: `from datetime import date


def days_between(ordered, delivered):
    return (date.fromisoformat(delivered) - date.fromisoformat(ordered)).days


print(days_between("2026-02-26", "2026-03-02"))
`,
  sort: `from datetime import datetime


def latest(texts):
    return max(texts, key=lambda text: datetime.strptime(text, "%d/%m/%Y"))


print(latest(["28/02/2026", "03/11/2025", "15/01/2026"]))
`,
  due: `from datetime import date, timedelta


def due_date(sent, days):
    due = sent + timedelta(days=days)
    while due.weekday() >= 5:
        due += timedelta(days=1)
    return due


print(due_date(date(2026, 3, 2), 14))    # a Monday
print(due_date(date(2026, 3, 5), 30))    # Saturday, so the next Monday
`,
  week: `from datetime import date, timedelta


def monday_of(day):
    return day - timedelta(days=day.weekday())


print(monday_of(date(2026, 3, 5)))    # 2026-03-02
print(monday_of(date(2026, 3, 1)))    # 2026-02-23
`,
  month: `from datetime import date


def by_month(sales):
    totals = {}
    for day, amount in sales:
        month = (day.year, day.month)
        totals[month] = totals.get(month, 0) + amount
    return totals


sales = [
    (date(2025, 12, 30), 40),
    (date(2026, 1, 4), 25),
    (date(2026, 1, 19), 60),
    (date(2026, 12, 2), 90),
]
print(by_month(sales))
`,
  holes: `from datetime import date, timedelta


def missing_days(days):
    known = set(days)
    missing = []
    day = min(days)
    while day < max(days):
        if day not in known:
            missing.append(day)
        day += timedelta(days=1)
    return missing


days = [date(2026, 3, 9), date(2026, 3, 10), date(2026, 3, 13), date(2026, 3, 14)]
print(missing_days(days))
`,
  zone: `from datetime import date, datetime, timedelta, timezone

PARIS_WINTER = timezone(timedelta(hours=1))


def paris_day(text):
    moment = datetime.fromisoformat(text)
    return moment.astimezone(PARIS_WINTER).date()


print(paris_day("2026-01-15T23:30:00+00:00"))    # already the 16th in Paris
`,
  fair: `from datetime import date


def growth(sales, today):
    this_month = 0
    last_month = 0
    for day, amount in sales:
        if day.day >= today.day:
            continue
        if (day.year, day.month) == (today.year, today.month):
            this_month += amount
        elif (day.year * 12 + day.month) == (today.year * 12 + today.month) - 1:
            last_month += amount
    if last_month == 0:
        return None
    return round(this_month / last_month - 1, 3)


sales = [(date(2026, 2, d), 100) for d in range(1, 29)] + [(date(2026, 3, d), 110) for d in range(1, 11)]
print(growth(sales, date(2026, 3, 11)))    # 0.1, not -0.607
`,
};
const HOLES_BAD = but(S.holes, ["        day += timedelta(days=1)", "        day = date(day.year, day.month, day.day + 1)"]);
const FAIR_BAD = but(S.fair, ["        if day.day >= today.day:\n            continue\n", ""]);

export const DATE_STEPS = {
  id: "dates-first-steps",
  title: "Dates: first steps",
  summary: "Turn a text into a date, count days, find the Monday of a week, group by month, see the days that are missing, and compare two months fairly. Standard Python.",
  recap: "On mobile: dates, seen quickly. Here: the calculations of a weekly report, one at a time, before pandas does them on thousands of rows.",
  exercises: [
    step({
      id: "py9.date-between",
      title: "How many days to deliver?",
      concepts: ["dates-and-times"],
      goal: "Turn two texts into dates, and count the days between them.",
      instructions: [
        "\"2026-02-26\" is a text: Python cannot count days with it. date.fromisoformat(\"2026-02-26\") makes a real date from it.",
        "One date minus another gives a duration. Its .days is a number of days. February, leap years: Python knows them.",
        "Write days_between(ordered, delivered). It receives two texts, year first, and gives back the number of days.",
      ],
      starter: `from datetime import date


def days_between(ordered, delivered):
    ...


print(days_between("2026-02-26", "2026-03-02"))
`,
      solution: S.read,
      tests: tests(DATES + `
def test_example():
    """From 26 February to 2 March 2026: 4 days."""
    _is(days_between("2026-02-26", "2026-03-02"), 4)

def test_leap_year():
    """In 2028, February has 29 days: 5 days."""
    _is(days_between("2028-02-26", "2028-03-02"), 5)

def test_same_day():
    """Ordered and delivered on the same day: 0."""
    _is(days_between("2026-05-04", "2026-05-04"), 0)

def test_new_data():
    """Other dates, different at every test run."""
    r = _random.Random(SEED)
    a, n = _day(r), r.randint(20, 90)
    _is(days_between(a.isoformat(), (a + _timedelta(days=n)).isoformat()), n)`),
      wrong: [
        but(S.read, ["date.fromisoformat(delivered) - date.fromisoformat(ordered)", "date.fromisoformat(ordered) - date.fromisoformat(delivered)"]),
        but(S.read, [").days", ")"]),
        "from datetime import date\n\ndef days_between(ordered, delivered):\n    a, b = date.fromisoformat(ordered), date.fromisoformat(delivered)\n    return (b.month - a.month) * 30 + b.day - a.day\n",
        "def days_between(ordered, delivered):\n    return int(delivered[-2:]) - int(ordered[-2:])\n",
      ],
      hints: [
        "First make two dates: start = date.fromisoformat(ordered), and the same for delivered.",
        "Take the later one first: delivered minus ordered. The result is a duration, not a number yet.",
        "return (date.fromisoformat(delivered) - date.fromisoformat(ordered)).days",
      ],
      docs: [["date.fromisoformat(text)", "Reads a text such as 2026-02-26: year, month, day. Anything else stops with a ValueError."], ["A duration", "date - date gives a timedelta. Its .days is a whole number."]],
      takeaway: "Turn a text into a date as soon as it enters your program.",
      skill: "python.dates-and-times.write",
    }),
    step({
      id: "py9.date-latest",
      title: "The latest date is not the largest text",
      concepts: ["dates-and-times", "lists"],
      goal: "Read dates written day first, and compare them correctly.",
      instructions: [
        "An export writes dates as 28/02/2026: the day, then the month. As texts, \"28/02/2026\" is larger than \"01/12/2026\", because 2 comes after 0.",
        "datetime.strptime(text, \"%d/%m/%Y\") reads this format: %d is the day, %m the month, %Y the year with 4 digits.",
        "Write latest(texts): give back the text of the latest date, written as in the list. The list is never empty.",
      ],
      starter: `from datetime import datetime


def latest(texts):
    return max(texts)


print(latest(["28/02/2026", "03/11/2025", "15/01/2026"]))
print(latest(["28/02/2026", "01/12/2026"]))    # should be 01/12/2026
`,
      solution: S.sort,
      tests: tests(DATES + `
def test_month_counts():
    """1 December 2026 is after 28 February 2026."""
    _is(latest(["28/02/2026", "01/12/2026"]), "01/12/2026")

def test_year_counts():
    """2 January 2026 is after 30 December 2025."""
    _is(latest(["30/12/2025", "02/01/2026", "15/06/2025"]), "02/01/2026")

def test_one():
    """A list with one date."""
    _is(latest(["09/09/2026"]), "09/09/2026")

def test_new_data():
    """Other dates, different at every test run."""
    r = _random.Random(SEED)
    days = [_day(r) for _ in range(8)]
    _is(latest([d.strftime("%d/%m/%Y") for d in days]), max(days).strftime("%d/%m/%Y"))`),
      wrong: [
        "def latest(texts):\n    return max(texts)\n",
        "def latest(texts):\n    return texts[-1]\n",
        "def latest(texts):\n    return max(texts, key=lambda t: t[3:5])\n",
        "def latest(texts):\n    return max(texts, key=lambda t: t[6:])\n",
        but(S.sort, ["return max(", "return min("]),
        "from datetime import datetime\n\ndef latest(texts):\n    return max(datetime.strptime(t, \"%d/%m/%Y\") for t in texts)\n",
      ],
      hints: [
        "max can compare something else than the texts themselves: max(texts, key=…).",
        "The key is a function that turns a text into a date. lambda text: datetime.strptime(text, \"%d/%m/%Y\") is such a function.",
        "return max(texts, key=lambda text: datetime.strptime(text, \"%d/%m/%Y\"))",
      ],
      docs: [["strptime", "Reads a text with a format. %d day, %m month, %Y year with 4 digits, %y with 2."], ["key", "max(values, key=f) gives the value for which f is the largest. sorted has key too."], ["Why year first?", "Texts such as 2026-02-28 are in the right order even as texts. This is one reason to use them in files."]],
      takeaway: "Never compare or sort dates as texts, unless the year comes first.",
      skill: "python.dates-and-times.write",
    }),
    step({
      id: "py9.date-due",
      title: "Pay in 30 days",
      concepts: ["dates-and-times", "loops"],
      goal: "Move a date forward, and avoid the weekend.",
      instructions: [
        "An invoice is sent on a day, and must be paid some days later. day + timedelta(days=30) gives the date.",
        "If this falls on a Saturday or a Sunday, the date moves to the next Monday. day.weekday() is 0 for Monday, 5 for Saturday and 6 for Sunday.",
        "Write due_date(sent, days). sent is a date, and the result is a date.",
      ],
      starter: `from datetime import date, timedelta


def due_date(sent, days):
    ...


print(due_date(date(2026, 3, 2), 14))    # a Monday
print(due_date(date(2026, 3, 5), 30))    # Saturday, so the next Monday
`,
      solution: S.due,
      tests: tests(DATES + `
def test_working_day():
    """2 March 2026 plus 14 days: Monday 16 March."""
    _is(due_date(_date(2026, 3, 2), 14), _date(2026, 3, 16))

def test_saturday():
    """5 March plus 30 days is Saturday 4 April: Monday 6 April."""
    _is(due_date(_date(2026, 3, 5), 30), _date(2026, 4, 6))

def test_sunday():
    """6 March plus 30 days is Sunday 5 April: Monday 6 April too."""
    _is(due_date(_date(2026, 3, 6), 30), _date(2026, 4, 6))

def test_friday():
    """A Friday stays a Friday."""
    _is(due_date(_date(2026, 3, 4), 30), _date(2026, 4, 3))

def test_new_data():
    """Other invoices, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(10):
        sent, n = _day(r), r.choice([10, 30, 45, 60])
        due = sent + _timedelta(days=n)
        due += _timedelta(days={5: 2, 6: 1}.get(due.weekday(), 0))
        _is(due_date(sent, n), due, f"Sent on {sent}, {n} days")`),
      wrong: [
        but(S.due, ["    while due.weekday() >= 5:\n        due += timedelta(days=1)\n", ""]),
        but(S.due, [">= 5", "> 5"]),
        but(S.due, [">= 5", ">= 4"]),
        but(S.due, ["while due.weekday() >= 5:\n        due += timedelta(days=1)", "if due.weekday() >= 5:\n        due += timedelta(days=1)"]),
        but(S.due, ["while due.weekday() >= 5:\n        due += timedelta(days=1)", "if due.weekday() >= 5:\n        due += timedelta(days=2)"]),
        but(S.due, ["        due += timedelta(days=1)", "        due -= timedelta(days=1)"]),
      ],
      hints: [
        "due = sent + timedelta(days=days) first.",
        "Saturday needs 2 days more, and Sunday 1. A while loop finds it alone: one day more, as long as it is the weekend.",
        "while due.weekday() >= 5: and inside, due += timedelta(days=1). Then return due.",
      ],
      docs: [["timedelta(days=30)", "A duration of 30 days. You can add it to a date or take it away."], ["weekday()", "0 Monday, 1 Tuesday, … 5 Saturday, 6 Sunday."], ["Public holidays", "Python does not know them: each country has its own list."]],
      takeaway: "Add a duration to a date. Never add to the number of the day yourself.",
      skill: "python.dates-and-times.write",
    }),
    step({
      id: "py9.date-monday",
      title: "Which week is it?",
      concepts: ["dates-and-times", "arithmetic-operators"],
      goal: "Give each day the Monday of its week, to group days by week.",
      instructions: [
        "A weekly report puts Monday to Sunday together. The simplest name for a week is the date of its Monday.",
        "Write monday_of(day): for Thursday 5 March 2026, it gives Monday 2 March. For a Monday, it gives the same day.",
        "Sunday 1 March belongs to the week that started on 23 February.",
      ],
      starter: `from datetime import date, timedelta


def monday_of(day):
    ...


print(monday_of(date(2026, 3, 5)))    # 2026-03-02
print(monday_of(date(2026, 3, 1)))    # 2026-02-23
`,
      solution: S.week,
      tests: tests(DATES + `
def test_thursday():
    """Thursday 5 March 2026: Monday 2 March."""
    _is(monday_of(_date(2026, 3, 5)), _date(2026, 3, 2))

def test_monday():
    """A Monday gives itself."""
    _is(monday_of(_date(2026, 3, 2)), _date(2026, 3, 2))

def test_sunday():
    """Sunday 1 March is still in the week of 23 February."""
    _is(monday_of(_date(2026, 3, 1)), _date(2026, 2, 23))

def test_new_year():
    """Thursday 1 January 2026: the week started in 2025."""
    _is(monday_of(_date(2026, 1, 1)), _date(2025, 12, 29))

def test_new_data():
    """Other days, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(10):
        day = _day(r)
        monday = next(d for d in (day - _timedelta(days=n) for n in range(7)) if d.weekday() == 0)
        _is(monday_of(day), monday, f"monday_of({day})")`),
      wrong: [
        but(S.week, ["day - timedelta(days=day.weekday())", "day - timedelta(days=day.isoweekday())"]),
        but(S.week, ["day - timedelta(days=day.weekday())", "day + timedelta(days=(7 - day.weekday()) % 7)"]),
        but(S.week, ["day - timedelta(days=day.weekday())", "day.replace(day=max(1, day.day - day.weekday()))"]),
        but(S.week, ["day - timedelta(days=day.weekday())", "day.isocalendar().week"]),
      ],
      hints: [
        "How many days after Monday is a Thursday? This is exactly what weekday() gives.",
        "Take away this number of days. For a Monday it is 0.",
        "return day - timedelta(days=day.weekday())",
      ],
      docs: [["Why not the week number?", "Week 1 exists in each year, and its first days can be in December. The date of the Monday is never ambiguous."], ["Other countries", "In some countries, the week starts on Sunday. Write your choice in the report."]],
      takeaway: "Name a week with its Monday: it sorts well, and nobody can misread it.",
      skill: "python.dates-and-times.write",
    }),
    step({
      id: "py9.date-month",
      title: "January is not every January",
      concepts: ["dates-and-times", "dictionaries"],
      goal: "Add up sales by month, without mixing the years.",
      instructions: [
        "Each sale is a pair: a date and an amount. day.month gives the number of the month, day.year the year.",
        "Write by_month(sales): a dictionary whose key is the pair (year, month), such as (2026, 1), and whose value is the total.",
        "With the month alone, December 2025 and December 2026 would be added together.",
      ],
      starter: `from datetime import date


def by_month(sales):
    totals = {}
    ...
    return totals


sales = [
    (date(2025, 12, 30), 40),
    (date(2026, 1, 4), 25),
    (date(2026, 1, 19), 60),
    (date(2026, 12, 2), 90),
]
print(by_month(sales))
`,
      solution: S.month,
      tests: tests(DATES + `
def test_example():
    """Four sales in three months: the two Decembers stay apart."""
    _is(by_month([(_date(2025, 12, 30), 40), (_date(2026, 1, 4), 25), (_date(2026, 1, 19), 60), (_date(2026, 12, 2), 90)]), {(2025, 12): 40, (2026, 1): 85, (2026, 12): 90})

def test_nothing():
    """No sale: an empty dictionary."""
    _is(by_month([]), {})

def test_new_data():
    """Other sales, different at every test run."""
    r = _random.Random(SEED)
    sales = [(_day(r), r.randint(5, 200)) for _ in range(30)]
    expected = {}
    for d, a in sales:
        expected[d.year, d.month] = expected.get((d.year, d.month), 0) + a
    _is(by_month(sales), expected)`),
      wrong: [
        but(S.month, ["(day.year, day.month)", "day.month"]),
        but(S.month, ["(day.year, day.month)", "(day.month, day.year)"]),
        but(S.month, ["totals.get(month, 0) + amount", "amount"]),
        but(S.month, ["totals.get(month, 0) + amount", "totals.get(month, 0) + 1"]),
      ],
      hints: [
        "for day, amount in sales: gives the two parts of each pair.",
        "month = (day.year, day.month) is a pair, and a pair can be the key of a dictionary.",
        "totals[month] = totals.get(month, 0) + amount",
      ],
      docs: [["day.year, day.month, day.day", "The three numbers of a date."], ["A pair as a key", "(2026, 1) works as a key, and pairs sort well: the year first, then the month."]],
      takeaway: "A month needs its year.",
      skill: "python.dates-and-times.write",
    }),
    step({
      id: "py9.date-holes",
      kind: "debug",
      title: "Repair: the days with no data",
      concepts: ["dates-and-times", "loops"],
      goal: "Find the days that are missing from a file.",
      instructions: [
        "The tracking stopped for some days. The file has no line for them, so nothing shows the problem: an average simply skips them.",
        "missing_days(days) receives a list of dates and must give the missing ones, between the first and the last. It works inside a month, but stops with “day is out of range for month” at the end of March.",
        "Repair the line that goes to the next day. Then try a list that starts in December and ends in January.",
      ],
      starter: HOLES_BAD,
      solution: S.holes,
      tests: tests(DATES + `
def _list(first, offsets):
    return [first + _timedelta(days=n) for n in offsets]

def test_example():
    """11 and 12 March are missing."""
    _is(missing_days(_list(_date(2026, 3, 9), [0, 1, 4, 5])), [_date(2026, 3, 11), _date(2026, 3, 12)])

def test_end_of_month():
    """From 30 March to 2 April: 31 March and 1 April are missing."""
    _is(missing_days([_date(2026, 3, 30), _date(2026, 4, 2)]), [_date(2026, 3, 31), _date(2026, 4, 1)])

def test_new_year():
    """From 30 December to 2 January."""
    _is(missing_days([_date(2025, 12, 30), _date(2026, 1, 2)]), [_date(2025, 12, 31), _date(2026, 1, 1)])

def test_nothing_missing():
    """All the days are there: an empty list."""
    _is(missing_days(_list(_date(2026, 4, 28), range(6))), [])

def test_any_order():
    """The list of days can be in any order."""
    _is(missing_days(_list(_date(2026, 3, 1), [4, 0, 2])), _list(_date(2026, 3, 1), [1, 3]))

def test_new_data():
    """Another file, different at every test run."""
    r = _random.Random(SEED)
    first = _day(r)
    known = sorted({0, 45} | set(r.sample(range(46), 35)))
    _is(missing_days(_list(first, known)), _list(first, [n for n in range(46) if n not in known]))`),
      wrong: [
        HOLES_BAD,
        but(S.holes, ["day += timedelta(days=1)", "day += timedelta(days=2)"]),
        but(S.holes, ["if day not in known", "if day in known"]),
        but(S.holes, ["day = min(days)", "day = days[0]"]),
        but(HOLES_BAD, ["date(day.year, day.month, day.day + 1)", "date(day.year, day.month + 1, 1) if day.day >= 28 else date(day.year, day.month, day.day + 1)"]),
      ],
      hints: [
        "What does date(2026, 3, 31 + 1) ask for? There is no 32 March.",
        "You used the right tool in “Pay in 30 days”: a duration, added to a date.",
        "day += timedelta(days=1)",
      ],
      docs: [["Missing is not zero", "A day without a line can mean “no data” or “nothing sold”. Find out which one before you write 0."], ["set(days)", "day in a set is found at once, even with thousands of days."]],
      takeaway: "Before an average over time, look for the days that are not there.",
      skill: "python.dates-and-times.write",
    }),
    step({
      id: "py9.date-zone",
      title: "Paid yesterday or today?",
      concepts: ["dates-and-times"],
      goal: "Give a payment the day of the shop, not the day of the server.",
      instructions: [
        "Servers often write moments in UTC, the reference time: \"2026-01-15T23:30:00+00:00\". In winter, Paris is one hour ahead: this payment was made on the 16th at 00:30.",
        "datetime.fromisoformat(text) reads this text with its time zone. moment.astimezone(zone) gives the same moment on another clock.",
        "Write paris_day(text): the date in Paris. All the payments here are in winter, so use the zone PARIS_WINTER, which is given.",
      ],
      starter: `from datetime import date, datetime, timedelta, timezone

PARIS_WINTER = timezone(timedelta(hours=1))


def paris_day(text):
    ...


print(paris_day("2026-01-15T23:30:00+00:00"))    # already the 16th in Paris
`,
      solution: S.zone,
      tests: tests(DATES + `
def test_late_evening():
    """23:30 in UTC on 15 January: the 16th in Paris."""
    _is(paris_day("2026-01-15T23:30:00+00:00"), _date(2026, 1, 16))

def test_afternoon():
    """14:00 in UTC: the same day."""
    _is(paris_day("2026-01-15T14:00:00+00:00"), _date(2026, 1, 15))

def test_new_year():
    """23:10 in UTC on 31 December 2025: it is already 2026 in Paris."""
    _is(paris_day("2025-12-31T23:10:00+00:00"), _date(2026, 1, 1))

def test_other_clock():
    """A text from a server in New York, five hours behind UTC: 18:30 there is 00:30 in Paris."""
    _is(paris_day("2026-01-15T18:30:00-05:00"), _date(2026, 1, 16))

def test_new_data():
    """Other payments, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(10):
        m = _datetime(2026, 1, 5, tzinfo=_timezone.utc) + _timedelta(minutes=r.randint(0, 50 * 24 * 60))
        _is(paris_day(m.isoformat()), (m + _timedelta(hours=1)).date(), f"paris_day({m.isoformat()!r})")`),
      wrong: [
        but(S.zone, ["moment.astimezone(PARIS_WINTER).date()", "moment.date()"]),
        but(S.zone, ["moment.astimezone(PARIS_WINTER).date()", "moment.replace(tzinfo=PARIS_WINTER).date()"]),
        but(S.zone, ["moment.astimezone(PARIS_WINTER).date()", "(moment + timedelta(hours=1)).date()"]),
        but(S.zone, ["moment.astimezone(PARIS_WINTER).date()", "moment.astimezone(PARIS_WINTER)"]),
        "from datetime import date\n\ndef paris_day(text):\n    return date.fromisoformat(text[:10])\n",
      ],
      hints: [
        "moment = datetime.fromisoformat(text) reads the date, the hour and the zone.",
        "astimezone changes the clock and keeps the moment. replace(tzinfo=…) keeps the clock and changes the moment: not what you want.",
        "return moment.astimezone(PARIS_WINTER).date()",
      ],
      docs: [["+00:00", "The distance to UTC. +01:00 is one hour ahead, -05:00 five hours behind."], ["And in summer?", "Paris is two hours ahead of UTC in summer. ZoneInfo(\"Europe/Paris\") knows when it changes: the next module uses real time zones."]],
      takeaway: "Before you say “this day”, say in which place.",
      skill: "python.dates-and-times.write",
      objectives: { test_new_year: "python.dates-and-times.interpret", test_late_evening: "python.dates-and-times.interpret" },
    }),
    step({
      id: "py9.date-fair",
      kind: "debug",
      title: "Repair: sales fell by 61%",
      concepts: ["dates-and-times", "conditionals"],
      goal: "Compare a month that is not finished with the same days of the last one.",
      instructions: [
        "On 11 March, a report says that sales fell by 61%. In fact each day of March is better than in February. The program compares 10 days with a whole month.",
        "Repair growth(sales, today): compare the days before today in this month with the days of the same numbers in the month before. On 11 March: 1 to 10 March with 1 to 10 February.",
        "Today is not finished, so it does not count, in either month. If there is nothing to compare with, the function gives None, as it does now.",
      ],
      starter: FAIR_BAD,
      solution: S.fair,
      tests: tests(DATES + `
def _days(year, month, days, amount):
    return [(_date(year, month, d), amount) for d in days]

def _near(got, expected):
    assert got is not None, "Your function finds nothing to compare with in the month before, and gives None."
    assert isinstance(got, (int, float)) and abs(got - expected) < 0.0011, f"Expected: about {expected}. Your function gives {got!r}."

def test_example():
    """100 a day in February, 110 a day in March: plus 10%, on 11 March."""
    _near(growth(_days(2026, 2, range(1, 29), 100) + _days(2026, 3, range(1, 11), 110), _date(2026, 3, 11)), 0.1)

def test_today_does_not_count():
    """Today has only one small sale, this morning: it is left out."""
    _near(growth(_days(2026, 2, range(1, 29), 100) + _days(2026, 3, range(1, 11), 110) + [(_date(2026, 3, 11), 5)], _date(2026, 3, 11)), 0.1)

def test_january():
    """In January, the month before is December of the year before."""
    _near(growth(_days(2025, 12, range(1, 32), 50) + _days(2026, 1, range(1, 6), 40) + _days(2025, 1, range(1, 6), 900), _date(2026, 1, 6)), -0.2)

def test_first_day():
    """On the first day of the month, nothing is finished yet: None."""
    _is(growth(_days(2026, 2, range(1, 29), 100), _date(2026, 3, 1)), None)

def test_new_data():
    """Other sales, different at every test run."""
    r = _random.Random(SEED)
    today = _date(2026, r.randint(5, 9), r.randint(6, 26))
    now = [r.randint(50, 150) for _ in range(28)]
    before = [r.randint(50, 150) for _ in range(28)]
    sales = [(_date(2026, today.month, d + 1), now[d]) for d in range(today.day)] + [(_date(2026, today.month - 1, d + 1), before[d]) for d in range(28)]
    _near(growth(sales, today), round(sum(now[:today.day - 1]) / sum(before[:today.day - 1]) - 1, 3))`),
      wrong: [
        FAIR_BAD,
        but(S.fair, ["day.day >= today.day", "day.day > today.day"]),
        but(S.fair, ["        if day.day >= today.day:\n            continue\n", "        if day >= today:\n            continue\n"]),
        but(S.fair, ["(day.year * 12 + day.month) == (today.year * 12 + today.month) - 1", "day.month == today.month - 1"]),
        but(S.fair, ["    if last_month == 0:\n        return None\n", ""]),
      ],
      hints: [
        "Which days must count, in both months? Those whose number is smaller than the number of today.",
        "Leave out the others at the beginning of the loop, for both months at once.",
        "if day.day >= today.day: and inside, continue. The rest of the program is right.",
      ],
      docs: [["year × 12 + month", "Gives each month a number that goes up by 1. December 2025 comes just before January 2026."], ["Another problem", "Ten days of March and ten of February do not have the same weekends. For a shop, comparing whole weeks is often fairer."]],
      takeaway: "Compare the same number of days, or say clearly that you do not.",
      skill: "python.dates-and-times.write",
    }),
  ],
};
