// Harbor & Pine — write the Monday report once. The Python side of the Finance
// mission "The Monday report": the mission does one week in a spreadsheet, this
// project writes the program that does every week. Data: tools/make-monday-dataset.py.
// MONDAY_FIGURES is calculated again without Python in harbor-monday.test.mjs.
export const MONDAY_FIGURES = Object.freeze({
  lines: 35, counted: 29, removed: 935,
  weeks: [["2026-04-06", 530, 5, 140], ["2026-04-13", 655, 6, 160], ["2026-04-20", 530, 5, 145], ["2026-04-27", 610, 6, 150], ["2026-05-04", 800, 6, 400]],
  change: 31.1, usual: 570, without: 400,
});

const CONFIG = String.raw`"""What changes from one Monday to the next. Nothing else should."""

WEEK_FROM = "2026-05-04"   # the Monday of the week you report on
EARLIER_WEEKS = 4          # how many weeks before it, to know what is usual
`;

const LOAD = String.raw`"""Reading the export (given)."""
import csv
import datetime


def load_export(path="data/export.csv"):
    """One dict per line, just as the shop wrote it: nothing is cleaned here."""
    with open(path, encoding="utf-8", newline="") as f:
        return [
            {
                "order": row["order"],
                "date": datetime.date.fromisoformat(row["date"]),
                "channel": row["channel"],
                "status": row["status"],
                "amount": float(row["amount"]),
            }
            for row in csv.DictReader(f)
        ]
`;

const DOCS = {
  clean: `    """The orders that count, in the order of the export.

    A line that is not "paid" does not count. An order number that is there
    twice counts only the first time. Each channel is written in small letters,
    with no space around it. Make new dicts: \`rows\` must not change."""`,
  week: `    """One week, from \`monday\` (a date) included to the next Monday excluded.
    monday + datetime.timedelta(days=7) is the next Monday. Dates compare with <.

    "from": monday
    "revenue": total of the amounts
    "orders": number of orders
    "largest": the largest amount (0 for a week without any order)
    "channels": {channel: revenue}, the channel that sold the most first;
                equal channels in alphabetical order"""`,
  compare: `    """What the last week of the list means. \`weeks\`: results of week_totals,
    the oldest first; the last one is the week of the report.

    "change": change of the revenue against the week just before, in %, rounded
              to 1 decimal. None if that week had no revenue.
    "usual": the median revenue of all the weeks before the last one
             (statistics.median(...) gives it)
    "without_largest": revenue of the last week without its largest order
    "one_order": True if the largest order makes at least half of the last week.
                 A week without revenue: False."""`,
};
const HEAD = (what, imports) => `"""The Monday report, for any week.${what}"""
import datetime
${imports}

`;
const TODO = `${HEAD(" Write the three functions;\ntests/test_weekly.py checks them on small examples.", "import statistics\n")}def clean(rows):
${DOCS.clean}
    raise NotImplementedError


def week_totals(orders, monday):
${DOCS.week}
    raise NotImplementedError


def compare(weeks):
${DOCS.compare}
    raise NotImplementedError
`;
const MODEL = `${HEAD(" (Model version.)", "import statistics\n")}def clean(rows):
${DOCS.clean}
    seen, kept = set(), []
    for row in rows:
        if row["status"] != "paid" or row["order"] in seen:
            continue
        seen.add(row["order"])
        kept.append({**row, "channel": row["channel"].strip().lower()})
    return kept


def week_totals(orders, monday):
${DOCS.week}
    after = monday + datetime.timedelta(days=7)
    mine = [row for row in orders if monday <= row["date"] < after]
    channels = {}
    for row in mine:
        channels[row["channel"]] = channels.get(row["channel"], 0) + row["amount"]
    return {
        "from": monday,
        "revenue": sum(row["amount"] for row in mine),
        "orders": len(mine),
        "largest": max((row["amount"] for row in mine), default=0),
        "channels": dict(sorted(channels.items(), key=lambda pair: (-pair[1], pair[0]))),
    }


def compare(weeks):
${DOCS.compare}
    *earlier, last = weeks
    before = earlier[-1]["revenue"]
    return {
        "change": round((last["revenue"] / before - 1) * 100, 1) if before else None,
        "usual": statistics.median(week["revenue"] for week in earlier),
        "without_largest": last["revenue"] - last["largest"],
        "one_order": last["revenue"] > 0 and last["largest"] >= last["revenue"] / 2,
    }
`;

const MAIN = String.raw`"""Harbor & Pine: the Monday report.

Run from the project folder: python main.py   (outputs/report.md is written)
Next Monday, change WEEK_FROM in config.py, replace data/export.csv, run again.
"""
import datetime
import os

from config import EARLIER_WEEKS, WEEK_FROM
from report.load import load_export
from report.weekly import clean, compare, week_totals


def euros(amount):
    return f"€{amount:,.0f}"


def write_report(rows, monday, earlier):
    orders = clean(rows)
    weeks = [week_totals(orders, monday - datetime.timedelta(days=7 * n)) for n in range(earlier, -1, -1)]
    this, facts = weeks[-1], compare(weeks)
    out = [f"# Week from {monday:%d/%m/%Y}", ""]
    if max(row["date"] for row in rows) < monday + datetime.timedelta(days=7):
        out += ["**Careful: the export stops before the end of this week.**", ""]
    change = "no week to compare with" if facts["change"] is None else f"{facts['change']:+.1f}% against the week before"
    out += [f"- Revenue: **{euros(this['revenue'])}** for {this['orders']} order{'' if this['orders'] == 1 else 's'}, {change}", f"- A usual week: {euros(facts['usual'])} (middle of the {earlier} weeks before)"]
    if facts["one_order"]:
        out.append(f"- One order makes at least half of this week: {euros(this['largest'])}. Without it: {euros(facts['without_largest'])}")
    out += ["", "| Week from | Revenue | Orders | Largest order |", "|---|---|---|---|"]
    out += [f"| {w['from']:%d/%m} | {euros(w['revenue'])} | {w['orders']} | {euros(w['largest'])} |" for w in weeks]
    out += ["", "| Channel | This week | Week before |", "|---|---|---|"]
    names = list(this["channels"]) + [c for c in weeks[-2]["channels"] if c not in this["channels"]]
    out += [f"| {c} | {euros(this['channels'].get(c, 0))} | {euros(weeks[-2]['channels'].get(c, 0))} |" for c in names]
    taken = sum(row["amount"] for row in rows) - sum(row["amount"] for row in orders)
    out += ["", f"Counted: {len(orders)} of the {len(rows)} lines of the export. Refunds and repeated lines are left out ({euros(taken)})."]
    return "\n".join(out) + "\n"


def main():
    text = write_report(load_export(), datetime.date.fromisoformat(WEEK_FROM), EARLIER_WEEKS)
    print(text)
    os.makedirs("outputs", exist_ok=True)
    with open("outputs/report.md", "w", encoding="utf-8") as f:
        f.write(text)


if __name__ == "__main__":
    main()
`;

const TESTS = String.raw`"""Tests on a small invented shop. They run with pytest on your computer and
with the workspace's own test runner."""
import copy
import datetime

from report.weekly import clean, compare, week_totals

MONDAY = datetime.date(2026, 3, 2)


def line(order, day, channel, amount, status="paid"):
    return {"order": order, "date": MONDAY + datetime.timedelta(days=day), "channel": channel, "status": status, "amount": amount}


EXPORT = [
    line("A1", -1, "shop", 500.0),
    line("A2", 0, " Shop", 20.0),
    line("A3", 2, "PHONE ", 30.0),
    line("A3", 2, "PHONE ", 30.0),
    line("A4", 3, "phone", 90.0, "refunded"),
    line("A5", 6, "shop", 25.0),
    line("A6", 6, "fair", 30.0),
    line("A7", 7, "shop", 400.0),
]


def week(revenue, largest=0):
    return {"from": MONDAY, "revenue": revenue, "orders": 3, "largest": largest, "channels": {}}


def test_only_the_orders_that_count_are_left():
    kept = clean(EXPORT)
    assert [row["order"] for row in kept] == ["A1", "A2", "A3", "A5", "A6", "A7"]
    assert [row["channel"] for row in kept] == ["shop", "shop", "phone", "shop", "fair", "shop"]


def test_two_orders_of_the_same_amount_are_two_orders():
    assert len(clean([line("B1", 0, "shop", 30.0), line("B2", 0, "shop", 30.0)])) == 2


def test_the_export_itself_does_not_change():
    rows = [line("C1", 0, " Shop", 20.0), line("C1", 0, " Shop", 20.0)]
    before = copy.deepcopy(rows)
    clean(rows)
    assert rows == before


def test_a_week_goes_from_monday_to_sunday():
    result = week_totals(clean(EXPORT), MONDAY)
    assert (result["from"], result["revenue"], result["orders"], result["largest"]) == (MONDAY, 105.0, 4, 30.0)


def test_the_best_channel_comes_first():
    result = week_totals(clean(EXPORT), MONDAY)
    assert list(result["channels"].items()) == [("shop", 45.0), ("fair", 30.0), ("phone", 30.0)]


def test_a_week_without_any_order():
    result = week_totals(clean(EXPORT), MONDAY + datetime.timedelta(days=70))
    assert (result["revenue"], result["orders"], result["largest"], result["channels"]) == (0, 0, 0, {})


def test_the_change_and_the_usual_week():
    facts = compare([week(100), week(900), week(300), week(400, 150)])
    assert facts["change"] == 33.3
    assert facts["usual"] == 300
    assert facts["without_largest"] == 250
    assert facts["one_order"] is False


def test_one_order_that_makes_half_of_the_week():
    assert compare([week(100), week(300, 150)])["one_order"] is True
    assert compare([week(100), week(300, 149)])["one_order"] is False


def test_empty_weeks_do_not_stop_the_report():
    assert compare([week(0), week(50, 20)])["change"] is None
    facts = compare([week(50), week(0)])
    assert (facts["change"], facts["one_order"]) == (-100.0, False)
`;

export const HARBOR_MONDAY_TEMPLATE = {
  id: "harbor-pine-monday",
  label: "Harbor & Pine — Write the Monday report once",
  entry: "main.py",
  requires: [],
  files: {
    "main.py": MAIN,
    "config.py": CONFIG,
    "report/__init__.py": "",
    "report/load.py": LOAD,
    "report/weekly.py": TODO,
    "tests/test_weekly.py": TESTS,
    "MESSAGE.md": "# The message that goes with the report\n\nWrite for the owner of the shop, in about 80 words. The program gives the figures; you say what they mean.\n\n## What happened this week\n\n## What I propose\n",
    "README.md": "# Harbor & Pine: write the Monday report once\n\nA Skilltrail practice project. Harbor & Pine is a fictional shop; every figure is invented.\n\nEvery Monday, someone opens the export of the orders, cleans it, compares two weeks and writes to the owner. The Finance mission “The Monday report” does it once, by hand, in a spreadsheet. Here, you write the program that does it every week.\n\n1. Open `data/export.csv`. Find a refund, an order that is there twice, and three ways of writing “email”.\n2. Write the three functions of `report/weekly.py`. Run the tests after each one.\n3. Run `main.py`, and read the report in the console. On your computer, it is also written in `outputs/report.md`. If you did the mission, find your figures again: €610, €800, +31.1%.\n4. In `config.py`, ask for the week from 2026-04-13, then for the week from 2026-05-11. Why must nobody send this last report?\n5. Come back to 2026-05-04, and write `MESSAGE.md`.\n\nOn your computer: `python main.py`, and `python -m pytest` for the tests (Python 3.10 or later; nothing else to install, except pytest).\n",
  },
  dataFiles: { "data/export.csv": "datasets/harbor-monday/export.csv" },
  modelFiles: { "report/weekly.py": MODEL },
  grid: [
    "All tests pass, and the report of 4 May shows €800 and +31.1%.",
    "To make another report, only config.py and the export change. No function does.",
    "I have read the report of a week I know, and checked one figure by hand.",
    "The message says what happened in its first sentence.",
    "It names the order that made half of the week, and gives the week without it.",
    "It compares with a usual week, and not only with the week before.",
    "It proposes one thing to do.",
    "The owner can read it without knowing Python.",
  ],
  model: [
    "The week from 4 May brought €800, 31% more than the week before. A usual week brings about €570.",
    "Half of it is one order: a hotel bought lamps for €400. Without it, we are at €400, below a usual week. So this is a good surprise, and not a trend.",
    "I propose to call the hotel this week, and to ask how they found us. I would not change the advertising budget for one order.",
    "(About the program: the report of 11 May must not be sent on Monday morning. The export holds one order of that week, and the program would announce a fall of 91%. This is why the first line warns the reader when the export stops too early.)",
  ],
};
