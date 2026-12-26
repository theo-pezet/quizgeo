// Harbor & Pine — which pages should we improve first? The Python side of the
// Finance mission "The SEO plan": the mission looks at three searches by hand,
// this project at the whole report. Data: tools/make-search-dataset.py.
// SEARCH_FIGURES is calculated again without Python in harbor-search.test.mjs.
export const SEARCH_FIGURES = Object.freeze({
  clicks: 7875, brand: 3468,
  pages: [
    { page: "/shelves/pine-shelf", clicks: 349, impressions: 30598, ctr: 1.14, position: 11.6, more: 743, gain: 207.42 },
    { page: "/lamps/oak-lamp", clicks: 414, impressions: 22911, ctr: 1.81, position: 10.1, more: 480, gain: 90.49 },
    { page: "/lamps/desk-light", clicks: 66, impressions: 25146, ctr: 0.26, position: 19.9, more: 721, gain: 63.94 },
    { page: "/", clicks: 9, impressions: 10893, ctr: 0.08, position: 28, more: 322, gain: 30.36 },
    { page: "/boxes/oak-box", clicks: 159, impressions: 22307, ctr: 0.71, position: 20.3, more: 590, gain: 11.75 },
    { page: "/guides/clean-oak-wood", clicks: 3146, impressions: 41447, ctr: 7.59, position: 4.5, more: 0, gain: 0 },
    { page: "/tables/harbor-table", clicks: 264, impressions: 60112, ctr: 0.44, position: 15.9, more: 1671, gain: -72.2 },
  ],
});

const CONFIG = String.raw`"""What the shop knows. Change a value here, run again, and compare."""

BRAND_NAMES = ["harbor and pine", "harbour and pine"]   # with its usual spelling mistake
TARGET_CTR = 6      # clicks for 100 times shown, at position 5 (measured by the shop)
WORK_PRICE = 650    # euros to improve one page, paid once
`;

const LOAD = String.raw`"""Reading the files (given)."""
import csv
import json


def load_report(path="data/search.csv"):
    """One dict per line of the export. "ctr" stays out: it is already rounded."""
    with open(path, encoding="utf-8", newline="") as f:
        return [
            {
                "month": row["month"],
                "query": row["query"],
                "page": row["page"],
                "clicks": int(row["clicks"]),
                "impressions": int(row["impressions"]),
                "position": float(row["position"]),
            }
            for row in csv.DictReader(f)
        ]


def load_pages(path="data/pages.json"):
    """{"/lamps/oak-lamp": {"name", "orders_per_100", "order_result"}, ...}"""
    with open(path, encoding="utf-8") as f:
        return json.load(f)
`;

const DOCS = {
  brand: `    """True if the words searched contain one of the names of the shop.

    Capitals, spaces and signs do not count, and "&" is read "and":
    "Harbor & Pine", "harborandpine" and "harbor and pine lamp" are all the brand.
    "pine harbor furniture" is not: the words are not in the order of the name."""`,
  pages: `    """One dict per page, without the lines that contain a name of the shop:

    "page"
    "clicks", "impressions": the totals of the page
    "ctr": clicks for 100 impressions, from the totals, rounded to 2 decimals
    "position": the average position, where a line shown 1000 times counts ten
                times more than a line shown 100 times; rounded to 1 decimal

    The page with the most impressions comes first."""`,
  gains: `    """What each page would bring in one month, if it reached \`target_ctr\`.

    totals: the list made by page_totals, over \`months\` months
    pages: {page: {"orders_per_100": orders for 100 visits, "order_result": euros}}

    One dict per page: "page", "more_clicks" and "gain".
    more_clicks: impressions of one month x (target_ctr - ctr) / 100.
                 A page that is already above the target gains 0 click, not less.
    gain: more_clicks x orders for 100 visits / 100 x result of one order.
    Round at the end only: "more_clicks" to a whole number, "gain" to 2 decimals.

    The highest gain comes first. Equal gains: alphabetical order of the pages."""`,
};
const HEAD = (what) => `"""Which pages should we improve first?${what}"""


`;
const TODO = `${HEAD(" Write the three functions;\ntests/test_report.py checks them on small examples.")}def is_brand(query, names):
${DOCS.brand}
    raise NotImplementedError


def page_totals(rows, names):
${DOCS.pages}
    raise NotImplementedError


def page_gains(totals, pages, months, target_ctr):
${DOCS.gains}
    raise NotImplementedError
`;
const MODEL = `${HEAD(" (Model version.)")}def letters(text):
    """Only the letters and the digits, in small letters: "Harbor & Pine" -> "harborandpine"."""
    return "".join(c for c in text.lower().replace("&", "and") if c.isalnum())


def is_brand(query, names):
${DOCS.brand}
    return any(letters(name) in letters(query) for name in names)


def page_totals(rows, names):
${DOCS.pages}
    totals = {}
    for row in rows:
        if is_brand(row["query"], names):
            continue
        t = totals.setdefault(row["page"], {"clicks": 0, "impressions": 0, "weighted": 0})
        t["clicks"] += row["clicks"]
        t["impressions"] += row["impressions"]
        t["weighted"] += row["position"] * row["impressions"]
    result = [
        {
            "page": page,
            "clicks": t["clicks"],
            "impressions": t["impressions"],
            "ctr": round(100 * t["clicks"] / t["impressions"], 2),
            "position": round(t["weighted"] / t["impressions"], 1),
        }
        for page, t in totals.items()
    ]
    return sorted(result, key=lambda row: -row["impressions"])


def page_gains(totals, pages, months, target_ctr):
${DOCS.gains}
    result = []
    for row in totals:
        ctr = 100 * row["clicks"] / row["impressions"]
        more = max(0, row["impressions"] / months * (target_ctr - ctr) / 100)
        page = pages[row["page"]]
        gain = more * page["orders_per_100"] / 100 * page["order_result"]
        result.append({"page": row["page"], "more_clicks": round(more), "gain": round(gain, 2)})
    return sorted(result, key=lambda row: (-row["gain"], row["page"]))
`;

const MAIN = String.raw`"""Harbor & Pine: which pages should we improve first?

Run from the project folder: python main.py   (outputs/pages.json is written)
"""
import json
import os

from config import BRAND_NAMES, TARGET_CTR, WORK_PRICE
from search.load import load_pages, load_report
from search.report import is_brand, page_gains, page_totals


def main():
    rows, pages = load_report(), load_pages()
    months = len({row["month"] for row in rows})
    clicks = sum(row["clicks"] for row in rows)
    brand = sum(row["clicks"] for row in rows if is_brand(row["query"], BRAND_NAMES))
    print(f"{len(rows)} lines, {months} months, {clicks} clicks.")
    print(f"{brand} clicks come from people who typed the name of the shop: they are left out.")

    totals = page_totals(rows, BRAND_NAMES)
    print()
    print("Pages, the most shown first:")
    for row in totals:
        print(f"  {row['page']:<24} {row['impressions']:>6} shown {row['clicks']:>5} clicks {row['ctr']:>6.2f} %  position {row['position']:>4.1f}")

    gains = page_gains(totals, pages, months, TARGET_CTR)
    print()
    print(f"In one month, with {TARGET_CTR} clicks for 100 times shown:")
    for row in gains:
        months_to_pay = f"work paid back in {WORK_PRICE / row['gain']:.1f} months" if row["gain"] > 0 else "never paid back"
        print(f"  {row['page']:<24} {row['more_clicks']:>5} clicks more {row['gain']:>8.2f} €  {months_to_pay}")

    os.makedirs("outputs", exist_ok=True)
    with open("outputs/pages.json", "w", encoding="utf-8") as f:
        json.dump({"months": months, "target_ctr": TARGET_CTR, "pages": gains}, f, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
`;

const TESTS = String.raw`"""Tests on a small invented report. They run with pytest on your computer and
with the workspace's own test runner."""
import copy

from search.report import is_brand, page_gains, page_totals

NAMES = ["blue door", "bleu door"]


def line(query, page, clicks, impressions, position):
    return {"month": "2026-01", "query": query, "page": page, "clicks": clicks, "impressions": impressions, "position": position}


REPORT = [
    line("Blue Door", "/", 90, 100, 1.0),
    line("tea cup", "/cups", 10, 100, 4.0),
    line("cup with lid", "/cups", 1, 900, 14.0),
    line("bluedoor cups", "/cups", 50, 80, 1.0),
    line("bench", "/benches", 6, 3000, 20.0),
]


def test_the_name_of_the_shop_in_all_its_forms():
    for query in ("blue door", "Blue Door", "bluedoor", "BLUE-DOOR shop", "my bleu door order"):
        assert is_brand(query, NAMES) is True, query
    for query in ("blue cup", "door blue", "tea cup"):
        assert is_brand(query, NAMES) is False, query
    assert is_brand("salt & sea", ["salt and sea"]) is True
    assert is_brand("salt and sea", ["Salt & Sea"]) is True


def test_a_page_adds_its_lines_without_the_brand():
    before = copy.deepcopy(REPORT)
    rows = page_totals(REPORT, NAMES)
    assert REPORT == before
    assert [row["page"] for row in rows] == ["/benches", "/cups"]
    assert (rows[1]["clicks"], rows[1]["impressions"]) == (11, 1000)


def test_rates_and_positions_come_from_the_totals():
    cups = page_totals(REPORT, NAMES)[1]
    assert cups["ctr"] == 1.1
    assert cups["position"] == 13.0


PAGES = {
    "/a": {"orders_per_100": 2, "order_result": 10.0},
    "/b": {"orders_per_100": 1, "order_result": -4.0},
    "/c": {"orders_per_100": 5, "order_result": 10.0},
    "/d": {"orders_per_100": 5, "order_result": 10.0},
}


def total(page, clicks, impressions):
    return {"page": page, "clicks": clicks, "impressions": impressions, "ctr": round(100 * clicks / impressions, 2), "position": 9.0}


def test_the_gain_is_for_one_month():
    one = page_gains([total("/a", 20, 2000)], PAGES, 1, 6)
    two = page_gains([total("/a", 20, 2000)], PAGES, 2, 6)
    assert one == [{"page": "/a", "more_clicks": 100, "gain": 20.0}]
    assert two == [{"page": "/a", "more_clicks": 50, "gain": 10.0}]


def test_a_page_above_the_target_loses_nothing_and_a_bad_product_costs():
    rows = page_gains([total("/b", 0, 5000), total("/d", 90, 1000), total("/c", 80, 1000), total("/a", 20, 2000)], PAGES, 1, 6)
    assert [row["page"] for row in rows] == ["/a", "/c", "/d", "/b"]
    assert [row["more_clicks"] for row in rows] == [100, 0, 0, 300]
    assert [row["gain"] for row in rows] == [20.0, 0, 0, -12.0]


def test_nothing_is_rounded_before_the_end():
    row = page_gains([total("/a", 1, 30003)], PAGES, 1, 6)[0]
    assert row == {"page": "/a", "more_clicks": 1799, "gain": 359.84}
`;

export const HARBOR_SEARCH_TEMPLATE = {
  id: "harbor-pine-search",
  label: "Harbor & Pine — Which pages should we improve first?",
  entry: "main.py",
  requires: [],
  files: {
    "main.py": MAIN,
    "config.py": CONFIG,
    "search/__init__.py": "",
    "search/load.py": LOAD,
    "search/report.py": TODO,
    "tests/test_report.py": TESTS,
    "RECOMMENDATION.md": "# Which pages should we improve first?\n\nWrite for the owner of the shop, in about 150 words.\n\n## The pages I choose, and what they can bring\n\n## The pages I leave, and why\n\n## What could make this wrong, and how we will know\n",
    "README.md": "# Harbor & Pine: which pages should we improve first?\n\nA Skilltrail practice project. Harbor & Pine is a fictional shop; every figure is invented.\n\nThe file `data/search.csv` is what a search engine gives to the owner of a site: for two months, the words people searched, the page that was shown, how many times, the clicks and the average position. The Finance mission “The SEO plan” works on three of these searches by hand. Here, you read the whole report.\n\n1. Open `data/search.csv`. Look for the name of the shop: how many ways of writing it do you find?\n2. Write the three functions of `search/report.py`. Run the tests after each one.\n3. Run `main.py`. The page shown the most, the page clicked the most and the page that can bring the most are three different pages. Why?\n4. Write `RECOMMENDATION.md`.\n\nOn your computer: `python main.py`, and `python -m pytest` for the tests (Python 3.10 or later; nothing else to install, except pytest).\n",
  },
  dataFiles: {
    "data/search.csv": "datasets/harbor-search/search.csv",
    "data/pages.json": "datasets/harbor-search/pages.json",
  },
  modelFiles: { "search/report.py": MODEL },
  grid: [
    "All tests pass, and the clicks with the name of the shop are left out.",
    "The recommendation names one or two pages, with what each can bring in a month.",
    "It explains why the page shown the most is not chosen.",
    "It explains why the page clicked the most brings almost nothing, and what it is still good for.",
    "It looks at the distance too: a page at position 20 is further from the target than a page at position 10.",
    "It says that the target is not a promise.",
    "It says what to measure, and when to decide again.",
    "The owner can read it without knowing Python.",
  ],
  model: [
    "Start with the page of the pine shelves, then the oak lamp. With 6 clicks for 100 times shown, they would bring about €207 and €90 more each month. The work costs €650 a page: at that rate it is paid back in a little more than 3 months for the shelves, and 7 for the lamp, once the pages have risen.",
    "I left out 3,468 clicks of 7,875: these people typed the name of the shop. They know us already, and this work does not concern them.",
    "Do not start with the table. It is shown the most, but each order loses €5.40, so more visitors would cost about €72 a month. Change its price or its delivery first.",
    "The guide about cleaning oak brings the most clicks and almost no order. It is already above the target. Keep it, and add a link to our oak products: that costs nothing.",
    "The desk light looks good too, with €64, but its page is at position 20 on average, far behind the shelves (12) and the lamp (10). It may never reach the target. Nobody can promise a position: compare the clicks and the orders of the two pages after three and six months, then decide about the next one.",
  ],
};
